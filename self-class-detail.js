(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const show = value => esc(value === '' || value == null ? '--' : value);
  const changeTypes = ['取消课节','非换老师','换老师'];
  const nonTeacherChangeTypes = ['变更授课模式','变更上课时间','变更校区','变更教室','变更时长'];
  const reasonGroups = [
    ['老师原因',['病假','休假','公司活动','课程冲突','原老师时间不合适','授课风格与学生不符','课程内容讲完']],
    ['学生原因',['私事','病假','学校活动','与学校上课时间冲突','忘记上课','客诉','调整上课频次']],
    ['内部原因',['教务','顾问','班主任','升学规划师','系统']],
    ['取消原因',['取消后排其他课程订单','学生生病/休学长期无法上课','客诉退费','科目需求完结','不可抗力客观原因','课时规划变动内部原因','客户原因']]
  ];
  const sampleCourse = {subject:'会计',system:'英联邦学科',item:'ALEVEL',board:'EDX',grade:'AS',mode:'线下',campus:'cs国贸中心',hours:10,currentGrade:0,expectedGrade:0,currentTeacher:'李春玲'};
  const sampleSubmission = {student:'帮答测试008',start:'2026-11-30',end:'2026-11-30',requirement:'测试数据',time:'模糊排课',courses:[sampleCourse],
    extra:{progress:'测试数据',examDate:'2026-11-06 13:20:02',teacherStyles:['风趣幽默'],teacherGender:'男老师'}};
  const sampleLessons = Array.from({length:5},(_,index)=>({
    date:index===0?'2026-11-30':'2026-12-0'+index, time:'08:20-10:20', course:'ALEVEL-会计-EDX-线下',
    teacher:'李春玲', teacherId:'VA100859', teacherLevel:'明星', mode:'线下',
    location:index===3?'cs国贸1楼1F-02（白2座）':'cs国贸1楼1F-13（多7座）', confirmed:index<2
  }));
  const summary = new Intl.DateTimeFormat('zh-CN',{weekday:'long',timeZone:'Asia/Shanghai'});
  let current;

  function classData(row) {
    const sample = row.id==='sample-0';
    const classOrders = allOrders.filter(item=>!item.change&&(item.classNumber===row.number||item.className===row.name||item.course===row.name+'-新增'));
    const order = classOrders.find(item=>item.attribute==='新增排课单'&&item.submission)||classOrders[0];
    const scheduledOrder=classOrders.find(item=>item.scheduleCompletion?.lessons?.length);
    const submission = order?.submission || row.submission || (sample ? sampleSubmission : {});
    const courses = submission.courses?.length?submission.courses:(submission.packages||[]).flatMap(pack=>pack.courses||[]);
    const sourceLessons = scheduledOrder?.scheduleCompletion.lessons || (sample ? sampleLessons : []);
    const lessons = sourceLessons.map(lesson=>{
      const [start,end] = (lesson.time||lesson.slot||'').split(/\s*[-~～至—–]\s*/);
      const format = time => time?.length===5 ? time+':00' : time||'--';
      return {...lesson,start:format(start),end:format(end),confirmed:lesson.confirmed??['已确认','已完成'].includes(lesson.status)};
    });
    const level = order?.packageLevel || submission.packages?.[0]?.packageLevel || row.level || (sample ? '明星' : '');
    return {row,order,submission,courses,lessons,level,scheduledOrder};
  }

  function table(title, heads, rows, empty='暂无数据') {
    return '<div class="sales-class-table-wrap"><table aria-label="'+title+'"><thead><tr>'+heads.map(head=>'<th scope="col">'+head+'</th>').join('')+
      '</tr></thead><tbody>'+(rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')||
      '<tr><td class="sales-class-empty" colspan="'+heads.length+'">'+empty+'</td></tr>')+'</tbody></table></div>';
  }

  function teacher(lesson, full=false) {
    const name = lesson.teacher?.name || lesson.teacher;
    if(!name)return '--';
    const isStar = lesson.teacherLevel==='明星';
    return '<span class="'+(isStar?'sales-class-star-teacher':'')+'">'+(isStar?'<span class="sales-class-medal" aria-label="明星老师">◆</span>':'')+
      show(full&&lesson.teacherId?name+'('+lesson.teacherId+')':name)+'</span>';
  }

  const weekday = date => {
    const value = new Date(date+'T12:00:00+08:00');
    return Number.isNaN(value.getTime())?'--':summary.format(value);
  };
  const timeRange = lesson => lesson.start+'-'+lesson.end;
  const lessonHours = lesson => {
    const minutes = time => time.split(':').slice(0,2).reduce((hours,minutes)=>Number(hours)*60+Number(minutes));
    return Number(lesson.hours||lesson.durationHours)||(minutes(lesson.end)-minutes(lesson.start))/60;
  };
  const section = (title,body,tools='') => '<section class="sales-class-card"><header><h2>'+title+'</h2>'+tools+'</header>'+body+'</section>';

  function courseTable({courses,row}) {
    return table('包含课程',['科目','考试局','年级','授课模式','授课老师','校区','课时'],courses.map(course=>
      [course.subject||course.name,course.board,course.grade,course.mode,course.currentTeacher||course.teacher||row.teacher,course.campus,course.hours].map(show)));
  }

  function requirementDetails({submission,order}) {
    if(!Object.keys(submission).length)return '<p class="sales-class-content">暂无关联排课单</p>';
    if(submission.selfClass||order?.type==='自组班排课单'){
      return window.orderAnalysisSummary.selfClassDetailGroups({submission,supplements:order?.supplements,descriptionList:true})
        .map(({title,fields})=>`<section class="sales-class-detail-group"><h3>${title}</h3><dl class="sales-class-requirements">${fields.map(([label,value,options])=>options?.history
          ?`<div class="sales-class-history">${value}</div>`:`<div><dt>${esc(label)}</dt><dd>${show(value)}</dd></div>`).join('')}</dl></section>`).join('');
    }
    const groups = window.orderAnalysisSummary.fieldGroups({submission,supplements:order?.supplements});
    const fields = new Map(groups.flatMap(group=>group.fields).map(([label,value])=>[label,value]));
    const line = (label,value) => '<div><dt>'+esc(label)+'</dt><dd>'+show(value)+'</dd></div>';
    const remarks = window.orderAnalysisSummary.historyMarkup('要求备注',{
      text:submission.originalTimeRequirement??(submission.requirement||window.orderAnalysisSummary.preciseDescription(submission.preciseTime)),
      attachments:submission.requirementAttachments,supplements:order?.supplements
    });
    const dateRange = [fields.get('开课日期'),fields.get('结课日期')].filter(Boolean).join(' ～ ');
    const extra=submission.extra||{};
    const additional = [['排课类型',fields.get('排课类型')],['其他排课要求',extra.otherRequirement],['学习目的',fields.get('学习目的')]]
      .filter(([,value])=>value).map(([label,value])=>line(label,value)).join('');
    return '<dl class="sales-class-content sales-class-requirements">'+line('要求时间',submission.time)+
      '<div class="sales-class-history">'+remarks+'</div>'+line('课程时间',dateRange)+
      line('课程备注',extra.courseNote)+line('凭证',(extra.vouchers||[]).map(file=>file?.name||file).join('、')||submission.credential)+additional+'</dl>';
  }

  function selfClassRoster({row,order,submission}){
    if(row.roster)return row.roster;
    const students=submission.selfClass?.students||[submission.student].filter(Boolean);
    return students.map(student=>{
      const name=student?.name||student;
      const info=submission.studentInfo?.name===name?submission.studentInfo:{};
      return {name,status:'进班',advisor:order?.courseAdvisor||order?.applicant,homeroom:row.homeroom||order?.classOwner,
        classin:info.classin,school:info.school,grade:info.grade,joinedAt:order?.created};
    });
  }

  function selfClassTable(title,headings,rows,settings=true){
    const columns=title==='学生列表'?headings.slice(0,-1):headings;
    const menu=settings?`<details class="sales-class-columns"><summary aria-label="设置${title}列">☷</summary><div>
      ${columns.map((label,index)=>`<label><input type="checkbox" data-class-column="${index}" checked>${label}</label>`).join('')}</div></details>`:'';
    return `<div class="sales-class-content sales-class-schedule">${table(title,headings,rows)}${menu}</div>`;
  }

  function selfClassMarkup(data){
    const {row,submission,order,courses,lessons,level}=data;
    const info={...submission.selfClass,...row.classInfo};
    const extra=submission.extra||{};
    const field=(label,value)=>`<div><dt>${label}</dt><dd>${show(value)}</dd></div>`;
    const link=(text,action)=>`<button class="sales-class-link" type="button" ${action}>${text}</button>`;
    const basics=[
      ['自组班编号',row.number],['自组班名称',row.name],
      ['报名日期',info.registrationFrom&&info.registrationTo?`${info.registrationFrom} - ${info.registrationTo}`:''],
      ['开课日期',submission.start],['结课日期',submission.end],['最大承载人数',info.capacity],['开班最低人数',info.minimum],
      ['班级状态',row.status],['报名状态',row.registration],['班级介绍',info.introduction],['组班学员要求',info.studentRequirement],
      ['教学目标',info.learningGoal],['班课班主任',row.homeroom||order?.classOwner||info.classOwner]
    ];
    const closed=row.status==='已关闭';
    const left=`<dl class="sales-class-content sales-class-meta">${basics.map(([label,value])=>field(label,value)).join('')}
      <div><dt>自组班集结号</dt><dd>${row.rallyCode?show(row.rallyCode):'<span class="sales-self-class-rally">不展示</span>'}</dd></div></dl>`;
    const courseMeta=[['归属事业部',info.division],['课程体系',info.system],['课程项',info.item],['班型',row.classType||info.classType],['班课价格',row.price]];
    const courseRows=courses.map(course=>
      [course.subject||course.name,course.board,course.grade,course.mode,course.currentTeacher||course.teacher||row.teacher,course.campus,course.hours].map(show));
    const courseHeadings=['科目','考试局','年级','授课模式','授课老师','校区','课时'];
    const levelBadge=['明星','金牌'].includes(level)?` <span class="sales-class-level" data-level="${level}"><span aria-hidden="true">◆</span>${level}</span>`:'';
    const schedule=selfClassTable('排课信息',['课次','上课日期','星期','上课时间','授课老师','上课形式','状态'],
      lessons.map((lesson,index)=>[index+1,show(lesson.date),show(weekday(lesson.date)),show(timeRange(lesson)),teacher(lesson),show(lesson.mode),lesson.confirmed?'已确认':'未确认']));
    const roster=selfClassRoster(data).map((student,index)=>{
      const fields=[student.name,student.status,student.advisor,student.homeroom,student.classin,student.school,student.grade,student.joinedAt,student.courseOrder].map(show);
      const actions=[
        ...(!closed&&student.status==='进班'?[link('申请退班',`data-class-student-action="leave" data-index="${index}"`)]:[]),
        link('查看进班单',`data-class-student-action="record" data-index="${index}"`),
        link('查看课消',`data-class-student-action="usage" data-index="${index}"`)
      ];
      return [...fields,`<div class="sales-self-class-student-actions">${actions.join('')}</div>`];
    });
    const analysis=window.orderAnalysisSummary;
    const method=submission.preciseTime?'精准排课':submission.time;
    const description=submission.originalTimeRequirement??(submission.requirement||analysis.preciseDescription(submission.preciseTime)||info.description);
    const remarks=analysis.historyMarkup('排课时间要求',{
      text:[method,description].filter(Boolean).join('\n'),attachments:submission.requirementAttachments??info.uploaded,
      supplements:order?.supplements,descriptionList:true,showImages:true
    });
    const dates=submission.start&&submission.end?`${submission.start} ~ ${submission.end}`:submission.start||submission.end;
    const requirements=`<dl class="sales-class-content sales-class-requirements">
      <div class="sales-class-history">${remarks}</div>
      ${field('课时时间',dates)}${field('课程备注',extra.courseNote??info.notes)}
      ${field('凭证',(extra.vouchers||[]).map(file=>file?.name||file).join('、')||submission.credential)}</dl>`;
    return `<div class="sales-class-layout sales-self-class-layout">${section('班级信息',left,closed?'':link('编辑','data-class-edit'))}<div class="sales-class-main">
      ${section('课程信息'+levelBadge,`<dl class="sales-self-class-course-meta">${courseMeta.map(([label,value])=>field(label,value)).join('')}</dl>
        <div class="sales-class-includes">包含课程 <small>班级所需课时 ${show(row.hours)} 课时</small></div>
        ${selfClassTable('包含课程',courseHeadings,courseRows)}`)}
      ${section('排课信息',schedule,`<div class="sales-class-actions"><button class="btn primary" type="button" data-class-plan>课程规划</button>${link('查看变更历史 ›','data-class-history')}</div>`)}
      ${section('学生列表',selfClassTable('学生列表',['学生姓名','进班状态','课程顾问','专属班主任','classin','在读学校','在读年级','加入时间','订单','操作'],roster),closed?'':link('⊕ 加入我的学生','data-class-add-student'))}
      ${section('排课单详情',requirements)}</div></div>`;
  }

  function detailMarkup(data) {
    const {row,submission,lessons,level,courses}=data;
    const extras=submission.extra||{};
    const info=[
      ['班级编号',row.number],['班级名称',row.name],['学生姓名',submission.selfClass?.students?.join('、')||submission.student],
      ['目前校内进度/需要听的知识点',extras.progress],['预计/报名考试时间',extras.examDate],['课程备注',extras.courseNote],
      ['目前分数',courses[0]?.currentGrade],['期望分数',courses[0]?.expectedGrade],['上课诉求',extras.studyPurposes?.join('、')],
      ['家庭与学习关系',extras.familyRelation],['偏好上课风格',extras.teacherStyles?.join('、')],['性别偏好',extras.teacherGender],
      ['学生学情介绍',extras.studentProfile],['附件',submission.requirementAttachments?.map(file=>file.name||file).join('、')],['班课班主任',row.homeroom||(row.id==='sample-0'?'李春玲':'')]
    ];
    const levelBadge=['明星','金牌'].includes(level)?' <span class="sales-class-level" data-level="'+level+'"><span aria-hidden="true">◆</span>'+level+'</span>':'';
    const scheduleHeadings=['课节数','课程名称','星期','上课开始日期','上课结束日期','授课老师','上课地点'];
    const columnMenu='<details class="sales-class-columns"><summary aria-label="设置排课列表列" title="设置排课列表列">☷</summary><div>'+
      scheduleHeadings.map((label,index)=>'<label><input type="checkbox" data-class-column="'+index+'" checked>'+label+'</label>').join('')+'</div></details>';
    const schedule = table('排课信息',scheduleHeadings,lessons.map((lesson,index)=>[
      index+1,show(lesson.course),show(weekday(lesson.date)),show(lesson.date+' '+lesson.start),
      show((lesson.endDate||lesson.date)+' '+lesson.end),teacher(lesson),show(lesson.location||lesson.campus)
    ]),'暂无排课记录');
    const tools='<div class="sales-class-actions"><button class="btn primary" type="button" data-class-plan>课程规划</button>'+
      '<details class="sales-class-export"><summary class="btn primary">课表导出 <span aria-hidden="true">⌄</span></summary><div><button type="button" data-class-export="all">全部课节</button><button type="button" data-class-export="pending">未确认课节</button></div></details>'+
      '<button class="sales-class-link" type="button" data-class-history>查看变更历史 ›</button></div>';
    return '<div class="sales-class-layout">'+section('班级信息','<dl class="sales-class-content sales-class-meta">'+
      info.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+show(value)+'</dd></div>').join('')+'</dl>')+
      '<div class="sales-class-main">'+section('课程信息'+levelBadge,'<div class="sales-class-content"><div class="sales-class-includes">包含课程 <small>班级所需课时 '+show(row.hours)+' 课时</small></div>'+courseTable(data)+'</div>')+
      section('排课信息','<div class="sales-class-content sales-class-schedule">'+schedule+columnMenu+'</div>',tools)+section('排课单详情',requirementDetails(data))+'</div></div>';
  }

  const drawer=document.createElement('dialog');
  drawer.className='sales-class-drawer';
  drawer.setAttribute('aria-labelledby','salesClassTitle');
  const change=document.createElement('dialog');
  change.className='sales-class-change';
  change.setAttribute('aria-labelledby','salesClassChangeTitle');
  const secondary=document.createElement('dialog');
  secondary.className='sales-class-secondary';
  secondary.setAttribute('aria-labelledby','salesClassSecondaryTitle');
  document.body.append(drawer,change,secondary);

  function dialogHeader(id,title) {
    return '<header><h2 id="'+id+'">'+esc(title)+'</h2><button type="button" data-class-close aria-label="关闭'+esc(title)+'">×</button></header>';
  }

  function renderDrawer() {
    const {row}=current;
    const selfClass=row.type==='自组班';
    const title = row.type+(row.type.endsWith('班')?'详情':'班级详情');
    const canEdit=row.status!=='已关闭';
    const changeButton=`<button type="button" class="btn primary" data-class-change ${selfClass&&!canEdit?'disabled':''}>排课变更</button>`;
    const tools=selfClass
      ?`<div class="sales-self-class-header-actions"><button type="button" class="btn sales-self-class-close" data-class-close-group ${canEdit?'':'disabled'}>关闭班级</button><button type="button" class="btn primary" data-class-apply ${canEdit?'':'disabled'}>申请排课单</button>${changeButton}</div>`
      :changeButton;
    drawer.classList.toggle('is-self-class',selfClass);
    drawer.innerHTML='<header><button type="button" class="btn primary" data-class-close aria-label="关闭班级详情">×</button>'+
      '<h2 id="salesClassTitle">'+esc(title)+'</h2>'+tools+'</header>'+
      '<div class="sales-class-drawer-body">'+(selfClass?selfClassMarkup(current):detailMarkup(current))+'</div>';
    if(selfClass)window.selfClassRequirementImages.render(drawer);
  }

  function open(row) {
    current=classData(row);
    renderDrawer();
    drawer.showModal();
  }

  function checks(name, values, prefix='') {
    return '<div class="sales-change-choices">'+values.map(value=>'<label><input type="checkbox" name="'+name+
      '" value="'+esc(prefix+value)+'">'+esc(value)+'</label>').join('')+'</div>';
  }

  function notice(message, control) {
    const feedback=change.querySelector('[role="alert"]');
    feedback.textContent=message;
    control?.focus();
  }

  function openChange() {
    courseEdits.clear();
    const rows=current.lessons.map((lesson,index)=>[
      '<input type="checkbox" name="lesson" value="'+index+'" aria-label="选择第 '+(index+1)+' 节课" '+(lesson.confirmed?'disabled':'')+'>',
      index+1,show(lesson.date),show(weekday(lesson.date)),show(timeRange(lesson)),teacher(lesson,true),show(lesson.mode),lesson.confirmed?'已确认':'未确认'
    ]);
    change.innerHTML='<form class="sales-change-panel">'+dialogHeader('salesClassChangeTitle','排课单变更')+
      '<div class="sales-change-body"><section><h3>排课信息</h3>'+table('待选课节',['<input type="checkbox" id="salesChangeAll" aria-label="全选可变更课节" '+(current.lessons.some(lesson=>!lesson.confirmed)?'':'disabled')+'>','课节数','上课日期','星期','上课时间','授课老师','上课形式','状态'],rows,'暂无排课记录')+
      '</section><section class="sales-change-selection"><h3>变更课程</h3><div id="salesChangeSelected"></div></section>'+
      '<section class="change-original-course-info" id="salesChangeCourseInfo" hidden><h3>原排课单信息</h3><div></div></section>'+
      '<label class="sales-change-field"><span><em>*</em> 变更要求</span><textarea name="requirement" maxlength="1000" required></textarea></label>'+window.orderAnalysisSummary.demoAnalysisHint('change')+
      '<fieldset><legend><em>*</em> 变更类型</legend><div class="sales-change-choices">'+changeTypes.map(type=>
        '<label><input type="radio" name="type" value="'+esc(type)+'" required>'+esc(type)+'</label>').join('')+'</div>'+
        '<fieldset class="sales-change-subtypes" aria-label="非换老师的具体变更项（选填）" hidden disabled>'+checks('subtype',nonTeacherChangeTypes)+'</fieldset></fieldset>'+
      '<fieldset><legend><em>*</em> 变更原因</legend>'+reasonGroups.map(([group,reasons])=>'<div class="sales-change-reasons"><h3>'+group+'</h3>'+checks('reason',reasons,group+' / ')+'</div>').join('')+
      '<label class="sales-change-field sales-change-other">其他原因<span><textarea name="other" maxlength="200" placeholder="请输入原因"></textarea><output>0/200</output></span></label></fieldset>'+
      '<fieldset><legend><em>*</em> 老师时间是否已沟通</legend><div class="sales-change-choices"><label><input type="radio" name="discussed" value="是" required>是</label><label><input type="radio" name="discussed" value="否">否</label></div></fieldset></div>'+
      '<footer><span role="alert"></span><button type="button" class="btn plain" data-class-close>取消</button><button type="submit" class="btn primary">申请</button></footer></form>';
    renderSelection();
    change.showModal();
    change.querySelector('.sales-change-body').scrollTop=0;
  }

  const courseEdits=new Map();
  let shownCourses=[];
  function affectedCourseEntries(lessons){
    const normalize=value=>String(value??'').trim().toLowerCase();
    const matched=new Map();
    for(const lesson of lessons){
      const name=normalize(lesson.course?.name||lesson.course);
      const parts=name.split(/[-–—－]/).map(part=>part.trim());
      const candidates=current.courses.filter(course=>[course.courseName,course.subject||course.name].some(label=>{
        const key=normalize(label);
        return key&&(key===name||parts.includes(key));
      }));
      const score=course=>[course.item,course.board,course.grade,course.module,course.mode].filter(value=>value&&parts.includes(normalize(value))).length;
      const source=candidates.find(course=>normalize(course.courseName)===name&&name)||candidates.sort((a,b)=>score(b)-score(a))[0];
      if(!source)continue;
      if(!matched.has(source))matched.set(source,[]);
      matched.get(source).push(lesson);
    }
    return [...matched].map(([source,lessons])=>({source,lessons}));
  }
  function renderSelection() {
    const options=[...change.querySelectorAll('[name="lesson"]:enabled')];
    const chosen=options.filter(control=>control.checked);
    const toggle=change.querySelector('#salesChangeAll');
    toggle.checked=options.length>0&&chosen.length===options.length;
    toggle.indeterminate=chosen.length>0&&!toggle.checked;
    change.querySelector('#salesChangeSelected').innerHTML=table('变更课程',['课节数','上课日期','星期','上课时间','授课老师'],chosen.map(control=>{
      const index=Number(control.value);
      const lesson=current.lessons[index];
      return [index+1,show(lesson.date),show(weekday(lesson.date)),show(timeRange(lesson)),teacher(lesson,true)];
    }));
    const type=change.querySelector('[name="type"]:checked')?.value;
    const editable=type==='换老师';
    const courseInfo=change.querySelector('#salesChangeCourseInfo');
    courseInfo.hidden=!chosen.length||(!editable&&type!=='非换老师');
    shownCourses=courseInfo.hidden?[]:affectedCourseEntries(chosen.map(control=>current.lessons[Number(control.value)]));
    const {sourceCourseValues,renderSourceCourseTable}=window.processingOrderDetail;
    courseInfo.lastElementChild.innerHTML=courseInfo.hidden?'':renderSourceCourseTable(shownCourses.map(({source})=>({
      ...sourceCourseValues(source,current.submission.extra),...(editable?courseEdits.get(source):null)
    })),editable);
  }

  change.addEventListener('change',event=>{
    const control=event.target;
    if(control.name==='type'){
      const subtypes=change.querySelector('.sales-change-subtypes');
      const showSubtypes=control.value==='非换老师';
      subtypes.hidden=!showSubtypes;
      subtypes.disabled=!showSubtypes;
      if(!showSubtypes)subtypes.querySelectorAll('input').forEach(input=>{input.checked=false;});
    }
    if(control.id==='salesChangeAll')change.querySelectorAll('[name="lesson"]:enabled').forEach(box=>box.checked=control.checked);
    if(control.id==='salesChangeAll'||control.name==='lesson'||control.name==='type')renderSelection();
  });
  change.addEventListener('input',event=>{
    if(event.target.name==='other')change.querySelector('output').textContent=event.target.value.length+'/200';
    const row=event.target.closest('#salesChangeCourseInfo tbody tr');
    if(row){
      const {source}=shownCourses[row.sectionRowIndex];
      courseEdits.set(source,{...courseEdits.get(source),[event.target.name]:event.target.value});
    }
  });
  change.addEventListener('submit',event=>{
    event.preventDefault();
    const form=new FormData(event.target);
    const selected=form.getAll('lesson').map(index=>current.lessons[Number(index)]).filter(lesson=>lesson&&!lesson.confirmed);
    const type=form.get('type');
    const types=type==='非换老师'?[type,...form.getAll('subtype')]:[type];
    const reasons=form.getAll('reason');
    const other=form.get('other').trim();
    const requirement=form.get('requirement').trim();
    if(!selected.length)return notice('请选择需要变更的课节',change.querySelector('[name="lesson"]:enabled'));
    if(!requirement)return notice('请填写变更要求',event.target.elements.requirement);
    if(!changeTypes.includes(type))return notice('请选择变更类型',change.querySelector('[name="type"]'));
    if(!reasons.length&&!other)return notice('请选择或填写变更原因',change.querySelector('[name="reason"]'));
    const {row,scheduledOrder}=current;
    const submission=scheduledOrder?.submission||current.submission;
    const courses=submission.courses||current.courses;
    const dates=selected.map(lesson=>lesson.date).sort();
    const entries=affectedCourseEntries(selected);
    const affected=entries.length?entries.map(({source})=>source):courses;
    const courseInfo=type==='取消课节'?[]:entries.map(({source})=>{
      const changes=type==='换老师'?{...courseEdits.get(source)}:{};
      for(const field of Object.keys(changes))changes[field]=changes[field].trim();
      if('teacherStyles' in changes)changes.teacherStyles=changes.teacherStyles.split(/[、，,]+/).map(style=>style.trim()).filter(Boolean);
      return {...window.processingOrderDetail.sourceCourseValues(source,current.submission.extra),...changes};
    });
    const selectedCourses=entries.map(({source,lessons},index)=>({...source,...courseInfo[index],
      hours:lessons.reduce((sum,lesson)=>sum+lessonHours(lesson),0)}));
    if(/^1v1$/i.test(row.type)||row.type==='自组班'){
      const original=selected.map(lesson=>({...lesson,hours:lessonHours(lesson)}));
      const changeData={types,reasons,other,requirement,discussed:form.get('discussed'),original,courseInfo};
      const changesTime=types.some(type=>['变更上课时间','变更时长'].includes(type));
      const submitted={
        ...submission,courses:selectedCourses.length?selectedCourses:affected,packages:[],
        start:dates[0],end:changesTime?'':dates.at(-1),endMode:changesTime?'FINISH_ALL':'SPECIFIED_DATE',
        requirement,originalTimeRequirement:requirement,preciseTime:null,time:'模糊排课',requirementAttachments:[],
        consultTimeSupplements:[],extra:{},
        salesClassChange:{...changeData,classNumber:row.number,className:row.name,originalOrderName:scheduledOrder?.course||current.order?.course,
          originalOrderId:current.order?.id||scheduledOrder?.id,originalSubmission:{courses:affected,extra:current.submission.extra},
          classTeacher:row.homeroom||current.order?.classTeacher||(row.id==='sample-0'?'李春玲':''),
          ...(row.type==='自组班'?{classOwner:current.order?.classOwner||submission.selfClass?.classOwner,
            students:selfClassRoster(current).filter(student=>student.status!=='已退班')}:{}),
          orderType:row.type==='自组班'?'自组班排课单':'1V1排课单'}
      };
      change.close();
      if(type!=='取消课节'){
        drawer.close();
        submitOrderForPrecheck(submitted);
      }else if(createDemoOrder(submitted))toast('取消课节申请已提交');
      return;
    }
    const order=createDemoOrder({...submission,courses:courseInfo.length?selectedCourses:affected,packages:[],start:dates[0],end:dates.at(-1),endMode:'SPECIFIED_DATE',
      requirement,originalTimeRequirement:requirement});
    if(!order)return;
    Object.assign(order,{attribute:'变更排课单',course:window.packageOrderAssignment.changeOrderName(scheduledOrder?.course||current.order?.course||row.name),classNumber:row.number,
      type:row.type==='1v1'?'1V1排课单':row.type+'排课单',className:row.name,
      strategyAnalysis:{status:'NOT_STARTED'},change:{types,reasons,other,requirement,discussed:form.get('discussed'),original:selected,courseInfo}});
    saveDemoOrders();
    renderList();
    change.close();
    toast('排课变更申请已提交');
  });

  function openSecondary(title,body) {
    secondary.innerHTML=dialogHeader('salesClassSecondaryTitle',title)+'<div class="sales-class-content">'+body+'</div>';
    secondary.showModal();
  }

  function exportSchedule(pending) {
    const rows=[['课节数','课程名称','星期','上课开始日期','上课结束日期','授课老师','上课地点']];
    current.lessons.forEach((lesson,index)=>{
      if(pending&&lesson.confirmed)return;
      rows.push([index+1,lesson.course,weekday(lesson.date),lesson.date+' '+lesson.start,(lesson.endDate||lesson.date)+' '+lesson.end,
        lesson.teacher?.name||lesson.teacher,lesson.location||lesson.campus]);
    });
    const csv=rows.map(row=>row.map(cell=>'"'+String(cell??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    const download=document.createElement('a');
    download.href=url;
    download.download=current.row.name+'-课表.csv';
    download.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  drawer.addEventListener('click', event=>{
    const button=event.target.closest('button');
    if(button?.matches('[data-class-change]'))openChange();
    if(button?.matches('[data-class-plan]'))openSecondary('课程规划',courseTable(current));
    if(button?.matches('[data-class-history]')){
      const history=allOrders.filter(order=>order.classNumber===current.row.number&&order.change);
      openSecondary('变更历史',table('变更历史',['申请时间','变更类型','变更要求','状态'],history.map(order=>
        [order.created,order.change.types?.join('、'),order.change.requirement,order.status].map(show)),'暂无变更记录'));
    }
    if(button?.matches('[data-class-export]')){
      exportSchedule(button.dataset.classExport==='pending');
      button.closest('details').open=false;
    }
    if(button?.matches('[data-class-apply]')){
      const students=selfClassRoster(current).filter(student=>student.status==='进班').map(student=>student.name);
      if(!current.courses.length||!students.length||!current.submission.start||!current.submission.end){
        toast('申请排课单前，需要有课程、学生和开结课日期');
        return;
      }
      drawer.close();
      window.requestSalesSelfClassSchedule(current.row,{...current.submission,courses:current.courses},students);
    }
    if(button?.matches('[data-class-close-group]')){
      openClassForm('关闭班级','close',`<p>确认关闭「${show(current.row.name)}」？</p>`,'确认关闭');
    }
    if(button?.matches('[data-class-edit]')){
      const info={...current.submission.selfClass,...current.row.classInfo};
      const fields=[['班级介绍','introduction'],['组班学员要求','studentRequirement'],['教学目标','learningGoal']];
      openClassForm('编辑班级信息','edit',fields.map(([label,name])=>
        `<label>${label}<textarea name="${name}" maxlength="500">${esc(info[name])}</textarea></label>`).join(''));
    }
    if(button?.matches('[data-class-add-student]')){
      openClassForm('加入我的学生','add','<label>学生姓名<input name="student" required maxlength="80" placeholder="请输入学生姓名"></label>','确认加入');
    }
    if(button?.matches('[data-class-student-action]')){
      const index=Number(button.dataset.index);
      const student=selfClassRoster(current)[index];
      if(!student)return;
      const action=button.dataset.classStudentAction;
      if(action==='leave')openClassForm('申请退班','leave',`<p>为「${show(student.name)}」申请退班？</p><input type="hidden" name="index" value="${index}">`,'提交申请');
      if(action==='record')openSecondary('查看进班单',table('进班单',['学生姓名','进班状态','加入时间','订单'],[[student.name,student.status,student.joinedAt,student.courseOrder].map(show)]));
      if(action==='usage')openSecondary('查看课消',student.usage?.length?table('课消记录',['日期','课程','课时'],student.usage.map(lesson=>[lesson.date,lesson.course,lesson.hours].map(show))):'<p>暂无课消记录</p>');
    }
  });
  function openClassForm(title,action,fields,confirm='保存'){
    openSecondary(title,`<form class="sales-self-class-form" data-class-form="${action}">${fields}
      <footer><button class="btn plain" type="button" data-class-close>取消</button><button class="btn primary" type="submit">${confirm}</button></footer></form>`);
  }
  secondary.addEventListener('submit',event=>{
    const form=event.target.closest('[data-class-form]');
    if(!form)return;
    event.preventDefault();
    const values=new FormData(form);
    const roster=selfClassRoster(current);
    let patch;
    if(form.dataset.classForm==='close')patch={status:'已关闭',registration:'不可报名'};
    if(form.dataset.classForm==='edit')patch={classInfo:{...current.row.classInfo,...Object.fromEntries([...values].map(([key,value])=>[key,value.trim()]))}};
    if(form.dataset.classForm==='add'){
      const name=values.get('student').trim();
      if(!name||roster.some(student=>student.name===name)){toast('请输入尚未加入班级的学生姓名');return;}
      const capacity=current.row.classInfo?.capacity||current.submission.selfClass?.capacity;
      if(capacity&&roster.filter(student=>student.status!=='已退班').length>=capacity){toast('班级人数已达上限');return;}
      patch={roster:[...roster,{name,status:'进班',joinedAt:currentTimestamp()}],students:roster.length+1};
    }
    if(form.dataset.classForm==='leave'){
      const index=Number(values.get('index'));
      patch={roster:roster.map((student,position)=>position===index?{...student,status:'退班待审批'}:student)};
    }
    if(!patch)return;
    const row=window.updateSalesSelfClass(current.row.id,patch);
    if(row){current=classData(row);secondary.close();renderDrawer();}
  });
  drawer.addEventListener('change',event=>{
    const option=event.target.closest('[data-class-column]');
    if(!option)return;
    const section=option.closest('.sales-class-schedule');
    const options=[...section.querySelectorAll('[data-class-column]')];
    if(!options.some(control=>control.checked)){option.checked=true;return;}
    const index=Number(option.dataset.classColumn)+1;
    section.querySelectorAll('tr > :nth-child('+index+'):not([colspan])').forEach(cell=>{
      cell.hidden=!option.checked;
    });
  });
  for(const dialog of [drawer,change,secondary]){
    dialog.addEventListener('click',event=>{if(event.target.closest('[data-class-close]'))dialog.close();});
  }
  window.salesClassDetail={open};
})();
