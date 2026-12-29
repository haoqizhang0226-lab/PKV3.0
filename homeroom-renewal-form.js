window.homeroomRenewalForm = (() => {
  const { defaultNewCourseHours, divisionForSystem, catalogFor, consultCourseItem,
    consultProgressField, consultStudentLevels: levels, consultCampuses: campuses } = window.prototypeCourseCatalog;
  const levelPicker = window.teacherLevelPicker;
  const originalSubject = '历史科目续排';
  const purchasedExpansion = '已购课时包扩科';
  const newSubject = '未购买课程包扩科';
  const isHistorical = entry => entry?.isHistoricalCourse ?? ['历史科目续排','原科目续排'].includes(entry?.kind);
  const hasPurchasedPackage = entry => entry?.purchasedPackage ?? isHistorical(entry);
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
    [students[1]]: { [alevel]: { hours: 234, courses: {
      'ALEVEL-计算机-AQA-线上': ['张志玲', '刘四强'],
      'ALEVEL-数学-AQA-线上': ['张志玲'],
      'ALEVEL-物理-AQA-线上': ['刘四强'],
      'ALEVEL-商务-OCR-线上': ['张志玲']
    } }, [ielts]: { hours: 25, courses: { '雅思-听力-线下': ['李春玲'], '雅思-阅读-线上': ['常竞文'] } } },
    [students[2]]: { [alevel]: { hours: 24, courses: { 'ALEVEL-数学-CAIE-线下': ['常竞文'] } } }
  };
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  function historicalRow(course){
    const [,subject,...parts]=course.split('-');
    return {course,subject,board:parts.length>1?parts[0]:'--',grade:parts.length>2?parts.slice(1,-1).join('-'):'--',
      mode:parts.at(-1)};
  }
  const historyGroupFor=(name='',rows=[])=>{
    const meta=window.prototypeCourseCatalog.orderPackages.find(item=>item.name===name);
    const [,system,item]=name.split('-');
    return {package:name,division:meta?.division||divisionForSystem(system),system:meta?.system||system,item:meta?.item||item,rows};
  };
  const blankHistoryRow=()=>({course:'',hours:''});
  const blankHistoryGroup = () => historyGroupFor('',[blankHistoryRow()]);
  const blankExpansionGroup = (purchased=false) => ({ package: '', division: '', system: '', item: '', ...(purchased?{}:{teacherLevels:['普通']}), rows: [] });
  const initialState = () => ({
    student: '',
    historical: [],
    purchasedExpansion:[],
    expansion: []
  });
  const trashIcon = '<svg class="hr-renewal-trash" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2h4l.5 1H14v1.5H2V3h3.5L6 2zm-3 3h10l-.7 9H3.7L3 5z"/></svg>';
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
  const table = (columns, rows, empty, heading='', captionAction='') => `<div class="hr-table-scroll"><table class="hr-table hr-renewal-table">${heading?`<caption class="plan-course-table-caption"><span class="hr-renewal-caption-row"><span class="hr-renewal-caption-text">${safe(heading)}</span>${captionAction}</span></caption>`:''}<thead><tr>${columns.map(label =>
    `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${columns.length}" class="hr-empty">${empty}</td></tr>`}</tbody></table></div>`;
  const courseName = (item, course) => [item, course.subject, course.board, course.grade, course.mode]
    .filter(value => value && value !== '--').join('-');

  function open(dialog, onSave, onTransfer, formalActions) {
    const formState = initialState();
    const packages = () => history[formState.student] || {};
    const selectedHistoricalGroups=()=>formState.historical.filter(group=>group.package&&group.rows.some(row=>row.course));
    const configuredExpansionGroups=()=>[...formState.purchasedExpansion,...formState.expansion].filter(group=>group.item);
    const canContinueManually=()=>selectedHistoricalGroups().length>0&&!configuredExpansionGroups().some(group=>group.rows.length);

    const historyGroup = group => {
      const record = packages()[group.package];
      const packageNames = Object.keys(packages()).filter(name => name === group.package ||
        !formState.historical.some(other => other.package === name));
      const availableCourses=Object.keys(record?.courses||{});
      const hasRoom=Boolean(record)&&group.rows.length<availableCourses.length;
      const rows = group.rows.map((row, index) => `<tr data-renewal-row="${index}">
        <td>${field('course',availableCourses.filter(course=>course===row.course||!group.rows.some(other=>other.course===course)),row.course,'课程','请选择课程',!record)}</td>
        <td><span class="hr-renewal-history-teachers">${(record?.courses[row.course]||[]).map(name=>`<span>${safe(name)}</span>`).join('')||'--'}</span></td>
        <td>${hoursStepper(row.hours,'续排课时')}</td>
        <td>${action('remove-row', '删除')}</td></tr>`).join('');
      return `<div class="hr-renewal-group" data-renewal-group="historical" data-index="${formState.historical.indexOf(group)}">
        <div class="hr-renewal-group-toolbar"><div class="hr-renewal-toolbar-fields"><label>选择课时包${field('package', packageNames, group.package, '选择课时包',
          formState.student ? '请选择课时包' : '请先选择学生', !formState.student)}</label>
          ${record ? `<span class="hr-renewal-balance">剩余课时 <strong>${record.hours}</strong></span><span class="hr-renewal-balance">本次续排课时 <strong data-history-hours>${groupHours(group)}</strong></span>` : ''}</div>
          ${formState.historical.length > 1 ? `<button type="button" class="hr-renewal-remove-link" data-renewal-action="remove-group">${trashIcon}移除课时包</button>` : ''}</div>
        ${table(['课程','历史授课老师','续排课时','操作'],rows,'请添加需要续排的历史课程',group.package,
          action('add-history-row','添加科目',!hasRoom,'hr-renewal-caption-action'))}
      </div>`;
    };
    const expansionGroup = (group,index,groupType) => {
      const purchased=groupType==='purchasedExpansion';
      const progress = consultProgressField(group);
      const rows = group.rows.map((row, rowIndex) => `<tr data-renewal-row="${rowIndex}"><td>${safe(row.subject)}</td>
        <td>${safe(row.board)}</td><td>${safe(row.grade)}</td><td>${safe(row.module)}</td>
        <td>${progress.key==='studentResult'
          ? `<input type="text" data-field="studentResult" value="${safe(row.studentResult)}" aria-label="目前成绩" placeholder="请输入目前成绩">`
          : field('studentLevel', levels, row.studentLevel, '学生水平')}</td>
        <td>${safe(row.mode)}</td><td>${field('campus', campuses, row.campus, '校区', row.mode === '线上' ? '—' : '请选择', row.mode === '线上')}</td>
        <td>${hoursStepper(row.hours,'课时')}</td>
        <td>${action('remove-row', '移除')}</td></tr>`).join('');
      const packageChoices=Object.keys(packages()).filter(name=>name===group.package||
        !formState.purchasedExpansion.some(other=>other.package===name));
      const packageField=purchased?
        `<label>选择课时包${field('package-select',packageChoices,group.package,'选择课时包',formState.student?'请选择课时包':'请先选择学生',!formState.student)}</label>`:
        `<label>课程包<button type="button" class="consult-package-field" data-renewal-action="choose-package" aria-haspopup="dialog" aria-expanded="false" ${formState.student?'':'disabled'}>${safe(window.consultPackagePicker.label(group)||(formState.student?'请选择课程包':'请先选择学生'))}<span aria-hidden="true">⌄</span></button></label>`;
      const teacherLevelField=purchased?'':`<div class="hr-renewal-teacher-levels"><span>教师级别 <b aria-hidden="true">*</b></span>
        ${levelPicker.render(group.teacherLevels,'data-renewal-teacher-levels',{required:true})}</div>`;
      const addCourse=action('choose-course',purchased?'添加科目':'＋ 添加科目',!group.item,'hr-renewal-caption-action');
      return `<div class="hr-renewal-group" data-renewal-group="${groupType}" data-index="${index}">
        <div class="hr-renewal-group-toolbar"><div class="hr-renewal-toolbar-fields">${packageField}${teacherLevelField}${purchased?'':addCourse}</div>
          <button type="button" class="hr-renewal-remove-link" data-renewal-action="remove-group">${trashIcon}${purchased?'移除课时包':'移除课程包'}</button>
        </div>${table(['科目', '考试局', '年级', '模块', progress.label, '授课模式', '校区', '课时', '操作'],
          rows, '请先选择课程包，再添加科目',group.package,purchased?addCourse:'')}</div>`;
    };
    dialog.innerHTML = `<form class="hr-renewal-form" novalidate>
      <header><h2 id="hrServiceDialogTitle">新增续排方案</h2><button type="button" class="hr-dialog-close" aria-label="关闭">×</button></header>
      <div class="hr-service-dialog-body hr-renewal-body">
        <div data-renewal-edit><label class="hr-renewal-student">学生姓名<select name="student" required>${choices(students,formState.student,'请选择学生')}</select></label>
          <section><h3>${originalSubject}</h3><div data-renewal-history></div>${action('add-history-group', '添加课时包', false, 'hr-renewal-add-group')}</section>
          <section><h3>${purchasedExpansion}</h3><div data-renewal-purchased-expansion></div>${action('add-purchased-expansion-group','添加课时包',false,'hr-renewal-add-group')}</section>
          <section><h3>${newSubject}</h3><div data-renewal-expansion></div>${action('add-expansion-group', '＋ 添加课程包', false, 'hr-renewal-add-group')}</section>
        </div>
        <p class="hr-renewal-error" role="alert" hidden></p>
      </div>
      <footer><button type="button" class="hr-button" data-renewal-action="back">取消</button><button type="submit" class="hr-button" value="manual" disabled>下一步</button><button type="submit" class="hr-button hr-primary" value="smart">智能续排</button></footer>
    </form>`;
    const form = dialog.querySelector('form');
    const error = form.querySelector('.hr-renewal-error');
    const showError = message => { error.textContent = message; error.hidden = !message; };
    function renderGroups() {
      form.querySelector('[data-renewal-history]').innerHTML = formState.historical.map(historyGroup).join('');
      form.querySelector('[data-renewal-purchased-expansion]').innerHTML=formState.purchasedExpansion.map((group,index)=>expansionGroup(group,index,'purchasedExpansion')).join('');
      form.querySelector('[data-renewal-expansion]').innerHTML=formState.expansion.map((group,index)=>expansionGroup(group,index,'expansion')).join('');
      form.querySelector('[value="manual"]').disabled=!canContinueManually();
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
          formState.historical = [];
          formState.purchasedExpansion=[];
          formState.expansion = [];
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
      const teacherLevels=target.closest('[data-renewal-teacher-levels]');
      if(teacherLevels){
        const {group}=groupAt(target);
        group.teacherLevels=levelPicker.read(teacherLevels);
        return;
      }
      if (target.dataset.field === 'package-select') {
        const {group}=groupAt(target);
        if (group.rows.length && !window.confirm('切换课程包会清空当前已选科目，是否继续？')) {
          target.value = group.package;
          return;
        }
        Object.assign(group,historyGroupFor(target.value));
        renderGroups();
        return;
      }
      if (target.dataset.field) {
        const { group } = groupAt(target);
        switch (target.dataset.field) {
          case 'package':
            if(group.rows.some(row=>row.course||row.hours)&&!window.confirm('切换课时包会清空当前已选历史科目，是否继续？')) {
              target.value=group.package;
              return;
            }
            Object.assign(group,historyGroupFor(target.value,[blankHistoryRow()]));
            break;
          case 'course': {
            const row=group.rows[Number(target.closest('tr').dataset.renewalRow)];
            if(!row.course&&target.value&&row.hours==='') row.hours=defaultNewCourseHours;
            row.course=target.value;
            if(!row.course) row.hours='';
            break;
          }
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
        case 'add-purchased-expansion-group': formState.purchasedExpansion.push(blankExpansionGroup(true)); break;
        case 'add-expansion-group': formState.expansion.push(blankExpansionGroup()); break;
        case 'remove-row': group.rows.splice(Number(button.closest('tr').dataset.renewalRow), 1); break;
        case 'remove-group': groups.splice(index, 1); break;
        case 'choose-package': {
          const purchasedPackages=Object.keys(packages()).map(name=>historyGroupFor(name));
          window.consultPackagePicker.open(button,group,selection=>{
            if(group.division===selection.division&&group.system===selection.system&&group.item===selection.item)return;
            if(group.rows.length&&!window.confirm('切换课程包会清空当前已选科目，是否继续？'))return;
            Object.assign(group,selection,{rows:[]});
            renderGroups();
            form.querySelector(`[data-renewal-group="expansion"][data-index="${index}"] [data-renewal-action="choose-package"]`)?.focus();
          },{includeItem:({system,item})=>!purchasedPackages.some(pack=>
            pack.system===system&&consultCourseItem(pack.system,pack.item)===item)});
          return;
        }
        case 'choose-course': openCoursePicker(group,button,renderGroups,Object.keys(packages()[group.package]?.courses||{})); return;
        default: return;
      }
      renderGroups();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const manual=event.submitter?.value==='manual';
      if(manual&&!canContinueManually())return;
      const historical=selectedHistoricalGroups().flatMap(group=>group.rows.filter(row=>row.course).map(row=>({
        ...row,division:group.division,system:group.system,item:group.item,package:group.package,kind:originalSubject,
        purchasedPackage:true,historicalTeachers:packages()[group.package]?.courses[row.course]||[]
      })));
      const expansion=configuredExpansionGroups().flatMap((group,index)=>group.rows.map(row=>({
        ...row,division:group.division,system:group.system,item:group.item,
        ...(group.teacherLevels?{teacherLevels:[...group.teacherLevels]}:{}),
        package:group.package||group.item,purchasedPackage:Boolean(group.package),expansionGroupIndex:group.package?undefined:index,
        course:courseName(group.item,row),kind:group.package?purchasedExpansion:newSubject
      })));
      const plan = [...historical, ...expansion];
      if (!plan.length) { showError('请至少在一个课时包中添加科目'); return; }
      const entries = plan.map(row => ({ ...row, hours: Number(row.hours) }));
      const row=onSave(formState.student,entries,buildRenewalOrder(formState.student,entries));
      if(!row){showError('当日方案编号已用尽，无法新增续排方案');return;}
      form.hidden = true;
      const order={...row.previewOrder,renewalPackageOptions:studentPackages(row.student)};
      openSchedule(dialog, order, {
        transfer:snapshot=>onTransfer?.(row,dialog,snapshot),
        submitEducator:(ids,snapshot,requestId)=>formalActions.submitEducator(row,order,ids,snapshot,requestId),
        associatePackages:links=>formalActions.associatePackages(row,order,links),
        reanalyze:(packages,snapshot)=>formalActions.reanalyze(row,order,packages,snapshot),
        progress: snapshot => {
          onSave(formState.student,entries,{...row.previewOrder,renewalProgress:snapshot},row);
        },
        ready: (snapshot,operation,planSnapshot) => {
          const courseIds = new Map(order.submission.courses.map((course, index) => [course.renewalIndex, `course-${index + 1}`]));
          const chosen = entries.map((entry, index) => {
            const id = courseIds.get(index);
            return { ...entry, teacher: snapshot.direct[id] || snapshot.selected[id] || '系统推荐' };
          });
          return onSave(formState.student,chosen,{...row.previewOrder,renewalPreview:snapshot},row,operation,planSnapshot);
        },
        preview:updated=>dialog.dispatchEvent(new CustomEvent('renewal-view-generated-plan',{bubbles:true,detail:{id:updated.id}})),
        confirm:()=>dialog.dispatchEvent(new CustomEvent('renewal-view-generated-plan',{bubbles:true,detail:{id:row.id,confirmOnOpen:true}})),
        openOrder: id => {
          dialog.dispatchEvent(new CustomEvent('renewal-open-formal-order',{bubbles:true,detail:{id}}));
        },
        close: () => {
          if (row) dialog.close();
          else form.hidden = false;
        }
      },{view:manual});
    });
    renderGroups();
    dialog.showModal();
  }

  function openCoursePicker(group, opener, onChange, historicalNames) {
    const filterFields=[['subject','科目'],['board','考试局'],['grade','年级'],['mode','授课模式']];
    const historical=historicalNames.map(historicalRow);
    const catalog=catalogFor(consultProgressField(group).key==='studentResult'?'高端竞赛':group.item).filter(course=>
      !historical.some(old=>old.subject===course.subject&&old.board===course.board&&old.mode===course.mode&&(old.grade==='--'||old.grade===course.grade)));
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
            studentResult:'',campus:course.mode==='线上'?'':campuses[0],hours:defaultNewCourseHours});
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
      const historical = isHistorical(entry);
      const [legacyItem, subject, board, modeOrGrade, legacyMode] = entry.course.split('-');
      const system = entry.system || (legacyItem === '雅思' ? '英联邦语言' : '英联邦学科');
      const item = entry.item || legacyItem;
      const mode = entry.mode || legacyMode || modeOrGrade || board;
      const purchasedPackage=hasPurchasedPackage(entry);
      const key = JSON.stringify([purchasedPackage, system, entry.package, entry.expansionGroupIndex]);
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
        isHistoricalCourse: historical,purchasedPackage,
        historicalTeacher: (entry.historicalTeachers || []).join('、')
      });
    });
    const groups = [...packages.values()];
    return {
      id: Date.now(), source: 'homeroom-renewal', canLaunchRenewalFormal: true, course: `${student}-续排方案`,
      submission: {
        student, start: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }),
        endMode: 'FINISH_ALL', packages: groups, courses: groups.flatMap(group => group.courses)
      }
    };
  }

  function openSchedule(dialog, order, callbacks = {}, {view=false,launchFormal=false,educator=false} = {}) {
    const frame = document.createElement('iframe');
    frame.className = 'hr-renewal-schedule-frame';
    frame.title = '续排操作';
    frame.src = `educator/index.html?embed-homeroom-supplement=1${view?'&view-renewal=1':''}${launchFormal?'&launch-renewal-formal=1':''}${educator?'&educator-renewal-operation=1':''}#flow-order=${encodeURIComponent(JSON.stringify(order))}`;
    if(view)dialog.classList.add('hr-renewal-operation-view');
    dialog.append(frame);
    const cleanup = () => {
      window.removeEventListener('message', receive);
      dialog.removeEventListener('close', cleanup);
      dialog.classList.remove('hr-renewal-operation-view');
      frame.remove();
    };
    function receive(event) {
      const origin=location.protocol==='file:'?'null':location.origin;
      if (event.source !== frame.contentWindow || event.origin !== origin) return;
      if(event.data?.kind==='homeroom-renewal-transfer'&&event.data.snapshot)callbacks.transfer?.(event.data.snapshot);
      if(event.data?.kind==='homeroom-renewal-reanalyze')callbacks.reanalyze?.(event.data.packages,event.data.snapshot);
      if (event.data?.kind === 'homeroom-renewal-ready' && event.data.snapshot) {
        const row=callbacks.ready?.(event.data.snapshot,event.data.operation,event.data.planSnapshot);
        if(event.data.operation?.action==='学管生成排课方案'){
          frame.contentWindow.postMessage({kind:'homeroom-renewal-plan-published',saved:Boolean(row)},location.protocol==='file:'?'*':location.origin);
          return;
        }
        if(event.data.operation?.action==='生成续排方案'){
          if(row&&callbacks.preview){
            cleanup();
            callbacks.preview(row);
          }else frame.contentWindow.postMessage({kind:'homeroom-renewal-plan-save-failed'},location.protocol==='file:'?'*':location.origin);
          return;
        }
        if(event.data.operation?.action==='发起正式排课'){
          frame.contentWindow.postMessage({kind:'homeroom-renewal-launch-result',records:row?.formalOrderResults,latestRecords:row?.latestFormalOrderResults,at:row?.formalGeneratedAt},location.protocol==='file:'?'*':location.origin);
        }
      }
      if(event.data?.kind==='homeroom-renewal-confirm-plan'&&callbacks.confirm){
        cleanup();
        callbacks.confirm();
        return;
      }
      if(event.data?.kind==='homeroom-renewal-open-order'&&callbacks.openOrder){
        cleanup();
        callbacks.openOrder(event.data.id);
      }
      if(event.data?.kind==='homeroom-renewal-submit-educator'){
        const submitted=callbacks.submitEducator?.(event.data.courseIds,event.data.snapshot,event.data.requestId);
        frame.contentWindow.postMessage({kind:'homeroom-renewal-educator-result',requestId:event.data.requestId,
          saved:Boolean(submitted)},location.protocol==='file:'?'*':location.origin);
      }
      if(event.data?.kind==='homeroom-renewal-associate-packages'){
        const saved=callbacks.associatePackages?.(event.data.links)===true;
        frame.contentWindow.postMessage({kind:'homeroom-renewal-packages-associated',saved,links:event.data.links},location.protocol==='file:'?'*':location.origin);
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
  const studentPackages=student=>Object.keys(history[student]||{});
  return {open,openSchedule,buildRenewalOrder,isHistorical,hasPurchasedPackage,studentPackages};
})();
