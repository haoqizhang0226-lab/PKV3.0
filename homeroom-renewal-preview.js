(() => {
  const days=['周一','周二','周三','周四','周五','周六','周日'];
  const types={
    student:'学生课表',studentSupport:'学生-督学课表',class:'班级课表',classSupport:'班级-督学课表',
    conflict:'冲突时间段',pending:'学生课表-待确认',exam:'学生考试安排'
  };
  const zones=[
    ['Asia/Shanghai','北京&上海'],['Europe/London','伦敦'],['America/New_York','纽约'],['America/Los_Angeles','洛杉矶'],
    ['Australia/Sydney','悉尼'],['Asia/Tokyo','东京'],['Asia/Singapore','新加坡'],['Asia/Dubai','迪拜']
  ];
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const DAY=86400000;
  const utc=date=>Date.parse(date+'T00:00:00Z');
  const iso=time=>new Date(time).toISOString().slice(0,10);
  const weekStart=date=>{
    const time=utc(date);
    return time-((new Date(time).getUTCDay()+6)%7)*DAY;
  };
  const lessonHours=time=> {
    const clock=value=>{const [hour,minute]=value.split(':').map(Number);return hour*60+minute;};
    const [from,to]=time.split('-').map(clock);
    return ((to-from+1440)%1440)/60;
  };

  function lessonsFor(order,row) {
    const confirmed=window.readHomeroomStudentLessons?.(order.submission.student)||[];
    const preview=order.renewalPreview;
    const planned=(preview?.resultLessons||[]).flatMap(([date,time,id])=>{
      const course=order.submission.courses[Number(id.replace('course-',''))-1];
      if(!course)return [];
      return [{date,time,course:[course.item,course.subject||course.name,course.board,course.mode].filter(part=>part&&part!=='--').join('-'),
        teacher:preview.direct?.[id]||preview.selected?.[id],className:row.name,student:row.student,
        total:course.hours,packageLevel:course.packageLevel||order.submission.packages?.find(pack=>pack.courses.some(item=>item.renewalIndex===course.renewalIndex))?.packageLevel,
        kind:'pending'}];
    });
    return [...confirmed.map(lesson=>({...lesson,student:row.student,
      packageLevel:lesson.medal?'金牌':'',kind:lesson.confirmed===false?'pending':'student'})),...planned];
  }

  function open(dialog,row,order,trigger,openDetails) {
    const original=lessonsFor(order,row);
    const preview=order.renewalPreview;
    const start=preview?.orderDates?.start||order.submission.start||row.created.slice(0,10);
    const lastPlanned=preview?.resultLessons?.map(lesson=>lesson[0]).sort().at(-1);
    const end=[preview?.orderDates?.end||order.submission.end||iso(utc(start)+61*DAY),lastPlanned].filter(Boolean).sort().at(-1);
    const scheduleZone=preview?.scheduleTimezone;
    const defaults={start,end,zone:zones.find(([id])=>id===scheduleZone)?.[0]||zones[0][0]};
    const visibleTypes=new Set(Object.keys(types));
    let filter={...defaults}, visibleLessons=[];
    dialog.classList.add('hr-renewal-preview-drawer');
    dialog.setAttribute('aria-labelledby','renewalPreviewTitle');
    dialog.innerHTML=`
      <div class="renewal-preview-header"><button type="button" data-close-preview aria-label="关闭">×</button><h2 id="renewalPreviewTitle">查看学生课表</h2>${openDetails?'<button type="button" data-preview-details>查看方案详情</button>':''}</div>
      <div class="renewal-preview-content"><form class="renewal-preview-filters">
        <div class="renewal-preview-dates"><span>课程时间</span><input type="date" name="start" aria-label="开始日期" required><span>–</span><input type="date" name="end" aria-label="结束日期" required></div>
        <label>时区<select name="zone">${zones.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>
        <div class="renewal-preview-query"><button class="hr-button" type="reset">重置</button><button class="hr-button hr-primary" type="submit">查询</button></div>
      </form><div class="renewal-preview-tools">
        <ul class="renewal-preview-legend">${Object.entries(types).map(([kind,label])=>`<li class="kind-${kind}">${label}</li>`).join('')}</ul>
        <div class="renewal-preview-actions">
          <details><summary>督学和教辅设置</summary><div><label><input type="checkbox" data-preview-kind="studentSupport" checked>学生-督学课表</label><label><input type="checkbox" data-preview-kind="classSupport" checked>班级-督学课表</label></div></details>
          <details><summary>自定义课表模块</summary><div>${Object.entries(types).filter(([kind])=>!kind.endsWith('Support')).map(([kind,label])=>`<label><input type="checkbox" data-preview-kind="${kind}" checked>${label}</label>`).join('')}</div></details>
          <details><summary>课表导出 ⌄</summary><div><button type="button" data-preview-export="excel">导出 Excel</button><button type="button" data-preview-export="pdf">导出 PDF</button></div></details>
        </div></div><div class="renewal-preview-table-scroll" tabindex="0" aria-label="学生周课表"></div><p class="renewal-preview-message" role="status" hidden></p>
      </div>`;
    const form=dialog.querySelector('form');
    const tableHost=dialog.querySelector('.renewal-preview-table-scroll');
    const message=dialog.querySelector('.renewal-preview-message');
    const setFields=()=>Object.entries(defaults).forEach(([name,value])=>{form.elements[name].value=value;});
    function lessonCard(lesson){
      const grade=lesson.packageLevel==='明星'||lesson.packageLevel==='金牌'?lesson.packageLevel+'课程：':'';
      const hours=lessonHours(lesson.time);
      return `<article class="teacher-schedule-lesson renewal-preview-lesson kind-${lesson.kind}">
        <strong>${esc(lesson.teacher||'--')}</strong>
        ${lesson.className?`<span>班级：${esc(lesson.className)}</span>`:''}
        ${lesson.room?`<span>${esc(lesson.room)}</span>`:''}
        <span><em>${grade}</em>${esc(lesson.course)}</span><span>${esc(lesson.student)}</span>
        <span>${hours.toFixed(1)}${lesson.total?' / '+esc(lesson.total):''}</span>
      </article>`;
    }
    function render(){
      const projector=new Intl.DateTimeFormat('sv-SE',{timeZone:filter.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      visibleLessons=original.flatMap(lesson=>{
        if(!visibleTypes.has(lesson.kind))return [];
        const [from,to]=lesson.time.replace(/–|—/g,'-').split('-');
        const [date,localFrom]=projector.format(new Date(lesson.date+'T'+from+':00+08:00')).split(' ');
        const localEnd=projector.format(new Date(new Date(lesson.date+'T'+from+':00+08:00').getTime()+lessonHours(from+'-'+to)*3600000)).split(' ')[1];
        return date>=filter.start&&date<=filter.end?[{...lesson,date,time:localFrom+'-'+localEnd}]:[];
      }).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
      const weeks=new Map();
      for(const lesson of visibleLessons){
        const monday=weekStart(lesson.date);
        if(!weeks.has(monday))weeks.set(monday,[]);
        weeks.get(monday).push(lesson);
      }
      if(!weeks.size)weeks.set(weekStart(filter.start),[]);
      const rows=[...weeks].map(([monday,week])=>{
        const dates=days.map((_,i)=>iso(monday+i*DAY));
        const times=[...new Set(week.map(lesson=>lesson.time))].sort();
        const grid=times.map(time=>`<tr><th scope="row">${time}</th>${dates.map(date=>`<td>${week.filter(lesson=>lesson.date===date&&lesson.time===time).map(lessonCard).join('')}</td>`).join('')}</tr>`).join('');
        return `<tbody><tr class="renewal-preview-week"><td></td>${dates.map(date=>`<th scope="col">${date}</th>`).join('')}</tr>${grid||'<tr class="renewal-preview-empty"><td colspan="8">查询范围内暂无课节</td></tr>'}</tbody>`;
      });
      tableHost.innerHTML=`<table aria-label="学生课表"><thead><tr><th scope="col">时间</th>${days.map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead>${rows.join('')}</table>`;
      tableHost.scrollTop=0;
      dialog.querySelectorAll('.renewal-preview-legend li').forEach((li,index)=>li.classList.toggle('is-muted',!visibleTypes.has(Object.keys(types)[index])));
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const values=Object.fromEntries(new FormData(form));
      if(values.start>values.end){message.textContent='结束日期需晚于或等于开始日期';message.hidden=false;return;}
      filter=values;
      message.hidden=true;
      render();
    });
    form.addEventListener('reset',event=>{event.preventDefault();setFields();filter={...defaults};message.hidden=true;render();});
    dialog.addEventListener('change',event=>{
      const kind=event.target.dataset.previewKind;
      if(!kind)return;
      if(event.target.checked)visibleTypes.add(kind);else visibleTypes.delete(kind);
      render();
    },{signal:bindLifecycle(dialog,trigger)});
    dialog.querySelector('[data-close-preview]').onclick=()=>dialog.close();
    if(openDetails)dialog.querySelector('[data-preview-details]').onclick=()=>{
      dialog.addEventListener('close',openDetails,{once:true});
      dialog.close();
    };
    for(const button of dialog.querySelectorAll('[data-preview-export]')){
      button.onclick=()=>{
        const title=row.name+' · 学生课表';
        if(button.dataset.previewExport==='excel'){
          const rows=[['日期','时间','课程','教师','课表类型'],...visibleLessons.map(lesson=>[lesson.date,lesson.time,lesson.course,lesson.teacher,types[lesson.kind]])];
          window.teacherScheduleExport.downloadExcel(rows,row.name+'-学生课表.xlsx','学生课表');
        }else if(!window.teacherScheduleExport.printPdf(title,tableHost.innerHTML)){
          message.textContent='浏览器拦截了打印窗口，请允许弹窗后重试。';
          message.hidden=false;
        }
        button.closest('details').open=false;
      };
    }
    setFields();
    render();
    dialog.showModal();
  }
  function bindLifecycle(dialog,trigger) {
    const controller=new AbortController();
    dialog.addEventListener('close',()=>{
      controller.abort();
      dialog.classList.remove('hr-renewal-preview-drawer');
      dialog.removeAttribute('aria-labelledby');
      dialog.replaceChildren();
      trigger?.focus({preventScroll:true});
    },{once:true});
    return controller.signal;
  }
  window.homeroomRenewalPreview={open};
})();
