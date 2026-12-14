(() => {
  const byId = id => document.getElementById(id);
  const studentHash = '#student=VA100078710';
  const student = {
    student: '授课反馈产品验收', studentNo: 'S100078710', customerNo: 'VA100078710',
    school: '唯寻西南', grade: '8年级', teacher: '李春玲', tag: '黑金',
  };
  const classPrefix = '授课反馈产品验收-英联邦学科-ALEVEL-';
  const alevelPackage = '英联邦-英联邦学科-ALEVEL-1v1';
  const gcsePackage = '英联邦-英联邦学科-GCSE-1v1';
  const ieltsPackage = '英联邦-英联邦学科-雅思-1V1';
  const room = '雅仕-37F-艾克塞特学院（多媒体）';
  const diagnostic = {course:'ALEVEL-数学-AQA-线上',teacher:'李春玲',className:'测试前测',classNo:'01077804261119-0003',type:'diagnostic',medal:true,room:''};
  const accounting = {course:'ALEVEL-会计-EDX-线下',teacher:'李春玲',className:classPrefix+'会计-1v1',type:'regular',medal:true};
  const advancedMath = {course:'ALEVEL-高数-WJEC-线上',teacher:'出师签约测试5',className:classPrefix+'高数-1v1',classNo:'01077801260917-0001',type:'regular',room:'111雅仕-1F上层-Seattle（多媒体）111'};
  const computing = {course:'ALEVEL-计算机-AQA-线上',teacher:'常竞文',className:classPrefix+'计算机-1v1',classNo:'01077801260826-0001',type:'regular',change:true,room:''};
  const aprilClass={classNo:'01086201260428-0001',className:student.student+'-英联邦语培-雅思-阅读&听力&写作-1v1',
    package:ieltsPackage,type:'regular',teacher:'李春玲',medal:true};
  const aprilLessons=[
    ...[19,18,16,15,14].map(day=>({...aprilClass,course:'雅思-听力-线下',date:'2026-04-'+day,time:'13:30-15:30',homeworkAssigned:day===19})),
    {...aprilClass,package:alevelPackage,course:'ALEVEL-商务-OCR-线上',className:classPrefix+'商务-1v1',classNo:'01077801260414-0002',date:'2026-04-14',time:'10:30-10:45'},
    ...[13,12,10].map(day=>({...aprilClass,course:'雅思-阅读-线上',date:'2026-04-'+day,time:'10:30-12:30',homeworkAssigned:day===13})),
    {...aprilClass,package:alevelPackage,course:'ALEVEL-计算机-AQA-线上',className:classPrefix+'商务&计算机-1v1',classNo:'01077801260409-0002',date:'2026-04-13',time:'08:20-10:20'}
  ];
  const cancelledKey='homeroom-cancelled-lessons:'+student.customerNo;
  function readCancelledIds(){
    try {return new Set(JSON.parse(localStorage.getItem(cancelledKey)||'[]'));}
    catch {return new Set();}
  }
  const cancelledIds=readCancelledIds();
  const lessons = [
    {...diagnostic,date:'2026-11-29',time:'18:30-20:30',homeworkAssigned:true},
    {...diagnostic,date:'2026-11-29',time:'10:30-12:30'},
    {...diagnostic,date:'2026-11-22',time:'10:30-12:30'},
    {...diagnostic,date:'2026-11-22',time:'08:20-10:20'},
    {...computing,date:'2026-11-20',time:'00:00-01:00'},
    {...accounting,date:'2026-10-29',time:'13:30-15:30',classNo:'01077801261020-0004',room,roomCampus:'雅仕校区'},
    {...accounting,date:'2026-10-21',time:'13:30-15:30',classNo:'01077801261020-0002',room:'数学2',roomCampus:'雅仕校区'},
    {...accounting,date:'2026-10-21',time:'10:30-12:30',classNo:'01077801261020-0002',room,roomCampus:'雅仕校区'},
    {...advancedMath,date:'2026-09-25',time:'10:30-12:30'},
    {...advancedMath,date:'2026-09-24',time:'10:30-12:30'},
    {...computing,date:'2026-11-27',time:'08:20-10:20',homeworkAssigned:true},
    {...computing,date:'2026-11-27',time:'13:30-15:30'},
    {...accounting,date:'2026-11-28',time:'16:00-18:00',classNo:'01077801261020-0004',campus:'雅仕校区',room,change:true},
    {...computing,course:'ALEVEL-物理-AQA-AS-线上',className:classPrefix+'物理-1v1',classNo:'01077801260826-0002',date:'2026-11-25',time:'08:20-10:20'},
    {...computing,package:gcsePackage,course:'GCSE-数学-CAIE-GCSE-线上',className:'授课反馈产品验收-英联邦学科-GCSE-数学-1v1',classNo:'01077801260826-0003',date:'2026-11-24',time:'08:20-10:20'},
    {...computing,package:gcsePackage,course:'GCSE-物理-AQA-GCSE-线上',className:'授课反馈产品验收-英联邦学科-GCSE-物理-1v1',classNo:'01077801260826-0004',date:'2026-11-24',time:'10:30-12:30'},
    ...aprilLessons,
    {...computing,id:100001,date:'2026-12-19',time:'10:30-12:30',confirmed:true},
    {...accounting,id:100002,date:'2026-12-18',time:'18:30-20:30',classNo:'01077801261020-0004',campus:'雅仕校区',room,roomCampus:'雅仕校区',confirmed:true},
    {...aprilClass,id:100003,course:'雅思-阅读-线上',date:'2026-12-17',time:'10:30-12:30',confirmed:true,homeworkAssigned:true},
    {...aprilClass,id:100004,type:'supervised',course:'雅思-听力督学-线下',date:'2026-12-16',time:'16:00-17:00',campus:'舜元中心',room:'舜元 101',roomCampus:'舜元中心'},
    {...advancedMath,id:100005,date:'2026-12-15',time:'18:30-20:30',room:'',confirmed:true},
    {...diagnostic,id:100006,date:'2026-12-14',time:'10:30-12:30'},
    {...accounting,id:100007,date:'2026-12-13',time:'13:30-15:30',classNo:'01077801261020-0002',campus:'雅仕校区',room:'数学2',roomCampus:'雅仕校区',confirmed:true,homeworkAssigned:true},
    {...computing,id:100008,type:'supervised',course:'ALEVEL-计算机督学-线上',date:'2026-12-12',time:'16:00-17:00',confirmed:true,homeworkAssigned:true},
  ].map((lesson,index) => {
    const id = lesson.id ?? index + 1;
    const lock = window.studentSlotLocks.forLesson(student.customerNo, id);
    return {package:alevelPackage,...lesson,id,orderNo:lesson.change?'ORD-202611-'+lesson.classNo.slice(-4):'ORD-'+lesson.classNo,
      cancelled:cancelledIds.has(id)||Boolean(lock)};
  });
  const fixtureLessonIds = new Set(lessons.map(lesson=>lesson.id));
  const roomStateKey='homeroom-classroom-schedule-v1:'+student.customerNo;
  const roomAssignmentDelay=30_000;
  let savedRoomStates={};
  try { savedRoomStates=JSON.parse(localStorage.getItem(roomStateKey)||'{}')||{}; }
  catch { /* The prototype can still allocate rooms during the current session. */ }
  for(const lesson of lessons){
    const saved=savedRoomStates[lesson.id];
    if(saved&&!lesson.cancelled)Object.assign(lesson,saved);
  }
  lessons.push(...Object.values(savedRoomStates).filter(lesson=>Number.isInteger(lesson.id)&&!fixtureLessonIds.has(lesson.id)));
  function persistLessonStates(){
    try {localStorage.setItem(roomStateKey,JSON.stringify(savedRoomStates));}
    catch { /* Keep the current session usable when storage is disabled. */ }
  }
  function saveRoomState(lesson,{force=false}={}){
    if(!force&&!lesson.roomAssignmentAt&&!Object.hasOwn(savedRoomStates,lesson.id))return;
    if(savedRoomStates[lesson.id]?.id)savedRoomStates[lesson.id]={...lesson};
    else if(lesson.cancelled)delete savedRoomStates[lesson.id];
    else{
      const {course,date,time,campus,room,roomCampus,roomAssignmentAt,preferMultimedia,multimediaFloor}=lesson;
      savedRoomStates[lesson.id]={course,date,time,campus,room,roomCampus,roomAssignmentAt,preferMultimedia,multimediaFloor};
    }
    persistLessonStates();
  }
  window.readHomeroomStudentLessons=name=>name===student.student
    ? lessons.filter(lesson=>!lesson.cancelled).map(lesson=>({...lesson})): [];
  const roomsByCampus = new Map([
    ['舜元中心',['舜元 101','舜元 102','舜元 103']],
    ['雅仕校区',[room,'数学2','雅仕 302']],
    ['鸿寿校区',['鸿寿 201','鸿寿 202']],
    ['浦东校区',['浦东 101','浦东 102']],
    ['苏悦校区',['苏悦 201','苏悦 202']],
  ]);
  // 原型中的其他课表占用，用于演示教师冲突和教室替换。
  const otherBookings = [
    {teacher:'常竞文',date:'2026-11-20',time:'10:30-12:30'},
    {campus:'舜元中心',room:'舜元 101',date:'2026-11-20',time:'00:00-01:00'},
    {campus:'雅仕校区',room:'数学2',date:'2026-11-20',time:'00:00-01:00'},
  ];

  let scope = 'mine';
  let studentStatus = 'all';
  let lessonType = 'all';
  const filters = byId('hrFilters');
  const batchButton = byId('hrBatchChange');
  const batchDialog = byId('hrBatchDialog');
  const batchConfirm=byId('hrConfirmBatchLessons');
  const heldSlotsDialog=byId('hrHeldSlotsDialog');
  const heldOrderDialog=byId('hrHeldOrderDialog');
  const heldOrderForm=byId('hrHeldOrderForm');
  const heldOrderMessage=byId('hrHeldOrderMessage');
  const heldListMessage=byId('hrHeldListMessage');
  const heldOrderTarget=byId('hrHeldOrderTarget');
  const confirmHeldOrder=byId('hrConfirmHeldOrder');
  const selectAllHeld=byId('hrSelectHeldSlots');
  const startHeldSlotOrder=byId('hrStartHeldSlotOrder');
  let currentHeldGroups=[];
  let pendingHeldLocks=[];
  let readHeldOrderTarget=()=>null;
  const changeSubmitLabels={
    cancel:'确认取消',hold:'确认取消并保留时段',replan:'确认取消重排',
    location:'确认修改',time:'确认修改',teacher:'发起教务排课'
  };
  let batchChangeType='';
  let batchChangeLabel='';
  let singleTimeRooms=new Map();
  const batchCourses = byId('hrBatchCourses');
  const batchRows = byId('hrBatchRows');
  const selectAll = byId('hrSelectLessons');
  const batchLocationDialog = byId('hrBatchLocationDialog');
  const batchLocationForm = byId('hrBatchLocationForm');
  const batchLocationFields = batchLocationForm.elements;
  const batchLocationMessage = byId('hrBatchLocationMessage');
  const batchCampusField = byId('hrBatchCampusField');
  const submitBatchLocation = byId('hrSubmitBatchLocation');
  const batchOperationDialog = byId('hrBatchOperationDialog');
  const batchOperationForm = byId('hrBatchOperationForm');
  const batchOperationLessons=byId('hrBatchOperationLessons');
  const batchManualTime=byId('hrBatchManualTime');
  const batchSmartTime=byId('hrBatchSmartTime');
  const singleReplanTarget=byId('hrSingleReplanTarget');
  let readSingleTarget=()=>null;
  const batchOperationNotice = byId('hrBatchOperationNotice');
  const holdLessonNotice=byId('hrHoldLessonNotice');
  const submitBatchOperation = byId('hrSubmitBatchOperation');
  let batchOperation = '';
  const lessonRows = byId('hrLessonRows');
  const lessonTabs = byId('hrDetailTabs');
  const lessonDialog = byId('hrLessonDialog');
  const lessonChangeMenu = byId('hrLessonChangeMenu');
  const lessonEditForm = byId('hrLessonEditForm');
  const lessonFields = lessonEditForm.elements;
  const originalLesson = byId('hrOriginalLesson');
  const changeTimeFields = byId('hrChangeTimeFields');
  const adjustmentMode = byId('hrLessonTimeMode');
  const changeModeField = byId('hrChangeModeField');
  const replanFields = byId('hrReplanFields');
  const lessonChangeStatus = byId('hrLessonChangeStatus');
  const refundedMinutesByOrder = new Map();
  const minutesOf = time => Number(time.slice(0,2)) * 60 + Number(time.slice(3,5));
  const durationOf = (start, end) => minutesOf(end) - minutesOf(start);
  function endAfter(start, duration) {
    const end = minutesOf(start) + duration;
    if (!start || !(duration > 0) || end > 1440) return '';
    return `${String(Math.floor(end / 60)).padStart(2,'0')}:${String(end % 60).padStart(2,'0')}`;
  }
  const hoursText = minutes => Number((minutes / 60).toFixed(2)) + ' 小时';
  const locationFields = byId('hrLessonLocationFields');
  const changeReasonGroups={
    cancel:byId('hrCancelLessonReasons'),
    hold:byId('hrHoldLessonReason'),
    teacher:byId('hrTeacherChangeReasons')
  };
  const fixedChangeReasons={hold:'不可抗力客观原因/换排标签'};
  const submitLessonEdit=byId('hrSubmitLessonEdit');
  const conflictPanel = byId('hrLessonConflict');
  const conflictMessage = byId('hrLessonConflictMessage');
  const singleClassroom = byId('hrSingleClassroom');
  const batchClassroom = byId('hrBatchClassroom');
  let editingLesson = null;
  let initialLessonValues = null;
  let roomCampus = '';
  const aiChangeDialog = document.createElement('dialog');
  aiChangeDialog.className = 'hr-order-form-dialog hr-change-frame-dialog';
  aiChangeDialog.setAttribute('aria-label', '变更排课');
  const batchReplanDialog = document.createElement('dialog');
  batchReplanDialog.className = 'hr-order-form-dialog hr-batch-replan-intake';
  batchReplanDialog.setAttribute('aria-label','取消重排');
  document.body.append(aiChangeDialog,batchReplanDialog);
  let nextLessonId = Math.max(...lessons.map(lesson=>lesson.id))+1;
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let appliedFilters = new FormData(filters);

  function setupTabs(attribute, onChange) {
    const buttons = [...document.querySelectorAll('['+attribute+']')];
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      onChange(button.getAttribute(attribute));
    }));
  }

  function renderStudents() {
    const found = ['mine','matched'].includes(scope) && ['all','waiting'].includes(studentStatus) &&
      [...appliedFilters].every(([key,value]) => !value.trim() || student[key].toLowerCase().includes(value.trim().toLowerCase()));
    byId('hrStudentRow').hidden = !found;
    byId('hrStudentEmpty').hidden = found;
    byId('hrStudentCount').textContent = found ? '1' : '0';
  }

  function showPage() {
    const detail = window.location.hash === studentHash;
    if (detail) renderLessons();
    const scheduling = ['#my-scheduling', '#renewal-plans'].includes(window.location.hash);
    const approvals = window.location.hash === '#lesson-approvals';
    const classes = window.location.hash === '#classes';
    byId('hrClassListPage').hidden = !classes;
    byId('hrListPage').hidden = detail || scheduling || approvals || classes;
    byId('hrLessonApprovalsPage').hidden = !approvals;
    byId('hrDetailPage').hidden = !detail;
    byId('hrSchedulingPage').hidden = !scheduling;
    if (classes) byId('hrClassMenu').setAttribute('aria-current','page');
    else byId('hrClassMenu').removeAttribute('aria-current');
    if (detail) byId('hrStudentScheduleMenu').setAttribute('aria-current','page');
    else byId('hrStudentScheduleMenu').removeAttribute('aria-current');
    if (detail || scheduling || approvals || classes) byId('hrStudentMenu').removeAttribute('aria-current');
    else byId('hrStudentMenu').setAttribute('aria-current', 'page');
    if (!detail && lessonDialog.open) lessonDialog.close();
    if (!detail && batchLocationDialog.open) batchLocationDialog.close();
    if (!detail && batchOperationDialog.open) batchOperationDialog.close();
    if (!detail && batchDialog.open) batchDialog.close();
    if (!detail && aiChangeDialog.open) aiChangeDialog.close();
    if (!detail && batchReplanDialog.open) batchReplanDialog.close();
    window.scrollTo(0,0);
  }
  function latestLessonFirst(a,b) {
    return b.date.localeCompare(a.date) || b.time.localeCompare(a.time);
  }
  function updateSelection() {
    const total = batchRows.querySelectorAll('tr:not([hidden]) input').length;
    const visibleSelected = batchRows.querySelectorAll('tr:not([hidden]) input:checked').length;
    const selected = batchRows.querySelectorAll('input:checked').length;
    selectAll.disabled = total === 0;
    selectAll.checked = total > 0 && visibleSelected === total;
    selectAll.indeterminate = visibleSelected > 0 && visibleSelected < total;
    batchConfirm.disabled=selected===0;
  }
  function renderLessons() {
    const rows = lessons.filter(lesson => !lesson.cancelled &&
      (lessonType === 'all' || lesson.type === lessonType)).sort(latestLessonFirst);
    lessonRows.innerHTML = rows.map(lesson => `<tr>
      <td>${escape(lesson.date)}</td><td>${escape(lesson.time)}</td>
      <td><span class="hr-course-name"><i aria-hidden="true">★</i>${escape(lesson.course)}</span></td>
      <td>${lesson.medal?`<span class="hr-teacher-medal"><i aria-hidden="true">🏅</i>${escape(lesson.teacher)}</span>`:escape(lesson.teacher)}</td>
      <td>${lesson.type==='diagnostic'?escape(lesson.className):`<span class="hr-lesson-class">${escape(lesson.className)}</span>`}</td>
      <td>${escape(lesson.classNo)}</td><td>${[lesson.campus,lesson.room].filter(Boolean).map(escape).join(' · ')}${lesson.roomAssignmentAt&&!lesson.cancelled?' <span class="hr-room-pending">待分配</span>':''}</td><td>李春玲</td>
      <td>${lesson.confirmed ? '已确认' : '未确认'}</td>
      <td><div class="hr-row-actions">
        <button type="button" class="hr-button hr-primary" data-edit-lesson="${lesson.id}" popovertarget="hrLessonChangeMenu">变更</button>
        <span class="hr-homework${lesson.homeworkAssigned?' is-assigned':''}" title="${lesson.homeworkAssigned?'已布置作业':'未布置作业'}">作业</span>
      </div></td>
    </tr>`).join('') || '<tr><td class="hr-empty" colspan="10">暂无课节</td></tr>';
    byId('hrLessonCount').textContent = String(rows.length);
  }
  function openBatchDialog(type,label) {
    batchChangeType=type;
    batchChangeLabel=label;
    byId('hrBatchTitle').textContent=label;
    const rows = lessons.filter(lesson => !lesson.cancelled).sort(latestLessonFirst);
    const courseNames = rows.map(lesson => lesson.course.replace(/-(线上|线下|OMO)$/, ''));
    const availableCourses = [...new Set(courseNames)];
    batchCourses.innerHTML = '<button type="button" data-batch-course="" aria-pressed="true">全部</button>' +
      availableCourses.map(name => `<button type="button" data-batch-course="${escape(name)}" aria-pressed="false">${escape(name)}</button>`).join('');
    batchRows.innerHTML = rows.map((lesson,index) => `<tr data-batch-course="${escape(courseNames[index])}">
      <td><input type="checkbox" value="${lesson.id}" aria-label="选择 ${escape(lesson.date)} ${escape(lesson.time)} ${escape(lesson.course)}"></td>
      <td>${escape(lesson.date)}</td><td>${escape(lesson.time)}</td><td>${escape(lesson.course)}</td>
      <td>${escape(lesson.teacher)}</td><td>${escape(lesson.className)}</td>
      <td>${[lesson.campus,lesson.room].filter(Boolean).map(escape).join(' · ') || '--'}</td>
    </tr>`).join('') || '<tr><td class="hr-empty" colspan="7">暂无可变更课节</td></tr>';
    updateSelection();
    batchDialog.showModal();
  }

  const heldRows=byId('hrHeldSlotsRows');
  function formatHeldCountdown(expiresAt, now){
    const seconds=Math.max(0,Math.ceil((expiresAt-now)/1000));
    const units=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
    return units.map((value,index)=>String(value).padStart(2,'0')+'hms'[index]).join(' ');
  }
  function updateHeldCountdowns(){
    const now=Date.now();
    for(const cell of heldRows.querySelectorAll('[data-held-expiry]')){
      const expiresAt=Number(cell.dataset.heldExpiry);
      if(expiresAt<=now){
        renderHeldSlotList();
        renderLessons();
        return;
      }
      cell.textContent=formatHeldCountdown(expiresAt,now);
    }
  }
  function renderHeldSlotList(){
    const records=window.studentSlotLocks.listFor(student.customerNo)
      .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    const formatExpiry=new Intl.DateTimeFormat('zh-CN',{
      timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false
    });
    const groups=new Map();
    const now=Date.now();
    for(const lock of records){
      const source=lessons.find(lesson=>lock.id===`${student.customerNo}:${lesson.id}`);
      const course=lock.course||source?.course||'—';
      const campus=lock.campus||source?.campus||source?.roomCampus||'';
      const active=!lock.used&&lock.expiresAt>now;
      const key=JSON.stringify([course,lock.teacher,active]);
      if(!groups.has(key))groups.set(key,{course,teacher:lock.teacher,active,records:[]});
      groups.get(key).records.push({...lock,course,campus});
    }
    currentHeldGroups=[...groups.values()].sort((a,b)=>Number(b.active)-Number(a.active));
    selectAllHeld.checked=false;
    selectAllHeld.disabled=!currentHeldGroups.some(group=>group.active);
    heldRows.innerHTML=currentHeldGroups.map((group,index)=>{
      const hours=group.records.reduce((sum,lock)=>sum+durationOf(...lock.time.split('-')),0)/60;
      const expiry=Math.min(...group.records.map(lock=>lock.usedAt||lock.expiresAt));
      const popoverId=`hrHeldTimes-${index}`;
      const times=group.records.map(lock=>{
        const weekday='日一二三四五六'[new Date(`${lock.date}T00:00:00Z`).getUTCDay()];
        return `<li>${escape(lock.date)}（周${weekday}） ${escape(lock.time)}</li>`;
      }).join('');
      return `<tr>
        <td><input type="checkbox" class="hr-held-select" value="${index}"${group.active?'':' disabled'} aria-label="选择 ${escape(group.teacher)} ${escape(group.course)}"></td>
        <td>${escape(group.teacher)}</td>
        <td>${escape(group.course)}</td>
        <td>${group.active?Number(hours.toFixed(2)):0} 课时</td>
        <td><span class="hr-held-state${group.active?' is-active':''}">${group.active?'有效':'失效'}</span></td>
        <td title="最早失效时间">${formatExpiry.format(expiry)}</td>
        <td class="hr-held-countdown"${group.active?` data-held-expiry="${expiry}"`:''}>${formatHeldCountdown(group.active?expiry:now,now)}</td>
        <td>
          <div class="hr-held-action-buttons">
            <button type="button" class="hr-service-link" popovertarget="${popoverId}">查看时段</button>
            <button type="button" class="hr-service-link" data-held-start="${index}"${group.active?'':' disabled'}>发起排课</button>
          </div>
          <div class="hr-held-times" id="${popoverId}" popover aria-label="保留时段"><ul>${times}</ul></div>
        </td>
      </tr>`;
    }).join('')||'<tr><td class="hr-empty" colspan="8">暂无保留时段</td></tr>';
    syncHeldGroupSelection();
  }
  function selectedHeldGroups(){
    const checked=new Set([...heldRows.querySelectorAll('.hr-held-select:checked:not(:disabled)')]
      .map(input=>Number(input.value)));
    return currentHeldGroups.map((group,index)=>({group,index}))
      .filter(({group,index})=>group.active&&checked.has(index));
  }
  function syncHeldGroupSelection(){
    const boxes=[...heldRows.querySelectorAll('.hr-held-select:not(:disabled)')];
    const count=boxes.filter(box=>box.checked).length;
    startHeldSlotOrder.disabled=count===0;
    selectAllHeld.checked=count>0&&count===boxes.length;
    selectAllHeld.indeterminate=count>0&&count<boxes.length;
  }
  function setHeldMessage(node,text=''){
    node.textContent=text;
    node.hidden=!text;
  }
  function syncHeldOrder(){
    const panel=heldOrderTarget.querySelector('.held-order-panel');
    if(!panel){confirmHeldOrder.disabled=true;return;}
    const hasPackage=Boolean(panel.querySelector('[data-held-package]')?.value);
    const row=panel.querySelector('[data-held-course-row]');
    const hours=row?Number(row.querySelector('[data-held-hours]')?.value)||0:0;
    const minutes=[...panel.querySelectorAll('.held-slot-chip[data-state="selected"]:not(:disabled)')]
      .reduce((sum,chip)=>sum+Number(chip.dataset.heldMinutes),0);
    const excess=minutes>0&&hours*60>minutes+1e-7;
    const campus=row?.querySelector('[data-held-campus]');
    confirmHeldOrder.disabled=!(hasPackage&&row&&hours>0&&minutes>0&&!excess&&(!campus||campus.value));
    panel.querySelector('[data-held-needed]').textContent=Number(hours.toFixed(2));
  }
  const heldOrderHistory={
    '英联邦-英联邦学科-ALEVEL-1v1':[
      ['会计','EDX','AS','/','线下'],['高数','AQA','AS','/','线上'],
      ['高数','AQA','A2','/','线上'],['高数','WJEC','AS','/','线上'],
      ['高数','AQA','IAL','A','OMO'],['生物','OCR','AS','/','线下'],
      ['计算机','AQA','AS','/','线上'],['商务','CAIE','AS','/','线下']
    ]
  };
  const heldCourseName=course=>['ALEVEL',course.subject,course.board,course.grade,
    course.module&&course.module!=='/'?course.module:'',course.mode].filter(Boolean).join('-');
  const heldCourseKey=course=>[course.subject,course.board,course.grade,course.module||'/',course.mode].join('|');
  const heldSlotWeekday=date=>'日一二三四五六'[new Date(`${date}T00:00:00Z`).getUTCDay()];
  // 保留时段发起排课：按设计稿只展示课程信息/课时包/历史已排课/课程表格，且单课时包、单课程
  function mountHeldOrderPanel(host,totalHours){
    const catalog=window.prototypeCourseCatalog;
    const packages=catalog.orderPackages;
    const defaultPackage='英联邦-英联邦学科-ALEVEL-1v1';
    const levels=catalog.consultStudentLevels||['先修/同步-B及以上','先修/同步-B及以下','备考-B及以上','不限'];
    const optionHtml=(values,chosen)=>values.map(value=>`<option value="${escape(value)}"${value===chosen?' selected':''}>${escape(value||'请选择')}</option>`).join('');
    const panel=document.createElement('section');
    panel.className='held-order-panel';
    panel.innerHTML=`
      <section aria-labelledby="heldOrderCourseHeading">
        <h3 class="held-order-heading" id="heldOrderCourseHeading">课程信息</h3>
        <div class="held-order-course-card">
          <div class="held-order-package-line"><label>选择课时包<select data-held-package aria-label="选择课时包">${optionHtml(['',...packages.map(entry=>entry.name)],defaultPackage)}</select></label></div>
          <div class="held-order-stats">
            ${['购买课时','已排课时','已上课时','可排课时'].map((label,index)=>`<div><span>${label}</span><strong data-held-stat="${index}"></strong></div>`).join('')}
            <div><span>班级所需课时</span><strong data-held-needed>0</strong></div>
          </div>
          <fieldset class="held-order-history"><legend>历史已排课</legend><div data-held-history-list></div></fieldset>
          <div class="held-order-list-heading"><h4>包含课程</h4><button type="button" class="hr-button hr-primary" data-held-add>添加课程</button></div>
          <div class="held-order-table-scroll"><table class="held-order-table">
            <thead><tr><th>科目</th><th>考试局</th><th>年级</th><th>模块</th><th>学生水平</th><th>授课模式</th><th>校区</th><th>课时</th><th>操作</th></tr></thead>
            <tbody data-held-course-body></tbody>
          </table></div>
        </div>
      </section>
      <section class="held-slots-module" aria-labelledby="heldOrderSlotsHeading">
        <div class="held-order-slot-header"><h3 class="held-order-heading" id="heldOrderSlotsHeading">保留时段</h3><label><input type="checkbox" data-held-select-all>全选</label></div>
        <div class="held-slots-grid" data-held-slots-grid></div>
      </section>`;
    host.append(panel);
    const packageSelect=panel.querySelector('[data-held-package]');
    const statNodes=[...panel.querySelectorAll('[data-held-stat]')];
    const historyList=panel.querySelector('[data-held-history-list]');
    const body=panel.querySelector('[data-held-course-body]');
    const addButton=panel.querySelector('[data-held-add]');
    let selectedCourse=null;
    const emptyRow=()=>'<tr><td class="held-order-none" colspan="9">暂无课程</td></tr>';
    function renderEmpty(){if(!body.querySelector('[data-held-course-row]'))body.innerHTML=emptyRow();}
    function syncStats(){
      const meta=packages.find(entry=>entry.name===packageSelect.value)||{stats:['0','0','0','0']};
      statNodes.forEach((node,index)=>{node.textContent=meta.stats[index]||'0';});
      addButton.disabled=!packageSelect.value;
    }
    function renderHistory(){
      const rows=heldOrderHistory[packageSelect.value]||[];
      historyList.innerHTML=rows.length?rows.map(values=>{
        const course={subject:values[0],board:values[1],grade:values[2],module:values[3],mode:values[4]};
        return `<label><input type="checkbox" data-held-history value="${escape(heldCourseKey(course))}">${escape(heldCourseName(course))}</label>`;
      }).join(''):'<span class="held-order-empty">该课时包暂无历史课程</span>';
    }
    function clearCourse(){
      selectedCourse=null;
      body.replaceChildren();
      historyList.querySelectorAll('[data-held-history]').forEach(box=>{box.checked=false;});
      renderEmpty();
      syncHeldOrder();
    }
    function addRow(course){
      selectedCourse=course;
      body.replaceChildren();
      const row=document.createElement('tr');
      row.dataset.heldCourseRow='';
      row.dataset.key=heldCourseKey(course);
      const preferredCampus=pendingHeldLocks.find(lock=>lock.campus)?.campus||'';
      const campuses=[...new Set([preferredCampus,...catalog.consultCampuses].filter(Boolean))];
      row.innerHTML=`<td>${escape(course.subject)}</td><td>${escape(course.board)}</td><td>${escape(course.grade)}</td>
        <td>${escape(course.module||'/')}</td>
        <td><select data-held-student-level aria-label="学生水平">${optionHtml(levels,levels[0])}</select></td>
        <td>${escape(course.mode)}</td>
        <td>${course.mode==='线上'?'--':`<select data-held-campus aria-label="校区">${optionHtml(['',...campuses],preferredCampus||campuses[0])}</select>`}</td>
        <td><input type="number" min="0" step="any" data-held-hours value="${Number(totalHours.toFixed(2))}" aria-label="课时"></td>
        <td><button type="button" class="held-order-remove" data-held-remove>移除</button></td>`;
      body.append(row);
      row.querySelector('[data-held-remove]').addEventListener('click',()=>{
        const key=row.dataset.key;
        selectedCourse=null;
        row.remove();
        historyList.querySelectorAll('[data-held-history]').forEach(box=>{if(box.value===key)box.checked=false;});
        renderEmpty();
        syncHeldOrder();
      });
      syncHeldOrder();
    }
    historyList.addEventListener('change',event=>{
      const box=event.target.closest('[data-held-history]');
      if(!box)return;
      if(!box.checked){
        const row=[...body.querySelectorAll('[data-held-course-row]')].find(item=>item.dataset.key===box.value);
        if(row)selectedCourse=null;
        row?.remove();
        renderEmpty();
        syncHeldOrder();
        return;
      }
      historyList.querySelectorAll('[data-held-history]').forEach(other=>{if(other!==box)other.checked=false;});
      const found=(heldOrderHistory[packageSelect.value]||[]).map(values=>({subject:values[0],board:values[1],grade:values[2],module:values[3],mode:values[4]}))
        .find(course=>heldCourseKey(course)===box.value);
      if(found)addRow(found);
    });
    packageSelect.addEventListener('change',()=>{
      syncStats();
      clearCourse();
      renderHistory();
      syncHeldOrder();
    });
    addButton.addEventListener('click',()=>{
      if(body.querySelector('[data-held-course-row]')){
        setHeldMessage(heldOrderMessage,'只能选择一个课程，请先移除已有课程。');
        return;
      }
      const meta=packages.find(entry=>entry.name===packageSelect.value);
      const courses=meta?catalog.orderCatalogFor(meta.item):[];
      openReplanCoursePicker(courses,()=>false,heldCourseKey,()=>false,list=>{
        const picked=list[0];
        if(!picked)return;
        historyList.querySelectorAll('[data-held-history]').forEach(box=>{box.checked=false;});
        addRow({subject:picked.subject,board:picked.board,grade:picked.grade,module:picked.module||'/',mode:picked.mode});
      },{single:true});
    });
    // 保留时段模块：可用/选中/不可用三态，一行 4 个，支持全选
    const slotGrid=panel.querySelector('[data-held-slots-grid]');
    const selectAll=panel.querySelector('[data-held-select-all]');
    const now=Date.now();
    slotGrid.innerHTML=pendingHeldLocks.map(lock=>{
      const available=!lock.used&&lock.expiresAt>now;
      const label=`${lock.date}（周${heldSlotWeekday(lock.date)}） ${lock.time.replace('-', '～')}`;
      return `<button type="button" class="held-slot-chip" data-held-slot="${escape(lock.id)}" data-held-minutes="${durationOf(...lock.time.split('-'))}" data-state="${available?'selected':'disabled'}" aria-pressed="${available}"${available?'':' disabled'}>${escape(label)}</button>`;
    }).join('');
    function activeChips(){return [...slotGrid.querySelectorAll('.held-slot-chip:not(:disabled)')];}
    function syncSelectAllButton(){
      const chips=activeChips();
      chips.forEach(chip=>chip.setAttribute('aria-pressed',String(chip.dataset.state==='selected')));
      const count=chips.filter(chip=>chip.dataset.state==='selected').length;
      selectAll.checked=chips.length>0&&count===chips.length;
      selectAll.indeterminate=count>0&&!selectAll.checked;
      selectAll.disabled=!chips.length;
    }
    slotGrid.addEventListener('click',event=>{
      const chip=event.target.closest('.held-slot-chip');
      if(!chip||chip.disabled)return;
      chip.dataset.state=chip.dataset.state==='selected'?'idle':'selected';
      syncSelectAllButton();
      syncHeldOrder();
    });
    selectAll.addEventListener('change',()=>{
      activeChips().forEach(chip=>{chip.dataset.state=selectAll.checked?'selected':'idle';});
      syncSelectAllButton();
      syncHeldOrder();
    });
    syncSelectAllButton();
    syncStats();
    renderHistory();
    renderEmpty();
    return ()=>{
      if(!selectedCourse)return null;
      const {division,system,item}=packages.find(entry=>entry.name===packageSelect.value);
      const course={...selectedCourse,name:selectedCourse.subject,division,system,item,
        studentLevel:body.querySelector('[data-held-student-level]').value,
        campus:body.querySelector('[data-held-campus]')?.value||'',
        hours:Number(body.querySelector('[data-held-hours]').value)};
      return {name:packageSelect.value,division,system,item,courses:[course]};
    };
  }
  function openHeldOrderDialog(onlyIndex=null){
    if(onlyIndex!==null){
      for(const input of heldRows.querySelectorAll('.hr-held-select')){
        input.checked=Number(input.value)===onlyIndex&&!input.disabled;
      }
    }
    const entries=selectedHeldGroups();
    if(!entries.length){setHeldMessage(heldListMessage,'暂无可用的保留时段。');return;}
    pendingHeldLocks=entries.flatMap(({group})=>group.records)
      .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    const hours=pendingHeldLocks.reduce((sum,lock)=>sum+durationOf(...lock.time.split('-')),0)/60;
    setHeldMessage(heldOrderMessage);
    heldOrderTarget.replaceChildren();
    readHeldOrderTarget=mountHeldOrderPanel(heldOrderTarget,hours);
    heldSlotsDialog.close();
    heldOrderDialog.showModal();
    syncHeldOrder();
  }
  function selectedBatchLessons() {
    const selectedIds = new Set([...batchRows.querySelectorAll('input:checked')].map(input => Number(input.value)));
    return lessons.filter(lesson => !lesson.cancelled && selectedIds.has(lesson.id));
  }

  function mountBatchReasons(host,type) {
    host.replaceChildren();
    const template=changeReasonGroups[type];
    if(!template)return;
    const group = template.cloneNode(true);
    const prefix = host.id + '-';
    group.id = prefix + template.id;
    for (const label of group.querySelectorAll('[id]')) label.id = prefix + label.id;
    for (const part of group.querySelectorAll('[aria-labelledby]')) {
      part.setAttribute('aria-labelledby', prefix + part.getAttribute('aria-labelledby'));
    }
    group.querySelectorAll('input[type="checkbox"]').forEach(option=>{option.checked=option.defaultChecked;});
    group.hidden = false;
    group.disabled = false;
    if(type==='teacher')mountSpecifiedCourses(group,selectedBatchLessons(),{sharedReason:true});
    host.replaceChildren(group);
  }

  function mountSpecifiedCourses(group,selected,{sharedReason=false}={}){
    const courses=new Map();
    for(const lesson of selected){
      if(!courses.has(lesson.course))courses.set(lesson.course,[]);
      courses.get(lesson.course).push(lesson.teacher);
    }
    const reasonField='<label class="hr-lesson-field"><span>指定原因 <b aria-hidden="true">*</b></span><textarea data-teacher-reason required rows="2" maxlength="200" placeholder="请输入指定原因"></textarea></label>';
    group.querySelector('[data-specified-courses]').innerHTML=[...courses].map(([course,teachers])=>{
      const options=Object.keys(window.prototypeTeacherProfiles).filter(name=>
        !teachers.some(teacher=>window.studentSlotLocks.sameTeacher(teacher,name)));
      return `<section class="hr-specified-course" data-specified-course="${escape(course)}">
        <strong>${escape(course)}</strong>
        <div class="hr-specified-course-fields${sharedReason?' hr-specified-course-fields-shared':''}">
          <label class="hr-lesson-field"><span>指定授课老师 <b aria-hidden="true">*</b></span><select data-teacher-name required>
            <option value="">请选择授课老师</option>${options.map(name=>`<option value="${escape(name)}">${escape(name)}</option>`).join('')}
          </select></label>
          ${sharedReason?'':reasonField}
        </div>
      </section>`;
    }).join('')+(sharedReason?reasonField:'');
  }

  function applySpecifiedTeachers(selected,specifiedTeachers){
    return selected.map(lesson=>{
      const teacher=specifiedTeachers.find(entry=>entry.course===lesson.course);
      return {...lesson,specifiedTeacher:teacher?.name||'',specifiedTeacherReason:teacher?.reason||''};
    });
  }

  function syncChangeReasons(type,form){
    const group=form.querySelector('.hr-change-reasons:not([hidden])');
    const fixed=fixedChangeReasons[type];
    const reasons=fixed?[fixed]:group?[...group.querySelectorAll('input[name="changeReason"]:checked')].map(input=>input.value):[];
    const required=Boolean(group&&!fixed&&!reasons.length);
    const hint=group?.querySelector('[data-change-reason-required]');
    if(hint)hint.hidden=!required;
    const specified=group?.querySelector('.hr-specified-teacher-fields');
    const needsTeacher=reasons.includes('指定老师');
    if(specified)specified.hidden=specified.disabled=!needsTeacher;
    const sharedReason=specified?.querySelector('[data-specified-courses] > label [data-teacher-reason]');
    const specifiedTeachers=needsTeacher?[...specified.querySelectorAll('[data-specified-course]')].map(card=>({
      course:card.dataset.specifiedCourse,
      name:card.querySelector('[data-teacher-name]').value,
      reason:(sharedReason||card.querySelector('[data-teacher-reason]')).value.trim()
    })):[];
    const missingTeacher=needsTeacher&&(!specifiedTeachers.length||specifiedTeachers.some(({name,reason})=>!name||!reason));
    const requirement=type==='teacher'?group?.querySelector('[data-teacher-change-requirement]')?.value.trim()||'':'';
    return {reasons,specifiedTeachers,requirement,incomplete:required||missingTeacher||type==='teacher'&&!requirement};
  }

  const totalLessonMinutes = selected => selected.reduce((total, lesson) => total + durationOf(...lesson.time.split('-')), 0);



  function mountReplanTarget(host,selected,onChange,{batch=false}={}){
    const packages=new Map();
    for(const lesson of selected){
      if(!packages.has(lesson.package))packages.set(lesson.package,[]);
      packages.get(lesson.package).push(lesson);
    }
    host.innerHTML=`<section class="hr-target-course" aria-label="目标课程">
      ${window.lessonChangeCard.heading('目标课程')}
      <div class="lesson-change-module-body" data-replan-groups></div>
    </section>`;
    const groups=host.querySelector('[data-replan-groups]');
    const schedule=mountReplanSchedule(onChange,batch);
    const packageForms=[...packages].map(([packageName,source])=>mountReplanPackage(groups,packageName,source,onChange));
    groups.append(schedule.element);
    return ()=>{
      const forms=packageForms.map(form=>form());
      const targets=forms.flatMap(form=>form.targets);
      const plan=schedule.read(targets);
      const hasLessons=plan?.method==='direct'?plan.rows.length>0:targets.some(target=>target.minutes>0);
      return forms.every(form=>form.complete)&&hasLessons&&plan?{targets,plan}:null;
    };
  }

  let replanControlNumber=0;
  const automaticReplanRoom={auto:true,room:'',preferMultimedia:false,multimediaFloor:''};
  const multimediaFloors=['','1F','2F','3F','36F'];

  function mountMultimediaPreference(host){
    host.insertAdjacentHTML('beforeend','<button type="button" data-multimedia-toggle aria-expanded="false"><span>优先多媒体</span><span aria-hidden="true">▾</span></button>'+
      '<div class="hr-multimedia-menu" role="group" aria-label="优先多媒体楼层" hidden>'+
      multimediaFloors.map(floor=>'<button type="button" data-multimedia-floor="'+floor+'" aria-pressed="false">'+(floor||'不限楼层')+'</button>').join('')+
      '<button type="button" data-multimedia-clear hidden>取消优先</button></div>');
  }

  function toggleMultimediaMenu(host,open=false){
    host.querySelector('[data-multimedia-toggle]').setAttribute('aria-expanded',String(open));
    host.querySelector('.hr-multimedia-menu').hidden=!open;
  }

  function syncMultimediaPreference(field){
    const host=field.closest('[data-room-multimedia]');
    const trigger=host.querySelector('[data-multimedia-toggle]');
    const floor=field.checked?field.dataset.floor||'':'';
    trigger.disabled=field.disabled;
    trigger.dataset.selected=String(field.checked);
    trigger.firstElementChild.textContent=floor?'优先多媒体（'+floor+'）':'优先多媒体';
    host.querySelectorAll('[data-multimedia-floor]').forEach(button=>{
      button.setAttribute('aria-pressed',String(field.checked&&button.dataset.multimediaFloor===floor));
    });
    host.querySelector('[data-multimedia-clear]').hidden=!field.checked;
    if(field.disabled)toggleMultimediaMenu(host);
  }

  function setMultimediaPreference(field,enabled=false,floor=''){
    field.checked=Boolean(enabled);
    field.dataset.floor=multimediaFloors.includes(floor)?floor:'';
    syncMultimediaPreference(field);
  }

  function readMultimediaPreference(field,enabled=true){
    const preferMultimedia=enabled&&field.checked;
    return {preferMultimedia,multimediaFloor:preferMultimedia?field.dataset.floor||'':''};
  }

  document.querySelectorAll('[data-room-multimedia]').forEach(mountMultimediaPreference);
  document.addEventListener('click',event=>{
    const host=event.target.closest('[data-room-multimedia]');
    document.querySelectorAll('[data-multimedia-toggle][aria-expanded="true"]').forEach(button=>{
      const other=button.closest('[data-room-multimedia]');
      if(host!==other)toggleMultimediaMenu(other);
    });
    if(!host)return;
    const trigger=host.querySelector('[data-multimedia-toggle]');
    const choice=event.target.closest('[data-multimedia-floor],[data-multimedia-clear]');
    if(event.target.closest('[data-multimedia-toggle]')){
      toggleMultimediaMenu(host,trigger.getAttribute('aria-expanded')!=='true');
    }else if(choice){
      const field=host.querySelector('input');
      setMultimediaPreference(field,!choice.hasAttribute('data-multimedia-clear'),choice.dataset.multimediaFloor);
      toggleMultimediaMenu(host);
      trigger.focus({preventScroll:true});
      field.dispatchEvent(new Event('input',{bubbles:true}));
      field.dispatchEvent(new Event('change',{bubbles:true}));
    }
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const host=event.target.closest('[data-room-multimedia]');
    const trigger=host?.querySelector('[data-multimedia-toggle][aria-expanded="true"]');
    if(!trigger)return;
    event.preventDefault();
    toggleMultimediaMenu(host);
    trigger.focus({preventScroll:true});
  },true);

  const singleTimePreferences=mountAutomaticRoomPreferences(byId('hrSingleTimePreferences'));

  function mountAutomaticRoomPreferences(host){
    host.classList.add('hr-replan-ai-room');
    host.innerHTML=`<strong>教室偏好</strong>
      <div data-room-multimedia><input type="checkbox" hidden></div>`;
    mountMultimediaPreference(host.querySelector('[data-room-multimedia]'));
    const multimedia=host.querySelector('input');
    return {sync(visible){
      host.hidden=!visible;
      multimedia.disabled=!visible;
      syncMultimediaPreference(multimedia);
    },read(){
      return {...automaticReplanRoom,...readMultimediaPreference(multimedia)};
    }};
  }

  function timeClassroomCampus(lesson){
    return /(线下|OMO)$/.test(lesson.course)?lesson.campus||lesson.roomCampus||'':'';
  }

  const schedulingDateFields=(chooseEndMode=false)=>`<div class="hr-ai-date-fields">
    <label>开课日期<input type="date" data-ai-start aria-required="true"></label>
    ${chooseEndMode?'<label>结课方式<select data-ai-end-mode><option value="SPECIFIED_DATE">指定结课日期</option><option value="FINISH_ALL">排完全部课程结束</option></select></label>':''}
    <label>结课日期<input type="date" data-ai-end aria-required="true"></label>
  </div>`;
  function readSchedulingDates(host){
    const start=host.querySelector('[data-ai-start]').value;
    const endInput=host.querySelector('[data-ai-end]');
    endInput.min=start;
    const endMode=host.querySelector('[data-ai-end-mode]')?.value||'SPECIFIED_DATE';
    const finishAll=endMode==='FINISH_ALL';
    endInput.disabled=endInput.parentElement.hidden=finishAll;
    const end=finishAll?'':endInput.value;
    return start&&(finishAll||end&&start<=end)?{start,end,endMode}:null;
  }

  function mountReplanSchedule(onChange,batch){
    const preferenceOptions=values=>['请选择','不限',...values].map((label,index)=>
      `<option value="${index?label:''}">${label}</option>`).join('');
    const element=document.createElement('div');
    element.className='hr-replan-schedule';
    element.innerHTML=`
      <div class="hr-replan-list-heading"><strong>排课方式</strong>
        <div class="hr-replan-methods" role="group" aria-label="排课方式">
          <button type="button" data-replan-method="direct" aria-pressed="true">人工排课</button>
          <button type="button" data-replan-method="ai" aria-pressed="false">智能排课</button>
        </div>
      </div>
      <div class="hr-replan-schedule-grid">
        <section class="hr-replan-direct" aria-label="人工排课">
          <div data-replan-manual-slots></div>
          <p class="hr-reason-required" data-replan-manual-error role="status" hidden></p>
        </section>
        <section class="hr-replan-ai" aria-label="智能排课" hidden>
          ${schedulingDateFields(true)}
          <label class="hr-replan-time-requirement">排课时间要求
            <textarea data-ai-requirement rows="4" maxlength="2000" aria-required="true" placeholder="请输入 排课要求，例如：希望排在周二或周四10:30～12:30"></textarea>
          </label>
          <div class="hr-replan-attachments"><label class="hr-upload-file"><span>上传文件</span><input type="file" data-ai-files multiple><small>点击上传补充信息 或将文件拖拽到此处只支持图片</small></label><ul data-ai-file-list hidden></ul></div>
          <div class="hr-ai-date-fields" data-ai-teacher-preferences hidden>
            <label>老师性别<select data-ai-teacher-gender aria-required="true">${preferenceOptions(['男老师','女老师'])}</select></label>
            <label>老师风格<select data-ai-teacher-style aria-required="true">${preferenceOptions(['风趣幽默','可全英文','热情活泼','严格严肃','循序善诱','疑难专家','生动形象','温柔耐心'])}</select></label>
          </div>
          ${batch?'':'<div data-ai-room-options hidden></div>'}
        </section>
      </div>
      ${batch?'<div data-ai-room-options hidden></div>':''}`;
    let method='direct';
    const manualCourses=new Map();
    const directTab=element.querySelector('[data-replan-method="direct"]');
    const aiTab=element.querySelector('[data-replan-method="ai"]');
    const directPanel=element.querySelector('.hr-replan-direct');
    const aiPanel=element.querySelector('.hr-replan-ai');
    const manualSlots=directPanel.querySelector('[data-replan-manual-slots]');
    const manualError=directPanel.querySelector('[data-replan-manual-error]');
    const ai=element.querySelector('[data-ai-requirement]');
    const preferences=element.querySelector('[data-ai-teacher-preferences]');
    const gender=preferences.querySelector('[data-ai-teacher-gender]');
    const style=preferences.querySelector('[data-ai-teacher-style]');
    const uploads=element.querySelector('[data-ai-files]');
    const attachmentList=element.querySelector('[data-ai-file-list]');
    let attachments=[];
    function renderAttachments(){
      attachmentList.hidden=!attachments.length;
      attachmentList.innerHTML=attachments.map((name,index)=>`<li>${escape(name)} <button type="button" class="hr-button" data-remove-ai-file="${index}" aria-label="移除${escape(name)}">移除</button></li>`).join('');
    }
    uploads.onchange=()=>{
      attachments=[...new Set([...attachments,...Array.from(uploads.files,file=>file.name)])];
      uploads.value='';
      renderAttachments();
    };
    attachmentList.onclick=event=>{
      const button=event.target.closest('[data-remove-ai-file]');
      if(!button)return;
      attachments.splice(Number(button.dataset.removeAiFile),1);
      renderAttachments();
    };
    const automaticRooms=mountAutomaticRoomPreferences(element.querySelector('[data-ai-room-options]'));
    function selectMethod(active){
      method=active;
      const manual=method==='direct';
      directTab.setAttribute('aria-pressed',String(manual));
      aiTab.setAttribute('aria-pressed',String(!manual));
      directPanel.hidden=!manual;
      aiPanel.hidden=manual;
    }
    directTab.onclick=()=>{selectMethod('direct');onChange();};
    aiTab.onclick=()=>{selectMethod('ai');onChange();};
    function mountManualCourse(target){
      const card=document.createElement('section');
      card.className='hr-replan-manual-course';
      const inPerson=!target.name.endsWith('-线上');
      card.innerHTML=`
        <header>
          <h4>${escape(target.name)}</h4>
          <p>应排 <strong data-required-hours></strong>课时 · 未排 <strong data-unplanned-hours></strong>课时</p>
        </header>
        <div class="hr-replan-manual-course-body">
          <div data-manual-rows></div>
          <button type="button" class="hr-button" data-add-manual-time>＋ 添加上课时间</button>
        </div>`;
      const rows=card.querySelector('[data-manual-rows]');
      let roomSection,roomEditor;
      if(inPerson&&!batch){
        roomSection=document.createElement('div');
        roomSection.className='hr-replan-course-room';
        roomSection.innerHTML='<p class="hr-original-lesson" data-room-campus-required><strong>教室</strong> · 请先选择授课校区。</p>';
        roomEditor=mountChangeClassroom(roomSection);
        card.querySelector('.hr-replan-manual-course-body').insertBefore(roomSection,card.querySelector('[data-add-manual-time]'));
        roomSection.hidden=true;
      }
      function addManualRow(){
        const row=document.createElement('div');
        row.className='hr-replan-manual-row';
        row.setAttribute('data-manual-row','');
        row.innerHTML=`
          <div class="hr-replan-lesson-number" data-replan-lesson-number></div>
          <div class="hr-replan-direct-time">
            <label>上课日期<input type="date" data-manual-field="date"></label>
            ${lessonTimePicker()}
            <button type="button" class="hr-replan-remove" aria-label="移除上课时间">移除</button>
          </div>`;
        rows.append(row);
        row.querySelector('button').onclick=()=>{row.remove();onChange();};
        return row;
      }
      card.querySelector('[data-add-manual-time]').onclick=()=>{
        addManualRow().querySelector('input').focus();
        onChange();
      };
      addManualRow();
      manualSlots.append(card);
      return {card,rows,roomSection,roomEditor};
    }

    function syncAutomaticRooms(targets,visible){
      const courses=targets.filter(target=>!target.name.endsWith('-线上'));
      automaticRooms.sync(visible&&courses.length>0);
      const preferences=automaticRooms.read();
      for(const target of courses)target.autoRoomRequest=preferences;
    }

    function manualCourseData(target,course){
      const lessonRows=[...course.rows.querySelectorAll('[data-manual-row]')];
      let requestedRoom=batch&&target.details.campus?target.autoRoomRequest:null;
      if(course.roomEditor){
        const anchor=lessonRows.length===1?lessonRows[0]:course.rows.parentElement;
        if(course.roomSection.parentElement!==anchor){
          if(anchor===course.rows.parentElement)anchor.insertBefore(course.roomSection,anchor.querySelector('[data-add-manual-time]'));
          else anchor.append(course.roomSection);
        }
        course.roomSection.hidden=false;
        course.roomSection.querySelector('[data-room-campus-required]').hidden=Boolean(target.details.campus);
        course.roomEditor.sync(target.details.campus||'');
        course.roomEditor.setAutoOnly(lessonRows.length>1);
        requestedRoom=course.roomEditor.read();
      }
      const rows=lessonRows.map((row,index)=>{
        row.querySelector('[data-replan-lesson-number]').textContent=`课节 ${index+1}`;
        const date=row.querySelector('[data-manual-field="date"]').value;
        const {startTime:start,endTime:end}=readPeriodPicker(row);
        const minutes=date&&start&&end?Math.max(0,durationOf(start,end)):0;
        return {target,date,start,end,minutes,requestedRoom};
      });
      const total=rows.reduce((sum,row)=>sum+row.minutes,0);
      course.card.querySelector('[data-required-hours]').textContent=Number((target.minutes/60).toFixed(2));
      course.card.querySelector('[data-unplanned-hours]').textContent=Number((Math.max(0,target.minutes-total)/60).toFixed(2));
      return rows;
    }

    return {element,read(targets){
      directTab.disabled=targets.some(target=>!target.historical);
      if(directTab.disabled)selectMethod('ai');
      const keys=new Set(targets.map(target=>JSON.stringify([target.packageName,target.key])));
      for(const [key,course] of manualCourses){
        if(keys.has(key))continue;
        course.card.remove();
        manualCourses.delete(key);
      }
      manualSlots.querySelector('[data-empty-manual]')?.remove();
      if(!targets.length)manualSlots.insertAdjacentHTML('afterbegin','<p data-empty-manual>请选择目标课程</p>');
      const manual=(method==='direct');
      const needsPreferences=targets.some(target=>target.minutes>0&&!target.details.specifiedTeacher);
      preferences.hidden=manual||!needsPreferences;
      gender.disabled=style.disabled=preferences.hidden;
      syncAutomaticRooms(targets,batch||!manual);
      const result=[];
      let invalid=false;
      let incompleteRoom=false;
      for(const target of targets){
        const key=JSON.stringify([target.packageName,target.key]);
        if(!manualCourses.has(key))manualCourses.set(key,mountManualCourse(target));
        const course=manualCourses.get(key);
        if(!manual)continue;
        const rows=manualCourseData(target,course);
        invalid||=rows.some(row=>!row.minutes);
        incompleteRoom||=!target.name.endsWith('-线上')&&rows.some(row=>row.minutes&&(!row.requestedRoom||!roomReady(row.requestedRoom)));
        result.push(...rows);
      }
      if(!manual){
        const dates=readSchedulingDates(aiPanel);
        if(!dates||!ai.value.trim()||needsPreferences&&(!gender.value||!style.value))return null;
        return {method,...dates,requirement:ai.value.trim(),attachments:[...attachments],
          teacherGender:needsPreferences?gender.value:'',teacherStyle:needsPreferences?style.value:''};
      }
      manualError.hidden=!invalid&&!incompleteRoom;
      manualError.textContent=invalid?'请填写有效的上课日期和起止时间。'
        :incompleteRoom?'请设置线下课程的教室。':'';
      return manualError.hidden?{method,rows:result}:null;
    }};
  }

  function mountReplanPackage(host,packageName,source,onChange){
    const catalog=window.prototypeCourseCatalog;
    const [item]=source[0].course.split('-');
    const originalSubjects=new Set(source.map(lesson=>lesson.course.split('-')[1]));
    const available=catalog.orderCatalogFor(item);
    const originalMinutes=totalLessonMinutes(source);
    const availableHours=catalog.orderPackages.find(entry=>entry.name===packageName)?.stats[3];
    const displayPackage=packageName.replace(/-1v1$/i,'-1V1');
    const courseName=course=>[item,course.subject,course.board,course.grade,course.mode].filter(value=>value&&value!=='--').join('-');
    const courseKey=course=>[courseName(course),course.module||'/'].join('|');
    const options=(values,chosen='')=>values.map(value=>`<option value="${escape(value)}"${value===chosen?' selected':''}>${escape(value||'请选择')}</option>`).join('');
    const history=new Map();
    for(const lesson of lessons){
      if(lesson.package!==packageName||lesson.cancelled)continue;
      const [,subject,board,...rest]=lesson.course.split('-');
      const mode=rest.at(-1)||board;
      const match=available.find(course=>course.subject===subject&&course.board===board&&course.mode===mode);
      const course={subject,board:rest.length?board:'--',grade:rest.slice(0,-1).join('-')||match?.grade||'--',mode,
        module:lesson.module||match?.module||'/',campus:lesson.campus||lesson.roomCampus||'',
        studentLevel:lesson.studentLevel,expectedGrade:lesson.expectedGrade};
      const key=courseKey(course);
      if(!history.has(key))history.set(key,{...course,teachers:new Set(),originalNames:new Set()});
      history.get(key).teachers.add(lesson.teacher);
      history.get(key).originalNames.add(lesson.course);
    }
    const group=document.createElement('section');
    group.className='hr-replan-package';
    group.innerHTML=`
      <div class="hr-replan-package-heading">
        <div class="hr-replan-package-name"><span>课时包</span><strong>${escape(displayPackage)}</strong></div>
        <div class="hr-replan-package-hours">
          <span>可用课时 <b>${escape(availableHours??'—')}</b></span>
          <span>排课课时 <b data-replan-total>0</b></span>
        </div>
      </div>
      <fieldset class="hr-replan-history"><legend>历史已排课</legend>
        ${history.size?[...history].map(([key,course])=>`<label><input type="checkbox" value="${escape(key)}">${escape(courseName(course))}</label>`).join(''):'<span>该课时包暂无其他历史科目</span>'}
      </fieldset>
      <div class="hr-replan-selected"></div>
      <div class="hr-replan-new"><button type="button" class="hr-button hr-replan-add" aria-haspopup="dialog">＋ 添加科目</button></div>`;
    host.append(group);
    const picked=new Map();
    const selectedCards=group.querySelector('.hr-replan-selected');
    const historyPanel=group.querySelector('.hr-replan-history');
    const add=group.querySelector('.hr-replan-add');
    const levels=catalog.consultStudentLevels;
    const teacherNames=[...new Set(lessons.filter(lesson=>!lesson.cancelled).map(lesson=>lesson.teacher))];
    function syncHistory(key,checked){
      const checkbox=[...historyPanel.querySelectorAll('input')].find(input=>input.value===key);
      if(checkbox)checkbox.checked=checked;
    }
    function removeCourse(key){
      picked.get(key)?.card.remove();
      picked.delete(key);
      syncHistory(key,false);
      onChange();
    }
    function addCourse(course){
      const key=courseKey(course);
      if(picked.has(key))return;
      course=history.get(key)||course;
      const card=document.createElement('section');
      card.className='hr-replan-course';
      const suggestedHours=picked.size?0:Number((originalMinutes/60).toFixed(3));
      const campus=course.mode==='线上'?'<span>／</span>':
        `<select aria-label="校区" data-target-field="campus">${options(['',...catalog.consultCampuses],course.campus||'')}</select>`;
      const teacherListId=host.closest('[id]').id+'-target-teachers';
      card.innerHTML=`
        <header><h4>${escape(courseName(course))}</h4><button type="button" class="hr-replan-remove" aria-label="移除 ${escape(courseName(course))}">移除</button></header>
        <div class="hr-replan-course-fields">
          <label>模块<input aria-label="模块" data-target-field="module" value="${escape(course.module||'/')}"></label>
          <label>学生水平<select aria-label="学生水平" data-target-field="studentLevel">${options(['',...levels],course.studentLevel||levels[0])}</select></label>
          <label>期望成绩<select aria-label="期望成绩" data-target-field="expectedGrade">${options([...new Set([...levels,course.expectedGrade].filter(Boolean))],course.expectedGrade||levels[0])}</select></label>
          <label>校区${campus}</label>
          <label>课时<input type="number" step="any" min="0" aria-label="课时" data-replan-hours value="${suggestedHours}"></label>
          <label>指定授课老师<input aria-label="指定授课老师" data-target-field="specifiedTeacher" list="${teacherListId}" ${history.has(key)?'placeholder="选填"':'disabled placeholder="新科目不可指定"'}></label>
        </div>`;
      selectedCards.append(card);
      picked.set(key,{card,course});
      syncHistory(key,true);
      card.querySelector('button').onclick=()=>removeCourse(key);
    }
    const teacherListId=host.closest('[id]').id+'-target-teachers';
    if(!document.getElementById(teacherListId)){
      const list=document.createElement('datalist');
      list.id=teacherListId;
      list.replaceChildren(...teacherNames.map(name=>new Option(name,name)));
      host.append(list);
    }
    historyPanel.onchange=event=>{
      const key=event.target.value;
      if(event.target.checked){addCourse(history.get(key));onChange();}
      else removeCourse(key);
    };
    add.onclick=()=>openReplanCoursePicker(available,course=>originalSubjects.has(course.subject)&&!history.has(courseKey(course)),courseKey,course=>picked.has(courseKey(course)),courses=>{
      courses.forEach(addCourse);
      onChange();
    });
    const preferredTargets=['数学-AQA-线上','商务-OCR-AS-线上'];
    const initialKeys=[...history.keys()].filter(key=>preferredTargets.some(name=>key.includes(name))).slice(0,2);
    for(const key of (initialKeys.length?initialKeys:[...history.keys()].slice(0,2)))addCourse(history.get(key));
    return ()=>{
      let complete=picked.size>0;
      const targets=[...picked].map(([key,{card,course}])=>{
        const entered=card.querySelector('[data-replan-hours]').valueAsNumber;
        const minutes=entered>0?Math.round(entered*60):0;
        const details=Object.fromEntries([...card.querySelectorAll('[data-target-field]:not(:disabled)')].map(input=>[input.dataset.targetField,input.value.trim()]));
        complete&&=Number.isSafeInteger(minutes)&&(minutes===0||
          (Boolean(details.studentLevel)&&Boolean(details.expectedGrade)&&(course.mode==='线上'||Boolean(details.campus))));
        return {key,source,name:courseName(course),packageName,minutes,details,historical:history.has(key),originalNames:course.originalNames,
          historicalTeacher:course.teachers?[...course.teachers].join('、'):''};
      });
      const total=targets.reduce((sum,target)=>sum+target.minutes,0);
      group.querySelector('[data-replan-total]').textContent=Number((total/60).toFixed(2));
      return {targets,complete};
    };
  }

  function openReplanCoursePicker(courses,isExcluded,courseKey,alreadyAdded,onConfirm,{single=false}={}){
    const picker=document.createElement('dialog');
    picker.className='hr-lesson-dialog hr-replan-course-picker';
    picker.setAttribute('aria-label','课程信息');
    picker.innerHTML=`<form method="dialog">
      <header><h2>课程信息</h2><button class="hr-dialog-close" value="cancel" aria-label="关闭">×</button></header>
      <div class="hr-lesson-dialog-fields hr-table-scroll">
        <table class="hr-table" aria-label="全部科目">
          <thead><tr><th scope="col">选择</th><th scope="col">科目</th><th scope="col">考试局</th><th scope="col">年级</th><th scope="col">模块</th><th scope="col">授课模式</th></tr></thead>
          <tbody>${courses.map((course,index)=>{
            const added=alreadyAdded(course);
            const original=isExcluded(course);
            return `<tr><td><input type="${single?'radio':'checkbox'}"${single?' name="held-course-choice"':''} value="${index}" aria-label="选择 ${escape(courseKey(course).replace('|',' '))}" ${added?'checked disabled':original?'disabled':''}></td>
              <td>${escape(course.subject)}${original?' <small>原科目</small>':added?' <small>已添加</small>':''}</td>
              ${[course.board,course.grade,course.module,course.mode].map(value=>`<td>${escape(value)}</td>`).join('')}</tr>`;
          }).join('')}</tbody>
        </table>
      </div>
      <footer><button class="hr-button" value="cancel">取消</button><button class="hr-button hr-primary" value="confirm" disabled>确认</button></footer>
    </form>`;
    const confirm=picker.querySelector('[value="confirm"]');
    const checked=()=>[...picker.querySelectorAll('input:checked:not(:disabled)')];
    picker.onchange=()=>{confirm.disabled=!checked().length;};
    picker.addEventListener('close',()=>{
      if(picker.returnValue==='confirm')onConfirm(checked().map(input=>courses[Number(input.value)]));
      picker.remove();
    },{once:true});
    document.body.append(picker);
    picker.showModal();
  }

  function makeReplanLesson(target,lesson,targetMinutes,requestedRoom){
    const [item,subject]=target.name.split('-');
    const sameCourse=target.originalNames?.has(lesson.course);
    return {...lesson,...target.details,course:sameCourse?lesson.course:target.name,package:target.packageName,
      specifiedTeacher:target.details.specifiedTeacher||'',targetMinutes,
      requestedRoom:requestedRoom??(target.details.campus?(target.autoRoomRequest||automaticReplanRoom):null),
      campus:target.name.endsWith('-线上')?'':target.details.campus,roomCampus:'',
      className:sameCourse?lesson.className:`${student.student}-${item}-${subject}`,classNo:sameCourse?lesson.classNo:'待关联',
      historicalTeacher:target.historicalTeacher,isHistoricalCourse:target.historical??(target.originalNames?.size>0),room:'',roomAssignmentAt:null};
  }

  function allocateReplanTargets(targets){
    const usedByLesson=new Map();
    const extraDays=new Map();
    const standardMinutes=Math.max(...window.teacherAvailabilityCalendar.standardSlots.map(period=>durationOf(...period.split('-'))));
    return targets.filter(target=>target.minutes>0&&Number.isSafeInteger(target.minutes)).flatMap(target=>{
      let remaining=target.minutes;
      const slots=target.source.flatMap(lesson=>{
        const used=usedByLesson.get(lesson.id)||0;
        const minutes=Math.min(remaining,durationOf(...lesson.time.split('-'))-used);
        if(!minutes)return [];
        remaining-=minutes;
        usedByLesson.set(lesson.id,used+minutes);
        return [makeReplanLesson(target,lesson,minutes)];
      });
      if(!remaining)return slots;
      const anchor=target.source.reduce((latest,lesson)=>latestLessonFirst(lesson,latest)<0?lesson:latest);
      const initialStart=anchor.time.split('-')[0];
      const firstExtra=extraDays.get(anchor.date)||0;
      const count=Math.ceil(remaining/standardMinutes);
      for(let index=0;index<count;index++){
        const minutes=Math.min(remaining,standardMinutes);
        const day=new Date(anchor.date+'T00:00:00Z');
        day.setUTCDate(day.getUTCDate()+firstExtra+index+1);
        const start=endAfter(initialStart,minutes)?initialStart:standardLessonStarts[0];
        slots.push({...makeReplanLesson(target,anchor,minutes),date:day.toISOString().slice(0,10),time:start+'-'+endAfter(start,minutes)});
        remaining-=minutes;
      }
      extraDays.set(anchor.date,firstExtra+count);
      return slots;
    });
  }

  function beginBatchReplan(selected,submission,openOperation=false){
    const selectedByPackage=Map.groupBy(selected,lesson=>lesson.package);
    const targets=submission.courses.map(course=>{
      const {item,subject,board,grade,mode,package:packageName,hours,historicalTeacher,currentTeacher}=course;
      const name=course.sourceCourseName||[item,subject,board,grade,mode].filter(value=>value&&!['--','/','—'].includes(value)).join('-');
      const source=selectedByPackage.get(packageName)||selected;
      const originalNames=new Set(source.filter(lesson=>lesson.course===name).map(lesson=>lesson.course));
      return {name,packageName,source,originalNames,minutes:Math.round(Number(hours)*60),historicalTeacher,
        details:{...course,campus:mode==='线上'?'':course.campus,currentTeacher}};
    });
    const requirement=submission.requirement||window.orderAnalysisSummary.preciseDescription(submission.preciseTime);
    openChangeAnalysis('duration-replan',selected,allocateReplanTargets(targets),[],
      {requirement,intake:{...submission,method:'ai',batchReplan:true,openOperation}});
  }

  function openBatchReplan(selected){
    const frame=document.createElement('iframe');
    frame.title='取消重排';
    frame.src='index.html?embed-homeroom-order=1&batch-cancel-replan=1';
    const receive=event=>{
      if(event.source!==frame.contentWindow||event.origin!==(location.protocol==='file:'?'null':location.origin))return;
      if(event.data?.kind==='homeroom-batch-replan-ready'){
        frame.contentWindow.postMessage({kind:'homeroom-batch-replan-lessons',lessons:selected.map(changeLessonSnapshot),
          submission:{student:student.student,customerNo:student.customerNo,studentInfo:{name:student.student,number:student.customerNo,grade:student.grade}}},
          location.protocol==='file:'?'*':location.origin);
      }
      if(event.data?.kind==='homeroom-order-close')batchReplanDialog.close();
      const apply=event.data?.kind==='homeroom-batch-replan-apply';
      if(!aiChangeDialog.open&&(apply||event.data?.kind==='homeroom-batch-replan-submit')&&
        Array.isArray(event.data.order?.courses)&&event.data.order.courses.length&&
        (!apply||event.data.order.courses.every(course=>course.isHistoricalCourse))){
        beginBatchReplan(selected,event.data.order,apply);
      }
    };
    batchReplanDialog.replaceChildren(frame);
    window.addEventListener('message',receive);
    batchReplanDialog.addEventListener('close',()=>{
      window.removeEventListener('message',receive);
      frame.remove();
    },{once:true});
    batchReplanDialog.showModal();
  }

  function replanUsingTarget(selected,{targets,plan},reasons){
    if(plan.method==='ai'){
      const revised=allocateReplanTargets(targets);
      openChangeAnalysis('duration-replan',selected,revised,reasons,{requirement:plan.requirement,intake:plan});
      return '';
    }
    const replacements=plan.rows.map(({target,date,start,end,minutes,requestedRoom})=>{
      const source=target.source.find(lesson=>target.originalNames?.has(lesson.course))||target.source[0];
      const lesson=makeReplanLesson(target,source,minutes,requestedRoom);
      return {...lesson,date,time:start+'-'+end,teacher:lesson.specifiedTeacher||lesson.teacher};
    });
    openChangeAnalysis('replan',selected,replacements,reasons,{manual:true});
    return '';
  }

  function syncBatchOperation() {
    const selected = selectedBatchLessons();
    const reasonState=syncChangeReasons(batchChangeType,batchOperationForm);
    const notice=batchOperation==='hold'?holdLessonNotice.textContent:'';
    batchOperationNotice.textContent = notice;
    batchOperationNotice.hidden = !notice;
    batchOperationNotice.classList.toggle('hr-hold-notice',batchOperation==='hold');
    submitBatchOperation.textContent=changeSubmitLabels[batchChangeType];
    submitBatchOperation.disabled = reasonState.incomplete || !selected.length;
  }


  const standardLessonStarts=window.teacherAvailabilityCalendar.standardSlots.map(slot=>slot.split('-')[0]);
  const customTimeOptions=[...new Set(window.teacherAvailabilityCalendar.standardSlots.flatMap(slot=>slot.split('-')))].sort();
  byId('hrCustomLessonTimes').replaceChildren(...customTimeOptions.map(value=>new Option(value,value)));

  function lessonTimePicker(lesson,labelPrefix=''){
    const key='lesson-time-'+(++replanControlNumber);
    const original=lesson?.time||'';
    const [start='',end='']=original.split('-');
    const periods=lesson
      ?standardLessonStarts.map(from=>[from,endAfter(from,durationOf(start,end))]).filter(([,to])=>to).map(pair=>pair.join('-'))
      :window.teacherAvailabilityCalendar.standardSlots;
    const standard=!lesson||periods.includes(original);
    const customInput=(field,label,value)=>`<label>${label}<input type="text" list="hrCustomLessonTimes" aria-label="${labelPrefix+label}"
      placeholder="HH:mm" data-custom-time="${field}" value="${escape(value)}"></label>`;
    return `<div class="hr-replan-period" data-time-period-picker>
      <div class="hr-replan-period-mode">
        <strong>选择时段</strong>
        <div class="hr-replan-period-switch" role="group" aria-label="${labelPrefix}选择时段">
          <label><input type="radio" name="${key}" value="standard" data-period-mode${standard?' checked':''}>标准时段</label>
          <label><input type="radio" name="${key}" value="custom" data-period-mode${standard?'':' checked'}>自定义时段</label>
        </div>
      </div>
      <label data-standard-time${standard?'':' hidden'}>选择标准时段
        <select aria-label="${labelPrefix}选择标准时段">
          <option value="">请选择标准时段</option>
          ${periods.map(slot=>`<option value="${slot}"${slot===original?' selected':''}>${slot}</option>`).join('')}
        </select>
      </label>
      <div class="hr-time-custom" data-custom-period${standard?' hidden':''}>${customInput('start','开始时间',start)}${customInput('end','结束时间',end)}</div>
    </div>`;
  }

  function updatePeriodPicker(target){
    if(!target.matches('[data-period-mode]'))return;
    const picker=target.closest('[data-time-period-picker]');
    const custom=target.value==='custom';
    picker.querySelector('[data-standard-time]').hidden=custom;
    picker.querySelector('[data-custom-period]').hidden=!custom;
  }

  function normalizeLessonClock(input,allowMidnight=false){
    const value=input.trim();
    if(allowMidnight&&value==='24:00')return value;
    const match=value.match(/^(\d{1,2}):([0-5]\d)$/);
    return match&&Number(match[1])<24?match[1].padStart(2,'0')+':'+match[2]:'';
  }

  function readPeriodPicker(picker){
    const mode=picker.querySelector('input[data-period-mode]:checked, select[data-period-mode]');
    if(mode.value==='standard'){
      const selected=picker.querySelector('select[data-standard-time], [data-standard-time] select');
      const [startTime='',endTime='']=(selected?.value||'').split('-');
      return {startTime,endTime};
    }
    const read=field=>normalizeLessonClock(picker.querySelector(`[data-custom-time="${field}"]`).value,field==='end');
    return {startTime:read('start'),endTime:read('end')};
  }

  function openBatchOperation(action) {
    const selected=selectedBatchLessons().sort(latestLessonFirst);
    if(!selected.length)return;
    batchOperation=action;
    batchOperationDialog.toggleAttribute('data-cancellation',['cancel','hold'].includes(action));
    const opening=!batchOperationDialog.open;
    if(opening)batchOperationForm.reset();
    const chooseMode=action==='choose-time';
    batchManualTime.hidden=batchSmartTime.hidden=!chooseMode;
    submitBatchOperation.hidden=chooseMode;
    byId('hrBatchOperationTitle').textContent=batchChangeLabel;
    if(opening)batchOperationLessons.innerHTML=window.lessonChangeCard.renderBatch(selected);
    mountBatchReasons(byId('hrBatchOperationReasons'),batchChangeType);
    syncBatchOperation();
    if(opening)batchOperationDialog.showModal();
  }

  function submitBatchChange(event) {
    event.preventDefault();
    syncBatchOperation();
    if (submitBatchOperation.hidden || submitBatchOperation.disabled) return;
    const selected = selectedBatchLessons();
    const {reasons,specifiedTeachers,requirement}=syncChangeReasons(batchChangeType,batchOperationForm);
    if(batchOperation==='teacher'){
      openChangeAnalysis('teacher',selected,applySpecifiedTeachers(selected,specifiedTeachers),reasons,{requirement});
      return;
    }
    if (['cancel','hold'].includes(batchOperation)) {
      cancelLessons(selected,reasons,batchOperation==='hold');
    }
    renderLessons();
    batchOperationDialog.close();
    batchDialog.close();
  }

  function changeLessonSnapshot(lesson){
    return {course:lesson.course,date:lesson.date,time:lesson.time,teacher:lesson.teacher,
      package:lesson.package,className:lesson.className,classNumber:lesson.classNo,
      classTeacher:lesson.classTeacher||student.teacher,
      teacherLevel:lesson.medal?'明星':'',mode:lesson.course.split('-').at(-1),
      campus:lesson.campus||lesson.roomCampus,location:lesson.room,hours:durationOf(...lesson.time.split('-'))/60};
  }

  function homeroomChangeOrder(type,original,revised,reasons,requirement='',courses){
    const first=original[0];
    const assignment=window.packageOrderAssignment;
    const classNames=[...new Set(original.map(lesson=>lesson.className))].filter(Boolean);
    const classNumbers=[...new Set(original.map(lesson=>lesson.classNo))].filter(Boolean);
    const labels={cancel:'取消课节',hold:'取消并保留时段',replan:'取消重排','duration-replan':revised.some(lesson=>lesson.targetMinutes)?'取消重排':'修改时间',
      location:'修改信息',time:'修改时间',teacher:'更换老师'};
    const dates=(revised.length?revised:original).map(lesson=>lesson.date).sort();
    const groups=Map.groupBy(original,lesson=>lesson.package||'');
    const subjects=courses||[...groups].flatMap(([packageName,items])=>[...Map.groupBy(items,lesson=>lesson.course)].map(([name,entries])=>{
      const [item,subject,...rest]=name.split('-');
      return {item,name:subject,courseName:name,package:packageName,board:rest.length>1?rest[0]:'--',mode:rest.at(-1),
        hours:totalLessonMinutes(entries)/60};
    }));
    const submission={student:student.student,studentInfo:{name:student.student,number:student.customerNo,grade:student.grade,level:student.tag},
      start:dates[0],end:dates.at(-1),endMode:'SPECIFIED_DATE',requirement,originalTimeRequirement:requirement,courses:subjects};
    const order={
      id:window.classChangeOrders.id(),source:'homeroom-change',
      course:assignment.changeOrderName(first.orderName||first.className||student.student),
      type:/-1v(?:[2-9]|\d{2,})(?:$|-)/i.test(first.className||'')?'自组班排课单':'1V1排课单',
      attribute:'变更排课单',status:'处理中',applicant:student.teacher,handler:student.teacher,
      created:window.classChangeOrders.timestamp(),finished:'--',start:dates[0],className:classNames.join('、'),classNumber:classNumbers.join('、'),classTeacher:student.teacher,
      submission,supplements:[],change:{type,types:[labels[type]],requirement,reasons,original:original.map(changeLessonSnapshot),
        ...(first.students?.length?{students:first.students}:{})},
      strategyAnalysis:{status:'NOT_REQUIRED'}
    };
    if(groups.size<2)return order;
    const packages=[];
    const suborders=[];
    for(const [name,items] of groups){
      const [item]=items[0].course.split('-');
      const system=name.split('-').at(-3);
      const className=items[0].className;
      const pack={name,item,system,className,courses:subjects.filter(course=>(course.package||'')===name)};
      packages.push(pack);
      suborders.push({packageIndex:suborders.length,className,classNumber:[...new Set(items.map(lesson=>lesson.classNo))].filter(Boolean).join('、'),
        course:assignment.changeOrderName(items[0].orderName||assignment.className(submission,pack)),
        change:{original:items.map(changeLessonSnapshot)}});
    }
    submission.packages=packages;
    return {...order,course:assignment.combinedOrderName(order),suborders};
  }

  function saveCompletedChange(type,original,revised,reasons){
    if(!original.length)return;
    const order=homeroomChangeOrder(type,original,revised,reasons);
    if(type==='replan'){saveCompletedReplan(order,revised,original);return;}
    window.classChangeOrders.save({...order,status:'已完成',finished:window.classChangeOrders.timestamp(),
      scheduleCompletion:{lessons:revised.map(changeLessonSnapshot)}});
  }
  function saveCompletedReplan(order,revised,original){
    const store=window.classChangeOrders;
    const finished=store.timestamp();
    const lessons=revised.map(changeLessonSnapshot);
    const dates=lessons.map(lesson=>lesson.date).sort();
    const courses=[...new Set(revised.map(lesson=>lesson.course))].map(name=>{
      const target=order.submission.courses.find(course=>course.courseName===name);
      const [item,subject,board]=name.split('-');
      const related=revised.filter(lesson=>lesson.course===name);
      const {teacher,mode,campus}=changeLessonSnapshot(related[0]);
      const {package:ignoredPackage,schedulingCourseId:ignoredId,...details}=target||{};
      return {...details,item,board:target?.board||board,name:subject,subject,courseName:name,mode,campus,currentTeacher:teacher,
        hours:totalLessonMinutes(related)/60};
    });
    const submission={...order.submission,packages:[],courses,
      start:order.submission.start||dates[0],end:order.submission.endMode==='FINISH_ALL'?'':order.submission.end||dates.at(-1),schedulingHandler:'self',className:''};
    const newOrder={...order,id:'replan-new-'+crypto.randomUUID(),source:'homeroom',attribute:'新增排课单',
      status:'已完成',created:finished,finished,start:dates[0],className:'',
      classNumber:[...new Set(lessons.map(lesson=>lesson.classNumber).filter(Boolean))].join('、'),
      change:undefined,suborders:undefined,orderNumber:undefined,
      course:window.packageOrderAssignment.packageName(submission,{courses}),submission,
      scheduleCompletion:{lessons,start:dates[0],end:dates.at(-1)},linkedChangeOrderId:order.id};
    const cancellation=homeroomChangeOrder('replan',original,[],order.change.reasons);
    store.save({...cancellation,id:order.id,created:order.created,status:'已完成',finished,linkedNewOrderId:newOrder.id,
      scheduleCompletion:{lessons:[]}},newOrder);
  }

  function cancelLessons(selected,reasons,slotLocked){
    saveCompletedChange(slotLocked?'hold':'cancel',selected,[],reasons);
    const ids=readCancelledIds();
    for(const lesson of selected){
      if(slotLocked)window.studentSlotLocks.lock(student.customerNo,lesson);
      if(fixtureLessonIds.has(lesson.id))ids.add(lesson.id);
      Object.assign(lesson,{cancelled:true,changeReasons:reasons});
      saveRoomState(lesson);
    }
    localStorage.setItem(cancelledKey,JSON.stringify([...ids]));
  }

  function applyReplacements(selectedIds,replacements,{persist=false}={}){
    for (let index=lessons.length-1;index>=0;index--) {
      if (selectedIds.has(lessons[index].id)) {
        const lesson=lessons[index];
        if(persist)savedRoomStates[lesson.id]=fixtureLessonIds.has(lesson.id)?{cancelled:true}:{...lesson,cancelled:true};
        else saveRoomState({...lesson,cancelled:true});
        lessons.splice(index,1);
      }
    }
    for(const lesson of replacements){
      const replacement={...lesson,id:nextLessonId++,homeworkAssigned:false};
      lessons.push(replacement);
      if(persist)savedRoomStates[replacement.id]=replacement;
    }
    if(persist)persistLessonStates();
    renderLessons();
  }

  function showChangeCompletion(hasOnline,onView,onDismiss){
    const dialog=document.createElement('dialog');
    dialog.className='hr-service-dialog';
    dialog.setAttribute('aria-labelledby','hrChangeCompletionTitle');
    dialog.innerHTML=`<form method="dialog">
      <header><h2 id="hrChangeCompletionTitle">${hasOnline?'排课已完成，线上课程已回写classin':'排课已完成'}</h2></header>
      <footer><button class="hr-button hr-primary" value="view" autofocus>查看排课结果</button></footer>
    </form>`;
    dialog.addEventListener('close',()=>{
      const view=dialog.returnValue==='view';
      dialog.remove();
      if(view)onView();
      else onDismiss();
    },{once:true});
    document.body.append(dialog);
    dialog.showModal();
  }

  let teacherChangeAnalysisFrame=null;
  function submitTeacherChangeAfterAnalysis(order){
    if(teacherChangeAnalysisFrame)return;
    const frame=document.createElement('iframe');
    frame.title='换老师变更智能分析';
    teacherChangeAnalysisFrame=frame;
    aiChangeDialog.classList.remove('hr-batch-change-frame','hr-batch-analysis-frame');
    aiChangeDialog.replaceChildren(frame);
    function setStatus(message){
      lessonChangeStatus.textContent=message;
      lessonChangeStatus.hidden=!message;
    }
    function cleanup(){
      teacherChangeAnalysisFrame=null;
      window.removeEventListener('message',receive);
      aiChangeDialog.removeEventListener('close',cleanup);
      frame.remove();
    }
    function finish(message){
      setStatus(message);
      if(aiChangeDialog.open)aiChangeDialog.close();
      cleanup();
    }
    function receive(event){
      if(event.source!==frame.contentWindow||event.origin!==(location.protocol==='file:'?'null':location.origin))return;
      if(event.data?.kind==='homeroom-supplement-close'){
        finish('');
        return;
      }
      if(event.data?.kind!=='homeroom-change-analysis')return;
      const {strategyAnalysis,supplements}=event.data;
      if(strategyAnalysis?.status==='BUSINESS_FAILED'){
        setStatus('');
        if(!aiChangeDialog.open)aiChangeDialog.showModal();
      }else if(strategyAnalysis?.status==='SUCCESS'){
        try{
          window.classChangeOrders.save({...order,...window.packageOrderAssignment.initialRouting(order),supplements,strategyAnalysis});
          finish('已提交换老师变更单，等待教务分配。');
        }catch{
          finish('换老师变更单保存失败，请重试。');
        }
      }else if(strategyAnalysis?.status==='TECHNICAL_FAILED'){
        finish('智能分析暂不可用，请重新发起变更。');
      }
    }
    window.addEventListener('message',receive);
    aiChangeDialog.addEventListener('close',cleanup,{once:true});
    for(const dialog of [lessonDialog,batchOperationDialog,batchDialog])if(dialog.open)dialog.close();
    setStatus('正在分析变更要求…');
    frame.src='教务端/index.html?embed-homeroom-supplement=1&submit-teacher-change=1#flow-order='+encodeURIComponent(JSON.stringify(order));
  }

  function openChangeAnalysis(type, original, revised, reasons, {requirement = '', description = '', intake = null, manual = false} = {}) {
    const selectedIds = new Set(original.map(lesson => lesson.id));
    const untouched = () => lessons.filter(lesson => !selectedIds.has(lesson.id) && !lesson.cancelled);
    const groups = new Map();
    for (const [index,lesson] of revised.entries()) {
      const targetMinutes=type==='duration-replan'&&intake?.method==='ai'?lesson.targetMinutes:null;
      const key = JSON.stringify([lesson.package,lesson.course,lesson.module,lesson.classNo,lesson.specifiedTeacher||lesson.teacher,lesson.requestedRoom,manual?(type==='replan'?index:lesson.id):null]);
      if (!groups.has(key)) groups.set(key, { base: lesson, slots: [] });
      groups.get(key).slots.push([lesson.date,lesson.time,...(targetMinutes?[targetMinutes]:[])]);
    }
    const changeGroups = [...groups.values()];
    const courses = changeGroups.map(({base,slots},index) => {
      const [item,subject,...rest] = base.course.split('-');
      return { item,name:subject,courseName:base.course,schedulingCourseId:`course-${index+1}`,board:rest.length>1?rest[0]:'--',mode:rest.at(-1),
        grade:rest.length>2?rest.slice(1,-1).join('-'):'--',
        campus:base.campus||base.roomCampus||'',package:base.package,module:base.module,studentLevel:base.studentLevel,
        expectedGrade:base.expectedGrade,currentTeacher:base.specifiedTeacher||base.currentTeacher,historicalTeacher:base.historicalTeacher||(intake?.batchTime?base.teacher:undefined),teacherDiscussed:base.teacherDiscussed,
        ...(base.isHistoricalCourse==null?{}:{isHistoricalCourse:base.isHistoricalCourse}),hours:slots.reduce((sum,[,time,targetMinutes]) => sum+(targetMinutes||durationOf(...time.split('-'))),0)/60 };
    });
    const dates = revised.map(lesson => lesson.date).sort();
    const record=homeroomChangeOrder(type,original, revised.map(lesson=>({...lesson,targetMinutes:intake?.method==='ai'?lesson.targetMinutes:null})),reasons,requirement||description,courses);
    const cancelReplan=record.change.types.includes('取消重排');
    const smartTimeChange=type==='duration-replan'&&!cancelReplan;
    const range=intake?{start:intake.start,end:intake.end,endMode:intake.endMode}:{start:dates[0],end:dates.at(-1)};
    Object.assign(record.submission,range);
    if(cancelReplan&&intake){
      record.submission.requirementAttachments=intake.requirementAttachments??intake.attachments;
      if(intake.preciseTime)record.submission.preciseTime=intake.preciseTime;
      if(intake.type)record.submission.type=intake.type;
      record.submission.extra=intake.extra??{
        teacherGender:intake.teacherGender==='不限'?'':intake.teacherGender,
        teacherStyles:intake.teacherStyle&&intake.teacherStyle!=='不限'?[intake.teacherStyle]:[]
      };
    }
    const order = {
      ...record,submission:{...record.submission,courses},
      supplements:requirement&&!cancelReplan&&!smartTimeChange?[{text:requirement}]:[],
      change:{
        ...record.change,description,batch:batchDialog.open,manualSchedule:manual,
        ...(intake?{dateRange:range}:{}),
        ...(intake?.batchReplan?{batchReplan:true,openOperation:intake.openOperation}:{}),
        ...(intake?.batchTime?{batchTime:true}:{}),
        autoAnalyze:Boolean(requirement||type==='teacher'&&revised.some(lesson=>lesson.specifiedTeacher)),
        groups:changeGroups.map(({base,slots}) => ({
          teacher:type==='teacher'?base.teacher:base.specifiedTeacher||base.teacher,slots,
          ...(type==='teacher'&&base.specifiedTeacher?{specifiedTeacher:{name:base.specifiedTeacher,reason:base.specifiedTeacherReason}}:{}),
          ...(cancelReplan&&base.specifiedTeacher?{fixedTeacher:base.specifiedTeacher}:{}),
          requestedRoom:base.requestedRoom?.room||'',campus:base.campus||base.roomCampus||''
        })),
        busy:[...untouched().map(({date,time,teacher,room,campus,roomCampus,course}) =>
          ({date,time,teacher,room,campus:campus||roomCampus,course,student:true})),
          ...otherBookings,...window.studentSlotLocks.active()]
      }
    };
    if(window.packageOrderAssignment.schedulingHandler(order)==='educator'){
      const specifiedTeachers=Object.fromEntries(changeGroups.flatMap(({base},index)=>
        base.specifiedTeacher?[[`course-${index+1}`,base.specifiedTeacher]]:[]));
      submitTeacherChangeAfterAnalysis({...order,submission:{...order.submission,specifiedTeachers}});
      return;
    }
    const keepDraft=!manual&&!cancelReplan&&(order.change.batch||original.length!==1);
    if(keepDraft)window.classChangeOrders.save({...record,strategyAnalysis:{status:'PENDING'}});
    const frame = document.createElement('iframe');
    frame.title = '变更排课';
    const openFrame=()=>{frame.src='教务端/index.html?embed-homeroom-supplement=1#flow-order='+encodeURIComponent(JSON.stringify(order));};
    const fullAnalysis=Boolean(!manual&&intake&&!intake.openOperation&&(cancelReplan||intake.batchTime));
    aiChangeDialog.classList.toggle('hr-batch-change-frame',batchDialog.open&&!fullAnalysis);
    aiChangeDialog.classList.toggle('hr-batch-analysis-frame',fullAnalysis);
    aiChangeDialog.replaceChildren(frame);
    const topbar=document.querySelector('.hr-topbar');
    const alignAnalysis=()=>aiChangeDialog.style.setProperty('--hr-batch-analysis-top',
      (topbar.getBoundingClientRect().bottom+window.scrollY)+'px');
    const analysisSizeObserver=fullAnalysis?new ResizeObserver(alignAnalysis):null;
    if(analysisSizeObserver){
      alignAnalysis();
      analysisSizeObserver.observe(topbar);
    }
    const reply=data=>frame.contentWindow.postMessage(data,location.protocol==='file:'?'*':location.origin);
    let completed=false;
    let showCompletion=null;
    function receive(event) {
      if (event.source !== frame.contentWindow || event.origin !== (location.protocol==='file:'?'null':location.origin)) return;
      if (event.data?.kind === 'homeroom-supplement-close') aiChangeDialog.close();
      if(event.data?.kind==='homeroom-change-analysis'){
        Object.assign(record,{supplements:event.data.supplements,strategyAnalysis:event.data.strategyAnalysis});
        if(event.data.dateRange)Object.assign(record.submission,event.data.dateRange);
        if(keepDraft)window.classChangeOrders.save(record);
        return;
      }
      if(event.data?.kind!=='homeroom-change-submit'||completed)return;
      const outcome=validateAndApplyChange(event.data);
      if(outcome.error){reply({kind:'homeroom-change-rejected',message:outcome.error});return;}
      if(cancelReplan||smartTimeChange||manual){
        reply({kind:'homeroom-replan-completed'});
        showCompletion=()=>showChangeCompletion(outcome.hasOnline,()=>aiChangeDialog.showModal(),cleanup);
      }
      aiChangeDialog.close();
    }
    function validateAndApplyChange({lessons:proposed,teachers,automatic}){
      const replacements=proposed.map(([date,time,courseId])=>{
        const {base} = changeGroups[Number(courseId.slice(7))-1];
        return {...base,date,time,teacher:teachers[courseId],changeReasons:reasons,changeDescription:description};
      });
      const originalMinutes = totalLessonMinutes(original);
      const incorrectDuration = manual&&cancelReplan ? totalLessonMinutes(replacements)!==totalLessonMinutes(revised) : manual ? replacements.length!==original.length||new Set(replacements.map(lesson=>lesson.id)).size!==original.length||replacements.some(lesson=>durationOf(...lesson.time.split('-'))>durationOf(...original.find(item=>item.id===lesson.id).time.split('-'))) : type === 'duration-replan' ? changeGroups.some(({slots},index)=>{
        const expected=slots.reduce((sum,[,time,minutes])=>sum+(minutes||durationOf(...time.split('-'))),0);
        const actual=totalLessonMinutes(replacements.filter((_,row)=>Number(proposed[row][2].slice(7))-1===index));
        return smartTimeChange&&!automatic?actual<=0||actual>expected:actual!==expected;
      }) : totalLessonMinutes(replacements)>originalMinutes;
      const conflicting = replacements.some((lesson,index) => {
        const [startTime,endTime] = lesson.time.split('-');
        const target = {date:lesson.date,startTime,endTime};
        if (durationOf(startTime,endTime)<=0||!lesson.teacher||
          (typeof lesson.specifiedTeacher==='string'&&lesson.specifiedTeacher&&!window.studentSlotLocks.sameTeacher(lesson.teacher,lesson.specifiedTeacher))) return true;
        return overlappingBookings(target,[...untouched().filter(item => !item.cancelled),...replacements.slice(0,index)])
          .some(item => !item.cancelled) || overlappingBookings(target,[...otherBookings,...window.studentSlotLocks.active()]).some(item=>window.studentSlotLocks.sameTeacher(item.teacher,lesson.teacher));
      });
      if(!replacements.length||incorrectDuration){
        return {error:cancelReplan?'重排总时长须与本次要求的课时一致。':'变更后的课时须大于 0，且不能超过原课时。'};
      }
      if(conflicting)return {error:'请检查待提交课节和师生日程冲突。'};
      const bookings=[...untouched(),...otherBookings];
      for(let index=0;index<replacements.length;index++){
        const lesson=replacements[index];
        const [startTime,endTime]=lesson.time.split('-');
        const roomUnavailable=lesson.requestedRoom?.auto&&lesson.campus&&
          !getAvailableRooms(lesson,overlappingBookings({date:lesson.date,startTime,endTime},bookings,null)).length;
        const adjusted=roomUnavailable?null:applyRequestedClassroom(lesson,bookings);
        if(!adjusted){
          return {error:'所选教室在排课时段不可用，请返回调整教室或时间。'};
        }
        replacements[index]=adjusted;
        bookings.push(adjusted);
      }
      if(manual&&!cancelReplan)applyManualChanges(type,original,replacements);
      else applyReplacements(selectedIds,replacements,{persist:smartTimeChange||cancelReplan});
      completed=true;
      if(cancelReplan)saveCompletedReplan(record,replacements,original);
      else window.classChangeOrders.save({...record,status:'已完成',finished:window.classChangeOrders.timestamp(),
        scheduleCompletion:{lessons:replacements.map(changeLessonSnapshot)}});
      for (const dialog of [lessonDialog,batchOperationDialog,batchLocationDialog,batchReplanDialog,batchDialog]) if (dialog.open) dialog.close();
      return {hasOnline:replacements.some(lesson=>lesson.course.endsWith('-线上'))};
    }
    function cleanup(){
      analysisSizeObserver?.disconnect();
      window.removeEventListener('message',receive);
      aiChangeDialog.removeEventListener('close',onClose);
      frame.remove();
    }
    function onClose(){
      if(showCompletion){
        const show=showCompletion;
        showCompletion=null;
        show();
      }else cleanup();
    }
    window.addEventListener('message',receive);
    aiChangeDialog.addEventListener('close',onClose);
    if(manual&&!order.change.batch&&(type==='replan'||type==='time')){
      const proposed=changeGroups.flatMap(({slots},index)=>slots.map(([date,time])=>[date,time,'course-'+(index+1)]));
      const teachers=Object.fromEntries(order.change.groups.map(({teacher},index)=>['course-'+(index+1),teacher]));
      const outcome=validateAndApplyChange({lessons:proposed,teachers,automatic:true});
      order.change.manualOutcome=outcome.error?'conflict':'published';
      if(outcome.error)order.change.manualConflict=outcome.error;
      else{
        showChangeCompletion(outcome.hasOnline,()=>{openFrame();aiChangeDialog.showModal();},cleanup);
        return;
      }
    }
    openFrame();
    aiChangeDialog.showModal();
  }

  function syncBatchLocation() {
    const mode = batchLocationFields.mode.value;
    const inPerson = mode === '线下' || mode === 'OMO';
    batchCampusField.hidden = !inPerson;
    batchLocationFields.campus.disabled = !inPerson;
    if (!inPerson) batchLocationFields.campus.value = '';
    const campus=batchLocationFields.campus.value;
    const available=roomsByCampus.get(campus)||[];
    syncClassroom(batchClassroom,batchLocationFields,campus,available,inPerson);
    submitBatchLocation.disabled = !mode || (inPerson && (!campus||(batchLocationFields.roomAssignmentMode.value!=='auto'&&!batchLocationFields.room.value)));
    batchLocationMessage.textContent = '';
  }

  function applyBatchLocation(event) {
    event.preventDefault();
    const selected=selectedBatchLessons();
    if(!selected.length||submitBatchLocation.disabled)return;
    const mode=batchLocationFields.mode.value;
    const campus=mode==='线上'?'':batchLocationFields.campus.value;
    const auto=Boolean(campus)&&batchLocationFields.roomAssignmentMode.value==='auto';
    const requestedRoom=campus?{auto,room:auto?'':batchLocationFields.room.value,
      ...readMultimediaPreference(batchLocationFields.preferMultimedia,auto)}:null;
    openManualLocation(selected,mode,campus,requestedRoom);
  }

  function openManualLocation(selected,mode,campus,requestedRoom){
    const revised=selected.map(lesson=>({...lesson,course:lesson.course.replace(/-(线上|线下|OMO)$/, `-${mode}`),
      campus,room:'',roomCampus:'',roomAssignmentAt:null,requestedRoom}));
    openChangeAnalysis('location',selected,revised,[],{manual:true});
  }

  function roomDetails(name){
    const floor=name.match(/(\d+)F/u)?.[1]||name.match(/\s(\d)\d{2}/u)?.[1]||(name==='数学2'?'2':'');
    return {name,floor:floor?floor+'层':'其他楼层',building:name===room||name==='数学2'?'教学楼':'主楼',
      type:name.includes('多媒体')||/(101|201|302)$/.test(name)?'多媒体':'普通教室'};
  }

  function syncClassroom(host,fields,campus,available,visible){
    const rooms=(roomsByCampus.get(campus)||[]).map(roomDetails);
    const modes=[...host.querySelectorAll('.hr-room-mode input')];
    const mode=visible?modes.find(option=>option.checked)?.value:'';
    const autoRoom=mode==='auto';
    const manualRoom=mode==='manual';
    host.hidden=!visible;
    const preferences=host.querySelector('[data-room-preferences]');
    preferences.hidden=!autoRoom;
    for(const option of modes)option.disabled=!visible;
    host.querySelector('.hr-classroom-controls').hidden=!manualRoom;
    fields.preferMultimedia.disabled=!autoRoom;
    syncMultimediaPreference(fields.preferMultimedia);
    function options(field,values,placeholder){
      const previous=field.value;
      field.replaceChildren(new Option(placeholder,''),...[...new Set(values)].map(value=>new Option(value,value)));
      if(values.includes(previous))field.value=previous;
    }
    fields.roomBuilding.disabled=fields.roomFloor.disabled=fields.roomType.disabled=fields.room.disabled=!manualRoom;
    options(fields.roomBuilding,rooms.map(room=>room.building),'全部楼栋');
    const inBuilding=rooms.filter(room=>!fields.roomBuilding.value||room.building===fields.roomBuilding.value);
    options(fields.roomFloor,inBuilding.map(room=>room.floor),'全部楼层');
    const onFloor=inBuilding.filter(room=>!fields.roomFloor.value||room.floor===fields.roomFloor.value);
    options(fields.roomType,onFloor.map(room=>room.type),'全部类型');
    const choices=onFloor.filter(room=>available.includes(room.name)&&(!fields.roomType.value||room.type===fields.roomType.value));
    options(fields.room,choices.map(room=>room.name),'请选择教室');
  }


  let classroomEditorNumber=0;
  function mountChangeClassroom(parent,lesson={}){
    const host=singleClassroom.cloneNode(true);
    host.removeAttribute('id');
    host.classList.add('hr-change-classroom');
    parent.append(host);
    const fields={};
    for(const field of host.querySelectorAll('select,input[type="checkbox"]')){
      fields[field.name]=field;
      field.removeAttribute('name');
    }
    const modeName='change-classroom-'+(++classroomEditorNumber);
    const modes=[...host.querySelectorAll('.hr-room-mode input')];
    const defaultMode=lesson.roomAssignmentAt?'auto':lesson.room?'manual':'';
    let autoOnly=false;
    let savedMode='';
    for(const radio of modes){
      radio.name=modeName;
      radio.checked=radio.value===defaultMode;
    }
    setMultimediaPreference(fields.preferMultimedia,lesson.preferMultimedia,lesson.multimediaFloor);
    fields.room.replaceChildren(new Option(lesson.room||'',lesson.room||''));
    let campus;
    function refresh(){
      syncClassroom(host,fields,campus,roomsByCampus.get(campus)||[],Boolean(campus));
      if(autoOnly)modes.find(radio=>radio.value==='manual').disabled=true;
    }
    host.addEventListener('input',refresh);
    return {sync(value){
      if(campus===value)return;
      campus=value;
      refresh();
    },setAutoOnly(only){
      if(autoOnly===only)return;
      if(only)savedMode=modes.find(radio=>radio.checked)?.value||'';
      autoOnly=only;
      for(const radio of modes)radio.checked=radio.value===(only?'auto':savedMode);
      refresh();
    },read(){
      if(!campus)return null;
      const mode=modes.find(radio=>radio.checked)?.value;
      const auto=mode==='auto';
      return {auto,room:mode==='manual'?fields.room.value:'',...readMultimediaPreference(fields.preferMultimedia,auto)};
    }};
  }

  function mountTimeClassrooms(host,selected){
    host.replaceChildren();
    const editors=new Map();
    for(const lesson of selected){
      const campus=lesson.campus||lesson.roomCampus;
      if(!campus||!/(线下|OMO)$/.test(lesson.course))continue;
      const section=document.createElement('section');
      section.className='hr-time-classroom-card';
      if(selected.length>1){
        const title=document.createElement('h3');
        title.textContent=lesson.course+' · '+lesson.date+' '+lesson.time;
        section.append(title);
      }
      host.append(section);
      const editor=mountChangeClassroom(section,lesson);
      editor.sync(campus);
      editors.set(lesson.id,editor);
    }
    host.hidden=!editors.size;
    return editors;
  }

  const roomReady=room=>!room||room.auto||Boolean(room.room);
  function roomConfigurationChanged(lesson,request){
    if(!request)return false;
    return request.auto!==Boolean(lesson.roomAssignmentAt)||(request.auto?
      request.preferMultimedia!==Boolean(lesson.preferMultimedia)||(request.multimediaFloor||'')!==(lesson.multimediaFloor||''):
      request.room!==lesson.room);
  }

  function applyRequestedClassroom(lesson,bookings){
    const request=lesson.requestedRoom;
    if(!request)return lesson;
    const campus=lesson.campus||lesson.roomCampus;
    if(!campus)return lesson;
    if(!request.auto){
      const [startTime,endTime]=lesson.time.split('-');
      const busy=overlappingBookings({date:lesson.date,startTime,endTime},bookings,null);
      if(!getAvailableRooms({campus},busy).includes(request.room))return null;
    }
    return {...lesson,campus,room:request.room,roomCampus:'',roomAssignmentAt:request.auto?Date.now()+roomAssignmentDelay:null,
      preferMultimedia:request.preferMultimedia,multimediaFloor:request.multimediaFloor,requestedRoom:null};
  }

  function syncLessonLocation() {
    const inPerson = ['线下','OMO'].includes(lessonFields.mode.value);
    locationFields.hidden = !inPerson || changeModeField.hidden;
    lessonFields.campus.disabled = locationFields.hidden;
    if(!locationFields.hidden)updateRoomOptions();
  }

  function updateRoomOptions() {
    const values=readLessonEdit();
    syncClassroom(singleClassroom,lessonFields,values.campus,roomsByCampus.get(values.campus)||[],!locationFields.hidden);
  }
  function overlappingBookings({date,startTime,endTime}, bookings = [...lessons, ...otherBookings], excludedLesson=editingLesson) {
    return bookings.filter(booking => {
      const [start,end] = booking.time.split('-');
      return booking !== excludedLesson && !booking.cancelled &&
        booking.date === date && start < endTime && startTime < end;
    });
  }
  function getAvailableRooms(values, bookings = overlappingBookings(values)) {
    const rooms = roomsByCampus.get(values.campus) || [];
    return rooms.filter(name => !bookings.some(booking =>
      !booking.cancelled && booking.room === name && (booking.campus || booking.roomCampus) === values.campus));
  }
  function runRoomAssignment(){
    const now=Date.now();
    let updated=false;
    for(const lesson of lessons){
      if(!lesson.roomAssignmentAt||lesson.roomAssignmentAt>now||lesson.cancelled||lesson===editingLesson)continue;
      const [startTime,endTime]=lesson.time.split('-');
      const values={date:lesson.date,startTime,endTime,campus:lesson.campus};
      const bookings=overlappingBookings(values,[...lessons,...otherBookings],lesson);
      const available=getAvailableRooms(values,bookings).map(roomDetails);
      const rank=room=>Number(Boolean(lesson.preferMultimedia)&&room.type==='多媒体'&&
        (!lesson.multimediaFloor||room.floor.replace('层','F')===lesson.multimediaFloor));
      const room=available.sort((left,right)=>rank(right)-rank(left))[0]?.name;
      if(!room)continue;
      Object.assign(lesson,{room,roomAssignmentAt:null});
      saveRoomState(lesson);
      updated=true;
    }
    if(updated&&window.location.hash===studentHash)renderLessons();
  }
  function clearLessonConflict() {
    conflictPanel.hidden = true;
    conflictMessage.textContent = '';
  }
  function showLessonConflict(message) {
    conflictMessage.textContent = message;
    conflictPanel.hidden = false;
    conflictMessage.focus();
  }
  function readLessonEdit() {
    const {date,mode,campus,room} = lessonFields;
    const [originalStart,originalEnd] = editingLesson.time.split('-');
    const online = mode.value === '线上';
    const original = {date:editingLesson.date,startTime:originalStart,endTime:originalEnd};
    const autoRoom=!online&&lessonFields.roomAssignmentMode.value==='auto';
    const location = {mode:mode.value,campus:online?'':campus.value.trim(),room:online||autoRoom?'':room.value.trim(),autoRoom,
      ...readMultimediaPreference(lessonFields.preferMultimedia,autoRoom)};
    if (!initialLessonValues || lessonFields.changeType.value === 'location') return {...original,...location};
    if (lessonFields.changeType.value !== 'time') return {...initialLessonValues};
    return {...initialLessonValues,date:date.value,...readPeriodPicker(byId('hrSingleTimePeriod'))};
  }

  function syncDuration() {
    const {startTime,endTime} = readLessonEdit();
    const adjusted = startTime && endTime ? durationOf(startTime,endTime) : 0;
    const remaining = durationOf(...editingLesson.time.split('-')) - adjusted;
    byId('hrLessonDuration').value = adjusted > 0 ? Number((adjusted / 60).toFixed(2)) + ' 课时' : '—';
    byId('hrRefundField').hidden = !(adjusted > 0 && remaining > 0);
    byId('hrRefundDuration').textContent = remaining > 0 ? hoursText(remaining) : '';
  }

  const usesAiTimeAdjustment = () => lessonFields.changeType.value === 'time' && lessonFields.adjustmentMode.value === 'ai';
  function syncChangeType() {
    const type = lessonFields.changeType.value;
    changeModeField.hidden = type !== 'location';
    adjustmentMode.hidden = type !== 'time';
    changeTimeFields.hidden = changeTimeFields.disabled = type !== 'time' || usesAiTimeAdjustment();
    const intelligent=usesAiTimeAdjustment();
    replanFields.hidden=replanFields.disabled=!intelligent;
    byId('hrSingleTimeRooms').hidden=intelligent||!singleTimeRooms.size;
    const campus=type==='time'?timeClassroomCampus(editingLesson):'';
    singleTimePreferences.sync(intelligent&&Boolean(campus));
    if (!changeTimeFields.hidden) syncDuration();
    syncLessonLocation();
  }
  function refreshLessonReasons(values = readLessonEdit()) {
    const type = lessonFields.changeType.value;
    const manualTime = type === 'time' && !usesAiTimeAdjustment();
    const editExisting = manualTime || type === 'location';
    const requestedRoom=singleTimeRooms.get(editingLesson.id)?.read();
    const changed = editExisting && initialLessonValues !== null &&
      (Object.keys(values).some(key => values[key] !== initialLessonValues[key])||
        (manualTime&&roomConfigurationChanged(editingLesson,requestedRoom)));
    for(const [reasonType,group] of Object.entries(changeReasonGroups)){
      group.hidden=group.disabled=reasonType!==type;
    }
    const {reasons,incomplete}=syncChangeReasons(type,lessonEditForm);
    submitLessonEdit.textContent=changeSubmitLabels[type];
    const invalidManualTime = manualTime && (!changed || !values.date || !values.startTime ||
      !values.endTime || durationOf(values.startTime,values.endTime) <= 0);
    submitLessonEdit.disabled = (type === 'replan' && !readSingleTarget()) || invalidManualTime || (type === 'location' && !changed) ||
      incomplete || (manualTime&&!roomReady(requestedRoom)) ||
      (usesAiTimeAdjustment() && !lessonFields.replanRequirement.value.trim());
    return reasons;
  }
  function openLessonEdit(lesson, type, title) {
    editingLesson = lesson;
    lessonEditForm.reset();
    lessonFields.changeType.value = type;
    holdLessonNotice.hidden=type!=='hold';
    byId('hrLessonDialogTitle').textContent = title;
    lessonChangeStatus.hidden = true;
    initialLessonValues = null;
    changeTimeFields.hidden = false;
    const mode = lesson.course.match(/-(线上|线下|OMO)$/)?.[1] || '线上';
    originalLesson.innerHTML=window.lessonChangeCard.renderSingle(lesson);
    if(type==='teacher')mountSpecifiedCourses(changeReasonGroups.teacher,[lesson]);
    lessonFields.date.value=lesson.date;
    byId('hrSingleTimePeriod').innerHTML=type==='time'?lessonTimePicker(lesson):'';
    singleTimeRooms=mountTimeClassrooms(byId('hrSingleTimeRooms'),type==='time'?[lesson]:[]);
    singleReplanTarget.hidden=type!=='replan';
    singleReplanTarget.replaceChildren();
    readSingleTarget=singleReplanTarget.hidden?()=>null:mountReplanTarget(singleReplanTarget,[lesson],refreshLessonReasons);
    lessonFields.mode.value = mode;
    lessonFields.campus.value = lesson.campus || lesson.roomCampus || '';
    lessonFields.roomAssignmentMode.value=lesson.roomAssignmentAt?'auto':lesson.room?'manual':'';
    setMultimediaPreference(lessonFields.preferMultimedia,lesson.preferMultimedia,lesson.multimediaFloor);
    roomCampus=lessonFields.campus.value;
    const currentRoom=lesson.room||'';
    lessonFields.room.replaceChildren(new Option(currentRoom,currentRoom));
    updateRoomOptions();
    initialLessonValues = readLessonEdit();
    syncChangeType();
    clearLessonConflict();
    refreshLessonReasons();
    lessonDialog.showModal();
  }

  let lessonChangeTrigger;
  lessonRows.addEventListener('click', event => {
    const button = event.target.closest('[data-edit-lesson]');
    if (button) lessonChangeTrigger = button;
  });
  batchButton.addEventListener('click',()=>{lessonChangeTrigger=batchButton;});
  lessonChangeMenu.addEventListener('toggle', event => {
    if (event.newState !== 'open' || !lessonChangeTrigger) return;
    const anchor = lessonChangeTrigger.getBoundingClientRect();
    const {width, height} = lessonChangeMenu.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.left + (anchor.width - width) / 2, window.innerWidth - width - 8));
    const opensAbove = anchor.bottom + height + 16 > window.innerHeight && anchor.top >= height + 8;
    lessonChangeMenu.style.left = left + 'px';
    const preferredTop = opensAbove ? anchor.top - height - 8 : anchor.bottom + 8;
    lessonChangeMenu.style.top = Math.max(8, Math.min(preferredTop, window.innerHeight - height - 8)) + 'px';
  });
  const dismissLessonChangeMenu = () => lessonChangeMenu.hidePopover();
  window.addEventListener('scroll', event => {
    if (!event.target.closest?.('.hr-lesson-change-menu')) dismissLessonChangeMenu();
  }, {capture:true, passive:true});
  window.addEventListener('resize', dismissLessonChangeMenu);
  lessonChangeMenu.addEventListener('click', event => {
    const choice = event.target.closest('[data-lesson-change-type]');
    if (!choice || !lessonChangeTrigger) return;
    const type=choice.dataset.lessonChangeType;
    const label=choice.querySelector('strong').textContent;
    dismissLessonChangeMenu();
    if(lessonChangeTrigger===batchButton){
      openBatchDialog(type,label);
      return;
    }
    const id = Number(lessonChangeTrigger.dataset.editLesson);
    const lesson = lessons.find(item => item.id === id && !item.cancelled);
    if (lesson) openLessonEdit(lesson,type,label);
  });
  lessonDialog.querySelectorAll('[data-close-lesson-edit]').forEach(button => {
    button.addEventListener('click', () => lessonDialog.close());
  });
  lessonDialog.addEventListener('close', () => {
    const button = lessonRows.querySelector(`[data-edit-lesson="${editingLesson?.id}"]`);
    editingLesson = null;
    initialLessonValues = null;
    if (!byId('hrDetailPage').hidden) button?.focus();
  });
  lessonEditForm.addEventListener('input', event => {
    const target = event.target;
    if (target === lessonFields.campus) {
      const campus = target.value.trim();
      if (campus !== roomCampus) {
        roomCampus = campus;
        for(const key of ['roomBuilding','roomFloor','roomType','room'])lessonFields[key].value='';
        if(campus===initialLessonValues?.campus&&initialLessonValues.room){
          lessonFields.room.replaceChildren(new Option(initialLessonValues.room,initialLessonValues.room));
        }
      }
    }
    updatePeriodPicker(target);
    if (target.name !== 'changeReason') {
      syncChangeType();
      clearLessonConflict();
    }
    refreshLessonReasons();
  });

  function startManualTimeChange(changes,reasons) {
    const revised=[];
    for(const {lesson,date,startTime,endTime,requestedRoom} of changes){
      if(!date||!startTime||!endTime||endTime<=startTime)return '请选择有效的时段，课节须在当天结束。';
      const duration=durationOf(startTime,endTime);
      const originalMinutes=durationOf(...lesson.time.split('-'));
      if(duration>originalMinutes)return `${lesson.date} ${lesson.time} 的调整后时长不能超过原课的 ${hoursText(originalMinutes)}。`;
      revised.push({...lesson,date,time:`${startTime}-${endTime}`,requestedRoom,changeReasons:reasons});
    }
    openChangeAnalysis('time',changes.map(({lesson})=>lesson),revised,reasons,{manual:true});
    return '';
  }

  function applyManualChanges(type,original,replacements){
    for(const replacement of replacements){
      const lesson=original.find(item=>item.id===replacement.id);
      const refund=type==='time'?totalLessonMinutes([lesson])-totalLessonMinutes([replacement]):0;
      if(refund>0){
        const key=lesson.orderNo||lesson.classNo;
        refundedMinutesByOrder.set(key,(refundedMinutesByOrder.get(key)||0)+refund);
      }
      Object.assign(lesson,replacement);
      saveRoomState(lesson,{force:type==='time'});
    }
    renderLessons();
  }

  lessonEditForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!editingLesson) return;
    const values = readLessonEdit();
    const reasons = refreshLessonReasons(values);
    if (submitLessonEdit.disabled) return;
    const type = lessonFields.changeType.value;
    clearLessonConflict();
    if (['cancel','hold'].includes(type)) {
      cancelLessons([editingLesson],reasons,type!=='cancel');
      renderLessons();
      lessonDialog.close();
      return;
    }
    if (type === 'replan' || usesAiTimeAdjustment()) {
      const requirement=lessonFields.replanRequirement.value.trim();
      if(type==='replan'){
        const target=readSingleTarget();
        const error=replanUsingTarget([editingLesson],target,reasons);
        if(error)showLessonConflict(error);
      }else openChangeAnalysis('duration-replan',[editingLesson],[{...editingLesson,requestedRoom:timeClassroomCampus(editingLesson)?singleTimePreferences.read():null}],reasons,
        {requirement});
      return;
    }
    if (type === 'time') {
      const error = startManualTimeChange([{lesson:editingLesson,...values,requestedRoom:singleTimeRooms.get(editingLesson.id)?.read()}],reasons);
      if (error) { showLessonConflict(error); return; }
      return;
    }
    if (type === 'teacher') {
      const {specifiedTeachers,requirement}=syncChangeReasons(type,lessonEditForm);
      openChangeAnalysis(type,[editingLesson],applySpecifiedTeachers([editingLesson],specifiedTeachers),reasons,{requirement});
      return;
    }
    const {mode,campus,room,autoRoom,preferMultimedia,multimediaFloor}=values;
    if(mode!=='线上'&&!roomsByCampus.has(campus)){
      showLessonConflict('请选择有效的授课校区。');
      lessonFields.campus.focus();
      return;
    }
    openManualLocation([editingLesson],mode,campus,campus?{auto:autoRoom,room,preferMultimedia,multimediaFloor}:null);
  });

  filters.addEventListener('submit', event => {
    event.preventDefault();
    appliedFilters = new FormData(filters);
    renderStudents();
  });
  filters.addEventListener('reset', event => {
    event.preventDefault();
    for (const control of filters.elements) {
      if (control.matches('input, select')) control.value = '';
    }
    appliedFilters = new FormData(filters);
    renderStudents();
  });
  setupTabs('data-scope',value => { scope=value; renderStudents(); });
  setupTabs('data-student-status',value => { studentStatus=value; renderStudents(); });
  setupTabs('data-lesson-type',value => { lessonType=value; renderLessons(); });
  document.querySelector('.hr-role-switch').addEventListener('click', event => {
    const button = event.currentTarget;
    button.setAttribute('aria-checked',String(button.getAttribute('aria-checked') !== 'true'));
  });
  byId('hrRefresh').addEventListener('click', () => window.location.reload());
  byId('hrTabsLeft').addEventListener('click', () => lessonTabs.scrollBy({left:-380,behavior:'smooth'}));
  byId('hrTabsRight').addEventListener('click', () => lessonTabs.scrollBy({left:380,behavior:'smooth'}));
  batchConfirm.addEventListener('click',()=>{
    const selected=selectedBatchLessons().sort(latestLessonFirst);
    if(!selected.length)return;
    if(batchChangeType==='location'){
      batchLocationForm.reset();
      setMultimediaPreference(batchLocationFields.preferMultimedia);
      byId('hrBatchLocationLessons').innerHTML=window.lessonChangeCard.renderBatch(selected);
      const inPerson=selected.find(lesson=>/-(线下|OMO)$/.test(lesson.course));
      batchLocationFields.mode.value=inPerson?(inPerson.course.match(/-(线上|线下|OMO)$/)?.[1]||'线下'):'线上';
      if(inPerson){
        batchLocationFields.campus.value=inPerson.campus||inPerson.roomCampus||'';
        batchLocationFields.roomAssignmentMode.value=inPerson.roomAssignmentAt?'auto':inPerson.room?'manual':'manual';
      }
      syncBatchLocation();
      batchLocationDialog.showModal();
      return;
    }
    if(batchChangeType==='replan'){openBatchReplan(selected);return;}
    openBatchOperation(batchChangeType==='time'?'choose-time':batchChangeType);
  });
  function openBatchTimeScheduling(manual){
    const selected=selectedBatchLessons().sort(latestLessonFirst);
    if(!selected.length||aiChangeDialog.open)return;
    const intake={start:selected.at(-1).date,end:'',endMode:'FINISH_ALL',batchTime:true};
    openChangeAnalysis(manual?'time':'duration-replan',selected,selected,[],{intake,manual});
  }
  batchManualTime.addEventListener('click',()=>openBatchTimeScheduling(true));
  batchSmartTime.addEventListener('click',()=>openBatchTimeScheduling(false));
  batchOperationForm.addEventListener('input',syncBatchOperation);
  batchOperationForm.addEventListener('submit', submitBatchChange);
  batchOperationDialog.querySelectorAll('[data-close-batch-operation]').forEach(button => {
    button.addEventListener('click', () => batchOperationDialog.close());
  });
  for(const campus of roomsByCampus.keys()){
    lessonFields.campus.add(new Option(campus,campus));
    batchLocationFields.campus.add(new Option(campus,campus));
  }
  batchLocationForm.addEventListener('change',syncBatchLocation);
  batchLocationForm.addEventListener('submit', applyBatchLocation);
  batchLocationDialog.querySelectorAll('[data-close-batch-location]').forEach(button => {
    button.addEventListener('click', () => batchLocationDialog.close());
  });
  batchCourses.addEventListener('click', event => {
    const button = event.target.closest('button[data-batch-course]');
    if (!button) return;
    const course = button.dataset.batchCourse;
    for (const tab of batchCourses.querySelectorAll('button')) {
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    for (const row of batchRows.querySelectorAll('tr[data-batch-course]')) {
      row.hidden = Boolean(course) && row.dataset.batchCourse !== course;
    }
    updateSelection();
  });
  batchDialog.querySelectorAll('[data-close-batch]').forEach(button => {
    button.addEventListener('click', () => batchDialog.close());
  });
  selectAll.addEventListener('change', () => {
    batchRows.querySelectorAll('tr:not([hidden]) input').forEach(input => { input.checked = selectAll.checked; });
    updateSelection();
  });
  batchRows.addEventListener('change', updateSelection);
  window.addEventListener('hashchange', showPage);
  window.addEventListener('storage', () => {
    const ids=readCancelledIds();
    for(const lesson of lessons){
      if(ids.has(lesson.id)||window.studentSlotLocks.forLesson(student.customerNo,lesson.id))lesson.cancelled=true;
    }
    if(heldSlotsDialog.open)renderHeldSlotList();
    if (window.location.hash === studentHash) renderLessons();
  });
  byId('hrViewHeldSlots').addEventListener('click',()=>{
    renderHeldSlotList();
    setHeldMessage(heldListMessage);
    heldSlotsDialog.showModal();
  });
  heldSlotsDialog.querySelectorAll('[data-close-held-slots]').forEach(button=>{
    button.addEventListener('click',()=>heldSlotsDialog.close());
  });
  startHeldSlotOrder.addEventListener('click',()=>openHeldOrderDialog());
  selectAllHeld.addEventListener('change',()=>{
    for(const input of heldRows.querySelectorAll('.hr-held-select:not(:disabled)'))input.checked=selectAllHeld.checked;
    syncHeldGroupSelection();
  });
  heldRows.addEventListener('change',event=>{
    if(event.target.matches('.hr-held-select'))syncHeldGroupSelection();
  });
  heldRows.addEventListener('click',event=>{
    const button=event.target.closest('[data-held-start]');
    if(!button||button.disabled)return;
    openHeldOrderDialog(Number(button.dataset.heldStart));
  });
  heldOrderDialog.querySelectorAll('[data-close-held-order]').forEach(button=>{
    button.addEventListener('click',()=>heldOrderDialog.close());
  });
  heldOrderTarget.addEventListener('input',()=>{
    setHeldMessage(heldOrderMessage);
    syncHeldOrder();
  });
  heldOrderTarget.addEventListener('change',syncHeldOrder);
  heldOrderForm.addEventListener('submit',event=>{
    event.preventDefault();
    syncHeldOrder();
    if(confirmHeldOrder.disabled)return;
    const chosenIds=new Set([...heldOrderTarget.querySelectorAll('.held-slot-chip[data-state="selected"]')].map(chip=>chip.dataset.heldSlot));
    const target=readHeldOrderTarget();
    if(!target)return;
    const currentLocks=new Map(window.studentSlotLocks.listFor(student.customerNo).map(lock=>[lock.id,lock]));
    const now=Date.now();
    const slots=pendingHeldLocks.filter(lock=>{
      if(!chosenIds.has(lock.id))return false;
      const current=currentLocks.get(lock.id);
      return current&&!current.used&&current.expiresAt>now&&current.date===lock.date&&current.time===lock.time;
    });
    if(slots.length!==chosenIds.size){
      setHeldMessage(heldOrderMessage,'所选保留时段已失效，请重新选择。');
      return;
    }
    const error=window.openHomeroomOrderFromHeldSlots(slots,target,student);
    if(error){setHeldMessage(heldOrderMessage,error);return;}
    heldOrderDialog.close();
  });
  window.setInterval(runRoomAssignment,5000);
  window.setInterval(()=>{
    if(heldSlotsDialog.open)updateHeldCountdowns();
  },1000);
  renderStudents();
  renderLessons();
  showPage();
})();
