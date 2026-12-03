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

  function render(order, packages) {
    const status = [['排课单状态', order.status], ['排课单属性', order.attribute || order.property], ['发起人', order.applicant]];
    const summary = status.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + escapeHtml(display(value)) + '</dd></div>').join('');
    return '<section class="processing-order-detail" aria-label="排课单详情">'
      + '<header class="processing-order-heading"><h2>排课单详情</h2><span class="processing-order-stamp" aria-hidden="true">处理中</span></header>'
      + '<dl class="processing-order-status">' + summary + '</dl>'
      + renderCourseTable(order, packages) + '</section>';
  }

  const value = text => escapeHtml(display(text));

  function renderScheduleStatus(order, orders) {
    const handlers=[...new Set(orders.map(item=>item.handler).filter(name=>name&&name!=='--'))];
    return [
      ['排课单状态',order.status],['排课单属性',order.attribute||order.property],['发起人',order.applicant],['处理人',handlers.join('、')]
    ].map(([label,text])=>`<div><dt>${label}</dt><dd>${value(text)}</dd></div>`).join('');
  }

  function renderCompletion(order, orders, coursePackages) {
    const records=orders.filter(order=>order.status==='已完成').map(order=>order.scheduleCompletion||{});
    const lessons=records.flatMap(record=>record.lessons||[]).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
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
    return `
      <h3>课程时间</h3>
      <dl class="educator-completion-dates"><div><dt>开课日期</dt><dd>${value(from)}</dd></div><div><dt>结课日期</dt><dd>${value(to)}</dd></div></dl>
      <div class="flow-course-group-scroll educator-completion-table" tabindex="0" role="region" aria-label="已排课节"><table aria-label="已排课节">
      <colgroup><col style="width:12%"><col style="width:15%"><col style="width:25%"><col style="width:14%"><col style="width:14%"><col style="width:20%"></colgroup>
      <thead><tr>${['上课时间','课程','授课老师','授课模式','上课地点','消耗课时'].map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${tableRows}</tbody></table></div>${orderCourses}${noteMarkup}`;
  }

  function renderScheduleCard(order, orders, coursePackages) {
    const completed=order.status==='已完成'||order.status==='已完结';
    return `<section class="order-schedule-card${completed?' educator-schedule-completed':''}" aria-label="排课信息">
      <h2 class="legacy-card-title">排课信息${completed?`<span class="educator-completed-stamp" aria-hidden="true"><span>${value(order.status)}</span></span>`:''}</h2>
      <dl class="legacy-status-grid">${renderScheduleStatus(order,orders)}</dl>
      ${completed?`<div class="educator-schedule-completion">${renderCompletion(order,orders,coursePackages)}</div>`:''}
    </section>`;
  }

  window.processingOrderDetail = { render, renderScheduleCard, renderScheduleStatus, renderCompletion };
})();
