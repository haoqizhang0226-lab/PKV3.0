const orders = [
  {id:1,course:'授课反馈产品验收-英联邦学科-ALEVEL-商务&会计-1v1-新增',created:'2026-11-02 11:16:55',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'处理中',finished:'--',applicant:'李春玲',start:'2026-11-05'},
  {id:2,course:'自动匹配班主任-04-英联邦学科-ALEVEL-会计-1v1-新增',created:'2026-10-28 18:01:50',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-28 18:10:25',applicant:'李春玲',start:'2026-10-30'},
  {id:3,course:'自动匹配班主任-03-英联邦学科-ALEVEL-商务-1v1-新增',created:'2026-10-28 15:50:33',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-28 15:51:29',applicant:'李春玲',start:'2026-10-30'},
  {id:4,course:'自动匹配班主任-02-英联邦学科-ALEVEL-商务-1v1-新增',created:'2026-10-28 14:28:41',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-28 14:31:05',applicant:'李春玲',start:'2026-10-30'},
  {id:5,course:'自动匹配班主任-01-英联邦学科-ALEVEL-商务-1v1-新增',created:'2026-10-28 10:25:39',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-28 11:13:26',applicant:'李春玲',start:'2026-10-30'},
  {id:6,course:'帮答测试008-英联邦学科-ALEVEL-会计-1v1-新增',created:'2026-10-26 14:55:30',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-27 11:04:29',applicant:'李春玲',start:'2026-10-29'},
  {id:7,course:'王发发-英联邦学科-ALEVEL-数学-1v3-新增',created:'2026-10-26 11:16:19',type:'自组班排课单',attribute:'新增排课单',handler:'李春玲',status:'已驳回',finished:'2026-10-29 13:36:21',applicant:'李春玲',start:'2026-11-01'},
  {id:8,course:'授课反馈产品验收-英联邦学科-ALEVEL-会计-1v1-新增',created:'2026-10-20 15:00:58',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-20 15:06:29',applicant:'李春玲',start:'2026-10-24'},
  {id:9,course:'授课反馈产品验收-英联邦学科-ALEVEL-会计-1v1-新增',created:'2026-10-20 13:07:55',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已完成',finished:'2026-10-20 13:15:14',applicant:'李春玲',start:'2026-10-24'},
  {id:10,course:'授课反馈产品验收-英联邦学科-ALEVEL-商务-1v1-新增',created:'2026-10-20 13:04:37',type:'1V1排课单',attribute:'新增排课单',handler:'李春玲',status:'已驳回',finished:'2026-10-22 18:04:18',applicant:'李春玲',action:'重新申请',start:'2026-10-24'}
];
Object.assign(orders[0],window.smartSchedulingV3DemoOrder);
// 首页十条按设计稿录入；其余页使用同结构的演示记录，便于检验分页交互。
const selfClassOrderExamples=window.selfClassOrderExamples||[];
const sampleOrders=selfClassOrderExamples.concat(orders,Array.from({length:2014},(_,i)=>({...orders[(i+1)%orders.length],id:i+11})));
const allOrders=[...sampleOrders];
const homeroomOrderEmbed=document.documentElement.classList.contains('embedded-homeroom-order');
const requestedHeldSlots=homeroomOrderEmbed?window.frameElement?.heldSlots||[]:[];
const batchReplanForm=homeroomOrderEmbed&&new URLSearchParams(location.search).has('batch-cancel-replan');
const renewalReanalysisForm=homeroomOrderEmbed&&new URLSearchParams(location.search).has('renewal-reanalysis');
let batchReplanOriginalLessons=[];
function batchReplanHistory(packageName,course){
  const original=batchReplanOriginalLessons.find(lesson=>{
    const [item,subject,...suffix]=lesson.course.split('-');
    const board=suffix.length>1?suffix[0]:'';
    const targetBoard=['--','—','/'].includes(course.board)?'':course.board||'';
    return lesson.package===packageName&&item===window.createOrderPackages.packageMeta(packageName).item&&
      subject===(course.subject||course.name)&&board===targetBoard&&lesson.mode===course.mode;
  });
  const history=window.createOrderPackages.getHistoricalCourse(packageName,course);
  if(!original)return history;
  return {...history,historicalTeacher:history?.historicalTeacher||original.teacher,sourceCourseName:original.course};
}
function refreshBatchReplanApply(){
  const rows=[...$('createCourseGroups').querySelectorAll('tbody tr')].filter(row=>row.createCourseData);
  const apply=$('createOrderForm').querySelector('.create-self-apply');
  apply.disabled=!batchReplanOriginalLessons.length||!rows.length||rows.some(row=>
    !batchReplanHistory(row.closest('[data-package-group]').querySelector('.course-package-line select').value,row.createCourseData));
}
function notifyHomeroomOrder(kind,order){
  window.parent.postMessage({kind,order},location.protocol==='file:'?'*':location.origin);
}
const demoOrderStorageKey='teacher-scheduling-v3-full-flow-orders';
function loadDemoOrders(){
  try{
    const current=JSON.parse(localStorage.getItem(demoOrderStorageKey)||'null');
    const saved=Array.isArray(current)?current:JSON.parse(localStorage.getItem('teacher-scheduling-v3-consultant-orders')||'[]');
    const valid=Array.isArray(saved)?saved.filter(order=>order&&Number.isInteger(order.id)&&order.submission&&Array.isArray(order.supplements)):[];
    if(!Array.isArray(current))localStorage.setItem(demoOrderStorageKey,JSON.stringify(valid));
    return valid;
  }catch{return []}
}
if(!homeroomOrderEmbed){
  const saved=loadDemoOrders();
  const savedIds=new Set(saved.map(order=>order.id));
  allOrders.splice(0,allOrders.length,...saved,...sampleOrders.filter(order=>!savedIds.has(order.id)));
}
const combinedDemoSubmission={
  ...orders[0].submission,
  packages:[
    {name:'英联邦学科-ALEVEL-1V1',system:'英联邦学科',item:'ALEVEL',courses:[orders[0].submission.courses[0]]},
    {name:'英联邦学科-GCSE-1V1',system:'英联邦学科',item:'GCSE',courses:[{name:'数学',board:'CAIE',grade:'IG',mode:'线上',hours:'8'}]}
  ]
};
combinedDemoSubmission.courses=combinedDemoSubmission.packages.flatMap(pack=>pack.courses);
allOrders.splice(allOrders.findIndex(order=>order.id===1)+1,0,{
  ...orders[0],id:-1,orderNumber:'PK202611020001-C',course:courseNameForSubmission(combinedDemoSubmission),submission:combinedDemoSubmission,
  suborders:[
    {status:'处理中',handler:'李春玲',finished:'--'},
    {status:'已驳回',handler:'王若华',finished:'2026-11-04 15:04:00',rejectReason:'请补充学生可上课的具体日期和时段。'}
  ]
});
const completedCombinedExampleId=-2;
if(!homeroomOrderEmbed&&!allOrders.some(order=>order.id===completedCombinedExampleId)){
  const system='英联邦学科';
  const packages=[
    {item:'ALEVEL',subject:'数学',board:'CAIE',grade:'AS',mode:'线上',teacher:'张志玲',
      date:'2026-12-14',time:'10:30-12:30',classNumber:'01077801261213-0001'},
    {item:'GCSE',subject:'物理',board:'AQA',grade:'GCSE',mode:'线下',campus:'舜元中心',teacher:'刘四强',
      date:'2026-12-15',time:'13:30-15:30',classNumber:'01077801261213-0002'}
  ];
  const submission={
    student:'刘大礼',customerNo:'VA100012345',schedulingHandler:'educator',start:packages[0].date,
    end:packages.at(-1).date,endMode:'SPECIFIED_DATE',requirement:'分别安排数学和物理各一节，每节2课时。',
    packages:packages.map(({item,subject,board,grade,mode,campus,teacher,classNumber})=>({
      name:['英联邦',system,item,'1V1'].join('-'),system,item,classNumber,classTeacher:'李春玲',
      courses:[{item,system,subject,board,grade,mode,campus,hours:2,currentTeacher:teacher,teacherDiscussed:'是'}]
    }))
  };
  submission.courses=submission.packages.flatMap(group=>group.courses);
  const lessons=packages.map(({item,subject,board,mode,campus,teacher,date,time},index)=>({
    date,time,course:[item,subject,board,mode].join('-'),teacher,mode,location:campus||'ClassIn',
    package:submission.packages[index].name,hours:2
  }));
  const finished='2026-12-13 10:10:00';
  allOrders.unshift({
    id:completedCombinedExampleId,orderNumber:'PK202612130001-C',source:'advisor',
    course:courseNameForSubmission(submission),type:'1V1排课单',attribute:'新增排课单',
    applicant:'李春玲',handler:'刘敏、周晓雯',status:'已完成',created:'2026-12-13 09:30:00',start:submission.start,finished,
    submission,supplements:[],scheduleCompletion:{lessons},
    suborders:[
      {status:'已完成',handler:'刘敏',finished:'2026-12-13 10:00:00'},
      {status:'已完成',handler:'周晓雯',finished}
    ]
  });
}
try{
  const prefix='#flow-return=';
  if(location.hash.startsWith(prefix)){
    const returned=JSON.parse(decodeURIComponent(location.hash.slice(prefix.length)));
    if(returned?.submission&&Number.isInteger(returned.id)&&!allOrders.some(order=>order.id===returned.id))allOrders.unshift(returned);
  }
}catch{}
let nextOrderId=Math.max(...allOrders.map(order=>order.id))+1;
const pendingSubmissionStorageKey='teacher-scheduling-v3-pending-submissions'+(homeroomOrderEmbed?'-homeroom':'');
let pendingSubmissions=[];
try{
  const saved=JSON.parse(localStorage.getItem(pendingSubmissionStorageKey)||'[]');
  if(Array.isArray(saved)){
    const shared=window.classChangeOrders.read();
    pendingSubmissions=saved.filter(draft=>draft?.submission&&(draft.changeOrderId
      ?shared.some(order=>order.id===draft.changeOrderId&&['PENDING','BUSINESS_FAILED'].includes(order.strategyAnalysis?.status))
      :draft.requestError||draft.precheckIssues?.length));
    for(const draft of pendingSubmissions){
      if(draft.changeOrderId&&!draft.requestError&&!draft.precheckIssues?.length)draft.precheckIssues=[{category:'time',text:'分析未完成，请重新提交变更要求。'}];
    }
  }
}catch{}
function savePendingSubmissions(){
  try{localStorage.setItem(pendingSubmissionStorageKey,JSON.stringify(pendingSubmissions.filter(draft=>!draft.demoPreview)));return true}catch{return false}
}
function saveDemoOrders(){
  const submitted=allOrders.filter(order=>{
    if(!Number.isInteger(order.id)||order.id===-1||order.id===completedCombinedExampleId||selfClassOrderExamples.some(example=>example.id===order.id)||!order.submission)return false;
    const sample=sampleOrders[order.id-1+selfClassOrderExamples.length];
    return order.id<=orders.length||sample?.course!==order.course||sample?.created!==order.created;
  });
  try{localStorage.setItem(demoOrderStorageKey,JSON.stringify(submitted))}catch{}
}
function refreshClassChangeOrders(){
  const changes=window.classChangeOrders.read();
  const ids=new Set(changes.map(order=>String(order.id)));
  allOrders.splice(0,allOrders.length,...changes,...allOrders.filter(order=>!ids.has(String(order.id))&&!String(order.id).startsWith('change-')));
}
refreshClassChangeOrders();
const state={tab:'mine',page:1,size:10,filters:{},currentOrderId:null,currentPackageIndex:undefined,orderMode:'individual'};
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500)}
function orderNumber(order){return order.orderNumber||order.orderNo||`PK${String(order.created||'').slice(0,10).replace(/\D/g,'')}${String(order.id).padStart(4,'0')}`}
function packagesForList(order){return window.packageOrderAssignment.packages(order)}
function suborderForPackage(order,index){
  const child=window.packageOrderAssignment.children(order).find(child=>child.packageIndex===index);
  return child?{...child,orderNumber:child.orderNumber||orderNumber(order)+'-'+(index+1)}:null;
}
function orderListEntries(){
  const savedDrafts=state.orderMode==='individual'?pendingSubmissions.filter(draft=>draft.savedForLater).map(draft=>({
    ...draft,type:draft.submission.salesClassChange?.orderType||(draft.submission.selfClass?'自组班排课单':'1V1排课单'),
    attribute:draft.submission.salesClassChange?'变更排课单':'新增排课单',handler:'--',finished:'--',applicant:'李春玲',
    start:draft.submission.start,orderNumber:'--',action:'去提交'
  })):[];
  return [...savedDrafts,...allOrders.flatMap(order=>{
    const assignment=window.packageOrderAssignment;
    const combined=assignment.combined(order);
    if(state.orderMode==='combined')return combined?[assignment.summarize(order)]:[];
    if(!combined)return [assignment.apply(order)];
    return assignment.detachedOrders({...order,orderNumber:orderNumber(order)});
  })];
}
function orderDetailHref(order){
  const params=new URLSearchParams({order:order.combinedOrderId??order.id});
  if(order.packageIndex!==undefined)params.set('package',order.packageIndex+1);
  return `?${params}`;
}
function readFilters(){
  state.filters={
    number:$('orderNumberFilter').value.trim().toLowerCase(),
    name:$('orderNameFilter').value.trim().toLowerCase(),
    type:$('typeFilter').value,
    attribute:$('attributeFilter').value,
    status:$('statusFilter').value,
    createdFrom:$('createdFrom').value,createdTo:$('createdTo').value,
    startFrom:$('startFrom').value,startTo:$('startTo').value
  };
}
function filtered(){
  const f=state.filters;
  return orderListEntries().filter(order=>{
    const created=order.created.slice(0,10);
    return (!f.number||orderNumber(order).toLowerCase().includes(f.number))
      &&(!f.name||String(order.course||order.name||'').toLowerCase().includes(f.name))
      &&(!f.type||order.type===f.type)
      &&(!f.attribute||(order.attribute||order.property)===f.attribute)
      &&(!f.status||order.status===f.status)
      &&(!f.createdFrom||created>=f.createdFrom)&&(!f.createdTo||created<=f.createdTo)
      &&(!f.startFrom||order.start>=f.startFrom)&&(!f.startTo||order.start<=f.startTo);
  });
}
function renderList(){
  const rows=filtered(),size=state.size,pageCount=Math.max(1,Math.ceil(rows.length/size));
  const combined=state.orderMode==='combined';
  const label=combined?'组合排课单':'排课单';
  state.page=Math.min(Math.max(1,state.page),pageCount);
  const shown=rows.slice((state.page-1)*size,state.page*size);
  $('orderRows').innerHTML=shown.length?shown.map(o=>`<tr><td>${esc(orderNumber(o))}</td><td><a href="${esc(orderDetailHref(o))}" data-order="${esc(o.combinedOrderId??o.id)}" title="${esc(o.course)}">${window.packageOrderAssignment.isChild(o)?'<span class="order-origin-badge">组合</span>':''}${esc(o.course)}</a></td><td>${esc(o.created)}</td><td>${esc(o.type)}</td><td>${esc(o.attribute)}</td><td>${esc(o.handler)}</td><td>${esc(o.status)}</td><td>${esc(o.finished)}</td><td>${esc(o.applicant)}</td><td>${o.action?`<a href="#" data-action="${o.id}">${esc(o.action)}</a>`:''}</td><td></td></tr>`).join(''):`<tr><td colspan="11" style="height:90px;color:#8c98a9">暂无符合条件的${label}</td></tr>`;
  $('totalCount').textContent=`共 ${rows.length} 条`;
  $('prevPage').disabled=state.page===1;
  $('nextPage').disabled=state.page===pageCount;
  $('jumpPage').value=state.page;
  $('jumpPage').max=pageCount;
  const pageNumbers=Array.from({length:Math.min(6,pageCount)},(_,index)=>index+1);
  if(pageCount>6){
    if(state.page>6&&state.page<pageCount)pageNumbers.push(state.page);
    if(pageCount>pageNumbers.at(-1)+1)pageNumbers.push('…');
    pageNumbers.push(pageCount);
  }
  $('pageNumbers').innerHTML=pageNumbers.map(n=>n==='…'?'<span>…</span>':`<button class="${state.page===n?'active':''}" data-page="${n}">${n}</button>`).join('');
}
function studentInfo(order){
  if(order.submission){
    const student=order.submission.studentInfo||{};
    return [
      ['学生编号',student.number||order.submission.customerNo||'--'],['姓名',student.name||order.submission.student||'--'],
      ['英文名',student.english||'--'],['性别',student.gender||'--'],['在读年级',student.grade||'--'],
      ['出生日期',student.birthday||'--'],['登记年龄',student.age||'--'],['意向国家',student.country||'--'],
      ['学生手机',student.phone||'--'],['学生微信',student.wechat||'--'],['学生邮箱',student.email||'--'],
      ['在读学校',student.school||'--']
    ];
  }
  if(order.id===1)return [
    ['学生编号','VA100078710'],['姓名','授课反馈产品验收'],['英文名','--'],['性别','男'],
    ['在读年级','8年级'],['出生日期','--'],['登记年龄','--'],['意向国家','--'],
    ['学生手机','--'],['学生微信','--'],['学生邮箱','--'],['在读学校','上海市建平中学']
  ];
  return [['学生编号','--'],['姓名',order.course.split('-')[0]],['英文名','--'],['性别','--'],['在读年级','--'],['出生日期','--'],['登记年龄','--'],['意向国家','--'],['学生手机','--'],['学生微信','--'],['学生邮箱','--'],['在读学校','--']];
}
function courseInfo(order){
  if(order.submission)return order.submission.courses.map(course=>[
    course.item||'ALEVEL',course.classType||'1v1',course.subject||course.name,course.board,course.grade,course.module||'--',course.mode,course.campus,
    course.hours,course.historicalTeacher||'--',course.currentTeacher||'--',course.teacherDiscussed||'--',course.studentResult||'先修'
  ]);
  if(order.id===1)return [
    ['ALEVEL','1v1','商务','OCR','AS','P1','线上','--','10','李春玲 (VA100859)','--','是','先修'],
    ['ALEVEL','1v1','会计','EDX','AS','--','线下','舜元中心','10','李春玲 (VA100859)','--','是','先修']
  ];
  const subject=order.course.includes('数学')?'数学':order.course.includes('会计')?'会计':'商务';
  return [['ALEVEL',order.type==='自组班排课单'?'1v3':'1v1',subject,'--','--','--','线下','--','--','--','--','--','--']];
}
function displayPackages(order){
  const packages=packagesForList(order);
  if(packages.length)return packages;
  return [{courses:courseInfo(order).map(row=>({item:row[0],classType:row[1],currentTeacher:row[10],teacherDiscussed:row[11],subject:row[2],board:row[3],grade:row[4],module:row[5],studentLevel:row[12],mode:row[6],campus:row[7],hours:row[8],historicalTeacher:row[9]}))}];
}
function packageCourseTable(pack,suborder,{showOrderName=false}={}){
  const courses=pack.courses||[];
  const fields=[
    ['科目',course=>course.subject||course.name],['考试局',course=>course.board],
    ['年级',course=>course.grade],['模块',course=>course.module],
    ['学生水平',course=>course.studentLevel||course.studentResult],
    ['授课模式',course=>course.mode],['校区',course=>course.campus],
    ['课时',course=>course.hours],['历史授课老师',course=>course.historicalTeacher]
  ];
  const heading=showOrderName&&suborder
    ? `<div class="one-to-one-package-heading">${window.processingOrderDetail.renderPackageLabel(suborder.course)}</div>`
    : '';
  const metadata=suborder&&!showOrderName?`<dl class="detail-suborder-status">
    <div><dt>排课单状态</dt><dd>${esc(suborder.status||'--')}</dd></div>
    <div><dt>处理人</dt><dd>${esc(suborder.handler||'--')}</dd></div>
    <div><dt>完成时间</dt><dd>${esc(suborder.finished||'--')}</dd></div>
    ${suborder.status==='已驳回'?`<div class="detail-suborder-reason"><dt>驳回原因</dt><dd>${esc(suborder.rejectReason||'--')}</dd></div>`:''}
  </dl>`:'';
  return `<section class="detail-package-block">${heading}<div class="detail-package-table-scroll"><table><thead><tr>${fields.map(([label])=>`<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${courses.map(course=>`<tr>${fields.map(([,read])=>{const value=read(course)||'--';return `<td title="${esc(value)}">${esc(value)}</td>`}).join('')}</tr>`).join('')||'<tr><td colspan="9">暂无课程</td></tr>'}</tbody></table></div>${metadata}</section>`;
}
function orderInfoSubmission(order){
  const firstSample=!order.submission&&order.id===1;
  return order.submission||(firstSample?{
    start:'2026-11-02',end:'2026-11-18',type:'此科目新排',time:'模糊排课',requirement:'时间要求字段',
    extra:{progress:'校内进度字段',examDate:'2026-11-02',courseNote:'课程备注字段',teacherStyles:['风趣幽默'],teacherGender:'都可以'}
  }:{start:order.start,endMode:'SPECIFIED_DATE'});
}
function renderOrderInfo(order){
  const submission=orderInfoSubmission(order);
  const field=([label,value,{compact,attachment,history}={}])=>{
    if(history)return value;
    const shown=attachment&&value&&value!=='--'? `<span class="order-info-attachment">♧ ${esc(value)}</span>`:esc(value||'--');
    return `<div class="order-info-field${compact?'':' wide'}"><span class="order-info-label">${esc(label)}</span><span class="order-info-colon">:</span><span class="order-info-value">${shown}</span></div>`;
  };
  const groups=window.orderAnalysisSummary.fieldGroups({submission,supplements:order.supplements});
  $('detailOrderInfo').innerHTML=groups.map(({title,fields})=>
    `<section class="drawer-card order-info-card"><div class="drawer-card-title"><strong>${title}</strong></div><div class="order-info-grid">${fields.map(field).join('')}</div></section>`).join('');
}
const selectedOrderConsultIds=new Set();
function linkedOrderConsults(order){
  const catalog=window.salesConsultBridge?.list()||[];
  return catalog.filter(item=>(item.linkedOrderIds||[]).some(id=>String(id)===String(order.id))||order.consultId===item.id);
}
function renderOrderConsultCard(order){
  const linked=linkedOrderConsults(order);
  $('orderConsultBody').innerHTML=linked.length?linked.map(item=>`<button type="button" class="order-consult-plan" data-order-consult="${esc(item.id)}">${esc(item.name)}</button>`).join(''):'<span class="order-consult-empty">暂无关联售前咨单</span>';
}
function closeOrderConsultModal(){
  $('orderConsultModal').hidden=true;
  $('orderConsultModalBackdrop').hidden=true;
  selectedOrderConsultIds.clear();
}
function openOrderConsultModal(title,content,footer=''){
  $('orderConsultModalTitle').textContent=title;
  $('orderConsultModalContent').innerHTML=content;
  $('orderConsultModalFooter').innerHTML=footer;
  $('orderConsultModalBackdrop').hidden=false;
  $('orderConsultModal').hidden=false;
}
function orderConsultChoices(query=''){
  const term=query.trim().toLowerCase();
  const order=allOrders.find(item=>item.id===state.currentOrderId);
  const linked=order?linkedOrderConsults(order).map(item=>item.id):[];
  const choices=(window.salesConsultBridge?.list()||[]).filter(item=>['已完结','教务已完结','已完成'].includes(item.status)&&!linked.includes(item.id)&&(!term||(item.name+' '+item.customer).toLowerCase().includes(term)));
  $('confirmOrderConsultLink').disabled=!selectedOrderConsultIds.size;
  $('orderConsultChoices').innerHTML=choices.length?choices.map(item=>`<label class="order-consult-choice"><input type="checkbox" name="orderConsultChoice" value="${esc(item.id)}" ${selectedOrderConsultIds.has(item.id)?'checked':''}><span>${esc(item.name)}</span><small>${esc(item.customer)}</small></label>`).join(''):'<p class="order-consult-modal-empty">暂无可关联的已完成售前咨单</p>';
}
function openOrderConsultLink(){
  selectedOrderConsultIds.clear();
  openOrderConsultModal('关联售前咨单','<input class="order-consult-search" id="orderConsultSearch" type="search" placeholder="搜索方案名称或客户姓名" aria-label="搜索售前咨单"><div class="order-consult-choices" id="orderConsultChoices"></div>','<button type="button" data-order-consult-cancel>取消</button><button type="button" class="primary" id="confirmOrderConsultLink" disabled>确认关联</button>');
  orderConsultChoices();
  $('orderConsultSearch').focus();
}
function weekdayOf(date){
  const parsed=new Date((date||'')+'T00:00:00');
  return Number.isNaN(parsed.getTime())?'--':['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][parsed.getDay()];
}
function orderConsultLessonRows(item){
  const lessons=item.status==='已完成'?(item.preview?.lessons||[]):[];
  return lessons.slice().sort((a,b)=>(a.date+' '+a.slot).localeCompare(b.date+' '+b.slot)).map(lesson=>{
    const course=item.courses?.[Number(lesson.courseIndex)]||{};
    const start=(lesson.slot||'08:20-10:20').split('-')[0];
    const minutes=Number(start.slice(0,2))*60+Number(start.slice(3,5))+Math.round((Number(lesson.durationHours)||2)*60);
    const end=String(Math.floor(minutes/60)%24).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    const courseName=course.name||[course.system,course.item,course.subject,course.board,course.grade].filter(Boolean).join('-');
    return `<tr><td>${esc((lesson.date||'')+' '+start+'—'+end)}</td><td>${esc(weekdayOf(lesson.date))}</td><td>${esc(courseName||'--')}</td><td>${esc(String(lesson.teacher||'--').replace(/\([^)]*\)/g,''))}</td><td>${esc(course.mode||'--')}</td><td>${esc((Number(lesson.durationHours)||2)+' 课时')}</td></tr>`;
  }).join('')||'<tr><td colspan="6" class="order-consult-modal-empty">暂无预排课程</td></tr>';
}
function openOrderConsultView(id){
  const item=window.salesConsultBridge?.get(id);
  if(!item){toast('未找到售前咨单');return}
  const transferFields=(item.transferFields||[]).map(([label,value])=>`<div class="full"><small>${esc(label)}</small><strong>${esc(value||'--')}</strong></div>`).join('');
  const content=`<section class="order-consult-view-section"><div class="order-consult-view-fields"><div><small>客户姓名</small><strong>${esc(item.customerDisplay||'--')}</strong></div><div><small>发起人</small><strong>${esc(item.initiatorDisplay||'--')}</strong></div><div><small>发起时间</small><strong>${esc(item.created||'--')}</strong></div>${transferFields}<div><small>处理时间</small><strong>${esc(item.processedAt||'--')}</strong></div></div></section><section class="order-consult-view-section"><h3>预排课表</h3><div class="order-consult-preplan-wrap"><table class="order-consult-preplan-table"><thead><tr><th>上课时间</th><th>星期</th><th>课程</th><th>授课老师</th><th>授课模式</th><th>课节时长</th></tr></thead><tbody>${orderConsultLessonRows(item)}</tbody></table></div></section>`;
  openOrderConsultModal('售前咨单',content,'<button type="button" data-order-consult-cancel>关闭</button>');
}
function showList(push=true){
  if(push)history.pushState({},'',location.pathname);
  state.currentOrderId=null;
  state.currentPackageIndex=undefined;
  renderList();
  closeOrderConsultModal();
  $('detailBackdrop').hidden=true;
  $('orderDrawer').hidden=true;
  document.body.style.overflow='';
}
function showDetail(id,push=true,packageNumber=null){
  const order=allOrders.find(o=>String(o.id)===String(id))||allOrders.flatMap(o=>window.packageOrderAssignment.detachedOrders({...o,orderNumber:orderNumber(o)})).find(o=>String(o.id)===String(id));
  if(!order){showList(false);return}
  const packages=packagesForList(order);
  const packageIndex=packageNumber===null?undefined:Number(packageNumber)-1;
  if(packageIndex!==undefined&&!packages[packageIndex]){showList(false);return}
  state.currentOrderId=order.id;
  state.currentPackageIndex=packageIndex;
  if(push)history.pushState({},'',orderDetailHref({...order,packageIndex}));
  $('drawerTitle').textContent=order.type==='自组班排课单'?'自组班排课单详情':packages.length>1&&packageIndex===undefined?'组合排课单详情':'1v1排课单详情';
  const student=new Map(studentInfo(order));
  const studentLabels=[['学生姓名','姓名'],['学生编号','学生编号'],['性别','性别'],['出生日期','出生日期'],['登记年龄','登记年龄'],['学生手机','学生手机'],['学生微信','学生微信'],['学生邮箱','学生邮箱'],['在读学校','在读学校'],['在读年级','在读年级']];
  $('studentFields').innerHTML=studentLabels.map(([label,key])=>`<div class="student-field"><div class="student-field-label">${esc(label)}</div><div class="student-field-value">${esc(student.get(key)||'--')}</div></div>`).join('');
  renderOrderConsultCard(order);
  const detailPackages=displayPackages(order);
  const remaining=window.packageOrderAssignment.children(order);
  const shownPackages=packageIndex===undefined?(remaining.length?remaining.map(child=>detailPackages[child.packageIndex]):detailPackages):[detailPackages[packageIndex]];
  const combinedDetail=packages.length>1&&packageIndex===undefined;
  const childDetail=packages.length>1&&packageIndex!==undefined?suborderForPackage(order,packageIndex):null;
  $('detailPackagesTitle').textContent=combinedDetail?'排课单信息':'课程信息';
  const combinedOrderInfo=$('salesCombinedOrderInfo');
  combinedOrderInfo.querySelector('strong').textContent=childDetail?.combinedOrderName||'';
  const detailOrder=childDetail||(combinedDetail?window.packageOrderAssignment.summarize(order):window.packageOrderAssignment.apply(order));
  const changeDetail=window.processingOrderDetail.isSalesClassChange(detailOrder);
  const styledChange=window.processingOrderDetail.usesStyledChangeLayout(detailOrder);
  const isSelfClass=Boolean(detailOrder.submission?.selfClass||detailOrder.type==='自组班排课单');
  const selfClassView=isSelfClass?window.processingOrderDetail.renderSelfClassOrder(detailOrder):null;
  const oneToOne=/^1v1排课单$/i.test(detailOrder.type||'')&&!isSelfClass;
  combinedOrderInfo.hidden=!childDetail?.combinedOrderName;
  const orderDrawer=$('orderDrawer');
  const detailInfo=$('detailOrderInfo');
  orderDrawer.classList.toggle('self-class-detail',isSelfClass);
  orderDrawer.classList.toggle('sales-one-to-one-detail',oneToOne);
  const transferRecord=$('salesOrderTransferRecord');
  const transferMarkup=oneToOne?window.processingOrderDetail.renderTransferRecord(detailOrder):'';
  transferRecord.hidden=!transferMarkup;
  transferRecord.innerHTML=transferMarkup;
  orderDrawer.classList.toggle('is-styled-change-layout',styledChange);
  $('studentFields').classList.toggle('self-class-detail-class-fields',isSelfClass);
  detailInfo.classList.toggle('self-class-detail-content',isSelfClass);
  orderDrawer.querySelector('.student-card-header strong').textContent=isSelfClass||oneToOne?'班级信息':'学生信息';
  $('orderConsultBody').closest('.order-consult-card').hidden=window.packageOrderAssignment.linkedPlanKind(detailOrder)!=='consult';
  if(selfClassView)$('studentFields').innerHTML=selfClassView.classFields;
  if(oneToOne){
    const sidebar=window.processingOrderDetail.renderOneToOneSidebar(detailOrder,{
      change:changeDetail,student:{
        name:student.get('姓名'),gender:student.get('性别'),phone:student.get('学生手机'),
        wechat:student.get('学生微信'),school:student.get('在读学校')
      }
    });
    $('studentFields').innerHTML=`<div class="educator-detail-classes">${sidebar.classFields}</div>
      <div class="educator-detail-student">${sidebar.studentFields}</div>`;
  }
  if(changeDetail){
    $('drawerTitle').textContent=combinedDetail?'组合排课单详情':isSelfClass?'自组班变更排课单详情':'1V1变更排课单详情';
  }
  const completed=detailOrder.status==='已完成'||detailOrder.status==='已完结';
  const processing=combinedDetail?!completed:['待分配','处理中'].includes(detailOrder.status);
  const showSchedule=completed||!processing&&detailOrder.status==='处理中';
  const processingDetail=$('salesProcessingOrderDetail');
  const unifiedDetail=window.processingOrderDetail.usesNewOneToOneDetail(detailOrder);
  processingDetail.hidden=!unifiedDetail&&!changeDetail&&(isSelfClass||!(processing||showSchedule));
  $('salesDetailCourseCard').hidden=unifiedDetail||isSelfClass||changeDetail||processing||completed;
  const packageHeading=child=>window.processingOrderDetail.renderPackageLabel(child.course);
  if(changeDetail){
    processingDetail.innerHTML=window.processingOrderDetail.renderClassChange(detailOrder,{packageHeading});
  }else if(unifiedDetail){
    processingDetail.innerHTML=window.processingOrderDetail.renderNewOneToOneDetail(
      {...detailOrder,submission:orderInfoSubmission(detailOrder)},shownPackages,{packageHeading});
  }else if(isSelfClass){
    processingDetail.replaceChildren();
  }else if(processing) {
    const grouped=combinedDetail?shownPackages.map((pack,index)=>packageCourseTable(
      pack,remaining[index],{showOrderName:true}
    )).join(''):'';
    processingDetail.innerHTML=window.processingOrderDetail.render(detailOrder,shownPackages,grouped,{showStamp:false});
  } else if(showSchedule) {
    const orders=combinedDetail?detailOrder.childOrders:[detailOrder];
    processingDetail.innerHTML=window.processingOrderDetail.renderScheduleCard(detailOrder,orders,combinedDetail?null:shownPackages,{showStamp:false});
  } else processingDetail.replaceChildren();
  if(!$('salesDetailCourseCard').hidden) {
    $('detailPackages').innerHTML=shownPackages.map((pack,index)=>packageCourseTable(
      pack,combinedDetail?remaining[index]:childDetail,{showOrderName:combinedDetail}
    )).join('');
  }
  if(changeDetail||unifiedDetail)detailInfo.replaceChildren();
  else if(selfClassView)detailInfo.innerHTML=selfClassView.content;
  else renderOrderInfo(detailOrder);
  $('detailBackdrop').hidden=false;
  $('orderDrawer').hidden=false;
  document.body.style.overflow='hidden';
  $('closeOrderDrawer').focus();
}
document.querySelectorAll('.tab').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(tab=>{tab.classList.toggle('current',tab===button);tab.setAttribute('aria-selected',tab===button)});state.tab=button.dataset.tab;state.page=1;renderList()}));
$('applyFilters').onclick=()=>{readFilters();state.page=1;renderList()};$('resetFilters').onclick=()=>{document.querySelectorAll('.filters input').forEach(input=>{input.value='';input.type='text'});document.querySelectorAll('.filters select').forEach(select=>select.value='');readFilters();state.page=1;renderList()};$('pageSize').onchange=()=>{state.size=Number($('pageSize').value);state.page=1;renderList()};$('prevPage').onclick=()=>{state.page--;renderList()};$('nextPage').onclick=()=>{state.page++;renderList()};$('jumpPage').onchange=()=>{state.page=Number($('jumpPage').value)||1;renderList()};$('pageNumbers').onclick=e=>{const button=e.target.closest('[data-page]');if(button){state.page=Number(button.dataset.page);renderList()}};$('orderRows').onclick=e=>{const draftLink=e.target.closest('[data-order],[data-action]');if(draftLink){const id=Number(draftLink.dataset.order??draftLink.dataset.action);if(pendingSubmissions.some(draft=>draft.savedForLater&&draft.id===id)){e.preventDefault();openAiPrecheck(id);return}}const order=e.target.closest('[data-order]');if(order){e.preventDefault();showDetail(order.dataset.order,true,new URL(order.href).searchParams.get("package"));return}const action=e.target.closest('[data-action]');if(action){e.preventDefault();toast('重新申请入口将在后续页面中补充')}};document.querySelector('.table-settings').onclick=()=>toast('表格设置入口示意');function readOrderRoute(){
  const params=new URLSearchParams(location.search);
  if(params.has('order'))showDetail(params.get('order'),false,params.get('package'));
  else showList(false);
}
window.addEventListener('popstate',readOrderRoute);
window.addEventListener('storage',event=>{
  if(event.key!=='teacher-scheduling-v32-educator-assignments')return;
  if(state.currentOrderId!=null)readOrderRoute();
  else renderList();
});
window.addEventListener('class-change-orders-updated',()=>{
  refreshClassChangeOrders();
  if(String(state.currentOrderId).startsWith('change-'))readOrderRoute();
  else renderList();
});
const individualSalesStatusOptions=$('statusFilter').innerHTML;
function setOrderListMode(mode){
  state.orderMode=mode;
  state.page=1;
  const statusFilter=$('statusFilter');
  const previousStatus=statusFilter.value;
  statusFilter.innerHTML=mode==='combined'?'<option value="">请选择</option><option>待分配</option><option>处理中</option><option>已驳回</option><option>已完成</option>':individualSalesStatusOptions;
  statusFilter.value=[...statusFilter.options].some(option=>option.value===previousStatus)?previousStatus:'';
  state.filters.status=statusFilter.value;
  for(const option of $('salesOrderListMode').querySelectorAll('button')){
    option.setAttribute('aria-pressed',option.dataset.orderMode===mode);
  }
}
$('salesOrderListMode').addEventListener('click',event=>{
  const button=event.target.closest('[data-order-mode]');
  if(!button||button.dataset.orderMode===state.orderMode)return;
  setOrderListMode(button.dataset.orderMode);
  renderList();
});
readFilters();
renderList();
if(new URLSearchParams(location.search).has('order'))readOrderRoute();

$('closeOrderDrawer').onclick=()=>showList();
$('orderConsultLinkButton').onclick=openOrderConsultLink;
$('orderConsultBody').addEventListener('click',event=>{const button=event.target.closest('[data-order-consult]');if(button)openOrderConsultView(button.dataset.orderConsult)});
$('orderConsultModalClose').onclick=closeOrderConsultModal;
$('orderConsultModalBackdrop').onclick=closeOrderConsultModal;
$('orderConsultModalContent').addEventListener('input',event=>{if(event.target.id==='orderConsultSearch')orderConsultChoices(event.target.value)});
$('orderConsultModalContent').addEventListener('change',event=>{if(event.target.name==='orderConsultChoice'){
  if(event.target.checked)selectedOrderConsultIds.add(event.target.value);
  else selectedOrderConsultIds.delete(event.target.value);
  $('confirmOrderConsultLink').disabled=!selectedOrderConsultIds.size;
}});
$('orderConsultModalFooter').addEventListener('click',event=>{
  if(event.target.closest('[data-order-consult-cancel]')){closeOrderConsultModal();return}
  if(event.target.id!=='confirmOrderConsultLink'||!selectedOrderConsultIds.size)return;
  if(window.salesConsultBridge?.associateMany([...selectedOrderConsultIds],state.currentOrderId)){
    const order=allOrders.find(item=>item.id===state.currentOrderId);
    renderOrderConsultCard(order);closeOrderConsultModal();toast('已关联售前咨单');
  }else toast('关联失败，请重试');
});
window.addEventListener('sales-consult-ready',()=>{const order=allOrders.find(item=>item.id===state.currentOrderId);if(order)renderOrderConsultCard(order)});
function educatorWorkspaceHref(order){
  return order?.submission?`educator/index.html?v=20261110g#flow-order=${encodeURIComponent(JSON.stringify(order))}`:'educator/index.html?v=20261110g';
}
$('educatorWorkspaceTab').onclick=event=>{
  const order=allOrders.find(item=>item.id===state.currentOrderId&&item.submission);
  if(order?.submission){
    event.preventDefault();
    const child=state.currentPackageIndex===undefined?null:suborderForPackage(order,state.currentPackageIndex);
    location.href=educatorWorkspaceHref(child||order);
  }
};
$('detailBackdrop').onclick=()=>showList();
window.addEventListener('keydown',event=>{if(event.key!=='Escape')return;if(!$('orderConsultModal').hidden)closeOrderConsultModal();else if(!$('orderDrawer').hidden)showList()});

let formalConsultSupplements=[];
function setFormalConsultRequirements({text='',supplements=[]}={},other=''){
  formalConsultSupplements=supplements;
  $('createRequirement').value=text;
  $('createRequirementCount').textContent=text.length+'/500';
  $('createOtherRequirement').value=other||'';
  $('createOtherRequirement').dispatchEvent(new Event('input'));
  const host=$('createConsultTimeSupplements');
  host.hidden=!supplements.length;
  host.innerHTML=window.orderAnalysisSummary.inheritedSupplementsMarkup(supplements);
}
$('createConsultTimeSupplements').addEventListener('click',event=>{
  const remove=event.target.closest('[data-remove-inherited-supplement]');
  if(!remove)return;
  remove.closest('[data-inherited-supplement]').remove();
  $('createConsultTimeSupplements').hidden=!$('createConsultTimeSupplements').children.length;
});
function openCreateOrder(){
  $('createOrderPage').hidden=false;
  document.body.style.overflow='hidden';
  if(!window.createOrderDetails?.studentNumber()){
    if(homeroomOrderEmbed){
      window.createOrderDetails?.setStudentName('授课反馈产品验收','VA100078710');
      $('createOrderForm').querySelector('.create-type-row select').value='此科目续排';
    }else{
      window.createOrderDetails?.setStudentName('刘大礼','VA100012345');
      window.createOrderPackages?.seedReferenceDemo();
    }
  }
  $('closeCreateOrder').focus();
}
function closeCreateOrder(){
  $('createOrderPage').hidden=true;
  window.clearPendingConsultId?.();
  setFormalConsultRequirements();
  window.createOrderPackages?.reset();
  window.createOrderDetails?.reset();
  document.querySelector('input[name="timeRequirement"][value="vague"]').checked=true;
  document.querySelectorAll('input[name="createPreciseWeekday"],input[name="createPreciseSlot"]').forEach(input=>input.checked=false);
  $('createCustomTimeRows').replaceChildren();
  syncCreateTimeRequirement();
  document.body.style.overflow=$('orderDrawer').hidden?'':'hidden';
}
function syncCreateTimeRequirement(){
  $('createPreciseOptions').hidden=document.querySelector('input[name="timeRequirement"]:checked').value!=='precise';
}
document.querySelectorAll('input[name="timeRequirement"]').forEach(input=>input.addEventListener('change',syncCreateTimeRequirement));
$('createAddCustomTime').addEventListener('click',()=>{
  const row=document.createElement('div');
  row.className='create-custom-time-row';
  row.innerHTML='<span>其它时间：</span><input type="time" step="900" aria-label="其它时间开始"><span>至</span><input type="time" step="900" aria-label="其它时间结束"><button type="button" aria-label="移除其它时间">移除</button>';
  row.querySelector('button').addEventListener('click',()=>row.remove());
  $('createCustomTimeRows').append(row);
  row.querySelector('input').focus();
});
syncCreateTimeRequirement();
function validateCreatePreciseTime(){
  if(document.querySelector('input[name="timeRequirement"]:checked').value!=='precise')return true;
  const standard=[...document.querySelectorAll('input[name="createPreciseSlot"]:checked')];
  const custom=[...$('createCustomTimeRows').querySelectorAll('.create-custom-time-row')];
  if(!standard.length&&!custom.length){toast('请选择上课时间或添加其它时间');return false}
  for(const row of custom){
    const [start,end]=[...row.querySelectorAll('input')].map(input=>input.value);
    const minutes=time=>{const [h,m]=time.split(':').map(Number);return h*60+m};
    if(!start||!end||minutes(end)<=minutes(start)||((minutes(end)-minutes(start))%15)!==0){
      toast('其它时间须填写同一天的起止时间，时长为15分钟的整数倍');return false;
    }
  }
  return true;
}
function syncCreateEndMode(){
  const specified=$('createEndMode').value==='SPECIFIED_DATE';
  document.querySelectorAll('[data-create-end-mode]').forEach(button=>{
    const active=button.dataset.createEndMode===$('createEndMode').value;
    button.classList.toggle('is-active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  $('createEndDateRow').hidden=!specified;
  $('createEndDate').required=specified;
  $('createEndDate').min=$('createStartDate').value;
  if(!specified)$('createEndDate').value='';
}
document.querySelectorAll('[data-create-end-mode]').forEach(button=>button.addEventListener('click',()=>{
  $('createEndMode').value=button.dataset.createEndMode;
  $('createEndMode').dispatchEvent(new Event('change'));
}));
$('createEndMode').addEventListener('change',syncCreateEndMode);
$('createStartDate').addEventListener('change',syncCreateEndMode);
syncCreateEndMode();
$('createOrder').onclick=openCreateOrder;
function cancelCreateOrder(){
  closeCreateOrder();
  if(homeroomOrderEmbed)notifyHomeroomOrder('homeroom-order-close');
}
$('closeCreateOrder').onclick=cancelCreateOrder;
$('cancelCreateOrder').onclick=cancelCreateOrder;
function validateCreateForm(){
  if($('createEndMode').value==='SPECIFIED_DATE'&&(!$('createEndDate').value||$('createEndDate').value<$('createStartDate').value)){
    toast('请选择不早于开课日期的结课日期');
    $('createEndDate').focus();
    return false;
  }
  if(isHomeroomSelfScheduling()){
    if(!window.createOrderDetails?.studentNumber()){
      toast('请从搜索结果中选择学生');
      $('createStudentSearch').focus();
      return false;
    }
    return window.createOrderPackages.validate();
  }
  return !!window.createOrderDetails?.validate()&&!!window.createOrderPackages?.validate()&&validateCreatePreciseTime();
}
function isHomeroomSelfScheduling(){return $('createOrderForm').dataset.handler==='self'}

if(homeroomOrderEmbed&&!batchReplanForm){
  const handler=$('createHandler');
  function setOrderHandler(mode){
    $('createOrderForm').dataset.handler=mode;
    $('createHomeroomOwner').hidden=mode!=='self';
    for(const button of handler.querySelectorAll('button')){
      button.setAttribute('aria-pressed',button.dataset.orderHandler===mode);
    }
    window.createOrderPackages?.refreshHistory();
  }
  handler.hidden=false;
  handler.addEventListener('click',event=>{
    const button=event.target.closest('[data-order-handler]');
    if(button)setOrderHandler(button.dataset.orderHandler);
  });
  setOrderHandler('self');
}

$('createOrderForm').onsubmit=event=>{
  event.preventDefault();
  if(!validateCreateForm())return;
  const submitted=readCreateOrder();
  if(batchReplanForm){
    notifyHomeroomOrder('homeroom-batch-replan-submit',submitted);
    return;
  }
  if(isHomeroomSelfScheduling()){
    if(createDemoOrder(submitted))cancelCreateOrder();
    return;
  }
  submitted.consultId=window.getPendingConsultId?.()||null;
  const consultPreplanId=window.getPendingConsultPreplanId?.();
  if(consultPreplanId)submitted.consultPreplanId=consultPreplanId;
  submitOrderForPrecheck(submitted);
};
const isSalesNewOneToOne=submission=>!homeroomOrderEmbed&&!submission.salesClassChange&&!submission.selfClass;
const isHomeroomEducatorSubmission=submission=>homeroomOrderEmbed&&submission.schedulingHandler==='educator';
function finishPrecheckSubmission(draft,order){
  pendingSubmissions=pendingSubmissions.filter(item=>item!==draft);
  savePendingSubmissions();
  if(activeFormDraftId===draft.id){closeCreateOrder();activeFormDraftId=null;}
  if(isHomeroomEducatorSubmission(order.submission)){
    closeAiPrecheck();
    return;
  }
  showList(false);
  ['orderNumberFilter','orderNameFilter','typeFilter','attributeFilter','statusFilter','createdFrom','createdTo','startFrom','startTo'].forEach(id=>$(id).value='');
  readFilters();state.page=1;renderList();
  if(isSalesNewOneToOne(draft.submission)||draft.submission.salesClassChange){
    closeAiPrecheck();
    toast(draft.submission.salesClassChange?'变更排课单提交成功':'排课单提交成功');
  }else if(activeAnalysisOrderId===draft.id&&!$('aiPrecheckDrawer').hidden){
    activeAnalysisOrderId=null;
    setAiPrecheckMode('success',order);
  }
  updateAiPrecheckFab();
}
async function submitOrderForPrecheck(submitted){
  const draft={id:-Date.now(),course:courseNameForSubmission(submitted),created:currentTimestamp(),status:'待提交',submission:submitted,originalSubmission:JSON.parse(JSON.stringify(submitted)),supplements:submitted.consultTimeSupplements||[]};
  if(submitted.salesClassChange){
    draft.changeOrderId=createDemoOrder(submitted,draft.supplements,[],draft.originalSubmission,null,{analysisStatus:'PENDING'}).id;
  }
  pendingSubmissions.push(draft);
  if(draft.changeOrderId)savePendingSubmissions();
  activeFormDraftId=submitted.salesClassChange?null:draft.id;
  const demo=window.orderAnalysisSummary;
  const example=demo.demoAnalysisMatch(submitted.salesClassChange?'change':'schedule',
    demo.latestAnalysisRequirement(submitted.requirement,draft.supplements));
  if(window.requestSchedulingAnalysis&&!example){
    openAiPrecheckLoading(draft);
    let result;
    try{
      result=await requestOrderAnalysis(submitted,draft.supplements,draft.id);
    }catch(error){
      if(error.code==='ARK_REQUEST_FAILED')draft.requestError=error.message;
      else draft.precheckIssues=[{category:'time',text:error.message}];
    }
    if(!pendingSubmissions.includes(draft))return;
    if(result&&!result.issues.length){
      const order=createDemoOrder({...submitted,...result.dateRange},draft.supplements,[],null,result.strategy,{changeOrderId:draft.changeOrderId});
      if(order)finishPrecheckSubmission(draft,order);
      else closeAiPrecheck();
      return;
    }
    if(result){
      draft.precheckIssues=result.issues;
      if(draft.changeOrderId)window.classChangeOrders.update(draft.changeOrderId,{strategyAnalysis:{status:'BUSINESS_FAILED',questions:result.issues}});
    }
    savePendingSubmissions();
    if(activeAnalysisOrderId===draft.id&&!$('aiPrecheckDrawer').hidden){
      activeAnalysisOrderId=null;
      setAiPrecheckMode('issues',draft);
      refreshAiPrecheckList(draft.id);
    }else updateAiPrecheckFab();
    return;
  }
  if(submitted.salesClassChange||isSalesNewOneToOne(submitted)&&!/超时|延迟返回/.test(submitted.requirement)){
    const {issues,strategy}=analyzeDemoOrderStrategy(submitted);
    if(!issues.length){
      const order=createDemoOrder(submitted,draft.supplements,[],null,strategy,{changeOrderId:draft.changeOrderId});
      if(order)finishPrecheckSubmission(draft,order);
      else{
        pendingSubmissions=pendingSubmissions.filter(item=>item!==draft);
        activeFormDraftId=null;
      }
    }else{
      draft.precheckIssues=issues;
      if(draft.changeOrderId)window.classChangeOrders.update(draft.changeOrderId,{strategyAnalysis:{status:'BUSINESS_FAILED',questions:issues}});
      savePendingSubmissions();
      openAiPrecheck(draft.id);
    }
    return;
  }
  openAiPrecheckLoading(draft);
  setTimeout(()=>{
    if(pendingSubmissions.includes(draft)&&draft.precheckIssues===undefined&&activeAnalysisOrderId===draft.id&&!$('aiPrecheckDrawer').hidden&&$('aiPrecheckDrawer').dataset.mode==='loading'){
      $('deferAiPrecheck').hidden=false;
    }
  },60000);
  setTimeout(()=>{
    if(!pendingSubmissions.includes(draft))return;
    const {issues,strategy}=analyzeDemoOrderStrategy(submitted);
    draft.precheckIssues=issues;
    if(!issues.length){
      const order=createDemoOrder(submitted,draft.supplements,[],null,strategy,{changeOrderId:draft.changeOrderId});
      if(!order){
        activeAnalysisOrderId=null;
        closeAiPrecheck();
        return;
      }
      finishPrecheckSubmission(draft,order);
      return;
    }
    if(draft.changeOrderId)window.classChangeOrders.update(draft.changeOrderId,{strategyAnalysis:{status:'BUSINESS_FAILED',questions:issues}});
    savePendingSubmissions();
    if(activeAnalysisOrderId===draft.id&&!$('aiPrecheckDrawer').hidden&&$('aiPrecheckDrawer').dataset.mode==='loading'){
      activeAnalysisOrderId=null;
      setAiPrecheckMode('issues');refreshAiPrecheckList(draft.id);
    }else updateAiPrecheckFab();
  },/超时|延迟返回/.test(submitted.requirement)?90000:1600);
}
window.submitOrderForPrecheck=submitOrderForPrecheck;
$('createRequirement').oninput=event=>{
  $('createRequirementCount').textContent=`${event.target.value.length}/500`;
};
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('createOrderPage').hidden&&$('aiPrecheckDrawer').hidden){
    event.stopPropagation();
    cancelCreateOrder();
  }
});

let activePrecheckOrderId=null;
let activeAnalysisOrderId=null;
let activeFormDraftId=null;
function hydrateCreateOrder(submission){
  window.createOrderDetails?.setFromSubmission(submission);
  window.createOrderPackages?.setFromPackages(submission.packages||[],submission.blankPackageCount??(submission.packages?.length?1:0));
  $('createStartDate').value=submission.start||'';
  $('createEndMode').value=submission.endMode||'FINISH_ALL';
  $('createEndDate').value=submission.end||'';
  syncCreateEndMode();
  $('createEndDate').value=submission.end||'';
  $('createOrderForm').querySelector('.create-type-row select').value=submission.type||'';
  const precise=!!submission.preciseTime;
  $('createOrderForm').querySelector(`input[name="timeRequirement"][value="${precise?'precise':'vague'}"]`).checked=true;
  syncCreateTimeRequirement();
  setFormalConsultRequirements({text:submission.originalTimeRequirement??submission.requirement??'',supplements:submission.consultTimeSupplements||[]},window.orderAnalysisSummary.otherRequirements(submission).text);
  document.querySelectorAll('input[name="createPreciseWeekday"]').forEach(input=>input.checked=!!submission.preciseTime?.weekdays?.includes(Number(input.value)));
  document.querySelectorAll('input[name="createPreciseSlot"]').forEach(input=>input.checked=!!submission.preciseTime?.slots?.includes(input.value));
  $('createCustomTimeRows').replaceChildren();
  for(const [start,end] of submission.preciseTime?.custom||[]){
    $('createAddCustomTime').click();
    const row=$('createCustomTimeRows').lastElementChild;
    const inputs=row.querySelectorAll('input');
    inputs[0].value=start;inputs[1].value=end;
  }
}
function renderAiPrecheckReadOnly(draft,hideCreate=true){
  const summary=$('aiPrecheckLeft');
  const previousScroll=summary.scrollTop;
  const change=draft?.submission?.salesClassChange;
  $('submitAiPrecheckReply').textContent=draft?.requestError?'重试智能分析':change?'发起变更':'发起排课';
  summary.innerHTML=change
    ?window.processingOrderDetail.renderChangeAnalysis({...draft,change,type:change.orderType||'1V1排课单',attribute:'变更排课单'})
    :window.orderAnalysisSummary.render(homeroomOrderEmbed?{...draft,source:'homeroom'}:draft);
  summary.scrollTop=previousScroll;
  if(hideCreate)$('createOrderPage').hidden=true;
}
function setAiPrecheckMode(mode,order){
  const drawer=$('aiPrecheckDrawer');
  const wasLoading=drawer.dataset.mode==='loading';
  window.analysisMotion.cancelSuccessClose(drawer);
  drawer.dataset.mode=mode;
  const requestFailed=mode==='issues'&&(order||pendingSubmissions.find(draft=>draft.id===activePrecheckOrderId))?.requestError;
  const status=mode==='success'?'已通过':mode==='issues'?(requestFailed?'调用失败':'待补充'):'待分析';
  const heading=$('aiPrecheckResultHeading');
  heading.innerHTML=`<h2>智能分析结果</h2>${window.orderAnalysisSummary.analysisStatusMarkup(status)}`;
  if(mode==='success'&&order){
    renderAiPrecheckReadOnly(order);
    renderAiPrecheck(order,[]);
    $('aiPrecheckReply').value='';
    $('aiPrecheckReplyCount').textContent='0/1000';
  }
  if(mode==='loading')window.analysisMotion.startAnalysis(drawer,{
    layer:$('aiPrecheckLoading'),header:drawer.firstElementChild,surface:[$('aiPrecheckBody'),$('aiPrecheckFooter')]
  });
  else if(mode==='success'){
    window.analysisMotion.stop(drawer,false);
  }
  else if(wasLoading){
    window.analysisMotion.stop(drawer);
    requestAnimationFrame(()=>window.analysisMotion.reveal(drawer,'.analysis-followup'));
  }
}
function openPrecheckStrategyReview(order){
  const dialog=document.createElement('dialog');
  dialog.className='analysis-review-frame';
  dialog.setAttribute('aria-label','查看排课要求');
  const frame=document.createElement('iframe');
  frame.title='查看排课要求';
  frame.src=`educator/index.html?analysis-review=1#flow-order=${encodeURIComponent(JSON.stringify(order))}`;
  dialog.append(frame);
  document.body.append(dialog);
  const close=event=>{
    if(event.source===frame.contentWindow&&event.origin===location.origin&&event.data?.kind==='analysis-review-close')dialog.close();
  };
  window.addEventListener('message',close);
  dialog.addEventListener('close',()=>{
    window.removeEventListener('message',close);
    dialog.remove();
  },{once:true});
  dialog.showModal();
}
$('closeAiPrecheckSuccess').onclick=()=>closeAiPrecheck();
function openAiPrecheckLoading(order){
  activeAnalysisOrderId=order.id;
  $('deferAiPrecheck').hidden=true;
  $('aiPrecheckBackdrop').hidden=false;
  $('aiPrecheckDrawer').hidden=false;
  if(homeroomOrderEmbed)notifyHomeroomOrder('homeroom-drawer-open');
  renderAiPrecheckReadOnly(order,false);
  setAiPrecheckMode('loading');
  document.body.style.overflow='hidden';
}
function currentTimestamp(){
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}
function courseNameForSubmission(submission){
  const change=submission.salesClassChange;
  if(change)return window.packageOrderAssignment.changeOrderName(change.originalOrderName||change.className);
  if(submission.selfClass){
    const {system,item,classType}=submission.selfClass;
    return [submission.student,system,item,submission.courses.map(course=>course.subject||course.name).join('&'),classType,'新增'].filter(Boolean).join('-');
  }
  const packages=packagesForList({submission});
  if(packages.length>1) return window.packageOrderAssignment.combinedName(submission);
  if(packages.length===1) return window.packageOrderAssignment.packageName(submission,packages[0]);
  return window.packageOrderAssignment.packageName(submission,{courses:submission.courses});
}
function createDemoOrder(submission,supplements=[],precheckIssues='',originalSubmission=null,strategy=null,{changeOrderId,analysisStatus}={}){
  const change=submission.salesClassChange;
  if(change&&strategy){
    submission={...submission,start:strategy.start,end:strategy.end,endMode:strategy.end?'SPECIFIED_DATE':'FINISH_ALL'};
  }
  const order={
    id:change?(changeOrderId||window.classChangeOrders.id()):homeroomOrderEmbed?'homeroom-'+crypto.randomUUID():nextOrderId++,
    source:homeroomOrderEmbed?'homeroom':'advisor',
    course:courseNameForSubmission(submission),
    created:currentTimestamp(),type:submission.selfClass?'自组班排课单':'1V1排课单',attribute:'新增排课单',handler:'李春玲',
    status:'处理中',finished:'--',applicant:'李春玲',start:submission.start,submission,supplements,precheckIssues,originalSubmission,
    strategyAnalysis:{status:analysisStatus||'SUCCESS',...(strategy?{strategy}:{})}
  };
  if(change)Object.assign(order,{
    type:change.orderType||order.type,attribute:'变更排课单',change,
    classNumber:change.classNumber,className:change.className,classTeacher:change.classTeacher,classOwner:change.classOwner,
    strategyAnalysis:{status:'NOT_STARTED'}
  });
  Object.assign(order,window.packageOrderAssignment.initialRouting(order));
  if(homeroomOrderEmbed&&submission.schedulingHandler==='self')order.strategyAnalysis={status:'NOT_STARTED'};
  if(change){
    if(analysisStatus==='PENDING'){
      order.strategyAnalysis={status:analysisStatus};
      order.status='待提交';
    }
    const existing=window.classChangeOrders.read().find(item=>item.id===order.id);
    if(existing)order.created=existing.created;
    window.classChangeOrders.save(order);
    return order;
  }
  if(homeroomOrderEmbed){
    const key='teacher-scheduling-v3-homeroom-educator-orders';
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'[]');
      localStorage.setItem(key,JSON.stringify([order,...(Array.isArray(saved)?saved:[])]));
    }catch{
      toast('排课单保存失败，请重试');
      return null;
    }
    const suborders=packagesForList(order).map(pack=>({
      name:window.packageOrderAssignment.packageName(submission,pack),
      packageName:pack.name,
      courses:pack.courses
    }));
    notifyHomeroomOrder('homeroom-order-created',{...order,suborders});
    return order;
  }
  if(submission.selfClass)window.registerSelfClassOrder?.(order);
  allOrders.unshift(order);
  setOrderListMode(packagesForList(order).length>1?'combined':'individual');
  saveDemoOrders();
  document.dispatchEvent(new CustomEvent('formal-order-created',{detail:{order}}));
  return order;
}
function readCreateOrder(){
  const form=$('createOrderForm');
  const homeroomEducator=homeroomOrderEmbed&&form.dataset.handler==='educator';
  const details=window.createOrderDetails?.read()||{};
  const blankPackageCount=[...form.querySelectorAll('[data-package-group]')].filter(group=>!group.querySelector('.course-package-line select').value).length;
  const packages=[...form.querySelectorAll('[data-package-group]')].filter(group=>group.querySelector('.course-package-line select').value).map(group=>{
    const name=group.querySelector('.course-package-line select').value;
    const meta=window.createOrderPackages.packageMeta(name);
    const courses=[...group.querySelectorAll('.create-course-table tbody tr')].map(row=>{
      const cells=row.querySelectorAll('td');
      const base=row.createCourseData||row.consultCourse||{};
      const subject=cells[0].textContent.trim();
      const historical=batchReplanForm?batchReplanHistory(name,base):isHomeroomSelfScheduling()?window.createOrderPackages.getHistoricalCourse(name,base):null;
      return {...base,
        package:name,name:subject,subject,
        system:meta.system||base.system||'英联邦学科',item:meta.item||base.item||'ALEVEL',
        classType:base.classType||'1v1',
        board:cells[1].textContent.trim(),grade:cells[2].textContent.trim(),
        module:cells[3].querySelector('select')?.value??cells[3].textContent.trim(),
        studentLevel:homeroomEducator?'':cells[4].querySelector('select')?.value??base.studentLevel??'',
        ...(homeroomEducator?{
          studentResult:row.querySelector('[data-current-score]').value.trim(),
          avoidHistoricalTeachers:row.querySelector('[data-avoid-historical-teachers]').value.split(/[、，,]+/).map(name=>name.trim()).filter(Boolean)
        }:{}),
        expectedGrade:cells[5].querySelector('select')?.value??base.expectedGrade??'',
        mode:cells[6].textContent.trim(),historicalTeacher:historical?.historicalTeacher||cells[7].textContent.trim(),
        ...(isHomeroomSelfScheduling()?{isHistoricalCourse:Boolean(historical||renewalReanalysisForm&&base.isHistoricalCourse)}:{}),
        ...(historical?.sourceCourseName?{sourceCourseName:historical.sourceCourseName}:{}),
        campus:cells[8].querySelector('select')?.value??cells[8].textContent.trim(),
        hours:cells[9].querySelector('input')?.value||'0',
        currentTeacher:historical?.currentTeacher||(cells[10].querySelector('input')?.value??cells[10].textContent.trim()),
        teacherDiscussed:cells[11].querySelector('select')?.value??cells[11].textContent.trim()
      };
    });
    const score=group.querySelector('.create-package-score')?.firstChild?.textContent.replace(/^目前\(期望\)成绩：/,'').trim()||'';
    return {name,system:meta.system||courses[0]?.system||'',item:meta.item||courses[0]?.item||'',
      ...(meta.coursePriceUid?{division:meta.division,classType:meta.classType,coursePriceUid:meta.coursePriceUid}:{}),
      packageLevel:group.dataset.packageLevel||'普通',score,courses};
  });
  return {
    student:form.querySelector('.student-name-input').value.trim(),
    ...details,
    package:packages[0]?.name||'',packages,blankPackageCount,
    start:$('createStartDate').value.trim(),endMode:$('createEndMode').value,
    end:$('createEndMode').value==='SPECIFIED_DATE'?$('createEndDate').value.trim():'',
    type:form.querySelector('.create-type-row select').value,
    time:form.querySelector('input[name="timeRequirement"]:checked').parentElement.textContent.trim(),
    preciseTime:form.querySelector('input[name="timeRequirement"]:checked').value==='precise'?{
      weekdays:[...form.querySelectorAll('input[name="createPreciseWeekday"]:checked')].map(input=>Number(input.value)),
      slots:[...form.querySelectorAll('input[name="createPreciseSlot"]:checked')].map(input=>input.value),
      custom:[...form.querySelectorAll('.create-custom-time-row')].map(row=>[...row.querySelectorAll('input')].map(input=>input.value))
    }:null,
    requirement:form.querySelector('input[name="timeRequirement"]:checked').value==='precise'&&!window.getPendingConsultId?.()?'':$('createRequirement').value.trim(),
    ...(window.getPendingConsultId?.()?{originalTimeRequirement:$('createRequirement').value.trim(),
      consultTimeSupplements:window.orderAnalysisSummary.readInheritedSupplements($('createConsultTimeSupplements'),formalConsultSupplements)}:{}),
    courses:packages.flatMap(entry=>entry.courses),
    ...(homeroomOrderEmbed?{schedulingHandler:isHomeroomSelfScheduling()?'self':'educator'}:{}),
    ...(isHomeroomSelfScheduling()?{
      classOwner:$('createClassOwner').value,time:'',preciseTime:null,requirement:'',requirementAttachments:[],extra:{},
      requestedHeldSlots:requestedHeldSlots.filter(lock=>lock.student===details.customerNo).map(({id,course})=>{
        const target=window.frameElement?.heldTarget?.courses?.[0];
        const targetCourse=target&&[target.item,target.subject,target.board,target.mode].join('-');
        return {id,course:targetCourse||course};
      })
    }:{})
  };
}
// 原型在同一次提交分析中完成检查和策略输出，正式环境由 AI 服务返回策略。
// Reuse the scheduling workbench's student calendar and joint solver before submission.
function checkStudentSchedule(submission,strategy,orderId,consultPreview=false){
  const frame=document.createElement('iframe');
  frame.hidden=true;
  const payload={id:orderId,consultPreview,course:strategy.courses.map(c=>c.courses_name).join('、'),
    submission:{courses:submission.courses,customerNo:submission.customerNo,studentInfo:submission.studentInfo,
      ...window.orderAnalysisSummary.strategyDateRange(strategy)},
    strategyAnalysis:{status:'SUCCESS',strategy}};
  return new Promise((resolve,reject)=>{
    const finish=(error,issue)=>{
      clearTimeout(timer);
      window.removeEventListener('message',receive);
      frame.remove();
      if(error)reject(new Error(error));
      else resolve(issue);
    };
    function receive(event){
      if(event.source!==frame.contentWindow||event.origin!==location.origin||event.data?.kind!=='student-precheck')return;
      finish(event.data.error,event.data.coverage);
    }
    const timer=setTimeout(()=>finish('学生排课检测超时，请重试。'),30000);
    frame.onerror=()=>finish('学生排课检测加载失败，请重试。');
    window.addEventListener('message',receive);
    frame.src='educator/index.html?student-precheck=1#flow-order='+encodeURIComponent(JSON.stringify(payload));
    document.body.append(frame);
  });
}
async function confirmStudentSchedule(submission,strategy,orderId,consultPreview=false){
  const rows=await checkStudentSchedule(submission,strategy,orderId,consultPreview);
  if(!Array.isArray(rows)||rows.length!==strategy.courses.length)throw new Error('学生排课检测未返回完整结果，请重试。');
  const status=window.studentCoverageStatus(rows);
  if(status==='pass')return {strategy,issue:''};
  const hours=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const details=rows.map(({name,scheduled,required})=>name+' '+hours.format(scheduled/60)+'/'+hours.format(required/60)+' 课时').join('\n');
  if(status==='blocked')return {blocked:true,issue:'有科目可排课时为 0，请补充排课要求。\n'+details};
  if(!window.confirm('学生排课覆盖度未达到 100%。确认后将按各科可排课时继续排课。\n'+details)){
    return {declined:true,issue:'未确认按当前可排课时继续，请调整排课要求后重试。'};
  }
  return {issue:'',strategy:{...strategy,courses:strategy.courses.map((course,index)=>{
    const {scheduled,required}=rows[index];
    return scheduled<required?{...course,courses_hours:scheduled/60,studentCoverageOriginalHours:required/60}:course;
  })}};
}
async function requestOrderAnalysis(submission,supplements,orderId,confirmedDates){
  let {questions,strategy}=await window.requestSchedulingAnalysis(submission,{
    scene:submission.salesClassChange?'conditionCheck':'initial',supplements,confirmedDates
  });
  const dateRange=window.orderAnalysisSummary.strategyDateRange(strategy);
  let coverageStopped=false;
  if(strategy){
    window.analysisMotion.showDetection($('aiPrecheckDrawer'));
    const coverage=await confirmStudentSchedule(submission,strategy,orderId);
    strategy=coverage.strategy;
    coverageStopped=Boolean(coverage.declined||coverage.blocked);
    if(coverage.issue)questions.push(coverage.issue);
  }
  return {
    issues:questions.map(text=>({category:'time',text})),
    dateRange,coverageStopped,
    strategy:strategy&&{...strategy,start:dateRange.start,end:dateRange.end}
  };
}
function analyzeDemoOrderStrategy(submission,supplement='',supplements=[...(submission.consultTimeSupplements||[]),...(supplement?[supplement]:[])]){
  const finish=window.startDemoSchedulingAnalysis(submission,{
    scene:submission.salesClassChange?'conditionCheck':'initial',supplements
  });
  const result=demoOrderStrategy(submission,window.orderAnalysisSummary.latestAnalysisRequirement(supplement||submission.requirement,supplements));
  finish(result.issues.length?'NOT_PASS':'PASS',result);
  return result;
}
function demoOrderStrategy(submission,supplement=''){
  const analysis=window.orderAnalysisSummary;
  const kind=submission.salesClassChange?'change':'schedule';
  const input=supplement;
  if(!analysis.demoAnalysisMatch(kind,input))return {issues:[{category:'time',text:analysis.demoAnalysisFailure}]};
  if(submission.salesClassChange)return analyzeSalesClassChange(submission,input);
  supplement=input;
  const issues=[];

  const precise=submission.preciseTime;
  const days=['周日','周一','周二','周三','周四','周五','周六'];
  const selectedDays=(precise?.weekdays||[]).map(day=>days[day]).filter(Boolean);
  const windows=precise?[...(precise.slots||[]).map(slot=>slot.split('-')),...(precise.custom||[])]:[];
  const timeRules=windows.length
    ? windows.map(([start,end])=>({type:'常规',range:'specified',weekdays:selectedDays.length?selectedDays:days,allDay:false,start,end}))
    : [{type:'常规',weekdays:[],allDay:false,start:'',end:''}];
  const readFrequency=text=>text.match(/每(两周|周)\s*(?:各|安排|排)?\s*(\d+)(?:\s*[-—–～~至到]\s*(\d+))?\s*(?:课)?节/u);
  const frequency=readFrequency(supplement)||readFrequency(String(submission.requirement||''));
  if(!frequency&&/每月/.test([submission.requirement,supplement].join(' ')))
    return {issues:[{category:'time',text:'请将每月上课频次明确拆分为每周或每两周，并填写对应课节数。'}]};
  const frequencyMin=Number(frequency?.[2])||1;
  const frequencyMax=Math.max(frequencyMin,Number(frequency?.[3]||frequency?.[2])||2);
  return {issues,strategy:{
    start:submission.start,
    end:submission.endMode==='SPECIFIED_DATE'?submission.end:'',
    frequencyPeriod:frequency?.[1]==='两周'?'biweek':'week',
    frequencyMin,frequencyMax,timeRules
  }};
}
function analyzeSalesClassChange(submission,supplement){
  const {types,original}=submission.salesClassChange;
  const latestRequirement=supplement.trim();
  const readWindow=value=>[...value.matchAll(/([01]?\d|2[0-3])[:：]([0-5]\d)\s*[—–～~至到-]\s*([01]?\d|2[0-3])[:：]([0-5]\d)/g)]
    .map(([,sh,sm,eh,em])=>[sh.padStart(2,'0')+':'+sm,eh.padStart(2,'0')+':'+em])
    .filter(([start,end])=>start<end);
  const windows=readWindow(latestRequirement);
  const readDates=value=>(value.match(/\b\d{4}-\d{2}-\d{2}\b/g)||[]).filter(date=>{
    const parsed=new Date(date+'T00:00:00Z');
    return !Number.isNaN(parsed.getTime())&&parsed.toISOString().startsWith(date);
  }).sort();
  const dates=readDates(latestRequirement);
  const readWeekdays=value=>[...new Set([...value.matchAll(/(?:周|星期)([一二三四五六日天])/g)].map(([,day])=>'周'+(day==='天'?'日':day)))];
  const weekdays=readWeekdays(latestRequirement);
  const changesTime=types.includes('变更上课时间');
  const needsDetails=window.orderAnalysisSummary.isPlaceholderChangeRequirement(latestRequirement)&&
    !(changesTime&&(readDates(latestRequirement||'').length||readWindow(latestRequirement||'').length));
  if(needsDetails||changesTime&&!windows.length&&!dates.length&&!weekdays.length){
    return {issues:[{category:'time',text:changesTime?'请补充希望改到的上课日期、星期或具体时段。':'请补充具体要变更的内容和要求。'}]};
  }
  const ranges=windows.length?windows:changesTime?[]:original.map(lesson=>[lesson.start?.slice(0,5),lesson.end?.slice(0,5)]).filter(([start,end])=>start&&end);
  return {issues:[],strategy:{
    start:dates[0]||submission.start,
    end:dates.at(-1)||(submission.endMode==='SPECIFIED_DATE'?submission.end:''),
    frequencyPeriod:'week',frequencyMin:1,frequencyMax:Math.max(1,original.length),
    timeRules:(ranges.length?ranges:[['','']]).map(([start,end])=>({type:'常规',...(start||weekdays.length?{range:'specified'}:{}),weekdays,allDay:!start&&weekdays.length>0,start,end}))
  }};
}
function precheckTeacherPreferences(reply){
  const text=reply.split(/[。；;\n]/);
  const preference=(pattern,options)=>{
    const stated=text.map(line=>line.match(pattern)?.[1]?.trim()).filter(Boolean).at(-1);
    return options.find(value=>stated?.startsWith(value));
  };
  const styles=[...document.querySelectorAll('#createTeacherStyles input')].map(input=>input.value);
  const genders=[...document.querySelectorAll('input[name="createTeacherGender"]')].map(input=>input.value);
  const style=preference(/(?:老师|教师|授课)风格\s*(?:为|是|选|[:：])?\s*(.+)/,styles);
  const gender=preference(/(?:老师|教师)性别\s*(?:为|是|选|[:：])?\s*(.+)/,[...genders,'不限','男女都可以']);
  return {...(style?{teacherStyles:[style]}:{}),...(gender?{teacherGender:['不限','男女都可以'].includes(gender)?'都可以':gender}:{})};
}
function demoPrecheckIssues(order,supplement=''){
  const issues=[];
  const extra=order.extra||{};
  const other=extra.otherRequirement||'';
  const confirmed=precheckTeacherPreferences(supplement);
  if(order.endMode!=='SPECIFIED_DATE'&&/考前|考试前/.test(other)){
    issues.push({category:'end',text:'结课日期为“排完全部课程结束”，其他要求提出考试前完成。请指定最晚结课日期。'});
  }
  if(/严格严肃/.test(other)&&!(extra.teacherStyles||[]).includes('严格严肃')&&!confirmed.teacherStyles){
    issues.push({category:'style',text:'其他要求与老师风格不一致。请在补充说明中确认，例如「老师风格：严格严肃」。'});
  }
  if(/男女都可以|性别不限/.test(other)&&extra.teacherGender!=='都可以'&&!confirmed.teacherGender){
    issues.push({category:'gender',text:'其他要求与老师性别不一致。请在补充说明中确认，例如「老师性别：不限」。'});
  }
  const requirement=String(order.requirement||'').trim();
  const unclear=!order.preciseTime&&(/测试|报错|超时|延迟返回|尽量|时间灵活/.test(requirement)||requirement.length<6);
  if(unclear&&demoSupplementIssues(supplement)){
    if(/尽量|时间灵活/.test(requirement)){
      issues.push({category:'time',text:'请明确原文中的星期是固定时段、优先时段，还是常规排课的指定范围。'});
      issues.push({category:'time',text:'请补充可上课的具体起止时间。'});
    }else{
      issues.push({category:'time',text:'排课时间要求尚不足以确定安排。请补充可执行的上课日期、频次或时段。'});
    }
  }
  return issues;
}
function demoSupplementIssues(text){
  const answer=text.trim();
  if(/待定|不确定|不知道|仍有冲突|继续报错/.test(answer)){
    return '1、补充说明仍存在待确认内容。请明确可执行的排课日期、上课频次或时段，再提交排课。';
  }
  if(answer.length<8||!/(按|每周|每月|日期|时间|老师|教师|固定|仅限|不可排|上课|排课|课时|课节|周[一二三四五六日天])/.test(answer)){
    return '1、补充说明尚不足以确定排课安排。请补充可用的上课频次或时段。';
  }
  return '';
}
function normalizeAiPrecheckIssues(issues){
  const source=Array.isArray(issues)?issues:String(issues||'').split(/\n+/).filter(Boolean);
  return source.map(issue=>typeof issue==='string'?{category:'time',text:issue.replace(/^\s*\d+[、.．]\s*/,'')}:{category:['end','style','gender','time'].includes(issue?.category)?issue.category:'time',text:String(issue?.text||'')}).filter(issue=>issue.text.trim());
}
function renderAiPrecheck(order,issues){
  const grouped=normalizeAiPrecheckIssues(issues);
  const submission=order.submission||{};
  const change=Boolean(submission.salesClassChange);
  const analysis=window.orderAnalysisSummary;
  const requestFailed=Boolean(order.requestError);
  $('aiPrecheckQuestions').innerHTML=requestFailed?analysis.followupGuidanceMarkup([order.requestError]):analysis.followupGuidanceMarkup(grouped.map(issue=>issue.text===analysis.demoAnalysisFailure
    ?{...issue,text:change?'请补充具体的变更目标和可接受的安排。':'请补充上课频次或可排时段。'}:issue));
  $('aiPrecheckExample').innerHTML=analysis.demoAnalysisHint(change?'change':'schedule');
  $('aiPrecheckDates').hidden=change||requestFailed;
  $('aiPrecheckReplyHeading').parentElement.style.display=requestFailed?'none':'';
  $('aiPrecheckReply').parentElement.style.display=requestFailed?'none':'';
  $('aiPrecheckReplyHeading').textContent=change?'补充变更要求':'补充排课要求';
  $('aiPrecheckReply').setAttribute('aria-label',change?'补充变更要求':'补充排课时间要求');
  $('aiPrecheckReply').placeholder=change?'针对上述问题补充变更要求':'针对上述问题补充排课要求';
  $('aiPrecheckStartDate').value=submission.start||'';
  $('aiPrecheckEndMode').value=submission.endMode||'FINISH_ALL';
  syncAiPrecheckEndDate();
  $('aiPrecheckEndDate').min=submission.start||'';
  $('aiPrecheckEndDate').value=submission.end||'';
  $('aiPrecheckReply').value=order.replyText||'';
  $('aiPrecheckReplyCount').textContent=`${$('aiPrecheckReply').value.length}/1000`;
  $('aiPrecheckReplyError').hidden=true;
  renderAiPrecheckFiles(order);
}
function syncAiPrecheckEndDate(){
  const specified=$('aiPrecheckEndMode').value==='SPECIFIED_DATE';
  $('aiPrecheckEndDateField').hidden=!specified;
  $('aiPrecheckEndDate').disabled=!specified;
  $('aiPrecheckEndDate').required=specified;
}
function renderAiPrecheckFiles(draft){
  $('aiPrecheckReplyFileList').innerHTML=(draft.replyAttachments||[]).map((file,index)=>`<div><span>▤ ${esc(file.name)}</span><button type="button" data-remove-ai-file="${index}" aria-label="移除${esc(file.name)}">×</button></div>`).join('');
}
function addAiPrecheckFiles(files){
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  draft.replyAttachments||=[];
  for(const file of files){
    const extension=file.name.split('.').pop()?.toLowerCase();
    if(!['jpg','jpeg','png','bmp'].includes(extension)||file.size>20*1024*1024){toast('仅支持 JPG、PNG、BMP，单个文件不超过 20MB');continue}
    if(draft.replyAttachments.length>=20){toast('最多上传 20 张图片');break}
    if(!draft.replyAttachments.some(item=>item.name===file.name&&item.size===file.size))draft.replyAttachments.push(window.selfClassRequirementImages.capture(file));
  }
  renderAiPrecheckFiles(draft);
  savePendingSubmissions();
}
function pendingAiPrecheckOrders(){
  return pendingSubmissions.filter(draft=>draft.requestError||draft.precheckIssues?.length);
}
function updateAiPrecheckFab(){
  const pending=pendingAiPrecheckOrders();
  $('aiPrecheckFab').hidden=pending.length===0;
  $('aiPrecheckDot').hidden=pending.length===0;
  $('aiPrecheckFab').setAttribute('aria-label',pending.length?`查看排课要求智能分析，${pending.length}张待提交排课单待确认`:'排课要求智能分析，暂无待确认排课单');
  return pending;
}
function refreshAiPrecheckList(preferredOrderId=activePrecheckOrderId){
  const pending=updateAiPrecheckFab();
  const selected=pending.find(order=>order.id===Number(preferredOrderId))||pending[0];
  if(!selected){activePrecheckOrderId=null;closeAiPrecheck();return 0}
  activePrecheckOrderId=selected.id;
  renderAiPrecheck(selected,selected.precheckIssues);
  if(!$('aiPrecheckDrawer').hidden&&$('aiPrecheckDrawer').dataset.mode==='issues')renderAiPrecheckReadOnly(selected);
  return pending.length;
}
function openAiPrecheck(preferredOrderId=null){
  if(!refreshAiPrecheckList(preferredOrderId)){toast('暂无待确认的排课单');return}
  activeAnalysisOrderId=null;
  setAiPrecheckMode('issues');
  $('aiPrecheckBackdrop').hidden=false;
  $('aiPrecheckDrawer').hidden=false;
  if(homeroomOrderEmbed)notifyHomeroomOrder('homeroom-drawer-open');
  renderAiPrecheckReadOnly(pendingSubmissions.find(item=>item.id===activePrecheckOrderId));
  document.body.style.overflow='hidden';
  $('closeAiPrecheck').focus();
}
function closeAiPrecheck(showCreate=false){
  const drawer=$('aiPrecheckDrawer');
  const completed=drawer.dataset.mode==='success';
  const wasOpen=!drawer.hidden;
  window.analysisMotion.cancelSuccessClose($('aiPrecheckDrawer'));
  window.analysisMotion.stop($('aiPrecheckDrawer'),false);
  activeAnalysisOrderId=null;
  if(showCreate)$('createOrderPage').hidden=false;
  $('aiPrecheckBackdrop').hidden=true;
  drawer.hidden=true;
  document.body.style.overflow=$('createOrderPage').hidden&&$('orderDrawer').hidden?'':'hidden';
  if(homeroomOrderEmbed&&completed)notifyHomeroomOrder('homeroom-order-close');
  else if(homeroomOrderEmbed&&wasOpen)notifyHomeroomOrder('homeroom-drawer-close');
}
function cancelAiPrecheck(){
  const editingForm=activeFormDraftId!==null;
  const draftId=activeFormDraftId??activePrecheckOrderId;
  const draft=pendingSubmissions.find(item=>item.id===draftId);
  const selfClass=editingForm&&draft?.submission.selfClass;
  if(editingForm&&draft&&!selfClass)hydrateCreateOrder(draft.submission);
  if($('aiPrecheckDrawer').dataset.mode==='issues'&&draftId!==null&&!draft?.savedForLater&&!draft?.changeOrderId){
    pendingSubmissions=pendingSubmissions.filter(draft=>draft.id!==draftId);
    savePendingSubmissions();
    updateAiPrecheckFab();
  }
  if(!editingForm)window.clearPendingConsultId?.();
  closeAiPrecheck(editingForm&&!selfClass);
  if(selfClass)window.resumeSelfClassOrder?.(draft.submission);
  activeFormDraftId=null;
}
$('aiPrecheckFab').onclick=()=>openAiPrecheck();
function closeAiPrecheckFromHeader(){
  if($('aiPrecheckDrawer').dataset.mode==='loading')deferOpenAiPrecheck();
  else if(activeFormDraftId!==null)cancelAiPrecheck();
  else closeAiPrecheck();
}
$('closeAiPrecheck').onclick=closeAiPrecheckFromHeader;
$('aiPrecheckBackdrop').onclick=()=>{if($('aiPrecheckDrawer').dataset.mode!=='loading'){if(activeFormDraftId!==null)cancelAiPrecheck();else closeAiPrecheck()}};
function deferOpenAiPrecheck(){
  closeAiPrecheck();
  if(activeFormDraftId!==null){closeCreateOrder();activeFormDraftId=null;window.clearPendingConsultId?.();showList(false)}
}
$('deferAiPrecheck').onclick=deferOpenAiPrecheck;
$('dismissAiPrecheck').onclick=cancelAiPrecheck;
function prefillHeldSlotOrder(){
  if(!requestedHeldSlots.length)return;
  const catalog=window.prototypeCourseCatalog;
  const active=new Set(window.studentSlotLocks.active().map(lock=>lock.id));
  const target=window.frameElement?.heldTarget;
  const firstHeldDate=requestedHeldSlots.filter(lock=>active.has(lock.id)).map(lock=>lock.date).sort()[0];
  if(target&&firstHeldDate){
    window.createOrderPackages.setFromPackages([target]);
    $('createStartDate').value=firstHeldDate;
    return;
  }
  const groups=new Map();
  for(const lock of requestedHeldSlots){
    if(!active.has(lock.id)||!lock.course||lock.course==='—')continue;
    const [item,subject,...parts]=lock.course.split('-');
    const mode=parts.at(-1);
    const board=parts.length>1?parts[0]:'--';
    const match=catalog.catalogFor(item).find(course=>course.subject===subject&&course.board===board&&course.mode===mode);
    const grade=parts.length>2?parts.slice(1,-1).join('-'):match?.grade||'--';
    const division=catalog.planDivisions.find(value=>catalog.systemsFor(value).some(system=>catalog.itemsFor(value,system).includes(item)));
    const system=division&&catalog.systemsFor(division).find(value=>catalog.itemsFor(division,value).includes(item));
    if(!groups.has(lock.course))groups.set(lock.course,{item,system,subject,board,grade,mode,historicalTeacher:lock.teacher,
      campus:mode==='线上'?'':lock.campus||'舜元中心',hours:0,module:'/'});
    const [start,end]=lock.time.split('-').map(value=>{
      const [hours,minutes]=value.split(':').map(Number);
      return hours*60+minutes;
    });
    groups.get(lock.course).hours+=(end-start)/60;
  }
  if(groups.size){
    window.createOrderPackages.setFromCourses([...groups.values()]);
    $('createStartDate').value=firstHeldDate;
  }
}
if(homeroomOrderEmbed)document.addEventListener('DOMContentLoaded',()=>{
  const savedId=new URLSearchParams(location.search).get('resume-order-draft');
  if(savedId&&pendingSubmissions.some(draft=>draft.savedForLater&&draft.id===Number(savedId)))openAiPrecheck(savedId);
  else{
    openCreateOrder();
    if(batchReplanForm){
      const form=$('createOrderForm');
      form.setAttribute('data-batch-replan','');
      form.dataset.handler='self';
      window.createOrderPackages.refreshHistory();
      const apply=form.querySelector('.create-self-apply');
      apply.textContent='人工排课';
      apply.addEventListener('click',()=>{
        if(!form.reportValidity()||!validateCreateForm())return;
        const submission=readCreateOrder();
        if(submission.courses.some(course=>!course.isHistoricalCourse))return;
        notifyHomeroomOrder('homeroom-batch-replan-apply',submission);
      });
      new MutationObserver(refreshBatchReplanApply).observe($('createCourseGroups'),{childList:true,subtree:true});
      form.addEventListener('change',refreshBatchReplanApply);
      refreshBatchReplanApply();
      $('createOrderTitle').textContent='取消重排';
      $('createOrderPage').setAttribute('aria-label','取消重排');
      $('createCourseTitle').textContent='目标课程';
      window.addEventListener('message',event=>{
        if(event.source!==window.parent||event.origin!==(location.protocol==='file:'?'null':location.origin)||
          event.data?.kind!=='homeroom-batch-replan-lessons'||!Array.isArray(event.data.lessons))return;
        const original=$('createOriginalLessons');
        batchReplanOriginalLessons=event.data.lessons;
        const packageNames=[...new Set(batchReplanOriginalLessons.map(lesson=>lesson.package).filter(Boolean))];
        if(packageNames.length>1){
          window.createOrderPackages.setFromPackages(packageNames.map(name=>({name})),0,{locked:true});
          const addPackage=$('createAddPackage');
          addPackage.hidden=addPackage.disabled=true;
        }
        original.innerHTML=window.orderAnalysisSummary.renderStudentInformation(event.data.submission)+
          window.lessonChangeCard.renderBatch(batchReplanOriginalLessons,{sectionHeading:true});
        original.hidden=false;
        refreshBatchReplanApply();
      });
      notifyHomeroomOrder('homeroom-batch-replan-ready');
    }else if(renewalReanalysisForm){
      window.addEventListener('message',function hydrateRenewal(event){
        const {kind,submission}=event.data||{};
        if(event.source!==window.parent||event.origin!==(location.protocol==='file:'?'null':location.origin)||
          kind!=='homeroom-renewal-reanalysis-init'||!submission?.courses?.length)return;
        window.removeEventListener('message',hydrateRenewal);
        $('createHandler').querySelector(`[data-order-handler="${submission.schedulingHandler==='self'?'self':'educator'}"]`).click();
        hydrateCreateOrder(submission);
      });
    }else prefillHeldSlotOrder();
  }
});
$('aiPrecheckReply').oninput=event=>{
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(draft){draft.replyText=event.target.value;savePendingSubmissions()}
  $('aiPrecheckReplyCount').textContent=`${event.target.value.length}/1000`;
  $('aiPrecheckReplyError').hidden=true;
};
$('aiPrecheckEndMode').onchange=event=>{
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  draft.submission.endMode=event.target.value;
  syncAiPrecheckEndDate();
  savePendingSubmissions();renderAiPrecheckReadOnly(draft);
};
$('aiPrecheckEndDate').oninput=event=>{
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  draft.submission.end=event.target.value;
  savePendingSubmissions();renderAiPrecheckReadOnly(draft);
};
$('aiPrecheckStartDate').oninput=event=>{
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  draft.submission.start=event.target.value;
  $('aiPrecheckEndDate').min=event.target.value;
  savePendingSubmissions();renderAiPrecheckReadOnly(draft);
};
$('aiPrecheckReplyFiles').onchange=event=>{addAiPrecheckFiles(event.target.files);event.target.value=''};
$('aiPrecheckUpload').ondragover=event=>{event.preventDefault();event.currentTarget.classList.add('is-dragging')};
$('aiPrecheckUpload').ondragleave=event=>event.currentTarget.classList.remove('is-dragging');
$('aiPrecheckUpload').ondrop=event=>{event.preventDefault();event.currentTarget.classList.remove('is-dragging');addAiPrecheckFiles(event.dataTransfer.files)};
$('aiPrecheckReplyFileList').onclick=event=>{
  const button=event.target.closest('[data-remove-ai-file]');
  if(!button)return;
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  if(!draft.submission.salesClassChange&&!draft.submission.start){$('aiPrecheckStartDate').focus();toast('请选择开课日期');return;}
  draft.replyAttachments.splice(Number(button.dataset.removeAiFile),1);
  renderAiPrecheckFiles(draft);
  savePendingSubmissions();
};
$('submitAiPrecheckReply').onclick=()=>{
  const draft=pendingSubmissions.find(item=>item.id===activePrecheckOrderId);
  if(!draft)return;
  if(!draft.submission.salesClassChange){
    const endMode=$('aiPrecheckEndMode').value;
    Object.assign(draft.submission,{start:$('aiPrecheckStartDate').value,endMode,
      end:endMode==='SPECIFIED_DATE'?$('aiPrecheckEndDate').value:''});
  }
  if(!draft.submission.salesClassChange&&!draft.submission.start){$('aiPrecheckStartDate').focus();toast('请选择开课日期');return;}
  if(!draft.submission.salesClassChange&&draft.submission.endMode==='SPECIFIED_DATE'&&(!draft.submission.end||draft.submission.end<draft.submission.start)){
    $('aiPrecheckEndDate').focus();toast('请选择不早于开课日期的结课日期');return;
  }
  const text=$('aiPrecheckReply').value.trim();
  const attachments=[...(draft.replyAttachments||[])];
  const analyzeReply=async ()=>{
    if(!pendingSubmissions.includes(draft))return;
    const supplements=[...(draft.supplements||[])];
    if(text||attachments.length)supplements.push({
      time:currentTimestamp(),analysis:normalizeAiPrecheckIssues(draft.precheckIssues).map(issue=>issue.text).join('\n'),text,attachments
    });
    let result;
    try{
      const example=window.orderAnalysisSummary.demoAnalysisMatch(draft.submission.salesClassChange?'change':'schedule',
        window.orderAnalysisSummary.latestAnalysisRequirement(draft.submission.requirement,supplements));
      const original=draft.originalSubmission;
      const confirmedDates=original&&{
        start:draft.submission.start!==original.start,
        end:draft.submission.endMode!==original.endMode||
          draft.submission.endMode==='SPECIFIED_DATE'&&draft.submission.end!==original.end
      };
      result=window.requestSchedulingAnalysis&&!example?await requestOrderAnalysis(draft.submission,supplements,draft.id,confirmedDates):analyzeDemoOrderStrategy(draft.submission,text,supplements);
    }catch(error){
      if(error.code==='ARK_REQUEST_FAILED'){draft.requestError=error.message;savePendingSubmissions();}
      activeAnalysisOrderId=null;
      setAiPrecheckMode('issues',draft);
      refreshAiPrecheckList(draft.id);
      if(error.code!=='ARK_REQUEST_FAILED')toast(error.message);
      return;
    }
    if(!pendingSubmissions.includes(draft))return;
    delete draft.requestError;
    const {issues,strategy}=result;
    if(issues.length){
      if(window.requestSchedulingAnalysis&&!result.coverageStopped&&(draft.failedAttempts=(draft.failedAttempts||0)+1)>=3){
        const order=createDemoOrder(draft.submission,supplements,issues,draft.originalSubmission,null,
          {changeOrderId:draft.changeOrderId,analysisStatus:'NOT_STARTED'});
        if(order){
          finishPrecheckSubmission(draft,order);
          toast('累计三次未通过，已转教务，等待分析。');
          return;
        }
      }
      draft.precheckIssues=issues;
      draft.supplements=supplements;
      draft.replyText='';
      draft.replyAttachments=[];
      if(draft.changeOrderId){
        window.classChangeOrders.update(draft.changeOrderId,{supplements,strategyAnalysis:{status:'BUSINESS_FAILED',questions:issues}});
      }
      savePendingSubmissions();
      activeAnalysisOrderId=null;
      setAiPrecheckMode('issues',draft);
      refreshAiPrecheckList(draft.id);
      $('aiPrecheckReplyError').hidden=false;
      return;
    }
    const preferences=precheckTeacherPreferences(text);
    const submission={...draft.submission,end:draft.submission.endMode==='SPECIFIED_DATE'?draft.submission.end:'',...result.dateRange,extra:{...draft.submission.extra,...preferences}};
    const order=createDemoOrder(submission,supplements,normalizeAiPrecheckIssues(draft.precheckIssues).map(issue=>issue.text),draft.originalSubmission||null,strategy,{changeOrderId:draft.changeOrderId});
    if(!order){
      activeAnalysisOrderId=null;
      setAiPrecheckMode('issues');
      return;
    }
    finishPrecheckSubmission(draft,order);
  };
  if(window.requestSchedulingAnalysis){
    openAiPrecheckLoading(draft);
    analyzeReply();
  }else if(draft.submission.salesClassChange)analyzeReply();
  else {
    openAiPrecheckLoading(draft);
    setTimeout(analyzeReply,1600);
  }
};
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('aiPrecheckDrawer').hidden)closeAiPrecheckFromHeader();});
refreshAiPrecheckList();
const aiPrecheckDemoMode=new URLSearchParams(location.search).get('ai-precheck-demo');
if(aiPrecheckDemoMode!==null){
  const courses=[
    {subject:'听力',name:'听力',board:'--',grade:'--',module:'高端测试0012',studentLevel:'听力-基础段',expectedGrade:'5',mode:'线下',historicalTeacher:'李春玲',campus:'舜元校区',hours:'8',currentTeacher:'李春玲',teacherDiscussed:'是'},
    {subject:'口语',name:'口语',board:'--',grade:'--',module:'高端测试0012',studentLevel:'口语-基础段',expectedGrade:'6',mode:'线上',historicalTeacher:'李春玲',campus:'--',hours:'8',currentTeacher:'李春玲',teacherDiscussed:'是'}
  ];
  const secondPackageCourses=[
    {subject:'化学',name:'化学',board:'OCR',grade:'AS',module:'P1',studentLevel:'先修/同步-B及以下',expectedGrade:'B',mode:'线下',historicalTeacher:'李春玲 (VA100859)',campus:'舜元校区',hours:'12',currentTeacher:'李春玲',teacherDiscussed:'是'},
    {subject:'物理',name:'物理',board:'OCR',grade:'AS',module:'--',studentLevel:'先修/同步-B及以下',expectedGrade:'B',mode:'线下',historicalTeacher:'李春玲 (VA100859)',campus:'泰康校区',hours:'32',currentTeacher:'李春玲',teacherDiscussed:'否'}
  ];
  const submission={student:'刘大礼',studentInfo:{number:'VA100078710',name:'刘大礼',english:'Ella Du',gender:'女',birthday:'1998-03-13',age:'16岁',country:'英国',grade:'12',phone:'139****8976',wechat:'2****4',email:'13917694897@163.com',school:'上海市浦东新区建平路中心高级学习西校区'},
    packages:[{name:'英联邦-英联邦学科-雅思-1V1',system:'英联邦学科',item:'雅思',score:'听力:1 (5); 口语:1 (6); 写作:1 (4); 阅读:1 (20); 总分:1 (60)',courses},{name:'英联邦-英联邦学科-ALEVEL-化学&物理-1V1',system:'英联邦学科',item:'ALEVEL',courses:secondPackageCourses}],courses:[...courses,...secondPackageCourses],
    start:'2026-11-20',endMode:'FINISH_ALL',end:'',type:'此科目续排',time:'模糊排课',requirement:'每周二或周五晚上尽量排课，时间灵活。',
    requirementAttachments:['时间要求图片1.png'],extra:{teacherStyles:['可全英文'],teacherGender:'女老师',otherRequirement:'希望考试前学完；老师男女都可以；希望老师严格严肃。',progress:'雅思听力已完成基础训练，口语需要加强表达。',examDate:'2026-11-13',studyPurposes:['校内备考'],familyRelation:'父母主导',courseNote:'优先安排晚间课程。',vouchers:['凭证1.png']}};
  if(aiPrecheckDemoMode==='time')submission.extra.otherRequirement='';
  const draft={id:-11115001,course:courseNameForSubmission(submission),status:'待提交',submission,originalSubmission:JSON.parse(JSON.stringify(submission)),supplements:[],precheckIssues:demoPrecheckIssues(submission),demoPreview:true};
  pendingSubmissions.push(draft);
  setTimeout(()=>openAiPrecheck(draft.id),0);
}
