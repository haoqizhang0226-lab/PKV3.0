(() => {
  const byId = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const display = value => safe(value || '--');
  const pageParams = new URLSearchParams(location.search);
  const educatorMode = pageParams.has('embed-consult');
  const wecomMode = pageParams.get('embed-wecom-consult');
  const salesConsultView = !educatorMode && !wecomMode;
  const isSalesConsult = item => salesConsultView && !item?.isRenewal;
  const pickerMessageOrigin=location.protocol==='file:'?'null':location.origin;
  const sharedConsultApprovalFlow = salesConsultView || educatorMode;
  const pendingPreplanKey = educatorMode ? 'pendingEducatorPreplan' : 'pendingAdvisorPreplan';
  let renewalDetail=null;
  const renewalTransferOnly=pageParams.has('renewal-transfer-only');
  const schedulingTransferOnly=pageParams.has('scheduling-transfer-only');
  const notifyRenewalDetail=data=>window.parent.postMessage(data,location.protocol==='file:'?'*':location.origin);
  const currentUserName = '李春玲';
  const plans=window.planIdentifiers;
  const consultNumberFor = item => /^\d{12}$/.test(item.schemeNo) ? (item.isRenewal?'XP':'ZD') + item.schemeNo : '待生成';
  const educatorLoginName = () => {
    if (!educatorMode) return currentUserName;
    try { return window.parent.document.getElementById('educatorCurrentUserName')?.textContent.trim() || currentUserName; }
    catch { return currentUserName; }
  };
  const storageKey = 'smart-scheduling-v32-consults';
  const approvalStorageKey = 'smart-scheduling-teacher-approvals-v1';
  const renewalQueue=window.renewalQueueData;
  const queueItems=()=>educatorMode?[...consults,...renewalQueue.queueItems()]:consults;
  const hasLinkedOrder=item=>item.isRenewal?Boolean(item.formalGeneratedAt||item.formalOrder||item.linkedOrderIds?.length):linkedOrders(item).length>0;
  const defaultCourse = (subject, hours, mode = '线下') => ({
    system:'英联邦学科',item:'ALEVEL',subject,classType:'1v1',
    board:subject === '商务' ? 'OCR' : 'EDX',grade:'AS',module:subject === '商务' ? 'P1' : '',
    mode,campus:mode === '线上' ? '' : '舜元中心',hours,
    historicalTeacher:'李春玲',currentTeacher:'',teacherDiscussed:'是',studentLevel:'先修/同步-B及以上',studentResult:'先修'
  });
  const seeds = [
    {id:'ZD20261217001',customerNo:'VA100078710',customerName:'授课反馈产品验收',advisorName:'李春玲',
      created:'2026-12-17 09:30:00',initiator:'李春玲',status:'教务待分配',transferredToEducator:true,
      transferredAt:'2026-12-17 09:45:00',transferRequirement:'两门课需错峰安排，请教务协调现有老师。',
      start:'2026-12-21',end:'2027-01-10',requirement:'商务优先周一晚课，会计优先周四下午。每周各1节，每节2课时。',
      linkedOrderIds:[],courses:[defaultCourse('商务',6,'线上'),defaultCourse('会计',6)]},
    {id:'ZD20261217002',customerNo:'VA100086215',customerName:'陈同学',advisorName:'李春玲',
      created:'2026-12-17 10:15:00',initiator:'李春玲',status:'处理中',consultType:'试听',
      start:'2026-12-22',end:'2026-12-27',requirement:'周日上午优先安排一次2课时的线上商务试听。',
      linkedOrderIds:[],courses:[defaultCourse('商务',2,'线上')]},
    {id:'ZD20261106001',customerNo:'VA100078710',customerName:'授课反馈产品验收',advisorName:'李春玲',created:'2026-11-06 10:26:08',initiator:'李春玲',status:'教务待分配',transferredToEducator:true,transferredAt:'2026-11-06 11:00:00',transferRequirement:'顾问未找到能够同时覆盖两门课程的方案，请教务协调老师并确认可排时段。',start:'2026-11-08',end:'2026-12-30',requirement:'两门课程尽量交叉安排，先确认学生和老师共同可用的时间。',linkedOrderIds:[],courses:[defaultCourse('商务',10,'线上'),defaultCourse('会计',10)]},
    {id:'ZD20261105002',customerNo:'VA100086215',customerName:'陈同学',advisorName:'李春玲',created:'2026-11-05 16:12:35',completedAt:'2026-11-05 16:45:00',initiator:'李春玲',status:'已完结',start:'2026-11-09',end:'2026-12-15',requirement:'工作日晚上优先；每周安排两到三节。',linkedOrderIds:[2],courses:[defaultCourse('商务',16)]},
    {id:'ZD20261104003',customerNo:'VA100094332',customerName:'王同学',advisorName:'王若华',initiatorRole:'学管师',created:'2026-11-04 14:38:21',initiator:'王若华',status:'处理中',handlerName:'王若华',start:'2026-11-10',end:'2027-01-31',requirement:'优先沿用当前授课老师，课程分布尽量均匀。',linkedOrderIds:[],courses:[defaultCourse('会计',30)]},
    {id:'ZD20261102004',customerNo:'VA100073946',customerName:'张同学',advisorName:'李春玲',created:'2026-11-02 09:17:43',completedAt:'2026-11-02 10:06:00',initiator:'李春玲',status:'已完结',start:'2026-11-08',end:'2026-12-20',requirement:'周末优先排课，需避开周日晚上。',linkedOrderIds:[],courses:[defaultCourse('商务',20)]},
    {id:'ZD20261030005',customerNo:'',customerName:'赵同学',advisorName:'陈顾问',created:'2026-10-30 11:42:06',initiator:'陈顾问',status:'处理中',start:'2026-11-15',end:'2027-01-15',requirement:'先确认可上课的时段。',linkedOrderIds:[],courses:[defaultCourse('商务',12)]},
    {id:'ZD20261028006',customerNo:'VA100084126',customerName:'',advisorName:'王若华',initiatorRole:'学管师',created:'2026-10-28 17:08:12',initiator:'王若华',status:'已关闭',closeReason:'客户资料未补全，且「周二或周四」未明确具体上课时段，请补充后重新提交。',start:'2026-11-20',end:'2026-12-20',requirement:'周二或周四排课。',linkedOrderIds:[],courses:[defaultCourse('会计',8)]},
    {id:'ZD20261026007',customerNo:'',customerName:'',advisorName:'李春玲',created:'2026-10-26 09:25:31',initiator:'李春玲',status:'处理中',start:'2026-11-18',end:'2026-12-30',requirement:'待补充客户资料；优先周末。',linkedOrderIds:[],courses:[defaultCourse('商务',10)]},
    {id:'ZD20261110008',customerNo:'VA100092578',customerName:'刘同学',advisorName:'李春玲',consultType:'自组班',classType:'1V3',created:'2026-11-10 14:22:09',initiator:'李春玲',status:'教务已驳回',transferredToEducator:true,transferRequirement:'学生希望周六上午固定上课，顾问暂未确认两门课程的可用老师，请教务协助核实。',handlerName:'王若华',handledAt:'2026-11-10 15:08:36',closeReason:'周六上午固定时段未与授课老师确认，且两门课程课时分配未说明，请确认后重新提交。',start:'2026-11-16',end:'2026-12-28',requirement:'希望固定周六上午上课，其余时段待与学生确认。',linkedOrderIds:[],courses:[{...defaultCourse('商务',10,'线上'),classType:'1V3'},{...defaultCourse('会计',10),classType:'1V3'}]}
  ];
  const {defaultNewCourseHours,divisionForSystem, catalogFor,consultCourseItem,planPackageHeading,planPackageName,
    consultProgressField:studentProgressColumn,consultStudentLevels,consultCampuses} = window.prototypeCourseCatalog;
  const usesCurrentResult = course => studentProgressColumn(course).key==='studentResult';
  const scheduleWeekdays = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  const teacherStyles = ['风趣幽默','可全英文','热情活泼','严格严肃','循序善诱','疑难专家','生动形象','温柔耐心','雷厉风行','其他'];
  const consultCourseGroupKey=course=>JSON.stringify([course.system||'',consultCourseItem(course.system,course.item)||'']);
  function consultCourseGroups(courses){
    const groups=new Map();
    for(const course of courses||[]){
      const key=consultCourseGroupKey(course);
      if(!groups.has(key))groups.set(key,{system:course.system,item:consultCourseItem(course.system,course.item),courses:[],teacherLevels:[]});
      const group=groups.get(key);
      group.courses.push(course);
      group.teacherLevels.push(...window.teacherLevelPicker.normalize(course.teacherLevels??course.teacherLevel));
    }
    return [...groups.values()].map(group=>({...group,teacherLevels:window.teacherLevelPicker.requiredLevels(group.teacherLevels)}));
  }
  const consultTypes = ['1V1','试听','诊断','自组班'];
  const consultClassTypes = Array.from({length:25},(_,index)=>'1V'+(index+1));
  const consultPackageType = item => item.consultType==='自组班' ? item.classType||'自组班' : item.consultType||'1V1';
  const consultEndMode = item => item.endMode || (item.end ? 'SPECIFIED_DATE' : 'FINISH_ALL');

  let saved = [];
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(value)) saved = value;
  } catch {}
  const hasPreplan = item => Boolean(item?.preview?.lessons?.length);
  let migratedStatuses = false;
  let consults = saved.map(item => {
    const seed = seeds.find(entry => entry.id === item.id);
    const merged = {...seed,...item};
    if(merged.initiatorRole==='教务'||!merged.transferredToEducator&&String(merged.status).startsWith('教务'))merged.transferredToEducator=true;
    merged.status=plans.listProgress(merged.closedAt&&!merged.transferredToEducator?'已关闭':merged.status,merged.transferredToEducator);
    if(merged.initiatorRole==='教务'&&merged.status==='教务处理中')merged.handlerName ||= merged.initiator;
    if(merged.status!==item.status||merged.transferredToEducator!==item.transferredToEducator)migratedStatuses=true;
    if(merged.priorStatus==='已完成')merged.priorStatus='已完结';
    if(merged.status==='教务待分配'&&merged.priorStatus==='已完结'&&merged.completedAt){merged.priorCompletedAt=merged.completedAt;merged.completedAt='';}
    if(merged.status.endsWith('已关闭')&&!merged.closeReason)merged.closeReason=merged.rejectReason||'暂无关闭原因';
    merged.advisorName = merged.advisorName || merged.initiator || '';
    merged.initiatorRole = ['学管师','教务'].includes(merged.initiatorRole) ? merged.initiatorRole : '销售顾问';
    merged.linkedOrderIds = Array.isArray(merged.linkedOrderIds) ? merged.linkedOrderIds : (seed?.linkedOrderIds || []);
    if (!['已完结','教务已完结'].includes(merged.status) && !merged.transferredToEducator) merged.linkedOrderIds = [];
    merged.courses = Array.isArray(merged.courses) && merged.courses.length ? merged.courses : (seed?.courses || [defaultCourse('商务',Number(merged.hours) || 10)]);
    merged.preplanVersions = Array.isArray(merged.preplanVersions) ? merged.preplanVersions : [];
    return merged;
  });
  seeds.forEach(seed => { if (!consults.some(item => item.id === seed.id)) consults.push({...seed}); });
  const schemeNumbersUpdated = plans.normalize(consults);
  const save = () => { try { localStorage.setItem(storageKey,JSON.stringify(consults)); return true; } catch { return false; } };
  if (schemeNumbersUpdated || migratedStatuses) save();
  let currentId = null;
  let drawerMode = 'view';
  let selectedPreplanId = null;
  let linkedOrderId = null;
  let pendingConsultId = null;
  let pendingConsultPreplanId = null;
  window.getPendingConsultId = () => pendingConsultId;
  window.getPendingConsultPreplanId = () => pendingConsultPreplanId;
  window.clearPendingConsultId = () => {
    pendingConsultId = null;
    pendingConsultPreplanId = null;
  };
  let formCourses = [];
  let formAttachments = [];
  let formGroups = [];
  let groupSequence = 0;
  let activeGroupId = null;
  let modalCatalog = [];
  let modalSelected = new Map();
  let modalPage = 1;
  let modalFilters = {subject:'',board:'',grade:'',mode:''};
  let associateConsultId = null;
  const associateOrderIds = new Set();
  let transferConsultId = null;
  let transferConsultRecommendation = null;
  let filters = {};
  let activeConsultTab = 'all';
  const selectedConsultIds = new Set();
  let assignConsultIds = [];
  const assignStaff = [
    {name:'李春玲',no:'VA000811',role:educatorMode?'教务':'销售顾问',active:true},
    {name:'王若华',no:'VA000812',role:'学管师',active:true},
    {name:'刘敏',no:'VA000821',role:'教务',active:true},
    {name:'周晓雯',no:'VA000822',role:'教务',active:true},
    {name:'赵宇',no:'VA000823',role:'销售顾问',active:true},
    {name:'孙倩',no:'VA000824',role:'学管师',active:true}
  ];
  const initiatorStaff = [{name:'李春玲',no:'VA000811',role:'销售顾问',active:true},...assignStaff.filter(staff => ['销售顾问','学管师'].includes(staff.role) && staff.name !== '李春玲')];
  const assignableStatus = status => status==='教务待分配';
  const educatorAssignedStatuses = new Set(['教务处理中','教务已完结','教务已驳回']);
  const completeStatus = status => ['已完结','教务已完结'].includes(status);
  const consultProgress = (item,status=item.status) => plans.listProgress(status,item.transferredToEducator);
  const awaitingPlanConfirmation = item => ['处理中','教务处理中'].includes(item?.status) && item.planConfirmed!==true && hasPreplan(item);
  const hasPendingEducatorPreplan = item => Boolean(item?.transferredToEducator && item.planConfirmed!==true &&
    item.status==='教务处理中' && hasPreplan(item) && preplanIssuer(item)==='educator');
  const canRejectEducatorConsult = item => educatorMode && !item?.isRenewal &&
    (assignableStatus(item?.status) || (item?.status==='教务处理中' && !hasPendingEducatorPreplan(item)));
  const salesEducatorRejected = item => salesConsultView && !item?.isRenewal &&
    item?.status==='教务已驳回';
  const salesAdvisorProcessing = item => salesConsultView && !item?.isRenewal &&
    (salesEducatorRejected(item) || (!item?.transferredToEducator &&
      item?.status === '处理中' && item.planConfirmed !== true));
  const canCloseSalesConsult = item => salesAdvisorProcessing(item) && !advisorPreplan(item);
  const canConfirmPendingPlan = item => salesConsultView && !item?.isRenewal
    ? Boolean(item&&item.planConfirmed!==true&&hasPreplan(item)&&
        ['处理中','教务处理中'].includes(item.status)&&
        (!item.transferredToEducator||preplanIssuer(item)==='educator'))
    : educatorMode ? hasPendingEducatorPreplan(item) : awaitingPlanConfirmation(item);
  const canChangePendingTeachers = item => salesConsultView && !item?.isRenewal
    ? canLaunchAdvisorPreplan(item)
    : awaitingPlanConfirmation(item) && Boolean(item.transferredToEducator) === educatorMode &&
      handlerName(item) === educatorLoginName();
  const canLaunchAdvisorPreplan = item => salesAdvisorProcessing(item) && Boolean(advisorPreplan(item));
  const canStartFormal = item => salesConsultView && !item?.isRenewal
    ? Boolean(item&&completeStatus(item.status)&&!item.closedAt&&item.planConfirmed!==false)
    : !educatorMode&&Boolean(item&&item.planConfirmed!==false&&
      (item.status==='已完结'||item.status==='教务已完结'&&item.planConfirmed===true));
  const canReconsult = item => (educatorMode?['教务已完结','教务已驳回']:['已完结','已关闭']).includes(item?.status) && (educatorMode || !item?.transferredToEducator);
  function applyConsultTimeouts() {
    let changed=false;
    for(const item of consults){
      if(!item.autoCloseEligible)continue;
      const start=item.status==='处理中'?item.created:item.transferredAt;
      const elapsed=Date.now()-new Date(String(start||'').replace(' ','T')).getTime();
      if(!Number.isFinite(elapsed)||elapsed<48*60*60*1000)continue;
      if(item.status==='处理中'){
        item.status='已关闭';
        item.closeReason='超过48小时未选择转教务或已完结，系统自动关闭';
      }else continue;
      item.closedAt=currentTimestamp();changed=true;
    }
    if(changed)save();
  }
  const assignableTab = () => educatorMode && (activeConsultTab === 'all' || activeConsultTab === 'pending');
  let consultAnalysisDraft = null;
  let consultIssueAttachments = [];
  let consultAnalysisSourceMode = 'create';
  let formCreating = false;
  let customerSearchMode = false;
  const urgentDialog = byId('consultUrgentDialog');
  const planConfirmDialog = byId('consultPlanConfirmDialog');
  let pendingPlanConfirmation = null;
  const consultDateFormatter = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
  let pendingStartDate = null;
  const current = () => renewalDetail?.id===currentId?renewalDetail:consults.find(item => item.id === currentId);
  const linkedOrders = item => (item.linkedOrderIds || []).map(id => {
    const order = allOrders.find(order => String(order.id) === String(id));
    if (order) {
      const assignment = window.packageOrderAssignment;
      return assignment.combined(order) ? assignment.summarize(order) : assignment.apply(order);
    }
    const childId = String(id).match(/^(.+):package:(\d+)$/);
    const parent=childId&&allOrders.find(order=>String(order.id)===childId[1]);
    const assignment=window.packageOrderAssignment;
    const child=parent&&[...assignment.children(parent),...assignment.detachedOrders(parent)].find(order=>String(order.id)===String(id));
    return child||item.linkedOrderReferences?.find(order=>String(order.id)===String(id))||null;
  }).filter(Boolean);
  function sendConsultCatalog() {
    if (!educatorMode || window.parent === window) return;
    window.parent.postMessage({kind:'CONSULT_CATALOG',consults:consults.map(item=>({id:item.id,name:planNameFor(item),customer:customerLabel(item),status:item.status,transferredToEducator:Boolean(item.transferredToEducator),linkedOrderIds:item.linkedOrderIds||[]}))},'*');
  }
  const courseLabel = item => (item.courses || []).map(course => [course.system,course.item,course.subject].filter(Boolean).join('-')).join('、') || item.course || '--';
  const totalHours = item => (item.courses || []).reduce((sum,course) => sum + (Number(course.hours) || 0),0);
  const statusClass = status => status.endsWith('已关闭') || status.endsWith('已驳回') ? 'withdrawn' : completeStatus(status) ? 'finished' : assignableStatus(status) ? 'pending' : 'processing';
  const consultDisplayStatus = consultProgress;
  const formalOrderState = hasOrder => hasOrder ? '已发起' : '未发起';
  const staffNumbers = {'李春玲':'VA000811','王若华':'VA000812','陈顾问':'VA000813'};
  const staffText = (name,number) => name ? name + '（' + (number || staffNumbers[name] || '--') + '）' : '--';
  const staffLabel = (name,number) => safe(staffText(name,number));
  const initiatorRole = item => ['学管师','教务'].includes(item.initiatorRole) ? item.initiatorRole : '销售顾问';
  const starterName = item => initiatorRole(item) === '学管师' ? item.managerName || item.initiator :
    initiatorRole(item) === '教务' ? item.initiator : item.advisorName || item.initiator;
  const starterNumber = item => item.initiatorNo || (initiatorRole(item) === '学管师' ? item.managerNo : item.advisorNo);
  const initiatorName = item => staffLabel(starterName(item),starterNumber(item));
  const assignedHandler = item => item.transferredToEducator ? item.handlerName : starterName(item);
  const handlerName = item => assignedHandler(item) || (item.transferredToEducator ? '教务' : '顾问');
  const handlerNumber = item => item.transferredToEducator ? item.handlerNo : starterNumber(item);
  const handlerText = item => assignedHandler(item) ? staffText(handlerName(item),handlerNumber(item)) : handlerName(item);
  const handlerLabel = item => safe(handlerText(item));
  const customerLabel = item => item.customerName && item.customerNo ? item.customerName + '（' + item.customerNo + '）' : item.customerName || (item.customerNo ? '--（' + item.customerNo + '）' : '--');
  const processedAt = item => assignableStatus(item.status) ? '' : (item.handledAt || item.completedAt || item.created || '');
  const planNameFor = item => {
    if(item.isRenewal)return item.name;
    if(item.nameSequence)return plans.name(item,'售前咨单');
    const preview={...item};
    plans.allocate(consults,preview);
    return plans.name(preview,'售前咨单');
  };
  const consultCourseSummary = item => plans.courseSummary(consultCourseGroups(item.courses).map(group=>({
    name:planPackageName(group,item.consultType||'1V1'),
    courses:group.courses.map(course=>[course.item,course.subject,course.board,course.grade,course.mode]
      .filter(value=>value&&value!=='--'&&value!=='/').join('-'))
  })));

  function showSection(section) {
    const consult = section === 'consult';
    const classes = section === 'classes';
    if (!byId('orderDrawer').hidden) showList();
    byId('listPanel').hidden = consult || classes;
    byId('smartConsultPanel').hidden = !consult;
    byId('myClassesPanel').hidden = !classes;
    byId('smartConsultNav').classList.toggle('active',consult);
    byId('myClassesNav').classList.toggle('active',classes);
    byId('myScheduleNav').classList.toggle('active',!consult && !classes);
    if (consult) renderConsults();
    if (classes) window.renderSelfClasses?.();
  }
  window.showSalesSection = showSection;

  function syncAssignToolbar() {
    const assignButton = byId('consultAssign');
    if (assignButton) assignButton.disabled = selectedConsultIds.size === 0;
    const selectAll = byId('consultSelectAll');
    if (!selectAll) return;
    const boxes = [...byId('consultRows').querySelectorAll('[data-consult-select]:not(:disabled)')];
    const checked = boxes.filter(box => box.checked).length;
    selectAll.checked = boxes.length > 0 && checked === boxes.length;
    selectAll.indeterminate = checked > 0 && checked < boxes.length;
    selectAll.disabled = boxes.length === 0;
  }

  const assignedToEducator = item => educatorAssignedStatuses.has(item.status);
  const canProcessConsult = item => canChangePendingTeachers(item) ||
    (educatorMode ? item.status === '教务处理中' || hasPendingEducatorPreplan(item) : item.status === '处理中' && !item.transferredToEducator) ||
    salesEducatorRejected(item);
  function readConsultApprovals() {
    try {
      const records=JSON.parse(localStorage.getItem(approvalStorageKey)||'[]');
      return Array.isArray(records) ? records.filter(record=>
        ['顾问咨单','顾问售前咨单','教务售前咨单'].includes(record?.source)) : [];
    } catch { return []; }
  }

  function consultApprovalResult(item,records) {
    const {preview}=confirmedPreplanData(item);
    const ids=item.draftApprovalIds?.length?item.draftApprovalIds:preview?.approvalIds;
    const relevant=Array.isArray(ids) ? records.filter(record=>ids.includes(record.id)) : records.filter(record=>{
      if (!preview?.teachers?.length || !record.orderKey) return false;
      try {
        const [,consultId]=JSON.parse(record.orderKey);
        const courseIndex=Number(/^course-(\d+)$/.exec(record.courseId)?.[1])-1;
        return consultId===item.id && courseIndex>=0 && preview.teachers[courseIndex]===record.teacher;
      } catch { return false; }
    });
    return plans.approvalResult(relevant);
  }

  function consultListFields(item,approvalRecords) {
    if(item.isRenewal)return {
      customer:plans.customerInfo(item.customerName,item.customerNo),
      ...renewalQueue.courseSummary(item),hours:Number(item.hours)||0,
      progress:consultProgress(item),approval:renewalQueue.approval(item)
    };
    return {
      customer:plans.customerInfo(item.customerName,item.customerNo),
      ...consultCourseSummary(item),
      hours:totalHours(item),
      progress:consultProgress(item),
      approval:consultApprovalResult(item,approvalRecords)
    };
  }

  function renderConsults() {
    window.planCourseTooltip.close();
    applyConsultTimeouts();
    const showAssign = assignableTab();
    if (!showAssign) selectedConsultIds.clear();
    const assignButton = byId('consultAssign');
    if (assignButton) assignButton.hidden = !showAssign;
    const table = byId('consultRows').closest('table');
    const headRow = table.querySelector('thead tr');
    let selectHead = headRow.querySelector('th.consult-select-column');
    if (showAssign && !selectHead) {
      headRow.insertAdjacentHTML('afterbegin','<th class="consult-select-column"><input type="checkbox" id="consultSelectAll" aria-label="全选当前列表中可分配的方案"></th>');
    } else if (!showAssign && selectHead) {
      selectHead.remove();
    }
    table.classList.toggle('assignment-mode',showAssign);
    const approvalRecords=readConsultApprovals();
    const items=queueItems();
    const sorted=educatorMode?[...items].sort((a,b)=>String(b.created||'').localeCompare(String(a.created||''))):items;
    const rows = sorted.map(item=>({item,...consultListFields(item,approvalRecords)})).filter(row => {
      const {item}=row;
      const created = (item.created || '').slice(0,10);
      const transferred = (item.transferredAt || '').slice(0,10);
      const initiator = [item.initiator,item.initiatorNo || staffNumbers[item.initiator],item.advisorName,item.advisorNo,item.managerName,item.managerNo].filter(Boolean).join(' ').toLowerCase();
      const handler = [handlerName(item),handlerNumber(item) || staffNumbers[handlerName(item)]].filter(Boolean).join(' ').toLowerCase();
      const completed = (item.completedAt || '').slice(0,10);
      if (!educatorMode && initiatorRole(item) !== '销售顾问') return false;
      if (educatorMode && activeConsultTab === 'pending' && !assignableStatus(item.status)) return false;
      if (educatorMode && activeConsultTab === 'assigned' && !assignedToEducator(item)) return false;
      if (educatorMode && activeConsultTab === 'mine' && (!assignedToEducator(item) || handlerName(item) !== educatorLoginName())) return false;
      return (!filters.schemeNo || consultNumberFor(item).toLowerCase().includes(filters.schemeNo))
        && (!filters.plan || planNameFor(item).toLowerCase().includes(filters.plan))
        && (!filters.consultType || (item.consultType || '1V1') === filters.consultType)
        && (!filters.customer || row.customer.toLowerCase().includes(filters.customer))
        && (!filters.course || row.courseTitle.toLowerCase().includes(filters.course))
        && (!filters.from || created >= filters.from)
        && (!filters.to || created <= filters.to)
        && (!filters.progress || row.progress === filters.progress)
        && (!filters.approval || row.approval === filters.approval)
        && (!filters.initiator || initiator.includes(filters.initiator))
        && (!filters.handler || handler.includes(filters.handler))
        && (!filters.transferFrom || transferred >= filters.transferFrom)
        && (!filters.transferTo || (transferred && transferred <= filters.transferTo))
        && (!filters.completedFrom || completed >= filters.completedFrom)
        && (!filters.completedTo || (completed && completed <= filters.completedTo));
    });
    for (const id of [...selectedConsultIds]) {
      if (!rows.some(({item}) => item.id === id)) selectedConsultIds.delete(id);
    }
    const visibleColumnCount = headRow.querySelectorAll('th').length;
    byId('consultRows').innerHTML = rows.length ? rows.map(({item,customer,course,courseGroups,hours,progress,approval}) => {
      const name = safe(planNameFor(item));
      const selectCell = showAssign ? '<td class="consult-select-column"><input type="checkbox" data-consult-select="' + safe(item.id) + '"' +
        (selectedConsultIds.has(item.id) ? ' checked' : '') +
        (assignableStatus(item.status) ? '' : ' disabled title="仅待分配的方案可分配"') +
        ' aria-label="选择方案 ' + name + '"></td>' : '';
      return '<tr>' + selectCell +
        '<td class="consult-number-column">' + safe(consultNumberFor(item)) + '</td>' +
        '<td><span class="smart-consult-plan-name" title="' + name + '">' + name + '</span></td>' +
        '<td>' + safe(customer) + '</td>' +
        '<td class="consult-type-column">' + safe(item.consultType || '1V1') + '</td>' +
        window.planCourseTooltip.cell({course,courseGroups}) +
        '<td>' + safe(hours) + ' 课时</td><td>' + initiatorName(item) + '</td><td>' + display(item.created) + '</td>' +
        '<td class="consult-status-column">' + safe(progress) + '</td><td>' + safe(approval) + '</td>' +
        '<td>' + handlerLabel(item) + '</td><td>' + display(item.completedAt) + '</td>' +
        '<td class="consult-action-column"><button type="button" data-consult-list-action="'+(item.isRenewal?'view-renewal':'view')+'" data-consult-id="'+safe(item.id)+'">查看</button></td></tr>';
    }).join('') : '<tr><td colspan="' + visibleColumnCount + '" class="smart-consult-empty">暂无符合条件的'+(educatorMode?'方案':'售前咨单')+'</td></tr>';
    byId('consultCount').textContent = '共 ' + rows.length + ' 条';
    syncAssignToolbar();
    if (educatorMode) sendConsultCatalog();
  }

  function courseTable(group) {
    const progress = studentProgressColumn(group);
    const headings = ['科目','考试局','年级','模块',progress.label,'授课模式','校区','课时'];
    const keys = ['subject','board','grade','module',progress.key,'mode','campus','hours'];
    return '<div class="smart-consult-course-scroll"><table class="smart-consult-course-table"><thead><tr>' +
      headings.map(label => '<th>' + label + '</th>').join('') +
      '</tr></thead><tbody>' + group.courses.map(course => '<tr>' + keys.map(key => {
        const value = key === 'campus' && course.mode === '线上' ? '' : course[key];
        return '<td>' + display(value) + '</td>';
      }).join('') + '</tr>').join('') +
      '</tbody></table></div>';
  }
  function groupedCourseTables(courses) {
    return consultCourseGroups(courses).map(group => '<section class="detail-package-block smart-consult-grouped-table">' +
      window.orderAnalysisSummary.consultCourseGroupSummary(group) +
      courseTable(group) + '</section>').join('') || '<p class="smart-consult-empty">暂无课程</p>';
  }
  function renewalCourseTables(groups) {
    return groups.map(group=>{
      const name=group.historical?group.name:planPackageHeading(group);
      return '<section class="detail-package-block smart-consult-grouped-table"><div class="detail-package-heading"><span class="detail-package-label">'+
        safe(name||'课程包')+'</span></div>'+courseTable(group)+'</section>';
    }).join('')||'<p class="smart-consult-empty">暂无课程</p>';
  }

  function consultTransferFields(item) {
    if (!(item.transferredAt || item.transferRequirement || item.transferReason)) return [];
    const reason=item.transferReasons?.length?item.transferReasons.join('、'):item.transferRequirement||item.transferReason;
    return [['转交原因',reason],...(item.transferRemark?[['转交备注',item.transferRemark]]:[]),['转交时间',item.transferredAt]];
  }
  const formalOrderLinks = orders => orders.map(order =>
    '<button type="button" data-consult-order-detail="'+safe(order.id)+'">'+safe(order.course||'排课单 '+order.id)+'</button>'
  ).join('');
  const noFormalOrder = '暂未发起正式排课';

  function consultFormalOrdersCard(item,orders) {
    const links=formalOrderLinks(orders);
    const action=(item.isRenewal?item.canAssociateOrders:salesConsultView&&completeStatus(item.status))
      ? '<button class="smart-consult-associate-button" type="button" data-associate-consult-order><span aria-hidden="true">↗</span> 关联排课单</button>' : '';
    return '<section class="smart-consult-detail smart-consult-plan-card"><h3>正式排课单</h3><div class="smart-consult-formal-orders">'+
      (links||'<span class="smart-consult-formal-empty">'+(item.isRenewal?'暂无关联排课单':noFormalOrder)+'</span>')+action+'</div></section>';
  }

  function detailMarkup(item,{showPreplan=true,currentStatus=item.status,currentCompletedAt=item.completedAt}={}) {
    const formalOrders = item.isRenewal?item.formalOrders:linkedOrders(item);
    const formalReference = item.isRenewal?formalOrderState(item.formalGenerated):'';
    const status = item.id
      ? (salesConsultView||educatorMode)&&!item.isRenewal?consultProgress(item,currentStatus):consultDisplayStatus(item,currentStatus)
      : currentStatus;
    const selection = showPreplan ? displayedPreplan(item) : null;
    const pendingPlan=showPreplan ? activePendingConsultPlan(item) : null;
    return '<div class="smart-consult-view-layout' + (showPreplan ? '' : ' compact') + '"><div class="smart-consult-view-sidebar"><section class="smart-consult-detail smart-consult-customer-sidebar"><h3>基础信息</h3><div class="smart-consult-detail-grid">' +
      '<div><small>方案编号</small><strong>' + safe(consultNumberFor(item)) + '</strong></div>' +
      (item.id ? '<div><small>方案名称</small><strong>' + safe(planNameFor(item)) + '</strong></div>' : '') +
      '<div><small>方案类型</small><strong>' + display(window.orderAnalysisSummary.consultTypeLabel(item.consultType,item.classType)) + '</strong></div>' +
      '<div><small>客户姓名</small><strong>' + display(item.customerName) + '</strong></div>' +
      '<div><small>客户编号</small><strong>' + display(item.isRenewal?item.customerNo:window.orderAnalysisSummary.consultCustomerNumber(item.customerNo)) + '</strong></div>' +
      '<div><small>创建人</small><strong>' + initiatorName(item) + '</strong></div>' +
      '<div><small>创建时间</small><strong>' + display(item.created) + '</strong></div>' +
      '<div><small>状态</small><strong><span class="smart-consult-status ' + statusClass(status) + '">' + safe(status) + '</span></strong></div>' +
      (status==='教务已驳回' && (item.closeReason || item.rejectReason) ? '<div class="full smart-consult-reject-reason"><small>驳回原因</small><strong>' + display(item.rejectReason || item.closeReason) + '</strong></div>' : '') +
      (item.associationView?'':'<div><small>处理人</small><strong>' + handlerLabel(item) + '</strong></div>') +
      '<div><small>完成时间</small><strong>' + display(currentCompletedAt) + '</strong></div>' +
      (item.isRenewal?'<div><small>教学审批结果</small><strong>'+display(item.approvalResult)+'</strong></div>':'') +
      (item.id && item.isRenewal ? '<div><small>发起正式排课</small><strong class="smart-consult-formal-reference">' + formalReference + '</strong></div>' : '') +
      '</div></section>' + window.processingOrderDetail.renderTransferRecord(item) +
      (showPreplan ? consultFormalOrdersCard(item,formalOrders) : '') +
      '</div><div class="smart-consult-view-main">' +
      (showPreplan ? '<section class="smart-consult-detail smart-consult-detail-preplan">'+consultPreplanMarkup(item,selection)+'</section>' : '') +
      '<section class="smart-consult-detail"><h3>课程信息</h3>' +
      (item.isRenewal?renewalCourseTables(item.courseGroups||[]):groupedCourseTables((pendingPlan||preplanData(item,selection)).courses))+'</section>' +
      '<section class="smart-consult-detail"><h3>排课要求</h3>' + consultReadonlyRequirementsMarkup(item) +
      '</section></div></div>';
  }

  function formalOrderMarkup(order) {
    const orderFields = detailFields(order).filter(([label])=>label!=='处理人');
    const headings = ['课程项','科目','考试局','年级','模块','授课模式','校区','课时','历史授课老师','当前授课老师','老师时间是否已沟通','学生成绩'];
    const firstCourse = courseInfo(order)[0] || [];
    const legacySystem = (order.course || '').split('-').find(part => /学科|课程|语言/.test(part)) || '课程包';
    const legacyPackage = [legacySystem,firstCourse[0],firstCourse[1]].filter(Boolean).join('-');
    const legacyTable = '<section class="detail-package-block smart-consult-grouped-table"><div class="detail-package-heading"><span class="detail-package-label">' + safe(legacyPackage) + '</span></div><div class="smart-consult-course-scroll"><table class="smart-consult-course-table"><thead><tr>' +
      headings.map(label => '<th>' + label + '</th>').join('') + '</tr></thead><tbody>' +
      courseInfo(order).map(row => '<tr>' + row.filter((_,index) => index !== 1).map(value => '<td>' + display(value) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div></section>';
    const packageTables = order.submission?.packages?.length
      ? order.submission.packages.map(packageCourseTable).join('') : legacyTable;
    return '<section class="smart-consult-detail smart-consult-linked-packages"><h3>课程信息</h3>' + packageTables +
      '</section><section class="smart-consult-detail"><h3>排课单信息</h3><div class="smart-consult-detail-grid">' +
      orderFields.map(([label,value]) => '<div><small>' + safe(label) + '</small><strong>' + display(value) + '</strong></div>').join('') +
      '</div></section>';
  }

  function linkedMarkup(item) {
    const orders = linkedOrders(item);
    if (!orders.length) return '<section class="smart-consult-detail">暂无关联排课单</section>';
    if (!orders.some(order => String(order.id) === linkedOrderId)) linkedOrderId = String(orders[0].id);
    const selected = orders.find(order => String(order.id) === linkedOrderId);
    return '<div class="smart-consult-linked-layout"><aside class="smart-consult-linked-student smart-consult-detail"><h3>学生信息</h3><div class="smart-consult-linked-student-fields">' +
      studentInfo(selected).map(([label,value]) => '<div><small>' + safe(label) + '</small><strong>' + display(value) + '</strong></div>').join('') +
      '</div></aside><div class="smart-consult-linked-main"><section class="smart-consult-detail"><h3>关联排课单</h3><div class="smart-consult-order-list">' +
      orders.map(order => '<button type="button" class="smart-consult-order-option ' + (String(order.id) === linkedOrderId ? 'selected' : '') +
        '" data-linked-order="' + safe(order.id) + '">' + safe(order.course) + '</button>').join('') +
      '</div></section>' + formalOrderMarkup(selected) + '</div></div>';
  }

  const options = (values,selected) => {
    const choices = selected && !values.includes(selected) ? [...values,selected] : values;
    return choices.map(value => '<option value="' + safe(value) + '"' + (value === selected ? ' selected' : '') + '>' + safe(value || '请选择') + '</option>').join('');
  };
  const choice = (key,values,value,disabled=false) => '<select data-course-field="' + key + '"' + (disabled ? ' disabled aria-disabled="true"' : '') + '>' + options(values,value) + '</select>';
  function selectedCourseRow(course,index,group) {
    const resultField = usesCurrentResult(group)
      ? '<input type="text" data-course-field="studentResult" value="' + safe(course.studentResult || '') +
        '" aria-label="' + safe(course.subject) + '目前成绩" placeholder="请输入目前成绩">'
      : choice('studentLevel',consultStudentLevels,course.studentLevel || consultStudentLevels[0]);
    return '<tr data-course-index="' + index + '"><td>' + display(course.subject) + '</td><td>' + display(course.board) +
      '</td><td>' + display(course.grade) + '</td><td>' + display(course.module) + '</td>' +
      '<td>' + resultField + '</td>' +
      '<td>' + display(course.mode) + '</td>' +
      '<td>' + choice('campus',['',...consultCampuses],course.mode === '线上' ? '' : course.campus || '',course.mode === '线上') + '</td>' +
      '<td><span class="smart-consult-hour-step"><button type="button" data-hour-adjust="-0.25" aria-label="减少课时">−</button>' +
      '<input data-course-field="hours" type="number" min="0" step="0.25" value="' + safe(Number(course.hours || 0).toFixed(2)) + '" aria-label="' + safe(course.subject) + '课时">' +
      '<button type="button" data-hour-adjust="0.25" aria-label="增加课时">+</button></span></td>' +
      '<td><button type="button" data-remove-course="' + index + '">移除</button></td></tr>';
  }
  function formCourseTable(group,type) {
    const courses = formCourses.map((course,index) => ({course,index})).filter(entry => entry.course.groupId === group.id);
    const caption = drawerMode === 'create' ? '' : '<caption class="plan-course-table-caption"'+(group.item?'':' hidden')+'>' + safe(planPackageHeading(group,type)) + '</caption>';
    return '<div class="smart-consult-form-table-scroll"><table class="smart-consult-form-table create-columns">' + caption + '<thead><tr>' +
      ['科目','考试局','年级','模块',studentProgressColumn(group).label,'授课模式','校区','课时','操作'].map(label => '<th>' + label + '</th>').join('') +
      '</tr></thead><tbody class="consult-course-editors">' +
      (courses.length ? courses.map(entry => selectedCourseRow(entry.course,entry.index,group)).join('') : '<tr><td colspan="9" class="smart-consult-form-empty">请先选择课程包，再添加科目</td></tr>') +
      '</tbody></table></div>';
  }
  function formConsultType() {
    const form=byId('consultForm');
    return consultPackageType({consultType:form?.querySelector('[name="consultType"]:checked')?.value,classType:form?.elements.classType?.value});
  }
  function formGroupMarkup(group,type) {
    const packageName=window.consultPackagePicker.label(group);
    return '<div class="smart-consult-course-group" data-group-id="' + safe(group.id) + '"><div class="smart-consult-course-top">' +
      '<label>课程包<button type="button" class="consult-package-field" data-choose-consult-package="' + safe(group.id) + '" aria-haspopup="dialog" aria-expanded="false">' + safe(packageName||'请选择课程包') + '<span aria-hidden="true">⌄</span></button></label>' +
      '<div class="consult-group-levels"><span>教师级别 <span class="smart-consult-required" aria-hidden="true">*</span></span>' +
        window.teacherLevelPicker.render(group.teacherLevels,'data-group-levels',{required:true}) + '</div>' +
      '<button type="button" data-add-course-group="' + safe(group.id) + '"' + (group.item?'':' disabled') + '>＋ 添加科目</button>' +
      '<button type="button" class="smart-consult-remove-group" data-remove-group="' + safe(group.id) + '">移除课程包</button>' +
      '</div>' + formCourseTable(group,type) + '</div>';
  }
  function isNewSelfClassConsult(form=byId('consultForm')) {
    return drawerMode === 'create' && form?.elements.consultType.value === '自组班';
  }
  function syncAddConsultGroup() {
    const button=byId('consultAddGroup');
    if(button)button.hidden=isNewSelfClassConsult() && formGroups.length >= 1;
  }
  function renderFormCourses() {
    const groups = byId('consultCourseGroups');
    if (groups) groups.innerHTML = formGroups.map(group=>formGroupMarkup(group,formConsultType())).join('');
    syncAddConsultGroup();
    updateTotal();
  }
  const newConsultCourseGroup = () => ({id:'cg' + (++groupSequence),division:'',system:'',item:'',teacherLevels:['普通']});

  function customerCatalog() {
    const records = new Map();
    consults.forEach(item => { if (item.customerName && item.customerNo) records.set(item.customerName + item.customerNo,{name:item.customerName,no:item.customerNo}); });
    allOrders.forEach(order => {
      const data = studentInfo(order),name = data.find(row => row[0] === '姓名')?.[1],no = data.find(row => row[0] === '学生编号')?.[1];
      if (name && name !== '--' && no && no !== '--') records.set(name + no,{name,no});
    });
    return [...records.values()];
  }

  function formAttachmentsMarkup(attachments=formAttachments) {
    return attachments.map((file,index) => '<span class="smart-consult-attachment-chip">' + safe(file.name) + '<button type="button" data-remove-attachment="' + index + '" aria-label="移除附件 ' + safe(file.name) + '">×</button></span>').join('');
  }
  function addFormAttachments(files,forIssue=false) {
    const attachments = forIssue ? consultIssueAttachments : formAttachments;
    const valid = [...files].filter(file => {
      const image = /\.(jpe?g|png|bmp)$/i.test(file.name) && (!file.type || /^image\/(jpeg|png|bmp|x-ms-bmp)$/.test(file.type));
      if (!image) { toast('仅支持 JPG、PNG、BMP 图片'); return false; }
      if (file.size > 20 * 1024 * 1024) { toast('单个文件不能超过 20MB'); return false; }
      return true;
    });
    const originalCount = forIssue ? (consultAnalysisDraft?.attachments?.length || 0) : 0;
    if (originalCount + attachments.length + valid.length > 20) { toast('最多上传 20 个文件'); return; }
    attachments.push(...valid.map(window.selfClassRequirementImages.capture));
    const list = byId(forIssue ? 'consultIssueAttachments' : 'consultAttachmentList');
    if (list) list.innerHTML = formAttachmentsMarkup(attachments);
  }

  const consultCustomerPlaceholder = registered => registered ? '请搜索已入库客户姓名' : '请输入未入库客户姓名';
  function formMarkup(item,creating) {
    formCreating = creating;
    const isNew = drawerMode === 'create';
    const contact = wecomMode ? pageParams.get('contact')||'' : '';
    const contactNo = contact ? consults.find(row=>row.customerName===contact&&row.customerNo)?.customerNo : '';
    const data = item || {customerName:contact,customerNo:contactNo||'',advisorName:'李春玲',start:'',end:'',requirement:'',courses:[]};
    customerSearchMode = isNew || Boolean(data.customerNo);
    formAttachments = (data.attachments || []).map(file => typeof file === 'string' ? {name:file} : {...file});
    formGroups = [];
    formCourses = consultCourseGroups(data.courses).flatMap(({system,item,teacherLevels,courses})=>{
      const group={...newConsultCourseGroup(),division:divisionForSystem(system),system:system||'',item:item||'',teacherLevels};
      formGroups.push(group);
      return courses.map(course=>({...course,groupId:group.id}));
    });
    if (!formGroups.length) formGroups.push(newConsultCourseGroup());
    return '<form id="consultForm" data-previous-consult-type="' + safe(data.consultType || '1V1') + '" class="smart-consult-form' + (creating ? ' smart-consult-create-form' : '') + '">' +
      '<section class="smart-consult-edit"><h3>基本信息</h3>' +
      '<div class="smart-consult-basic-type"><span>方案类型</span><div class="smart-consult-type-controls"><div class="smart-consult-type-options" role="radiogroup" aria-label="方案类型">' + consultTypes.map(type => '<label><input type="radio" name="consultType" value="' + type + '"' + ((data.consultType || '1V1') === type ? ' checked' : '') + '>' + type + '</label>').join('') + '</div>' +
      '<div class="smart-consult-class-type" id="consultClassTypeField"'+(data.consultType==='自组班'?'':' hidden')+'><select name="classType" aria-label="班型"'+(data.consultType==='自组班'?' required':' disabled')+'><option value="">请选择班型</option>'+consultClassTypes.map(type=>'<option'+(data.classType===type?' selected':'')+'>'+type+'</option>').join('')+'</select></div></div></div>'+
      '<div class="smart-consult-edit-grid smart-consult-customer-grid">' +
      '<div class="smart-consult-customer-entry"><label class="smart-consult-customer-label" for="consultCustomerName">客户姓名</label><div class="consult-customer-controls">' +
      (creating ? '<div class="consult-customer-mode" role="group" aria-label="客户入库状态"><button type="button" data-consult-customer-mode="registered" aria-pressed="' + customerSearchMode + '">已入库</button><button type="button" data-consult-customer-mode="unregistered" aria-pressed="' + !customerSearchMode + '">未入库</button></div>' : '') +
      '<div class="smart-consult-customer-field"><input id="consultCustomerName" name="customerName" aria-label="客户姓名" type="' + (customerSearchMode?'search':'text') + '" value="' + safe(customerSearchMode && data.customerNo ? data.customerName + '（' + data.customerNo + '）' : data.customerName) +
      '" autocomplete="off"' + (creating ? ' required' : '') + ' maxlength="80"' + (creating ? '' : ' readonly aria-readonly="true"') + ' placeholder="' + consultCustomerPlaceholder(customerSearchMode) + '"><span class="smart-consult-customer-search-icon" aria-hidden="true"></span><div id="consultCustomerSuggestions" class="smart-consult-suggestions" role="listbox" hidden></div></div>' +
      '</div></div>' +
      '<input id="consultCustomerNo" name="customerNo" type="hidden" value="' + safe(data.customerNo) + '">' +
      '<input id="consultCustomerPureName" name="customerPureName" type="hidden" value="' + safe(data.customerName) + '">' +
      '</div>' +
      (educatorMode && drawerMode === 'create' ? '<div class="smart-consult-initiator-entry"><label class="smart-consult-initiator-role-field">创建人角色<select id="consultInitiatorRole" name="initiatorRole" required><option value="">请选择</option><option value="销售顾问">销售顾问</option><option value="学管师">学管师</option></select></label><label class="smart-consult-initiator-field">创建人<input id="consultInitiatorName" name="initiatorName" type="search" autocomplete="off" placeholder="先选角色，再搜索在职员工" required aria-autocomplete="list" aria-controls="consultInitiatorSuggestions"><div id="consultInitiatorSuggestions" class="smart-consult-suggestions" role="listbox" hidden></div></label><input id="consultInitiatorNo" name="initiatorNo" type="hidden"></div>' : '') +
      '</section>' +
      '<section class="smart-consult-edit"><h3 class="smart-consult-course-heading">课程信息' +
      (isNew ? '<span class="smart-consult-course-total">总课时：<output id="consultTotalHours">0</output>课时</span>' : '') +
      '</h3><div id="consultCourseGroups">' + formGroups.map(group=>formGroupMarkup(group,consultPackageType(data))).join('') +
      '</div><button type="button" id="consultAddGroup" class="smart-consult-add-group">＋ 添加课程包</button></section>' +
      consultRequirementsMarkup(data,{isNew}) + '</form>';
  }
  function consultRequirementsMarkup(data,{isNew=false}={}) {
    const required = isNew ? ' required' : '';
    const requiredMark = isNew ? '<span class="smart-consult-required-mark" aria-hidden="true">* </span>' : '';
    const endMode = consultEndMode(data);
    const attachments = '<label class="create-voucher-drop" id="consultAttachmentDrop" for="consultAttachmentInput"><span class="create-voucher-icon">☁</span><span>将文件拖拽到此处，或 <em>点击上传</em></span><small>支持 JPG、PNG、BMP，最多 20 个文件，单个文件不超过 20MB</small></label><input id="consultAttachmentInput" type="file" accept=".jpg,.jpeg,.png,.bmp,image/jpeg,image/png,image/bmp" multiple hidden><div id="consultAttachmentList" class="create-voucher-list">' + formAttachmentsMarkup() + '</div>';
    return '<section class="smart-consult-edit"><h3>排课要求</h3><div class="smart-consult-schedule-row">' +
      '<label>开课日期<input name="start" type="date" value="' + safe(data.start) + '"' +
      (isNew ? ' data-confirmed-start="' + safe(data.start) + '"' : '') + ' required></label>' +
      (isNew ? '' : '<div class="smart-consult-end-field"><span>结课日期</span><div class="smart-consult-end-switch" role="group" aria-label="结课日期">' +
      '<button type="button" data-consult-end-mode="FINISH_ALL" class="' + (endMode === 'FINISH_ALL' ? 'active' : '') + '" aria-pressed="' + (endMode === 'FINISH_ALL') + '">排完全部课程结束</button>' +
      '<button type="button" data-consult-end-mode="SPECIFIED_DATE" class="' + (endMode === 'SPECIFIED_DATE' ? 'active' : '') + '" aria-pressed="' + (endMode === 'SPECIFIED_DATE') + '">指定结课日期</button></div><input name="endMode" type="hidden" value="' + endMode + '"></div>' +
      '<label class="smart-consult-end-date"' + (endMode === 'FINISH_ALL' ? ' hidden' : '') + '><input name="end" type="date" aria-label="指定结课日期" value="' + safe(data.end) + '" min="' + safe(data.start) + '"' + (endMode === 'SPECIFIED_DATE' ? ' required' : '') + '></label>') +
      '</div><input name="scheduleType" type="hidden" value="' + safe(data.scheduleType || '此科目新排') + '"><input name="timeRequirement" type="hidden" value="vague">' +
      '<div class="smart-consult-edit-grid smart-consult-requirement-fields"><div class="full"><div class="student-timetable-preview-label"><label for="consultTimeRequirement"><span>' + requiredMark + '排课时间要求</span></label>' + (isNew&&salesConsultView?window.studentTimetablePreview.buttonMarkup:'') + '</div><textarea id="consultTimeRequirement" name="requirement"' + required + ' maxlength="1000" placeholder="请输入学生可上课的日期、时段及频次要求">' + safe(data.requirement) + '</textarea></div></div>' +
      '<div class="smart-consult-attachments">' + attachments + '</div>' + window.orderAnalysisSummary.demoAnalysisHint() +
      '<div class="smart-consult-choice-field"><span>' + requiredMark + '老师风格</span><div role="radiogroup" aria-label="老师风格">' + teacherStyles.map(style => '<label><input type="radio" name="teacherStyles" value="' + style + '"' + required + ((data.teacherStyles || [])[0] === style ? ' checked' : '') + '>' + style + '</label>').join('') + '</div></div>' +
      '<div class="smart-consult-choice-field"><span>' + requiredMark + '老师性别</span><div role="radiogroup" aria-label="老师性别">' + ['男老师','女老师','都可以'].map(gender => '<label><input type="radio" name="teacherGender" value="' + gender + '"' + required + (data.teacherGender === gender ? ' checked' : '') + '>' + gender + '</label>').join('') + '</div></div>' +
      '<div class="smart-consult-edit-grid smart-consult-requirement-fields" data-consult-progress' + (data.consultType==='自组班'?' hidden':'') + '><label class="full">目前校内进度/需要听的知识点<textarea name="progress" maxlength="500"' + (data.consultType==='自组班'?' disabled':isNew?'':' required') + ' placeholder="请输入学生目前校内进度和需要学习的知识点">' + safe(data.progress) + '</textarea></label></div>' +
      '<div class="smart-consult-edit-grid smart-consult-requirement-fields"><label class="full">其他排课要求与课程备注<textarea name="otherRequirement" maxlength="500" placeholder="请输入其他排课要求或课程备注">' + safe(data.otherRequirement) + '</textarea></label></div>' +
      '</section>';
  }
  function checkConsultStartDate(field) {
    const date = field.value;
    if (date === field.dataset.confirmedStart) return;
    const now = Date.now();
    if (date !== consultDateFormatter.format(now) && date !== consultDateFormatter.format(now + 86400000)) {
      field.dataset.confirmedStart = date;
      return;
    }
    pendingStartDate = {field,date};
    field.value = field.dataset.confirmedStart;
    if (!urgentDialog.open) urgentDialog.showModal();
  }
  function finishUrgentConsultDate(confirmed) {
    const pending = pendingStartDate;
    pendingStartDate = null;
    urgentDialog.close();
    if (!pending?.field.isConnected) return;
    if (confirmed) {
      pending.field.value = pending.date;
      pending.field.dataset.confirmedStart = pending.date;
    }
    pending.field.focus({preventScroll:true});
    if (!confirmed) {
      try { pending.field.showPicker?.(); } catch { /* The focused date field is available if the browser restricts opening its picker. */ }
    }
  }
  function syncConsultEndMode(form) {
    const specified = form.elements.endMode.value === 'SPECIFIED_DATE';
    const dateField = form.querySelector('.smart-consult-end-date');
    dateField.hidden = !specified;
    form.elements.end.required = specified;
    form.elements.end.min = form.elements.start.value;
    if (!specified) form.elements.end.value = '';
    form.querySelectorAll('[data-consult-end-mode]').forEach(button => {
      const active = button.dataset.consultEndMode === form.elements.endMode.value;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
  }
  function consultIssue(data,reply='') {
    const analysis=window.orderAnalysisSummary;
    const input=reply.trim()||analysis.latestAnalysisRequirement(data.requirement,consultRequirementParts(data).supplements);
    return analysis.demoAnalysisMatch('schedule',input)?'':analysis.demoAnalysisFailure;
  }
  function consultReadonlyRequirementsMarkup(item) {
    const history=consultRequirementParts(item);
    const requirements = [
      ['开课日期',item.start],
      ...(item.isRenewal?[['结课日期',item.end||'排完全部课程结束']]:[]),
      ['老师风格',item.teacherStyles?.join('、')],
      ['老师性别',item.teacherGender],
      ...(!item.isRenewal&&item.consultType!=='自组班'?[['目前校内进度/需要听的知识点',item.progress]]:[]),
      ...(!item.isRenewal||item.otherRequirement?[['其他排课要求与课程备注',item.otherRequirement]]:[])
    ];
    const supplements=[...history.supplements,...(item.matchingReview?.supplementHistory??item.preview?.matchingReview?.supplementHistory??[])];
    const historyMarkup=window.orderAnalysisSummary.historyMarkup('排课时间要求',{...history,supplements,descriptionList:true});
    return '<dl class="smart-consult-readonly-requirements">' +
      requirements.map(([label,value],index) => '<div><dt>' + label + '</dt><dd>' + display(value) + '</dd></div>' +
        (index===(item.isRenewal?1:0)?historyMarkup:'')).join('') + '</dl>';
  }
  function consultRequirementParts(item) {
    const [text,...legacyReplies]=String(item.requirement||'').split(/\n补充要求[：:]/);
    return {
      text:text||window.orderAnalysisSummary.preciseDescription(item.preciseTime),
      attachments:item.attachments||[],
      supplements:[...legacyReplies.filter(Boolean).map(text=>({text})),...(item.supplements||[]).map(entry=>typeof entry==='string'?{text:entry}:entry)],
    };
  }

  function consultIssueMarkup(draft,issue,reply,status='待补充') {
    const saved = current()?.pendingAnalysis?.newItem || consultAnalysisSourceMode !== 'create' ? current() : null;
    const preview = {...saved,...draft,created:saved?.created || currentTimestamp()};
    const requestFailed=status==='调用失败';
    const followup=Boolean(issue)||status==='待补充';
    const salesAnalysis=isSalesConsult(preview);
    const supplementLabel='补充排课要求';
    const endMode=consultEndMode(preview);
    return '<div class="smart-consult-issue-layout"><section class="smart-consult-create-form smart-consult-issue-summary" aria-label="售前咨单信息" tabindex="0">' +
      '<section class="smart-consult-edit"><h3>基本信息</h3><div class="smart-consult-detail-grid smart-consult-issue-basics">' +
      '<div><small>方案名称</small><strong>' + safe(planNameFor(preview)) + '</strong></div>' +
      '<div><small>方案类型</small><strong>'+display(window.orderAnalysisSummary.consultTypeLabel(preview.consultType,preview.classType))+'</strong></div>'+
      (salesAnalysis?'':'<div><small>状态</small><strong><span class="smart-consult-status processing">'+safe(saved?plans.listProgress(saved.status,saved.transferredToEducator):'处理中')+'</span></strong></div>') +
      '<div><small>客户姓名</small><strong>' + display(preview.customerName) + '</strong></div>' +
      '<div><small>客户编号</small><strong>' + display(window.orderAnalysisSummary.consultCustomerNumber(preview.customerNo)) + '</strong></div></div></section>' +
      '<section class="smart-consult-edit"><h3>课程信息</h3>' +
      '<div class="smart-consult-issue-courses">' + groupedCourseTables(preview.courses) + '</div></section>' +
      '<section class="smart-consult-edit"><h3>排课要求</h3>' + consultReadonlyRequirementsMarkup(preview) + '</section>' +
      '</section><section class="smart-consult-detail smart-consult-issue-result" aria-labelledby="consultIssueHeading" tabindex="0"><div class="smart-consult-issue-heading"><h3 id="consultIssueHeading">智能分析结果</h3>'+window.orderAnalysisSummary.analysisStatusMarkup(status) +
      '</div><section class="analysis-followup">' +
      (followup?window.orderAnalysisSummary.followupGuidanceMarkup([issue]):'') +
      '<h3 class="student-timetable-preview-heading">'+supplementLabel+window.studentTimetablePreview.buttonMarkup+'</h3><div class="analysis-followup-reply">' +
      '<textarea id="consultIssueReply" maxlength="1000" aria-label="'+supplementLabel+'" placeholder="'+(followup?'针对上述问题'+supplementLabel:'请输入需要补充的排课要求')+'">' + safe(reply) + '</textarea>' +
      (followup?'<span class="analysis-followup-count" id="consultIssueReplyCount">'+reply.length+'/1000</span>':'') +
      '<button type="button" class="ai-precheck-upload" id="consultIssueAttachmentDrop"><strong>⊕ 上传附件</strong><span>点击选择或拖拽 JPG、PNG、BMP 图片</span></button>' +
      '<input id="consultIssueAttachmentInput" type="file" accept=".jpg,.jpeg,.png,.bmp,image/jpeg,image/png,image/bmp" multiple hidden>' +
      '<div class="create-voucher-list smart-consult-issue-attachments" id="consultIssueAttachments">' + formAttachmentsMarkup(consultIssueAttachments) + '</div>' +
      window.orderAnalysisSummary.demoAnalysisHint() + '</div>' +
      (followup&&!salesAnalysis?`<section class="analysis-followup-dates"><h4>修改结课日期</h4><div class="ai-precheck-supplement-dates">
        <label>开课日期<input type="date" id="consultIssueStart" value="${safe(preview.start)}" required></label>
        <label>结课方式<select id="consultIssueEndMode"><option value="FINISH_ALL">排完全部课程结束</option><option value="SPECIFIED_DATE" ${endMode==='SPECIFIED_DATE'?'selected':''}>指定结课日期</option></select></label>
        <label id="consultIssueEndField" ${endMode==='SPECIFIED_DATE'?'':'hidden'}>结课日期<input type="date" id="consultIssueEnd" min="${safe(preview.start)}" value="${safe(preview.end)}"></label>
      </div></section>`:'')+'</section></section></div>';
  }

  function newConsultRecord(draft){
    const identity={...draft,created:plans.timestamp()};
    let latest=[];
    try {latest=JSON.parse(localStorage.getItem(storageKey)||'[]');} catch {}
    if(!plans.allocate([...consults,...(Array.isArray(latest)?latest:[])],identity)){
      toast('当日方案编号已用尽，无法新增售前咨单');
      return null;
    }
    return {...identity,id:'ZD'+Date.now(),initiator:draft.initiator||educatorLoginName(),
      initiatorNo:draft.initiatorNo||'',initiatorRole:draft.initiatorRole||'销售顾问',
      status:educatorMode?'教务处理中':'处理中',transferredToEducator:educatorMode,
      handlerName:educatorMode?educatorLoginName():'',autoCloseEligible:!educatorMode,linkedOrderIds:[],
      ...(wecomMode?{source:'企微侧边栏',wecomContact:pageParams.get('contact')||''}:{})};
  }

  function showConsultIssue(issue,reply='',requestFailed=false){
    byId('consultDrawer').classList.remove('teacher-mode','preplan-mode','orders-mode','detail-mode');
    byId('consultDrawer').classList.add('create-mode','issue-mode');
    byId('consultViewTransfer').hidden=true;
    drawerMode='issue';
    const salesAnalysis=isSalesConsult(consultAnalysisDraft);
    byId('consultDrawerTitle').textContent='售前咨单智能分析';
    byId('consultDrawer').toggleAttribute('data-request-error',requestFailed);
    byId('consultDrawerBody').innerHTML=consultIssueMarkup(consultAnalysisDraft,issue,reply,requestFailed?'调用失败':'待补充');
    byId('consultIssueReply').oninput=event=>{byId('consultIssueReplyCount').textContent=event.target.value.length+'/1000';};
    if(!salesAnalysis){
      byId('consultIssueStart').oninput=event=>{byId('consultIssueEnd').min=event.target.value;};
      byId('consultIssueEndMode').onchange=event=>{byId('consultIssueEndField').hidden=event.target.value!=='SPECIFIED_DATE';};
    }
    const canEscalate=salesConsultView&&(current()?.pendingAnalysis?.failedAttempts||0)>=3&&canTransferConsult(current());
    byId('consultDrawerFoot').innerHTML=(canEscalate?'<button type="button" data-consult-footer="transfer-after-analysis">转教务处理</button>':'')+
      (educatorMode?'<button type="button" data-consult-footer="manual-scheduling">人工排课</button>':'')+
      '<button type="button" class="primary" data-consult-footer="submit-reply">'+(requestFailed?'重试智能分析':salesAnalysis?'重新分析':'重新提交智能匹配')+'</button>';
    setConsultDrawerVisibility(true);
    window.analysisMotion.reveal(byId('consultDrawerBody'),'.smart-consult-edit, .smart-consult-detail');
    byId('consultIssueReply').focus({preventScroll:true});
  }

  function resumeConsultIssue(item){
    const pending=item.pendingAnalysis;
    consultAnalysisDraft=structuredClone(pending.draft);
    consultAnalysisSourceMode=pending.sourceMode;
    consultIssueAttachments=[...(pending.attachments||[])];
    if(pending.issue)showConsultIssue(pending.issue,pending.reply);
    else runConsultAnalysis(pending.reply);
  }

  function runConsultAnalysis(reply='',{openTeachers=false}={}) {
    const draft=consultAnalysisDraft;
    if (!draft) return;
    if(sharedConsultApprovalFlow&&consultAnalysisSourceMode==='create'&&!current()?.pendingAnalysis?.newItem){
      const item=newConsultRecord(draft);
      if(!item)return;
      item.pendingAnalysis={newItem:true,sourceMode:'create',draft,reply:'',attachments:[],failedAttempts:0};
      consults.unshift(item);
      if(!save()){
        consults.shift();
        toast('售前咨单未保存，请重试');
        return;
      }
      currentId=item.id;
      renderConsults();
    }
    const pendingAttachments=[...consultIssueAttachments];
    const isSupplement=Boolean(reply.trim()||pendingAttachments.length);
    if(isSupplement){
      const analysis=current()?.pendingAnalysis?.issue||(draft.consultAnalysisResult==='智能分析已通过'?'':draft.consultAnalysisResult)||'';
      (draft.supplements||=[]).push({time:currentTimestamp(),analysis,text:reply.trim(),attachments:[...consultIssueAttachments]});
    }
    consultIssueAttachments=[];
    drawerMode='analyzing';
    byId('consultDrawer').classList.remove('teacher-mode','preplan-mode','orders-mode');
    byId('consultDrawerTitle').textContent='售前咨单智能分析';
    const drawer=byId('consultDrawer');
    window.analysisMotion.startAnalysis(drawer,{
      header:drawer.firstElementChild,surface:[byId('consultDrawerBody'),byId('consultDrawerFoot')]});
    const token=Symbol('analysis');
    runConsultAnalysis.token=token;
    const finishAnalysis=async ()=>{
      if (runConsultAnalysis.token!==token || byId('consultDrawer').hidden) return;
      let issue,coverageStopped=false;
      const demoIssue=consultIssue(draft,reply);
      if(window.requestSchedulingAnalysis&&demoIssue){
        try{
          const payload=consultPickerPayload(draft);
          const result=await window.requestSchedulingAnalysis(payload.submission,{scene:'initial',supplements:payload.supplements});
          if(runConsultAnalysis.token!==token||drawer.hidden)return;
          issue=result.questions.join('\n');
          if(result.strategy&&isSalesConsult(draft)){
            window.analysisMotion.showDetection(drawer);
            const coverage=await confirmStudentSchedule(payload.submission,result.strategy,current()?.id,true);
            issue=coverage.issue;
            coverageStopped=Boolean(coverage.declined||coverage.blocked);
            result.strategy=coverage.strategy;
            if(runConsultAnalysis.token!==token||drawer.hidden)return;
          }
          draft.liveStrategy=issue?undefined:result.strategy;
          if(result.strategy)Object.assign(draft,window.orderAnalysisSummary.strategyDateRange(result.strategy));
        }catch(error){
          if(runConsultAnalysis.token!==token||drawer.hidden)return;
          if(isSupplement)draft.supplements.pop();
          consultIssueAttachments=pendingAttachments;
          window.analysisMotion.stop(drawer);
          showConsultIssue(error.message,reply,error.code==='ARK_REQUEST_FAILED');
          return;
        }
      }else{
        issue=demoIssue;
        window.startDemoSchedulingAnalysis(consultPickerPayload(draft).submission,{supplements:draft.supplements||[]})(
          issue?'NOT_PASS':'PASS',{analysis_status:issue?'NOT_PASS':'PASS',confirmation_message:issue||''});
      }
      window.analysisMotion.stop(drawer);
      draft.consultAnalysisResult=issue||'智能分析已通过';
      if (issue) {
        const item=current();
        if(item){
          const pending=item.pendingAnalysis||{newItem:false,sourceMode:consultAnalysisSourceMode};
          item.pendingAnalysis={...pending,draft,issue,reply:'',attachments:[],failedAttempts:(pending.failedAttempts||0)+(coverageStopped||issue===window.orderAnalysisSummary.demoAnalysisFailure||!item.pendingAnalysis?.issue?0:1)};
          item.supplements=draft.supplements||[];
          if(!coverageStopped&&salesConsultView&&item.pendingAnalysis.failedAttempts>=3&&canTransferConsult(item)){
            Object.assign(item,draft);
            delete item.matchingReview;
            transferToEducator(item,['智能分析累计三次未通过'],issue);
            return;
          }
          save();
          renderConsults();
        }
        showConsultIssue(issue);
        return;
      }
      let item;
      if (consultAnalysisSourceMode==='create'&&!current()?.pendingAnalysis?.newItem) {
        item=newConsultRecord(draft);
        if (!item) {openDrawer(null,'create');return;}
        consults.unshift(item);
      } else {
        item=current();
        if (!item) return;
        preserveCurrentPreplan(item);
        Object.assign(item,draft);
        delete item.matchingReview;
        item.status=educatorMode?'教务处理中':'处理中';
        item.handledAt=educatorMode?currentTimestamp():'';
        delete item.priorStatus;
        delete item.preview;
        delete item.planConfirmed;
        delete item.draftApprovalIds;
        delete item[pendingPreplanKey];
        delete item.confirmedPreplanId;
        item.completedAt='';
      }
      delete item.pendingAnalysis;
      save();renderConsults();
      clearWecomFormDraft();
      consultAnalysisDraft=null;
      if(openTeachers||consultAnalysisSourceMode==='create'){openConsultTeachers(item);return;}
      drawerMode='analysis-passed';
      drawer.classList.add('create-mode','issue-mode');
      byId('consultDrawerTitle').textContent='售前咨单智能分析';
      byId('consultDrawerBody').innerHTML=consultIssueMarkup(item,'','','已通过');
      byId('consultDrawerFoot').innerHTML=(educatorMode?'<button type="button" data-consult-footer="manual-scheduling">人工排课</button>':'')+
        '<button type="button" class="primary" id="consultAnalysisContinue">选择授课老师</button>';
      byId('consultAnalysisContinue').onclick=()=>{
        const reply=byId('consultIssueReply').value.trim();
        if(!reply&&!consultIssueAttachments.length){openConsultTeachers(item);return;}
        consultAnalysisDraft=structuredClone(item);
        consultAnalysisSourceMode='edit';
        runConsultAnalysis(reply);
      };
    };
    if(window.requestSchedulingAnalysis)finishAnalysis();
    else setTimeout(finishAnalysis,1500);
  }

  function clearWecomFormDraft(){
    if(!wecomMode||window.parent===window||!window.frameElement?.wecomConsultDraft)return;
    try{localStorage.removeItem('wecom-consult-draft:'+(pageParams.get('contact')||''));}catch{}
    delete window.frameElement.wecomConsultDraft;
  }

  function consultPickerPayload(item) {
    const history=consultRequirementParts(item);
    const levelsByGroup=new Map(consultCourseGroups(item.courses).map(group=>[consultCourseGroupKey(group),group.teacherLevels]));
    const transferReason=educatorMode&&item.transferredToEducator
      ? item.transferRequirement?.trim()||item.transferReason?.trim() : '';
    return {id:item.id,consultId:item.id,consultPreview:true,educatorConsultScheduling:educatorMode,salesAdvisorConsult:salesConsultView,consultName:planNameFor(item),
      consultStatus:consultDisplayStatus(item),consultCustomerNo:item.customerNo,consultCustomerName:item.customerName,consultAnalysisResult:item.consultAnalysisResult,
      ...(item.liveStrategy?{strategyAnalysis:{status:'SUCCESS',strategy:item.liveStrategy}}:{}),
      wecomMobile:wecomMode==='mobile',allowConsultTransfer:canTransferConsult(item),consultType:item.consultType||'1V1',consultClassType:item.classType,analysisFailures:item.teacherAnalysisFailures||0,course:courseLabel(item),matchingReview:item.matchingReview,supplements:history.supplements,
      approvalSource:educatorMode?'教务售前咨单':'顾问售前咨单',
      applicant:educatorMode?(handlerName(item)||educatorLoginName()):starterName(item),submission:{
      student:item.customerName||'咨询客户',customerNo:item.customerNo,start:item.start,endMode:consultEndMode(item),end:item.end||'',
      originalTimeRequirement:history.text,
      otherRequirement:item.otherRequirement||'',
      ...(transferReason?{transferReason}:{}),
      requirement:[history.text,...history.supplements.map(entry=>entry.text),item.otherRequirement,item.transferRequirement].filter(Boolean).join('\n'),
      requirementAttachments:item.attachments||[],preciseTime:item.timeRequirement==='precise'?item.preciseTime:null,
      teacherStyles:item.teacherStyles||[],teacherGender:item.teacherGender||'',progress:item.progress||'',courses:item.courses.map(course=>({coursesUid:course.coursesUid,campusCode:course.campusCode??course.campus_code,name:course.subject,item:consultCourseItem(course.system,course.item),system:course.system,board:course.board,grade:course.grade,module:course.module,hours:course.hours,mode:course.mode||'线下',campus:course.mode==='线上'?'':(course.campus||'雅仕校区'),studentLevel:course.studentLevel,studentResult:course.studentResult,teacherLevels:levelsByGroup.get(consultCourseGroupKey(course)),teacherDiscussed:course.teacherDiscussed,
        package:course.package,currentTeacher:course.currentTeacher||'',historicalTeacher:course.historicalTeacher||''}))}};
  }

  function consultPickerUrl(payload) {
    return 'educator/index.html?v=unified-teacher-picker#flow-order='+encodeURIComponent(JSON.stringify(payload));
  }

  function openConsultTeachers(item,{replaceAdvisorTeachers=false,processAssignedConsult=false,editPlan=false,manualDraft,manualReturn,openAnalysis=false}={}) {
    const selection=editPlan?displayedPreplan(item):replaceAdvisorTeachers&&salesConsultView?advisorPreplan(item):null;
    const staged=!editPlan&&pendingConsultPlan(item);
    const selectedPlan=manualDraft?{...item,...manualDraft}:staged?{...item,courses:staged.courses}:preplanData(item,selection);
    currentId=item.id;
    drawerMode='teachers';
    byId('consultDrawer').classList.remove('preplan-mode','create-mode','issue-mode');
    byId('consultDrawer').classList.add('teacher-mode');
    byId('consultDrawerTitle').textContent=manualDraft?'人工排课':editPlan?'修改方案':'选择授课老师';
    byId('consultViewTransfer').hidden=true;
    const frame=document.createElement('iframe');
    frame.className='smart-consult-teacher-frame';
    frame.id='consultTeacherFrame';
    frame.title=manualDraft?'售前咨单人工排课':editPlan?'修改方案':'选择授课老师';
    const payload=consultPickerPayload(selectedPlan);
    if(openAnalysis)payload.openConsultAnalysis=true;
    if(manualDraft){
      frame.manualConsultDraft=manualDraft;
      frame.manualConsultReturn=manualReturn;
      payload.openConsultManual=true;
    }else if(editPlan){
      const preview=selectedPlan.preview;
      frame.consultTeacherResume={teachers:selectedPlan.courses.map((_,index)=>preplanTeacher(selectedPlan,index)),pickerSnapshot:preview?.pickerSnapshot};
      frame.consultPlanEdit=preview;
      frame.consultPlanCourses=selectedPlan.courses;
      if(educatorMode&&location.protocol==='file:'){
        // Local-file iframes cannot read custom fields from their parent frame element.
        payload.consultPlanEdit=preview;
        payload.consultTeacherResume=frame.consultTeacherResume;
      }
      if(preview?.matchingReview)payload.matchingReview={...payload.matchingReview,...preview.matchingReview};
    }else if(staged){
      const {teachers,pickerSnapshot,courses,matchingReview}=staged;
      frame.consultTeacherResume={teachers,pickerSnapshot};
      frame.consultPlanCourses=courses;
      payload.processAssignedConsult=processAssignedConsult;
      if(matchingReview)payload.matchingReview={...payload.matchingReview,...matchingReview};
    }else if(processAssignedConsult){
      const previous=item.educatorRecommendation||item.advisorRecommendation||item.preview;
      const teachers=item.educatorRecommendation
        ? item.educatorRecommendation.teachers||[]
        : item.advisorRecommendation?.teachers||item.courses.map((_,index)=>preplanTeacher(item,index));
      frame.consultTeacherResume={teachers,pickerSnapshot:previous?.pickerSnapshot};
      payload.processAssignedConsult=true;
      if(previous?.matchingReview)payload.matchingReview={...payload.matchingReview,...previous.matchingReview};
    }else if(replaceAdvisorTeachers){
      const preview=selectedPlan.preview;
      if(selection?.version)frame.consultPlanCourses=selectedPlan.courses;
      frame.consultTeacherResume={
        teachers:selectedPlan.courses.map((_,index)=>preplanTeacher(selectedPlan,index)),
        pickerSnapshot:preview?.pickerSnapshot
      };
      if(preview?.matchingReview)payload.matchingReview={...payload.matchingReview,...preview.matchingReview};
    }
    frame.src=consultPickerUrl(payload);
    byId('consultDrawerBody').replaceChildren(frame);
    byId('consultDrawerFoot').innerHTML='';
    setConsultDrawerVisibility(true);
  }

  const slotHours=slot=>{
    const [from,to]=String(slot||'').split('-');
    const minutes=value=>{const [hour,minute]=String(value||'').split(':').map(Number);return hour*60+minute;};
    const length=minutes(to)-minutes(from);
    return Number.isFinite(length)&&length>0?length/60:2;
  };
  function preserveCurrentPreplan(item) {
    if (!hasPreplan(item)) return;
    item.preplanVersions ||= [];
    const fields = ['courses','start','end','endMode','requirement','attachments','supplements','teacherStyles','teacherGender','progress','otherRequirement','scheduleType','timeRequirement','preciseTime','preview','completedAt'];
    const version = {id:'plan-' + Date.now() + '-' + item.preplanVersions.length};
    fields.forEach(field => { version[field] = JSON.parse(JSON.stringify(item[field] ?? null)); });
    version.preview.generatedBy ||= preplanIssuer(item);
    item.preplanVersions.push(version);
  }
  const preplanTimeFormatter=new Intl.DateTimeFormat('sv-SE',{
    timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
  function preplanTime(value){
    if(!value)return '';
    const date=new Date(value);
    return Number.isNaN(date.getTime())?'':preplanTimeFormatter.format(date);
  }
  function preplanIssuer(item,version){
    const preview=version ? version.preview : item.preview;
    if (preview?.generatedBy) return preview.generatedBy;
    if (!item.transferredToEducator) return 'advisor';
    const completedAt=version ? version.completedAt : item.completedAt;
    if (completedAt && item.transferredAt && completedAt <= item.transferredAt) return 'advisor';
    if (!version && ['教务待分配','教务处理中'].includes(item.status)) return 'advisor';
    return version ? '' : 'educator';
  }
  function preplanChoice(item, id, version=null){
    const preview=version ? version.preview : item.preview;
    const issuer=preplanIssuer(item,version);
    const label=issuer==='advisor'?'顾问预排方案':issuer==='educator'?'教务预排方案':issuer==='homeroom'?'学管预排方案':'预排方案';
    return {id,label,version,issuer,generatedAt:preplanTime(preview?.generatedAt)};
  }
  function preplanChoices(item) {
    const history = (item.preplanVersions || []).map((version,index) => preplanChoice(item,version.id || 'plan-' + index,version));
    if (hasPreplan(item)) history.push(preplanChoice(item,'current'));
    const counts=new Map();
    const choices=history.map(option=>{
      const sequence=(counts.get(option.issuer)||0)+1;
      counts.set(option.issuer,sequence);
      return {...option,label:option.label+sequence};
    });
    if(!item.planConfirmed||!item.confirmedPreplanId)return choices;
    const confirmed=choices.find(option=>option.id===item.confirmedPreplanId);
    if(item.isRenewal)return confirmed?[{...confirmed,label:'续排方案'},...choices.filter(option=>option!==confirmed)]:choices;
    return confirmed?.issuer==='advisor'&&!item.transferredToEducator
      ? [{...confirmed,label:'售前咨单方案'},...choices.filter(option=>option!==confirmed)] : choices;
  }
  function displayedPreplan(item) {
    const options = preplanChoices(item);
    return options.find(option => option.id === (selectedPreplanId || item.confirmedPreplanId)) || options[0];
  }

  function advisorPreplan(item) {
    const options=preplanChoices(item).filter(option=>option.issuer==='advisor' && (!option.version || hasPreplan(option.version)));
    return options.find(option=>option.id===selectedPreplanId) || options[options.length-1];
  }

  function preplanData(item, option) {
    return option?.version ? {...item,...option.version,id:item.id,status:item.status,completedAt:item.completedAt} : item;
  }

  function confirmedPreplanData(item) {
    const option = item.confirmedPreplanId && preplanChoices(item).find(entry => entry.id === item.confirmedPreplanId);
    return preplanData(item,option);
  }

  function preplanTeacher(item,index) {
    const valid = name => name && !['--','无','未选择','未指定'].includes(name);
    const chosen = item.preview?.teachers?.[index];
    if (valid(chosen)) return chosen;
    return (item.preview?.lessons || []).find(lesson => Number(lesson.courseIndex)===index && valid(lesson.teacher))?.teacher || '';
  }

  function openPreplanAvailability(consult,courseIndex,trigger) {
    const staged=activePendingConsultPlan(consult);
    const item=staged?{...consult,courses:staged.courses,preview:staged}:preplanData(consult,displayedPreplan(consult));
    const teacher=preplanTeacher(item,courseIndex);
    if(!item.courses[courseIndex] || !teacher) return;
    const snapshot=item.preview?.pickerSnapshot?.availability?.['course-'+(courseIndex+1)];
    const weeks=snapshot?.teachers?.[teacher];
    const availability=weeks?{weeks,capturedAt:snapshot.capturedAtByTeacher?.[teacher]??snapshot.capturedAt}:undefined;
    const payload={...consultPickerPayload(item),matchingReview:item.preview?.matchingReview||item.matchingReview,
      consultTeacherDetail:{courseIndex,teacher,availability,generatedAt:item.preview?.generatedAt}};
    openConsultPickerDialog(payload,'可排时段','consult-preplan-teacher-close',trigger);
  }

  function openConsultPickerDialog(payload,title,closeMessage,trigger) {
    if(byId('consultPreplanTeacherDialog'))return;
    const dialog=document.createElement('dialog');
    dialog.id='consultPreplanTeacherDialog';
    dialog.className='smart-consult-plan-teacher-dialog';
    dialog.setAttribute('aria-label',title);
    const frame=document.createElement('iframe');
    frame.title=title;
    frame.src=consultPickerUrl(payload);
    dialog.append(frame);
    document.body.append(dialog);
    const onMessage=event=>{
      if(event.origin===pickerMessageOrigin && event.source===frame.contentWindow &&
        event.data?.type===closeMessage) dialog.close();
    };
    window.addEventListener('message',onMessage);
    dialog.addEventListener('close',()=>{
      window.removeEventListener('message',onMessage);
      dialog.remove();
      (trigger.isConnected?trigger:byId('consultClose')).focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
  }

  const canTransferConsult = item => item?.isRenewal
    ? item.allowRenewalTransfer && !item.transferredToEducator
    : salesEducatorRejected(item) ||
      (!educatorMode && item && !item.transferredToEducator && ['处理中','已完结'].includes(item.status));

  function openTransferModal(item,recommendation=null) {
    if (!canTransferConsult(item)) return;
    transferConsultId = item.id;
    transferConsultRecommendation = recommendation;
    showTransferModal();
  }

  function showTransferModal(){
    byId('consultTransferReasons').querySelectorAll('input').forEach(input=>{input.checked=false;});
    byId('consultTransferRemark').value = '';
    byId('consultTransferError').hidden = true;
    byId('consultTransferBackdrop').hidden = false;
    byId('consultTransferModal').hidden = false;
    byId('consultTransferReasons').querySelector('input').focus();
  }

  function closeTransferModal() {
    byId('consultTransferBackdrop').hidden = true;
    byId('consultTransferModal').hidden = true;
    transferConsultId = null;
    transferConsultRecommendation = null;
    if(renewalTransferOnly)notifyRenewalDetail({kind:'RENEWAL_DETAIL_CLOSE'});
    if(schedulingTransferOnly)notifyRenewalDetail({kind:'SCHEDULING_TRANSFER_CLOSE'});
  }

  function transferToEducator(item,reasons,remark,recommendation=null) {
    if (!canTransferConsult(item) || !reasons.length) return;
    if (hasPreplan(item) && !item.preview.generatedBy) item.preview.generatedBy='advisor';
    if (item.status === '已完结') item.priorStatus = '已完结';
    item.transferredToEducator = true;
    item.transferReasons = reasons;
    item.transferReason = reasons.join('、');
    item.transferRemark = remark;
    item.transferRequirement = [item.transferReason,remark].filter(Boolean).join('\n');
    item.transferredAt = currentTimestamp();
    if(recommendation?.pickerSnapshot)item.advisorRecommendation=recommendation;
    item.autoCloseEligible = true;
    if(item.completedAt){item.priorCompletedAt=item.completedAt;item.completedAt='';}
    item.status = '教务待分配';
    delete item.pendingAnalysis;
    delete item.pendingAdvisorPreplan;
    item.handlerName = '';
    item.handlerNo = '';
    item.handledAt = '';
    save();
    renderConsults();
    closeTransferModal();
    closeDrawer();
    toast('售前咨单已转交教务，等待分配处理');
  }

  function finishPlanConfirmation(accepted) {
    const pending=pendingPlanConfirmation;
    pendingPlanConfirmation=null;
    if(planConfirmDialog.open)planConfirmDialog.close();
    if(!accepted || !pending) return;
    const item=current();
    if(item?.id!==pending.consultId)return;
    if(item.isRenewal){
      if(pending.renewalAction==='close'&&item.canCloseRenewal)notifyRenewalDetail({kind:'RENEWAL_DETAIL_CLOSE_PLAN'});
      if(pending.renewalAction==='confirm'&&item.canConfirmRenewalPlan)notifyRenewalDetail({kind:'RENEWAL_DETAIL_CONFIRM',planId:pending.planId});
      return;
    }
    if(!canConfirmPendingPlan(item))return;
    const selection=preplanChoices(item).find(option=>option.id===pending.planId);
    if(!selection || preplanData(item,selection).preview!==pending.preview){
      toast('预排方案已更新，请重新选择并确认');
      return;
    }
    const previous={...item};
    const stamp=currentTimestamp();
    item.confirmedPreplanId=selection.id;
    item.planConfirmed=true;
    item.autoCloseEligible=false;
    item.status=item.transferredToEducator?'教务已完结':'已完结';
    item.completedAt=stamp;
    if(item.transferredToEducator)item.handledAt=stamp;
    if(!save()){
      consults[consults.indexOf(item)]=previous;
      toast('方案确认未保存，请重试');
      return;
    }
    renderConsults();
    openDrawer(item.id,'view',selection.id);
    byId('consultDrawerFoot').querySelector('[data-consult-footer="formal"]')?.focus();
    toast(educatorMode || salesConsultView ? '售前咨单已完结' : '方案已确认');
  }

  const canRejectEducatorRenewal=item=>Boolean(item?.isRenewal&&item.educatorRenewalView&&item.transferredToEducator&&item.canCloseRenewal);
  function rejectEducatorConsult() {
    const item=current();
    const reasonInput=byId('consultRejectReason');
    const reason=reasonInput.value.trim();
    if(!reason){
      byId('consultRejectError').hidden=false;
      reasonInput.focus();
      return;
    }
    const dialog=byId('consultRejectDialog');
    if(canRejectEducatorRenewal(item)&&dialog.dataset.consultId===String(item.id)){
      dialog.close();
      notifyRenewalDetail({kind:'RENEWAL_DETAIL_REJECT',reason});
      return;
    }
    if(!canRejectEducatorConsult(item) || dialog.dataset.consultId!==item?.id){
      dialog.close();
      toast('当前状态不可驳回');
      return;
    }
    const previous={...item};
    const stamp=currentTimestamp();
    Object.assign(item,{status:'教务已驳回',rejectReason:reason,completedAt:stamp,handledAt:stamp,autoCloseEligible:false});
    delete item.pendingAnalysis;
    delete item.pendingAdvisorPreplan;
    delete item.pendingEducatorPreplan;
    if(!save()){
      consults[consults.indexOf(item)]=previous;
      toast('咨单未驳回，请重试');
      return;
    }
    selectedConsultIds.delete(item.id);
    dialog.close();
    renderConsults();
    openDrawer(item.id,'view',selectedPreplanId);
    toast('售前咨单已驳回');
  }

  function finishSalesConsult(item) {
    if(!canCloseSalesConsult(item))return;
    const previous={...item};
    const stamp=currentTimestamp();
    Object.assign(item,{status:'已关闭',completedAt:stamp,closedAt:stamp,planConfirmed:false,autoCloseEligible:false});
    if(salesEducatorRejected(previous))item.transferredToEducator=false;
    delete item.pendingAnalysis;
    delete item.pendingAdvisorPreplan;
    if(!save()){
      consults[consults.indexOf(item)]=previous;
      toast('咨单未关闭，请重试');
      return;
    }
    renderConsults();
    openDrawer(item.id,'view');
    toast('咨单已关闭');
  }

  const weekdayOf = date => {
    const parsed = new Date((date || '') + 'T00:00:00');
    return Number.isNaN(parsed.getTime()) ? '--' : scheduleWeekdays[parsed.getDay()];
  };

  function consultCourseName({item,subject,board,mode}) {
    return [item,subject,board,mode].filter(value=>value&&value!=='/'&&value!=='--').join('-');
  }

  function canExportConsultPreplan(item) {
    return !!((completeStatus(item?.status) || canConfirmPendingPlan(item)) && hasPreplan(item));
  }

  const formatPreplanTotals=({hours,count})=>`${Number(hours.toFixed(2))}课时/${count}节`;
  function consultPlanSummary(lessons,courseTotals) {
    const totals=[...courseTotals.values()].reduce((sum,course)=>({hours:sum.hours+course.hours,count:sum.count+course.count}),{hours:0,count:0});
    return '<dl class="smart-consult-plan-summary"><div><dt>开课日期</dt><dd>'+display(lessons[0]?.date)+'</dd></div>'+
      '<div><dt>结课日期</dt><dd>'+display(lessons.at(-1)?.date)+'</dd></div>'+
      '<div><dt>总课时/总课节</dt><dd>'+formatPreplanTotals(totals)+'</dd></div></dl>';
  }
  function consultPlanMetadata(item,courseTotals,selection) {
    const courseRows=(item.courses||[]).map((course,index)=>{
      const teacher=preplanTeacher(item,index);
      const teacherName=teacher.replace(/\s*[（(][^()（）]*[）)]\s*$/,'');
      const availability=teacher?' <button type="button" class="smart-consult-plan-teacher" data-consult-plan-teacher="'+index+'" aria-haspopup="dialog" aria-label="查看'+display(teacherName)+'的可排时段">可排时段</button>':'';
      const teacherLink=teacher?'<span class="smart-consult-plan-teacher-name">'+display(teacherName)+availability+'</span>':'<span>--</span>';
      const courseName=consultCourseName(course);
      return '<li><span class="smart-consult-plan-course-name" title="'+safe(courseName)+'">'+display(courseName)+'</span><strong>'+
        formatPreplanTotals(courseTotals.get(index)||{hours:0,count:0})+'</strong>'+teacherLink+'</li>';
    }).join('');
    const handler=item.preview?.generatedByName||(selection.issuer==='educator'?item.handlerName:starterName(item));
    return '<dl class="smart-consult-plan-metadata">'+(item.associationView?'':'<div><dt>处理人</dt><dd>'+display(handler)+'</dd></div>')+
      '<div><dt>方案生成时间</dt><dd>'+display(selection.generatedAt)+'</dd></div></dl>'+
      (courseRows?'<ul class="smart-consult-plan-course-totals" aria-label="各课程课时、课节和授课老师">'+courseRows+'</ul>':'');
  }

  function consultPreplanTable(rows='',approval='') {
    const headers=['上课时间','星期','课程','授课老师','授课模式','授课校区','课节时长','备注'];
    const body=approval?'<tr><td class="smart-consult-preplan-approval-cell" colspan="'+headers.length+'">'+approval+'</td></tr>':rows;
    return '<div class="smart-consult-preplan-table-wrap"><table class="smart-consult-preplan-table"><thead><tr>'+
      headers.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
  }

  function pendingConsultApprovalRecords(plan) {
    const ids=plan.approvalIds;
    return readConsultApprovals().filter(record=>ids.includes(record.id));
  }

  const pendingConsultPlanId='pending-preplan';
  function pendingConsultPlan(consult) {
    if(!sharedConsultApprovalFlow||!consult?.[pendingPreplanKey])return null;
    const actionable=educatorMode
      ? !consult.isRenewal&&consult.transferredToEducator&&(consult.status==='教务处理中'||hasPendingEducatorPreplan(consult))
      : salesAdvisorProcessing(consult);
    return actionable?consult[pendingPreplanKey]:null;
  }

  function activePendingConsultPlan(consult) {
    return (!selectedPreplanId||selectedPreplanId===pendingConsultPlanId)?pendingConsultPlan(consult):null;
  }

  function pendingConsultApprovalMarkup(plan) {
    const records=pendingConsultApprovalRecords(plan);
    const status=plans.approvalResult(records);
    const rejected=status==='审批驳回';
    const passed=status==='审批通过'&&records.length===plan.approvalIds.length;
    const message=rejected?'教学审批驳回，请选择其他老师生成预排方案':passed?'教学审批已通过，当前暂无可排课节':'教学审批中，审批通过可查看预排方案';
    const action=rejected
      ? '<button type="button" data-consult-approval-results aria-haspopup="dialog">查看审批结果</button><button type="button" data-consult-change-approval-teacher>更换老师</button>'
      : passed?'':'<button type="button" data-consult-refresh-approval>更新审批状态</button>';
    return '<div class="smart-consult-preplan-approval'+(rejected?' is-rejected':'')+'"><span role="status">'+message+'</span>'+action+'</div>';
  }

  function consultPreplanMarkup(consult, selection) {
    const pending=pendingConsultPlan(consult);
    const staged=activePendingConsultPlan(consult);
    if (!selection&&!staged) return '<h4>预排方案</h4>'+consultPreplanTable();
    const options = preplanChoices(consult);
    const issuer=educatorMode?'educator':'advisor';
    const pendingOption={id:pendingConsultPlanId,issuer,label:(educatorMode?'教务预排方案':'顾问预排方案')+
      (options.filter(option=>option.issuer===issuer).length+1)};
    if(pending)options.push(pendingOption);
    if(staged)selection=pendingOption;
    const item=staged?{...consult,courses:staged.courses,preview:staged}:preplanData(consult,selection);
    const picker = '<div class="smart-consult-preplan-options" role="group" aria-label="切换预排方案">' +
      options.map(option => '<button type="button" data-consult-preplan="'+safe(option.id)+'" aria-pressed="'+(option.id===selection.id)+'">'+
        safe(option.label)+'</button>').join('') + '</div>';
    const lessons=[...(item.preview?.lessons||[])].sort((a,b)=>(a.date+' '+a.slot).localeCompare(b.date+' '+b.slot));
    const courseTotals=new Map();
    const rows=lessons.map(lesson=>{
      const index=Number(lesson.courseIndex);
      const course=item.courses[index]||{};
      const total=Number(course.hours)||2;
      const courseTotal=courseTotals.get(index)||{hours:0,count:0};
      const duration=Number(lesson.durationHours)||Math.min(slotHours(lesson.slot),Math.max(0.25,total-courseTotal.hours));
      courseTotals.set(index,{hours:courseTotal.hours+duration,count:courseTotal.count+1});
      if(staged)return '';
      const start=(lesson.slot||'08:20-10:20').split('-')[0];
      const startMinutes=Number(start.slice(0,2))*60+Number(start.slice(3,5));
      const endMinutes=startMinutes+Math.round(duration*60);
      const end=String(Math.floor(endMinutes/60)).padStart(2,'0')+':'+String(endMinutes%60).padStart(2,'0');
      const courseName=[course.system,consultCourseName(course)].filter(Boolean).join('-');
      const remark=lesson.remark||lesson.note||lesson.remarks;
      return '<tr data-course-index="'+index+'" data-duration-hours="'+safe(duration)+'"><td>'+safe(lesson.date)+' <span class="smart-consult-lesson-time">'+safe(start+'—'+end)+'</span></td><td>'+display(weekdayOf(lesson.date))+'</td><td>'+display(courseName)+'</td><td>'+display(String(lesson.teacher||'').replace(/\s*[（(][^()（）]*[）)]\s*$/,''))+'</td><td>'+display(course.mode)+'</td><td>'+display(course.mode==='线上'?'--':course.campus)+'</td><td>'+safe(duration)+'</td><td><span class="smart-consult-lesson-remark" title="'+safe(remark||'')+'">'+display(remark)+'</span></td></tr>';
    }).join('');
    const exportAction = staged?'<div class="smart-consult-preplan-actions"><button type="button" disabled>导出预排方案</button></div>' : canExportConsultPreplan(item)
      ? '<div class="smart-consult-preplan-actions"><button type="button" data-consult-export>导出预排方案</button></div>'
      : '';
    return '<div class="smart-consult-preplan"><div class="smart-consult-preplan-heading">'+picker+exportAction+'</div>'+
      '<div class="smart-consult-preplan-content">'+consultPlanSummary(lessons,courseTotals)+
      consultPreplanTable(rows,staged?pendingConsultApprovalMarkup(staged):'')+
      consultPlanMetadata(item,courseTotals,selection)+'</div></div>';
  }

  function openConsultExportModal() {
    const consult=current();
    if(drawerMode!=='view'||!consult)return;
    const item=preplanData(consult,displayedPreplan(consult));
    if(!canExportConsultPreplan(item))return;
    const courses=item.courses||[];
    const scheduledCourses=new Set(item.preview.lessons.map(lesson=>Number(lesson.courseIndex)));
    byId('consultExportCourses').innerHTML=courses.map((course,index)=>scheduledCourses.has(index)
      ? '<label class="smart-consult-export-course"><input type="checkbox" data-consult-export-course="'+index+'" checked><span>'+safe(consultCourseName(course)||course.subject||'课程 '+(index+1))+'</span></label>'
      : ''
    ).join('');
    byId('consultExportAll').checked=true;
    byId('consultExportAll').indeterminate=false;
    byId('consultExportBackdrop').hidden=false;
    byId('consultExportModal').hidden=false;
    byId('consultExportAll').focus();
  }

  function closeConsultExportModal() {
    byId('consultExportBackdrop').hidden=true;
    byId('consultExportModal').hidden=true;
  }

  function exportConsultPreplan(selectedCourses) {
    const table=byId('consultDrawerBody').querySelector('.smart-consult-preplan-table');
    if(!table)return false;
    const consult=current();
    if(!consult)return false;
    const selection=displayedPreplan(consult);
    const item=preplanData(consult,selection);
    const courses=(item.courses||[]).map(course=>({name:consultCourseName(course),hours:course.hours}));
    try {
      const exported=window.ConsultPreplanPdf.export({
        table,selectedCourses,courses,
        filename:(selection?.label||'预排方案')+'_'+currentId+'.pdf',
        generatedAt:selection?.generatedAt
      });
      if(!exported)toast('所选课程暂无可导出的课节');
      return exported;
    } catch(error) {
      console.error('导出排课方案失败',error);
      toast('PDF生成失败，请重试');
      return false;
    }
  }
  function openConsultPreplan(item, selection = null) {
    if(!item?.preview && !item?.preplanVersions?.length) return;
    openDrawer(item.id,'view',selection);
  }

  function processConsult(item) {
    if(item.pendingAnalysis&&Boolean(item.transferredToEducator)===educatorMode){
      currentId=item.id;
      resumeConsultIssue(item);
    }else if(canConfirmPendingPlan(item)){
      openConsultPreplan(item,'current');
    }else if(educatorMode){
      if(item.assignedAt||consultTransferFields(item).length)openConsultTeachers(item,{processAssignedConsult:true});
      else openDrawer(item.id,'match');
    }else{
      openConsultTeachers(item);
    }
  }

  function openDrawer(id,mode,selection=null) {
    currentId = id;
    selectedPreplanId = selection;
    if(mode==='view' && selection===null){
      if(pendingConsultPlan(current()))selectedPreplanId=pendingConsultPlanId;
      else if(canLaunchAdvisorPreplan(current()))selectedPreplanId=advisorPreplan(current()).id;
      else if(sharedConsultApprovalFlow&&hasPendingEducatorPreplan(current()))selectedPreplanId='current';
    }
    drawerMode = mode;
    if(educatorMode&&mode==='match'&&!['教务处理中','教务已完结','教务已驳回'].includes(current()?.status)){toast('当前状态仅支持查看');return;}
    if(mode==='reconsult'&&!canReconsult(current())){toast('当前状态仅支持查看');return;}
    byId('consultDrawer').classList.remove('teacher-mode','preplan-mode','issue-mode');
    linkedOrderId = null;
    const creating = mode === 'create' || mode === 'reconsult' || mode === 'match';
    const item = current();
    if (!creating && !item) return;
    const titles = {view:'查看售前咨单',edit:'修改售前咨单',create:'新增售前咨单',reconsult:'重新匹配',match:canReconsult(item)?'重新匹配':'处理售前咨单',orders:'关联排课单'};
    byId('consultDrawer').classList.toggle('create-mode',creating);
    byId('consultDrawer').classList.toggle('detail-mode',mode==='view');
    byId('consultDrawer').classList.toggle('orders-mode',mode==='orders');
    byId('consultViewTransfer').hidden = !(mode==='view' && !salesConsultView && canTransferConsult(item) && canChangePendingTeachers(item));
    byId('consultDrawerTitle').innerHTML = creating ? '<span class="smart-consult-create-spark">✦</span><span>' + safe(titles[mode]) + '</span>' + (mode === 'create' ? '' : '<span class="smart-consult-create-ai">AI 智能辅助</span>') :
      mode==='view' ? (item.isRenewal?'<span>查看续排方案</span>':'<span>查看售前咨单</span>') : safe(titles[mode]);
    byId('consultDrawerBody').innerHTML = creating || mode === 'edit' ? formMarkup(item,creating) :
      mode === 'orders' ? linkedMarkup(item) : '';
    if (mode === 'create') {
      syncAddConsultGroup();
      updateTotal();
    }
    if (mode === 'view') byId('consultDrawerBody').innerHTML = detailMarkup(item);
    byId('consultDrawerFoot').innerHTML = creating || mode === 'edit' ?
      '<button type="submit" form="consultForm" class="primary">' + (mode === 'create' ? '发起售前咨单' : creating ? '提交咨单' : '保存') + '</button>' :
      mode==='view' ? consultViewFooter(item) : '';
    setConsultDrawerVisibility(true);
    byId('consultClose').focus();
  }

  function consultViewFooter(item){
    if(item.isRenewal){
      if(item.educatorRenewalView&&item.transferredToEducator){
        const reject='<button type="button" data-consult-footer="reject" class="consult-danger">驳回</button>';
        if(item.status==='教务待分配')return reject+'<button type="button" data-consult-footer="assign-renewal" class="primary">分配</button>';
        if(item.status!=='教务处理中')return '';
        const action=item.canConfirmRenewalPlan
          ?'<button type="button" data-consult-footer="confirm-renewal" class="primary">确认方案</button>'
          :item.canCloseRenewal?reject:'';
        const operationLabel=item.canConfirmRenewalPlan?'修改方案':'去处理';
        return action+(item.canOperateRenewal?'<button type="button" data-consult-footer="renewal-operation">'+operationLabel+'</button>':'');
      }
      const operation=item.canOperateRenewal&&!item.planConfirmed&&!item.canLaunchRenewalFormal?'<button type="button" data-consult-footer="renewal-operation" class="primary">'+
        (item.formalGenerated||hasPreplan(item)?'修改方案':'去处理')+'</button>':'';
      const formal=item.canLaunchRenewalFormal&&preplanChoices(item).length
        ?'<button type="button" data-consult-footer="renewal-formal" class="primary">'+
          (item.transferredToEducator?'发起正式排课':'生成正式排课')+'</button>':'';
      const close=item.canCloseRenewal?'<button type="button" data-consult-footer="close-renewal" class="consult-danger">关闭续排</button>':'';
      const confirm=item.canConfirmRenewalPlan?'<button type="button" data-consult-footer="confirm-renewal" class="primary">'+
        (item.transferredToEducator?'确认完结':'确认方案')+'</button>':'';
      return close+operation+confirm+formal;
    }
    const confirmButton='<button type="button" data-consult-footer="confirm-plan" class="primary">'+
      (salesConsultView?'确认完结':'确认方案')+'</button>';
    const formalButton='<button type="button" data-consult-footer="formal" class="primary">发起正式排课</button>';
    if(salesConsultView){
      if(completeStatus(item.status))return canStartFormal(item)?formalButton:'';
      if(canCloseSalesConsult(item))return '<button type="button" data-consult-footer="close-consult" class="consult-danger">关闭咨单</button>'+
        '<button type="button" data-consult-footer="choose-plan" class="primary">去处理</button>';
      if(canLaunchAdvisorPreplan(item))return '<button type="button" data-consult-footer="transfer" class="transfer-button">转教务处理</button>'+
        '<button type="button" data-consult-footer="replace-teachers" class="primary">更换老师</button>'+confirmButton;
      if(canConfirmPendingPlan(item))return confirmButton;
      return '';
    }
    if(educatorMode){
      if(hasPendingEducatorPreplan(item))return confirmButton+
        '<button type="button" data-consult-footer="edit-educator-plan">修改方案</button>';
      if(!canRejectEducatorConsult(item))return '';
      const rejectButton='<button type="button" data-consult-footer="reject" class="consult-danger consult-reject-left">驳回</button>';
      return rejectButton+(item.status==='教务待分配'
        ? '<button type="button" data-consult-footer="assign" class="primary">分配</button>'
        : '<button type="button" data-consult-footer="manual-educator-consult">人工排课</button>'+
          '<button type="button" data-consult-footer="smart-educator-consult" class="primary">智能排课</button>');
    }
    if(item.pendingAnalysis&&Boolean(item.transferredToEducator)===educatorMode)
      return '<button type="button" data-consult-footer="resume-issue" class="primary">去处理</button>';
    if(canConfirmPendingPlan(item))return (canChangePendingTeachers(item)
      ? '<button type="button" data-consult-footer="replace-teachers">'+(educatorMode?'修改方案':'更换老师')+'</button>' : '')+confirmButton;
    if(item.status==='处理中')return '<button type="button" data-consult-footer="choose-plan" class="primary">去处理</button>';
    if(canStartFormal(item))return formalButton;
    return '';
  }

  function notifyEducatorDrawer(open){
    if(educatorMode&&window.parent!==window)
      window.parent.postMessage({kind:'SCHEDULING_DRAWER',open},location.protocol==='file:'?'*':location.origin);
  }

  function setConsultDrawerVisibility(open) {
    const drawer = byId('consultDrawer');
    const changed = drawer.hidden === open;
    byId('consultBackdrop').hidden = !open;
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if(changed)notifyEducatorDrawer(open);
  }

  function closeDrawer() {
    runConsultAnalysis.token=null;
    window.analysisMotion.stop(byId('consultDrawer'),false);
    consultAnalysisDraft=null;
    consultIssueAttachments=[];
    byId('consultDrawer').classList.remove('teacher-mode','preplan-mode','create-mode','detail-mode','orders-mode','issue-mode');
    closeCourseModal();
    closeConsultExportModal();
    setConsultDrawerVisibility(false);
    currentId = null;
  }

  function closeEntryDrawer(){
    closeDrawer();
    if(renewalDetail&&window.parent!==window)notifyRenewalDetail({kind:'RENEWAL_DETAIL_CLOSE'});
    if(wecomMode&&window.parent!==window)window.parent.postMessage({kind:'WECOM_CONSULT_CLOSE'},location.origin);
  }

  function readGroupLevels(group) {
    const controls = group.querySelector('[data-group-levels]');
    return controls ? window.teacherLevelPicker.read(controls)
      : formGroups.find(entry => entry.id === group.dataset.groupId).teacherLevels;
  }
  function readCourses() {
    return [...byId('consultCourseGroups').querySelectorAll('tr[data-course-index]')].map(row => {
      const base = formCourses[Number(row.dataset.courseIndex)];
      const value = key => row.querySelector('[data-course-field="' + key + '"]')?.value.trim() ?? base[key] ?? '';
      const group = row.closest('[data-group-id]');
      const {division,system,item}=formGroups.find(entry=>entry.id===group.dataset.groupId);
      const progress = studentProgressColumn({system,item});
      return {...base,groupId:group.dataset.groupId,division,
        system,item,teacherLevels:readGroupLevels(group),[progress.key]:value(progress.key),
        campus:base.mode === '线上' ? '' : value('campus'),hours:Number(value('hours'))};
    });
  }
  function readGroups() {
    return [...byId('consultCourseGroups').querySelectorAll('[data-group-id]')].map(group => ({
      ...formGroups.find(entry=>entry.id===group.dataset.groupId),teacherLevels:readGroupLevels(group)
    }));
  }
  function syncFormState() {
    formCourses = readCourses();
    formGroups = readGroups();
  }
  function updateTotal() {
    const inputs = byId('consultCourseGroups')?.querySelectorAll('[data-course-field="hours"]') || [];
    const total = byId('consultTotalHours');
    if (total) total.value = String([...inputs].reduce((sum,input) => sum + (Number(input.value) || 0),0));
  }
  const catalogKey = course => [course.subject,course.board,course.grade,course.mode].join('|');

  function closeCourseModal() {
    byId('consultCourseBackdrop').hidden = true;
    byId('consultCourseModal').hidden = true;
  }
  function openCourseModal(groupId) {
    syncFormState();
    const group = formGroups.find(entry => entry.id === groupId);
    if (!group?.division || !group?.system || !group?.item) { toast('请先选择课程包'); return; }
    activeGroupId = groupId;
    modalCatalog = catalogFor(usesCurrentResult(group)?'高端竞赛':group.item);
    modalSelected = new Map();
    modalPage = 1;
    modalFilters = {subject:'',board:'',grade:'',mode:''};
    const keys = [
      ['consultCourseSubjectFilter','subject'],['consultCourseBoardFilter','board'],
      ['consultCourseGradeFilter','grade'],['consultCourseModeFilter','mode']
    ];
    keys.forEach(([id,key]) => {
      byId(id).innerHTML = options(['',...new Set(modalCatalog.map(course => course[key]))],'');
      byId(id).options[0].textContent = '请选择' + ({subject:'科目',board:'考试局',grade:'年级',mode:'授课模式'}[key]);
      byId(id).value = '';
    });
    renderCourseCatalog();
    byId('consultCourseBackdrop').hidden = false;
    byId('consultCourseModal').hidden = false;
    byId('consultCourseClose').focus();
  }
  function filteredCatalog() {
    return modalCatalog.filter(course => Object.entries(modalFilters).every(([key,value]) => !value || course[key] === value));
  }
  function renderCourseCatalog() {
    const filtered = filteredCatalog();
    const pageCount = Math.max(1,Math.ceil(filtered.length / 10));
    modalPage = Math.min(Math.max(1,modalPage),pageCount);
    const pageRows = filtered.slice((modalPage - 1) * 10,modalPage * 10);
    const alreadyAdded = new Set(formCourses.filter(course => course.groupId === activeGroupId).map(catalogKey));
    const listScroll = byId('consultCourseResults').closest('.smart-consult-course-list-scroll');
    const previousScroll = listScroll.scrollTop;
    byId('consultCourseResults').innerHTML = pageRows.length ? pageRows.map(course => {
      const key = catalogKey(course);
      const checked = modalSelected.has(key);
      const disabled = alreadyAdded.has(key);
      return '<tr><td><input type="checkbox" data-catalog-key="' + safe(key) + '"' + (checked ? ' checked' : '') +
        (disabled ? ' disabled' : '') + ' aria-label="选择' + safe(course.subject) + '课程"></td>' +
        '<td>' + safe(course.subject) + '</td><td>' + safe(course.board) + '</td><td>' + safe(course.grade) +
        '</td><td>' + safe(course.mode) + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="smart-consult-form-empty">暂无符合条件的课程</td></tr>';
    listScroll.scrollTop = previousScroll;
    byId('consultCourseSelectPage').checked = pageRows.length > 0 && pageRows.every(course => alreadyAdded.has(catalogKey(course)) || modalSelected.has(catalogKey(course)));
    byId('consultCourseSelectPage').disabled = pageRows.every(course => alreadyAdded.has(catalogKey(course)));
    byId('consultCoursePages').innerHTML = Array.from({length:pageCount},(_,index) =>
      '<button type="button" data-course-page="' + (index + 1) + '"' + (modalPage === index + 1 ? ' class="active"' : '') + '>' + (index + 1) + '</button>').join('');
    byId('consultCoursePrev').disabled = modalPage === 1;
    byId('consultCourseNext').disabled = modalPage === pageCount;
    byId('consultCourseCount').textContent = '共 ' + filtered.length + ' 条';
    byId('consultCourseSelectedCount').textContent = modalSelected.size;
    byId('consultCourseSelected').innerHTML = modalSelected.size ?
      [...modalSelected.values()].map(course => '<tr><td>' + safe(course.subject) + '</td><td>' + safe(course.board) +
        '</td><td>' + safe(course.grade) + '</td><td>' + safe(course.mode) + '</td><td><button type="button" data-selected-remove="' +
        safe(catalogKey(course)) + '">移除</button></td></tr>').join('') :
      '<tr><td colspan="5" class="smart-consult-form-empty">尚未选择课程</td></tr>';
  }
  function confirmCourses() {
    if (!modalSelected.size) { toast('请至少选择一门课程'); return; }
    syncFormState();
    const group = formGroups.find(entry => entry.id === activeGroupId);
    if (!group) { closeCourseModal(); return; }
    for (const course of modalSelected.values()) {
      formCourses.push({...defaultCourse(course.subject,defaultNewCourseHours,course.mode),...course,
        groupId:group.id,division:group.division,system:group.system,item:group.item,
        board:course.board,grade:course.grade,module:'/',historicalTeacher:'无',
        campus:course.mode === '线上' ? '' : '舜元中心',
        studentLevel:usesCurrentResult(group)?'':'先修/同步-B及以上',studentResult:'',
        currentTeacher:'',teacherDiscussed:''});
    }
    renderFormCourses();
    closeCourseModal();
  }
  function showCustomerSuggestions(query) {
    const list = byId('consultCustomerSuggestions');
    if (!customerSearchMode) { list.hidden = true; return; }
    const matches = query ? customerCatalog().filter(item => item.name.includes(query) || item.no.toLowerCase().includes(query.toLowerCase())).slice(0,6) : [];
    list.innerHTML = matches.map((item,index) => '<button type="button" role="option" aria-selected="false" data-customer-index="' + index + '"><span class="smart-consult-customer-radio" aria-hidden="true"></span>' + safe(item.name + '（' + item.no + '）') + '</button>').join('') || (query ? '<div class="smart-consult-customer-no-match">未找到已入库客户</div>' : '');
    list.hidden = !query;
    list._matches = matches;
  }

  function showInitiatorSuggestions(query) {
    const list = byId('consultInitiatorSuggestions');
    if (!list) return;
    const keyword = query.trim().toLowerCase();
    const role = byId('consultInitiatorRole')?.value;
    const matches = keyword ? initiatorStaff.filter(staff => staff.active && staff.role === role && (staff.name + ' ' + staff.no).toLowerCase().includes(keyword)).slice(0,8) : [];
    list.innerHTML = matches.map((staff,index) => '<button type="button" role="option" aria-selected="false" data-initiator-index="' + index + '">' + safe(staff.name + '（' + staff.no + '） · ' + staff.role) + '</button>').join('') || (keyword ? '<div class="smart-consult-customer-no-match">' + (role ? '未找到该角色的在职员工' : '请先选择创建人角色') + '</div>' : '');
    list._matches = matches;
    list.hidden = !keyword;
  }

  function chooseFormalOption(title,buttonLabel,options,onConfirm){
    const dialog=document.createElement('dialog');
    dialog.className='smart-consult-urgent-dialog';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML='<form><h2>'+safe(title)+'</h2><div class="smart-consult-formal-options">'+options.map((option,index)=>
      '<label class="smart-consult-associate-option"><input type="radio" name="choice" value="'+index+'" required><span>'+safe(option.label)+'</span></label>'
    ).join('')+'</div><footer><button type="button" class="btn plain" data-formal-choice-cancel>取消</button><button type="submit" class="btn primary">'+safe(buttonLabel)+'</button></footer></form>';
    document.body.append(dialog);
    dialog.querySelector('[data-formal-choice-cancel]').onclick=()=>dialog.close();
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const option=options[Number(event.currentTarget.elements.choice.value)];
      dialog.close();
      onConfirm(option);
    };
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
    dialog.showModal();
  }

  function startFormal(id) {
    const consult = consults.find(row => row.id === id);
    if (!consult) return;
    if (!canStartFormal(consult)) { toast('当前状态不可发起正式排课'); return; }
    const options=preplanChoices(consult).filter(option=>!option.version||hasPreplan(option.version));
    const choosePack=option=>{
      const item=option?preplanData(consult,option):confirmedPreplanData(consult);
      if(item.consultType!=='自组班'){openFormalFromConsult(consult,item,option);return;}
      const packs=consultCourseGroups(item.courses).map(group=>({...group,label:planPackageHeading(group,consultPackageType(item))}));
      if(packs.length>1)chooseFormalOption('请选择需要自组班课程','确认新增自组班',packs,pack=>openFormalFromConsult(consult,item,option,pack));
      else openFormalFromConsult(consult,item,option,packs[0]);
    };
    const confirmed=options.find(option=>option.id===consult.confirmedPreplanId);
    if(confirmed)choosePack(confirmed);
    else if(salesConsultView&&options.length>1)chooseFormalOption('请选择需要发起正式排课的方案','确认发起排课',options,choosePack);
    else choosePack(options[0]);
  }

  function openFormalFromConsult(consult,item,option,pack){
    const id=consult.id;
    if (!item.customerName) { toast('请先补充客户姓名'); openDrawer(id,'edit'); return; }
    pendingConsultId = id;
    pendingConsultPreplanId = option?.id || null;
    const history=consultRequirementParts(item);
    history.supplements.push(...(item.matchingReview?.supplementHistory??item.preview?.matchingReview?.supplementHistory??[]));
    history.supplements=history.supplements.map((entry,index)=>({
      ...(typeof entry==='string'?{text:entry}:entry),round:index+1
    }));
    const courses=(item.courses||[]).map((course,index)=>{
      const plannedTeacher=option&&preplanTeacher(item,index);
      const classType=['试听','诊断'].includes(item.consultType)?item.consultType:null;
      return {...course,...(plannedTeacher?{currentTeacher:plannedTeacher}:{}),...(classType?{classType}:{})};
    });
    closeDrawer();
    if(pack){
      showSection('classes');
      const indices=new Set(pack.courses.map(course=>item.courses.indexOf(course)));
      window.openSelfClassFromConsult({...item,...pack,courses:courses.filter((_,index)=>indices.has(index))},history);
      return;
    }
    showSection('schedule');
    openCreateOrder();
    if (item.customerNo) {
      if (!window.createOrderDetails?.selectExistingStudent(item.customerName,item.customerNo))
        toast('请先从搜索结果中确认已入库学生');
    } else {
      const studentSearch = byId('createStudentSearch');
      studentSearch.value = item.customerName;
      studentSearch.dispatchEvent(new Event('input'));
      toast('请先选择已入库学生，再选择其已购课时包');
    }
    byId('createStartDate').value = item.start || '';
    byId('createEndMode').value = consultEndMode(item);
    byId('createEndMode').dispatchEvent(new Event('change'));
    byId('createEndDate').value = item.end || '';
    window.createOrderPackages.setConsultIntent(courses);
    const formalForm = byId('createOrderForm');
    formalForm.querySelector('.create-type-row select').value = item.scheduleType || '此科目新排';
    const timeMode = formalForm.querySelector('input[name="timeRequirement"][value="' + (item.timeRequirement === 'precise' ? 'precise' : 'vague') + '"]');
    timeMode.checked = true;
    timeMode.dispatchEvent(new Event('change'));
    formalForm.querySelectorAll('input[name="createPreciseWeekday"],input[name="createPreciseSlot"]').forEach(input => {
      input.checked = input.name === 'createPreciseWeekday' ? (item.preciseTime?.weekdays || []).includes(Number(input.value)) : (item.preciseTime?.slots || []).includes(input.value);
    });
    byId('createCustomTimeRows').replaceChildren();
    (item.preciseTime?.custom || []).forEach(([start,end]) => {
      byId('createAddCustomTime').click();
      const inputs = byId('createCustomTimeRows').lastElementChild.querySelectorAll('input');
      inputs[0].value = start; inputs[1].value = end;
    });
    formalForm.querySelectorAll('#createTeacherStyles input').forEach(input => { input.checked = (item.teacherStyles || []).includes(input.value); });
    formalForm.querySelectorAll('input[name="createTeacherGender"]').forEach(input => { input.checked = item.teacherGender === input.value; });
    byId('createProgress').value = item.progress || '';
    byId('createProgress').dispatchEvent(new Event('input'));
    setFormalConsultRequirements(history,item.otherRequirement);
  }

  function renderAssociateOrders() {
    const query = byId('consultAssociateSearch').value.trim().toLowerCase();
    const item=current();
    const linked=item?.linkedOrderIds||[];
    const orders=item?.isRenewal?item.formalOrderChoices:allOrders.map(order=>window.packageOrderAssignment.apply(order));
    const choices=(orders||[]).filter(order=>order.course&&!linked.some(id=>String(id)===String(order.id))&&
      (!query||order.course.toLowerCase().includes(query))).slice(0,30);
    byId('consultAssociateOrders').innerHTML = choices.length ? choices.map(order =>
      '<label class="smart-consult-associate-option"><input type="checkbox" name="associateOrder" value="' + safe(order.id) + '"' + (associateOrderIds.has(String(order.id)) ? ' checked' : '') + '><span>' + safe(order.course) + '</span></label>'
    ).join('') : '<p class="smart-consult-empty">未找到排课单</p>';
  }
  function openAssociateModal(id) {
    const item=current();
    if(item?.isRenewal?!item.canAssociateOrders:!salesConsultView||!completeStatus(item?.status)){
      toast('当前状态不可关联正式排课单');return;
    }
    associateConsultId = id;
    associateOrderIds.clear();
    byId('consultAssociateSearch').value = '';
    renderAssociateOrders();
    byId('consultAssociateBackdrop').hidden = false;
    byId('consultAssociateModal').hidden = false;
    byId('consultAssociateSearch').focus();
  }
  function closeAssociateModal() {
    byId('consultAssociateBackdrop').hidden = true;
    byId('consultAssociateModal').hidden = true;
    associateConsultId = null;
    associateOrderIds.clear();
  }
  function openAssignModal(singleId=null) {
    const items=renewalDetail?.educatorRenewalView?[renewalDetail]:queueItems();
    const ids = (singleId?[singleId]:[...selectedConsultIds]).filter(id =>
      items.some(item=>String(item.id)===id&&assignableStatus(item.status)));
    if (!ids.length) { toast('请先勾选待分配的方案'); return; }
    assignConsultIds = ids;
    byId('consultAssignSearch').value = '';
    byId('consultAssignBackdrop').hidden = false;
    byId('consultAssignModal').hidden = false;
    byId('consultAssignSearch').focus();
  }
  function closeAssignModal() {
    byId('consultAssignBackdrop').hidden = true;
    byId('consultAssignModal').hidden = true;
    assignConsultIds = [];
  }
  function confirmAssign() {
    const input=byId('consultAssignSearch');
    const staff=window.packageOrderAssignment.findEducator(input.value);
    if(!staff){toast('请先选择在职教务');input.focus();return;}
    if(renewalDetail?.educatorRenewalView&&assignConsultIds.includes(String(renewalDetail.id))){
      closeAssignModal();
      notifyRenewalDetail({kind:'RENEWAL_DETAIL_ASSIGN',staffNo:staff.no});
      return;
    }
    const stamp = currentTimestamp();
    let consultCount=0;
    const previous=consults.map(item=>({...item}));
    assignConsultIds.forEach(id => {
      const item = consults.find(row => row.id === id);
      if (!item || !assignableStatus(item.status)) return;
      item.handlerName = staff.name;
      item.handlerNo = staff.no;
      item.handledAt = stamp;
      item.assignedAt = stamp;
      item.assignedBy = educatorLoginName();
      if (item.status === '教务待分配') item.status = '教务处理中';
      consultCount+=1;
    });
    if(consultCount&&!save()){consults=previous;consultCount=0;}
    const renewalCount=renewalQueue.assign(assignConsultIds,staff,stamp,educatorLoginName());
    const count=consultCount+renewalCount;
    const detailId=drawerMode==='view'&&!byId('consultDrawer').hidden?currentId:null;
    selectedConsultIds.clear();
    closeAssignModal();
    renderConsults();
    if(detailId&&consults.some(item=>item.id===detailId&&item.status==='教务处理中'))openDrawer(detailId,'view');
    toast(count ? '已将 '+count+' 条方案分配给 '+staff.name : '没有方案分配成功，请刷新后重试');
  }
  function associateConsultOrders(consultIds,orderIds,orderFromParent) {
    const items=consultIds.map(id=>consults.find(row=>row.id===id));
    const orders=orderIds.map(id=>allOrders.find(order=>String(order.id)===String(id))||
      (orderFromParent&&String(orderFromParent.id)===String(id)?orderFromParent:null));
    if(!items.length||!orders.length||items.some(item=>!completeStatus(item?.status))||orders.some(order=>!order))return false;
    const previous=items.map(item=>({linkedOrderIds:item.linkedOrderIds,linkedOrderReferences:item.linkedOrderReferences}));
    for(const item of items){
      const linked=new Map((item.linkedOrderIds||[]).map(id=>[String(id),id]));
      for(const order of orders)linked.set(String(order.id),order.id);
      item.linkedOrderIds=[...linked.values()];
      if(orderFromParent?.submission){
        const references=new Map((item.linkedOrderReferences||[]).map(order=>[String(order.id),order]));
        references.set(String(orderFromParent.id),orderFromParent);
        item.linkedOrderReferences=[...references.values()];
      }
    }
    if(!save()){
      items.forEach((item,index)=>Object.assign(item,previous[index]));
      return false;
    }
    renderConsults();
    if(drawerMode==='view'&&items.some(item=>item.id===currentId))byId('consultDrawerBody').innerHTML=detailMarkup(current());
    return true;
  }

  // 排课单详情页与售前咨单共用同一份方案数据和关联关系。
  const consultSnapshot = item => {
    if (!item) return null;
    return JSON.parse(JSON.stringify({...confirmedPreplanData(item),schemeNo:consultNumberFor(item),name:planNameFor(item),customerDisplay:customerLabel(item),
      initiatorDisplay:staffText(starterName(item),starterNumber(item)),handlerName:handlerName(item),
      handlerNo:handlerNumber(item)||'',handlerDisplay:handlerText(item),processedAt:processedAt(item)||'--',transferFields:consultTransferFields(item)}));
  };
  window.salesConsultBridge = {
    list: () => consults.map(item => ({
      id:item.id,schemeNo:consultNumberFor(item),name:planNameFor(item),status:item.status,
      customer:customerLabel(item),linkedOrderIds:[...(item.linkedOrderIds || [])]
    })),
    get: id => consultSnapshot(consults.find(row => row.id === id)),
    associate: (consultId,orderId) => associateConsultOrders([consultId],[orderId]),
    associateMany: (consultIds,orderId) => associateConsultOrders(consultIds,[orderId])
  };
  window.dispatchEvent(new Event('sales-consult-ready'));

  byId('smartConsultNav').addEventListener('click',() => showSection('consult'));
  byId('myScheduleNav').addEventListener('click',() => showSection('schedule'));
  byId('myClassesNav').addEventListener('click',() => showSection('classes'));
  for (const id of ['smartConsultNav','myScheduleNav','myClassesNav']) byId(id).addEventListener('keydown',event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); byId(id).click(); }
  });
  if (educatorMode) byId('consultCreate').remove();
  else byId('consultCreate').addEventListener('click',() => openDrawer(null,'create'));
  byId('consultUrgentConfirm').addEventListener('click',() => finishUrgentConsultDate(true));
  byId('consultUrgentCancel').addEventListener('click',() => finishUrgentConsultDate(false));
  urgentDialog.addEventListener('cancel',event => {
    event.preventDefault();
    finishUrgentConsultDate(false);
  });
  byId('consultPlanConfirmCancel').addEventListener('click',()=>finishPlanConfirmation(false));
  byId('consultPlanConfirmAccept').addEventListener('click',()=>finishPlanConfirmation(true));
  planConfirmDialog.addEventListener('cancel',event=>{
    event.preventDefault();
    finishPlanConfirmation(false);
  });
  byId('consultRejectForm').addEventListener('submit',event=>{
    event.preventDefault();
    rejectEducatorConsult();
  });
  byId('consultRejectCancel').addEventListener('click',()=>byId('consultRejectDialog').close());
  byId('consultRejectReason').addEventListener('input',()=>{byId('consultRejectError').hidden=true;});
  byId('consultProgressFilter').append(...plans.progressOptions.map(status => new Option(status,status)));
  byId('consultApprovalFilter').append(...plans.approvalOptions.map(status => new Option(status,status)));
  const consultTextFilters = ['consultNumberFilter','consultPlanFilter','consultCustomerFilter','consultCourseFilter','consultInitiatorFilter','consultHandlerFilter'];
  byId('consultSearch').addEventListener('click',() => {
    filters = {schemeNo:byId('consultNumberFilter').value.trim().toLowerCase(),plan:byId('consultPlanFilter').value.trim().toLowerCase(),consultType:byId('consultTypeFilter').value,
      customer:byId('consultCustomerFilter').value.trim().toLowerCase(),
      course:byId('consultCourseFilter').value.trim().toLowerCase(),
      from:byId('consultFromFilter').value,to:byId('consultToFilter').value,progress:byId('consultProgressFilter').value,
      approval:byId('consultApprovalFilter').value,
      initiator:byId('consultInitiatorFilter').value.trim().toLowerCase(),
      handler:byId('consultHandlerFilter').value.trim().toLowerCase(),
      transferFrom:byId('consultTransferFromFilter').value,transferTo:byId('consultTransferToFilter').value,
      completedFrom:byId('consultHandledFromFilter').value,
      completedTo:byId('consultHandledToFilter').value};
    renderConsults();
  });
  byId('consultReset').addEventListener('click',() => {
    for (const id of [...consultTextFilters,'consultTypeFilter','consultFromFilter','consultToFilter','consultProgressFilter','consultApprovalFilter','consultTransferFromFilter','consultTransferToFilter','consultHandledFromFilter','consultHandledToFilter']) byId(id).value = '';
    filters = {};
    renderConsults();
  });
  for (const id of consultTextFilters) {
    byId(id).addEventListener('keydown',event => { if (event.key === 'Enter') byId('consultSearch').click(); });
  }
  byId('consultTabs').addEventListener('click',event => {
    const tab = event.target.closest('[data-consult-tab]');
    if (!tab) return;
    activeConsultTab = tab.dataset.consultTab;
    selectedConsultIds.clear();
    byId('consultTabs').querySelectorAll('[data-consult-tab]').forEach(button => {
      const active = button === tab;
      button.classList.toggle('active',active);
      button.setAttribute('aria-selected',String(active));
    });
    renderConsults();
  });
  const consultTable = byId('consultRows').closest('table');
  consultTable.addEventListener('change',event => {
    const box = event.target.closest('[data-consult-select]');
    if (event.target.id === 'consultSelectAll') {
      const checked = event.target.checked;
      byId('consultRows').querySelectorAll('[data-consult-select]:not(:disabled)').forEach(rowBox => {
        rowBox.checked = checked;
        if (checked) selectedConsultIds.add(rowBox.dataset.consultSelect);
        else selectedConsultIds.delete(rowBox.dataset.consultSelect);
      });
      syncAssignToolbar();
      return;
    }
    if (!box) return;
    if (box.checked) selectedConsultIds.add(box.dataset.consultSelect);
    else selectedConsultIds.delete(box.dataset.consultSelect);
    syncAssignToolbar();
  });
  byId('consultAssign').addEventListener('click',()=>openAssignModal());
  byId('consultAssignStaff').innerHTML=window.packageOrderAssignment.educatorOptions;
  byId('consultAssignSearch').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();confirmAssign();}});
  for (const id of ['consultAssignClose','consultAssignCancel','consultAssignBackdrop']) byId(id).addEventListener('click',closeAssignModal);
  byId('consultAssignConfirm').addEventListener('click',confirmAssign);
  function openEducatorRenewalDetail(id,trigger){
    const dialog=document.createElement('dialog');
    dialog.className='smart-consult-renewal-queue-dialog';
    dialog.setAttribute('aria-label','查看续排方案');
    const frame=document.createElement('iframe');
    frame.title='教务续排方案详情';
    frame.src='homeroom-workspace.html?embed-wecom-renewal=1&embed-educator-renewal=1&view-renewal-id='+encodeURIComponent(id)+'#renewal-plans';
    dialog.append(frame);
    document.body.append(dialog);
    const receive=event=>{
      if(event.source===frame.contentWindow&&event.origin===pickerMessageOrigin&&event.data?.kind==='EDUCATOR_RENEWAL_DETAIL_CLOSE')dialog.close();
    };
    window.addEventListener('message',receive);
    dialog.addEventListener('close',()=>{
      window.removeEventListener('message',receive);
      dialog.remove();
      notifyEducatorDrawer(false);
      trigger.focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
    notifyEducatorDrawer(true);
  }
  byId('consultRows').addEventListener('click',event => {
    const button=event.target.closest('[data-consult-list-action]');
    if(!button)return;
    if(button.dataset.consultListAction==='view-renewal'&&educatorMode){
      openEducatorRenewalDetail(button.dataset.consultId,button);
      return;
    }
    const item=consults.find(row=>row.id===button.dataset.consultId);
    if(item)openDrawer(item.id,'view');
  });
  byId('consultClose').addEventListener('click',closeEntryDrawer);
  byId('consultViewTransfer').addEventListener('click',() => {
    if (drawerMode==='view') openTransferModal(current());
  });
  byId('consultBackdrop').addEventListener('click',closeDrawer);
  byId('consultDrawerFoot').addEventListener('click',event => {
    const button = event.target.closest('[data-consult-footer]');
    if (!button||button.disabled) return;
    const item=current();
    if(button.dataset.consultFooter==='manual-scheduling'&&educatorMode&&item&&canProcessConsult(item)&&
      ['issue','analysis-passed'].includes(drawerMode)){
      const draft=drawerMode==='issue'?consultAnalysisDraft:item;
      const reply=byId('consultIssueReply')?.value.trim()||'';
      const supplements=[...(draft.supplements||[])];
      if(reply||consultIssueAttachments.length)supplements.push({
        time:currentTimestamp(),analysis:item.pendingAnalysis?.issue||draft.consultAnalysisResult||'',
        text:reply,attachments:[...consultIssueAttachments]
      });
      const intake={...draft,supplements};
      const start=byId('consultIssueStart');
      let dates;
      if(start){
        const endMode=byId('consultIssueEndMode').value;
        const end=endMode==='SPECIFIED_DATE'?byId('consultIssueEnd').value:'';
        if(!start.value||endMode==='SPECIFIED_DATE'&&(!end||end<start.value)){toast('请选择有效的开结课日期');return;}
        dates={start:start.value,end,endMode};
        Object.assign(intake,dates);
      }
      openConsultTeachers(item,{manualDraft:intake,manualReturn:{reply,dates,attachments:[...consultIssueAttachments]}});
      return;
    }
    if(button.dataset.consultFooter==='renewal-formal'&&item?.canLaunchRenewalFormal){
      const options=preplanChoices(item).filter(option=>hasPreplan(preplanData(item,option)));
      const launch=option=>notifyRenewalDetail({kind:'RENEWAL_DETAIL_FORMAL',planId:option.id});
      if(item.transferredToEducator){
        const confirmed=options.find(option=>option.id===item.confirmedPreplanId);
        if(confirmed)launch(confirmed);
      }else if(options.length===1)launch(options[0]);
      else if(options.length>1)chooseFormalOption('请选择需要生成正式排课的续排方案','确认选择',options,launch);
      return;
    }
    if(item?.isRenewal&&['close-renewal','confirm-renewal'].includes(button.dataset.consultFooter)){
      const closing=button.dataset.consultFooter==='close-renewal';
      if(closing?!item.canCloseRenewal:!item.canConfirmRenewalPlan)return;
      const options=preplanChoices(item).filter(option=>hasPreplan(preplanData(item,option)));
      const label=closing?'关闭续排':item.transferredToEducator&&!item.educatorRenewalView?'确认完结':'确认方案';
      const select=option=>{pendingPlanConfirmation={consultId:item.id,renewalAction:closing?'close':'confirm',planId:option?.id};};
      if(!closing&&options.length>1){
        chooseFormalOption('请选择用于完结的续排方案',label,options,choice=>{select(choice);finishPlanConfirmation(true);});
        return;
      }
      if(!closing&&!options.length)return;
      select(options[0]);
      byId('consultPlanConfirmTitle').textContent=label;
      byId('consultPlanConfirmMessage').textContent=closing?'确认关闭本次续排？':'确认将当前预排方案作为最终方案，并完结续排？';
      planConfirmDialog.showModal();
      return;
    }
    if(button.dataset.consultFooter==='renewal-operation'&&item?.isRenewal){
      notifyRenewalDetail({kind:'RENEWAL_DETAIL_OPERATION'});
      return;
    }
    if(button.dataset.consultFooter==='transfer-after-analysis'&&salesConsultView&&(item?.pendingAnalysis?.failedAttempts||0)>=3){
      openTransferModal(item);
      return;
    }
    if(button.dataset.consultFooter==='close-consult'){finishSalesConsult(item);return;}
    if(button.dataset.consultFooter==='resume-issue'&&item?.pendingAnalysis){resumeConsultIssue(item);return;}
    if(button.dataset.consultFooter==='reject'&&(canRejectEducatorConsult(item)||canRejectEducatorRenewal(item))){
      byId('consultRejectTitle').textContent=item.isRenewal?'驳回续排方案':'驳回售前咨单';
      const dialog=byId('consultRejectDialog');
      dialog.dataset.consultId=item.id;
      byId('consultRejectReason').value='';
      byId('consultRejectError').hidden=true;
      dialog.showModal();
      return;
    }
    if(button.dataset.consultFooter==='assign-renewal'&&item?.educatorRenewalView&&item.status==='教务待分配'){
      openAssignModal(String(item.id));
      return;
    }
    if(button.dataset.consultFooter==='assign'&&educatorMode&&item?.status==='教务待分配'){openAssignModal(item.id);return;}
    if(['manual-educator-consult','smart-educator-consult'].includes(button.dataset.consultFooter)&&
      educatorMode&&item?.status==='教务处理中'&&!hasPendingEducatorPreplan(item)){
      if(button.dataset.consultFooter==='manual-educator-consult'){
        openConsultTeachers(item,{manualDraft:item.pendingAnalysis?.draft||item});
      }else if(item.pendingAnalysis){
        resumeConsultIssue(item);
      }else{
        openConsultTeachers(item,{processAssignedConsult:true,openAnalysis:true});
      }
      return;
    }
    if(button.dataset.consultFooter==='edit-educator-plan'&&educatorMode&&hasPendingEducatorPreplan(item)){
      selectedPreplanId='current';
      openConsultTeachers(item,{editPlan:true});
      return;
    }
    if(button.dataset.consultFooter==='replace-teachers'&&canChangePendingTeachers(item)){
      openConsultTeachers(item,{replaceAdvisorTeachers:!educatorMode,editPlan:educatorMode});
      return;
    }
    if(button.dataset.consultFooter==='transfer'&&canLaunchAdvisorPreplan(item)){
      openTransferModal(item);
      return;
    }
    if(button.dataset.consultFooter==='confirm-plan'&&canConfirmPendingPlan(item)){
      const advisorOwnsPlan=canLaunchAdvisorPreplan(item);
      const options=preplanChoices(item).filter(option=>hasPreplan(preplanData(item,option))&&
        (!advisorOwnsPlan||option.issuer==='advisor'));
      const selection=hasPendingEducatorPreplan(item)?options.find(option=>option.id==='current'):
        advisorOwnsPlan?options[0]:displayedPreplan(item);
      if(!selection||planConfirmDialog.open)return;
      const recordSelection=choice=>{pendingPlanConfirmation={consultId:item.id,planId:choice.id,preview:preplanData(item,choice).preview};};
      if(advisorOwnsPlan&&options.length>1){
        chooseFormalOption('请选择用于完结的预排方案','确认完结',options,choice=>{
          recordSelection(choice);
          finishPlanConfirmation(true);
        });
        return;
      }
      recordSelection(selection);
      byId('consultPlanConfirmTitle').textContent=salesConsultView?'确认完结':'确认方案';
      byId('consultPlanConfirmMessage').textContent=educatorMode||salesConsultView
        ? '确认将本次预排方案作为最终方案，并完结售前咨单？' : '确定使用当前预排方案为最终方案？';
      planConfirmDialog.showModal();
      return;
    }
    if (button.dataset.consultFooter === 'formal') startFormal(currentId);
    else if (button.dataset.consultFooter === 'associate'&&!educatorMode&&item?.status==='已完结') openAssociateModal(currentId);
    else if (button.dataset.consultFooter === 'choose-plan'&&!educatorMode&&(item?.status==='处理中'||salesEducatorRejected(item))) processConsult(item);
    else if (button.dataset.consultFooter === 'match'&&educatorMode&&item?.status==='教务处理中') openDrawer(currentId,'match');
    else if (button.dataset.consultFooter === 'submit-reply') {
      const reply=byId('consultIssueReply')?.value.trim()||'';
      if(byId('consultDrawer').hasAttribute('data-request-error')){
        runConsultAnalysis(reply,{openTeachers:isSalesConsult(consultAnalysisDraft)});
        return;
      }
      if(isSalesConsult(consultAnalysisDraft)){
        if(!reply&&!consultIssueAttachments.length){toast('请补充排课要求');byId('consultIssueReply')?.focus();return;}
        runConsultAnalysis(reply,{openTeachers:true});
        return;
      }
      const start=byId('consultIssueStart').value;
      const endMode=byId('consultIssueEndMode').value;
      const end=endMode==='SPECIFIED_DATE'?byId('consultIssueEnd').value:'';
      if(!start||endMode==='SPECIFIED_DATE'&&(!end||end<start)){toast('请选择有效的开结课日期');return;}
      const datesChanged=start!==consultAnalysisDraft.start||end!==(consultAnalysisDraft.end||'')||endMode!==consultEndMode(consultAnalysisDraft);
      if(!reply&&!consultIssueAttachments.length&&!datesChanged){toast('请补充排课要求');byId('consultIssueReply')?.focus();return;}
      Object.assign(consultAnalysisDraft,{start,end,endMode});
      runConsultAnalysis(reply);
    }
  });
  for (const id of ['consultAssociateClose','consultAssociateCancel','consultAssociateBackdrop']) byId(id).addEventListener('click',closeAssociateModal);
  for (const id of ['consultExportClose','consultExportCancel','consultExportBackdrop']) byId(id).addEventListener('click',closeConsultExportModal);
  byId('consultExportAll').addEventListener('change',event=>{
    byId('consultExportCourses').querySelectorAll('[data-consult-export-course]').forEach(input=>{input.checked=event.target.checked;});
  });
  byId('consultExportCourses').addEventListener('change',()=>{
    const inputs=[...byId('consultExportCourses').querySelectorAll('[data-consult-export-course]')];
    const selected=inputs.filter(input=>input.checked).length;
    byId('consultExportAll').checked=selected===inputs.length;
    byId('consultExportAll').indeterminate=selected>0&&selected<inputs.length;
  });
  byId('consultExportConfirm').addEventListener('click',()=>{
    const selected=new Set([...byId('consultExportCourses').querySelectorAll('[data-consult-export-course]:checked')]
      .map(input=>Number(input.dataset.consultExportCourse)));
    if(!selected.size){toast('请至少选择一门课程');return;}
    if(exportConsultPreplan(selected))closeConsultExportModal();
  });
  for (const id of ['consultTransferClose','consultTransferCancel','consultTransferBackdrop']) byId(id).addEventListener('click',closeTransferModal);
  const transferReasonsFieldset=byId('consultTransferReasons');
  transferReasonsFieldset.addEventListener('change',()=>{byId('consultTransferError').hidden=true;});
  byId('consultTransferConfirm').addEventListener('click',()=>{
    const reasons=[...transferReasonsFieldset.querySelectorAll('input:checked')].map(input=>input.value);
    if(!reasons.length){
      byId('consultTransferError').hidden=false;
      transferReasonsFieldset.querySelector('input').focus();
      return;
    }
    const remark=byId('consultTransferRemark').value.trim();
    if(schedulingTransferOnly){
      notifyRenewalDetail({kind:'SCHEDULING_TRANSFER_CONFIRM',reasons,remark});
      return;
    }
    if(renewalDetail?.id===transferConsultId&&canTransferConsult(renewalDetail)){
      notifyRenewalDetail({kind:'RENEWAL_DETAIL_TRANSFER',reasons,remark});
      return;
    }
    transferToEducator(consults.find(item=>item.id===transferConsultId),reasons,remark,transferConsultRecommendation);
  });
  byId('consultAssociateSearch').addEventListener('input',renderAssociateOrders);
  byId('consultAssociateOrders').addEventListener('change',event => {
    if(event.target.name!=='associateOrder')return;
    if(event.target.checked)associateOrderIds.add(event.target.value);
    else associateOrderIds.delete(event.target.value);
  });
  byId('consultAssociateConfirm').addEventListener('click',() => {
    if (!associateOrderIds.size) { toast('请选择排课单'); return; }
    if(current()?.isRenewal){
      notifyRenewalDetail({kind:'RENEWAL_DETAIL_LINK_ORDERS',orderIds:[...associateOrderIds]});
      return;
    }
    if (!associateConsultOrders([associateConsultId],[...associateOrderIds])) { toast('关联失败，请重试'); return; }
    closeAssociateModal(); toast('已关联正式排课单');
  });
  window.addEventListener('message',event => {
    if (!educatorMode || event.source !== window.parent || !event.data) return;
    if (event.data.kind === 'REQUEST_CONSULT_CATALOG') sendConsultCatalog();
    if (event.data.kind === 'REQUEST_CONSULT_DETAIL') {
      window.parent.postMessage({kind:'CONSULT_DETAIL',requestId:event.data.requestId,consult:consultSnapshot(consults.find(row=>row.id===event.data.consultId))},'*');
    }
    if (event.data.kind === 'SYNC_EDUCATOR_ORDER' && event.data.order?.id) {
      const incoming = event.data.order;
      const existing = allOrders.find(order => String(order.id) === String(incoming.id));
      if (existing) Object.assign(existing,{...incoming,consultId:incoming.consultId||existing.consultId});
      else allOrders.unshift(incoming);
      renderConsults();
    }
    if (event.data.kind === 'LINK_CONSULT_TO_ORDER') {
      const success=associateConsultOrders(event.data.consultIds||[event.data.consultId],[event.data.order?.id],event.data.order);
      window.parent.postMessage({kind:'CONSULT_ASSOCIATION_RESULT',success},'*');
    }
    if (event.data.kind === 'OPEN_CONSULT_DETAIL') {
      showSection('consult');
      openDrawer(event.data.consultId,'view');
    }
  });
  byId('consultDrawerBody').addEventListener('click',event => {
    if(event.target.closest('[data-consult-change-approval-teacher]')&&drawerMode==='view'&&pendingConsultPlan(current())){
      openConsultTeachers(current());
      return;
    }
    const approvalButton=event.target.closest('[data-consult-refresh-approval],[data-consult-approval-results]');
    const consult=current();
    const pending=approvalButton&&pendingConsultPlan(consult);
    if(pending&&drawerMode==='view'){
      if(approvalButton.hasAttribute('data-consult-refresh-approval')){
        window.schedulingApprovals.refreshPickerDemoApprovals(pendingConsultApprovalRecords(pending));
        refreshConsultApprovalView();
        (byId('consultDrawerBody').querySelector('[data-consult-refresh-approval],[data-consult-approval-results]')||byId('consultClose')).focus({preventScroll:true});
      }else{
        const {approvalIds,courses}=pending;
        const payload={...consultPickerPayload({...consult,courses}),consultApprovalDetail:{approvalIds}};
        openConsultPickerDialog(payload,'查看审批结果','consult-approval-results-close',approvalButton);
      }
      return;
    }
    const teacherButton=event.target.closest('[data-consult-plan-teacher]');
    if(teacherButton && drawerMode==='view' && current()){
      openPreplanAvailability(current(),Number(teacherButton.dataset.consultPlanTeacher),teacherButton);
      return;
    }
    const planButton=event.target.closest('[data-consult-preplan]');
    if (planButton && drawerMode==='view' && current()) {
      selectedPreplanId=planButton.dataset.consultPreplan;
      const body=byId('consultDrawerBody');
      body.innerHTML=detailMarkup(current());
      body.querySelector('[data-consult-preplan][aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if (event.target.closest('[data-consult-add-order]')) return;
    if (event.target.closest('[data-consult-export]')) {
      openConsultExportModal();
      return;
    }
    if(event.target.closest('[data-associate-consult-order]')){
      openAssociateModal(currentId);
      return;
    }
    const formalOrderLink = event.target.closest('[data-consult-order-detail]');
    if (formalOrderLink) {
      if(current()?.isRenewal){
        notifyRenewalDetail({kind:'RENEWAL_DETAIL_ORDER',id:formalOrderLink.dataset.consultOrderDetail});
        return;
      }
      const id=formalOrderLink.dataset.consultOrderDetail;
      const [orderId,packageNumber] = id.split(':package:');
      if(!allOrders.some(order=>String(order.id)===orderId||String(order.id)===id)){
        const linked=linkedOrders(current()).find(order=>String(order.id)===id);
        if(linked?.submission)location.href=educatorWorkspaceHref(linked);
        return;
      }
      closeDrawer();
      showSection('schedule');
      showDetail(orderId,true,packageNumber??null);
      return;
    }
    const customerMode=event.target.closest('[data-consult-customer-mode]');
    if (customerMode) {
      const registered=customerMode.dataset.consultCustomerMode==='registered';
      if(registered===customerSearchMode)return;
      customerSearchMode=registered;
      const name = byId('consultCustomerName');
      name.value = '';
      name.type=registered?'search':'text';
      name.placeholder = consultCustomerPlaceholder(customerSearchMode);
      for(const choice of customerMode.parentElement.children)choice.setAttribute('aria-pressed',String(choice===customerMode));
      byId('consultCustomerNo').value = '';
      byId('consultCustomerPureName').value = '';
      byId('consultCustomerSuggestions').hidden = true;
      name.focus();
      return;
    }
    const removeAttachment = event.target.closest('[data-remove-attachment]');
    if (removeAttachment) {
      const issueList = removeAttachment.closest('#consultIssueAttachments');
      const attachments = issueList ? consultIssueAttachments : formAttachments;
      attachments.splice(Number(removeAttachment.dataset.removeAttachment),1);
      (issueList || byId('consultAttachmentList')).innerHTML = formAttachmentsMarkup(attachments);
      return;
    }
    if (event.target.closest('#consultIssueAttachmentDrop')) {
      byId('consultIssueAttachmentInput').click();
      return;
    }
    const endModeButton = event.target.closest('[data-consult-end-mode]');
    if (endModeButton) {
      const form = byId('consultForm');
      form.elements.endMode.value = endModeButton.dataset.consultEndMode;
      syncConsultEndMode(form);
      return;
    }
    const orderButton = event.target.closest('[data-linked-order]');
    if (orderButton) {
      linkedOrderId = orderButton.dataset.linkedOrder;
      byId('consultDrawerBody').innerHTML = linkedMarkup(current());
      return;
    }
    const customerButton = event.target.closest('[data-customer-index]');
    if (customerButton) {
      const match = byId('consultCustomerSuggestions')._matches[Number(customerButton.dataset.customerIndex)];
      byId('consultCustomerName').value = match.name + '（' + match.no + '）';
      byId('consultCustomerNo').value = match.no;
      byId('consultCustomerPureName').value = match.name;
      byId('consultCustomerSuggestions').hidden = true;
      return;
    }
    const initiatorButton = event.target.closest('[data-initiator-index]');
    if (initiatorButton) {
      const staff = byId('consultInitiatorSuggestions')._matches[Number(initiatorButton.dataset.initiatorIndex)];
      if (!staff) return;
      byId('consultInitiatorName').value = staff.name + '（' + staff.no + '）';
      byId('consultInitiatorNo').value = staff.no;
      byId('consultInitiatorSuggestions').hidden = true;
      return;
    }
    const addCourse = event.target.closest('[data-add-course-group]');
    if (addCourse) {
      openCourseModal(addCourse.dataset.addCourseGroup);
      return;
    }
    const packageButton=event.target.closest('[data-choose-consult-package]');
    if(packageButton){
      syncFormState();
      const group=formGroups.find(entry=>entry.id===packageButton.dataset.chooseConsultPackage);
      window.consultPackagePicker.open(packageButton,group,selection=>{
        const key=consultCourseGroupKey(selection);
        if(consultCourseGroupKey(group)===key)return;
        if(formGroups.some(entry=>entry!==group&&consultCourseGroupKey(entry)===key)){
          toast('该课程包已添加，请在原课程包内添加科目');
          return;
        }
        Object.assign(group,selection);
        formCourses=formCourses.filter(course=>course.groupId!==group.id);
        renderFormCourses();
        byId('consultCourseGroups').querySelector('[data-choose-consult-package="'+group.id+'"]')?.focus();
      });
      return;
    }
    if (event.target.closest('#consultAddGroup')) {
      if (isNewSelfClassConsult() && formGroups.length >= 1) return;
      syncFormState();
      formGroups.push(newConsultCourseGroup());
      renderFormCourses();
      return;
    }
    const removeGroup = event.target.closest('[data-remove-group]');
    if (removeGroup) {
      syncFormState();
      const groupId = removeGroup.dataset.removeGroup;
      formGroups = formGroups.filter(group => group.id !== groupId);
      formCourses = formCourses.filter(course => course.groupId !== groupId);
      renderFormCourses();
      return;
    }
    const adjust = event.target.closest('[data-hour-adjust]');
    if (adjust) {
      const input = adjust.parentElement.querySelector('[data-course-field="hours"]');
      input.value = Math.max(0,Number(input.value || 0) + Number(adjust.dataset.hourAdjust)).toFixed(2);
      updateTotal();
      return;
    }
    const remove = event.target.closest('[data-remove-course]');
    if (remove) {
      syncFormState();
      formCourses.splice(Number(remove.dataset.removeCourse),1);
      renderFormCourses();
    }
  });
  byId('consultDrawerBody').addEventListener('input',event => {
    if (event.target.id === 'consultCustomerName') {
      byId('consultCustomerNo').value = '';
      byId('consultCustomerPureName').value = '';
      showCustomerSuggestions(event.target.value.trim());
    }
    if (event.target.id === 'consultInitiatorName') {
      byId('consultInitiatorNo').value = '';
      showInitiatorSuggestions(event.target.value);
    }
    if (event.target.matches('[data-course-field="hours"]')) updateTotal();
  });
  byId('consultDrawerBody').addEventListener('change',async event => {
    if(event.target.matches('[name="consultType"], [name="classType"], [data-group-levels] input')){
      const form=byId('consultForm');
      if(event.target.name==='consultType' && isNewSelfClassConsult(form) && formGroups.length > 1){
        form.elements.consultType.value=form.dataset.previousConsultType;
        toast('自组班仅支持一个课程包，请先移除多余的课程包');
        return;
      }
      form.dataset.previousConsultType=form.elements.consultType.value;
      const field=byId('consultClassTypeField');
      const enabled=form.elements.consultType.value==='自组班';
      syncAddConsultGroup();
      field.hidden=!enabled;
      field.querySelector('select').disabled=!enabled;
      field.querySelector('select').required=enabled;
      form.querySelector('[data-consult-progress]').hidden=enabled;
      form.elements.progress.disabled=enabled;
      form.elements.progress.required=!enabled&&drawerMode!=='create';
      byId('consultCourseGroups').querySelectorAll('[data-group-id]').forEach(element=>{
        const group=formGroups.find(entry=>entry.id===element.dataset.groupId);
        const caption=element.querySelector('.plan-course-table-caption');
        if(caption)caption.textContent=planPackageHeading({...group,teacherLevels:readGroupLevels(element)},formConsultType());
      });
      return;
    }
    if (event.target.id === 'consultInitiatorRole') {
      byId('consultInitiatorName').value = '';
      byId('consultInitiatorNo').value = '';
      byId('consultInitiatorSuggestions').hidden = true;
      byId('consultInitiatorName').focus();
      return;
    }
    if (['consultAttachmentInput','consultIssueAttachmentInput'].includes(event.target.id)) {
      addFormAttachments(event.target.files,event.target.id === 'consultIssueAttachmentInput');
      event.target.value='';
      return;
    }
    if (event.target.matches('input[name="start"]')) {
      if (event.target.hasAttribute('data-confirmed-start')) checkConsultStartDate(event.target);
      const end = event.target.form.elements.end;
      if (end) end.min = event.target.value;
      return;
    }
  });
  byId('consultDrawerBody').addEventListener('dragover',event => {
    const drop = event.target.closest('#consultAttachmentDrop, #consultIssueAttachmentDrop');
    if (!drop) return;
    event.preventDefault();
    drop.classList.add('is-dragging');
  });
  byId('consultDrawerBody').addEventListener('dragleave',event => {
    const drop = event.target.closest('#consultAttachmentDrop, #consultIssueAttachmentDrop');
    if (drop && !drop.contains(event.relatedTarget)) drop.classList.remove('is-dragging');
  });
  byId('consultDrawerBody').addEventListener('drop',event => {
    const drop = event.target.closest('#consultAttachmentDrop, #consultIssueAttachmentDrop');
    if (!drop) return;
    event.preventDefault();
    drop.classList.remove('is-dragging');
    addFormAttachments(event.dataTransfer?.files || [],drop.id === 'consultIssueAttachmentDrop');
  });
  for (const id of ['consultCourseClose','consultCourseCancel','consultCourseBackdrop']) {
    byId(id).addEventListener('click',closeCourseModal);
  }
  byId('consultCourseSearch').addEventListener('click',() => {
    modalFilters = {subject:byId('consultCourseSubjectFilter').value,board:byId('consultCourseBoardFilter').value,
      grade:byId('consultCourseGradeFilter').value,mode:byId('consultCourseModeFilter').value};
    modalPage = 1;
    renderCourseCatalog();
  });
  byId('consultCourseReset').addEventListener('click',() => {
    for (const id of ['consultCourseSubjectFilter','consultCourseBoardFilter','consultCourseGradeFilter','consultCourseModeFilter']) byId(id).value = '';
    modalFilters = {subject:'',board:'',grade:'',mode:''};
    modalPage = 1;
    renderCourseCatalog();
  });
  byId('consultCourseResults').addEventListener('change',event => {
    const checkbox = event.target.closest('[data-catalog-key]');
    if (!checkbox) return;
    const key = checkbox.dataset.catalogKey;
    const course = modalCatalog.find(row => catalogKey(row) === key);
    if (checkbox.checked && course) modalSelected.set(key,course);
    else modalSelected.delete(key);
    renderCourseCatalog();
  });
  byId('consultCourseSelectPage').addEventListener('change',event => {
    const alreadyAdded = new Set(formCourses.filter(course => course.groupId === activeGroupId).map(catalogKey));
    filteredCatalog().slice((modalPage - 1) * 10,modalPage * 10).forEach(course => {
      const key = catalogKey(course);
      if (alreadyAdded.has(key)) return;
      if (event.target.checked) modalSelected.set(key,course);
      else modalSelected.delete(key);
    });
    renderCourseCatalog();
  });
  byId('consultCourseSelected').addEventListener('click',event => {
    const button = event.target.closest('[data-selected-remove]');
    if (!button) return;
    modalSelected.delete(button.dataset.selectedRemove);
    renderCourseCatalog();
  });
  byId('consultCoursePages').addEventListener('click',event => {
    const button = event.target.closest('[data-course-page]');
    if (!button) return;
    modalPage = Number(button.dataset.coursePage);
    renderCourseCatalog();
  });
  byId('consultCoursePrev').addEventListener('click',() => { modalPage--; renderCourseCatalog(); });
  byId('consultCourseNext').addEventListener('click',() => { modalPage++; renderCourseCatalog(); });
  byId('consultCourseConfirm').addEventListener('click',confirmCourses);
  byId('consultDrawerBody').addEventListener('submit',event => {
    if (event.target.id !== 'consultForm') return;
    event.preventDefault();
    if (urgentDialog.open) return;
    if(educatorMode&&drawerMode==='match'&&!['教务处理中','教务已完结','教务已驳回'].includes(current()?.status)){toast('当前状态仅支持查看');return;}
    const form = event.target;
    if (!form.reportValidity()) return;
    if (drawerMode === 'create' && !form.elements.requirement.value.trim()) {
      toast('请填写排课时间要求');
      form.elements.requirement.focus();
      return;
    }
    if (customerSearchMode && !form.elements.customerNo.value) {
      toast('请从搜索结果中选择一位已入库客户');
      byId('consultCustomerName').focus();
      return;
    }
    const selectingInitiator = educatorMode && drawerMode === 'create';
    const selectedInitiator = selectingInitiator ? initiatorStaff.find(staff => staff.active && staff.role === form.elements.initiatorRole.value && staff.no === form.elements.initiatorNo.value) : null;
    if (selectingInitiator && !selectedInitiator) {
      toast('请从搜索结果中选择一位在职员工');
      form.elements.initiatorName.focus();
      return;
    }
    const courses = readCourses();
    if (!courses.length || courses.some(course => !course.subject || !Number.isFinite(course.hours) || course.hours <= 0 || Math.round(course.hours * 4) !== course.hours * 4)) {
      toast('请添加科目，课时须为 0.25 的正倍数'); return;
    }
    const groups=readGroups();
    if (isNewSelfClassConsult(form) && groups.length !== 1) {
      toast('自组班请选择一个课程包'); return;
    }
    if (groups.some(group => !group.teacherLevels.length)) {
      toast('请为每个课程包至少选择一个教师级别'); return;
    }
    if (groups.some(group => !courses.some(course => course.groupId === group.id))) {
      toast('请为每个课程包添加科目'); return;
    }
    const endMode = form.elements.endMode?.value || 'FINISH_ALL';
    const specified = endMode === 'SPECIFIED_DATE';
    if (specified && (!form.elements.end.value || form.elements.end.value < form.elements.start.value)) {
      toast('请选择不早于开课日期的结课日期'); form.elements.end.focus(); return;
    }
    const data = {consultType:form.querySelector('input[name="consultType"]:checked')?.value || '1V1',
      classType:form.elements.classType.disabled?'':form.elements.classType.value,
      customerNo:form.elements.customerNo.value.trim(),customerName:customerSearchMode ? form.elements.customerPureName.value.trim() : form.elements.customerName.value.trim(),
      advisorName:selectedInitiator?.role === '销售顾问' ? selectedInitiator.name : current()?.advisorName || '李春玲',
      ...(selectedInitiator ? {initiator:selectedInitiator.name,initiatorNo:selectedInitiator.no,initiatorRole:selectedInitiator.role,
        managerName:selectedInitiator.role === '学管师' ? selectedInitiator.name : '',managerNo:selectedInitiator.role === '学管师' ? selectedInitiator.no : '',
        advisorNo:selectedInitiator.role === '销售顾问' ? selectedInitiator.no : ''} : {}),
      start:form.elements.start.value,
      endMode,end:specified ? form.elements.end.value : '',
      scheduleType:form.elements.scheduleType.value,timeRequirement:form.elements.timeRequirement.value,
      preciseTime:null,
      requirement:form.elements.requirement.value.trim(),transferRequirement:current()?.transferRequirement || '',
      supplements:current()?.supplements||[],
      attachments:formAttachments.map(file=>({name:file.name,size:file.size||0,type:file.type||''})),
      teacherStyles:[...form.querySelectorAll('input[name="teacherStyles"]:checked')].map(input => input.value),
      teacherGender:form.querySelector('input[name="teacherGender"]:checked')?.value || '',
      progress:form.elements.progress.disabled?'':form.elements.progress.value.trim(),otherRequirement:form.elements.otherRequirement.value.trim(),courses};
    consultAnalysisDraft=data;
    consultIssueAttachments=[];
    consultAnalysisSourceMode=drawerMode==='reconsult'?'create':drawerMode;
    runConsultAnalysis();
  });
  window.addEventListener('message',event=>{
    const frame=byId('consultTeacherFrame');
    if(!frame||event.source!==frame.contentWindow||event.origin!==pickerMessageOrigin||event.data?.consultId!==currentId)return;
    if(event.data.type==='consult-preview-close'){
      const item=current();
      const draft=frame.manualConsultReturn;
      if(draft&&item?.pendingAnalysis?.issue){
        const pending=item.pendingAnalysis;
        consultAnalysisDraft={...pending.draft,...draft.dates};
        consultAnalysisSourceMode=pending.sourceMode;
        consultIssueAttachments=draft.attachments;
        showConsultIssue(pending.issue,draft.reply);
      }else if(frame.manualConsultDraft&&item)openDrawer(item.id,'view');
      else if(canConfirmPendingPlan(item)||awaitingPlanConfirmation(item))openConsultPreplan(item,selectedPreplanId);
      else if(frame.consultTeacherResume&&educatorMode&&item?.status==='教务处理中')openDrawer(item.id,'view');
      else closeEntryDrawer();
      return;
    }
    if(event.data.type==='consult-preview-transfer'){openTransferModal(current(),event.data.recommendation);return;}
    const item=current();
    if(!item)return;
    if(event.data.type==='consult-analysis-attempts'&&salesConsultView){
      item.teacherAnalysisFailures=event.data.count;
      if(item.teacherAnalysisFailures>=3&&canTransferConsult(item)){
        if(event.data.supplements)item.supplements=event.data.supplements;
        delete item.liveStrategy;
        delete item.matchingReview;
        transferToEducator(item,['智能分析累计三次未通过'],event.data.issue||'');
        return;
      }
      save();
      return;
    }
    if(event.data.type==='consult-draft-approvals'){
      if(!canProcessConsult(item)||!Array.isArray(event.data.approvalIds))return;
      if(JSON.stringify(item.draftApprovalIds||[])===JSON.stringify(event.data.approvalIds))return;
      item.draftApprovalIds=event.data.approvalIds;
      save();
      renderConsults();
      return;
    }
    if(event.data.type==='consult-preview-updated'){
      item.matchingReview=event.data.matchingReview;
      save();
      return;
    }
    if(event.data.type==='consult-educator-rematched'){
      if(educatorMode&&item.status==='教务处理中'&&event.data.recommendation?.pickerSnapshot){
        item.educatorRecommendation=event.data.recommendation;
        save();
      }
      return;
    }
    const awaitingApproval=event.data.type==='consult-preview-awaiting-approval';
    if(event.data.type!=='consult-preview-ready'&&!(sharedConsultApprovalFlow&&awaitingApproval))return;
    if(!canProcessConsult(item))return;
    const plan={...event.data,courses:frame.manualConsultDraft?.courses||frame.consultPlanCourses||item.courses,
      intake:frame.manualConsultDraft};
    if(!Array.isArray(plan.teachers)||plan.teachers.length!==plan.courses.length||!Array.isArray(plan.lessons))return;
    if(awaitingApproval){
      if(!Array.isArray(plan.approvalIds)||!plan.approvalIds.length)return;
      const previous=item[pendingPreplanKey];
      item[pendingPreplanKey]=plan;
      if(!save()){
        item[pendingPreplanKey]=previous;
        toast('预排方案未保存，请重试');
        return;
      }
      openDrawer(item.id,'view',pendingConsultPlanId);
      publishApprovedConsultPreplans();
      renderConsults();
      return;
    }
    if(saveConsultPreplan(item,plan,educatorMode)){
      renderConsults();
      openConsultPreplan(item,'current');
    }
  });

  function saveConsultPreplan(item,{teachers,lessons,approvalIds,matchingReview,pickerSnapshot,courses,intake},fromEducator){
    if(!lessons.length)return false;
    const before={...item,preplanVersions:[...(item.preplanVersions||[])]};
    preserveCurrentPreplan(item);
    if(intake){
      const fields=['start','end','endMode','requirement','attachments','supplements','teacherStyles','teacherGender','progress','otherRequirement'];
      for(const field of fields)if(Object.hasOwn(intake,field))item[field]=intake[field];
      delete item.pendingAnalysis;
    }
    item.courses=courses;
    item.preview={teachers,lessons,generatedBy:fromEducator?'educator':'advisor',generatedAt:new Date().toISOString(),
      ...(fromEducator ? {generatedByName:item.handlerName||educatorLoginName()} : {}),
      ...(matchingReview ? {matchingReview} : {}),
      ...(pickerSnapshot ? {pickerSnapshot} : {}),
      ...(Array.isArray(approvalIds) ? {approvalIds} : {})};
    item.planConfirmed=false;
    if(salesEducatorRejected(item))item.transferredToEducator=false;
    item.status=item.transferredToEducator?'教务处理中':'处理中';
    if (item.transferredToEducator) item.handlerName ||= educatorLoginName();
    delete item.draftApprovalIds;
    delete item[pendingPreplanKey];
    delete item.priorStatus;
    delete item.confirmedPreplanId;
    item.completedAt='';
    if(!save()){
      consults[consults.indexOf(item)]=before;
      toast('预排方案未保存，请重试');
      return false;
    }
    return true;
  }

  function publishApprovedConsultPreplans(){
    if(!sharedConsultApprovalFlow)return;
    const pending=consults.filter(item=>pendingConsultPlan(item)?.lessons?.length &&
      (item.id!==currentId||drawerMode!=='teachers'));
    if(!pending.length)return;
    const approved=new Set(readConsultApprovals().filter(record=>record.result==='通过').map(record=>record.id));
    for(const item of pending){
      const plan=item[pendingPreplanKey];
      if(!plan.approvalIds.every(id=>approved.has(id)))continue;
      if(saveConsultPreplan(item,plan,educatorMode)&&item.id===currentId&&drawerMode==='view'&&!byId('consultDrawer').hidden)
        openConsultPreplan(item,'current');
    }
  }

  function refreshConsultApprovalView(){
    publishApprovedConsultPreplans();
    renderConsults();
    const item=current();
    if(pendingConsultPlan(item)&&drawerMode==='view'&&!byId('consultDrawer').hidden)
      openDrawer(item.id,'view',selectedPreplanId);
  }
  document.addEventListener('formal-order-created',event => {
    const {order} = event.detail;
    const consultId = order.submission?.consultId || pendingConsultId;
    if (!consultId) return;
    const item = consults.find(row => row.id === consultId);
    if (item) {
      item.linkedOrderIds = [...new Set([...(item.linkedOrderIds || []),order.id])];
      order.consultId = item.id;
      order.submission.customerNo = item.customerNo || order.submission.customerNo || '';
      saveDemoOrders(); save(); renderConsults();
    }
    window.clearPendingConsultId();
  });
  window.addEventListener('keydown',event => {
    if (event.key !== 'Escape' || document.querySelector('.smart-consult-renewal-queue-dialog[open]') || urgentDialog.open || planConfirmDialog.open || byId('consultRejectDialog').open || byId('consultPreplanTeacherDialog')?.open) return;
    if (!byId('consultAssignModal').hidden) closeAssignModal();
    else if (!byId('consultTransferModal').hidden) closeTransferModal();
    else if (!byId('consultAssociateModal').hidden) closeAssociateModal();
    else if (!byId('consultExportModal').hidden) closeConsultExportModal();
    else if (!byId('consultCourseModal').hidden) closeCourseModal();
    else if (!byId('consultDrawer').hidden) closeEntryDrawer();
  });
  window.addEventListener('storage',event=>{
    if(event.key===approvalStorageKey){refreshConsultApprovalView();return;}
    if(educatorMode&&event.key===renewalQueue.storageKey){renderConsults();return;}
    if(event.key!==storageKey)return;
    try{const next=JSON.parse(event.newValue||'[]');if(!Array.isArray(next))return;consults=next;consults.forEach(restorePendingStatus);if(plans.normalize(consults))save();publishApprovedConsultPreplans();renderConsults();if(drawerMode==='view'&&!byId('consultDrawer').hidden&&current())openDrawer(currentId,'view',selectedPreplanId);}catch{}
  });
  window.setInterval(()=>{const previous=consults.map(item=>item.status).join('|');applyConsultTimeouts();if(consults.map(item=>item.status).join('|')!==previous){renderConsults();if(drawerMode==='view'&&!byId('consultDrawer').hidden&&current())openDrawer(currentId,'view');}},60000);
  publishApprovedConsultPreplans();
  renderConsults();
  if(schedulingTransferOnly&&window.parent!==window){
    window.addEventListener('message',event=>{
      if(event.source!==window.parent||event.origin!==pickerMessageOrigin)return;
      if(event.data?.kind==='SCHEDULING_TRANSFER_INIT')showTransferModal();
      if(event.data?.kind==='SCHEDULING_TRANSFER_FAILED')toast('转教务失败，请刷新后重试');
    });
  }else if(pageParams.has('embed-renewal-detail')&&window.parent!==window){
    window.addEventListener('message',event=>{
      if(event.source!==window.parent||event.origin!==pickerMessageOrigin)return;
      if(event.data?.kind==='RENEWAL_DETAIL_UPDATE_FAILED'){toast('操作未保存，请重试');return;}
      if(event.data?.kind==='RENEWAL_DETAIL_LINK_SAVED'){closeAssociateModal();toast('已关联正式排课单');return;}
      if(event.data?.kind!=='RENEWAL_DETAIL_INIT')return;
      const detail=event.data.detail;
      if(!detail?.isRenewal||!detail.id||!Array.isArray(detail.courses))return;
      renewalDetail=detail;
      if(renewalTransferOnly)openTransferModal(renewalDetail);
      else{
        openDrawer(renewalDetail.id,'view',detail.confirmedPreplanId||(hasPreplan(detail)?'current':null));
        if(detail.confirmOnOpen)byId('consultDrawerFoot').querySelector('[data-consult-footer="confirm-renewal"]')?.click();
        if(detail.closeOnOpen)byId('consultDrawerFoot').querySelector('[data-consult-footer="close-renewal"]')?.click();
      }
    });
  }
  else if (location.hash === '#smart-consult') {
    showSection('consult');
    if(wecomMode){
      const entry=consults.find(item=>item.id===pageParams.get('consult-id'));
      if(entry&&pageParams.get('consult-action')==='choose-teachers'&&canProcessConsult(entry))openConsultTeachers(entry);
      else if(entry)openDrawer(entry.id,'view');
      else if(pageParams.get('consult-action')==='analyze'&&window.frameElement?.wecomConsultDraft){
        consultAnalysisDraft=structuredClone(window.frameElement.wecomConsultDraft);
        consultAnalysisSourceMode='create';
        openDrawer(null,'create');
        runConsultAnalysis();
      }
      else if(pageParams.get('consult-action')==='create')openDrawer(null,'create');
    }
  }
})();
