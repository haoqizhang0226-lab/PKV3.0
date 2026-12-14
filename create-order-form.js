(() => {
  const form = document.getElementById('createOrderForm');
  const search = document.getElementById('createStudentSearch');
  const suggestions = document.getElementById('createStudentSuggestions');
  const details = document.getElementById('createStudentDetails');
  const progress = document.getElementById('createProgress');
  const showProgress = !document.documentElement.classList.contains('embedded-homeroom-order');
  if(!showProgress){
    progress.closest('label').hidden=true;
    progress.disabled=true;
  }
  const imageExtensions = ['jpg','jpeg','png','bmp'];
  const timeAttachments = {id:'createRequirementAttachment',files:[],extensions:imageExtensions,formats:'JPG、PNG、BMP'};
  const otherAttachments = {id:'createOtherRequirementAttachment',files:[],extensions:[...imageExtensions,'pdf','doc','docx','xls','xlsx','txt'],formats:'图片、PDF、Word、Excel、TXT'};
  const sampleStudents = [
    {name:'刘大礼',number:'VA100012345',english:'Ella Du',gender:'女',grade:'12',birthday:'1998-03-13',age:'16岁',country:'英国',phone:'139****8976',wechat:'2****4',email:'13917694897@163.com',school:'上海市浦东新区建平路中心高级学习西校区'},
    {name:'授课反馈产品验收',number:'VA100078710',english:'--',gender:'男',grade:'8年级',birthday:'--',age:'--',country:'--',phone:'138****9993',wechat:'Z****2',email:'--',school:'上海市建平中学'},
    {name:'陈同学',number:'VA100086215',english:'--',gender:'女',grade:'9年级',birthday:'--',age:'--',country:'--',phone:'--',wechat:'--',email:'--',school:'--'},
    {name:'王同学',number:'VA100094332',english:'--',gender:'男',grade:'10年级',birthday:'--',age:'--',country:'--',phone:'--',wechat:'--',email:'--',school:'--'},
    {name:'张同学',number:'VA100073946',english:'--',gender:'--',grade:'8年级',birthday:'--',age:'--',country:'--',phone:'--',wechat:'--',email:'--',school:'--'}
  ];
  const fields = ['english','gender','grade','birthday','age','country','phone','wechat','email','school'];
  const safe = value => String(value ?? '').replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  let student = null;

  function catalog() {
    const records = new Map(sampleStudents.map(item => [item.name + '|' + item.number,item]));
    for (const order of allOrders) {
      const data = order.submission;
      if (!data?.student) continue;
      const item = data.studentInfo || {name:data.student,number:data.customerNo || '',grade:'--'};
      records.set(item.name + '|' + item.number,item);
    }
    return [...records.values()];
  }
  function renderStudent() {
    details.hidden = false;
    fields.forEach(key => {
      const node = details.querySelector('[data-student-field="' + key + '"]');
      if (node) node.textContent = student?.[key] || '--';
    });
  }
  function showSuggestions() {
    const query = search.value.trim().toLowerCase();
    const matches = catalog().filter(item => !query || item.name.toLowerCase().includes(query) || (item.number || '').toLowerCase().includes(query)).slice(0,8);
    suggestions.innerHTML = matches.map((item,index) => '<button type="button" data-student-index="' + index + '">' + safe(item.name) + '<small>' + safe(item.number || '暂无编号') + '</small></button>').join('');
    suggestions._matches = matches;
    suggestions.hidden = matches.length === 0;
  }
  function setStudentName(name,number = '') {
    const found = catalog().find(item => item.name === name && (!number || item.number === number)) ||
      catalog().find(item => item.name === name);
    student = found ? {...found,number:number || found.number || ''} :
      {name,number,english:'--',gender:'--',grade:'--',birthday:'--',age:'--',country:'--',phone:'--',wechat:'--',email:'--',school:'--'};
    search.value = name;
    suggestions.hidden = true;
    renderStudent();
    window.createOrderPackages?.setStudentSelected(true,student.number);
  }
  function selectExistingStudent(name,number) {
    const found = catalog().find(item => item.name === name && item.number === number);
    if (found) { setStudentName(found.name,found.number); return true; }
    search.value = name || '';
    student = null;
    renderStudent();
    window.createOrderPackages?.setStudentSelected(false);
    showSuggestions();
    return false;
  }
  function renderAttachments(attachment) {
    document.getElementById(attachment.id+'List').innerHTML = attachment.files.map((file,index) =>
      '<span>' + safe(file.name) + '<button type="button" data-remove-attachment="' + index + '" aria-label="移除' + safe(file.name) + '">×</button></span>').join('');
  }
  function addFiles(files,attachment) {
    const target = attachment.files;
    for (const file of files) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (!attachment.extensions.includes(extension) || file.size > 20 * 1024 * 1024) {
        toast('附件仅支持 ' + attachment.formats + '，单个文件不超过 20MB');
        continue;
      }
      if (target.some(item => item.name === file.name && (item.size === file.size || item.size == null))) continue;
      if (target.length >= 20) { toast('最多上传 20 个附件'); break; }
      target.push(window.selfClassRequirementImages.capture(file));
    }
    renderAttachments(attachment);
  }
  function setAttachments(attachment,files=[]) {
    document.getElementById(attachment.id+'Input').value = '';
    attachment.files = files.map(file=>typeof file==='string'?{name:file}:file).filter(file=>file?.name);
    renderAttachments(attachment);
  }
  function updateCounter(input) {
    const counter = document.querySelector('[data-counter-for="' + input.id + '"]');
    if (counter) counter.textContent = input.value.length + '/' + input.maxLength;
  }
  function reset() {
    student = null;
    search.value = '';
    suggestions.hidden = true;
    renderStudent();
    window.createOrderPackages?.setStudentSelected(false);
    form.querySelectorAll('.create-other-section input[type="checkbox"],.create-other-section input[type="radio"]').forEach(input => { input.checked = false; });
    form.querySelector('#createStudyPurposes input[value="校内备考"]').checked = true;
    form.querySelector('input[name="createFamilyRelation"][value="父母主导"]').checked = true;
    form.querySelector('#createTeacherStyles input[value="可全英文"]').checked = true;
    form.querySelector('input[name="createTeacherGender"][value="女老师"]').checked = true;
    for (const id of ['createProgress','createOtherRequirement','createExamDate']) {
      const input = document.getElementById(id);
      input.value = '';
      if (input.tagName === 'TEXTAREA') updateCounter(input);
    }
    setAttachments(timeAttachments);
    setAttachments(otherAttachments);
  }
  function read() {
    const checked = selector => [...form.querySelectorAll(selector)].filter(input => input.checked).map(input => input.value);
    return {
      studentInfo:student ? {...student} : {name:search.value.trim(),number:''},
      customerNo:student?.number || '',
      requirementAttachments:[...timeAttachments.files],
      extra:{
        teacherStyles:checked('#createTeacherStyles input'),
        teacherGender:form.querySelector('input[name="createTeacherGender"]:checked')?.value || '',
        ...(showProgress?{progress:progress.value.trim()}:{}),
        otherRequirement:document.getElementById('createOtherRequirement').value.trim(),
        otherRequirementAttachments:[...otherAttachments.files],
        examDate:document.getElementById('createExamDate').value,
        studyPurposes:checked('#createStudyPurposes input'),
        familyRelation:form.querySelector('input[name="createFamilyRelation"]:checked')?.value || ''
      }
    };
  }
  function setFromSubmission(submission) {
    reset();
    const info = submission.studentInfo || {};
    student = {...info,name:info.name || submission.student || '',number:info.number || submission.customerNo || ''};
    search.value = student.name;
    renderStudent();
    window.createOrderPackages?.setStudentSelected(true,student.number);
    const extra = submission.extra || {};
    const other = window.orderAnalysisSummary.otherRequirements(submission);
    for (const [id,value] of Object.entries({createProgress:extra.progress,createOtherRequirement:other.text,createExamDate:extra.examDate})) {
      const input = document.getElementById(id);
      input.value = value || '';
      if (input.tagName === 'TEXTAREA') updateCounter(input);
    }
    for (const [selector,values] of [['#createTeacherStyles input',extra.teacherStyles],['#createStudyPurposes input',extra.studyPurposes]]) {
      form.querySelectorAll(selector).forEach(input => { input.checked = Array.isArray(values) && values.includes(input.value); });
    }
    for (const [name,value] of [['createTeacherGender',extra.teacherGender],['createFamilyRelation',extra.familyRelation]]) {
      const option = [...form.querySelectorAll('input[name="' + name + '"]')].find(input => input.value === value);
      if (option) option.checked = true;
    }
    setAttachments(timeAttachments,submission.requirementAttachments);
    setAttachments(otherAttachments,extra.otherRequirementAttachments??other.attachments);
  }
  function validate() {
    if (!student || search.value.trim() !== student.name) {
      toast('请从搜索结果中选择学生'); search.focus(); return false;
    }
    if (!form.querySelector('#createTeacherStyles input:checked')) {
      toast('请选择老师风格'); form.querySelector('#createTeacherStyles input')?.focus(); return false;
    }
    if (!form.querySelector('input[name="createTeacherGender"]:checked')) {
      toast('请选择老师性别'); form.querySelector('input[name="createTeacherGender"]')?.focus(); return false;
    }
    if (showProgress&&!progress.value.trim()) {
      toast('请填写目前校内进度或需要听的知识点'); progress.focus(); return false;
    }
    return true;
  }

  search.addEventListener('focus',showSuggestions);
  search.addEventListener('input',() => {
    if (student && student.name !== search.value.trim()) {
      student = null;
      window.createOrderPackages?.setStudentSelected(false);
    }
    renderStudent();
    showSuggestions();
  });
  suggestions.addEventListener('click',event => {
    const button = event.target.closest('[data-student-index]');
    if (!button) return;
    const item = suggestions._matches[Number(button.dataset.studentIndex)];
    if (item) setStudentName(item.name,item.number);
  });
  document.addEventListener('click',event => {
    if (!event.target.closest('.create-student-search')) suggestions.hidden = true;
  });
  for (const id of ['createProgress','createOtherRequirement']) {
    const input = document.getElementById(id);
    input.addEventListener('input',() => updateCounter(input));
  }
  for (const attachment of [timeAttachments,otherAttachments]) {
    const input = document.getElementById(attachment.id+'Input');
    const drop = document.getElementById(attachment.id+'Drop');
    const list = document.getElementById(attachment.id+'List');
    input.addEventListener('change',() => { addFiles(input.files,attachment); input.value = ''; });
    drop.addEventListener('dragover',event => { event.preventDefault(); drop.classList.add('is-dragging'); });
    drop.addEventListener('dragleave',() => drop.classList.remove('is-dragging'));
    drop.addEventListener('drop',event => { event.preventDefault(); drop.classList.remove('is-dragging'); addFiles(event.dataTransfer.files,attachment); });
    list.addEventListener('click',event => {
      const button = event.target.closest('[data-remove-attachment]');
      if (!button) return;
      attachment.files.splice(Number(button.dataset.removeAttachment),1);
      renderAttachments(attachment);
    });
  }
  renderStudent();
  window.createOrderDetails = {reset,read,setFromSubmission,validate,setStudentName,selectExistingStudent,studentNumber:() => student?.number || ''};
})();
