window.homeroomRenewalForm = (() => {
  const { divisionForSystem, catalogFor, planPackageHeading,
    consultProgressField, consultStudentLevels: levels, consultCampuses: campuses } = window.prototypeCourseCatalog;
  const levelPicker = window.teacherLevelPicker;
  const originalSubject = '原科目续排';
  const newSubject = '新科目预排';
  const students = ['授课反馈产品验收', '刘大礼', '陈同学'];
  const alevel = '英联邦-英联邦学科-ALEVEL-1v1';
  const gcse = '英联邦-英联邦学科-GCSE-1v1';
  const ielts = '英联邦-英联邦学科-雅思-1V1';
  const history = {
    [students[0]]: {
      [alevel]: { hours: 234, courses: {
        'ALEVEL-计算机-AQA-线上': ['李春玲', '常竞文'],
        'ALEVEL-生物-OCR-线下': ['李春玲'],
        'ALEVEL-高数-WJEC-线上': ['出师签约测试5'],
        'ALEVEL-会计-EDX-线下': ['李春玲']
      }},
      [gcse]: { hours: 65, courses: { 'GCSE-数学-CAIE-线上': ['李春玲'] } }
    },
    [students[1]]: { [ielts]: { hours: 25, courses: { '雅思-听力-线下': ['李春玲'], '雅思-阅读-线上': ['常竞文'] } } },
    [students[2]]: { [alevel]: { hours: 24, courses: { 'ALEVEL-数学-CAIE-线下': ['常竞文'] } } }
  };
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const blankHistoryRow = () => ({ course: '', hours: '' });
  const blankHistoryGroup = () => ({ package: '', rows: [blankHistoryRow()] });
  const blankExpansionGroup = () => ({ division: '', system: '', item: '', teacherLevels: ['普通'], rows: [] });
  const option = (value, selected, label = value) =>
    `<option value="${safe(value)}"${String(selected) === String(value) ? ' selected' : ''}>${safe(label)}</option>`;
  const choices = (values, selected, placeholder = '请选择') => option('', selected, placeholder)
    + values.map(value => option(value, selected)).join('');
  const field = (name, values, selected, label, placeholder, disabled = false) =>
    `<select data-field="${name}" aria-label="${label}"${disabled ? ' disabled' : ''}>${choices(values, selected, placeholder)}</select>`;
  const action = (name, label, disabled = false, style = '') =>
    `<button type="button" class="hr-service-link ${style}" data-renewal-action="${name}"${disabled ? ' disabled' : ''}>${label}</button>`;
  const hoursInput = (value, label) =>
    `<input type="number" min="0.25" step="0.25" data-field="hours" value="${safe(value)}" aria-label="${label}" placeholder="请输入">`;
  const hoursStepper = (value,label) =>
    `<span class="hr-renewal-hours"><button type="button" class="hr-button" data-hour-adjust="-0.25" aria-label="减少课时">−</button>${hoursInput(value,label)}<button type="button" class="hr-button" data-hour-adjust="0.25" aria-label="增加课时">+</button></span>`;
  const groupHours = group => group.rows.reduce((sum,row)=>sum+(Number(row.hours)||0),0);
  const table = (columns, rows, empty, heading='') => `<div class="hr-table-scroll"><table class="hr-table hr-renewal-table"><caption class="plan-course-table-caption" ${heading?'':'hidden'}>${safe(heading)}</caption><thead><tr>${columns.map(label =>
    `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${columns.length}" class="hr-empty">${empty}</td></tr>`}</tbody></table></div>`;
  const courseName = (item, course) => [item, course.subject, course.board, course.grade, course.mode]
    .filter(value => value && value !== '--').join('-');

  function open(dialog, onSave) {
    const formState = { student: '', historical: [blankHistoryGroup()], expansion: [blankExpansionGroup()] };
    const packages = () => history[formState.student] || {};
    const historyGroup = group => {
      const record = packages()[group.package];
      const packageNames = Object.keys(packages()).filter(name => name === group.package ||
        !formState.historical.some(other => other.package === name));
      const availableCourses=Object.keys(record?.courses||{});
      const hasRoom=group.rows.length<availableCourses.length;
      const rows = group.rows.map((row, index) => `<tr data-renewal-row="${index}">
        <td>${field('course',availableCourses.filter(course=>course===row.course||!group.rows.some(other=>other.course===course)),row.course,'课程','请选择课程',!record)}</td>
        <td><span class="hr-renewal-history-teachers">${(record?.courses[row.course]||[]).map(name=>`<span>${safe(name)}</span>`).join('')||'--'}</span></td>
        <td>${hoursStepper(row.hours,'续排课时')}</td>
        <td>${action('remove-row', '删除')}</td></tr>`).join('');
      return `<div class="hr-renewal-group" data-renewal-group="historical" data-index="${formState.historical.indexOf(group)}">
        <div class="hr-renewal-group-toolbar"><div class="hr-renewal-toolbar-fields"><label>选择课程包${field('package', packageNames, group.package, '选择课程包',
          formState.student ? '请选择课程包' : '请先选择学生', !formState.student)}</label>
          ${action('add-history-row','＋ 添加科目',!hasRoom,'hr-renewal-add-group')}
          ${record ? `<span class="hr-renewal-balance">剩余课时 <strong>${record.hours}</strong></span><span class="hr-renewal-balance">本次续排课时 <strong data-history-hours>${groupHours(group)}</strong></span>` : ''}</div>
          ${formState.historical.length > 1 ? action('remove-group', '移除课程包',false,'hr-renewal-remove') : ''}</div>
        ${table(['课程', '历史授课老师', '续排课时', '操作'], rows, '请添加需要续排的历史课程',group.package)}
      </div>`;
    };
    const expansionGroup = (group, index) => {
      const progress = consultProgressField(group);
      const rows = group.rows.map((row, rowIndex) => `<tr data-renewal-row="${rowIndex}"><td>${safe(row.subject)}</td>
        <td>${safe(row.board)}</td><td>${safe(row.grade)}</td><td>${safe(row.module)}</td>
        <td>${progress.key==='studentResult'
          ? `<input type="text" data-field="studentResult" value="${safe(row.studentResult)}" aria-label="目前成绩" placeholder="请输入目前成绩">`
          : field('studentLevel', levels, row.studentLevel, '学生水平')}</td>
        <td>${safe(row.mode)}</td><td>${field('campus', campuses, row.campus, '校区', row.mode === '线上' ? '—' : '请选择', row.mode === '线上')}</td>
        <td>${hoursStepper(row.hours,'课时')}</td>
        <td>${action('remove-row', '移除')}</td></tr>`).join('');
      return `<div class="hr-renewal-group" data-renewal-group="expansion" data-index="${index}">
        <div class="hr-renewal-group-toolbar"><div class="hr-renewal-toolbar-fields"><label>课程包<button type="button" class="consult-package-field" data-renewal-action="choose-package" aria-haspopup="dialog" aria-expanded="false">${safe(window.consultPackagePicker.label(group)||'请选择课程包')}<span aria-hidden="true">⌄</span></button></label>
          <div class="hr-renewal-teacher-levels"><span>教师级别 <b aria-hidden="true">*</b></span>
            ${levelPicker.render(group.teacherLevels,'data-renewal-teacher-levels',{required:true})}</div>
          ${action('choose-course', '＋ 添加科目', !group.item,'hr-renewal-add-subject')}</div>${action('remove-group', '移除课程包',false,'hr-renewal-remove')}
        </div>${table(['科目', '考试局', '年级', '模块', progress.label, '授课模式', '校区', '课时', '操作'],
          rows, '请先选择课程包，再添加科目',planPackageHeading(group))}</div>`;
    };
    dialog.innerHTML = `<form class="hr-renewal-form">
      <header><h2 id="hrServiceDialogTitle">新增续排方案</h2><button type="button" class="hr-dialog-close" aria-label="关闭">×</button></header>
      <div class="hr-service-dialog-body hr-renewal-body">
        <div data-renewal-edit><label class="hr-renewal-student">学生姓名<input name="student" list="hrRenewalStudents" placeholder="请输入姓名搜索" required>
          <datalist id="hrRenewalStudents">${students.map(name => option(name, '')).join('')}</datalist></label>
          <section><h3>${originalSubject}</h3><div data-renewal-history></div>${action('add-history-group', '＋ 添加课程包',false,'hr-renewal-add-group')}</section>
          <section><h3>${newSubject}</h3><div data-renewal-expansion></div>${action('add-expansion-group', '＋ 添加课程包',false,'hr-renewal-add-group')}</section>
        </div>
        <p class="hr-renewal-error" role="alert" hidden></p>
      </div>
      <footer><button type="button" class="hr-button" data-renewal-action="back">取消</button><button type="submit" class="hr-button hr-primary">下一步</button></footer>
    </form>`;
    const form = dialog.querySelector('form');
    const error = form.querySelector('.hr-renewal-error');
    const showError = message => { error.textContent = message; error.hidden = !message; };
    function renderGroups() {
      form.querySelector('[data-renewal-history]').innerHTML = formState.historical.map(historyGroup).join('');
      form.querySelector('[data-renewal-expansion]').innerHTML = formState.expansion.map(expansionGroup).join('');
    }
    const groupAt = element => {
      const node = element.closest('[data-renewal-group]');
      const groups = node ? formState[node.dataset.renewalGroup] : [];
      const index = Number(node?.dataset.index);
      return { group: groups[index], groups, index };
    };
    function refreshHistoryHours(element,group) {
      const total=element.closest('[data-renewal-group]').querySelector('[data-history-hours]');
      if(total)total.textContent=groupHours(group);
    }
    form.addEventListener('input', event => {
      if (event.target.name === 'student') {
        const name = event.target.value.trim();
        const student = students.includes(name) ? name : '';
        if (student !== formState.student) {
          formState.student = student;
          formState.historical = [blankHistoryGroup()];
          renderGroups();
        }
        showError('');
        return;
      }
      const fieldName=event.target.dataset.field;
      if (!['hours','studentResult'].includes(fieldName)) return;
      const {group}=groupAt(event.target);
      const row = group.rows[Number(event.target.closest('tr').dataset.renewalRow)];
      row[fieldName] = event.target.value;
      if(fieldName==='hours')refreshHistoryHours(event.target,group);
      showError('');
    });
    form.addEventListener('change', event => {
      const target = event.target;
      showError('');
      const menu=target.closest('[data-renewal-teacher-levels]');
      if(menu) {
        const {group}=groupAt(menu);
        group.teacherLevels=levelPicker.read(menu);
        menu.closest('[data-renewal-group]').querySelector('.plan-course-table-caption').textContent=planPackageHeading(group);
        return;
      }
      if (target.dataset.field) {
        const { group } = groupAt(target);
        switch (target.dataset.field) {
          case 'package':
            if(group.rows.some(row=>row.course||row.hours)&&!window.confirm('切换课程包会清空当前已选历史科目，是否继续？')) {
              target.value=group.package;
              return;
            }
            group.package=target.value;
            group.rows=[blankHistoryRow()];
            break;
          case 'course':
            group.rows[Number(target.closest('tr').dataset.renewalRow)].course=target.value;
            break;
          default:
            if (target.dataset.field && target.dataset.field !== 'hours') {
              group.rows[Number(target.closest('tr').dataset.renewalRow)][target.dataset.field] = target.value;
            }
            return;
        }
        renderGroups();
      }
    });
    form.addEventListener('click', event => {
      const button = event.target.closest('button[type=button]');
      if (!button) return;
      if (button.matches('.hr-dialog-close')) { dialog.close(); return; }
      showError('');
      const { group, groups, index } = groupAt(button);
      if(button.dataset.hourAdjust) {
        const row=group.rows[Number(button.closest('tr').dataset.renewalRow)];
        row.hours=Math.max(0,(Number(row.hours)||0)+Number(button.dataset.hourAdjust)).toFixed(2);
        button.closest('tr').querySelector('[data-field="hours"]').value=row.hours;
        refreshHistoryHours(button,group);
        return;
      }
      switch (button.dataset.renewalAction) {
        case 'back': dialog.close(); return;
        case 'add-history-group': formState.historical.push(blankHistoryGroup()); break;
        case 'add-history-row': group.rows.push(blankHistoryRow()); break;
        case 'add-expansion-group': formState.expansion.push(blankExpansionGroup()); break;
        case 'remove-row': group.rows.splice(Number(button.closest('tr').dataset.renewalRow), 1); break;
        case 'remove-group': groups.splice(index, 1); break;
        case 'choose-package':
          window.consultPackagePicker.open(button,group,selection=>{
            if(window.consultPackagePicker.label(selection)===window.consultPackagePicker.label(group))return;
            Object.assign(group,selection,{rows:[]});
            renderGroups();
            form.querySelector('[data-renewal-group="expansion"][data-index="'+index+'"] [data-renewal-action="choose-package"]')?.focus();
          });
          return;
        case 'choose-course': openCoursePicker(group,button,renderGroups); return;
        default: return;
      }
      renderGroups();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      formState.student = form.elements.student.value.trim();
      if (!students.includes(formState.student)) { showError('请从搜索结果中选择学生'); return; }
      const historical = formState.historical.flatMap(group => group.rows
        .filter(row => row.course || row.hours).map(row => ({
          ...row, package: group.package, kind: originalSubject, historicalTeachers: packages()[group.package]?.courses[row.course] || []
        })));
      const expansion = formState.expansion.flatMap((group, expansionGroupIndex) => group.rows.map(row =>
        ({ ...row, division:group.division, system: group.system, item: group.item, expansionGroupIndex, teacherLevels:[...group.teacherLevels], package: group.item, course: courseName(group.item, row), kind: newSubject })));
      const plan = [...historical, ...expansion];
      if (formState.expansion.some(group => (group.division||group.system||group.item)&&(!group.division||!group.system||!group.item||!group.rows.length))) {
        showError('请选择课程包，并添加科目'); return;
      }
      if (!plan.length) { showError('请添加至少一门课程'); return; }
      if (plan.some(row => !row.course || !(Number(row.hours) > 0) || !Number.isInteger(Number(row.hours) * 4))) {
        showError('请选择课程，并为每门课程填写 0.25 的正倍数课时'); return;
      }
      if (expansion.some(row => row.mode !== '线上' && !row.campus)) {
        showError('请选择线下课程的校区'); return;
      }
      for (const [name, record] of Object.entries(packages())) {
        const total = historical.filter(row => row.package === name).reduce((sum, row) => sum + Number(row.hours), 0);
        if (total > record.hours) { showError(`${name}的续排课时不能超过剩余课时 ${record.hours}`); return; }
      }
      const entries = plan.map(row => ({ ...row, hours: Number(row.hours) }));
      const row=onSave(formState.student,entries,buildRenewalOrder(formState.student,entries));
      if(!row){showError('当日方案编号已用尽，无法新增续排方案');return;}
      form.hidden = true;
      const order=row.previewOrder;
      openSchedule(dialog, order, {
        progress: snapshot => {
          onSave(formState.student,entries,{...row.previewOrder,renewalProgress:snapshot},row);
        },
        ready: (snapshot,operation) => {
          const courseIds = new Map(order.submission.courses.map((course, index) => [course.renewalIndex, `course-${index + 1}`]));
          const chosen = entries.map((entry, index) => {
            const id = courseIds.get(index);
            return { ...entry, teacher: snapshot.direct[id] || snapshot.selected[id] || '系统推荐' };
          });
          return onSave(formState.student,chosen,{...row.previewOrder,renewalPreview:snapshot},row,operation);
        },
        openOrder: id => {
          dialog.dispatchEvent(new CustomEvent('renewal-open-formal-order',{bubbles:true,detail:{id}}));
        },
        close: () => {
          if (row) dialog.close();
          else form.hidden = false;
        }
      });
    });
    renderGroups();
    dialog.showModal();
  }

  function openCoursePicker(group, opener, onChange) {
    const filterFields=[['subject','科目'],['board','考试局'],['grade','年级'],['mode','授课模式']];
    const catalog=catalogFor(consultProgressField(group).key==='studentResult'?'高端竞赛':group.item);
    const key=course=>filterFields.map(([fieldName])=>course[fieldName]).join('|');
    const already=new Set(group.rows.map(key));
    const selected=new Map();
    const picker=document.createElement('dialog');
    picker.className='hr-service-dialog hr-renewal-catalog';
    picker.setAttribute('aria-labelledby','hrRenewalCatalogTitle');
    const filters=filterFields.map(([name,label])=>`<label>${label}${field(name,[...new Set(catalog.map(row=>row[name]))],'',label,'请选择'+label)}</label>`).join('');
    picker.innerHTML=`<header><h2 id="hrRenewalCatalogTitle">添加科目</h2><button type="button" class="hr-dialog-close" data-picker-close aria-label="关闭">×</button></header>
      <div class="hr-service-dialog-body"><form class="hr-renewal-catalog-filters">${filters}
        <button type="reset" class="hr-button">重置</button><button type="submit" class="hr-button hr-primary">查询</button>
      </form><div data-picker-rows></div><div class="hr-renewal-catalog-pagination">
        <span data-picker-count></span><button type="button" class="hr-button" data-picker-page="-1">上一页</button><button type="button" class="hr-button" data-picker-page="1">下一页</button>
      </div></div><footer><span data-picker-selected aria-live="polite"></span><button type="button" class="hr-button" data-picker-close>取消</button><button type="button" class="hr-button hr-primary" data-picker-confirm>确认添加</button></footer>`;
    const form=picker.querySelector('form');
    let page=0;
    let visible=catalog;
    const updateSelected=()=>{
      picker.querySelector('[data-picker-selected]').textContent=`已选 ${selected.size} 门课程`;
      picker.querySelector('[data-picker-confirm]').disabled=!selected.size;
    };
    const render=()=>{
      const rows=visible.slice(page*10,page*10+10).map(course=>{
        const id=key(course);
        const disabled=already.has(id);
        return `<tr><td><input type="checkbox" data-picker-option="${safe(id)}" aria-label="选择${safe(course.subject)}课程" ${selected.has(id)||disabled?'checked':''} ${disabled?'disabled':''}></td>${filterFields.map(([name])=>`<td>${safe(course[name])}</td>`).join('')}</tr>`;
      }).join('');
      picker.querySelector('[data-picker-rows]').innerHTML=table(['选择',...filterFields.map(([,label])=>label)],rows,'暂无符合条件的课程');
      picker.querySelector('[data-picker-count]').textContent=`共 ${visible.length} 条`;
      picker.querySelector('[data-picker-page="-1"]').disabled=page===0;
      picker.querySelector('[data-picker-page="1"]').disabled=(page+1)*10>=visible.length;
      updateSelected();
    };
    form.addEventListener('submit',event=>{
      event.preventDefault();
      visible=catalog.filter(course=>filterFields.every(([fieldName])=>{
        const value=form.querySelector(`[data-field="${fieldName}"]`).value;
        return !value||course[fieldName]===value;
      }));
      page=0;
      render();
    });
    form.addEventListener('reset',()=>{visible=catalog;page=0;render();});
    picker.addEventListener('change',event=>{
      const id=event.target.dataset.pickerOption;
      if(!id)return;
      if(event.target.checked)selected.set(id,catalog.find(course=>key(course)===id));
      else selected.delete(id);
      updateSelected();
    });
    picker.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.hasAttribute('data-picker-close'))picker.close();
      if(button.dataset.pickerPage){page+=Number(button.dataset.pickerPage);render();}
      if(button.hasAttribute('data-picker-confirm')&&selected.size) {
        for(const course of selected.values()){
          group.rows.push({...course,module:'/',studentLevel:consultProgressField(group).key==='studentResult'?'':levels[0],
            studentResult:'',campus:course.mode==='线上'?'':campuses[0],hours:'0.00'});
        }
        onChange();
        picker.close();
      }
    });
    picker.addEventListener('close',()=>{picker.remove();if(opener.isConnected)opener.focus();},{once:true});
    document.body.append(picker);
    render();
    picker.showModal();
  }

  function buildRenewalOrder(student, entries) {
    const packages = new Map();
    entries.forEach((entry, renewalIndex) => {
      const historical = entry.kind === originalSubject;
      const [legacyItem, subject, board, modeOrGrade, legacyMode] = entry.course.split('-');
      const system = entry.system || (legacyItem === '雅思' ? '英联邦语言' : '英联邦学科');
      const item = entry.item || legacyItem;
      const mode = entry.mode || legacyMode || modeOrGrade || board;
      const key = JSON.stringify([historical, system, entry.package, entry.expansionGroupIndex]);
      const division=entry.division||divisionForSystem(system);
      if (!packages.has(key)) packages.set(key, { name: entry.package, division, system, item, courses: [] });
      packages.get(key).courses.push({
        ...entry, division, system, item, renewalIndex,
        name: entry.subject || subject,
        subject: entry.subject || subject,
        board: entry.board || (legacyMode ? board : modeOrGrade ? board : '--'),
        grade: entry.grade || (legacyMode ? modeOrGrade : '--'),
        mode,
        campus: entry.campus || (historical && mode !== '线上' ? campuses[0] : ''),
        isHistoricalCourse: historical,
        historicalTeacher: (entry.historicalTeachers || []).join('、')
      });
    });
    const groups = [...packages.values()];
    return {
      id: Date.now(), source: 'homeroom-renewal', course: `${student}-续排方案`,
      submission: {
        student, start: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }),
        endMode: 'FINISH_ALL', packages: groups, courses: groups.flatMap(group => group.courses)
      }
    };
  }

  function openSchedule(dialog, order, callbacks = {}, {view=false} = {}) {
    const frame = document.createElement('iframe');
    frame.className = 'hr-renewal-schedule-frame';
    frame.title = '续排操作';
    frame.src = `educator.html?embed-homeroom-supplement=1${view?'&view-renewal=1':''}#flow-order=${encodeURIComponent(JSON.stringify(order))}`;
    if(view)dialog.classList.add('hr-renewal-operation-view');
    dialog.append(frame);
    const cleanup = () => {
      window.removeEventListener('message', receive);
      dialog.removeEventListener('close', cleanup);
      dialog.classList.remove('hr-renewal-operation-view');
      frame.remove();
    };
    function receive(event) {
      if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
      if (event.data?.kind === 'homeroom-renewal-ready' && event.data.snapshot) {
        const row=callbacks.ready?.(event.data.snapshot,event.data.operation);
        if(event.data.operation?.action==='发起正式排课'){
          frame.contentWindow.postMessage({kind:'homeroom-renewal-launch-result',records:row?.formalOrderResults,at:row?.formalGeneratedAt},location.origin);
        }
      }
      if(event.data?.kind==='homeroom-renewal-open-order'&&callbacks.openOrder){
        cleanup();
        callbacks.openOrder(event.data.id);
      }
      if (event.data?.kind === 'homeroom-renewal-progress' && event.data.snapshot) callbacks.progress?.(event.data.snapshot);
      if (event.data?.kind === 'homeroom-supplement-close') {
        cleanup();
        if (callbacks.close) callbacks.close();
        else dialog.close();
      }
    }
    window.addEventListener('message', receive);
    dialog.addEventListener('close', cleanup);
    if (!dialog.open) dialog.showModal();
  }
  return { open, openSchedule, buildRenewalOrder };
})();
