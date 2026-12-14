(() => {
  const panel = document.getElementById('hrLessonApprovalsPage');
  const toggle = document.getElementById('hrManagementToggle');
  const menu = document.getElementById('hrManagementMenu');
  const link = document.getElementById('hrLessonApprovalsMenu');
  const detail = document.getElementById('hrLessonApprovalDetail');
  const cancelDetail = document.getElementById('hrCancelApprovalDetail');
  const filters = panel.querySelector('form');
  const table = panel.querySelector('tbody');
  const pagination = panel.querySelector('.hr-approval-pagination');
  const tabs = [...panel.querySelectorAll('[data-approval-tab]')];
  const headings = ['排课单名称', '发起时间', '排课单类型', '排课单状态', '完成时间', '申请人姓名'];
  const replanHeadings = ['学生信息', '取消总课时', '新排总课时', '发起时间', '发起人', '完成时间', '查看'];
  const courseHeadings = ['班级名称', '班级编号', '课程名称', '课时', '授课老师', '班课班主任', '排课单名称'];
  const headingRow = panel.querySelector('thead tr');
  const standardHeadings = [...headingRow.childNodes];
  const statusFilter = filters.elements.status;
  const summaryFields = detail.querySelector('.hr-approval-fields');
  const replanContent = detail.querySelector('.hr-replan-approval-content');
  const replanMeta = detail.querySelector('.hr-replan-approval-meta');
  const shown = value => value == null || value === '' || value === '--' ? '—' : String(value);
  const formatHours = hours => Number(hours.toFixed(2)).toString();
  const records = {
    attendance: [
      ['授课反馈产品验收-英联邦学科-ALEVEL-计算机-1V1', '2026-12-03 16:10:25', '1V1排课单', '李春玲'],
      ['英联邦学科-ALEVEL-数学-1V1', '2026-12-03 13:42:10', '1V1排课单', '常竞文'],
      ['英联邦语培-雅思-阅读-1V1', '2026-12-02 09:15:00', '1V1排课单', '李春玲']
    ],
    cancel: [
      ['授课反馈产品验收-英联邦学科-ALEVEL-商务&会计-1v1', '2026-12-07 10:29:59', '1V1排课单', '李春玲'],
      ['吴天任-英联邦学科-ALEVEL-商务-1V1', '2026-09-22 13:24:24', '1V1排课单', '李春玲'],
      ['英联邦学科-ALEVEL-数学&会计-1V8', '2026-09-21 16:50:56', '自组班排课单', '李春玲'],
      ['论文回归5-英联邦竞赛-英语论文写作', '2026-09-21 13:52:49', '1V1排课单', '李春玲'],
      ['重置222-英研课程-英国大学课程-工程', '2026-06-29 16:34:32', '1V1排课单', '常竞文'],
      ['重置11-英研课程-英国大学课程-生物', '2026-06-29 15:13:19', '1V1排课单', '常竞文'],
      ['论文0315-01-英联邦背提-IPQ/EPQ-1V1', '2026-03-18 09:56:44', '1V1排课单', '李春玲'],
      ['测试0906-英联邦学科-GCSE-地理-1V1', '2025-03-03 18:25:18', '1V1排课单', '李春玲'],
      ['论文0315-03-英联邦背提-IPQ/EPQ-1V1', '2024-12-10 11:29:33', '1V1排课单', '李春玲'],
      ['林俊杰教务优化-英联邦牛剑-模拟面试', '2024-05-21 15:57:20', '1V1排课单', '测试老师1'],
      ['流程36-英联邦学科-GCSE-物理&生物', '2024-05-20 13:48:40', '1V1排课单', '田震宇'],
      ['英联邦学科-ALEVEL-物理-1V1', '2024-05-17 10:22:00', '1V1排课单', '常竞文'],
      ['英联邦语培-雅思-听力-1V1', '2024-05-16 09:07:00', '1V1排课单', '李春玲']
    ]
  };
  let activeTab = 'cancel';
  let criteria = {applicant: '', name: '', status: '待审批'};
  let page = 1;
  let size = 10;
  let pageCount = 1;

  const statusFor = record => record[4] || '待审批';
  const valuesFor = ([name, started, type, applicant, status = '待审批', finished = '--']) =>
    [name, started, type, status, finished, applicant];

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }
  function showPage() {
    const active = location.hash === link.hash;
    if (active) {
      setMenu(true);
      link.setAttribute('aria-current', 'page');
      link.scrollIntoView({block: 'nearest'});
    } else {
      link.removeAttribute('aria-current');
      if (detail.open) detail.close();
      if (cancelDetail.open) cancelDetail.close();
    }
  }
  toggle.addEventListener('click', () => {
    setMenu(menu.hidden);
    if (!menu.hidden) link.scrollIntoView({block:'nearest'});
  });
  window.addEventListener('hashchange', showPage);

  function courseRows(lessons,order){
    const groups=new Map();
    const packages=window.packageOrderAssignment.packages(order);
    for(const lesson of lessons){
      const packageIndex=lesson.package?packages.findIndex(pack=>pack.name===lesson.package):-1;
      const child=order.suborders?.find(item=>item.packageIndex===packageIndex);
      const className=lesson.className||child?.className||order.className||
        (order.attribute==='新增排课单'?order.course?.replace(/-新增$/,''):'');
      const values=[className,lesson.classNumber||lesson.classNo||child?.classNumber||order.classNumber,
        lesson.course,lesson.teacher,lesson.classTeacher||order.classTeacher,child?.course||order.course];
      const key=JSON.stringify(values);
      const hours=(groups.get(key)?.hours||0)+(Number(lesson.hours)||0);
      groups.set(key,{values,hours});
    }
    return [...groups.values()];
  }

  function replans(){
    const orders=window.classChangeOrders.read();
    const ordersById=new Map(orders.map(order=>[order.id,order]));
    const results=orders.flatMap(cancellation=>{
      if(cancellation.source!=='homeroom-change'||!cancellation.linkedNewOrderId)return [];
      const newOrder=ordersById.get(cancellation.linkedNewOrderId);
      if(!newOrder)return [];
      const {submission,created,finished,applicant}=cancellation;
      const original=courseRows(cancellation.change?.original||[],cancellation);
      const scheduled=courseRows(newOrder.scheduleCompletion?.lessons||[],newOrder);
      return [{
        name:submission.studentInfo?.name||submission.student,
        number:submission.studentInfo?.number||submission.customerNo,
        original,scheduled,created,finished,applicant,
        cancelledHours:original.reduce((sum,row)=>sum+row.hours,0),
        newHours:scheduled.reduce((sum,row)=>sum+row.hours,0)
      }];
    });
    return results.sort((a,b)=>(b.created||'').localeCompare(a.created||''));
  }

  function fieldsFor(target,entries){
    target.replaceChildren(...entries.flatMap(([label,value])=>{
      const key=document.createElement('dt');
      key.textContent=label;
      const field=document.createElement('dd');
      field.textContent=shown(value);
      return [key,field];
    }));
  }

  function courseSection(title,totalLabel,total,rows){
    const section=document.createElement('section');
    const heading=document.createElement('div');
    heading.className='hr-replan-approval-heading';
    const name=document.createElement('h3');
    name.textContent=title;
    const amount=document.createElement('strong');
    amount.textContent=totalLabel+'：'+formatHours(total);
    heading.append(name,amount);
    const wrap=document.createElement('div');
    wrap.className='hr-table-scroll';
    const list=document.createElement('table');
    list.className='hr-table hr-replan-approval-table';
    list.setAttribute('aria-label',title);
    const headers=list.createTHead().insertRow();
    for(const label of courseHeadings){
      const th=document.createElement('th');
      th.scope='col';
      th.textContent=label;
      headers.append(th);
    }
    const body=list.createTBody();
    for(const {values:[className,classNo,course,teacher,owner,orderName],hours} of rows){
      const row=body.insertRow();
      for(const value of [className,classNo,course,formatHours(hours),teacher,owner,orderName]){
        row.insertCell().textContent=shown(value);
      }
    }
    if(!rows.length){
      const empty=body.insertRow().insertCell();
      empty.colSpan=courseHeadings.length;
      empty.textContent='暂无课程';
    }
    wrap.append(list);
    section.append(heading,wrap);
    return section;
  }

  function showReplanDetail(record){
    document.getElementById('hrLessonApprovalDetailTitle').textContent='取消重排详情';
    replanContent.replaceChildren(
      courseSection('原课程信息','取消总课时',record.cancelledHours,record.original),
      courseSection('新课程信息','新排总课时',record.newHours,record.scheduled)
    );
    fieldsFor(replanMeta,[['发起人',record.applicant],['发起时间',record.created],['完成时间',record.finished]]);
  }

  const cancelExample = {
    studentName: '授课反馈产品验收', classNumber: '01077801261102-0001', classTeacher: '李春玲',
    change: {
      original: [{date:'2026-11-02',time:'13:30-15:30',course:'ALEVEL-商务-OCR-线上',teacher:'李春玲',mode:'线上',hours:2,teacherLevel:'明星'}],
      reasons: ['不可抗力客观原因 / 突发疾病']
    }
  };
  let selectedCancellation;
  const cancelBadge = panel.querySelector('[data-approval-tab="cancel"] .hr-red-badge');
  function showCancelDetail(record) {
    selectedCancellation = record;
    const [className,,type,applicant,status,finished,reviewer] = record;
    const data = record === records.cancel[0] ? cancelExample : {};
    const classFields = cancelDetail.querySelector('.hr-cancel-class-fields');
    const entries = [['学生姓名',data.studentName],['班级编号',data.classNumber],['班级名称',className],['班课班主任',data.classTeacher]];
    classFields.replaceChildren(...entries.map(([label,value]) => {
      const field = document.createElement('div');
      fieldsFor(field,[[label,value]]);
      return field;
    }));
    const approvalStatus = status || '待审批';
    const stamp = cancelDetail.querySelector('.hr-cancel-approval-status');
    stamp.textContent = approvalStatus;
    stamp.dataset.status = approvalStatus;
    const order = {type,attribute:'变更排课单',status:approvalStatus,applicant,handler:reviewer,finished,
      change:{...data.change,types:['取消课节']}};
    cancelDetail.querySelector('.hr-cancel-approval-order').innerHTML = window.processingOrderDetail.renderClassChange(order,{lessonApproval:true});
    cancelDetail.querySelector('footer').hidden = approvalStatus !== '待审批';
    cancelDetail.showModal();
  }
  cancelDetail.addEventListener('click',event => {
    const decision=event.target.closest('[data-cancel-decision]')?.dataset.cancelDecision;
    if(!decision || !selectedCancellation || statusFor(selectedCancellation)!=='待审批')return;
    selectedCancellation[4]=decision;
    selectedCancellation[5]=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai',hour12:false});
    selectedCancellation[6]='李春玲';
    if(cancelBadge)cancelBadge.textContent=records.cancel.filter(record=>statusFor(record)==='待审批').length;
    cancelDetail.close();
    render();
  });

  function showDetail(record) {
    if(activeTab==='cancel'){showCancelDetail(record);return;}
    const isReplan=activeTab==='replan';
    detail.classList.toggle('hr-replan-approval-detail',isReplan);
    summaryFields.hidden=isReplan;
    replanContent.hidden=!isReplan;
    replanMeta.hidden=!isReplan;
    if(isReplan)showReplanDetail(record);
    else{
      document.getElementById('hrLessonApprovalDetailTitle').textContent =
        tabs.find(tab => tab.dataset.approvalTab === activeTab).firstChild.textContent.trim() + '详情';
      fieldsFor(summaryFields,valuesFor(record).map((value,index)=>[headings[index],value]));
    }
    detail.showModal();
  }

  function render() {
    const isReplan=activeTab==='replan';
    const includes=(value,query)=>String(value??'').toLowerCase().includes(query||'');
    const matched=isReplan?replans().filter(record=>
      includes([record.name,record.number].join(' '),criteria.name)&&includes(record.applicant,criteria.applicant))
      :records[activeTab].filter(record =>
        includes(record[0],criteria.name)&&includes(record[3],criteria.applicant)&&
        (!criteria.status || statusFor(record)===criteria.status));
    pageCount = Math.max(1, Math.ceil(matched.length / size));
    page = Math.max(1, Math.min(page, pageCount));
    table.replaceChildren();
    for (const record of matched.slice((page - 1) * size, page * size)) {
      const row = table.insertRow();
      if(isReplan){
        const student=row.insertCell();
        const label=shown(record.name)+(record.number?'（'+record.number+'）':'');
        if(record.number){
          const link=document.createElement('a');
          link.className='hr-service-link';
          link.href='#student='+encodeURIComponent(record.number);
          link.textContent=label;
          student.append(link);
        }else student.textContent=label;
        for(const value of [formatHours(record.cancelledHours),formatHours(record.newHours),record.created,record.applicant,record.finished]){
          row.insertCell().textContent=shown(value);
        }
      }else valuesFor(record).forEach((value, index) => {
        const cell = row.insertCell();
        cell.textContent = value;
        if (index === 0) cell.title = value;
      });
      const view = document.createElement('button');
      view.type = 'button';
      view.className = 'hr-service-link';
      view.textContent = '查看';
      view.addEventListener('click', () => showDetail(record));
      row.insertCell().append(view);
      if(!isReplan)row.insertCell();
    }
    if (!matched.length) {
      const empty = table.insertRow().insertCell();
      empty.className = 'hr-empty';
      empty.colSpan = isReplan?replanHeadings.length:8;
      empty.textContent = '暂无审批记录';
    }
    const pages = Array.from({length: pageCount}, (_, index) => index + 1);
    pagination.innerHTML = `
      <button type="button" data-page="${page - 1}" aria-label="上一页" ${page === 1 ? 'disabled' : ''}>‹</button>
      ${pages.map(number => number === page
        ? `<span class="hr-page-current" aria-current="page">${number}</span>`
        : `<button type="button" data-page="${number}" aria-label="第${number}页">${number}</button>`).join('')}
      <button type="button" data-page="${page + 1}" aria-label="下一页" ${page === pageCount ? 'disabled' : ''}>›</button>
      <select aria-label="每页条数">${[10, 20, 50].map(value =>
        `<option value="${value}" ${value === size ? 'selected' : ''}>${value}条/页</option>`).join('')}</select>
      <span>共 ${matched.length} 条</span>
      <label>前往 <input type="number" min="1" max="${pageCount}" value="${page}" aria-label="前往页码"> 页</label>`;
  }
  function readFilters() {
    criteria = Object.fromEntries([...new FormData(filters)].map(([name, value]) =>
      [name, value.trim().toLowerCase()]));
    page = 1;
    render();
  }

  for (const tab of tabs) {
    const badge = tab.querySelector('.hr-red-badge');
    if (badge) badge.textContent = records[tab.dataset.approvalTab].filter(record => statusFor(record) === '待审批').length;
    tab.addEventListener('click', () => {
      if (activeTab === tab.dataset.approvalTab) return;
      activeTab = tab.dataset.approvalTab;
      tabs.forEach(item => item.setAttribute('aria-pressed', String(item === tab)));
      const isReplan=activeTab==='replan';
      statusFilter.disabled=isReplan;
      statusFilter.closest('label').hidden=isReplan;
      filters.querySelector('[data-approval-applicant-label]').textContent=isReplan?'发起人':'申请人名称';
      filters.querySelector('[data-approval-name-label]').textContent=isReplan?'学生信息':'排课单名称';
      headingRow.replaceChildren(...(isReplan?replanHeadings.map(label=>{
        const cell=document.createElement('th');
        cell.scope='col';
        cell.textContent=label;
        return cell;
      }):standardHeadings));
      filters.reset();
    });
  }
  filters.addEventListener('submit', event => {
    event.preventDefault();
    readFilters();
  });
  filters.addEventListener('reset', () => queueMicrotask(readFilters));
  pagination.addEventListener('click', event => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    page = Number(button.dataset.page);
    render();
  });
  pagination.addEventListener('change', event => {
    if (event.target.matches('select')) {
      size = Number(event.target.value);
      page = 1;
    } else page = Math.trunc(Number(event.target.value)) || page;
    render();
  });
  window.addEventListener('class-change-orders-updated',()=>{if(activeTab==='replan')render();});
  render();
  showPage();
})();
