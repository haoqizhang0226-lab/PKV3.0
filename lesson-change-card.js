(() => {
  const escape=value=>String(value??'—').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

  const heading=title=>'<div class="lesson-change-card-heading"><span class="lesson-change-book">'+
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14"/></svg>'+
    '</span><h3>'+escape(title)+'</h3></div>';
  const toMinutes=value=>{
    const [hours,minutes]=value.split(':').map(Number);
    return hours*60+minutes;
  };
  const duration=lesson=>{
    const [start,end]=String(lesson.time||'').split('-');
    return start&&end?toMinutes(end)-toMinutes(start):null;
  };
  const hours=minutes=>Number((minutes/60).toFixed(2));
  const period=lesson=>lesson.time?.replace('-', '–');
  const teacher=lesson=>lesson.teacher||'—';

  function renderSingle(lesson){
    const minutes=duration(lesson);
    const dateTime=[lesson.date,period(lesson)].filter(Boolean).join(' ');
    const meta=[dateTime,minutes===null?'':hours(minutes)+' 小时',lesson.campus||lesson.roomCampus].filter(Boolean);
    return `<section class="lesson-change-single" aria-label="原课程信息">
      <p class="lesson-change-single-title">${escape(lesson.course)} · ${escape(teacher(lesson))}</p>
      <p class="lesson-change-single-meta">${meta.map(escape).join(' · ')}</p>
    </section>`;
  }

  function renderBatch(lessons,{sectionHeading=false}={}){
    const total=hours(lessons.reduce((sum,lesson)=>sum+(duration(lesson)||0),0));
    const titles=['课程','上课日期','原时段','时长','老师'];
    const rows=lessons.map(lesson=>{
      const minutes=duration(lesson);
      const values=[lesson.course,lesson.date,period(lesson),minutes===null?'—':hours(minutes)+'小时',teacher(lesson)];
      return '<tr>'+values.map(value=>'<td>'+escape(value)+'</td>').join('')+'</tr>';
    }).join('');
    const count=`<p>已选 <strong>${lessons.length}</strong>节/<strong>${total}</strong>课时</p>`;
    const title=`<div class="lesson-change-section-heading"><h2>本次选中的原课节</h2>${count}</div>`;
    return `${sectionHeading?title:''}<section class="lesson-change-batch" aria-label="本次选中的原课节">
      ${sectionHeading?'':`<div class="lesson-change-batch-heading"><h3>本次选中的原课节</h3>${count}</div>`}
      <div class="lesson-change-batch-scroll">
        <table aria-label="本次选中的原课节">
          <thead><tr>${titles.map(title=>'<th scope="col">'+title+'</th>').join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
  }

  window.lessonChangeCard={heading,renderSingle,renderBatch};
})();
