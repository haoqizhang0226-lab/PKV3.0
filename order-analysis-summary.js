(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const fileNames = files => [...new Set((files||[]).map(file=>typeof file==='string'?file:file?.name).filter(Boolean))].join('、');
  const preciseDescription = precise => {
    if(!precise)return '';
    const weekdays=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    const days=(precise.weekdays||[]).map(day=>weekdays[day]).filter(Boolean).join('、')||'每天';
    const times=[...(precise.slots||[]),...(precise.custom||[]).map(([start,end])=>`${start}-${end}`)].join('、');
    return [days,times].filter(Boolean).join(' ');
  };
  const hasContent = entry => typeof entry==='string'?entry.trim():entry?.text?.trim()||fileNames(entry?.attachments);
  function historyMarkup(label,{text='',attachments=[],supplements=[],descriptionList=false,previewStudentSchedule=false}={}){
    const renderEntry=(entry,title='')=>{
      const content=typeof entry==='string'?entry:entry.text;
      const files=fileNames(entry.attachments);
      return `<div class="requirement-history-entry ${title?'is-supplement':'is-original'}">${title?`<strong class="requirement-history-badge">${title}</strong>`:''}${content||!files?`<p>${esc(content||'--')}</p>`:''}${files?`<p class="requirement-history-files">${esc(files)}</p>`:''}</div>`;
    };
    const heading=descriptionList?'dt':'strong';
    const body=descriptionList?'dd':'div';
    const preview=previewStudentSchedule?window.studentTimetablePreview?.buttonMarkup||'':'';
    return `<div class="requirement-history"><${heading} class="requirement-history-title">${esc(label)}${preview}</${heading}><${body} class="requirement-history-entries">${renderEntry({text,attachments})}${supplements.filter(hasContent).map((entry,index)=>renderEntry(entry,`补充要求${index+1}`)).join('')}</${body}></div>`;
  }
  function fieldGroups({submission={},supplements=[],previewStudentSchedule=false}={}){
    const extra=submission.extra||{};
    const specifiedEnd=submission.endMode==='SPECIFIED_DATE'||(!submission.endMode&&!!submission.end);
    return [
      {title:'排课要求',fields:[
        ['开课日期',submission.start,{compact:true}],
        ['结课日期',specifiedEnd?submission.end:'排完全部课程结束',{compact:true}],
        ['排课类型',submission.type,{compact:true}],
        ['排课时间要求',historyMarkup('排课时间要求',{
          text:submission.originalTimeRequirement??(submission.requirement||preciseDescription(submission.preciseTime)),
          attachments:submission.requirementAttachments,supplements,previewStudentSchedule
        }),{history:true}],
        ['老师风格',extra.teacherStyles?.join('、')],
        ['老师性别',extra.teacherGender],
        ['目前校内进度/需要听的知识点',extra.progress,{multiline:true}],
        ['其他排课要求',extra.otherRequirement,{multiline:true}]
      ]},
      {title:'其他信息',fields:[
        ['预计/已报名考试时间',extra.examDate],
        ['学习目的',extra.studyPurposes?.join('、')],
        ['家庭与学习关系',extra.familyRelation],
        ['课程备注',extra.courseNote,{multiline:true}],
        ['凭证',fileNames(extra.vouchers)||submission.credential,{attachment:true}]
      ]}
    ];
  }
  function aiPrecheckDetail(label,value,options={}){
    if(options.history)return value;
    const valueHtml=options.attachment&&value&&value!=='--'
      ?`<span class="ai-precheck-detail-link">${esc(value)}</span>`
      :esc(value||'--');
    return `<div class="ai-precheck-detail-row${options.half?' half':''}${label.length>12?' long-label':''}"><span class="ai-precheck-detail-label">${esc(label)}</span><span class="ai-precheck-detail-colon">：</span><span class="ai-precheck-detail-value${options.multiline?' multiline':''}">${valueHtml}</span></div>`;
  }
  function render(draft){
    const submission=draft?.submission||{};
    const student=submission.studentInfo||{};
    const consult=draft?.consult;
    const assignment=window.packageOrderAssignment;
    const ordersForPackages=!consult&&assignment?.combined(draft||{})?assignment.children(draft):[];
    const orderPackages=consult?[]:assignment?.packages({submission})||[];
    const packages=orderPackages.length?orderPackages:(submission.packages||[]).filter(pack=>pack.name||pack.courses?.length);
    if(!packages.length&&submission.courses?.length)packages.push({name:submission.package,courses:submission.courses});
    function courseListHeading(pack,index){
      const first=pack.courses?.[0]||{};
      const renewal=draft?.source==='homeroom-renewal';
      if(renewal&&(first.isHistoricalCourse===true||['原科目续排','历史科目续排'].includes(first.kind))){
        return first.package||pack.name||'课时包';
      }
      if(consult||renewal){
        return window.prototypeCourseCatalog?.planPackageHeading({
          name:pack.name,division:pack.division||first.division,system:pack.system||first.system,
          item:pack.item||first.item,teacherLevels:pack.teacherLevels??first.teacherLevels??first.teacherLevel
        },consult?draft.consultType||'1V1':'1V1')||pack.name||'课时包';
      }
      return ordersForPackages[index]?.course||draft?.course||draft?.orderName||draft?.name
        ||(pack.courses?.length&&assignment?.packageName(submission,pack))||'排课单';
    }
    const courseHeaders=['科目','考试局','年级','模块','学生水平','授课模式','校区','课时','历史授课老师','期望成绩','当前授课老师','老师时间是否已沟通'];
    const currentTeacherColumn=courseHeaders.indexOf('当前授课老师');
    if(draft?.hideCurrentTeacher)courseHeaders.splice(currentTeacherColumn,1);
    const readCourse=(course,showScore)=>{
      const values=[course.subject||course.name,course.board,course.grade,course.module,showScore?course.studentResult:course.studentLevel,course.mode,course.campus,course.hours,course.historicalTeacher,course.expectedGrade,course.currentTeacher,course.teacherDiscussed];
      if(draft?.hideCurrentTeacher)values.splice(currentTeacherColumn,1);
      return values;
    };
    const packageCards=packages.map((pack,index)=>{
      const firstCourse=pack.courses?.[0];
      const expansion=draft?.source==='homeroom-renewal'&&(firstCourse?.isHistoricalCourse===false||['新科目预排','扩科预排'].includes(firstCourse?.kind));
      const showScore=expansion&&pack.system==='高端竞赛'&&['高阶竞赛','高端竞赛'].includes(pack.item);
      const heading=courseListHeading(pack,index);
      const headers=courseHeaders.map(label=>`<th>${showScore&&label==='学生水平'?'目前成绩':label}</th>`).join('');
      const rows=(pack.courses||[]).map(course=>`<tr>${readCourse(course,showScore).map(value=>`<td>${esc(value||'--')}</td>`).join('')}</tr>`).join('');
      return `<div class="ai-precheck-readonly-package"><div class="ai-precheck-readonly-package-name"><span aria-hidden="true">▣</span> ${esc(heading)}</div>${pack.score&&/雅思/.test(pack.name)?`<p>目前(期望)成绩：${esc(pack.score)}</p>`:''}<div class="ai-precheck-readonly-table-scroll"><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
    }).join('')||'<p>暂无课程</p>';
    const details=consult?[{title:'售前咨单要求',fields:[
      ['开课日期',submission.start],
      ['时间要求',historyMarkup('时间要求',{text:submission.originalTimeRequirement,attachments:submission.requirementAttachments,supplements:draft.supplements,previewStudentSchedule:draft.previewStudentSchedule}),{history:true}],
      ['老师风格',submission.teacherStyles?.join('、')],['老师性别',submission.teacherGender],
      ['目前校内进度/需要听的知识点',submission.progress],['其他要求',submission.otherRequirement],
      ...(submission.transferReason?[['转交原因',submission.transferReason]]:[])
    ]}]:fieldGroups(draft||{});
    const detailCards=details.map(({title,fields})=>{
      const datePair=fields[0]?.[2]?.compact
        ?`<div class="ai-precheck-detail-pair">${fields.slice(0,2).map(([label,value])=>aiPrecheckDetail(label,value,{half:true})).join('')}</div>`
        :'';
      const rows=fields.slice(datePair?2:0).map(([label,value,options])=>aiPrecheckDetail(label,value,options)).join('');
      return `<section class="ai-precheck-readonly-card ai-precheck-detail-card"><h2>${title}</h2><div class="ai-precheck-detail-list">${datePair}${rows}</div></section>`;
    }).join('');
    const basics=consult?`<section class="ai-precheck-readonly-card"><h2>基本信息</h2><div class="ai-precheck-detail-list">${[
      ['方案名称',consult.name],['状态',consult.status],['客户姓名',consult.customer],['客户编号',consult.number]
    ].map(([label,value])=>aiPrecheckDetail(label,value)).join('')}</div></section>`:`<section class="ai-precheck-readonly-card ai-precheck-student-card"><h2>学生信息</h2><div class="ai-precheck-student-summary">
        <div><span>学生编号：</span><strong>${esc(student.number||submission.customerNo||'--')}</strong></div>
        <div><span>学生姓名：</span><strong>${esc(student.name||submission.student||'--')}</strong></div>
        <div><span>在读年级：</span><strong>${esc(student.grade?`${student.grade}年级`:'--')}</strong></div>
      </div></section>`;
    return `${basics}<section class="ai-precheck-readonly-card"><h2>课程信息</h2>${packageCards}</section>${detailCards}`;
  }
  window.orderAnalysisSummary={render,fieldGroups,historyMarkup,preciseDescription};
})();
