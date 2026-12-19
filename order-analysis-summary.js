(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const fileNames = files => [...new Set((files||[]).map(file=>typeof file==='string'?file:file?.name).filter(Boolean))].join('、');
  function consultTypeLabel(type,classType){
    const label=type||'1V1';
    const size=String(classType??'').trim();
    return label==='自组班'&&/^1v\d+$/i.test(size)?`自组班（${size.toUpperCase()}）`:label;
  }
  function consultCustomerNumber(number){
    const text=String(number??'').trim();
    return !text||['--','—'].includes(text)?'未入库':text;
  }
  function consultCourseGroupSummary(group){
    const catalog=window.prototypeCourseCatalog;
    const system=group.system||group.courses?.[0]?.system;
    const item=group.item||group.courses?.[0]?.item;
    const division=group.division||catalog.divisionForSystem(system);
    const packageLabel=[division,catalog.planSystemLabel(system),item].filter(Boolean).join(' / ')||group.name;
    const levels=group.teacherLevels??group.courses?.flatMap(course=>window.teacherLevelPicker.normalize(course.teacherLevels??course.teacherLevel));
    const teacherLevels=window.teacherLevelPicker.requiredLevels(levels).join('、');
    return `<dl class="consult-readonly-course-meta"><div><dt>课程包</dt><dd>${esc(packageLabel||'--')}</dd></div><div><dt>教师级别</dt><dd>${esc(teacherLevels)}</dd></div></dl>`;
  }
  function otherRequirements(submission={}){
    const extra=submission.extra||{};
    const text=[...new Set([extra.otherRequirement,extra.courseNote].map(value=>String(value??'').trim()).filter(Boolean))].join('\n');
    const legacy=extra.vouchers?.length?extra.vouchers:[submission.credential];
    const attachments=(extra.otherRequirementAttachments??legacy)
      .map(file=>typeof file==='string'?file:file?.name).filter(name=>name&&!['--','—','无','/'].includes(name));
    return {text,attachments};
  }
  const preciseDescription = precise => {
    if(!precise)return '';
    const weekdays=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    const days=(precise.weekdays||[]).map(day=>weekdays[day]).filter(Boolean).join('、')||'每天';
    const times=[...(precise.slots||[]),...(precise.custom||[]).map(([start,end])=>`${start}-${end}`)].join('、');
    return [days,times].filter(Boolean).join(' ');
  };
  const hasContent = entry => typeof entry==='string'?entry.trim():entry?.analysis||entry?.text?.trim()||fileNames(entry?.attachments);
  function inheritedSupplementsMarkup(supplements){
    return supplements.map((entry,index)=>hasContent(entry)?renderHistoryEntry(entry,
      {round:entry?.round??index+1,removeIndex:index}):'').join('');
  }
  function readInheritedSupplements(host,supplements){
    return [...host.querySelectorAll('[data-inherited-supplement]')].map(block=>supplements[Number(block.dataset.inheritedSupplement)]);
  }
  function isPlaceholderChangeRequirement(requirement){
    const text=String(requirement??'').trim();
    const content=text.replace(/[^\p{L}\p{N}]/gu,'');
    return !/\p{L}/u.test(content)||/^(.)\1+$/u.test(content)||
      /^(?:待定|测试|变更|调整|改一下|请调整|随便|随便填|不确定|不知道|无|暂无|换老师|更换老师|修改时间)\d*$/u.test(content)||
      /^[a-z\d]{1,5}$/i.test(content);
  }
  const isDateGuidanceIssue=issue=>['start','end','date','dates'].includes(issue?.category)||
    /开结课日期|开课日期|结课日期|最晚结课/.test(issue?.text||String(issue||''));
  function followupGuidanceMarkup(issues=[],{includeDates=false,fixedDates=false}={}){
    const guidance=issues.map(issue=>String(issue.text||issue).replace(/^s*d+[、.．]s*/,'').trim()).filter(Boolean);
    if(includeDates)guidance.push(
      '请填写学生最早可以开始上课的日期。',
      fixedDates?'请填写不早于开课日期的结课日期。':'有最晚结课日期时，选择「指定结课日期」并填写日期，结课日期须不早于开课日期。没有截止日期时，选择「排完全部课程结束」，无需填写结课日期。');
    return guidance.length?'<div class="analysis-followup-guidance"><ol>'+[...new Set(guidance)].map(text=>'<li>'+esc(text)+'</li>').join('')+'</ol><span aria-hidden="true">AI✦</span></div>':'';
  }
  function renderHistoryEntry(entry,{round,showImages=false,removeIndex}={}){
    const content=typeof entry==='string'?entry:entry?.text;
    const attachments=entry?.attachments||[];
    const supplement=round!==undefined;
    const imageFiles=showImages||supplement?attachments.filter(file=>file?.imageId):[];
    const files=fileNames(imageFiles.length?attachments.filter(file=>!file?.imageId):attachments);
    const images=supplement?imageFiles.map(file=>
      `<button type="button" class="requirement-image-preview-trigger" data-requirement-image="${esc(file.imageId)}" aria-label="预览图片 ${esc(file.name)}">${esc(file.name||'预览图片')}</button>`).join(''):
      imageFiles.map(file=>
      `<div class="requirement-image-thumb"><img class="self-class-requirement-image" data-self-class-image="${esc(file.imageId)}" alt="${esc(file.name)}" hidden><small class="requirement-history-files">${esc(file.name)}</small></div>`).join('');
    const media=`${files?`<p class="requirement-history-files">${esc(files)}</p>`:''}${images?`<div class="self-class-requirement-images">${images}</div>`:''}`;
    const reply=esc(content||(files||images?'':'--'));
    if(round!==undefined){
      const title=`智能分析${esc(round)}`;
      const removable=removeIndex!==undefined;
      return `<div class="requirement-history-entry is-supplement requirement-analysis-card"${removable?` data-inherited-supplement="${removeIndex}"`:''}>
        <strong class="requirement-analysis-card-title">${title}</strong>
        ${removable?`<button type="button" data-remove-inherited-supplement aria-label="删除${title}" title="删除这轮补充要求">×</button>`:''}
        <p><strong>分析结果：</strong>${esc(entry?.analysis||'--')}</p>
        <p><strong>补充要求：</strong>${reply}</p>
        ${media}</div>`;
    }
    return `<div class="requirement-history-entry is-original">${content||!files&&!images?`<p>${reply}</p>`:''}${media}</div>`;
  }
  function historyMarkup(label,{text='',attachments=[],supplements=[],descriptionList=false,previewStudentSchedule=false,showImages=false}={}){
    const heading=descriptionList?'dt':'strong';
    const body=descriptionList?'dd':'div';
    const preview=previewStudentSchedule?window.studentTimetablePreview?.buttonMarkup||'':'';
    const history=supplements.filter(hasContent).map((entry,index)=>
      renderHistoryEntry(entry,{round:entry?.round??index+1,showImages})).join('');
    return `<div class="requirement-history"><${heading} class="requirement-history-title">${esc(label)}${preview}</${heading}><${body} class="requirement-history-entries">${renderHistoryEntry({text,attachments},{showImages})}${history}</${body}></div>`;
  }
  function schedulingRequirementMarkup(label,submission,supplements,{previewStudentSchedule,descriptionList,showImages,fallbackText='',fallbackAttachments=[]}={}){
    return historyMarkup(label,{
      text:submission.originalTimeRequirement??(submission.requirement||preciseDescription(submission.preciseTime)||fallbackText),
      attachments:submission.requirementAttachments??fallbackAttachments,supplements:supplements??[],previewStudentSchedule,descriptionList,showImages
    });
  }
  function schedulingTimeField(submission,supplements,options){
    const label='排课时间要求';
    return [label,schedulingRequirementMarkup(label,submission,supplements,options),{history:true}];
  }
  function changeRequirementMarkup({submission={},change={},supplements},label='变更要求'){
    return schedulingRequirementMarkup(label,
      {...submission,requirement:change.requirement||submission.requirement},supplements??change.supplements,{
        fallbackAttachments:change.requirementAttachments
      });
  }
  function fieldGroups({submission={},supplements=[],previewStudentSchedule=false,selfClassAnalysis=false,source,attribute,descriptionList=false}={}){
    const extra=submission.extra||{};
    const specifiedEnd=submission.endMode==='SPECIFIED_DATE'||(!submission.endMode&&!!submission.end);
    const scores=key=>{
      const courses=submission.selfClass?.courses||submission.courses||[];
      return courses.filter(course=>course[key]!=null&&course[key]!=='').map(course=>
        courses.length===1?String(course[key]):`${course.subject||course.name} ${course[key]}`).join('、');
    };
    return [
      {title:'排课要求',fields:[
        ['开课日期',submission.start,{compact:true}],
        ['结课日期',specifiedEnd?submission.end:'排完全部课程结束',{compact:true}],
        ...(selfClassAnalysis?[['目前分数',scores('currentGrade')],['期望分数',scores('expectedGrade')]]:[]),
        ['排课类型',submission.type,{compact:true}],
        schedulingTimeField(submission,supplements,{previewStudentSchedule,descriptionList}),
        ['老师风格',extra.teacherStyles?.join('、')],
        ['老师性别',extra.teacherGender],
        ...(source==='homeroom'&&attribute!=='变更排课单'&&!submission.selfClass?[]:
          [['目前校内进度/需要听的知识点',extra.progress,{multiline:true}]]),
        selfClassAnalysis?['其他排课要求和课程备注',extra.courseNote??extra.otherRequirement,{multiline:true}]:
          ['其他排课要求与课程备注',historyMarkup('其他排课要求与课程备注',{...otherRequirements(submission),descriptionList}),{history:true}]
      ]},
      {title:'其他信息',fields:[
        ['预计/已报名考试时间',extra.examDate],
        ['学习目的',extra.studyPurposes?.join('、')],
        ['家庭与学习关系',extra.familyRelation],
        ...(selfClassAnalysis?[['凭证',fileNames(extra.vouchers)||submission.credential,{attachment:true}]]:[])
      ]}
    ];
  }
  function selfClassDetailGroups({submission,supplements=[],descriptionList=false,showImages=false}){
    const draft=submission.selfClass||{};
    const extra=submission.extra||{};
    return [
      {title:'排课要求',fields:[
        ['开课日期',submission.start,{compact:true}],
        ['结课日期',submission.endMode==='FINISH_ALL'?'排完全部课程结束':submission.end,{compact:true}],
        schedulingTimeField(submission,supplements,{descriptionList,showImages,fallbackText:draft.description,fallbackAttachments:draft.uploaded}),
        ['其他排课要求和课程备注',otherRequirements({...submission,extra:{...extra,courseNote:extra.courseNote??draft.notes}}).text],
        ['凭证',fileNames(extra.vouchers)||submission.credential||'无',{attachment:true}]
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
  function renderStudentInformation(submission={},students){
    const primaryName=submission.studentInfo?.name||submission.student;
    const consultStudent=submission.selfClass?.consultStudent;
    const primary={...submission.studentInfo,name:primaryName,
      number:submission.studentInfo?.number||(!consultStudent||consultStudent===primaryName?submission.customerNo:'')};
    const roster=students?.length?students:submission.selfClass?.students;
    const items=roster?.length?roster.map(student=>{
      const info=typeof student==='string'?{name:student}:student;
      const details=submission.selfClass?.studentDetails?.find(item=>item.name===info?.name);
      return {...(info?.name===primary.name?primary:{}),...details,...info};
    }):[primary];
    return `<section class="ai-precheck-readonly-card ai-precheck-student-card"><h2>学生信息</h2>${items.map(student=>{
      const grade=String(student?.grade||'');
      return `<div class="ai-precheck-student-summary">
        <div><span>学生编号：</span><strong>${esc(student?.number||student?.customerNo||'--')}</strong></div>
        <div><span>学生姓名：</span><strong>${esc(student?.name||(typeof student==='string'?student:'--'))}</strong></div>
        <div><span>在读年级：</span><strong>${esc(/^\d+$/.test(grade)?grade+'年级':grade||'--')}</strong></div>
      </div>`;
    }).join('')}</section>`;
  }
  function analysisStatusMarkup(status){
    return '<span class="educator-analysis-badge" data-status="'+status+'">'+(status==='待补充'?'待确认以下信息':status)+'</span>';
  }
  function render(draft,{includeRequirements=true,includeOtherInformation=true,includeStudent=true,courseTitle='课程信息'}={}){
    const submission=draft?.submission||{};
    const consult=draft?.consult;
    const assignment=window.packageOrderAssignment;
    const order={...draft,attribute:draft?.attribute||'新增排课单'};
    const ordersForPackages=!consult&&assignment?.combined(order)?assignment.children(order):[];
    const orderPackages=consult?[]:assignment?.packages({submission})||[];
    const packages=orderPackages.length?orderPackages:(submission.packages||[]).filter(pack=>pack.name||pack.courses?.length);
    if(!packages.length&&submission.courses?.length)packages.push({name:submission.package,courses:submission.courses});
    function courseListHeading(pack,index){
      const first=pack.courses?.[0]||{};
      const renewal=draft?.source==='homeroom-renewal';
      const purchased=first.purchasedPackage??(first.isHistoricalCourse===true||['原科目续排','历史科目续排'].includes(first.kind));
      if(renewal&&purchased){
        return first.package||pack.name||'课时包';
      }
      if(renewal){
        return window.prototypeCourseCatalog?.planPackageHeading({
          name:pack.name,division:pack.division||first.division,system:pack.system||first.system,
          item:pack.item||first.item,teacherLevels:pack.teacherLevels??first.teacherLevels??first.teacherLevel
        })||pack.name||'课时包';
      }
      const existingName=draft?.orderName||draft?.course||draft?.name;
      const packageName=pack.courses?.length&&assignment?.packageName(submission,pack);
      if(packages.length>1)return ordersForPackages[index]?.course||packageName||pack.name||'排课单';
      return existingName&&(order.attribute==='变更排课单'||submission.selfClass||/-新增$/.test(existingName))
        ?existingName:packageName||existingName||'排课单';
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
      const expansion=draft?.source==='homeroom-renewal'&&(firstCourse?.isHistoricalCourse===false||['新科目预排','扩科预排','扩科科目预排'].includes(firstCourse?.kind));
      const showScore=expansion&&pack.system==='高端竞赛'&&['高阶竞赛','高端竞赛'].includes(pack.item);
      const progress=consult?window.prototypeCourseCatalog.consultProgressField({system:pack.system||firstCourse?.system,item:pack.item||firstCourse?.item}):null;
      const labels=progress?['科目','考试局','年级','模块',progress.label,'授课模式','校区','课时']:
        courseHeaders.map(label=>showScore&&label==='学生水平'?'目前成绩':label);
      const headers=labels.map(label=>`<th>${label}</th>`).join('');
      const rows=(pack.courses||[]).map(course=>{
        const values=progress?[course.subject||course.name,course.board,course.grade,course.module,course[progress.key],course.mode,course.mode==='线上'?'':course.campus,course.hours]:readCourse(course,showScore);
        return `<tr>${values.map(value=>`<td>${esc(value??'--')||'--'}</td>`).join('')}</tr>`;
      }).join('');
      const heading=consult?consultCourseGroupSummary(pack):`<div class="ai-precheck-readonly-package-name"><span aria-hidden="true">▣</span> ${esc(courseListHeading(pack,index))}</div>`;
      return `<div class="ai-precheck-readonly-package">${heading}${pack.score&&/雅思/.test(pack.name)?`<p>目前(期望)成绩：${esc(pack.score)}</p>`:''}<div class="ai-precheck-readonly-table-scroll"><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
    }).join('')||'<p>暂无课程</p>';
    const details=!includeRequirements?[]:consult?[{title:'排课要求',fields:[
      ['开课日期',submission.start],
      schedulingTimeField(submission,draft.supplements,{previewStudentSchedule:draft.previewStudentSchedule}),
      ['老师风格',submission.teacherStyles?.join('、')],['老师性别',submission.teacherGender],
      ...(consult.type==='自组班'?[]:[['目前校内进度/需要听的知识点',submission.progress]]),['其他排课要求与课程备注',submission.otherRequirement],
      ...(submission.transferReason?[['转交原因',submission.transferReason]]:[])
    ]}]:fieldGroups({...draft,selfClassAnalysis:Boolean(submission.selfClass)});
    const detailCards=details.filter(({title})=>includeOtherInformation||title!=='其他信息').map(({title,fields})=>{
      const datePair=fields[0]?.[2]?.compact
        ?`<div class="ai-precheck-detail-pair">${fields.slice(0,2).map(([label,value])=>aiPrecheckDetail(label,value,{half:true})).join('')}</div>`
        :'';
      const rows=fields.slice(datePair?2:0).map(([label,value,options])=>aiPrecheckDetail(label,value,options)).join('');
      return `<section class="ai-precheck-readonly-card ai-precheck-detail-card"><h2>${title}</h2><div class="ai-precheck-detail-list">${datePair}${rows}</div></section>`;
    }).join('');
    const basics=consult?`<section class="ai-precheck-readonly-card"><h2>基本信息</h2><div class="ai-precheck-detail-list">${[
      ['方案名称',consult.name],['方案类型',consultTypeLabel(consult.type,consult.classType)],...(consult.status===undefined?[]:[['状态',consult.status]]),['客户姓名',consult.customer],['客户编号',consultCustomerNumber(consult.number)]
    ].map(([label,value])=>aiPrecheckDetail(label,value)).join('')}</div></section>`:renderStudentInformation(submission);
    return `${includeStudent?basics:''}<section class="ai-precheck-readonly-card"><h2>${esc(courseTitle)}</h2>${packageCards}</section>${detailCards}`;
  }
  const demoAnalysisExamples={
    schedule:'每周安排1节，按老师时间安排。',
    change:'请按所选变更类型处理，调整时间时优先周六，其他安排保持不变。',
    teacher:'请更换授课老师，原上课时间保持不变。',
    shift:'每节课顺延1天。'
  };
  const demoAnalysisFailure='AI分析未通过，请输入下方的演示示例后重新提交。';
  const demoAnalysisMatch=(kind,value)=>String(value??'').trim().replace(/[。.]$/u,'')===demoAnalysisExamples[kind].replace(/。$/u,'');
  const demoAnalysisHint=(kind='schedule')=>`<p class="demo-analysis-hint">原型演示：输入「<strong>${esc(demoAnalysisExamples[kind]??demoAnalysisExamples.schedule)}</strong>」<button type="button" data-copy-analysis-example>复制</button>可进入下一步，其他内容提交后进入「待确认以下信息」。<span class="demo-analysis-copy-status" role="status"></span></p>`;
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-copy-analysis-example]');
    if(!button)return;
    const hint=button.closest('.demo-analysis-hint');
    const text=hint.querySelector('strong').textContent;
    let copied=false;
    try{
      await navigator.clipboard.writeText(text);
      copied=true;
    }catch{
      const input=document.createElement('textarea');
      input.className='demo-analysis-copy-buffer';
      input.value=text;
      input.readOnly=true;
      (button.closest('dialog[open]')||document.body).append(input);
      input.select();
      try{copied=document.execCommand('copy');}
      catch{copied=false;}
      finally{
        input.remove();
        button.focus({preventScroll:true});
      }
    }
    hint.querySelector('[role="status"]').textContent=copied?'已复制':'复制失败，请手动复制';
  });
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('[data-demo-analysis-hint]').forEach(host=>{host.innerHTML=demoAnalysisHint(host.dataset.demoAnalysisHint);});
  },{once:true});
  window.orderAnalysisSummary={demoAnalysisExamples,demoAnalysisFailure,demoAnalysisMatch,demoAnalysisHint,render,renderStudentInformation,analysisStatusMarkup,fieldGroups,selfClassDetailGroups,historyMarkup,changeRequirementMarkup,otherRequirements,preciseDescription,inheritedSupplementsMarkup,readInheritedSupplements,isDateGuidanceIssue,isPlaceholderChangeRequirement,followupGuidanceMarkup,consultTypeLabel,consultCustomerNumber,consultCourseGroupSummary};
})();
