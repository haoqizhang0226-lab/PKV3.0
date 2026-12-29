(() => {
  const panel = document.getElementById('hrSchedulingPage');
  const selfSchedulingPage = document.getElementById('hrSelfSchedulingPage');
  const serviceMenu = document.getElementById('hrServiceMenu');
  const serviceToggle = document.getElementById('hrServiceToggle');
  const serviceLinks = [...serviceMenu.querySelectorAll('a')];
  const createDialog = document.createElement('dialog');
  createDialog.className = 'hr-order-form-dialog';
  createDialog.setAttribute('aria-label', '新增1V1排课单');
  document.body.append(createDialog);
  createDialog.addEventListener('close', () => {
    createDialog.classList.remove('hr-scheduling-active');
    createDialog.replaceChildren();
    if (page?.rows === orders) renderRows();
  });
  const educatorRenewals=new URLSearchParams(location.search).has('embed-educator-renewal');
  const student = '授课反馈产品验收';
  const owner = '李春玲';
  const plans = window.planIdentifiers;
  const renewalCustomerNumbers = {'授课反馈产品验收':'VA100078710','刘大礼':'VA100012345','陈同学':'VA100086215'};
  const approvalStore = 'smart-scheduling-teacher-approvals-v1';
  const defaultPackage = '英联邦-英联邦学科-ALEVEL-1v1';
  const assignment = window.packageOrderAssignment;
  const homeroomOrdersKey = 'teacher-scheduling-v3-homeroom-educator-orders';
  const computer = 'ALEVEL-计算机-AQA-线上';
  const biology = 'ALEVEL-生物-OCR-线下';
  const renewalExampleId=student+'-续排方案-2026-11-11-(1)';
  const statuses = ['待分配', '处理中', '已完成', '已驳回', '已撤回', '待提交'];
  const properties = ['新增排课单', '变更排课单'];
  const types = ['1V1排课单', '预设班排课单', '自组班排课单'];
  const orders = [
    ['测试1124-01-新增', '24 10:42:42', 1, owner, 2, '24 11:38:32', owner, 0],
    ['测试1124-新增', '24 10:39:28', 1, owner, 3, '24 10:42:03', owner, 0],
    ['帮咨测试008-英联邦学科-ALEVEL-计算机-1V1', '24 10:33:14', 0, owner, 2, '24 10:37:34', owner, 0],
    [student + '-ALEVEL-计算机-变更', '20 10:09:20', 0, owner, 2, '20 10:10:07', owner, 1],
    [student + '-ALEVEL-会计-变更', '20 09:44:56', 0, owner, 2, '20 09:47:24', owner, 1],
    ['测试前测-新增', '19 18:40:28', 1, owner, 2, '20 11:14:25', '常竞文', 0],
    ['前测测试班级1119-新增', '19 18:00:57', 1, '常竞文', 2, '19 18:29:46', '常竞文', 0],
    ['前测测试班级1119-新增', '19 17:57:39', 1, '--', 0, '', owner, 0],
    ['吴天任1-橡沐语培-SAT-1V1', '19 10:29:20', 0, owner, 2, '19 10:44:06', owner, 1],
    ['吴天任1-橡沐语培-SAT-1V1', '18 18:43:36', 0, owner, 2, '18 19:22:53', owner, 1],
    ['测试1118-新增', '18 11:30:00', 1, '--', 0, '', owner, 0],
    ['班课-数学-排课单', '17 14:10:00', 1, owner, 2, '17 15:10:00', owner, 0]
  ].map(([name, start, type, handler, status, end, applicant, property], index) => ({
    id: 'homeroom-order-' + index, name: property === 0 ? assignment.newOrderName(name) : name,
    start: '2026-11-' + start, type: types[type], handler, status: statuses[status],
    end: end ? '2026-11-' + end : '--', applicant, property: properties[property], dedicated: index < 11
  }));
  const samplePackages = [
    { system:'英联邦学科', item:'ALEVEL', courses:[{name:'商务',board:'OCR',grade:'AS',mode:'线上',hours:10}] },
    { system:'英联邦学科', item:'GCSE', courses:[{name:'数学',board:'CAIE',grade:'IG',mode:'线上',hours:8}] }
  ];
  const sampleOrder = {
    id:'homeroom-combined-demo', created:'2026-11-18 10:30:00', type:types[0], handler:owner, status:statuses[1],
    finished:'--', applicant:owner, attribute:properties[0],
    source:'homeroom',
    submission:{student,schedulingHandler:'self',packages:samplePackages,courses:samplePackages.flatMap(pack=>pack.courses)}
  };
  const initial = orderRowsFor(sampleOrder,true);
  const combinedOrders = [initial.parent];
  orders.unshift(...initial.rows);
  orders.unshift(...window.selfClassOrderExamples.flatMap(order=>orderRowsFor(order,true).rows));
  try {
    const saved=JSON.parse(localStorage.getItem(homeroomOrdersKey)||'[]');
    for(const order of (Array.isArray(saved)?saved:[]).reverse()){
      if(order.id===sampleOrder.id)continue;
      const {rows,parent}=orderRowsFor(order,true);
      orders.unshift(...rows);
      if(parent)combinedOrders.unshift(parent);
    }
  }catch{}

  function orderRowsFor(order,dedicated) {
    const summary = assignment.combined(order) ? assignment.summarize(order) : null;
    const rowFor = item => ({
      order:item, name:item.course, start:item.created, type:item.type, handler:item.handler,
      status:item.status, end:item.finished, applicant:item.applicant, property:item.attribute,
      rejectReason:item.rejectReason, scheduleCompletion:item.scheduleCompletion, dedicated, submission:item.submission, supplements:item.supplements,
      combined:assignment.isChild(item), combinedOrderName:item.combinedOrderName, courses:item.submission.courses
    });
    let courseNumber = 0;
    const rows = (summary?.childOrders || [assignment.apply(order)]).map(item=>{
      const row = rowFor(item);
      const snapshot=order.renewalFormalChildren?.find(entry=>entry.id===item.id)?.snapshot;
      if(snapshot){
        const courses=item.submission.courses.map((course,index)=>({...course,schedulingCourseId:'course-'+(index+1)}));
        row.order={...item,submission:{...item.submission,courses,packages:item.submission.packages?.map(pack=>({...pack,courses}))},renewalFormalSnapshot:snapshot};
      }
      row.courses = row.courses.map(course=>{
        const key = 'course-' + (++courseNumber);
        return {...course,specifiedTeacher:order.submission.specifiedTeachers?.[key],selectedTeacher:order.submission.selectedTeachers?.[key]};
      });
      return row;
    });
    const parent = summary ? {...rowFor(summary),order,suborders:rows} : null;
    return {rows:parent?assignment.detachedOrders(order).map(rowFor):rows,parent};
  }

  const renewals = [
    ['11-11 17:13', 20, computer, '(1)'], ['11-11 15:58', 10, computer],
    ['11-09 14:15', 10, computer], ['11-08 14:58', 30, computer],
    ['09-01 11:31', 30, biology], ['07-08 15:44', 60, computer + '、ALEVEL-高数-AQA-线上'],
    ['06-15 16:12', 10, computer], ['05-11 16:07', 32, computer + '、' + biology, '(1)'],
    ['05-11 15:33', 32, computer + '、' + biology], ['05-07 18:43', 40, computer + '、' + biology, '(5)'],
    ['05-06 14:00', 10, computer], ['05-05 13:15', 20, biology]
  ].map(([created, hours, course, suffix = ''], index) => ({
    name: `${student}-续排方案-2026-${created.slice(0, 5)}${suffix ? '-' + suffix : ''}`,
    package: index >= 7 && index <= 9 ? defaultPackage + '、英研-英研留学-升学' : defaultPackage,
    course, hours, student, creator: owner, created: '2026-' + created, dedicated: index < 11
  }));
  const renewalStore='homeroom-renewal-plans-v1';
  function saveRenewalRows() {
    try {localStorage.setItem(renewalStore,JSON.stringify(renewals));} catch {}
  }
  try {
    const saved=JSON.parse(localStorage.getItem(renewalStore)||'null');
    if(Array.isArray(saved))renewals.splice(0,renewals.length,...saved);
  } catch {}
  let renewalMigration=false;
  const hasFormalRenewalOrders=row=>Boolean(row.formalGeneratedAt||row.formalOrder||row.formalOrders?.length||row.linkedOrderIds?.length);
  const selfRenewalStatus=row=>row.closedAt||row.status==='已关闭'?'已关闭':hasFormalRenewalOrders(row)?'已完结':'处理中';
  const canDeleteRenewal=row=>!educatorRenewals&&!row.transferredAt&&!hasFormalRenewalOrders(row);
  function addRenewalExample({id,student,created,entries,lessons,teacherEmployment,transfer}){
    if(renewals.some(row=>row.id===id))return;
    const start=lessons[0][0];
    const customerNo=renewalCustomerNumbers[student];
    const order=window.homeroomRenewalForm.buildRenewalOrder(student,entries);
    order.id=id;
    Object.assign(order.submission,{start,customerNo});
    if(teacherEmployment)order.renewalTeacherEmployment=teacherEmployment;
    const snapshot={
      orderDates:{start,end:''},orderEndRule:'排完全部课程结束',
      selected:Object.fromEntries(entries.map((entry,index)=>['course-'+(index+1),entry.historicalTeachers[0]])),
      direct:{},resultLessons:lessons,generatedBy:transfer?'educator':'homeroom',generatedByName:transfer?.handler||owner,
      generatedAt:transfer?.generatedAt
    };
    order.renewalPreview=snapshot;
    renewals.unshift({
      id,student,customerNo,created,creator:owner,dedicated:true,package:defaultPackage,
      course:entries.map(entry=>entry.course).join('、'),hours:entries.reduce((total,entry)=>total+entry.hours,0),
      status:'已完结',renewalCourses:entries,previewOrder:order,renewalGeneratedPreview:snapshot,confirmedPreplanId:'current',
      ...(transfer||{})
    });
    renewalMigration=true;
  }
  addRenewalExample({
    id:'renewal-example-insufficient-hours',student:'陈同学',created:'2026-12-13 10:00:00',
    entries:[{course:'ALEVEL-数学-CAIE-线下',package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:['常竞文']}],
    lessons:[['2026-12-14','10:30-12:30','course-1'],['2026-12-21','10:30-12:30','course-1']]
  });
  addRenewalExample({
    id:'renewal-example-teacher-employment',student:'刘大礼',created:'2026-12-13 10:05:00',
    entries:[
      {course:computer,package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:['张志玲','刘四强']},
      {course:'ALEVEL-物理-AQA-线上',package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:['刘四强']}
    ],
    lessons:[['2026-12-15','10:30-12:30','course-1'],['2026-12-18','10:30-12:30','course-2']],
    teacherEmployment:{'张志玲':'异常','刘四强':'正常'}
  });
  const sampleTransfer={
    transferredAt:'2026-12-13 10:10:00',assignedAt:'2026-12-13 10:20:00',handler:'刘敏',handlerName:'刘敏',handlerNo:'VA000821',
    transferReasons:['推荐失败'],transferReason:'推荐失败',transferRemark:'请教务推荐可排老师',
    generatedAt:'2026-12-13 10:30:00'
  };
  addRenewalExample({
    id:'renewal-example-transferred-review',student:'刘大礼',created:'2026-12-13 10:08:00',
    entries:[{course:computer,package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:['张志玲']}],
    lessons:[['2026-12-16','10:30-12:30','course-1']],
    transfer:{...sampleTransfer,status:'教务处理中',confirmedPreplanId:undefined}
  });
  addRenewalExample({
    id:'renewal-example-transferred-completed',student:'刘大礼',created:'2026-12-13 10:09:00',
    entries:[{course:'ALEVEL-物理-AQA-线上',package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:['刘四强']}],
    lessons:[['2026-12-17','13:30-15:30','course-1']],
    transfer:{...sampleTransfer,status:'教务已完结',completedAt:'2026-12-13 10:40:00'}
  });
  addRenewalExample({
    id:'renewal-example-december-schedule',student,created:'2026-12-17 10:00:00',
    entries:[
      {course:computer,package:defaultPackage,kind:'历史科目续排',hours:4,historicalTeachers:['常竞文']},
      {course:'ALEVEL-会计-EDX-线下',package:defaultPackage,kind:'历史科目续排',hours:2,historicalTeachers:[owner]}
    ],
    lessons:[['2026-12-22','10:30-12:30','course-1'],['2026-12-24','18:30-20:30','course-2'],['2026-12-29','10:30-12:30','course-1']]
  });
  for(const row of renewals){
    renewalMigration||=row.id==null||row.customerNo==null;
    const status=row.transferredAt?window.renewalQueueData.transferredStatus(row):selfRenewalStatus(row);
    if(status!==row.status){row.status=status;renewalMigration=true;}
    row.id??=row.previewOrder?.id||row.name;
    row.customerNo??=renewalCustomerNumbers[row.student]||'';
  }
  renewalMigration=plans.normalize(renewals)||renewalMigration;
  for(const row of renewals){
    const name=plans.name(row,'续排方案');
    if(row.name!==name){row.name=name;renewalMigration=true;}
    if(row.previewOrder){
      const submission=row.previewOrder.submission;
      const customerNo=row.customerNo||submission?.customerNo;
      if(row.previewOrder.course!==name||submission?.customerNo!==customerNo){
        row.previewOrder={...row.previewOrder,course:name,submission:{...submission,customerNo}};
        renewalMigration=true;
      }
    }
  }
  if(renewalMigration)saveRenewalRows();
  const renewalFormalOrders=row=>row.formalOrders||[row.formalOrder].filter(Boolean);
  for(const row of renewals){
    for(const order of renewalFormalOrders(row)){
      const result=orderRowsFor(order,row.dedicated);
      orders.unshift(...result.rows);
      if(result.parent)combinedOrders.unshift(result.parent);
    }
  }

  const legacyRenewalPreview=row=>row.id===renewalExampleId&&!row.previewOrder?
    {resultLessons:[['2026-11-11','18:30-20:30','course-1']],selected:{'course-1':row.creator},direct:{}}:undefined;

  function renewalOrder(row) {
    const formal={renewalFormalResults:row.formalOrderResults,renewalFormalGeneratedAt:row.formalGeneratedAt,transferredToEducator:Boolean(row.transferredAt),
      allowRenewalTransfer:canTransferRenewal(row),canLaunchRenewalFormal:canLaunchRenewalFormal(row),
      homeroomGeneratedRenewal:hasHomeroomGeneratedRenewal(row),canConfirmRenewalPlan:canConfirmRenewalPlan(row),
      renewalPackageLinks:row.renewalPackageLinks||{},renewalPackageOptions:renewalPackageOptions(row)};
    if(row.previewOrder)return {...row.previewOrder,...formal};
    const names=row.course.split('、');
    const entries=names.map(course=>({course,package:row.package.split('、')[0],
      kind:'历史科目续排',hours:row.hours/names.length,historicalTeachers:[row.creator]}));
    const order=window.homeroomRenewalForm.buildRenewalOrder(row.student,entries);
    order.id=row.id;
    order.course=row.name;
    order.submission.start=row.created.slice(0,10);
    order.submission.customerNo=row.customerNo;
    if(row.id===renewalExampleId) {
      order.renewalTeacherEmployment={[row.creator]:'异常'};
      order.renewalPreview=legacyRenewalPreview(row);
    }
    return {...order,...formal};
  }
  function renewalListRow(row,approvals) {
    const transferred=Boolean(row.transferredAt);
    const formal=hasFormalRenewalOrders(row);
    const assigned=row.handlerName||row.handler;
    const status=transferred?window.renewalQueueData.transferredStatus(row):selfRenewalStatus(row);
    const selection=row.previewOrder?.renewalProgress||row.previewOrder?.renewalPreview||row.renewalGeneratedPreview;
    const matching=approvals.filter(record=>{
      try {
        const [source,id]=JSON.parse(record?.orderKey);
        if(source!=='homeroom-renewal'||String(id)!==String(row.id))return false;
      } catch {return false;}
      const selected=selection?.direct?.[record.courseId]||selection?.selected?.[record.courseId];
      return !selected||selected===record.teacher;
    });
    const approval=plans.approvalResult(matching);
    return {...row,storedRow:row,number:row.schemeNo?'XP'+row.schemeNo:'--',status,
      ...renewalCourseSummary(row),
      customer:plans.customerInfo(row.student,row.customerNo),
      progress:status,
      handler:status==='教务待分配'?'--':assigned||(transferred?'--':row.creator),
      completedAt:['已完结','已关闭','教务已完结','教务已驳回'].includes(status)?row.completedAt||row.formalGeneratedAt||row.closedAt:'',
      linked:formal?'已发起':'未发起',approval};
  }
  const renewalCourseSummary=window.renewalQueueData.courseSummary;
  function renewalApprovals(){
    try {
      const records=JSON.parse(localStorage.getItem(approvalStore)||'[]');
      return Array.isArray(records)?records:[];
    } catch {return [];}
  }
  function renewalSubmissionWithRequirements(submission,snapshot){
    const requirements=snapshot?.renewalRequirements;
    if(!requirements?.text)return submission;
    const {start,end}=snapshot.orderDates;
    return {...submission,start,end,endMode:end?'SPECIFIED_DATE':'FINISH_ALL',
      requirement:requirements.text,originalTimeRequirement:requirements.text,
      extra:{...submission.extra,
        teacherStyles:requirements.teacherStyle?[requirements.teacherStyle]:[],
        teacherGender:requirements.teacherGender}};
  }
  const hasHomeroomGeneratedRenewal=row=>Boolean(
    row.renewalGeneratedPreview?.generatedBy==='homeroom'&&row.renewalGeneratedPreview.resultLessons?.length||
    !row.transferredAt&&(legacyRenewalPreview(row)||row.previewOrder?.renewalPreview?.resultLessons?.length&&
      row.previewOrder.renewalPreview.generatedBy!=='educator')
  );
  const canTransferRenewal=row=>!educatorRenewals&&!hasHomeroomGeneratedRenewal(row)&&!row.closedAt&&!row.confirmedPreplanId&&
    row.status!=='已关闭'&&!row.transferredAt&&!row.formalGeneratedAt&&!row.formalOrder&&!row.linkedOrderIds?.length;
  const canOperateRenewal=row=>!row.closedAt&&row.status!=='已关闭'&&(row.transferredAt
    ?educatorRenewals&&Boolean(row.assignedAt)&&window.renewalQueueData.transferredStatus(row)==='教务处理中'
    :!educatorRenewals);
  const canLaunchRenewalFormal=row=>!educatorRenewals&&!row.closedAt&&(row.transferredAt
    ?window.renewalQueueData.transferredStatus(row)==='教务已完结'&&Boolean(row.confirmedPreplanId)
    :row.status!=='已关闭');
  const renewalPackageOptions=row=>window.homeroomRenewalForm.studentPackages(row.student);
  const renewalPlan=(row,id)=>id==='current'?row.renewalGeneratedPreview||row.previewOrder?.renewalPreview||legacyRenewalPreview(row):
    (row.renewalGeneratedVersions||[]).find((_,index)=>id==='renewal-plan-'+(index+1));
  const canConfirmRenewalPlan=row=>{
    const plan=renewalPlan(row,'current');
    if(!plan?.resultLessons?.length||row.closedAt||row.confirmedPreplanId)return false;
    return Boolean(row.transferredAt)&&window.renewalQueueData.transferredStatus(row)==='教务处理中'&&plan.generatedBy==='educator';
  };
  const canCloseRenewal=row=>(canOperateRenewal(row)||educatorRenewals&&row.transferredAt&&!row.closedAt)&&
    (!row.transferredAt||['教务待分配','教务处理中'].includes(window.renewalQueueData.transferredStatus(row)))&&
    !row.confirmedPreplanId&&!row.formalGeneratedAt&&!row.formalOrder&&!row.linkedOrderIds?.length&&
    (row.transferredAt?!canConfirmRenewalPlan(row):!renewalPlan(row,'current')?.resultLessons?.length);
  function updateRenewal(row,changes){
    const updated={...row,...changes};
    try{localStorage.setItem(renewalStore,JSON.stringify(renewals.map(item=>item===row?updated:item)));}
    catch{return false;}
    Object.assign(row,updated);
    return true;
  }
  function transferRenewal(row,{reasons,remark},snapshot){
    row=renewals.find(item=>item.id===row.id)||row;
    if(!canTransferRenewal(row)||!Array.isArray(reasons)||!reasons.length||!canTransferRenewalSnapshot(snapshot))return false;
    const transferReason=reasons.join('、');
    const next={...row,consultType:'1V1',transferredAt:plans.timestamp(),transferReasons:reasons,transferReason,transferRemark:remark,
      status:'教务待分配',handler:'',handlerName:'',completedAt:''};
    if(snapshot)next.previewOrder={...renewalOrder(row),renewalProgress:snapshot};
    const updated=renewals.map(item=>item===row?next:item);
    try{localStorage.setItem(renewalStore,JSON.stringify(updated));}
    catch{return false;}
    Object.assign(row,next);
    return true;
  }

  const canTransferRenewalSnapshot=snapshot=>Boolean(snapshot?.fromTeacherPicker||snapshot?.analysisLimitReached);
  function openRenewalTransfer(row,operation,snapshot){
    if(!canTransferRenewalSnapshot(snapshot)||!canTransferRenewal(renewals.find(item=>item.id===row.id)||row))return;
    openTransferDialog({
      mode:'renewal-transfer-only',
      init:{kind:'RENEWAL_DETAIL_INIT',detail:{...renewalDetailData(row,renewalOrder(row)),allowRenewalTransfer:true}},
      closeKind:'RENEWAL_DETAIL_CLOSE',confirmKind:'RENEWAL_DETAIL_TRANSFER',
      confirm:data=>transferRenewal(row,data,snapshot),
      onSuccess:()=>{operation.close();if(page?.rows===renewals)renderRows();}
    });
  }

  function openTransferDialog({mode,init,closeKind,confirmKind,confirm,onSuccess}){
    const dialog=document.createElement('dialog');
    dialog.className='hr-service-dialog hr-renewal-transfer-dialog';
    dialog.setAttribute('aria-label','转教务处理');
    const frame=document.createElement('iframe');
    frame.className='hr-renewal-detail-frame';
    frame.title='转教务处理';
    frame.src=`index.html?embed-renewal-detail=1&${mode}=1`;
    dialog.append(frame);
    const messageOrigin=location.protocol==='file:'?'*':location.origin;
    const receive=event=>{
      if(!isOrderFrameMessage(event,frame))return;
      if(event.data?.kind===closeKind)dialog.close();
      if(event.data?.kind!==confirmKind)return;
      if(!confirm(event.data)){
        if(mode==='scheduling-transfer-only')frame.contentWindow.postMessage({kind:'SCHEDULING_TRANSFER_FAILED'},messageOrigin);
        return;
      }
      dialog.close();
      onSuccess();
    };
    window.addEventListener('message',receive);
    frame.addEventListener('load',()=>frame.contentWindow.postMessage(init,messageOrigin),{once:true});
    dialog.addEventListener('close',()=>{
      window.removeEventListener('message',receive);
      dialog.remove();
    },{once:true});
    document.body.append(dialog);
    dialog.showModal();
  }

  function renewalDetailData(row,order){
    const summary=renewalListRow(row,renewalApprovals());
    const {submission}=order;
    const snapshot=row.renewalGeneratedPreview||order.renewalPreview;
    const packages=assignment.packages(order);
    const requirements=renewalSubmissionWithRequirements(submission,snapshot);
    const courseGroups=packages.map(group=>({
      ...group,
      historical:group.courses.every(window.homeroomRenewalForm.hasPurchasedPackage),
      courses:group.courses.map(course=>({...course,subject:course.subject||course.name}))
    }));
    const courses=courseGroups.flatMap(group=>group.courses);
    const plannedCourses=new Map(courses.map((course,index)=>[course.schedulingCourseId||'course-'+(index+1),index]));
    const toPreplan=plan=>{
      if(!plan?.resultLessons?.length)return undefined;
      const teachers=courses.map((course,index)=>{
        const id=course.schedulingCourseId||'course-'+(index+1);
        return plan.direct?.[id]||plan.selected?.[id];
      });
      const lessons=plan.resultLessons.flatMap(([date,slot,id,remark])=>{
        const courseIndex=plannedCourses.get(id);
        if(courseIndex===undefined)return [];
        const [start,end]=slot.split('-').map(clock=>{
          const [hours,minutes]=clock.split(':').map(Number);
          return hours*60+minutes;
        });
        return [{date,slot,courseIndex,remark,teacher:teachers[courseIndex],durationHours:(end-start)/60}];
      });
      if(!lessons.length)return undefined;
      return {lessons,teachers,generatedBy:plan.generatedBy||'homeroom',
        generatedByName:plan.generatedByName||summary.handler,generatedAt:plan.generatedAt||plan.createdAt};
    };
    const formalRecord=row.formalOrder;
    const generatedOrders=row.formalOrderResults?.map(({id,name})=>({id,course:name}))||
      (formalRecord?(assignment.combined(formalRecord)?assignment.children(formalRecord):[formalRecord]):[]);
    const formalOrders=new Map(generatedOrders.map(order=>[String(order.id),order]));
    const renewalId=assignment.renewalRowId(row);
    const linkedIds=[...(row.linkedOrderIds||[]).map(String)];
    for(const [id,renewalIds] of assignment.readRenewalLinks()){
      if(renewalIds.includes(renewalId))linkedIds.push(id);
    }
    for(const id of linkedIds){
      const linked=findRenewalFormalOrder(id);
      if(linked&&!formalOrders.has(id))formalOrders.set(id,{id,course:linked.name});
    }
    return {
      id:row.id,isRenewal:true,schemeNo:row.schemeNo,name:row.name,consultType:'1V1',
      customerName:row.student,customerNo:row.customerNo,initiatorRole:'学管师',managerName:row.creator,
      status:summary.status,handlerName:summary.handler,created:row.created,completedAt:summary.completedAt,
      transferredToEducator:Boolean(row.transferredAt),transferredAt:row.transferredAt,educatorRenewalView:educatorRenewals,
      rejectReason:row.rejectReason,canOperateRenewal:canOperateRenewal(row),
      canLaunchRenewalFormal:canLaunchRenewalFormal(row),canCloseRenewal:canCloseRenewal(row),
      canConfirmRenewalPlan:canConfirmRenewalPlan(row),confirmedPreplanId:row.confirmedPreplanId,planConfirmed:Boolean(row.confirmedPreplanId),
      transferReasons:row.transferReasons,transferReason:row.transferReason,transferRemark:row.transferRemark,
      approvalResult:summary.approval,formalGenerated:summary.linked==='已发起',formalOrders:[...formalOrders.values()],
      linkedOrderIds:[...new Set([...formalOrders.keys(),...linkedIds])],canAssociateOrders:canAssociateRenewalOrders(row),
      formalOrderChoices:canAssociateRenewalOrders(row)?associableRenewalOrders():[],courses,courseGroups,
      start:snapshot?.orderDates?.start||requirements.start,
      end:requirements.endMode==='FINISH_ALL'?'':snapshot?.orderDates?.end||requirements.end,
      requirement:requirements.originalTimeRequirement||requirements.requirement,
      attachments:requirements.requirementAttachments,supplements:snapshot?.supplementHistory||order.supplements,
      teacherStyles:requirements.extra?.teacherStyles,teacherGender:requirements.extra?.teacherGender,
      otherRequirement:requirements.otherRequirement,
      preview:toPreplan(snapshot),
      preplanVersions:(row.renewalGeneratedVersions||[]).flatMap((version,index)=>{
        const preview=toPreplan(version);
        return preview?[{id:'renewal-plan-'+(index+1),preview}]:[];
      })
    };
  }
  const canAssociateRenewalOrders=row=>!educatorRenewals&&!row.closedAt&&row.status!=='已关闭'&&
    (!row.transferredAt||window.renewalQueueData.transferredStatus(row)==='教务已完结');
  const associableRenewalOrders=()=>[...combinedOrders,...orders]
    .filter(row=>row.order?.id&&row.property==='新增排课单')
    .map(row=>({id:String(row.order.id),course:row.name}));
  const findRenewalFormalOrder=id=>[...combinedOrders,...combinedOrders.flatMap(row=>row.suborders||[]),...orders]
    .find(row=>String(row.order?.id)===String(id));

  function openRenewalDetail(dialog,row,trigger,{confirmOnOpen=false,associationView=false}={}){
    const frame=document.createElement('iframe');
    frame.className='hr-renewal-detail-frame';
    frame.title='查看续排方案';
    frame.src='index.html?embed-renewal-detail=1#smart-consult';
    dialog.classList.add('hr-renewal-detail-dialog');
    dialog.setAttribute('aria-label',frame.title);
    const initialize=()=>{
      const detail={...renewalDetailData(row,renewalOrder(row)),confirmOnOpen,associationView};
      frame.contentWindow.postMessage({kind:'RENEWAL_DETAIL_INIT',detail},location.protocol==='file:'?'*':location.origin);
    };
    function receive(event){
      if(!isOrderFrameMessage(event,frame))return;
      if(event.data?.kind==='RENEWAL_DETAIL_CLOSE'){dialog.close();return;}
      row=renewals.find(item=>item.id===row.id)||row;
      if(event.data?.kind==='RENEWAL_DETAIL_ASSIGN'&&educatorRenewals&&row.transferredAt){
        const staff=assignment.findEducator(String(event.data.staffNo||''));
        const count=staff&&window.renewalQueueData.assign([String(row.id)],staff,plans.timestamp(),owner);
        if(count){
          const updated=JSON.parse(localStorage.getItem(renewalStore)).find(item=>item.id===row.id);
          Object.assign(row,updated);
          renderRows();
          initialize();
        }else frame.contentWindow.postMessage({kind:'RENEWAL_DETAIL_UPDATE_FAILED'},location.protocol==='file:'?'*':location.origin);
        return;
      }
      const finishing=event.data?.kind==='RENEWAL_DETAIL_CONFIRM'&&canConfirmRenewalPlan(row)&&
        renewalPlan(row,event.data.planId)?.resultLessons?.length;
      const closing=event.data?.kind==='RENEWAL_DETAIL_CLOSE_PLAN'&&!row.transferredAt&&canCloseRenewal(row);
      const rejectReason=event.data?.kind==='RENEWAL_DETAIL_REJECT'&&typeof event.data.reason==='string'
        ?event.data.reason.trim().slice(0,1000):'';
      const rejecting=Boolean(rejectReason&&educatorRenewals&&row.transferredAt&&canCloseRenewal(row));
      if(finishing||closing||rejecting){
        const completedAt=plans.timestamp();
        const changed=updateRenewal(row,{status:row.transferredAt?(finishing?'教务已完结':'教务已驳回'):'已关闭',completedAt,
          ...(finishing?{confirmedPreplanId:event.data.planId}:{closedAt:completedAt}),
          ...(rejecting?{rejectReason}:{})});
        if(changed){
          renderRows();
          if(finishing&&confirmOnOpen){
            const snapshot=renewalPlan(row,row.confirmedPreplanId);
            cleanup();
            openRenewalOperation(dialog,row,{snapshot});
          }else initialize();
        }
        else frame.contentWindow.postMessage({kind:'RENEWAL_DETAIL_UPDATE_FAILED'},location.protocol==='file:'?'*':location.origin);
        return;
      }
      if(event.data?.kind==='RENEWAL_DETAIL_FORMAL'&&canLaunchRenewalFormal(row)){
        const {planId}=event.data;
        if(row.transferredAt&&planId!==row.confirmedPreplanId)return;
        const snapshot=renewalPlan(row,planId);
        if(!snapshot?.resultLessons?.length)return;
        cleanup();
        openRenewalOperation(dialog,row,{snapshot,launchFormal:true});
        return;
      }
      if(event.data?.kind==='RENEWAL_DETAIL_OPERATION'&&canOperateRenewal(row)){
        cleanup();
        openRenewalOperation(dialog,row);
      }
      if(event.data?.kind==='RENEWAL_DETAIL_LINK_ORDERS'){
        const ids=event.data.orderIds;
        const choices=new Set(associableRenewalOrders().map(item=>item.id));
        const linked=canAssociateRenewalOrders(row)&&Array.isArray(ids)&&ids.every(id=>choices.has(id))&&
          assignment.linkRenewalOrders(ids,[assignment.renewalRowId(row)]);
        frame.contentWindow.postMessage({kind:linked?'RENEWAL_DETAIL_LINK_SAVED':'RENEWAL_DETAIL_UPDATE_FAILED'},
          location.protocol==='file:'?'*':location.origin);
        if(linked)initialize();
        return;
      }
      if(event.data?.kind==='RENEWAL_DETAIL_ORDER'){
        const id=event.data.id;
        if(!findRenewalFormalOrder(id))return;
        cleanup();
        openRenewalFormalOrder(dialog,id);
      }
    }
    function cleanup(){
      window.removeEventListener('message',receive);
      dialog.removeEventListener('close',cleanup);
      dialog.classList.remove('hr-renewal-detail-dialog');
      dialog.removeAttribute('aria-label');
      frame.remove();
    }
    dialog.addEventListener('close',cleanup,{once:true});
    dialog.addEventListener('close',()=>trigger?.focus({preventScroll:true}),{once:true});
    window.addEventListener('message',receive);
    frame.addEventListener('load',initialize,{once:true});
    dialog.replaceChildren(frame);
    if(!dialog.open)dialog.showModal();
  }
  function openRenewalOperation(dialog,row,{snapshot,launchFormal=false}={}){
    const order=renewalOrder(row);
    if(snapshot){
      order.renewalPreview=snapshot;
      delete order.renewalProgress;
    }
    dialog.replaceChildren();
    window.homeroomRenewalForm.openSchedule(dialog,order,{
      transfer:snapshot=>openRenewalTransfer(row,dialog,snapshot),
      ready:(snapshot,operation,planSnapshot)=>saveRenewalPlan(row.student,row.renewalCourses,
        {...(row.previewOrder||order),renewalPreview:snapshot},row,operation,planSnapshot),
      progress:snapshot=>{row.previewOrder={...(row.previewOrder||order),renewalProgress:snapshot};saveRenewalRows();},
      submitEducator:(ids,snapshot,requestId)=>submitRenewalEducatorOrder(row,order,ids,snapshot,requestId),
      associatePackages:links=>associateRenewalPackages(row,order,links),
      reanalyze:(packages,snapshot)=>openRenewalReanalysis(row,order,packages,snapshot,dialog),
      openOrder:id=>openRenewalFormalOrder(dialog,id),
      confirm:()=>openRenewalDetail(dialog,row,undefined,{confirmOnOpen:true}),
      preview:updated=>openRenewalDetail(dialog,updated)
    },{view:Boolean(snapshot||!order.renewalProgress&&order.renewalPreview?.resultLessons?.length),launchFormal,educator:educatorRenewals});
  }
  const pages = {
    '#my-scheduling': {
      title: '我的排课', add: '新增1V1排课单', rows: orders,
      columns: [['name', '排课单名称'], ['start', '发起时间'], ['type', '排课单类型'], ['handler', '处理人名称'],
        ['status', '排课单状态'], ['end', '完成时间'], ['applicant', '申请人名称'], ['property', '排课单属性']]
    },
    '#renewal-plans': {
      title: '续排方案', add: '新增续排方案', rows: renewals,
      columns: [['number','方案编号'],['name','方案名称'],['customer','客户信息'],
        ['course','课程'],['hours','总课时'],['creator','创建人'],['created','创建时间'],['progress','状态'],
        ['approval','教学审批'],['handler','处理人'],['completedAt','完成时间']]
    }
  };
  let page;
  let dedicated = true;
  let orderMode = 'individual';
  let filters = {};
  let pageNumber = 1;
  let pageSize = 10;
  let pageRows = [];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const input = (label, name, placeholder) => `<label>${label}<input name="${name}" placeholder="${placeholder}"></label>`;
  const select = (label, name, options, empty='请选择') => `<label>${label}<select name="${name}"><option value="">${empty}</option>${options.map(value => `<option value="${value}">${value}</option>`).join('')}</select></label>`;
  const action = (name, label) => `<button type="button" class="hr-service-link" data-action="${name}">${label}</button>`;
  const renewalDateFilters=[['创建时间','created'],['转交时间','transferredAt'],['完成时间','completedAt']];
  const dateRange = (label,key) => `<div class="hr-service-range"><span>${label}</span><div><input type="date" name="${key}From" aria-label="${label}开始日期"><span>至</span><input type="date" name="${key}To" aria-label="${label}结束日期"></div></div>`;
  const renewalFilters = () => input('方案编号','number','请输入方案编号')+input('方案名称','name','请输入方案名称')+
    input('客户信息','customer','请输入客户姓名或客户编号')+
    input('课程','course','请输入课程或课程包')+
    input('创建人','creator','姓名或工号')+dateRange('创建时间','created')+
    select('状态','progress',plans.progressOptions,'全部')+select('教学审批','approval',plans.approvalOptions,'全部')+
    input('处理人','handler','姓名或工号')+dateRange('转交时间','transferredAt')+dateRange('完成时间','completedAt');

  function setServiceOpen(open) {
    serviceToggle.setAttribute('aria-expanded', open);
    serviceMenu.hidden = !open;
  }

  function setOrderMode(mode) {
    orderMode = mode;
    pageNumber = 1;
    const field=panel.querySelector('select[name="status"]');
    if(page?.rows===orders&&field){
      const options=mode==='combined'?['待分配','处理中','已驳回','已完成']:statuses;
      const current=field.value;
      field.innerHTML='<option value="">全部</option>'+options.map(label=>'<option>'+label+'</option>').join('');
      field.value=options.includes(current)?current:'';
      if(!options.includes(filters.status))delete filters.status;
    }
    for (const option of panel.querySelectorAll('[data-order-mode]')) {
      option.setAttribute('aria-pressed', option.dataset.orderMode === mode);
    }
  }

  function showPage() {
    closeSelfScheduling();
    page = pages[location.hash];
    if (page?.rows !== orders && createDialog.open) createDialog.close();
    for (const link of serviceLinks) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const dialog = panel.querySelector('dialog');
    if (dialog?.open) dialog.close();
    if (!page) return;
    setServiceOpen(true);
    filters = {};
    pageNumber = 1;
    pageSize = 10;
    const ordersPage = page.rows === orders;
    panel.setAttribute('aria-label', page.title);
    panel.classList.toggle('hr-educator-renewal-queue',educatorRenewals);
    panel.innerHTML = `
      <div class="hr-role">班主任角色: <span>班课班主任</span><button type="button" class="hr-role-switch" role="switch" aria-label="专属班主任" aria-checked="${dedicated}"></button><span>专属班主任</span></div>
      ${ordersPage?'<p class="hr-lesson-status" id="hrOrderSubmissionStatus" role="status" hidden></p>':''}
      <form class="hr-filters hr-service-filters ${ordersPage?'':'hr-renewal-filters'}">
        ${ordersPage ? input('排课单名称', 'name', '课程') + select('排课单状态', 'status', orderMode==='combined'?['待分配','处理中','已驳回','已完成']:statuses)
          + select('排课单属性', 'property', properties) + select('排课单类型', 'type', types)
          + input('申请人姓名', 'applicant', '请输入姓名') : renewalFilters()}
        <div class="hr-filter-actions"><button type="reset" class="hr-button">重置</button><button type="submit" class="hr-button hr-primary">查询</button></div>
      </form>
      <div class="hr-list-actions hr-service-actions">${ordersPage ? `<div class="order-list-mode" role="group" aria-label="排课单列表视图">
        <button type="button" data-order-mode="combined" aria-pressed="${orderMode === 'combined'}">组合排课单</button>
        <button type="button" data-order-mode="individual" aria-pressed="${orderMode === 'individual'}">排课单</button>
      </div>` : ''}<button type="button" class="hr-button hr-primary" data-action="add">${page.add}</button></div>
      <div class="hr-table-scroll"><table class="hr-table hr-service-table ${ordersPage ? 'hr-order-list' : 'hr-renewal-list'}">
      <thead><tr>${page.columns.map(([, label]) => `<th scope="col">${label}</th>`).join('')}<th scope="col">操作</th>${ordersPage?'<th scope="col"><span class="hr-table-settings" aria-label="列表设置">☷</span></th>':''}</tr></thead><tbody></tbody>
      </table></div>
      <nav class="hr-pagination" aria-label="列表分页"></nav>
      <dialog class="hr-service-dialog" aria-labelledby="hrServiceDialogTitle"></dialog>`;
    if(!ordersPage)panel.querySelector('dialog').addEventListener('close',event=>{
      if(event.currentTarget.isConnected)renderRows();
    });
    const form = panel.querySelector('form');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const invalid=renewalDateFilters.find(([,key])=>values[key+'From']&&values[key+'To']&&values[key+'From']>values[key+'To']);
      if (invalid) {
        const end = form.elements[invalid[1]+'To'];
        end.setCustomValidity('结束时间不能早于开始时间');
        end.reportValidity();
        return;
      }
      filters = values;
      pageNumber = 1;
      renderRows();
    });
    const clearInvalidDates=()=>renewalDateFilters.forEach(([,key])=>form.elements[key+'To']?.setCustomValidity(''));
    form.addEventListener('input', clearInvalidDates);
    form.addEventListener('reset', () => {
      clearInvalidDates();
      filters = {};
      pageNumber = 1;
      renderRows();
    });
    renderRows();
  }

  function openCreateOrder(draftId,{submission,renewalDialog}={}) {
    const status=panel.querySelector('#hrOrderSubmissionStatus');
    if(status)status.hidden=true;
    const frame = document.createElement('iframe');
    frame.title = '新增1V1排课单';
    const params = new URLSearchParams({'embed-homeroom-order':'1',v:'ai-draft-resume',dedicated:String(dedicated)});
    if(draftId)params.set('resume-order-draft',draftId);
    if(submission){
      params.set('renewal-reanalysis','1');
      frame.renewalDialog=renewalDialog;
      frame.addEventListener('load',()=>frame.contentWindow.postMessage(
        {kind:'homeroom-renewal-reanalysis-init',submission},location.protocol==='file:'?'*':location.origin
      ),{once:true});
    }
    frame.src = 'index.html?'+params;
    createDialog.replaceChildren(frame);
    createDialog.showModal();
  }

  window.openHomeroomOrderFromHeldSlots=(heldSlots,target,studentInfo)=>{
    const toMinutes=value=>{
      const [hours,minutes]=value.split(':').map(Number);
      return hours*60+minutes;
    };
    const slots=heldSlots.map(slot=>{
      const [start,end]=slot.time.split('-').map(toMinutes);
      return {...slot,start,end};
    }).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start);
    if(slots.some((slot,index)=>index>0&&slots[index-1].date===slot.date&&slots[index-1].end>slot.start)){
      return '所选保留时段有重叠，请调整后再排课。';
    }
    const source=target.courses[0];
    const requested=Number(source.hours)*60;
    const requestedMinutes=Math.round(requested);
    if(!Number.isFinite(requested)||requestedMinutes<=0||Math.abs(requested-requestedMinutes)>1e-7)return '请填写有效的排课课时，精确到分钟。';
    const availableMinutes=slots.reduce((sum,slot)=>sum+slot.end-slot.start,0);
    if(requestedMinutes>availableMinutes)return '请调整排课课时后重试。';
    const teacher=slots[0].teacher;
    if(!teacher||slots.some(slot=>!window.studentSlotLocks.sameTeacher(slot.teacher,teacher)))return '请选择同一位老师的保留时段。';
    const courseId='course-1';
    const toTime=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
    const lessons=[];
    const usedIds=[];
    let partial=null;
    let remaining=requestedMinutes;
    for(const slot of slots){
      if(!remaining)break;
      const minutes=Math.min(remaining,slot.end-slot.start);
      const end=toTime(slot.start+minutes);
      lessons.push([slot.date,toTime(slot.start)+'-'+end,courseId]);
      usedIds.push(slot.id);
      if(minutes<slot.end-slot.start)partial={id:slot.id,end};
      remaining-=minutes;
    }
    const courses=[{...source,package:target.name,schedulingCourseId:courseId,historicalTeacher:teacher,
      campus:source.mode==='线上'?'':source.campus||slots[0].campus||''}];
    const submission={
      student:studentInfo.student,studentInfo:{...studentInfo,name:studentInfo.student,number:studentInfo.customerNo},
      customerNo:studentInfo.customerNo,start:slots[0].date,endMode:'FINISH_ALL',end:'',
      type:'此科目续排',requirement:'使用所选保留时段排课',schedulingHandler:'self',
      packages:[{...target,courses}],courses
    };
    const order={
      id:'homeroom-'+crypto.randomUUID(),source:'homeroom',course:assignment.packageName(submission,submission.packages[0]),
      created:plans.timestamp(),type:types[0],attribute:properties[0],status:'处理中',
      handler:owner,applicant:owner,finished:'--',start:submission.start,submission,
      strategyAnalysis:{status:'NOT_REQUIRED'},heldSlotPlan:{lessons,teachers:{[courseId]:teacher}}
    };
    try{
      const saved=JSON.parse(localStorage.getItem(homeroomOrdersKey)||'[]');
      const previous=Array.isArray(saved)?saved:[];
      localStorage.setItem(homeroomOrdersKey,JSON.stringify([order,...previous]));
      let consumed=false;
      try{
        consumed=window.studentSlotLocks.consume(studentInfo.customerNo,usedIds,partial);
      }finally{
        if(!consumed)localStorage.setItem(homeroomOrdersKey,JSON.stringify(previous));
      }
      if(!consumed)return '所选保留时段已失效，请重新选择。';
    }catch{
      return '排课单保存失败，请重试。';
    }
    const {rows:[row]}=orderRowsFor(order,dedicated);
    orders.unshift(row);
    setOrderMode('individual');
    const detail=document.createElement('dialog');
    detail.className='hr-service-dialog';
    document.body.append(detail);
    detail.addEventListener('close',()=>detail.remove(),{once:true});
    openOrderDetail(detail,row,{openHeldSchedule:true});
    return '';
  };

  function addSubmittedOrder(order) {
    const {rows,parent} = orderRowsFor(order,dedicated);
    orders.unshift(...rows);
    if (parent) combinedOrders.unshift(parent);
    setOrderMode(parent ? 'combined' : 'individual');
    panel.querySelector('.hr-service-filters')?.reset();
    const handler=assignment.schedulingHandler(order);
    if(handler==='self'){
      createDialog.close();
      openSelfScheduling(parent||rows[0]);
    }else if(handler==='educator'){
      createDialog.close();
      const status=panel.querySelector('#hrOrderSubmissionStatus');
      if(status){
        status.textContent='排课单提交成功';
        status.hidden=false;
      }
    }
  }

  function isOrderFrameMessage(event, frame) {
    // Local prototype frames have opaque origins when opened from disk.
    const origin = location.protocol === 'file:' ? 'null' : location.origin;
    return event.source === frame?.contentWindow && event.origin === origin;
  }

  window.addEventListener('message', event => {
    if (!createDialog.open || !isOrderFrameMessage(event, createDialog.querySelector('iframe'))) return;
    if (event.data?.kind === 'homeroom-order-created' && event.data.order?.submission?.courses?.length) {
      createDialog.querySelector('iframe')?.renewalDialog?.close();
      addSubmittedOrder(event.data.order);
    }
    if (event.data?.kind === 'homeroom-order-close') createDialog.close();
    if (event.data?.kind === 'homeroom-drawer-open') createDialog.classList.add('hr-scheduling-active');
    if (event.data?.kind === 'homeroom-drawer-close') createDialog.classList.remove('hr-scheduling-active');
  });

  function orderFrameData(row) {
    const order = {
      ...row.order, id: row.order?.id ?? row.id, course: row.name,
      created: row.start, type: row.type, attribute: row.property,
      handler: row.suborders ? row.order.handler : row.handler,
      status: row.suborders ? row.order.status : row.status, finished: row.end, applicant: row.applicant,
      initiatorRole: row.order?.initiatorRole||(!row.order?.source&&row.applicant===owner?'班主任':undefined),
      submission: row.submission || {courses: []}
    };
    delete order.childOrders;
    const params = new URLSearchParams({
      'embed-homeroom-order-detail': '1', 'order-list-view': String(order.id),
      'order-mode': row.suborders ? 'combined' : 'individual'
    });
    return {order,params};
  }

  function schedulingFrameUrl(order,params){
    return `educator/index.html?${params}#flow-order=${encodeURIComponent(JSON.stringify(order))}`;
  }

  function openSelfScheduling(row,{resume=false}={}){
    const {order,params}=orderFrameData(row);
    params.set('open-homeroom-schedule','1');
    if(resume)params.set('resume-homeroom-schedule','1');
    const frame=document.createElement('iframe');
    frame.title='班主任排课';
    frame.src=schedulingFrameUrl(order,params);
    selfSchedulingPage.replaceChildren(frame);
    activeSelfSchedulingOrder=order;
    selfSchedulingPage.hidden=false;
    frame.focus();
  }

  function closeSelfScheduling(){
    if(selfSchedulingPage.hidden)return;
    selfSchedulingPage.hidden=true;
    activeSelfSchedulingOrder=null;
    selfSchedulingPage.replaceChildren();
    if(page?.rows===orders)renderRows();
  }

  function openSchedulingTransfer(order,onSuccess,submit){
    openTransferDialog({
      mode:'scheduling-transfer-only',init:{kind:'SCHEDULING_TRANSFER_INIT'},
      closeKind:'SCHEDULING_TRANSFER_CLOSE',confirmKind:'SCHEDULING_TRANSFER_CONFIRM',
      confirm:data=>{
        if(submit)return submit(data);
        if(order.id===sampleOrder.id||order.combinedOrderId===sampleOrder.id){
          try{
            const saved=JSON.parse(localStorage.getItem(homeroomOrdersKey)||'[]');
            if(!saved.some(item=>item.id===sampleOrder.id))
              localStorage.setItem(homeroomOrdersKey,JSON.stringify([sampleOrder,...saved]));
          }catch{return false;}
        }
        return assignment.transferToEducator(order,data);
      },
      onSuccess:()=>{
        onSuccess();
        const status=panel.querySelector('#hrOrderSubmissionStatus');
        if(status){status.textContent='已转交教务处理';status.hidden=false;}
      }
    });
  }
  window.openHomeroomSchedulingTransfer=openSchedulingTransfer;

  let activeSelfSchedulingOrder=null;
  window.addEventListener('message',event=>{
    if(!isOrderFrameMessage(event,selfSchedulingPage.querySelector('iframe')))return;
    if(event.data?.kind==='homeroom-order-detail-close')closeSelfScheduling();
    if(event.data?.kind==='homeroom-order-schedule-finished'&&activeSelfSchedulingOrder){
      const order=assignment.apply(activeSelfSchedulingOrder);
      const params=new URLSearchParams({'embed-homeroom-order-detail':'1','order-list-view':String(order.id),
        'order-mode':assignment.combined(order)?'combined':'individual'});
      selfSchedulingPage.querySelector('iframe').src=schedulingFrameUrl(order,params);
      if(page?.rows===orders)renderRows();
    }
    if(event.data?.kind==='homeroom-order-transfer'&&activeSelfSchedulingOrder)
      openSchedulingTransfer(activeSelfSchedulingOrder,closeSelfScheduling);
  });
  serviceMenu.addEventListener('click',event=>{
    if(event.target.closest('a[href="#my-scheduling"]'))closeSelfScheduling();
  });

  function openOrderDetail(dialog,row,{goSchedule=false,openHeldSchedule=false}={}){
    const {order,params}=orderFrameData(row);
    if(goSchedule)params.set('open-renewal-formal','1');
    if(educatorRenewals)params.set('educator-renewal-operation','1');
    if(!educatorRenewals&&order.attribute==='新增排课单'&&
      (order.source==='homeroom'||!order.source&&order.applicant===owner))params.set('link-renewal','1');
    if(openHeldSchedule)params.set('open-held-schedule','1');
    const frame = document.createElement('iframe');
    frame.className = 'hr-order-detail-frame';
    frame.title = row.suborders ? '组合排课单详情' : '排课单详情';
    frame.src = schedulingFrameUrl(order,params);
    dialog.replaceChildren(frame);
    dialog.setAttribute('aria-label',frame.title);
    const close = event => {
      if(!isOrderFrameMessage(event,frame))return;
      if(event.data?.kind==='homeroom-order-detail-close')dialog.close();
      if(event.data?.kind==='homeroom-order-transfer'&&!educatorRenewals)
        openSchedulingTransfer(order,()=>{renderRows();dialog.close();});
      if(event.data?.kind==='homeroom-order-schedule-open'&&assignment.schedulingHandler(order)==='self'){
        dialog.close();
        openSelfScheduling(row);
      }
    };
    window.addEventListener('message',close);
    dialog.addEventListener('close',() => {
      window.removeEventListener('message',close);
      dialog.removeAttribute('aria-label');
      frame.remove();
      if(page)renderRows();
    },{once:true});
    if(!dialog.open)dialog.showModal();
  }

  function openRenewalFormalOrder(dialog,id){
    const row=findRenewalFormalOrder(id);
    if(!row)return;
    openOrderDetail(dialog,row,{goSchedule:true});
  }
  panel.addEventListener('renewal-view-generated-plan',event=>{
    const dialog=event.target.closest('dialog');
    const row=renewals.find(item=>item.id===event.detail.id);
    if(dialog&&row)openRenewalDetail(dialog,row,undefined,{confirmOnOpen:event.detail.confirmOnOpen});
  });
  panel.addEventListener('renewal-open-formal-order',event=>{
    const dialog=event.target.closest('dialog');
    if(dialog)openRenewalFormalOrder(dialog,event.detail.id);
  });

  function canResumeScheduling(row){
    if(row.draftId||row.status!=='处理中'||!row.order?.submission?.courses?.length)return false;
    const active=order=>order.status==='处理中'&&assignment.schedulingHandler(order)==='self';
    return row.suborders?assignment.children(row.order).some(active):active(assignment.apply(row.order));
  }

  function renderRows() {
    window.planCourseTooltip.close();
    const currentRow = row => {
      if (row.status === '已撤回') return row;
      const order = assignment.apply(row.order || {id:row.id,status:row.status,handler:row.handler});
      return {...row,status:order.status,handler:order.handler,end:order.finished||row.end};
    };
    let source = page.rows;
    if (source === orders) {
      const shared=window.classChangeOrders.read().map(order=>orderRowsFor(order,true));
      source = orderMode === 'combined' ? [...shared.map(({parent})=>parent).filter(Boolean),...combinedOrders].map(row => {
        const summary = assignment.summarize(row.order);
        return {...row,status:summary.status==='已完结'?'已完成':summary.status,handler:summary.handler,end:summary.finished||row.end};
      }) : [...new Map([...shared.flatMap(({rows})=>rows),...orders,...combinedOrders.flatMap(row=>orderRowsFor(row.order,row.dedicated).rows)]
        .map(row=>[row.order?.id??row.id,row])).values()].map(currentRow);
    } else {
      const approvals=renewalApprovals();
      source=renewals.filter(row=>!educatorRenewals||row.transferredAt).map(row=>renewalListRow(row,approvals));
    }
    if(page.rows===orders && orderMode==='individual'){
      let drafts=[];
      try { drafts=JSON.parse(localStorage.getItem('teacher-scheduling-v3-pending-submissions-homeroom')||'[]'); } catch {}
      if(Array.isArray(drafts))source=[...drafts.filter(draft=>draft.savedForLater).map(draft=>({
        draftId:draft.id,name:draft.course,start:draft.created,type:types[0],handler:'--',status:'待提交',
        end:'--',applicant:owner,property:properties[0],dedicated:draft.dedicated??true
      })),...source];
    }
    const results = source.filter(row => (educatorRenewals||row.dedicated === dedicated) && Object.entries(filters).every(([key, value]) => {
      const query=value.trim();
      if (!query) return true;
      const range=/^(created|transferredAt|completedAt)(From|To)$/.exec(key);
      if(range){
        const date=row[range[1]]?.slice(0,10);
        return Boolean(date&&(range[2]==='From'?date>=query:date<=query));
      }
      if(key==='course')return row.courseTitle.toLowerCase().includes(query.toLowerCase());
      if(['name','applicant','number','customer','creator','handler'].includes(key)){
        const value=['creator','handler'].includes(key)&&row[key]===owner?row[key]+' VA000811':row[key];
        return String(value??'').toLowerCase().includes(query.toLowerCase());
      }
      return row[key] === query;
    }));
    const count = Math.max(1, Math.ceil(results.length / pageSize));
    pageNumber = Math.min(count, Math.max(1, pageNumber));
    const start = (pageNumber - 1) * pageSize;
    pageRows = results.slice(start, start + pageSize);
    panel.querySelector('tbody').innerHTML = pageRows.map((row, index) => `
      <tr data-row="${index}">
        ${page.columns.map(([key]) => key==='course'?window.planCourseTooltip.cell(row):`<td title="${escape(row[key]??'--')}">${page.rows === orders && key === 'name'
          ? action(row.draftId?'resume':'view', (row.combined ? '<span class="order-origin-badge">组合</span>' : '') + escape(row[key]))
          : escape(row[key]===undefined||row[key]===null||row[key]===''?'--':row[key])}</td>`).join('')}
        <td>${page.rows === orders ? (row.draftId ? action('resume','去提交') : canResumeScheduling(row) ? action('resume-scheduling','去排课') :
          !row.suborders && row.status === '待分配' ? action('withdraw', '撤回') : '')
          : action('preview','预览') + action('view','查看') +
            (educatorRenewals&&row.status==='教务待分配'?action('assign-renewal','分配'):
              canDeleteRenewal(row)?action('delete','删除'):'')}</td>${page.rows===orders?'<td></td>':''}
      </tr>`).join('') || `<tr><td colspan="${page.columns.length + (page.rows===orders?2:1)}" class="hr-empty">暂无数据</td></tr>`;
    const pagination = panel.querySelector('.hr-pagination');
    pagination.innerHTML = `
      <button type="button" data-page="${pageNumber - 1}" aria-label="上一页" ${pageNumber === 1 ? 'disabled' : ''}>‹</button>
      ${Array.from({length: count}, (_, index) => {
        const number = index + 1;
        return `<button type="button" data-page="${number}" ${number === pageNumber ? 'class="hr-page-current" aria-current="page"' : ''}>${number}</button>`;
      }).join('')}
      <button type="button" data-page="${pageNumber + 1}" aria-label="下一页" ${pageNumber === count ? 'disabled' : ''}>›</button>
      <select aria-label="每页条数">${[10, 20, 50].map(size => `<option value="${size}" ${size === pageSize ? 'selected' : ''}>${size}条/页</option>`).join('')}</select>
      <span>共 ${results.length} 条</span>
      <label>前往 <input aria-label="前往页码" type="number" min="1" max="${count}" value="${pageNumber}"> 页</label>`;
    pagination.querySelector('select').addEventListener('change', event => {
      pageSize = Number(event.target.value);
      pageNumber = 1;
      renderRows();
    });
    pagination.querySelector('input').addEventListener('change', event => {
      pageNumber = Number(event.target.value) || 1;
      renderRows();
    });
  }

  function openDialog(actionName, row,trigger) {
    if(actionName==='resume'&&row?.draftId){openCreateOrder(row.draftId);return;}
    const dialog = panel.querySelector('dialog');
    const ordersPage = page.rows === orders;
    if(ordersPage&&actionName==='resume-scheduling'&&row&&canResumeScheduling(row)){
      openSelfScheduling(row,{resume:true});
      return;
    }
    if (ordersPage && actionName === 'view' && row) {
      openOrderDetail(dialog,row);
      return;
    }
    if (actionName === 'add' && !ordersPage) {
      window.homeroomRenewalForm.open(dialog,saveRenewalPlan,openRenewalTransfer,{
        submitEducator:submitRenewalEducatorOrder,associatePackages:associateRenewalPackages,
        reanalyze:(row,order,packages,snapshot)=>openRenewalReanalysis(row,order,packages,snapshot,dialog)
      });
      return;
    }
    if (!ordersPage && actionName === 'preview' && row) {
      const order=renewalOrder(row);
      const progress=order.renewalProgress;
      if(!row.transferredAt&&!row.closedAt&&progress?.renewalStep==='schedule')order.renewalPreview=progress;
      const openDetails=canAssociateRenewalOrders(row)?()=>openRenewalDetail(dialog,row,trigger,{associationView:true}):null;
      window.homeroomRenewalPreview.open(dialog,row,order,trigger,openDetails);
      return;
    }
    if (!ordersPage && actionName === 'view' && row) {
      if(!educatorRenewals&&!row.transferredAt&&!row.closedAt&&row.status!=='已关闭'){
        openRenewalOperation(dialog,row);
      }else openRenewalDetail(dialog,row,trigger);
      return;
    }
    if(actionName==='assign-renewal'&&educatorRenewals&&row?.transferredAt&&!row.assignedAt){
      dialog.removeAttribute('aria-label');
      dialog.innerHTML=`<form method="dialog"><header><h2 id="hrServiceDialogTitle">分配续排方案</h2></header>
        <div class="hr-service-dialog-body"><label>处理人 <select name="handler" required><option value="">请选择教务</option>
        <option>李春玲</option><option>王若华</option><option>刘敏</option></select></label></div>
        <footer><button type="button" class="hr-button" data-close-assign>取消</button><button type="submit" class="hr-button hr-primary">确认分配</button></footer></form>`;
      dialog.querySelector('[data-close-assign]').onclick=()=>dialog.close();
      dialog.querySelector('form').onsubmit=event=>{
        event.preventDefault();
        if(row.assignedAt)return;
        const handler=event.currentTarget.elements.handler.value;
        Object.assign(row,{handler,handlerName:handler,assignedAt:plans.timestamp(),status:'教务处理中'});
        saveRenewalRows();
        dialog.close();
      };
      dialog.showModal();
      return;
    }
    if (!row || !['delete','withdraw'].includes(actionName)||actionName==='delete'&&!canDeleteRenewal(row)) return;
    const verb = actionName === 'delete' ? '删除' : '撤回';
    const title = verb + (ordersPage ? '排课单' : '续排方案');
    dialog.innerHTML = `<form method="dialog"><header><h2 id="hrServiceDialogTitle">${title}</h2><button type="button" class="hr-dialog-close" aria-label="关闭">×</button></header>
      <div class="hr-service-dialog-body"><p>确认${verb}「${escape(row.name)}」？</p></div>
      <footer><button type="button" class="hr-button" data-dismiss>取消</button>
      <button type="submit" class="hr-button hr-primary">确认${verb}</button></footer></form>`;
    dialog.querySelectorAll('.hr-dialog-close, [data-dismiss]').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (actionName === 'withdraw') {
        const order=row.order;
        if(order?.source==='homeroom-change'){
          const store=window.classChangeOrders;
          const pending={status:'已撤回',finished:store.timestamp()};
          if(assignment.apply(order).status==='待分配'){
            if(assignment.isChild(order))store.updatePackages(order.combinedOrderId,[order.packageIndex],pending);
            else store.update(order.id,pending);
          }
        }else{
          const original = orders.find(item => (item.order?.id ?? item.id) === (order?.id ?? row.id));
          if (original) original.status = '已撤回';
        }
      }
      if (actionName === 'delete'&&canDeleteRenewal(row)) {
        const index=renewals.indexOf(row);
        if(index>=0){renewals.splice(index,1);saveRenewalRows();}
      }
      dialog.close();
      renderRows();
    });
    dialog.showModal();
  }

  function associateRenewalPackages(row,order,links){
    const options=renewalPackageOptions(row);
    const ids=new Set(order.submission.courses.map((course,index)=>course.schedulingCourseId||'course-'+(index+1)));
    if(!canLaunchRenewalFormal(row)||!links||typeof links!=='object'||
      !Object.entries(links).every(([id,name])=>ids.has(id)&&options.includes(name)))return false;
    return updateRenewal(row,{renewalPackageLinks:{...row.renewalPackageLinks,...links}});
  }

  function openRenewalReanalysis(row,order,links,snapshot,renewalDialog){
    if(!canLaunchRenewalFormal(row)||!links||createDialog.open)return;
    const groups=new Map();
    for(const [index,course] of order.submission.courses.entries()){
      const id=course.schedulingCourseId||'course-'+(index+1);
      const name=links[id];
      if(!name)continue;
      if(!groups.has(name)){
        const meta=window.prototypeCourseCatalog.orderPackages.find(pack=>pack.name===name);
        groups.set(name,{...meta,name,courses:[]});
      }
      const {schedulingCourseId,specifiedTeacher,fixedTeacher,...fields}=course;
      groups.get(name).courses.push({...fields,package:name,
        isHistoricalCourse:window.homeroomRenewalForm.isHistorical(course)});
    }
    if(!groups.size)return;
    const packages=[...groups.values()];
    const courses=packages.flatMap(pack=>pack.courses);
    const submission={...renewalSubmissionWithRequirements(order.submission,snapshot),
      type:'此科目续排',packages,courses,schedulingHandler:courses.every(course=>course.isHistoricalCourse)?'self':'educator'};
    openCreateOrder(undefined,{submission,renewalDialog});
  }

  function submitRenewalEducatorOrder(row,source,ids,snapshot,requestId){
    if(educatorRenewals||!canLaunchRenewalFormal(row)||!Array.isArray(ids)||!ids.length||
      typeof requestId!=='string'||!/^renewal-educator-[0-9a-f-]{36}$/.test(requestId))return false;
    const chosen=new Set(ids);
    const submission=renewalSubmissionWithRequirements(source.submission,snapshot);
    const groups=new Map();
    let index=0;
    for(const pack of assignment.packages(source)){
      for(const course of pack.courses){
        index++;
        const courseId=course.schedulingCourseId||'course-'+index;
        if(!chosen.delete(courseId))continue;
        const name=row.renewalPackageLinks?.[courseId]||(window.homeroomRenewalForm.hasPurchasedPackage(course)?course.package||pack.name:'');
        if(!name)return false;
        if(!groups.has(name)){
          const meta=window.prototypeCourseCatalog.orderPackages.find(item=>item.name===name);
          groups.set(name,{...pack,...meta,name,courses:[]});
        }
        const {schedulingCourseId,currentTeacher,specifiedTeacher,fixedTeacher,...fields}=course;
        groups.get(name).courses.push({...fields,package:name});
      }
    }
    if(chosen.size||!groups.size)return false;
    const packages=[...groups.values()];
    const submitted={...submission,schedulingHandler:'educator',package:packages[0].name,
      packages,courses:packages.flatMap(pack=>pack.courses)};
    const order={id:requestId,source:'homeroom',renewalId:row.id,applicant:row.creator,
      course:packages.length>1?assignment.combinedName(submitted):assignment.packageName(submitted,packages[0]),
      attribute:'新增排课单',type:'1V1排课单',created:plans.timestamp(),start:submitted.start,finished:'--',
      submission:submitted,strategyAnalysis:{status:'NOT_STARTED'},supplements:snapshot?.supplementHistory||[]};
    Object.assign(order,assignment.initialRouting(order));
    try{
      const previous=JSON.parse(localStorage.getItem(homeroomOrdersKey)||'[]');
      if(!Array.isArray(previous))return false;
      if(previous.some(item=>item.id===requestId))return true;
      localStorage.setItem(homeroomOrdersKey,JSON.stringify([order,...previous]));
    }catch{return false;}
    const {rows,parent}=orderRowsFor(order,row.dedicated);
    orders.unshift(...rows);
    if(parent)combinedOrders.unshift(parent);
    if(page?.rows===orders)renderRows();
    return true;
  }

  function createRenewalFormalOrder(row,previewOrder,planSnapshot){
    const selected=previewOrder.renewalPreview;
    const submission=renewalSubmissionWithRequirements(previewOrder.submission,selected);
    const scheduled=new Set(selected.resultLessons.map(([, ,id])=>id));
    const excluded=new Set(selected.excludedCourseIds||[]);
    const links=row.renewalPackageLinks||{};
    const originalGroups=assignment.packages(previewOrder);
    const groups=new Map();
    let index=0;
    for(const pack of originalGroups){
      for(const course of pack.courses){
        index++;
        const oldId=course.schedulingCourseId||'course-'+index;
        if(excluded.has(oldId))continue;
        const name=links[oldId]||(window.homeroomRenewalForm.hasPurchasedPackage(course)?course.package||pack.name:'');
        if(!name)return null;
        if(!groups.has(name)){
          const meta=window.prototypeCourseCatalog.orderPackages.find(item=>item.name===name);
          groups.set(name,{...pack,...meta,name,courses:[]});
        }
        groups.get(name).courses.push({oldId,course:{...course,package:name}});
      }
    }
    const entries=[...groups.values()].flatMap(pack=>pack.courses);
    if(!entries.length||[...scheduled].some(id=>!entries.some(entry=>entry.oldId===id)))return null;
    const mapping=new Map(entries.map(({oldId},position)=>[oldId,'course-'+(position+1)]));
    const remapSnapshot=ids=>{
      const fields=['selected','direct','multiSpecified','teacherRequirements'];
      const mapped=Object.fromEntries(fields.map(field=>[field,Object.fromEntries(Object.entries(selected[field]||{})
        .filter(([id])=>ids.has(id)).map(([id,value])=>[ids.get(id),value]))]));
      return {...selected,...mapped,draft:null,
        resultLessons:selected.resultLessons.filter(([, ,id])=>ids.has(id)).map(([date,slot,id,...rest])=>[date,slot,ids.get(id),...rest]),
        newPlacedLessons:(selected.newPlacedLessons||[]).flatMap(key=>{
          const [date,slot,id]=key.split('|');
          return ids.has(id)?[[date,slot,ids.get(id)].join('|')]:[];
        })};
    };
    const packages=[...groups.values()].map(pack=>({...pack,courses:pack.courses.map(({oldId,course})=>
      ({...course,schedulingCourseId:mapping.get(oldId)}))}));
    const formalSubmission={...submission,packages,courses:packages.flatMap(pack=>pack.courses)};
    const order={
      id:'renewal-formal-'+crypto.randomUUID(),source:'homeroom',renewalId:row.id,
      course:assignment.combinedName(formalSubmission),status:'处理中',type:'1V1排课单',attribute:'新增排课单',
      created:selected.formalGeneratedAt,handler:row.handler||row.creator,applicant:row.creator,finished:'--',
      submission:formalSubmission,renewalFormalSnapshot:remapSnapshot(mapping)
    };
    if(!assignment.combined(order))order.course=assignment.packageName(formalSubmission,packages[0]);
    const results=orderRowsFor(order,row.dedicated);
    order.renewalFormalChildren=results.rows.map((item,groupIndex)=>{
      const ids=new Map([...groups.values()][groupIndex].courses.map(({oldId},position)=>[oldId,'course-'+(position+1)]));
      const snapshot=remapSnapshot(ids);
      item.order.renewalFormalSnapshot=snapshot;
      if(item.order.packageIndex!=null){
        const courses=item.order.submission.courses.map((course,index)=>({...course,schedulingCourseId:'course-'+(index+1)}));
        item.order.submission={...item.order.submission,courses,packages:item.order.submission.packages?.map(pack=>({...pack,courses}))};
      }
      return {id:item.order.id,snapshot};
    });
    const records=results.rows.map((item,index)=>({
      id:item.order.id,name:item.name,package:packages[index]?.name,
      courses:item.courses.map(course=>[course.item,course.subject||course.name,course.board,course.mode].filter(part=>part&&part!=='--').join('-')).join('、'),
      at:selected.formalGeneratedAt,created:'创建成功',synced:'已同步'
    }));
    const planUpdate=!row.transferredAt&&planSnapshot?.resultLessons?.length?{
      renewalGeneratedPreview:{...planSnapshot,generatedBy:'homeroom',generatedByName:row.creator},
      previewOrder:{...(row.previewOrder||previewOrder),renewalPreview:planSnapshot,renewalProgress:undefined}
    }:{};
    const completedAt=row.transferredAt?row.completedAt||selected.formalGeneratedAt:
      hasFormalRenewalOrders(row)?row.completedAt||row.formalGeneratedAt||selected.formalGeneratedAt:selected.formalGeneratedAt;
    if(!updateRenewal(row,{...planUpdate,formalOrders:[...renewalFormalOrders(row),order],
      linkedOrderIds:[...new Set([...(row.linkedOrderIds||[]),...renewalFormalOrders(row).map(item=>item.id),order.id])],
      formalOrderResults:[...(row.formalOrderResults||[]),...records],formalGeneratedAt:selected.formalGeneratedAt,
      completedAt,status:row.transferredAt?'教务已完结':'已完结'}))return null;
    orders.unshift(...results.rows);
    if(results.parent)combinedOrders.unshift(results.parent);
    return {...row,latestFormalOrderResults:records};
  }

  function saveRenewalPlan(student, courses, previewOrder, current, operation, planSnapshot) {
    if(current&&['生成续排方案','学管生成排课方案'].includes(operation?.action)){
      if(!canOperateRenewal(current)||!previewOrder.renewalPreview?.resultLessons?.length)return null;
      const published={...previewOrder.renewalPreview,generatedBy:educatorRenewals?'educator':'homeroom',
        generatedByName:educatorRenewals?current.handler:current.creator};
      const versions=[...(current.renewalGeneratedVersions||[])];
      if(current.renewalGeneratedPreview)versions.push(current.renewalGeneratedPreview);
      const next={...current,previewOrder:{...previewOrder,renewalProgress:undefined},renewalCourses:courses||current.renewalCourses,
        renewalGeneratedPreview:published,renewalGeneratedVersions:versions,
        status:current.transferredAt?'教务处理中':current.formalGeneratedAt||current.linkedOrderIds?.length?'已完结':'处理中',
        completedAt:current.formalGeneratedAt?current.completedAt:''};
      const updated=renewals.map(row=>row.id===current.id?next:row);
      try{localStorage.setItem(renewalStore,JSON.stringify(updated));}
      catch{return null;}
      Object.assign(current,next);
      return current;
    }
    if (current) {
      if(operation?.action==='发起正式排课'){
        if(!canLaunchRenewalFormal(current))return null;
        return createRenewalFormalOrder(current,previewOrder,planSnapshot);
      }
      if(courses)current.renewalCourses = courses;
      current.previewOrder = previewOrder;
      saveRenewalRows();
      return current;
    }
    const identity={id:previewOrder.id,student,customerNo:renewalCustomerNumbers[student]||'',created:plans.timestamp(),status:'处理中'};
    if(!plans.allocate(renewals,identity))return null;
    const name=plans.name(identity,'续排方案');
    const row = {
      ...identity,name,creator:owner,dedicated,
      package: [...new Set(courses.map(course => course.package))].join('、'),
      course: courses.map(course => course.course).join('、'),
      hours: courses.reduce((total, course) => total + course.hours, 0),
      renewalCourses: courses, previewOrder:{...previewOrder,course:name,allowRenewalTransfer:!educatorRenewals,
        submission:{...previewOrder.submission,customerNo:identity.customerNo}}
    };
    renewals.unshift(row);
    saveRenewalRows();
    panel.querySelector('.hr-service-filters').reset();
    return row;
  }

  serviceToggle.addEventListener('click', () => setServiceOpen(serviceMenu.hidden));
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.closest('dialog')) return;
    if (button.matches('.hr-role-switch')) {
      dedicated = !dedicated;
      button.setAttribute('aria-checked', dedicated);
      pageNumber = 1;
      renderRows();
    }
    if (button.dataset.orderMode && button.dataset.orderMode !== orderMode) {
      setOrderMode(button.dataset.orderMode);
      renderRows();
    }
    if (button.dataset.page) {
      pageNumber = Number(button.dataset.page);
      renderRows();
    }
    if (button.dataset.action) {
      if (button.dataset.action === 'add' && page.rows === orders) {
        openCreateOrder();
        return;
      }
      const row=pageRows[button.closest('tr')?.dataset.row];
      openDialog(button.dataset.action,row?.storedRow||row,button);
    }
  });
  window.addEventListener('hashchange', showPage);
  window.addEventListener('storage',event=>{
    if(event.key===renewalStore){
      try{
        const updated=JSON.parse(event.newValue||'[]');
        if(Array.isArray(updated))renewals.splice(0,renewals.length,...updated);
      }catch{}
      if(page?.rows===renewals)renderRows();
    }
    if(page?.rows===renewals&&event.key===approvalStore||page?.rows===orders&&event.key==='teacher-scheduling-v32-educator-assignments')renderRows();
  });
  window.addEventListener('class-change-orders-updated',()=>{if(page?.rows===orders)renderRows();});
  showPage();
  const openedRenewalId=new URLSearchParams(location.search).get('view-renewal-id');
  if(educatorRenewals&&openedRenewalId&&window.parent!==window){
    const close=()=>window.parent.postMessage({kind:'EDUCATOR_RENEWAL_DETAIL_CLOSE'},location.protocol==='file:'?'*':location.origin);
    const row=renewals.find(item=>String(item.id)===openedRenewalId&&item.transferredAt);
    if(row&&page?.rows===renewals){
      document.documentElement.classList.add('embedded-renewal-queue-detail');
      const dialog=panel.querySelector('dialog');
      dialog.addEventListener('close',close,{once:true});
      openRenewalDetail(dialog,row);
    }else close();
  }
})();
