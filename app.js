(() => {
  'use strict';

  const packageAssignment=window.packageOrderAssignment;
  const demoAnalysis=window.orderAnalysisSummary;
  const flowOrder=(()=>{
    try{
      const prefix='#flow-order=';
      if(location.hash.startsWith(prefix)){
        const order=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
        const query=new URLSearchParams(location.search);
        if(String(order?.id).startsWith('change-')&&!query.has('embed-homeroom-supplement')&&!query.has('active-combined-schedule')){
          const latest=window.classChangeOrders.read().find(item=>item.id===(order.combinedOrderId||order.id));
          if(latest){
            const current=order.packageIndex==null?latest:packageAssignment.children(latest).find(child=>child.packageIndex===order.packageIndex);
            if(current)return packageAssignment.apply(current);
          }
        }
        if(order?.submission&&Array.isArray(order.submission.courses))return packageAssignment.apply(order);
      }
      const saved=JSON.parse(localStorage.getItem('teacher-scheduling-v3-full-flow-orders')||'[]');
      return (Array.isArray(saved)?saved.find(order=>order?.submission&&Array.isArray(order.submission.courses)):null)
        ||{id:1,course:'授课反馈产品验收-英联邦学科-ALEVEL-商务&会计-1v1-新增',...window.smartSchedulingV3DemoOrder};
    }catch{return {id:1,course:'授课反馈产品验收-英联邦学科-ALEVEL-商务&会计-1v1-新增',...window.smartSchedulingV3DemoOrder}}
  })();
  const flowSubmission=flowOrder?.submission;
  const analysisReviewPreview=window.parent!==window&&new URLSearchParams(location.search).has('analysis-review');
  const scopedCombinedScheduling=flowOrder?.combinedScheduleScope===true&&new URLSearchParams(location.search).has('active-combined-schedule');
  const renewalPreview=flowOrder?.source==='homeroom-renewal';
  const renewalOperationView=renewalPreview&&new URLSearchParams(location.search).has('view-renewal');
  const launchRenewalFormal=renewalOperationView&&new URLSearchParams(location.search).has('launch-renewal-formal');
  const homeroomOrderDetail=new URLSearchParams(location.search).has('embed-homeroom-order-detail');
  const homeroomScheduling=homeroomOrderDetail&&window.parent!==window&&
    new URLSearchParams(location.search).has('open-homeroom-schedule');
  const resumeHomeroomScheduling=homeroomScheduling&&new URLSearchParams(location.search).has('resume-homeroom-schedule');
  const notifyHomeroomOrder=kind=>window.parent.postMessage({kind},location.protocol==='file:'?'*':location.origin);
  const lessonChange=flowOrder?.source==='homeroom-change'&&new URLSearchParams(location.search).has('embed-homeroom-supplement')?flowOrder.change:null;
  const submittingTeacherChange=lessonChange?.type==='teacher'&&new URLSearchParams(location.search).has('submit-teacher-change');
  const changeWithoutDateFollowup=flowOrder.source==='advisor'&&(flowOrder.attribute||flowOrder.property)==='变更排课单'||
    flowOrder.source==='homeroom-change'&&(flowOrder.change?.type==='teacher'||
      flowOrder.change?.types?.some(type=>['换老师','更换老师','变更老师'].includes(type)));
  const singleLessonChange=Boolean(lessonChange&&!lessonChange.batch&&lessonChange.original?.length===1);
  const smartReplan=Boolean(lessonChange?.dateRange&&lessonChange.types?.includes('取消重排'));
  const smartTimeChange=lessonChange?.type==='duration-replan'&&lessonChange.types?.includes('修改时间');
  const smartScheduleChange=smartReplan||smartTimeChange;
  const singleTimeChange=singleLessonChange&&(smartTimeChange||lessonChange.type==='time');
  const singleSmartChange=smartScheduleChange&&singleLessonChange;
  const singleTimeChangeWithoutIntake=smartTimeChange&&singleLessonChange&&!lessonChange.dateRange;
  const defaultReplanTiming=text=>!text||/^(?:无|无特殊要求|没有特殊要求|时间不限|按老师时间安排)[。！!]*$/u.test(text);
  const manualScheduleChange=Boolean(lessonChange?.manualSchedule);
  const batchManualTimeChange=Boolean(lessonChange?.batchTime&&manualScheduleChange);
  const batchAiTimeChange=Boolean(lessonChange?.batchTime&&smartTimeChange);
  const managedScheduleChange=smartScheduleChange||manualScheduleChange;
  const changeAnalysisReview=submittingTeacherChange||singleLessonChange||smartScheduleChange;
  const demoRequirementKind=()=>submittingTeacherChange||lessonChange?.type==='teacher'?'teacher':lessonChange?.type==='time'&&!smartScheduleChange?'shift':'schedule';
  const changeSupplements=Array.isArray(flowOrder.supplements)?[...flowOrder.supplements]:[];
  let completedSmartChange=false;
  let formalOrderPublished=(packageAssignment.combined(flowOrder)?packageAssignment.summarize(flowOrder):flowOrder).status==='已完成';
  let replanConflictMessage='';
  let pendingTimeChange;
  let canConfirmTimeChange=false;
  let conflictPage=1;
  let conflictPageSize=10;
  let conflictDescending=false;
  let conflictKind='';
  const conflictKinds=['老师课次','老师休假','教师校区','教师无缝连排','当天课时超量','老师授课清单',
    '预约教室时间','教室课次','学生时间','早晚课冲突','保留时段冲突'];
  let previousChangeText=(flowOrder?.supplements||[]).map(item=>item.text).filter(Boolean).join('\n');
  const previousChangeFiles=new Set();
  const homeroomSupplement=window.parent!==window&&(flowOrder?.source==='homeroom'||renewalPreview||lessonChange)&&
    new URLSearchParams(location.search).has('embed-homeroom-supplement');
  const homeroomNewOrder=flowOrder?.source==='homeroom'&&
    (homeroomSupplement||homeroomOrderDetail&&flowSubmission?.schedulingHandler==='self');
  const educatorRenewalOperation=renewalPreview&&new URLSearchParams(location.search).has('educator-renewal-operation');
  const homeroomScheduleView=(homeroomSupplement||homeroomOrderDetail)&&!educatorRenewalOperation;
  const studentNumber=flowSubmission?.customerNo||flowSubmission?.studentInfo?.number;
  const lockedSlotChoices=new Map();
  const lockedSlotModes=new Set();
  let activeSlotLocks=window.studentSlotLocks.active();
  const teacherHasActiveLock=(lock,teacher,day)=>lock.date===day&&lock.expiresAt>Date.now()&&
    window.studentSlotLocks.sameTeacher(lock.teacher,teacher);
  const slotIsHeld=(teacher,day,time)=>activeSlotLocks.some(lock=>
    teacherHasActiveLock(lock,teacher,day)&&changeSlotsConflict(day,time,lock));
  const otherStudentHasLock=(lock,teacher,day)=>lock.student!==studentNumber&&teacherHasActiveLock(lock,teacher,day);
  function notifyHomeroomSupplement(kind,data={}){
    window.parent.postMessage({kind,...data},(renewalPreview||lessonChange)&&location.protocol==='file:'?'*':location.origin);
  }
  window.currentEducatorFlowOrder = flowOrder;
  const consultPreview=Boolean(flowOrder?.consultPreview);
  const educatorConsultScheduling=consultPreview&&flowOrder.educatorConsultScheduling===true;
  const salesAdvisorConsult=consultPreview&&flowOrder.salesAdvisorConsult===true;
  const notifyConsultParent=data=>window.parent.postMessage(data,location.protocol==='file:'?'*':location.origin);
  const sharedConsultApprovalFlow=salesAdvisorConsult||educatorConsultScheduling;
  let consultAnalysisFailures=Number(flowOrder.analysisFailures)||0;
  let homeroomAnalysisFailures=0;
  if(consultPreview&&flowOrder.wecomMobile)document.body.classList.add('wecom-mobile-picker');
  const consultTeacherDetail=consultPreview&&flowOrder.consultTeacherDetail;
  const consultApprovalDetail=consultPreview&&flowOrder.consultApprovalDetail;
  const consultTeacherResume=consultPreview&&(window.frameElement?.consultTeacherResume||flowOrder.consultTeacherResume);
  const consultPlanEdit=educatorConsultScheduling&&(window.frameElement?.consultPlanEdit||flowOrder.consultPlanEdit);
  const specialLessonType=value=>{
    const match=String(value??'').trim().match(/^(?:1v1\s*)?(试听|诊断)(?:课|排课单|课排课单)?$/i);
    return match?.[1]||'';
  };
  const consultRequirementType=consultPreview&&String(flowOrder.consultType||'').trim();
  const consultExtraTeacherField={
    '试听':'trial','诊断':'diagnosis','自组':'selfOrganized','自组班':'selfOrganized'
  }[specialLessonType(consultRequirementType)||consultRequirementType];
  const conditionalTeacherFields=['trial','diagnosis','selfOrganized','position'];
  const approvalLessonType=course=>consultPreview
    ?specialLessonType(flowOrder.consultType)
    :[course.classType,flowSubmission?.classType,flowSubmission?.type,flowOrder.type].map(specialLessonType).find(Boolean)||'';
  function canUseTeacherRequirement(key,course){
    if(!conditionalTeacherFields.includes(key))return true;
    if(consultPreview)return key===consultExtraTeacherField;
    const lessonType=approvalLessonType(course);
    if(lessonType)return key===(lessonType==='试听'?'trial':'diagnosis');
    return key==='selfOrganized'&&Boolean(flowSubmission?.selfClass||[course.classType,flowOrder.type].some(value=>/自组/.test(value||'')));
  }
  function teacherLessonQualification(course,name){
    const type=approvalLessonType(course);
    if(!type)return {allowed:true,approval:''};
    const profile=teacherProfiles[name];
    const key=type==='试听'?'trial':'diagnosis';
    const approval=profile?.[key+'Approval']?type:'';
    return {allowed:Boolean(approval||profile?.[key]),approval};
  }
  function canSelectTeacher(course,name){
    if(teacherLessonQualification(course,name).allowed)return true;
    notify(`所选老师不能带${approvalLessonType(course)}课，请更换老师`);
    return false;
  }
  const isChangeFormalOrder=(flowOrder.attribute||flowOrder.property)==='变更排课单'||Array.isArray(flowOrder.change?.original);
  const awaitingEducatorAnalysis=isChangeFormalOrder&&flowOrder.transferredToEducator&&!flowOrder.strategyAnalysis?.educatorReviewed&&
    ['待分配','处理中'].includes(flowOrder.status);
  const submittedStrategy=awaitingEducatorAnalysis?null:flowOrder?.strategyAnalysis?.strategy;
  // Older submitted orders were saved with a creation time and supplement history before analysis status was stored.
  const legacySubmittedOrder=Number.isInteger(flowOrder?.id)&&!!flowOrder.created&&Array.isArray(flowOrder.supplements);
  const hasUnresolvedPrecheck=!!flowOrder?.precheckIssues?.length&&!flowOrder?.supplements?.length;
  const strategyAnalysisStatus=awaitingEducatorAnalysis?'NOT_STARTED':flowOrder?.strategyAnalysis?.status
    ||(submittedStrategy?'SUCCESS':hasUnresolvedPrecheck?'BUSINESS_FAILED':legacySubmittedOrder?'SUCCESS':'NOT_STARTED');
  const flowStudentName=flowSubmission?.student||flowSubmission?.studentInfo?.name||(flowSubmission?'--':'托福组合排课测试学生');
  const packageClassPrefix=(pack,withStudent=true)=>[withStudent?flowStudentName:'',pack.system||'',pack.item||'',(pack.courses||[]).map(course=>course.name).join('&')].filter(Boolean).join('-');
  const changeTypes=flowOrder.change?.types||[];
  const replacesTeacher=flowOrder.change?.type==='teacher'||changeTypes.some(type=>['换老师','更换老师','变更老师'].includes(type));
  const keepsOriginalTeachers=isChangeFormalOrder&&!replacesTeacher&&(changeTypes.includes('非换老师')||
    changeTypes.some(type=>/^变更(?:授课模式|上课时间|校区|教室|时长)$/.test(type)));
  const isNewFormalOrder=!consultPreview&&!renewalPreview&&flowOrder.attribute==='新增排课单';
  const flowOrderTitle=scopedCombinedScheduling||flowOrder.attribute==='变更排课单'?flowOrder.course:isNewFormalOrder
    ? (packageAssignment.combined(flowOrder)?packageAssignment.combinedOrderName(flowOrder):packageAssignment.apply(flowOrder).course)
    : renewalPreview?flowOrder.course:flowSubmission?(flowSubmission.packages?.length?flowSubmission.packages.map((pack,pi)=>packageClassPrefix(pack,pi===0)).join('/')+'-1V1':flowOrder.course||`${flowStudentName}-${flowSubmission.courses.map(course=>course.name).join('&')}-1v1`):'托福听说读写组合排课-1v1';
  const savedStrategyDates=demoAnalysis.strategyDateRange(submittedStrategy);
  const flowFinishesAll=(savedStrategyDates?.endMode??flowSubmission?.endMode)==='FINISH_ALL';
  const defaultOrderDates={start:savedStrategyDates?.start||flowSubmission?.start||'2026-09-01',
    end:flowFinishesAll?'':savedStrategyDates?.end||flowSubmission?.end||'2026-12-30'};
  const orderDates={...defaultOrderDates};
  const endRules=['指定结课日期','排完全部课程结束'];
  const normalizeOrderEndRule=value=>value==='按开结课日期排课'?endRules[0]:value==='排完课程为止'?endRules[1]:endRules.includes(value)?value:endRules[0];
  const scheduleTimezoneOptions=[
    ['Asia/Shanghai','中国 · 北京'],
    ['Europe/London','英国 · 伦敦'],
    ['America/New_York','美国 · 纽约'],
    ['America/Los_Angeles','美国 · 洛杉矶'],
    ['Australia/Sydney','澳大利亚 · 悉尼'],
    ['Asia/Tokyo','日本 · 东京'],
    ['Asia/Singapore','新加坡'],
    ['Asia/Dubai','阿联酋 · 迪拜']
  ];
  const archivedOrderText = '写作30课时：单节可用2、1.5或1课时；9月每周固定1节，固定周一18:30—20:30；10月、11月每周可排2—3节，优先周三、周四10:30—12:30，10月23日全天不可排，周五18:30—20:30不可排；12月排完剩余课时。听力30课时：9月每周1—2节，优先周中08:20—10:20；10月每周1—2节，优先周三、周四10:30—12:30；12月排完剩余课时。口语30课时：9月每两周1—2节，固定周二10:30—12:30；10月每两周1—2节，优先周三、周四10:30—12:30；11月至12月每周1—2节，优先周六、周日08:20—10:20。阅读30课时：9月每两周1节，优先周二、周四13:30—15:30；10月、11月每两周1—2节，优先周中13:30—15:30；12月排完剩余课时。10月1日至7日全天不可排；10月8日至10日早课（08:20—10:20）不可排。';
  const orderText=flowSubmission?((isChangeFormalOrder&&!changeTypes.includes('取消重排')?flowOrder.change?.requirement:'')||flowSubmission.originalTimeRequirement||flowSubmission.requirement||flowSubmission.selfClass?.description||'--'):archivedOrderText;
  const templateCourses = [
    { id:'writing', name:'托福-写作-线下', hours:30, lessonOptions:[2,1.5,1], mode:'线下', campus:'雅仕校区', tags:['严格严肃','循序善诱'], history:[['郑扬扬(VA000755)','当前'],['荷超(VA000144)','历史'],['崔昕瑜(VA001736)','历史']], ai:'单节可用2、1.5或1课时，优先按最长课节安排。9月每周固定1节，固定周一18:30—20:30。9月首周从周二开始，无周一固定时段，首周目标为0节；10—11月每周2—3节，优先周三、周四上午；10月23日全天不可排，周五18:30—20:30不可排；12月排完剩余课时。', segments:[['2026-09-01','2026-09-30','每周固定1节','固定周一18:30—20:30'],['2026-10-08','2026-11-30','每周2—3节','优先周三、周四10:30—12:30'],['2026-12-01','2026-12-30','排完剩余课时','不限制']], funnel:[326,29,12,6,3], candidates:[
      { name:'郑扬扬(VA000755)', relation:'当前授课老师', slots:24, periods:[['9月固定周一',4,6],['10—11月周频次',7,11],['截止前累计',15,24]], preference:89, reason:'固定周一全部覆盖，最紧周期仍有2个可替换时段。' },
      { name:'荷超(VA000144)', relation:'历史授课老师', slots:22, periods:[['9月固定周一',4,5],['10—11月周频次',7,12],['截止前累计',15,22]], preference:94, reason:'全部周期可排，但9月固定时段余量仅1个。' },
      { name:'崔昕瑜(VA001736)', relation:'历史授课老师', slots:20, periods:[['9月固定周一',4,5],['10—11月周频次',7,10],['截止前累计',15,20]], preference:85, reason:'满足总量及频次；优先时段覆盖略低。' },
      { name:'郑迪丽热巴普提(VA001688)', relation:'', slots:24, periods:[['9月固定周一',4,6],['10—11月周频次',7,11],['截止前累计',15,24]], preference:88, reason:'覆盖固定课节与后续周频次。' }
    ]},
    { id:'listening', name:'托福-听力-线下', hours:30, mode:'线下', campus:'雅仕校区', tags:['严格严肃','循序善诱'], history:[['王紫(VA001968)','当前'],['崔昕瑜(VA001736)','历史'],['夏红微(VA002413)','历史']], ai:'9月和10月每周1—2节，优先上午。11—12月在剩余有效日期内排完课程总量；老师需覆盖每周最低课节和结课前累计课节。', segments:[['2026-09-01','2026-09-30','每周1—2节','优先周中08:20—10:20'],['2026-10-08','2026-10-31','每周1—2节','优先周三、周四10:30—12:30'],['2026-11-01','2026-12-30','排完剩余课时','不限制']], funnel:[326,34,15,7,3], candidates:[
      { name:'王紫(VA001968)', relation:'当前授课老师', slots:27, periods:[['9月自然周',1,3],['10月自然周',1,4],['截止前累计',15,27]], preference:92, reason:'各自然周最低要求均可覆盖，上午优先时段较充足。' },
      { name:'夏红微(VA002413)', relation:'历史授课老师', slots:25, periods:[['9月自然周',1,2],['10月自然周',1,4],['截止前累计',15,25]], preference:97, reason:'优先时段覆盖高；9月有一周的可替换时段较少。' },
      { name:'崔昕瑜(VA001736)', relation:'历史授课老师', slots:23, periods:[['9月自然周',1,2],['10月自然周',1,3],['截止前累计',15,23]], preference:84, reason:'能够排满课程，部分课节需使用普通可排时段。' }
    ]},
    { id:'speaking', name:'托福-口语-线下', hours:30, mode:'线下', campus:'雅仕校区', tags:['严格严肃','循序善诱'], history:[['王紫(VA001968)','当前'],['姜雪竹(VA002901)','历史']], ai:'9月每两周1—2节，周二10:30—12:30为固定时段；10月每两周1—2节，优先周三、周四上午；11月至12月每周1—2节，优先周末早课。', segments:[['2026-09-01','2026-09-30','每两周1—2节','固定周二10:30—12:30'],['2026-10-08','2026-10-31','每两周1—2节','优先周三、周四10:30—12:30'],['2026-11-01','2026-12-30','每周1—2节','优先周六、周日08:20—10:20']], funnel:[326,31,13,5,3], candidates:[
      { name:'姜雪竹(VA002901)', relation:'历史授课老师', slots:23, periods:[['9月固定周二',4,6],['10月双周频次',3,5],['11—12月周频次',1,3]], preference:91, reason:'每个固定周二均可授课，双周频次与周频次均有安全余量。' },
      { name:'王紫(VA001968)', relation:'当前授课老师', slots:24, periods:[['9月固定周二',4,5],['10月双周频次',3,7],['11—12月周频次',1,4]], preference:95, reason:'优先时段匹配高，但9月固定时段余量只有1个。' },
      { name:'崔昕瑜(VA001736)', relation:'', slots:21, periods:[['9月固定周二',4,5],['10月双周频次',3,5],['11—12月周频次',1,3]], preference:83, reason:'可完成全量课程；周末优先时段覆盖较少。' }
    ]},
    { id:'reading', name:'托福-阅读-线下', hours:30, mode:'线下', campus:'雅仕校区', tags:['严格严肃','循序善诱'], history:[['郑扬扬(VA000755)','当前'],['杨红艳(VA001642)','历史'],['姜雪竹(VA002901)','历史']], ai:'9月每两周1节，优先周二或周四13:30—15:30；10月、11月每两周1—2节，优先工作日下午；12月排完剩余课时。双周以要求开始日期所在自然周为第一周，不拆成每周目标。', segments:[['2026-09-01','2026-09-30','每两周1节','优先周二、周四13:30—15:30'],['2026-10-08','2026-11-30','每两周1—2节','优先周中13:30—15:30'],['2026-12-01','2026-12-30','排完剩余课时','不限制']], funnel:[326,27,11,5,3], candidates:[
      { name:'杨红艳(VA001642)', relation:'历史授课老师', slots:25, periods:[['9月自然双周',1,3],['10—11月自然双周',2,5],['截止前累计',15,25]], preference:88, reason:'双周与双周最低要求均覆盖，最紧周期余量2个。' },
      { name:'郑扬扬(VA000755)', relation:'当前授课老师', slots:26, periods:[['9月自然双周',1,2],['10—11月自然双周',2,5],['截止前累计',15,26]], preference:91, reason:'总交集较多，但首个双周只有1个可替换时段。' },
      { name:'姜雪竹(VA002901)', relation:'历史授课老师', slots:22, periods:[['9月自然双周',1,2],['10—11月自然双周',2,4],['截止前累计',15,22]], preference:85, reason:'全程可排；部分下午优先时段需用普通时间替代。' }
    ]}
  ];
  const consultPackageName=course=>course.package||[course.system,course.item].filter(Boolean).join('/')||'课程';
  const flowPackages=consultPreview
    ?[...Map.groupBy(flowSubmission?.courses||[],consultPackageName)].map(([name,courses])=>({name,courses}))
    :packageAssignment.packages(flowOrder);
  const courseSources=consultPreview?flowSubmission?.courses?.map(course=>({...course,package:consultPackageName(course)})):
    !lessonChange&&flowPackages.length?flowPackages.flatMap(pack=>pack.courses.map(course=>({
    ...course,system:course.system||pack.system,item:course.item||pack.item,classNumber:course.classNumber||pack.classNumber||pack.classNo
  }))):flowSubmission?.courses;
  const normalizeChangeCourseName=value=>String(value??'').trim().toLowerCase().split(/[-–—－]/).map(part=>part.trim()).filter(Boolean).join('-');
  function originalTeachersFor(source,name){
    if(!keepsOriginalTeachers||homeroomSupplement||homeroomOrderDetail)return [];
    const subject=normalizeChangeCourseName(source.subject||source.name);
    const teachers=[];
    for(const lesson of flowOrder.change?.original||[]){
      if(source.classNumber&&(lesson.classNumber||lesson.classNo)&&source.classNumber!==(lesson.classNumber||lesson.classNo))continue;
      const label=normalizeChangeCourseName(lesson.course?.name||lesson.course);
      const parts=label.split('-');
      const exact=label&&label===normalizeChangeCourseName(name);
      if(!exact&&(!subject||!parts.includes(subject)))continue;
      if(!exact&&parts.length>=4&&[source.board,source.mode].some(value=>value&&value!=='--'&&!parts.includes(normalizeChangeCourseName(value))))continue;
      const teacher=String(lesson.teacher?.name||lesson.teacher||'').trim();
      const id=lesson.teacher?.id||lesson.teacherId;
      const display=id&&!/[（(]/.test(teacher)?`${teacher}(${id})`:teacher;
      if(teacher&&!['无','--','—'].includes(teacher)&&!teachers.some(item=>window.studentSlotLocks.sameTeacher(item,display)))teachers.push(display);
    }
    return teachers;
  }
  const courses=courseSources?courseSources.map((source,index)=>{
    const template=templateCourses[index%templateCourses.length];
    const historical=String(source.historicalTeacher||'').split(/[、，,]/).map(name=>name.trim()).filter(name=>name&&!['...','--','无'].includes(name));
    const originalTimeTeacher=smartTimeChange?lessonChange.groups[index]?.teacher:null;
    if(originalTimeTeacher){
      const existing=historical.findIndex(teacher=>window.studentSlotLocks.sameTeacher(teacher,originalTimeTeacher));
      if(existing>=0)historical.splice(existing,1);
      historical.unshift(originalTimeTeacher);
    }
    const current=String(source.currentTeacher||'').trim();
    const name=source.courseName||[source.item||'ALEVEL',source.subject||source.name,source.board,source.mode].filter(Boolean).join('-');
    const originalTeachers=originalTeachersFor(source,name);
    const currentTeachers=originalTeachers.length?originalTeachers:current&&current!=='无'&&current!=='--'?[current]:[];
    const history=[...currentTeachers.map(teacher=>[teacher,'当前']),...historical.map(teacher=>[teacher,'历史'])];
    const start=flowSubmission.start||defaultOrderDates.start,end=flowFinishesAll?'':flowSubmission.end||defaultOrderDates.end;
    const demoCandidates=flowOrder.demoTeacherCandidates?.[source.subject||source.name];
    return {...template,...(demoCandidates?{candidates:demoCandidates.map((name,index)=>({name,slots:Object.values(flowOrder.demoTeacherAvailability[name]).flat().length,preference:100-index,periods:[]}))}:{}),id:source.schedulingCourseId||`course-${index+1}`,isHistoricalCourse:smartTimeChange||(source.isHistoricalCourse??historical.length>0),package:source.package||'',classType:source.classType,name,hours:Number(source.courses_hours??source.course_hours??source.hours)||10,originalTeachers,
      lessonOptions:source.lessonOptions,teacherLevels:source.teacherLevels??source.teacherLevel,system:source.system||'',item:source.item||'',purchasedPackage:source.purchasedPackage,mode:source.mode||'线下',campus:source.campus&&source.campus!=='/'?source.campus:'不限',tags:[],history,
      ai:`原排课要求：${flowSubmission.requirement||(flowSubmission.preciseTime?'按指定星期和时段排课':'未填写')}。${flowOrder.supplements?.length?`顾问补充：${flowOrder.supplements.map(item=>item.text).join('；')}。`:''}`,
      segments:[[start,end,'每周1—2节','常规']]};
  }):templateCourses;
  const flowClassGroups=flowPackages.length?(()=>{
    let offset=0;
    return flowPackages.map((pack,index)=>{
      const relatedCourses=lessonChange||consultPreview?courses.filter(course=>course.package===pack.name):
        courses.slice(offset,offset+(pack.courses?.length||0));
      offset+=pack.courses?.length||0;
      const displayName=isNewFormalOrder
        ? packageAssignment.className({...flowSubmission,className:packageAssignment.apply(flowOrder).className||flowSubmission.className},pack)
        : (pack.system||pack.item)?`${packageClassPrefix(pack)}-1V1`:(pack.name||`课程包${index+1}`);
      return {name:displayName,index:index+1,courses:relatedCourses,level:packageAssignment.packageLevel(pack)};
    });
  })():[];
  // 班级统一使用蓝色标识，不再按班级区分配色
  const classColors=Array.from({length:6},()=>['#185FA5','#E6F1FB']);
  const courseClassInfo=courseId=>{
    const gi=flowClassGroups.findIndex(group=>group.courses.some(course=>course.id===courseId));
    const color=classColors[(gi>=0?gi:0)%classColors.length];
    return {index:gi,group:gi>=0?flowClassGroups[gi]:null,color};
  };
  const teacherDepartment='唯寻上海-英联邦浦西中心-班课教学部-教学组';
  const teacherSchedulingStatus={
    '郑扬扬(VA000755)':'引导',
    '王紫(VA001968)':'可排',
    '荷超(VA000144)':'引导',
  };
  const demoCourseStatuses={
    '杨红艳(VA001642)':'待审批-新生',
    '崔昕瑜(VA001736)':'待审批-新生&老生',
    '夏红微(VA002413)':'停排-新生',
    '姜雪竹(VA002901)':'停排-老生&新生'
  };
  const courseSchedulingStatus=Object.fromEntries(courses.map(course=>[course.id,{...demoCourseStatuses}]));
  const teacherOrgInfo={
    '郑扬扬(VA000755)':{id:'union_puxi_teaching',parents:['union_puxi','union'],department:teacherDepartment},
    '郑迪丽热巴普提(VA001688)':{id:'union_puxi_teaching',parents:['union_puxi','union'],department:teacherDepartment},
    '王紫(VA001968)':{id:'union_puxi_teaching',parents:['union_puxi','union'],department:teacherDepartment},
    '姜雪竹(VA002901)':{id:'union_puxi_tutoring',parents:['union_puxi','union'],department:'唯寻上海-英联邦浦西中心-一对一教学组'},
    '荷超(VA000144)':{id:'oxmu_teaching',parents:['oxmu'],department:'唯寻上海-橡沐教学中心-教学部'},
    '崔昕瑜(VA001736)':{id:'union_puxi_teaching',parents:['union_puxi','union'],department:teacherDepartment},
    '夏红微(VA002413)':{id:'oxmu_teaching',parents:['oxmu'],department:'唯寻上海-橡沐教学中心-教学部'},
    '杨红艳(VA001642)':{id:'union_puxi_teaching',parents:['union_puxi','union'],department:teacherDepartment}
  };
  const teacherDepartmentFor=name=>window.importedTeacherRecommendation?.all.has(name)?'已导入教师':teacherOrgInfo[name]?.department||teacherDepartment;
  const teacherOrgLabels={union:'英联邦',union_puxi:'英联邦浦西',union_puxi_teaching:'浦西班课教学部',union_puxi_tutoring:'浦西一对一教学组',union_pudong:'英联邦浦东',union_suzhou:'苏州分校',oxmu:'橡沐',oxmu_teaching:'橡沐教学部',oxmu_tutoring:'橡沐辅导组'};
  const teacherOrgFullNames={
    union:'唯寻上海-英联邦',union_puxi:'唯寻上海-英联邦浦西',union_puxi_teaching:'唯寻上海-英联邦浦西-班课教学部',union_puxi_tutoring:'唯寻上海-英联邦浦西-一对一教学组',
    union_pudong:'唯寻上海-英联邦浦东',union_pudong_teaching:'唯寻上海-英联邦浦东-教学部',union_suzhou:'唯寻江苏-唯寻苏州',union_suzhou_teaching:'唯寻江苏-唯寻苏州-教学部',
    oxmu:'唯寻上海-橡沐中心',oxmu_teaching:'唯寻上海-橡沐中心-教学部',oxmu_tutoring:'唯寻上海-橡沐中心-辅导组',full_day:'唯寻上海-全日制学科',full_day_teaching:'唯寻上海-全日制学科-学科教学部'
  };
  const priorityPreviewRules=(()=>{
    try {
      const prefix='#teacher-priority-preview=';
      if(!window.location.hash.startsWith(prefix)) return null;
      const rules=JSON.parse(decodeURIComponent(window.location.hash.slice(prefix.length)));
      return Array.isArray(rules)&&rules.every(rule=>Array.isArray(rule.tiers)&&Array.isArray(rule.conditions))?rules:null;
    } catch { return null; }
  })();
  const educatorTeacherFlow=!homeroomSupplement&&!consultPreview&&!priorityPreviewRules;
  const educatorOrderAnalysis=educatorTeacherFlow&&!homeroomOrderDetail&&!renewalPreview;
  const sharedTeacherSelection=educatorTeacherFlow||consultPreview;
  const strategyLabel=consultPreview?'匹配策略':'排课策略';
  const requirementsLabel='排课要求';
  const studentTargetLabel='学生排课目标';
  const teacherSelectionTitle='选择授课老师';
  const teacherRegenerateLabel='确认修改并重新推荐老师';
  const educatorSpecifiedCourses=new Set();
  let educatorStrategyEdit=null;
  let educatorRequirementText=null;
  let previousRenewalRequirements=null;
  let renewalSubmittedRequirements=null;
  let educatorRequirementDraft=null;
  const renewalExpansionCourses=renewalPreview?courses.filter(course=>!course.isHistoricalCourse):[];
  let renewalTeacherPreferences={
    teacherStyle:flowSubmission?.extra?.teacherStyles?.[0]||'',
    teacherGender:flowSubmission?.extra?.teacherGender||''
  };
  const collectingRenewalRequirements=()=>renewalPreview&&!educatorAnalysisPassed&&!renewalSubmittedRequirements&&
    (Boolean(previousRenewalRequirements)||educatorRequirementText===null&&!flowSubmission.requirement?.trim());
  let educatorAnalysisIssues=[];
  let educatorAnalysisPassed=false;
  let strategyValidationFailed=false;
  let requirementEditSnapshot=null;
  const teacherProfiles=structuredClone(window.prototypeTeacherProfiles);
  for(const name of Object.values(flowOrder.demoTeacherCandidates||{}).flat()){
    teacherProfiles[name]??=structuredClone(teacherProfiles["郑扬扬(VA000755)"]);
  }
  if(flowSubmission)Object.values(teacherProfiles).forEach(profile=>{
    profile.modes=[...new Set([...profile.modes,'线上','线下'])];
    profile.campuses=[...new Set([...profile.campuses,...flowSubmission.courses.map(course=>course.campus).filter(campus=>campus&&campus!=='/')])];
  });
  const importedTeachers=window.importedTeacherRecommendation;
  for(const [name,{profile}] of importedTeachers?.all||[])teacherProfiles[name]=profile;
  const teacherCampusOptions=['雅仕校区','鸿寿校区','浦东校区','舜元中心','南山校区','望京校区','海淀校区','鸿港校区','苏悦校区','时代校区','长安国际校区','长安国际校区2','福田校区'];
  const teacherStudentLevelOptions=['先修/同步-B及以上（可带B,A,A*）','先修/同步-B及以下（可带B,C,D及以下）','备考-B及以上（可带B,A,A*）','备考-B及以下（可带B,C,D及以下）'];
  const teacherStyleOptions=['风趣幽默','可全英文','热情活泼','严格严肃','循序善诱','疑难专家','生动形象','温柔耐心'];
  const {options:teacherLevelOptions,normalize:teacherLevelList,requiredLevels}=window.teacherLevelPicker;
  const defaultTeacherRequirement=course=>({mode:course.mode,campus:course.campus,level:consultPreview||(renewalPreview&&!course.isHistoricalCourse&&course.teacherLevels)?requiredLevels(course.teacherLevels):'',trial:'',diagnosis:'',selfOrganized:'',studentLevel:'',gender:'',styles:[...course.tags],position:''});
  function normalizeTeacherRequirement(course,saved) {
    const requirement={...defaultTeacherRequirement(course),...(saved||{})};
    if(requirement.mode==='OMO') requirement.mode='线上/线下';
    if(requirement.level==='不限'||requirement.level==='资深') requirement.level='';
    if(requirement.trial==='是') requirement.trial='可带试听';
    if(requirement.trial==='否') requirement.trial='';
    if(requirement.diagnosis==='是') requirement.diagnosis='可带诊断';
    if(requirement.diagnosis==='否') requirement.diagnosis='';
    if(requirement.selfOrganized==='是') requirement.selfOrganized='可带自组班';
    if(requirement.selfOrganized==='否') requirement.selfOrganized='';
    if(requirement.studentLevel==='不限'||['基础','中等','进阶'].includes(requirement.studentLevel)) requirement.studentLevel='';
    if(requirement.campus==='不限') requirement.campus='';
    if(!Array.isArray(requirement.styles)) requirement.styles=[...course.tags];
    for(const key of conditionalTeacherFields){
      if(!canUseTeacherRequirement(key,course))requirement[key]='';
    }
    return requirement;
  }
  const teacherStatus=name=>teacherSchedulingStatus[name]||'可排';
  const courseStatus=(course,name)=>courseSchedulingStatus[course.id]?.[name]||'可排';
  const teacherLoadExample=[[333,13],[131.25,14],[141,15],[215,16],[208.5,17],[185.5,18],[136.25,19],[370.5,20],[102,21],[65.5,22],[11,23],[24,24]];
  const teacherLoadView={name:'',year:2026,showTags:false};
  const teacherScheduleView={teacher:'',timezone:'Asia/Shanghai',queried:false};
  const templateResultLessons = [
    ...['2026-09-07','2026-09-14','2026-09-21','2026-09-28'].map(date=>[date,'18:30-20:30','writing']),
    ...['2026-10-15','2026-10-22'].map(date=>[date,'10:30-12:30','writing']),
    ...['2026-09-02','2026-09-09','2026-09-16','2026-09-23','2026-09-30','2026-10-14','2026-10-21','2026-10-28','2026-11-04','2026-11-11','2026-11-18','2026-11-25','2026-12-02','2026-12-09'].map(date=>[date,'08:20-10:20','listening',date==='2026-09-02'?'我最多能放二十个字数二十个字数，我最多能放二十个字数':'']),
    ['2026-10-08','10:30-12:30','listening'],
    ...['2026-09-01','2026-09-08','2026-09-15','2026-09-22','2026-10-20'].map(date=>[date,'10:30-12:30','speaking']),
    ...['2026-09-03','2026-09-17','2026-09-29'].map(date=>[date,'13:30-15:30','reading'])
  ].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
  const demoResultLessons=flowSubmission?(()=>{
    const start=new Date(`${defaultOrderDates.start}T00:00:00Z`),end=defaultOrderDates.end?new Date(`${defaultOrderDates.end}T00:00:00Z`):new Date(start.getTime()+90*86400000);
    const days=[];
    for(let day=start.getTime();day<=end.getTime()&&days.length<150;day+=86400000)days.push(new Date(day).toISOString().slice(0,10));
    const availableDays=days.length?days:[defaultOrderDates.start];
    return courses.flatMap((course,index)=>Array.from({length:Math.ceil(course.hours/2)},(_,lesson)=>[
      availableDays[Math.min(lesson*3+index,availableDays.length-1)],index%2?'10:30-12:30':'08:20-10:20',course.id
    ])).sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
  })():templateResultLessons;

  const versionStorageKey=flowSubmission?`teacher-schedule-v3-full-flow-versions-${flowOrder.id}`:'teacher-schedule-v3-full-flow-archive-preview';
  function loadVersions() {
    try {
      const saved=JSON.parse(localStorage.getItem(versionStorageKey)||'[]');
      if(!Array.isArray(saved)) return [];
      const valid=saved.filter(item=>item&&item.id&&item.name&&item.snapshot?.draft&&Array.isArray(item.snapshot.resultLessons));
      return valid.map((item,index)=>({...item,planNo:item.planNo||valid.length-index,kind:item.kind||item.snapshot.planMode||'智能排课',createdAt:item.createdAt||item.snapshot.createdAt||item.savedAt||item.name,savedAt:item.savedAt||item.name}));
    } catch { return []; }
  }
  function persistVersions(versions) {
    try { localStorage.setItem(versionStorageKey,JSON.stringify(versions)); return true; }
    catch { return false; }
  }
  const copyData=value=>JSON.parse(JSON.stringify(value));
  const state = { step:1, supplement:flowOrder?.supplements?.map(item=>item.text).join('\n')||'', files:[], aiAnalysisError:'', requirementConversation:null, direct:{}, multiSpecified:{}, selected:{}, teacherRequirements:Object.fromEntries(courses.map(course=>[course.id,defaultTeacherRequirement(course)])), teacherRequirementDrafts:null, orderEndRule:flowFinishesAll?endRules[1]:endRules[0], scheduleTimezone:'Asia/Shanghai', editing:false, strategyEditFromTeachers:false, dirty:false, draft:null, aiSnapshot:null, coursePlans:null,  recommended:false, completed:false, restartingSchedule:false, resultLessons:[], unassignedLessons:[], selectedResultLessons:new Set(), newPlacedLessons:new Set(), pickedSlots:new Set(), versions:loadVersions(), activeVersionId:null, planMode:'智能排课', pendingPlanVersionId:null, currentPlanCreatedAt:null, sideCollapsed:true, lessonAdjustSource:null, lessonConfirm:null };
  if(changeAnalysisReview)state.supplement=demoAnalysis.latestAnalysisRequirement(lessonChange.requirement||'',changeSupplements);
  for(const [index,course] of courses.entries()){
    if(smartTimeChange){
      const teacher=lessonChange.groups[index]?.teacher;
      if(teacher)state.direct[course.id]=teacher;
      continue;
    }
    const teacher=flowSubmission?.specifiedTeachers?.[course.id]||(smartReplan?lessonChange.groups[index]?.fixedTeacher:null);
    const choices=flowSubmission?.multiSpecifiedTeachers?.[course.id]||(teacher?[teacher]:course.originalTeachers);
    if(choices?.length>1)state.multiSpecified[course.id]=choices;
    else if(choices?.length===1)state.direct[course.id]=choices[0];
  }
  if(renewalPreview){
    flowSubmission.courses.forEach((course,index)=>{
      const selected=course.specifiedTeacher;
      if(!state.multiSpecified[courses[index].id]&&course.isHistoricalCourse&&courses[index].history.some(([name])=>name===selected)){
        state.direct[courses[index].id]=selected;
      }
    });
  }
  window.getEducatorScheduleLogContext=()=>{
    const groups=flowClassGroups.length?flowClassGroups:[{name:flowOrderTitle,index:1,courses}];
    const sourceCourses=flowSubmission?.courses||[];
    return {
      orderId:flowOrder.id,
      created:flowOrder.created||'2026-11-04 16:51:42',
      operator:flowOrder.handler||'李春玲',
      groups:groups.map(group=>({
        name:group.name,
        number:flowSubmission?.packages?.[group.index-1]?.classNumber||flowOrder.classNumber||flowOrder.classNo||'1123456789',
        courseIds:group.courses.map(course=>course.id)
      })),
      courses:courses.map((course,index)=>{
        const source=sourceCourses[index]||{};
        return {id:course.id,name:[source.item||course.name.split('-')[0],source.name||course.name,source.board,source.mode||course.mode].filter(Boolean).join('-'),teacher:source.currentTeacher&&source.currentTeacher!=='--'&&source.currentTeacher!=='无'?source.currentTeacher:source.historicalTeacher||course.history?.[0]?.[0]||'--',room:source.room||'--'};
      }),
      lessons:(state.restartingSchedule?[]:state.completed?state.resultLessons:demoResultLessons).map(row=>row.slice(0,3))
    };
  };
  function initialCourseSegments(course) {
    return course.segments.map(s=>{
      const frequency=frequencySpec(s[2]);
      const time=parseTimeRequirement(s[3]);
      const strategyStart=s[0]==='2026-10-08'?'2026-10-01':s[0];
      const demoWritingLimit=course.id==='writing'&&s[0]==='2026-10-08';
      const octoberLimits=strategyStart==='2026-10-01'?[{dateFrom:'2026-10-01',dateTo:'2026-10-07',weekdays:[],allDay:true,startTime:'',endTime:''},{dateFrom:'2026-10-08',dateTo:'2026-10-10',weekdays:[],allDay:false,startTime:'08:20',endTime:'10:20'}]:[];
      const writingLimits=demoWritingLimit?[{dateFrom:'2026-10-23',dateTo:'2026-10-23',weekdays:[],allDay:true,startTime:'',endTime:''},{dateFrom:'',dateTo:'',weekdays:['周五'],allDay:false,startTime:'18:30',endTime:'20:30'}]:[];
      const timeRules=time.mode==='常规'?[{type:'常规',weekdays:[],allDay:false,start:'',end:''}]:time.slots.map(slot=>({...slot,allDay:false,type:time.mode}));
      const segment={start:strategyStart,end:s[1],frequency:s[2],frequencyPeriod:frequency.period,frequencyMin:frequency.min||1,frequencyMax:frequency.max||1,lessonCount:'',weekCap:'无特殊要求',time:s[3],timeRules,completion:s[2]==='排完剩余课时'?'排完剩余课时':'按频次排课',dayCap:'1',unavailableTimeRules:[...octoberLimits,...writingLimits]};
      segment.time=formatTimeRequirement(segment);
      if(segment.completion==='按频次排课') segment.frequency=formatFrequency(segment);
      normalizeCourseDayCap(segment);
      return segment;
    });
  }
  const defaultGlobalRules={dayCap:'无特殊要求',method:'随机排课'};
  const activeOrderEnd=()=>state.orderEndRule===endRules[0]?orderDates.end:'';
  const globalStage=(start,end,rules={})=>({
    start,end,
    dayCap:String(rules.dayCap??rules.day_max??defaultGlobalRules.dayCap),
    method:rules.method??(rules.multi_mode==='CROSS'?'交叉排课':defaultGlobalRules.method)
  });
  function normalizeGlobal(global,dates=orderDates,end=activeOrderEnd()) {
    const stages=global?.stages?.filter(stage=>stage.status!=='全天停排')||[];
    if(!stages.length||global.stages.some(stage=>stage.status==='全天停排')) {
      return {stages:[globalStage(dates.start,end,stages[0]||global)]};
    }
    return {stages:stages.map(stage=>globalStage(stage.start,stage.end??'',stage))};
  }
  const globalPolicyFor=day=>state.draft.global.stages.find(stage=>stage.start<=day&&(!stage.end||day<=stage.end));
  const globalCap=(stage,key)=>Number(stage[key])||Infinity;
  const initialDraft = (start=orderDates.start,end=activeOrderEnd()) => ({ global:{stages:[globalStage(start,end)]}, courseLessonHours:Object.fromEntries(courses.map(c=>[c.id,2])), availability:{fullDayStops:[],blockedSlots:[]}, courses:Object.fromEntries(courses.map(c=>[c.id,initialCourseSegments(c)])) });

  function loadSubmittedStrategy(strategy=submittedStrategy,startDate=orderDates.start,endDate=activeOrderEnd()) {
    const draft=initialDraft(startDate,endDate);
    if(strategy.global)draft.global=normalizeGlobal(strategy.global);
    if(strategy.courses?.[0]?.stages){
      const completion={FREQUENCY:'按频次排课',LESSON_COUNT:'按课节数排课',UNTIL_REMAINING:'排完剩余课时'};
      const weekDays=['MON','TUE','WED','THU','FRI','SAT','SUN'];
      const weekdays=days=>days.includes('DAILY')?weekdayLabels:days.map(day=>weekdayLabels[weekDays.indexOf(day)]);
      const wholeDay=rule=>rule.start_time==='00:00'&&rule.end_time==='24:00';
      const toTimeRule=(rule,type)=>normalizeTimeRule({
        type, weekdays:weekdays(rule.days), allDay:wholeDay(rule), start:rule.start_time, end:rule.end_time
      });
      draft.courseTargetHours={};
      if(smartTimeChange)draft.courseLessonCaps=Object.fromEntries(courses.map((course,index)=>[course.id,lessonChange.groups[index].slots.length]));
      for(const [index,course] of courses.entries()){
        const rules=strategy.courses[index];
        draft.courseTargetHours[course.id]=rules.courses_hours;
        if(rules.studentCoverageOriginalHours>rules.courses_hours){
          (draft.studentCoverageOriginalHours||={})[course.id]=rules.studentCoverageOriginalHours;
        }
        draft.courseLessonHours[course.id]=Array.isArray(rules.lesson_hours) ? rules.lesson_hours[0] : rules.lesson_hours;
        draft.courses[course.id]=rules.stages.map(stage=>{
          const ranges=stage.availability_range.windows;
          const windows=!ranges.length&&isChangeFormalOrder&&stage.start===stage.end&&stage.mode==='LESSON_COUNT'&&stage.lesson_count===1
            ? stage.slot_requirements.filter(rule=>rule.type==='FIXED') : ranges;
          const unrestricted=windows.some(rule=>rule.days.includes('DAILY')&&wholeDay(rule));
          const timeRules=[
            ...(unrestricted?[]:windows.map(rule=>toTimeRule(rule,'仅限'))),
            ...stage.slot_requirements.map(rule=>toTimeRule(rule,rule.type==='FIXED'?'固定':'优先'))
          ];
          const segment={start:stage.start,end:stage.end||'',completion:completion[stage.mode],confirmedStrategy:true,
            frequencyPeriod:stage.cycle==='BIWEEK'?'biweek':'week',
            frequencyMin:stage.freq_min??1,frequencyMax:stage.freq_max??1,
            lessonCount:stage.lesson_count??'',weekCap:String(stage.week_max??'无特殊要求'),dayCap:String(stage.day_max),
            rangeMode:unrestricted?'all':'specified',timeRules,
            unavailableTimeRules:stage.blocked.map(rule=>({
              dateFrom:rule.start,dateTo:rule.end,weekdays:weekdays(rule.days),
              allDay:wholeDay(rule),startTime:rule.start_time,endTime:rule.end_time
            }))};
          segment.frequency=stage.mode==='FREQUENCY'?formatFrequency(segment):segment.completion;
          segment.time=formatTimeRequirement(segment);
          return segment;
        });
      }
      return draft;
    }
    for(const [index,course] of courses.entries()) {
      const segment=draft.courses[course.id][0];
      const rules=strategy.courses?.find(entry=>entry.index===index);
      if(rules){
        const timeRules=rules.timeRules.filter(rule=>rule.type!=='禁排').map(normalizeTimeRule);
        if(!timeRules.length)timeRules.push({type:'常规',range:'all',weekdays:[],allDay:false,start:'',end:''});
        const unavailableTimeRules=rules.timeRules.filter(rule=>rule.type==='禁排').map(rule=>({
          dateFrom:'',dateTo:'',weekdays:rule.weekdays,allDay:rule.allDay,startTime:rule.start,endTime:rule.end
        }));
        Object.assign(segment,{start:startDate,end:endDate,completion:'按频次排课',
          frequencyPeriod:rules.frequencyPeriod,frequencyMin:rules.frequencyMin,frequencyMax:rules.frequencyMax,
          timeRules,unavailableTimeRules,rangeMode:timeRules.some(specifiedRegular)?'specified':'all'});
        draft.courseLessonHours[course.id]=rules.lessonHours;
        segment.frequency=formatFrequency(segment);
        segment.time=formatTimeRequirement(segment);
        normalizeCourseDayCap(segment);
        continue;
      }
      const {start,end,frequencyPeriod,frequencyMin,frequencyMax,timeRules}=strategy;
      if(!Array.isArray(timeRules))continue;
      Object.assign(segment,{start,end,frequencyPeriod,frequencyMin,frequencyMax,timeRules:copyData(timeRules).map(normalizeTimeRule),unavailableTimeRules:[]});
      segment.frequency=formatFrequency(segment);
      segment.time=formatTimeRequirement(segment);
      normalizeCourseDayCap(segment);
    }
    return draft;
  }
  function simpleTeacherTimeDraft() {
    const draft=initialDraft();
    const start=utcDate(orderDates.start),end=utcDate(orderDates.end);
    const weeks=state.orderEndRule===endRules[0]&&end>=start
      ?new Set(Array.from({length:daysBetween(start,end)},(_,i)=>periodBounds(new Date(start.getTime()+i*DAY),'week',orderDates.start)[0].getTime())).size
      :0;
    for(const course of courses) {
      const lessons=Math.ceil(course.hours/2);
      const lower=weeks?Math.max(1,Math.floor(lessons/weeks)):1;
      const upper=weeks?Math.max(lower,Math.ceil(lessons/weeks)):3;
      const segment={start:orderDates.start,end:state.orderEndRule===endRules[0]?orderDates.end:'',frequencyPeriod:'week',frequencyMin:lower,frequencyMax:upper,lessonCount:'',weekCap:'无特殊要求',timeRules:[{type:'常规',weekdays:[],allDay:false,start:'',end:''}],completion:'按频次排课',dayCap:'1',unavailableTimeRules:[]};
      segment.frequency=formatFrequency(segment);segment.time=formatTimeRequirement(segment);
      draft.courses[course.id]=[segment];
    }
    return draft;
  }
  function normalizeDraft(savedDraft,dates=orderDates,end=activeOrderEnd()) {
    const draft=copyData(savedDraft);
    const legacyStops=draft.global?.stages?.filter(stage=>stage.status==='全天停排')||[];
    draft.availability ||= {fullDayStops:[],blockedSlots:copyData(draft.global?.blockedSlots||[])};
    if(legacyStops.length)draft.availability.fullDayStops=[...(draft.availability.fullDayStops||[]),...legacyStops.map(({start,end})=>({start,end}))];
    draft.global=normalizeGlobal(draft.global,dates,end);
    draft.courseLessonHours ||= Object.fromEntries(courses.map(c=>[c.id,2]));
    draft.availability.fullDayStops ||= [];
    draft.availability.blockedSlots ||= [];
    for(const segments of Object.values(draft.courses||{})) for(const segment of segments) {
      if(segment.completion==='排完剩余课程')segment.completion='排完剩余课时';
      if(segment.frequency==='排完剩余课程'||segment.frequency==='排完剩余课节')segment.frequency='排完剩余课时';
      if(!Array.isArray(segment.timeRules)) segment.timeRules=segment.timeMode==='常规'||!segment.timeSlots?.length
        ?[{type:'常规',weekdays:[],allDay:false,start:'',end:''}]
        :segment.timeSlots.map(slot=>({...slot,allDay:false,type:segment.timeMode||'优先'}));
      segment.timeRules=segment.timeRules.map(normalizeTimeRule);
      segment.time=formatTimeRequirement(segment);
      if(segment.completion==='按频次排课')segment.frequency=formatFrequency(segment);
      delete segment.timeMode;
      delete segment.timeSlots;
      if(!Array.isArray(segment.unavailableTimeRules)) {
        segment.unavailableTimeRules=[
          ...(segment.blockedDates||[]).map(stop=>stop.kind==='WEEKLY'
            ?{dateFrom:'',dateTo:'',weekdays:[stop.weekday],allDay:true,startTime:'',endTime:''}
            :{dateFrom:stop.start,dateTo:stop.end,weekdays:[],allDay:true,startTime:'',endTime:''}),
          ...(segment.avoidTimeSlots||[]).map(slot=>slot.kind==='DATE'
            ?{dateFrom:slot.date,dateTo:slot.date,weekdays:[],allDay:false,startTime:slot.start,endTime:slot.end}
            :{dateFrom:'',dateTo:'',weekdays:[slot.weekday],allDay:false,startTime:slot.start,endTime:slot.end})
        ];
      }
      const segmentStart=segment.start,segmentEnd=segment.end||'';
      const clippedRule=(start,end,allDay,startTime='',endTime='')=>{
        const from=start<segmentStart?segmentStart:start;
        const to=segmentEnd&&end>segmentEnd?segmentEnd:end;
        return from<=to?{dateFrom:from,dateTo:to,weekdays:[],allDay,startTime,endTime}:null;
      };
      for(const stop of draft.availability.fullDayStops) {
        const rule=clippedRule(stop.start,stop.end,true);
        if(rule&&!segment.unavailableTimeRules.some(existing=>JSON.stringify(existing)===JSON.stringify(rule))) segment.unavailableTimeRules.push(rule);
      }
      for(const slot of draft.availability.blockedSlots) {
        const rule=clippedRule(slot.start,slot.end,false,slot.from,slot.to);
        if(rule&&!segment.unavailableTimeRules.some(existing=>JSON.stringify(existing)===JSON.stringify(rule))) segment.unavailableTimeRules.push(rule);
      }
      delete segment.blockedDates;
      delete segment.avoidTimeSlots;
    }
    draft.availability={fullDayStops:[],blockedSlots:[]};
    return draft;
  }
  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function validScheduleTimezone(timezone) {
    if(!timezone||!timezone.includes('/')||timezone.startsWith('Etc/')) return false;
    try { new Intl.DateTimeFormat('zh-CN',{timeZone:timezone}); return true; }
    catch { return false; }
  }
  const displayDate = value => String(value ?? '').replaceAll('-','/');
  const plainName = name => String(name).replace(/\(.+\)/,'');
  const teacherRequirementFor=course=>state.teacherRequirements[course.id];
  function matchesTeacherRequirements(course,teacherName,requirement=teacherRequirementFor(course)) {
    const profile=teacherProfiles[teacherName];
    if(!profile) return false;
    const levels=teacherLevelList(requirement.level);
    return teacherLessonQualification(course,teacherName).allowed
      &&(!requirement.mode||requirement.mode==='线上/线下'||profile.modes.includes(requirement.mode))
      &&(!requirement.campus||requirement.campus==='不限'||requirement.mode==='线上'||profile.campuses.includes(requirement.campus))
      &&(!levels.length||levels.includes(profile.level))
      &&(!canUseTeacherRequirement('trial',course)||!requirement.trial||(requirement.trial==='可带试听'&&profile.trial&&!profile.trialApproval)||(requirement.trial==='不可试听'&&!profile.trial&&!profile.trialApproval)||(requirement.trial==='试听需直属主管审批'&&profile.trialApproval))
      &&(!canUseTeacherRequirement('diagnosis',course)||!requirement.diagnosis||(requirement.diagnosis==='可带诊断'&&profile.diagnosis&&!profile.diagnosisApproval)||(requirement.diagnosis==='诊断需审批'&&profile.diagnosisApproval))
      &&(!canUseTeacherRequirement('selfOrganized',course)||!requirement.selfOrganized||profile.selfOrganized)
      &&(!requirement.studentLevel||profile.studentLevels.includes(requirement.studentLevel))
      &&(!requirement.gender||profile.gender===requirement.gender)
      &&(!requirement.position||profile.position===requirement.position)
      &&(!requirement.styles?.length||requirement.styles.every(style=>profile.styles.includes(style)));
  }
  const teacherRequirementOptions=(values,current)=>`<option value="">不限</option>${values.map(value=>`<option value="${escapeHtml(value)}" ${value===current?'selected':''}>${escapeHtml(value)}</option>`).join('')}`;
  function teacherRequirementFields(course,locked=false) {
    const requirement=state.teacherRequirementDrafts?.[course.id];
    if(!requirement) {
      const saved=teacherRequirementFor(course);
      const isSet=value=>typeof value==='string'&&value.trim()&&value.trim()!=='不限';
      const fields=[
        ['授课模式',saved.mode],
        ['授课校区',saved.mode==='线上'?'':saved.campus],
        ['教师级别',teacherLevelList(saved.level).join('、')],
        ['试听课',saved.trial,'trial'],
        ['诊断课',saved.diagnosis,'diagnosis'],
        ['自组班',saved.selfOrganized,'selfOrganized'],
        ['学生水平',saved.studentLevel],
        ['教师性别',saved.gender],
        ['教师风格',saved.styles.filter(isSet).join('、')],
        ['岗位类型',saved.position,'position']
      ].filter(([, ,key])=>canUseTeacherRequirement(key,course));
      return `<div class="teacher-requirement-summary">${fields.map(([label,value])=>`<span>${label}：${escapeHtml(isSet(value)?value:'不限')}</span>`).join('')}</div>`;
    }
    const field=(label,key,options,current=requirement[key])=>canUseTeacherRequirement(key,course)
      ? `<label class="teacher-requirement-field"><span>${label}</span><select data-teacher-requirement-field="${key}">${teacherRequirementOptions(options,current)}</select></label>` : '';
    const level=teacherLevelList(requirement.level).join('、');
    const levelField=field('教师级别','level',level.includes('、')?[...teacherLevelOptions,level]:teacherLevelOptions,level);
    const styles=`<div class="teacher-requirement-field teacher-style-field"><span>教师风格</span><div class="teacher-style-select"><button type="button" class="teacher-style-trigger" data-open-teacher-styles aria-expanded="false"><span data-teacher-style-display>${escapeHtml(requirement.styles.length?requirement.styles.join('、'):'不限')}</span><b aria-hidden="true">⌄</b></button><div class="teacher-style-menu" hidden role="group" aria-label="教师风格（可多选）">${teacherStyleOptions.map(style=>`<button type="button" class="teacher-style-option ${requirement.styles.includes(style)?'is-selected':''}" data-toggle-teacher-style="${escapeHtml(style)}" aria-pressed="${requirement.styles.includes(style)}">${escapeHtml(style)}</button>`).join('')}</div></div></div>`;
    return `<div class="teacher-requirement-editor" data-teacher-requirement-course="${course.id}"><fieldset class="teacher-requirement-fields" aria-label="${escapeHtml(course.name)}老师要求" ${locked?'disabled':''}>${field('授课模式','mode',['线上','线下','线上/线下'])}${field('授课校区','campus',teacherCampusOptions)}${levelField}${field('试听课','trial',['试听需直属主管审批','不可试听','可带试听'])}${field('诊断课','diagnosis',['可带诊断','诊断需审批'])}${field('自组班','selfOrganized',['可带自组班'])}${field('学生水平','studentLevel',teacherStudentLevelOptions)}${field('教师性别','gender',['男老师','女老师'])}${styles}${field('岗位类型','position',['全职','兼职','实习'])}</fieldset></div>`;
  }
  const notify = (message,{error=false}={}) => {
    const toast=$('#toast');
    toast.textContent=message;
    toast.classList.toggle('is-error',error);
    toast.classList.add('show');
    clearTimeout(notify.timer);
    notify.timer=setTimeout(()=>toast.classList.remove('show'),2600);
  };
  const dateLabel = value => value.replaceAll('-','.');
  const avatar = '<span class="chat-avatar"><img src="ai-dialog-avatar.png" alt="AI助手"></span>';
  function recommendTeachersForCourse(course,requirement=teacherRequirementFor(course),{includeSpecified=false}={}) {
    if(!includeSpecified&&!consultPreview&&specifiedChoices(course.id).length)return {groups:[],teachers:[]};
    const candidates=importedTeachers?.matches(course,requirement)||[];
    // The anonymized export has no organization IDs. Use the imported candidates as a single group.
    return TeacherPriorityRecommendation.recommendByPriority({
      tiers:[{fallback:true,approvalRequired:false}],
      teachers:candidates,
      requiredLessons:lessonChange?Math.max(1,state.changeLessons.filter(row=>row[2]===course.id).length):courseLessonTotal(course),
      matchesRequirements:teacher=>matchesTeacherRequirements(course,teacher.name,requirement)&&(!lessonChange||smartReplan||
        teacher.name.split('(')[0].trim()!==originalChangeTeacher(course.id).split('(')[0].trim()&&
        changeTeacherCovers(course.id,teacher.name)),
      matchesTier:()=>true,
      availableLessons:()=>Infinity,
      coverage:teacher=>lessonChange&&!smartReplan
        ?{total:state.changeLessons.filter(row=>row[2]===course.id).length,fixed:0,preferred:0,gap:0}
        :teacherCoverageSummary(course,teacher.name),
      limit:candidates.length
    });
  }
  const tightPeriod = teacher => teacher.periods.reduce((worst,p)=>!worst || (p[2]-p[1])/p[1]<(worst[2]-worst[1])/worst[1] ? p : worst,null);

  function renderScheduleInfo(orders, status, coursePackages) {
    const detail=window.processingOrderDetail;
    const order={...flowOrder,status,...(orders.length>1?{childOrders:orders}:{})};
    $('#educatorScheduleStatus').innerHTML=detail.renderScheduleStatus(order,orders);
    const completion=$('#educatorScheduleCompletion');
    completion.hidden=status!=='已完成'&&status!=='已完结';
    $('#educatorScheduleInfo').classList.toggle('educator-schedule-completed',!completion.hidden);
    $('#educatorCompletedStamp').hidden=completion.hidden||homeroomOrderDetail||Boolean(order.childOrders?.length);
    if(!completion.hidden)$('#educatorCompletedStamp span').textContent=status;
    if(completion.hidden) completion.replaceChildren();
    else completion.innerHTML=detail.renderCompletion(order,orders,coursePackages);
  }

  function renderSelfClassOrder() {
    const view=window.processingOrderDetail.renderSelfClassOrder(flowOrder,{supplements:requirementHistory()});
    $('#orderPage').classList.add('self-class-detail');
    $('#selfClassDetailContent').hidden=false;
    $('#selfClassAssign').hidden=homeroomOrderDetail||!packageAssignment.pending(flowOrder).length;
    $('#educatorDetailType').textContent='自组班排课单';
    $('#educatorDetailClasses').classList.add('self-class-detail-class-fields');
    $('#educatorDetailClasses').innerHTML=view.classFields;
    $('#selfClassDetailContent').innerHTML=view.content;
  }
  function renderEducatorOrderSidebar(order,{change=false,selfClass=false}={}){
    const value=text=>escapeHtml(text===undefined||text===null||text===''?'--':text);
    const classFields=$('#educatorDetailClasses');
    classFields.classList.toggle('self-class-detail-class-fields',selfClass);
    const studentFields=$('#educatorDetailStudent');
    studentFields.hidden=selfClass&&change;
    if(!selfClass&&/^1v1排课单$/i.test(order.type||'')){
      const sidebar=window.processingOrderDetail.renderOneToOneSidebar(order,{change,student:{name:flowStudentName}});
      classFields.innerHTML=sidebar.classFields;
      studentFields.innerHTML=sidebar.studentFields;
      const transferRecord=$('#educatorOrderTransferRecord');
      const transferMarkup=window.processingOrderDetail.renderTransferRecord(order);
      transferRecord.hidden=!transferMarkup;
      transferRecord.innerHTML=transferMarkup;
      return;
    }
    if(selfClass){
      classFields.innerHTML=window.processingOrderDetail.renderSelfClassOrder(order).classFields;
    }else{
      const groups=change?(order.childOrders||[order]).map(child=>{
        const pack=packageAssignment.packages(child)[0]||{courses:child.submission.courses};
        return {name:pack.className||child.className||packageAssignment.className(child.submission,pack),
          number:child.classNumber||child.classNo,teacher:child.classTeacher||child.homeroomTeacher};
      }):(flowClassGroups.length?flowClassGroups:[{name:flowOrderTitle}]).map(group=>({
        ...group,number:order.classNumber||order.classNo,teacher:order.classTeacher
      }));
      classFields.innerHTML=groups.map(({name,number,teacher})=>`<div class="educator-detail-class"><div><small>班级名称</small><strong>${value(name)}</strong></div><div><small>班级编号</small><strong>${value(number)}</strong></div><div><small>班课班主任</small><strong>${value(teacher)}</strong></div></div>`).join('');
    }
    if(studentFields.hidden){
      studentFields.replaceChildren();
      return;
    }
    const student=order.submission.studentInfo||{};
    const fields=[['学生姓名',student.name||flowStudentName]];
    if(!change)fields.push(['性别',student.gender],['学生手机',student.phone],['学生微信',student.wechat],['在读学校',student.school]);
    studentFields.innerHTML=fields.map(([label,text])=>`<div><small>${label}</small><strong>${value(text)}</strong></div>`).join('');
  }
  function canRejectEducatorOrder(order){
    if(homeroomOrderDetail||!order)return false;
    const targets=order.childOrders||[order];
    return targets.some(item=>['待分配','处理中'].includes(item.status));
  }
  function educatorPackageHeading(child){
    const index=child.packageIndex;
    const name=`<span class="educator-suborder-name" data-package-name="${index}">${window.processingOrderDetail.renderPackageLabel(child.course)}</span>`;
    if(homeroomOrderDetail||!packageAssignment.canDetach(flowOrder,index))return name;
    const reject=`<button class="educator-suborder-reject" type="button" data-reject-package="${index}">驳回排课单</button>`;
    const assign=`<button class="educator-suborder-assign" type="button" data-assign-package="${index}">拆出并分配</button>`;
    return name+'<span class="educator-suborder-actions">'+reject+assign+'</span>';
  }

  function renderOrder() {
    $('#orderRequirementText').textContent=educatorRequirementText??orderText;
    if(!flowSubmission)return;
    $('#educatorOrderTransferRecord').hidden=true;
    const parentName=$('#educatorCombinedOrder');
    parentName.hidden=!packageAssignment.isChild(flowOrder)||!flowOrder.combinedOrderName;
    parentName.querySelector('strong').textContent=flowOrder.combinedOrderName||'';
    const isCombined=packageAssignment.combined(flowOrder);
    const summary=isCombined?packageAssignment.summarize(flowOrder):flowOrder;
    if(isCombined&&summary.status==='已完结')summary.status='已完成';
    const status=summary.status||'处理中';
    const editable=['待分配','处理中'].includes(status);
    const linkedChild=packageAssignment.isChild(flowOrder);
    $('#educatorRejectOrder').hidden=linkedChild||!canRejectEducatorOrder({...summary,status});
    $('#educatorRejectOrder').textContent=isCombined?'驳回组合排课单':'驳回';
    $('#packageDetailAssign').textContent=isCombined?'分配组合排课单':'分配';
    $('#orderPage').classList.toggle('terminal-order-detail',['已完结','已完成','已驳回','已撤回'].includes(status));
    const processingDetail=$('#educatorProcessingOrderDetail');
    const salesChange=window.processingOrderDetail.isSalesClassChange(flowOrder);
    const styledChange=window.processingOrderDetail.usesStyledChangeLayout(summary);
    $('#orderPage').classList.toggle('is-styled-change-layout',styledChange);
    const canSchedule=!linkedChild&&canScheduleOrder(summary);
    const canAssign=!linkedChild&&!homeroomOrderDetail&&packageAssignment.pending(flowOrder).length>0;
    $('#orderPage').classList.toggle('combined-order-detail',isCombined);
    $('#orderPage').classList.toggle('pending-package-detail',canAssign);
    $('#orderPage').classList.toggle('combined-scheduling-ready',isCombined&&canSchedule);
    const smartButton=$('#startScheduling');
    const manualButton=$('#manualScheduling');
    smartButton.hidden=manualButton.hidden=!canSchedule;
    if((flowOrder.attribute||flowOrder.property)==='变更排课单')manualButton.after(smartButton);
    else smartButton.after(manualButton);
    const selfClass=Boolean(flowSubmission.selfClass||flowOrder.type==='自组班排课单');
    $('#educatorConsultCardBody').closest('.educator-consult-card').hidden=packageAssignment.linkedPlanKind(flowOrder)!=='consult';
    const unifiedDetail=window.processingOrderDetail.usesNewOneToOneDetail({...summary,status});
    $('#educatorDetailFacts').hidden=salesChange||unifiedDetail;
    if(salesChange){
      $('#educatorDetailType').textContent=isCombined?'组合排课单详情':flowOrder.type==='自组班排课单'?'自组班变更排课单':'1V1变更排课单';
      renderEducatorOrderSidebar(summary,{change:true,selfClass});
      $('#educatorScheduleInfo').hidden=true;
      $('#educatorOrderCourses').hidden=true;
      $('#selfClassAssign').hidden=true;
      $('#packageDetailAssign').hidden=!canAssign;
      processingDetail.hidden=false;
      processingDetail.innerHTML=window.processingOrderDetail.renderClassChange(summary,{
        packageHeading:educatorPackageHeading
      });
      return;
    }
    const showProcessing=(order,packages,active)=>{
      processingDetail.hidden=!active;
      $('#educatorScheduleInfo').hidden=active;
      $('#educatorOrderCourses').hidden=active;
      if(active) processingDetail.innerHTML=window.processingOrderDetail.render(order,packages,undefined,{showStamp:!homeroomOrderDetail});
      else processingDetail.replaceChildren();
    };
    if(!isCombined&&isPresetClassOrder()){
      showProcessing(flowOrder,[],false);
      $('#educatorScheduleInfo').hidden=true;
      $('#educatorOrderCourses').hidden=true;
      $('#educatorDetailFacts').hidden=true;
      $('#educatorDetailStudent').hidden=true;
      $('#flowSupplements').hidden=true;
      $('#selfClassAssign').hidden=true;
      $('#packageDetailAssign').hidden=!canAssign;
      $('#orderPage').classList.add('self-class-detail');
      $('#educatorDetailType').textContent='预设班排课单';
      const view=window.processingOrderDetail.renderPresetClassOrder({...educatorOrderSummary(),status});
      const classFields=$('#educatorDetailClasses');
      classFields.classList.add('self-class-detail-class-fields');
      classFields.innerHTML=view.classFields;
      const content=$('#selfClassDetailContent');
      content.hidden=false;
      content.innerHTML=view.content;
      return;
    }
    if(selfClass) {
      $('#packageDetailAssign').hidden=true;
      showProcessing(flowOrder,[],false);
      $('#educatorScheduleInfo').hidden=true;
      renderSelfClassOrder();
      return;
    }
    $('#orderPage').classList.remove('self-class-detail');
    $('#selfClassDetailContent').hidden=true;
    $('#selfClassAssign').hidden=true;
    const value=text=>escapeHtml(text===undefined||text===null||text===''?'--':text);
    const classGroups=flowClassGroups.length?flowClassGroups:[{name:flowOrderTitle,index:1,courses}];
    const isChild=packageAssignment.isChild(flowOrder);
    const children=summary.childOrders||[];
    const completed=['已完成','已完结'].includes(status);
    const processing=isCombined?!completed:editable;
    const coursePackages=isCombined?children.flatMap(child=>child.submission.packages):flowPackages.length?flowPackages:[{courses:flowSubmission.courses}];
    if(unifiedDetail){
      $('#educatorScheduleInfo').hidden=true;
      $('#educatorOrderCourses').hidden=true;
      $('#flowSupplements').hidden=true;
      $('#packageDetailAssign').hidden=!canAssign;
      $('#educatorDetailType').textContent=isCombined?'组合排课单详情':flowOrder.type;
      renderEducatorOrderSidebar(summary);
      processingDetail.hidden=false;
      processingDetail.innerHTML=window.processingOrderDetail.renderNewOneToOneDetail(
        {...educatorOrderSummary(),status,childOrders:children},coursePackages,{
          packageHeading:educatorPackageHeading
        });
      return;
    }
    const completedSingle=completed&&!isCombined;
    showProcessing(summary,coursePackages,processing);
    if(!processing) renderScheduleInfo(isCombined?children:[flowOrder],status,completedSingle?coursePackages:null);
    if(completed) $('#educatorOrderCourses').hidden=true;
    $('#packageDetailAssign').hidden=!canAssign;
    $('#educatorDetailType').textContent=isCombined?'组合排课单详情':flowOrder.type||'1V1排课单';
    renderEducatorOrderSidebar(summary);
    const groups=isCombined?children.map(child=>({name:child.course,sources:child.submission.courses,child})):classGroups.map(group=>({
      name:group.name,
      sources:flowPackages[group.index-1]?.courses||flowSubmission.courses,
      child:isChild?flowOrder:null
    }));
    $('#flowCourseGroups').innerHTML=groups.map(({name,sources,child})=>{
      const fields=[
        ['科目',course=>course.subject||course.name],['考试局',course=>course.board],['年级',course=>course.grade],['模块',course=>course.module],
        ...(child?[['学生水平',course=>course.studentLevel||course.studentResult]]:[]),
        ['授课模式',course=>course.mode],['校区',course=>course.campus],['课时',course=>course.hours],['历史授课老师',course=>course.historicalTeacher],
        ...(!child?[['当前授课老师',course=>course.currentTeacher],['老师时间是否已沟通',course=>course.teacherDiscussed]]:[])
      ];
      const tableHeading=isCombined?`<div class="one-to-one-package-heading">${educatorPackageHeading(child)}</div>`:'';
      const metadata=!isCombined&&child?.status==='已驳回'?`<dl class="educator-suborder-status"><div><dt>驳回原因</dt><dd>${value(child.rejectReason)}</dd></div></dl>`:'';
      return `<section class="flow-course-group">${tableHeading}<div class="flow-course-group-scroll"><table><thead><tr>${fields.map(([label])=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${sources.map(course=>`<tr>${fields.map(([,read])=>`<td>${value(read(course))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${metadata}</section>`;
    }).join('');
    if(processing&&isCombined)processingDetail.innerHTML=window.processingOrderDetail.render(summary,coursePackages,$('#flowCourseGroups').innerHTML);
    const fact=([label,text,{compact,attachment,history}={}])=>{
      if(history)return text;
      const shown=attachment&&text&&text!=='--'?`<span class="educator-detail-attachment">♧ ${value(text)}</span>`:value(text);
      return `<div class="educator-detail-fact${compact?' is-compact':''}${label.length>12?' educator-detail-long-label':''}"><span class="educator-detail-label">${escapeHtml(label)}</span><span class="educator-detail-colon">:</span><span class="educator-detail-value">${shown}</span></div>`;
    };
    const {fieldGroups}=window.orderAnalysisSummary;
    $('#educatorDetailFacts').innerHTML=fieldGroups(educatorOrderSummary()).map(({title,fields})=>
      `<section class="educator-detail-section"><h2 class="legacy-card-title">${title}</h2><div class="educator-detail-fields">${fields.map(fact).join('')}</div></section>`).join('');
    $('#flowSupplements').hidden=true;
  }
  function isSchedulingChild(order) {
    const handler=packageAssignment.schedulingHandler(order);
    if(!homeroomOrderDetail&&isChangeFormalOrder&&packageAssignment.combined(flowOrder))return order.status==='处理中';
    return order.status==='处理中'&&(!handler||(homeroomOrderDetail?handler==='self':handler==='educator'));
  }
  function canScheduleOrder(order=packageAssignment.combined(flowOrder)?packageAssignment.summarize(flowOrder):packageAssignment.apply(flowOrder)){
    if((order.status||'处理中')!=='处理中')return false;
    return order.childOrders?order.childOrders.some(isSchedulingChild):isSchedulingChild({...order,status:'处理中'});
  }
  function canTransferHomeroomSchedulingOrder(){
    if(lessonChange&&homeroomSupplement&&!submittingTeacherChange){
      return !completedSmartChange&&!formalOrderPublished&&!flowOrder.transferredToEducator&&
        (inTeacherSelection()||homeroomAnalysisLimitReached()||!$('#resultPage').hidden);
    }
    if(!homeroomOrderDetail||!homeroomScheduleView||window.parent===window||renewalPreview||educatorConsultScheduling||
      formalOrderPublished||completedSmartChange||!canScheduleOrder())return false;
    const orders=packageAssignment.combined(flowOrder)?packageAssignment.children(flowOrder):[packageAssignment.apply(flowOrder)];
    return orders.some(order=>order.status==='处理中'&&packageAssignment.schedulingHandler(order)==='self');
  }
  function transferHomeroomSchedulingOrder(){
    if(!canTransferHomeroomSchedulingOrder())return;
    if(lessonChange)notifyHomeroomSupplement('homeroom-change-transfer',{supplements:changeAnalysisReview?changeSupplements:requirementHistory(),
      dateRange:{...orderDates,endMode:state.orderEndRule===endRules[1]?'FINISH_ALL':'SPECIFIED_DATE'}});
    else notifyHomeroomOrder('homeroom-order-transfer');
  }
  function openCombinedScheduling(manual=false) {
    if(packageAssignment.pending(flowOrder).length) {notify('请先分配待分配的排课单');return;}
    const children=packageAssignment.children(flowOrder);
    const active=children.filter(isSchedulingChild);
    if(!active.length) {notify('当前组合排课单暂无需要处理的排课单');return;}
    if(active.length===flowPackages.length) {
      if(manual)openManualScheduling();
      else openEducatorRequirementPage();
      return;
    }
    const activeIndexes=new Set(active.map(child=>child.packageIndex));
    let index=0;
    const packages=flowPackages.map(pack=>({...pack,courses:pack.courses.map(course=>({...course,schedulingCourseId:`course-${++index}`}))}))
      .filter((_,packIndex)=>activeIndexes.has(packIndex));
    const indexes=packages.flatMap(pack=>pack.courses.map(course=>Number(course.schedulingCourseId.slice(7))-1));
    const strategyAnalysis=demoAnalysis.projectStrategyAnalysis(flowOrder.strategyAnalysis,indexes,index);
    const scoped={...flowOrder,strategyAnalysis,combinedScheduleScope:true,status:'处理中',course:packageAssignment.combinedOrderName(flowOrder),
      schedulingPackageIndexes:[...activeIndexes],
      submission:{...flowSubmission,packages,courses:packages.flatMap(pack=>pack.courses)}};
    const params=new URLSearchParams(location.search);
    params.set('active-combined-schedule','1');
    if(manual)params.set('manual-schedule','1');
    location.href=`${location.pathname}?${params}#flow-order=${encodeURIComponent(JSON.stringify(scoped))}`;
  }
  function educatorOrderSummary(){
    const dates=educatorRequirementText===null?{}:{...orderDates,endMode:state.orderEndRule===endRules[0]?'SPECIFIED_DATE':'FINISH_ALL'};
    const submission={...flowSubmission,...dates};
    if(renewalPreview&&educatorRequirementText!==null){
      submission.originalTimeRequirement=educatorRequirementText;
      submission.extra={...submission.extra,teacherStyles:renewalTeacherPreferences.teacherStyle?[renewalTeacherPreferences.teacherStyle]:[],teacherGender:renewalTeacherPreferences.teacherGender};
    }
    return {
      ...(isNewFormalOrder?packageAssignment.apply(flowOrder):flowOrder),
      submission,
      supplements:requirementHistory()
    };
  }
  let educatorSupplementHistory=null;
  const pendingAnalysisKey=()=>`pending-workbench-analysis:${pickerOrderKey}:${courses.map(course=>course.id).join(',')}`;
  function rememberPendingAnalysis(){
    try{
      localStorage.setItem(pendingAnalysisKey(),JSON.stringify({
        issues:educatorAnalysisIssues,values:educatorRequirementDraft,history:requirementHistory(),
        intakeText:lessonChange?.intakeText,initialFiles:flowSubmission?.requirementAttachments,
        direct:state.direct,multiSpecified:state.multiSpecified,
        changes:changeAnalysisReview?changeSupplements:undefined,previousRenewalRequirements,renewalSubmittedRequirements,homeroomAnalysisFailures
      }));
    }catch{}
  }
  function restorePendingAnalysis(){
    try{
      const pending=JSON.parse(localStorage.getItem(pendingAnalysisKey())||'null');
      if(!pending?.issues?.length||!pending.values)return false;
      educatorAnalysisPassed=false;
      educatorAnalysisIssues=pending.issues;
      educatorRequirementDraft=pending.values;
      if(lessonChange&&pending.intakeText)lessonChange.intakeText=pending.intakeText;
      if(flowSubmission&&pending.initialFiles)flowSubmission.requirementAttachments=pending.initialFiles;
      homeroomAnalysisFailures=Number(pending.homeroomAnalysisFailures)||0;
      if(pending.direct)state.direct=pending.direct;
      if(pending.multiSpecified)state.multiSpecified=pending.multiSpecified;
      educatorSupplementFiles=[];
      previousRenewalRequirements=pending.previousRenewalRequirements||null;
      renewalSubmittedRequirements=pending.renewalSubmittedRequirements||null;
      const original=new Set((flowOrder.supplements||[]).map(entry=>JSON.stringify(entry)));
      educatorSupplementHistory=(pending.history||[]).filter(entry=>!original.has(JSON.stringify(entry)));
      if(changeAnalysisReview){
        if(pending.changes)changeSupplements.splice(0,changeSupplements.length,...pending.changes);
        state.supplement=demoAnalysis.latestAnalysisRequirement(lessonChange.requirement||'',changeSupplements);
        state.homeroomAnalysisResult={questions:pending.issues};
        if(lessonChange.dateRange){
          const {start,end,mode}=pending.values;
          Object.assign(lessonChange.dateRange,{start,end,endMode:mode===endRules[1]?'FINISH_ALL':'SPECIFIED_DATE'});
        }
      }
      return true;
    }catch{return false;}
  }
  function clearPendingAnalysis(){
    try{localStorage.removeItem(pendingAnalysisKey());}catch{}
  }
  function previousEducatorSupplements(){
    const supplements=flowOrder?.supplements||[];
    const originalSupplement=supplements.map(item=>item.text).join('\n').trim();
    const currentSupplement=state.supplement.trim();
    const text=currentSupplement.startsWith(originalSupplement)?currentSupplement.slice(originalSupplement.length).trim():currentSupplement;
    return text||state.files.length?[{text,attachments:[...state.files]}]:[];
  }
  const requirementHistory=()=>[...(flowOrder?.supplements||[]),...(educatorSupplementHistory??previousEducatorSupplements())];
  function recordEducatorSupplement(text,files,analysis=''){
    if(!text&&!files.length)return;
    educatorSupplementHistory??=previousEducatorSupplements();
    educatorSupplementHistory.push({time:versionName(new Date()),text,attachments:[...files],...(analysis?{analysis}:{})});
  }
  const reviewSupplements=()=>changeAnalysisReview?changeSupplements:requirementHistory();
  function requirementTimelineMarkup({thumbnails=false,label='排课时间要求',includeHistory=true}={}){
    const summary=window.orderAnalysisSummary;
    const submission=isNewFormalOrder?summary.completeOrderRequirements(flowSubmission):flowSubmission;
    return summary.historyMarkup(label,{
      text:(renewalPreview?educatorRequirementText:null)??submission?.originalTimeRequirement??(submission?.requirement||summary.preciseDescription(submission?.preciseTime)||orderText),
      attachments:flowSubmission?.requirementAttachments,supplements:includeHistory?reviewSupplements():[],showImages:thumbnails
    });
  }
  function isPresetClassOrder() {
    return [flowOrder.type,flowOrder.classType,flowSubmission?.classType,
      flowSubmission?.selfClass?.classType].some(type=>type==='预设班'||type==='预设班排课单');
  }
  function requirementReviewDates({showEnd=true}={}) {
    const end=state.orderEndRule===endRules[1]?'排完全部课程结束':orderDates.end||'未指定';
    return `<dl class="flow-requirements-facts">
      <div><dt>开课日期</dt><dd>${escapeHtml(orderDates.start||'未指定')}</dd></div>
      ${showEnd?`<div><dt>结课日期</dt><dd>${escapeHtml(end)}</dd></div>`:''}
    </dl>`;
  }
  function requirementReviewMarkup({includeHistory=false}={}) {
    const inOperation=!$('#resultPage').hidden;
    const presetClass=isPresetClassOrder();
    const history=window.orderAnalysisSummary.historyMarkup;
    const change=flowOrder.change||{};
    const supplements=includeHistory?reviewSupplements():[];
    const changeTimeline=()=>window.orderAnalysisSummary.changeRequirementMarkup({submission:flowSubmission,change,
      supplements},'变更要求',{showImages:true});
    const presetTimeline=()=>history('排课描述',{
      text:flowSubmission?.originalTimeRequirement??(flowSubmission?.requirement||flowSubmission?.selfClass?.description),
      attachments:flowSubmission?.requirementAttachments??flowSubmission?.selfClass?.uploaded,
      supplements,showImages:true
    });
    if(inOperation&&isChangeFormalOrder){
      const {renderChangeLessonTable,renderChangeReasons}=window.processingOrderDetail;
      const children=packageAssignment.children(flowOrder);
      const original=children.length?children.map(child=>renderChangeLessonTable(child.change?.original||[],{
        original:true,heading:window.processingOrderDetail.renderPackageLabel(child.course)
      })).join(''):renderChangeLessonTable(change.original||[],{original:true});
      const types=(change.types||[]).map(type=>`<span>${escapeHtml(type)}</span>`).join('')||'--';
      return `<div class="flow-review-time flow-review-change">
        <section><h3>变更详情</h3>${original}</section>
        <section class="flow-review-timeline">${changeTimeline()}</section>
        <section><h3>变更类型</h3><div class="sales-order-change-tags">${types}</div></section>
        <section><h3>变更原因</h3><div class="flow-review-change-reasons">${renderChangeReasons(change)}</div></section>
      </div>`;
    }
    if(inOperation&&presetClass){
      const submission=flowSubmission||{};
      const extra=submission.extra||{};
      const classInfo=submission.selfClass||{};
      const vouchers=extra.vouchers?.length?extra.vouchers:submission.credential?[submission.credential]:[];
      return `<div class="flow-review-time">
        <section class="flow-review-timeline">${presetTimeline()}</section>
        <section class="flow-review-other">${history('排课单备注',{text:extra.courseNote??classInfo.notes})}</section>
        <section class="flow-review-other">${history('沟通凭证',{attachments:vouchers,showImages:true})}</section>
      </div>`;
    }
    const otherLabel='其他排课要求和课程备注';
    const transferReason=consultPreview&&flowSubmission?.transferReason;
    const summary=window.orderAnalysisSummary;
    const submission=isNewFormalOrder?summary.completeOrderRequirements(flowSubmission):flowSubmission;
    const other=summary.otherRequirements(submission);
    if(consultPreview)other.text=flowSubmission?.otherRequirement?.trim();
    other.attachments=flowSubmission?.extra?.otherRequirementAttachments??other.attachments;
    return `<div class="flow-review-time">
      ${requirementReviewDates({showEnd:!consultPreview})}
      <section class="flow-review-timeline">${requirementTimelineMarkup({thumbnails:true,includeHistory})}</section>
      <section class="flow-review-other flow-review-remarks">${window.orderAnalysisSummary.historyMarkup(otherLabel,{...other,showImages:true})}</section>
      ${transferReason?`<section class="flow-review-timeline">${window.orderAnalysisSummary.historyMarkup('转交原因',{text:transferReason})}</section>`:''}
    </div>`;
  }
  const consultReviewTabs=$('#consultReviewTabs');
  const inTeacherSelection=()=>state.step===3&&!$('#modalBackdrop').hidden;
  let educatorReanalysis=false;
  const hasPreviousAnalysis=()=>educatorReanalysis&&Boolean(state.draft);
  const inAnalysisReview=()=>analysisReviewPreview||
    state.step===1&&(educatorAnalysisPassed||hasPreviousAnalysis())&&!$('#modalBackdrop').hidden;
  function setRequirementReviewSection(section,title) {
    const overlay=$('#flowRequirementsOverlay');
    const combined=inTeacherSelection()||inAnalysisReview()||overlay.classList.contains('combined-consult-review');
    const editingTeachers=section==='teachers'&&Boolean(state.teacherRequirementDrafts);
    const editingStrategy=section==='strategy'&&Boolean(educatorStrategyEdit);
    overlay.classList.toggle('combined-consult-review',combined);
    overlay.classList.toggle('is-viewing-order-requirements',section==='requirements');
    overlay.classList.toggle('is-editing-teacher-requirements',editingTeachers);
    overlay.classList.toggle('is-editing-schedule-strategy',editingStrategy);
    $('#flowRequirementsTitle').textContent=combined&&!editingTeachers&&!editingStrategy?'查看排课要求':title;
    consultReviewTabs.hidden=!combined||editingTeachers||editingStrategy;
    const readOnly=overlay.classList.contains('readonly-requirement-review');
    for(const button of consultReviewTabs.querySelectorAll('[data-consult-review-section]')){
      const tab=button.dataset.consultReviewSection;
      button.hidden=readOnly&&(tab==='teachers'||tab==='strategy');
      button.setAttribute('aria-pressed',String(tab===section));
    }
  }
  function openCombinedRequirementReview({readOnly=false}={}){
    const overlay=$('#flowRequirementsOverlay');
    if($('#modalBackdrop').hidden){
      document.body.append(overlay);
      overlay.classList.add('standalone-requirement-review');
    }
    overlay.classList.add('combined-consult-review');
    overlay.classList.toggle('readonly-requirement-review',readOnly);
    openRequirementReview();
  }
  function openRequirementReview({section='requirements'}={}) {
    resetStrategyReviewFooter();
    const analysis=section==='analysis';
    const overlay=$('#flowRequirementsOverlay');
    const readOnly=overlay.classList.contains('readonly-requirement-review');
    setRequirementReviewSection(section,analysis?'智能分析记录':'查看'+requirementsLabel);
    $('#flowRequirementsContent').innerHTML=analysis
      ? `<div class="flow-review-time">${requirementReviewDates()}<section class="flow-review-timeline">${demoAnalysis.historyMarkup('',{
        supplements:reviewSupplements(),includeOriginal:false,showImages:true
      })}</section></div>`
      : requirementReviewMarkup({includeHistory:consultReviewTabs.hidden});
    window.selfClassRequirementImages.render($('#flowRequirementsContent'));
    $('#flowRequirementsContent').scrollTop=0;
    if(analysis&&!readOnly&&$('#flowRequirementsOverlay').classList.contains('combined-consult-review')&&
      !analysisReviewPreview&&!changeAnalysisReview&&!hasPreviousAnalysis()&&!teacherPlanningJob){
      $('#flowRequirementsOverlay').classList.add('educator-strategy-modal');
      const footer=$('#flowRequirementsActions');
      footer.innerHTML='<button type="button" class="btn btn-primary" data-edit-educator-requirements>修改要求</button>';
      footer.hidden=false;
    }
    $('#flowRequirementsOverlay').hidden=false;
    $('#closeFlowRequirements').focus();
  }
  function resetStrategyReviewFooter() {
    const footer=$('#flowRequirementsActions');
    footer.hidden=true;
    footer.innerHTML='';
    $('#flowRequirementsOverlay').classList.remove('educator-strategy-modal','is-viewing-order-requirements');
  }
  function closeRequirementReview() {
    const overlay=$('#flowRequirementsOverlay');
    const returnToCombinedReview=!overlay.hidden&&overlay.classList.contains('combined-consult-review');
    const returnToTeacherRequirements=!overlay.hidden&&Boolean($('.teacher-requirements-review'));
    educatorSupplementFiles=[];
    discardRequirementReviewEdits();
    resetStrategyReviewFooter();
    overlay.classList.remove('combined-consult-review','readonly-requirement-review');
    overlay.classList.remove('is-editing-teacher-requirements','is-editing-schedule-strategy');
    consultReviewTabs.hidden=true;
    overlay.hidden=true;
    if(overlay.classList.contains('standalone-requirement-review')){
      overlay.classList.remove('standalone-requirement-review');
      $('#modalBackdrop').append(overlay);
      $('#viewConfirmedRequirements')?.focus({preventScroll:true});
      return;
    }
    if(returnToCombinedReview)$('#viewTeacherStrategy')?.focus({preventScroll:true});
    else if(returnToTeacherRequirements)$('#viewTeacherRequirements')?.focus({preventScroll:true});
  }
  const pendingTeacherDesignationRemovals=new Set();
  function discardRequirementReviewEdits() {
    state.teacherRequirementDrafts=null;
    pendingTeacherDesignationRemovals.clear();
    if(!educatorStrategyEdit)return;
    Object.assign(state,educatorStrategyEdit);
    educatorStrategyEdit=null;
  }
  function editTeacherRequirements(courseId) {
    state.teacherRequirementDrafts=copyData(state.teacherRequirements);
    pendingTeacherDesignationRemovals.clear();
    openTeacherRequirementsReview(courseId);
  }
  function teacherDesignationName(teacher){
    const name=String(teacher).trim().replaceAll('（','(').replaceAll('）',')');
    const resolved=resolveSpecifiedTeacher(name)||name;
    const match=resolved.match(/^(.+?)\s*\(([^()]+)\)$/u);
    return match?`${match[1].trim()}（${match[2]}）`:name;
  }
  function openTeacherRequirementsReview(courseId) {
    resetStrategyReviewFooter();
    const editing=Boolean(state.teacherRequirementDrafts);
    const overlay=$('#flowRequirementsOverlay');
    const content=$('#flowRequirementsContent');
    setRequirementReviewSection('teachers',editing?'修改老师要求':'查看老师要求');
    const scheme=courses.map(course=>{
      const teachers=pendingTeacherDesignationRemovals.has(course.id)?[]:specifiedChoices(course.id);
      const specified=teachers.length>0;
      return `<section class="flow-requirements-section">
        <h3 class="teacher-requirement-course-heading"><span>${escapeHtml(course.name)}</span>
          ${specified?`<span class="teacher-requirement-designation">已指定授课老师：${teachers.map(teacher=>escapeHtml(teacherDesignationName(teacher))).join('、')}</span>`:''}
          ${editing&&specified?`<button type="button" class="btn" data-remove-teacher-designation="${escapeHtml(course.id)}" aria-label="取消指定${escapeHtml(course.name)}的授课老师">取消指定</button>`:''}
        </h3>${teacherRequirementFields(course,specified)}
      </section>`;
    }).join('');
    content.innerHTML=`<div class="teacher-requirements-review">${scheme}</div>`;
    overlay.classList.add('educator-strategy-modal');
    const footer=$('#flowRequirementsActions');
    footer.hidden=analysisReviewPreview||changeAnalysisReview&&inAnalysisReview()||hasPreviousAnalysis();
    footer.innerHTML=editing
      ?`<button type="button" class="btn" data-cancel-teacher-requirements>取消修改</button><button type="button" class="btn btn-primary" data-save-teacher-requirements>${teacherRegenerateLabel}</button>`
      :'<button type="button" class="btn btn-primary" data-edit-teacher-requirements>修改老师要求</button>';
    overlay.hidden=false;
    content.scrollTop=0;
    const editor=courseId?content.querySelector(`[data-teacher-requirement-course="${courseId}"]`):null;
    editor?.closest('section').scrollIntoView({block:'nearest'});
    const focusTarget=editing
      ? (editor?.closest('section')||content).querySelector('select:enabled, [data-remove-teacher-designation]')
      : $('#closeFlowRequirements');
    focusTarget?.focus({preventScroll:true});
  }
  function openTeacherStrategyReview() {
    const editing=Boolean(educatorStrategyEdit);
    const editable=!analysisReviewPreview&&!hasPreviousAnalysis()&&!(changeAnalysisReview&&inAnalysisReview())&&
      (inTeacherSelection()||sharedTeacherSelection||$('#flowRequirementsOverlay').classList.contains('combined-consult-review'));
    setRequirementReviewSection('strategy',editing?'修改排课策略':'查看排课策略');
    $('#flowRequirementsOverlay').classList.toggle('educator-strategy-modal',editable);
    const footer=$('#flowRequirementsActions');
    footer.hidden=Boolean(teacherPlanningJob);
    footer.innerHTML=editable?(editing
      ?`<button type="button" class="btn" data-cancel-educator-strategy>取消</button><button type="button" class="btn btn-primary" data-confirm-educator-strategy>${teacherRegenerateLabel}</button>`
      :`<button type="button" class="btn btn-primary" data-edit-educator-strategy>修改排课策略</button>`)
      :'<button type="button" class="btn btn-primary" data-edit-strategy-from-teachers>编辑排课策略</button>';
    $('#flowRequirementsContent').innerHTML=`<div class="teacher-direct-strategy-review wizard" data-step="2">
      <section class="content-card analysis-section strategy-global-card"><div class="content-card-header"><strong>全局排课策略</strong></div><div class="content-card-inner"><div class="analysis-card"><p><strong>智能分析结果：</strong>${escapeHtml(globalAnalysisSummary())}</p></div><details class="structure" open><summary><span>排课策略</span></summary><div class="structure-body">${globalStructure()}</div></details></div></section>
      ${courses.map((course,index)=>`<section class="content-card analysis-section strategy-course-card"><div class="content-card-header"><div class="course-analysis-title"><strong>${escapeHtml(course.name)}</strong>${teacherCourseChips(course)}${courseLessonDurationChips(course)}</div></div><div class="content-card-inner"><div class="analysis-card"><p><strong>智能分析结果：</strong>${escapeHtml(state.aiSnapshot?.courses?.[course.id]||course.ai)}</p></div><details class="structure"${index===0?' open':''}><summary><span>排课策略</span></summary>${courseStructure(course)}</details></div></section>`).join('')}
      </div>`;
    $('#flowRequirementsOverlay').hidden=false;
    $('#flowRequirementsContent').scrollTop=0;
    $('#closeFlowRequirements').focus();
  }
  function educatorRequirementForm({original=false,followup=false,labelOverride}={}) {
    const values=educatorRequirementDraft;
    const field=original?'text':'reply';
    const label=labelOverride||(consultPreview||renewalPreview?'补充排课要求':original?'排课时间要求':educatorAnalysisIssues.length?'补充排课时间要求':'补充排课要求');
    const changeRequirement=changeWithoutDateFollowup||label==='补充变更要求';
    const placeholder=followup&&educatorAnalysisIssues.length?(changeRequirement?'针对上述问题补充变更要求':'针对上述问题补充排课要求'):original?'请输入学生可上课的日期、时段和频次':`请输入需要补充的${changeRequirement?'变更要求':consultPreview||renewalPreview?'排课要求':'排课信息'}`;
    const limit=followup?1000:2000;
    return `<div class="ai-precheck-reply educator-analysis-reply${followup?' analysis-followup-reply':''}">
      <textarea id="educatorRequirementSupplement" data-requirement-field="${field}" aria-label="${label}" maxlength="${limit}" placeholder="${singleSmartChange&&!followup?'可填每周频次或指定日期和时间，例如 12月22日下午2点。无特殊要求时默认每节2课时。':placeholder}">${escapeHtml(values?.[field]||'')}</textarea>
      ${followup?`<span class="analysis-followup-count" id="educatorRequirementCount">${(values?.[field]||'').length}/${limit}</span>`:''}
      <div class="educator-supplement-attachments">
        <button type="button" class="ai-precheck-upload educator-analysis-upload" data-choose-educator-supplement><strong>⊕ 上传附件</strong><span>点击选择或拖拽附件${educatorAnalysisIssues.length?'':' · 选填'}</span></button>
        <input type="file" id="educatorSupplementFiles" multiple hidden>
        <ul id="educatorSupplementFileList" hidden></ul>
      </div>
      <p id="educatorRequirementError" class="strategy-notice is-error" role="alert" hidden></p>
      ${demoAnalysis.demoAnalysisHint(demoRequirementKind())}
    </div>`;
  }
  function currentEducatorRequirementDraft() {
    return {...orderDates,mode:state.orderEndRule,text:educatorRequirementText??(orderText==='--'?'':orderText),supplement:state.supplement,reply:'',...(renewalPreview?renewalTeacherPreferences:{})};
  }
  function editEducatorRequirements(previousStrategy=null,{restart=false}={}) {
    const returnStep=!$('#modalBackdrop').hidden&&[2,3].includes(state.step)?state.step:null;
    requirementEditSnapshot=returnStep||educatorOrderAnalysis
      ?{step:returnStep,direct:{...state.direct},multiSpecified:{...state.multiSpecified},selected:{...state.selected},
        ...(educatorOrderAnalysis?{analysisPassed:educatorAnalysisPassed,issues:educatorAnalysisIssues,previousStrategy}:{})}
      :null;
    educatorReanalysis=restart||educatorOrderAnalysis||Boolean(state.draft);
    educatorAnalysisPassed=false;
    educatorAnalysisIssues=[];
    educatorRequirementDraft=currentEducatorRequirementDraft();
    educatorSupplementFiles=[];
    if(!restart)restorePendingAnalysis();
    closeRequirementReview();
    openWizard(1);
  }
  function openEducatorRequirementPage() {
    if(restorePendingAnalysis()){openWizard(1);return;}
    if(educatorRequirementDraft&&!requirementEditSnapshot){openWizard(1);return;}
    const analysis=flowOrder.strategyAnalysis||{};
    const questions=analysis.questions||analysis.issues||flowOrder.precheckIssues||[];
    educatorAnalysisPassed=Boolean(state.draft)||['SUCCESS','PASSED','已通过'].includes(strategyAnalysisStatus);
    if(educatorAnalysisPassed&&!state.draft)finishAiAnalysis(2,{useSubmitted:true,open:false});
    const failed=!educatorAnalysisPassed&&['BUSINESS_FAILED','FAILED','REJECTED','未通过','待补充','待确认以下信息'].includes(strategyAnalysisStatus);
    const issueList=Array.isArray(questions)?questions:[questions];
    educatorAnalysisIssues=failed?[...new Set([...issueList.map(item=>typeof item==='string'?item:item?.text||item?.message||item?.question),analysis.reason].filter(Boolean))]:[];
    if(failed&&!educatorAnalysisIssues.length)educatorAnalysisIssues=['请核对排课要求，补充可排日期、时间或频次后重新提交。'];
    educatorRequirementDraft=currentEducatorRequirementDraft();
    if(collectingRenewalRequirements())educatorRequirementDraft.start='';
    if(homeroomNewOrder)preselectRequestedHeldSlots();
    requirementEditSnapshot=null;
    educatorSupplementFiles=[];
    openWizard(1);
  }
  let educatorSupplementFiles=[];
  function renderEducatorSupplementFiles() {
    const list=$('#educatorSupplementFileList');
    if(!list)return;
    list.hidden=!educatorSupplementFiles.length;
    list.innerHTML=educatorSupplementFiles.map((file,index)=>`<li><span>${escapeHtml(file.name)}</span><button type="button" class="btn" data-remove-educator-supplement-file="${index}" aria-label="移除${escapeHtml(file.name)}">移除</button></li>`).join('');
  }
  function appendEducatorSupplementFiles(files) {
    for(const file of files){
      if(!educatorSupplementFiles.some(item=>item.name===file.name&&item.size===file.size&&item.lastModified===file.lastModified)){
        educatorSupplementFiles.push({...window.selfClassRequirementImages.capture(file),lastModified:file.lastModified});
      }
    }
    renderEducatorSupplementFiles();
  }
  function strategyFromEducatorRequirements(text,supplement,start,end,supplementOnly=false) {
    const content=[text,supplement].filter(Boolean).join('；');
    if(!content||/待定|不确定|仍有冲突/.test(content))
      throw new Error('请明确上课时段和频次。每月安排需明确拆分为每周或每两周。');
    const analysisError=simulatedAiAnalysisError(content);
    if(analysisError)throw new Error(analysisError.message||`暂未生成策略，请确认${requirementsLabel}后重试。`);
    const draft=supplementOnly?copyData(state.draft):initialDraft(start,end);
    const dayCap=content.replace(/\s/g,'').match(/每天(?:最多|不超过)(\d+)节/u)?.[1];
    if(dayCap)draft.global.stages.forEach(stage=>{stage.dayCap=dayCap;});
    const frequency=/每(两周|周)\s*(?:尽量)?(?:各)?(?:固定|安排|排)?\s*(\d+)(?:\s*[-—–～~至]\s*(\d+))?\s*节/u;
    const statements=content.split(/[。；;\n]+/).filter(Boolean);
    const subjects=courses.map((course,index)=>flowSubmission?.courses[index]?.subject||flowSubmission?.courses[index]?.name||course.name);
    const general=statements.filter(item=>!subjects.some(subject=>item.includes(subject)));
    for(const [index,course] of courses.entries()){
      const own=statements.filter(item=>item.includes(subjects[index]));
      const requirements=[...general,...own];
      if(supplementOnly&&!requirements.length)continue;
      const match=requirements.map(item=>item.match(frequency)).filter(Boolean).at(-1);
      if(!match&&requirements.some(item=>/每月/.test(item)))throw new Error(`请将${course.name}的每月频次明确为每周或每两周，并确认课节数。`);
      const rules=requirements.flatMap(item=>{
        const range=item.match(/\b(\d{2}:\d{2})\s*[-—–至]\s*(\d{2}:\d{2})\b/u);
        const days=[...new Set([...item.matchAll(/周[一二三四五六日]/g)].map(day=>day[0]))];
        if(!days.length||!range&&!/只能|仅限|只在|指定范围/.test(item))return [];
        if(/禁排|不可排|不能上课/.test(item))return [];
        const type=/优先/.test(item)?'优先':range&&/固定|必须/.test(item)?'固定':'常规';
        return [{type,...(type==='常规'?{range:'specified'}:{}),weekdays:days,allDay:!range,start:range?.[1]||'',end:range?.[2]||''}];
      });
      if(!match&&!rules.length&&!/按(?:照)?老师.*(?:时间|日程)|不限|常规/u.test(requirements.join('；')))
        throw new Error(`请明确${course.name}的周／双周频次或具体上课时段。`);
      const previous=state.draft?.courses?.[course.id]?.[0]||draft.courses[course.id][0];
      if(/禁排|不可排|不能上课/.test(requirements.join('；')))
        throw new Error(`${course.name}有不可排时段，请在修改${strategyLabel}中设置不可排规则。`);
      const segment={...previous,start,end,completion:'按频次排课',frequencyPeriod:match?.[1]==='两周'?'biweek':match?'week':previous.frequencyPeriod,
        frequencyMin:match?Number(match[2]):previous.frequencyMin,frequencyMax:match?Number(match[3]||match[2]):previous.frequencyMax,
        unavailableTimeRules:[],rangeMode:rules.some(specifiedRegular)?'specified':'all',timeRules:rules.length?rules:[{type:'常规',weekdays:[],allDay:false,start:'',end:''}]};
      segment.frequency=formatFrequency(segment);
      segment.time=formatTimeRequirement(segment);
      normalizeCourseDayCap(segment);
      draft.courses[course.id]=supplementOnly?draft.courses[course.id].map(item=>{
        if(match)Object.assign(item,{frequencyPeriod:segment.frequencyPeriod,frequencyMin:segment.frequencyMin,frequencyMax:segment.frequencyMax,frequency:segment.frequency,completion:segment.completion});
        if(rules.length||/按(?:照)?老师.*(?:时间|日程)|不限|常规/u.test(requirements.join('；'))) {
          item.timeRules=copyData(segment.timeRules);
          item.rangeMode=segment.rangeMode;
          item.time=segment.time;
        }
        normalizeCourseDayCap(item);
        return item;
      }):[segment];
    }
    return draft;
  }
  function matchingReviewSnapshot(){
    return {draft:state.draft,dates:orderDates,endRule:state.orderEndRule,requirement:educatorRequirementText,
      supplement:state.supplement,files:state.files,supplementHistory:educatorSupplementHistory,analysis:state.aiSnapshot,
      teacherRequirements:state.teacherRequirements,
      specifiedTeachers:{...state.direct},multiSpecifiedTeachers:{...state.multiSpecified}};
  }
  function saveMatchingReview(){
    if(!state.draft)return;
    const saved=matchingReviewSnapshot();
    if(consultPreview)notifyConsultParent({type:'consult-preview-updated',consultId:flowOrder.consultId,matchingReview:saved});
    else if(!homeroomNewOrder) {
      try {localStorage.setItem(educatorStrategyKey(),JSON.stringify(saved));}
      catch { /* 浏览器禁用存储时，本页仍复用新策略。 */ }
    }
  }
  function applyEducatorStrategy({showStrategy=false,continueToSchedule=false,chooseTeachers=false}={}) {
    state.editing=false;
    state.dirty=false;
    state.recommended=false;
    state.selected={};
    preparedTeacherRecommendations=null;
    generateCoursePlans();
    saveMatchingReview();
    renderOrder();
    closeRequirementReview();
    if(continueToSchedule&&(chooseTeachers||canGenerateWithSpecifiedTeachers()))continueAfterEducatorAnalysis({chooseTeachers});
    else if(state.step===3)openTeacherSelection();
    else {
      renderWizard();
      if(showStrategy)openTeacherStrategyReview();
    }
  }
  function educatorStrategyKey() {return `educator-verified-strategy:${flowOrder.id}`;}
  function loadEducatorStrategy() {
    try {
      const saved=consultPreview?flowOrder.matchingReview:JSON.parse(localStorage.getItem(educatorStrategyKey())||'null');
      if(!saved?.dates?.start||!courses.every(course=>Array.isArray(saved.draft?.courses?.[course.id])))return;
      state.draft=normalizeDraft(saved.draft,saved.dates,normalizeOrderEndRule(saved.endRule)===endRules[0]?saved.dates.end:'');
      state.orderEndRule=normalizeOrderEndRule(saved.endRule);
      state.supplement=saved.supplement||'';
      state.files=Array.isArray(saved.files)?saved.files:[];
      educatorSupplementHistory=Array.isArray(saved.supplementHistory)?saved.supplementHistory:null;
      state.aiSnapshot=saved.analysis;
      educatorRequirementText=saved.requirement??null;
      Object.assign(orderDates,saved.dates);
      if(saved.teacherRequirements)state.teacherRequirements=Object.fromEntries(courses.map(course=>[
        course.id,normalizeTeacherRequirement(course,saved.teacherRequirements[course.id])
      ]));
      if(saved.specifiedTeachers)state.direct=copyData(saved.specifiedTeachers);
      if(saved.multiSpecifiedTeachers)state.multiSpecified=copyData(saved.multiSpecifiedTeachers);
    } catch { /* 恢复原排课单策略。 */ }
  }
  function regenerateEducatorRequirements() {
    if($('.wizard').dataset.loading==='true')return;
    const input=$('#educatorRequirementSupplement');
    const values={...educatorRequirementDraft,[input.dataset.requirementField]:input.value.trim()};
    values.start=$('[data-educator-analysis-date="start"]')?.value??values.start;
    values.end=$('[data-educator-analysis-date="end"]')?.value??values.end;
    values.mode=$('#educatorAnalysisEndMode')?.value??values.mode;
    if(values.mode===endRules[1])values.end='';
    if(!values.start||values.mode===endRules[0]&&(!values.end||values.end<values.start)){
      const message=!values.start?'请选择开课日期。':'请选择不早于开课日期的结课日期。';
      educatorRequirementDraft=values;
      educatorAnalysisIssues=[message,...educatorAnalysisIssues.filter(issue=>!window.orderAnalysisSummary.isDateGuidanceIssue(issue))];
      renderEducatorRequirementPage();
      $(values.start?'[data-educator-analysis-date="end"]':'[data-educator-analysis-date="start"]')?.focus();
      return;
    }
    if(collectingRenewalRequirements()&&!values.text){
      const error=$('#educatorRequirementError');
      error.textContent='请填写排课时间要求。';
      error.hidden=false;
      input.focus();
      return;
    }
    if(homeroomNewOrder&&lockedSlotModes.size){
      activeSlotLocks=window.studentSlotLocks.active();
      const error=validateLockedSlots(values);
      if(error){notify(error);return;}
    }
    const assignments=[];
    for(const course of courses) {
      const input=$(`#wizardBody [data-specified-input="${course.id}"]`);
      if(!input?.value.trim())continue;
      const teacher=resolveSpecifiedTeacher(input.value);
      if(!teacher){notify(`请核对${course.name}的老师姓名或工号`);input.focus();return;}
      if(!canSelectTeacher(course,teacher)){input.focus();return;}
      assignments.push([course.id,teacher]);
    }
    for(const [courseId,teacher] of assignments) {
      setSpecifiedChoices(courseId,[...specifiedChoices(courseId),teacher]);
      refreshStrategyTeacher(courseId);
    }
    const chooseTeachers=salesAdvisorConsult||(educatorOrderAnalysis||homeroomNewOrder||renewalPreview)&&!canGenerateWithSpecifiedTeachers();
    const datesEdited=values.start!==orderDates.start||values.end!==orderDates.end||values.mode!==state.orderEndRule;
    values.confirmedDates={
      start:Boolean(values.confirmedDates?.start||values.start!==orderDates.start),
      end:Boolean(values.confirmedDates?.end||values.end!==orderDates.end||values.mode!==state.orderEndRule)
    };
    if(consultPreview&&requirementEditSnapshot&&!values.reply&&!educatorSupplementFiles.length&&!datesEdited&&
      !courses.some(course=>state.direct[course.id]!==requirementEditSnapshot.direct[course.id]||
        state.multiSpecified[course.id]!==requirementEditSnapshot.multiSpecified[course.id])){
      const error=$('#educatorRequirementError');
      error.textContent=educatorConsultScheduling?'请补充排课要求、添加附件或调整指定老师。':'请补充排课要求或添加附件。';
      error.hidden=false;
      return;
    }
    if(educatorAnalysisPassed&&!values.reply&&!educatorSupplementFiles.length&&!datesEdited){
      if(!state.draft)finishAiAnalysis(2,{useSubmitted:true,open:false});
      const error=validateDraft();
      if(error){notify(error);return;}
      requirementEditSnapshot=null;
      educatorReanalysis=false;
      continueAfterEducatorAnalysis({chooseTeachers});
      return;
    }
    educatorRequirementDraft=values;
    if(window.requestSchedulingAnalysis){
      setLoading(null,null,token=>analyzeEducatorRequirementPage({chooseTeachers,token}),true);
    }else setAnalysisLoading(()=>analyzeEducatorRequirementPage({chooseTeachers}));
  }
  async function analyzeEducatorRequirementPage({chooseTeachers=false,token}={}) {
    const originalRenewal=collectingRenewalRequirements();
    const {start,end,mode,text,supplement,reply}=educatorRequirementDraft;
    const attachments=[...educatorSupplementFiles];
    const firstIntake=originalRenewal||homeroomNewOrder&&!text&&!educatorAnalysisIssues.length&&!requirementHistory().length;
    const primaryText=firstIntake&&!text?reply:text;
    if(firstIntake){
      educatorRequirementDraft.text=primaryText;
      flowSubmission.requirementAttachments=attachments;
      educatorRequirementDraft.reply='';
    }
    const previousAnalysis=educatorAnalysisIssues.join('\n');
    const combinedSupplement=[supplement,firstIntake?'':reply].filter(Boolean).join('\n');
    const submission={...flowSubmission,start,end,endMode:mode===endRules[1]?'FINISH_ALL':'SPECIFIED_DATE'};
    const history=requirementHistory();
    const inputOptions={scene:isChangeFormalOrder?'change':'initial',change:lessonChange||flowOrder.change,requirement:primaryText,
      confirmedDates:educatorRequirementDraft.confirmedDates,
      supplements:firstIntake?[]:[...history,...((reply||attachments.length||!history.length&&supplement)?
        [{analysis:previousAnalysis,text:reply||(!history.length?supplement:''),attachments}]:[])]};
    const example=demoAnalysis.demoAnalysisMatch(demoRequirementKind(),
      demoAnalysis.latestAnalysisRequirement(primaryText||supplement,inputOptions.supplements));
    const useArk=Boolean(token&&!example);
    if(token&&!useArk)stopWizardLoading();
    const demoRecord=useArk?null:window.startDemoSchedulingAnalysis(submission,inputOptions);
    // A follow-up can replace an undecided clause while retaining the other original requirements.
    const saveChangeAnalysis=(status,questions=[],strategy)=>{
      const order=window.classChangeOrders.read().find(item=>item.id===flowOrder.id);
      if(!order)return false;
      const supplements=[...(order.supplements||[])];
      if(reply||attachments.length)supplements.push({time:window.classChangeOrders.timestamp(),analysis:previousAnalysis,text:reply,attachments});
      const dateAndTeacherUpdate=status==='SUCCESS'&&educatorOrderAnalysis&&isChangeFormalOrder?{
        start:orderDates.start,submission:{...order.submission,...orderDates,endMode:state.orderEndRule===endRules[1]?'FINISH_ALL':'SPECIFIED_DATE',
          specifiedTeachers:{...order.submission.specifiedTeachers,...Object.fromEntries(courses.map(course=>[course.id,state.direct[course.id]||'']))},
          multiSpecifiedTeachers:{...order.submission.multiSpecifiedTeachers,...Object.fromEntries(courses.map(course=>[course.id,specifiedChoices(course.id)]))}}
      }:{};
      window.classChangeOrders.update(order.id,{...dateAndTeacherUpdate,supplements,strategyAnalysis:{status,questions,educatorReviewed:true,...(strategy?{strategy}:{})}});
      flowOrder.supplements=supplements;
      educatorSupplementHistory=[];
      return true;
    };
    const failure=(message,demoFailure=false,strategyFailed=false)=>{
      strategyValidationFailed=strategyFailed;
      demoRecord?.('NOT_PASS',{analysis_status:'NOT_PASS',confirmation_message:message});
      if(!demoFailure&&homeroomAnalysisWithExpansion())homeroomAnalysisFailures++;
      if(salesAdvisorConsult&&!demoFailure){
        consultAnalysisFailures++;
        notifyConsultParent({type:'consult-analysis-attempts',consultId:flowOrder.consultId,count:consultAnalysisFailures,issue:message,supplements:inputOptions.supplements});
      }
      educatorAnalysisPassed=false;
      educatorAnalysisIssues=[message];
      if(originalRenewal){
        renewalSubmittedRequirements={start,end,mode,text,attachments,
          teacherStyle:educatorRequirementDraft.teacherStyle,teacherGender:educatorRequirementDraft.teacherGender};
      }
      if(!saveChangeAnalysis('BUSINESS_FAILED',educatorAnalysisIssues)&&!firstIntake)recordEducatorSupplement(reply,attachments,previousAnalysis);
      if(consultPreview&&(reply||attachments.length)){
        notifyConsultParent({type:'consult-preview-updated',consultId:flowOrder.consultId,matchingReview:matchingReviewSnapshot()});
      }
      educatorRequirementDraft.reply='';
      educatorSupplementFiles=[];
      rememberPendingAnalysis();
      renderEducatorRequirementPage();
      $('#educatorRequirementIssues')?.focus();
    };
    let liveStrategy;
    if(useArk){
      let result;
      try{
        result=await window.requestSchedulingAnalysis(submission,inputOptions);
      }catch(error){
        if(wizardLoadingToken!==token)return;
        stopWizardLoading();
        notify(error.message||'火山方舟分析暂不可用，请重试。');
        return;
      }
      if(wizardLoadingToken!==token)return;
      stopWizardLoading();
      if(result.questions.length){failure(result.questions.join('\n'));return;}
      liveStrategy=result.strategy;
    }else if(!example){
      failure(demoAnalysis.demoAnalysisFailure,true);
      return;
    }
    const targetDates=demoAnalysis.strategyDateRange(liveStrategy);
    const effective=targetDates||{start,end,endMode:submission.endMode};
    let draft;
    try {
      draft=liveStrategy?loadSubmittedStrategy(liveStrategy,effective.start,effective.endMode==='FINISH_ALL'?'':effective.end):
        strategyFromEducatorRequirements(demoAnalysis.demoAnalysisExamples.schedule,'',start,mode===endRules[1]?'':end);
    }
    catch(error){failure(error.message,false,Boolean(liveStrategy));return;}
    const previous={draft:state.draft,mode:state.orderEndRule,dates:{...orderDates}};
    state.draft=draft;
    state.orderEndRule=effective.endMode==='FINISH_ALL'?endRules[1]:endRules[0];
    Object.assign(orderDates,{start:effective.start,end:effective.end});
    const validation=validateDraft();
    if(validation){
      state.draft=previous.draft;
      state.orderEndRule=previous.mode;
      Object.assign(orderDates,previous.dates);
      failure(validation,false,Boolean(liveStrategy));
      return;
    }
    homeroomAnalysisFailures=0;
    strategyValidationFailed=false;
    clearPendingAnalysis();
    if(!saveChangeAnalysis('SUCCESS',[],liveStrategy)&&!firstIntake)recordEducatorSupplement(reply,attachments,previousAnalysis);
    educatorSupplementFiles=[];
    educatorRequirementText=primaryText;
    if(renewalPreview&&renewalExpansionCourses.length){
      const {teacherStyle='',teacherGender=''}=educatorRequirementDraft;
      renewalTeacherPreferences={teacherStyle,teacherGender};
      for(const course of renewalExpansionCourses){
        const requirement=teacherRequirementFor(course);
        requirement.styles=teacherStyle?[teacherStyle]:[];
        requirement.gender=teacherGender;
      }
    }
    state.supplement=combinedSupplement;
    if(!firstIntake)state.files=[...new Map([...state.files,...attachments].map(file=>[file?.imageId||file?.name||file,file])).values()];
    educatorAnalysisIssues=[];
    educatorAnalysisPassed=true;
    educatorReanalysis=false;
    if(salesAdvisorConsult&&consultAnalysisFailures){
      consultAnalysisFailures=0;
      notifyConsultParent({type:'consult-analysis-attempts',consultId:flowOrder.consultId,count:0});
    }
    state.aiSnapshot={global:globalAnalysisSummary(),courses:Object.fromEntries(courses.map(course=>{
      const segment=draft.courses[course.id][0];
      return [course.id,`${segment.frequency}，${segment.time}。`];
    }))};
    demoRecord?.('PASS',{analysis_status:'PASS',strategy:state.draft});
    requirementEditSnapshot=null;
    educatorRequirementDraft=currentEducatorRequirementDraft();
    applyEducatorStrategy({continueToSchedule:true,chooseTeachers});
  }
  function continueAfterEducatorAnalysis({chooseTeachers=false}={}){
    if(chooseTeachers||!canGenerateWithSpecifiedTeachers()){
      openTeacherSelection();
      return;
    }
    state.selected=Object.fromEntries(courses.map(course=>[course.id,state.direct[course.id]]));
    submitScheduleGeneration();
  }
  function openTeacherSupplementReview() {
    resetStrategyReviewFooter();
    $('#flowRequirementsTitle').textContent='补充排课要求';
    $('#flowRequirementsContent').innerHTML=`<section class="flow-requirements-section">${requirementTimelineMarkup()}</section>
      <section class="flow-requirements-section"><h3>补充排课要求</h3><textarea id="teacherDirectSupplement" maxlength="2000" placeholder="输入需要补充或更正的排课要求"></textarea>${demoAnalysis.demoAnalysisHint(demoRequirementKind())}<div class="teacher-direct-review-actions"><button type="button" class="btn" id="closeTeacherSupplement">取消</button><button type="button" class="btn btn-primary" id="saveTeacherSupplement">保存并重新分析策略</button></div></section>`;
    $('#flowRequirementsOverlay').hidden=false;
    $('#teacherDirectSupplement').focus();
  }
  function openTeacherDesignation(courseId) {
    const course=courses.find(item=>item.id===courseId);
    if(!course) return;
    resetStrategyReviewFooter();
    const current=course.history.filter(item=>item[1]==='当前');
    const historical=course.history.filter(item=>item[1]==='历史');
    $('#flowRequirementsTitle').textContent=`指定老师 · ${course.name}`;
    $('#flowRequirementsContent').innerHTML=`<section class="flow-requirements-section teacher-direct-designation"><h3>当前授课老师</h3><div class="teacher-list">${current.map(item=>`<button type="button" class="teacher-choice" data-fill-direct-teacher="${escapeHtml(item[0])}">${escapeHtml(item[0])}</button>`).join('')||'—'}</div><h3>历史授课老师</h3><div class="teacher-list">${historical.map(item=>`<button type="button" class="teacher-choice" data-fill-direct-teacher="${escapeHtml(item[0])}">${escapeHtml(item[0])}</button>`).join('')||'—'}</div><label>老师姓名或工号<input id="teacherDirectName" data-direct-course="${courseId}" value="${escapeHtml(state.direct[courseId]||'')}" placeholder="输入老师姓名或工号"></label><div class="teacher-direct-review-actions"><button type="button" class="btn" data-clear-direct-teacher="${courseId}" ${state.direct[courseId]?'':'disabled'}>取消指定</button><button type="button" class="btn btn-primary" data-save-direct-teacher="${courseId}">确认指定</button></div></section>`;
    $('#flowRequirementsOverlay').hidden=false;
  }
  let wizardLoadingTimer;
  let wizardLoadingToken;
  let wizardAnalysisLoading=false;
  function stopWizardLoading(fade=true) {
    const wizard=$('.wizard');
    clearTimeout(wizardLoadingTimer);
    wizardLoadingToken=null;
    wizardAnalysisLoading=false;
    wizard.dataset.loading='false';
    $('#closeWizard').disabled=false;
    for(const id of ['viewTeacherStrategy','viewFlowRequirements','viewTeacherRequirements','refreshTeacherApprovalStatus','viewOrderApprovalResults'])$('#'+id).disabled=false;
    window.analysisMotion.stop(wizard,fade);
  }
  const setAnalysisLoading=callback=>setLoading(null,null,callback);
  function setLoading(title,description,callback,waitForResult=false) {
    const wizard=$('.wizard');
    wizardAnalysisLoading=title===null;
    wizard.dataset.loading='true';
    $('#closeWizard').disabled=!wizardAnalysisLoading;
    for(const id of ['viewTeacherStrategy','viewFlowRequirements','viewTeacherRequirements','refreshTeacherApprovalStatus','viewOrderApprovalResults'])$('#'+id).disabled=true;
    const options={title,description,header:$('.wizard-header'),surface:[$('#wizardBody'),$('#wizardFooter')]};
    if(wizardAnalysisLoading)window.analysisMotion.startAnalysis(wizard,options);
    else window.analysisMotion.start(wizard,options);
    if(waitForResult){
      wizardLoadingToken=Symbol('analysis');
      callback(wizardLoadingToken);
      return;
    }
    wizardLoadingTimer=setTimeout(()=>{
      stopWizardLoading();
      callback();
      if(!$('#modalBackdrop').hidden&&wizard.dataset.planningMotion!=='true')
        window.analysisMotion.reveal($('#wizardBody'),'.strategy-course-card, .strategy-summary, .teacher-course-card, .homeroom-analysis-result, .supplement-ai-error, #educatorRequirementIssues');
      else if(!$('#resultPage').hidden)
        window.analysisMotion.reveal($('#resultPage'),'.formal-lesson');
    },1050);
  }
  function simulatedAiAnalysisError(requirement=state.supplement) {
    const text=requirement.replace(/\s+/g,'');
    if(text.includes('展示技术报错样式')) return {status:'TECHNICAL_FAILED'};
    if(text.includes('报错')) {
      return {kind:'BUSINESS_FAILED',message:'写作10.10-11.20日固定每周一08:20-10:20与听力11.1-11.10日固定上课时间冲突，请确认后重新提交AI分析'};
    }
    if(text.includes('进入对话')) return {kind:'DIALOGUE',message:''};
    if(text.includes('展示冲突沟通')) return {kind:'CONFLICT',message:'补充要求同时提出写作每周一 18:30—20:30 固定上课，以及同一时段不可排。'};
    const mondayBan=/周一18:30[—\-~至]20:30(?:禁排|不可排|不能上课|不上课)/u.test(text);
    const mondayFixed=/(?:固定|必须).*周一18:30[—\-~至]20:30|周一18:30[—\-~至]20:30.*(?:固定|必须)/u.test(text);
    if(mondayBan&&mondayFixed) {
      return {kind:'CONFLICT',message:'补充要求同时提出写作每周一 18:30—20:30 固定上课，以及同一时段不可排。'};
    }
    if((smartReplan||singleSmartChange)&&!(singleSmartChange&&defaultReplanTiming(text))&&window.orderAnalysisSummary.isPlaceholderChangeRequirement(text)&&
      !/\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}.*\d{1,2}:\d{2}/u.test(text)){
      return {kind:'BUSINESS_FAILED',questions:['请明确目标课程的上课日期、时段或上课频次。']};
    }
    if(submittingTeacherChange&&window.orderAnalysisSummary.isPlaceholderChangeRequirement(text)){
      return {kind:'BUSINESS_FAILED',questions:['请写明本次要更换的老师或新老师的具体要求，以及是否保留原课节安排。']};
    }
    if(homeroomSupplement&&(/待定|不确定|不知道|仍有冲突/.test(text)||
      (!lessonChange&&!state.files.length&&(text.length<6||/^(时间灵活|时间不限|尽量安排|都可以|排课)[。！!]*$/.test(text))&&
        !(!text&&lockedSlotModes.size)))){
      return {kind:'BUSINESS_FAILED',questions:['排课时间要求尚不足以确定安排。请补充可执行的上课日期、频次或时段。']};
    }
    return null;
  }
  function analyzeSupplement(){
    if($('.wizard').dataset.loading==='true')return;
    if(!orderDates.start) {notify('请选择开课日期');return;}
    if(state.orderEndRule===endRules[0]&&(!orderDates.end||orderDates.end<orderDates.start)) {notify('结课日期不能为空，且不能早于开课日期');return;}
    if(!validScheduleTimezone(state.scheduleTimezone)) {notify('请选择有效的上课时区（例如 Europe/London）');return;}
    activeSlotLocks=window.studentSlotLocks.active();
    const lockError=validateLockedSlots();
    if(lockError){lockedSlotModes.forEach(refreshStrategyTeacher);notify(lockError);return;}
    const requirement=lessonChange?.intakeText||(smartReplan?orderText:lessonChange?.requirement||orderText);
    const supplement=state.supplement.trim();
    const supplements=changeAnalysisReview?[...changeSupplements]:requirementHistory();
    if(changeAnalysisReview&&supplement&&supplement!==requirement&&
        supplement!==demoAnalysis.latestAnalysisRequirement(requirement,supplements)&&!supplements.at(-1)?.attachments?.length){
      supplements.push({text:supplement,analysis:educatorAnalysisIssues.join('\n'),attachments:state.files});
    }
    const input=demoAnalysis.latestAnalysisRequirement(requirement,supplements);
    const example=demoAnalysis.demoAnalysisMatch(demoRequirementKind(),input);
    if(example)state.supplement=String(input);
    const live=Boolean(window.requestSchedulingAnalysis&&flowSubmission&&!example);
    const submission={...flowSubmission,...orderDates,endMode:state.orderEndRule===endRules[0]?'SPECIFIED_DATE':'FINISH_ALL'};
    const inputOptions={scene:submittingTeacherChange?'conditionCheck':lessonChange||isChangeFormalOrder?'change':'initial',
      change:lessonChange||flowOrder.change,requirement,supplements,
      confirmedDates:{start:orderDates.start!==defaultOrderDates.start,
        end:activeOrderEnd()!==defaultOrderDates.end}};
    const demoRecord=live?null:window.startDemoSchedulingAnalysis(submission,inputOptions);
    if(!live&&!example){
      const rejected={questions:[demoAnalysis.demoAnalysisFailure]};
      demoRecord?.('NOT_PASS',rejected);
      if(homeroomSupplement)showHomeroomAnalysisError(rejected);
      else showAiAnalysisError(demoAnalysis.demoAnalysisFailure);
      return;
    }
    const aiError=live||example||state.requirementConversation?.sourceText===state.supplement&&state.requirementConversation.resolution?null:simulatedAiAnalysisError();
    state.aiAnalysisError='';
    if(!homeroomSupplement&&(aiError?.kind==='CONFLICT'||aiError?.kind==='DIALOGUE')) {openRequirementConversation(aiError);return;}
    const finish=async token=>{
      let liveStrategy;
      if(token){
        try {
          const result=await window.requestSchedulingAnalysis(submission,inputOptions);
          if(wizardLoadingToken!==token)return;
          stopWizardLoading();
          if(result.questions.length){
            if(submittingTeacherChange&&state.homeroomAnalysisResult&& ++homeroomAnalysisFailures>=3){clearPendingAnalysis();publishLessonChangeAnalysis('TRANSFER');return;}
            if(smartReplan&&homeroomAnalysisWithExpansion())homeroomAnalysisFailures++;
            if(homeroomSupplement)showHomeroomAnalysisError(result);
            else showAiAnalysisError(result.questions.join('\n'));
            return;
          }
          if(submittingTeacherChange){
            clearPendingAnalysis();
            publishLessonChangeAnalysis('SUCCESS');
            return;
          }
          liveStrategy=result.strategy;
          if(liveStrategy){
            const previous={draft:state.draft,start:orderDates.start,end:orderDates.end,mode:state.orderEndRule};
            const target=demoAnalysis.strategyDateRange(liveStrategy);
            const draft=loadSubmittedStrategy(liveStrategy,target?target.start:orderDates.start,target?target.end:activeOrderEnd());
            if(target){
              Object.assign(orderDates,{start:target.start,end:target.end});
              state.orderEndRule=target.endMode==='FINISH_ALL'?endRules[1]:endRules[0];
            }
            state.draft=draft;
            const error=validateDraft();
            if(error){
              state.draft=previous.draft;
              Object.assign(orderDates,{start:previous.start,end:previous.end});
              state.orderEndRule=previous.mode;
              if(homeroomSupplement)showHomeroomAnalysisError({questions:[error],strategyValidation:true});
              else showAiAnalysisError(error);
              return;
            }
          }
        }catch(error){
          if(wizardLoadingToken&&wizardLoadingToken!==token)return;
          stopWizardLoading();
          if(submittingTeacherChange){clearPendingAnalysis();publishLessonChangeAnalysis('TECHNICAL_FAILED');return;}
          notify(error.message||'火山方舟分析暂不可用，请重试。');
          return;
        }
      }
      if(homeroomSupplement&&aiError){showHomeroomAnalysisError(aiError);return;}
      if(aiError?.status==='TECHNICAL_FAILED') {state.step=1;renderWizard();notify('系统调用失败，请重新提交AI分析');return;}
      if(aiError) { showAiAnalysisError(aiError.message); return; }
      if(lessonChange){
        const result=calculateChangeLessons();
        if(result.questions){demoRecord?.('NOT_PASS',{questions:result.questions});showHomeroomAnalysisError({...result,strategyValidation:Boolean(liveStrategy)});return;}
        state.changeLessons=result.lessons;
        state.replanTeachers=result.teachers;
        const direct={};
        for(const course of courses){
          const specified=specifiedChangeTeacher(course.id);
          if(!specified)continue;
          const teacher=specifiedChangeTeacherName(specified);
          const name=course.courseName||course.name;
          if(!teacher){
            const error={questions:[`${name}：未找到指定老师，请返回核对老师姓名。`]};
            demoRecord?.('NOT_PASS',error);
            showHomeroomAnalysisError(error);
            return;
          }
          if(sameChangeTeacher(teacher,originalChangeTeacher(course.id))||
            !matchesTeacherRequirements(course,teacher)||!changeTeacherCovers(course.id,teacher)){
            const error={questions:[`${name}：${specified.name}无法接替当前课节，请返回核对老师和上课时段。`]};
            demoRecord?.('NOT_PASS',error);
            showHomeroomAnalysisError(error);
            return;
          }
          direct[course.id]=teacher;
        }
        if(Object.keys(direct).length)state.direct=direct;
        const dates=state.changeLessons.map(row=>row[0]).sort();
        if(!smartScheduleChange&&!liveStrategy)Object.assign(orderDates,{start:dates[0],end:dates.at(-1)});
      }
      strategyValidationFailed=false;
      const reviewChange=singleLessonChange&&Boolean(state.homeroomAnalysisResult);
      state.homeroomAnalysisResult=null;
      if(changeAnalysisReview)clearPendingAnalysis();
      publishLessonChangeAnalysis('SUCCESS',[],liveStrategy);
      if(submittingTeacherChange){
        demoRecord?.('PASS',{analysis_status:'PASS',confirmation_message:''});
        return;
      }
      if(smartScheduleChange){
        if(!liveStrategy)finishAiAnalysis(3,{open:false});
        demoRecord?.('PASS',{analysis_status:'PASS',strategy:state.draft});
        educatorAnalysisIssues=[];
        educatorAnalysisPassed=true;
        educatorRequirementDraft=currentEducatorRequirementDraft();
        continueWithSpecifiedChangeTeachers();
        return;
      }
      if(reviewChange){
        if(!liveStrategy)finishAiAnalysis(3,{open:false});
        demoRecord?.('PASS',{analysis_status:'PASS',strategy:state.draft});
        educatorAnalysisIssues=[];
        educatorAnalysisPassed=true;
        educatorRequirementDraft=currentEducatorRequirementDraft();
        openWizard(1);
      }else if(liveStrategy)continueAfterSupplementAnalysis(homeroomSupplement||consultPreview?3:2);
      else{
        finishAiAnalysis();
        demoRecord?.('PASS',{analysis_status:'PASS',strategy:state.draft});
      }
    };
    if(live)setLoading(null,null,finish,true);
    else setAnalysisLoading(finish);
  }
  function showAiAnalysisError(message) {
    state.aiAnalysisError=message;
    state.step=1;
    renderWizard();
  }
  function showHomeroomAnalysisError(error) {
    strategyValidationFailed=Boolean(error.strategyValidation);
    educatorAnalysisPassed=false;
    const technical=error.status==='TECHNICAL_FAILED';
    const fallback='请确认是否存在互相冲突的排课要求，并明确本次应采用的上课时段。';
    state.homeroomAnalysisResult={
      technical,
      questions:technical?['系统调用失败，请重新提交 AI 分析。']:error.questions||[error.message||fallback]
    };
    publishLessonChangeAnalysis(technical?'TECHNICAL_FAILED':'BUSINESS_FAILED',state.homeroomAnalysisResult.questions);
    if(changeAnalysisReview){
      educatorAnalysisIssues=state.homeroomAnalysisResult.questions;
      educatorRequirementDraft=currentEducatorRequirementDraft();
      if(lessonChange.dateRange)Object.assign(educatorRequirementDraft,lessonChange.dateRange);
      rememberPendingAnalysis();
    }
    openWizard(1);
    if(changeAnalysisReview)$('#educatorRequirementIssues')?.focus();
  }
  function publishLessonChangeAnalysis(status,questions=[],strategy){
    if(!lessonChange)return;
    if(changeAnalysisReview){
      const dateRange=(status==='SUCCESS'&&demoAnalysis.strategyDateRange(strategy))||lessonChange.dateRange;
      notifyHomeroomSupplement('homeroom-change-analysis',{supplements:changeSupplements,dateRange,strategyAnalysis:{status,questions,...(strategy?{strategy}:{})}});
      return;
    }
    const current=state.supplement.trim();
    const text=current===previousChangeText?'':current.startsWith(previousChangeText)?current.slice(previousChangeText.length).trim():current;
    const attachments=state.files.filter(file=>!previousChangeFiles.has(file));
    if(text||attachments.length)changeSupplements.push({time:window.classChangeOrders.timestamp(),text,attachments});
    previousChangeText=current;
    attachments.forEach(file=>previousChangeFiles.add(file));
    notifyHomeroomSupplement('homeroom-change-analysis',{supplements:changeSupplements,strategyAnalysis:{status,questions}});
  }
  function homeroomAnalysisResult() {
    const result=state.homeroomAnalysisResult;
    if(!result)return educatorReanalysis?`<section class="supplement-panel homeroom-analysis-result">
      <header class="supplement-panel-header"><h3>智能分析结果</h3>${window.orderAnalysisSummary.analysisStatusMarkup('修改要求重新分析')}</header>
    </section>`:'';
    return `<section class="supplement-panel homeroom-analysis-result" role="alert">
      <header class="supplement-panel-header"><h3>智能分析结果</h3>${window.orderAnalysisSummary.analysisStatusMarkup('待补充')}</header>
      <div class="supplement-panel-content"><ol>${result.questions.map(question=>`<li>${escapeHtml(question)}</li>`).join('')}</ol></div>
    </section>`;
  }
  function openRequirementConversation(error) {
    const reason=error.message||'写作10.10-11.20日固定每周一08:20-10:20与听力11.1-11.10日固定上课时间冲突，请确认该时段固定排课课程';
    const options=error.message
      ?[
        {label:'保留写作固定时段',detail:'取消同一时段的禁排要求',reply:'保留写作每周一18:30-20:30固定上课，取消该时段禁排'},
        {label:'保留禁排要求',detail:'写作改用其他可排时段',reply:'写作周一18:30-20:30不可排，改用其他可排时段'}
      ]
      :[
        {label:'该时段固定排写作',detail:'听力调整至其他可排时段',reply:'该时段固定排写作，听力调整至其他可排时段'},
        {label:'该时段固定排听力',detail:'写作调整至其他可排时段',reply:'该时段固定排听力，写作调整至其他可排时段'}
      ];
    const conversation={
      sourceText:state.supplement,
      reason:'',
      options,
      stage:'analyzing',
      messages:[{role:'assistant',text:window.analysisMotion.analysisCopy.title,loading:true}],
      resolution:''
    };
    state.requirementConversation=conversation;
    openWizard(1.5);
    setTimeout(()=>{
      if(state.requirementConversation!==conversation||state.step!==1.5||$('#modalBackdrop').hidden) return;
      conversation.reason=reason;
      conversation.stage='awaiting';
      conversation.messages[0]={role:'assistant',text:reason};
      renderRequirementConversation();
    },2000);
  }
  let teacherPlanningJob=null;
  let preparedTeacherRecommendations=null;
  function openTeacherSelection() {
    if(checkProcessingStudentCoverage(openTeacherSelection))return;
    if(state.coursePlans&&state.recommended) {openWizard(3);return;}
    if(!teacherPlanningJob||teacherPlanningJob.draft!==state.draft) {
      const job={draft:state.draft};
      teacherPlanningJob=job;
      setTimeout(()=>{
        if(teacherPlanningJob!==job)return;
        teacherPlanningJob=null;
        if(state.draft!==job.draft)return;
        const viewing=!$('#modalBackdrop').hidden&&state.step===3;
        try {
          generateCoursePlans();
          pickerClosedCourses.clear();
          pickerExpandedCandidates.clear();
          preparedTeacherRecommendations=Object.fromEntries(courses.map(course=>[course.id,recommendTeachersForCourse(course)]));
          state.recommended=true;
        } catch(error) {
          state.coursePlans=null;
          state.recommended=false;
          console.error('智能检测或推荐老师失败',error);
          if(viewing) {
            if(consultPreview){renderWizard();notify('智能检测未完成，请重新打开选师页面');}
            else {closeWizard();notify('智能检测未完成，请重新点击智能排课');}
          }
          return;
        }
        if(viewing)renderWizard();
      },1800);
    }
    openWizard(3);
  }
  function openWizard(step) { state.step=step; $('#modalBackdrop').hidden=false; renderWizard(); }
  function cancelTeacherStrategyEdit() {
    if(state.strategyEditSnapshot) Object.assign(state,state.strategyEditSnapshot);
    state.dirty=state.strategyEditDirty||false;
    state.strategyEditSnapshot=null;
    state.strategyEditDirty=false;
    state.strategyEditFromTeachers=false;
    state.editing=false;
    openWizard(3);
  }
  function closeWizard(returnToParent=true) {
    const wizard=$('.wizard');
    if(wizard.dataset.loading==='true'){
      if(!wizardAnalysisLoading)return;
      stopWizardLoading(false);
    }
    if(analysisReviewPreview&&returnToParent){
      window.parent.postMessage({kind:'analysis-review-close'},location.origin);
      return;
    }
    if(returnToParent)educatorReanalysis=false;
    if(returnToParent&&requirementEditSnapshot&&state.step===1){
      const {step,direct,multiSpecified,selected,previousStrategy,analysisPassed,issues}=requirementEditSnapshot;
      Object.assign(state,previousStrategy,{direct,multiSpecified,selected});
      if(educatorOrderAnalysis){
        educatorAnalysisPassed=analysisPassed;
        educatorAnalysisIssues=issues;
      }
      requirementEditSnapshot=null;
      educatorRequirementDraft=null;
      educatorSupplementFiles=[];
      if(step){openWizard(step);return;}
    }
    if(returnToParent&&renewalPreview&&homeroomSupplement)saveRenewalProgress();
    window.analysisMotion.stop(wizard,false);
    delete wizard.dataset.planningMotion;
    if(state.strategyEditFromTeachers&&state.step===2) {cancelTeacherStrategyEdit();return;}
    closeRequirementReview();
    state.strategyEditFromTeachers=false;
    $('#modalBackdrop').hidden=true;
    document.body.classList.remove('flow-drawer-open');
    if(homeroomScheduling&&returnToParent&&$('#resultPage').hidden){
      notifyHomeroomOrder('homeroom-order-detail-close');
      return;
    }
    if(scopedCombinedScheduling&&returnToParent&&$('#resultPage').hidden) {history.back();return;}
    if(homeroomSupplement&&returnToParent&&$('#resultPage').hidden)notifyHomeroomSupplement('homeroom-supplement-close');
  }
  function renderWizard() {
    const analysisPage=state.step===1&&(educatorTeacherFlow||educatorConsultScheduling||homeroomNewOrder||renewalPreview||smartScheduleChange||educatorReanalysis||
      Boolean(requirementEditSnapshot||state.restartingSchedule&&(consultPreview||changeAnalysisReview)||
        changeAnalysisReview&&(state.homeroomAnalysisResult||educatorAnalysisPassed)));
    const titles={1:renewalPreview?'续排方案智能分析':consultPreview&&analysisPage?'售前咨单智能分析':analysisPage?'排课要求智能分析':'补充排课要求',1.5:'排课要求沟通确认',2:educatorTeacherFlow?'确认选师方式':'确认排课策略',3:teacherSelectionTitle,4:'查看智能排课结果'};
    const isDrawer=state.step<=4;
    const planning=state.step===3&&teacherPlanningJob?.draft===state.draft;
    const wizard=$('.wizard');
    const wasPlanning=wizard.dataset.planningMotion==='true';
    if(wasPlanning&&!planning){
      window.analysisMotion.stop(wizard);
      delete wizard.dataset.planningMotion;
    }
    $('#modalBackdrop').classList.toggle('flow-drawer-backdrop',isDrawer);
    $('#modalBackdrop').classList.toggle('strategy-edit-modal',state.step===2&&state.strategyEditFromTeachers);
    document.body.classList.toggle('flow-drawer-open',isDrawer);
    $('.wizard').dataset.step=String(state.step);
    wizard.classList.toggle('educator-teacher-flow',educatorTeacherFlow||analysisPage||inTeacherSelection());
    $('#wizardTitle').textContent=titles[state.step];
    $('#wizardFooter').hidden=planning;
    $('#viewFlowRequirements').textContent='查看'+requirementsLabel;
    $('#viewFlowRequirements').hidden=state.step!==2;
    $('#viewTeacherStrategy').textContent='查看'+(inTeacherSelection()?requirementsLabel:strategyLabel);
    $('#viewTeacherStrategy').hidden=planning||!(inTeacherSelection()||state.step===2&&educatorTeacherFlow);
    $('#viewTeacherRequirements').hidden=true;
    renderTeacherApprovalActions(inTeacherSelection()&&!planning||state.step===1&&!educatorOrderAnalysis&&canGenerateWithSpecifiedTeachers());
    $('#closeFlowRequirements').setAttribute('aria-label','关闭');
    $('#wizardBody').classList.remove('teacher-picker');
    $('#wizardBody').classList.toggle('educator-analysis-body',analysisPage);
    if(state.step===1) {
      if(analysisPage)renderEducatorRequirementPage();
      else renderSupplement();
    }
    else if(state.step===1.5) renderRequirementConversation();
    else if(state.step===2) renderAnalysis();
    else if(planning) {
      const body=$('#wizardBody');
      if(!body.children.length)body.innerHTML=courses.map(course=>`<section class="content-card"><div class="content-card-header"><strong>${escapeHtml(course.name)}</strong><span class="meta-chip">${course.hours}课时</span></div></section>`).join('');
      wizard.dataset.planningMotion='true';
      window.analysisMotion.startDetection(wizard,{
        description:'正在核对可排时段并推荐老师',header:$('.wizard-header'),surface:[body]
      });
    }
    else if(state.step===3) renderTeachers();
    else renderCompletedPlan();
    if(wasPlanning&&!planning)window.analysisMotion.reveal($('#wizardBody'),'.teacher-course-card');
    $('#wizardBody').scrollTop=0;
  }
  function strategyTeacherAssignment(course,{optional=false}={}) {
    const selected=specifiedChoices(course.id);
    const isHomeroom=homeroomScheduleView;
    const lockedToRecommendation=isHomeroom&&!course.isHistoricalCourse;
    const hideSearch=isHomeroom&&(smartScheduleChange||renewalPreview||flowOrder.source==='homeroom'||flowOrder.attribute==='新增排课单');
    const searchListId=`specified-teachers-${course.id}`;
    const selectedTags=selected.map(teacher=>`<span class="specified-teacher-tag">${escapeHtml(teacher)}<button type="button"
      data-clear-specified="${course.id}" data-teacher="${escapeHtml(teacher)}" aria-label="取消指定${escapeHtml(teacher)}">×</button></span>`).join('');
    const teacherButtons=relation=>course.history.filter(([,status])=>status===relation).map(([teacher])=>
      `<button type="button" class="teacher-choice ${selected.includes(teacher)?'selected':''}" data-pick-history="${course.id}"
        data-teacher="${escapeHtml(teacher)}" aria-pressed="${selected.includes(teacher)}">${escapeHtml(teacher)}</button>`).join('')||'—';
    const input=`<input class="teacher-input" ${lockedToRecommendation?'disabled':`data-specified-input="${course.id}" list="${searchListId}"`}
      placeholder="${lockedToRecommendation?'扩科科目仅允许系统推荐':'搜索老师'}" aria-label="${lockedToRecommendation?'指定排课老师':'搜索老师'}">`;
    return `<div class="strategy-teacher-assignment" data-strategy-teacher-course="${course.id}">
      ${optional?'':'<strong class="strategy-teacher-heading">指定授课老师</strong>'}
      ${isHomeroom?'':`<div class="teacher-line"><span>当前授课老师</span><div class="teacher-list">${teacherButtons('当前')}</div></div>`}
      ${lockedToRecommendation?'':`<div class="teacher-line"><span>历史授课老师</span><div class="teacher-list">${teacherButtons('历史')}</div></div>`}
      ${hideSearch||lockedToRecommendation?'':`<div class="specified-teacher-search">${input}
        <datalist id="${searchListId}">${specifiedTeacherNames().map(name=>`<option value="${escapeHtml(name)}"></option>`).join('')}</datalist>
        <button type="button" class="supplement-specify-button" data-set-specified="${course.id}">指定</button>
      </div>`}
      <div class="teacher-line specified-teacher-line"><span>指定授课老师</span>
        ${lockedToRecommendation&&!hideSearch?`<div class="specified-teacher-control">${input}</div>`:
          `<div class="specified-teacher-tags">${lockedToRecommendation?'扩科科目仅允许系统推荐':selectedTags||'—'}</div>`}
      </div>
    </div>`;
  }
  const heldSlotDuration=lock=>{
    const [start,end]=lock.time.split('-').map(minutes);
    return end-start;
  };
  const heldCourseKey=name=>{
    const parts=String(name||'').split('-');
    return [...parts.slice(0,3),parts.at(-1)].join('|');
  };
  function teacherForHeldSlot(course,lock) {
    const sameTeacher=name=>window.studentSlotLocks.sameTeacher(lock.teacher,name);
    const sourceCourse=lock.course||flowSubmission?.requestedHeldSlots?.find(item=>item.id===lock.id)?.course;
    if(sourceCourse&&heldCourseKey(sourceCourse)===heldCourseKey(course.name))return course.history.find(([name])=>sameTeacher(name))?.[0]||lock.teacher;
    const historical=course.history.find(([name,relation])=>relation==='历史'&&sameTeacher(name));
    if(historical)return historical[0];
    return course.candidates.find(({name})=>sameTeacher(name)&&matchesTeacherRequirements(course,name))?.name;
  }
  function heldSlotsForCourse(course,dates) {
    return activeSlotLocks.filter(lock=>lock.student===studentNumber&&lock.expiresAt>Date.now()&&
      lockFitsOrder(lock,dates)&&heldSlotDuration(lock)>0&&heldSlotDuration(lock)<=course.hours*60)
      .flatMap(lock=>{
        const teacher=teacherForHeldSlot(course,lock);
        return teacher?[{...lock,teacher}]:[];
      }).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  }
  function heldSlotBlocked(course,lock) {
    const selected=selectedLockedSlots(educatorRequirementDraft||undefined);
    const own=selected.filter(slot=>slot.courseId===course.id);
    if(own.some(slot=>!window.studentSlotLocks.sameTeacher(slot.teacher,lock.teacher)))return true;
    if(own.reduce((sum,slot)=>sum+heldSlotDuration(slot),heldSlotDuration(lock))>course.hours*60)return true;
    return selected.some(slot=>changeSlotsConflict(lock.date,lock.time,slot));
  }
  function preselectRequestedHeldSlots(){
    const requests=flowSubmission?.requestedHeldSlots;
    if(!requests?.length)return;
    const requested=new Map(requests.map(item=>[item.id,item.course]));
    const used=new Set();
    for(const course of courses){
      const options=heldSlotsForCourse(course,educatorRequirementDraft).filter(lock=>requested.has(lock.id)&&
        heldCourseKey(requested.get(lock.id)||lock.course)===heldCourseKey(course.name));
      for(const lock of options){
        if(used.has(lock.id)||heldSlotBlocked(course,lock))continue;
        const selected=lockedSlotChoices.get(course.id)||new Set();
        selected.add(lock.id);
        lockedSlotChoices.set(course.id,selected);
        lockedSlotModes.add(course.id);
        delete state.multiSpecified[course.id];
        state.direct[course.id]=lock.teacher;
        used.add(lock.id);
      }
    }
    if(used.size<requested.size)notify('部分保留时段已失效或与课程要求不符，请核对关联时段。');
  }
  function clearHeldSlotAssociation(courseId){
    lockedSlotModes.delete(courseId);
    lockedSlotChoices.delete(courseId);
  }
  function lockFitsOrder(lock,dates={...orderDates,mode:state.orderEndRule}) {
    return (!dates.start||lock.date>=dates.start)&&(dates.mode!==endRules[0]||!dates.end||lock.date<=dates.end);
  }
  function selectedLockedSlots(dates) {
    return courses.flatMap(course=>{
      if(!lockedSlotModes.has(course.id))return [];
      const requested=lockedSlotChoices.get(course.id);
      return locksForTeacher(state.direct[course.id]).filter(lock=>requested?.has(lock.id)&&lockFitsOrder(lock,dates))
        .map(lock=>({...lock,courseId:course.id}));
    });
  }
  function validateLockedSlots(dates) {
    const slots=selectedLockedSlots(dates);
    for(const id of lockedSlotModes){
      const course=courses.find(item=>item.id===id);
      const chosen=slots.filter(slot=>slot.courseId===id);
      if(!chosen.length||chosen.length!==lockedSlotChoices.get(id)?.size)return `${course.name}：请选择有效的锁定时段，或改用新的排课要求。`;
      const duration=chosen.reduce((sum,slot)=>{
        const [start,end]=slot.time.split('-').map(minutes);
        return sum+end-start;
      },0);
      if(duration>Math.round(courseTargetHours(course)*60))return `${course.name}：所选锁定时段超过课程课时，请减少所选时段。`;
    }
    if(slots.some((slot,index)=>slots.slice(0,index).some(other=>changeSlotsConflict(slot.date,slot.time,other))))
      return '所选锁定时段重叠，请每个时段只安排一门课程。';
    return '';
  }
  function refreshStrategyTeacher(courseId) {
    if(educatorTeacherFlow&&state.step===3){renderTeachers();return;}
    const host=$(`[data-strategy-teacher-course="${courseId}"]`);
    const course=courses.find(item=>item.id===courseId);
    if(host&&course)host.outerHTML=strategyTeacherAssignment(course,{optional:state.step===1&&(educatorTeacherFlow||educatorConsultScheduling||homeroomNewOrder||renewalPreview||smartTimeChange)});
    const generate=$('#wizardFooter [data-confirm-educator-requirements]');
    if(generate&&!smartTimeChange){
      generate.textContent=educatorGenerationLabel();
      renderTeacherApprovalActions(!educatorOrderAnalysis&&canGenerateWithSpecifiedTeachers());
    }
    const proceed=$('#wizardFooter [data-recommend]');
    if(proceed&&!homeroomSupplement&&!consultPreview){
      proceed.textContent=strategyProceedLabel();
      if(educatorTeacherFlow)proceed.disabled=hasMissingSpecifiedTeacher();
    }
  }
  function specifiedChoices(id){
    return state.multiSpecified[id]||(state.direct[id]?[state.direct[id]]:[]);
  }
  function setSpecifiedChoices(id,teachers){
    const previous=specifiedChoices(id);
    const choices=[...new Set(teachers)];
    if(previous.length===choices.length&&previous.every((teacher,index)=>teacher===choices[index]))return;
    clearHeldSlotAssociation(id);
    delete state.direct[id];
    delete state.multiSpecified[id];
    delete state.selected[id];
    if(choices.length===1)state.direct[id]=choices[0];
    else if(choices.length>1)state.multiSpecified[id]=choices;
    pickerData=null;
    preparedTeacherRecommendations=null;
    state.recommended=false;
  }
  function allTeachersSpecified(){return courses.length>0&&courses.every(course=>specifiedChoices(course.id).length>0)}
  function canGenerateWithSpecifiedTeachers(){
    return (educatorTeacherFlow||educatorConsultScheduling||homeroomNewOrder||renewalPreview)&&
      courses.length>0&&courses.every(course=>specifiedChoices(course.id).length===1);
  }
  function educatorGenerationLabel(){
    if(renewalPreview&&!state.restartingSchedule)return '发起续排方案';
    if(renewalPreview&&!educatorAnalysisPassed)return '发起排课分析';
    if(homeroomNewOrder&&!educatorAnalysisPassed)return '发起排课分析';
    if(salesAdvisorConsult)return educatorAnalysisPassed?teacherSelectionTitle:'重新分析';
    if(educatorOrderAnalysis&&!educatorAnalysisPassed)return '发起排课分析';
    if(canGenerateWithSpecifiedTeachers())return '生成排课方案';
    return educatorAnalysisPassed?'选择授课老师':'生成老师方案';
  }
  const usesSpecifiedTeacher=course=>educatorSpecifiedCourses.has(course.id)||specifiedChoices(course.id).length>0;
  const hasMissingSpecifiedTeacher=()=>courses.some(course=>usesSpecifiedTeacher(course)&&!specifiedChoices(course.id).length);
  function teacherMethodSwitch(course) {
    const specified=usesSpecifiedTeacher(course);
    return `<div class="educator-method-switch" role="group" aria-label="${escapeHtml(course.name)}选师方式"><button type="button" data-educator-teacher-method="system" data-course-id="${course.id}" aria-pressed="${!specified}">由系统推荐老师</button><button type="button" data-educator-teacher-method="specified" data-course-id="${course.id}" aria-pressed="${specified}">指定排课老师</button></div>`;
  }
  function strategyProceedLabel(){
    return teacherSelectionTitle;
  }
  const specifiedTeacherNames=()=>[...new Set([...Object.keys(teacherProfiles),...courses.flatMap(course=>course.history.map(([name])=>name))])];
  function resolveSpecifiedTeacher(value) {
    const input=value.trim().replaceAll('（','(').replaceAll('）',')');
    const match=specifiedTeacherNames().find(name=>name===input||plainName(name)===input||name.slice(name.indexOf('(')+1,-1).toLowerCase()===input.toLowerCase());
    return match||(/^[^()]+\([A-Za-z0-9]+\)$/.test(input)?input:null);
  }
  function educatorAnalysisDates(dates,{original=false,fixed=false}={}) {
    const specified=fixed||dates.mode===endRules[0];
    return `<div class="educator-analysis-dates">
      <label>开课日期<input type="date" data-educator-analysis-date="start" value="${escapeHtml(dates.start)}" ${original?'required':''}></label>
      ${fixed?'':`<label>${original?'结课日期':'结课方式'}<select id="educatorAnalysisEndMode" aria-label="${original?'结课日期':'结课方式'}">${endRules.map(rule=>`<option ${dates.mode===rule?'selected':''}>${rule}</option>`).join('')}</select></label>`}
      <label id="educatorAnalysisEndDate" ${specified?'':'hidden'}>${original?'指定结课日期':'结课日期'}<input type="date" data-educator-analysis-date="end" value="${escapeHtml(dates.end)}" min="${escapeHtml(dates.start)}" ${specified?'required':'disabled'}></label>
    </div>`;
  }
  function renewalTeacherPreferenceFields(dates) {
    return renewalExpansionCourses.length?`<section class="analysis-followup-dates"><h4>老师要求</h4><div class="educator-analysis-dates">
        <label>老师风格<select data-renewal-teacher-preference="teacherStyle" aria-label="老师风格">${teacherRequirementOptions(teacherStyleOptions,dates.teacherStyle)}</select></label>
        <label>老师性别<select data-renewal-teacher-preference="teacherGender" aria-label="老师性别">${teacherRequirementOptions(['男老师','女老师'],dates.teacherGender)}</select></label>
      </div></section>`:'';
  }
  function previousRenewalRequirementsMarkup(){
    if(!previousRenewalRequirements)return '';
    const {start,end,mode,text,supplements}=previousRenewalRequirements;
    const dates=[['开课日期',start],['结课日期',mode===endRules[1]?endRules[1]:end]];
    const dateFields=dates.map(([label,value])=>`<div class="ai-precheck-detail-row half">
      <span class="ai-precheck-detail-label">${label}</span><span class="ai-precheck-detail-colon">：</span><span class="ai-precheck-detail-value">${escapeHtml(value||'--')}</span>
    </div>`).join('');
    return `<section class="ai-precheck-readonly-card ai-precheck-detail-card" id="previousRenewalRequirements">
      <h2>上一次排课要求</h2><div class="ai-precheck-detail-list">
        <div class="ai-precheck-detail-pair">${dateFields}</div>
        ${window.orderAnalysisSummary.historyMarkup('排课时间要求',{text,supplements})}
      </div>
    </section>`;
  }
  function currentRenewalRequirementsMarkup(submitted){
    if(!submitted)return '';
    const fields=[['开课日期',submitted.start],['结课日期',submitted.mode===endRules[1]?endRules[1]:submitted.end],
      ['老师风格',submitted.teacherStyle],['老师性别',submitted.teacherGender]];
    const row=([label,value])=>`<div><dt>${label}</dt><dd>${escapeHtml(value||'--')}</dd></div>`;
    return `<section class="ai-precheck-readonly-card" id="submittedRenewalRequirements"><h2>排课要求</h2>
      <dl class="renewal-submitted-requirements">${fields.slice(0,2).map(row).join('')}
        ${window.orderAnalysisSummary.historyMarkup('排课时间要求',{text:submitted.text,attachments:submitted.attachments,supplements:requirementHistory(),descriptionList:true})}
        ${fields.slice(2).map(row).join('')}
      </dl>
    </section>`;
  }
  function renderReplanAnalysis(summaryData){
    const summary=window.orderAnalysisSummary;
    const {renderChangeLessonTable}=window.processingOrderDetail;
    const draft={
      source:'homeroom',attribute:'新增排课单',hideCurrentTeacher:true,supplements:changeSupplements,
      submission:{...summaryData.submission,...lessonChange.dateRange,packages:[]}
    };
    const original=`<section class="ai-precheck-readonly-card"><h2>原课程信息</h2>
      <div class="sales-order-change-body">${renderChangeLessonTable(
        lessonChange.original||[],{original:true,styledChange:true,packageLevel:flowOrder.packageLevel,prefixOriginalColumns:false}
      )}</div></section>`;
    return summary.renderStudentInformation(draft.submission)+original+
      summary.render(draft,{includeStudent:false,includeOtherInformation:false,courseTitle:'目标课程信息'});
  }
  function renderEducatorRequirementPage() {
    if(homeroomNewOrder)activeSlotLocks=window.studentSlotLocks.active();
    const summaryData=educatorOrderSummary();
    if(homeroomNewOrder||renewalPreview||batchAiTimeChange)summaryData.hideCurrentTeacher=true;
    if(consultPreview){
      summaryData.consult={name:flowOrder.consultName,...(salesAdvisorConsult?{}:{status:flowOrder.consultStatus}),type:flowOrder.consultType,classType:flowOrder.consultClassType,
        customer:flowOrder.consultCustomerName,number:flowOrder.consultCustomerNo};
      const groups=new Map();
      for(const course of summaryData.submission.courses){
        const name=[course.system,course.item].filter(Boolean).join('/')||'课程';
        if(!groups.has(name))groups.set(name,{name,courses:[]});
        groups.get(name).courses.push(course);
      }
      summaryData.submission.packages=[...groups.values()];
    }
    const renewalIntake=collectingRenewalRequirements();
    const changeAnalysis=Boolean(lessonChange||(flowOrder.attribute||flowOrder.property)==='变更排课单');
    const submittedRenewal=renewalPreview&&educatorAnalysisIssues.length
      ? renewalSubmittedRequirements||{...orderDates,mode:state.orderEndRule,
        text:educatorRequirementText??flowSubmission.originalTimeRequirement??orderText,
        attachments:flowSubmission.requirementAttachments,...renewalTeacherPreferences}
      : null;
    const summary=smartReplan?renderReplanAnalysis(summaryData):changeAnalysis?window.processingOrderDetail.renderChangeAnalysis({
      ...summaryData,...(changeAnalysisReview?{supplements:changeSupplements}:{}),
      change:lessonChange||flowOrder.change
    }):
      window.orderAnalysisSummary.render(summaryData,{includeRequirements:!renewalIntake&&!previousRenewalRequirements&&!submittedRenewal})+
      previousRenewalRequirementsMarkup()+currentRenewalRequirementsMarkup(submittedRenewal);
    const previewButton=window.studentTimetablePreview.buttonMarkup;
    const hasIssues=educatorAnalysisIssues.length>0;
    const fixedDates=Boolean(changeAnalysisReview&&lessonChange.dateRange&&!smartScheduleChange);
    const educatorChange=educatorOrderAnalysis&&changeAnalysis;
    const changeFollowup=hasIssues&&changeWithoutDateFollowup;
    const showFollowupDates=educatorChange||!changeFollowup&&!salesAdvisorConsult&&(!changeAnalysisReview||Boolean(lessonChange.dateRange));
    const dates=educatorRequirementDraft||currentEducatorRequirementDraft();
    const visibleIssues=educatorAnalysisIssues.map(issue=>issue===demoAnalysis.demoAnalysisFailure
      ?'请补充每周上课频次，以及可上课的日期或时段。':issue);
    const status=hasIssues?(strategyValidationFailed?'排课校验未通过':'待补充'):educatorAnalysisPassed?'已通过':educatorReanalysis?'修改要求重新分析':'待分析';
    const reanalysis=status==='修改要求重新分析';
    const followup=hasIssues||reanalysis;
    const selfScheduling=smartReplan||homeroomNewOrder&&packageAssignment.schedulingHandler(flowOrder)==='self';
    const initialSelfAnalysis=selfScheduling&&status==='待分析'&&!state.restartingSchedule;
    const heading=educatorChange||changeFollowup?'补充变更要求':smartTimeChange&&singleLessonChange?'变更要求':
      batchAiTimeChange||initialSelfAnalysis?'排课时间要求':'补充排课要求';
    $('#wizardBody').innerHTML=`<div class="ai-precheck-body educator-analysis-layout">
      <section class="ai-precheck-left" aria-label="${changeAnalysis&&!smartReplan?'变更排课单信息':consultPreview?'售前咨单信息':'排课单信息'}">${summary}</section>
      <section class="ai-precheck-right" aria-label="智能分析结果"><div class="ai-precheck-right-scroll">
        <div class="educator-analysis-status${consultPreview?' consult-analysis-status':''}">
          <div class="educator-analysis-title"><h2>智能分析结果</h2>${window.orderAnalysisSummary.analysisStatusMarkup(status)}</div>
        </div>
        <section class="analysis-followup" ${hasIssues?'id="educatorRequirementIssues" tabindex="-1"':''}>
          ${hasIssues?window.orderAnalysisSummary.followupGuidanceMarkup(visibleIssues):''}
          <h3 class="student-timetable-preview-heading">${heading}${previewButton}</h3>
          ${educatorRequirementForm({original:renewalIntake,followup,labelOverride:educatorChange||changeFollowup||selfScheduling||renewalPreview||smartScheduleChange?heading:undefined})}
          ${batchAiTimeChange?`<section class="analysis-followup-dates"><h4>${reanalysis?'修改结课日期':'开结课日期'}</h4>${educatorAnalysisDates(dates)}</section>`:''}
          ${!batchAiTimeChange&&(reanalysis||educatorChange||hasIssues&&showFollowupDates||renewalIntake)?`<section class="analysis-followup-dates"><h4>${reanalysis?'修改结课日期':educatorChange?'补充开结课日期':hasIssues?'修改结课日期':'开结课日期'}</h4>
            ${educatorAnalysisDates(dates,{original:renewalIntake&&!followup,fixed:fixedDates})}</section>`:''}
          ${renewalIntake||submittedRenewal?renewalTeacherPreferenceFields(dates):''}
        </section>
        ${(smartScheduleChange||!changeAnalysisReview)&&(!consultPreview||educatorConsultScheduling)?`<section class="educator-analysis-module"><h3>指定授课老师</h3>
          <div class="educator-analysis-card">
            ${courses.map(course=>`<section class="educator-analysis-course"><header><h4>${escapeHtml(course.name)}</h4>${teacherCourseChips(course,{showHours:false})}</header>${strategyTeacherAssignment(course,{optional:true})}</section>`).join('')}
          </div>
        </section>`:''}</div></section>
      </div>`;
    renderEducatorSupplementFiles();
    const transferAfterLimit=homeroomAnalysisLimitReached()&&(canTransferRenewalFromScheduling()||canTransferHomeroomSchedulingOrder());
    const salesTransfer=salesAdvisorConsult&&flowOrder.allowConsultTransfer!==false&&consultAnalysisFailures>=3;
    const manual=canStartManualAnalysis()?'<button type="button" class="btn" data-manual-analysis>人工排课</button>':'';
    const primary=transferAfterLimit?`<button type="button" class="btn btn-primary" ${renewalPreview?'data-transfer-consult':'data-transfer-scheduling-order'}>转教务处理</button>`:
      `<button type="button" class="btn btn-primary" data-confirm-educator-requirements>${smartScheduleChange?'发起排课分析':!educatorOrderAnalysis&&(changeAnalysisReview||changeAnalysis&&hasIssues)?'发起变更':educatorGenerationLabel()}</button>`;
    $('#wizardFooter').innerHTML=`${salesTransfer?'<button type="button" class="btn" data-transfer-consult>转教务处理</button>':''}<button type="button" class="btn" data-close>取消</button>${manual}${primary}`;
  }
  function retryLessonChangeAnalysis(){
    if($('.wizard').dataset.loading==='true')return;
    const text=$('#educatorRequirementSupplement').value.trim();
    const attachments=[...educatorSupplementFiles];
    const {start,mode}=educatorRequirementDraft;
    const end=mode===endRules[1]?'':educatorRequirementDraft.end;
    const endMode=mode===endRules[1]?'FINISH_ALL':'SPECIFIED_DATE';
    const range=lessonChange.dateRange;
    const datesChanged=range&&(start!==range.start||end!==range.end||endMode!==(range.endMode||'SPECIFIED_DATE'));
    if(educatorAnalysisPassed&&!text&&!attachments.length&&!datesChanged){continueAfterSupplementAnalysis(3);return;}
    const retryingDateValidation=singleTimeChangeWithoutIntake&&educatorAnalysisIssues.length>0&&
      educatorAnalysisIssues.every(issue=>issue==='全局策略日期须从开课日开始连续覆盖，日期不可重叠或留空'||
        issue==='最后一条全局策略须覆盖到排课单结课日')&&
      Boolean(state.supplement.trim()||changeSupplements.some(entry=>entry.text?.trim()||entry.attachments?.length));
    const warning=range&&(!start||(mode===endRules[0]&&(!end||end<start)))?'请填写有效的开课日期和结课日期。':
      !text&&!attachments.length&&!datesChanged&&!state.homeroomAnalysisResult?.technical&&!retryingDateValidation&&!(singleSmartChange&&!educatorAnalysisIssues.length)&&(!smartReplan||educatorAnalysisIssues.length||!state.supplement.trim())?'请补充排课时间要求或上传附件。':'';
    if(warning){
      const error=$('#educatorRequirementError');
      error.textContent=warning;
      error.hidden=false;
      $('#educatorRequirementSupplement').focus();
      return;
    }
    if(datesChanged){
      Object.assign(range,{start,end,endMode});
      Object.assign(orderDates,{start,end});
      state.orderEndRule=mode;
    }
    if(smartScheduleChange&&!educatorAnalysisIssues.length&&!changeSupplements.length&&!lessonChange.intakeText&&!lessonChange.requirement&&text){
      lessonChange.intakeText=text;
      flowSubmission.requirementAttachments=attachments;
    }else if(text||attachments.length)changeSupplements.push({time:window.classChangeOrders.timestamp(),analysis:educatorAnalysisIssues.join('\n'),text,attachments});
    if(text)state.supplement=text;
    state.files.push(...attachments);
    educatorSupplementFiles=[];
    educatorRequirementDraft.reply='';
    renderEducatorRequirementPage();
    analyzeSupplement();
  }
  function renderSupplement() {
    const knownTimezone=scheduleTimezoneOptions.some(([id])=>id===state.scheduleTimezone);
    const calendarIcon='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6.5 2.5v4M13.5 2.5v4M3 8h14" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="6" y="10.5" width="2.5" height="2.5" rx=".3" fill="currentColor"/><rect x="11" y="10.5" width="2.5" height="2.5" rx=".3" fill="currentColor"/></svg>';
    const uploadIcon='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M10 5.5v9M5.5 10h9" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';
    const orderInfo=homeroomSupplement?'':`
      <header class="supplement-panel-header"><h3><span class="supplement-heading-icon">${calendarIcon}</span>排课单信息</h3><span class="supplement-origin-badge">内容来自排课单</span></header>
        <div class="supplement-order-section"><div class="supplement-primary-row"><div class="supplement-mode-switch" role="group" aria-label="结课日期">${endRules.map(rule=>`<button type="button" data-order-end-rule="${rule}" class="${state.orderEndRule===rule?'is-active':''}" aria-pressed="${state.orderEndRule===rule}">${rule}</button>`).join('')}</div>
          <div class="order-date-controls"><label class="order-control order-date-item"><span>开课日期</span><input type="date" data-order-date="start" aria-label="开课日期" value="${escapeHtml(orderDates.start)}"></label>
          <label class="order-control order-date-item ${state.orderEndRule===endRules[1]?'is-disabled':''}"><input type="date" data-order-date="end" aria-label="指定结课日期" value="${escapeHtml(orderDates.end)}" min="${escapeHtml(orderDates.start)}" ${state.orderEndRule===endRules[1]?'disabled':'required'}></label>
          <label class="order-control order-timezone-item"><span>上课时区</span><select id="scheduleTimezoneChoice" data-schedule-timezone-choice aria-label="上课时区">${scheduleTimezoneOptions.map(([id,label])=>`<option value="${id}" ${state.scheduleTimezone===id?'selected':''}>${escapeHtml(label)}</option>`).join('')}<option value="__custom__" ${knownTimezone?'':'selected'}>其他时区</option></select></label></div></div>
        ${knownTimezone?'':`<div class="order-timezone-custom"><label>其他上课时区<input type="text" data-schedule-timezone-input aria-label="其他上课时区" placeholder="例如 Europe/Paris" value="${escapeHtml(state.scheduleTimezone)}"></label></div>`}
        <p class="supplement-order-text">${escapeHtml(orderText)}</p></div>
        <div class="supplement-section-divider"></div>`;
    const teacherSection=homeroomSupplement&&!lessonChange?`<section class="supplement-panel homeroom-specified-teachers">
      <header class="supplement-panel-header"><h3>指定排课老师</h3><p class="homeroom-teacher-note">仅允许历史科目指定授课老师</p></header>
      <div class="supplement-panel-content">${courses.map(course=>`<section><h4>${escapeHtml(course.name)}</h4>${strategyTeacherAssignment(course)}</section>`).join('')}</div>
    </section>`:'';
    $('#wizardBody').innerHTML=`${homeroomSupplement?homeroomAnalysisResult():state.aiAnalysisError?`<section class="supplement-ai-error ai-analysis-error" role="alert"><strong>AI分析结果：</strong>${state.aiAnalysisError===demoAnalysis.demoAnalysisFailure?demoAnalysis.analysisStatusMarkup('待补充'):''}<p>${escapeHtml(state.aiAnalysisError)}</p></section>`:''}
      <section class="supplement-panel supplement-main-panel">${orderInfo}
        <div class="supplement-panel-content"><h3 class="supplement-subheading"><span class="supplement-heading-icon">${uploadIcon}</span>${homeroomSupplement?'填写排课要求':'补充排课要求'}</h3>
          <div class="supplement-text-wrap"><textarea id="supplementInput" aria-label="排课要求" maxlength="2000" placeholder="${homeroomSupplement?'请输入排课要求':'可以输入文字，或上传文件补充排课要求'}">${escapeHtml(state.supplement)}</textarea><span class="supplement-character-count" id="supplementCharacterCount">${state.supplement.length}/2000</span></div>
          <button type="button" class="supplement-upload-zone" id="supplementDropZone" data-choose-supplement><span class="supplement-upload-action">${uploadIcon}上传图片</span><span class="supplement-upload-divider"></span><span class="supplement-upload-description">点击上传补充信息或将文件拖拽到此处，只支持图片</span></button><input id="fileInput" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>
          ${state.files.length?`<div class="supplement-file-list">${state.files.map((file,index)=>{
            const name=escapeHtml(file?.name||file);
            return `<div class="supplement-file-row"><span class="supplement-file-icon">▤</span><span class="supplement-file-name">${name}</span><button type="button" data-remove-supplement-file="${index}" aria-label="删除${name}">×</button></div>`;
          }).join('')}</div>`:''}${demoAnalysis.demoAnalysisHint(demoRequirementKind())}</div></section>${teacherSection}`;
    if(lessonChange){
      const specified=courses.flatMap(course=>{
        const teacher=specifiedChangeTeacher(course.id);
        return teacher?[{course:course.courseName||course.name,...teacher}]:[];
      });
      const targets=courses.map(course=>course.name).filter(name=>!lessonChange.original.some(item=>item.course===name));
      const originals=lessonChange.original;
      const summary=lessonChange.batch||originals.length>1
        ?window.lessonChangeCard.renderBatch(originals)
        :window.lessonChangeCard.renderSingle(originals[0]);
      $('#wizardBody').insertAdjacentHTML('beforeend',summary);
      if(targets.length||specified.length)$('#wizardBody').insertAdjacentHTML('beforeend',`
        <section class="lesson-change-card">
          ${window.lessonChangeCard.heading(targets.length?'目标课程':'指定老师')}
          <div class="lesson-change-module-body">
            ${targets.length?`<p>${targets.map(escapeHtml).join('、')}</p>`:''}
            ${specified.map(teacher=>`<p><strong>${escapeHtml(teacher.course)}</strong> · ${escapeHtml(teacher.name)}</p><p><strong>指定原因</strong> ${escapeHtml(teacher.reason)}</p>`).join('')}
          </div>
        </section>`);
    }
    $('#wizardFooter').innerHTML=`<button class="btn" data-close>取消</button><button class="btn btn-primary" data-analyze>${lessonChange&&state.homeroomAnalysisResult?'发起变更':'AI分析排课要求'}</button>`;
  }
  function renderRequirementConversation() {
    const conversation=state.requirementConversation;
    if(!conversation) {openWizard(1);return;}
    $('#wizardBody').innerHTML=`<section class="requirement-chat-page">
      <div class="requirement-chat-thread" role="log" aria-live="polite">${conversation.messages.map(message=>`<div class="requirement-chat-message ${message.role==='user'?'is-user':'is-assistant'} ${message.loading?'is-loading':''} ${message.success?'is-success':''}">${message.role==='assistant'?'<span class="requirement-chat-avatar"><img src="ai-dialog-avatar.png" alt="AI助手"></span>':''}<div class="requirement-chat-bubble">${escapeHtml(message.text)}${message.loading?'<small class="requirement-chat-loading-detail">'+window.analysisMotion.analysisCopy.description+'</small><span class="requirement-chat-dots" aria-hidden="true"><i></i><i></i><i></i></span>':''}</div></div>`).join('')}${conversation.stage==='awaiting'?`<div class="requirement-chat-options" role="group" aria-label="冲突处理选项"><p>可直接选择并确认，也可在下方补充其他内容</p>${conversation.options.map(option=>`<button type="button" data-confirm-conflict-option="${escapeHtml(option.reply)}"><span><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(option.detail)}</small></span><b aria-hidden="true">→</b></button>`).join('')}</div>`:''}</div>
      <div class="requirement-chat-composer-area"><div class="requirement-chat-composer"><textarea id="requirementChatInput" rows="2" maxlength="1000" aria-label="回复智能体" placeholder="向智能体说明排课要求…" ${conversation.stage==='awaiting'?'':'disabled'}></textarea><button type="button" data-send-conflict-message aria-label="发送消息" title="发送消息" ${conversation.stage==='awaiting'?'':'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><small>Enter 发送，Shift + Enter 换行</small></div>
    </section>`;
    $('#wizardFooter').innerHTML='';
    $('#wizardBody').querySelector('.requirement-chat-thread').scrollTop=99999;
  }
  function submitRequirementConversation(text) {
    const conversation=state.requirementConversation;
    if(!conversation||conversation.stage!=='awaiting') return;
    const value=String(text||'').trim();
    if(!value) {notify('请先输入补充条件');return;}
    conversation.messages.push({role:'user',text:value});
    conversation.resolution=value;
    conversation.stage='analyzingSupplement';
    conversation.messages.push({role:'assistant',text:window.analysisMotion.analysisCopy.title,loading:true});
    renderRequirementConversation();
    setTimeout(()=>{
      if(state.requirementConversation!==conversation||state.step!==1.5||$('#modalBackdrop').hidden) return;
      conversation.stage='generating';
      conversation.messages[conversation.messages.length-1]={role:'assistant',text:'排课要求分析成功，正在生成排课策略',success:true};
      renderRequirementConversation();
      setTimeout(()=>{
        if(state.requirementConversation===conversation&&state.step===1.5&&!$('#modalBackdrop').hidden) finishAiAnalysis();
      },1100);
    },2000);
  }
  function finishAiAnalysis(targetStep=homeroomSupplement||consultPreview?3:2,{useSubmitted=false,open=true}={}) {
    state.editing=false;
    state.aiAnalysisError='';
    const simpleOnly=(!state.supplement.trim()&&lockedSlotModes.size>0)||
      /^(按|按照)老师(的)?时间排课(即可|就可以|就行)?[。！!]?$/u.test(state.supplement.trim());
    const useSavedStrategy=useSubmitted&&Boolean(submittedStrategy);
    state.draft=useSavedStrategy?loadSubmittedStrategy():simpleOnly?simpleTeacherTimeDraft():initialDraft();
    if(lessonChange&&!smartScheduleChange)for(const course of courses){
      const dates=state.changeLessons.filter(row=>row[2]===course.id).map(row=>row[0]).sort();
      Object.assign(state.draft.courses[course.id][0],{start:dates[0],end:dates.at(-1)});
    }
    state.aiSnapshot=simpleOnly&&!useSavedStrategy?{global:'未提出额外全局限制；多课程默认随机排课。',courses:Object.fromEntries(courses.map(course=>[course.id,`仅要求按老师可用时间排课，未指定学生时段。${state.orderEndRule===endRules[0]?`在有效开结课日期内按每周 ${state.draft.courses[course.id][0].frequencyMin}—${state.draft.courses[course.id][0].frequencyMax} 节尽量均匀安排；课程排满可提前结束。`:'无明确结课日期，默认每周 1—3 节，排完剩余课时结束。'}本课程每日课节上限默认 1 节。`]))}:null;
    const resolution=state.requirementConversation?.sourceText===state.supplement?state.requirementConversation.resolution:'';
    const supplementBansMonday=/周一18:30[—\-~至]20:30(?:禁排|不可排|不能上课|不上课)/u.test(state.supplement.replace(/\s+/g,''));
    const useOtherTime=!flowSubmission&&(resolution?/周一.*(?:不可排|不排|禁排)|取消.*周一|改用其他时段|以补充要求为准/u.test(resolution):supplementBansMonday);
    if(useOtherTime) {
      const writing=state.draft.courses.writing;
      writing[0].frequency='每周1节';
      writing[0].timeRules=[{type:'常规',weekdays:[],allDay:false,start:'',end:''}];
      writing[0].time='常规';
      writing.forEach(segment=>segment.unavailableTimeRules.push({dateFrom:'',dateTo:'',weekdays:['周一'],allDay:false,startTime:'18:30',endTime:'20:30'}));
    }
    const analyzedCourseText=course=>course.id==='writing'&&useOtherTime
      ?course.ai.replace('9月每周固定1节，固定周一18:30—20:30。9月首周从周二开始，无周一固定时段，首周目标为0节；','9月每周1节，周一18:30—20:30不可排；')
      :course.ai;
    if(resolution) {
      state.aiSnapshot={global:'学生每日总课节上限无特殊要求，多课程采用随机排课。',courses:Object.fromEntries(courses.map(course=>[course.id,`${analyzedCourseText(course)}${course.id==='writing'?` 沟通确认：${resolution}。`:''}`]))};
    } else if(supplementBansMonday) {
      state.aiSnapshot={global:'学生每日总课节上限无特殊要求，多课程采用随机排课。',courses:Object.fromEntries(courses.map(course=>[course.id,analyzedCourseText(course)]))};
    }
    if(singleSmartChange){
      state.aiSnapshot={global:"按本次取消重排的日期及时间要求安排目标课程。",courses:Object.fromEntries(courses.map(course=>{
        const lessons=state.changeLessons.filter(row=>row[2]===course.id);
        if(lessons.length)state.draft.courseLessonHours[course.id]=auditLessonMinutes(lessons[0])/60;
        const requirement=defaultReplanTiming(state.supplement)?"无特殊时间要求，默认每节2课时。":state.supplement;
        const summary=lessons.map(([date,time])=>date+" "+time).join("、");
        return [course.id,requirement+(summary?" 试排时段："+summary:" 暂无可排时段。")];
      }))};
    }
    state.coursePlans=null;
    state.dirty=false;
    state.recommended=false;
    state.selected={};
    if(open)continueAfterSupplementAnalysis(targetStep);
  }
  function continueWithSpecifiedChangeTeachers(){
    state.direct=Object.fromEntries(courses.flatMap(course=>{
      const choices=specifiedChoices(course.id);
      return choices.length===1?[[course.id,choices[0]]]:[];
    }));
    state.selected={...state.direct};
    if(courses.every(course=>state.direct[course.id]))generateSchedule();
    else openTeacherSelection();
  }
  function continueAfterSupplementAnalysis(targetStep){
    if(smartTimeChange){continueWithSpecifiedChangeTeachers();return;}
    if(lessonChange&&lessonChange.type!=='teacher'){
      state.direct=state.replanTeachers||Object.fromEntries(courses.map(course=>[course.id,originalChangeTeacher(course.id)]));
      generateSchedule();
    }else if(targetStep===3)openTeacherSelection();
    else openWizard(targetStep);
  }
  function refreshSupplement() {
    const scrollTop=$('#wizardBody').scrollTop;
    renderSupplement();
    $('#wizardBody').scrollTop=scrollTop;
  }
  function appendSupplementFiles(fileList) {
    const files=[...fileList];
    const accepted=files.filter(file=>/\.(png|jpe?g|webp)$/i.test(file.name));
    if(!accepted.length) {notify('请选择 PNG、JPG 或 WebP 图片');return;}
    state.files.push(...accepted.map(window.selfClassRequirementImages.capture));
    refreshSupplement();
    notify(`已选择 ${accepted.length} 份补充信息${accepted.length<files.length?'，不支持的格式已忽略':''}`);
  }
  function field(label,value,attrs='') { return `<label>${label}<input ${attrs} value="${escapeHtml(value)}" ${state.editing?'':'disabled'}></label>`; }
  function dateRangeField(start,end,attrs,lastStrategy=false) {
    const displayedStart=start;
    const displayedEnd=end;
    if(!state.editing) return `<label class="date-range-field">排课日期<div class="date-range-inputs"><input value="${escapeHtml(displayDate(displayedStart))}" aria-label="排课开始日期" disabled><span>—</span><input value="${displayedEnd?escapeHtml(displayDate(displayedEnd)):'排完全部课时结束'}" aria-label="排课结束日期" disabled></div></label>`;
    return `<label class="date-range-field">排课日期<div class="date-range-inputs"><input type="date" ${attrs} data-key="start" value="${escapeHtml(start)}" aria-label="排课开始日期" required><span>-</span><input type="date" ${attrs} data-key="end" value="${escapeHtml(end)}" aria-label="排课结束日期" ${lastStrategy?'':'required'}></div></label>`;
  }
  function effectiveCourseRequirements(course) {
    return state.draft.courses[course.id];
  }
  function globalSelect(label,key,value,options,index) {
    const caption=option=>key==='method'||option==='无特殊要求'?option:option+' 节';
    if(!state.editing) return `<label>${label}<input value="${escapeHtml(caption(value))}" disabled></label>`;
    return `<label>${label}<select data-global-stage="${index}" data-global-key="${key}">${options.map(option=>`<option value="${escapeHtml(option)}" ${value===option?'selected':''}>${escapeHtml(caption(option))}</option>`).join('')}</select></label>`;
  }
  function globalStructure() {
    const stages=state.draft.global.stages;
    const limits=['无特殊要求',...Array.from({length:10},(_,i)=>String(i+1))];
    return `<div class="global-policy-list">${stages.map((stage,index)=>`
      <section class="structured-segment global-policy-card">
        <header class="global-policy-heading"><strong>策略 ${index+1}</strong>${state.editing&&stages.length>1?`<button type="button" class="btn" data-remove-global-stage="${index}">删除</button>`:''}</header>
        <div class="rule-grid">${dateRangeField(stage.start,stage.end,`data-global-stage="${index}"`,index===stages.length-1&&!activeOrderEnd())}
          ${globalSelect('学生每日总课节上限','dayCap',stage.dayCap,limits,index)}
          ${globalSelect('多课程排课方式','method',stage.method,['随机排课','交叉排课'],index)}
        </div>
      </section>`).join('')}${state.editing?`<button type="button" class="btn" data-add-global-stage>＋ 添加全局策略</button>`:''}</div>`;
  }
  function globalAnalysisSummary() {
    return state.draft.global.stages.map(stage=>`${stage.start} 至 ${stage.end||'排完全部课程'}，每日上限 ${stage.dayCap}，${stage.method}`).join('；')+'。';
  }
  function updateGlobalStageField(control) {
    if(control.dataset.globalStage===undefined)return;
    const stages=state.draft.global.stages;
    const index=Number(control.dataset.globalStage);
    const key=control.dataset.globalKey||control.dataset.key;
    const value=control.value;
    stages[index][key]=value;
    const adjacent=key==='start'?index-1:key==='end'?index+1:-1;
    if(value&&stages[adjacent]){
      const adjacentKey=key==='start'?'end':'start';
      const date=isoDate(new Date(utcDate(value).getTime()+(key==='start'?-DAY:DAY)));
      stages[adjacent][adjacentKey]=date;
      control.closest('.global-policy-list').querySelector('[data-global-stage="'+adjacent+'"][data-key="'+adjacentKey+'"]').value=date;
    }
    state.dirty=true;
  }
  function changeGlobalStages(button) {
    const stages=state.draft.global.stages;
    if(button.hasAttribute('data-add-global-stage')){
      const index=stages.findLastIndex(stage=>stage.start&&(!stage.end||stage.end>stage.start));
      if(index<0){notify('日期范围不足，无法再添加全局策略');return;}
      const stage=stages[index];
      const days=stage.end?daysBetween(utcDate(stage.start),utcDate(stage.end)):2;
      const nextStart=isoDate(new Date(utcDate(stage.start).getTime()+Math.floor(days/2)*DAY));
      const next={...stage,start:nextStart};
      stage.end=isoDate(new Date(utcDate(nextStart).getTime()-DAY));
      stages.splice(index+1,0,next);
    } else {
      const index=Number(button.dataset.removeGlobalStage);
      const [removed]=stages.splice(index,1);
      if(index>0)stages[index-1].end=removed.end;
      else stages[0].start=removed.start;
    }
    state.dirty=true;
    button.closest('.global-policy-list').outerHTML=globalStructure();
  }
  const DAY=86400000;
  const utcDate=value=>new Date(`${value}T00:00:00Z`);
  const isoDate=date=>date.toISOString().slice(0,10);
  const daysBetween=(a,b)=>Math.round((b-a)/DAY)+1;
  const roundLessons=value=>Math.max(0,Math.floor(value+.5));
  const unavailableRuleMatchesDay=(rule,day,requirement)=>{
    const from=rule.dateFrom||requirement?.start||orderDates.start;
    const to=rule.dateTo||requirement?.end||'';
    const weekday=weekdayLabels[(utcDate(day).getUTCDay()+6)%7];
    return day>=from&&(!to||day<=to)&&(!rule.weekdays?.length||rule.weekdays.includes(weekday));
  };
  const isStoppedDay=(day,requirement)=>{
    const globalStop=state.draft.availability.fullDayStops.some(stop=>stop.start<=day&&day<=stop.end);
    const localStop=(requirement?.unavailableTimeRules||[]).some(rule=>rule.allDay&&unavailableRuleMatchesDay(rule,day,requirement));
    return globalStop||localStop;
  };
  const minutes=value=>{const [hour,minute]=value.split(':').map(Number);return hour*60+minute;};
  const originalChangeTeacher=id=>lessonChange.groups[courses.findIndex(course=>course.id===id)].teacher;
  const sameChangeTeacher=(a,b)=>a?.split('(')[0].trim()===b?.split('(')[0].trim();
  function changeSlotsConflict(date,time,booking) {
    if(date!==booking.date)return false;
    const [from,to]=time.split('-').map(minutes),[otherFrom,otherTo]=booking.time.split('-').map(minutes);
    return from<otherTo&&otherFrom<to;
  }
  function specifiedChangeTeacher(id){
    return lessonChange.groups[courses.findIndex(course=>course.id===id)]?.specifiedTeacher||lessonChange.specifiedTeacher;
  }
  function specifiedChangeTeacherName(teacher) {
    const name=teacher.name.trim().replaceAll('（','(').replaceAll('）',')');
    return Object.keys(teacherProfiles).find(teacher=>teacher===name||plainName(teacher)===name);
  }
  function changeTeacherCovers(courseId,teacher) {
    return state.changeLessons.filter(row=>row[2]===courseId).every(([date,time])=>
      (!importedTeachers?.all.has(teacher)||teacherAvailable(teacher,date,time))&&
      !lessonChange.busy.some(booking=>sameChangeTeacher(booking.teacher,teacher)&&changeSlotsConflict(date,time,booking)));
  }
  function findReplannedLessons(original, text, occupied,teacher=originalChangeTeacher(original[2])) {
    const [originalDate,originalSlot,courseId,targetMinutes]=original;
    const {requestedRoom,campus}=lessonChange.groups[courses.findIndex(course=>course.id===courseId)];
    const [originalStart,originalEnd]=originalSlot.split('-').map(minutes);
    const originalMinutes=targetMinutes||originalEnd-originalStart;
    const shape=changeAnalysisReview&&!demoAnalysis.demoAnalysisMatch(demoRequirementKind(),text)
      ? [text,...changeSupplements.map(entry=>entry.text).reverse(),lessonChange.requirement||''].join('\n') : text;
    const split=shape.match(/(?:拆(?:分)?成|改为|改成|安排)\s*([一二两三四五六]|\d+)\s*节/u);
    const number=value=>Number(value)||({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10})[value];
    const requestedLength=shape.match(/(?:每节|各|改为|改成|时长(?:为)?)\s*(\d+(?:\.\d+)?)\s*(课时|小时|分钟)/u);
    const explicitLength=requestedLength?Number(requestedLength[1])*(requestedLength[2]==="分钟"?1:60):0;
    const frequency=singleSmartChange&&text.match(/每(两周|双周|周|星期|天|日|月)\s*([一二两三四五六七八九十\d]+)\s*(?:[—–~至到-]\s*([一二两三四五六七八九十\d]+)\s*)?(?:节|次)/u);
    const frequencyCap=frequency?number(frequency[3]||frequency[2]):Infinity;
    const period=frequency?({两周:"biweek",双周:"biweek",月:"month",天:"day",日:"day"})[frequency[1]]||"week":"";
    const fixedClocks=singleSmartChange&&(text.match(/\d{4}-\d{2}-\d{2}/g)||[]).length===1?text.match(/\b\d{1,2}:\d{2}\b/g)||[]:[];
    const fixedLength=fixedClocks.length===2?minutes(fixedClocks[1])-minutes(fixedClocks[0]):0;
    const duration=explicitLength||(split?originalMinutes/number(split[1]):singleSmartChange?Math.min(fixedLength>0?fixedLength:120,originalMinutes):originalMinutes);
    const count=split?number(split[1]):singleSmartChange?Math.ceil(originalMinutes/duration):1;
    const allowRemainder=singleSmartChange&&!split&&!explicitLength;
    if(!Number.isInteger(count)||count<1||!Number.isInteger(duration)||!(duration>0)||!(frequencyCap>0)||
      (!allowRemainder&&(smartTimeChange?duration*count>originalMinutes:duration*count!==originalMinutes)))
      return {questions:[`请调整课节数量或每节时长，合计时长须${smartTimeChange?'不超过':'等于'} ${originalMinutes} 分钟。`]};
    const dates=[...new Set(text.match(/\d{4}-\d{2}-\d{2}/g)||[])];
    const weekdaysText=frequency?text.replace(frequency[0],''):text;
    const weekdays=[...weekdaysText.matchAll(/(?:周|星期)([一二三四五六日天])/g)].map(match=>'日一二三四五六'.indexOf(match[1]==='天'?'日':match[1]));
    const clocks=text.match(/\b\d{1,2}:\d{2}\b/g)||[];
    const clockMinutes=clock=>{
      const [hour,minute]=clock.split(':').map(Number);
      return minute<60&&hour<24?hour*60+minute:NaN;
    };
    const lower=clocks.length&& !/以前|之前|前可上/u.test(text)?clockMinutes(clocks[0]):0;
    const upper=clocks.length===2?clockMinutes(clocks[1]):/以前|之前|前可上/u.test(text)&&clocks.length?clockMinutes(clocks[0]):1440;
    const exact=clocks.length===1&&!/以后|之后|以前|之前|前可上/u.test(text);
    const scopeQuestion=['请明确重排日期、星期或可上课时段，例如“周二或周四 10:30–12:30”，或填写“按老师时间安排”。'];
    if((!dates.length&&!weekdays.length&&!clocks.length&&!frequency&&!(singleSmartChange&&defaultReplanTiming(text))&&!/按(?:照)?老师.*时间/u.test(text))||
      /不可排|不排|禁排|不能上课|不要|除外/u.test(text)||dates.length>2||clocks.length>2)return {questions:scopeQuestion};
    const range=lessonChange.dateRange;
    const from=dates[0]||range?.start||originalDate;
    const first=utcDate(range&&range.start>from?range.start:from);
    const until=dates.at(-1)||range?.end;
    const last=until?utcDate(range?.end&&range.end<until?range.end:until):new Date(first.getTime()+30*DAY);
    if(dates.some(date=>Number.isNaN(utcDate(date).getTime())||isoDate(utcDate(date))!==date)||
      !Number.isFinite(lower+upper)||lower+duration>upper||last<first||!range&&last-first>92*DAY)
      return {questions:['请确认重排的日期范围和起止时间。所选时段须能容纳每节课。']};
    const lessons=[];
    const conflictingCandidates=[];
    const periodCounts=new Map();
    const fixedTime=exact||clocks.length===2&&upper-lower===duration;
    const fixedDateTime=singleSmartChange&&dates.length===1&&fixedTime;
    let remaining=originalMinutes;
    const differentDays=/分(?:两|二|[2-6]|几)天|不同日期|每天(?:只排)?一节/u.test(text);
    for(let day=first.getTime();day<=last;day+=DAY){
      const date=new Date(day);
      if(weekdays.length&&!weekdays.includes(date.getUTCDay()))continue;
      const dayText=isoDate(date);
      const key=!period||period==="day"?dayText:isoDate(periodBounds(date,period,range?.start||originalDate)[0]);
      const availableSlots=fixedDateTime?[slotText(lower,Math.min(upper,lower+duration))]:studentSlots(dayText);
      for(const available of availableSlots){
        const [from,to]=available.split('-').map(minutes);
        const limit=Math.min(upper,to,exact?lower+duration:1440);
        for(let start=exact?lower:Math.max(lower,from);start>=from;start+=15){
          const length=allowRemainder?Math.min(duration,remaining):duration;
          if(start+length>limit||(periodCounts.get(key)||0)>=frequencyCap)break;
          const time=slotText(start,start+length);
          if(lessons.some(([date,slot])=>changeSlotsConflict(dayText,time,{date,time:slot})||differentDays&&dayText===date))continue;
          const occupiedHere=occupied.filter(([date,slot])=>changeSlotsConflict(dayText,time,{date,time:slot}));
          const conflict=occupiedHere.length||lessonChange.busy.some(booking=>changeSlotsConflict(dayText,time,booking)&&
            (booking.student||teacher&&sameChangeTeacher(booking.teacher,teacher)||
              (requestedRoom&&booking.room===requestedRoom&&booking.campus===campus)))||!teacherAvailable(teacher,dayText,time);
          if(conflict){
            if(smartScheduleChange&&(teacher||fixedDateTime)&&fixedTime&&(dates.length===1||range?.start===range?.end&&range?.start)&&
              !occupiedHere.some(row=>row[2]===courseId))conflictingCandidates.push([dayText,time,courseId]);
            continue;
          }
          lessons.push([dayText,time,courseId]);
          periodCounts.set(key,(periodCounts.get(key)||0)+1);
          remaining-=length;
          if(lessons.length===count||remaining===0)return {lessons};
        }
      }
    }
    if(smartScheduleChange)return {lessons:[...lessons,...conflictingCandidates.slice(0,count-lessons.length)]};
    return {questions:['指定范围内的师生共同可排时段不足。请扩大可排范围，或调整课节数量和时长。']};
  }
  function exactTimeChangeProposal(){
    const [course]=courses;
    const [stage,...otherStages]=effectiveCourseRequirements(course);
    if(!stage||otherStages.length||!stage.start||stage.start!==stage.end||
      stage.completion!=='按课节数排课'||Number(stage.lessonCount)!==1)return null;
    const rules=timeRulesOf(stage);
    const [fixed,...alternatives]=rules.filter(rule=>rule.type==='固定');
    if(!fixed||alternatives.length||fixed.allDay||!fixed.start||!fixed.end)return null;
    const day=stage.start;
    const weekday=weekdayLabels[(utcDate(day).getUTCDay()+6)%7];
    const [from,to]=[minutes(fixed.start),minutes(fixed.end)];
    const limited=rules.filter(specifiedRegular);
    if(!globalPolicyFor(day)||isStoppedDay(day,stage)||isBlockedSlot(day,from,to,stage)||
      to-from!==Math.round(courseLessonHours(course)*60)||!slotInRule(fixed,weekday,from,to)||
      (stage.rangeMode==='specified'||limited.length)&&!limited.some(rule=>slotInRule(rule,weekday,from,to)))return null;
    return [day,slotText(from,to),course.id];
  }
  function calculateChangeLessons(assignments) {
    if(state.draft?.courseTargetHours&&(smartScheduleChange||lessonChange&&!manualScheduleChange)){
      if(smartTimeChange&&courses.some(course=>{
        const group=lessonChange.groups[courses.indexOf(course)];
        return (group?.slots||[]).some(row=>auditLessonMinutes(row)<courseLessonHours(course)*60);
      }))return {questions:['修改时间仅支持保持或缩短原课节时长，请调整单节课时。']};
      const lessons=generateStrategyLessons(undefined,{studentOnly:!assignments});
      if(singleTimeChange&&assignments&&!lessons.length){
        const fixed=exactTimeChangeProposal();
        if(fixed&&smartChangeConflicts([fixed]).length)return {lessons:[fixed]};
      }
      return {lessons};
    }
    let text=state.supplement.trim();
    if(smartScheduleChange){
      const {start,end}=lessonChange.dateRange||orderDates;
      const startYear=Number(start.slice(0,4));
      text=text.replace(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]|(\d{4})[/.](\d{1,2})[/.](\d{1,2})|(?<![\d./-])(\d{1,2})[/.](\d{1,2})[日号]/gu,
        (_,year,month,day,numericYear,numericMonth,numericDay,shortMonth,shortDay)=>{
          const suffix=[month||numericMonth||shortMonth,day||numericDay||shortDay].map(value=>value.padStart(2,'0')).join('-');
          const initial=`${year||numericYear||startYear}-${suffix}`;
          const date=!year&&!numericYear&&initial<start&&end&&end.slice(0,4)!==start.slice(0,4)?`${startYear+1}-${suffix}`:initial;
          return ' '+date+' ';
        });
      if(singleSmartChange)text=text.replace(/(凌晨|早上|上午|中午|下午|傍晚|晚上)?\s*(\d{1,2})\s*[点时](半|\d{1,2}分?)?/gu,(_,period,hour,minute)=>{
        const value=Number(hour);
        const pm=/中午|下午|傍晚|晚上/.test(period||"");
        return " "+String(pm&&value<12?value+12:value).padStart(2,"0")+":"+String(minute==="半"?30:Number.parseInt(minute,10)||0).padStart(2,"0")+" ";
      });
      if(!/\d{1,2}:\d{2}/u.test(text)){
        const periods={早课:standardLessonSlots[0],早间:'08:20-10:20',上午:'08:00-12:30',中午:'12:00-13:30',
          午后:'13:30-15:30',下午:'13:00-18:00',傍晚:'16:00-18:00',晚间:'18:00-21:00',晚上:'18:00-21:00'};
        text=text.replace(/早课|早间|上午|中午|午后|下午|傍晚|晚间|晚上/gu,period=>' '+periods[period]+' ');
      }
    }
    const groupSlots=lessonChange.groups.flatMap((group,index)=>group.slots.map(([date,time,targetMinutes])=>[date,time,courses[index].id,targetMinutes]));
    if(smartScheduleChange){
      const lessons=[];
      const targets=singleSmartChange?lessonChange.groups.map(({slots},index)=>{
        const [date,time]=slots[0];
        return [date,time,courses[index].id,Math.round(courses[index].hours*60)];
      }):groupSlots;
      for(const original of targets){
        const result=findReplannedLessons(original,text,lessons,assignments?.[original[2]]||'');
        if(result.questions)return result;
        lessons.push(...result.lessons);
      }
      return {lessons};
    }
    if(lessonChange.type==='duration-replan'){
      const generated=[];
      const originals=groupSlots.sort(([dateA,timeA],[dateB,timeB])=>dateA.localeCompare(dateB)||timeA.localeCompare(timeB));
      for(const original of originals){
        const result=findReplannedLessons(original,text,generated);
        if(result.questions){
          const [date,time]=original;
          return {questions:originals.length===1?result.questions:result.questions.map(question=>`原课节 ${date} ${time}：${question}`)};
        }
        generated.push(...result.lessons);
      }
      return {lessons:generated};
    }
    const offset=text.match(/(顺延|提前)\s*(\d+)\s*天/u);
    const resized=text.match(/(?:改为|调整为|缩短为|每节)\s*(\d+(?:\.\d+)?)\s*(小时|分钟)/u);
    const explicit=text.match(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s*[-—–至]\s*(\d{2}:\d{2})/u);
    const isBatchTime=lessonChange.type==='time'&&lessonChange.autoAnalyze;
    if(isBatchTime&&!offset&&!resized&&!explicit&&!/保留原(?:上课)?时段/u.test(text)){
      return {questions:['请明确新的上课日期、时段或每节课的时长，例如“每节课顺延1天”或“保留原开始时间，每节改为1小时”。']};
    }
    if(explicit&&groupSlots.length!==1)return {questions:['这次选择了多节课。请分别说明各课节的新日期和时段，或填写统一的顺延天数、时长。']};
    if(offset&&Number(offset[2])>3660)return {questions:['请确认调整的天数，或填写新的具体日期。']};
    const applyTime=lessonChange.type!=='teacher';
    const generated=groupSlots.map(([date,time,id])=>{
      if(applyTime&&explicit)return [explicit[1],`${explicit[2]}-${explicit[3]}`,id];
      if(applyTime&&offset)date=isoDate(new Date(utcDate(date).getTime()+Number(offset[2])*DAY*(offset[1]==='顺延'?1:-1)));
      if(applyTime&&resized){
        const from=minutes(time.split('-')[0]);
        const duration=Number(resized[1])*(resized[2]==='小时'?60:1);
        time=slotText(from,from+duration);
      }
      return [date,time,id];
    });
    const duration=rows=>rows.reduce((sum,row)=>{
      const [from,to]=row[1].split('-').map(minutes);return sum+to-from;
    },0);
    for(const course of courses){
      if(duration(generated.filter(row=>row[2]===course.id))>Math.round(courseTargetHours(course)*60))return {questions:['变更后的课时超过原课时。请缩短时长，或减少本次重排的课节数。']};
    }
    for(const [index,[date,time,id]] of generated.entries()){
      const [from,to]=time.split('-').map(minutes);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(utcDate(date).getTime())||!(from<to&&from>=0&&to<=1440)){
        return {questions:['请确认日期和起止时间，结束时间应晚于开始时间。']};
      }
      const range=lessonChange.dateRange;
      if(range&&(date<range.start||range.end&&date>range.end))return {questions:[`${date} 超出了开课日期和结课日期，请调整排课要求或日期范围。`]};
      const busy=lessonChange.busy.some(booking=>changeSlotsConflict(date,time,booking)&&
        (booking.student||lessonChange.type!=='teacher'&&sameChangeTeacher(booking.teacher,originalChangeTeacher(id))));
      if(busy||generated.slice(0,index).some(([day,slot])=>changeSlotsConflict(date,time,{date:day,time:slot}))){
        return {questions:[`${date} ${time} 与其他课节冲突，请调整时段后重新提交。`]};
      }
    }
    return {lessons:generated};
  }
  const isBlockedSlot=(day,start,end,requirement)=>isStoppedDay(day,requirement)
    ||state.draft.availability.blockedSlots.some(slot=>slot.start<=day&&day<=slot.end&&start<minutes(slot.to)&&end>minutes(slot.from))
    ||(requirement?.unavailableTimeRules||[]).some(rule=>!rule.allDay&&rule.startTime&&rule.endTime&&unavailableRuleMatchesDay(rule,day,requirement)&&start<minutes(rule.endTime)&&end>minutes(rule.startTime));
  function frequencySpec(value) {
    const period=value.includes('每两周')?'biweek':value.includes('每月')?'month':'week';
    const numbers=[...value.matchAll(/\d+/g)].map(match=>Number(match[0]));
    return {period,min:numbers[0]||0,max:numbers[1]||numbers[0]||0};
  }
  const frequencyPeriods={week:'每周',biweek:'每两周'};
  const weekdayLabels=['周一','周二','周三','周四','周五','周六','周日'];
  const formatFrequency=segment=>frequencyPeriods[segment.frequencyPeriod]
    ?`${frequencyPeriods[segment.frequencyPeriod]}${segment.frequencyMin}-${segment.frequencyMax}节`:'请改为每周或每两周';
  function parseTimeRequirement(value) {
    const mode=value.startsWith('固定')?'固定':value.startsWith('优先')?'优先':'常规';
    if(mode==='常规') return {mode,slots:[]};
    const slots=[];
    for(const part of value.split(/[；;]/)) {
      const range=part.match(/(\d{1,2}:\d{2})\s*[—–-]\s*(\d{1,2}:\d{2})/);
      if(!range) continue;
      const days=part.includes('周中')?weekdayLabels.slice(0,5):part.includes('周末')?weekdayLabels.slice(5):[...part.matchAll(/周[一二三四五六日]/g)].map(match=>match[0]);
      slots.push({weekdays:[...new Set(days)],start:range[1],end:range[2]});
    }
    return {mode,slots};
  }
  const courseLessonHours=course=>Number(state.draft?.courseLessonHours?.[course.id])||2;
  const courseLessonOptions=course=>{
    const options=(Array.isArray(course.lessonOptions)?course.lessonOptions:[]).map(Number).filter(hours=>Number.isFinite(hours)&&hours>0);
    return options.length?[...new Set(options)]:[courseLessonHours(course)];
  };
  const courseLessonDurationChips=course=>[...courseLessonOptions(course)].sort((a,b)=>Number(b)-Number(a)).map(hours=>'<span class="meta-chip lesson-duration-chip">'+hours+'课时/节</span>').join('');
  const courseTargetHours=course=>state.draft?.courseTargetHours?.[course.id]??course.hours;
  const courseLessonTotal=course=>Math.ceil(courseTargetHours(course)/courseLessonHours(course)-1e-9);
  const timeRulesOf=segment=>(segment?.timeRules||[]).filter(rule=>segment.rangeMode!=='all'||!specifiedRegular(rule));
  function normalizeTimeRule(rule){
    const type=rule.type==='仅限'?'常规':rule.type;
    const range=rule.type==='仅限'||rule.range==='specified'?'specified':'all';
    return {...rule,type,allDay:Boolean(rule.allDay),...(type==='常规'?{range}:{})};
  }
  const specifiedRegular=rule=>rule.type==='常规'&&rule.range==='specified';
  const unrestrictedRegular=rule=>rule.type==='常规'&&!specifiedRegular(rule);
  const rulesByType=(segment,type)=>timeRulesOf(segment).filter(rule=>rule.type===type);
  const slotInRule=(rule,weekday,from,to)=>rule.weekdays.includes(weekday)&&(rule.allDay||minutes(rule.start)<=from&&to<=minutes(rule.end));
  const fullDayStrategyTime={start:'00:00',end:'24:00'};
  const isFullStrategyDay=(start,end)=>start===fullDayStrategyTime.start&&end===fullDayStrategyTime.end;
  const validStrategyClockRange=(start,end)=>{
    const validClock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
    return validClock.test(start)&&(validClock.test(end)||end===fullDayStrategyTime.end)&&minutes(start)<minutes(end);
  };
  const defaultStrategyRange={type:'常规',range:'specified',weekdays:weekdayLabels,allDay:true,...fullDayStrategyTime};
  const strategyDaysLabel=days=>!days?.length||days.length===weekdayLabels.length?'每天':days.join('、');
  const strategyClockFields=(start,end,allDay)=>allDay?fullDayStrategyTime:{start:start||'',end:end||''};
  const formatTimeRequirement=segment=>timeRulesOf(segment).map(rule=>{
    const label=rule.type==='常规'?'可排':rule.type;
    const {start,end}=strategyClockFields(rule.start,rule.end,rule.allDay||unrestrictedRegular(rule));
    return `${label} ${strategyDaysLabel(rule.weekdays)} ${start}—${end}`;
  }).join('；')||'可排 每天 00:00—24:00';
  function effectiveDays(start,end,requirement) {
    let count=0;
    for(let t=start.getTime();t<=end.getTime();t+=DAY){const day=isoDate(new Date(t));if(globalPolicyFor(day)&&!isStoppedDay(day,requirement))count++;}
    return count;
  }
  // Prototype student/teacher calendars: capacity is calculated from dated slots,
  // not from the number of visually available cells. Replace with live agendas in production.
  const standardLessonSlots=window.teacherAvailabilityCalendar.standardSlots;
  const [earlySlot,morningSlot,afternoonSlot,lateAfternoonSlot,eveningSlot]=standardLessonSlots;
  const studentWeeklySlots=[
    [earlySlot,afternoonSlot],
    [eveningSlot],
    [morningSlot,afternoonSlot],
    [earlySlot,morningSlot,lateAfternoonSlot],
    [morningSlot,afternoonSlot,lateAfternoonSlot],
    [earlySlot,afternoonSlot],
    [earlySlot,morningSlot]
  ];
  function studentSlots(day) {
    if(flowOrder.demoStudentAvailability)return flowOrder.demoStudentAvailability[day]||[];
    // One intentionally tight example week makes the student-side shortfall visible.
    if(day>='2026-11-23'&&day<='2026-11-29') return day==='2026-11-25'?[earlySlot]:[];
    return studentWeeklySlots[utcDate(day).getUTCDay()];
  }
  function teacherAvailable(teacherName,day,time) {
    if(!teacherName||isPresetClassOrder()) return true; // 预设班不校验教师日程。
    const importedStatus=importedTeachers?.status(teacherName,day,time);
    if(importedStatus!==null&&importedStatus!==undefined)return importedStatus==='available';
    if(flowOrder.demoTeacherAvailability)return flowOrder.demoTeacherAvailability[teacherName]?.[day]?.includes(time)??false;
    const seed=[...`${teacherName}|${day}|${time}`].reduce((sum,char)=>sum+char.charCodeAt(0),0);
    return seed%6!==0;
  }
  const slotClock=value=>`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
  const slotText=(from,to)=>`${slotClock(from)}-${slotClock(to)}`;
  function eligibleSlots(requirement,date,duration,teacherName='',specificType='') {
    const day=isoDate(date);
    if(!globalPolicyFor(day))return [];
    if(isStoppedDay(day,requirement))return [];
    const weekday=weekdayLabels[(date.getUTCDay()+6)%7];
    const rules=timeRulesOf(requirement);
    const limited=rules.filter(specifiedRegular);
    const fixed=rules.filter(rule=>rule.type==='固定');
    const preferred=rules.filter(rule=>rule.type==='优先');
    const explicitStarts=rules.filter(rule=>!unrestrictedRegular(rule)&&!rule.allDay&&rule.weekdays.includes(weekday)&&rule.start)
      .map(rule=>minutes(rule.start));
    const matches=(group,from,to)=>group.some(rule=>slotInRule(rule,weekday,from,to));
    return studentSlots(day).flatMap(time=>{
      const [availableFrom,availableTo]=time.split('-').map(minutes);
      const starts=new Set([availableFrom,...explicitStarts.filter(value=>value>=availableFrom&&value<availableTo)]);
      return [...starts].flatMap(from=>{
        const to=from+duration;
        if(to>availableTo||isBlockedSlot(day,from,to,requirement))return [];
        const isFixed=matches(fixed,from,to);
        if(requirement.confirmedStrategy&&fixed.length&&!isFixed)return [];
        if((requirement.rangeMode==='specified'||limited.length)&&!matches(limited,from,to))return [];
        if(specificType&&!matches(rules.filter(rule=>rule.type===specificType),from,to))return [];
        const time=slotText(from,to);
        if(smartScheduleChange&&requirement.confirmedStrategy&&lessonChange.busy.some(booking=>
          changeSlotsConflict(day,time,booking)&&(booking.student||teacherName&&sameChangeTeacher(booking.teacher,teacherName))))return [];
        if(!isPresetClassOrder()&&(slotIsHeld(teacherName,day,time)||!teacherAvailable(teacherName,day,time)))return [];
        return [{day,from,to,priority:isFixed?0:matches(preferred,from,to)?1:2}];
      });
    });
  }
  function calendarCapacity(requirement,start,end,courseId,teacherName='',specificType='') {
    if(!end||end<start) return 0;
    const course=courses.find(item=>item.id===courseId);
    const durationMinutes=Math.round((course?courseLessonHours(course):2)*60);
    const weekly=new Map();
    for(let t=start.getTime();t<=end.getTime();t+=DAY) {
      const date=new Date(t);
      const global=globalPolicyFor(isoDate(date));
      if(!global)continue;
      const perDay=Math.min(Number(requirement.dayCap)||1,globalCap(global,'dayCap'));
      const eligible=eligibleSlots(requirement,date,durationMinutes,teacherName,specificType).sort((a,b)=>a.to-b.to);
      let dayCount=0,lastEnd=-1;
      for(const {from,to} of eligible) if(from>=lastEnd&&dayCount<perDay) {dayCount++;lastEnd=to;}
      const [weekStart]=periodBounds(date,'week',requirement.start);
      const key=isoDate(weekStart);
      weekly.set(key,(weekly.get(key)||0)+dayCount);
    }
    return [...weekly.values()].reduce((sum,count)=>sum+Math.min(courseWeekLimit(requirement),count),0);
  }
  function periodBounds(day,period,requirementStart) {
    const first=new Date(day);
    if(period==='month') {first.setUTCDate(1);const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0));return [first,last];}
    const monday=(day.getUTCDay()+6)%7;first.setUTCDate(first.getUTCDate()-monday);
    if(period==='biweek') {
      const anchor=utcDate(requirementStart);
      anchor.setUTCDate(anchor.getUTCDate()-(anchor.getUTCDay()+6)%7);
      const offset=Math.floor((first-anchor)/(14*DAY));
      first.setTime(anchor.getTime()+offset*14*DAY);
    }
    return [first,new Date(first.getTime()+(period==='biweek'?13:6)*DAY)];
  }
  function strategyPlan(course) {
    const requirements=effectiveCourseRequirements(course);
    const buckets=[];
    const issues=[];
    for(const [index,requirement] of requirements.entries()) {
      let lowerCarry=0;
      if(!requirement.end&&index===requirements.length-1&&requirement.completion==='排完剩余课时') {
        buckets.push({index,start:requirement.start,end:'',days:null,min:0,max:Infinity,requiredMin:0,requiredMax:Infinity,studentCapacity:null,studentGap:0,finish:true,rolling:true});
        continue;
      }
      const start=utcDate(requirement.start),end=utcDate(requirement.end||previewEnd(requirement.start));
      if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime())||start>end) continue;
      const dailyCapacity=Number(requirement.dayCap)||1;
      if(requirement.completion==='排完剩余课时'||requirement.completion==='按课节数排课') {
        const days=effectiveDays(start,end,requirement);
        const capacity=calendarCapacity(requirement,start,end,course.id);
        if(requirement.completion==='按课节数排课') {
          const count=Number(requirement.lessonCount)||0;
          if(count>capacity) issues.push(`${requirementsLabel}${index+1}最多可排${capacity}节，无法完成指定的${count}节`);
          buckets.push({index,start:requirement.start,end:requirement.end,days,min:Math.min(count,capacity),max:Math.min(count,capacity),requiredMin:count,requiredMax:count,studentCapacity:capacity,studentGap:Math.max(0,count-capacity),count:true,finish:false});
        } else buckets.push({index,start:requirement.start,end:requirement.end,days,min:0,max:capacity,requiredMin:0,requiredMax:Infinity,studentCapacity:capacity,studentGap:0,finish:true});
        continue;
      }
      const spec={period:requirement.frequencyPeriod,min:Number(requirement.frequencyMin),max:Number(requirement.frequencyMax)};
      for(let cursor=new Date(start);cursor<=end;) {
        const [periodStart,periodEnd]=periodBounds(cursor,spec.period,requirement.start);
        const sliceEnd=periodEnd<end?periodEnd:end;
        const days=effectiveDays(cursor,sliceEnd,requirement);
        const denominator=daysBetween(periodStart,periodEnd);
        const requiredMin=roundLessons(spec.min*days/denominator);
        const requiredMax=Math.max(requiredMin,Math.ceil(spec.max*days/denominator));
        const capacity=calendarCapacity(requirement,cursor,sliceEnd,course.id);
        const max=Math.min(requiredMax,capacity);
        const min=Math.min(requiredMin+lowerCarry,max);
        lowerCarry=Math.max(0,requiredMin+lowerCarry-max);
        buckets.push({index,start:isoDate(cursor),end:isoDate(sliceEnd),days,min,max,requiredMin,requiredMax,studentCapacity:capacity,studentGap:lowerCarry,finish:false});
        cursor=new Date(sliceEnd.getTime()+DAY);
      }
    }
    // The student plan describes every rule period, not a teacher-independent lesson allocation.
    // A later period disappears from the result only when the actual schedule has already finished the course.
    const fixedLessonCount=buckets.filter(bucket=>bucket.count).reduce((sum,bucket)=>sum+bucket.requiredMin,0);
    if(!coverageReduced(course)&&fixedLessonCount>courseLessonTotal(course)) issues.push(`按课节数排课的指定节数超过课程总节数`);
    const totalCapacity=buckets.reduce((sum,bucket)=>sum+bucket.max,0);
    return {rows:buckets,remaining:Math.max(0,courseLessonTotal(course)-totalCapacity),issues};
  }
  function planRuleLine(requirement,withTitle=false) {
    const frequency=requirement.completion==='按频次排课'?`<span>${escapeHtml(requirement.frequency)}</span>`:'';
    const lessonCount=requirement.completion==='按课节数排课'?`<span>排课课节数 ${escapeHtml(requirement.lessonCount)}节</span>`:'';
    const weekCap=hasCourseWeekCap(requirement)&&requirement.weekCap&&requirement.weekCap!=='无特殊要求'?`<span>每周排课上限 ${escapeHtml(requirement.weekCap||'无特殊要求')}${requirement.weekCap&&requirement.weekCap!=='无特殊要求'?'节':''}</span>`:'';
    return `<div class="result-rule-line">${withTitle?'<strong class="result-rule-title">排课策略</strong>':''}<span>${escapeHtml(requirement.completion)}</span>${frequency}${lessonCount}${weekCap}<span>每日排课上限 ${escapeHtml(requirement.dayCap)} 节</span><span>${escapeHtml(requirement.time)}</span></div>`;
  }
  const lessonRange=(min,max)=>`${min}—${max} 节`;
  const periodDate=row=>row.rolling?`${dateLabel(row.start)} 起 · 滚动排课`:`${dateLabel(row.start)}—${dateLabel(row.end)}`;
  const dateFromLabel=value=>{const [year,month,day]=value.split('-').map(Number);return `${year}年${month}月${day}日起`;};
  const previewEnd=start=>isoDate(new Date(utcDate(start).getTime()+55*DAY));
  function periodRequirement(row) {
    if(row.rolling) return '排完剩余课时（滚动）';
    if(row.finish) return '排完剩余课时';
    return lessonRange(row.requiredMin,row.requiredMax);
  }
  function studentCapacityLabel(row,course,requirement) {
    if(row.rolling) {
      const capacity=calendarCapacity(requirement,utcDate(row.start),utcDate(previewEnd(row.start)),course.id);
      return `${Math.min(courseLessonTotal(course),capacity)} 节`;
    }
    if(row.finish) return `${Math.min(courseLessonTotal(course),row.studentCapacity)} 节`;
    return `${row.max} 节`;
  }
  const studentGap=row=>row.rolling?'--':row.finish?'待实际排课后核对':`${row.studentGap} 节`;
  const studentEffectiveDays=(row,requirement)=>row.rolling
    ?`${effectiveDays(utcDate(row.start),utcDate(previewEnd(row.start)),requirement)} 天`
    :`${row.days} 天`;
  function teacherCapacity(course,teacherName,row,requirement) {
    const end=row.rolling?previewEnd(row.start):row.end;
    const capacity=calendarCapacity(requirement,utcDate(row.start),utcDate(end),course.id,teacherName);
    return Math.min(courseLessonTotal(course),row.requiredMax,capacity);
  }
  function teacherExpectedRows(course,teacherName,plan=state.coursePlans?.[course.id]||strategyPlan(course)) {
    const requirements=effectiveCourseRequirements(course);
    let lowerCarry=0;
    let previousIndex=null;
    return plan.rows.map(row=>{
      if(row.index!==previousIndex) { lowerCarry=0; previousIndex=row.index; }
      const covered=teacherCapacity(course,teacherName,row,requirements[row.index]);
      if(row.finish) return {row,covered,expectedMin:0,expectedMax:covered,gap:0};
      const required=row.count?row.requiredMin:row.requiredMin+lowerCarry;
      const expectedMin=Math.min(required,covered);
      const gap=Math.max(0,required-covered);
      lowerCarry=row.count?0:gap;
      return {row,covered,expectedMin,expectedMax:covered,gap};
    });
  }
  function teacherCoverageSummary(course,teacherName) {
    const plan=state.coursePlans?.[course.id]||strategyPlan(course);
    const requirements=effectiveCourseRequirements(course);
    let total=0,gap=0,fixed=0,preferred=0;
    for(const row of plan.rows) {
      const requirement=requirements[row.index];
      const covered=teacherCapacity(course,teacherName,row,requirement);
      total+=covered;
      if(!row.finish) gap+=Math.max(0,row.requiredMin-covered);
      const end=row.rolling?previewEnd(row.start):row.end;
      if(rulesByType(requirement,'固定').length) fixed+=Math.min(covered,calendarCapacity(requirement,utcDate(row.start),utcDate(end),course.id,teacherName,'固定'));
      if(rulesByType(requirement,'优先').length) preferred+=Math.min(covered,calendarCapacity(requirement,utcDate(row.start),utcDate(end),course.id,teacherName,'优先'));
    }
    return {total:Math.min(courseLessonTotal(course),total),gap,fixed:Math.min(courseLessonTotal(course),fixed),preferred:Math.min(courseLessonTotal(course),preferred)};
  }
  function coursePlanList(courseId) {
    const plan=state.coursePlans?.[courseId];
    if(!plan) return `<div class="strategy-notice">请先生成${studentTargetLabel}</div>`;
    const course=courses.find(item=>item.id===courseId);
    const requirements=effectiveCourseRequirements(course);
    const sections=requirements.map((requirement,index)=>{
      const rows=plan.rows.filter(row=>row.index===index);
      if(!rows.length) return '';
      const range=requirement.end?`${dateLabel(requirement.start)}—${dateLabel(requirement.end)}`:dateFromLabel(requirement.start);
      return `<div class="result-requirement teacher-plan-section"><div class="teacher-plan-heading"><strong>${studentTargetLabel} ${index+1}</strong><span>${range}</span></div>${planRuleLine(requirement)}<div class="result-table-scroll"><table class="result-period-table"><thead><tr><th>排课日期</th><th>有效天数</th><th>学生${requirementsLabel}</th><th>学生可排课节数</th><th>下限容量缺口</th></tr></thead><tbody>${rows.map(row=>`<tr class="${row.rolling?'rolling-plan-row':''}"><td>${row.rolling?dateFromLabel(row.start):periodDate(row)}</td><td>${studentEffectiveDays(row,requirement)}</td><td>${row.rolling?'排完剩余课时':periodRequirement(row)}</td><td><strong>${studentCapacityLabel(row,course,requirement)}</strong></td><td class="${row.studentGap&&!row.rolling?'period-gap':''}">${studentGap(row)}</td></tr>`).join('')}</tbody></table></div></div>`;
    }).join('')||'<div class="strategy-notice">当前策略没有可执行的排课日期</div>';
    const warning=plan.remaining>0?`<div class="strategy-notice is-error">按示例学生日程测算，指定日期内预计仍有 ${plan.remaining} 节缺少排课机会；可继续选择老师，最终以联合排课结果为准。</div>`:'';
    return `${sections}${warning}`;
  }
  const hasCourseWeekCap=segment=>segment.completion!=='按频次排课'||segment.frequencyPeriod!=='week';
  const courseWeekLimit=segment=>segment.confirmedStrategy||hasCourseWeekCap(segment)?Number(segment.weekCap)||Infinity:Infinity;
  function completionField(course,index,value) {
    if(!state.editing) return `<div class="strategy-mode-view"><span>排课方式</span><strong>${escapeHtml(value)}</strong></div>`;
    const modes=['按频次排课','按课节数排课','排完剩余课时'];
    return `<fieldset class="strategy-mode-control"><legend>排课方式</legend><div class="strategy-mode-options">${modes.map(mode=>`<label><input type="radio" name="strategy-mode-${course.id}-${index}" value="${mode}" data-course="${course.id}" data-segment="${index}" data-key="completion" ${mode===value?'checked':''}><span>${mode}</span></label>`).join('')}</div></fieldset>`;
  }
  function frequencyField(course,index,segment) {
    if(!state.editing) return `<label data-frequency-field>上课频次<input value="${escapeHtml(segment.frequency)}" disabled></label>`;
    const prompt=frequencyPeriods[segment.frequencyPeriod]?'':'<option value="" disabled selected>请选择上课周期</option>';
    return `<div class="course-rule-control frequency-rule-control" data-frequency-field data-frequency-control data-course="${course.id}" data-segment="${index}"><span>上课频次</span><div class="frequency-rule-inputs"><select data-frequency-period aria-label="上课周期">${prompt}${Object.entries(frequencyPeriods).map(([value,label])=>`<option value="${value}" ${segment.frequencyPeriod===value?'selected':''}>${label}</option>`).join('')}</select><input type="number" min="1" step="1" value="${segment.frequencyMin}" data-frequency-min aria-label="最少课节"><i>-</i><input type="number" min="1" step="1" value="${segment.frequencyMax}" data-frequency-max aria-label="最多课节"><em>节</em></div></div>`;
  }
  function lessonCountField(course,index,segment) {
    if(!state.editing) return `<label>排课课节数<input value="${escapeHtml(segment.lessonCount||'')}节" disabled></label>`;
    return `<label>排课课节数<div class="lesson-count-input"><input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${escapeHtml(segment.lessonCount||'')}" data-lesson-count data-course="${course.id}" data-segment="${index}" aria-label="排课课节数"><em>节</em></div></label>`;
  }
  function weekCapControl(course,index,segment) {
    return `<div data-course-week-cap ${hasCourseWeekCap(segment)?'':'hidden'}>${hasCourseWeekCap(segment)?weekCapField(course,index,segment):''}</div>`;
  }
  function weekCapField(course,index,segment) {
    const value=segment.weekCap||'无特殊要求';
    if(!state.editing) return `<label>每周排课上限<input value="${escapeHtml(value==='无特殊要求'?value:`${value}节`)}" disabled></label>`;
    const options=['无特殊要求',...Array.from({length:10},(_,i)=>String(i+1))];
    return `<label>每周排课上限<select data-course="${course.id}" data-segment="${index}" data-key="weekCap">${options.map(option=>`<option value="${option}" ${value===option?'selected':''}>${option==='无特殊要求'?option:`${option}节`}</option>`).join('')}</select></label>`;
  }
  function completionSpecificFields(course,index,segment) {
    const fields=segment.completion==='按频次排课'?frequencyField(course,index,segment):segment.completion==='按课节数排课'?lessonCountField(course,index,segment):'';
    return `<div class="completion-specific-fields" data-completion-fields>${fields}</div>`;
  }
  function strategyWeekdayPicker(days=[]){
    const everyDay=!days.length||days.length===weekdayLabels.length;
    return `<details class="weekday-picker"><summary><span data-weekday-summary>${strategyDaysLabel(days)}</span></summary><div class="weekday-options">
      <label><input type="checkbox" data-strategy-every-day ${everyDay?'checked':''}>每天</label>
      ${weekdayLabels.map(day=>`<label><input type="checkbox" data-strategy-weekday value="${day}" ${!everyDay&&days.includes(day)?'checked':''}>${day}</label>`).join('')}
    </div></details>`;
  }
  const selectedStrategyDays=row=>[...row.querySelectorAll('[data-strategy-weekday]:checked')].map(input=>input.value);
  function syncStrategyWeekdayPicker(input){
    const picker=input.closest('.weekday-picker');
    const everyDay=picker.querySelector('[data-strategy-every-day]');
    if(input===everyDay&&input.checked)picker.querySelectorAll('[data-strategy-weekday]').forEach(day=>{day.checked=false;});
    const days=selectedStrategyDays(picker);
    if(days.length===weekdayLabels.length)picker.querySelectorAll('[data-strategy-weekday]').forEach(day=>{day.checked=false;});
    everyDay.checked=!days.length||days.length===weekdayLabels.length;
    picker.querySelector('[data-weekday-summary]').textContent=strategyDaysLabel(days);
  }
  function strategyClockInput(field,label,value){
    return `<input type="text" inputmode="numeric" maxlength="5" placeholder="HH:mm" ${field} aria-label="${label}" value="${escapeHtml(value)}">`;
  }
  function timeSlotRow(slot,kind) {
    const fixed=slot.type==='固定';
    const {start,end}=strategyClockFields(slot.start,slot.end,slot.allDay);
    return `<div class="course-time-slot-row" data-time-slot-row data-time-kind="${kind}">
      ${kind==='range'?'':`<select data-time-rule-type aria-label="时段要求类型"><option value="固定" ${fixed?'selected':''}>固定时段</option><option value="优先" ${fixed?'':'selected'}>优先时段</option></select>`}
      <div class="course-time-slot-details">${strategyWeekdayPicker(slot.weekdays)}
      <div class="course-time-clock-inputs">${strategyClockInput('data-time-start','开始时间',start)}<i>—</i>${strategyClockInput('data-time-end','结束时间',end)}</div></div>
      <button type="button" data-remove-time-slot aria-label="删除时段">×</button></div>`;
  }
  function timeRuleView(rule,label='') {
    const {start,end}=strategyClockFields(rule.start,rule.end,rule.allDay);
    return `<div class="course-time-rule-view-row">${label?`<strong>${label}</strong>`:''}<span class="slot-weekdays">${strategyDaysLabel(rule.weekdays)}</span><span>${escapeHtml(start)}</span><i>—</i><span>${escapeHtml(end)}</span></div>`;
  }
  function timeField(course,index,segment) {
    const rules=timeRulesOf(segment);
    const ranges=rules.filter(specifiedRegular);
    const displayedRanges=ranges.length?ranges:[defaultStrategyRange];
    const requirements=rules.filter(rule=>rule.type==='固定'||rule.type==='优先');
    const viewList=(items,label)=>`<div class="course-time-rule-view-list">${items.length?items.map(rule=>timeRuleView(rule,label?rule.type+'时段':'')).join(''):'<span class="strategy-limit-empty">无</span>'}</div>`;
    const editList=(items,kind,text)=>`<div class="course-time-slot-editor" data-time-group="${kind}"><div class="course-time-slot-list" data-time-slot-list>${items.map(rule=>timeSlotRow(rule,kind)).join('')}</div><button type="button" class="course-add-time-slot" data-add-time-slot="${kind}">＋ ${text}</button></div>`;
    return `<div class="course-rule-control time-rule-control" data-time-control data-course="${course.id}" data-segment="${index}"><div class="strategy-group-heading"><strong>可排时段范围</strong></div><div class="strategy-availability-body">
      ${state.editing?editList(displayedRanges,'range','添加可排时段范围'):viewList(displayedRanges,false)}
      <div class="strategy-time-requirements"><span>时段要求</span>
        ${state.editing?editList(requirements,'requirement','添加时段要求'):viewList(requirements,true)}</div></div></div>`;
  }
  function unavailableTimeRow(rule) {
    const {start,end}=strategyClockFields(rule.startTime,rule.endTime,rule.allDay);
    return `<div class="strategy-limit-edit-row" data-unavailable-time-row>
      <label class="unavailable-field">开始日期<input type="date" data-unavailable-from aria-label="不可排开始日期" value="${escapeHtml(rule.dateFrom||'')}"></label>
      <label class="unavailable-field">结束日期<input type="date" data-unavailable-to aria-label="不可排结束日期" value="${escapeHtml(rule.dateTo||'')}"></label>
      <div class="unavailable-field"><span>星期</span>${strategyWeekdayPicker(rule.weekdays)}</div>
      <div class="unavailable-time-inputs"><label class="unavailable-field">开始时间${strategyClockInput('data-unavailable-start','不可排开始时间',start)}</label><label class="unavailable-field">结束时间${strategyClockInput('data-unavailable-end','不可排结束时间',end)}</label></div>
      <button type="button" data-remove-unavailable-time aria-label="删除不可排时段">×</button></div>`;
  }
  function unavailableTimeView(rule) {
    const {start,end}=strategyClockFields(rule.startTime,rule.endTime,rule.allDay);
    const value=text=>`<span class="unavailable-view-value">${escapeHtml(text)}</span>`;
    return `<div class="unavailable-view-row">${value(rule.dateFrom?dateLabel(rule.dateFrom):'策略开始日期')}${value(rule.dateTo?dateLabel(rule.dateTo):'策略结束日期')}${value(strategyDaysLabel(rule.weekdays))}${value(start||'--')}<i>—</i>${value(end||'--')}</div>`;
  }
  function restrictionModule(course,index,segment) {
    const rules=segment.unavailableTimeRules||[];
    return `<section class="strategy-limit-module" data-strategy-limits data-course="${course.id}" data-segment="${index}"><div class="strategy-limit-heading strategy-group-heading"><strong>不可排时段</strong></div>${state.editing?`<div class="strategy-limit-edit-list" data-unavailable-time-list>${rules.map(unavailableTimeRow).join('')}</div><button type="button" class="strategy-limit-add" data-add-unavailable-time>＋ 添加不可排时段</button>`:`<div class="strategy-limit-view-list">${rules.length?rules.map(unavailableTimeView).join(''):'<div class="strategy-ban-empty"><span>日期禁排 · 无</span><span>星期禁排 · 无</span><span>时间段禁排 · 无</span></div>'}</div>`}</section>`;
  }
  function syncUnavailableTimeRules(module) {
    const segment=state.draft.courses[module.dataset.course][Number(module.dataset.segment)];
    segment.unavailableTimeRules=[...module.querySelectorAll('[data-unavailable-time-row]')].map(row=>{
      const startTime=row.querySelector('[data-unavailable-start]').value.trim();
      const endTime=row.querySelector('[data-unavailable-end]').value.trim();
      return {dateFrom:row.querySelector('[data-unavailable-from]').value,dateTo:row.querySelector('[data-unavailable-to]').value,
        weekdays:selectedStrategyDays(row),allDay:isFullStrategyDay(startTime,endTime),startTime,endTime};
    });
    state.dirty=true;
  }
  const courseDayCapBounds=segment=>{
    if(segment.completion==='排完剩余课时') return {min:1,max:10};
    if(segment.completion==='按课节数排课') {
      const count=Number(segment.lessonCount);
      return {min:1,max:Number.isInteger(count)&&count>0?Math.min(10,count):10};
    }
    const min=Number(segment.frequencyMin),max=Number(segment.frequencyMax);
    return Number.isInteger(min)&&Number.isInteger(max)&&min>=0&&max>0&&max>=min?{min:1,max:Math.min(10,max)}:null;
  };
  const courseDayCapEnabled=segment=>Boolean(courseDayCapBounds(segment));
  function normalizeCourseDayCap(segment) {
    const bounds=courseDayCapBounds(segment);
    if(bounds) {
      const current=Number(segment.dayCap);
      segment.dayCap=String(Number.isInteger(current)?Math.min(bounds.max,Math.max(bounds.min,current)):bounds.min);
    }
  }
  function courseDayCapField(course,index,segment) {
    const enabled=courseDayCapEnabled(segment);
    const value=enabled?segment.dayCap:'1';
    const bounds=courseDayCapBounds(segment);
    const options=enabled?Array.from({length:bounds.max-bounds.min+1},(_,i)=>String(bounds.min+i)):['1'];
    if(!state.editing) return `<label data-course-day-cap>每日排课上限<input value="${escapeHtml(value)}节" disabled></label>`;
    return `<label data-course-day-cap ${enabled?'':'class="course-day-cap-disabled"'}>每日排课上限<select data-course="${course.id}" data-segment="${index}" data-key="dayCap" ${state.editing&&enabled?'':'disabled'}>${options.map(option=>`<option value="${option}" ${value===option?'selected':''}>${option}节</option>`).join('')}</select></label>`;
  }
  function courseStructure(course) {
    const segments=state.draft.courses[course.id];
    return `<div class="structure-body">${segments.map((s,i)=>`<div class="requirement-strategy-pair"><div class="structured-segment"><div class="structured-segment-head"><strong>策略 ${i+1}</strong>${state.editing?`<button type="button" class="segment-delete-button" data-delete-strategy="${course.id}" data-strategy-index="${i}" ${segments.length===1?'disabled title="至少保留一条策略"':''}>删除策略</button>`:''}</div><div class="rule-grid strategy-stage-fields">${dateRangeField(s.start,state.editing?s.end:s.end||defaultCourseStrategyEnd(s.start),`data-course="${course.id}" data-segment="${i}"`)}${completionField(course,i,s.completion)}${completionSpecificFields(course,i,s)}${courseDayCapField(course,i,s)}${weekCapControl(course,i,s)}${timeField(course,i,s)}</div>${restrictionModule(course,i,s)}</div></div>`).join('')}${state.editing?`<button type="button" class="course-add-strategy" data-add-strategy="${course.id}">＋ 添加策略</button>`:''}</div>`;
  }
  function defaultCourseStrategyEnd(start){
    if(!start||Number.isNaN(utcDate(start).getTime()))return '';
    const rollingEnd=previewEnd(start);
    const orderEnd=activeOrderEnd();
    return orderEnd&&orderEnd<rollingEnd?orderEnd:rollingEnd;
  }
  function beginCourseStrategyEditing(){
    state.editing=true;
    for(const course of courses){
      const finalSegment=state.draft.courses[course.id].at(-1);
      if(finalSegment&&!finalSegment.end)finalSegment.end=defaultCourseStrategyEnd(finalSegment.start);
    }
  }
  function addCourseStrategy(courseId) {
    const segments=state.draft.courses[courseId];
    const previous=segments.at(-1);
    if(!previous.end) {notify('请先填写当前策略的结束日期，再添加下一条策略');return;}
    const start=utcDate(previous.start),end=utcDate(previous.end);
    if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime())||end<start) {notify('请先填写有效的策略日期，再添加新策略');return;}
    const next=copyData(previous);
    const originalUnavailable=copyData(previous.unavailableTimeRules||[]);
    if(state.orderEndRule===endRules[0]&&previous.end>=orderDates.end) {
      const span=daysBetween(start,end);
      if(span<2) {notify('当前策略不足两天，请先调整日期再添加');return;}
      const split=isoDate(new Date(start.getTime()+Math.floor(span/2)*DAY));
      previous.end=isoDate(new Date(utcDate(split).getTime()-DAY));
      next.start=split;
      next.end=isoDate(end);
    } else {
      next.start=isoDate(new Date(end.getTime()+DAY));
      next.end='';
    }
    const unavailableInRange=(items,rangeStart,rangeEnd)=>items.flatMap(rule=>{
      if(!rule.dateFrom&&!rule.dateTo) return [rule];
      const from=rule.dateFrom<rangeStart?rangeStart:rule.dateFrom;
      const to=rangeEnd&&rule.dateTo>rangeEnd?rangeEnd:rule.dateTo;
      return from<=to?[{...rule,dateFrom:from,dateTo:to}]:[];
    });
    previous.unavailableTimeRules=unavailableInRange(originalUnavailable,previous.start,previous.end);
    next.unavailableTimeRules=unavailableInRange(originalUnavailable,next.start,next.end);
    segments.push(next);
    state.dirty=true;
    if(educatorStrategyEdit)openTeacherStrategyReview();
    else renderAnalysis();
    notify('已添加策略，请填写或核对排课日期');
  }
  function deleteCourseStrategy(courseId,index) {
    const segments=state.draft.courses[courseId];
    if(segments.length<=1) {notify('每门课程至少保留一条策略');return;}
    const [removed]=segments.splice(index,1);
    if(index===0) segments[0].start=removed.start;
    else segments[index-1].end=removed.end;
    state.dirty=true;
    if(educatorStrategyEdit)openTeacherStrategyReview();
    else renderAnalysis();
    notify('策略已删除，请核对剩余策略日期');
  }
  function syncFrequencyControl(control) {
    const segment=state.draft.courses[control.dataset.course][Number(control.dataset.segment)];
    segment.frequencyPeriod=control.querySelector('[data-frequency-period]').value;
    segment.frequencyMin=Number(control.querySelector('[data-frequency-min]').value);
    segment.frequencyMax=Number(control.querySelector('[data-frequency-max]').value);
    segment.frequency=formatFrequency(segment);
    normalizeCourseDayCap(segment);
    const course=courses.find(item=>item.id===control.dataset.course);
    const panel=control.closest('.structured-segment');
    panel.querySelector('[data-course-day-cap]').outerHTML=courseDayCapField(course,Number(control.dataset.segment),segment);
    const cap=panel.querySelector('[data-course-week-cap]');
    if(cap.hidden===hasCourseWeekCap(segment))cap.outerHTML=weekCapControl(course,Number(control.dataset.segment),segment);
    state.dirty=true;
  }
  function syncTimeControl(control) {
    const segment=state.draft.courses[control.dataset.course][Number(control.dataset.segment)];
    const rules=[...control.querySelectorAll('[data-time-slot-row]')].map(row=>{
      const range=row.dataset.timeKind==='range';
      const type=range?'常规':row.querySelector('[data-time-rule-type]').value;
      const days=selectedStrategyDays(row);
      const start=row.querySelector('[data-time-start]').value.trim();
      const end=row.querySelector('[data-time-end]').value.trim();
      return {type,...(range?{range:'specified'}:{}),weekdays:days.length?days:[...weekdayLabels],allDay:type!=='固定'&&isFullStrategyDay(start,end),start,end};
    });
    const ranges=rules.filter(specifiedRegular);
    const unrestricted=ranges.length===1&&ranges[0].allDay&&ranges[0].weekdays.length===weekdayLabels.length;
    segment.rangeMode=unrestricted?'all':'specified';
    segment.timeRules=unrestricted?rules.map(rule=>specifiedRegular(rule)?{...rule,range:'all'}:rule):rules;
    segment.time=formatTimeRequirement(segment);
    state.dirty=true;
  }
  function renderAnalysis() {
    if(!state.draft) state.draft=initialDraft();
    if(!state.aiSnapshot) state.aiSnapshot={ global:'学生每日总课节上限无特殊要求，多课程采用随机排课。', courses:Object.fromEntries(courses.map(c=>[c.id,c.ai])) };
    const policyOpen=state.editing?' open':'';
    const title=$('#wizardTitle');
    if(educatorTeacherFlow){
      title.textContent='确认选师方式';
      $('#wizardBody').innerHTML=courses.map(course=>`<section class="content-card educator-method-card"><div class="content-card-header"><div class="course-analysis-title"><strong>${escapeHtml(course.name)}</strong><span class="meta-chip">${escapeHtml(course.mode)}</span><span class="meta-chip">${escapeHtml(course.campus)}</span></div>${teacherMethodSwitch(course)}</div>${usesSpecifiedTeacher(course)?`<div class="content-card-inner">${strategyTeacherAssignment(course)}</div>`:''}</section>`).join('');
      $('#wizardFooter').innerHTML=`<button type="button" class="btn" data-close>取消</button><button type="button" class="btn" data-edit-educator-requirements>修改排课要求</button><button type="button" class="btn btn-primary" data-recommend ${hasMissingSpecifiedTeacher()?'disabled':''}>${strategyProceedLabel()}</button>`;
      return;
    }
    title.textContent=state.editing?'编辑排课策略':'确认排课策略';
    $('#wizardBody').innerHTML=`<section class="content-card analysis-section strategy-global-card"><div class="content-card-header"><strong>全局排课策略</strong>${state.dirty?'<small>已修改 · 待校验</small>':''}</div><div class="content-card-inner"><div class="analysis-card"><p>智能分析结果：${escapeHtml(globalAnalysisSummary())}</p></div><details class="structure"${policyOpen}><summary><span>排课策略</span></summary><div class="structure-body">${globalStructure()}</div></details></div></section>
      ${courses.map(c=>`<section class="content-card analysis-section strategy-course-card"><div class="content-card-header"><div class="course-analysis-title"><strong>${c.name}</strong><span class="meta-chip">${escapeHtml(c.mode)}</span><span class="meta-chip">${escapeHtml(c.campus)}</span>${courseLessonDurationChips(c)}</div></div><div class="content-card-inner"><div class="analysis-card"><p>智能分析结果：${escapeHtml(state.aiSnapshot.courses[c.id])}</p></div>${strategyTeacherAssignment(c)}<details class="structure"${policyOpen}><summary><span>排课策略</span></summary>${courseStructure(c)}</details></div></section>`).join('')}`;
    $('#wizardFooter').innerHTML=state.strategyEditFromTeachers?'<button class="btn" data-cancel-strategy-edit>取消</button><button class="btn btn-primary" data-save-rules>校验并保存策略</button>':`<button class="btn" data-strategy-supplement>补充排课要求</button><button class="btn btn-quiet" data-toggle-edit>${state.editing?'退出编辑':'编辑排课策略'}</button>${state.editing?'<button class="btn btn-primary" data-save-rules>校验并保存策略</button>':`<button class="btn btn-primary" data-recommend>${strategyProceedLabel()}</button>`}`;
  }
  // The picker shares the order, strategy and scheduling data across workspaces.
  let pickerData;
  const pickerClosedCourses=new Map();
  const pickerExpandedCandidates=new Set();
  const defaultPickerCandidateCount=4;
  const pickerCandidateListVersion=2;
  let pickerTipAnchor=null;
  const {pickerApprovalStore,pickerApprovalRecords:pickerApprovals,typeLabel:approvalTypeLabel,approvalTypeLabels}=window.schedulingApprovals;
  const pickerOrderKey=JSON.stringify([flowOrder?.source||'',flowOrder?.consultId||flowOrder?.id||flowOrderTitle,flowOrder?.created||'',flowStudentName]);
  let lastConsultDraftApprovals='[]';
  const pickerState=course=>state.selected[course.id];
  const regularTeacherStatus=value=>['可排','引导'].includes(value);

  function consultPickerSnapshot(){
    if(!pickerData)return null;
    const {recommendations,candidates,combinations,availability}=pickerData;
    return {recommendations,candidates,combinations,availability,requirements:state.teacherRequirements,candidateListVersion:pickerCandidateListVersion};
  }
  function consultRecommendationSnapshot(){
    return {teachers:courses.map(course=>pickerState(course)||''),pickerSnapshot:consultPickerSnapshot(),matchingReview:matchingReviewSnapshot()};
  }

  function restoreConsultPicker(){
    const {teachers,pickerSnapshot}=consultTeacherResume;
    courses.forEach((course,index)=>{
      if(teachers[index]&&(importedTeachers?.all.has(teachers[index])||specifiedChoices(course.id).includes(teachers[index])))state.selected[course.id]=teachers[index];
    });
    if(pickerSnapshot && courses.every(course=>pickerSnapshot.requirements?.[course.id])){
      state.teacherRequirements=Object.fromEntries(courses.map(course=>[
        course.id,normalizeTeacherRequirement(course,pickerSnapshot.requirements[course.id])
      ]));
    }
    if(pickerSnapshot?.candidateListVersion===pickerCandidateListVersion && courses.every(course=>pickerSnapshot.requirements?.[course.id]&&
      Array.isArray(pickerSnapshot.recommendations?.[course.id]?.groups)&&Array.isArray(pickerSnapshot.candidates?.[course.id])&&
      pickerSnapshot.candidates[course.id].every(candidate=>importedTeachers?.all.has(candidate.name)))){
      pickerData={...copyData(pickerSnapshot),draft:state.draft};
      state.teacherRequirements=pickerData.requirements;
      if(consultPreview&&courses.some(course=>conditionalTeacherFields.some(key=>
        !canUseTeacherRequirement(key,course)&&state.teacherRequirements[course.id][key]))){
        state.teacherRequirements=Object.fromEntries(courses.map(course=>[
          course.id,normalizeTeacherRequirement(course,state.teacherRequirements[course.id])
        ]));
        pickerData=null;
      }
    }
    if(courses.length&&courses.every(pickerState))pickerClosedCourses.set(courses[0].id,false);
  }

  const pickerApprovalSource=consultPreview
    ? flowOrder.approvalSource||(flowOrder.processAssignedConsult?'教务售前咨单':'顾问售前咨单')
    : renewalPreview?'学管老生续排':homeroomSupplement||homeroomNewOrder?'学管正式排课':'教务正式排课';
  const usesAvailabilityApproval=consultPreview||renewalPreview;
  function pickerApprovalDetail(course,name){
    const requirements=[educatorRequirementText??flowSubmission?.originalTimeRequirement??orderText,
      ...(consultPreview?[flowSubmission?.otherRequirement,flowSubmission?.transferReason]:[]),
      ...requirementHistory().map(entry=>entry.text)].filter(text=>text&&text!=='--');
    const detail={firstDate:orderDates.start,hours:courseTargetHours(course),lessonCount:pickerTotal(course),
      mode:course.mode==='线上/线下'?'OMO':course.mode,campus:course.campus==='不限'?'':course.campus,
      schedulingStatus:teacherStatus(name),
      subjectApprovalStatus:regularTeacherStatus(courseStatus(course,name))?'无审批':'需审批',
      requirement:requirements.join('\n')};
    if(usesAvailabilityApproval){
      const names=[...new Set([name,...(pickerData?.candidates?.[course.id]||[]).map(candidate=>candidate.name)])];
      detail.availability=names.map(teacher=>({teacher,...readPickerAvailability(course,teacher)}));
    }
    return detail;
  }
  function syncPickerApprovalPreplan(lessons){
    const records=pickerApprovals();
    const relevant=records.filter(record=>record.orderKey===pickerOrderKey&&
      (!usesAvailabilityApproval||record.result==='通过'));
    if(!relevant.length)return;
    const sessionsByTeacher=new Map();
    for(const [date,time,courseId] of lessons){
      const course=courses.find(item=>item.id===courseId);
      const teacher=course&&pickerState(course);
      if(!teacher)continue;
      const [from,to]=time.split('-').map(minutes);
      if(!sessionsByTeacher.has(teacher))sessionsByTeacher.set(teacher,[]);
      sessionsByTeacher.get(teacher).push({date,time,course:course.name,courseId,
        className:courseClassInfo(courseId).group?.name||flowOrderTitle,
        mode:course.mode==='线上/线下'?'OMO':course.mode,
        campus:course.mode==='线上'||course.campus==='不限'?'':course.campus,hours:(to-from)/60});
    }
    let changed=false;
    for(const record of relevant){
      const course=courses.find(item=>item.id===record.courseId);
      if(!course||pickerState(course)!==record.teacher)continue;
      const sessions=sessionsByTeacher.get(record.teacher)||[];
      const detail={...(record.detail||pickerApprovalDetail(course,record.teacher)),sessions};
      if(!usesAvailabilityApproval)detail.firstDate=sessions.find(lesson=>lesson.courseId===course.id)?.date||orderDates.start;
      if(JSON.stringify(detail)!==JSON.stringify(record.detail)){record.detail=detail;changed=true;}
    }
    if(changed)localStorage.setItem(pickerApprovalStore,JSON.stringify(records));
  }
  function teacherApprovalTypes(course,name){
    const types=[];
    const candidate=pickerData?.candidates[course.id]?.find(item=>item.name===name);
    if(!regularTeacherStatus(teacherStatus(name)))types.push('排课状态');
    if(!regularTeacherStatus(courseStatus(course,name)))types.push('科目状态');
    if(!types.includes('排课状态')&&candidate?.tier?.approver?.trim())types.push('排课状态');
    const {approval}=teacherLessonQualification(course,name);
    if(approval)types.push(approval);
    return types;
  }
  function pickerApprovalState(course,name,records=pickerApprovals()){
    const types=teacherApprovalTypes(course,name);
    const approvals=types.map(type=>records.find(record=>
      record.orderKey===pickerOrderKey&&record.courseId===course.id&&record.teacher===name&&record.type===type));
    return {
      types,approvals,missing:approvals.includes(undefined),
      rejected:approvals.filter(record=>record?.result==='驳回'),
      passed:approvals.every(record=>record?.result==='通过')
    };
  }
  function requestPickerApproval(course,name,reason=''){
    const records=pickerApprovals();
    const {types,approvals}=pickerApprovalState(course,name,records);
    const tier=pickerData?.candidates[course.id]?.find(item=>item.name===name)?.tier;
    const appliedAt=versionName(new Date());
    const requestId=crypto.randomUUID();
    let updated=false;
    types.forEach((type,index)=>{
      const existing=approvals[index];
      const approver=type==='排课状态'?tier?.approver?.trim()||'':'';
      if(existing&&(!reason||existing.result!=='驳回')){
        if(!existing.detail){existing.detail=pickerApprovalDetail(course,name);updated=true;}
        return;
      }
      if(existing){
        Object.assign(existing,{...pendingApprovalFields(reason,appliedAt),
          source:pickerApprovalSource,detail:pickerApprovalDetail(course,name),approver,requestId});
      }else{
        records.unshift({id:crypto.randomUUID(),requestId,orderKey:pickerOrderKey,courseId:course.id,teacher:name,type,student:flowStudentName,studentNo:studentNumber,
          source:pickerApprovalSource,classType:'1V1',subject:course.name,detail:pickerApprovalDetail(course,name),
          scheduleType:flowSubmission?.type||'此科目新排',applicant:flowOrder?.applicant||'李春玲',appliedAt,
          status:'待审批',result:'—',reviewer:'—',reviewedAt:'—',reason,approver});
      }
      updated=true;
    });
    if(updated)localStorage.setItem(pickerApprovalStore,JSON.stringify(records));
  }
  function selectedTeacherApprovals(){
    return courses.filter(course=>pickerState(course)&&teacherApprovalTypes(course,pickerState(course)).length);
  }
  function consultPlanApprovalIds(selected){
    const records=pickerApprovals();
    return selected.flatMap(course=>pickerApprovalState(course,pickerState(course),records).approvals
      .filter(record=>record?.id).map(record=>record.id));
  }
  function publishConsultDraftApprovals(selected){
    if(!consultPreview)return;
    const approvalIds=consultPlanApprovalIds(selected);
    const fingerprint=JSON.stringify(selected.map(course=>[course.id,pickerState(course)]).concat(approvalIds));
    if(fingerprint===lastConsultDraftApprovals)return;
    lastConsultDraftApprovals=fingerprint;
    notifyConsultParent({type:'consult-draft-approvals',consultId:flowOrder.consultId,approvalIds});
  }

  function rankedPickerCandidates(recommendation){
    return recommendation.groups.flatMap(group=>group.ranked.map(({teacher})=>({name:teacher.name,tier:group.tier})));
  }

  function pickerCourseCandidates(course,recommendation){
    return rankedPickerCandidates(recommendation);
  }

  function pickerCandidates(recommendations){
    return Object.fromEntries(courses.map(course=>[course.id,pickerCourseCandidates(course,recommendations[course.id])]));
  }

  function pickerChoices(course,candidates=pickerData.candidates){
    const specified=specifiedChoices(course.id);
    return specified.length?specified.map(name=>({name})):candidates[course.id];
  }

  function pickerCombinations(candidates){
    const options=courses.map(course=>{
      const names=pickerChoices(course,candidates).map(item=>item.name);
      return (names.length?names:['未选择']).map(name=>[course.id,name]);
    });
    const assignments=new Map();
    function add(pairs){assignments.set(JSON.stringify(pairs),Object.fromEntries(pairs));}
    const exhaustive=options.reduce((total,list)=>total*list.length,1)<=32;
    if(exhaustive){
      let rows=[[]];
      for(const list of options)rows=rows.flatMap(pairs=>list.map(pair=>[...pairs,pair]));
      rows.forEach(add);
    }else{
      const baseline=options.map(list=>list[0]);
      add(baseline);
      options.forEach((list,index)=>list.slice(1).forEach(pair=>{
        const row=[...baseline];
        row[index]=pair;
        add(row);
      }));
      for(let offset=1;offset<Math.max(...options.map(list=>list.length));offset++)
        add(options.map(list=>list[offset%list.length]));
    }
    return [...assignments.values()].map(teachers=>{
      const lessons=lessonChange&&!state.draft?.courseTargetHours
        ? state.changeLessons.filter(row=>teachers[row[2]]!=='未选择')
        : generateStrategyLessons(teachers,{trial:true});
      const scheduledMinutes={};
      for(const lesson of lessons){
        const courseId=lesson[2];
        scheduledMinutes[courseId]=(scheduledMinutes[courseId]||0)+auditLessonMinutes(lesson);
      }
      return {teachers,scheduledMinutes,total:lessons.length};
    }).filter(combo=>combo.total>0).sort((a,b)=>b.total-a.total);
  }
  function pickerCombinationCoverage(combinations,selections){
    const compatible=combinations.filter(({teachers})=>
      selections.every(([courseId,name])=>teachers[courseId]===name));
    const bestByCourse=new Map();
    for(const {teachers,scheduledMinutes} of compatible){
      for(const [courseId,name] of Object.entries(teachers)){
        if(!name||name==='未选择')continue;
        if(!bestByCourse.has(courseId))bestByCourse.set(courseId,new Map());
        const bestByTeacher=bestByCourse.get(courseId);
        const minutes=scheduledMinutes[courseId]??0;
        if(minutes>(bestByTeacher.get(name)??-1))bestByTeacher.set(name,minutes);
      }
    }
    return bestByCourse;
  }
  const meetsPickerCoverage=(course,minutes)=>minutes!==undefined&&minutes>=courseTargetHours(course)*60*0.6;
  const pickerSelections=()=>courses.filter(pickerState).map(course=>[course.id,pickerState(course)]);
  const validPickerCombination=({teachers,scheduledMinutes})=>courses.every(course=>
    teachers[course.id]&&teachers[course.id]!=="未选择"&&meetsPickerCoverage(course,scheduledMinutes[course.id]));
  function pickerChoicesWithCoverage(course,selections,validCombinations){
    const otherSelections=selections.filter(([id])=>id!==course.id);
    const eligible=pickerCombinationCoverage(validCombinations,otherSelections).get(course.id);
    const initial=pickerCombinationCoverage(validCombinations,[]).get(course.id);
    return pickerChoices(course).filter(({name})=>initial?.has(name)||specifiedChoices(course.id).includes(name)||pickerState(course)===name).map(({name})=>{
      const combinationCoverage=eligible?.get(name);
      return {name,coverage:otherSelections.length?combinationCoverage:initial?.get(name),recommended:combinationCoverage!==undefined,
        hideCoverage:otherSelections.length>0&&combinationCoverage===undefined};
    });
  }
  const pickerTotal=course=>lessonChange?state.changeLessons.filter(row=>row[2]===course.id).length:courseLessonTotal(course);
  function pickerCourseLevelTag(course){
    const group=courseClassInfo(course.id).group;
    const fallback=packageAssignment.packageLevel({name:course.package,packageLevel:flowSubmission?.packageLevel||flowOrder?.packageLevel});
    const levels=consultPreview?teacherLevelList(course.teacherLevels):
      renewalPreview&&!course.isHistoricalCourse?teacherLevelList(course.teacherLevels):[group?.level||fallback];
    return (levels||[]).filter(level=>level==='金牌'||level==='明星').map(level=>pickerLevelIcon(level,true)).join('');
  }
  function pickerLevelIcon(level,forCourse=false){
    if(!['金牌','明星'].includes(level)) return '';
    const classes=`badge${level==='明星'?' star':''}`;
    const icon=level==='明星'?'◆':'🏅';
    return forCourse
      ? `<span class="${classes} picker-course-level" role="img" aria-label="${level}课程" title="${level}课程">${icon}</span>`
      : `<button class="${classes}" type="button" data-picker-action="package" data-level="${level}" aria-label="${level}课时包">${icon}</button>`;
  }
  function teacherCourseChips(course,{showHours=true}={}){
    const campus=course.campus&&!['不限','/','--'].includes(course.campus)?course.campus:'';
    const mode=course.mode==='线上/线下'?'OMO':course.mode;
    const modeLabel=['线下','OMO'].includes(mode)&&campus?`${mode} ${campus}`:mode;
    return `<div class="chips"><span class="chip mode">${escapeHtml(modeLabel)}</span>${showHours?`<span class="chip">${auditHourFormat.format(courseTargetHours(course))}课时</span>`: ''}</div>`;
  }
  function pickerCard(course,name,coverage,{recommended=false,hideCoverage=false}={}){
    const status=teacherStatus(name);
    const approval=pickerApprovalState(course,name);
    const subjectNeedsApproval=approval.types.includes('科目状态');
    const {approval:qualificationApproval}=teacherLessonQualification(course,name);
    const selected=pickerState(course)===name;
    const specified=specifiedChoices(course.id).includes(name);
    const recommendationLabel=specified?"学生指定":recommended?"系统推荐":"";
    const level=teacherProfiles[name]?.level;
    const flags=`data-picker-course="${course.id}" data-teacher="${escapeHtml(name)}"`;
    const approvalAction=!approval.types.length?'':approval.passed?'<span class="approval-text">● 排课审批通过</span>':
      approval.rejected.length?`<button class="approval rejected" type="button" data-picker-action="rejected" ${flags}>查看驳回原因</button>`:
      !approval.missing?'<span class="approval-text pending">● 排课审批中…</span>':
      `<button class="approval" type="button" data-picker-action="request" ${flags}>提交排课审批</button>`;
    return `<article class="card" data-teacher-card>
      ${!hideCoverage&&(specified||coverage!==undefined)?`<div class="recommend">${recommendationLabel?`<em>✦</em> ${recommendationLabel}`:''}${coverage===undefined?'':`${recommendationLabel?'，':''}可排：<b>${auditHourFormat.format(coverage/60)}</b>/${auditHourFormat.format(courseTargetHours(course))} 课时`}</div>`:''}
      <button class="corner" type="button" data-select-candidate="${course.id}" ${flags} aria-pressed="${selected}" aria-label="${selected?'取消选择':'选择'}${escapeHtml(name)}">✓</button>
      <div class="card-content"><div class="card-title">${pickerLevelIcon(level)}<button type="button" class="link teacher-name" data-view-teacher-load="${escapeHtml(name)}" title="${escapeHtml(name)}">${escapeHtml(name)}</button></div>
      <div class="card-meta"><span class="org" title="${escapeHtml(teacherDepartmentFor(name))}">${escapeHtml(teacherDepartmentFor(name))}</span><button class="link" type="button" data-picker-action="availability" ${flags}>可排时段 <span class="chevron" aria-hidden="true">›</span></button></div>
      <div class="card-bottom"><div class="statuses"><button type="button" class="tag ${regularTeacherStatus(status)?'status-green':'status-orange'}" data-picker-action="statuses" ${flags} aria-label="老师排课状态：${escapeHtml(status)}">${escapeHtml(status)}</button>${subjectNeedsApproval?`<button type="button" class="tag status-orange" data-picker-action="subject-approval" ${flags}>科目需审批</button>`:''}${qualificationApproval?`<span class="tag status-orange">${qualificationApproval}需审批</span>`:''}</div>${approvalAction}</div></div></article>`;
  }

  function pickerNotice(course,count){
    return `<article class="card empty"><div class="illustration" aria-hidden="true"><i></i></div><div>
      <h3>${count?'当前可用老师较少':'当前暂无可用老师'}</h3><p>可修改时间要求、老师要求后重新推荐</p>
      <div class="empty-actions"><button class="link" type="button" data-picker-action="edit-teacher-requirements" data-picker-course="${course.id}">修改老师要求</button>
        <button class="link" type="button" data-edit-educator-requirements>修改时间要求</button></div></div></article>`;
  }

  function canTransferPickerConsult(){
    return consultPreview && flowOrder.allowConsultTransfer !== false &&
      (salesAdvisorConsult||courses.some(course=>!state.direct[course.id] && pickerData?.candidates[course.id]?.length===0));
  }

  function renderTeachers() {
    hidePickerTip();
    renderTeacherApprovalActions(true);
    $('#modalBackdrop .teacher-picker-flight')?.remove();
    const title=$('#wizardTitle');
    title.textContent=teacherSelectionTitle;
    if(preparedTeacherRecommendations||pickerData?.draft!==state.draft||pickerData?.requirements!==state.teacherRequirements){
      if(!state.coursePlans)generateCoursePlans();
      const recommendations=preparedTeacherRecommendations||Object.fromEntries(courses.map(course=>[course.id,recommendTeachersForCourse(course)]));
      const candidates=pickerCandidates(recommendations);
      const combinations=pickerCombinations(candidates);
      const availability=snapshotRecommendationAvailability(recommendations,candidates);
      pickerData={draft:state.draft,requirements:state.teacherRequirements,recommendations,candidates,combinations,availability};
      preparedTeacherRecommendations=null;
      if(consultPreview&&flowOrder.processAssignedConsult){
        notifyConsultParent({type:'consult-educator-rematched',consultId:flowOrder.consultId,
          recommendation:consultRecommendationSnapshot()});
      }
    }
    const selected=courses.filter(pickerState);
    publishConsultDraftApprovals(selected);
    const selections=pickerSelections();
    const validCombinations=(pickerData.combinations||[]).filter(validPickerCombination);
    const bestByCourse=pickerCombinationCoverage(validCombinations,selections);
    const body=$('#wizardBody');
    const scroll=[body.querySelector('.left')?.scrollTop||0,body.querySelector('.right')?.scrollTop||0];
    body.classList.add('teacher-picker');
    const paneTitle=allTeachersSpecified()?'学生指定':courses.some(course=>specifiedChoices(course.id).length)?'授课老师':'系统推荐结果';
    body.innerHTML=`<div class="work"><section class="pane left" aria-label="${paneTitle}"><div class="aside-heading"><h2 class="aside-title">${paneTitle}</h2></div>
      ${courses.map(course=>{
        const displayedChoices=pickerChoicesWithCoverage(course,selections,validCombinations);
        if(selected.length)displayedChoices.sort((a,b)=>(b.coverage??-1)-(a.coverage??-1));
        const collapsed=pickerClosedCourses.get(course.id)??Boolean(pickerState(course));
        const hasMore=!specifiedChoices(course.id).length&&displayedChoices.length>defaultPickerCandidateCount;
        const expanded=hasMore&&pickerExpandedCandidates.has(course.id);
        const visibleChoices=hasMore&&!expanded?displayedChoices.slice(0,defaultPickerCandidateCount):displayedChoices;
        const moreButton=!collapsed&&hasMore?`<div class="picker-more-actions"><button class="link" type="button" data-picker-action="more" data-picker-course="${course.id}" aria-controls="picker-grid-${course.id}" aria-expanded="${expanded}">${expanded?'收起更多':'查看更多'}</button></div>`:'';
        return `<section class="course" id="picker-course-${course.id}">
          <div class="course-head"><div class="marked">${pickerCourseLevelTag(course)}<h3 class="course-title" title="${escapeHtml(course.name)}">${escapeHtml(course.name)}</h3></div>
          ${teacherCourseChips(course)}
          <div class="course-actions"><button class="link" type="button" data-picker-action="toggle" data-picker-course="${course.id}" aria-controls="picker-grid-${course.id}" aria-expanded="${!collapsed}">${collapsed?'展开教师':'收起教师'} <span class="chevron" aria-hidden="true">${collapsed?'⌄':'⌃'}</span></button></div></div>
          <div class="grid" id="picker-grid-${course.id}" ${collapsed?'hidden':''}>${collapsed?'':visibleChoices.map(({name,coverage,recommended,hideCoverage})=>pickerCard(course,name,coverage,{recommended,hideCoverage})).join('')+(!specifiedChoices(course.id).length&&displayedChoices.length<defaultPickerCandidateCount?pickerNotice(course,displayedChoices.length):'')}</div>${moreButton}</section>`;
      }).join('')}</section>
      <aside class="pane right"><div class="aside-heading"><h2 class="aside-title">已选授课老师</h2><span class="selected-count" role="status">已选择：${selected.length}/${courses.length}门</span></div>
      ${courses.map(course=>{
        const name=pickerState(course);
        const coverage=bestByCourse.get(course.id)?.get(name);
        const recommended=coverage!==undefined;
        return `<section class="chosen" data-picker-chosen-course="${course.id}"><header class="chosen-head"><h3 class="marked">${pickerCourseLevelTag(course)}<span>${escapeHtml(course.name)}</span></h3>${name&&specifiedChoices(course.id).length!==1?`<button class="link" type="button" data-picker-action="show-all" data-picker-course="${course.id}">查看更多教师</button>`:' '}</header>
        ${name?pickerCard(course,name,coverage,{recommended,hideCoverage:!recommended}):`<button class="add" type="button" data-picker-action="jump" data-picker-course="${course.id}" aria-label="为${escapeHtml(course.name)}添加老师">+</button>`}</section>`;
      }).join('')}</aside></div>`;
    body.querySelector('.left').scrollTop=scroll[0];
    body.querySelector('.right').scrollTop=scroll[1];
    const missing=courses.some(course=>!pickerState(course)&&pickerChoicesWithCoverage(course,selections,validCombinations).length);
    const transfer=canTransferHomeroomSchedulingOrder()?'<button type="button" class="btn" data-transfer-scheduling-order>转教务处理</button>':
      canTransferPickerConsult()||canTransferRenewalFromScheduling()
      ?'<button class="btn" data-transfer-consult>转教务处理</button>':'';
    $('#wizardFooter').innerHTML=`${transfer}<button class="btn btn-primary" data-generate ${!selected.length||missing?'disabled':''}>生成排课方案</button>`;
  }

  function refreshTeacherRecommendations(){
    pickerExpandedCandidates.clear();
    const recommendations=Object.fromEntries(courses.map(course=>[course.id,recommendTeachersForCourse(course)]));
    const updatedCandidates=pickerCandidates(recommendations);
    let removedSelections=0;
    for(const course of courses){
      const selected=state.selected[course.id];
      if(selected&&!pickerChoices(course,updatedCandidates).some(teacher=>teacher.name===selected)){
        delete state.selected[course.id];
        pickerClosedCourses.delete(course.id);
        removedSelections++;
      }
    }
    preparedTeacherRecommendations=recommendations;
    renderTeachers();
    return removedSelections;
  }

  function focusPickerCourse(course){
    if(!course)return;
    const heading=$('#picker-course-'+course.id).querySelector('[data-picker-action="toggle"]');
    heading.focus({preventScroll:true});
    heading.closest('.course').scrollIntoView({block:'nearest'});
  }
  function focusNextPickerCourse(){
    const next=courses.find(course=>!pickerState(course));
    if(next){
      renderTeachers();
      focusPickerCourse(next);
      return;
    }
    renderTeachers();
    $('#wizardBody .left').scrollTop=0;
    $('#wizardFooter [data-generate]').focus();
  }

  function animatePickerSelection(source,origin,courseId){
    if(!origin?.width||!origin.height||!source.animate||
      window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 570px)').matches)return;
    const pane=$('#wizardBody .right');
    const card=pane.querySelector(`[data-picker-chosen-course="${CSS.escape(courseId)}"] > [data-teacher-card]`);
    if(!card)return;
    const bounds=pane.getBoundingClientRect();
    const initial=card.getBoundingClientRect();
    if(initial.top<bounds.top)pane.scrollTop+=initial.top-bounds.top;
    else if(initial.bottom>bounds.bottom)pane.scrollTop+=initial.bottom-bounds.bottom;
    const target=card.getBoundingClientRect();
    if(!target.width||target.top>=bounds.bottom||target.bottom<=bounds.top)return;

    const flight=document.createElement('div');
    flight.className='teacher-picker teacher-picker-flight';
    flight.setAttribute('aria-hidden','true');
    flight.inert=true;
    Object.assign(flight.style,{left:origin.left+'px',top:origin.top+'px',width:origin.width+'px',height:origin.height+'px'});
    flight.append(source.cloneNode(true));
    flight.querySelector('.corner').setAttribute('aria-pressed','true');
    $('#modalBackdrop').append(flight);

    const x=target.left-origin.left,y=target.top-origin.top;
    const widthScale=target.width/origin.width,heightScale=target.height/origin.height;
    const timing={duration:390,easing:'cubic-bezier(.25,.72,.3,1)'};
    const motion=flight.animate([
      {transform:'translate(0,0) scale(1)',opacity:1},
      {transform:`translate(${x*.72}px,${y*.72-14}px) scale(${1+(widthScale-1)*.72},${1+(heightScale-1)*.72})`,opacity:1,offset:.7},
      {transform:`translate(${x}px,${y}px) scale(${widthScale},${heightScale})`,opacity:0}
    ],timing);
    card.animate([{opacity:0},{opacity:0,offset:.7},{opacity:1}],timing);
    motion.addEventListener('finish',()=>flight.remove(),{once:true});
  }
  function pickerDialog(title,markup,actions='',variant='',closeLabel=actions?'取消':'关闭'){
    const dialog=$('#teacherPickerDialog');
    dialog.className='picker-dialog '+variant;
    dialog.innerHTML=`<header><strong id="pickerDialogTitle">${title}</strong><button type="button" data-picker-dialog-close aria-label="关闭">×</button></header>
      <div class="picker-dialog-body">${markup}</div><footer>${actions}${closeLabel?'<button type="button" class="btn" data-picker-dialog-close>'+closeLabel+'</button>':''}</footer>`;
    if(!dialog.open)dialog.showModal();
    return dialog;
  }
  function pendingApprovalFields(reason,appliedAt=versionName(new Date())){
    return {status:'待审批',result:'—',reviewer:'—',reviewedAt:'—',rejectReason:'',reason,appliedAt};
  }
  function orderApprovalRecords(){
    if(consultApprovalDetail){
      const ids=new Set(consultApprovalDetail.approvalIds);
      return pickerApprovals().filter(record=>ids.has(record.id));
    }
    const local=pickerApprovals().filter(record=>record.orderKey===pickerOrderKey);
    const references=new Set(local.flatMap(record=>[String(record.id),record.originalApprovalKey]));
    const originals=[flowOrder?.approvalRecords,flowOrder?.approvals].find(Array.isArray)||[];
    return [...local,...originals.flatMap((record,index)=>{
      const originalApprovalKey=String(record.id??`original-${index}`);
      return references.has(originalApprovalKey)?[]:[{...record,originalApprovalKey}];
    })];
  }
  const approvalRecordKey=record=>record.originalApprovalKey??String(record.id);
  const awaitingApproval=record=>['待审批','审批中','待审核','审批进行中'].includes(record.status);
  const isRejectedApproval=record=>!awaitingApproval(record)&&['驳回','审批驳回','已驳回'].some(status=>status===record.result||status===record.status);
  function renderTeacherApprovalActions(visible){
    const refresh=$('#refreshTeacherApprovalStatus');
    const results=$('#viewOrderApprovalResults');
    const selecting=inTeacherSelection();
    const planning=selecting&&teacherPlanningJob?.draft===state.draft;
    refresh.disabled=results.disabled=planning||$('.wizard').dataset.loading==='true';
    if(selecting){
      refresh.hidden=results.hidden=false;
      return;
    }
    const records=visible?orderApprovalRecords():[];
    const rejected=records.some(isRejectedApproval);
    refresh.hidden=!records.length||rejected&&!records.some(awaitingApproval);
    results.hidden=!rejected;
  }
  function approvalCourse(record){
    return courses.find(course=>course.id===record.courseId)||
      courses.find(course=>course.name===(record.subject||record.course));
  }
  function showOrderApprovalResults(){
    hidePickerTip();
    const records=orderApprovalRecords();
    const unified=consultPreview||inTeacherSelection();
    const listed=unified?courses.flatMap(course=>records.filter(record=>approvalCourse(record)?.id===course.id))
      .concat(records.filter(record=>!approvalCourse(record))):records;
    const rows=listed.map(record=>{
      const course=approvalCourse(record);
      const rejected=isRejectedApproval(record);
      const passed=!awaitingApproval(record)&&['通过','审批通过','已通过'].some(status=>status===record.result||status===record.status);
      const status=awaitingApproval(record)?'审批中':rejected||passed?'已审批':record.status||'--';
      const person=record.approver||record.reviewer;
      const name=person&&person!=='—'&&person!=='--'?person:'李春玲';
      const number=record.approverNo||record.reviewerNo||
        (name==='李春玲'?'VA000811':Object.keys(teacherProfiles).find(key=>plainName(key)===name)?.match(/\(([^)]+)\)$/)?.[1]);
      const approver=/[（(][^()（）]+[）)]$/.test(name)?name:name+'（'+(number||'--')+'）';
      const values=[
        course?.name||record.subject||record.course||'--',
        record.teacher||record.teacherName||'--',
        approvalTypeLabel({type:record.type||record.approvalType})||'--',
        ...(unified?[approver]:[]),
        status,
        unified?(rejected?'审批驳回':passed?'审批通过':'审批中'):(rejected?'驳回':passed?'通过':'--'),
        rejected?record.rejectReason||'--':'--'
      ];
      const action=rejected?`<button type="button" class="btn" data-retry-order-approval="${escapeHtml(approvalRecordKey(record))}">重新申请</button>`:'--';
      return `<tr>${values.map(value=>`<td>${escapeHtml(value)}</td>`).join('')}<td>${action}</td></tr>`;
    }).join('');
    const headings=['课程','授课老师','审批类型',...(unified?['审批人']:[]),'审批状态','审批结果','驳回原因','操作'];
    const content=`<div class="order-approval-table"><table aria-label="审批结果"><thead><tr>
      ${headings.map(heading=>`<th scope="col">${heading}</th>`).join('')}</tr></thead>
      <tbody>${rows||`<tr><td colspan="${headings.length}" class="formal-approval-empty">当前暂无审批记录</td></tr>`}</tbody></table></div>`;
    pickerDialog('查看审批结果',content,'','order-approval-dialog');
  }
  function openOrderApprovalRetry(key){
    const record=orderApprovalRecords().find(item=>approvalRecordKey(item)===key);
    if(!record||!isRejectedApproval(record)){showOrderApprovalResults();return;}
    const dialog=pickerDialog('重新申请排课审批',
      '<label for="orderApprovalRetryReason">重新申请原因（必填）</label><textarea id="orderApprovalRetryReason" rows="4" maxlength="500" required placeholder="请输入重新申请原因"></textarea>',
      `<button type="button" class="btn btn-primary" data-submit-order-approval-retry="${escapeHtml(key)}">确认提交</button>`,'order-approval-retry');
    const back=dialog.querySelector('footer [data-picker-dialog-close]');
    back.removeAttribute('data-picker-dialog-close');
    back.setAttribute('data-return-order-approvals','');
    $('#orderApprovalRetryReason').focus();
  }
  function submitOrderApprovalRetry(key){
    const input=$('#orderApprovalRetryReason');
    const reason=input.value.trim();
    if(!reason){
      input.setCustomValidity('请填写重新申请原因');
      input.reportValidity();
      input.setCustomValidity('');
      return;
    }
    const record=orderApprovalRecords().find(item=>approvalRecordKey(item)===key);
    if(!record||!isRejectedApproval(record)){showOrderApprovalResults();return;}
    const records=pickerApprovals();
    const existing=records.find(item=>item.id===record.id&&(consultApprovalDetail||item.orderKey===pickerOrderKey));
    const course=approvalCourse(record);
    const teacher=record.teacher||record.teacherName||(course&&pickerState(course))||'';
    const type=record.type||record.approvalType;
    const retry={...record,...pendingApprovalFields(reason),id:existing?.id||crypto.randomUUID(),
      orderKey:existing?.orderKey||pickerOrderKey,courseId:course?.id||record.courseId,teacher,
      student:record.student||flowStudentName,studentNo:record.studentNo||studentNumber,source:pickerApprovalSource,
      subject:course?.name||record.subject||record.course||'—',
      type:Object.keys(approvalTypeLabels).find(key=>approvalTypeLabels[key]===type)||type,
      classType:record.classType||'1V1',applicant:record.applicant||flowOrder?.applicant||'李春玲',
      scheduleType:record.scheduleType||flowSubmission?.type||'此科目新排'};
    if(!retry.detail&&course&&teacher)retry.detail=pickerApprovalDetail(course,teacher);
    if(existing)Object.assign(existing,retry);
    else records.unshift(retry);
    try{localStorage.setItem(pickerApprovalStore,JSON.stringify(records));}
    catch{notify('重新申请提交失败，请重试');return;}
    if(state.step===3&&!$('#modalBackdrop').hidden)renderTeachers();
    showOrderApprovalResults();
    notify('已重新提交排课审批');
  }
  function hidePickerTip(){
    if(!pickerTipAnchor)return;
    pickerTipAnchor.removeAttribute('aria-describedby');
    pickerTipAnchor=null;
    $('#teacherPickerTip').hidePopover();
  }
  function showPickerTip(button){
    hidePickerTip();
    const tip=$('#teacherPickerTip');
    const {pickerAction:action,pickerCourse,teacher:name,level}=button.dataset;
    const course=courses.find(item=>item.id===pickerCourse);
    tip.dataset.kind=action==='rejected'?'rejected':action==='package'?'package':'status';
    tip.setAttribute('role',action==='rejected'?'group':'tooltip');
    if(action==='package'){
      tip.innerHTML=`<p>选择该老师排课时，需购买</p><b class="picker-package-tip">${level==='明星'?'◆ 明星':'🏅 金牌'}课时包</b>`;
    }else if(action==='statuses'||action==='subject-approval'){
      const status=teacherStatus(name);
      const profile=teacherProfiles[name];
      const rows=[['排课状态',status,!regularTeacherStatus(status)],
        ...[['科目状态',!regularTeacherStatus(courseStatus(course,name))],['试听排课',profile?.trialApproval],['诊断排课',profile?.diagnosisApproval]]
          .filter(([,required])=>required).map(([label])=>[label,'需审批',true])];
      tip.innerHTML=rows.map(([label,value,requiresApproval])=>`<p><i class="status-dot ${requiresApproval?'status-orange':'status-green'}" aria-hidden="true"></i>${label}：${escapeHtml(value)}</p>`).join('');
    }else{
      const rejectionLabels={排课状态:'排课状态审批',科目状态:'科目审批',试听:'试听审批',诊断:'诊断审批'};
      const reasons=pickerApprovalState(course,name).rejected.map(record=>`<div><dt>${escapeHtml(rejectionLabels[record.type]||approvalTypeLabel(record)||record.type)}：</dt><dd>${escapeHtml(record.rejectReason||'暂无驳回说明')}</dd></div>`).join('');
      tip.innerHTML=`<h3>驳回原因</h3><dl class="picker-rejection-reasons">${reasons}</dl><button class="picker-tip-link" type="button" data-picker-action="retry" data-picker-course="${course.id}" data-teacher="${escapeHtml(name)}">重新申请排课 ›</button>`;
    }
    tip.showPopover();
    pickerTipAnchor=button;
    const rect=button.getBoundingClientRect();
    const left=Math.max(8,Math.min(rect.left,innerWidth-tip.offsetWidth-12));
    const below=rect.bottom+tip.offsetHeight+8<innerHeight;
    tip.dataset.placement=below?'below':'above';
    tip.style.setProperty('--picker-tip-arrow',Math.max(12,Math.min(rect.left+rect.width/2-left-5,tip.offsetWidth-22))+'px');
    tip.style.left=left+'px';
    tip.style.top=(below?rect.bottom+8:Math.max(8,rect.top-tip.offsetHeight-8))+'px';
    if(action==='rejected')tip.querySelector('button').focus({preventScroll:true});
    else button.setAttribute('aria-describedby',tip.id);
  }
  function snapshotRecommendationAvailability(recommendations,candidates){
    const capturedAt=new Date().toISOString();
    return Object.fromEntries(courses.map(course=>{
      const id=course.id;
      if(pickerData?.draft===state.draft&&pickerData.recommendations[id]===recommendations[id])
        return [id,pickerData.availability?.[id]];
      const names=new Set(candidates[id].map(({name})=>name));
      for(const name of specifiedChoices(id))names.add(name);
      const previous=recommendations[id].l0Count!==undefined?pickerData?.availability?.[id]:null;
      const teachers=Object.fromEntries([...names].map(name=>[name,previous?.teachers?.[name]??computePickerAvailability(course,name)]));
      const originalTimes=previous?Object.fromEntries([...names]
        .filter(name=>Object.hasOwn(previous.teachers,name))
        .map(name=>[name,previous.capturedAtByTeacher?.[name]??previous.capturedAt])):null;
      return [id,{capturedAt,teachers,...(originalTimes?{capturedAtByTeacher:originalTimes}:{})}];
    }));
  }

  function computePickerAvailability(course,name){
    const weeks=new Map();
    function addDay(date,times){
      const weekday=(date.getUTCDay()+6)%7;
      const monday=date.getTime()-weekday*DAY;
      if(!weeks.has(monday))weeks.set(monday,Array(7).fill(null));
      const week=weeks.get(monday);
      const cell=week[weekday]||{date:isoDate(date),times:new Set()};
      times.forEach(time=>cell.times.add(time));
      week[weekday]=cell;
    }
    if(lessonChange){
      for(const [day,time,courseId] of state.changeLessons){
        if(courseId===course.id)addDay(utcDate(day),teacherAvailable(name,day,time)?[time]:[]);
      }
    }else{
      const duration=Math.round(courseLessonHours(course)*60);
      for(const requirement of effectiveCourseRequirements(course)){
        const start=Math.max(utcDate(orderDates.start).getTime(),utcDate(requirement.start).getTime());
        const orderEnd=state.orderEndRule===endRules[0]?utcDate(orderDates.end).getTime():Infinity;
        const end=Math.min(orderEnd,utcDate(requirement.end||previewEnd(requirement.start)).getTime());
        for(let day=start;day<=end;day+=DAY){
          const date=new Date(day);
          const slots=eligibleSlots(requirement,date,duration,name);
          addDay(date,slots.map(slot=>slotText(slot.from,slot.to)));
        }
      }
    }
    return [...weeks].sort(([a],[b])=>a-b).map(([,week])=>
      week.map(cell=>cell&&{date:cell.date,times:[...cell.times]}));
  }

  function readPickerAvailability(course,name,source=pickerData?.availability){
    const snapshot=source?.[course.id];
    const detail=consultTeacherDetail?.availability;
    const savedWeeks=detail?.weeks??snapshot?.teachers?.[name];
    const format=window.teacherAvailabilityCalendar.formatCapturedAt;
    const capturedAt=[detail?.capturedAt,snapshot?.capturedAtByTeacher?.[name],snapshot?.capturedAt,
      consultTeacherDetail?.generatedAt].find(value=>format(value));
    if(savedWeeks&&capturedAt)return {weeks:savedWeeks,capturedAt};
    const weeks=computePickerAvailability(course,name);
    return {weeks,capturedAt:new Date().toISOString()};
  }
  function pickerAvailability(course,name){
    const snapshot=readPickerAvailability(course,name);
    const {markup,hasAvailable,statisticalTime}=window.teacherAvailabilityCalendar.render(snapshot);
    const profileAction=consultTeacherDetail?'<button type="button" class="btn" data-consult-teacher-profile>教师信息</button>':'';
    const actions=`${profileAction}<button type="button" class="btn btn-primary" data-export-picker-availability ${hasAvailable?'':'disabled'}>导出</button>`;
    const dialog=pickerDialog('可排时段',`${markup}<p class="availability-export-status" role="status" hidden></p>`,actions,'availability-dialog','关闭');
    dialog.querySelector('[data-consult-teacher-profile]')?.addEventListener('click',()=>{
      openTeacherLoad(name);
      dialog.close();
      $('#teacherLoadBackdrop [data-close-teacher-load]').focus();
    });
    dialog.querySelector('[data-export-picker-availability]').addEventListener('click',()=>{
      const status=dialog.querySelector('.availability-export-status');
      status.hidden=true;
      try {
        window.ConsultPreplanPdf.exportAvailability({weekRows:snapshot.weeks,teacher:name,course:course.name,statisticalTime});
      } catch (error) {
        console.error('导出教师可排课时段失败',error);
        status.textContent='导出失败，请重试';
        status.hidden=false;
      }
    });
  }

  function handlePickerAction(button){
    const action=button.dataset.pickerAction;
    const course=courses.find(item=>item.id===button.dataset.pickerCourse);
    const name=button.dataset.teacher;
    if(action==='jump'){focusPickerCourse(course);return;}
    if(action==='more'&&course){
      if(pickerExpandedCandidates.has(course.id))pickerExpandedCandidates.delete(course.id);
      else pickerExpandedCandidates.add(course.id);
      renderTeachers();
      $('#picker-course-'+course.id).querySelector('[data-picker-action="more"]')?.focus();
      return;
    }
    if(action==='show-all'&&course){
      pickerClosedCourses.set(course.id,false);
      pickerExpandedCandidates.add(course.id);
      renderTeachers();
      focusPickerCourse(course);
      return;
    }
    if(action==='toggle'){
      const collapsed=pickerClosedCourses.get(course.id)??Boolean(pickerState(course));
      pickerClosedCourses.set(course.id,!collapsed);
      renderTeachers();
      $('#picker-course-'+course.id).querySelector('[data-picker-action="toggle"]').focus({preventScroll:true});
      return;
    }
    if(action==='package'||action==='statuses'||action==='subject-approval'||action==='rejected'){
      showPickerTip(button);
      return;
    }
    if(action==='availability'){pickerAvailability(course,name);return;}
    if(action==='edit-teacher-requirements'){
      editTeacherRequirements(course.id);
      return;
    }
    const flags=`data-picker-course="${course.id}" data-teacher="${escapeHtml(name)}"`;
    if(action==='retry'){
      hidePickerTip();
      pickerDialog('重新申请排课审批','<label>申请原因（必填） <textarea id="pickerRetryReason" rows="4" maxlength="500" required placeholder="请输入申请原因"></textarea></label>',`<button class="btn btn-primary" type="button" data-picker-action="submit-retry" ${flags}>确认提交</button>`);
      $('#pickerRetryReason').focus();
      return;
    }
    const retry=$('#pickerRetryReason');
    if(action==='submit-retry'&&!retry?.value.trim()){
      retry.setCustomValidity('请填写申请原因');
      retry.reportValidity();
      retry.setCustomValidity('');
      return;
    }
    requestPickerApproval(course,name,retry?.value.trim());
    $('#teacherPickerDialog').close();
    renderTeachers();
    notify('已提交排课审批');
  }

  $('#teacherPickerDialog').addEventListener('keydown',event=>{
    if(event.key==='Escape')event.stopPropagation();
  });
  $('#wizardBody').addEventListener('scroll',hidePickerTip,true);
  const pickerHoverTip='[data-picker-action="package"],[data-picker-action="statuses"],[data-picker-action="subject-approval"]';
  $('#wizardBody').addEventListener('pointerover',event=>{
    const button=event.target.closest(pickerHoverTip);
    if(event.pointerType==='mouse'&&button&&button!==pickerTipAnchor)showPickerTip(button);
  });
  $('#wizardBody').addEventListener('pointerout',event=>{
    if(pickerTipAnchor?.matches(pickerHoverTip)&&pickerTipAnchor.contains(event.target)&&!pickerTipAnchor.contains(event.relatedTarget))hidePickerTip();
  });
  window.addEventListener('storage',event=>{
    if(event.key!==pickerApprovalStore)return;
    if(state.step===3&&$('#wizardBody').classList.contains('teacher-picker')&&!$('#modalBackdrop').hidden)renderTeachers();
    const dialog=$('#teacherPickerDialog');
    if(dialog.open&&dialog.classList.contains('order-approval-dialog'))showOrderApprovalResults();
  });
  function renderTeacherLoad() {
    const overlay=$('#teacherLoadBackdrop');
    const teacherIndex=Math.max(0,[...new Set(courses.flatMap(course=>course.candidates.map(candidate=>candidate.name)))].indexOf(teacherLoadView.name));
    const profile=teacherProfiles[teacherLoadView.name];
    const yearOffset=teacherLoadView.year-2026;
    const values=teacherLoadExample.map(([booked,limit],index)=>{
      const adjusted=Math.max(0,booked+teacherIndex*2.5+yearOffset*(index+3));
      return `${Number.isInteger(adjusted)?adjusted.toFixed(1):adjusted.toString()} / ${limit}`;
    });
    const employeeId=teacherLoadView.name.match(/\(([^)]+)\)$/)?.[1]||'--';
    const subjects=courses.filter(course=>course.candidates.some(candidate=>candidate.name===teacherLoadView.name)||course.history.some(item=>item[0]===teacherLoadView.name)).map(course=>course.name);
    const styleTags=(profile?.styles||[]).map(style=>`<span class="teacher-profile-style">${escapeHtml(style)}</span>`).join('');
    const detailHeaders=['工号','教师级别','教师性别','教师类型','所属校区','所属部门','授课科目','排课状态','授课方式','课时负载','授课风格','备注','排课标签'];
    const detailCells=[
      `<span class="teacher-profile-id">${escapeHtml(employeeId)}</span>`,
      escapeHtml(profile?.level||'--'),
      escapeHtml(profile?.gender?.replace('老师','')||'--'),
      escapeHtml(profile?.position||'--'),
      escapeHtml(profile?.campuses?.join('、')||'--'),
      escapeHtml(teacherDepartmentFor(teacherLoadView.name)),
      `${subjects.length?subjects.map(subject=>`<div>${escapeHtml(subject)}</div>`).join(''):'--'}${subjects.length?`<small>共 ${subjects.length} 门</small>`:''}`,
      escapeHtml(teacherStatus(teacherLoadView.name)),
      escapeHtml(profile?.modes?.filter(mode=>mode==='线上'||mode==='线下').join('/')||'--'),
      escapeHtml(values[9]),
      styleTags||'--',
      '--',
      `<button type="button" class="teacher-profile-tag-link" data-toggle-teacher-tags aria-expanded="${teacherLoadView.showTags}">查看标签</button>`
    ];
    const qualificationTags=profile?[profile.trialApproval?'试听需审批':profile.trial?'可带试听':'不可试听',profile.diagnosisApproval?'诊断需审批':profile.diagnosis?'可带诊断':'不可带诊断',profile.selfOrganized?'可带自组班':'不可带自组班',...profile.studentLevels]:[];
    overlay.innerHTML=`<section class="teacher-load-dialog" role="dialog" aria-modal="true" aria-labelledby="teacherLoadTitle"><header><strong id="teacherLoadTitle">教师信息</strong><button type="button" class="teacher-load-close" data-close-teacher-load aria-label="关闭">×</button></header><div class="teacher-load-body"><div class="teacher-profile-scroll"><table class="teacher-profile-table"><thead><tr>${detailHeaders.map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody><tr>${detailCells.map(value=>`<td>${value}</td>`).join('')}</tr></tbody></table></div>${teacherLoadView.showTags?`<div class="teacher-profile-tags"><strong>排课标签</strong>${qualificationTags.length?qualificationTags.map(tag=>`<span>${escapeHtml(tag)}</span>`).join(''):'暂无标签'}</div>`:''}<div class="teacher-load-year"><button type="button" data-teacher-load-year="-1" aria-label="上一年">◀</button><strong>${teacherLoadView.year}</strong><button type="button" data-teacher-load-year="1" aria-label="下一年">▶</button></div><div class="teacher-load-scroll"><table><thead><tr><th>月份</th>${Array.from({length:12},(_,index)=>`<th>${index+1}月</th>`).join('')}</tr></thead><tbody><tr><th>已排课量/课量上限</th>${values.map(value=>`<td>${value}</td>`).join('')}</tr></tbody></table></div></div><footer><button type="button" class="btn" data-close-teacher-load>关闭</button></footer></section>`;
    overlay.hidden=false;
  }
  function openTeacherLoad(name) {teacherLoadView.name=name;teacherLoadView.year=2026;teacherLoadView.showTags=false;renderTeacherLoad();if(consultTeacherDetail)$('#teacherLoadBackdrop [data-close-teacher-load]').focus();}
  function closeTeacherLoad() {
    const overlay=$('#teacherLoadBackdrop');overlay.hidden=true;overlay.innerHTML='';
    if(consultTeacherDetail) {
      const availability=$('#teacherPickerDialog');
      availability.showModal();
      availability.querySelector('[data-consult-teacher-profile]').focus();
    }
  }
  function validateDraft() {
    const stages=state.draft.global.stages;
    const validLimit=value=>value==='无特殊要求'||Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=10;
    if(!orderDates.start) return '请选择排课单开课日期';
    if(state.orderEndRule===endRules[0]&&(!orderDates.end||orderDates.end<orderDates.start)) return '结课日期不能为空，且不能早于开课日期';
    if(!validScheduleTimezone(state.scheduleTimezone)) return '请选择有效的上课时区（例如 Europe/London）';
    let expectedStart=orderDates.start;
    const expectedEnd=activeOrderEnd();
    for(const [index,stage] of stages.entries()){
      const last=index===stages.length-1;
      if(!stage.start||stage.start!==expectedStart)return '全局策略日期须从开课日开始连续覆盖，日期不可重叠或留空';
      if((!stage.end&&!last)||(stage.end&&stage.end<stage.start))return `全局策略 ${index+1} 的结束日期无效`;
      if(last&&stage.end!==expectedEnd)return expectedEnd?'最后一条全局策略须覆盖到排课单结课日':'排完剩余课时时，最后一条全局策略的结束日期留空';
      if(!validLimit(stage.dayCap))return `全局策略 ${index+1} 的课节上限无效`;
      if(!['随机排课','交叉排课'].includes(stage.method))return `全局策略 ${index+1} 的多课程排课方式无效`;
      if(!last)expectedStart=isoDate(new Date(utcDate(stage.end).getTime()+DAY));
    }
    if(!endRules.includes(state.orderEndRule)) return '结课日期选项无效';
    for(const course of courses) {
      const duration=Number(state.draft.courseLessonHours?.[course.id]);
      if(!Number.isFinite(duration)||duration<=0||Math.abs(duration*4-Math.round(duration*4))>1e-9) return `${course.name}的课节时长必须为大于0的0.25课时倍数`;
      if(!Number.isFinite(course.hours)||course.hours<=0||Math.abs(course.hours*4-Math.round(course.hours*4))>1e-9) return `${course.name}的课程总课时必须为0.25课时的倍数`;
    }
    for(const c of courses) for(let i=0;i<state.draft.courses[c.id].length;i++) {
      const s=state.draft.courses[c.id][i];
      const lastStrategy=i===state.draft.courses[c.id].length-1;
      const effectiveStart=s.start;
      const effectiveEnd=s.end;
      if(!effectiveStart) return `${c.name}策略${i+1}请选择排课开始日期`;
      if((state.editing||!lastStrategy)&&!s.end) return `${c.name}策略${i+1}请选择排课结束日期`;
      if(lastStrategy&&state.orderEndRule===endRules[0]&&s.completion!=='排完剩余课时'&&!s.end) return `${c.name}策略${i+1}请填写排课单日期范围内的结束日期`;
      if(effectiveEnd&&effectiveStart>effectiveEnd) return `${c.name}策略${i+1}的排课结束日期不能早于开始日期`;
      if(i>0&&effectiveStart<=state.draft.courses[c.id][i-1].end) return `${c.name}${requirementsLabel}${i}与${i+1}的日期不能重叠`;
      if(!s.time?.trim()) return `${c.name}${requirementsLabel}${i+1}的上课时段未填写`;
      if(s.completion==='按频次排课') {
        if(!frequencyPeriods[s.frequencyPeriod]) return `${c.name}排课要求${i+1}请选择每周或每两周，并核对课节数`;
        if(!Number.isInteger(s.frequencyMin)||!Number.isInteger(s.frequencyMax)||s.frequencyMin<0||s.frequencyMax<1||s.frequencyMax<s.frequencyMin) return `${c.name}排课要求${i+1}的频次范围无效`;
      } else if(s.completion==='按课节数排课') {
        const lessonLimit=coverageReduced(c)?Math.ceil(state.draft.studentCoverageOriginalHours[c.id]/courseLessonHours(c)-1e-9):courseLessonTotal(c);
        if(!/^\d+$/.test(String(s.lessonCount))||!Number.isSafeInteger(Number(s.lessonCount))||Number(s.lessonCount)<1||Number(s.lessonCount)>lessonLimit) return `${c.name}排课要求${i+1}的课节数应为1至${lessonLimit}的整数`;
      } else if(s.completion!=='排完剩余课时') return `${c.name}排课要求${i+1}的排课类型无效`;
      const weekCap=s.weekCap||'无特殊要求';
      if(hasCourseWeekCap(s)&&weekCap!=='无特殊要求'&&(!Number.isInteger(Number(weekCap))||Number(weekCap)<1||Number(weekCap)>10)) return `${c.name}排课要求${i+1}的每周排课上限无效`;
      const dayBounds=courseDayCapBounds(s);
      if(!dayBounds||!Number.isInteger(Number(s.dayCap))||Number(s.dayCap)<dayBounds.min||Number(s.dayCap)>dayBounds.max) return `${c.name}排课要求${i+1}的每日排课上限无效`;
      if(s.rangeMode==='specified'&&!timeRulesOf(s).some(specifiedRegular)) return `${c.name}策略${i+1}请至少添加一个可排范围`;
      if(timeRulesOf(s).some(rule=>!unrestrictedRegular(rule)&&(!rule.weekdays.length||rule.weekdays.some(day=>!weekdayLabels.includes(day))||(rule.allDay&&rule.type==='固定')||(!rule.allDay&&!validStrategyClockRange(rule.start,rule.end))))) return `${c.name}策略${i+1}的星期或时段无效，请填写有效的 HH:mm 时间`;
      const onlyRules=timeRulesOf(s).filter(specifiedRegular);
      if(onlyRules.length) for(const rule of timeRulesOf(s).filter(item=>item.type==='固定'||item.type==='优先')) {
        if(!rule.weekdays.every(day=>onlyRules.some(allowed=>allowed.weekdays.includes(day)&&(allowed.allDay||!rule.allDay&&minutes(allowed.start)<=minutes(rule.start)&&minutes(rule.end)<=minutes(allowed.end))))) return `${c.name}策略${i+1}的${rule.type}时段不在指定的可排范围内，请调整冲突要求`;
      }
      for(const rule of s.unavailableTimeRules||[]) {
        if(Boolean(rule.dateFrom)!==Boolean(rule.dateTo)) return `${c.name}策略${i+1}的不可排日期范围须同时填写开始和结束日期，或均留空`;
        if(rule.dateFrom&&(rule.dateFrom>rule.dateTo||rule.dateFrom<effectiveStart||(effectiveEnd&&rule.dateTo>effectiveEnd))) return `${c.name}策略${i+1}的不可排日期须在本策略日期范围内`;
        if(!Array.isArray(rule.weekdays)||rule.weekdays.some(day=>!weekdayLabels.includes(day))) return `${c.name}策略${i+1}的不可排星期无效`;
        if(typeof rule.allDay!=='boolean') return `${c.name}策略${i+1}的不可排时段类型无效`;
        if(!rule.allDay&&!validStrategyClockRange(rule.startTime,rule.endTime)) return `${c.name}策略${i+1}的不可排时段无效，请填写有效的 HH:mm 时间`;
      }

    }
    return '';
  }
  function generateCoursePlans() {
    const plans=Object.fromEntries(courses.map(course=>[course.id,strategyPlan(course)]));
    state.coursePlans=plans;
    return '';
  }
  function selectedTeacher(course) { return state.direct[course.id]||state.selected[course.id]||'未选择'; }
  function lessonTeacher(lesson,course) { return lesson[4]||selectedTeacher(course); }
  function initialConsultStrategy() {
    if(submittedStrategy?.courses)return loadSubmittedStrategy();
    let draft=initialDraft();
    try {draft=strategyFromEducatorRequirements(orderText,'',orderDates.start,activeOrderEnd());}
    catch { /* 普通描述沿用咨单原型的默认匹配策略。 */ }
    const precise=flowSubmission.preciseTime;
    const times=[...(precise?.slots||[]).map(slot=>slot.split('-')),...(precise?.custom||[])];
    const weekdays=precise?.weekdays?.length
      ?precise.weekdays.map(day=>weekdayLabels[(day+6)%7]).filter(Boolean)
      :weekdayLabels;
    for(const course of courses) {
      draft.courseLessonHours[course.id]=Math.min(2,course.hours);
      if(!times.length)continue;
      const segment=draft.courses[course.id][0];
      segment.rangeMode='specified';
      segment.timeRules=times.map(([start,end])=>({type:'常规',range:'specified',weekdays,allDay:false,start,end}));
      segment.time=formatTimeRequirement(segment);
    }
    return draft;
  }
  function generateStrategyLessons(teacherAssignments,{studentOnly=false,trial=false}={}) {
    if(!teacherAssignments)generateCoursePlans();
    const plans=teacherAssignments||studentOnly?structuredClone(state.coursePlans):state.coursePlans;
    const lockedSlots=selectedLockedSlots();
    const candidates=courses.flatMap(course=>{
      const requirements=effectiveCourseRequirements(course);
      const duration=Math.round(courseLessonHours(course)*60);
      const teacher=studentOnly?'':teacherAssignments?.[course.id]||selectedTeacher(course);
      if(teacher==='未选择'||duration<=0)return [];
      const remainder=consultPreview&&!state.draft?.courseTargetHours?Math.round(courseTargetHours(course)*60)%duration:0;
      return plans[course.id].rows.flatMap(period=>{
        const slots=[];
        const requirement=requirements[period.index];
        const rollingEnd=period.end||previewEnd(period.start);
        const start=orderDates.start&&orderDates.start>period.start?orderDates.start:period.start;
        const finish=state.orderEndRule===endRules[0]&&orderDates.end&&orderDates.end<rollingEnd?orderDates.end:rollingEnd;
        const end=utcDate(finish).getTime();
        for(let time=utcDate(start).getTime();time<=end;time+=DAY){
          const date=new Date(time);
          if(period.max>0) {
            slots.push(...eligibleSlots(requirement,date,duration,teacher));
            if(remainder)slots.push(...eligibleSlots(requirement,date,remainder,teacher));
          }
        }
        const reserved=lockedSlots.filter(lock=>lock.courseId===course.id&&lock.date>=start&&lock.date<=finish)
          .flatMap(lock=>{
            const [from,to]=lock.time.split('-').map(minutes);
            return isBlockedSlot(lock.date,from,to,requirement)?[]:[{day:lock.date,from,to,priority:-1}];
          });
        if(reserved.length)period.max=Math.min(period.requiredMax,period.max+reserved.length);
        slots.push(...reserved);
        return slots.map(slot=>({...slot,course,period,requirement,teacher:plainName(teacher)}));
      });
    });
    const targetMinutes=new Map(courses.map(course=>[course.id,Math.round(courseTargetHours(course)*60)]));
    const log=window.schedulingCpSatLog;
    const trace=log?{rounds:[]}:undefined;
    const saveRun=(slots,usedFallback,error)=>{
      if(!log)return;
      const courseNames=new Map(courses.map(course=>[course.id,course.courseName||course.name]));
      const describe=slot=>({courseId:slot.course.id,date:slot.day,time:slotText(slot.from,slot.to),teacher:slot.teacher||null,priority:slot.priority});
      const scheduledMinutes=new Map();
      for(const slot of slots){
        const id=slot.course.id;
        scheduledMinutes.set(id,(scheduledMinutes.get(id)||0)+slot.to-slot.from);
      }
      log.write({
        time:new Date().toISOString(),
        order:{id:flowOrder.orderNumber||flowOrder.orderNo||flowOrder.id,name:flowOrderTitle,
          type:isChangeFormalOrder?'变更排课':consultPreview?'售前咨单':renewalPreview?'续排':'新增排课'},
        scene:studentOnly?'学生可排检测':trial?'教师组合试排':'排课方案生成',
        input:{
          dateRange:{...orderDates,endMode:activeOrderEnd()?'SPECIFIED_DATE':'FINISH_ALL'},
          courses:courses.map(course=>({id:course.id,name:courseNames.get(course.id),
            targetMinutes:targetMinutes.get(course.id),lessonMinutes:Math.round(courseLessonHours(course)*60),
            teacher:studentOnly?null:teacherAssignments?.[course.id]||selectedTeacher(course)})),
          globalStrategy:state.draft?.global,courseStrategies:state.draft?.courses,
          model:trace.model??{candidateCount:candidates.length,candidates:candidates.map(describe)}
        },
        output:{
          status:error?'ERROR':trace.status||'UNAVAILABLE',usedFallback,rounds:trace.rounds,
          ...(error?{message:error.message}:{}),
          lessons:slots.map(describe),
          coverage:[...targetMinutes].map(([id,target])=>{
            const scheduled=scheduledMinutes.get(id)||0;
            return {courseId:id,scheduledMinutes:scheduled,targetMinutes:target,missingMinutes:Math.max(0,target-scheduled),
              coverage:target?scheduled/target:null};
          })
        }
      });
    };
    let solved;
    try{
      solved=window.schedulingCpSat?.solve(candidates,schedulingLimits,course=>targetMinutes.get(course),{
        trial,trace,
        allowRemainder:consultPreview&&!state.draft?.courseTargetHours,
        crossOn:day=>globalPolicyFor(day)?.method==='交叉排课'
      });
    }catch(error){
      saveRun([],false,error);
      throw error;
    }
    if(solved){
      saveRun(solved,false);
      return solved.map(slot=>[slot.day,slotText(slot.from,slot.to),slot.course.id]);
    }
    const remainingChoices=new Map();
    for(const slot of candidates)remainingChoices.set(slot.period,(remainingChoices.get(slot.period)||0)+1);
    const chronological=(a,b)=>a.day.localeCompare(b.day)||a.from-b.from;
    const fixedFirst=(a,b)=>Number(a.priority>=0)-Number(b.priority>=0)||Number(a.priority>0)-Number(b.priority>0);
    const distinct=[
      (a,b)=>a.priority-b.priority||chronological(a,b),
      (a,b)=>fixedFirst(a,b)||remainingChoices.get(a.period)-remainingChoices.get(b.period)||a.priority-b.priority||chronological(a,b),
      (a,b)=>fixedFirst(a,b)||chronological(a,b)||a.priority-b.priority
    ];
    const periodMinimums=courses.flatMap(course=>plans[course.id].rows);
    let best;
    for(const compare of distinct){
      const ordered=[...candidates].sort(compare);
      const result=placeStrategyLessons(ordered,periodMinimums);
      if(!best){best=result;continue;}
      const different=result.score.findIndex((value,index)=>value!==best.score[index]);
      if(different!==-1&&result.score[different]>best.score[different])best=result;
    }
    const fallback=best.lessons.sort(chronological);
    saveRun(fallback,true);
    return fallback.map(slot=>[slot.day,slotText(slot.from,slot.to),slot.course.id]);
  }

  function schedulingLimits({day,course,period,requirement}) {
    const global=globalPolicyFor(day);
    if(!global)return null;
    const [weekStart]=periodBounds(utcDate(day),'week',requirement.start);
    const week=isoDate(weekStart);
    return [
      [period,period.max],
      [course.id+':total',state.draft.courseLessonCaps?.[course.id]??Infinity],
      [course.id+':day:'+day,Number(requirement.dayCap)||1],
      [course.id+':week:'+week,courseWeekLimit(requirement)],
      ['day:'+day,globalCap(global,'dayCap')]
    ];
  }

  function placeStrategyLessons(candidates,periodMinimums) {
    const lessons=[];
    const occupied=new Map();
    const counts=new Map();
    const multipleCourses=new Set(candidates.map(slot=>slot.course.id)).size>1;
    const chronological=(a,b)=>a.day.localeCompare(b.day)||a.from-b.from;
    for(const slot of candidates){
      const {day,from,to,course}=slot;
      const global=globalPolicyFor(day);
      const limits=schedulingLimits(slot);
      if(!limits)continue;
      const scheduledMinutes=counts.get(course.id)||0;
      const courseMinutes=scheduledMinutes+to-from;
      if(courseMinutes>courseTargetHours(course)*60||limits.some(([key,max])=>(counts.get(key)||0)>=max))continue;
      if(consultPreview&&to-from!==Math.min(Math.round(courseLessonHours(course)*60),Math.round(courseTargetHours(course)*60)-scheduledMinutes))continue;
      const times=occupied.get(day)||[];
      if(times.some(slot=>from<slot.to&&to>slot.from))continue;
      let index=lessons.findIndex(lesson=>chronological(slot,lesson)<0);
      if(index<0)index=lessons.length;
      if(multipleCourses&&[lessons[index-1],lessons[index]].some(lesson=>lesson?.course.id===course.id&&
        (global.method==='交叉排课'||globalPolicyFor(lesson.day)?.method==='交叉排课')))continue;
      occupied.set(day,[...times,{from,to}]);
      counts.set(course.id,courseMinutes);
      for(const [key] of limits)counts.set(key,(counts.get(key)||0)+1);
      lessons.splice(index,0,slot);
    }
    const metMinimums=periodMinimums.reduce((sum,row)=>sum+Math.min(row.min||0,counts.get(row)||0),0);
    const alternations=lessons.filter((slot,index)=>index&&slot.course.id!==lessons[index-1].course.id&&
      [slot,lessons[index-1]].some(lesson=>globalPolicyFor(lesson.day)?.method==='交叉排课')).length;
    return {lessons,score:[lessons.filter(slot=>slot.priority<0).length,lessons.length,lessons.filter(slot=>slot.priority===0).length,metMinimums,alternations,lessons.filter(slot=>slot.priority===1).length]};
  }

  function submitScheduleGeneration(confirmPartial=false){
    if($('.wizard').dataset.loading==='true')return;
    if(checkProcessingStudentCoverage(()=>submitScheduleGeneration(confirmPartial)))return;
    const missing=courses.filter(course=>!pickerState(course));
    const selections=pickerSelections();
    const validCombinations=(pickerData?.combinations||[]).filter(validPickerCombination);
    if(missing.some(course=>pickerChoicesWithCoverage(course,selections,validCombinations).length)||missing.length===courses.length)return;
    const pending=renewalPreview?[]:selectedTeacherApprovals().filter(course=>!pickerApprovalState(course,pickerState(course)).passed);
    if(pending.some(course=>pickerApprovalState(course,pickerState(course)).rejected.length)){
      pickerDialog('排课审批','<p>已选授课老师排课审批被驳回，请选择其他老师生成预排方案</p>',
        '<button type="button" class="btn btn-primary" data-picker-dialog-close>确认</button>','','');
      return;
    }
    if(pending.length&&consultPreview){
      pending.forEach(course=>requestPickerApproval(course,pickerState(course)));
      if(inTeacherSelection())renderTeachers();
      else {
        renderTeacherApprovalActions(true);
        publishConsultDraftApprovals(courses.filter(pickerState));
      }
      if(sharedConsultApprovalFlow){
        pickerDialog('排课审批','<p>已选授课老师排课审批中，审批通过后可查看预排方案。</p>',
          '<button type="button" class="btn btn-primary" data-confirm-consult-approval-wait>确认</button>','','');
      }else{
        pickerDialog('排课审批','<p>已选授课老师排课审批中，审批通过后可生成排课方案。</p>',
          '<button type="button" class="btn btn-primary" data-picker-dialog-close>确认</button>','','');
      }
      return;
    }
    if(missing.length&&!confirmPartial){
      pickerDialog('生成排课方案','<p>仅生成已选授课老师的排课方案</p>','<button type="button" class="btn btn-primary" data-confirm-picker-partial>确认生成</button>');
      return;
    }
    $('#teacherPickerDialog').close();
    if(consultPreview&&!educatorConsultScheduling){
      setLoading('正在生成排课方案','根据已选老师、学生可排时段和匹配策略生成预排课表…',()=>sendConsultPlan(generateStrategyLessons()));
      return;
    }
    generateSchedule();
  }
  function homeroomOwnOrderAnalysis(){
    return homeroomScheduleView&&(renewalPreview||homeroomNewOrder&&packageAssignment.schedulingHandler(flowOrder)==='self');
  }
  function canStartManualAnalysis(){
    if(state.step!==1||!courses.length||analysisReviewPreview)return false;
    if(educatorConsultScheduling||educatorOrderAnalysis&&canScheduleOrder())return true;
    if(smartTimeChange)return true;
    return smartReplan||homeroomOwnOrderAnalysis();
  }
  function homeroomAnalysisWithExpansion(){
    return (smartReplan||homeroomOwnOrderAnalysis())&&courses.some(course=>!course.isHistoricalCourse);
  }
  function homeroomAnalysisLimitReached(){
    return state.step===1&&homeroomAnalysisWithExpansion()&&homeroomAnalysisFailures>=3;
  }
  function canTransferRenewalFromScheduling(){
    return renewalPreview&&homeroomScheduleView&&!renewalHasGeneratedPlan&&flowOrder.allowRenewalTransfer!==false&&
      (inTeacherSelection()||homeroomAnalysisLimitReached());
  }
  const coverageHours=(scheduled,required)=>`${auditHourFormat.format(scheduled/60)}课时/${auditHourFormat.format(required/60)}课时`;
  const coverageSupplement='<button type="button" class="btn" data-supplement-coverage>补充排课要求</button>';
  function scheduleCoverage(lessons){
    const rows=courses.map(course=>({
      course,
      required:Math.round(courseTargetHours(course)*60),
      scheduled:lessons.reduce((sum,lesson)=>sum+(lesson[2]===course.id?auditLessonMinutes(lesson):0),0)
    }));
    const total=rows.reduce((sum,row)=>({
      scheduled:sum.scheduled+Math.min(row.scheduled,row.required),required:sum.required+row.required
    }),{scheduled:0,required:0});
    return {rows,...total};
  }
  function coverageWarningBody(summary,scheduled,required,details,confirmation){
    return `<p>${summary}<strong>${coverageHours(scheduled,required)}</strong>，其中：</p>
      <ul>${details}</ul><p class="coverage-warning-confirmation">${confirmation}</p>`;
  }
  let continueAfterStudentCoverage;
  const checkedStudentDrafts=new WeakSet();
  const coverageReduced=course=>Boolean(state.draft?.studentCoverageOriginalHours?.[course.id]);
  function checkProcessingStudentCoverage(onConfirm){
    if(!state.draft||!courses.length||manualScheduleChange||checkedStudentDrafts.has(state.draft))return false;
    let lessons;
    try {
      lessons=generateStrategyLessons(undefined,{studentOnly:true});
    } catch(error) {
      notify('学生排课检测失败，请重试。'+error.message);
      return true;
    }
    if(warnAboutStudentCoverage(lessons,onConfirm))return true;
    checkedStudentDrafts.add(state.draft);
    return false;
  }
  function warnAboutStudentCoverage(lessons,onConfirm){
    const {rows,scheduled,required}=scheduleCoverage(lessons);
    const status=window.studentCoverageStatus(rows);
    if(status==='pass')return false;
    const mustSupplement=status==='blocked';
    const draft=state.draft;
    continueAfterStudentCoverage=mustSupplement?null:()=>{
      if(state.draft!==draft)return;
      draft.courseTargetHours||={};
      draft.studentCoverageOriginalHours||={};
      for(const row of rows){
        if(row.scheduled>=row.required)continue;
        draft.studentCoverageOriginalHours[row.course.id]??=row.required/60;
        draft.courseTargetHours[row.course.id]=row.scheduled/60;
      }
      checkedStudentDrafts.add(draft);
      preparedTeacherRecommendations=null;
      state.recommended=false;
      generateCoursePlans();
      saveMatchingReview();
      onConfirm();
    };
    const details=rows.map(({course,scheduled,required})=>
      `<li>${escapeHtml(course.name)}的覆盖度为${coverageHours(Math.min(scheduled,required),required)}</li>`).join('');
    pickerDialog('学生覆盖度预警',
      coverageWarningBody('学生组合覆盖度为',scheduled,required,details,mustSupplement?'有科目的可排课时为 0，请补充排课要求。':'确认后将按各科可排课时继续排课和校验。'),
      coverageSupplement+(mustSupplement?'':'<button type="button" class="btn btn-primary" data-confirm-student-coverage>确认继续排课</button>'),
      'teacher-coverage-dialog student-coverage-dialog','');
    return true;
  }
  function warnAboutSpecifiedCoverage(lessons,acceptedPlan) {
    const {rows,scheduled,required}=scheduleCoverage(lessons);
    if(scheduled>=required)return false;
    const planKey=JSON.stringify(lessons);
    if(planKey===acceptedPlan)return false;
    const replan=smartReplan||flowOrder.change?.types?.includes('取消重排');
    const mustSupplement=rows.some(row=>row.required>0&&row.scheduled===0);
    const confirmation=mustSupplement?'有科目在当前要求下无法生成任何课节，请补充排课要求。':
      replan?'取消重排后会释放原课节时段，并生成新的课节，请确认是否取消重排':'请确认是否按当前覆盖度生成排课？';
    const details=rows.map(({course,scheduled,required})=>
      `<li>${escapeHtml(plainName(selectedTeacher(course)))}（${escapeHtml(course.name)}）的覆盖度为${coverageHours(Math.min(scheduled,required),required)}</li>`).join('');
    const dialog=pickerDialog('老师覆盖度预警',
      coverageWarningBody('指定老师的组合覆盖度为',scheduled,required,details,confirmation),
      coverageSupplement+(mustSupplement?'':'<button type="button" class="btn btn-primary" data-confirm-coverage>确认生成排课</button>'),
      'teacher-coverage-dialog','');
    dialog.dataset.coveragePlan=planKey;
    return true;
  }
  function generateSchedule(acceptedPlan) {
    if(checkProcessingStudentCoverage(()=>generateSchedule(acceptedPlan)))return;
    if(!courses.every(course=>!pickerState(course)||canSelectTeacher(course,pickerState(course))))return;
    const checkSpecifiedCoverage=!isPresetClassOrder()&&(canGenerateWithSpecifiedTeachers()||smartReplan)&&
      courses.every(course=>specifiedChoices(course.id).length===1&&specifiedChoices(course.id)[0]===selectedTeacher(course));
    const description=lessonChange?'按已确认的变更要求生成课节…':`根据已选老师、学生可排时段和${strategyLabel}生成课节…`;
    setLoading('正在生成排课方案',description,()=>{
      if(smartScheduleChange&&(singleTimeChange||!checkSpecifiedCoverage)){generateSmartChange();return;}
      activeSlotLocks=window.studentSlotLocks.active();
      const lockError=validateLockedSlots();
      if(lockError){openWizard(1);notify(lockError);return;}
      let planned=null;
      if(smartScheduleChange){
        const teachers=Object.fromEntries(courses.map(course=>[course.id,selectedTeacher(course)]));
        const result=calculateChangeLessons(teachers);
        if(result.questions){showHomeroomAnalysisError({...result,strategyValidation:Boolean(state.draft?.courseTargetHours)});return;}
        const conflicts=smartChangeConflicts(result.lessons);
        planned=result.lessons.filter(([date,time])=>!conflicts.some(row=>row.date===date&&row.time===time));
      }else if(lessonChange){
        if(checkSpecifiedCoverage)planned=copyData(state.changeLessons.filter(row=>state.direct[row[2]]||state.selected[row[2]]));
      }else if(checkSpecifiedCoverage||lockedSlotModes.size)planned=generateStrategyLessons();
      if(planned&&selectedLockedSlots().some(lock=>!planned.some(row=>row[0]===lock.date&&row[1]===lock.time&&row[2]===lock.courseId))){
        openWizard(1);
        notify('部分锁定时段无法纳入本次排课，请调整所选时段或改用新的排课要求。');
        return;
      }
      const associated=selectedLockedSlots();
      if(checkSpecifiedCoverage&&warnAboutSpecifiedCoverage(planned,acceptedPlan))return;
      if(!consultPreview&&!renewalPreview&&(!lessonChange||lessonChange.type==='teacher'))
        selectedTeacherApprovals().forEach(course=>requestPickerApproval(course,pickerState(course)));
      if(homeroomNewOrder&&associated.length){
        if(!window.studentSlotLocks.consume(studentNumber,associated.map(lock=>lock.id))){
          openWizard(1);notify('部分保留时段已失效，请重新选择。');return;
        }
        for(const {courseId} of associated)clearHeldSlotAssociation(courseId);
        activeSlotLocks=window.studentSlotLocks.active();
      }
      if(smartScheduleChange)state.changeLessons=planned;
      renderResult(false,false,planned);
      if(scheduleResultTotals().pendingCourses>0)openFormalDialog('audit');
      if(renewalPreview)saveRenewalOperationPlan();
      else if(homeroomSupplement&&!smartScheduleChange)notifyHomeroomSupplement('homeroom-supplement-ready',{
        start:orderDates.start,
        end:state.orderEndRule===endRules[0]?orderDates.end:'',
        endMode:state.orderEndRule===endRules[0]?'SPECIFIED_DATE':'FINISH_ALL',
        timezone:state.scheduleTimezone,text:state.supplement.trim(),files:[...state.files],
        specifiedTeachers:{...state.direct},multiSpecifiedTeachers:{...state.multiSpecified},selectedTeachers:{...state.selected},
        lockedSlots:associated
      });
    });
  }
  function earlyLateConflicts(date,time,teacher,rules,bookings){
    const code=String(teacher??'').match(/[（(]([^）)]+)[）)]/)?.[1]?.trim();
    const rule=code&&rules.get(code+'|'+date);
    if(!rule)return [];
    const periods=[
      {slot:earlySlot,opposite:eveningSlot,excludedBy:'evening',label:'早课'},
      {slot:eveningSlot,opposite:earlySlot,excludedBy:'morning',label:'晚课'}
    ];
    return periods.filter(({slot,opposite,excludedBy})=>
      changeSlotsConflict(date,time,{date,time:slot})&&(rule===excludedBy||
        rule==='either'&&bookings.some(booking=>window.studentSlotLocks.sameTeacher(teacher,booking.teacher)&&
          changeSlotsConflict(date,opposite,booking)))).map(period=>period.label);
  }
  function smartChangeConflicts(lessons){
    const locks=window.studentSlotLocks.active();
    const earlyLateRules=window.teacherAvailabilityCalendar.readEarlyLateRules();
    const bookings=earlyLateRules.size?[...(lessonChange?.busy||[]),...lessons.map(lesson=>({
      date:lesson[0],time:lesson[1],teacher:lessonTeacher(lesson,courses.find(course=>course.id===lesson[2]))
    }))]:[];
    const rows=lessons.flatMap((lesson,index)=>{
      const [date,time,id]=lesson;
      const course=courses.find(item=>item.id===id);
      const teacher=lessonTeacher(lesson,course);
      const group=lessonChange?.groups[courses.indexOf(course)];
      const details=new Map();
      const add=(kind,owner,detail,source={})=>details.set(JSON.stringify([kind,owner,detail]),
        {date,time,kind,owner,detail,operator:source.operator,operatedAt:source.operatedAt});
      for(const booking of lessonChange?.busy||[]){
        if((singleTimeChange&&booking.expiresAt)||!changeSlotsConflict(date,time,booking))continue;
        if(booking.student)add('学生时间',flowStudentName,booking.course||'学生已有课节',booking);
        if(sameChangeTeacher(booking.teacher,teacher))add('老师课次',plainName(teacher),booking.course||'授课老师已有安排',booking);
        if(group?.requestedRoom&&booking.room===group.requestedRoom&&booking.campus===group.campus)
          add('教室占用',booking.room,booking.course||'教室已占用',booking);
      }
      for(const lock of locks){
        if(!otherStudentHasLock(lock,teacher,date)||!changeSlotsConflict(date,time,lock))continue;
        add('保留时段冲突',plainName(teacher),`${lock.date} ${lock.time}为${lock.studentName||lock.student}的保留时段`,lock);
      }
      for(const period of earlyLateConflicts(date,time,teacher,earlyLateRules,bookings)){
        add('早晚课冲突',plainName(teacher),date+' '+period+'不可排');
      }
      if(lessonChange&&(!manualScheduleChange||singleTimeChange)&&!teacherAvailable(teacher,date,time))
        add('老师课次',plainName(teacher),'授课老师该时段不可排');
      if(singleTimeChange){
        const [from,to]=time.split('-').map(minutes);
        if(!studentSlots(date).some(slot=>{
          const [start,end]=slot.split('-').map(minutes);
          return from>=start&&to<=end;
        }))add('学生时间',flowStudentName,'该时段超出学生可排时间');
      }
      if(lessons.some(([day,slot],other)=>other!==index&&changeSlotsConflict(date,time,{date:day,time:slot})))
        add('学生时间',flowStudentName,'预排课节时间重叠');
      return [...details.values()];
    });
    if(!rows.length&&replanConflictMessage)rows.push({date:'--',time:'--',kind:'排课冲突',owner:'--',detail:replanConflictMessage});
    return rows.sort((a,b)=>(conflictDescending?-1:1)*(a.date.localeCompare(b.date)||a.time.localeCompare(b.time)));
  }
  function reviewTimeChange(payload,canConfirm,message=''){
    pendingTimeChange=payload;
    canConfirmTimeChange=canConfirm;
    replanConflictMessage=message;
    conflictKind='';
    conflictPage=1;
    openFormalDialog('smartChangeConflicts');
  }
  function submitHomeroomChange(payload){
    if(singleTimeChange){
      replanConflictMessage='';
      if(!payload.lessons.length){notify('请先安排变更后的课节。');return;}
      const conflicts=smartChangeConflicts(payload.lessons);
      if(conflicts.length){
        reviewTimeChange(payload,conflicts.every(row=>!['教室占用','保留时段冲突'].includes(row.kind)));
        return;
      }
    }
    notifyHomeroomSupplement('homeroom-change-submit',payload);
  }
  function openManualChangeOutcome(){
    state.draft=initialDraft();
    state.direct=Object.fromEntries(courses.map((course,index)=>[course.id,lessonChange.groups[index].teacher]));
    const lessons=lessonChange.groups.flatMap((group,index)=>group.slots.map(([date,time])=>[date,time,courses[index].id]));
    if(batchManualTimeChange)state.changeLessons=copyData(lessons);
    if(lessonChange.manualOutcome==='published')completedSmartChange=true;
    if(lessonChange.manualOutcome==='conflict')replanConflictMessage=lessonChange.manualConflict;
    renderResult(false,false,lessonChange.confirmedLessons??lessons,'人工排课');
    if(batchManualTimeChange||completedSmartChange||singleTimeChange)return;
    if(lessonChange.manualOutcome==='conflict'){openFormalDialog('smartChangeConflicts');return;}
    if(smartChangeConflicts(lessons).length){openFormalDialog('smartChangeConflicts');return;}
    notifyHomeroomSupplement('homeroom-change-submit',{lessons,teachers:state.direct,automatic:true});
  }
  function generateSmartChange(){
    const teachers=Object.fromEntries(courses.map(course=>[course.id,selectedTeacher(course)]));
    const result=calculateChangeLessons(teachers);
    if(result.questions){showHomeroomAnalysisError({...result,strategyValidation:Boolean(state.draft?.courseTargetHours)});return;}
    if(singleTimeChange&&!result.lessons.length){
      showHomeroomAnalysisError({questions:['当前时段无法安排课节，请修改日期或时段，也可进入人工排课选择课节。']});
      return;
    }
    replanConflictMessage='';
    state.changeLessons=result.lessons;
    renderResult(false,false,result.lessons);
    const submission={lessons:result.lessons,teachers,automatic:!(smartTimeChange&&state.draft?.courseTargetHours)};
    if(singleTimeChange&&result.lessons.length&&smartChangeConflicts(result.lessons).length){
      submitHomeroomChange(submission);
      return;
    }
    if(scheduleResultTotals().pendingCourses){openFormalDialog('audit');return;}
    if(!singleTimeChange&&smartChangeConflicts(result.lessons).length){openFormalDialog('smartChangeConflicts');return;}
    submitHomeroomChange(submission);
  }
  function smartChangeDialogMarkup(){
    const allRecords=smartChangeConflicts(pendingTimeChange?.lessons??scheduleWithPickedSlots().lessons);
    const confirmationButtons=pendingTimeChange?[
      '<footer><button type="button" data-formal-dialog-close>返回修改</button>',
      canConfirmTimeChange?'<button type="button" class="primary" data-confirm-time-change-conflict>人工确认并提交</button>':'',
      '</footer>'
    ].join(''):'';
    const kinds=[...new Set([...conflictKinds,...allRecords.map(record=>record.kind)])];
    const records=conflictKind?allRecords.filter(record=>record.kind===conflictKind):allRecords;
    const totalPages=Math.max(1,Math.ceil(records.length/conflictPageSize));
    conflictPage=Math.min(totalPages,Math.max(1,conflictPage));
    const start=(conflictPage-1)*conflictPageSize;
    const rows=records.slice(start,start+conflictPageSize).map(({date,time,kind,owner,detail,operator,operatedAt})=>
      `<tr>${[date,time.replace(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/,'$1 ~ $2'),kind,owner,detail,operator||'--',operatedAt||'--'].map(value=>`<td>${escapeHtml(value)}</td>`).join('')}<td></td></tr>`).join('');
    const pages=Array.from({length:totalPages},(_,index)=>`<button type="button" data-conflict-page="${index+1}" ${index+1===conflictPage?'aria-current="page"':''}>${index+1}</button>`).join('');
    return `<div class="formal-dialog-window formal-conflict-drawer" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle">
      <header><button type="button" data-formal-dialog-close aria-label="关闭">×</button><strong id="formalDialogTitle">排课冲突详情</strong></header>
      <div class="formal-dialog-body">
      <div class="formal-conflict-filters"><select id="formalConflictKind" aria-label="冲突日程"><option value="">请选择冲突日程</option>
        ${kinds.map(kind=>`<option value="${escapeHtml(kind)}" ${kind===conflictKind?'selected':''}>${escapeHtml(kind)}</option>`).join('')}
      </select></div>
      <div class="formal-audit-table-scroll"><table class="result-period-table"><thead><tr>
        ${['上课日期','上课时间','冲突日程','冲突主体信息','冲突详情','操作人','操作时间'].map(label=>`<th scope="col">${label}</th>`).join('')}
        <th scope="col"><button type="button" data-conflict-sort aria-label="按上课日期切换排序">☷</button></th>
      </tr></thead><tbody>${rows||`<tr><td colspan="8">${conflictKind?'当前冲突日程暂无记录':'未发现排课冲突'}</td></tr>`}</tbody></table></div>
      <nav class="formal-conflict-pagination" aria-label="冲突详情分页">
        <button type="button" data-conflict-page="${conflictPage-1}" aria-label="上一页" ${conflictPage===1?'disabled':''}>‹</button>${pages}
        <button type="button" data-conflict-page="${conflictPage+1}" aria-label="下一页" ${conflictPage===totalPages?'disabled':''}>›</button>
        <select id="formalConflictPageSize" aria-label="每页条数">${[10,20,50].map(size=>`<option value="${size}" ${size===conflictPageSize?'selected':''}>${size}条/页</option>`).join('')}</select>
        <span>共 ${records.length} 条</span><label>前往 <input type="number" id="formalConflictJump" min="1" max="${totalPages}" value="${conflictPage}"> 页</label>
      </nav>${pendingTimeChange&&replanConflictMessage?'<p role="alert">'+escapeHtml(replanConflictMessage)+'</p>':''}</div>${confirmationButtons}</div>`;
  }
  const homeroomOperationKey=()=>`homeroom-schedule-operation:${flowOrder.id}:${flowOrder.schedulingPackageIndexes?.join(',')||''}`;
  function resumeHomeroomOperation(){
    if(!scopedCombinedScheduling&&packageAssignment.combined(flowOrder)&&
      packageAssignment.children(flowOrder).some(child=>!isSchedulingChild(child))){
      openCombinedScheduling(true);
      return;
    }
    let snapshot;
    try{snapshot=JSON.parse(localStorage.getItem(homeroomOperationKey())||'null');}catch{}
    snapshot||=flowOrder.renewalFormalSnapshot;
    if(snapshot){
      restoreResultSnapshot(snapshot);
      if(!state.draft)state.draft=simpleTeacherTimeDraft();
      renderResult(true);
    }else if(flowOrder.heldSlotPlan)openHeldSlotSchedule();
    else openManualScheduling();
  }

  function finishFormalOrder(lessons){
    const store=window.classChangeOrders;
    const parentId=flowOrder.combinedOrderId||flowOrder.id;
    const patch={status:'已完成',finished:store.timestamp(),method:state.planMode==='人工排课'?'人工':'智能'};
    const indexes=flowOrder.schedulingPackageIndexes??(packageAssignment.combined(flowOrder)
      ?packageAssignment.children(flowOrder).filter(isSchedulingChild).map(child=>child.packageIndex):null);
    const lessonsByCourse=new Map();
    flowClassGroups.forEach((group,position)=>{
      const packageIndex=flowOrder.schedulingPackageIndexes?.[position]??position;
      for(const course of group.courses)lessonsByCourse.set(course.id,packageIndex);
    });
    const byPackage=new Map(indexes?.map(index=>[index,lessons.filter(lesson=>lessonsByCourse.get(lesson.courseId)===index)]));
    if(indexes&&!byPackage.size){
      notify('当前没有待处理的排课单');
      return false;
    }
    try{
      const persisted=store.read().some(order=>order.id===parentId);
      let saved;
      if(persisted){
        if(flowOrder.packageIndex!=null)byPackage.set(flowOrder.packageIndex,lessons);
        saved=byPackage.size?store.updatePackages(parentId,byPackage,patch):store.finish(flowOrder.id,lessons,patch.method);
      }else{
        const targets=indexes?[...byPackage].map(([index,rows])=>({id:String(parentId)+':package:'+(index+1),lessons:rows})):
          [{id:flowOrder.id,lessons}];
        saved=packageAssignment.finishScheduling(targets,patch);
      }
      if(saved)return true;
    }catch{}
    notify('结束排课单失败，请刷新后重试');
    return false;
  }

  function showFinishedOrderDetail(){
    if(homeroomScheduling){
      notifyHomeroomOrder('homeroom-order-schedule-finished');
      return;
    }
    if(scopedCombinedScheduling){
      history.back();
      return;
    }
    const latest=window.classChangeOrders.read().find(order=>order.id===(flowOrder.combinedOrderId||flowOrder.id));
    const completed=flowOrder.packageIndex==null?latest:latest&&packageAssignment.children(latest).find(child=>child.packageIndex===flowOrder.packageIndex);
    Object.assign(flowOrder,packageAssignment.apply(completed||flowOrder));
    document.body.classList.remove('formal-page-active');
    $('#resultPage').hidden=true;
    $('#orderPage').hidden=false;
    renderOrder();
    window.refreshEducatorPendingCounts?.();
    notify('排课单已完成，课节已发布');
  }

  function openManualScheduling(){
    if(!state.draft)state.draft=simpleTeacherTimeDraft();
    renderResult(false,false,[],'人工排课');
  }
  function openHeldSlotSchedule(){
    state.draft=simpleTeacherTimeDraft();
    state.direct={...flowOrder.heldSlotPlan.teachers};
    renderResult(false,false,copyData(flowOrder.heldSlotPlan.lessons),'保留时段排课');
  }
  function consultPlanPayload(plan) {
    const teachers=courses.map(selectedTeacher);
    const courseIndexes=new Map(courses.map((course,index)=>[course.id,index]));
    const lessons=plan.map(([date,slot,id,remark,planTeacher])=>{
      const courseIndex=courseIndexes.get(id);
      const [from,to]=slot.split('-').map(minutes);
      return {date,slot,courseIndex,teacher:planTeacher||teachers[courseIndex],durationHours:(to-from)/60,...(remark?{remark}:{})};
    });
    return {consultId:flowOrder.consultId,teachers,lessons,
      approvalIds:consultPlanApprovalIds(courses.filter(pickerState)),
      matchingReview:matchingReviewSnapshot(),
      pickerSnapshot:consultPickerSnapshot()
    };
  }

  function confirmedStudentHoursError(plan){
    const exceeded=scheduleCoverage(plan).rows.find(({course,scheduled,required})=>coverageReduced(course)&&scheduled>required);
    return exceeded?exceeded.course.name+'的排课课时超过已确认的可排课时，请调整课节。':'';
  }
  function previewPlanError(plan){
    const coverageError=confirmedStudentHoursError(plan);
    if(coverageError)return coverageError;
    if(state.unassignedLessons.length)return '请先关联课程或清除空白课次';
    if(!plan.length)return '当前已选老师暂无可排课节，请更换老师或修改匹配策略。';
    if(plan.some(lesson=>lessonTeacher(lesson,courses.find(course=>course.id===lesson[2]))==='未选择'))return '请先为预排课节选择授课老师';
    return '';
  }

  function sendConsultPlan(plan) {
    const error=previewPlanError(plan);
    if(error){notify(error);return;}
    syncPickerApprovalPreplan(plan);
    notifyConsultParent({type:'consult-preview-ready',...consultPlanPayload(plan)});
  }
  const auditHourFormat=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const auditHours=value=>auditHourFormat.format(value)+' 课时';
  const auditLessonMinutes=([,slot])=>{
    const [start,end]=slot.split('-').map(minutes);
    return end-start;
  };
  let formalBackfill=null;
  const formalTeacherOrder=courses.map(course=>course.id);
  const formalTeacherFilters=new Set();
  const teacherFilterKey=course=>JSON.stringify([course.id,selectedTeacher(course)]);
  const teacherFilterLabel=course=>course.name+'：'+plainName(selectedTeacher(course));
  const teacherFilterSummary=labels=>!labels.length?'全部':labels.length===1?labels[0]:'已选 '+labels.length+' 项';
  const teacherGroupIsHidden=key=>formalTeacherFilters.size>0&&!formalTeacherFilters.has(key);
  function filterFormalTeacherSchedule(){
    const menu=$('#formalTeacherFilterMenu');
    const choices=[...menu.querySelectorAll('[data-formal-teacher-filter-choice]')];
    for(const choice of choices)choice.checked=formalTeacherFilters.has(choice.value);
    menu.querySelector('[data-reset-formal-teacher-filter]').setAttribute('aria-pressed',String(!formalTeacherFilters.size));
    $('#formalTeacherFilterSummary').textContent=teacherFilterSummary(choices.filter(choice=>choice.checked).map(choice=>choice.nextElementSibling.textContent));
    for(const group of $('#resultPage').querySelectorAll('[data-teacher-schedule-group]')){
      group.hidden=teacherGroupIsHidden(group.dataset.teacherScheduleGroup);
    }
  }
  let formalMultimediaFloor=null;
  const auditWeekday=date=>['周日','周一','周二','周三','周四','周五','周六'][utcDate(date).getUTCDay()];
  function completedPlanMarkup() {
    return courses.map(course=>{
      const courseLessons=state.resultLessons.filter(item=>item[2]===course.id);
      const requiredMinutes=Math.round(courseTargetHours(course)*60);
      const actualMinutes=courseLessons.reduce((sum,lesson)=>sum+auditLessonMinutes(lesson),0);
      const missingMinutes=Math.max(0,requiredMinutes-actualMinutes);
      const durations=[...new Set(courseLessonOptions(course).map(hours=>Math.round(Number(hours)*60)).filter(value=>value>0))];
      const uniformDuration=durations.length===1?durations[0]:0;
      const plan=state.coursePlans?.[course.id]||strategyPlan(course);
      const auditRows=plan.rows.map(row=>coverageReduced(course)&&!row.finish?{...row,count:false,requiredMin:0}:row)
        .sort((a,b)=>a.start.localeCompare(b.start));
      let hasBackfill=false;
      const renderRow=row=>{
        const inside=courseLessons.filter(([date])=>date>=row.start&&(!row.end||date<=row.end));
        const beforeMinutes=courseLessons.filter(([date])=>date<row.start).reduce((sum,lesson)=>sum+auditLessonMinutes(lesson),0);
        const inRangeMinutes=inside.reduce((sum,lesson)=>sum+auditLessonMinutes(lesson),0);
        const remainingAtStart=Math.max(0,requiredMinutes-beforeMinutes);
        const lotFinished=remainingAtStart<=inRangeMinutes;
        if(!inside.length&&!row.count&&(remainingAtStart===0||!row.finish&&row.requiredMax===0))return '';
        const minutesMin=row.finish?remainingAtStart:uniformDuration?Math.min(remainingAtStart,row.requiredMin*uniformDuration):null;
        const minutesMax=row.finish?remainingAtStart:uniformDuration?Math.min(remainingAtStart,row.requiredMax*uniformDuration):null;
        const targetHours=minutesMin===null?'—':minutesMin===minutesMax?auditHours(minutesMin/60):`${auditHourFormat.format(minutesMin/60)}—${auditHours(minutesMax/60)}`;
        const needsBackfill=coverageReduced(course)&&!row.overall?false:
          row.finish?!lotFinished:inside.length<row.requiredMin&&(row.count||!lotFinished);
        hasBackfill||=needsBackfill;
        const missingMinutes=needsBackfill&&minutesMin===null?null:needsBackfill?Math.max(0,minutesMin-inRangeMinutes):0;
        const missing=missingMinutes===null?'—':auditHours(missingMinutes/60);
        const status=needsBackfill?'人工补排':'已完成';
        const date=row.end&&row.end!==row.start?`${dateLabel(row.start)} — ${dateLabel(row.end)}`:row.end?dateLabel(row.start):`${dateLabel(row.start)} 起`;
        const keys=`data-audit-course="${escapeHtml(course.id)}" data-audit-start="${row.start}" data-audit-end="${row.end||''}" data-audit-missing-minutes="${missingMinutes??''}"`;
        const action=needsBackfill?'data-audit-backfill':inside.length?'data-audit-lessons':'';
        const badge=action?`<button type="button" class="result-status ${needsBackfill?'unmet':'met'}" ${action} ${keys}>${status}</button>`:`<span class="result-status met">${status}</span>`;
        return `<tr><td>${date}</td><td>${targetHours}</td><td>${auditHours(inRangeMinutes/60)}</td><td>${missing}</td><td>${badge}</td></tr>`;
      };
      let rows=auditRows.map(renderRow).join('');
      if(missingMinutes&&!hasBackfill&&auditRows.length) {
        const overall={start:auditRows[0].start,end:auditRows.at(-1).end,finish:true,overall:true};
        const overallRow=renderRow(overall);
        rows=auditRows.length===1?overallRow:rows+overallRow;
      }
      const status=missingMinutes?`未排：${auditHours(missingMinutes/60)}`:'已完成';
      return `<section class="formal-audit-course result-course-card"><div class="formal-audit-course-heading"><div class="formal-audit-course-title"><h3>${escapeHtml(course.name)}</h3><span class="formal-audit-teacher">授课老师：${escapeHtml(selectedTeacher(course))}</span></div><div class="formal-audit-course-status ${missingMinutes?'unmet':'met'}"><span>应排：${auditHours(requiredMinutes/60)}</span><span>已排：${auditHours(actualMinutes/60)}/${courseLessons.length}节</span><span>${status}</span></div></div><div class="formal-audit-table-scroll"><table class="result-period-table"><thead><tr><th scope="col">排课日期</th><th scope="col">应排课时</th><th scope="col">已排课时</th><th scope="col">未排课时</th><th scope="col">排课结果</th></tr></thead><tbody>${rows||'<tr><td colspan="5">暂无需核对的日期范围</td></tr>'}</tbody></table></div></section>`;
    }).join('');
  }
  function renderCompletedPlan() {
    $('#wizardBody').innerHTML=completedPlanMarkup();
    $('#wizardFooter').innerHTML='<button class="btn" data-restart-plan>重新排课</button><button class="btn btn-primary" data-close>关闭</button>';
  }
  function scheduleResultTotals() {
    const lessons=state.resultLessons;
    const scheduledByCourse=new Map();
    for(const lesson of lessons) {
      const courseId=lesson[2];
      scheduledByCourse.set(courseId,(scheduledByCourse.get(courseId)||0)+auditLessonMinutes(lesson));
    }
    const required=courses.reduce((sum,course)=>sum+courseTargetHours(course),0);
    const scheduled=[...scheduledByCourse.values()].reduce((sum,duration)=>sum+duration,0)/60;
    const pendingMinutes=courses.map(course=>Math.round(courseTargetHours(course)*60)-(scheduledByCourse.get(course.id)||0))
      .filter(minutes=>minutes>0);
    const remaining=pendingMinutes.reduce((sum,minutes)=>sum+minutes,0)/60;
    return {required,scheduled,remaining,pendingCourses:pendingMinutes.length};
  }
  function scheduleResultOverview() {
    const {required,scheduled,remaining,pendingCourses}=scheduleResultTotals();
    const metrics=[
      ['应排课时',auditHourFormat.format(required)],
      ['已排课时/课节',`${auditHourFormat.format(scheduled)} / ${state.resultLessons.length}`],
      ['未排课时',auditHourFormat.format(remaining)],
      ['需补排科目',pendingCourses]
    ];
    return `<section class="formal-audit-overview" aria-label="排课结果总览"><dl>${metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl></section>`;
  }
  function resultSnapshot() {
    return copyData({draft:state.draft,orderDates,orderEndRule:state.orderEndRule,scheduleTimezone:state.scheduleTimezone,selected:state.selected,direct:state.direct,multiSpecified:state.multiSpecified,teacherRequirements:state.teacherRequirements,resultLessons:state.resultLessons,...(state.unassignedLessons.length?{unassignedLessons:state.unassignedLessons}:{}),newPlacedLessons:[...state.newPlacedLessons],supplement:state.supplement,files:state.files,supplementHistory:educatorSupplementHistory,aiSnapshot:state.aiSnapshot,planMode:state.planMode,createdAt:state.currentPlanCreatedAt,...(renewalPreview?{renewalRequirements:{text:educatorRequirementText,...renewalTeacherPreferences}}:{})});
  }
  function saveRenewalOperationPlan(){
    const snapshot=resultSnapshot();
    const publish=homeroomScheduleView&&!flowOrder.transferredToEducator&&snapshot.resultLessons.length>0;
    notifyHomeroomSupplement('homeroom-renewal-ready',publish?{
      snapshot:{...snapshot,generatedAt:new Date().toISOString()},operation:{action:'学管生成排课方案'}
    }:{snapshot});
  }
  const renewalMayLaunch=flowOrder?.canLaunchRenewalFormal!==false;
  let renewalHasGeneratedPlan=Boolean(flowOrder.homeroomGeneratedRenewal);
  const renewalPackageOptions=flowOrder?.renewalPackageOptions||[];
  const renewalPackageLinks={...flowOrder?.renewalPackageLinks};
  let renewalLatestFormalRecords=[];
  let renewalFormalRecords=flowOrder?.renewalFormalResults||[];
  let renewalLaunching=false;
  const renewalExcludedCourses=new Set();
  const renewalDraftPackageLinks=new Map();
  let renewalEducatorRequestId=null;
  let renewalEducatorCourses=[];
  const renewalActiveCourses=()=>courses.filter(course=>!renewalExcludedCourses.has(course.id));
  const renewalLaunchLessons=()=>scheduleWithPickedSlots().lessons.filter(([, ,id])=>!renewalExcludedCourses.has(id));
  const renewalLinkedPackage=course=>renewalPackageLinks[course.id]||((course.purchasedPackage??course.isHistoricalCourse)&&course.package&&course.package!=='--'&&course.package!=='—'?course.package:'');
  const renewalMissingPackages=()=>renewalActiveCourses().filter(course=>!renewalLinkedPackage(course));
  const renewalCoursePackage=course=>renewalLinkedPackage(course)||'—';
  function renewalTeacherUnavailable(name){
    const normalized=plainName(name.replaceAll('（','(').replaceAll('）',')')).trim();
    const configured=flowOrder.renewalTeacherEmployment;
    const profile=teacherProfiles[name]||Object.entries(teacherProfiles).find(([teacher])=>plainName(teacher)===normalized)?.[1];
    return ['异常','离职','待离职','停职','不在职'].includes(configured?.[name]||configured?.[normalized]||profile?.employmentStatus);
  }
  window.addEventListener('message',event=>{
    const origin=location.protocol==='file:'?'null':location.origin;
    if(!renewalPreview||event.source!==window.parent||event.origin!==origin)return;
    if(event.data?.kind==='homeroom-renewal-plan-published'){
      if(event.data.saved){
        renewalHasGeneratedPlan=true;
      }else notify('续排方案未保存，请重试');
      return;
    }
    if(event.data?.kind==='homeroom-renewal-plan-save-failed'){
      renderResultKeepingScheduleScroll();
      notify('续排方案未保存，请重试');
      return;
    }
    if(event.data?.kind==='homeroom-renewal-educator-result'&&event.data.requestId===renewalEducatorRequestId){
      renewalEducatorRequestId=null;
      const button=$('#renewalSubmitEducatorOrder');
      if(event.data.saved){
        renewalEducatorCourses.forEach(id=>renewalExcludedCourses.add(id));
        if(button)prepareRenewalFormalLaunch({convert:true});
        notify('排课单提交成功，待教务分配');
      }else{
        if(button)button.disabled=false;
        notify('排课单未提交，请重试');
      }
      renewalEducatorCourses=[];
      return;
    }
    if(event.data?.kind==='homeroom-renewal-packages-associated'){
      const button=$('#renewalSavePackages');
      if(!event.data.saved){
        if(button)button.disabled=false;
        notify('课时包关联未保存，请重试');
        return;
      }
      Object.assign(renewalPackageLinks,event.data.links);
      if(button)prepareRenewalFormalLaunch();
      return;
    }
    if(event.data?.kind!=='homeroom-renewal-launch-result')return;
    renewalLaunching=false;
    if(!event.data.records?.length){const button=$('#renewalConfirmLaunch');if(button)button.disabled=false;notify('发起失败，请重试');return;}
    renewalFormalRecords=event.data.records;
    renewalLatestFormalRecords=event.data.latestRecords||event.data.records;
    renewalExcludedCourses.clear();
    renewalDraftPackageLinks.clear();
    renderResultKeepingScheduleScroll();
    openFormalDialog('renewalLaunchResult');
  });
  function saveRenewalProgress(step=inTeacherSelection()?'teachers':'analysis') {
    notifyHomeroomSupplement('homeroom-renewal-progress',{snapshot:{...resultSnapshot(),
      renewalStep:step,
      requirementDraft:educatorRequirementDraft,analysisPassed:educatorAnalysisPassed,
      analysisIssues:educatorAnalysisIssues,supplementFiles:educatorSupplementFiles}});
  }
  function restoreResultSnapshot(snapshot) {
    Object.assign(orderDates,defaultOrderDates,snapshot.orderDates||{});
    if(renewalPreview&&snapshot.renewalRequirements){
      const {text,teacherStyle,teacherGender}=snapshot.renewalRequirements;
      educatorRequirementText=text??null;
      renewalTeacherPreferences={teacherStyle,teacherGender};
    }
    state.orderEndRule=normalizeOrderEndRule(snapshot.orderEndRule||(
      Object.values(snapshot.courseBoundaries||{}).some(boundary=>boundary.endMode==='排完全部课时结束')?endRules[1]:endRules[0]
    ));
    state.draft=snapshot.draft?normalizeDraft(snapshot.draft):null;
    state.scheduleTimezone=snapshot.scheduleTimezone||'Asia/Shanghai';
    if(snapshot.courseBoundaries&&!snapshot.orderEndRule) for(const course of courses) {
      const oldBoundary=snapshot.courseBoundaries[course.id];
      const segments=state.draft.courses[course.id];
      if(!oldBoundary||!segments?.length) continue;
      if(oldBoundary.start) segments[0].start=oldBoundary.start;
      if(oldBoundary.endMode==='排完全部课时结束') segments.at(-1).end='';
      else if(!segments.at(-1).end&&oldBoundary.end) segments.at(-1).end=oldBoundary.end;
    }
    state.coursePlans=null;
    state.selected=copyData(snapshot.selected||{});
    state.direct=copyData(snapshot.direct||{});
    state.multiSpecified=copyData(snapshot.multiSpecified||{});
    state.teacherRequirements=Object.fromEntries(courses.map(course=>[course.id,normalizeTeacherRequirement(course,snapshot.teacherRequirements?.[course.id])]));
    state.teacherRequirementDrafts=null;
    state.resultLessons=copyData(snapshot.resultLessons||[]);
    state.unassignedLessons=copyData(snapshot.unassignedLessons||[]);
    state.selectedResultLessons.clear();
    state.newPlacedLessons=new Set(snapshot.newPlacedLessons||[]);
    formalBackfill=null;
    state.pickedSlots.clear();
    state.supplement=snapshot.supplement||'';
    state.files=copyData(snapshot.files||[]);
    educatorSupplementHistory=Array.isArray(snapshot.supplementHistory)?copyData(snapshot.supplementHistory):null;
    state.aiSnapshot=copyData(snapshot.aiSnapshot||null);
    state.planMode=snapshot.planMode||'智能排课';
    state.currentPlanCreatedAt=snapshot.createdAt||null;
    state.editing=false;
    state.dirty=false;
    state.completed=true;
  }
  function versionName(now) {
    const pad=value=>String(value).padStart(2,'0');
    return `${now.getFullYear()}.${pad(now.getMonth()+1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }
  function createResultVersion(remark='') {
    const base=versionName(new Date());
    if(!state.currentPlanCreatedAt) state.currentPlanCreatedAt=base;
    const sameSecond=state.versions.filter(item=>item.name===base||item.name.startsWith(`${base}（`)).length;
    const name=sameSecond?`${base}（${sameSecond+1}）`:base;
    const planNo=Math.max(0,...state.versions.map(item=>Number(item.planNo)||0))+1;
    const version={id:`${Date.now()}-${state.versions.length}`,name,planNo,kind:state.planMode,createdAt:state.currentPlanCreatedAt,savedAt:base,remark,snapshot:resultSnapshot()};
    state.versions.unshift(version);
    const persisted=persistVersions(state.versions);
    return {version,persisted};
  }
  function saveCurrentResultVersion(remark='') {
    const active=state.versions.find(item=>item.id===state.activeVersionId);
    if(active&&JSON.stringify(active.snapshot)===JSON.stringify(resultSnapshot())) {
      active.savedAt=versionName(new Date());
      active.remark=remark;
      state.pendingPlanVersionId=active.id;
      return {version:active,persisted:persistVersions(state.versions),created:false};
    }
    if(active) state.currentPlanCreatedAt=versionName(new Date());
    const saved=createResultVersion(remark);
    state.activeVersionId=saved.version.id;
    state.pendingPlanVersionId=saved.version.id;
    return {...saved,created:true};
  }
  const formalLessonKey=item=>`${item[0]}|${item[1]}|${item[2]}`;
  const slotSeed=key=>{let hash=0;for(let i=0;i<key.length;i++) hash=(hash*31+key.charCodeAt(i))>>>0;return hash;};
  function selectedBackfillHours() {
    const {courseId,start,end}=formalBackfill;
    let duration=0;
    for(const key of state.pickedSlots) {
      const lesson=key.split('|');
      if(lesson[2]===courseId&&lesson[0]>=start&&lesson[0]<=end)duration+=auditLessonMinutes(lesson);
    }
    return auditHourFormat.format(duration/60)+'课时';
  }
  function backfillSlotStatus(date,time,course) {
    const teacher=selectedTeacher(course);
    const [from,to]=time.split('-').map(minutes);
    if(state.resultLessons.some(([day,slot])=>changeSlotsConflict(date,time,{date:day,time:slot}))
      ||!studentSlots(date).some(slot=>{
        const [start,end]=slot.split('-').map(minutes);
        return start<=from&&to<=end;
      })) return {cls:'is-student',label:'',tip:'学生该时段不可排',clickable:false};
    if(teacher==='未选择'||!teacherAvailable(teacher,date,time)
      ||lessonChange?.busy.some(booking=>sameChangeTeacher(booking.teacher,teacher)&&changeSlotsConflict(date,time,booking)))
      return {cls:'is-unavailable',label:'',tip:'授课老师该时段不可排',clickable:false};
    const requirement=effectiveCourseRequirements(course).find(item=>item.start<=date&&(!item.end||date<=item.end));
    if(isBlockedSlot(date,from,to,requirement)||!courseLessonOptions(course).some(hours=>Math.round(Number(hours)*60)===to-from))
      return {cls:'is-unavailable',label:'',tip:'该时段不符合禁排或课节时长要求',clickable:false};
    return {cls:'is-backfill',label:'',tip:'师生均有空档，点击选择补排时段',clickable:true};
  }
  function slotStatus(date,time,course) {
    const key=formalLessonKey([date,time,course.id]);
    const courseLabel=`<span class="formal-slot-course">${escapeHtml(course.name)}</span>`;
    if(state.newPlacedLessons.has(key)) return {cls:'is-new',label:courseLabel,tip:`${course.name} · 新排（点击可操作）`,clickable:true};
    if(state.resultLessons.some(row=>row[0]===date&&row[1]===time&&row[2]===course.id)) return {cls:'is-teacher',label:`<span>${escapeHtml(course.name)}</span>`,tip:'老师有课',clickable:false};
    const teacher=selectedTeacher(course);
    if(renewalPreview&&teacher==='未选择')return {cls:'is-unavailable',label:'',tip:'请先选择授课老师',clickable:false};
    if(activeSlotLocks.some(lock=>otherStudentHasLock(lock,teacher,date)&&changeSlotsConflict(date,time,lock)))
      return {cls:'is-unavailable',label:'<span class="formal-slot-occupied">占用</span>',tip:'保留时段占用',clickable:false};
    if(slotIsHeld(teacher,date,time))return {cls:'is-unavailable',label:'已锁定',tip:'授课老师时段已锁定',clickable:false};
    if(state.pickedSlots.has(key)) return {cls:'is-selected',label:courseLabel,tip:`${course.name} · 已选择（再次点击取消）`,clickable:true};
    if(formalBackfill?.courseId===course.id&&date>=formalBackfill.start&&date<=formalBackfill.end)
      return backfillSlotStatus(date,time,course);
    const importedStatus=importedTeachers?.status(teacher,date,time);
    if(importedStatus){
      if(importedStatus==='leave')return {cls:'is-rest',label:'老师休假',tip:'教师日程记录为休假',clickable:false};
      if(importedStatus==='busy')return {cls:'is-unavailable',label:'老师有课或有安排',tip:'教师日程已占用',clickable:false};
      if(importedStatus==='unknown')return {cls:'is-unavailable',label:'无日程数据',tip:'超出导入日程的日期范围',clickable:false};
      if(!studentSlots(date).some(slot=>{
        const [open,close]=slot.split('-').map(minutes);
        const [from,to]=time.split('-').map(minutes);
        return from>=open&&to<=close;
      }))return {cls:'is-student',label:'学生不可排',tip:'不在学生可排时段内',clickable:false};
      const courseRequirements=effectiveCourseRequirements(course);
      const permitted=courseRequirements.some(rule=>date>=rule.start&&(!rule.end||date<=rule.end)&&
        eligibleSlots(rule,utcDate(date),auditLessonMinutes([date,time]),teacher).some(slot=>slotText(slot.from,slot.to)===time));
      return permitted?{cls:'is-available',label:'',tip:'可排，点击选择该时段',clickable:true}:
        {cls:'is-unavailable',label:'不符合排课要求',tip:'该时段不符合排课策略',clickable:false};
    }
    const seed=slotSeed(`${key}|${selectedTeacher(course)}`);
    const mode=course.mode==='线上'?'线上':'线下线上';
    const bucket=seed%100;
    if(bucket<10) return {cls:'is-rest',label:`-90min/${mode}`,tip:'老师休假',clickable:false};
    if(bucket<26) return {cls:'is-student',label:`90min/${mode}`,tip:'学生有课',clickable:false};
    if(bucket<34) return {cls:'is-shared',label:'0min/线下教室',tip:'老师&学生都有课',clickable:false};
    if(bucket<46) return {cls:'is-unavailable',label:'30min',tip:'不可排（未到排课时间）',clickable:false};
    return {cls:'is-available',label:'',tip:'可排，点击选择该时段',clickable:true};
  }
  function applySlotCell(cell,date,time,course) {
    const status=slotStatus(date,time,course);
    cell.className=`formal-teacher-slot ${status.cls}`;
    cell.dataset.scheduleSlotHint=status.tip;
    const key=formalLessonKey([date,time,course.id]);
    if(status.clickable) cell.dataset.teacherSlot=key; else delete cell.dataset.teacherSlot;
    if(status.cls==='is-teacher'||status.cls==='is-new') cell.dataset.lessonSlot=key; else delete cell.dataset.lessonSlot;
    if(['is-available','is-selected','is-backfill'].includes(status.cls)) cell.dataset.emptySlot=key; else delete cell.dataset.emptySlot;
    cell.innerHTML=status.label;
  }
  function hideScheduleDayTip() {
    const tip=$('#formalScheduleDayTip');
    if(tip)tip.hidden=true;
  }
  function showScheduleDayTip(cell) {
    const [date,hoverTime,courseId]=cell.dataset.scheduleSlot.split('|');
    const course=courses.find(item=>item.id===courseId);
    const tip=$('#formalScheduleDayTip');
    if(!course||!tip)return;
    const teacher=selectedTeacher(course);
    const published=formalOrderPublished||completedSmartChange;
    const entries=state.resultLessons.flatMap(lesson=>{
      const [day,time,id]=lesson;
      if(day!==date)return [];
      const scheduledCourse=courses.find(item=>item.id===id);
      if(!scheduledCourse)return [];
      const scheduledTeacher=lessonTeacher(lesson,scheduledCourse);
      const teacherMatch=id===courseId||teacher!=='未选择'&&sameChangeTeacher(teacher,scheduledTeacher);
      const kind=state.newPlacedLessons.has(formalLessonKey([day,time,id]))?'new':
        published?(teacherMatch?'teacher':'student'):(teacherMatch?'teacher-preview':'student-preview');
      const text=teacherMatch||scheduledTeacher==='未选择'?scheduledCourse.name:
        plainName(scheduledTeacher)+' · '+scheduledCourse.name;
      return [{time,kind,text}];
    });
    const occupied=entries.slice();
    const reservations=activeSlotLocks.filter(lock=>otherStudentHasLock(lock,teacher,date));
    for(const lock of reservations){
      entries.push({time:lock.time,kind:'unavailable',text:(lock.studentName||lock.student)+' 保留时段占用'});
    }
    for(const slot of cell.closest('tbody').querySelectorAll('[data-schedule-slot]')){
      const [day,time]=slot.dataset.scheduleSlot.split('|');
      if(day!==date||occupied.some(entry=>changeSlotsConflict(day,time,{date:day,time:entry.time}))||
        reservations.some(lock=>changeSlotsConflict(day,time,lock)))continue;
      const kind=['rest','student','shared','unavailable','selected','backfill'].find(status=>slot.classList.contains('is-'+status));
      if(kind)entries.push({
        time,kind,
        text:kind==='selected'?course.name+' · 已选择':
          kind==='backfill'?'可补排':slot.dataset.scheduleSlotHint
      });
    }
    if(!entries.length)entries.push({time:hoverTime,kind:'available',text:cell.dataset.scheduleSlotHint});
    entries.sort((a,b)=>a.time.localeCompare(b.time));
    tip.innerHTML=entries.map(({time,kind,text})=>`<li><span class="formal-schedule-day-marker ${kind}" aria-hidden="true">${kind.endsWith('-preview')?'预':''}</span><span class="formal-schedule-day-time">${escapeHtml(time.replace('-', ' ~ '))}</span><span class="formal-schedule-day-detail">${escapeHtml(text)}</span></li>`).join('');
    tip.hidden=false;
    const anchor=cell.getBoundingClientRect();
    const left=Math.max(8,Math.min(anchor.left,window.innerWidth-tip.offsetWidth-8));
    const below=anchor.bottom+8;
    const above=anchor.top-tip.offsetHeight-8;
    const top=below+tip.offsetHeight<=window.innerHeight-8?below:
      Math.max(8,Math.min(above,window.innerHeight-tip.offsetHeight-8));
    tip.style.left=left+'px';
    tip.style.top=top+'px';
  }
  function scheduleWithPickedSlots() {
    const added=[...state.pickedSlots].map(key=>key.split('|'));
    return {
      added,
      lessons:[...state.resultLessons,...added].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]))
    };
  }
  function commitRenewalSchedule(lessons){
    state.resultLessons=lessons;
    state.pickedSlots.forEach(key=>state.newPlacedLessons.add(key));
    state.pickedSlots.clear();
    formalBackfill=null;
  }
  function renewalHasUnavailableTeachers(lessons){
    const scheduled=new Set(lessons.map(([, ,id])=>id));
    return renewalActiveCourses().some(course=>scheduled.has(course.id)&&renewalTeacherUnavailable(selectedTeacher(course)));
  }
  function prepareRenewalFormalLaunch({convert=false}={}){
    if(!renewalMayLaunch||renewalLaunching)return;
    if(renewalMissingPackages().length){
      openFormalDialog('renewalPackages');return;
    }
    if(!renewalActiveCourses().length){
      closeFormalDialog();
      notify('本次没有可发起正式排课的课程');
      return;
    }
    if(!convert){
      openFormalDialog('renewalLaunchMode');return;
    }
    const lessons=renewalLaunchLessons();
    if(!lessons.length){
      if(renewalExcludedCourses.size){closeFormalDialog();notify('本次没有可发起正式排课的课节');}
      else notify('请先安排课节');
      return;
    }
    const error=previewPlanError(lessons);
    if(error){notify(error);return;}
    const used=new Map();
    for(const lesson of lessons)used.set(lesson[2],(used.get(lesson[2])||0)+auditLessonMinutes(lesson));
    if(courses.some(course=>(used.get(course.id)||0)>Math.round(courseTargetHours(course)*60))){
      notify('已排课时超过学生可用课时，请调整后再发起');return;
    }
    openFormalDialog(renewalHasUnavailableTeachers(lessons)?'renewalTeacherIssues':'renewalLaunchConfirm');
  }

  function toggleTeacherSlot(key) {
    const [date,time,courseId]=key.split('|');
    const course=courses.find(item=>item.id===courseId);
    if(!course) return;
    if(state.unassignedLessons.some(row=>changeSlotsConflict(date,time,{date:row[0],time:row[1]}))){
      notify('此时段已有空白课次，请先关联课程或清除空白课次');return;
    }
    if(state.resultLessons.some(row=>row[0]===date&&row[1]===time&&row[2]===courseId)&&!state.newPlacedLessons.has(key)) {notify('该时段已有课节，如需调整请使用批量操作');return;}
    const cell=document.querySelector(`[data-teacher-slot="${key}"]`);
    const refresh=()=>{if(cell) applySlotCell(cell,date,time,course);};
    if(state.newPlacedLessons.has(key)) {
      state.newPlacedLessons.delete(key);
      state.resultLessons=state.resultLessons.filter(row=>!(row[0]===date&&row[1]===time&&row[2]===courseId));
      refresh();
      notify('已取消新排课节');
    } else if(state.pickedSlots.has(key)) {
      state.pickedSlots.delete(key);
      formalBackfill?.addedPicks.delete(key);
      refresh();
      notify('已取消选择该时段');
    } else {
      if(formalBackfill?.courseId===courseId&&[...state.pickedSlots].some(picked=>{
        const [day,slot]=picked.split('|');
        return changeSlotsConflict(date,time,{date:day,time:slot});
      })) {notify('学生该时段已选中其他课节，请选择其他时段');return;}
      state.pickedSlots.add(key);
      if(formalBackfill?.courseId===courseId&&date>=formalBackfill.start&&date<=formalBackfill.end)formalBackfill.addedPicks.add(key);
      refresh();
      notify(`已选择 ${date} ${time} 「${course.name}」时段，提交后加入待发布课节`);
    }
    const selected=$('#formalBackfillSelectedHours');
    if(selected)selected.textContent='已选'+selectedBackfillHours();
  }
  function formalClassLabel(group) {
    const numbered=(!consultPreview&&!renewalPreview)||groupedSchedulingCourses;
    const groupLabel=group&&(numbered?`班级${group.index}`:group.renewalLabel);
    if(groupLabel){
      return `<span class="formal-lesson-class-label">${escapeHtml(groupLabel)}</span>`;
    }
    return '';
  }
  const formalLessonStatusLabels={published:'已发布',pending:'待发布',change:'待变更',conflict:'冲突'};
  function formalLessonCard(item,course,teacher,selectable=true,groupInfo,status='pending') {
    const checked=selectable&&state.selectedResultLessons.has(formalLessonKey(item));
    const picker=selectable?`<input class="formal-lesson-select" type="checkbox" data-select-result-lesson="${escapeHtml(formalLessonKey(item))}" aria-label="选择${escapeHtml(item[0])} ${escapeHtml(item[1])} ${escapeHtml(course.name)}" ${checked?'checked':''}>`:'';
    const cls=groupInfo||courseClassInfo(course.id);
    const topLabel=formalClassLabel(cls.group);
    const topRow=(cls.group||selectable)?`<div class="formal-lesson-top"><span class="formal-lesson-top-left">${topLabel}</span>${picker}</div>`:'';
    const mode=item[5]?.mode||course.mode;
    const room=item[5]?item[5].room||(mode==='线上'?'Classin':'--'):(mode==='线上'?'Classin':'鸿寿3F-D区-401');
    return `<article class="formal-lesson ${status}" title="${formalLessonStatusLabels[status]}">${topRow}<div class="formal-lesson-title"><strong>${escapeHtml(course.name)}</strong><span>${escapeHtml(plainName(teacher))}</span></div><div class="formal-lesson-meta"><span class="formal-lesson-mode">${escapeHtml(mode)}</span><span>${escapeHtml(room)}</span></div><div class="formal-lesson-note">备注：${escapeHtml(item[3]||'--')}</div></article>`;
  }
  function syncPlanBatchControls() {
    const enabled=!state.planBatchClosed;
    const toggle=$('#renewalToggleBatch');
    const selectAll=$('#renewalSelectAll');
    const choices=[...$('#resultPage').querySelectorAll('[data-select-result-lesson]')];
    const allSelected=choices.length>0&&choices.every(choice=>choice.checked);
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.innerHTML=enabled?'<span aria-hidden="true">◉</span> 关闭批量操作':'<span aria-hidden="true">◯</span> 开启批量操作';
    selectAll.disabled=!enabled||!choices.length;
    selectAll.setAttribute('aria-pressed',String(allSelected));
    selectAll.querySelector('span').textContent=allSelected?'◉':'◯';
    choices.forEach(choice=>{choice.hidden=!enabled;});
    const canLink=enabled&&state.selectedResultLessons.size>0;
    const pending=selectedUnassignedLessons();
    $('#formalAssociateCourse').disabled=!canLink;
    const acrossClasses=canLink&&selectionSpansClasses();
    $('#formalAssociateTeacher').disabled=!canLink||(!acrossClasses&&(pending.length>0||!courses.some(course=>selectedTeacher(course)!=='未选择')));
  }
  const lessonKeyParts = key => key.split('|');
  function findLesson(key) {
    const [date,time,courseId]=lessonKeyParts(key);
    return state.resultLessons.find(row=>row[0]===date&&row[1]===time&&String(row[2])===String(courseId));
  }
  function hideLessonPopover() {
    const pop=$('#formalLessonPopover');
    if(pop) {pop.hidden=true;pop.dataset.key='';}
  }
  function openLessonPopover(key,cell) {
    const pop=$('#formalLessonPopover');
    if(!pop) return;
    pop.dataset.key=key;
    pop.hidden=false;
    const rect=cell.getBoundingClientRect();
    const width=pop.offsetWidth||160, height=pop.offsetHeight||84;
    const canvasRight=document.querySelector('.prototype-notes')?.getBoundingClientRect().left||window.innerWidth;
    const left=Math.max(8,Math.min(rect.left,canvasRight-width-8));
    let top=rect.bottom+6;
    if(top+height>window.innerHeight-8) top=Math.max(8,rect.top-height-6);
    pop.style.left=left+'px';
    pop.style.top=top+'px';
  }
  function syncLessonAdjustMode() {
    const tip=$('#formalAdjustTip');
    const schedule=$('#resultPage .formal-teacher-scroll');
    const adjusting=Boolean(state.lessonAdjustSource);
    if(tip)tip.hidden=!adjusting;
    schedule?.classList.toggle('is-adjusting',adjusting);
    schedule?.querySelectorAll('[data-lesson-slot]').forEach(cell=>{
      cell.classList.toggle('is-adjust-source',cell.dataset.lessonSlot===state.lessonAdjustSource);
    });
  }
  function setLessonAdjustMode(key) {
    state.lessonAdjustSource=key;
    hideLessonPopover();
    syncLessonAdjustMode();
  }
  function clearLessonAdjustMode() {
    state.lessonAdjustSource=null;
    syncLessonAdjustMode();
  }
  function openLessonConfirm(type,sourceKey,targetKey) {
    state.lessonConfirm={type,sourceKey,targetKey:targetKey||''};
    hideLessonPopover();
    const overlay=$('#formalLessonConfirm'), text=$('#formalLessonConfirmText');
    if(!overlay||!text) return;
    text.textContent=type==='delete'?'确认删除当前课节？':type==='move'?'确认调整到当前时段？':'确认更换课节时间？';
    overlay.hidden=false;
  }
  function closeLessonConfirm() {
    state.lessonConfirm=null;
    const overlay=$('#formalLessonConfirm');
    if(overlay) overlay.hidden=true;
  }
  function refreshAfterLessonChange() {
    clearLessonAdjustMode();
    closeLessonConfirm();
    hideLessonPopover();
    renderResultKeepingScheduleScroll();
  }
  function openOperationTeacherDrawer(trigger,courseId){
    if(!state.draft)state.draft=simpleTeacherTimeDraft();
    const namesByProfile=Object.keys(teacherProfiles);
    const normalizeTeacher=name=>{
      const normalized=name.trim().replaceAll('（','(').replaceAll('）',')');
      return namesByProfile.find(fullName=>normalized===fullName||normalized===plainName(fullName))||normalized;
    };
    const lessonsByTeacher=new Map();
    for(const lesson of state.resultLessons){
      const course=courses.find(item=>item.id===lesson[2]);
      if(!course)continue;
      const teacher=normalizeTeacher(selectedTeacher(course));
      if(!lessonsByTeacher.has(teacher))lessonsByTeacher.set(teacher,[]);
      lessonsByTeacher.get(teacher).push([lesson[0],auditLessonMinutes(lesson)/60]);
    }
    const candidates=courses.flatMap(course=>{
      const originalTeachers=(lessonChange?.original||[]).filter(lesson=>lesson.course===course.name&&lesson.teacher).map(lesson=>lesson.teacher);
      const historical=course.isHistoricalCourse||originalTeachers.length>0;
      const teachers=historical
        ? course.history.filter(([,relation])=>relation==='历史').map(([name])=>name).concat(originalTeachers)
        : recommendTeachersForCourse(course,teacherRequirementFor(course),{includeSpecified:true}).teachers.map(({name})=>name);
      return [...new Set(teachers.map(normalizeTeacher))].map(name=>{
        const profile=window.prototypeTeacherProfiles[name];
        return {name,courseId:course.id,course:course.name,source:historical?'历史授课老师':'系统推荐',
          campuses:profile?.campuses||(course.campus==='不限'?[]:[course.campus]),modes:profile?.modes||[course.mode],
          level:profile?.level,position:profile?.position,status:profile?teacherStatus(name):'',school:profile?.school,
          styles:profile?.styles||[],remark:profile?.remark,lessons:lessonsByTeacher.get(name)||[],
          selected:name===normalizeTeacher(selectedTeacher(course))};
      });
    });
    window.operationTeacherDrawer.open({courses,candidates,courseId,trigger,month:orderDates.start?.slice(0,7),
      onTransfer:canTransferHomeroomSchedulingOrder()&&isChangeFormalOrder?transferHomeroomSchedulingOrder:null,onSelect:row=>{
      const course=courses.find(item=>item.id===row.courseId);
      if(!canSelectTeacher(course,row.name))return false;
      if(specifiedChoices(course.id).length&&!specifiedChoices(course.id).includes(row.name))setSpecifiedChoices(course.id,[]);
      else if(state.direct[course.id]!==row.name)delete state.direct[course.id];
      state.selected[course.id]=row.name;
      renderResultKeepingScheduleScroll();
      return true;
    }});
  }

  function renderResultKeepingScheduleScroll() {
    const y=window.scrollY;
    const schedule=$('.formal-teacher-scroll');
    const left=schedule.scrollLeft,top=schedule.scrollTop;
    renderResult(true,true);
    $('.formal-teacher-scroll').scrollTo({left,top,behavior:'auto'});
    window.scrollTo({top:y,behavior:'auto'});
  }
  function applyLessonConfirm() {
    const action=state.lessonConfirm;
    if(!action) return;
    const {type,sourceKey,targetKey}=action;
    const source=findLesson(sourceKey);
    if(!source) {closeLessonConfirm();return;}
    if(type==='delete') {
      state.resultLessons=state.resultLessons.filter(row=>row!==source);
      state.newPlacedLessons.delete(sourceKey);
      state.pickedSlots.delete(sourceKey);
    } else if(type==='move') {
      const [date,time,courseId]=lessonKeyParts(targetKey);
      if(!date||!time) {closeLessonConfirm();return;}
      if(state.unassignedLessons.some(row=>changeSlotsConflict(date,time,{date:row[0],time:row[1]}))){
        closeLessonConfirm();
        notify('此时段已有空白课次，请先关联课程或清除空白课次');
        return;
      }
      source[0]=date;source[1]=time;
      const targetCourse=courses.find(item=>String(item.id)===String(courseId));
      if(targetCourse) source[2]=targetCourse.id;
      if(state.newPlacedLessons.delete(sourceKey)) state.newPlacedLessons.add(formalLessonKey(source));
      state.pickedSlots.delete(targetKey);
      state.pickedSlots.delete(sourceKey);
    } else if(type==='swap') {
      const target=findLesson(targetKey);
      if(!target) {closeLessonConfirm();return;}
      const held=[target[0],target[1]];
      target[0]=source[0];target[1]=source[1];
      source[0]=held[0];source[1]=held[1];
      const sourceWasNew=state.newPlacedLessons.delete(sourceKey);
      const targetWasNew=state.newPlacedLessons.delete(targetKey);
      if(sourceWasNew) state.newPlacedLessons.add(formalLessonKey(source));
      if(targetWasNew) state.newPlacedLessons.add(formalLessonKey(target));
    }
    refreshAfterLessonChange();
    notify(type==='delete'?'已删除当前课节':type==='move'?'课节已调整到所选时段':'两节课时间已对调');
  }
  function formalToolbarDropdown(label,id,actions) {
    return `<div class="formal-toolbar-dropdown"><button type="button" data-formal-menu aria-expanded="false" aria-controls="${id}">${label}<span aria-hidden="true">⋮</span></button><div class="formal-toolbar-menu" id="${id}" hidden>${actions}</div></div>`;
  }
  const multimediaFloors=['','1F','2F','3F','36F'];
  const multimediaLabel=floor=>floor?`优先多媒体（${floor}）`:'优先多媒体';
  function formalMultimediaDropdown(){
    if(consultPreview||renewalPreview||(!homeroomNewOrder&&(homeroomOrderDetail||homeroomSupplement||flowOrder.renewalFormalSnapshot)))return '';
    const menuId='formalMultimediaMenu';
    const options=multimediaFloors.map(floor=>`<button type="button" data-formal-multimedia-floor="${floor}" aria-pressed="${floor===formalMultimediaFloor}">${floor||'不限楼层'}</button>`).join('');
    return `<div class="formal-toolbar-dropdown formal-multimedia">
      <button type="button" id="formalMultimediaPreference" data-formal-menu data-selected="${formalMultimediaFloor!==null}" aria-expanded="false" aria-controls="${menuId}"><span class="formal-multimedia-label">${multimediaLabel(formalMultimediaFloor)}</span><span class="formal-multimedia-arrow" aria-hidden="true">▾</span></button>
      <div class="formal-toolbar-menu" id="${menuId}" role="group" aria-label="优先多媒体楼层" hidden>${options}</div>
    </div>`;
  }
  function closeFormalMenus(keep) {
    document.querySelectorAll('[data-formal-menu][aria-expanded="true"]').forEach(trigger=>{
      if(trigger===keep)return;
      trigger.setAttribute('aria-expanded','false');
      document.getElementById(trigger.getAttribute('aria-controls')).hidden=true;
    });
  }
  function setScheduleSidebar(open) {
    state.sideCollapsed=!open;
    $('#resultPage .formal-layout').classList.toggle('side-collapsed',!open);
    $('#formalViewOrderInfo').setAttribute('aria-expanded',String(open));
  }
  function renewalScheduleGroups() {
    const counts={续排:0,预排:0};
    return flowClassGroups.map((group,index)=>{
      const pack=flowPackages[index];
      const first=pack.courses[0];
      const purchased=first.purchasedPackage??(first.isHistoricalCourse===true||['历史科目续排','原科目续排'].includes(first.kind));
      const type=purchased?'续排':'预排';
      const levels=requiredLevels(pack.teacherLevels??first.teacherLevels??first.teacherLevel);
      const name=purchased
        ? pack.name||first.package
        : [pack.system||first.system,pack.item||first.item,levels.join('&')].filter(Boolean).join('-');
      return {...group,name,renewalLabel:type+(++counts[type])};
    });
  }
  function renderResult(reuseExisting=false,keepScroll=false,planned=null,mode='智能排课') {
    activeSlotLocks=window.studentSlotLocks.active();
    closeWizard(false); state.completed=true;
    document.body.classList.add('formal-page-active');
    $('#orderPage').hidden=true; $('#resultPage').hidden=false;
    $('#resultPage').classList.toggle('formal-renewal-workbench',renewalPreview);
    if(!reuseExisting) {
      state.lessonAdjustSource=null;
      formalBackfill=null;
      state.teacherPanelCollapsed=false;
      state.restartingSchedule=false;
      state.planMode=mode;
      formalTeacherFilters.clear();
      state.currentPlanCreatedAt=versionName(new Date());
      state.selectedResultLessons.clear();
      state.newPlacedLessons.clear();
      state.pickedSlots.clear();
      state.resultLessons=planned??(lessonChange?copyData(state.changeLessons.filter(row=>state.direct[row[2]]||state.selected[row[2]])):generateStrategyLessons());
      state.unassignedLessons=[];
      state.activeVersionId=null;
    }
    const lessons=state.resultLessons;
    syncPickerApprovalPreplan(lessons);
    const classHours=courses.reduce((total,course)=>total+courseTargetHours(course),0);
    const lessonHours=lesson=>{
      const [start,end]=lesson[1].split('-').map(minutes);
      return (end-start)/60;
    };
    const courseScheduledHours=courseId=>lessons.filter(item=>item[2]===courseId).reduce((sum,lesson)=>sum+lessonHours(lesson),0);
    const unscheduledHours=course=>Math.max(0,courseTargetHours(course)-courseScheduledHours(course.id));
    const remainingHours=courses.reduce((sum,course)=>sum+unscheduledHours(course),0);
    const formatHours=value=>auditHourFormat.format(value);
    const sideGroups=renewalPreview?renewalScheduleGroups():
      flowClassGroups.length?flowClassGroups:(courses.length?[{name:flowOrderTitle,index:1,courses}]:[]);
    const sideGroupInfo=courseId=>{const gi=sideGroups.findIndex(g=>g.courses.some(c=>c.id===courseId));return {index:gi,group:gi>=0?sideGroups[gi]:null,color:classColors[(gi>=0?gi:0)%classColors.length]};};
    const orderLabel=renewalPreview?'续排方案':consultPreview?'售前咨单':'排课单';
    const infoLabel=renewalPreview?'续排方案信息':consultPreview?'售前咨单信息':'排课信息';
    const planPreview=renewalPreview||consultPreview;
    const relatedPlan=planPreview?'':packageAssignment.linkedPlanKind(flowOrder);
    const relatedPlanButton=relatedPlan==='renewal'?'<button id="formalViewRenewal" type="button">续排方案</button>':
      relatedPlan==='consult'?'<button id="formalViewConsult" type="button">售前咨单</button>':'';
    const chooseTeacherButton=state.planMode!=='人工排课'&&!consultPreview&&(renewalPreview||homeroomScheduleView)
      ?'<button type="button" id="renewalChooseTeacher">选择教师</button>':'';
    const planName=consultPreview?flowOrder.consultName||flowOrderTitle:flowOrderTitle;
    const sideInfoHtml=`<section class="formal-side-card"><div class="formal-side-title"><span>${infoLabel}</span><button type="button" class="formal-side-toggle" id="formalSideToggle" title="收起${infoLabel}" aria-label="收起${infoLabel}"><span aria-hidden="true">☰‹</span></button></div><div class="formal-side-info">${planPreview?`<p class="formal-renewal-plan-name" title="${escapeHtml(planName)}">${escapeHtml(planName)}</p>`:''}<dl class="formal-side-fields"><div><dt>学生姓名</dt><dd title="${escapeHtml(flowStudentName)}">${escapeHtml(flowStudentName)}</dd></div><div><dt>${orderLabel}总课时</dt><dd>${formatHours(classHours)}</dd></div><div><dt>${orderLabel}未排课时</dt><dd>${formatHours(remainingHours)}</dd></div></dl>${sideGroups.map(group=>{
      const hours=group.courses.reduce((total,course)=>total+courseTargetHours(course),0);
      const remaining=group.courses.reduce((total,course)=>total+unscheduledHours(course),0);
      const groupTitle=groupedSchedulingCourses?`班级${group.index}`:group.renewalLabel||(consultPreview?escapeHtml(group.name):`班级${group.index}`);
      const pack=flowPackages[group.index-1];
      const singleClass=sideGroups.length===1&&!scopedCombinedScheduling;
      const savedClassName=pack?.className||(singleClass
        ? flowOrder.className||flowSubmission?.className||flowSubmission?.selfClass?.className
        : '');
      const generatedClassName=pack&&flowSubmission
        ? packageAssignment.className({...flowSubmission,className:''},pack)
        : group.name;
      const courseListTitle=renewalPreview||consultPreview?group.name:
        (savedClassName||generatedClassName).replace(/[-–—－\s]+(?:新增|变更)$/u,'');
      const classNumber=pack?.classNumber||pack?.classNo||flowOrder.classNumber||flowOrder.classNo||'—';
      return `<div class="formal-side-class-block"><div class="formal-side-class-head"><span class="formal-side-class-index">${groupTitle}</span><span class="formal-side-class-tag">${consultPreview?'总课时':'班级课时'}<b>${formatHours(hours)}</b> / 未排课时<b>${formatHours(remaining)}</b></span></div>${consultPreview&&!groupedSchedulingCourses?'':`<div class="formal-side-class-name">${escapeHtml(courseListTitle)}</div>${planPreview?'':`<div class="formal-side-class-number">班级编号：${escapeHtml(classNumber)}</div>`}`}<div class="formal-side-course-list">${group.courses.map(course=>{const done=courseScheduledHours(course.id);return `<div class="formal-side-course-row"><span title="${escapeHtml(course.name)}">${escapeHtml(course.name)}</span><b title="已排课时 / 总课时">${formatHours(done)}<small>/${formatHours(courseTargetHours(course))}</small></b></div>`;}).join('')}</div></div>`;
    }).join('')}</div></section>`;
    const published=!planPreview&&(formalOrderPublished||completedSmartChange);
    const conflictSlots=new Set(published||planPreview?[]:smartChangeConflicts(lessons).map(row=>row.date+'|'+row.time));
    const unchangedBatchSlots=new Set(batchManualTimeChange?state.changeLessons.map(formalLessonKey):[]);
    const calendarCards=lessons.map(item=>{
      const conflicts=conflictSlots.has(item[0]+'|'+item[1])&&!unchangedBatchSlots.has(formalLessonKey(item));
      return {item,status:published?'published':conflicts?'conflict':unchangedBatchSlots.has(formalLessonKey(item))?'change':'pending'};
    });
    for(const item of state.unassignedLessons)calendarCards.push({item,blank:true});
    const originals=published||batchManualTimeChange||planPreview?[]:flowOrder?.change?.original||[];
    for(const original of originals){
      const course=courses.find(course=>course.name===original.course&&(!original.package||original.package===course.package))
        ||courses.find(course=>course.name===original.course)
        ||courses.find(course=>course.name.split('-').slice(0,-1).join('-')===original.course?.split('-').slice(0,-1).join('-')&&
          (!original.package||original.package===course.package));
      if(course&&original.date&&original.time)calendarCards.push({
        item:[original.date,original.time,course.id],teacher:original.teacher,status:'change'
      });
    }
    const dates=[...new Set(calendarCards.map(({item})=>item[0]))].sort();
    if(!dates.length) dates.push(orderDates.start);
    const times=[...new Set(calendarCards.map(({item})=>item[1]))].sort();
    if(!times.length) times.push(...standardLessonSlots);
    const teacherDates=new Set(dates);
    const backfillCourse=courses.find(course=>course.id===formalBackfill?.courseId);
    const teacherOrder=formalBackfill?.teacherOrder||formalTeacherOrder;
    const teacherCourses=teacherOrder.map(id=>courses.find(course=>course.id===id));
    const filterableTeachers=teacherCourses.filter(course=>selectedTeacher(course)!=="未选择");
    const teacherKeys=new Set(filterableTeachers.map(teacherFilterKey));
    for(const key of formalTeacherFilters)if(!teacherKeys.has(key))formalTeacherFilters.delete(key);
    const teacherFilterOptions=filterableTeachers.map(course=>{
      const key=teacherFilterKey(course);
      return '<label><input type="checkbox" data-formal-teacher-filter-choice value="'+escapeHtml(key)+'"'+
        (formalTeacherFilters.has(key)?' checked':'')+'><span>'+escapeHtml(teacherFilterLabel(course))+'</span></label>';
    }).join('');
    const selectedTeacherFilters=filterableTeachers.filter(course=>formalTeacherFilters.has(teacherFilterKey(course))).map(teacherFilterLabel);
    const teacherFilter='<div class="formal-teacher-filter-field"><span id="formalTeacherFilterLabel">老师</span>'+
      '<div class="formal-toolbar-dropdown"><button type="button" id="formalTeacherFilter" data-formal-menu aria-expanded="false" aria-controls="formalTeacherFilterMenu" aria-labelledby="formalTeacherFilterLabel formalTeacherFilterSummary"><span id="formalTeacherFilterSummary">'+escapeHtml(teacherFilterSummary(selectedTeacherFilters))+'</span><span aria-hidden="true">▾</span></button>'+
      '<div class="formal-toolbar-menu" id="formalTeacherFilterMenu" role="group" aria-labelledby="formalTeacherFilterLabel" hidden><button type="button" data-reset-formal-teacher-filter aria-pressed="'+(!formalTeacherFilters.size)+'">全部</button>'+
      teacherFilterOptions+'</div></div></div>';
    const extraTimes=[];
    if(backfillCourse) {
      const {start,end}=formalBackfill;
      for(let day=utcDate(start).getTime();day<=utcDate(end).getTime();day+=DAY) teacherDates.add(isoDate(new Date(day)));
      for(const standard of standardLessonSlots) {
        const [from,to]=standard.split('-').map(minutes);
        for(const hours of courseLessonOptions(backfillCourse)) {
          const finish=from+Math.round(Number(hours)*60);
          if(finish>from&&finish<=to)extraTimes.push(slotText(from,finish));
        }
      }
    }
    const scheduleDays=[...teacherDates].sort();
    const scheduleTimes=[...new Set([...standardLessonSlots,...times,...extraTimes])].sort();
    const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
    const weekday=date=>weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
    const calendar=`<div class="formal-calendar-grid" style="--formal-day-count:${dates.length}"><div class="formal-calendar-head formal-calendar-corner">时间/时期</div>${dates.map(date=>`<div class="formal-calendar-head">${date}<span>${weekday(date)}</span></div>`).join('')}${times.map(time=>`<div class="formal-time">${time.replace('-', ' ~ ')}</div>${dates.map(date=>{const cards=calendarCards.filter(({item})=>item[0]===date&&item[1]===time);return `<div class="formal-calendar-cell">${cards.map(({item,teacher,status,blank})=>{if(blank)return unassignedLessonCard(item);const course=courses.find(c=>c.id===item[2]);return formalLessonCard(item,course,teacher||lessonTeacher(item,course),status==='pending'||status==='conflict'||batchManualTimeChange&&status==='change',sideGroupInfo(course.id),status);}).join('')}</div>`;}).join('')}`).join('')}</div>`;
    const teacherSchedule=`<table class="formal-teacher-table"><thead><tr><th>科目</th><th>教师姓名</th><th>上课时段</th>${scheduleDays.map(date=>`<th data-schedule-date="${date}" class="${formalBackfill&&date>=formalBackfill.start&&date<=formalBackfill.end?'formal-backfill-date':''}">${date}<small>(${weekday(date)})</small></th>`).join('')}<th>操作</th></tr></thead>${teacherCourses.map(course=>{const key=teacherFilterKey(course);return `<tbody data-teacher-schedule-group="${escapeHtml(key)}" ${teacherGroupIsHidden(key)?"hidden":""}>${scheduleTimes.map((time,index)=>`<tr>${index===0?`<td class="formal-merged" rowspan="${scheduleTimes.length}"><div class="formal-course-teacher-cell"><div class="formal-course-heading">${formalClassLabel(sideGroupInfo(course.id).group)}<span>${escapeHtml(course.name)}</span></div><button class="formal-add-teacher" type="button" data-formal-add-teacher="${course.id}"><span aria-hidden="true">＋</span> 添加教师</button></div></td><td class="formal-merged" rowspan="${scheduleTimes.length}"><div class="formal-teacher-order"><span>${escapeHtml(selectedTeacher(course))}</span></div></td>`:''}<td>${time}</td>${scheduleDays.map(date=>{const status=slotStatus(date,time,course);const slotKey=formalLessonKey([date,time,course.id]);const slotAttrs=status.clickable?` data-teacher-slot="${slotKey}"`:'';const lessonAttrs=(status.cls==='is-teacher'||status.cls==='is-new')?` data-lesson-slot="${slotKey}"`:(['is-available','is-selected','is-backfill'].includes(status.cls))?` data-empty-slot="${slotKey}"`:'';return `<td class="formal-teacher-slot ${status.cls}" data-schedule-slot="${escapeHtml(slotKey)}" data-schedule-slot-hint="${escapeHtml(status.tip)}"${slotAttrs}${lessonAttrs}>${status.label}</td>`;}).join('')}${index===0?`<td class="formal-merged" rowspan="${scheduleTimes.length}"><button class="formal-link-button" type="button">删除</button></td>`:''}</tr>`).join('')}</tbody>`;}).join('')}</table>`;
    $('#resultPage').innerHTML=`<div class="formal-toolbar"><div class="formal-toolbar-left"><button class="formal-back" id="formalBack">‹ 返回</button>${planPreview?`<span class="formal-renewal-notice"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor"/><path d="M11 5a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" stroke="currentColor"/></svg><span>${renewalPreview?'续排方案':'售前咨单方案'}内课次，<strong>不占用学生、教师时间，仅供参考。</strong>${renewalPreview&&!educatorRenewalOperation?' 如需转为正式排课，请点击【生成正式排课】按钮。':''}</span></span>`:`<strong class="formal-toolbar-title" title="${escapeHtml(flowOrderTitle)}">${escapeHtml(flowOrderTitle)}</strong>`}</div><div class="formal-toolbar-right">
      ${canTransferHomeroomSchedulingOrder()?'<button type="button" data-transfer-scheduling-order>转教务处理</button>':''}
      <button type="button" id="formalRestartSchedule">重新排课</button>
      ${formalToolbarDropdown('预览课表','formalPreviewOptions','<button type="button" id="formalExportTeacherSchedule">预览教师课表</button><button type="button" id="formalStudentPreview">预览学生课表</button>')}
      ${isChangeFormalOrder?'':formalToolbarDropdown('排课方案','formalPlanOptions',`<button type="button" id="formalSavePlan">保存排课方案</button><button type="button" id="formalSwitchPlan" ${state.versions.length?'':'disabled'}>切换排课方案</button>`)}
      ${state.planMode==='人工排课'?'':'<button type="button" id="formalViewSchedule">排课结果</button>'}${renewalPreview
        ? `${educatorRenewalOperation?'':`<div class="renewal-formal-action" role="group" aria-label="正式排课"><button type="button" class="primary" id="formalFinish" ${renewalMayLaunch?'':'disabled'}>生成正式排课</button><button type="button" id="renewalOperationLog" aria-label="查看操作记录" title="查看操作记录" aria-haspopup="dialog"><span aria-hidden="true">☷</span></button></div>`}${homeroomScheduleView?'':`<button type="button" class="formal-plan-generate" id="renewalGeneratePlan" ${flowOrder.canLaunchRenewalFormal?'disabled':''}>生成排课方案</button>`}`
        : `<button type="button" class="${consultPreview?'formal-plan-generate':'primary'}" id="formalFinish" ${formalOrderPublished||completedSmartChange?'disabled':''}>${consultPreview?'生成排课方案':`结束${orderLabel}`}</button>`}</div></div>
      <div class="formal-layout${state.sideCollapsed?' side-collapsed':''}"><aside class="formal-side-column" id="formalScheduleInfo">${sideInfoHtml}</aside><div class="formal-main-column">
      <section class="formal-workspace"><header class="formal-workspace-head formal-teaching-header"><div class="formal-teaching-heading"><h2>教师排课</h2>${consultPreview||renewalPreview?'':'<button type="button" id="formalRefresh">↻ 更新排课数据</button>'}</div><div class="formal-head-actions"><div class="formal-head-group group-info">${formalMultimediaDropdown()}<button id="formalViewOrderInfo" type="button" aria-controls="formalScheduleInfo" aria-expanded="${!state.sideCollapsed}">${infoLabel}</button><button id="formalViewApproval" type="button">审批结果</button>${relatedPlanButton}</div><button type="button" id="formalToggleTeaching" class="formal-teaching-toggle" aria-controls="formalTeacherWorkContent" aria-expanded="${!state.teacherPanelCollapsed}" aria-label="${state.teacherPanelCollapsed?'展开教师排课':'收起教师排课'}">⌄</button></div></header><div id="formalTeacherWorkContent" ${state.teacherPanelCollapsed?'hidden':''}><div class="formal-linked-teachers"><span>已关联教师：</span>${[...new Set(courses.map(c=>selectedTeacher(c)))].map(t=>`<span class="formal-teacher-chip">${escapeHtml(t)} ×</span>`).join('')}<div class="formal-legend"><span class="published">已发布</span><span class="pending">待发布</span><span class="change">待变更</span><span class="conflict">冲突</span></div></div>
      ${planPreview?`<div class="formal-plan-actions">
        <div class="formal-actions">${manualLessonButton}${chooseTeacherButton}<button type="button" id="viewConfirmedRequirements">查看排课要求</button><button type="button" id="renewalFindLessons">查找可用课次</button><button type="button" id="renewalClearEmptyLessons">清除空白课次</button></div>
        <div class="formal-actions formal-batch-actions"><button type="button" id="renewalToggleBatch" class="formal-active-action" aria-pressed="true"><span aria-hidden="true">◉</span> 关闭批量操作</button><button type="button" id="renewalSelectAll" aria-pressed="false"><span aria-hidden="true">◯</span> 全选</button><button disabled>时间调整</button><button type="button" id="formalAssociateCourse" disabled>关联课程</button><button type="button" id="formalAssociateTeacher" disabled>关联教师</button><button disabled>删除节课</button><button disabled>添加课号</button></div>
      </div>`:`<div class="formal-actions">${manualLessonButton}${chooseTeacherButton}<button type="button" id="formalCheckSmartChangeConflicts">冲突检测</button><button type="button" id="formalSmartChangeConflictDetails">冲突详情</button><button id="viewConfirmedRequirements">查看排课要求</button><button>查找可用课次</button><button type="button" id="renewalClearEmptyLessons">清除空白课次</button><button type="button" data-class-writeback="writebackClass">回写班级</button><button type="button" data-class-writeback="writebackTimetable">回写班级课表</button><button type="button" data-class-writeback="writebackHistory">查看回写记录</button><button id="formalScheduleLog" type="button">排课日志</button></div>
      <div class="formal-actions formal-batch-actions"><button type="button" id="renewalToggleBatch" aria-pressed="true"><span aria-hidden="true">◉</span> 关闭批量操作</button><button type="button" id="renewalSelectAll" aria-pressed="false"><span aria-hidden="true">◯</span> 全选</button><button disabled>时间调整</button><button type="button" id="formalAssociateCourse" disabled>关联课程</button><button type="button" id="formalAssociateTeacher" disabled>关联教师</button><button disabled>关联教室</button><button disabled>取消教室</button><button disabled>删除书课</button><button disabled>添加备注</button><button disabled>回写选中课次</button><button disabled>修改授课模式</button><button disabled>添加课号</button></div>`}
      <p class="formal-generated-summary" role="status">${lessons.length||state.unassignedLessons.length?`已生成 ${lessons.length} 节 · 未排 ${Math.max(0,remainingHours)} 课时${state.unassignedLessons.length?` · 待关联课程 ${state.unassignedLessons.length} 节`:''}`:renewalPreview&&!state.currentPlanCreatedAt?'尚未生成排课方案':'暂无符合当前策略及师生日程的课节'}</p><div class="formal-calendar-card"><div class="formal-calendar-scroll">${calendar}</div></div><div class="formal-panel-grip">↧</div></div>
      <section class="formal-bottom-panel"><header class="formal-workspace-head"><h2>教师日程 <span class="formal-calendar-icon">▦</span></h2><div id="formalAdjustTip" class="formal-backfill-hint" hidden><span role="status">点击空闲时段可移动课节，或点击其他新排课节互换时间</span><button type="button" data-lesson-adjust-cancel>取消调整</button></div>${backfillCourse?`<div class="formal-backfill-hint"><strong>${escapeHtml(backfillCourse.name)}</strong><span>${formalBackfill.start} 至 ${formalBackfill.end}</span><span>需补排${formalBackfill.needed}</span><span id="formalBackfillSelectedHours" aria-live="polite">已选${selectedBackfillHours()}</span><button type="button" data-close-audit-backfill>取消补排</button></div>`:'<span class="formal-collapse">⌄</span>'}</header><div class="formal-bottom-content">${homeroomScheduleView?'':'<div class="formal-schedule-tabs"><button class="active">日程总览</button><button>日程详情</button></div>'}<div class="formal-bottom-filters"><label>日期<input value="${scheduleDays[0]}　至　${scheduleDays.at(-1)}" readonly></label><label>时段<input value="${scheduleTimes.join(';')}" readonly></label><label>星期<select><option>请选择</option></select></label>${teacherFilter}<div class="formal-filter-actions"><button type="button" data-reset-formal-teacher-filter>重置</button><button class="primary">查询</button></div></div><div class="formal-calendar-legend"><strong>图例：</strong><span class="leave">老师有课</span><span class="rest">老师休假</span><span class="available">可排</span>${backfillCourse?'<span class="backfill">可补排</span>':''}<span class="unavailable">不可排（未到排课时间）</span><span class="student">学生有课</span><span class="shared">老师&学生都有课</span><span class="selected">已选择</span><span class="new">新排</span></div><div class="formal-teacher-scroll">${teacherSchedule}</div></div></section></section>
      </div></div>
      ${renewalPreview?'':'<footer class="formal-fixed-footer"><button id="formalCancel">取消</button><button class="primary" id="formalSubmit">提交</button></footer>'}<div id="formalDialog" class="formal-dialog-backdrop" hidden></div><div id="teacherScheduleDrawer" class="teacher-schedule-backdrop" hidden></div><ul id="formalScheduleDayTip" class="formal-schedule-day-tip" role="tooltip" hidden></ul><div id="formalLessonPopover" class="formal-lesson-popover" hidden><button type="button" data-lesson-action="delete">删除课节</button><button type="button" data-lesson-action="adjust">调整课节</button></div><div id="formalLessonConfirm" class="formal-lesson-confirm-backdrop" hidden><div class="formal-lesson-confirm-window" role="dialog" aria-modal="true" aria-labelledby="formalLessonConfirmText"><h3 id="formalLessonConfirmText"></h3><div class="formal-lesson-confirm-actions"><button type="button" data-lesson-confirm="cancel">取消</button><button type="button" class="primary" data-lesson-confirm="ok">确认</button></div></div></div>`;
    if(published){
      for(const id of ['formalRestartSchedule','formalAddLesson','formalSubmit',...(homeroomScheduleView?['renewalChooseTeacher']:[])]){
        const button=document.getElementById(id);
        if(button)button.disabled=true;
      }
      document.querySelectorAll('.formal-teacher-table :is([data-empty-slot],[data-lesson-slot],[data-teacher-slot], [data-formal-add-teacher])').forEach(control=>{
        control.removeAttribute('data-empty-slot');
        control.removeAttribute('data-lesson-slot');
        control.removeAttribute('data-teacher-slot');
        if(control instanceof HTMLButtonElement)control.disabled=true;
      });
    }
    if(published||state.lessonAdjustSource&&!findLesson(state.lessonAdjustSource))state.lessonAdjustSource=null;
    syncLessonAdjustMode();
    syncPlanBatchControls();
    if(homeroomOrderDetail&&packageAssignment.schedulingHandler(flowOrder)==='self'&&!published){
      try{localStorage.setItem(homeroomOperationKey(),JSON.stringify(resultSnapshot()));}catch{}
    }
    if(!keepScroll) window.scrollTo({top:0,behavior:'smooth'});
  }

  const teacherScheduleZones=[['Asia/Shanghai','北京&上海'],['Europe/London','伦敦'],['America/New_York','纽约']];
  const teacherScheduleRoom=course=>course.mode==='线上'?'Classin':'鸿寿3F-D区-401';
  const scheduleWeekStart=date=>{
    const day=utcDate(date);
    return isoDate(new Date(day.getTime()-((day.getUTCDay()+6)%7)*DAY));
  };
  function scheduleLocalMoment(date,time,timezone) {
    const moment=new Date(`${date}T${time}:00+08:00`);
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(moment).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
    return {date:`${parts.year}-${parts.month}-${parts.day}`,time:`${parts.hour}:${parts.minute}`};
  }
  function teacherScheduleLessons() {
    return state.resultLessons.flatMap(([date,time,courseId])=>{
      const course=courses.find(item=>item.id===courseId);
      if(!course||selectedTeacher(course)!==teacherScheduleView.teacher) return [];
      const room=teacherScheduleRoom(course);
      const [from,to]=time.split('-');
      const localStart=scheduleLocalMoment(date,from,teacherScheduleView.timezone);
      const localEnd=scheduleLocalMoment(date,to,teacherScheduleView.timezone);
      return [{date:localStart.date,time:`${localStart.time}-${localEnd.time}`,course,room}];
    }).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  }
  function teacherScheduleContext() {
    const all=teacherScheduleView.queried?teacherScheduleLessons():[];
    const days=[];
    if(all.length) {
      const first=utcDate(scheduleWeekStart(all[0].date)).getTime();
      const last=utcDate(scheduleWeekStart(all.at(-1).date)).getTime()+6*DAY;
      for(let cursor=first;cursor<=last;cursor+=DAY) days.push(isoDate(new Date(cursor)));
    }
    const baseline=teacherScheduleView.timezone==='Asia/Shanghai'?['00:00-23:59','08:20-10:20','09:00-10:00','10:00-10:30','10:30-12:30','13:30-15:30','14:30-16:30','16:00-18:00','18:30-20:30']:['00:00-23:59'];
    const times=[...new Set([...baseline,...all.map(item=>item.time)])].sort();
    return {all,days,times};
  }
  function teacherScheduleTable(days,times,lessons) {
    const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
    const cells=new Map();
    for(const lesson of lessons) {
      const key=`${lesson.date}|${lesson.time}`;
      if(!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(lesson);
    }
    return `<table class="teacher-schedule-table" style="--schedule-day-count:${days.length}"><thead><tr class="teacher-schedule-weekdays"><th>时间</th>${days.map(day=>`<th>${weekdays[utcDate(day).getUTCDay()]}</th>`).join('')}</tr><tr class="teacher-schedule-dates"><th></th>${days.map(day=>`<th>${escapeHtml(day)}</th>`).join('')}</tr></thead><tbody>${times.map(time=>`<tr><th>${escapeHtml(time)}</th>${days.map(day=>`<td>${(cells.get(`${day}|${time}`)||[]).map(item=>`<div class="teacher-schedule-lesson"><strong>${escapeHtml(item.course.name)}</strong><span>${escapeHtml(item.room)}</span><span>${escapeHtml(plainName(teacherScheduleView.teacher))}</span><span>${escapeHtml(flowStudentName)}</span></div>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function renderTeacherScheduleDrawer() {
    const overlay=$('#teacherScheduleDrawer');
    if(!overlay) return;
    const teachers=[...new Set(courses.map(selectedTeacher).filter(name=>name&&name!=='未选择'))];
    const {all,days,times}=teacherScheduleContext();
    const table=all.length?`<div class="teacher-schedule-table-scroll" id="teacherScheduleScroll">${teacherScheduleTable(days,times,all)}</div>`:'<div class="teacher-schedule-empty">当前查询条件下没有课节，请更换老师后重试。</div>';
    overlay.innerHTML=`<section class="teacher-schedule-drawer" role="dialog" aria-modal="true" aria-labelledby="teacherScheduleTitle"><header class="teacher-schedule-header"><strong id="teacherScheduleTitle">导出教师课表</strong><button type="button" data-close-teacher-schedule aria-label="关闭">×</button></header><div class="teacher-schedule-body"><div class="teacher-schedule-filters"><label>老师姓名<select id="teacherScheduleTeacher"><option value="">请选择老师</option>${teachers.map(name=>`<option value="${escapeHtml(name)}" ${teacherScheduleView.teacher===name?'selected':''}>${escapeHtml(name)}</option>`).join('')}</select></label><label>时区<select id="teacherScheduleTimezone">${teacherScheduleZones.map(([value,label])=>`<option value="${value}" ${teacherScheduleView.timezone===value?'selected':''}>${escapeHtml(label)}</option>`).join('')}</select></label><button type="button" class="teacher-schedule-query" data-query-teacher-schedule>查询</button></div>${teacherScheduleView.queried?table:'<div class="teacher-schedule-empty">请选择老师姓名并点击“查询”，查看该老师的课表。</div>'}</div><footer class="teacher-schedule-footer"><button type="button" data-close-teacher-schedule>关闭</button><button type="button" data-export-teacher-schedule="pdf" ${all.length?'':'disabled'}>导出PDF课表</button><button type="button" data-export-teacher-schedule="excel" ${all.length?'':'disabled'}>导出Excel课表</button></footer></section>`;
    overlay.hidden=false;
    document.body.classList.add('teacher-schedule-open');
    if(all.length) {
      const today=isoDate(new Date());
      const focusDate=all.find(item=>item.date>=today)?.date||all[0].date;
      const focusIndex=days.indexOf(scheduleWeekStart(focusDate));
      const scroller=$('#teacherScheduleScroll');
      scroller.scrollLeft=Math.max(0,focusIndex)*213;
    }
  }
  function closeTeacherScheduleDrawer() {
    const overlay=$('#teacherScheduleDrawer');
    if(overlay) {overlay.hidden=true;overlay.innerHTML='';}
    document.body.classList.remove('teacher-schedule-open');
  }
  function queryTeacherSchedule() {
    const teacher=$('#teacherScheduleTeacher')?.value;
    if(!teacher) {notify('请先选择老师姓名');return;}
    teacherScheduleView.teacher=teacher;
    teacherScheduleView.timezone=$('#teacherScheduleTimezone').value;
    teacherScheduleView.queried=true;
    renderTeacherScheduleDrawer();
  }
  function exportTeacherSchedule(format) {
    const {all,days,times}=teacherScheduleContext();
    if(!all.length) {notify('当前没有可导出的课节');return;}
    const period=`${days[0]} 至 ${days.at(-1)}`;
    const title=`${plainName(teacherScheduleView.teacher)}教师课表（${period}）`;
    if(format==='pdf') {
      const pages=[];
      for(let index=0;index<days.length;index+=7) {
        const weekDays=days.slice(index,index+7);
        const lessons=all.filter(item=>weekDays.includes(item.date));
        if(lessons.length) pages.push(`<section class="print-week"><h2>${weekDays[0]} — ${weekDays.at(-1)}</h2>${teacherScheduleTable(weekDays,times,lessons)}</section>`);
      }
      const opened=window.teacherScheduleExport.printPdf(title,pages.join(''));
      if(!opened) notify('请允许弹出打印窗口，然后选择“另存为PDF”');
      return;
    }
    const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
    const rows=[[title],[`时区：${teacherScheduleZones.find(([value])=>value===teacherScheduleView.timezone)?.[1]||''}`],['时间',...days.map(day=>`${weekdays[utcDate(day).getUTCDay()]} ${day}`)],...times.map(time=>[time,...days.map(day=>all.filter(item=>item.date===day&&item.time===time).map(item=>`${item.course.name}\n${item.room}\n${plainName(teacherScheduleView.teacher)}\n${flowStudentName}`).join('\n\n'))])];
    window.teacherScheduleExport.downloadExcel(rows,`${plainName(teacherScheduleView.teacher)}教师课表_${days[0]}_${days.at(-1)}.xlsx`);
  }

  const manualLessonGroups=flowClassGroups.filter(group=>group.courses.length);
  const groupedSchedulingCourses=consultPreview||renewalPreview?flowClassGroups.length>1:
    scopedCombinedScheduling||packageAssignment.combined(flowOrder);
  const classTabsInDrawer=groupedSchedulingCourses&&manualLessonGroups.length>0;
  const unassignedClassKey=group=>`class-${group.index}`;
  const selectedUnassignedLessons=()=>state.unassignedLessons.filter(lesson=>state.selectedResultLessons.has(formalLessonKey(lesson)));
  function selectionSpansClasses(){
    const classes=new Set(selectedUnassignedLessons().map(lesson=>lesson[2]));
    for(const lesson of state.resultLessons){
      if(!state.selectedResultLessons.has(formalLessonKey(lesson)))continue;
      const {group}=courseClassInfo(lesson[2]);
      classes.add(group?unassignedClassKey(group):'default-class');
      if(classes.size>1)return true;
    }
    return classes.size>1;
  }
  function canAssociateSelectedLessons(){
    if(!selectionSpansClasses())return true;
    notify('仅允许同班级进行批量操作，请修改选中信息后重新关联',{error:true});
    return false;
  }
  function unassignedLessonCard(item,selectable=true){
    const group=manualLessonGroups.find(entry=>unassignedClassKey(entry)===item[2]);
    if(!group)return '';
    const key=formalLessonKey(item);
    return `<article class="formal-lesson pending formal-unassigned-lesson"><div class="formal-lesson-top"><span class="formal-lesson-top-left">${formalClassLabel(group)}</span>
      ${selectable?`<input class="formal-lesson-select" type="checkbox" data-select-result-lesson="${escapeHtml(key)}" aria-label="选择班级${group.index} ${escapeHtml(item[0])} ${escapeHtml(item[1])} 空白课次" ${state.selectedResultLessons.has(key)?'checked':''}>`:''}
      </div><div class="formal-lesson-title"><strong>待关联课程</strong></div></article>`;
  }
  const classWritebackReports={};
  function formalAssociationDialog(kind) {
    const teachers=kind==='associateTeacher';
    const title=teachers?'关联教师':'课程调整';
    const label=teachers?'选择教师':'关联课程';
    const pending=selectedUnassignedLessons();
    const options=courses.flatMap(course=>{
      const {group}=courseClassInfo(course.id);
      if(pending.some(lesson=>!group||lesson[2]!==unassignedClassKey(group)))return [];
      const prefix=groupedSchedulingCourses&&group?`班级${group.index}-`:'';
      const teacher=selectedTeacher(course);
      if(teachers&&teacher==='未选择')return [];
      const name=prefix+(teachers?teacher+'-':'')+course.name;
      return `<option value="${escapeHtml(course.id)}">${escapeHtml(name)}</option>`;
    }).join('');
    return `<form id="formalAssociationForm" class="formal-dialog-window formal-association-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle" data-association-kind="${kind}">
      <header><strong id="formalDialogTitle">${title}</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header>
      <div class="formal-dialog-body"><label for="formalAssociationValue"><span aria-hidden="true">*</span> ${label}</label>
        <select id="formalAssociationValue" required><option value="" selected disabled>请选择${teachers?'教师':'课程'}</option>${options}</select></div>
      <footer><button type="button" data-formal-dialog-close>取消</button><button type="submit" class="primary">确认</button></footer>
    </form>`;
  }
  function saveFormalAssociation(form) {
    if(!canAssociateSelectedLessons())return;
    const course=courses.find(item=>item.id===$('#formalAssociationValue').value);
    if(!course)return;
    const teachers=form.dataset.associationKind==='associateTeacher';
    const teacher=selectedTeacher(course);
    const pending=selectedUnassignedLessons();
    if(pending.length){
      const {group}=courseClassInfo(course.id);
      if(teachers||!group||pending.some(row=>row[2]!==unassignedClassKey(group))){
        notify('请为同一班级的空白课次关联该班课程');return;
      }
      const existing=scheduleWithPickedSlots().lessons;
      if(pending.some(([date,time])=>existing.some(row=>changeSlotsConflict(date,time,{date:row[0],time:row[1]})))){
        notify('所选空白课次与已有课节冲突，请调整后再关联');return;
      }
      state.unassignedLessons=state.unassignedLessons.filter(row=>!state.selectedResultLessons.has(formalLessonKey(row)));
    }
    state.resultLessons=state.resultLessons.map(lesson=>{
      const key=formalLessonKey(lesson);
      if(!state.selectedResultLessons.has(key))return lesson;
      const updated=[...lesson];
      if(teachers)updated[4]=teacher;
      else{
        updated[2]=course.id;
        if(state.newPlacedLessons.delete(key))state.newPlacedLessons.add(formalLessonKey(updated));
      }
      return updated;
    });
    for(const [date,time] of pending){
      const lesson=[date,time,course.id];
      state.resultLessons.push(lesson);
      state.newPlacedLessons.add(formalLessonKey(lesson));
    }
    state.selectedResultLessons.clear();
    renderResultKeepingScheduleScroll();
    $('#renewalToggleBatch').focus({preventScroll:true});
    notify(teachers?'已关联教师':'已关联课程');
  }
  function classWritebackDialog(kind) {
    const groups=manualLessonGroups.length?manualLessonGroups:[{index:1,name:flowOrderTitle,courses}];
    const timetable=kind==='writebackTimetable';
    if(kind!=='writebackHistory'){
      const lessons=scheduleWithPickedSlots().lessons;
      classWritebackReports[timetable?'timetable':'class']=groups.map(group=>{
        const pack=flowPackages[group.index-1];
        const number=pack?.classNumber||pack?.classNo||(!groupedSchedulingCourses&&(flowOrder.classNumber||flowOrder.classNo))||'—';
        const name=manualLessonClassName(group);
        const onlineIds=new Set(group.courses.filter(course=>course.mode==='线上').map(course=>course.id));
        const hasOnline=timetable?lessons.some(lesson=>onlineIds.has(lesson[2])):onlineIds.size>0;
        return {number,name,hasOnline,description:hasOnline?'模拟回写成功':timetable?'暂无可回写的线上课节':'暂无可回写的线上课程'};
      });
    }
    const records=timetable?classWritebackReports.timetable:kind==='writebackHistory'?
      classWritebackReports.timetable||classWritebackReports.class:classWritebackReports.class;
    const title=kind==='writebackClass'?'回写班级到Classin报告':'回写班级课表到Classin报告';
    const showTabs=groupedSchedulingCourses;
    const table=record=>`<table class="result-period-table"><thead><tr><th>班级编号</th><th>班级名称</th><th>描述</th></tr></thead>
      <tbody>${record?`<tr><td>${escapeHtml(record.number)}</td><td>${escapeHtml(record.name)}</td><td>${escapeHtml(record.description)}</td></tr>`:'<tr><td colspan="3">暂无数据</td></tr>'}</tbody></table>`;
    return `<div class="formal-dialog-window formal-writeback-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle">
      <header><strong id="formalDialogTitle">${title}</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header>
      <div class="formal-dialog-body">
        ${showTabs?`<div class="formal-writeback-tabs" role="tablist" aria-label="班级">${groups.map((group,i)=>`<button type="button" role="tab" data-writeback-tab="${i}" id="formalWritebackTab${i}" aria-controls="formalWritebackPanel${i}" aria-selected="${i===0}">班级${group.index}</button>`).join('')}</div>`:''}
        ${groups.map((group,i)=>{
          const record=records?.[i];
          const done=record?.hasOnline;
          return `<section id="formalWritebackPanel${i}" ${showTabs?`role="tabpanel" aria-labelledby="formalWritebackTab${i}"`:''} ${i?'hidden':''}>
            <h3>已执行【${done?1:0}】条记录</h3>${table(done?record:null)}
            <h3>以下【${record&&!done?1:0}】条记录未执行</h3>${table(done?null:record)}
          </section>`;
        }).join('')}
      </div>
    </div>`;
  }

  function manualLessonClassName(group) {
    const pack=flowPackages[group.index-1];
    const savedName=pack?.className||(manualLessonGroups.length===1&&!scopedCombinedScheduling
      ?flowOrder.className||flowSubmission?.className:'');
    const name=savedName||(pack?packageAssignment.className({...flowSubmission,className:''},pack):group.name);
    return name.replace(/[-–—－\s]+(?:新增|变更)$/u,'');
  }
  const manualLessonButton='<button type="button" id="formalAddLesson">添加课程时间</button>';
  function manualLessonClassInfo(group) {
    const format=value=>auditHourFormat.format(value);
    const total=group.courses.reduce((sum,course)=>sum+course.hours,0);
    const ids=new Set(group.courses.map(course=>course.id));
    const scheduled=scheduleWithPickedSlots().lessons.reduce((sum,lesson)=>sum+(ids.has(lesson[2])?auditLessonMinutes(lesson)/60:0),0);
    return `<h3>班课信息</h3><dl>
      <div><dt>排课班</dt><dd>${escapeHtml(manualLessonClassName(group))}</dd></div>
      <div><dt>排课课程</dt><dd>${group.courses.map(course=>escapeHtml(course.name)).join('、')}</dd></div>
      <div><dt>排课课时</dt><dd>${format(total)}</dd></div>
      <div><dt>班级已排课时/剩余课时</dt><dd>${format(scheduled)}/${format(Math.max(0,total-scheduled))}</dd></div>
    </dl>`;
  }
  function manualLessonDrawer(group) {
    const date=escapeHtml(orderDates.start||'');
    const classTabs=classTabsInDrawer?`<div class="formal-writeback-tabs formal-add-class-tabs" role="tablist" aria-label="班级">${manualLessonGroups.map(entry=>
      `<button type="button" role="tab" id="formalManualTab${entry.index}" data-manual-class-tab="${entry.index}" aria-selected="${entry===group}" tabindex="${entry===group?0:-1}" aria-controls="formalManualClassInfo">班级${entry.index}</button>`
    ).join('')}</div>`:'';
    const teacherField=!classTabsInDrawer&&state.planMode==='人工排课'?`<label class="formal-add-field">授课老师<input id="formalManualTeacher" list="formalManualTeacherNames" placeholder="老师姓名或工号"><datalist id="formalManualTeacherNames">${specifiedTeacherNames().map(name=>`<option value="${escapeHtml(name)}"></option>`).join('')}</datalist></label>`:'';
    return `<div class="formal-dialog-window formal-add-lesson-drawer" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle">
      <header><button type="button" data-formal-dialog-close aria-label="关闭">×</button><strong id="formalDialogTitle">添加课程时间</strong></header>
      <div class="formal-dialog-body">
        ${classTabs}
        <section class="formal-add-class-info" id="formalManualClassInfo" ${classTabsInDrawer?`role="tabpanel" aria-labelledby="formalManualTab${group.index}"`:''}>${manualLessonClassInfo(group)}</section>
        <form id="formalManualForm" class="formal-add-lesson-form" data-class-index="${group.index}">
          <h3>排课</h3><p class="formal-add-lesson-hint">ⓘ 排课最小单位为15分钟，排课时长需要为15分钟的整数倍。</p>
          ${classTabsInDrawer?'':`<div class="formal-add-fields"><label class="formal-add-field">课程<select id="formalManualCourse">${group.courses.map(course=>`<option value="${escapeHtml(course.id)}">${escapeHtml(course.name)}</option>`).join('')}</select></label>${teacherField}</div>`}
          <fieldset class="formal-add-choices"><legend>排课方式</legend>
          ${[['dates','按日期排课'],['hours','按课时排课'],['weeks','按周排课'],['single','单天排课']].map(([id,label])=>`<label><input type="radio" name="manualScheduleMode" value="${id}" ${id==='dates'?'checked':''}>${label}</label>`).join('')}
          </fieldset>
          <div class="formal-add-fields">
            <label class="formal-add-field"><span id="formalManualDateLabel">开始日期</span><input type="date" id="formalManualDate" value="${date}" required></label>
            <label class="formal-add-field" data-manual-mode="dates">结束日期<input type="date" id="formalManualEnd" value="${date}"></label>
            <label class="formal-add-field" data-manual-mode="hours" hidden>排课课时<input type="number" step="0.25" min="0.25" id="formalManualHours"></label>
            <label class="formal-add-field" data-manual-mode="weeks" hidden>排课周数<input type="number" step="1" min="1" id="formalManualWeeks"></label>
          </div>
          <fieldset class="formal-add-choices" id="formalManualWeekdays"><legend>星期</legend>${['星期日','星期一','星期二','星期三','星期四','星期五','星期六'].map((label,index)=>`<label><input type="checkbox" name="manualWeekday" value="${index}">${label}</label>`).join('')}</fieldset>
          <fieldset class="formal-add-choices"><legend>上课时间</legend>${standardLessonSlots.map(time=>`<label><input type="checkbox" name="manualSlot" value="${time}">${time}</label>`).join('')}</fieldset>
          <div id="formalManualCustomSlots"></div>
          <button class="formal-add-custom-time" type="button" data-manual-custom-add>⊕ 其它时间</button>
          <div class="formal-add-lesson-submit"><p id="formalManualError" role="alert" hidden></p><button type="submit" class="primary" data-formal-manual-add>保存</button></div>
        </form>
      </div>
    </div>`;
  }
  function saveManualLessons(form) {
    const error=$('#formalManualError');
    const fail=message=>{error.textContent=message;error.hidden=false;};
    const fields=new FormData(form);
    const mode=fields.get('manualScheduleMode');
    const group=manualLessonGroups.find(entry=>String(entry.index)===form.dataset.classIndex);
    if(classTabsInDrawer&&!group)return fail('请选择班级');
    const courseId=classTabsInDrawer?unassignedClassKey(group):$('#formalManualCourse').value;
    const course=courses.find(item=>item.id===courseId);
    const start=$('#formalManualDate').value;
    const weeks=$('#formalManualWeeks').valueAsNumber;
    const target=$('#formalManualHours').valueAsNumber*60;
    if(!start)return fail('请选择开始日期');
    if(mode==='weeks'&&(!Number.isInteger(weeks)||weeks<1))return fail('请输入有效的排课周数');
    if(mode==='hours'&&(!Number.isInteger(target)||target<15||target%15))return fail('请输入15分钟的整数倍课时');
    const first=utcDate(start).getTime();
    const lastWeekDate=new Date(first+(weeks*7-1)*DAY);
    if(mode==='weeks'&&!Number.isFinite(lastWeekDate.getTime()))return fail('排课周数超出可用范围');
    const ends={dates:$('#formalManualEnd').value,single:start,
      weeks:mode==='weeks'?isoDate(lastWeekDate):'',
      hours:orderDates.end||previewEnd(start)};
    const end=ends[mode];
    if(!end||end<start)return fail('请选择不早于开始日期的结束日期');
    const slots=fields.getAll('manualSlot');
    for(const row of form.querySelectorAll('[data-manual-custom]')){
      const [from,to]=[...row.querySelectorAll('input')].map(input=>input.value);
      if(!from||!to||!(from<to)||(minutes(to)-minutes(from))%15)return fail('请填写有效的起止时间，时长须为15分钟的整数倍');
      slots.push(from+'-'+to);
    }
    if(!slots.length)return fail('请选择上课时间');
    const times=[...new Set(slots)].sort();
    const days=new Set(fields.getAll('manualWeekday').map(Number));
    let teacher=course?selectedTeacher(course):'';
    const manual=state.planMode==='人工排课';
    if(manual&&course){
      teacher=state.direct[courseId]||resolveSpecifiedTeacher($('#formalManualTeacher').value);
      if(!teacher)return fail('请填写有效的老师姓名或工号');
      if(!canSelectTeacher(course,teacher))return;
    }
    if(renewalPreview&&teacher==='未选择')return fail('请先选择授课老师');
    if(manual)activeSlotLocks=window.studentSlotLocks.active();
    const lessons=[];
    const occupied=[...scheduleWithPickedSlots().lessons,...state.unassignedLessons];
    let remaining=target;
    for(let day=first;day<=utcDate(end).getTime();day+=DAY){
      if(mode!=='single'&&days.size&&!days.has(new Date(day).getUTCDay()))continue;
      const date=isoDate(new Date(day));
      if(manual&&!lockFitsOrder({date}))return fail('请在本次开结课日期范围内添加课节');
      for(const time of times){
        const duration=minutes(time.slice(6))-minutes(time.slice(0,5));
        if(mode==='hours'&&duration>remaining)continue;
        const conflicts=occupied.some(row=>changeSlotsConflict(date,time,{date:row[0],time:row[1]}))||
          lessons.some(row=>changeSlotsConflict(date,time,{date:row[0],time:row[1]}));
        if(conflicts||manual&&teacher&&slotIsHeld(teacher,date,time)){
          if(mode==='hours')continue;
          return fail(date+' '+time+' 已有课节或时段被保留，请改选其他时间');
        }
        lessons.push([date,time,courseId]);
        if(mode==='hours')remaining-=duration;
      }
      if(mode==='hours'&&!remaining)break;
    }
    if(!lessons.length||mode==='hours'&&remaining)return fail('所选日期和时段无法安排所需课节');
    if(classTabsInDrawer)state.unassignedLessons.push(...lessons);
    else{
      if(manual)state.selected[courseId]=teacher;
      state.resultLessons.push(...lessons);
      lessons.forEach(lesson=>state.newPlacedLessons.add(formalLessonKey(lesson)));
    }
    formalBackfill=null;
    state.resultLessons.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
    renderResult(true);
    $('#formalAddLesson')?.focus({preventScroll:true});
    notify(classTabsInDrawer?`已添加 ${lessons.length} 个时段，请关联课程`:`已添加 ${lessons.length} 节课到当前方案`);
  }

  function openFormalDialog(type,versionId) {
    const overlay=$('#formalDialog');
    if(!overlay) return;
    if(type==='associateCourse'||type==='associateTeacher') {
      overlay.innerHTML=formalAssociationDialog(type);
    }else if(type.startsWith('writeback')){
      overlay.innerHTML=classWritebackDialog(type);
    }else if(type==='smartChangeConflicts') {
      overlay.innerHTML=smartChangeDialogMarkup();
    }else if(type==='audit') {
      overlay.innerHTML=`<div class="formal-dialog-window formal-audit-dialog formal-schedule-audit" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">查看排课结果</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body">${scheduleResultOverview()}${completedPlanMarkup()}</div><footer><button type="button" class="primary" data-formal-dialog-close>关闭</button></footer><div id="formalAuditLessons" class="formal-audit-lessons" popover></div></div>`;
    } else if(type==='renewalTeacherIssues'||type==='renewalEducatorCourses') {
      const choosing=type==='renewalEducatorCourses';
      const active=renewalActiveCourses();
      const rows=active.map(course=>{
        const teacher=selectedTeacher(course);
        const abnormal=renewalTeacherUnavailable(teacher);
        const otherHistory=course.history.some(([name])=>!sameChangeTeacher(name,teacher)&&!renewalTeacherUnavailable(name));
        const name=escapeHtml(course.name),id=escapeHtml(course.id),pack=escapeHtml(renewalCoursePackage(course));
        return choosing?`<tr><td><input type="checkbox" data-renewal-educator-course value="${id}" aria-label="选择 ${name}"></td><td>${pack}</td><td>${name}</td><td>${auditHourFormat.format(course.hours)}</td></tr>`:
          `<tr><td>${pack}</td><td>${name}</td><td class="${abnormal?'renewal-launch-error':'renewal-launch-success'}">${abnormal?'异常':'正常'}</td>
            <td>${abnormal?escapeHtml(teacher):'—'}</td><td>${otherHistory?'是':'否'}</td>
            <td><button type="button" class="formal-link-button" data-renewal-exclude-course="${id}">删除课程</button></td></tr>`;
      }).join('');
      const labels=choosing?['选择','课程包','课程','课时']:['课程包','课程','教师状态','状态异常教师','是否有其他历史授课教师','操作'];
      const footer=choosing?
        '<button type="button" id="renewalEducatorBack">取消</button><button type="button" class="primary" id="renewalSubmitEducatorOrder" disabled>提交排课单</button>':
        `<button type="button" id="renewalRetryFormal" ${!renewalLaunchLessons().length||renewalHasUnavailableTeachers(renewalLaunchLessons())?'disabled':''}>重新生成正式排课</button>
          <button type="button" id="renewalModifyPlan" class="primary">修改续排方案</button>
          ${homeroomScheduleView&&active.length?'<button type="button" class="primary" id="renewalChooseEducatorCourses">发起教务排课</button>':''}`;
      overlay.innerHTML=`<div class="formal-dialog-window renewal-launch-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle">
        <header><strong id="formalDialogTitle">${choosing?'发起教务排课':'生成正式排课'}</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header>
        <div class="formal-dialog-body">${choosing?'':'<p class="renewal-launch-error">以下授课教师在职状态异常，请处理后重新生成正式排课。</p>'}
          <div class="formal-audit-table-scroll"><table class="result-period-table"><thead><tr>${labels.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
          <tbody>${rows||`<tr><td colspan="${labels.length}">暂无课程</td></tr>`}</tbody></table></div></div><footer>${footer}</footer></div>`;
    } else if(type==='renewalPackages') {
      const rows=renewalMissingPackages().map(course=>{
        const id=escapeHtml(course.id),name=escapeHtml(course.name);
        const chosen=renewalDraftPackageLinks.get(course.id);
        return `<tr><td>${name}</td><td>${auditHourFormat.format(course.hours)}</td>
          <td><select required data-renewal-package-course="${id}" aria-label="为${name}关联课时包"><option value="">请选择课时包</option>
          ${renewalPackageOptions.map(pack=>`<option value="${escapeHtml(pack)}" ${pack===chosen?'selected':''}>${escapeHtml(pack)}</option>`).join('')}</select></td>
          <td><button type="button" class="formal-link-button" data-renewal-exclude-course="${id}" aria-label="删除课程 ${name}">删除</button></td></tr>`;
      }).join('');
      overlay.innerHTML=`<div class="formal-dialog-window renewal-launch-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle">
        <header><strong id="formalDialogTitle">以下课程未关联课时包</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header>
        <div class="formal-dialog-body">${renewalPackageOptions.length?'':'<p>该学员暂无可关联的课时包。</p>'}<div class="formal-audit-table-scroll">
          <table class="result-period-table"><thead><tr><th>课程</th><th>课时</th><th>关联课时包</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table></div></div>
        <footer><button type="button" data-formal-dialog-close>取消</button><button type="button" class="primary" id="renewalSavePackages" ${renewalPackageOptions.length?'':'disabled'}>生成正式排课</button></footer></div>`;
    } else if(type==='renewalLaunchMode') {
      overlay.innerHTML='<div class="formal-dialog-window renewal-launch-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">请选择生成正式排课的方式？</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><footer><button type="button" id="renewalConvertLessons">续排方案转正式课节</button><button type="button" class="primary" id="renewalReanalyzeFormal">智能分析重新排课</button></footer></div>';
    } else if(type==='renewalLaunchConfirm') {
      overlay.innerHTML='<div class="formal-dialog-window renewal-launch-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">发起正式排课</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body"><p class="renewal-launch-success">学生课时、教师在职状态已通过检测，请确认是否发起正式排课。</p></div><footer><button type="button" data-formal-dialog-close>取消发起</button><button type="button" class="primary" id="renewalConfirmLaunch">确认发起</button></footer></div>';
    } else if(type==='renewalOperationLog'||type==='renewalLaunchResult') {
      const isLog=type==='renewalOperationLog';
      const rows=(isLog?renewalFormalRecords:renewalLatestFormalRecords).map(row=>`<tr>${isLog?`<td>${escapeHtml(row.at||'--')}</td>`:''}
        <td>${escapeHtml(row.package||'--')}</td><td>${escapeHtml(row.courses||'--')}</td><td title="${escapeHtml(row.name||'--')}">${escapeHtml(row.name||'--')}</td>
        <td class="renewal-launch-success">${escapeHtml(row.created)}</td><td class="renewal-launch-success">${escapeHtml(row.synced)}</td>
        <td><button type="button" class="formal-link-button" data-renewal-formal-order="${escapeHtml(row.id)}">去排课</button></td></tr>`).join('');
      overlay.innerHTML=`<div class="formal-dialog-window renewal-launch-dialog ${isLog?'renewal-launch-log':''}" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">${isLog?'排课数据生成记录':'发起正式排课'}</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body">${isLog?'':'<h3>排课数据生成结果</h3>'}<div class="formal-audit-table-scroll"><table class="result-period-table"><thead><tr>${isLog?'<th>生成时间</th>':''}<th>课程包</th><th>课程</th><th>排课单名称</th><th>排课单创建结果</th><th>排课数据同步结果</th><th>操作</th></tr></thead><tbody>${rows||'<tr><td colspan="7">暂无生成记录</td></tr>'}</tbody></table></div></div><footer><button type="button" class="${isLog?'':'primary'}" data-formal-dialog-close>关闭</button></footer></div>`;
    } else if(type==='studentPreview') {
      const sorted=[...state.resultLessons].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
      const rows=sorted.map(lesson=>{
        const [date,time,id]=lesson;
        const course=courses.find(item=>item.id===id);
        return course?`<tr><td>${date}（${auditWeekday(date)}）</td><td>${escapeHtml(time)}</td><td>${escapeHtml(course.name)}</td><td>${escapeHtml(lessonTeacher(lesson,course))}</td></tr>`:'';
      }).join('');
      overlay.innerHTML=`<div class="formal-dialog-window formal-audit-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">预览学生课表</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body"><div class="formal-audit-course"><div class="formal-audit-course-heading"><h3>${escapeHtml(flowStudentName)}</h3></div><div class="formal-audit-table-scroll"><table class="result-period-table"><thead><tr><th>上课日期</th><th>上课时段</th><th>科目</th><th>授课老师</th></tr></thead><tbody>${rows||'<tr><td colspan="4">暂无已排课节</td></tr>'}</tbody></table></div></div></div><footer><button type="button" data-formal-dialog-close>关闭</button></footer></div>`;
    } else if(type==='restart') {
      overlay.innerHTML='<div class="formal-dialog-window formal-restart-dialog" role="alertdialog" aria-modal="true" aria-labelledby="formalDialogTitle" aria-describedby="formalRestartWarning"><header><strong id="formalDialogTitle">重新排课</strong><button type="button" data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body"><p id="formalRestartWarning">重新排课会删除全部预排课节，确认重新排课？</p></div><footer><button type="button" data-formal-dialog-close>取消</button><button type="button" class="primary" data-formal-restart-confirm>确认重新排课</button></footer></div>';
    } else if(type==='save') {
      const active=state.versions.find(item=>item.id===state.activeVersionId);
      const sameAsActive=active&&JSON.stringify(active.snapshot)===JSON.stringify(resultSnapshot());
      const remark=sameAsActive?active.remark||'':'';
      overlay.innerHTML=`<div class="formal-dialog-window formal-save-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">保存排课方案</strong><button data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body"><label class="formal-save-remark">方案备注（选填）<textarea id="formalPlanRemark" maxlength="200" placeholder="请输入方案备注，最多200字">${escapeHtml(remark)}</textarea></label></div><footer><button data-formal-dialog-close>取消</button><button class="primary" data-formal-save-confirm>确认保存</button></footer></div>`;
    } else if(type==='switch') {
      if(!state.versions.length) return;
      if(!state.versions.some(item=>item.id===state.pendingPlanVersionId)) state.pendingPlanVersionId=state.activeVersionId||state.versions[0].id;
      overlay.innerHTML=`<div class="formal-dialog-window formal-switch-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">切换排课方案</strong><button data-formal-dialog-close aria-label="关闭">×</button></header><div class="formal-dialog-body"><div class="formal-version-list"><table><thead><tr><th>方案编号</th><th>保存时间</th><th>备注</th><th>排课结果</th></tr></thead><tbody>${[...state.versions].sort((a,b)=>Number(a.planNo)-Number(b.planNo)).map(version=>`<tr tabindex="0" data-formal-version-row="${escapeHtml(version.id)}" class="${state.pendingPlanVersionId===version.id?'selected':''}"><td><span class="formal-plan-radio"></span>${version.planNo}</td><td>${escapeHtml(version.savedAt)}</td><td class="formal-version-remark">${version.remark?escapeHtml(version.remark):'—'}</td><td><button data-formal-result-id="${escapeHtml(version.id)}">查看</button></td></tr>`).join('')}</tbody></table></div></div><footer><button data-formal-dialog-close>取消</button><button class="primary" data-formal-switch-confirm>确认切换方案</button></footer></div>`;
    } else if(type==='resultPreview') {
      const version=state.versions.find(item=>item.id===versionId);
      if(!version) return;
      const lessons=[...version.snapshot.resultLessons,...(version.snapshot.unassignedLessons||[])].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
      const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
      const dates=[...new Set(lessons.map(item=>item[0]))];
      const times=[...new Set(lessons.map(item=>item[1]))].sort();
      const weekday=date=>weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
      const calendar=`<div class="formal-calendar-grid" style="--formal-day-count:${dates.length}"><div class="formal-calendar-head formal-calendar-corner">时间/时期</div>${dates.map(date=>`<div class="formal-calendar-head">${escapeHtml(date)}<span>${weekday(date)}</span></div>`).join('')}${times.map(time=>`<div class="formal-time">${escapeHtml(time.replace('-', ' ~ '))}</div>${dates.map(date=>{const item=lessons.find(row=>row[0]===date&&row[1]===time);if(!item)return '<div class="formal-calendar-cell"></div>';const course=courses.find(c=>c.id===item[2]);if(!course)return `<div class="formal-calendar-cell">${unassignedLessonCard(item,false)}</div>`;const teacher=item[4]||version.snapshot.direct?.[course.id]||version.snapshot.selected?.[course.id]||'未选择';return `<div class="formal-calendar-cell">${formalLessonCard(item,course,teacher,false)}</div>`;}).join('')}`).join('')}</div>`;
      overlay.innerHTML=`<div class="formal-dialog-window formal-result-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="formalDialogTitle"><header><strong id="formalDialogTitle">方案${version.planNo} · 排课结果</strong><button data-formal-result-back aria-label="返回方案列表">×</button></header><div class="formal-dialog-body"><div class="formal-preview-summary"><span>保存时间：${escapeHtml(version.savedAt)}</span>${version.remark?`<span>备注：${escapeHtml(version.remark)}</span>`:''}</div>${lessons.length?`<div class="formal-preview-calendar"><div class="formal-calendar-scroll">${calendar}</div></div>`:'<div class="formal-preview-empty">该方案暂无已排课节</div>'}</div><footer><button data-formal-result-back>返回方案列表</button></footer></div>`;
    } else if(type==='manualLesson') {
      const group=manualLessonGroups[0]||{name:flowOrderTitle,index:1,courses};
      if(!group.courses.length)return;
      overlay.innerHTML=manualLessonDrawer(group);
      const manual=state.planMode==='人工排课';
      if(manual&&!classTabsInDrawer){
        const select=$('#formalManualCourse');
        const updateTeacher=()=>{
          const teacher=selectedTeacher(courses.find(course=>course.id===select.value));
          const field=$('#formalManualTeacher');
          field.value=teacher==='未选择'?'':teacher;
          field.readOnly=Boolean(state.direct[select.value]||state.resultLessons.some(row=>row[2]===select.value));
        };
        select.addEventListener('change',updateTeacher);
        updateTeacher();
      }
    }
    overlay.hidden=false;
    if(type==='associateCourse'||type==='associateTeacher')$('#formalAssociationValue').focus();
    if(type.startsWith('writeback'))overlay.querySelector('[data-formal-dialog-close]').focus();
    if(type==='audit'||type==='manualLesson'||type.startsWith('renewal')||type==='smartChangeConflicts') overlay.querySelector('[data-formal-dialog-close]').focus();
  }
  function openAuditLessons(trigger,{hover=false}={}) {
    const {auditCourse,auditStart,auditEnd}=trigger.dataset;
    const course=courses.find(item=>item.id===auditCourse);
    const lessons=state.resultLessons.filter(([date,,id])=>id===auditCourse&&date>=auditStart&&(!auditEnd||date<=auditEnd))
      .sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
    const popover=$('#formalAuditLessons');
    if(popover.matches(':popover-open')) {
      if(popover.anchor===trigger){
        if(!hover&&popover.openedByHover)popover.openedByHover=false;
        else if(!hover)popover.hidePopover();
        return;
      }
      popover.hidePopover();
    }
    popover.anchor=trigger;
    popover.openedByHover=hover;
    popover.innerHTML=`<strong>${escapeHtml(course.name)}</strong><ul>${lessons.map(([date,time])=>`<li>${date}（${auditWeekday(date)}） ${escapeHtml(time)}</li>`).join('')}</ul>`;
    popover.showPopover();
    const anchor=trigger.getBoundingClientRect();
    const right=anchor.right+12;
    const before=anchor.left-popover.offsetWidth-12;
    const beside=right+popover.offsetWidth<=window.innerWidth-12||before>=12;
    const left=beside?(right+popover.offsetWidth<=window.innerWidth-12?right:before):Math.max(12,Math.min(anchor.left,window.innerWidth-popover.offsetWidth-12));
    const top=beside?Math.max(12,Math.min(anchor.top,window.innerHeight-popover.offsetHeight-12)):
      anchor.bottom+8+popover.offsetHeight>window.innerHeight-12?Math.max(12,anchor.top-popover.offsetHeight-8):anchor.bottom+8;
    popover.style.left=`${left}px`;
    popover.style.top=`${top}px`;
  }
  $('#resultPage').addEventListener('submit',event=>{
    const form=event.target;
    if(form.id==='formalAssociationForm'){
      event.preventDefault();
      saveFormalAssociation(form);
    }else if(form.id==='formalManualForm'){
      event.preventDefault();
      saveManualLessons(form);
    }
  });
  $('#resultPage').addEventListener('keydown',event=>{
    const tab=event.target.closest('[data-manual-class-tab]');
    if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const tabs=[...tab.parentElement.querySelectorAll('[data-manual-class-tab]')];
    const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:
      (tabs.indexOf(tab)+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    event.preventDefault();
    tabs[index].click();
    tabs[index].focus();
  });
  $('#resultPage').addEventListener('change',event=>{
    if(event.target.name==='manualScheduleMode'){
      const mode=event.target.value;
      const form=event.target.form;
      form.querySelectorAll('[data-manual-mode]').forEach(field=>{field.hidden=field.dataset.manualMode!==mode;});
      $('#formalManualWeekdays').hidden=mode==='single';
      $('#formalManualDateLabel').textContent=mode==='single'?'上课日期':'开始日期';
    }
    if(event.target.hasAttribute('data-formal-teacher-filter-choice')){
      if(event.target.checked)formalTeacherFilters.add(event.target.value);
      else formalTeacherFilters.delete(event.target.value);
      filterFormalTeacherSchedule();
    }
  });
  $('#resultPage').addEventListener('pointerover',event=>{
    const cell=event.target.closest('[data-schedule-slot]');
    if(cell&&event.pointerType==='mouse'&&!cell.contains(event.relatedTarget))showScheduleDayTip(cell);
    const trigger=event.target.closest('.is-backfilled[data-audit-lessons]');
    if(event.pointerType==='mouse'&&trigger&&!trigger.contains(event.relatedTarget))openAuditLessons(trigger,{hover:true});
  });
  $('#resultPage').addEventListener('pointerout',event=>{
    const cell=event.target.closest('[data-schedule-slot]');
    if(cell&&!cell.contains(event.relatedTarget))hideScheduleDayTip();
    const trigger=event.target.closest('.is-backfilled[data-audit-lessons]');
    const popover=$('#formalAuditLessons');
    if(trigger&&popover?.anchor===trigger&&popover.openedByHover&&!trigger.contains(event.relatedTarget))popover.hidePopover();
  });
  function startAuditBackfill(trigger) {
    const {auditCourse,auditStart,auditEnd,auditMissingMinutes}=trigger.dataset;
    const needed=auditMissingMinutes===''?'—':auditHourFormat.format(Number(auditMissingMinutes)/60)+'课时';
    formalBackfill={courseId:auditCourse,start:auditStart,end:auditEnd||previewEnd(auditStart),needed,addedPicks:new Set(),teacherOrder:[auditCourse,...formalTeacherOrder.filter(id=>id!==auditCourse)]};
    closeFormalDialog();
    renderResultKeepingScheduleScroll();
    const panel=$('.formal-bottom-panel');
    const schedule=$('.formal-teacher-scroll');
    const firstDate=$('[data-schedule-date].formal-backfill-date');
    schedule.scrollLeft=firstDate?firstDate.offsetLeft-$('.formal-teacher-table th').offsetLeft-
      [...$('.formal-teacher-table thead tr').cells].slice(0,3).reduce((width,cell)=>width+cell.offsetWidth,0):0;
    schedule.scrollTop=0;
    panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function closeFormalDialog() {
    if(pendingTimeChange){
      pendingTimeChange=null;
      canConfirmTimeChange=false;
      replanConflictMessage='';
    }
    const overlay=$('#formalDialog');
    if(overlay) {
      const audit=overlay.querySelector('.formal-audit-dialog');
      const addLesson=overlay.querySelector('.formal-add-lesson-drawer');
      overlay.hidden=true;
      overlay.innerHTML='';
      if(audit) $('#formalViewSchedule')?.focus();
      if(addLesson) $('#formalAddLesson')?.focus();
    }
  }
  function restartScheduling() {
    closeFormalDialog();
    clearPendingAnalysis();
    if(renewalPreview){
      renewalExcludedCourses.clear();
      renewalSubmittedRequirements=null;
      const {start,end,mode,text}=currentEducatorRequirementDraft();
      if(educatorRequirementText!==null||flowOrder.renewalPreview||flowSubmission.requirement){
        previousRenewalRequirements={start,end,mode,text,supplements:copyData(requirementHistory())};
      }
      educatorSupplementHistory=[];
      state.supplement='';
      state.files=[];
    }
    state.resultLessons=[];
    state.unassignedLessons=[];
    state.selectedResultLessons.clear();
    state.newPlacedLessons.clear();
    state.pickedSlots.clear();
    formalBackfill=null;
    state.restartingSchedule=true;
    state.completed=false;
    state.draft=null;
    state.aiSnapshot=null;
    state.coursePlans=null;
    state.selected={};
    state.direct={};
    state.multiSpecified={};
    state.teacherRequirements=Object.fromEntries(courses.map(course=>[course.id,defaultTeacherRequirement(course)]));
    state.recommended=false;
    state.activeVersionId=null;
    state.pendingPlanVersionId=null;
    state.currentPlanCreatedAt=null;
    state.requirementConversation=null;
    state.aiAnalysisError='';
    state.homeroomAnalysisResult=null;
    document.body.classList.remove('formal-page-active');
    $('#resultPage').hidden=true;
    $('#orderPage').hidden=false;
    editEducatorRequirements(null,{restart:true});
  }
  window.addEventListener('resize',hideScheduleDayTip);
  document.addEventListener('scroll',event=>{
    hideScheduleDayTip();
    if(event.target?.classList?.contains('formal-teacher-scroll')) hideLessonPopover();
  },true);
  document.addEventListener('keydown',event=>{
    const activeMenu=event.key==='Escape'&&$('[data-formal-menu][aria-expanded="true"]');
    if(activeMenu) {closeFormalMenus();activeMenu.focus();return;}
    if(event.key==='Escape'&&state.lessonConfirm) {closeLessonConfirm();return;}
    const lessonPop=$('#formalLessonPopover');
    if(event.key==='Escape'&&(state.lessonAdjustSource||(lessonPop&&!lessonPop.hidden))) {clearLessonAdjustMode();hideLessonPopover();return;}
    const scheduleOverlay=$('#teacherScheduleDrawer');
    if(scheduleOverlay&&!scheduleOverlay.hidden&&event.key==='Escape') {closeTeacherScheduleDrawer();return;}
    const teacherOverlay=$('#teacherLoadBackdrop');
    if(teacherOverlay&&!teacherOverlay.hidden&&event.key==='Escape') {closeTeacherLoad();return;}
    const overlay=$('#formalDialog');
    if(!overlay||overlay.hidden) return;
    if(event.key==='Escape') {
      const auditLessons=$('#formalAuditLessons:popover-open');
      if(auditLessons) {
        event.preventDefault();
        auditLessons.hidePopover();
        auditLessons.anchor?.focus();
      } else closeFormalDialog();
      return;
    }
    const row=event.target.closest('[data-formal-version-row]');
    if(row&&(event.key==='Enter'||event.key===' ')&&!event.target.closest('button')) {
      event.preventDefault();
      state.pendingPlanVersionId=row.dataset.formalVersionRow;
      openFormalDialog('switch');
    }
  });

  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-formal-menu],#formalTeacherFilterMenu'))closeFormalMenus();
    if(!event.target.closest('.formal-lesson-popover')&&!event.target.closest('#formalLessonConfirm')&&!event.target.closest('[data-lesson-slot]')) hideLessonPopover();
    if(event.target.closest('[data-schedule-slot]'))hideScheduleDayTip();
    if(event.target.id==='formalLessonConfirm') {closeLessonConfirm();return;}
    if(event.target.id==='flowRequirementsOverlay') {closeRequirementReview();return;}
    if(event.target.id==='teacherScheduleDrawer') {closeTeacherScheduleDrawer();return;}
    if(event.target.id==='teacherLoadBackdrop') {closeTeacherLoad();return;}
    if(event.target.id==='modalBackdrop'&&event.target.classList.contains('flow-drawer-backdrop')) {closeWizard();return;}
    const dateControl=event.target.closest('.order-date-controls .order-date-item');
    if(dateControl&&event.target.tagName!=='INPUT') {
      const input=dateControl.querySelector('input[type="date"]');
      if(input&&!input.disabled) {
        event.preventDefault();
        try { input.showPicker(); } catch { input.focus(); }
      }
      return;
    }
    if(!event.target.closest('.teacher-style-select')) {
      document.querySelectorAll('.teacher-style-menu').forEach(item=>item.hidden=true);
      document.querySelectorAll('[data-open-teacher-styles]').forEach(item=>item.setAttribute('aria-expanded','false'));
    }
    const versionRow=event.target.closest('[data-formal-version-row]');
    if(versionRow&&!event.target.closest('button')) {state.pendingPlanVersionId=versionRow.dataset.formalVersionRow;openFormalDialog('switch');return;}
    const sideToggle=event.target.closest('#formalSideToggle');
    if(sideToggle) {setScheduleSidebar(false);$('#formalViewOrderInfo')?.focus();return;}
    const popButton=event.target.closest('[data-lesson-action]');
    if(popButton) {
      const key=$('#formalLessonPopover')?.dataset.key||'';
      if(popButton.dataset.lessonAction==='delete') openLessonConfirm('delete',key,'');
      else setLessonAdjustMode(key);
      return;
    }
    const confirmButton=event.target.closest('[data-lesson-confirm]');
    if(confirmButton) {if(confirmButton.dataset.lessonConfirm==='ok') applyLessonConfirm(); else closeLessonConfirm();return;}
    if(event.target.closest('[data-lesson-adjust-cancel]')) {clearLessonAdjustMode();hideLessonPopover();return;}
    const lessonCell=event.target.closest('[data-lesson-slot]');
    if(lessonCell) {
      const key=lessonCell.dataset.lessonSlot;
      if(state.lessonAdjustSource) {if(key!==state.lessonAdjustSource) openLessonConfirm('swap',state.lessonAdjustSource,key);}
      else openLessonPopover(key,lessonCell);
      return;
    }
    const emptyCell=event.target.closest('[data-empty-slot]');
    if(emptyCell&&state.lessonAdjustSource) {openLessonConfirm('move',state.lessonAdjustSource,emptyCell.dataset.emptySlot);return;}
    const slotCell=event.target.closest('[data-teacher-slot]');
    if(slotCell) {toggleTeacherSlot(slotCell.dataset.teacherSlot);return;}
    const button=event.target.closest('button');
    if(pickerTipAnchor&&button!==pickerTipAnchor&&!event.target.closest('#teacherPickerTip'))hidePickerTip();
    if(!button)return;
    if(button.hasAttribute('data-confirm-consult-approval-wait')){
      const plan=consultPlanPayload(generateStrategyLessons());
      notifyConsultParent({type:'consult-preview-awaiting-approval',...plan});
      return;
    }
    if(button.hasAttribute('data-picker-dialog-close')) {$('#teacherPickerDialog').close();return;}
    if(button.hasAttribute('data-supplement-coverage')){
      continueAfterStudentCoverage=null;
      $('#teacherPickerDialog').close();
      editEducatorRequirements();
      return;
    }
    if(button.hasAttribute('data-confirm-student-coverage')){
      const proceed=continueAfterStudentCoverage;
      continueAfterStudentCoverage=null;
      $('#teacherPickerDialog').close();
      proceed?.();
      return;
    }
    if(button.hasAttribute('data-confirm-coverage')){
      const dialog=$('#teacherPickerDialog');
      const acceptedPlan=dialog.dataset.coveragePlan;
      dialog.close();
      generateSchedule(acceptedPlan);
      return;
    }
    if(button.hasAttribute('data-retry-order-approval')){openOrderApprovalRetry(button.dataset.retryOrderApproval);return;}
    if(button.hasAttribute('data-submit-order-approval-retry')){submitOrderApprovalRetry(button.dataset.submitOrderApprovalRetry);return;}
    if(button.hasAttribute('data-return-order-approvals')){showOrderApprovalResults();return;}
    if(button.dataset.pickerAction){handlePickerAction(button);return;}
    if(button.id==='viewFlowRequirements') {openCombinedRequirementReview();return;}
    if(button.dataset.consultReviewSection){
      if(button.hidden||button.getAttribute('aria-pressed')==='true')return;
      discardRequirementReviewEdits();
      const section=button.dataset.consultReviewSection;
      if(section==='requirements'||section==='analysis')openRequirementReview({section});
      else if(section==='teachers')openTeacherRequirementsReview();
      else openTeacherStrategyReview();
      button.focus({preventScroll:true});
      return;
    }
    if(button.id==='viewTeacherStrategy'&&inTeacherSelection()){
      if($('.wizard').dataset.loading!=='true')openCombinedRequirementReview();
      return;
    }
    if(button.id==='viewTeacherStrategy') {
      if($('.wizard').dataset.loading!=='true')openTeacherStrategyReview();
      return;
    }
    if(button.id==='viewTeacherRequirements') {openTeacherRequirementsReview();return;}
    if(button.id==='viewOrderApprovalResults'||button.id==='formalViewApproval'){showOrderApprovalResults();return;}
    if(button.hasAttribute('data-educator-teacher-method')){
      const {courseId,educatorTeacherMethod}=button.dataset;
      if(button.getAttribute('aria-pressed')==='true')return;
      delete state.selected[courseId];
      if(educatorTeacherMethod==='specified')educatorSpecifiedCourses.add(courseId);
      else {
        educatorSpecifiedCourses.delete(courseId);
        setSpecifiedChoices(courseId,[]);
      }
      if(state.step===3)renderTeachers();
      else renderAnalysis();
      $(`[data-course-id="${courseId}"][data-educator-teacher-method="${educatorTeacherMethod}"]`)?.focus();
      return;
    }
    if(button.hasAttribute('data-edit-educator-requirements')) {editEducatorRequirements();return;}
    if(button.hasAttribute('data-remove-educator-supplement-file')){
      educatorSupplementFiles.splice(Number(button.dataset.removeEducatorSupplementFile),1);
      renderEducatorSupplementFiles();
      return;
    }
    if(button.hasAttribute('data-confirm-educator-requirements')) {
      if(changeAnalysisReview)retryLessonChangeAnalysis();
      else regenerateEducatorRequirements();
      return;
    }
    if(button.hasAttribute('data-manual-analysis')){
      if(!canStartManualAnalysis()||$('.wizard').dataset.loading==='true')return;
      if(smartReplan){
        if(!window.confirm('取消重排会取消原课程，释放课时与时段，确认取消重排？'))return;
        courses.forEach((course,index)=>{
          const teacher=course.history.find(([,relation])=>relation==='历史')?.[0]||lessonChange.groups[index]?.teacher;
          if(teacher&&!state.direct[course.id])state.selected[course.id]=teacher;
        });
      }
      const values=educatorRequirementDraft;
      const start=$('[data-educator-analysis-date="start"]')?.value||values?.start;
      if(start)orderDates.start=start;
      if(values?.mode){
        state.orderEndRule=values.mode;
        orderDates.end=values.mode===endRules[1]?'':values.end||orderDates.end;
      }
      const input=$('#educatorRequirementSupplement');
      const text=input?.value.trim()||'';
      if(renewalPreview&&input?.dataset.requirementField==='text'){
        if(text)educatorRequirementText=text;
      }else if(text||educatorSupplementFiles.length){
        recordEducatorSupplement(text,educatorSupplementFiles,educatorAnalysisIssues.join('\n'));
        educatorRequirementDraft.reply='';
        educatorSupplementFiles=[];
      }
      openManualScheduling();
      return;
    }
    if(button.hasAttribute('data-cancel-educator-strategy')) {
      discardRequirementReviewEdits();
      openTeacherStrategyReview();
      return;
    }
    if(button.hasAttribute('data-confirm-educator-strategy')){
      const error=validateDraft();
      if(error){notify(error);return;}
      const previousStrategy=educatorStrategyEdit;
      educatorStrategyEdit=null;
      if(educatorOrderAnalysis){
        state.editing=false;
        editEducatorRequirements(previousStrategy);
        return;
      }
      state.aiSnapshot={global:globalAnalysisSummary(),courses:Object.fromEntries(courses.map(course=>[course.id,state.draft.courses[course.id].map(segment=>`${segment.frequency}，${segment.time}`).join('；')]))};
      applyEducatorStrategy({showStrategy:true});
      notify('已更新'+strategyLabel);
      return;
    }
    if(button.hasAttribute('data-edit-educator-strategy')||sharedTeacherSelection&&button.hasAttribute('data-edit-strategy-from-teachers')){
      educatorStrategyEdit={draft:copyData(state.draft),dirty:state.dirty,editing:state.editing};
      beginCourseStrategyEditing();
      openTeacherStrategyReview();
      return;
    }
    if(button.hasAttribute('data-strategy-supplement')) {openTeacherSupplementReview();return;}
    if(button.hasAttribute('data-edit-strategy-from-teachers')) {
      closeRequirementReview();
      state.strategyEditSnapshot=copyData({draft:state.draft,direct:state.direct,multiSpecified:state.multiSpecified,selected:state.selected});
      state.strategyEditDirty=state.dirty;
      state.strategyEditFromTeachers=true;
      beginCourseStrategyEditing();
      openWizard(2);
      return;
    }
    if(button.hasAttribute('data-cancel-strategy-edit')) {cancelTeacherStrategyEdit();return;}
    if(button.id==='closeTeacherSupplement') {closeRequirementReview();return;}
    if(button.id==='saveTeacherSupplement') {
      const value=$('#teacherDirectSupplement')?.value.trim();
      if(!value) {notify('请先填写补充排课要求');return;}
      if(window.requestSchedulingAnalysis&&flowSubmission){
        closeRequirementReview();
        editEducatorRequirements();
        $('#educatorRequirementSupplement').value=value;
        if(changeAnalysisReview)retryLessonChangeAnalysis();
        else regenerateEducatorRequirements();
        return;
      }
      const demoRecord=window.startDemoSchedulingAnalysis(flowSubmission||{},{
        scene:isChangeFormalOrder?'change':'initial',change:lessonChange||flowOrder.change,
        supplements:[...requirementHistory(),{text:value,analysis:state.aiSnapshot?.global}]
      });
      if(!demoAnalysis.demoAnalysisMatch(demoRequirementKind(),value)){
        demoRecord('NOT_PASS',{analysis_status:'NOT_PASS',confirmation_message:demoAnalysis.demoAnalysisFailure});
        closeRequirementReview();
        editEducatorRequirements();
        educatorAnalysisPassed=false;
        educatorAnalysisIssues=[demoAnalysis.demoAnalysisFailure];
        rememberPendingAnalysis();
        renderEducatorRequirementPage();
        return;
      }
      recordEducatorSupplement(value,[],state.aiSnapshot?.global);
      state.supplement=[state.supplement.trim(),value].filter(Boolean).join('\n');
      closeRequirementReview();
      setAnalysisLoading(()=>{
        finishAiAnalysis(2);
        demoRecord('PASS',{analysis_status:'PASS',strategy:state.draft});
        notify('已更新排课策略，请核对分析结果');
      });
      return;
    }
    if(button.hasAttribute('data-fill-direct-teacher')) {$('#teacherDirectName').value=button.dataset.fillDirectTeacher;return;}
    if(button.hasAttribute('data-save-direct-teacher')) {
      const id=button.dataset.saveDirectTeacher;
      const teacher=resolveSpecifiedTeacher($('#teacherDirectName')?.value||'');
      if(!teacher) {notify('请选择已有老师，或填写老师姓名(工号)');return;}
      if(!canSelectTeacher(courses.find(course=>course.id===id),teacher))return;
      setSpecifiedChoices(id,[...specifiedChoices(id),teacher]);
      pickerData=null;
      pickerClosedCourses.delete(id);
      closeRequirementReview();renderTeachers();
      notify(`已指定 ${plainName(teacher)} 为本课程老师`);
      return;
    }
    if(button.hasAttribute('data-clear-direct-teacher')) {
      const id=button.dataset.clearDirectTeacher;
      setSpecifiedChoices(id,[]);
      pickerData=null;
      pickerClosedCourses.delete(id);
      closeRequirementReview();renderTeachers();
      notify('已取消本课程指定老师');
      return;
    }
    if(button.id==='closeFlowRequirements'||button.id==='closeFlowRequirementsFooter') {
      if(analysisReviewPreview)window.parent.postMessage({kind:'analysis-review-close'},location.origin);
      else closeRequirementReview();
      return;
    }
    if(button.hasAttribute('data-order-end-rule')) {state.orderEndRule=button.dataset.orderEndRule;refreshSupplement();return;}
    if(button.hasAttribute('data-close-teacher-schedule')) {closeTeacherScheduleDrawer();return;}
    if(button.hasAttribute('data-query-teacher-schedule')) {queryTeacherSchedule();return;}
    if(button.hasAttribute('data-export-teacher-schedule')) {exportTeacherSchedule(button.dataset.exportTeacherSchedule);return;}
    if(button.hasAttribute('data-choose-educator-supplement')) {$('#educatorSupplementFiles')?.click();return;}
    if(button.hasAttribute('data-choose-supplement')) {$('#fileInput')?.click();return;}
    if(button.hasAttribute('data-remove-supplement-file')) {
      state.files.splice(Number(button.dataset.removeSupplementFile),1);
      refreshSupplement();
      return;
    }
    if(button.hasAttribute('data-view-teacher-load')) {openTeacherLoad(button.dataset.viewTeacherLoad);return;}
    if(button.hasAttribute('data-close-teacher-load')) {closeTeacherLoad();return;}
    if(button.hasAttribute('data-teacher-load-year')) {teacherLoadView.year+=Number(button.dataset.teacherLoadYear);renderTeacherLoad();return;}
    if(button.hasAttribute('data-toggle-teacher-tags')) {teacherLoadView.showTags=!teacherLoadView.showTags;renderTeacherLoad();return;}
    if(button.hasAttribute('data-open-teacher-styles')&&state.teacherRequirementDrafts) {
      const menu=button.nextElementSibling;
      const opening=menu.hidden;
      document.querySelectorAll('.teacher-style-menu').forEach(item=>item.hidden=true);
      document.querySelectorAll('[data-open-teacher-styles]').forEach(item=>item.setAttribute('aria-expanded','false'));
      menu.hidden=!opening;
      button.setAttribute('aria-expanded',String(opening));
      return;
    }
    if(button.hasAttribute('data-toggle-teacher-style')&&state.teacherRequirementDrafts) {
      const courseId=button.closest('[data-teacher-requirement-course]')?.dataset.teacherRequirementCourse;
      if(!courseId) return;
      const style=button.dataset.toggleTeacherStyle;
      const styles=state.teacherRequirementDrafts[courseId].styles;
      const index=styles.indexOf(style);
      if(index<0) styles.push(style);
      else styles.splice(index,1);
      button.classList.toggle('is-selected',index<0);
      button.setAttribute('aria-pressed',String(index<0));
      button.closest('.teacher-style-select').querySelector('[data-teacher-style-display]').textContent=styles.length?styles.join('、'):'不限';
      return;
    }
    if(button.hasAttribute('data-edit-teacher-requirements')) {
      editTeacherRequirements();
      return;
    }
    if(button.hasAttribute('data-remove-teacher-designation')&&state.teacherRequirementDrafts) {
      const id=button.dataset.removeTeacherDesignation;
      if(!specifiedChoices(id).length)return;
      pendingTeacherDesignationRemovals.add(id);
      openTeacherRequirementsReview(id);
      return;
    }
    if(button.hasAttribute('data-cancel-teacher-requirements')) {
      discardRequirementReviewEdits();
      openTeacherRequirementsReview();
      return;
    }
    if(button.hasAttribute('data-save-teacher-requirements')) {
      if(!state.teacherRequirementDrafts) return;
      const scrollTop=$('#wizardBody').scrollTop;
      state.teacherRequirements=state.teacherRequirementDrafts;
      for(const id of pendingTeacherDesignationRemovals){
        educatorSpecifiedCourses.delete(id);
        pickerClosedCourses.delete(id);
        setSpecifiedChoices(id,[]);
      }
      saveMatchingReview();
      closeRequirementReview();
      setLoading('正在重新推荐排课老师','按照所有课程更新后的老师要求，重新筛选并核对周期覆盖…',()=>{
        const removedSelections=refreshTeacherRecommendations();
        if(!inTeacherSelection()){
          state.recommended=true;
          openWizard(3);
        }
        $('#wizardBody').scrollTop=scrollTop;
        $('#viewTeacherStrategy')?.focus({preventScroll:true});
        notify(removedSelections?`已重新推荐老师；${removedSelections}门课程的原选老师不再符合要求，已取消选择`:'所有课程的老师要求已更新，推荐结果已刷新');
      });
      return;
    }
    if(button.matches('[data-add-global-stage],[data-remove-global-stage]')) {changeGlobalStages(button);return;}
    if(button.hasAttribute('data-add-strategy')) {addCourseStrategy(button.dataset.addStrategy);return;}
    if(button.hasAttribute('data-delete-strategy')) {deleteCourseStrategy(button.dataset.deleteStrategy,Number(button.dataset.strategyIndex));return;}
    if(button.hasAttribute('data-add-unavailable-time')) {
      const module=button.closest('[data-strategy-limits]');
      module.querySelector('[data-unavailable-time-list]').insertAdjacentHTML('beforeend',unavailableTimeRow({dateFrom:'',dateTo:'',weekdays:[],allDay:false,startTime:'',endTime:''}));
      syncUnavailableTimeRules(module);
      return;
    }
    if(button.hasAttribute('data-remove-unavailable-time')) {
      const module=button.closest('[data-strategy-limits]');
      button.closest('[data-unavailable-time-row]').remove();
      syncUnavailableTimeRules(module);
      return;
    }
    if(button.id==='formalSavePlan') {
      openFormalDialog('save');
      $('#formalPlanRemark')?.focus();
      return;
    }
    if(button.hasAttribute('data-formal-menu')) {
      const open=button.getAttribute('aria-expanded')!=='true';
      closeFormalMenus(open?button:null);
      if(open) {
        const menu=document.getElementById(button.getAttribute('aria-controls'));
        menu.hidden=false;
        const headerBottom=$('.prototype-global-nav')?.getBoundingClientRect().bottom||0;
        menu.classList.toggle('opens-above',button.getBoundingClientRect().top-headerBottom>=menu.offsetHeight+8);
        button.setAttribute('aria-expanded','true');
      }
      return;
    }
    if(button.hasAttribute('data-formal-multimedia-floor')){
      formalMultimediaFloor=button.dataset.formalMultimediaFloor;
      const trigger=$('#formalMultimediaPreference');
      trigger.dataset.selected='true';
      trigger.querySelector('.formal-multimedia-label').textContent=multimediaLabel(formalMultimediaFloor);
      $('#formalMultimediaMenu').querySelectorAll('button').forEach(option=>option.setAttribute('aria-pressed',String(option===button)));
      trigger.focus({preventScroll:true});
      return;
    }
    if(button.id==='formalRestartSchedule') {
      openFormalDialog('restart');
      return;
    }
    if(button.hasAttribute('data-formal-restart-confirm')) {restartScheduling();return;}
    if(button.hasAttribute('data-formal-save-confirm')) {
      const remark=$('#formalPlanRemark')?.value.trim()||'';
      const applyRenewalSlots=renewalPreview&&state.pickedSlots.size>0;
      if(applyRenewalSlots)commitRenewalSchedule(scheduleWithPickedSlots().lessons);
      const {version,persisted,created}=saveCurrentResultVersion(remark);
      if(renewalPreview&&persisted)saveRenewalOperationPlan();
      if(applyRenewalSlots)renderResultKeepingScheduleScroll();
      const switchButton=$('#formalSwitchPlan');
      if(switchButton) switchButton.disabled=false;
      closeFormalDialog();
      notify(persisted?`方案${version.planNo}已${created?'保存，可在切换排课方案中查看':'更新保存时间'}`:'当前方案仅保存在此页面，浏览器未允许持久保存');
      return;
    }
    if(button.id==='formalSwitchPlan') {openFormalDialog('switch');return;}
    if(button.hasAttribute('data-audit-lessons')) {openAuditLessons(button);return;}
    if(button.hasAttribute('data-audit-backfill')) {startAuditBackfill(button);return;}
    if(button.hasAttribute('data-close-audit-backfill')) {
      for(const key of formalBackfill.addedPicks)state.pickedSlots.delete(key);
      formalBackfill=null;
      renderResultKeepingScheduleScroll();
      return;
    }
    if(button.hasAttribute('data-confirm-time-change-conflict')){
      if(!pendingTimeChange||!canConfirmTimeChange)return;
      const submission=pendingTimeChange;
      closeFormalDialog();
      notifyHomeroomSupplement('homeroom-change-submit',{...submission,conflictsConfirmed:true});
      return;
    }
    if(button.hasAttribute('data-formal-dialog-close')) {closeFormalDialog();return;}
    if(button.hasAttribute('data-formal-result-id')) {openFormalDialog('resultPreview',button.dataset.formalResultId);return;}
    if(button.hasAttribute('data-formal-result-back')) {openFormalDialog('switch');return;}
    if(button.hasAttribute('data-formal-switch-confirm')) {
      const version=state.versions.find(item=>item.id===state.pendingPlanVersionId);
      if(!version) {notify('请先选择排课方案');return;}
      restoreResultSnapshot(version.snapshot);
      state.currentPlanCreatedAt=version.createdAt;
      state.activeVersionId=version.id;
      renderResult(true);
      notify(`已切换至方案${version.planNo}`);
      return;
    }
    if(button.id==='formalAssociateCourse'||button.id==='formalAssociateTeacher') {
      if(!canAssociateSelectedLessons())return;
      openFormalDialog(button.id==='formalAssociateTeacher'?'associateTeacher':'associateCourse');
      return;
    }
    if(button.dataset.classWriteback){
      openFormalDialog(button.dataset.classWriteback);
      return;
    }
    if(button.hasAttribute('data-writeback-tab')){
      const dialog=button.closest('.formal-writeback-dialog');
      dialog.querySelectorAll('[role="tab"]').forEach(tab=>tab.setAttribute('aria-selected',String(tab===button)));
      dialog.querySelectorAll('[role="tabpanel"]').forEach(panel=>{panel.hidden=panel.id!==button.getAttribute('aria-controls');});
      return;
    }
    if(button.hasAttribute('data-manual-class-tab')){
      const group=manualLessonGroups.find(entry=>String(entry.index)===button.dataset.manualClassTab);
      if(!group)return;
      for(const tab of button.parentElement.querySelectorAll('[data-manual-class-tab]')){
        tab.setAttribute('aria-selected',String(tab===button));
        tab.tabIndex=tab===button?0:-1;
      }
      const panel=$('#formalManualClassInfo');
      panel.setAttribute('aria-labelledby',button.id);
      panel.innerHTML=manualLessonClassInfo(group);
      $('#formalManualForm').dataset.classIndex=group.index;
      return;
    }
    if(button.id==='formalAddLesson'){openFormalDialog('manualLesson');return;}
    if(button.id==='renewalGeneratePlan'){
      const {lessons}=scheduleWithPickedSlots();
      const error=previewPlanError(lessons);
      if(error){notify(error);return;}
      commitRenewalSchedule(lessons);
      syncPickerApprovalPreplan(lessons);
      button.disabled=true;
      notifyHomeroomSupplement('homeroom-renewal-ready',{
        snapshot:{...resultSnapshot(),generatedAt:new Date().toISOString()},
        operation:{action:'生成续排方案'}
      });
      return;
    }
    if(button.id==='renewalChooseTeacher') {
      if(homeroomScheduleView)openOperationTeacherDrawer(button);
      else if(state.draft)openTeacherSelection();
      else openEducatorRequirementPage();
      return;
    }
    if(button.id==='renewalFindLessons') {
      const available=$('.formal-teacher-slot.is-available, .formal-teacher-slot.is-backfill');
      if(available)available.scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'});
      else notify('当前教师日程暂无可用课次');
      return;
    }
    if(button.id==='renewalClearEmptyLessons'){
      if(!state.unassignedLessons.length){notify('当前方案暂无空白课次');return;}
      state.unassignedLessons.forEach(row=>state.selectedResultLessons.delete(formalLessonKey(row)));
      state.unassignedLessons=[];
      renderResultKeepingScheduleScroll();
      notify('已清除空白课次');
      return;
    }
    if(button.id==='renewalToggleBatch'||button.id==='renewalSelectAll') {
      const selectAll=button.id==='renewalSelectAll';
      if(!selectAll)state.planBatchClosed=!state.planBatchClosed;
      const checked=selectAll&&button.getAttribute('aria-pressed')==='false';
      state.selectedResultLessons.clear();
      for(const choice of $('#resultPage').querySelectorAll('[data-select-result-lesson]')) {
        choice.checked=checked;
        if(checked)state.selectedResultLessons.add(choice.dataset.selectResultLesson);
      }
      syncPlanBatchControls();
      return;
    }
    if(button.hasAttribute('data-reset-formal-teacher-filter')){
      formalTeacherFilters.clear();
      filterFormalTeacherSchedule();
      return;
    }
    if(button.hasAttribute('data-formal-add-teacher')){
      if(homeroomScheduleView)openOperationTeacherDrawer(button,button.dataset.formalAddTeacher);
      else notify('添加教师需接入教师选择与日程数据');
      return;
    }
    if(button.hasAttribute('data-manual-custom-add')) {
      $('#formalManualCustomSlots').insertAdjacentHTML('beforeend','<div data-manual-custom><input type="time" step="900" aria-label="自定义开始时间"><span>至</span><input type="time" step="900" aria-label="自定义结束时间"><button type="button" data-manual-custom-remove aria-label="移除时段">×</button></div>');
      $('#formalManualCustomSlots').lastElementChild.querySelector('input').focus();
      return;
    }
    if(button.hasAttribute('data-manual-custom-remove')){button.closest('[data-manual-custom]').remove();return;}
    if(button.hasAttribute('data-add-time-slot')) {
      const control=button.closest('[data-time-control]');
      const group=button.closest('[data-time-group]');
      const kind=button.dataset.addTimeSlot;
      const list=group.querySelector('[data-time-slot-list]');
      const first=list.firstElementChild;
      if(kind==='range'&&list.childElementCount===1&&!selectedStrategyDays(first).length&&
        isFullStrategyDay(first.querySelector('[data-time-start]').value,first.querySelector('[data-time-end]').value)){
        first.remove();
      }
      const used=selectedStrategyDays(group);
      const weekday=weekdayLabels.find(day=>!used.includes(day))||'周一';
      list.insertAdjacentHTML('beforeend',timeSlotRow({type:'优先',weekdays:kind==='range'?[]:[weekday],allDay:false,start:'08:20',end:'10:20'},kind));
      syncTimeControl(control);
      return;
    }
    if(button.hasAttribute('data-remove-time-slot')) {
      const control=button.closest('[data-time-control]');
      const row=button.closest('[data-time-slot-row]');
      const list=row.parentElement;
      const restoreDefault=row.dataset.timeKind==='range'&&list.childElementCount===1;
      row.remove();
      if(restoreDefault)list.innerHTML=timeSlotRow(defaultStrategyRange,'range');
      syncTimeControl(control);
      return;
    }
    if(button.hasAttribute('data-reject-package')||button.id==='educatorRejectOrder'&&!button.hidden){
      const index=button.dataset.rejectPackage;
      const child=index===undefined?null:packageAssignment.children(flowOrder).find(child=>child.packageIndex===Number(index));
      if(index!==undefined&&(!child||!packageAssignment.canDetach(flowOrder,Number(index))))return;
      const dialog=$('#educatorRejectOrderDialog');
      if(child)dialog.dataset.packageIndex=index;
      else delete dialog.dataset.packageIndex;
      const input=$('#educatorOrderRejectReason');
      input.value='';
      input.setCustomValidity('');
      $('#educatorRejectOrderTitle').textContent=child?'驳回排课单 · '+child.course:
        packageAssignment.combined(flowOrder)?'驳回组合排课单':'驳回排课单';
      dialog.showModal();
      input.focus();
      return;
    }
    if(button.hasAttribute('data-close-order-reject')){$('#educatorRejectOrderDialog').close();return;}
    if(button.id==='packageDetailAssign'||button.hasAttribute('data-assign-package')||button.id==='selfClassAssign') {
      const index=button.hasAttribute('data-assign-package')?Number(button.dataset.assignPackage):null;
      if(!window.openEducatorOrderAssignment([flowOrder],{packageIndex:index,onAssigned:assigned=>{
        if(!packageAssignment.combined(flowOrder))Object.assign(flowOrder,packageAssignment.apply(flowOrder));
        renderOrder();
        window.refreshEducatorPendingCounts?.();
        notify(assigned?`已分配 ${assigned} 张排课单`:'暂无待分配排课单');
      }}))notify('暂无待分配排课单');
      return;
    }
    if(button.id==='restartScheduling'){restartScheduling();return;}
    if(button.id==='startScheduling'||button.id==='manualScheduling') {
      const manual=button.id==='manualScheduling';
      if(!canScheduleOrder())return;
      if(!manual&&homeroomNewOrder&&homeroomOrderDetail&&!homeroomScheduling&&!flowOrder.heldSlotPlan){
        notifyHomeroomOrder('homeroom-order-schedule-open');
        return;
      }
      if(!scopedCombinedScheduling&&packageAssignment.combined(flowOrder)) {openCombinedScheduling(manual);return;}
      const types=flowOrder.change?.types||[];
      if(types.length&&types.every(type=>type==='取消课节')&&window.classChangeOrders.read().some(order=>order.id===flowOrder.id)){
        if(window.confirm('确认完成本次课节取消？')){
          window.classChangeOrders.finish(flowOrder.id,[]);
          notify('取消课节变更单已完成');
        }
        return;
      }
      if(flowOrder.heldSlotPlan&&!manual){openHeldSlotSchedule();return;}
      if(manual){openManualScheduling();return;}
      if(educatorTeacherFlow){openEducatorRequirementPage();return;}
      if(state.draft) {
        state.editing=false;
        openWizard(2);
        return;
      }
      if(strategyAnalysisStatus==='SUCCESS') {finishAiAnalysis(2,{useSubmitted:true});return;}
      state.aiAnalysisError=strategyAnalysisStatus==='BUSINESS_FAILED'
        ?(flowOrder?.strategyAnalysis?.reason||flowOrder?.precheckIssues?.join('；')||'AI分析未生成可用策略，请补充排课要求后重新提交。')
        :'';
      openWizard(1);
      if(strategyAnalysisStatus==='TECHNICAL_FAILED') notify('AI分析暂不可用，请重新提交分析');
      return;
    }
    if(button.id==='formalBack'||button.id==='formalCancel') {
      if(homeroomScheduling){notifyHomeroomOrder('homeroom-order-detail-close');return;}
      if(scopedCombinedScheduling) {history.back();return;}
      if(homeroomSupplement){
        if(renewalPreview){
          const hasTeacher=Object.values(state.selected).some(Boolean)||Object.values(state.direct).some(Boolean);
          saveRenewalProgress(state.resultLessons.length||hasTeacher?'schedule':educatorAnalysisPassed?'teachers':'analysis');
        }
        notifyHomeroomSupplement('homeroom-supplement-close');return;
      }
      if(consultPlanEdit||flowOrder.openConsultManual){
        notifyConsultParent({type:'consult-preview-close',consultId:flowOrder.consultId});
        return;
      }
      document.body.classList.remove('formal-page-active');$('#resultPage').hidden=true;
      if(consultPreview)openWizard(state.planMode==='人工排课'?1:3);
      else $('#orderPage').hidden=false;
      return;
    }

    if(button.hasAttribute('data-conflict-page')){
      conflictPage=Number(button.dataset.conflictPage);
      openFormalDialog('smartChangeConflicts');
      return;
    }
    if(button.hasAttribute('data-conflict-sort')){
      conflictDescending=!conflictDescending;
      conflictPage=1;
      openFormalDialog('smartChangeConflicts');
      return;
    }
    if(button.id==='formalCheckSmartChangeConflicts'||button.id==='formalSmartChangeConflictDetails'){
      conflictKind='';
      conflictPage=1;
      openFormalDialog('smartChangeConflicts');return;
    }
    if(button.id==='formalViewSchedule') {
      if(renewalPreview&&!state.draft)notify('请先生成排课方案');
      else openFormalDialog('audit');
      return;
    }
    if(button.id==='formalRefresh') {
      activeSlotLocks=window.studentSlotLocks.active();
      renderResultKeepingScheduleScroll();
      $('#formalRefresh')?.focus({preventScroll:true});
      notify('排课数据已更新');
      return;
    }
    if(button.id==='formalViewOrderInfo') {setScheduleSidebar(state.sideCollapsed);return;}
    if(button.id==='formalToggleTeaching') {
      state.teacherPanelCollapsed=!state.teacherPanelCollapsed;
      $('#formalTeacherWorkContent').hidden=state.teacherPanelCollapsed;
      button.setAttribute('aria-expanded',String(!state.teacherPanelCollapsed));
      button.setAttribute('aria-label',state.teacherPanelCollapsed?'展开教师排课':'收起教师排课');
      return;
    }
    if(button.id==='formalViewConsult') { window.openEducatorLinkedConsults?.();return; }
    if(button.id==='formalViewRenewal') { window.openEducatorLinkedRenewals?.();return; }
    if(button.id==='formalExportTeacherSchedule') {Object.assign(teacherScheduleView,{teacher:'',timezone:'Asia/Shanghai',queried:false});renderTeacherScheduleDrawer();return;}
    if(button.id==='formalStudentPreview') {openFormalDialog('studentPreview');return;}
    if(lessonChange&&(button.id==='formalFinish'||button.id==='formalSubmit')){
      if(state.unassignedLessons.length){notify('请先关联课程或清除空白课次');return;}
      if(completedSmartChange){openFormalDialog('audit');return;}
      const {lessons}=scheduleWithPickedSlots();
      if(batchManualTimeChange&&lessons.length===state.changeLessons.length&&lessons.every(item=>
        state.changeLessons.some(original=>formalLessonKey(original)===formalLessonKey(item)))){
        notify('请至少修改一节课的日期或时段');
        return;
      }
      const teachers=Object.fromEntries(courses.map(course=>[course.id,selectedTeacher(course)]));
      if(lessons.some(([, ,id, ,teacher])=>{
        const specified=specifiedChangeTeacher(id);
        return specified&&(teacher||teachers[id])!==specifiedChangeTeacherName(specified);
      })){
        notify('请使用指定老师，或返回修改指定信息。');
        return;
      }
      submitHomeroomChange({lessons,teachers});
      return;
    }
    if(button.id==='renewalOperationLog'){openFormalDialog('renewalOperationLog');return;}
    if(button.hasAttribute('data-renewal-formal-order')){
      notifyHomeroomSupplement('homeroom-renewal-open-order',{id:button.dataset.renewalFormalOrder});
      return;
    }
    if(renewalPreview&&button.id==='formalFinish'){
      if(renewalLaunching)return;
      renewalExcludedCourses.clear();
      renewalDraftPackageLinks.clear();
      prepareRenewalFormalLaunch();
      return;
    }
    if(renewalPreview&&(button.id==='renewalChooseEducatorCourses'||button.id==='renewalEducatorBack')){
      openFormalDialog(button.id==='renewalChooseEducatorCourses'?'renewalEducatorCourses':'renewalTeacherIssues');
      return;
    }
    if(renewalPreview&&button.id==='renewalSubmitEducatorOrder'){
      const courseIds=[...$('#formalDialog').querySelectorAll('[data-renewal-educator-course]:checked')].map(field=>field.value);
      if(!courseIds.length||renewalEducatorRequestId)return;
      renewalEducatorRequestId='renewal-educator-'+crypto.randomUUID();
      renewalEducatorCourses=courseIds;
      button.disabled=true;
      notifyHomeroomSupplement('homeroom-renewal-submit-educator',{courseIds,snapshot:resultSnapshot(),requestId:renewalEducatorRequestId});
      return;
    }
    if(renewalPreview&&button.dataset.renewalExcludeCourse){
      const fields=[...$('#formalDialog').querySelectorAll('[data-renewal-package-course]')];
      for(const field of fields)renewalDraftPackageLinks.set(field.dataset.renewalPackageCourse,field.value);
      renewalExcludedCourses.add(button.dataset.renewalExcludeCourse);
      prepareRenewalFormalLaunch();
      return;
    }
    if(renewalPreview&&button.id==='renewalModifyPlan'){
      closeFormalDialog();
      $('#renewalChooseTeacher')?.focus();
      return;
    }
    if(renewalPreview&&(button.id==='renewalRetryFormal'||button.id==='renewalConvertLessons')){
      prepareRenewalFormalLaunch({convert:true});
      return;
    }
    if(renewalPreview&&button.id==='renewalReanalyzeFormal'){
      const packages=Object.fromEntries(renewalActiveCourses().map(course=>[course.id,renewalLinkedPackage(course)]));
      notifyHomeroomSupplement('homeroom-renewal-reanalyze',{packages,snapshot:resultSnapshot()});
      closeFormalDialog();
      return;
    }
    if(renewalPreview&&button.id==='renewalSavePackages'){
      const fields=[...$('#formalDialog').querySelectorAll('[data-renewal-package-course]')];
      if(!fields.every(field=>field.reportValidity()))return;
      button.disabled=true;
      notifyHomeroomSupplement('homeroom-renewal-associate-packages',{links:Object.fromEntries(fields.map(field=>[field.dataset.renewalPackageCourse,field.value]))});
      return;
    }
    if(renewalPreview&&button.id==='renewalConfirmLaunch'){
      if(!renewalMayLaunch||renewalLaunching)return;
      const lessons=renewalLaunchLessons();
      if(!lessons.length){
        notify('请先安排课节');
        return;
      }
      if(lessons.some(([, ,id])=>!state.direct[id]&&!state.selected[id])){
        notify('请先为预排课节选择授课老师');
        return;
      }
      commitRenewalSchedule(scheduleWithPickedSlots().lessons);
      const planSnapshot=resultSnapshot();
      const snapshot={...planSnapshot,resultLessons:lessons};
      snapshot.generatedAt=new Date().toISOString();
      const at=new Date(snapshot.generatedAt).toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'});
      const operation={action:'发起正式排课',at,by:flowOrder?.applicant||'李春玲'};
      snapshot.formalGeneratedAt=at;
      snapshot.excludedCourseIds=[...renewalExcludedCourses];
      renewalLaunching=true;
      button.disabled=true;
      notifyHomeroomSupplement('homeroom-renewal-ready',{snapshot,planSnapshot,operation});
      return;
    }
    if(button.id==='formalSubmit'&&lockedSlotModes.size){
      activeSlotLocks=window.studentSlotLocks.active();
      const requested=selectedLockedSlots();
      const unavailable=validateLockedSlots();
      if(unavailable){notify(unavailable);return;}
      const {lessons}=scheduleWithPickedSlots();
      const used=requested.filter(lock=>lessons.some(row=>row[0]===lock.date&&row[1]===lock.time&&row[2]===lock.courseId)&&
        window.studentSlotLocks.sameTeacher(lock.teacher,selectedTeacher(courses.find(course=>course.id===lock.courseId))));
      if(used.length&&!window.studentSlotLocks.consume(studentNumber,used.map(lock=>lock.id))){
        notify('锁定时段已失效，请返回补充排课要求重新排课。');return;
      }
      used.forEach(lock=>lockedSlotChoices.get(lock.courseId).delete(lock.id));
      used.forEach(lock=>{if(!lockedSlotChoices.get(lock.courseId).size)lockedSlotModes.delete(lock.courseId);});
      activeSlotLocks=window.studentSlotLocks.active();
    }
    if(button.id==='formalFinish') {
      if(consultPreview)sendConsultPlan(scheduleWithPickedSlots().lessons);
      else if(!formalOrderPublished){
        if(state.unassignedLessons.length){notify('请先关联课程或清除空白课次');return;}
        const {lessons: planned}=scheduleWithPickedSlots();
        const coverageError=confirmedStudentHoursError(planned);
        if(coverageError){notify(coverageError);return;}
        if(smartChangeConflicts(planned).length){openFormalDialog('smartChangeConflicts');return;}
        const lessons=planned.map(lesson=>{
          const [date,time,courseId]=lesson;
          const course=courses.find(item=>item.id===courseId);
          return course&&{date,time,courseId,course:course.name,teacher:lessonTeacher(lesson,course),mode:course.mode,
            campus:course.campus,package:course.package,hours:auditLessonMinutes([date,time])/60};
        }).filter(Boolean);
        if(!lessons.length||lessons.some(lesson=>lesson.teacher==='未选择')){notify('请先安排课节和授课老师');return;}
        if(!finishFormalOrder(lessons))return;
        formalOrderPublished=true;
        showFinishedOrderDetail();
      }
      return;
    }
    if(button.id==='formalSubmit') {
      if(!state.pickedSlots.size) {notify('请先点击空白格子选择要排课的时段');return;}
      const {added,lessons}=scheduleWithPickedSlots();
      state.resultLessons=lessons;
      for(const key of state.pickedSlots) state.newPlacedLessons.add(key);
      state.pickedSlots.clear();
      formalBackfill=null;
      renderResultKeepingScheduleScroll();
      notify(`已添加 ${added.length} 节待发布课节`);
      return;
    }
    if(button.id==='viewConfirmedRequirements') {
      openCombinedRequirementReview({readOnly:state.planMode==='人工排课'});
      return;
    }
    if(button.id==='closeWizard'||button.hasAttribute('data-close')) {closeWizard();return;}
    if(button.hasAttribute('data-restart-plan')) {closeWizard();openFormalDialog('restart');return;}
    if(button.hasAttribute('data-pick-history')){
      const {pickHistory:id,teacher}=button.dataset;
      const course=courses.find(item=>item.id===id);
      if(!course||homeroomScheduleView&&!course.isHistoricalCourse||!canSelectTeacher(course,teacher))return;
      const current=specifiedChoices(id);
      setSpecifiedChoices(id,current.includes(teacher)?current.filter(name=>name!==teacher):[...current,teacher]);
      refreshStrategyTeacher(id);
      const group=$(`[data-strategy-teacher-course="${id}"]`);
      [...(group?.querySelectorAll('[data-pick-history]')||[])].find(item=>item.dataset.teacher===teacher)?.focus();
      return;
    }
    if(button.hasAttribute('data-set-specified')){
      const id=button.dataset.setSpecified;
      const input=$(`[data-specified-input="${id}"]`);
      const teacher=resolveSpecifiedTeacher(input?.value||'');
      const course=courses.find(item=>item.id===id);
      if(!teacher){notify('请输入已有老师的姓名或工号，其他老师请填写姓名(工号)');input?.focus();return;}
      if(!course||homeroomScheduleView&&!course.isHistoricalCourse||!canSelectTeacher(course,teacher))return;
      setSpecifiedChoices(id,[...specifiedChoices(id),teacher]);
      refreshStrategyTeacher(id);
      $(`[data-specified-input="${id}"]`)?.focus();
      return;
    }
    if(button.hasAttribute('data-clear-specified')){
      const {clearSpecified:id,teacher}=button.dataset;
      setSpecifiedChoices(id,specifiedChoices(id).filter(name=>name!==teacher));
      refreshStrategyTeacher(id);
      $(`[data-specified-input="${id}"]`)?.focus();
      return;
    }
    if(button.hasAttribute('data-confirm-conflict-option')) {submitRequirementConversation(button.dataset.confirmConflictOption);return;}
    if(button.hasAttribute('data-send-conflict-message')) {submitRequirementConversation($('#requirementChatInput')?.value);return;}
    if(button.hasAttribute('data-analyze')) {analyzeSupplement();return;}
    if(button.hasAttribute('data-back-supplement')) {openWizard(1);return;}
    if(button.hasAttribute('data-toggle-edit')) {
      if(state.editing)state.editing=false;
      else beginCourseStrategyEditing();
      renderAnalysis();
      return;
    }
    if(button.hasAttribute('data-save-rules')) {const error=validateDraft();if(error){notify(error);return;}checkedStudentDrafts.delete(state.draft);state.editing=false;state.dirty=false;state.coursePlans=null;state.recommended=false;state.selected={};if(state.strategyEditFromTeachers){state.strategyEditSnapshot=null;state.strategyEditDirty=false;state.strategyEditFromTeachers=false;generateCoursePlans();openTeacherSelection();notify(`排课策略已保存，${studentTargetLabel}和老师推荐已更新`);}else{renderAnalysis();notify('排课策略已保存');}return;}
    if(button.hasAttribute('data-recommend')) {
      if(state.editing){notify('请先校验并保存策略');return;}
      if(educatorTeacherFlow&&hasMissingSpecifiedTeacher()){notify('请先为选择指定方式的课程指定老师');return;}
      const error=validateDraft();
      if(error){notify(error);return;}
      state.strategyEditFromTeachers=false;
      state.selected={};
      openTeacherSelection();
      return;
    }
    if(button.hasAttribute('data-transfer-scheduling-order')){
      transferHomeroomSchedulingOrder();
      return;
    }
    if(button.hasAttribute('data-transfer-consult')) {
      if(canTransferRenewalFromScheduling()){
        notifyHomeroomSupplement('homeroom-renewal-transfer',{snapshot:{...resultSnapshot(),
          fromTeacherPicker:inTeacherSelection(),analysisLimitReached:homeroomAnalysisLimitReached()}});
      }else if(canTransferPickerConsult())notifyConsultParent({type:'consult-preview-transfer',consultId:flowOrder.consultId,
        recommendation:consultRecommendationSnapshot()});
      return;
    }
    if(button.id==='refreshTeacherApprovalStatus'){
      const choosing=inTeacherSelection()&&$('#wizardBody').classList.contains('teacher-picker');
      if($('.wizard').dataset.loading==='true'||!choosing&&!(state.step===1&&canGenerateWithSpecifiedTeachers()))return;
      window.schedulingApprovals.refreshPickerDemoApprovals(pickerApprovals().filter(record=>record.orderKey===pickerOrderKey));
      if(choosing)renderTeachers();
      else renderTeacherApprovalActions(true);
      notify('已更新审批状态');
      return;
    }
    if(button.hasAttribute('data-select-candidate')) {
      const courseId=button.dataset.selectCandidate;
      const course=courses.find(item=>item.id===courseId);
      if(!course)return;
      if(state.selected[courseId]===button.dataset.teacher){
        delete state.selected[courseId];
        pickerClosedCourses.delete(courseId);
        focusNextPickerCourse();
        if(renewalPreview&&homeroomSupplement)saveRenewalProgress();
        return;
      }
      if(!pickerChoices(course).some(({name})=>name===button.dataset.teacher))return;
      const source=button.closest('.left')?button.closest('[data-teacher-card]'):null;
      const origin=source?.getBoundingClientRect();
      state.selected[courseId]=button.dataset.teacher;
      pickerClosedCourses.set(courseId,true);
      focusNextPickerCourse();
      if(renewalPreview&&homeroomSupplement)saveRenewalProgress();
      if(source)animatePickerSelection(source,origin,courseId);
      notify(`已选择 ${plainName(button.dataset.teacher)}`);
      return;
    }
    if(button.hasAttribute('data-generate')||button.hasAttribute('data-confirm-picker-partial')) {
      submitScheduleGeneration(button.hasAttribute('data-confirm-picker-partial'));
    }
  });
  $('#educatorRejectOrderForm').addEventListener('submit',event=>{
    event.preventDefault();
    const input=$('#educatorOrderRejectReason');
    if(!input.value.trim()){
      input.setCustomValidity('请填写驳回原因');
      input.reportValidity();
      input.setCustomValidity('');
      return;
    }
    try{
      const index=$('#educatorRejectOrderDialog').dataset.packageIndex;
      const current=packageAssignment.combined(flowOrder)?packageAssignment.summarize(flowOrder):packageAssignment.apply(flowOrder);
      const target=index===undefined?current:current.childOrders?.find(child=>child.packageIndex===Number(index));
      if(!canRejectEducatorOrder(target)||!packageAssignment.reject(flowOrder,input.value,index===undefined?null:Number(index))){
        notify('当前状态不可驳回');return;
      }
      if(!packageAssignment.combined(flowOrder))Object.assign(flowOrder,packageAssignment.apply(flowOrder));
      $('#educatorRejectOrderDialog').close();
      renderOrder();
      window.refreshEducatorPendingCounts?.();
      notify('排课单已驳回');
    }catch{notify('驳回未保存，请重试');}
  });
  document.addEventListener('keydown',event=>{
    if(event.target.id==='requirementChatInput'&&event.key==='Enter'&&!event.shiftKey) {
      event.preventDefault();
      submitRequirementConversation(event.target.value);
      return;
    }
    if(event.key!=='Escape'||$('#teacherPickerDialog').open) return;
    if(pickerTipAnchor){
      const anchor=pickerTipAnchor;
      hidePickerTip();
      anchor.focus({preventScroll:true});
      return;
    }
    if(!$('#flowRequirementsOverlay').hidden) {closeRequirementReview();return;}
    if(!$('#teacherLoadBackdrop').hidden) {closeTeacherLoad();return;}
    if(!$('#modalBackdrop').hidden&&$('#modalBackdrop').classList.contains('flow-drawer-backdrop')) closeWizard();
  });
  document.addEventListener('change',event=>{
    if(event.target.id==='formalConflictKind'){
      conflictKind=event.target.value;
      conflictPage=1;
      openFormalDialog('smartChangeConflicts');
      $('#formalConflictKind').focus();
      return;
    }
    if(event.target.id==='formalConflictPageSize'){
      conflictPageSize=Number(event.target.value);
      conflictPage=1;
    }else if(event.target.id==='formalConflictJump'){
      conflictPage=Number(event.target.value)||1;
    }else return;
    openFormalDialog('smartChangeConflicts');
  });
  document.addEventListener('input',event=>{
    const t=event.target;
    if(t.id==='educatorRequirementSupplement'){
      const count=$('#educatorRequirementCount');
      if(count)count.textContent=t.value.length+'/'+t.maxLength;
      educatorRequirementDraft[t.dataset.requirementField]=t.value;
      return;
    }
    if(t.hasAttribute('data-educator-analysis-date')){
      educatorRequirementDraft[t.dataset.educatorAnalysisDate]=t.value;
      if(t.dataset.educatorAnalysisDate==='start')$('[data-educator-analysis-date="end"]').min=t.value;
      return;
    }
    if(t.hasAttribute('data-schedule-timezone-input')) {
      state.scheduleTimezone=t.value.trim();
      return;
    }
    if(t.hasAttribute('data-order-date')) {
      orderDates[t.dataset.orderDate]=t.value;
      if(t.dataset.orderDate==='start') {
        const endInput=document.querySelector('[data-order-date="end"]');
        if(endInput) endInput.min=t.value;
      }
      return;
    }
    if(t.id==='supplementInput') {
      if(state.supplement!==t.value) state.requirementConversation=null;
      state.supplement=t.value;
      const count=$('#supplementCharacterCount');
      if(count) count.textContent=`${t.value.length}/2000`;
    }
    if(t.closest('[data-unavailable-time-row]')) syncUnavailableTimeRules(t.closest('[data-strategy-limits]'));
    if(t.hasAttribute('data-lesson-count')) {
      t.value=t.value.match(/^\d*/)[0];
      const segment=state.draft.courses[t.dataset.course][Number(t.dataset.segment)];
      segment.lessonCount=t.value;
      normalizeCourseDayCap(segment);
      const course=courses.find(item=>item.id===t.dataset.course);
      t.closest('.structured-segment').querySelector('[data-course-day-cap]').outerHTML=courseDayCapField(course,Number(t.dataset.segment),segment);
      state.dirty=true;
    }
    if(t.closest('[data-frequency-control]')) syncFrequencyControl(t.closest('[data-frequency-control]'));
    if(t.closest('[data-time-control]')&&t.matches('[data-time-start],[data-time-end]')) syncTimeControl(t.closest('[data-time-control]'));
    updateGlobalStageField(t);
    if(t.dataset.course && t.dataset.segment!==undefined && t.dataset.key){state.draft.courses[t.dataset.course][Number(t.dataset.segment)][t.dataset.key]=t.value;state.dirty=true;}
  });
  document.addEventListener('change',event=>{
    if(event.target.hasAttribute('data-renewal-educator-course')){
      $('#renewalSubmitEducatorOrder').disabled=Boolean(renewalEducatorRequestId)||!$('#formalDialog [data-renewal-educator-course]:checked');
      return;
    }
    const renewalTeacherPreference=event.target.dataset.renewalTeacherPreference;
    if(renewalTeacherPreference){
      educatorRequirementDraft[renewalTeacherPreference]=event.target.value;
      return;
    }
    if(event.target.id==='educatorAnalysisEndMode'){
      educatorRequirementDraft.mode=event.target.value;
      const specified=event.target.value===endRules[0];
      $('#educatorAnalysisEndDate').hidden=!specified;
      const end=$('[data-educator-analysis-date="end"]');
      end.disabled=!specified;
      end.required=specified;
      return;
    }
    if(event.target.id==='educatorSupplementFiles'){
      appendEducatorSupplementFiles(event.target.files);
      event.target.value='';
      return;
    }
    const t=event.target;
    if(t.hasAttribute('data-select-result-lesson')) {
      if(t.checked) state.selectedResultLessons.add(t.dataset.selectResultLesson);
      else state.selectedResultLessons.delete(t.dataset.selectResultLesson);
      syncPlanBatchControls();
      return;
    }
    if(t.hasAttribute('data-schedule-timezone-choice')) {
      state.scheduleTimezone=t.value==='__custom__'?'':t.value;
      refreshSupplement();
      return;
    }
    if(t.hasAttribute('data-teacher-requirement-field')&&state.teacherRequirementDrafts) {
      const courseId=t.closest('[data-teacher-requirement-course]')?.dataset.teacherRequirementCourse;
      const field=t.dataset.teacherRequirementField;
      if(courseId) state.teacherRequirementDrafts[courseId][field]=field==='level'&&t.value.includes('、')?t.value.split('、'):t.value;
      return;
    }
    if(t.hasAttribute('data-order-end-rule')) {
      state.orderEndRule=t.value;
      refreshSupplement();
      return;
    }
    if(t.matches('[data-strategy-every-day],[data-strategy-weekday]'))syncStrategyWeekdayPicker(t);
    if(t.closest('[data-unavailable-time-row]'))syncUnavailableTimeRules(t.closest('[data-strategy-limits]'));
    if(t.closest('[data-frequency-control]')) syncFrequencyControl(t.closest('[data-frequency-control]'));
    if(t.closest('[data-time-control]')) syncTimeControl(t.closest('[data-time-control]'));
    updateGlobalStageField(t);
    if(t.dataset.course && t.dataset.segment!==undefined && t.dataset.key){
      const segment=state.draft.courses[t.dataset.course][Number(t.dataset.segment)];
      segment[t.dataset.key]=t.value;
      state.dirty=true;
      if(t.dataset.key==='completion'){
        const usesFrequency=t.value==='按频次排课';
        if(usesFrequency) segment.frequency=formatFrequency(segment);
        if(!segment.weekCap) segment.weekCap='无特殊要求';
        normalizeCourseDayCap(segment);
        const course=courses.find(item=>item.id===t.dataset.course);
        const panel=t.closest('.structured-segment');
        panel.querySelector('[data-completion-fields]').outerHTML=completionSpecificFields(course,Number(t.dataset.segment),segment);
        panel.querySelector('[data-course-week-cap]').outerHTML=weekCapControl(course,Number(t.dataset.segment),segment);
        t.closest('.structured-segment').querySelector('[data-course-day-cap]').outerHTML=courseDayCapField(course,Number(t.dataset.segment),segment);
      }
    }
    if(event.target.id==='fileInput') appendSupplementFiles(event.target.files);
  });
  document.addEventListener('dragover',event=>{
    const zone=event.target.closest('#supplementDropZone, .educator-analysis-upload');
    if(!zone) return;
    event.preventDefault();
    event.dataTransfer.dropEffect='copy';
    zone.classList.add('is-dragging');
  });
  document.addEventListener('dragleave',event=>{
    const zone=event.target.closest('#supplementDropZone, .educator-analysis-upload');
    if(zone&&!zone.contains(event.relatedTarget)) zone.classList.remove('is-dragging');
  });
  document.addEventListener('drop',event=>{
    const zone=event.target.closest('#supplementDropZone, .educator-analysis-upload');
    if(!zone) return;
    event.preventDefault();
    zone.classList.remove('is-dragging');
    if(zone.matches('.educator-analysis-upload'))appendEducatorSupplementFiles(event.dataTransfer.files);
    else appendSupplementFiles(event.dataTransfer.files);
  });
  if(flowOrder)$('#salesWorkspaceTab').addEventListener('click',event=>{
    event.preventDefault();
    if(packageAssignment.isChild(flowOrder)&&flowOrder.combinedOrderId){
      const params=new URLSearchParams({order:flowOrder.combinedOrderId,package:flowOrder.packageIndex+1});
      location.href=`../index.html?${params}`;
      return;
    }
    location.href=`../index.html?v=20261110g&order=${flowOrder.id}#flow-return=${encodeURIComponent(JSON.stringify(flowOrder))}`;
  });
  if(educatorTeacherFlow&&location.hash.startsWith('#flow-order='))loadEducatorStrategy();
  if(consultApprovalDetail){
    document.documentElement.classList.add('consult-teacher-detail');
    const dialog=$('#teacherPickerDialog');
    dialog.addEventListener('close',()=>notifyConsultParent({type:'consult-approval-results-close'}));
    showOrderApprovalResults();
    return;
  }
  if(consultTeacherDetail){
    document.documentElement.classList.add('consult-teacher-detail');
    if(courses[consultTeacherDetail.courseIndex] && consultTeacherDetail.teacher){
      loadEducatorStrategy();
      if(!state.draft)state.draft=initialConsultStrategy();
      const dialog=$('#teacherPickerDialog');
      dialog.addEventListener('close',()=>{
        if(!dialog.open&&$('#teacherLoadBackdrop').hidden)
          notifyConsultParent({type:'consult-preplan-teacher-close'});
      });
      pickerAvailability(courses[consultTeacherDetail.courseIndex],consultTeacherDetail.teacher);
    }else notifyConsultParent({type:'consult-preplan-teacher-close'});
    return;
  }
  renderOrder();
  window.addEventListener('storage',event=>{
    if(event.key!=='teacher-scheduling-v32-educator-assignments'||$('#orderPage').hidden)return;
    if(!packageAssignment.combined(flowOrder))Object.assign(flowOrder,packageAssignment.apply(flowOrder));
    renderOrder();
  });
  window.addEventListener('pageshow',event=>{
    if(!event.persisted||$('#orderPage').hidden)return;
    window.dispatchEvent(new Event('class-change-orders-updated'));
    if(!packageAssignment.combined(flowOrder))Object.assign(flowOrder,packageAssignment.apply(flowOrder));
    renderOrder();
  });
  window.addEventListener('class-change-orders-updated',()=>{
    if(lessonChange||$('#orderPage').hidden)return;
    const order=window.classChangeOrders.read().find(item=>item.id===(flowOrder.combinedOrderId||flowOrder.id));
    if(!order)return;
    const current=flowOrder.packageIndex==null?order:packageAssignment.children(order).find(child=>child.packageIndex===flowOrder.packageIndex);
    if(!current)return;
    Object.assign(flowOrder,packageAssignment.apply(current));
    renderOrder();
  });
  if(window.parent!==window&&new URLSearchParams(location.search).has('student-precheck')){
    const reply={kind:'student-precheck'};
    try{
      if(!submittedStrategy)throw new Error('缺少排课策略');
      state.draft=loadSubmittedStrategy();
      const {rows}=scheduleCoverage(generateStrategyLessons(undefined,{studentOnly:true}));
      reply.coverage=rows.map(({course,required,scheduled})=>({name:course.name,required,scheduled:Math.min(scheduled,required)}));
    }catch(error){
      reply.error='学生排课检测失败，请重试。'+error.message;
    }
    window.parent.postMessage(reply,location.protocol==='file:'?'*':location.origin);
    return;
  }
  if(flowOrder.heldSlotPlan&&new URLSearchParams(location.search).has('open-held-schedule')){
    openHeldSlotSchedule();
  }else if(flowOrder.renewalFormalSnapshot&&new URLSearchParams(location.search).has('open-renewal-formal')){
    restoreResultSnapshot(flowOrder.renewalFormalSnapshot);
    if(!state.draft)state.draft=initialConsultStrategy();
    renderResult(true);
  }else if(homeroomScheduling&&!formalOrderPublished){
    document.documentElement.classList.add('embedded-homeroom-supplement');
    if(resumeHomeroomScheduling)resumeHomeroomOperation();
    else if(!scopedCombinedScheduling&&packageAssignment.combined(flowOrder))openCombinedScheduling();
    else openEducatorRequirementPage();
  }else if(analysisReviewPreview){
    document.documentElement.classList.add('embedded-homeroom-supplement');
    if(consultPreview){
      loadEducatorStrategy();
      if(!state.draft)state.draft=initialConsultStrategy();
    }else finishAiAnalysis(2,{useSubmitted:true,open:false});
    educatorAnalysisPassed=true;
    educatorRequirementDraft=currentEducatorRequirementDraft();
    openWizard(1);
    openRequirementReview();
  }else if(scopedCombinedScheduling) {
    if(new URLSearchParams(location.search).has('manual-schedule'))openManualScheduling();
    else openEducatorRequirementPage();
  } else if(homeroomSupplement) {
    document.documentElement.classList.add('embedded-homeroom-supplement');
    if(renewalPreview) {
      const preview=flowOrder.renewalPreview;
      const progress=flowOrder.renewalProgress;
      if(preview||progress)restoreResultSnapshot(progress||preview);
      if(progress){
        educatorRequirementDraft=progress.requirementDraft||null;
        educatorAnalysisPassed=Boolean(progress.analysisPassed);
        educatorAnalysisIssues=progress.analysisIssues||[];
        educatorSupplementFiles=progress.supplementFiles||[];
      }
      const step=progress?.renewalStep;
      const schedule=renewalOperationView||step==='schedule'||(!step&&Boolean(preview||progress?.resultLessons?.length));
      if(!schedule&&step!=='teachers'&&restorePendingAnalysis())openWizard(1);
      else if(schedule){
        if(!state.draft)state.draft=initialConsultStrategy();
        renderResult(true);
        if(launchRenewalFormal)prepareRenewalFormalLaunch();
      }else if(step==='teachers'||!step&&progress&&(progress.fromTeacherPicker||progress.analysisPassed&&progress.draft)){
        state.completed=false;
        if(!state.draft)state.draft=initialConsultStrategy();
        openTeacherSelection();
      }else{
        state.completed=false;
        openEducatorRequirementPage();
      }
    }else if(lessonChange?.openOperation){
      state.draft=initialDraft();
      state.selected=Object.fromEntries(courses.map((course,index)=>[course.id,lessonChange.groups[index].teacher]));
      renderResult(false,false,[],'人工排课');
    }else if(manualScheduleChange)openManualChangeOutcome();
    else if(homeroomNewOrder)openEducatorRequirementPage();
    else{
      const pending=changeAnalysisReview&&restorePendingAnalysis();
      if(smartScheduleChange)educatorRequirementDraft??=currentEducatorRequirementDraft();
      openWizard(1);
      if(!smartReplan&&(submittingTeacherChange||lessonChange?.autoAnalyze)&&!pending)analyzeSupplement();
    }
    if(lessonChange)window.addEventListener('message',event=>{
      if(event.source!==window.parent||event.origin!==(location.protocol==='file:'?'null':location.origin))return;
      if(event.data?.kind==='homeroom-replan-completed'){
        completedSmartChange=true;
        if(Array.isArray(event.data.lessons))state.resultLessons=event.data.lessons;
        state.pickedSlots.clear();
        state.selectedResultLessons.clear();
        state.newPlacedLessons.clear();
        state.unassignedLessons=[];
        pendingTimeChange=null;
        replanConflictMessage='';
        if(!$('#resultPage').hidden)renderResultKeepingScheduleScroll();
      }else if(event.data?.kind==='homeroom-change-rejected'){
        if(singleTimeChange&&event.data.submission){
          reviewTimeChange(event.data.submission,event.data.canConfirm,event.data.message);
          return;
        }
        if(managedScheduleChange&&!$('#resultPage').hidden){
          replanConflictMessage=event.data.message;
          openFormalDialog(scheduleResultTotals().pendingCourses?'audit':'smartChangeConflicts');
        }else if(smartTimeChange)showHomeroomAnalysisError({message:event.data.message});
        else notify(event.data.message);
      }
    });
  } else if(consultPreview) {
    document.body.classList.add('consult-preview-mode');
    loadEducatorStrategy();
    if(flowOrder.openConsultManual)openManualScheduling();
    else if(flowOrder.openConsultAnalysis)openEducatorRequirementPage();
    else{
      if(!state.draft)state.draft=initialConsultStrategy();
      generateCoursePlans();
      if(consultTeacherResume)restoreConsultPicker();
      state.recommended=true;
      if(consultPlanEdit){
        const plan=(consultPlanEdit.lessons||[]).flatMap(lesson=>{
          const course=courses[Number(lesson.courseIndex)];
          return course&&lesson.date&&lesson.slot?[[lesson.date,lesson.slot,course.id,lesson.remark||lesson.note||lesson.remarks,lesson.teacher]]:[];
        });
        renderResult(false,false,plan);
      }else openWizard(3);
    }
    $('#closeWizard').addEventListener('click',()=>{
      if(!requirementEditSnapshot)notifyConsultParent({type:'consult-preview-close',consultId:flowOrder.consultId});
    });
  } else if(priorityPreviewRules) {
    state.draft=initialDraft();
    generateCoursePlans();
    state.recommended=true;
    openWizard(3);
  }
})();
