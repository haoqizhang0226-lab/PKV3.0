(() => {
  window.studentCoverageStatus=rows=>rows.some(row=>row.required>0&&row.scheduled<=0)?'blocked':
    rows.some(row=>row.scheduled<row.required)?'partial':'pass';
  function strategyDateRange(strategy){
    const stages=strategy?.global?.stages;
    if(!stages?.length)return null;
    const end=stages.at(-1).end;
    return {start:stages[0].start,end:end??'',endMode:end==null?'FINISH_ALL':'SPECIFIED_DATE'};
  }

  function projectStrategyAnalysis(analysis,indexes,sourceCount){
    const strategy=analysis?.strategy;
    if(!Array.isArray(strategy?.courses)||strategy.courses.length!==sourceCount||!strategy.courses[0]?.stages)return analysis;
    return {...analysis,strategy:{...strategy,courses:indexes.map(index=>strategy.courses[index])}};
  }

  function schedulingAnalysisInput(submission, {requirement, supplements = [], scene = 'initial',
      change = submission.salesClassChange, preciseTime = submission.preciseTime, confirmedDates} = {}) {
    const date = value => String(value || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0] || '';
    const time = value => {
      const parts = String(value || '').match(/^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/);
      return parts ? parts[1].padStart(2, '0') + ':' + parts[2] : '';
    };
    const campusCodes={
      '雅仕校区':'yashi','鸿寿校区':'hongshou','苏州校区':'suzhou','浦东校区':'pudong','舜元中心':'shunyuan',
      '南山校区':'nanshan','望京校区':'wangjing','海淀校区':'haidian','苏悦校区':'suyue',
      '时代校区':'shidai','长安国际校区':'changan','福田校区':'futian'
    };
    const courseLocation = course => {
      const subject=course.subject||course.name;
      const structured=course.item && subject && course.board && course.mode;
      const full = course.courses_name || (!structured && course.courseName) || [course.item, subject, course.board, course.mode]
        .filter(value => value && !['--','/','不限'].includes(value)).join('-');
      const parts=String(full).match(/^(.*?)-(线上\/线下|线上|线下|OMO)(?:-(.+))?$/u);
      const mode=course.mode==='线上'||parts?.[2]==='线上'?'线上':parts?.[2];
      const site=[course.campus,course.roomCampus,parts?.[3]].find(value=>
        typeof value==='string'&&value.trim()&&!['--','/','不限'].includes(value.trim()))?.trim()||'';
      const explicitCode=course.campusCode??course.campus_code??course.campus?.code;
      const code=explicitCode??(Object.hasOwn(campusCodes,site)?campusCodes[site]:/^[a-z0-9_]+(?:-[a-z0-9_]+)*$/i.test(site)?site:'DEMO_CAMPUS');
      return {courses_name:parts?parts[1]+'-'+mode:String(full),campus:mode==='线上'?'':String(code).trim()||'DEMO_CAMPUS'};
    };
    const originalText = submission.originalTimeRequirement ?? submission.requirement ?? submission.selfClass?.description ?? '';
    const replan = change?.types?.includes('取消重排');
    const orderText = requirement ?? (scene==='initial'||replan ? originalText : change?.requirement ?? originalText);
    const types = change?.types?.length ? change.types : [change?.type];
    const subtypes = types.filter(type=>type && type!=='非换老师');
    const checking = scene === 'conditionCheck';
    const targetCourses = (submission.courses || []).map(course=>({...course,coursesUid:course.courseUid??course.coursesUid,courses_hours:course.courseHours??course.courses_hours}));
    const usedUids = new Set(targetCourses.map(course => course.coursesUid));
    function courseUid(course, index) {
      if (course.coursesUid != null && course.coursesUid !== '') return course.coursesUid;
      let value = 'course-' + (index + 1);
      while (usedUids.has(value)) value += '-demo';
      usedUids.add(value);
      return value;
    }
    const business = checking ? {
      change_type: [...new Set((subtypes.length?subtypes:types).map(type=>['teacher','更换老师','变更老师'].includes(type)?'换老师':type))].join('/'),
      change_text: String(orderText)
    } : {
      courses: targetCourses.map((course,index) => ({
        coursesUid: courseUid(course,index),
        ...courseLocation(course), courses_hours: Number(course.courses_hours ?? course.course_hours ?? course.hours)
      })),
      order_text: [...new Set([orderText, preciseTime && (scene==='initial'||replan) ? preciseDescription(preciseTime) : ''].filter(Boolean))].join('\n'),
      start: date(submission.start),
      end: submission.endMode === 'SPECIFIED_DATE' ? date(submission.end) : 'UNTIL_COMPLETE'
    };
    if (scene === 'change') business.original_lessons = (change?.original || submission.originalLessons || submission.original_lessons || []).map(lesson => {
      const [from,to] = String(lesson.time || lesson.slot || '').split(/\s*[-‐‑‒–—−~～至]\s*/u);
      return {
        ...courseLocation({...lesson, courseName:lesson.courseName || lesson.course?.name || lesson.course}),
        lesson_date: date(lesson.lessonDate || lesson.lesson_date || lesson.date),
        start_time: time(lesson.start_time || lesson.startTime || lesson.start) || time(from),
        end_time: time(lesson.end_time || lesson.endTime || lesson.end) || time(to)
      };
    });
    const attachments = (scene==='initial'?null:change?.attachments) ?? submission.requirementAttachments ?? (scene==='initial'?submission.selfClass?.uploaded:null) ?? [];
    const followups = supplements.map(entry => typeof entry === 'string' ? {text:entry} : entry)
      .filter(entry => (entry?.supplementText??entry?.supplement_text??entry?.text)?.trim() || entry?.attachments?.length)
      .map((entry,index) => ({
        supplementOrder:index+1,
        confirmationMessage:typeof (entry.confirmationMessage ?? entry.confirmation_message ?? entry.analysis) === 'string' ? (entry.confirmationMessage ?? entry.confirmation_message ?? entry.analysis) : '',
        supplementText:entry.supplementText ?? entry.supplement_text ?? entry.text ?? '',
        attachments:entry.attachments || []
      }));
    return {scene,business:window.arkSchedulingTransport.toWire(business),attachments,supplements:followups,
      ...(!checking&&(scene==='initial'||replan)&&confirmedDates&&{confirmedDates})};
  }
  window.startDemoSchedulingAnalysis=(submission,options)=>{
    const input=schedulingAnalysisInput(submission,options);
    const finish=window.schedulingAiCallLog?.start({scene:input.scene,source:'demo',input});
    return (status,output)=>finish?.(status,window.arkSchedulingTransport.toWire(output));
  };
  async function requestSchedulingAnalysis(submission, options = {}) {
      const input=schedulingAnalysisInput(submission,options);
      const {scene}=input;
      let prompt;
      try {
        const saved=JSON.parse(localStorage.getItem('teacher-scheduling-v32-ai-rule-settings')||'{}')?.prompts;
        prompt=window.schedulingAiRules?.promptFor(scene)??saved?.[scene]??(scene==='conditionCheck'?saved?.homeroomChange:undefined);
      } catch { /* 使用已确认的默认提示词。 */ }
      const record=window.schedulingAiCallLog?.start({scene,source:'ark',input:{...input,prompt}});
    const response=await window.arkDirect.request(input,prompt).catch(error=>{
      record?.('ERROR',{error:error.message});
      throw error;
    });
    const {audit,...result}=response;
    const output=audit?.normalized||audit?.validation?{
      '方舟原始输出':audit.output,
      ...(audit.normalized?{'转换后的排课策略':audit.normalized}:{}),
      ...(audit.validation?{'本地排课校验':audit.validation}:{})
    }:audit?.output??result;
    record?.(result.error?'ERROR':result.questions.length?'NOT_PASS':'PASS',output,audit?.input);
    if(result.error)throw Object.assign(new Error(result.error),{code:'ARK_REQUEST_FAILED'});
    if(result.strategy)result.strategy=window.arkSchedulingTransport.toWorkbench(result.strategy);
    return result;
  }
  Object.defineProperty(window,'requestSchedulingAnalysis',{configurable:true,get(){
    return window.arkDirect?.isConfigured()?requestSchedulingAnalysis:undefined;
  }});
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
    const text=[...new Set([extra.otherRequirement,extra.courseNote].filter(hasRequirementValue).map(value=>value.trim()))].join('\n');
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
  const hasRequirementValue=value=>typeof value==='string'&&Boolean(value.trim())&&!['--','—','/','时间要求字段'].includes(value.trim());
  function completeOrderRequirements(submission={}, {forceNew=false,fallbackStart}={}) {
    const extra=submission.extra||{};
    const subjects=[...new Set((submission.courses||[]).map(course=>course.subject||course.name).filter(Boolean))];
    const subjectText=subjects.join('、')||'本次课程';
    const requirement=[submission.originalTimeRequirement,submission.requirement,preciseDescription(submission.preciseTime),submission.selfClass?.description]
      .find(hasRequirementValue)||subjectText+'优先安排工作日18:30—20:30，时间冲突时可协调周末上午，按各课程目标课时排完。';
    const styles=(Array.isArray(extra.teacherStyles)?extra.teacherStyles:[extra.teacherStyles]).filter(hasRequirementValue);
    const start=[submission.start, fallbackStart].find(value=>/^\d{4}-\d{2}-\d{2}/u.test(value||''))?.slice(0,10);
    const end=hasRequirementValue(submission.end)?submission.end:'';
    return {...submission,start,end,
      endMode:end?submission.endMode||'SPECIFIED_DATE':'FINISH_ALL',
      type:forceNew||!hasRequirementValue(submission.type)?'此科目新排':submission.type,
      requirement,
      ...(submission.originalTimeRequirement!=null?{originalTimeRequirement:requirement}:{}),
      extra:{...extra,
        teacherStyles:styles.length?styles:['循序善诱'],
        teacherGender:hasRequirementValue(extra.teacherGender)?extra.teacherGender:'都可以',
        progress:hasRequirementValue(extra.progress)?extra.progress:'首节课先核对'+subjectText+'的校内进度，重点梳理薄弱知识点。',
        ...([extra.otherRequirement,extra.courseNote,submission.selfClass?.notes].some(hasRequirementValue)?{}:{otherRequirement:'首节课后反馈学习情况，再确认后续上课安排。'})
      }
    };
  }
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
  function followupGuidanceMarkup(issues=[]){
    const guidance=issues.map(issue=>String(issue.text||issue).replace(/^\s*\d{1,2}(?:[、．]|\.(?!\d))\s*/,'').trim()).filter(Boolean);
    return guidance.length?'<div class="analysis-followup-guidance"><ol>'+[...new Set(guidance)].map(text=>'<li>'+esc(text)+'</li>').join('')+'</ol><span aria-hidden="true">AI✦</span></div>':'';
  }
  function renderAnalysisAttachments(attachments){
    const icon='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5 11.5 20a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8.5-8.5"/></svg>';
    const chips=attachments.map(file=>{
      const name=typeof file==='string'?file:file?.name;
      if(!name&&!file?.imageId)return '';
      const label=esc(name||'图片附件');
      const chip=icon+'<span>'+label+'</span>';
      return file?.imageId
        ? '<button type="button" class="requirement-analysis-attachment requirement-image-preview-trigger" data-requirement-image="'+esc(file.imageId)+'" aria-label="预览图片 '+label+'">'+chip+'</button>'
        : '<span class="requirement-analysis-attachment">'+chip+'</span>';
    }).join('');
    return chips?'<div class="requirement-analysis-attachments">'+chips+'</div>':'';
  }
  function renderHistoryEntry(entry,{round,showImages=false,removeIndex}={}){
    const content=typeof entry==='string'?entry:entry?.text;
    const attachments=entry?.attachments||[];
    if(round!==undefined){
      const label='第'+esc(round)+'轮智能分析';
      const removable=removeIndex!==undefined;
      const media=renderAnalysisAttachments(attachments);
      const reply=esc(content||(media?'见附件':'本轮未填写文字回复'));
      const analysis=esc(hasRequirementValue(entry?.analysis)?entry.analysis:'本轮未保存待确认事项');
      return '<div class="requirement-history-entry is-supplement requirement-analysis-card" role="group" aria-label="'+label+'"'+
        (removable?' data-inherited-supplement="'+removeIndex+'"':'')+'>'+
        '<strong class="requirement-analysis-card-title">智能分析'+esc(round)+'</strong>'+
        (removable?'<button type="button" data-remove-inherited-supplement aria-label="删除'+label+'" title="删除这轮补充要求">×</button>':'')+
        '<div class="requirement-analysis-card-copy"><p><strong class="requirement-analysis-confirmation-label">待确认事项：</strong>'+analysis+'</p>'+
        '<p><strong>补充排课要求：</strong>'+reply+'</p></div>'+
        media+'<span class="requirement-analysis-card-watermark" aria-hidden="true">AI</span></div>';
    }
    const imageFiles=showImages?attachments.filter(file=>file?.imageId):[];
    const files=fileNames(imageFiles.length?attachments.filter(file=>!file?.imageId):attachments);
    const images=imageFiles.map(file=>
      '<div class="requirement-image-thumb"><img class="self-class-requirement-image" data-self-class-image="'+esc(file.imageId)+'" alt="'+esc(file.name)+'" hidden><small class="requirement-history-files">'+esc(file.name)+'</small></div>').join('');
    const media=(files?'<p class="requirement-history-files">'+esc(files)+'</p>':'')+
      (images?'<div class="self-class-requirement-images">'+images+'</div>':'');
    return '<div class="requirement-history-entry is-original">'+(content||!media?'<p>'+esc(content||'--')+'</p>':'')+media+'</div>';
  }
  function historyMarkup(label,{text='',attachments=[],supplements=[],descriptionList=false,previewStudentSchedule=false,showImages=false,includeOriginal=true}={}){
    const heading=descriptionList?'dt':'strong';
    const body=descriptionList?'dd':'div';
    const preview=previewStudentSchedule?window.studentTimetablePreview?.buttonMarkup||'':'';
    const history=supplements.filter(hasContent).map((entry,index)=>
      renderHistoryEntry(entry,{round:entry?.round??index+1,showImages})).join('');
    const entries=includeOriginal?renderHistoryEntry({text,attachments},{showImages})+history:
      history||'<p class="requirement-history-entry">暂无智能分析记录</p>';
    return `<div class="requirement-history">${label||preview?`<${heading} class="requirement-history-title">${esc(label)}${preview}</${heading}>`:''}<${body} class="requirement-history-entries">${entries}</${body}></div>`;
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
  function changeRequirementText({submission={},change={},supplements}={}){
    const original=[change.requirement,submission.originalTimeRequirement,submission.requirement].find(hasRequirementValue);
    if(original)return original;
    const reply=(supplements??change.supplements??[]).findLast(entry=>{
      const text=typeof entry==='string'?entry:entry?.text;
      return hasRequirementValue(text)&&!isPlaceholderChangeRequirement(text);
    });
    if(reply)return typeof reply==='string'?reply:reply.text;
    const types=[...(change.types||[]),change.type].filter(Boolean).join('、');
    if(/取消重排/.test(types))return '取消所选原课节，按学生和老师共同可用的时段重新排课。';
    if(/取消课节/.test(types))return '取消所选课节，其余课节保持原安排。';
    if(/(?:换老师|变更老师|teacher)/.test(types))return '为所选课节更换符合任教要求的老师，优先保留原上课时段。';
    if(/(?:时间|time)/.test(types))return '将所选课节调整到学生和原授课老师共同空闲的时段，其他安排保持不变。';
    if(/(?:校区|教室|授课模式|时长)/.test(types))return '按已选变更类型调整所选课节，其他安排保持不变。';
    return '调整所选课节，优先保留原课程和授课安排，具体变更以确认结果为准。';
  }
  function changeRequirementMarkup(order,label='变更要求',{showImages=false}={}){
    const {submission={},change={},supplements}=order;
    return historyMarkup(label,{text:changeRequirementText(order),showImages,
      attachments:change.requirementAttachments??submission.requirementAttachments,
      supplements:supplements??change.supplements
    });
  }
  function fieldGroups({submission={},supplements=[],previewStudentSchedule=false,selfClassAnalysis=false,source,attribute,start,created,descriptionList=false}={}){
    if(source!=='homeroom-renewal')submission=completeOrderRequirements(submission,{fallbackStart:start||created});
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
        selfClassAnalysis?['其他排课要求和课程备注',[extra.courseNote,extra.otherRequirement,submission.selfClass?.notes].find(hasRequirementValue),{multiline:true}]:
          ['其他排课要求与课程备注',historyMarkup('其他排课要求与课程备注',{...otherRequirements(submission),descriptionList}),{history:true}]
      ]},
      {title:'其他信息',fields:[
        ['预计/已报名考试时间',hasRequirementValue(extra.examDate)?extra.examDate:'暂无考试安排'],
        ['学习目的',extra.studyPurposes?.filter(hasRequirementValue).join('、')||'暂未填写'],
        ['家庭与学习关系',hasRequirementValue(extra.familyRelation)?extra.familyRelation:'暂未填写'],
        ...(selfClassAnalysis?[['凭证',fileNames(extra.vouchers)||submission.credential,{attachment:true}]]:[])
      ]}
    ];
  }
  function selfClassDetailGroups({submission,supplements=[],descriptionList=false,showImages=false}){
    submission=completeOrderRequirements(submission);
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
  function latestAnalysisRequirement(original,supplements=[]){
    const latest=supplements.findLast(entry=>typeof entry==='string' ? entry.trim() : entry?.text?.trim()||entry?.attachments?.length);
    return typeof latest==='string' ? latest : latest ? latest.text||'' : original;
  }
  const demoAnalysisHint=(kind='schedule')=>`<p class="demo-analysis-hint">演示示例：<strong>${esc(demoAnalysisExamples[kind]??demoAnalysisExamples.schedule)}</strong><button type="button" data-copy-analysis-example>复制</button> 使用示例可直接通过分析。${window.requestSchedulingAnalysis?'其他内容提交后由 AI 分析。':''}<span class="demo-analysis-copy-status" role="status"></span></p>`;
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
  window.orderAnalysisSummary={schedulingAnalysisInput,strategyDateRange,projectStrategyAnalysis,demoAnalysisExamples,demoAnalysisFailure,demoAnalysisMatch,latestAnalysisRequirement,demoAnalysisHint,render,renderStudentInformation,analysisStatusMarkup,fieldGroups,selfClassDetailGroups,historyMarkup,changeRequirementText,changeRequirementMarkup,otherRequirements,preciseDescription,inheritedSupplementsMarkup,readInheritedSupplements,isDateGuidanceIssue,isPlaceholderChangeRequirement,followupGuidanceMarkup,completeOrderRequirements,consultTypeLabel,consultCustomerNumber,consultCourseGroupSummary};
})();
