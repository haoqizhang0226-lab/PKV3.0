(() => {
  const byId = id => document.getElementById(id);
  const menu = byId('teachingManageSubmenu');
  const toggle = byId('teachingManageToggle');
  const breadcrumb = byId('teachingBreadcrumb');
  const pages = {
    approval: byId('teachingApprovalPage'),
    scheduleManage: byId('teachingSchedulePage'),
    schedule: byId('teachingSchedulePage'),
    settings: byId('teachingSettingsPage')
  };
  const pageNames = { approval: '排课审批', scheduleManage: '排课管理', schedule: '日程管理', settings: '配置中心' };
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    toggle.querySelector('em').textContent = expanded ? '⌄' : '⌃';
    menu.hidden = expanded;
  });
  menu.addEventListener('click', event => {
    const button = event.target.closest('[data-teaching-page]');
    if (!button) return;
    const selected = button.dataset.teachingPage;
    const selectedPage = pages[selected];
    for (const page of new Set(Object.values(pages))) page.hidden = page !== selectedPage;
    for (const item of menu.querySelectorAll('[data-teaching-page]')) {
      const active = item === button;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
    breadcrumb.textContent = `管理-${pageNames[selected]}`;
    byId('teachingSchedulePage').setAttribute('aria-label', selected === 'scheduleManage' ? '排课管理' : '日程管理');
    if (selected === 'scheduleManage' || selected === 'schedule') setScheduleMode(selected);
  });

  const picker = byId('teachingTeacherPicker');
  const backdrop = byId('teachingTeacherBackdrop');
  const teacher = byId('teachingTeacher');
  const search = byId('teachingTeacherSearch');
  const results = byId('teachingTeacherResults');
  const teachers = ['李春玲', '王若华', '刘敏'];
  function renderTeachers() {
    const keyword = search.value.trim();
    const matches = teachers.filter(name => name.includes(keyword));
    results.replaceChildren(...matches.map(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', () => {
        teacher.value = name;
        closePicker();
      });
      return button;
    }));
    if (!matches.length) results.textContent = '暂无匹配教师';
  }
  function openPicker() {
    picker.hidden = false;
    backdrop.hidden = false;
    search.value = teacher.value;
    renderTeachers();
    search.focus();
  }
  function closePicker() {
    picker.hidden = true;
    backdrop.hidden = true;
  }
  byId('teachingChooseTeacher').addEventListener('click', openPicker);
  byId('teachingTeacherClose').addEventListener('click', closePicker);
  backdrop.addEventListener('click', closePicker);
  search.addEventListener('input', renderTeachers);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !picker.hidden) closePicker();
  });

  const form = byId('teachingScheduleFilters');
  const result = byId('teachingScheduleResult');
  const emptyMarkup = '<p>您还未选择教师和日期，</p><p>请在上方选择您需要查询的教师和日期进行查询～</p>';
  const entries = new Set();
  const manageRules = new Set();
  let activeScheduleMode = 'schedule';
  let toastTimer;
  function toast(message) {
    const element = byId('teachingToast');
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, 2400);
  }
  function selectedDates() {
    const start = byId('teachingStartDate').value;
    const end = byId('teachingEndDate').value;
    if (!teacher.value.trim() || !start || !end) {
      toast('请选择教师和日期');
      return null;
    }
    if (end < start) {
      toast('结束日期不能早于开始日期');
      return null;
    }
    return { start, end };
  }
  function showEmpty() {
    result.classList.remove('has-data');
    result.innerHTML = emptyMarkup;
  }
  function setScheduleMode(mode) {
    if (activeScheduleMode !== mode) showEmpty();
    activeScheduleMode = mode;
    const isManage = mode === 'scheduleManage';
    byId('teachingPeriods').hidden = isManage;
    byId('teachingManagePeriod').hidden = !isManage;
    byId('teachingPeriodLabel').htmlFor = isManage ? 'teachingManagePeriod' : 'teachingPeriods';
    byId('teachingAddTime').textContent = isManage ? '设置早晚课规则' : '添加可排课时间';
    byId('teachingRemoveTime').hidden = isManage;
  }
  function periodValues() {
    if (activeScheduleMode === 'scheduleManage') {
      const selected = byId('teachingManagePeriod').value;
      return selected ? [selected] : [];
    }
    return byId('teachingPeriods').value.split(';').map(value => value.trim()).filter(Boolean);
  }
  function ruleKey(dates, period) {
    return [teacher.value.trim(), dates.start, dates.end, byId('teachingWeekday').value, period].join('|');
  }
  function showResults() {
    const dates = selectedDates();
    if (!dates) return;
    const values = periodValues();
    if (activeScheduleMode === 'scheduleManage' && !values.length) return toast('请选择早课或晚课');
    const periods = values.length ? values : ['08:20-10:20'];
    const table = document.createElement('table');
    const head = document.createElement('thead');
    head.innerHTML = activeScheduleMode === 'scheduleManage'
      ? '<tr><th>日期</th><th>教师姓名</th><th>星期</th><th>时段</th><th>规则状态</th></tr>'
      : '<tr><th>日期</th><th>教师姓名</th><th>星期</th><th>可排课时段</th><th>操作</th></tr>';
    const body = document.createElement('tbody');
    for (const period of periods) {
      const row = document.createElement('tr');
      const date = document.createElement('td');
      date.textContent = `${dates.start} 至 ${dates.end}`;
      const name = document.createElement('td');
      name.textContent = teacher.value.trim();
      const weekday = document.createElement('td');
      weekday.textContent = byId('teachingWeekday').value || '全部';
      const time = document.createElement('td');
      time.textContent = period;
      const operation = document.createElement('td');
      if (activeScheduleMode === 'scheduleManage') {
        operation.textContent = manageRules.has(ruleKey(dates, period)) ? '已设置' : '未设置';
      } else {
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = period;
        box.checked = entries.has(period);
        box.setAttribute('aria-label', `选择${period}`);
        operation.append(box);
      }
      row.append(date, name, weekday, time, operation);
      body.append(row);
    }
    table.append(head, body);
    result.replaceChildren(table);
    result.classList.add('has-data');
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    showResults();
  });
  form.addEventListener('reset', () => {
    if (activeScheduleMode === 'schedule') entries.clear();
    setTimeout(showEmpty, 0);
  });
  byId('teachingAddTime').addEventListener('click', () => {
    const dates = selectedDates();
    if (!dates) return;
    const values = periodValues();
    if (activeScheduleMode === 'scheduleManage') {
      if (!values.length) return toast('请选择早课或晚课');
      manageRules.add(ruleKey(dates, values[0]));
      showResults();
      toast('已设置早晚课规则（原型演示）');
      return;
    }
    if (!values.length) return toast('请输入可排课时段');
    values.forEach(value => entries.add(value));
    showResults();
    toast('已添加可排课时间');
  });
  byId('teachingRemoveTime').addEventListener('click', () => {
    if (!selectedDates()) return;
    const selected = [...result.querySelectorAll('input[type="checkbox"]:checked')].map(input => input.value);
    if (!selected.length) return toast('请先查询并选择可排课时段');
    selected.forEach(value => entries.delete(value));
    showResults();
    toast('已删除所选可排课时间');
  });

  const {formalApprovalSources,approvalSources,approvalTypeLabels,approvalSchedules,records:allApprovals,sourceLabel,typeLabel,firstDate:approvalFirstDate,decide,watches}=window.schedulingApprovals;
  const approvalEntry=new URLSearchParams(location.search);
  const embeddedApprovalId=window.parent!==window?approvalEntry.get('approval-detail'):null;
  byId('teachingApprovalSource').append(...approvalSources.map(value=>new Option(value)));
  byId('teachingApprovalType').append(...Object.values(approvalTypeLabels).map(value=>new Option(value)));
  window.addEventListener('storage', event => {
    if (watches(event.key)) renderApprovals();
  });
  const approvalFilters = byId('teachingApprovalFilters');
  const approvalRows = byId('teachingApprovalRows');
  function renderApprovals() {
    const fields = [
      ['source', byId('teachingApprovalSource').value],
      ['type', byId('teachingApprovalType').value],
      ['classType', byId('teachingApprovalClassType').value],
      ['scheduleType', byId('teachingApprovalScheduleType').value],
      ['status', byId('teachingApprovalStatus').value],
      ['result', byId('teachingApprovalResult').value]
    ];
    const applicant = byId('teachingApprovalApplicant').value.trim();
    const subject = byId('teachingApprovalSubject').value.trim();
    const reviewer = byId('teachingApprovalReviewer').value.trim();
    const appliedFrom = byId('teachingApprovalAppliedFrom').value;
    const appliedTo = byId('teachingApprovalAppliedTo').value;
    const reviewedFrom = byId('teachingApprovalReviewedFrom').value;
    const reviewedTo = byId('teachingApprovalReviewedTo').value;
    const inDateRange = (value, from, to) => {
      if (!from && !to) return true;
      if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
      return (!from || value.slice(0, 10) >= from) && (!to || value.slice(0, 10) <= to);
    };
    const visible = allApprovals().filter(record =>
      fields.every(([key, value]) => !value || (key==='source'?sourceLabel(record):key==='type'?typeLabel(record):record[key]) === value) &&
      (!subject || record.subject.includes(subject)) &&
      (!applicant || record.applicant.includes(applicant)) &&
      (!reviewer || record.reviewer.includes(reviewer)) &&
      inDateRange(record.appliedAt, appliedFrom, appliedTo) &&
      inDateRange(record.reviewedAt, reviewedFrom, reviewedTo)
    );
    approvalRows.replaceChildren();
    for (const record of visible) {
      const row = document.createElement('tr');
      for (const key of ['source', 'type', 'classType', 'subject', 'scheduleType', 'applicant', 'appliedAt', 'status', 'result', 'reviewer', 'reviewedAt']) {
        const cell = document.createElement('td');
        cell.textContent = key==='source'?sourceLabel(record):key==='type'?typeLabel(record):record[key];
        if (key === 'status' || key === 'result') cell.className = `teaching-approval-${record[key] === '通过' ? 'pass' : record[key] === '驳回' ? 'reject' : record[key] === '待审批' ? 'pending' : 'neutral'}`;
        row.append(cell);
      }
      const action = document.createElement('td');
      const view = document.createElement('button');
      view.type = 'button';
      view.className = 'teaching-view-approval';
      view.dataset.approval = record.id;
      view.textContent = '查看';
      action.append(view);
      row.append(action);
      approvalRows.append(row);
    }
    if (!visible.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 12;
      cell.className = 'teaching-approval-empty';
      cell.textContent = '暂无符合条件的审批记录';
      row.append(cell);
      approvalRows.append(row);
    }
    byId('teachingApprovalCount').textContent = `共 ${visible.length} 条`;
  }
  approvalFilters.addEventListener('submit', event => {
    event.preventDefault();
    if ((byId('teachingApprovalAppliedFrom').value && byId('teachingApprovalAppliedTo').value && byId('teachingApprovalAppliedFrom').value > byId('teachingApprovalAppliedTo').value) ||
        (byId('teachingApprovalReviewedFrom').value && byId('teachingApprovalReviewedTo').value && byId('teachingApprovalReviewedFrom').value > byId('teachingApprovalReviewedTo').value)) {
      toast('结束日期不能早于开始日期');
      return;
    }
    renderApprovals();
  });
  approvalFilters.addEventListener('reset', () => setTimeout(renderApprovals, 0));
  renderApprovals();

  const approvalDialog = byId('teachingApprovalDialog');
  const approvalBackdrop = byId('teachingApprovalBackdrop');
  const approvalFooter = approvalDialog.querySelector('footer');
  const approvalSchedule = byId('teachingApprovalSchedule');
  const approvalAvailability = byId('teachingApprovalAvailability');
  const teacherOptions = byId('teachingApprovalTeacherOptions');
  const approvalOutcome = byId('teachingApprovalOutcome');
  const rejectForm = byId('teachingApprovalRejectForm');
  const rejectReason = byId('teachingApprovalRejectReason');
  const rejectError = byId('teachingApprovalRejectError');
  const rejectButton = byId('teachingApprovalReject');
  const passButton = byId('teachingApprovalPass');
  const cancelRejectButton = byId('teachingApprovalCancelReject');
  const dingRejectSheet=byId('dingRejectSheet');
  const dingRejectReason=byId('dingRejectReason');
  let approvalOpener = null;
  let selectedApproval = null;
  function setRejectMode(enabled) {
    rejectForm.hidden = !enabled;
    rejectError.hidden = true;
    rejectButton.textContent = enabled ? '确认驳回' : '驳回';
    cancelRejectButton.hidden = !enabled;
    passButton.hidden = enabled;
    if (!enabled) rejectReason.value = '';
  }
  function demoApprovalAvailability(teacher,date,appliedAt){
    const {standardSlots,weeksFromDays}=window.teacherAvailabilityCalendar;
    const start=new Date(date+'T00:00:00Z').getTime();
    return [teacher,'郑扬扬（VA000755）','王紫（VA001968）'].map((name,index)=>({
      teacher:name,capturedAt:appliedAt.replace(' ','T')+':00+08:00',
      weeks:weeksFromDays(Array.from({length:21},(_,offset)=>({
        date:new Date(start+offset*86400000).toISOString().slice(0,10),
        times:standardSlots.filter((_,slotIndex)=>(offset+index+slotIndex)%3===0)
      })))
    }));
  }
  function approvalDetail(record){
    const detail=record.detail||{};
    const demo=record.orderKey?null:approvalSchedules[record.id];
    const mode=detail.mode||(record.subject.endsWith('线上')?'线上':'线下');
    const sessions=detail.sessions??(demo?.sessions||[]).map(([date,time,className,campus,hours])=>({date,time,course:record.subject,className,mode,campus:mode==='线上'?'—':campus,hours:Number(hours)}));
    const teacher=record.teacher||demo?.teacher||'夏红微（VA002413）';
    const firstDate=approvalFirstDate(record);
    const availability=detail.availability??(record.orderKey?[{teacher,weeks:[]}]:demoApprovalAvailability(teacher,firstDate,record.appliedAt));
    return {sessions,teacher,firstDate,availability,mode,campus:detail.campus||sessions[0]?.campus||(record.orderKey||mode==='线上'?'':'雅仕校区'),
      hours:detail.hours??(record.orderKey?null:sessions.length?sessions.reduce((sum,lesson)=>sum+lesson.hours,0):2),
      lessonCount:detail.lessonCount??(record.orderKey?null:sessions.length||1),
      requirement:detail.requirement||(record.orderKey?'':'优先安排在学生与老师均有空的时段，请核实首课时间。'),
      overloadDates:detail.overloadDates,campusTrips:detail.campusTrips};
  }
  function showApprovalAvailability(entries,index=0){
    const buttons=Array.from(teacherOptions.querySelectorAll('button'));
    buttons.forEach((button,position)=>button.setAttribute('aria-pressed',String(position===index)));
    const {weeks,slots,capturedAt}=entries[index]||{};
    const calendar=window.teacherAvailabilityCalendar;
    const weekRows=weeks??calendar.weeksFromDays(slots||[]);
    const container=byId('teachingApprovalSlots');
    if(embeddedApprovalId){
      const entries=weekRows.flat().filter(Boolean).flatMap(({date,times})=>times.map(time=>({date,time})));
      renderApprovalDayList(container,entries,({time})=>timeChip(time),'暂无共同可排时段');
    }else{
      container.innerHTML=calendar.render({weeks:weekRows,capturedAt}).markup;
    }
  }
  function timeChip(time){
    const chip=document.createElement('span');
    chip.className='teaching-approval-time-chip';
    chip.textContent=time||'—';
    return chip;
  }
  function renderApprovalDayList(container,entries,renderEntry,emptyText){
    const weekdays=embeddedApprovalId?['周日','周一','周二','周三','周四','周五','周六']:['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    const days=new Map();
    for(const entry of entries){
      if(!entry.date)continue;
      if(!days.has(entry.date))days.set(entry.date,[]);
      days.get(entry.date).push(entry);
    }
    container.replaceChildren();
    for(const [day,items] of [...days].sort(([first],[second])=>first.localeCompare(second))){
      const row=document.createElement('div');
      const date=document.createElement('time');
      const weekday=weekdays[new Date(day+'T00:00:00Z').getUTCDay()];
      date.dateTime=day;
      date.textContent=weekday?`${day}（${weekday}）`:day;
      const content=document.createElement('div');
      content.className='teaching-approval-day-slots';
      content.append(...items.map(renderEntry));
      row.append(date,content);
      container.append(row);
    }
    if(!container.children.length)container.textContent=emptyText;
  }
  function renderScheduledSession({time,mode,campus}){
    const item=document.createElement('div');
    item.className='teaching-approval-scheduled-session';
    item.append(timeChip(time));
    for(const text of [mode,mode==='线上'?'':campus]){
      const info=document.createElement('span');
      info.textContent=['—','--'].includes(text)?'':text||'';
      item.append(info);
    }
    return item;
  }
  function renderApprovalFacts(record,detail,formal){
    const facts=byId('teachingApprovalFacts');
    facts.replaceChildren();
    const add=(label,value,wide=false)=>{
      const entry=document.createElement('div');
      if(wide)entry.className='full';
      const key=document.createElement('dt');
      const content=document.createElement('dd');
      key.textContent=label;
      content.textContent=value||'—';
      entry.append(key,content);
      facts.append(entry);
    };
    if(embeddedApprovalId){
      add('审批来源',sourceLabel(record));
      add('审批类型',typeLabel(record));
    }
    add('课程名称',record.subject,Boolean(embeddedApprovalId));
    add('开课日期',detail.firstDate);
    add('课时 / 课节',detail.hours==null||detail.lessonCount==null?'—':`${detail.hours}课时 / ${detail.lessonCount}节`);
    add('授课模式 / 校区',`${detail.mode||'—'} / ${detail.mode==='线上'?'—':detail.campus||'—'}`);
    add(formal?'排课时间要求':'匹配要求',detail.requirement,true);
    if(record.reason)add('申请原因',record.reason,true);
    if(!formal)return;
    const daily=new Map();
    for(const lesson of detail.sessions){
      if(!daily.has(lesson.date))daily.set(lesson.date,[]);
      daily.get(lesson.date).push(lesson);
    }
    if(typeLabel(record)===approvalTypeLabels.单日排课超8小时){
      const dates=detail.overloadDates??[...daily].filter(([,lessons])=>lessons.reduce((hours,lesson)=>hours+Number(lesson.hours),0)>8).map(([date])=>date);
      add('单日排课超8小时日期',dates.join('、'),true);
    }
    if(typeLabel(record)===approvalTypeLabels.当前跑校区超1次){
      const trips=detail.campusTrips??[...daily].flatMap(([date,lessons])=>{
        const atCampus=lessons.filter(lesson=>lesson.mode!=='线上'&&lesson.campus&&lesson.campus!=='—').sort((a,b)=>a.time.localeCompare(b.time));
        const route=atCampus.filter((lesson,index)=>!index||lesson.campus!==atCampus[index-1].campus);
        return route.length>2?[{date,times:atCampus.map(lesson=>lesson.time),path:route.map(lesson=>lesson.campus)}]:[];
      });
      add('单日跑校区超1次的上课日期和时段',trips.map(trip=>`${trip.date} ${trip.times.join('、')}`).join('\n'),true);
      add('跑校区路径',trips.map(trip=>`${trip.date} ${trip.path.join('→')}`).join('\n'),true);
    }
  }
  function renderApprovalDetail() {
    const record = selectedApproval;
    const source=sourceLabel(record);
    byId('teachingApprovalRecord').textContent = `审批来源：${source}　审批类型：${typeLabel(record)}`;
    const formal=formalApprovalSources.includes(source);
    const detail=approvalDetail(record);
    if(embeddedApprovalId){
      byId('teachingApprovalDialogTitle').textContent=typeLabel(record);
      byId('teachingApprovalDetailsTitle').textContent='审批详情';
      byId('teachingApprovalClose').setAttribute('aria-label','返回审批列表');
    }
    renderApprovalFacts(record,detail,formal);
    approvalSchedule.hidden = !(formal || record.result==='通过'&&detail.sessions.length);
    approvalAvailability.hidden = formal||Boolean(embeddedApprovalId&&!approvalSchedule.hidden);
    approvalOutcome.hidden = record.status !== '已审批';
    approvalFooter.hidden = record.status !== '待审批';
    setRejectMode(false);
    if(!approvalAvailability.hidden){
      teacherOptions.replaceChildren();
      for(const [index,entry] of detail.availability.entries()){
        const button=document.createElement('button');
        button.type='button';
        button.textContent=entry.teacher;
        if(entry.teacher===detail.teacher)button.setAttribute('aria-label',entry.teacher+'（本次申请）');
        button.addEventListener('click',()=>showApprovalAvailability(detail.availability,index));
        teacherOptions.append(button);
      }
      showApprovalAvailability(detail.availability,Math.max(0,detail.availability.findIndex(entry=>entry.teacher===detail.teacher)));
    }
    byId('teachingApprovalTeacher').textContent = embeddedApprovalId?detail.teacher:`授课老师：${detail.teacher}`;
    const rows = byId('teachingApprovalScheduleRows');
    rows.replaceChildren();
    const visibleSessions=approvalSchedule.hidden?[]:detail.sessions;
    if(embeddedApprovalId){
      const list=byId('teachingApprovalScheduleDays');
      list.hidden=approvalSchedule.hidden;
      const sorted=[...visibleSessions].sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')));
      renderApprovalDayList(list,sorted,renderScheduledSession,'暂无已生成的预排课节');
    }else{
      for (const {date,time,course,className,mode,campus,hours} of visibleSessions) {
        const row = document.createElement('tr');
        for (const value of [date,time,course,className,mode,campus,hours]) {
          const cell = document.createElement('td');
          cell.textContent = value ?? '—';
          row.append(cell);
        }
        rows.append(row);
      }
      if(!visibleSessions.length&&!approvalSchedule.hidden){
        const row=rows.insertRow();
        const cell=row.insertCell();
        cell.colSpan=7;
        cell.textContent='暂无已生成的预排课节';
      }
    }
    if(record.status==='已审批'&&embeddedApprovalId){
      approvalOutcome.replaceChildren();
      const fields=[['审批结果',record.result],['审批人',record.reviewer],['审批时间',record.reviewedAt]];
      if(record.result==='驳回')fields.push(['驳回原因',record.rejectReason]);
      for(const [label,value] of fields){
        const row=document.createElement('div');
        const key=document.createElement('span');
        const content=document.createElement('span');
        key.textContent=label+'：';
        content.textContent=value||'--';
        if(label==='审批结果')content.className=record.result==='通过'?'teaching-approval-pass':'teaching-approval-reject';
        row.append(key,content);
        approvalOutcome.append(row);
      }
    }else if (record.status === '已审批') {
      approvalOutcome.textContent = `审批结果：${record.result}　审批人：${record.reviewer}　审批时间：${record.reviewedAt}${record.rejectReason ? `\n驳回原因：${record.rejectReason}` : ''}`;
    }
  }
  function closeApproval() {
    approvalDialog.hidden = true;
    approvalBackdrop.hidden = true;
    if(embeddedApprovalId){
      window.parent.postMessage({type:'ding-approval-close'},location.origin);
      return;
    }
    approvalRows.querySelector(`[data-approval="${approvalOpener}"]`)?.focus();
  }
  function openApproval(id){
    selectedApproval=allApprovals().find(record=>String(record.id)===id);
    if(!selectedApproval)return;
    approvalOpener=id;
    renderApprovalDetail();
    approvalDialog.hidden=false;
    approvalBackdrop.hidden=false;
    if(embeddedApprovalId){
      approvalDialog.tabIndex=-1;
      approvalDialog.focus({preventScroll:true});
    }else byId('teachingApprovalClose').focus();
  }
  byId('teachingApprovalPage').addEventListener('click', event => {
    const button = event.target.closest('.teaching-view-approval');
    if (!button) return;
    openApproval(button.dataset.approval);
  });
  byId('teachingApprovalClose').addEventListener('click', closeApproval);
  approvalBackdrop.addEventListener('click', closeApproval);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !approvalDialog.hidden&&!dingRejectSheet.open) closeApproval();
  });
  function openDingRejectSheet(){
    dingRejectReason.value='';
    dingRejectReason.setCustomValidity('');
    byId('dingRejectCount').textContent='0/500';
    dingRejectSheet.showModal();
    dingRejectReason.focus();
  }
  byId('dingRejectCancel').addEventListener('click',()=>dingRejectSheet.close());
  dingRejectReason.addEventListener('input',()=>{
    dingRejectReason.setCustomValidity('');
    byId('dingRejectCount').textContent=dingRejectReason.value.length+'/500';
  });
  byId('dingRejectForm').addEventListener('submit',event=>{
    event.preventDefault();
    const reason=dingRejectReason.value.trim();
    if(!reason){dingRejectReason.setCustomValidity('请填写驳回原因');dingRejectReason.reportValidity();return;}
    finishApproval('驳回',reason);
  });
  cancelRejectButton.addEventListener('click', () => setRejectMode(false));
  rejectReason.addEventListener('input', () => { rejectError.hidden = true; });
  rejectButton.addEventListener('click', () => {
    if(embeddedApprovalId){openDingRejectSheet();return;}
    if (rejectForm.hidden) {
      setRejectMode(true);
      rejectReason.focus();
      return;
    }
    const reason = rejectReason.value.trim();
    if (!reason) {
      rejectError.hidden = false;
      rejectReason.focus();
      return;
    }
    finishApproval('驳回',reason);
  });
  passButton.addEventListener('click',()=>finishApproval('通过'));
  function finishApproval(result,reason){
    if(!decide(selectedApproval.id,result,reason)){toast('审批更新失败，请重新打开详情重试');return;}
    renderApprovals();
    if(embeddedApprovalId){
      if(dingRejectSheet.open)dingRejectSheet.close();
      selectedApproval=allApprovals().find(record=>String(record.id)===approvalOpener);
      renderApprovalDetail();
      approvalDialog.querySelector('.teaching-approval-dialog-body').scrollTop=0;
      return;
    }
    closeApproval();
    toast('审批结果已更新（原型演示）');
  }
  if(embeddedApprovalId){
    document.body.classList.add('teaching-approval-embedded');
    openApproval(embeddedApprovalId);
    if(selectedApproval?.status==='待审批'&&approvalEntry.get('action')==='reject'){
      openDingRejectSheet();
    }
  }
  document.querySelectorAll('.teaching-language button').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.teaching-language button').forEach(item => item.classList.toggle('active', item === button));
    });
  });
})();
