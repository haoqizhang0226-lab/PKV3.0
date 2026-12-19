(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const matches = (value, query) => String(value || '').toLowerCase().includes(query.toLowerCase());

  function open({courses, candidates, month, courseId, onSelect, onTransfer, trigger}) {
    const dialog = document.createElement('dialog');
    dialog.className = 'operation-teacher-drawer';
    dialog.setAttribute('aria-labelledby', 'operationTeacherTitle');
    const optionField = (name, label, placeholder, values) => {
      const options = [...new Set(candidates.flatMap(values).filter(Boolean))];
      return `<label>${label}<select name="${name}"><option value="">${placeholder}</option>${options.map(value =>
        `<option>${escape(value)}</option>`).join('')}</select></label>`;
    };
    dialog.innerHTML = `<header><button type="button" data-close-teacher-drawer aria-label="关闭">×</button><h2 id="operationTeacherTitle">添加教师</h2>${onTransfer?'<button type="button" class="operation-teacher-transfer" data-operation-teacher-transfer>转教务处理</button>':''}</header>
      <div class="operation-teacher-body">
        <form class="operation-teacher-filters">
          <label>教师姓名<input name="name" type="search" placeholder="教师姓名"></label>
          ${optionField('campus','所属校区','请选择所属校区',row=>row.campuses)}
          <label>可授课课程<input name="course" type="search" placeholder="请输入课程名称"></label>
          ${optionField('position','岗位类型','请选择岗位类型',row=>[row.position])}
          ${optionField('level','教师级别','请选择教师级别',row=>[row.level])}
          ${optionField('status','排课状态','请选择排课状态',row=>[row.status])}
          <label>毕业院校<input name="school" type="search" placeholder="请输入关键词查询"></label>
          ${optionField('mode','授课方式','请选择授课方式',row=>row.modes)}
          <label>课时情况<input name="month" type="month" value="${escape(month)}"></label>
          <fieldset><legend>班级内课程</legend>${courses.map(course=>`<label><input type="checkbox" name="classCourse" value="${escape(course.id)}"
            ${!courseId||course.id===courseId?'checked':''}> ${escape(course.name)}</label>`).join('')}</fieldset>
          ${optionField('tag','授课标签','请选择标签信息',row=>row.styles)}
          <div class="operation-teacher-actions"><button type="reset">重置</button><button type="submit" class="primary">查询</button></div>
        </form>
        <div class="operation-teacher-table-wrap"><table aria-label="可选老师">
          <thead><tr>${['老师姓名','所属校区','教师级别','可授课课程','岗位类型','已排节课数','排课状态','授课方式','课时负载','备注','排课标签','操作'].map(label=>
            `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody></tbody>
        </table></div>
        <nav class="operation-teacher-pagination" aria-label="教师列表分页"></nav>
      </div>`;
    const form = dialog.querySelector('form');
    const table = dialog.querySelector('tbody');
    const pagination = dialog.querySelector('nav');
    let criteria = new FormData(form);
    let page = 1;
    let size = 10;
    let visibleRows = [];

    function render() {
      const selectedCourses = new Set(criteria.getAll('classCourse'));
      const lookup = key => String(criteria.get(key) || '').trim();
      const filtered = candidates.filter(row=>selectedCourses.has(row.courseId)&&
        matches(row.name,lookup('name'))&&matches(row.course,lookup('course'))&&matches(row.school,lookup('school'))&&
        ['position','level','status'].every(key=>!lookup(key)||row[key]===lookup(key))&&
        (!lookup('campus')||row.campuses.includes(lookup('campus')))&&
        (!lookup('mode')||row.modes.includes(lookup('mode')))&&
        (!lookup('tag')||row.styles.includes(lookup('tag'))));
      const last = Math.max(1,Math.ceil(filtered.length/size));
      page = Math.min(Math.max(page,1),last);
      visibleRows = filtered.slice((page-1)*size,page*size);
      table.innerHTML = visibleRows.map((row,index)=>{
        const lessons = row.lessons.filter(lesson=>lesson[0].startsWith(lookup('month')));
        const hours = lessons.reduce((total,lesson)=>total+lesson[1],0);
        const cells = [row.name,row.campuses.join('、'),row.level,row.course,row.position,lessons.length,
          row.status,row.modes.join('、'),Number(hours.toFixed(2))+'课时',row.remark,row.source];
        return `<tr>${cells.map(value=>`<td>${escape(value===0?0:value||'—')}</td>`).join('')}
          <td><button type="button" data-add-teacher="${index}" ${row.selected?'disabled':''}>${row.selected?'已添加':'添加'}</button></td></tr>`;
      }).join('')||'<tr><td colspan="12" class="operation-teacher-empty">暂无数据</td></tr>';
      pagination.innerHTML = `<button type="button" data-teacher-page="${page-1}" aria-label="上一页" ${page===1?'disabled':''}>‹</button>
        <span aria-current="page">${page}</span><button type="button" data-teacher-page="${page+1}" aria-label="下一页" ${page===last?'disabled':''}>›</button>
        <select aria-label="每页条数">${[10,20,50].map(count=>`<option value="${count}" ${count===size?'selected':''}>${count}条/页</option>`).join('')}</select>
        <span>共 ${filtered.length} 条</span><label>前往 <input type="number" min="1" max="${last}" value="${page}" aria-label="前往页码"> 页</label>`;
    }
    const query = () => { criteria = new FormData(form); page = 1; render(); };
    form.addEventListener('submit',event=>{event.preventDefault();query();});
    form.addEventListener('reset',()=>queueMicrotask(query));
    dialog.addEventListener('click',event=>{
      if(event.target.closest('[data-operation-teacher-transfer]')){dialog.close();onTransfer();return;}
      if(event.target.closest('[data-close-teacher-drawer]')||event.target===dialog&&
        event.clientX<dialog.getBoundingClientRect().left){dialog.close();return;}
      const picker=event.target.closest('[data-add-teacher]');
      if(picker&&onSelect(visibleRows[Number(picker.dataset.addTeacher)])){dialog.close();return;}
      const button=event.target.closest('[data-teacher-page]');
      if(button){page=Number(button.dataset.teacherPage);render();}
    });
    pagination.addEventListener('change',event=>{
      if(event.target.matches('select')){size=Number(event.target.value);page=1;}
      else page=Math.trunc(Number(event.target.value))||1;
      render();
    });
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
    dialog.addEventListener('close',()=>{
      dialog.remove();
      const replacement=trigger?.id?document.getElementById(trigger.id):
        [...document.querySelectorAll('[data-formal-add-teacher]')].find(button=>button.dataset.formalAddTeacher===courseId);
      (replacement||trigger)?.focus({preventScroll:true});
    },{once:true});
    document.body.append(dialog);
    render();
    dialog.showModal();
  }

  window.operationTeacherDrawer={open};
})();
