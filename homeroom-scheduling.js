(() => {
  const panel = document.getElementById('hrSchedulingPage');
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
  const student = '授课反馈产品验收';
  const owner = '李春玲';
  const plans = window.planIdentifiers;
  const renewalCustomerNumbers = {'授课反馈产品验收':'VA100078710','刘大礼':'VA100012345','陈同学':'VA100086215'};
  const approvalStore = 'smart-scheduling-teacher-approvals-v1';
  const defaultPackage = '英联邦-英联邦学科-ALEVEL-1v1';
  const assignment = window.packageOrderAssignment;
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
    submission:{student,packages:samplePackages,courses:samplePackages.flatMap(pack=>pack.courses)}
  };
  const initial = orderRowsFor(sampleOrder,true);
  const combinedOrders = [initial.parent];
  orders.unshift(...initial.rows);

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
      if(snapshot)row.order={...item,renewalFormalSnapshot:snapshot};
      row.courses = row.courses.map(course=>{
        const key = 'course-' + (++courseNumber);
        return {...course,specifiedTeacher:order.submission.specifiedTeachers?.[key],selectedTeacher:order.submission.selectedTeachers?.[key]};
      });
      return row;
    });
    const parent = summary ? {...rowFor(summary),order,suborders:rows} : null;
    return {rows,parent};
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
  for(const row of renewals){
    renewalMigration||=row.id==null||row.customerNo==null;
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
  for(const row of renewals){
    if(!row.formalOrder)continue;
    const result=orderRowsFor(row.formalOrder,row.dedicated);
    orders.unshift(...result.rows);
    if(result.parent)combinedOrders.unshift(result.parent);
  }

  function renewalOrder(row) {
    const formal={renewalFormalResults:row.formalOrderResults,renewalFormalGeneratedAt:row.formalGeneratedAt};
    if(row.previewOrder)return {...row.previewOrder,...formal};
    const names=row.course.split('、');
    const entries=names.map(course=>({course,package:row.package.split('、')[0],
      kind:'原科目续排',hours:row.hours/names.length,historicalTeachers:[row.creator]}));
    const order=window.homeroomRenewalForm.buildRenewalOrder(row.student,entries);
    order.id=row.id;
    order.course=row.name;
    order.submission.start=row.created.slice(0,10);
    order.submission.customerNo=row.customerNo;
    if(row.id===renewalExampleId) {
      order.renewalPreview={resultLessons:[['2026-11-11','18:30-20:30','course-1']],
        selected:{'course-1':row.creator},direct:{}};
    }
    return {...order,...formal};
  }
  function renewalListRow(row,approvals) {
    const snapshot=row.previewOrder?.renewalPreview;
    const transferred=Boolean(row.transferredAt);
    const formal=Boolean(row.formalGeneratedAt||row.linkedOrderIds?.length);
    const hasLessons=Boolean(snapshot?snapshot.resultLessons?.length:row.id===renewalExampleId);
    const assigned=row.handler||row.handlerName;
    const status=plans.statuses.includes(row.status)?row.status:
      formal?(transferred?'教务已完结':'已完结'):
      transferred?(assigned?(hasLessons?'待确认':'教务处理中'):'待分配'):hasLessons?'待确认':'处理中';
    const selection=snapshot||row.previewOrder?.renewalProgress;
    const matching=approvals.filter(record=>{
      try {
        const [source,id]=JSON.parse(record?.orderKey);
        if(source!=='homeroom-renewal'||String(id)!==String(row.id))return false;
      } catch {return false;}
      const selected=selection?.direct?.[record.courseId]||selection?.selected?.[record.courseId];
      return !selected||selected===record.teacher;
    });
    return {...row,storedRow:row,number:row.schemeNo?'XP'+row.schemeNo:'--',type:'1V1',status,
      customer:[row.student,row.customerNo].filter(Boolean).join(' '),
      handler:assigned||(transferred?'教务':row.creator),
      completedAt:row.completedAt||row.formalGeneratedAt,
      linked:formal?'已发起':'未发起',approval:plans.approvalResult(matching)};
  }
  function renewalApprovals(){
    try {
      const records=JSON.parse(localStorage.getItem(approvalStore)||'[]');
      return Array.isArray(records)?records:[];
    } catch {return [];}
  }
  function openRenewalDetail(dialog,row,trigger){
    const order=renewalOrder(row);
    const summary=renewalListRow(row,renewalApprovals());
    const {submission}=order;
    const snapshot=order.renewalPreview;
    const progress=order.renewalProgress;
    function detailPlan(saved){
      if(!saved?.resultLessons?.length)return null;
      const teachers=submission.courses.map((_,index)=>{
        const id='course-'+(index+1);
        return saved.direct?.[id]||saved.selected?.[id]||'';
      });
      const lessons=saved.resultLessons.map(([date,slot,id,remark])=>{
        const courseIndex=Number(id.replace('course-',''))-1;
        const minutes=value=>{const [h,m]=value.split(':').map(Number);return h*60+m;};
        const [from,to]=slot.split('-').map(minutes);
        return {date,slot,courseIndex,remark,teacher:teachers[courseIndex],durationHours:(to-from)/60};
      });
      const created=String(saved.createdAt||'').replace(/\./g,'-').replace(' ','T');
      return {lessons,teachers,generatedBy:'homeroom',generatedByName:summary.handler,
        generatedAt:saved.generatedAt||(created?created+'+08:00':''),pickerSnapshot:saved.pickerSnapshot};
    }
    const published=row.renewalPlans?.at(-1);
    const preplanVersions=(row.renewalPlans||[]).slice(0,-1).map(entry=>({id:entry.id,preview:detailPlan(entry.snapshot)}));
    const formalOrders=(row.linkedOrderIds||[]).flatMap(id=>{
      const related=[...combinedOrders,...orders].find(item=>String(item.order?.id??item.id)===String(id));
      return related?[{id,course:related.name}]:[];
    });
    const frame=document.createElement('iframe');
    frame.className='hr-renewal-detail-frame';
    frame.title='查看续排方案';
    frame.renewalDetail={
      id:'renewal:'+row.id,isRenewal:true,name:row.name,schemeNo:row.schemeNo,consultType:'1V1',
      customerName:row.student,customerNo:row.customerNo,initiator:row.creator,initiatorRole:'学管师',
      created:row.created,status:summary.status,handlerName:summary.handler,completedAt:summary.completedAt,
      transferredToEducator:Boolean(row.transferredAt),transferredAt:row.transferredAt,transferReason:row.transferReason,
      formalOrders,formalGenerated:summary.linked==='已发起',planConfirmed:row.planConfirmed===true||(!row.renewalPlans&&summary.linked==='已发起'),
      approvalResult:summary.approval,courses:submission.courses,
      courseGroups:submission.packages.map(group=>({...group,
        teacherLevels:group.teacherLevels??group.courses[0]?.teacherLevels,
        historical:group.courses[0]?.isHistoricalCourse===true||group.courses[0]?.kind==='原科目续排'})),
      start:snapshot?.orderDates?.start||progress?.orderDates?.start||submission.start,
      end:snapshot?.orderDates?.end||progress?.orderDates?.end||submission.end,
      requirement:submission.requirement,attachments:submission.requirementAttachments,
      supplements:snapshot?.supplementHistory||progress?.supplementHistory||[],
      teacherStyles:submission.extra?.teacherStyles||[],teacherGender:submission.extra?.teacherGender,
      progress:submission.extra?.progress,otherRequirement:submission.extra?.otherRequirement,
      preplanVersions,
      preview:detailPlan(row.renewalPlans?published?.snapshot:snapshot)
    };
    frame.src='index.html?embed-renewal-detail=1';
    const listeners=new AbortController();
    function cleanup(){
      listeners.abort();
      dialog.classList.remove('hr-renewal-detail-dialog');
      dialog.removeAttribute('aria-label');
      frame.remove();
    }
    dialog.classList.add('hr-renewal-detail-dialog');
    dialog.setAttribute('aria-label',frame.title);
    dialog.replaceChildren(frame);
    dialog.addEventListener('close',()=>{cleanup();trigger?.focus({preventScroll:true});},{signal:listeners.signal});
    window.addEventListener('message',event=>{
      if(event.source!==frame.contentWindow||event.origin!==location.origin)return;
      if(event.data?.kind==='RENEWAL_DETAIL_CLOSE'){dialog.close();return;}
      if(event.data?.kind==='RENEWAL_DETAIL_ORDER'){
        const target=[...combinedOrders,...orders].find(item=>String(item.order?.id??item.id)===String(event.data.id));
        if(target){cleanup();openOrderDetail(dialog,target);}
        return;
      }
      if(event.data?.kind!=='RENEWAL_DETAIL_OPERATION')return;
      cleanup();
      window.homeroomRenewalForm.openSchedule(dialog,order,{
        ready:(saved,operation)=>saveRenewalPlan(row.student,row.renewalCourses,{...(row.previewOrder||order),renewalPreview:saved},row,operation),
        progress:saved=>{row.previewOrder={...(row.previewOrder||order),renewalProgress:saved};saveRenewalRows();},
        openOrder:id=>{openRenewalFormalOrder(dialog,id);},
        close:()=>openRenewalDetail(dialog,row,trigger)
      },{view:true});
    },{signal:listeners.signal});
    if(!dialog.open)dialog.showModal();
  }
  const pages = {
    '#my-scheduling': {
      title: '我的排课', add: '新增1V1排课单', rows: orders,
      columns: [['name', '排课单名称'], ['start', '发起时间'], ['type', '排课单类型'], ['handler', '处理人名称'],
        ['status', '排课单状态'], ['end', '完成时间'], ['applicant', '申请人名称'], ['property', '排课单属性']]
    },
    '#renewal-plans': {
      title: '续排方案', add: '新增续排方案', rows: renewals,
      columns: [['number','方案编号'],['student','客户姓名'],['customerNo','客户编号'],['name','方案名称'],
        ['type','方案类型'],['package','课程包'],['course','课程'],['hours','总课时'],['creator','创建人'],['created','创建时间'],
        ['status','状态'],['handler','处理人'],['transferredAt','转交时间'],['completedAt','完成时间'],
        ['linked','发起正式排课'],['approval','教学审批结果']]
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
  const select = (label, name, options, empty='请选择') => `<label>${label}<select name="${name}"><option value="">${empty}</option>${options.map(value => `<option value="${value}">${value==='--'?'无需审批（--）':value}</option>`).join('')}</select></label>`;
  const action = (name, label) => `<button type="button" class="hr-service-link" data-action="${name}">${label}</button>`;
  const renewalDateFilters=[['创建时间','created'],['转交时间','transferredAt'],['完成时间','completedAt']];
  const dateRange = (label,key) => `<div class="hr-service-range"><span>${label}</span><div><input type="date" name="${key}From" aria-label="${label}开始日期"><span>至</span><input type="date" name="${key}To" aria-label="${label}结束日期"></div></div>`;
  const renewalFilters = () => input('方案编号','number','请输入方案编号')+input('方案名称','name','请输入方案名称')+
    input('客户信息','customer','请输入客户姓名或客户编号')+select('方案类型','type',['1V1'],'全部')+
    select('状态','status',plans.statuses,'全部')+input('创建人','creator','姓名或工号')+
    renewalDateFilters.map(([label,key])=>dateRange(label,key)).join('')+
    input('处理人','handler','姓名或工号')+select('发起正式排课','linked',['已发起','未发起'],'全部')+
    select('教学审批结果','approval',['审批中','审批通过','审批驳回','--'],'全部');

  function setServiceOpen(open) {
    serviceToggle.setAttribute('aria-expanded', open);
    serviceMenu.hidden = !open;
  }

  function setOrderMode(mode) {
    orderMode = mode;
    pageNumber = 1;
    const field=panel.querySelector('select[name="status"]');
    if(page?.rows===orders&&field){
      const options=mode==='combined'?['处理中','已完结']:statuses;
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
    panel.innerHTML = `
      <div class="hr-role">班主任角色: <span>班课班主任</span><button type="button" class="hr-role-switch" role="switch" aria-label="专属班主任" aria-checked="${dedicated}"></button><span>专属班主任</span></div>
      <form class="hr-filters hr-service-filters ${ordersPage?'':'hr-renewal-filters'}">
        ${ordersPage ? input('排课单名称', 'name', '课程') + select('排课单状态', 'status', orderMode==='combined'?['处理中','已完结']:statuses)
          + select('排课单属性', 'property', properties) + select('排课单类型', 'type', types)
          + input('申请人姓名', 'applicant', '请输入姓名') : renewalFilters()}
        <div class="hr-filter-actions"><button type="reset" class="hr-button">重置</button><button type="submit" class="hr-button hr-primary">查询</button></div>
      </form>
      <div class="hr-list-actions hr-service-actions">${ordersPage ? `<div class="order-list-mode" role="group" aria-label="排课单列表视图">
        <button type="button" data-order-mode="combined" aria-pressed="${orderMode === 'combined'}">组合排课单</button>
        <button type="button" data-order-mode="individual" aria-pressed="${orderMode === 'individual'}">排课单</button>
      </div>` : ''}<button type="button" class="hr-button hr-primary" data-action="add">${page.add}</button></div>
      <div class="hr-table-scroll"><table class="hr-table hr-service-table ${ordersPage ? 'hr-order-list' : 'hr-renewal-list'}">
        <thead><tr>${page.columns.map(([, label]) => `<th scope="col">${label}</th>`).join('')}<th scope="col">操作</th><th scope="col"><span class="hr-table-settings" aria-label="列表设置">☷</span></th></tr></thead><tbody></tbody>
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

  function openCreateOrder(draftId) {
    const frame = document.createElement('iframe');
    frame.title = '新增1V1排课单';
    const params = new URLSearchParams({'embed-homeroom-order':'1',v:'ai-draft-resume',dedicated:String(dedicated)});
    if(draftId)params.set('resume-order-draft',draftId);
    frame.src = 'index.html?'+params;
    createDialog.replaceChildren(frame);
    createDialog.showModal();
  }

  function addSubmittedOrder(order) {
    const {rows,parent} = orderRowsFor(order,dedicated);
    orders.unshift(...rows);
    if (parent) combinedOrders.unshift(parent);
    setOrderMode(parent ? 'combined' : 'individual');
    panel.querySelector('.hr-service-filters').reset();
  }

  window.addEventListener('message', event => {
    if (!createDialog.open || event.origin !== location.origin ||
        event.source !== createDialog.querySelector('iframe')?.contentWindow) return;
    if (event.data?.kind === 'homeroom-order-created' && event.data.order?.submission?.courses?.length) {
      addSubmittedOrder(event.data.order);
    }
    if (event.data?.kind === 'homeroom-order-close') createDialog.close();
    if (event.data?.kind === 'homeroom-order-draft-saved') {
      setOrderMode('individual');
      createDialog.close();
    }
    if (event.data?.kind === 'homeroom-drawer-open') createDialog.classList.add('hr-scheduling-active');
    if (event.data?.kind === 'homeroom-drawer-close') createDialog.classList.remove('hr-scheduling-active');
  });

  function openOrderDetail(dialog,row,{goSchedule=false}={}) {
    const order = {
      ...row.order, id: row.order?.id ?? row.id, course: row.name,
      created: row.start, type: row.type, attribute: row.property,
      handler: row.suborders ? row.order.handler : row.handler,
      status: row.suborders ? row.order.status : row.status, finished: row.end, applicant: row.applicant,
      submission: row.submission || {courses: []}
    };
    delete order.childOrders;
    const params = new URLSearchParams({
      'embed-homeroom-order-detail': '1', 'order-list-view': String(order.id),
      'order-mode': row.suborders ? 'combined' : 'individual'
    });
    if(goSchedule)params.set('open-renewal-formal','1');
    const frame = document.createElement('iframe');
    frame.className = 'hr-order-detail-frame';
    frame.title = row.suborders ? '组合排课单详情' : '排课单详情';
    frame.src = `educator.html?${params}#flow-order=${encodeURIComponent(JSON.stringify(order))}`;
    dialog.replaceChildren(frame);
    dialog.setAttribute('aria-label',frame.title);
    const close = event => {
      if(event.source === frame.contentWindow && event.origin === location.origin
        && event.data?.kind === 'homeroom-order-detail-close') dialog.close();
    };
    window.addEventListener('message',close);
    dialog.addEventListener('close',() => {
      window.removeEventListener('message',close);
      dialog.removeAttribute('aria-label');
      frame.remove();
      renderRows();
    },{once:true});
    if(!dialog.open)dialog.showModal();
  }

  function openRenewalFormalOrder(dialog,id){
    const row=orders.find(item=>String(item.order?.id)===String(id));
    if(!row)return;
    openOrderDetail(dialog,row,{goSchedule:true});
  }
  panel.addEventListener('renewal-open-formal-order',event=>{
    const dialog=event.target.closest('dialog');
    if(dialog)openRenewalFormalOrder(dialog,event.detail.id);
  });

  function renderRows() {
    const currentRow = row => {
      if (row.status === '已撤回') return row;
      const order = assignment.apply(row.order || {id:row.id,status:row.status,handler:row.handler});
      return {...row,status:order.status,handler:order.handler};
    };
    let source = page.rows;
    if (source === orders) {
      source = orderMode === 'combined' ? combinedOrders.map(row => {
        const summary = assignment.summarize(row.order);
        return {...row,status:summary.status,handler:summary.handler};
      }) : orders.map(currentRow);
    } else {
      const approvals=renewalApprovals();
      source=renewals.map(row=>renewalListRow(row,approvals));
    }
    if(page.rows===orders && orderMode==='individual'){
      let drafts=[];
      try { drafts=JSON.parse(localStorage.getItem('teacher-scheduling-v3-pending-submissions-homeroom')||'[]'); } catch {}
      if(Array.isArray(drafts))source=[...drafts.filter(draft=>draft.savedForLater).map(draft=>({
        draftId:draft.id,name:draft.course,start:draft.created,type:types[0],handler:'--',status:'待提交',
        end:'--',applicant:owner,property:properties[0],dedicated:draft.dedicated??true
      })),...source];
    }
    const results = source.filter(row => row.dedicated === dedicated && Object.entries(filters).every(([key, value]) => {
      const query=value.trim();
      if (!query) return true;
      const range=/^(created|transferredAt|completedAt)(From|To)$/.exec(key);
      if(range){
        const date=row[range[1]]?.slice(0,10);
        return Boolean(date&&(range[2]==='From'?date>=query:date<=query));
      }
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
        ${page.columns.map(([key]) => `<td title="${escape(row[key]??'--')}">${page.rows === orders && key === 'name'
          ? action(row.draftId?'resume':'view', (row.combined ? '<span class="order-origin-badge">组合</span>' : '') + escape(row[key]))
          : escape(row[key]===undefined||row[key]===null||row[key]===''?'--':row[key])}</td>`).join('')}
        <td>${page.rows === orders ? (row.draftId ? action('resume','去提交') : !row.suborders && row.status === '待分配' ? action('withdraw', '撤回') : '')
          : action('preview', '预览') + action('view', '查看') + action('delete', '删除')}</td><td></td>
      </tr>`).join('') || `<tr><td colspan="${page.columns.length + 2}" class="hr-empty">暂无数据</td></tr>`;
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
    if (ordersPage && actionName === 'view' && row) {
      openOrderDetail(dialog,row);
      return;
    }
    if (actionName === 'add' && !ordersPage) {
      window.homeroomRenewalForm.open(dialog, saveRenewalPlan);
      return;
    }
    if (!ordersPage && actionName === 'preview' && row) {
      window.homeroomRenewalPreview.open(dialog,row,renewalOrder(row),trigger);
      return;
    }
    if (!ordersPage && actionName === 'view' && row) {
      openRenewalDetail(dialog,row,trigger);
      return;
    }
    if (!row || !['delete','withdraw'].includes(actionName)) return;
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
        const original = orders.find(item => (item.order?.id ?? item.id) === (row.order?.id ?? row.id));
        if (original) original.status = '已撤回';
      }
      if (actionName === 'delete') {renewals.splice(renewals.indexOf(row), 1);saveRenewalRows();}
      dialog.close();
      renderRows();
    });
    dialog.showModal();
  }

  function applyRenewalCompletion(row,snapshot) {
    if(!snapshot?.formalGeneratedAt)return;
    row.formalGeneratedAt=snapshot.formalGeneratedAt;
    row.completedAt=snapshot.formalGeneratedAt;
    row.status=row.transferredAt?'教务已完结':'已完结';
  }

  function createRenewalFormalOrder(row,previewOrder){
    if(row.formalOrder)return;
    const snapshot=previewOrder.renewalPreview;
    const submission=previewOrder.submission;
    const order={
      id:'renewal-formal-'+crypto.randomUUID(),source:'homeroom',renewalId:row.id,
      course:assignment.combinedName(submission),status:'处理中',type:'1V1排课单',attribute:'新增排课单',
      created:snapshot.formalGeneratedAt,handler:row.handler||row.creator,applicant:row.creator,finished:'--',
      submission:{...submission},renewalFormalSnapshot:{...snapshot,draft:null}
    };
    if(!assignment.combined(order))order.course=assignment.packageName(submission,submission.packages?.[0]||{courses:submission.courses});
    const results=orderRowsFor(order,row.dedicated);
    let offset=0;
    for(const result of results.rows){
      const count=result.order.submission.courses.length;
      const renumber=id=>Number(id.slice(7))-offset;
      const remap=map=>Object.fromEntries(Object.entries(map||{}).filter(([id])=>renumber(id)>0&&renumber(id)<=count)
        .map(([id,value])=>['course-'+renumber(id),value]));
      result.order.renewalFormalSnapshot={...order.renewalFormalSnapshot,selected:remap(snapshot.selected),direct:remap(snapshot.direct),
        resultLessons:snapshot.resultLessons.filter(([, ,id])=>renumber(id)>0&&renumber(id)<=count)
          .map(([date,slot,id,remark])=>[date,slot,'course-'+renumber(id),remark])};
      offset+=count;
    }
    order.renewalFormalChildren=results.rows.map(item=>({id:item.order.id,snapshot:item.order.renewalFormalSnapshot}));
    row.formalOrder=order;
    row.linkedOrderIds=[order.id];
    row.formalOrderResults=results.rows.map((item,index)=>({
      id:item.order.id,name:item.name,package:submission.packages?.[index]?.name,
      courses:item.courses.map(course=>[course.item,course.subject||course.name,course.board,course.mode].filter(part=>part&&part!=='--').join('-')).join('、'),
      at:snapshot.formalGeneratedAt,created:'创建成功',synced:'已同步'
    }));
    orders.unshift(...results.rows);
    if(results.parent)combinedOrders.unshift(results.parent);
  }

  function saveRenewalPlan(student, courses, previewOrder, current, operation) {
    if (current) {
      if(courses)current.renewalCourses = courses;
      if(!current.renewalPlans){
        const legacy=renewalOrder(current).renewalPreview;
        current.renewalPlans=legacy?.resultLessons?.length?[{id:'legacy',snapshot:legacy}]:[];
      }
      if(operation){
        if(operation.action==='生成方案'){
          current.renewalPlans.push({id:crypto.randomUUID(),snapshot:previewOrder.renewalPreview});
        }
        if(operation.action==='发起正式排课')createRenewalFormalOrder(current,previewOrder);
      }
      current.previewOrder = previewOrder;
      applyRenewalCompletion(current,previewOrder.renewalPreview);
      saveRenewalRows();
      return current;
    }
    const identity={id:previewOrder.id,student,customerNo:renewalCustomerNumbers[student]||'',created:plans.timestamp()};
    if(!plans.allocate(renewals,identity))return null;
    const name=plans.name(identity,'续排方案');
    const row = {
      ...identity,name,creator:owner,dedicated,
      package: [...new Set(courses.map(course => course.package))].join('、'),
      course: courses.map(course => course.course).join('、'),
      hours: courses.reduce((total, course) => total + course.hours, 0),
      renewalCourses: courses, renewalPlans:[], previewOrder:{...previewOrder,course:name,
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
    if(page?.rows===renewals&&event.key===approvalStore)renderRows();
  });
  showPage();
})();
