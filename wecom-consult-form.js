(() => {
  const storageKey = 'smart-scheduling-v32-consults';
  const {defaultNewCourseHours,divisionForSystem,catalogFor,consultCourseItem,consultProgressField,consultStudentLevels,consultCampuses,planPackageHeading} = window.prototypeCourseCatalog;
  const levelPicker = window.teacherLevelPicker;
  const styles = ['风趣幽默','可全英文','热情活泼','严格严肃','循序善诱','疑难专家','生动形象','温柔耐心','雷厉风行','其他'];
  const customerCatalog = [{name:'张同学',no:'VA100073946'},{name:'陈同学',no:'VA100086215'},{name:'王同学',no:'VA100094332'},
    {name:'刘同学',no:'VA100092578'},{name:'刘大礼',no:'VA100012345'},{name:'授课反馈产品验收',no:'VA100078710'}];
  const steps = ['基本信息','课程信息','排课要求','核对提交'];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const options = (values,value,blank=true) => (blank ? '<option value="">请选择</option>' : '') + values.map(item => `<option value="${safe(item)}"${item===value?' selected':''}>${safe(item)}</option>`).join('');
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const write = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; } };
  const blankCourse = () => ({subject:'',board:'',grade:'',module:'/',studentLevel:consultStudentLevels[0],studentResult:'',mode:'线下',campus:'',hours:defaultNewCourseHours});
  const blankDraft = (customerName,customerNo='') => ({consultType:'1V1',customerMode:'registered',customerName,customerNo,start:'',requirement:'',attachments:[],teacherStyle:'',teacherGender:'',progress:'',otherRequirement:'',groups:[],step:0});
  let body,footer,onSubmitted,onSaved,customerName,draft,draftKey,phase='editing',searchResults=null,searchQuery='',validation='',mounted=false;
  let coursePicker=null;
  let mobile=false,editingCourses=false;
  const persist = () => phase==='editing'&&draft&&draftKey&&write(draftKey,draft);
  const field = (label,content,extra='') => `<div class="wecom-form-field ${extra}"><strong>${label}</strong>${content}</div>`;
  const select = (values,value,attr,blank=true) => `<select ${attr}>${options(values,value,blank)}</select>`;
  const readText = value => safe(value || '—');
  function stepper() { return `<div class="wecom-form-steps" aria-label="填写进度">${steps.map((name,index) => `<span class="${index===draft.step?'active':index<draft.step?'done':''}">${index+1}. ${name}</span>`).join('')}</div>`; }
  function basicMarkup() {
    const types=['1V1','试听','诊断','自组班'];
    return field('方案类型',`<div class="wecom-type-options" role="radiogroup" aria-label="方案类型">${types.map(type=>`<label><input type="radio" name="wecomConsultType" data-field="consultType" value="${type}"${draft.consultType===type?' checked':''}>${type}</label>`).join('')}</div>`)+
      field('客户姓名',`<div class="consult-customer-controls">
        <div class="consult-customer-mode" role="group" aria-label="客户入库状态">
          <button type="button" data-action="customer-mode" data-mode="registered" aria-pressed="${draft.customerMode==='registered'}">已入库</button><button type="button" data-action="customer-mode" data-mode="unregistered" aria-pressed="${draft.customerMode==='unregistered'}">未入库</button>
        </div>
        ${draft.customerMode==='registered'?`<div class="wecom-customer-search"><input id="wecomFormCustomer" type="search" aria-label="搜索已入库客户" placeholder="输入姓名或客户编号" value="${safe(searchQuery)}"><button type="button" data-action="search-customer">搜索</button></div><div class="wecom-customer-results">${searchResults===null?'':searchResults.length?searchResults.map(person=>`<button type="button" data-action="choose-customer" data-customer-no="${safe(person.no)}">${safe(person.name)}（${safe(person.no)}）</button>`).join(''):'未找到已入库客户'}</div></div>`:`<input id="wecomFormCustomer" type="text" aria-label="客户姓名" placeholder="请填写未入库客户姓名" value="${safe(draft.customerName)}" maxlength="80" required></div>`}`);
  }
  function courseMarkup(course,group,index) {
    const context = `data-group-id="${safe(group.id)}" data-course-index="${index}"`;
    const attr = key => `${context} data-course-field="${key}"`;
    const input = (key,value,type='text',extra='') => `<input type="${type}" ${attr(key)} value="${safe(value)}" ${extra}>`;
    const row = (label,control) => `<label><span>${label}</span>${control}</label>`;
    const progress=consultProgressField(group);
    const progressControl=progress.key==='studentResult'
      ? input(progress.key,course.studentResult||'','text','placeholder="请输入目前成绩"')
      : select(consultStudentLevels,course.studentLevel||consultStudentLevels[0],attr(progress.key),false);
    const hours=`<div class="wecom-hour-step"><button type="button" data-action="adjust-hours" ${context} data-delta="-0.25" aria-label="减少课时">−</button>${input('hours',course.hours,'number','min="0" step="0.25" inputmode="decimal" aria-label="课时"')}<button type="button" data-action="adjust-hours" ${context} data-delta="0.25" aria-label="增加课时">+</button></div>`;
    return `<section class="wecom-course-card"><div class="wecom-course-head"><strong>${safe(courseLabel(course)||'请选择科目')}</strong><div><button type="button" data-action="change-course" ${context}>更换</button><button type="button" data-action="remove-course" ${context}>移除</button></div></div><div class="wecom-course-grid">`+
      `<div class="wecom-course-meta"><span>模块</span><strong>${readText(course.module)}</strong></div>`+
      row(progress.label,progressControl)+
      row('校区',select(consultCampuses,course.mode==='线上'?'':course.campus,attr('campus')+(course.mode==='线上'?' disabled':'')))+
      `<div class="wecom-hours-field"><span>课时</span>${hours}</div></div></section>`;
  }
  const courseLabel = course => [course.subject,course.board,course.grade,course.mode].filter(value=>value&&value!=='--').join('-');
  const groupHeading=group=>planPackageHeading(group,draft.consultType);
  const groupSummary = group => `<dl class="wecom-course-group-summary"><div><dt>课程包</dt><dd data-wecom-package-heading>${safe(groupHeading(group))}</dd></div></dl>`;
  function coursesMarkup() {
    return draft.groups.map(group => `<section class="wecom-course-group">${groupSummary(group)}
      <div class="wecom-group-levels"><span>教师级别 <em aria-hidden="true">*</em></span>${levelPicker.render(group.teacherLevels,`data-wecom-group-levels="${safe(group.id)}"`,{required:true})}</div>
      ${group.courses.map((course,index)=>courseMarkup(course,group,index)).join('')}<button type="button" class="wecom-add-course" data-action="add-course" data-group-id="${safe(group.id)}">＋ 添加科目</button><button type="button" class="wecom-remove-group" data-action="remove-group" data-group-id="${safe(group.id)}">移除课程包</button></section>`).join('')+'<button type="button" class="wecom-add-group" data-action="add-group">＋ 添加课程包</button>';
  }
  const allCourses=()=>draft.groups.flatMap(group=>group.courses);
  const totalHours=()=>Number(allCourses().reduce((total,course)=>total+(Number(course.hours)||0),0).toFixed(2));
  function mobileCoursesMarkup(){
    return draft.groups.map(group=>`<section class="wecom-course-group">${groupSummary(group)}
      <div class="wecom-group-levels"><span>教师级别 <em aria-hidden="true">*</em></span>${levelPicker.render(group.teacherLevels,`data-wecom-group-levels="${safe(group.id)}"`,{required:true})}</div>
      <button type="button" class="wecom-add-course" data-action="add-course" data-group-id="${safe(group.id)}">＋ 添加科目</button><button type="button" class="wecom-remove-group" data-action="remove-group" data-group-id="${safe(group.id)}">移除课程包</button></section>`).join('')+
      '<button type="button" class="wecom-add-group" data-action="add-group">＋ 添加课程包</button>';
  }
  function mobileSelectedMarkup(){
    const courses=allCourses();
    const modes=[...new Set(courses.map(course=>course.mode))].map(mode=>`${mode} ${courses.filter(course=>course.mode===mode).length}`).join(' · ');
    return `<div class="wecom-mobile-course-stats"><span>已选课程 <b>${courses.length} 门</b></span><span>总课时 <b><output data-wecom-total-hours>${totalHours()}</output> 课时</b></span><span>授课模式 <b>${safe(modes||'—')}</b></span></div>`+
      draft.groups.map(group=>`<section class="wecom-mobile-selected-group"><h3>${safe(groupHeading(group))}</h3>${group.courses.map((course,index)=>courseMarkup(course,group,index)).join('')}</section>`).join('');
  }
  function mobileMainMarkup(){
    const courses=allCourses();
    return `<section class="wecom-mobile-form-card"><h3>基本信息</h3>${basicMarkup()}</section>
      <section class="wecom-mobile-form-card"><h3>课程信息 <small>总课时 ${totalHours()} 课时</small></h3>${mobileCoursesMarkup()}</section>
      ${courses.length?`<section class="wecom-mobile-form-card"><h3>已选课程（${courses.length}门）<button type="button" class="wecom-mobile-edit-courses" data-action="edit-selected">编辑</button></h3>${courses.map(course=>`<button type="button" class="wecom-mobile-course-summary" data-action="edit-selected"><strong>${safe(courseLabel(course))}</strong><small>${safe(course.hours)} 课时 <span aria-hidden="true">›</span></small></button>`).join('')}</section>`:''}
      <section class="wecom-mobile-form-card"><h3>排课要求</h3>${matchMarkup()}</section>`;
  }
  function coursePickerMarkup() {
    const {groupId,system,item,replaceIndex,teacherLevels}=coursePicker;
    const group=draft.groups.find(entry=>entry.system===system&&entry.item===item);
    const existing=new Set((group?.courses||[]).filter((_,index)=>index!==replaceIndex).map(courseLabel));
    const catalog=item?catalogFor(item):[];
    const filters=coursePicker.filters;
    const filterFields=[['subject','科目'],['board','考试局'],['grade','年级'],['mode','授课模式']];
    const courseFilters=mobile&&item?`<div class="wecom-course-grid wecom-mobile-catalog-filters">${filterFields.map(([key,label])=>`<label><span>${label}</span>${select([...new Set(catalog.map(course=>course[key]))].filter(value=>value&&value!=='--'),filters[key],`data-catalog-filter="${key}"`)}</label>`).join('')}</div>`:'';
    const levels=`<div class="wecom-group-levels"><span>教师级别 <em aria-hidden="true">*</em></span>${levelPicker.render(teacherLevels,'data-wecom-picker-levels',{required:true})}</div>`;
    const selectors=groupId
      ? groupSummary(coursePicker)+levels
      : `<div class="wecom-course-grid">
        <div class="wecom-group-levels"><span>课程包</span><button type="button" class="consult-package-field" data-action="choose-package" aria-haspopup="dialog" aria-expanded="false">${safe(window.consultPackagePicker.label(coursePicker)||'请选择课程包')} <span aria-hidden="true">⌄</span></button></div>
        ${levels}</div>`;
    return `<section class="wecom-course-picker">${mobile?'':`<h3>${replaceIndex===undefined?'添加课程':'更换科目'}</h3>`}${selectors}${courseFilters}
      ${item?`<div class="wecom-catalog-options" aria-label="可选科目">${catalog.map((course,index)=>{
        if(Object.entries(filters).some(([key,value])=>value&&course[key]!==value))return '';
        const label=courseLabel(course),added=existing.has(label);
        if(mobile&&replaceIndex===undefined)return `<label class="wecom-mobile-course-option"><input type="checkbox" data-catalog-choice="${index}" ${added?'disabled checked':coursePicker.picked.has(index)?'checked':''}><strong>${safe(label)}</strong>${added?'<small>已添加</small>':''}</label>`;
        return `<button type="button" data-action="pick-catalog-course" data-catalog-index="${index}" ${added?'disabled':''}>${safe(label)}${added?'<span>已添加</span>':'<span aria-hidden="true">＋</span>'}</button>`;
      }).join('')||'<p>当前课程项暂无可选科目</p>'}</div>`:''}</section>`;
  }
  function matchMarkup() {
    const input = (key,type='text',extra='') => `<input type="${type}" data-field="${key}" value="${safe(draft[key])}" ${extra}>`;
    const area = (key,max,placeholder) => `<textarea data-field="${key}" maxlength="${max}" placeholder="${placeholder}">${safe(draft[key])}</textarea>`;
    const required=label=>'<span class="wecom-required" aria-hidden="true">*</span> '+label;
    return '<div class="wecom-form-grid">'+field('开课日期',input('start','date','aria-label="开课日期"'))+
      field(required('排课时间要求'),area('requirement',1000,'请输入学生可上课的日期、时段及频次要求'),'full')+
      field('附件',`<label class="wecom-upload">＋ 上传图片<input type="file" id="wecomConsultAttachments" accept=".jpg,.jpeg,.png,.bmp,image/jpeg,image/png,image/bmp" multiple hidden></label><div class="wecom-attachment-list">${draft.attachments.map((item,index)=>`<span>${safe(item.name)}<button type="button" data-action="remove-attachment" data-file-index="${index}" aria-label="移除${safe(item.name)}">×</button></span>`).join('')}</div><small>支持 JPG、PNG、BMP，最多 20 个，每个不超过 20MB</small>`,'full')+
      field(required('老师风格'),`<div class="wecom-form-choice" role="radiogroup" aria-label="老师风格">${styles.map(style=>`<label><input type="radio" name="wecomTeacherStyle" data-field="teacherStyle" value="${safe(style)}"${draft.teacherStyle===style?' checked':''}>${safe(style)}</label>`).join('')}</div>`,'full')+
      field(required('老师性别'),`<div class="wecom-form-choice" role="radiogroup" aria-label="老师性别">${['男老师','女老师','都可以'].map(gender=>`<label><input type="radio" name="wecomTeacherGender" data-field="teacherGender" value="${gender}"${draft.teacherGender===gender?' checked':''}>${gender}</label>`).join('')}</div>`,'full')+
      (draft.consultType==='自组班'?'':field('目前校内进度/需要听的知识点',area('progress',500,'请输入学生目前校内进度和需要学习的知识点'),'full'))+
      field('其他排课要求与课程备注',area('otherRequirement',500,'请输入其他排课要求或课程备注'),'full')+'</div>';
  }
  function reviewMarkup() {
    const courseGroups=draft.groups.map(group=>{
      const progress=consultProgressField(group);
      return `<h4>${safe(groupHeading(group))}</h4>${group.courses.map(course=>`<div class="wecom-review-course"><strong>${readText(course.subject)}</strong><small>${readText(course.board)} / ${readText(course.grade)} / ${readText(course.module)}　${readText(course.mode)}　${readText(course.campus)}　${safe(course.hours)}课时</small><small>${progress.label}：${readText(course[progress.key])}</small></div>`).join('')}`;
    }).join('');
    return `<div class="wecom-review"><section><h3>基本信息</h3><p>方案类型：${readText(draft.consultType)}</p><p>客户姓名：${readText(draft.customerName)}${draft.customerNo?`（${safe(draft.customerNo)}）`:''}</p></section><section><h3>课程信息</h3>${courseGroups}</section><section><h3>排课要求</h3><p>开课日期：${readText(draft.start)}</p><p>排课时间要求：${readText(draft.requirement)}</p><p>附件：${draft.attachments.length?draft.attachments.map(item=>safe(item.name)).join('、'):'—'}</p><p>老师风格：${readText(draft.teacherStyle)}</p><p>老师性别：${readText(draft.teacherGender)}</p>${draft.consultType==='自组班'?'':`<p>目前校内进度/需要听的知识点：${readText(draft.progress)}</p>`}<p>其他排课要求与课程备注：${readText(draft.otherRequirement)}</p></section></div>`;
  }
  function render(resetScroll=false) {
    const previousScroll=body.scrollTop;
    const subpage=mobile&&(coursePicker||editingCourses);
    body.innerHTML = `<div class="wecom-consult-step">${mobile?'':stepper()}${validation?`<p class="wecom-form-error" role="alert">${safe(validation)}</p>`:''}<div class="wecom-step-content">${coursePicker?coursePickerMarkup():mobile?(editingCourses?mobileSelectedMarkup():mobileMainMarkup()):[basicMarkup,coursesMarkup,matchMarkup,reviewMarkup][draft.step]()}</div></div>`;
    if(mobile){
      const back=footer.querySelector('#wecomDrawerPrevious');
      const next=footer.querySelector('#wecomDrawerNext');
      body.parentElement.querySelector('#mobileConsultFormTitle').textContent=coursePicker?(coursePicker.replaceIndex===undefined?'添加课程':'更换科目'):editingCourses?'已选课程':'新增售前咨单';
      footer.querySelector('#wecomDrawerCancel').hidden=Boolean(subpage);
      footer.querySelector('#wecomDrawerSave').hidden=Boolean(subpage);
      footer.querySelector('#wecomDrawerSubmit').hidden=Boolean(subpage);
      footer.querySelector('#wecomDrawerSubmit').textContent='发起售前咨单';
      back.hidden=!subpage;
      back.textContent='返回';
      next.hidden=!subpage||coursePicker?.replaceIndex!==undefined;
      next.textContent=coursePicker?(coursePicker.picked.size?`确认添加（${coursePicker.picked.size} 门）`:'确认添加'):'保存并返回';
      next.disabled=Boolean(coursePicker&&!coursePicker.picked.size);
      body.scrollTop=resetScroll?0:previousScroll;
      return;
    }
    const showControls = true;
    footer.querySelector('#wecomDrawerPrevious').hidden = !showControls || draft.step===0;
    footer.querySelector('#wecomDrawerPrevious').textContent = coursePicker?'返回课程列表':'上一步';
    footer.querySelector('#wecomDrawerNext').hidden = !showControls || draft.step===3 || Boolean(coursePicker);
    footer.querySelector('#wecomDrawerNext').textContent = ['选择课程','填写排课要求','下一步'][draft.step]||'下一步';
    footer.querySelector('#wecomDrawerSubmit').hidden = !showControls || draft.step!==3;
    footer.querySelector('#wecomDrawerSubmit').textContent = '发起售前咨单';
    footer.querySelector('#wecomDrawerCancel').textContent = '取消';
    footer.querySelector('#wecomDrawerCancel').hidden = showControls&&draft.step>0;
    body.scrollTop=resetScroll?0:previousScroll;
  }
  function validateStep(step) {
    if (step===0) return draft.customerMode==='registered'
      ? (draft.customerNo?'':'请从搜索结果选择已入库客户')
      : (draft.customerName.trim()?'':'请填写客户姓名');
    if (step===1) {
      if (!draft.groups.length || draft.groups.some(group=>!group.division||!group.system||!group.item||!group.courses.length)) return '请选择课程包，并为每个课程包添加科目';
      if (draft.groups.some(group=>group.courses.some(course=>!course.subject||!course.board||!course.grade))) return '请补全科目、考试局和年级';
      if (draft.groups.some(group=>group.courses.some(course=>!Number.isFinite(Number(course.hours))||Number(course.hours)<=0||Math.round(Number(course.hours)*4)!==Number(course.hours)*4))) return '课时须为 0.25 的正倍数';
    }
    if (step===2) {
      if (!draft.start) return '请选择开课日期';
      if (!draft.requirement.trim()) return '请填写排课时间要求';
      if (!draft.teacherStyle) return '请选择老师风格';
      if (!draft.teacherGender) return '请选择老师性别';
    }
    return '';
  }
  function updateField(event) {
    const target=event.target;
    if(coursePicker&&target.dataset.catalogChoice!==undefined){
      const index=Number(target.dataset.catalogChoice);
      if(target.checked)coursePicker.picked.add(index);
      else coursePicker.picked.delete(index);
      const next=footer.querySelector('#wecomDrawerNext');
      next.disabled=!coursePicker.picked.size;
      next.textContent=coursePicker.picked.size?`确认添加（${coursePicker.picked.size} 门）`:'确认添加';
      return;
    }
    if(coursePicker&&target.dataset.catalogFilter){
      const key=target.dataset.catalogFilter;
      coursePicker.filters[key]=target.value;
      render();
      body.querySelector(`[data-catalog-filter="${key}"]`)?.focus();
      return;
    }
    const pickerLevels=target.closest('[data-wecom-picker-levels]');
    if(pickerLevels&&coursePicker){
      if(event.type==='change'){
        coursePicker.teacherLevels=levelPicker.read(pickerLevels);
        const heading=body.querySelector('[data-wecom-package-heading]');
        if(heading)heading.textContent=groupHeading(coursePicker);
      }
      return;
    }
    const levelMenu=target.closest('[data-wecom-group-levels]');
    if(levelMenu){
      if(event.type==='change'){
        const group=draft.groups.find(item=>item.id===levelMenu.dataset.wecomGroupLevels);
        if(group){
          group.teacherLevels=levelPicker.read(levelMenu);
          levelMenu.closest('.wecom-course-group').querySelector('[data-wecom-package-heading]').textContent=groupHeading(group);
          persist();
        }
      }
      return;
    }
    if(target.id==='wecomFormCustomer'){
      if(draft.customerMode==='unregistered'){
        draft.customerName=target.value;
        persist();
        return;
      }
      searchQuery=target.value;
      draft.customerName='';
      draft.customerNo='';
      searchResults=null;
      const results=body.querySelector('.wecom-customer-results');
      if(results)results.innerHTML='';
      persist();
      return;
    }
    if (target.type==='file'&&target.id==='wecomConsultAttachments') {
      const files=[...target.files];
      if (draft.attachments.length+files.length>20||files.some(file=>file.size>20*1024*1024)) { validation='最多上传20张图片，单张不超过20MB'; render(); return; }
      draft.attachments.push(...files.map(file=>({name:file.name,size:file.size,type:file.type})));
      validation='';persist();render();return;
    }
    const group=target.dataset.groupId && draft.groups.find(item=>item.id===target.dataset.groupId);
    if (group&&target.dataset.courseField) {
      const course=group.courses[Number(target.dataset.courseIndex)];
      if (!course) return;
      course[target.dataset.courseField]=target.value;
      if(target.dataset.courseField==='hours')updateTotalHours();
      persist();return;
    }
    if (!target.dataset.field || (target.type==='radio'&&!target.checked)) return;
    if(target.dataset.field==='start'){
      if(event.type!=='change'||target.value===draft.start)return;
      const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'});
      const now=Date.now();
      if([format.format(now),format.format(now+86400000)].includes(target.value)){
        const urgent=body.parentElement.querySelector('[data-wecom-urgent]');
        if(urgent){
          urgent.returnValue='';
          const date=target.value;
          target.value=draft.start;
          urgent.addEventListener('close',()=>{
            if(urgent.returnValue==='confirm'){draft.start=date;target.value=date;persist();}
            else{target.focus();try{target.showPicker();}catch{}}
          },{once:true});
          urgent.showModal();
          return;
        }
      }
    }
    draft[target.dataset.field]=target.value;
    if(target.dataset.field==='consultType'){
      body.querySelectorAll('[data-wecom-package-heading]').forEach((heading,index)=>{heading.textContent=groupHeading(draft.groups[index]);});
    }
    persist();
  }
  function updateTotalHours(){
    const output=body.querySelector('[data-wecom-total-hours]');
    if(output)output.textContent=totalHours();
  }
  function registeredCustomers() {
    const saved=read(storageKey);
    return [...customerCatalog,...(Array.isArray(saved)?saved.filter(item=>item.customerNo&&item.customerName).map(item=>({name:item.customerName,no:item.customerNo})):[])];
  }
  function searchCustomers() {
    const query=searchQuery.trim().toLowerCase();
    const people=registeredCustomers();
    searchResults=query?[...new Map(people.filter(item=>item.name.toLowerCase().includes(query)||item.no.toLowerCase().includes(query)).map(item=>[item.no,item])).values()].slice(0,6):[];
    render();
  }
  function onBodyClick(event) {
    const button=event.target.closest('[data-action]');if(!button)return;
    if(button.disabled)return;
    const action=button.dataset.action;
    const group=draft.groups.find(item=>item.id===button.dataset.groupId);
    if(action==='customer-mode'){
      if(draft.customerMode===button.dataset.mode)return;
      draft.customerMode=button.dataset.mode;
      draft.customerName='';
      draft.customerNo='';
      searchQuery='';searchResults=null;validation='';persist();render();
      body.querySelector('#wecomFormCustomer')?.focus();
      return;
    }
    if(action==='search-customer'){searchCustomers();return;}
    if(action==='choose-customer'){
      const person=searchResults?.find(item=>item.no===button.dataset.customerNo);
      if(person){draft.customerName=person.name;draft.customerNo=person.no;searchQuery=`${person.name}（${person.no}）`;searchResults=null;validation='';persist();render();body.querySelector('#wecomFormCustomer')?.focus();}
      return;
    }
    if(action==='edit-selected'){editingCourses=true;validation='';render(true);return;}
    if(action==='add-group'||group&&(action==='add-course'||action==='change-course')){
      coursePicker={groupId:group?.id,division:group?.division||'',system:group?.system||'',item:group?.item||'',
        teacherLevels:[...(group?.teacherLevels||['普通'])],
        replaceIndex:action==='change-course'?Number(button.dataset.courseIndex):undefined,picked:new Set(),filters:{}};
      validation='';render(true);body.querySelector('[data-action="choose-package"], [data-action="pick-catalog-course"]:not(:disabled)')?.focus();return;
    }
    if(action==='choose-package'){
      window.consultPackagePicker.open(button,coursePicker,selection=>{
        if(window.consultPackagePicker.label(selection)===window.consultPackagePicker.label(coursePicker))return;
        Object.assign(coursePicker,selection);
        coursePicker.picked.clear();
        coursePicker.filters={};
        const existing=draft.groups.find(group=>group.system===selection.system&&group.item===selection.item);
        if(existing)coursePicker.teacherLevels=[...existing.teacherLevels];
        render();
        body.querySelector('[data-action="choose-package"]')?.focus();
      });
      return;
    }
    if(action==='pick-catalog-course'&&coursePicker?.item){
      addPickedCourses([Number(button.dataset.catalogIndex)]);
      return;
    }
    if(action==='adjust-hours'&&group){
      const course=group.courses[Number(button.dataset.courseIndex)];
      if(!course)return;
      course.hours=Math.max(0,(Number(course.hours)||0)+Number(button.dataset.delta)).toFixed(2);
      button.parentElement.querySelector('[data-course-field="hours"]').value=course.hours;
      updateTotalHours();
      persist();return;
    }
    if(action==='remove-group'&&group){draft.groups=draft.groups.filter(item=>item!==group);persist();render();return;}
    if(action==='remove-course'&&group){group.courses.splice(Number(button.dataset.courseIndex),1);persist();render();return;}
    if(action==='remove-attachment'){draft.attachments.splice(Number(button.dataset.fileIndex),1);persist();render();}
  }
  function addPickedCourses(indices){
    const {division,system,item,replaceIndex,teacherLevels}=coursePicker;
    const catalog=catalogFor(item);
    const choices=indices.map(index=>catalog[index]).filter(Boolean);
    if(!choices.length)return;
    let group=draft.groups.find(entry=>entry.system===system&&entry.item===item);
    if(!group){
      group={id:'g'+Date.now(),division,system,item,courses:[]};
      draft.groups.push(group);
    }
    group.teacherLevels=[...teacherLevels];
    const firstIndex=replaceIndex??group.courses.length;
    for(const picked of choices){
      if(group.courses.some((course,index)=>index!==replaceIndex&&courseLabel(course)===courseLabel(picked)))continue;
      const course={...blankCourse(),...group.courses[replaceIndex],...picked};
      course.campus=course.mode==='线上'?'':course.campus||'舜元中心';
      group.courses[replaceIndex??group.courses.length]=course;
    }
    coursePicker=null;
    if(mobile)editingCourses=true;
    persist();render(mobile);
    const hours=[...body.querySelectorAll('[data-course-field="hours"]')].find(input=>input.dataset.groupId===group.id&&Number(input.dataset.courseIndex)===firstIndex);
    if(!mobile)hours?.focus();
  }
  function next() {
    if (phase!=='editing') return;
    if(mobile){
      if(coursePicker)addPickedCourses([...coursePicker.picked]);
      else{editingCourses=false;validation='';render(true);}
      return;
    }
    validation=validateStep(draft.step);
    if(validation){render();return;}
    draft.step=Math.min(3,draft.step+1);validation='';persist();render(true);
  }
  function back(){
    if(coursePicker)coursePicker=null;
    else if(editingCourses)editingCourses=false;
    else return false;
    validation='';render(true);return true;
  }
  function previous() { if(phase!=='editing'||back())return;draft.step=Math.max(0,draft.step-1);validation='';persist();render(true); }
  function analysisPayload() {
    const courses=draft.groups.flatMap(group=>group.courses.map(course=>{
      const progress=consultProgressField(group);
      return {
        groupId:group.id,division:group.division,system:group.system,item:group.item,
        teacherLevels:[...group.teacherLevels],classType:'1v1',subject:course.subject,board:course.board,
        grade:course.grade,module:course.module||'/',mode:course.mode,historicalTeacher:'无',
        currentTeacher:'',teacherDiscussed:'',studentLevel:'',studentResult:'',
        [progress.key]:String(course[progress.key]||'').trim(),
        hours:Number(course.hours),campus:course.mode==='线上'?'':course.campus
      };
    }));
    return {
      consultType:draft.consultType,customerName:draft.customerName.trim(),customerNo:draft.customerNo,
      advisorName:'李春玲',start:draft.start,endMode:'FINISH_ALL',end:'',scheduleType:'此科目新排',
      timeRequirement:'vague',preciseTime:null,requirement:draft.requirement.trim(),
      attachments:draft.attachments,teacherStyles:[draft.teacherStyle],teacherGender:draft.teacherGender,
      progress:draft.consultType==='自组班'?'':draft.progress.trim(),otherRequirement:draft.otherRequirement.trim(),courses
    };
  }
  function submit(){
    if(phase!=='editing')return;
    for(let step=0;step<3;step++){
      validation=validateStep(step);
      if(validation){draft.step=step;render(true);return;}
    }
    persist();
    phase='handed-off';
    onSubmitted(analysisPayload());
  }
  function mount(config) {
    body=config.body;footer=config.footer;onSubmitted=config.onSubmitted;onSaved=config.onSaved;mobile=Boolean(config.mobile);editingCourses=false;customerName=config.customerName||'当前微信客户';
    draftKey='wecom-consult-draft:'+customerName;
    const saved=read(draftKey);
    const customerNo=registeredCustomers().find(person=>person.name===customerName)?.no||'';
    draft={...blankDraft(customerNo?customerName:'',customerNo),...(saved&&typeof saved==='object'?saved:{})};
    if(saved&&!saved.customerMode&&saved.customerName&&!draft.customerNo&&saved.customerName!==customerName)draft.customerMode='unregistered';
    if(draft.customerMode==='registered'&&draft.customerName===customerName&&!draft.customerNo)draft.customerNo=customerNo;
    if(draft.customerMode==='unregistered')draft.customerNo='';
    draft.groups=Array.isArray(draft.groups)?draft.groups.filter(group=>group.system&&group.item&&group.courses?.length):[];
    for(const group of draft.groups){
      group.division ||= divisionForSystem(group.system);
      group.item=consultCourseItem(group.system,group.item);
      group.teacherLevels=levelPicker.requiredLevels(group.teacherLevels);
    }
    if(!Array.isArray(draft.attachments))draft.attachments=[];
    draft.step=0;
    coursePicker=null;
    phase='editing';searchResults=null;searchQuery=draft.customerNo?`${draft.customerName}（${draft.customerNo}）`:'';validation='';
    if(!mounted){
      body.addEventListener('input',event=>{if(event.target.type!=='file')updateField(event);});
      body.addEventListener('change',event=>updateField(event));
      body.addEventListener('click',onBodyClick);
      body.addEventListener('keydown',event=>{
        if(event.target.id==='wecomFormCustomer'&&event.key==='Enter'&&draft.customerMode==='registered'){event.preventDefault();searchCustomers();}
      });
      footer.querySelector('#wecomDrawerPrevious').addEventListener('click',previous);
      footer.querySelector('#wecomDrawerNext').addEventListener('click',next);
      footer.querySelector('#wecomDrawerSubmit').addEventListener('click',submit);
      footer.querySelector('#wecomDrawerSave')?.addEventListener('click',()=>{if(persist())onSaved?.();else{validation='暂存失败，请重试';render(true);}});
      mounted=true;
    }
    render(true);
  }
  const pause=()=>persist();
  window.WecomConsultForm={mount,pause,back};
})();
