(() => {
  'use strict';

  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const display = value => value == null || value === '' || value === '/' ? '--' : String(value);
  const courseItemOf = (course, pack, order) => course.item || course.courseItem || pack.item
    || order.submission?.courseItem || order.submission?.selfClass?.item
    || String(pack.name || order.course || order.name || '').match(/(?:^|[-/])\s*(ALEVEL|IGCSE|GCSE|AP|IB|SAT|托福|雅思)(?=[-/]|$)/i)?.[1];

  function teacherCell(value) {
    const entries = Array.isArray(value) ? value : String(value ?? '').split(/[、，；;\n]+/);
    const teachers = entries.map(item => {
      if (typeof item === 'string') return { name: item.trim() };
      return { name: item?.name, id: item?.teacherId || item?.id, level: item?.level };
    }).filter(item => item.name && !['--', '—', '/', '无'].includes(item.name));
    return teachers.length ? teachers.map(({name,id,level}) => {
      const label = id && !name.includes(id) ? name + '(' + id + ')' : name;
      const gold = level === '金牌' || level === '金牌老师';
      return '<span class="processing-course-teacher' + (gold ? ' is-gold' : '') + '" title="' + escapeHtml(label) + '">'
        + (gold ? '<span aria-label="金牌老师">🏅</span> ' : '') + escapeHtml(label) + '</span>';
    }).join('') : '--';
  }

  const fields = [
    ['课程项', 4, (course,pack,order) => courseItemOf(course,pack,order)],
    ['班型', 3, (course,pack,order) => course.classType || pack.classType || order.submission?.selfClass?.classType || order.classType || (/^1v1/i.test(order.type || '') ? '1v1' : undefined)],
    ['科目', 4, course => course.subject || course.name],
    ['考试局', 5, course => course.board],
    ['年级', 3, course => course.grade],
    ['模块', 11, course => course.module],
    ['授课模式', 5, course => course.mode],
    ['校区', 10, course => course.campus],
    ['课时', 3, course => course.hours],
    ['历史授课老师', 12, course => course.historicalTeacher, true],
    ['当前授课老师', 11, course => course.currentTeacher || course.teacher, true],
    ['老师时间是否已沟通', 10, course => course.teacherDiscussed ?? course.discussed],
    ['学生水平', 5, course => course.studentLevel || course.studentResult],
    ['期望成绩', 5, course => course.expectedGrade || course.expectedScore],
    ['避排历史授课老师', 10, course => course.avoidHistoricalTeachers ?? course.avoidHistoricalTeacher ?? course.excludedHistoricalTeachers, true]
  ];

  function renderCourseTable(order, packages, { completed = false } = {}) {
    const columns = completed ? fields.map(field => field[0] === '学生水平'
      ? ['目前成绩', field[1], course => course.currentGrade ?? course.currentScore ?? course.studentResult]
      : field) : fields;
    const cells = packages.flatMap(pack => (pack.courses || []).map(course => {
      const data = columns.map(([, , read, isTeacher]) => {
        const raw = read(course, pack, order);
        const value = typeof raw === 'boolean' ? (raw ? '是' : '否') : display(raw);
        return isTeacher ? '<td>' + teacherCell(raw) + '</td>'
          : '<td><span class="processing-course-value" title="' + escapeHtml(value) + '">' + escapeHtml(value) + '</span></td>';
      });
      return '<tr>' + data.join('') + '</tr>';
    }));
    const colgroup = columns.map(([, weight]) => '<col style="width:' + weight + '%">').join('');
    const headings = columns.map(([label]) => '<th scope="col">' + escapeHtml(label) + '</th>').join('');
    return '<div class="processing-course-scroll" tabindex="0" role="region" aria-label="排课课程列表"><table aria-label="课程信息"><colgroup>' + colgroup
      + '</colgroup><thead><tr>' + headings + '</tr></thead><tbody>'
      + (cells.join('') || '<tr><td colspan="' + columns.length + '">暂无课程信息</td></tr>')
      + '</tbody></table></div>';
  }

  function renderOrderStamp(status){
    return `<span class="processing-order-stamp" data-status="${value(status)}" aria-hidden="true">${value(status)}</span>`;
  }

  function render(order, packages, groupedCourses, {showStamp=true,title='排课单详情',showCombinedStamp=false}={}) {
    const summary=renderScheduleStatus(order,order.childOrders||[order]);
    return '<section class="processing-order-detail" aria-label="'+title+'">'
      + '<header class="processing-order-heading"><h2>'+title+'</h2>'
      + (showStamp&&(showCombinedStamp||!order.childOrders?.length)?renderOrderStamp(order.status):'')
      + '</header>'
      + '<dl class="processing-order-status">' + summary + '</dl>'
      + (groupedCourses||renderCourseTable(order, packages)) + '</section>';
  }

  const value = text => escapeHtml(display(text));

  function renderPackageLabel(name){
    return `<span class="order-package-label"><span class="order-package-icon" aria-hidden="true"></span><span>${value(name)}</span></span>`;
  }
  const isCompletedChange=order=>['已完成','已完结'].includes(order.status);
  const scheduleHandlers=orders=>[...new Set(orders.map(order=>order.handler).filter(name=>name&&name!=='--'))].join('、');
  const isSalesClassChange=order=>/^(1v1|自组班)排课单$/i.test(order.type||'')&&
    ((order.attribute||order.property)==='变更排课单'||(Array.isArray(order.change?.original)&&
      (!order.source||['advisor','homeroom-change'].includes(order.source))));
  const usesStyledChangeLayout=order=>isSalesClassChange(order)&&
    (isCompletedChange(order)||['待分配','处理中'].includes(order.status));
  function changeStudentMarkup(name,tier){
    return `${tier?`<span class="change-student-tier">${escapeHtml(tier)}</span>`:''}${value(name)}`;
  }
  function renderChangeReasons(change){
    const groups=new Map();
    for(const reason of change.reasons||[]){
      const [group,label]=reason.includes(' / ')?reason.split(' / '):['',reason];
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push(label);
    }
    if(change.other)groups.set('其他原因',[change.other]);
    return [...groups].map(([group,items])=>`<div>${group?`<small>${value(group)}</small>`:''}${group==='其他原因'
      ?`<strong>${value(items.join('、'))}</strong>`:`<div class="sales-order-change-tags">${items.map(item=>`<span>${value(item)}</span>`).join('')}</div>`}</div>`).join('')||'<div>--</div>';
  }
  function renderChangeLessonTable(lessons,{original=false,heading='',styledChange=false,packageLevel,prefixOriginalColumns=original}={}){
    const columns=['课节数',...['上课日期','上课时间','课程','授课教师','上课形式','课时'].map(label=>prefixOriginalColumns?'原'+label:label)];
    const rows=lessons.map((lesson,index)=>{
      const range=lesson.start&&lesson.end?`${lesson.start}-${lesson.end}`:lesson.time||lesson.slot;
      const pair=String(range||'').match(/^(\d{2}):(\d{2})(?::\d{2})?\s*[-~～至—–]\s*(\d{2}):(\d{2})/);
      const time=pair?`${pair[1]}:${pair[2]} ~ ${pair[3]}:${pair[4]}`:range;
      const hours=lesson.hours??lesson.durationHours??(pair?(Number(pair[3])-Number(pair[1]))+(Number(pair[4])-Number(pair[2]))/60:undefined);
      const teacher=lesson.teacher?.name||lesson.teacher;
      const star=lesson.teacherLevel==='明星'?'<span class="class-change-medal" aria-hidden="true">◆</span>':'';
      const starredCourse=styledChange&&(lesson.courseLevel||packageLevel)==='明星';
      const course=starredCourse?`<span class="change-star-course"><span class="class-change-medal" aria-hidden="true">◆</span>${value(lesson.course)}</span>`:value(lesson.course);
      return `<tr><td>${index+1}</td><td>${value(lesson.date)}</td><td>${value(time)}</td><td>${course}</td><td>${star}${teacherCell(teacher)}</td><td>${value(lesson.mode)}</td><td>${value(hours)}</td></tr>`;
    }).join('');
    const title=original?'原课节':'变更后课程信息';
    const orderHeading=heading?`<div class="one-to-one-package-heading">${heading}</div>`:'';
    return `<div class="sales-order-change-table" tabindex="0" role="region" aria-label="${title}">${orderHeading}<table aria-label="${title}">
      ${styledChange?'<colgroup><col><col><col><col><col><col><col></colgroup>':''}
      <thead><tr>${columns.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${rows||`<tr><td colspan="7">${original?'暂无原课节记录':'无变更后课程'}</td></tr>`}</tbody></table></div>`;
  }

  const originalCourseColumns=[
    ['subject','科目'],['board','考试局'],['grade','年级'],['module','模块'],['studentLevel','学生水平'],
    ['expectedGrade','期望成绩'],['mode','授课模式'],['historicalTeacher','历史授课老师'],['campus','校区'],
    ['currentTeacher','当前授课老师'],['teacherDiscussed','老师时间是否已沟通'],
    ['teacherGender','老师性别'],['teacherStyles','老师风格']
  ];
  const selfClassCourseColumns=[
    ['subject','科目'],['board','考试局'],['grade','年级'],['module','模块'],['currentGrade','目前成绩'],['expectedGrade','期望成绩'],
    ['mode','授课模式'],['campus','校区'],['currentTeacher','当前授课老师']
  ];
  const isSelfClassOrder=order=>order?.type==='自组班排课单'||Boolean(order?.submission?.selfClass);
  function submittedCourses(submission){
    const packs=submission?.packages||[];
    const withItem=(course,item)=>course.item||!item?course:{...course,item};
    const defaultItem=submission?.item||submission?.selfClass?.item||(packs.length===1?packs[0].item:undefined);
    if(submission?.courses?.length)return submission.courses.map(course=>withItem(course,defaultItem));
    const packaged=packs.flatMap(pack=>(pack.courses||[]).map(course=>withItem(course,pack.item||defaultItem)));
    return packaged.length?packaged:(submission?.selfClass?.courses||[]).map(course=>withItem(course,defaultItem));
  }
  const teacherGenderOptions=['男老师','女老师','都可以'];
  const teacherStyleOptions=['风趣幽默','可全英文','热情活泼','严格严肃','循序善诱','疑难专家','生动形象','温柔耐心','雷厉风行','其他'];
  function sourceCourseOptions(field,course){
    const catalog=window.prototypeCourseCatalog;
    switch(field){
      case 'studentLevel':
      case 'expectedGrade': return catalog.consultStudentLevels;
      case 'campus': return course.mode==='线上'?null:catalog.consultCampuses;
      case 'teacherDiscussed': return ['是','否'];
      case 'teacherGender': return teacherGenderOptions;
      case 'teacherStyles': return teacherStyleOptions;
      default: return null;
    }
  }
  function readSourceCourseEdits(row){
    return Object.fromEntries([...row.querySelectorAll('input[name]:enabled,select[name]:enabled')].map(control=>[
      control.name,control.name==='teacherStyles'?control.value.split(/[、，,]+/).map(style=>style.trim()).filter(Boolean):control.value.trim()
    ]));
  }
  function sourceCourseSnapshot(course,{selfClass=false}={}){
    const columns=selfClass?[...originalCourseColumns,...selfClassCourseColumns]:originalCourseColumns;
    const fields=['item','courseName','hours',...columns.map(([field])=>field)];
    return Object.fromEntries(fields.filter(field=>course[field]!==undefined).map(field=>[field,course[field]]));
  }
  function sourceCourseValues(source,extra={}){
    const discussed=source.teacherDiscussed??source.discussed;
    return {...source,subject:source.subject||source.name,
      studentLevel:source.studentLevel??source.studentResult,expectedGrade:source.expectedGrade??source.expectedScore,
      currentGrade:source.currentGrade??source.currentScore??source.studentResult,currentTeacher:source.currentTeacher??source.teacher,
      teacherDiscussed:typeof discussed==='boolean'?(discussed?'是':'否'):discussed,
      teacherGender:source.teacherGender??extra.teacherGender,teacherStyles:source.teacherStyles??extra.teacherStyles};
  }
  function originalCourseLabel(course){
    const subject=course.subject||course.name;
    const namedParts=String(course.courseName||'').split('-');
    const item=course.item||(namedParts[1]===subject?namedParts[0]:'');
    return [item,subject,course.board,course.grade].map(part=>String(part??'').trim())
      .filter(part=>part&&!['--','—','/'].includes(part)).join('-');
  }
  function renderSourceCourseTable(courses,editable,{
    includeTeacherDiscussion=true,selfClass=false,includeSpecifiedTeacher=false,specifiedTeacherOptions=[]
  }={}){
    const courseColumns=selfClass?selfClassCourseColumns:originalCourseColumns;
    const columns=[['course','课程'],...courseColumns.slice(3).filter(([field])=>includeTeacherDiscussion||field!=='teacherDiscussed')];
    if(includeSpecifiedTeacher){
      const currentTeacher=columns.findIndex(([field])=>field==='currentTeacher');
      columns.splice(currentTeacher+1,0,['specifiedTeacher','指定老师']);
    }
    const columnMarker=field=>field==='specifiedTeacher'?' data-specified-teacher-column':'';
    const rows=courses.map((course,index)=>`<tr>${columns.map(([field,label])=>{
      if(field==='course')return `<td>${value(originalCourseLabel(course))}</td>`;
      const cell=`<td${columnMarker(field)}>`;
      const raw=course[field];
      if(field==='campus'&&course.mode==='线上')return '<td>/</td>';
      const content=Array.isArray(raw)?raw.join('、'):String(raw??'');
      const textField=field==='currentTeacher'||(selfClass&&['currentGrade','expectedGrade'].includes(field));
      if(editable&&textField)return `<td><input type="text" name="${field}" aria-label="第${index+1}行${label}" placeholder="${field==='currentTeacher'?'请输入关键词':'请输入'}" value="${escapeHtml(content)}"></td>`;
      const moduleField=selfClass&&field==='module';
      const options=editable&&(field==='specifiedTeacher'?specifiedTeacherOptions[index]||[]:moduleField?window.prototypeCourseCatalog.orderCatalogFor(course.item)
        .filter(item=>item.subject===course.subject&&item.board===course.board&&item.grade===course.grade)
        .map(item=>item.module).filter(module=>module&&module!=='/'):sourceCourseOptions(field,course));
      if(!options)return `${cell}${value(content)}</td>`;
      const selected=moduleField&&['/','--','—'].includes(content)?'':content;
      const choices=[...new Set(['',...options,selected])].map(option=>
        `<option value="${escapeHtml(option)}"${option===selected?' selected':''}>${escapeHtml(option||(field==='specifiedTeacher'?'选填':'请选择'))}</option>`).join('');
      return `${cell}<select name="${field}" aria-label="第${index+1}行${label}">${choices}</select></td>`;
    }).join('')}</tr>`).join('');
    return `<div class="sales-order-change-table"><table aria-label="原排课单信息"><thead><tr>${columns.map(([field,label])=>`<th scope="col"${columnMarker(field)}>${label}</th>`).join('')}</tr></thead>
      <tbody>${rows||`<tr><td colspan="${columns.length}">暂无课程信息</td></tr>`}</tbody></table></div>`;
  }
  const changeCourseKey=order=>'class-change-course-info:'+JSON.stringify([order.combinedOrderId??order.id,order.packageIndex??null]);
  function originalNewOrder(order){
    const change=order.change||{};
    const originals=change.original||[];
    const numbers=new Set([order.classNumber,...originals.map(lesson=>lesson.classNumber)].filter(Boolean));
    const orderNumbers=new Set(originals.map(lesson=>lesson.orderNumber).filter(Boolean));
    const sources=[...(window.classChangeOrders?.read()||[])];
    for(const key of ['teacher-scheduling-v3-full-flow-orders','teacher-scheduling-v3-homeroom-educator-orders']){
      try{
        const saved=JSON.parse(localStorage.getItem(key)||'[]');
        if(Array.isArray(saved))sources.push(...saved);
      }catch{}
    }
    sources.push(...(window.selfClassOrderExamples||[]));
    const candidates=sources.filter(item=>item.submission&&(item.attribute||item.property)==='新增排课单'&&
      (!isSelfClassOrder(order)||isSelfClassOrder(item)));
    const normalizeName=name=>String(name||'').replace(/[-–—－](?:新增|变更)$/u,'').toLowerCase();
    return candidates.find(item=>change.originalOrderId!=null&&String(item.id)===String(change.originalOrderId))||
      candidates.find(item=>orderNumbers.has(item.orderNumber||item.orderNo))||
      candidates.find(item=>[item.classNumber,item.classNo,...(item.submission.packages||[]).map(pack=>pack.classNumber||pack.classNo)]
        .some(number=>number&&numbers.has(number)))||
      candidates.find(item=>change.originalOrderName&&normalizeName(item.course)===normalizeName(change.originalOrderName));
  }
  const originalCourseKey=lesson=>JSON.stringify([lesson.classNumber||lesson.classNo||lesson.className,lesson.course]);
  function originalCourseEntries(lessons,{selfClass=false}={}){
    const unique=new Map(lessons.filter(lesson=>typeof lesson.course==='string'&&lesson.course).map(lesson=>[originalCourseKey(lesson),lesson]));
    return [...unique].map(([key,lesson])=>{
      const classNumber=lesson.classNumber||lesson.classNo;
      const original=originalNewOrder({classNumber,type:selfClass?'自组班排课单':undefined,change:{originalOrderName:lesson.orderName||lesson.className,
        original:[{orderNumber:lesson.orderNumber||lesson.orderNo}]}});
      const submission=original?.submission;
      const packs=submission?.packages||[];
      const pack=packs.find(pack=>(classNumber&&(pack.classNumber||pack.classNo)===classNumber)||(lesson.className&&pack.className===lesson.className));
      const courses=pack?.courses||submittedCourses(submission);
      const [item,subject=lesson.course,...parts]=lesson.course.split('-');
      const mode=parts.at(-1),board=parts.length>1?parts[0]:'',grade=parts.length>2?parts.slice(1,-1).join('-'):'';
      const candidates=courses.filter(course=>(course.subject||course.name)===subject);
      const source=candidates.find(course=>course.courseName===lesson.course)||candidates.find(course=>
        (!board||!course.board||course.board===board)&&(!mode||!course.mode||course.mode===mode)&&(!grade||!course.grade||course.grade===grade));
      return [key,sourceCourseValues({subject,item,board,grade,mode,campus:lesson.campus||lesson.roomCampus,...source,
        currentTeacher:source?.currentTeacher??source?.teacher??lesson.teacher?.name??lesson.teacher},submission?.extra)];
    });
  }
  function renderOriginalCourseInfo(order){
    const selfClass=isSelfClassOrder(order);
    const sales=order.source==='advisor'||(!order.source&&Boolean(order.submission?.salesClassChange));
    const homeroomTeacher=order.source==='homeroom-change'&&(order.change?.type==='teacher'||
      order.change?.types?.some(type=>['换老师','更换老师','变更老师'].includes(type)));
    const homeroomTime=order.source==='homeroom-change'&&(order.change?.type==='time'||
      order.change?.types?.some(type=>['修改时间','变更上课时间'].includes(type)));
    const section=courses=>`<section class="change-original-course-info"><h3>原排课单信息</h3>${renderSourceCourseTable(courses,false,{
      selfClass,includeTeacherDiscussion:!sales&&!homeroomTeacher&&!homeroomTime,
      includeSpecifiedTeacher:homeroomTeacher&&courses.some(course=>course.specifiedTeacher)
    })}</section>`;
    const submitted=order.change?.courseInfo;
    const snapshot=order.change?.originalSubmission;
    const original=selfClass&&!snapshot?.selfClass?originalNewOrder(order)?.submission||snapshot:snapshot||originalNewOrder(order)?.submission;
    const extra=original?.extra||order.submission?.extra||{};
    const found=submittedCourses(original);
    const courseRows=submittedCourses(order.submission);
    const key=changeCourseKey(order);
    let edits=[];
    try{edits=JSON.parse(localStorage.getItem(key)||'[]');}catch{}
    const findSource=course=>{
      const subject=course.subject||course.name;
      return found.find(item=>(item.subject||item.name)===subject&&(!course.board||item.board===course.board)&&(!course.mode||item.mode===course.mode))
        ||found.find(item=>(item.subject||item.name)===subject);
    };
    const originalSpecifiedTeacher=course=>{
      if(!homeroomTeacher||!order.change?.groups?.length)return '';
      const index=Number(course?.schedulingCourseId?.match(/^course-(\d+)$/)?.[1])-1;
      return order.change.groups[index]?.specifiedTeacher?.name||'';
    };
    if(submitted?.length)return section(submitted.map(course=>{
      const recorded=sourceCourseValues(course);
      const source=sourceCourseValues(findSource(course)||{});
      const scheduled=courseRows.find(item=>originalCourseLabel(item)===originalCourseLabel(course)&&item.mode===course.mode);
      return {...recorded,item:recorded.item||source.item||order.submission?.selfClass?.item,
        teacherDiscussed:recorded.teacherDiscussed??source.teacherDiscussed,
        expectedGrade:recorded.expectedGrade??source.expectedGrade,
        currentTeacher:recorded.currentTeacher??source.currentTeacher,
        specifiedTeacher:recorded.specifiedTeacher??originalSpecifiedTeacher(scheduled)};
    }));
    const rows=courseRows.map((course,index)=>{
      const base=sourceCourseValues(findSource(course)||course,extra);
      const saved=Object.entries(edits?.[index]||{}).filter(([field])=>sourceCourseOptions(field,base));
      return {...base,...Object.fromEntries(saved),specifiedTeacher:originalSpecifiedTeacher(course)};
    });
    return section(rows);
  }

  const nonTeacherChangeTypes=['变更授课模式','变更上课时间','变更校区','变更教室','变更时长'];
  function changeTypeLabels(types=[]){
    if(!types.includes('非换老师'))return types;
    const selected=types.filter(type=>nonTeacherChangeTypes.includes(type));
    if(!selected.length)return types;
    return types.filter(type=>!nonTeacherChangeTypes.includes(type)).map(type=>
      type==='非换老师'?`${type}-${selected.join('/')}`:type);
  }

  function renderClassChange(order,{analysis=false,packageHeading,lessonApproval=false}={}){
    const change=order.change||{};
    const grouped=order.type==='自组班排课单';
    const completed=isCompletedChange(order);
    const unifiedDetail=lessonApproval||analysis||(isSalesClassChange(order)&&
      (completed||['待分配','处理中','已驳回'].includes(order.status)));
    const styledChange=unifiedDetail||usesStyledChangeLayout(order);
    const children=order.childOrders||window.packageOrderAssignment?.children(order)||[];
    const combined=children.length>0;
    const stamp=combined?'':completed?'已完成':styledChange||order.status==='处理中'?order.status:'';
    const stampMarkup=stamp?`<span aria-hidden="true" class="self-class-status-stamp" data-status="${stamp}"><span>${stamp}</span></span>`:'';
    const discussed=change.discussed??order.submission?.courses?.[0]?.teacherDiscussed;
    const status=[
      [combined?'组合排课单状态':'排课单状态',order.status],[combined?'组合排课单属性':'排课单属性',order.attribute||order.property],['发起人',order.applicant],
      ['处理人',scheduleHandlers(combined?children:[order])],
      ...(grouped?[['老师时间是否已沟通',typeof discussed==='boolean'?(discussed?'是':'否'):discussed]]:[]),
      ...(order.status==='已驳回'?[['驳回原因',order.rejectReason]]:[])
    ];
    const fields=status.map(([label,text])=>`<div><dt>${label}</dt><dd>${value(text)}</dd></div>`).join('');
    const lessonTable=(lessons,original,heading)=>renderChangeLessonTable(lessons,{
      original,heading,styledChange,packageLevel:order.packageLevel
    });
    const childHeading=child=>packageHeading?.(child)||renderPackageLabel(child.course);
    const attachments=(change.attachments||change.vouchers||[]).map(file=>file?.name||file).join('、')||order.submission?.credential||'无';
    const studentInfo=order.submission?.studentInfo||{};
    const students=change.students||order.submission?.selfClass?.students||[{...studentInfo,name:studentInfo.name||order.submission?.student}].filter(student=>student.name);
    const studentCard=grouped&&!analysis&&!lessonApproval?`<section class="order-schedule-card sales-order-change-students" aria-label="学生信息">
      <h2 class="legacy-card-title">学生信息${stampMarkup}</h2>
      <div class="sales-order-change-body"><div class="sales-order-change-table"><table aria-label="学生信息">
        <thead><tr>${['学生姓名','课程顾问','专属班主任','加入时间'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody>${students.map(student=>`<tr><td>${changeStudentMarkup(student?.name||student,student?.level||student?.tag)}</td><td>${value(student?.advisor||order.courseAdvisor||order.applicant)}</td><td>${value(student?.homeroom||order.classTeacher)}</td><td>${value(student?.joinedAt||order.created)}</td></tr>`).join('')||'<tr><td colspan="4">暂无学生</td></tr>'}</tbody>
      </table></div></div></section>`:'';
    const title=analysis?'排课变更信息':'排课信息';
    const requirements=window.orderAnalysisSummary.changeRequirementMarkup(order);
    const completedLessons=completed?`<h3>变更后课程信息</h3>${combined
      ?children.map(child=>lessonTable(child.scheduleCompletion?.lessons||[],false,childHeading(child))).join('')
      :lessonTable(order.scheduleCompletion?.lessons||[],false)}`:'';
    const showOriginalCourseInfo=!lessonApproval&&!(analysis&&change.types?.includes('取消重排'));
    const originalLessons=`${analysis?'':'<h3>变更详情</h3>'}${combined
      ?children.map(child=>{
        const table=lessonTable(child.change?.original||[],true,childHeading(child))+
          (showOriginalCourseInfo?renderOriginalCourseInfo(child):'');
        return unifiedDetail?`<div class="one-to-one-change-package">${table}</div>`:table;
      }).join('')
      :lessonTable(change.original||[],true,'')+(showOriginalCourseInfo?renderOriginalCourseInfo(order):'')}`;
    const showReasons=unifiedDetail||!change.types?.includes('取消重排');
    const requirementDetails=`${requirements}
      <section><h3>变更类型</h3><div class="sales-order-change-tags">${changeTypeLabels(change.types||[]).map(type=>`<span>${value(type)}</span>`).join('')||'--'}</div></section>
      ${showReasons?`<section><h3>变更原因</h3>${renderChangeReasons(change)}</section>`:''}
      ${lessonApproval?`<section><h3>结束排课备注</h3><div>${value(change.completionNote)}</div></section>`:''}
      <section class="change-credential"><h3>沟通凭证</h3><strong>${value(attachments)}</strong></section>`;
    if(unifiedDetail){
      const card=(heading,body,statusStamp='',metadata='')=>`<section class="order-schedule-card styled-change-detail order-change-card" aria-label="${heading}">
        <header class="processing-order-heading"><h2>${heading}</h2>${statusStamp}</header>
        ${metadata}<div class="sales-order-change-body">${body}</div>
      </section>`;
      return `<div class="${grouped?'self-class-change-layout':'one-to-one-order-detail'}">
        ${studentCard}
        ${completed?card('排课信息',completedLessons,grouped||lessonApproval?'':renderOrderStamp('已完成')):''}
        ${card(analysis?'变更详情':'排课单信息',originalLessons,analysis||grouped||completed||lessonApproval||!order.status?'':renderOrderStamp(order.status),analysis?'':`<dl class="legacy-status-grid">${fields}</dl>`)}
        ${card('排课要求',requirementDetails)}
      </div>`;
    }
    return `${studentCard}<section class="order-schedule-card sales-order-change-detail${styledChange?' styled-change-detail':''}${styledChange&&grouped&&!analysis?' change-detail-with-students':''}" aria-label="${title}">
      <h2 class="legacy-card-title">${title}${grouped||analysis?'':stampMarkup}</h2>
      ${analysis?'':`<dl class="legacy-status-grid">${fields}</dl>`}
      <div class="sales-order-change-body">
        ${completedLessons}${originalLessons}${requirementDetails}
      </div>
    </section>`;
  }

  function renderChangeAnalysis(order){
    const summary=window.orderAnalysisSummary;
    const {submission={},change={}}=order;
    const students=order.type==='自组班排课单'?(change.students||submission.selfClass?.students):undefined;
    return summary.renderStudentInformation(submission,students)+renderClassChange(order,{analysis:true});
  }

  function renderScheduleStatus(order, orders) {
    const prefix=order.childOrders?.length||orders.length>1?'组合':'';
    return [
      [prefix+'排课单状态',order.status],[prefix+'排课单属性',order.attribute||order.property],['发起人',order.applicant],['处理人',scheduleHandlers(orders)],
      ...(order.status==='已驳回'?[['驳回原因',order.rejectReason]]:[])
    ].map(([label,text])=>`<div><dt>${label}</dt><dd>${value(text)}</dd></div>`).join('');
  }

  function renderCompletion(order, orders, coursePackages, {scheduleOnly=false,scheduleHeading}={}) {
    const records=orders.filter(isCompletedChange).map(order=>order.scheduleCompletion||{});
    const lessons=records.flatMap(record=>record.lessons||[]).sort((a,b)=>String(a.date||'').localeCompare(b.date||'')||String(a.time||'').localeCompare(b.time||''));
    const from=[...records.map(record=>record.start),lessons[0]?.date].filter(Boolean).sort()[0];
    const to=[...records.map(record=>record.end),lessons.at(-1)?.date].filter(Boolean).sort().at(-1);
    const notes=records.filter(record=>record.note||record.vouchers?.length);
    const rows=lessons.map(lesson=>{
      const {teacher,teacherLevel}=lesson;
      const teacherText=teacherCell(
        typeof teacher==='string'&&teacherLevel?[{name:teacher,level:teacherLevel}]:teacher
      );
      return `<tr>
        <td>${value([lesson.date,lesson.time].filter(Boolean).join(' '))}</td>
        <td>${value(lesson.course)}</td><td>${teacherText}</td>
        <td>${value(lesson.mode)}</td><td>${value(lesson.location??lesson.campus)}</td><td>${value(lesson.hours)}</td>
      </tr>`;
    }).join('');
    const tableRows=rows||'<tr><td colspan="6">暂无课程时间记录</td></tr>';
    const orderCourses=coursePackages?`<div class="educator-completed-courses"><h3>排课单信息</h3>
      ${renderCourseTable(order,coursePackages,{completed:true})}</div>`:'';
    const noteMarkup=notes.length?`<section class="educator-completion-remarks"><h3>结束排课备注信息（${notes.length}）</h3>
      ${notes.map(record=>`<dl class="educator-completion-notes">
        <div><dt>结束排课备注</dt><dd>${value(record.note||'无')}</dd></div>
        <div><dt>凭证</dt><dd>${value(record.vouchers?.map(file=>file?.name||file).filter(Boolean).join('、')||'无')}</dd></div>
      </dl>`).join('')}</section>`:'';
    const lessonTable=`<div class="flow-course-group-scroll educator-completion-table" tabindex="0" role="region" aria-label="已排课节"><table aria-label="已排课节">
      <colgroup><col style="width:12%"><col style="width:15%"><col style="width:25%"><col style="width:14%"><col style="width:14%"><col style="width:20%"></colgroup>
      <thead><tr>${['上课时间','课程','授课老师','授课模式','上课地点','消耗课时'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${tableRows}</tbody></table></div>`;
    if(order.childOrders?.length||orders.length>1){
      const packages=orders.flatMap(item=>window.packageOrderAssignment.packages(item));
      return rows?lessonTable:renderCourseTable(order,packages,{completed:true});
    }
    const dates=`<dl class="educator-completion-dates"><div><dt>开课日期</dt><dd>${value(from)}</dd></div><div><dt>结课日期</dt><dd>${value(to)}</dd></div></dl>`;
    const header=scheduleHeading?`<div class="one-to-one-schedule-heading">${scheduleHeading}${dates}</div>`
      :`${scheduleOnly?'':'<h3>课程时间</h3>'}${dates}`;
    return header+lessonTable+orderCourses+noteMarkup;
  }

  function usesNewOneToOneDetail(order){
    return /^1v1排课单$/i.test(order.type||'')&&
      (order.attribute||order.property)==='新增排课单'&&
      !order.submission?.selfClass&&
      (isCompletedChange(order)||['待分配','处理中','已驳回'].includes(order.status));
  }

  function renderNewOneToOneDetail(order, packages, {packageHeading}={}){
    const completed=isCompletedChange(order);
    const children=order.childOrders||[];
    const packageTitle=heading=>`<h3 class="one-to-one-package-heading">${heading}</h3>`;
    const packageGroup=content=>`<section class="one-to-one-package-group">${content}</section>`;
    const scheduleFor=(child,scheduleHeading)=>renderCompletion(child,[child],null,{scheduleOnly:true,scheduleHeading});
    const schedule=completed?`<section class="order-schedule-card" aria-label="排课信息">
      <header class="processing-order-heading"><h2>排课信息</h2>${renderOrderStamp('已完成')}</header>
      <div class="educator-schedule-completion one-to-one-schedule-body">${children.length
        ?children.map(child=>packageGroup(scheduleFor(child,packageTitle(renderPackageLabel(child.course))))).join('')
        :scheduleFor(order)}</div>
    </section>`:'';
    const groupedCourses=children.map(child=>{
      const table=renderCourseTable(child,[{...child.submission.packages?.[0],courses:child.submission.courses}]);
      return packageGroup(packageTitle(packageHeading?.(child)||renderPackageLabel(child.course))+table);
    }).join('');
    const info=render(completed?{...order,status:'已完成'}:order,packages,groupedCourses,
      {title:'排课单信息',showStamp:!completed,showCombinedStamp:true});
    const groups=window.orderAnalysisSummary.fieldGroups(order).map(({title,fields})=>{
      const rows=fields.map(([label,text,{compact,attachment,history}={}])=>{
        if(history)return text;
        const shown=attachment&&text&&text!=='--'?`<span class="one-to-one-detail-attachment">♧ ${value(text)}</span>`:value(text);
        return `<div class="one-to-one-detail-field${compact?' is-compact':''}">
          <span class="one-to-one-detail-label">${value(label)}</span><span aria-hidden="true">：</span>
          <span class="one-to-one-detail-value">${shown}</span>
        </div>`;
      }).join('');
      return `<section class="processing-order-detail" aria-label="${title}">
        <header class="processing-order-heading"><h2>${title}</h2></header>
        <div class="one-to-one-detail-fields">${rows}</div>
      </section>`;
    }).join('');
    return `<div class="one-to-one-order-detail">${schedule}${info}${groups}</div>`;
  }

  function renderScheduleCard(order, orders, coursePackages, {showStamp=true}={}) {
    const completed=order.status==='已完成'||order.status==='已完结';
    return `<section class="order-schedule-card${completed?' educator-schedule-completed':''}" aria-label="排课信息">
      <h2 class="legacy-card-title">排课信息${showStamp&&completed&&!order.childOrders?.length?`<span class="educator-completed-stamp" aria-hidden="true"><span>${value(order.status)}</span></span>`:''}</h2>
      <dl class="legacy-status-grid">${renderScheduleStatus(order,orders)}</dl>
      ${completed?`<div class="educator-schedule-completion">${renderCompletion(order,orders,coursePackages)}</div>`:''}
    </section>`;
  }


  function renderTransferRecord(order){
    const seen=new Set();
    const records=(order.childOrders?.length?[order,...order.childOrders]:[order]).flatMap(item=>{
      const reason=item.transferReasons?.length?item.transferReasons.join('、'):item.transferReason||item.transferRequirement;
      const time=item.transferredAt;
      const remark=item.transferRemark;
      const key=JSON.stringify([reason,time,remark]);
      if(!(reason||time||remark)||seen.has(key))return [];
      seen.add(key);
      return [{reason,time,remark}];
    });
    if(!records.length)return '';
    return `<section class="transfer-record-card" aria-label="转交记录"><h3>转交记录</h3>${records.map(({reason,time,remark})=>
      `<dl><div><dt>转交原因</dt><dd>${value(reason)}${remark?`<small>备注：${value(remark)}</small>`:''}</dd></div>
        <div><dt>转交时间</dt><dd>${value(time)}</dd></div></dl>`).join('')}</section>`;
  }

  function renderOneToOneSidebar(order,{change=false,student={}}={}){
    const assignment=window.packageOrderAssignment;
    const children=order.childOrders||[];
    const field=([label,text])=>`<div><small>${label}</small><strong>${value(text)}</strong></div>`;
    const classFields=(children.length?children:[order]).map(child=>{
      const submission=child.submission||{};
      const pack=assignment.packages(child)[0]||{};
      const original=child.change?.original?.[0];
      const name=pack.className||child.className||submission.className||original?.className||
        (pack.courses?.length?assignment.className(submission,pack):child.course);
      const number=pack.classNumber||pack.classNo||child.classNumber||child.classNo||original?.classNumber;
      const teacher=pack.classTeacher||pack.homeroomTeacher||child.classTeacher||child.homeroomTeacher||original?.classTeacher;
      return `<div class="educator-detail-class">${[
        ['班级名称',name?.replace(/-(?:新增|变更)$/,'')],['班级编号',number],['班课班主任',teacher]
      ].map(field).join('')}</div>`;
    }).join('');
    const info={...student,...order.submission?.studentInfo};
    const studentRows=[['学生姓名',info.name||order.submission?.student||order.course?.split('-')[0]]];
    if(!change)studentRows.push(['性别',info.gender],['学生手机',info.phone],['学生微信',info.wechat],['在读学校',info.school]);
    return {classFields,studentFields:studentRows.map(field).join('')};
  }

  function renderSelfClassOrder(order,{supplements=order.supplements||[]}={}) {
    const submission=order.submission||{};
    const draft=submission.selfClass||{};
    const isChange=isSalesClassChange(order);
    const completed=['已完成','已完结'].includes(order.status);
    const completion=order.scheduleCompletion||{};
    const lessons=[...(completion.lessons||[])].sort((a,b)=>
      String(a.date||'').localeCompare(b.date||'')||String(a.time||a.slot||'').localeCompare(b.time||b.slot||''));
    const actualStart=completion.start||lessons[0]?.date;
    const actualEnd=completion.end||lessons.at(-1)?.date;
    const start=completed?(actualStart||submission.start):submission.start;
    const end=completed?(actualEnd||submission.end):submission.end;
    let savedClass;
    try {
      const rows=JSON.parse(localStorage.getItem('teacher-scheduling-v3-self-classes')||'[]');
      savedClass=Array.isArray(rows)?rows.find(row=>row.number&&(row.number===order.classNumber||row.number===order.classNo)||row.name&&(row.name===order.className||row.name===order.course)):null;
    } catch {}
    const display=value=>escapeHtml(value===undefined||value===null||value===''||value==='无'||value==='/'?'--':value);
    const original=order.change?.original?.[0];
    const className=String(order.className||savedClass?.name||original?.className||order.course||'--').replace(/-(?:新增|变更)$/,'');
    const classTeacher=order.classTeacher||savedClass?.teacher||'--';
    const sideField=(label,value)=>`<div class="self-class-detail-side-field"><small>${label}</small><strong>${value==='无'?'无':display(value)}</strong></div>`;
    const pack=submission.packages?.[0];
    const course=submission.courses?.[0];
    const stored=savedClass?.submission?.selfClass||{};
    const catalog=window.prototypeCourseCatalog;
    const [,packageSystem,packageItem]=String(course?.package||original?.package||'').split('-');
    const system=draft.system||stored.system||order.system||pack?.system||course?.system||packageSystem;
    const classFields=(isChange?[
      sideField('自组班名称',className),
      sideField('班级编号',order.classNumber||order.classNo||savedClass?.number||original?.classNumber||original?.classNo),
      sideField('归属事业部',draft.division||stored.division||order.division||pack?.division||course?.division||catalog?.divisionForSystem(system)),
      sideField('课程体系',system),
      sideField('课程项',draft.item||stored.item||order.item||pack?.item||course?.item||packageItem),
      sideField('班型',draft.classType||stored.classType||order.classType||savedClass?.classType||course?.classType||className.match(/(?:^|-)1v\d+(?=$|、)/i)?.[0]?.replace(/^-/,'')),
      sideField('班课班主任',order.classOwner||draft.classOwner||savedClass?.homeroom||order.homeroomTeacher||order.classTeacher||original?.classTeacher||'无')
    ]:[
      sideField('自组班编号',order.classNumber||savedClass?.number),
      sideField('自组班名称',className),
      sideField('报名日期',draft.registrationFrom&&draft.registrationTo?`${draft.registrationFrom} 至 ${draft.registrationTo}`:'--'),
      sideField('开课日期',start),sideField('结课日期',end),
      sideField('最大承载人数',draft.capacity),sideField('开班最低人数',draft.minimum),
      sideField('班级状态',order.classStatus||savedClass?.status||'待排课'),
      sideField('报名状态',order.registrationStatus||savedClass?.registration),
      sideField('班级介绍',draft.introduction),sideField('组班学员要求',draft.studentRequirement),
      sideField('教学目标',draft.learningGoal),sideField('班课班主任',order.classOwner||draft.classOwner||order.homeroomTeacher||'无')
    ]).join('');
    const courses=submission.courses||[];
    const courseRows=courses.map(course=>{
      const discussed=course.teacherDiscussed??course.discussed;
      return `<tr>${[course.subject||course.name,course.board,course.grade,course.module,course.mode,course.campus,course.hours,course.currentTeacher||course.teacher,
        typeof discussed==='boolean'?(discussed?'是':'否'):discussed].map(cell=>`<td>${display(cell)}</td>`).join('')}</tr>`;
    }).join('');
    const students=(Array.isArray(draft.students)&&draft.students.length?draft.students:[submission.student]).filter(Boolean);
    const studentRows=students.map(student=>`<tr><td>${display(student?.name||student)}</td><td>${display(student?.advisor||order.courseAdvisor||order.applicant)}</td><td>${display(student?.homeroom||classTeacher)}</td><td>${display(student?.joinedAt||order.created)}</td></tr>`).join('');
    const field=(label,value)=>`<div class="self-class-detail-fact"><span>${label}</span><b>:</b><strong>${value==='无'?'无':display(value)}</strong></div>`;
    const [{fields:requirementFields}]=window.orderAnalysisSummary.selfClassDetailGroups({submission,supplements});
    const requirements=requirementFields.map(([label,text,options])=>options?.history?text:field(label,text)).join('');
    const statusFields=field('排课单状态',order.status)+field('排课单属性',order.attribute||order.property)+field('发起人',order.applicant);
    const completedRows=lessons.map(lesson=>{
      const teacher=typeof lesson.teacher==='string'&&lesson.teacherLevel
        ?[{name:lesson.teacher,level:lesson.teacherLevel}]:lesson.teacher;
      return `<tr><td>${value([lesson.date,lesson.time||lesson.slot].filter(Boolean).join(' '))}</td><td>${value(lesson.course)}</td>
        <td>${teacherCell(teacher)}</td><td>${value(lesson.mode)}</td><td>${value(lesson.location||lesson.campus)}</td>
        <td>${value(lesson.hours??lesson.durationHours)}</td></tr>`;
    }).join('');
    const completionTable=`<div class="self-class-detail-table-scroll self-class-completion-table" tabindex="0" role="region" aria-label="已排课节"><table aria-label="已排课节">
      <thead><tr>${['上课时间','课程','授课老师','授课模式','上课地点','消耗课时'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${completedRows||'<tr><td colspan="6">暂无课程时间记录</td></tr>'}</tbody></table></div>`;
    const level=order.packageLevel||submission.packages?.[0]?.packageLevel||draft.teacherLevel||savedClass?.level;
    const badge=['明星','金牌'].includes(level)?`<em data-level="${level}"><span aria-hidden="true">◆</span>${level}</em>`:'';
    const stamp=completed?'已完成':order.status==='处理中'?'处理中':'';
    const content=`
      <section class="self-class-detail-card" aria-label="课程信息"><header>课程信息 ${badge}
        ${stamp?`<span aria-hidden="true" class="self-class-status-stamp" data-status="${stamp}"><span>${stamp}</span></span>`:''}</header><div class="self-class-detail-card-body">
        <div class="self-class-detail-course-meta">${[['归属事业部',draft.division],['课程体系',draft.system],['课程项',draft.item],['班型',draft.classType]].map(([label,value])=>`<div><small>${label}</small><strong>${display(value)}</strong></div>`).join('')}</div>
        <h3>包含课程</h3><div class="self-class-detail-table-scroll"><table><thead><tr>${['科目','考试局','年级','模块','授课模式','校区','课时','当前授课老师','老师时间是否已沟通'].map(label=>`<th>${label}</th>`).join('')}</tr></thead><tbody>${courseRows||'<tr><td colspan="9">暂无课程</td></tr>'}</tbody></table></div>
      </div></section>
      <section class="self-class-detail-card" aria-label="学生列表"><header>学生列表</header><div class="self-class-detail-card-body"><div class="self-class-detail-table-scroll"><table><thead><tr><th>学生姓名</th><th>课程顾问</th><th>专属班主任</th><th>加入时间</th></tr></thead><tbody>${studentRows||'<tr><td colspan="4">暂无学生</td></tr>'}</tbody></table></div></div></section>
      ${completed?`<section class="self-class-detail-card" aria-label="排课信息"><header>排课信息</header>
        <div class="self-class-detail-card-body self-class-detail-facts">
          <div class="self-class-detail-fact-row">${field('开课日期',actualStart)}${field('结课日期',actualEnd)}</div>
          ${completionTable}
        </div>
      </section>`:''}
      <section class="self-class-detail-card" aria-label="排课单信息"><header>排课单信息</header>
        <div class="self-class-detail-card-body self-class-detail-facts">
          <div class="self-class-detail-fact-row">${statusFields}</div>
          ${order.status==='已驳回'?field('驳回原因',order.rejectReason):''}
        </div>
      </section>
      <section class="self-class-detail-card" aria-label="排课要求"><header>排课要求</header>
        <div class="self-class-detail-card-body self-class-detail-facts self-class-detail-requirements">${requirements}</div>
      </section>`;
    return {classFields,content};
  }
  function renderPresetClassOrder(order) {
    const submission=order.submission||{};
    const info=submission.presetClass||submission.selfClass||{};
    const extra=submission.extra||{};
    const courses=submission.courses||[];
    const first=courses[0]||{};
    const classType=info.classType||order.classType||first.classType;
    const item=info.item||first.item;
    const sideField=([label,text])=>`<div class="self-class-detail-side-field"><small>${label}</small><strong>${value(text)}</strong></div>`;
    const classFields=[
      ['预设班编号',order.classNumber||order.classNo||info.number],['预设班名称',order.className||info.name||order.course],
      ['报名日期',[info.registrationFrom,info.registrationTo].filter(Boolean).join(' 至 ')],
      ['开课日期',submission.start],['结课日期',submission.end],
      ['最大承载人数',info.capacity],['开班最低人数',info.minimum],
      ['班级介绍',info.introduction],['教学目标',info.learningGoal],['班课班主任',order.classOwner||info.classOwner||order.classTeacher]
    ].map(sideField).join('');
    const rows=courses.map(course=>`<tr>${[course.item||item,course.classType||classType,course.subject||course.name,
      course.board,course.grade,course.mode,course.campus,course.hours].map(text=>`<td>${value(text)}</td>`).join('')}</tr>`).join('');
    const fact=(label,text)=>`<div class="self-class-detail-fact"><span>${label}</span><b>：</b><strong>${value(text)}</strong></div>`;
    const stamp=['处理中','已完成'].includes(order.status)?`<span aria-hidden="true" class="self-class-status-stamp" data-status="${order.status}"><span>${order.status}</span></span>`:'';
    const summary=window.orderAnalysisSummary;
    const requirements=summary.historyMarkup('排课要求',{
      text:submission.originalTimeRequirement??(submission.requirement||info.description),
      supplements:order.supplements||[],showImages:true
    });
    const content=`
      <section class="self-class-detail-card" aria-label="课程信息"><header>课程信息 ${stamp}</header><div class="self-class-detail-card-body">
        <div class="self-class-detail-course-meta">${[['归属事业部',info.division||first.division],['课程体系',info.system||first.system],['课程项',item],['班型',classType]].map(sideField).join('')}</div>
        <h3>包含课程</h3><div class="self-class-detail-table-scroll"><table><thead><tr>${['课程项','班型','科目','考试局','年级','授课模式','校区','课时'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows||'<tr><td colspan="8">暂无课程</td></tr>'}</tbody></table></div>
      </div></section>
      <section class="self-class-detail-card" aria-label="排课单详情"><header>排课单详情</header>
        <div class="self-class-detail-card-body self-class-detail-facts self-class-detail-requirements">
          <div class="self-class-detail-fact-row">${fact('排课单状态',order.status)}${fact('排课单属性',order.attribute||order.property)}${fact('发起人',order.applicant)}</div>
          <div class="self-class-detail-fact-row">${fact('开课日期',submission.start)}${fact('结课日期',submission.end)}</div>
          ${fact('要求时间',submission.time)}
          ${requirements}
          ${fact('课程备注',extra.courseNote||info.notes)}
          ${extra.vouchers?.length?summary.historyMarkup('凭证',{attachments:extra.vouchers,showImages:true}):fact('凭证',submission.credential||'无')}
        </div>
      </section>`;
    return {classFields,content};
  }
  window.processingOrderDetail = { renderPackageLabel, renderChangeLessonTable, renderChangeReasons, renderTransferRecord, renderOneToOneSidebar, usesNewOneToOneDetail, renderNewOneToOneDetail, renderSelfClassOrder, renderPresetClassOrder, render, renderScheduleCard, renderScheduleStatus, renderCompletion, isSalesClassChange, usesStyledChangeLayout, renderClassChange, renderChangeAnalysis, nonTeacherChangeTypes, sourceCourseValues, renderSourceCourseTable, readSourceCourseEdits, sourceCourseSnapshot, originalNewOrder, originalCourseKey, originalCourseEntries, renderOriginalCourseInfo, isSelfClassOrder, submittedCourses };
})();
