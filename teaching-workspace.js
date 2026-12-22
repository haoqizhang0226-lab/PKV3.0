(() => {
  const byId = id => document.getElementById(id);
  const menu = byId('teachingManageSubmenu');
  const toggle = byId('teachingManageToggle');
  const breadcrumb = byId('teachingBreadcrumb');
  const pages = {
    approval: byId('teachingApprovalPage'),
    scheduleManage: byId('teachingEveningRulePage'),
    schedule: byId('teachingSchedulePage'),
    settings: byId('teachingSettingsPage')
  };
  const pageNames = { approval: '教学排课审批', scheduleManage: '早晚课配置', schedule: '日程管理', settings: '配置中心' };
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
    byId('teachingSchedulePage').setAttribute('aria-label', '日程管理');
    if (selected === 'schedule') setScheduleMode('schedule');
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

  // ===== 早晚课配置：添加/删除早晚课弹窗 + 多选教师 + 首页日程标记 =====
  const ewRuleLabels = { morning: '早课可排', evening: '晚课可排', either: '早或晚可排' };
  const ewSlots = [
    { key: 'morning', time: '08:20-10:20', label: '早课' },
    { key: '', time: '10:30-12:30', label: '' },
    { key: '', time: '13:30-15:30', label: '' },
    { key: '', time: '16:00-18:00', label: '' },
    { key: 'evening', time: '18:30-20:30', label: '晚课' }
  ];
  const ewWeekdays = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
  const ewTeachers = [
    { code: 'VA500009', name: '殷敏', dept: '唯寻西部/唯寻成都/教学部/数学组', campus: '舜元中心', status: '可排', position: '兼职', level: '普通', subject: '通用语境-经济A-AQA-IG-Pre', mode: '线下', gender: '男', style: '可全英文', note: '--' },
    { code: 'VA500019', name: '殷敏', dept: '唯寻西部/唯寻成都/升学规划部', campus: '--', status: '可排', position: '全职', level: '普通', subject: '升学规划', mode: '线上', gender: '女', style: '风趣幽默', note: '--' },
    { code: 'VA500021', name: '殷敏', dept: '唯寻西部/唯寻成都/升学规划部', campus: '--', status: '可排', position: '全职', level: '普通', subject: '暂无', mode: '线上', gender: '女', style: '--', note: '--' },
    { code: 'JZ0254', name: '黄琦', dept: '唯寻西部/唯寻西安/教学部/学科组', campus: '长安国际校区2', status: '可排', position: '兼职', level: '普通', subject: '经济A-AQA-IG-Pre', mode: '线下', gender: '男', style: '可全英文', note: '--' },
    { code: 'VA500024', name: '殷敏', dept: '唯寻西部/唯寻西安/教学部', campus: '--', status: '可排', position: '全职', level: '普通', subject: '暂无', mode: '线上', gender: '男', style: '风趣幽默', note: '--' },
    { code: 'VA600009', name: '殷敏', dept: '唯寻西部/唯寻西安/教学部/潘珺组', campus: '--', status: '可排', position: '全职', level: '普通', subject: '英语语言B-AQA-IAL-G', mode: '线上', gender: '女', style: '--', note: '--' },
    { code: 'JZ0034', name: '潘正莉', dept: '唯寻上海/美联邦课程中心/教学产品中心/课程数学部/数学组', campus: '舜元中心', status: '可排', position: '兼职', level: '普通', subject: '数学-ALEVEL-IG', mode: '线下', gender: '女', style: '循序善诱', note: '--' },
    { code: 'JZ0033', name: '孙帅', dept: '美联邦课程中心', campus: '--', status: '可排', position: '兼职', level: '普通', subject: '物理-ALEVEL', mode: '线上', gender: '男', style: '严格严肃', note: '--' },
    { code: 'JZ0046', name: '赵晓媛', dept: '唯寻上海/美联邦课程中心/教学产品中心/课程数学部/物理组', campus: '舜元中心', status: '可排', position: '兼职', level: '普通', subject: '物理-ALEVEL-IAL', mode: '线下', gender: '女', style: '疑难专家', note: '--' },
    { code: 'JZ0077', name: '祝彦康', dept: '唯寻上海/美联邦课程中心/教学产品中心/课程数学部/数学组', campus: '舜元中心', status: '可排', position: '兼职', level: '普通', subject: '数学-ALEVEL', mode: '线下', gender: '男', style: '温柔耐心', note: '发' },
    { code: 'VA000755', name: '郑扬扬', dept: '唯寻上海/教学部', campus: '雅仕校区', status: '可排', position: '全职', level: '普通', subject: '数学-ALEVEL', mode: '线下/线上', gender: '男', style: '严格严肃', note: '--' }
  ];
  const ewSelected = new Set();      // 首页已选教师
  const ewRuleTeachers = new Set();  // 添加/删除弹窗内已选教师
  const ewRules = window.teacherAvailabilityCalendar.readEarlyLateRules();
  const ewPickerChecked = new Set();
  let ewWeekStart = '2026-12-07';
  let ewRuleMode = 'add';
  let ewPickerContext = 'home';

  const ewDateObj = iso => new Date(iso + 'T00:00:00Z');
  const ewISO = d => d.toISOString().slice(0, 10);
  const ewAddDays = (iso, n) => { const d = ewDateObj(iso); d.setUTCDate(d.getUTCDate() + n); return ewISO(d); };
  const ewMonday = iso => { const d = ewDateObj(iso); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return ewISO(d); };
  const ewWeekdayOf = iso => ewWeekdays[(ewDateObj(iso).getUTCDay() + 6) % 7];
  const ewNames = set => ewTeachers.filter(t => set.has(t.code)).map(t => `${t.name}（${t.code}）`).join('、');

  // 选择教师弹窗：筛选 / 表格 / 多选
  function ewFilterValues() {
    const values = {};
    byId('ewPickerFilters').querySelectorAll('[data-ew-filter]').forEach(el => { values[el.dataset.ewFilter] = (el.value || '').trim(); });
    return values;
  }
  function ewVisibleTeachers() {
    const values = ewFilterValues();
    return ewTeachers.filter(t => Object.entries(values).every(([key, value]) =>
      !value || String(t[key] ?? '').toLowerCase().includes(value.toLowerCase())));
  }
  function updateEwPickerSelection() {
    byId('ewPickerSelected').textContent = `已选 ${ewPickerChecked.size} 位教师`;
    const rows = [...byId('ewPickerRows').querySelectorAll('tr[data-code]')];
    byId('ewPickerSelectAll').checked = rows.length > 0 && rows.every(row => ewPickerChecked.has(row.dataset.code));
  }
  function renderEwPickerRows() {
    const list = ewVisibleTeachers();
    byId('ewPickerRows').innerHTML = list.length ? list.map((t, i) =>
      `<tr data-code="${t.code}"><td class="ew-check"><input type="checkbox" aria-label="选择${t.name}" ${ewPickerChecked.has(t.code) ? 'checked' : ''}></td><td>${i + 1}</td><td>${t.code}</td><td>${t.name}</td><td>${t.level}</td><td>${t.campus}</td><td class="ew-dept">${t.dept}</td><td>${t.position}</td><td>${t.subject}</td><td>${t.status}</td><td>${t.mode}</td><td>${t.gender}</td><td>${t.style === '--' ? '--' : `<span class="ew-style-tag">${t.style}</span>`}</td><td>${t.note}</td><td class="ew-setting">☷</td></tr>`
    ).join('') : '<tr><td colspan="15" class="ew-empty">暂无符合条件的教师</td></tr>';
    const active = Object.values(ewFilterValues()).some(Boolean);
    byId('ewPickerTotal').textContent = active ? `共 ${list.length} 条` : '共 1015 条';
    updateEwPickerSelection();
  }
  function openEwPicker(context) {
    ewPickerContext = context;
    ewPickerChecked.clear();
    (context === 'home' ? ewSelected : ewRuleTeachers).forEach(code => ewPickerChecked.add(code));
    renderEwPickerRows();
    byId('ewPickerBackdrop').hidden = false;
    byId('ewPickerDialog').hidden = false;
  }
  function closeEwPicker() {
    byId('ewPickerBackdrop').hidden = true;
    byId('ewPickerDialog').hidden = true;
  }
  byId('ewPickerRows').addEventListener('change', event => {
    const box = event.target.closest('input[type="checkbox"]');
    const row = box?.closest('tr[data-code]');
    if (!row) return;
    if (box.checked) ewPickerChecked.add(row.dataset.code);
    else ewPickerChecked.delete(row.dataset.code);
    updateEwPickerSelection();
  });
  byId('ewPickerSelectAll').addEventListener('change', event => {
    byId('ewPickerRows').querySelectorAll('tr[data-code]').forEach(row => {
      if (event.target.checked) ewPickerChecked.add(row.dataset.code);
      else ewPickerChecked.delete(row.dataset.code);
      row.querySelector('input[type="checkbox"]').checked = event.target.checked;
    });
    updateEwPickerSelection();
  });
  byId('ewPickerQuery').addEventListener('click', renderEwPickerRows);
  byId('ewPickerReset').addEventListener('click', () => {
    byId('ewPickerFilters').querySelectorAll('[data-ew-filter]').forEach(el => { el.value = ''; });
    renderEwPickerRows();
  });
  byId('ewPickerClose').addEventListener('click', closeEwPicker);
  byId('ewPickerCancel').addEventListener('click', closeEwPicker);
  byId('ewPickerBackdrop').addEventListener('click', closeEwPicker);
  byId('ewPickerConfirm').addEventListener('click', () => {
    const chosen = new Set(ewPickerChecked);
    if (ewPickerContext === 'home') {
      ewSelected.clear();
      chosen.forEach(code => ewSelected.add(code));
      byId('ewHomeTeacher').value = ewNames(ewSelected);
      renderEwSchedules();
      if (chosen.size) toast(`已选择 ${chosen.size} 位老师，日程已展示`);
    } else {
      ewRuleTeachers.clear();
      chosen.forEach(code => ewRuleTeachers.add(code));
      byId('ewRuleTeacher').value = ewNames(ewRuleTeachers);
    }
    closeEwPicker();
  });

  // 首页：查询条件 / 选择老师抽屉 / 周切换 / 日程宽表
  const ewDefaultPeriods = '08:20-10:20;10:30-12:30;13:30-15:30;16:00-18:00;18:30-20:30';
  const ewEmptyQuery = () => ({ start: '', end: '', weekday: '', periods: '' });
  let ewHomeQuery = ewEmptyQuery();
  const ewShortWeekday = iso => ewWeekdayOf(iso).replace('星期', '周');
  function ewGridDays() {
    const start = ewHomeQuery.start || ewWeekStart;
    let end = ewHomeQuery.end || ewAddDays(start, 13);
    if (end < start) end = start;
    const days = [];
    let cursor = start, guard = 0;
    while (cursor <= end && guard++ < 31) {
      if (!ewHomeQuery.weekday || ewWeekdayOf(cursor) === ewHomeQuery.weekday) days.push(cursor);
      cursor = ewAddDays(cursor, 1);
    }
    return days;
  }
  function ewGridSlots() {
    const raw = (ewHomeQuery.periods || '').split(';').map(item => item.trim()).filter(Boolean);
    const list = ewSlots.filter(slot => raw.includes(slot.time));
    return list.length ? list : ewSlots;
  }
  function ewShiftWeek(delta) {
    ewWeekStart = ewAddDays(ewWeekStart, delta * 7);
    if (ewHomeQuery.start && ewHomeQuery.end) {
      ewHomeQuery.start = ewAddDays(ewHomeQuery.start, delta * 7);
      ewHomeQuery.end = ewAddDays(ewHomeQuery.end, delta * 7);
      byId('ewHomeStartDate').value = ewHomeQuery.start;
      byId('ewHomeEndDate').value = ewHomeQuery.end;
    }
    renderEwSchedules();
  }
  byId('ewChooseTeacher').addEventListener('click', () => openEwPicker('home'));
  document.querySelectorAll('.ew-home-date').forEach(input => {
    input.addEventListener('focus', () => { input.type = 'date'; });
    input.addEventListener('blur', () => { if (!input.value) input.type = 'text'; });
  });
  byId('ewPrevWeek').addEventListener('click', () => ewShiftWeek(-1));
  byId('ewNextWeek').addEventListener('click', () => ewShiftWeek(1));
  byId('ewHomeFilters').addEventListener('submit', event => {
    event.preventDefault();
    const start = byId('ewHomeStartDate').value;
    const end = byId('ewHomeEndDate').value;
    if (start && end && end < start) return toast('结束日期不能早于开始日期');
    ewHomeQuery = {
      start, end,
      weekday: byId('ewHomeWeekday').value,
      periods: byId('ewHomePeriods').value
    };
    if (start) ewWeekStart = ewMonday(start);
    renderEwSchedules();
    if (!ewSelected.size) toast('请先选择教师');
  });
  byId('ewHomeFilters').addEventListener('reset', () => {
    requestAnimationFrame(() => {
      ewHomeQuery = ewEmptyQuery();
      ewSelected.clear();
      byId('ewHomeTeacher').value = '';
      renderEwSchedules();
    });
  });
  function ewLessonText(code, date, slot) {
    const index = ewTeachers.findIndex(t => t.code === code);
    if (index !== 0 || slot.key !== 'morning' || Number(date.slice(8, 10)) !== 10) return '';
    return '<span class="ew-lesson-text">舜元中心</span>';
  }
  function ewRuleMark(code, slot, date) {
    const rule = ewRules.get(`${code}|${date}`);
    if (rule === 'morning' && slot.key === 'morning') return '<span class="ew-mark" data-rule="morning">早课可排</span>';
    if (rule === 'evening' && slot.key === 'evening') return '<span class="ew-mark" data-rule="evening">晚课可排</span>';
    if (rule === 'either' && (slot.key === 'morning' || slot.key === 'evening')) return '<span class="ew-mark" data-rule="either">'+ewRuleLabels.either+'</span>';
    return '';
  }
  const ewWeekbar = document.querySelector('#teachingEveningRulePage .teaching-evening-weekbar');
  const ewEmptyState = (first, second) => `<div class="teaching-schedule-result ew-empty-state"><p>${first}</p><p>${second}</p></div>`;
  function renderEwSchedules() {
    const area = byId('ewScheduleArea');
    const days = ewGridDays();
    byId('ewWeekLabel').textContent = days.length ? `${days[0]} 至 ${days[days.length - 1]}` : `${ewWeekStart} 至 ${ewAddDays(ewWeekStart, 6)}`;
    byId('ewSelectedCount').textContent = `已选 ${ewSelected.size} 位老师`;
    if (!ewSelected.size) {
      ewWeekbar.hidden = true;
      area.innerHTML = ewEmptyState('您还未选择教师和日期，', '请在上方选择您需要查询的教师和日期进行查询～');
      return;
    }
    if (!days.length) {
      ewWeekbar.hidden = true;
      area.innerHTML = ewEmptyState('所选日期与星期条件下没有可查询的日期，', '请调整日期或星期后重新查询～');
      return;
    }
    ewWeekbar.hidden = false;
    const slots = ewGridSlots();
    const legend = '<div class="ew-grid-legend"><span><i class="ew-legend-dot leave"></i>休假</span><span><i class="ew-legend-dot booked"></i>已排</span><span><i class="ew-legend-dot free"></i>可排</span></div>';
    const head = `<thead><tr><th class="ew-grid-teacher-head">教师名称</th><th class="ew-grid-slot-head"><span class="ew-grid-slash"></span><span class="ew-slash-left">时间段</span><span class="ew-slash-right">日期</span></th>${days.map(d => `<th class="ew-grid-date">${d}<small>(${ewShortWeekday(d)})</small></th>`).join('')}</tr></thead>`;
    const body = ewTeachers.filter(t => ewSelected.has(t.code)).map((t, ti) => {
      const label = `<td class="ew-grid-teacher" rowspan="${slots.length}"><b>${t.name}(${t.code})</b><span class="ew-grid-hours"><span class="ew-hours-done">0.00</span><span class="ew-hours-sep"> / </span><span class="ew-hours-total">${ti === 0 ? '291.00' : '320.00'}</span></span></td>`;
      return slots.map((slot, si) => `<tr>${si === 0 ? label : ''}<td class="ew-grid-slot">${slot.time.replace('-', ' ~ ')}</td>${days.map(d => `<td class="ew-grid-cell">${ewLessonText(t.code, d, slot)}${ewRuleMark(t.code, slot, d)}</td>`).join('')}</tr>`).join('');
    }).join('');
    area.innerHTML = `${legend}<div class="ew-grid-wrap"><table class="ew-grid">${head}<tbody>${body}</tbody></table></div>`;
  }

  // 添加 / 删除早晚课弹窗
  function syncEwBatch() {
    const batch = byId('ewBatch').checked;
    byId('ewDateRange').hidden = !batch;
    byId('ewDateSingle').hidden = batch;
    byId('ewWeekdayField').hidden = !batch;
  }
  function openEwRuleDialog(mode) {
    ewRuleMode = mode;
    byId('ewRuleTitle').textContent = mode === 'add' ? '添加早晚课' : '删除早晚课';
    if (!ewRuleTeachers.size && ewSelected.size) ewSelected.forEach(code => ewRuleTeachers.add(code));
    byId('ewRuleTeacher').value = ewNames(ewRuleTeachers);
    byId('ewRuleBackdrop').hidden = false;
    byId('ewRuleDialog').hidden = false;
    syncEwBatch();
  }
  function closeEwRuleDialog() {
    byId('ewRuleBackdrop').hidden = true;
    byId('ewRuleDialog').hidden = true;
  }
  byId('ewAddRule').addEventListener('click', () => openEwRuleDialog('add'));
  byId('ewRemoveRule').addEventListener('click', () => openEwRuleDialog('remove'));
  byId('ewRuleChoose').addEventListener('click', () => openEwPicker('rule'));
  byId('ewBatch').addEventListener('change', syncEwBatch);
  byId('ewRuleClose').addEventListener('click', closeEwRuleDialog);
  byId('ewRuleCancel').addEventListener('click', closeEwRuleDialog);
  byId('ewRuleBackdrop').addEventListener('click', closeEwRuleDialog);
  document.querySelectorAll('.ew-date-text').forEach(input => {
    input.addEventListener('focus', () => { input.type = 'date'; });
    input.addEventListener('blur', () => { if (!input.value) input.type = 'text'; });
  });
  byId('ewRuleConfirm').addEventListener('click', () => {
    const codes = [...ewRuleTeachers];
    if (!codes.length) return toast('请先选择教师');
    const rule = byId('ewRuleType').value;
    if (!rule) return toast('请选择早晚课规则');
    const batch = byId('ewBatch').checked;
    let dates = [];
    if (batch) {
      const start = byId('ewStartDate').value || ewWeekStart;
      const end = byId('ewEndDate').value || ewAddDays(start, 6);
      if (end < start) return toast('结束日期不能早于开始日期');
      const weekday = byId('ewWeekday').value;
      let cursor = start, guard = 0;
      while (cursor <= end && guard++ < 90) {
        if (!weekday || ewWeekdayOf(cursor) === weekday) dates.push(cursor);
        cursor = ewAddDays(cursor, 1);
      }
      if (!dates.length) return toast('所选星期在日期范围内没有匹配日期');
    } else {
      const single = byId('ewSingleDate').value;
      if (!single) return toast('请选择日期');
      dates = [single];
    }
    if (ewRuleMode === 'add') {
      codes.forEach(code => dates.forEach(date => ewRules.set(`${code}|${date}`, rule)));
      codes.forEach(code => ewSelected.add(code));
      toast(`已为 ${codes.length} 位老师添加「${ewRuleLabels[rule]}」`);
    } else {
      let removed = 0;
      codes.forEach(code => dates.forEach(date => {
        const key = `${code}|${date}`;
        if (ewRules.get(key) === rule) { ewRules.delete(key); removed++; }
      }));
      toast(removed ? `已删除 ${removed} 条早晚课规则` : '所选日期内没有该规则');
    }
    window.teacherAvailabilityCalendar.saveEarlyLateRules(ewRules);
    ewWeekStart = ewMonday(dates[0]);
    ewHomeQuery = ewEmptyQuery();
    byId('ewHomeStartDate').value = '';
    byId('ewHomeEndDate').value = '';
    byId('ewHomeWeekday').value = '';
    byId('ewHomePeriods').value = ewDefaultPeriods;
    byId('ewHomeTeacher').value = ewNames(ewSelected);
    closeEwRuleDialog();
    renderEwSchedules();
  });
  renderEwSchedules();
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!byId('ewPickerDialog').hidden) closeEwPicker();
    else if (!byId('ewRuleDialog').hidden) closeEwRuleDialog();
  });

  const {approvalSources,approvalTypeLabels,approvalSchedules,records:allApprovals,sourceLabel,typeLabel,typeLabels,teacherLabel,studentLabel,firstDate:approvalFirstDate,decide,watches}=window.schedulingApprovals;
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
      ['status', byId('teachingApprovalStatus').value],
      ['result', byId('teachingApprovalResult').value]
    ];
    const applicant = byId('teachingApprovalApplicant').value.trim();
    const teacherQuery = byId('teachingApprovalTeacherFilter').value.trim().toLowerCase().replace(/[()]/g, character=>character==='('? '（':'）');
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
    const records = allApprovals();
    const pending = records.filter(record => record.status === '待审批').length;
    const badge = byId('teachingPendingApprovalCount');
    badge.textContent = pending;
    badge.hidden = pending === 0;
    badge.setAttribute('aria-label', pending + ' 条待审批');
    const visible = records.filter(record =>
      fields.every(([key, value]) => !value || (key==='type'?typeLabels(record).includes(value):(key==='source'?sourceLabel(record):record[key])===value)) &&
      (!teacherQuery || teacherLabel(record).toLowerCase().includes(teacherQuery)) &&
      (!subject || record.subject.includes(subject)) &&
      (!applicant || record.applicant.includes(applicant)) &&
      (!reviewer || record.reviewer.includes(reviewer)) &&
      inDateRange(record.appliedAt, appliedFrom, appliedTo) &&
      inDateRange(record.reviewedAt, reviewedFrom, reviewedTo)
    );
    approvalRows.replaceChildren();
    for (const record of visible) {
      const row = document.createElement('tr');
      for (const key of ['source', 'type', 'teacher', 'classType', 'subject', 'applicant', 'appliedAt', 'status', 'result', 'reviewer', 'reviewedAt']) {
        const cell = document.createElement('td');
        cell.textContent = key==='source'?sourceLabel(record):key==='type'?typeLabels(record).join('、'):key==='teacher'?teacherLabel(record):record[key];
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
    byId('teachingApprovalDialog').classList.toggle('is-rejecting',enabled);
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
    const mode=detail.mode||(String(record.subject||'').split('-').at(-1)==='线上'?'线上':String(record.subject||'').endsWith('OMO')?'OMO':'线下');
    const sessions=detail.sessions??(demo?.sessions||[]).map(([date,time,className,campus,hours,conflict])=>({date,time,course:record.subject,className,mode,campus:mode==='线上'?'—':campus,hours:Number(hours),conflict}));
    const teacher=teacherLabel(record);
    const firstDate=approvalFirstDate(record);
    const availability=(detail.availability??(record.orderKey?[{teacher,weeks:[]}]:demoApprovalAvailability(teacher,firstDate,record.appliedAt)))
      .map(entry=>({...entry,capturedAt:window.teacherAvailabilityCalendar.formatCapturedAt(entry.capturedAt)?entry.capturedAt:record.appliedAt}));
    return {sessions,teacher,firstDate,availability,mode,campus:detail.campus||sessions[0]?.campus||(record.orderKey||mode==='线上'?'':'雅仕校区'),
      hours:detail.hours??(record.orderKey?null:sessions.length?sessions.reduce((sum,lesson)=>sum+lesson.hours,0):2),
      requirement:detail.requirement||(record.orderKey?'':'优先安排在学生与老师均有空的时段，请核实首课时间。'),
      schedulingStatus:detail.schedulingStatus??demo?.schedulingStatus,
      subjectApprovalStatus:detail.subjectApprovalStatus??demo?.subjectApprovalStatus,
      overloadDates:detail.overloadDates,campusTrips:detail.campusTrips};
  }
  function showApprovalAvailability(entries,index=0){
    const buttons=Array.from(teacherOptions.querySelectorAll('button'));
    buttons.forEach((button,position)=>button.setAttribute('aria-pressed',String(position===index)));
    const {weeks,slots,capturedAt}=entries[index]||{};
    const calendar=window.teacherAvailabilityCalendar;
    const weekRows=weeks??calendar.weeksFromDays(slots||[]);
    const host=byId('teachingApprovalSlots');
    if(embeddedApprovalId){
      host.replaceChildren();
      host.classList.add('teaching-approval-day-list');
      for(const day of weekRows.flat().filter(day=>day?.times?.length)){
        const [row,content]=approvalDayRow(day.date);
        for(const time of day.times)content.append(approvalTimeChip(time));
        host.append(row);
      }
      if(!host.children.length)host.textContent='暂无可排时段';
    }else host.innerHTML=calendar.render({weeks:weekRows,capturedAt}).markup;
  }
  function approvalTimeChip(time){
    const chip=document.createElement('span');
    chip.className='teaching-approval-time-chip';
    chip.textContent=time||'—';
    return chip;
  }
  function approvalDayRow(date){
    const row=document.createElement('div');
    const day=document.createElement('time');
    day.dateTime=date||'';
    const parsed=new Date(`${date}T00:00:00Z`);
    const weekday=Number.isNaN(parsed.valueOf())?'':parsed.toLocaleDateString('zh-CN',{weekday:'short',timeZone:'UTC'});
    day.textContent=weekday?`${date}(${weekday})`:date||'—';
    const content=document.createElement('div');
    content.className='teaching-approval-day-slots';
    row.append(day,content);
    return [row,content];
  }
  function renderApprovalFacts(record,detail){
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
    add('审批来源',sourceLabel(record));
    add('授课老师',teacherLabel(record));
    if(embeddedApprovalId)add('学生姓名',studentLabel(record));
    add('课程名称',record.subject,Boolean(embeddedApprovalId));
    if(!embeddedApprovalId)add('学生姓名',studentLabel(record));
    add('开课日期',detail.firstDate);
    add('课时',detail.hours==null||detail.hours===''?'—':detail.hours+'课时');
    add('授课模式 / 校区',detail.mode==='线上'?'线上':`${detail.mode||'—'} / ${detail.campus||'—'}`,true);
    add('排课时间要求',detail.requirement,true);
    if(record.reason)add('申请原因',record.reason,true);
  }
  function approvalOverloadDays(detail){
    const hoursByDate=new Map();
    for(const {date,hours} of detail.sessions){
      if(date&&hours!=null&&hours!==''&&Number.isFinite(Number(hours))){
        hoursByDate.set(date,(hoursByDate.get(date)||0)+Number(hours));
      }
    }
    const dates=detail.overloadDates??[...hoursByDate].filter(([,hours])=>hours>8).map(([date])=>date);
    return [...new Set(dates.filter(Boolean))].sort().map(date=>({date,hours:hoursByDate.get(date)}));
  }
  function approvalCampusTrips(detail){
    if(detail.campusTrips)return detail.campusTrips;
    const daily=new Map();
    for(const lesson of detail.sessions){
      if(!daily.has(lesson.date))daily.set(lesson.date,[]);
      daily.get(lesson.date).push(lesson);
    }
    return [...daily].flatMap(([date,lessons])=>{
      const atCampus=lessons.filter(lesson=>lesson.mode!=='线上'&&lesson.campus&&lesson.campus!=='—').sort((a,b)=>a.time.localeCompare(b.time));
      const route=atCampus.filter((lesson,index)=>!index||lesson.campus!==atCampus[index-1].campus);
      return route.length>2?[{date,times:atCampus.map(lesson=>lesson.time),path:route.map(lesson=>lesson.campus)}]:[];
    });
  }
  const teacherApprovalTypes=[approvalTypeLabels.科目状态,approvalTypeLabels.排课状态,approvalTypeLabels.诊断];
  const workloadApprovalTypes=[approvalTypeLabels.单日排课超8小时,approvalTypeLabels.当前跑校区超1次];
  const approvalGroup=type=>teacherApprovalTypes.includes(type)?'teacher':workloadApprovalTypes.includes(type)?'workload':type;
  function approvalContextEntries(record,detail){
    const group=approvalGroup(typeLabel(record));
    const related=record.orderKey?allApprovals().filter(item=>item.id!==record.id&&item.orderKey===record.orderKey&&
      item.courseId===record.courseId&&item.teacher===record.teacher&&sourceLabel(item)===sourceLabel(record)&&
      (record.requestId?item.requestId===record.requestId:!item.requestId&&record.appliedAt&&item.appliedAt===record.appliedAt&&
        ['teacher','workload'].includes(group)&&approvalGroup(typeLabel(item))===group)):[];
    const entries=new Map();
    for(const item of [record,...related]){
      const info=item===record?detail:approvalDetail(item);
      for(const type of typeLabels(item))if(!entries.has(type))entries.set(type,{type,detail:info,record:item});
    }
    return [...entries.values()];
  }
  function approvalContextText(type,detail){
    if(type===approvalTypeLabels.排课状态)return ['当前状态',detail.schedulingStatus||'—'];
    if(type===approvalTypeLabels.科目状态)return ['当前状态',detail.subjectApprovalStatus||'需审批'];
    if(type===approvalTypeLabels.试听)return ['当前状态','试听需直属主管审批'];
    if(type===approvalTypeLabels.诊断)return ['当前状态','诊断需审批'];
    if(type===approvalTypeLabels.今明两天紧急课)return ['审批提示','今明两天紧急排课需审批'];
    if(type===approvalTypeLabels.单日排课超8小时){
      const days=approvalOverloadDays(detail).map(({date,hours})=>`${date} ${hours==null?'总课时未记录':`共排${hours.toLocaleString('zh-CN',{maximumFractionDigits:2,useGrouping:false})}课时`}`);
      return ['超8小时日期',...(days.length?days:['—'])];
    }
    if(type===approvalTypeLabels.当前跑校区超1次){
      const paths=approvalCampusTrips(detail).map(trip=>`${trip.date} ${trip.path.join(' → ')}`);
      return ['',...(paths.length?paths:['暂无跑校区路径'])];
    }
    return null;
  }
  function renderApprovalContext(entries){
    const context=byId('teachingApprovalContext');
    const groups=Map.groupBy(entries,({type})=>approvalGroup(type));
    const cards=[...groups].flatMap(([group,items])=>{
      const order=group==='teacher'?teacherApprovalTypes:workloadApprovalTypes;
      items.sort((a,b)=>order.indexOf(a.type)-order.indexOf(b.type));
      return items;
    }).map(({type,detail,record})=>{
      const section=document.createElement('section');
      section.className='teaching-approval-details teaching-approval-context-card';
      const title=document.createElement('h3');
      title.textContent=type;
      const list=document.createElement('ul');
      const status=record.status==='已审批'?record.result:record.status;
      const [label,...values]=approvalContextText(type,detail)||['审批状态',status||'—'];
      const lines=embeddedApprovalId||!label?values:[values.join('、')];
      for(const value of lines){
        const row=document.createElement('li');
        if(label&&!embeddedApprovalId){
          const key=document.createElement('span');
          key.className='teaching-approval-context-label';
          key.textContent=label+'：';
          row.append(key);
        }
        row.append(value);
        list.append(row);
      }
      section.append(title,list);
      return section;
    });
    context.replaceChildren(...cards);
    context.hidden=!cards.length;
  }
  function renderApprovalDetail() {
    const record = selectedApproval;
    const detail=approvalDetail(record);
    if(embeddedApprovalId){
      byId('teachingApprovalDialogTitle').textContent='排课审批';
      byId('teachingApprovalClose').setAttribute('aria-label','返回审批列表');
    }
    renderApprovalFacts(record,detail);
    const contextEntries=approvalContextEntries(record,detail);
    renderApprovalContext(contextEntries);
    const workloadEntries=contextEntries.filter(({type})=>workloadApprovalTypes.includes(type));
    approvalSchedule.hidden=!workloadEntries.length;
    approvalAvailability.hidden=!contextEntries.some(({type})=>!workloadApprovalTypes.includes(type));
    const reviewed=[...new Map(contextEntries.map(({record})=>[record.id,record])).values()].filter(item=>item.status==='已审批');
    approvalOutcome.hidden=!reviewed.length;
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
    const rows = byId('teachingApprovalScheduleRows');
    rows.replaceChildren();
    const visibleSessions=[...new Map(workloadEntries.flatMap(({detail})=>detail.sessions).map(lesson=>[
      JSON.stringify([lesson.date,lesson.time,lesson.course,lesson.className,lesson.campus]),lesson
    ])).values()].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    if(embeddedApprovalId){
      const teacherName=byId('teachingApprovalScheduleTeacher');
      teacherName.hidden=false;
      teacherName.textContent=detail.teacher;
      const days=byId('teachingApprovalScheduleDays');
      days.hidden=false;
      days.replaceChildren();
      for(const {date,time,mode,campus,conflict} of visibleSessions){
        const [row,content]=approvalDayRow(date);
        content.classList.add('teaching-approval-scheduled-session');
        content.classList.toggle('is-conflict',Boolean(conflict));
        content.append(approvalTimeChip(time));
        for(const value of [mode,mode==='线上'?'':campus]){
          const span=document.createElement('span');
          span.textContent=value||'';
          content.append(span);
        }
        days.append(row);
      }
      if(!visibleSessions.length)days.textContent='暂无已生成的预排课节';
    }
    for (const {date,time,mode,campus,hours,conflict} of visibleSessions) {
      const row = document.createElement('tr');
      row.classList.toggle('is-conflict',Boolean(conflict));
      for (const value of [date,time,mode,mode==='线上'?'—':campus,hours]) {
        const cell = document.createElement('td');
        cell.textContent = value ?? '—';
        row.append(cell);
      }
      rows.append(row);
    }
    if(!visibleSessions.length&&!approvalSchedule.hidden){
      const row=rows.insertRow();
      const cell=row.insertCell();
      cell.colSpan=5;
      cell.textContent='暂无已生成的预排课节';
    }
    approvalOutcome.replaceChildren();
    for(const item of reviewed){
      const group=document.createElement('div');
      group.className='teaching-approval-outcome-group';
      const fields=[['审批结果',item.result],['审批人',item.reviewer],['审批时间',item.reviewedAt]];
      if(item.result==='驳回')fields.push(['驳回原因',item.rejectReason]);
      for(const [label,value] of fields){
        const row=document.createElement('div');
        const key=document.createElement('span');
        const content=document.createElement('span');
        key.textContent=label+'：';
        content.textContent=value||'--';
        if(label==='审批结果')content.className=item.result==='通过'?'teaching-approval-pass':'teaching-approval-reject';
        row.append(key,content);
        group.append(row);
      }
      approvalOutcome.append(group);
    }
  }
  function closeApproval() {
    approvalDialog.hidden = true;
    approvalBackdrop.hidden = true;
    if(embeddedApprovalId){
      window.parent.postMessage({type:'ding-approval-close'},location.protocol==='file:'?'*':location.origin);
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
