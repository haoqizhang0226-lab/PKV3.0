(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const storageKey = 'teacher-scheduling-v3-full-flow-orders';
  const homeroomOrdersKey = 'teacher-scheduling-v3-homeroom-educator-orders';
  const assignment = window.packageOrderAssignment;
  const assignDialog=$('#educatorOrderAssignDialog');
  const assignee=$('#educatorOrderAssignee');
  let pendingAssignment=null;
  $('#educatorOrderAssignees').innerHTML=assignment.educatorOptions;
  assignDialog.querySelectorAll('[data-close-order-assignment]').forEach(button=>button.onclick=()=>assignDialog.close());
  assignDialog.addEventListener('close',()=>{if(!assignDialog.open)pendingAssignment=null;});
  assignee.addEventListener('input',()=>assignee.setCustomValidity(''));
  window.openEducatorOrderAssignment=(orders,{packageIndex=null,onAssigned}={})=>{
    const targets=packageIndex==null?orders.flatMap(order=>assignment.pending(order)):
      orders.filter(order=>assignment.canDetach(order,packageIndex));
    if(!targets.length)return false;
    pendingAssignment={orders,packageIndex,onAssigned};
    $('#educatorSelectedOrderCount').textContent=targets.length;
    assignee.value='';
    assignee.setCustomValidity('');
    assignDialog.showModal();
    assignee.focus();
    return true;
  };
  $('#educatorOrderAssignForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(!pendingAssignment)return;
    const name=assignee.value.trim();
    if(!name){assignee.setCustomValidity('请输入教务姓名');assignee.reportValidity();return;}
    const {orders,packageIndex,onAssigned}=pendingAssignment;
    try{
      const assigned=assignment.assign(orders,packageIndex,name);
      assignDialog.close();
      onAssigned?.(assigned);
    }catch{
      assignee.setCustomValidity('分配未保存，请重试');
      assignee.reportValidity();
      assignee.setCustomValidity('');
    }
  });
  const detailParams = new URLSearchParams(location.search);
  const homeroomDetail = window.parent !== window && detailParams.has('embed-homeroom-order-detail');
  const seed = [
    ['测试-广州03-英研课程-英国大学课程-生物-1v1-新增','生物','处理中',2,'2026-11-13 13:13:56','袁瑞(VA000165)','袁瑞(VA000165)'],
    ['刘中怡-英联邦学科-ALEVEL-数学-1v1-变更','数学','已完成',32,'2026-11-13 13:13:54','张璐(VA000914)','张璐(VA000914)'],
    ['张栩祎-英联邦学科-ALEVEL-生物-1v1-变更','生物','处理中',4,'2026-11-13 13:13:35','常雪(VA000465)','常雪(VA000465)'],
    ['戴诗琪Doris-英联邦学科-ALEVEL-生物&化学-1v1-变更','化学','待审批',1.5,'2026-11-13 13:12:55','王丹妮(VA000968)','王丹妮(VA000968)'],
    ['任子豪-择校备考-择校初升高-中文数学-1v1-新增','数学','待分配',4,'2026-11-13 13:12:53','卞立颖(VA000583)',''],
    ['杨雨宸-英研课程-英国大学课程-工商管理-1v1-变更','工商管理','已完成',5,'2026-11-13 13:11:22','胡宇欣(VA002382)','胡宇欣(VA002382)'],
    ['Winston SUN-橡沐学科-MYP-英语-1v1-变更','英语','待审批',1.5,'2026-11-13 13:08:42','王丹妮(VA000968)','王丹妮(VA000968)'],
    ['俞道-高端牛剑-牛剑面试辅导-托福经济-1v1-变更','经济','已完成',4.5,'2026-11-13 13:08:14','王慧琪(VA000107)','王慧琪(VA000107)'],
    ['Winston SUN-橡沐学科-MYP-物理-1v1-新增','物理','处理中',2,'2026-11-13 13:07:49','王丹妮(VA000968)','王丹妮(VA000968)'],
    ['何璐雪snow-橡沐学科-IBIA-单次修改-数学-1v1-新增','数学','已完成',3.5,'2026-11-13 13:06:41','李雅(VA000770)','李雅(VA000770)']
  ];
  const demo = window.smartSchedulingV3DemoOrder;
  const mockOrders = seed.map(([course,subject,status,hours,created,applicant,handler], index) => {
    const submission = structuredClone(demo.submission);
    submission.student = course.split('-')[0];
    submission.studentInfo = {...submission.studentInfo,name:submission.student};
    submission.start = '2026-11-16';
    submission.end = '2026-12-31';
    submission.courses = [{...submission.courses[0],name:subject,hours:String(hours)}];
    submission.requirement = `${subject}课程按学生和老师可排时段安排，优先匹配每周固定课次。`;
    const attribute = course.includes('-变更') ? '变更排课单' : '新增排课单';
    const strategyAnalysis=index===0?{status:'NOT_STARTED'}:index===2?{status:'BUSINESS_FAILED',questions:['请确认学生可上课的星期和具体时段。','请补充每周或每两周需要安排的课节数。']}:{status:'SUCCESS'};
    const scheduleCompletion=status==='已完成'?{
      lessons:[{date:submission.start,time:'10:30–12:30',course:`ALEVEL-${subject}-AQA-线上`,teacher:handler,mode:'线上',hours:2}],
      note:'已与学员和授课老师确认首节课时间。',vouchers:[]
    }:undefined;
    const supplements=index===2?[
      {text:'学生平日放学后有活动，希望优先安排周末。'},
      {text:'周六上午可以上课，具体时段和每周课节数还需确认。'}
    ]:[];
    return {id:`educator-sample-${index+1}`,course,created,type:'1V1排课单',attribute,status,handler,applicant,start:submission.start,finished:status==='已完成'?created.slice(0,10)+' 13:14:06':'--',method:status==='已完成'?'人工':'--',hours,submission,supplements,strategyAnalysis,scheduleCompletion};
  });
  const combinedSubmission = structuredClone(demo.submission);
  combinedSubmission.packages = [
    {system:'英联邦学科',item:'ALEVEL',courses:[combinedSubmission.courses[0]]},
    {system:'英联邦学科',item:'GCSE',courses:[{...combinedSubmission.courses[1],item:'GCSE'}]}
  ];
  const combinedDemo = {...mockOrders[0],id:'educator-combined-demo',course:assignment.combinedName(combinedSubmission),
    status:'待分配',handler:'--',hours:undefined,submission:combinedSubmission,strategyAnalysis:{status:'SUCCESS'}};
  const pendingAnalysisCourses = [
    {name:'数学',system:'英联邦学科',item:'ALEVEL',board:'CAIE',grade:'AS',mode:'线下',campus:'鸿寿校区',hours:12},
    {name:'物理',system:'英联邦学科',item:'ALEVEL',board:'CAIE',grade:'AS',mode:'线上',hours:8}
  ];
  const pendingAnalysisDemo = {
    id:'educator-pending-analysis-demo',course:'未分析示例-英联邦学科-ALEVEL-数学&物理-1V1',
    created:'2026-11-30 10:00:00',type:'1V1排课单',attribute:'新增排课单',
    status:'处理中',handler:'李春玲',applicant:'李春玲',start:'2026-12-07',finished:'--',
    strategyAnalysis:{status:'NOT_STARTED'},supplements:[],
    submission:{
      student:'未分析示例',studentInfo:{name:'未分析示例',number:'DEMO20261130',grade:'11'},
      start:'2026-12-07',end:'2027-01-31',endMode:'SPECIFIED_DATE',type:'此科目新排',
      requirement:'数学每周1节，优先周二18:30—20:30。物理每周1节，优先周四18:30—20:30。',
      courses:pendingAnalysisCourses,
      packages:[{name:'英联邦学科-ALEVEL-1V1',system:'英联邦学科',item:'ALEVEL',courses:pendingAnalysisCourses}]
    }
  };
  const makeScenarioCourse = (subject,{item='ALEVEL',mode='线下',hours=4,currentTeacher='',historicalTeacher=''}={}) => ({
    subject,name:subject,item,system:'英联邦学科',board:'AQA',grade:item==='GCSE'?'GCSE':'AS',
    mode,campus:mode==='线上'?'':'雅仕校区',hours,currentTeacher,historicalTeacher,
    courseName:[item,subject,'AQA',mode].join('-'),teacherDiscussed:currentTeacher?'是':'否'
  });
  const mathScenario = makeScenarioCourse('数学',{currentTeacher:'郑扬扬(VA000755)',
    historicalTeacher:'夏红微(VA002413)、荷超(VA000144)'});
  const physicsScenario = makeScenarioCourse('物理',{mode:'线上',historicalTeacher:'姜雪竹(VA002901)'});
  const chemistryScenario = makeScenarioCourse('化学',{mode:'线上',currentTeacher:'王紫(VA001968)'});
  const computingScenario = makeScenarioCourse('计算机',{item:'GCSE',mode:'线上'});
  const scenarioLesson = (course,date,time) => ({
    course:course.courseName,date,time,teacher:course.currentTeacher,mode:course.mode,campus:course.campus,hours:2
  });
  const makeScenarioOrder = (serial,label,{courses,status='处理中',analysis='NOT_STARTED',grouped=false,change,
    requirement='每周一18:30–20:30安排1节，每节2课时。',questions=[],...details}) => {
    const code=String(serial).padStart(2,'0');
    const student='演示学员'+code;
    const classType=grouped?'1v3':'1v1';
    const className=[student,'英联邦学科',courses[0].item,courses.map(course=>course.subject).join('&'),classType].join('-');
    const start='2026-12-21';
    const studentInfo={name:student,number:'DEMO20261214'+code,grade:'11年级',homeroom:'李春玲'};
    const submission={
      student,studentInfo,customerNo:studentInfo.number,start,end:'2027-01-04',
      endMode:'SPECIFIED_DATE',requirement,courses,
      ...(grouped?{selfClass:{division:'英联邦',system:'英联邦学科',item:courses[0].item,classType,
        students:[student,'自组班演示学员甲','自组班演示学员乙'],capacity:3,minimum:2}}:{})
    };
    return {
      id:'educator-scenario-'+code,orderNumber:'PK20261214DEMO'+code,course:label+'-'+className+(change?'-变更':'-新增'),
      className:className,classNumber:'DEMO-CLASS-'+code,classTeacher:'李春玲',
      created:'2026-12-14 10:'+code+':00',start,finished:'--',
      status,handler:status==='待分配'?'--':'李春玲',applicant:'演示顾问',
      type:grouped?'自组班排课单':'1V1排课单',attribute:change?'变更排课单':'新增排课单',
      strategyAnalysis:{status:analysis,questions},supplements:[],submission,...(change?{change}:{}),...details
    };
  };
  const scenarioChange = (course,type,requirement) => ({
    original:[scenarioLesson(course,'2026-12-21','18:30-20:30')],
    types:[type],requirement,discussed:'否',reasons:['学生原因 / 学校活动']
  });
  const scenarioOrders = [
    makeScenarioOrder(1,'待分析·当前与历史老师',{courses:[mathScenario,physicsScenario,chemistryScenario]}),
    makeScenarioOrder(2,'待分配·首次排课',{status:'待分配',courses:[computingScenario]}),
    makeScenarioOrder(3,'待确认·时间变更',{
      courses:[mathScenario],analysis:'BUSINESS_FAILED',requirement:'原课节需改到周末，具体时间待确认。',
      questions:['请确认周六或周日可上课的具体时段。'],
      change:scenarioChange(mathScenario,'变更上课时间','原课节需改到周末，具体时间待确认。')
    }),
    makeScenarioOrder(4,'已通过·自组班',{courses:[mathScenario],grouped:true,analysis:'SUCCESS'}),
    makeScenarioOrder(5,'已完成·正式排课',{
      status:'已完成',analysis:'SUCCESS',method:'智能',finished:'2026-12-14 11:05:00',courses:[chemistryScenario],
      scheduleCompletion:{start:'2026-12-21',end:'2026-12-28',lessons:['2026-12-21','2026-12-28']
        .map(date=>scenarioLesson(chemistryScenario,date,'18:30-20:30'))}
    }),
    makeScenarioOrder(6,'已驳回·老师变更',{
      status:'已驳回',finished:'2026-12-14 11:06:00',courses:[mathScenario],
      rejectReason:'新授课老师尚未确认，请与学员确认后重新提交。',
      change:scenarioChange(mathScenario,'换老师','希望更换授课老师，仍保留原上课时间。')
    }),
    makeScenarioOrder(7,'待审批·取消课节',{
      status:'待审批',courses:[chemistryScenario],
      change:scenarioChange(chemistryScenario,'取消课节','取消12月21日18:30的化学课。')
    })
  ];
  const combinationScenario = makeScenarioOrder(8,'组合单·整单已分配',{
    status:'处理中',courses:[mathScenario,computingScenario],
    suborders:[{status:'处理中',handler:'李春玲'},{status:'处理中',handler:'李春玲'}]
  });
  combinationScenario.submission.packages=combinationScenario.submission.courses.map(course=>({
    name:'英联邦-英联邦学科-'+course.item+'-1v1',system:course.system,item:course.item,courses:[course]
  }));
  const jointDemoDates={start:"2026-12-21",end:"2026-12-27"};
  const jointDemoTeachers={
    数学:["郑扬扬(VA000755)","荷超(VA000144)","崔昕瑜(VA001736)","周文博(DEMO091)","沈嘉宁(DEMO092)"],
    物理:["王紫(VA001968)","夏红微(VA002413)","梁可欣(DEMO093)","陈一帆(DEMO094)","宋明远(DEMO095)"],
    化学:["郑迪丽热巴普提(VA001688)","杨红艳(VA001642)","姜雪竹(VA002901)","徐思齐(DEMO096)","许安然(DEMO097)"]
  };
  const jointDemoCalendars=[
    {"2026-12-22":["10:30-12:30"],"2026-12-23":["08:20-10:20"],"2026-12-25":["08:20-10:20"]},
    {"2026-12-23":["10:30-12:30"],"2026-12-24":["13:30-15:30"],"2026-12-26":["08:20-10:20"]},
    {"2026-12-22":["13:30-15:30"],"2026-12-24":["16:00-18:00"],"2026-12-27":["08:20-10:20"]},
    {"2026-12-22":["10:30-12:30"],"2026-12-24":["13:30-15:30"],"2026-12-25":["13:30-15:30"]},
    {"2026-12-23":["10:30-12:30"],"2026-12-24":["16:00-18:00"],"2026-12-26":["08:20-10:20"]}
  ];
  const jointDemo=makeScenarioOrder(9,"联动推荐",{
    courses:[mathScenario,physicsScenario,chemistryScenario].map(course=>({...course,hours:6})),analysis:"SUCCESS",
    requirement:"数学、物理、化学各6课时，每节2课时。周二至周日可排，三个科目的课节不能重叠。",
    demoTeacherCandidates:jointDemoTeachers,
    demoTeacherAvailability:Object.fromEntries(Object.values(jointDemoTeachers).flatMap(teachers=>
      teachers.map((name,index)=>[name,jointDemoCalendars[index]])))
  });
  Object.assign(jointDemo,{start:jointDemoDates.start,className:"演示学员09-ALEVEL-数学&物理&化学-联动推荐-1V1"});
  Object.assign(jointDemo.submission,jointDemoDates);
  jointDemo.strategyAnalysis.strategy={...jointDemoDates,frequencyPeriod:"week",frequencyMin:2,frequencyMax:3,
    timeRules:[{type:"常规",weekdays:[],allDay:false,start:"",end:""}]};
  scenarioOrders.unshift(jointDemo);
  scenarioOrders.push(combinationScenario);
  const pendingCombinationExamples = [
    {serial:10,groups:[[mathScenario,physicsScenario],[computingScenario]],analysis:"SUCCESS",
      requirement:"数学、物理和计算机各4课时。数学与物理优先周二、周四晚课，计算机优先周六上午。每节2课时。"},
    {serial:11,groups:[[chemistryScenario],[computingScenario],[{...makeScenarioCourse("统计",{item:"AP",mode:"线上",hours:6}),system:"美联邦学科",board:"College Board",grade:"",courseName:"AP-统计-College Board-线上"}]],
      requirement:"化学和计算机各4课时，统计6课时。周一至周五18:30以后可排，每节2课时。"},
    {serial:12,groups:[[physicsScenario],[computingScenario]],change:true,
      requirement:"将物理和计算机各一节课从工作日晚课移到周末10:30—12:30，两节课不能重叠。"}
  ].map(({serial,groups,change,analysis,requirement})=>{
    const packages=groups.map(group=>{
      const {system,item}=group[0];
      const name=system+"-"+item+"-1V1";
      return {name,system,item,courses:group.map(course=>({...course,package:name}))};
    });
    const courses=packages.flatMap(pack=>pack.courses);
    const order=makeScenarioOrder(serial,"组合单·待分配",{
      status:"待分配",analysis,courses,requirement,source:serial===11?"homeroom":"advisor",
      applicant:serial===11?"李春玲":"演示顾问",
      ...(change?{change:{
        types:["非换老师","变更上课时间"],requirement,discussed:"否",reasons:["学生原因 / 学校活动"],
        original:courses.map((course,index)=>({
          ...scenarioLesson(course,index===0?"2026-12-22":"2026-12-24","18:30-20:30"),
          package:course.package,teacher:course.historicalTeacher||"郑扬扬(VA000755)"
        }))
      }}:{})
    });
    Object.assign(order.submission,{packages,schedulingHandler:"educator"});
    return order;
  });
  scenarioOrders.push(...pendingCombinationExamples);
  const operationPackages = [
    {name:'英联邦学科-ALEVEL-1V1',system:'英联邦学科',item:'ALEVEL',
      courses:[mathScenario,physicsScenario]},
    {name:'英联邦学科-GCSE-1V1',system:'英联邦学科',item:'GCSE',courses:[computingScenario]}
  ].map((pack,index)=>({...pack,
    className:`演示学员13-英联邦学科-${pack.item}-${pack.courses.map(course=>course.subject).join('&')}-1V1`,
    classNumber:`DEMO-CLASS-13-${index+1}`,
    courses:pack.courses.map(course=>({...course,package:pack.name}))
  }));
  const operationCombination = makeScenarioOrder(13,'组合排课操作示例',{
    courses:operationPackages.flatMap(pack=>pack.courses),
    created:'2026-12-17 10:00:00',
    requirement:'数学、物理和计算机各4课时，每节2课时。数学优先周二晚课，物理优先周四晚课，计算机优先周六上午。'
  });
  Object.assign(operationCombination.submission,{packages:operationPackages,schedulingHandler:'educator'});
  scenarioOrders.unshift(operationCombination);
  const coverageDates={start:'2026-12-21',end:'2026-12-27'};
  const coverageCourses=['数学','物理'].map(subject=>makeScenarioCourse(subject,{mode:'线上',hours:6}));
  const coverageTeachers={
    数学:['郑扬扬(VA000755)','荷超(VA000144)'],
    物理:['王紫(VA001968)','夏红微(VA002413)']
  };
  const coverageSlots=[
    ['2026-12-21','18:30-20:30'],['2026-12-22','10:30-12:30'],
    ['2026-12-23','08:20-10:20'],['2026-12-24','13:30-15:30'],
    ['2026-12-25','08:20-10:20'],['2026-12-26','10:30-12:30']
  ];
  const calendarFor=slots=>Object.fromEntries(slots.map(([date,time])=>[date,[time]]));
  const fullMath=calendarFor([coverageSlots[0],coverageSlots[2],coverageSlots[4]]);
  const fullPhysics=calendarFor([coverageSlots[1],coverageSlots[3],coverageSlots[5]]);
  const coverageExamples=[
    {serial:16,label:'学生覆盖度预警·可推荐老师',studentWarning:true},
    {serial:15,label:'指定老师·覆盖度预警',teacherWarning:true},
    {serial:14,label:'指定老师·全覆盖'}
  ].map(({serial,label,studentWarning,teacherWarning})=>{
    const [mathPrimary,mathAlternate]=coverageTeachers.数学;
    const [physicsPrimary,physicsAlternate]=coverageTeachers.物理;
    const studentCalendar=calendarFor(studentWarning?coverageSlots.slice(0,4):coverageSlots);
    const requirement='数学和物理各6课时，每节2课时，每周1–3节。'+
      (studentWarning?'学生本周仅有4个空闲时段，两科交叉排课。':'学生本周有6个空闲时段。');
    const order=makeScenarioOrder(serial,label,{
      courses:coverageCourses,analysis:'SUCCESS',requirement,start:coverageDates.start,
      created:'2026-12-21 10:'+serial+':00',
      demoStudentAvailability:studentCalendar,
      demoTeacherCandidates:coverageTeachers,
      demoTeacherAvailability:{
        [mathPrimary]:teacherWarning?calendarFor([coverageSlots[0],coverageSlots[2]]):fullMath,
        [mathAlternate]:studentWarning?studentCalendar:fullMath,
        [physicsPrimary]:fullPhysics,
        [physicsAlternate]:studentWarning?studentCalendar:fullPhysics
      }
    });
    Object.assign(order.submission,coverageDates);
    if(!studentWarning)order.submission.specifiedTeachers={'course-1':mathPrimary,'course-2':physicsPrimary};
    order.strategyAnalysis.strategy={...coverageDates,frequencyPeriod:'week',frequencyMin:1,frequencyMax:3,
      ...(studentWarning?{global:{method:'交叉排课'}}:{}),
      timeRules:[{type:'常规',weekdays:[],allDay:false,start:'',end:''}]};
    return order;
  });
  scenarioOrders.unshift(...coverageExamples);
  const readSaved = key => {
    try { const value=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(value)?value.filter(order=>order?.submission&&Array.isArray(order.submission.courses)):[]; }
    catch { return []; }
  };
  const listFilters=$('#orderListFilters');
  const listStateKey='educator-order-list-return';
  const isOrderDetail=location.hash.startsWith('#flow-order=');
  function readListState(){
    if(homeroomDetail)return null;
    if(!isOrderDetail)return history.state?.educatorOrderList||null;
    if(!detailParams.has('return-order-list'))return null;
    try{return JSON.parse(sessionStorage.getItem(listStateKey));}
    catch{return null;}
  }
  const restored=readListState();
  let tab=restored?.tab||'全部';
  let page=restored?.page||1;
  let criteria=restored?.criteria||{};
  const selected=new Set(restored?.selected||[]);
  let mode=restored?.mode||(detailParams.get('order-mode')==='combined'?'combined':'individual');
  const statusField=listFilters.elements.status;
  const individualStatuses=statusField.innerHTML;
  function syncStatusField(){
    const previous=statusField.value;
    statusField.innerHTML=mode==='combined'?'<option value="">选择状态</option><option>待分配</option><option>处理中</option><option>已驳回</option><option>已完成</option>':individualStatuses;
    statusField.value=[...statusField.options].some(option=>option.value===previous)?previous:'';
    if(criteria.status&&![...statusField.options].some(option=>option.value===criteria.status))criteria.status='';
  }
  let pageSize=restored?.pageSize||10;
  const readFilterFields=()=>Object.fromEntries(new FormData(listFilters));
  const snapshotList=()=>({mode,tab,page,pageSize,criteria,selected:[...selected],inputs:readFilterFields()});
  function fillOrderRequirements(order,{sample=false}={}){
    if(!order.submission)return order;
    return {...order,submission:window.orderAnalysisSummary.completeOrderRequirements(order.submission,{
      forceNew:sample,fallbackStart:order.start||order.created
    })};
  }
  const routedToEducator=order=>{
    if(!['homeroom','homeroom-change'].includes(order.source))return true;
    const routed=assignment.combined(order)
      ?[...assignment.children(order),...assignment.detachedOrders(order)]:[assignment.apply(order)];
    return routed.some(item=>assignment.schedulingHandler(item)==='educator');
  };
  const allOrders = () => {
    const changes=window.classChangeOrders.read();
    const records=[...changes,...readSaved(homeroomOrdersKey),...readSaved(storageKey)];
    const savedById=new Map();
    for(const order of records){
      const id=String(order.id);
      if(order.status!=='待提交'&&routedToEducator(order)&&!savedById.has(id))savedById.set(id,order);
    }
    const saved=[...savedById.values()];
    const demoOrder={id:1,course:'授课反馈产品验收-英联邦学科-ALEVEL-商务&会计-1v1-新增',created:'2026-11-02 11:16:55',type:'1V1排课单',attribute:'新增排课单',status:'处理中',handler:'李春玲',applicant:'李春玲',start:'2026-11-02',finished:'--',method:'智能',hours:20,...demo};
    const submitted=saved.filter(order=> !(order.id>10&&order.id<=2024&&
      order.course===demoOrder.course&&order.created===demoOrder.created));
    const samples=[...scenarioOrders,...window.selfClassOrderExamples,pendingAnalysisDemo,combinedDemo,...mockOrders,...(savedById.has('1')?[]:[demoOrder])];
    return [...submitted.sort((left,right)=>String(right.created||'').localeCompare(String(left.created||''))).map(order=>fillOrderRequirements(order)),
      ...samples.map(order=>fillOrderRequirements(order,{sample:true}))];
  };
  const orderNumber=order=>order.orderNumber||order.orderNo||'PK'+String(order.created||'').slice(0,10).replace(/\D/g,'')+String(order.id).padStart(4,'0');
  const individualOrders=()=>allOrders().flatMap(order=>assignment.combined(order)
    ?assignment.detachedOrders({...order,orderNumber:orderNumber(order)}).filter(child=>routedToEducator(child))
    :[assignment.apply(order)]);
  const combinedOrders=()=>allOrders().filter(order=>assignment.combined(order)&&(assignment.children(order).some(routedToEducator))).map(order=>{
    const summary=assignment.summarize(order);
    return {...summary,status:summary.status==='已完结'?'已完成':summary.status};
  });
  const listOrders=()=>mode==='individual'?individualOrders():combinedOrders();
  function showOrder(order) {
    const fromList=!location.hash.startsWith('#flow-order=');
    if(fromList){
      const list=snapshotList();
      history.replaceState({...history.state,educatorOrderList:list},'');
      try{sessionStorage.setItem(listStateKey,JSON.stringify(list));}
      catch{}
    }
    const {childOrders,...details}=order;
    const params=new URLSearchParams({'order-list-view':String(order.id),'order-mode':mode});
    if(fromList)params.set('return-order-list','1');
    if(homeroomDetail)params.set('embed-homeroom-order-detail','1');
    if(assignment.isChild(details)&&location.hash.startsWith('#flow-order=')){
      params.set('order-mode','individual');
      params.set('detail-return','combined');
    }
    if(assignment.combined(details)){
      const parent=allOrders().find(item=>String(item.id)===String(order.id));
      if(parent){details.status=parent.status;details.handler=parent.handler;}
    }
    location.href=`educator.html?${params}#flow-order=${encodeURIComponent(JSON.stringify(details))}`;
  }
  window.openEducatorPackageOrder=showOrder;
  const textMatch=(value,filter)=>String(value||'').toLowerCase().includes(String(filter||'').trim().toLowerCase());
  const filteredOrders=()=>listOrders().filter(order=>{
    const pending=order.status==='待分配';
    if(tab==='待分配'&&!pending)return false;
    const handlers=String(order.handler||'').split('、').map(name=>name.trim()).filter(name=>name&&!['--','—'].includes(name));
    if(tab==='已分配'&&(pending||!handlers.length))return false;
    if(tab==='我的'){
      const currentUser=$('#educatorCurrentUserName').textContent.trim();
      const staffName=name=>assignment.findEducator(name.replace('(','（').replace(')','）'))?.name||name;
      if(!currentUser||!handlers.some(name=>staffName(name)===staffName(currentUser)))return false;
    }
    if(!textMatch(orderNumber(order),criteria.number)||!textMatch(order.course,criteria.name)||!textMatch(order.applicant,criteria.initiator)||!textMatch(order.handler,criteria.handler))return false;
    if(criteria.type&&order.type!==criteria.type)return false;
    if(criteria.attribute&&order.attribute!==criteria.attribute)return false;
    if(criteria.status&&order.status!==criteria.status)return false;
    if(criteria.method&&order.method!==criteria.method)return false;
    const created=String(order.created||'').slice(0,10),start=String(order.start||order.submission?.start||'').slice(0,10);
    return (!criteria.createdFrom||created>=criteria.createdFrom)&&(!criteria.createdTo||created<=criteria.createdTo)&&(!criteria.startFrom||start>=criteria.startFrom)&&(!criteria.startTo||start<=criteria.startTo);
  });
  const hoursOf=order=>order.hours??order.submission?.courses?.reduce((sum,course)=>sum+(Number(course.hours)||0),0)??'--';
  const pendingStatuses=new Set(['待分配','处理中','待审批','待确认']);
  const setMenuBadge=(id,count)=>{
    const badge=$(id);
    badge.hidden=count===0;
    badge.textContent=count>99?'99+':String(count);
    badge.setAttribute('aria-label',`${id==='#schedulePendingCount'?'待处理排课单':'待处理售前咨单'} ${count} 条`);
    badge.title=`待处理 ${count} 条`;
  };
  const refreshOrderBadge=()=>setMenuBadge('#schedulePendingCount',
    [...individualOrders(),...combinedOrders()].filter(order=>pendingStatuses.has(order.status)).length);
  function render() {
    const showClassTeacher=mode==='individual';
    $('#orderListClassTeacherHeader').hidden=!showClassTeacher;
    $('#educatorOrderMode').querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    $('.order-list-tabs').querySelectorAll('[data-order-tab]').forEach(button=>button.classList.toggle('active',button.dataset.orderTab===tab));
    refreshOrderBadge();
    const orders=filteredOrders();
    const totalPages=Math.max(1,Math.ceil(orders.length/pageSize));
    page=Math.min(Math.max(1,page),totalPages);
    const current=orders.slice((page-1)*pageSize,page*pageSize);
    $('#orderListRows').innerHTML=current.length?current.map(order=>{
      const key=String(order.id);
      const badge=assignment.isChild(order)?'<span class="order-origin-badge">组合</span>':'';
      return `<tr><td><input type="checkbox" data-order-select="${esc(key)}" aria-label="选择${esc(order.course)}" ${selected.has(key)?'checked':''}></td><td class="order-list-number" title="${esc(orderNumber(order))}">${esc(orderNumber(order))}</td><td class="order-list-name" title="${esc(order.course)}">${badge}${esc(order.course)}</td><td>${esc(order.type||'1V1排课单')}</td><td>${esc(order.attribute||'新增排课单')}</td><td>${esc(order.method||'--')}</td><td>${esc(order.status||'处理中')}</td><td>${esc(hoursOf(order))}</td><td>${esc(order.created||'--')}</td><td>${esc(order.finished||'--')}</td><td>${esc(order.applicant||'--')}</td><td>${esc(order.handler||'--')}</td>${showClassTeacher?'<td>'+esc(order.classTeacher||'--')+'</td>':''}<td><button type="button" class="order-list-view" data-order-view="${esc(key)}">查看</button></td></tr>`;
    }).join(''):`<tr><td colspan="${showClassTeacher?14:13}" class="order-list-empty">暂无符合条件的排课单</td></tr>`;
    $('#orderListSelectAll').checked=!!current.length&&current.every(order=>selected.has(String(order.id)));
    $('#orderListSelectAll').indeterminate=current.some(order=>selected.has(String(order.id)))&&!$('#orderListSelectAll').checked;
    const buttons=[];
    for(let number=Math.max(1,page-2);number<=Math.min(totalPages,Math.max(5,page+2));number++)buttons.push(`<button type="button" data-order-page="${number}" ${number===page?'class="active" aria-current="page"':''}>${number}</button>`);
    $('#orderListPages').innerHTML=`<button type="button" data-order-page="${Math.max(1,page-1)}" ${page===1?'disabled':''}>‹</button>${buttons.join('')}<button type="button" data-order-page="${Math.min(totalPages,page+1)}" ${page===totalPages?'disabled':''}>›</button>`;
    $('#orderListTotal').textContent=`共 ${orders.length} 条`;
    $('#orderListJump').max=String(totalPages);
    $('#orderListJump').value=String(page);
  }
  function showList() {
    if(detailParams.get('detail-return')==='combined'){
      history.back();
      return;
    }
    if(homeroomDetail){
      window.parent.postMessage({kind:'homeroom-order-detail-close'},location.protocol==='file:'?'*':location.origin);
      return;
    }
    $('#orderPage').hidden=true;
    $('#resultPage').hidden=true;
    $('#orderListPage').hidden=false;
    document.body.classList.remove('formal-page-active');
    if(location.hash.startsWith('#flow-order='))history.replaceState({educatorOrderList:snapshotList()},'',location.pathname+location.search);
    render();
  }
  if(location.hash.startsWith('#flow-order=')) {
    $('#orderListPage').hidden=true;
    const renewalWorkbench=detailParams.has('view-renewal')
      &&document.documentElement.classList.contains('embedded-homeroom-supplement');
    $('#orderPage').hidden=renewalWorkbench||document.body.classList.contains('formal-page-active');
  } else {
    $('#orderListPage').hidden=false;
    $('#orderPage').hidden=true;
  }
  $('#orderDetailBack').addEventListener('click',showList);
  $('#educatorOrderMode').addEventListener('click',event=>{
    const button=event.target.closest('[data-mode]');
    if(!button||button.dataset.mode===mode)return;
    mode=button.dataset.mode;page=1;selected.clear();syncStatusField();render();
  });
  syncStatusField();
  if(restored){
    for(const [name,value] of Object.entries(restored.inputs||{})){
      const field=listFilters.elements.namedItem(name);
      if(field)field.value=value;
    }
    $('#orderListPageSize').value=String(pageSize);
  }
  listFilters.addEventListener('submit',event=>{
    event.preventDefault();
    criteria=readFilterFields();
    page=1;selected.clear();render();
  });
  listFilters.addEventListener('reset',()=>{criteria={};page=1;selected.clear();setTimeout(render,0);});
  $('.order-list-tabs').addEventListener('click',event=>{
    const button=event.target.closest('[data-order-tab]');if(!button)return;
    tab=button.dataset.orderTab;page=1;selected.clear();
    render();
  });
  $('#orderListRows').addEventListener('click',event=>{
    const view=event.target.closest('[data-order-view]');
    if(view){
      const order=listOrders().find(item=>String(item.id)===view.dataset.orderView);
      if(order)showOrder(order);
      return;
    }
    const checkbox=event.target.closest('[data-order-select]');
    if(checkbox){if(checkbox.checked)selected.add(checkbox.dataset.orderSelect);else selected.delete(checkbox.dataset.orderSelect);render();}
  });
  $('#orderListSelectAll').addEventListener('change',event=>{
    filteredOrders().slice((page-1)*pageSize,page*pageSize).forEach(order=>event.target.checked?selected.add(String(order.id)):selected.delete(String(order.id)));
    render();
  });
  $('#orderListAssign').addEventListener('click',()=>{
    if(!selected.size){alert('请先选择排课单');return;}
    const targets=(mode==='combined'?allOrders():individualOrders()).filter(order=>selected.has(String(order.id)));
    if(!window.openEducatorOrderAssignment(targets,{onAssigned:()=>{selected.clear();render();}}))
      alert('所选排课单中暂无待分配排课单');
  });
  $('#orderListPages').addEventListener('click',event=>{const button=event.target.closest('[data-order-page]');if(button){page=Number(button.dataset.orderPage);render();}});
  $('#orderListPageSize').addEventListener('change',event=>{pageSize=Number(event.target.value);page=1;render();});
  $('#orderListJump').addEventListener('change',event=>{page=Number(event.target.value)||1;render();});
  $('#scheduleMenu').addEventListener('click',render);
  window.addEventListener('storage',event=>{if([storageKey,homeroomOrdersKey,'teacher-scheduling-v32-educator-assignments'].includes(event.key))render();});
  window.addEventListener('class-change-orders-updated',render);
  const consultFrame=$('#educatorConsultFrame');
  window.addEventListener('message',event=>{
    if(event.source!==consultFrame.contentWindow||event.data?.kind!=='CONSULT_CATALOG'||!Array.isArray(event.data.consults))return;
    setMenuBadge('#consultPendingCount',event.data.consults.filter(consult=>['教务待分配','教务处理中'].includes(consult.status)).length);
  });
  consultFrame.addEventListener('load',()=>consultFrame.contentWindow?.postMessage({kind:'REQUEST_CONSULT_CATALOG'},'*'));
  consultFrame.contentWindow?.postMessage({kind:'REQUEST_CONSULT_CATALOG'},'*');
  window.refreshEducatorPendingCounts=refreshOrderBadge;
  render();
})();
