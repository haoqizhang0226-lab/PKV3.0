(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const show = value => esc(value === '' || value == null ? '--' : value);
  const changeTypes = ['取消课节','变更老师','变更授课模式','变更上课时间','变更校区','变更教室','变更时长'];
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
    const order = allOrders.find(item=>!item.change&&(item.classNumber===row.number||item.className===row.name||item.course===row.name+'-新增'));
    const submission = order?.submission || (sample ? sampleSubmission : {});
    const courses = submission.courses || (submission.packages || []).flatMap(pack=>pack.courses||[]);
    const sourceLessons = order?.scheduleCompletion?.lessons || (sample ? sampleLessons : []);
    const lessons = sourceLessons.map(lesson=>{
      const [start,end] = (lesson.time||lesson.slot||'').split(/\s*[-~～至—–]\s*/);
      const format = time => time?.length===5 ? time+':00' : time||'--';
      return {...lesson,start:format(start),end:format(end),confirmed:lesson.confirmed??['已确认','已完成'].includes(lesson.status)};
    });
    const level = order?.packageLevel || submission.packages?.[0]?.packageLevel || (sample ? '明星' : '');
    return {row,order,submission,courses,lessons,level};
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
  const section = (title,body,tools='') => '<section class="sales-class-card"><header><h2>'+title+'</h2>'+tools+'</header>'+body+'</section>';

  function courseTable({courses,row}) {
    return table('包含课程',['科目','考试局','年级','授课模式','授课老师','校区','课时'],courses.map(course=>
      [course.subject||course.name,course.board,course.grade,course.mode,course.currentTeacher||course.teacher||row.teacher,course.campus,course.hours].map(show)));
  }

  function requirementDetails({submission,order}) {
    if(!Object.keys(submission).length)return '<p class="sales-class-content">暂无关联排课单</p>';
    const groups = window.orderAnalysisSummary.fieldGroups({submission,supplements:order?.supplements});
    const fields = new Map(groups.flatMap(group=>group.fields).map(([label,value])=>[label,value]));
    const line = (label,value) => '<div><dt>'+esc(label)+'</dt><dd>'+show(value)+'</dd></div>';
    const remarks = window.orderAnalysisSummary.historyMarkup('要求备注',{
      text:submission.originalTimeRequirement??(submission.requirement||window.orderAnalysisSummary.preciseDescription(submission.preciseTime)),
      attachments:submission.requirementAttachments,supplements:order?.supplements
    });
    const dateRange = [fields.get('开课日期'),fields.get('结课日期')].filter(Boolean).join(' ～ ');
    const additional = ['排课类型','其他排课要求','学习目的'].filter(label=>fields.get(label)).map(label=>line(label,fields.get(label))).join('');
    return '<dl class="sales-class-content sales-class-requirements">'+line('要求时间',submission.time)+
      '<div class="sales-class-history">'+remarks+'</div>'+line('课程时间',dateRange)+
      line('课程备注',fields.get('课程备注'))+line('凭证',fields.get('凭证'))+additional+'</dl>';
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

  function open(row) {
    current=classData(row);
    const title = row.type+(row.type.endsWith('班')?'详情':'班级详情');
    drawer.innerHTML='<header><button type="button" class="btn primary" data-class-close aria-label="关闭班级详情">×</button>'+
      '<h2 id="salesClassTitle">'+esc(title)+'</h2><button type="button" class="btn primary" data-class-change>排课变更</button></header>'+
      '<div class="sales-class-drawer-body">'+detailMarkup(current)+'</div>';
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
    const rows=current.lessons.map((lesson,index)=>[
      '<input type="checkbox" name="lesson" value="'+index+'" aria-label="选择第 '+(index+1)+' 节课" '+(lesson.confirmed?'disabled':'')+'>',
      index+1,show(lesson.date),show(weekday(lesson.date)),show(timeRange(lesson)),teacher(lesson,true),show(lesson.mode),lesson.confirmed?'已确认':'未确认'
    ]);
    change.innerHTML='<form class="sales-change-panel">'+dialogHeader('salesClassChangeTitle','排课单变更')+
      '<div class="sales-change-body"><section><h3>排课信息</h3>'+table('待选课节',['<input type="checkbox" id="salesChangeAll" aria-label="全选可变更课节" '+(current.lessons.some(lesson=>!lesson.confirmed)?'':'disabled')+'>','课节数','上课日期','星期','上课时间','授课老师','上课形式','状态'],rows,'暂无排课记录')+
      '</section><section class="sales-change-selection"><h3>变更课程</h3><div id="salesChangeSelected"></div></section>'+
      '<label class="sales-change-field"><span><em>*</em> 变更要求</span><textarea name="requirement" maxlength="1000" required></textarea></label>'+
      '<fieldset><legend><em>*</em> 变更类型</legend>'+checks('type',changeTypes)+'</fieldset>'+
      '<fieldset><legend><em>*</em> 变更原因</legend>'+reasonGroups.map(([group,reasons])=>'<div class="sales-change-reasons"><h3>'+group+'</h3>'+checks('reason',reasons,group+' / ')+'</div>').join('')+
      '<label class="sales-change-field sales-change-other">其他原因<span><textarea name="other" maxlength="200" placeholder="请输入原因"></textarea><output>0/200</output></span></label></fieldset>'+
      '<fieldset><legend><em>*</em> 老师时间是否已沟通</legend><div class="sales-change-choices"><label><input type="radio" name="discussed" value="是" required>是</label><label><input type="radio" name="discussed" value="否">否</label></div></fieldset></div>'+
      '<footer><span role="alert"></span><button type="button" class="btn plain" data-class-close>取消</button><button type="submit" class="btn primary">申请</button></footer></form>';
    renderSelection();
    change.showModal();
    change.querySelector('.sales-change-body').scrollTop=0;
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
  }

  change.addEventListener('change',event=>{
    const control=event.target;
    if(control.id==='salesChangeAll')change.querySelectorAll('[name="lesson"]:enabled').forEach(box=>box.checked=control.checked);
    if(control.id==='salesChangeAll'||control.name==='lesson')renderSelection();
  });
  change.addEventListener('input',event=>{
    if(event.target.name==='other')change.querySelector('output').textContent=event.target.value.length+'/200';
  });
  change.addEventListener('submit',event=>{
    event.preventDefault();
    const form=new FormData(event.target);
    const selected=form.getAll('lesson').map(index=>current.lessons[Number(index)]).filter(lesson=>lesson&&!lesson.confirmed);
    const types=form.getAll('type');
    const reasons=form.getAll('reason');
    const other=form.get('other').trim();
    const requirement=form.get('requirement').trim();
    if(!selected.length)return notice('请选择需要变更的课节',change.querySelector('[name="lesson"]:enabled'));
    if(!requirement)return notice('请填写变更要求',event.target.elements.requirement);
    if(!types.length)return notice('请选择变更类型',change.querySelector('[name="type"]'));
    if(!reasons.length&&!other)return notice('请选择或填写变更原因',change.querySelector('[name="reason"]'));
    const {row,submission,courses}=current;
    const dates=selected.map(lesson=>lesson.date).sort();
    const selectedNames=new Set(selected.map(lesson=>lesson.course));
    const courseList=courses.filter(course=>selectedNames.has(course.subject||course.name)||
      selected.some(lesson=>lesson.course?.includes('-'+(course.subject||course.name)+'-')));
    const affected=courseList.length?courseList:courses;
    const order=createDemoOrder({...submission,courses:affected,packages:[],start:dates[0],end:dates.at(-1),endMode:'SPECIFIED_DATE',
      requirement,originalTimeRequirement:requirement});
    if(!order)return;
    Object.assign(order,{attribute:'变更排课单',course:row.name.replace(/-新增$/,'')+'-变更',classNumber:row.number,
      type:row.type==='1v1'?'1V1排课单':row.type+'排课单',className:row.name,
      strategyAnalysis:{status:'PENDING'},change:{types,reasons,other,requirement,discussed:form.get('discussed'),original:selected}});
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
  });
  drawer.addEventListener('change',event=>{
    const option=event.target.closest('[data-class-column]');
    if(!option)return;
    const options=[...drawer.querySelectorAll('[data-class-column]')];
    if(!options.some(control=>control.checked)){option.checked=true;return;}
    const index=Number(option.dataset.classColumn)+1;
    drawer.querySelectorAll('.sales-class-schedule tr > :nth-child('+index+'):not([colspan])').forEach(cell=>{
      cell.hidden=!option.checked;
    });
  });
  for(const dialog of [drawer,change,secondary]){
    dialog.addEventListener('click',event=>{if(event.target.closest('[data-class-close]'))dialog.close();});
  }
  window.salesClassDetail={open};
})();
