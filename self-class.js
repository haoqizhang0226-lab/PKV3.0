(() => {
  const get = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const storageKey = 'teacher-scheduling-v3-self-classes';
  const initialRows = [
    ['帮答测试008-英联邦学科-ALEVEL-会计-1v1','01077801261106-0001','1v1','新班','不可报名','1v1',10,'9000.00','李春玲 (VA000261)',1],
    ['虚拟订单超时关闭-英联邦学科-ALEVEL-数学-1v1','01077801261114-0075','1v1','已关闭','不可报名','1v1',10,'9000.00','--',0],
    ['自动匹配班主任-04-英联邦学科-ALEVEL-会计','01077801261028-0004','1v1','新班','不可报名','1v1',2,'1800.00','李春玲 (VA000261)',1],
    ['回归教室匹配','01077803261019-0002','预设班','新班','不可报名','1v3',4,'400.00','李春玲 (VA000261)',0],
    ['帮答测试008-英联邦学科-ALEVEL-心理-1v1','01077837261019-0001','1v1','新班','不可报名','1v1',4,'2400.00','李春玲 (VA000261)',1],
    ['帮答测试008-英联邦学科-ALEVEL-物理-1v1','01077815261015-0001','1v1','新班','不可报名','1v1试听',2,'1800.00','测试老师111 (000651)',1],
    ['教室匹配-自组班-04','01071003261008-0003','自组班','新班','可报名','1v3',9,'5670.00','测试518 (VA700004)',1],
    ['教室匹配-自组班-03','01071003261008-0002','自组班','新班','可报名','1v3',9,'5670.00','测试518 (VA700004)',1]
  ];
  let saved = [];
  try { const value = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(value)) saved = value; } catch {}
  let rows = saved.concat(initialRows.map((item,index) => ({id:'sample-'+index,name:item[0],number:item[1],type:item[2],status:item[3],registration:item[4],classType:item[5],hours:item[6],price:item[7],teacher:item[8],students:item[9]})));
  let page = 1;
  let filters = {};
  let stage = 1;
  let draft;
  let uploaded = [];
  let selectedCourseKeys = new Set();
  const catalog = [
    {subject:'计算机',board:'AQA',grade:'AS',mode:'线上'},
    {subject:'物理',board:'AQA',grade:'AS',mode:'线下'},
    {subject:'心理',board:'AQA',grade:'AS',mode:'线下'},
    {subject:'物理',board:'CAIE',grade:'AS',mode:'线下'},
    {subject:'数学',board:'EDX',grade:'AS',mode:'线上'},
    {subject:'商务',board:'OCR',grade:'AS',mode:'线上'},
    {subject:'会计',board:'EDX',grade:'AS',mode:'线下'}
  ];
  const newDraft = () => ({division:'英联邦',system:'英联邦学科',item:'ALEVEL',classType:'1v3',courses:[{...catalog[0],currentGrade:'1',expectedGrade:'10',campus:'/',hours:10,teacher:'无',discussed:'是'}],registrationFrom:'2026-11-09',registrationTo:'2026-11-09',start:'2026-11-09',end:'2026-11-30',capacity:3,minimum:2,formLinked:'不关联',students:['授课反馈产品验收'],description:'',notes:''});
  const options = (values,current) => values.map(value => `<option${value===current?' selected':''}>${safe(value)}</option>`).join('');
  function persist() { try { localStorage.setItem(storageKey,JSON.stringify(rows.filter(row => !String(row.id).startsWith('sample-')))); } catch {} }
  function renderList() {
    const source = rows.filter(row => (!filters.name || row.name.includes(filters.name)) && (!filters.teacher || row.teacher.includes(filters.teacher)) && (!filters.type || row.type===filters.type) && (!filters.vacancy || (filters.vacancy==='有空位' ? row.students<3 : row.students>=3)));
    const size = parseInt(get('selfClassPageSize').value,10) || 10;
    const pages = Math.max(1,Math.ceil(source.length/size)); page=Math.min(page,pages);
    get('selfClassRows').innerHTML = source.slice((page-1)*size,page*size).map(row => { const remark=window.smartClassRemark?.(row)||'--'; return `<tr><td><button type="button" class="self-class-link" data-class-view="${safe(row.id)}" title="${safe(row.name)}">${safe(row.name)}</button></td><td>${safe(row.number)}</td><td>${safe(row.type)}</td><td>${safe(row.status)}</td><td>${safe(row.registration)}</td><td>${safe(row.classType)}</td><td>${safe(row.hours)}</td><td>${safe(row.price)}</td><td><a href="#" onclick="return false">${safe(row.teacher)}</a></td><td>--</td><td>${safe(row.students)}</td><td class="self-class-remark" title="${safe(remark)}">${safe(remark)}</td><td></td></tr>`; }).join('') || '<tr><td colspan="13" class="self-class-empty">暂无符合条件的班级</td></tr>';
    get('selfClassPageNumber').textContent=page;
    get('selfClassCount').textContent=`共 ${source.length} 条`;
    get('selfClassPrev').disabled=page<=1;
    get('selfClassNext').disabled=page>=pages;
  }
  window.renderSelfClasses = renderList;
  function renderSteps() {
    get('selfClassSteps').innerHTML=['班级信息','学员信息','排课信息'].map((label,index) => `<div class="self-class-step ${stage>index+1?'done':stage===index+1?'current':''}"><span>${stage>index+1?'✓':index+1}</span>${label}</div>`).join('');
    get('selfClassBack').hidden=stage===1;
    get('selfClassNextStep').textContent=stage===3?'申请':'下一步';
  }
  function courseRow(course,index) { return `<tr data-course-index="${index}"><td>${safe(course.subject)}</td><td>${safe(course.board)}</td><td>${safe(course.grade)}</td><td><input class="self-class-small-input" data-course-field="currentGrade" value="${safe(course.currentGrade||'')}"></td><td><input class="self-class-small-input" data-course-field="expectedGrade" value="${safe(course.expectedGrade||'')}"></td><td>${safe(course.mode)}</td><td>${safe(course.campus||'/')}</td><td><span class="self-class-hour-control"><button type="button" data-hour-step="-0.25">−</button><input type="number" min="0.25" step="0.25" data-course-field="hours" value="${safe(course.hours||10)}"><button type="button" data-hour-step="0.25">＋</button></span></td><td><input class="self-class-small-input" data-course-field="teacher" value="${safe(course.teacher||'无')}"></td><td><select data-course-field="discussed">${options(['是','否'],course.discussed)}</select></td><td><button type="button" class="self-class-remove-course" data-remove-course="${index}" aria-label="删除课程">−</button></td></tr>`; }
  function stageOne() { return `<div class="self-class-stage-one"><div class="self-class-form-grid"><label><em>*</em> 归属事业部<select id="selfClassDivision">${options(['英联邦','高端','全日制','橡沐','择校'],draft.division)}</select></label><label><em>*</em> 课程体系<select id="selfClassSystem">${options(['英联邦学科','高端竞赛','全日制学校','橡沐学科'],draft.system)}</select></label><label><em>*</em> 课程项<select id="selfClassItem">${options(['ALEVEL','GCSE','IGCSE','美高同步'],draft.item)}</select></label><label><em>*</em> 班型<select id="selfClassClassType">${options(['1v3','1v4','1v5','1v6'],draft.classType)}</select></label></div><div class="self-class-course-heading"><strong><em>*</em> 包含课程 <span class="self-class-gold">★ 金牌</span></strong><span>班级所需课时: ${draft.courses.reduce((total,course)=>total+(Number(course.hours)||0),0)}</span><button type="button" class="btn primary" id="selfClassAddCourse">添加课程</button></div><div class="self-class-course-grid"><table><thead><tr><th>科目</th><th>考试局</th><th>年级</th><th>目前成绩</th><th>期望成绩</th><th>授课模式</th><th>校区</th><th>课时</th><th>当前授课老师</th><th>老师时间是否已沟通</th><th>操作</th></tr></thead><tbody>${draft.courses.map(courseRow).join('')||'<tr><td colspan="11">请点击“添加课程”选择科目</td></tr>'}</tbody></table></div><div class="self-class-bottom-grid"><label><em>*</em> 报名日期<span class="self-class-range"><input type="date" id="selfClassRegistrationFrom" value="${safe(draft.registrationFrom)}"><span>至</span><input type="date" id="selfClassRegistrationTo" value="${safe(draft.registrationTo)}"></span></label><label><em>*</em> 开课日期至结课日期<span class="self-class-range"><input type="date" id="selfClassStart" value="${safe(draft.start)}"><span>至</span><input type="date" id="selfClassEnd" value="${safe(draft.end)}"></span></label><label><em>*</em> 最大承载人数<input type="number" min="2" id="selfClassCapacity" value="${safe(draft.capacity)}"></label><label><em>*</em> 开班最低人数<input type="number" min="1" id="selfClassMinimum" value="${safe(draft.minimum)}"></label><label>是否关联自评表<span class="self-class-radio-line"><label><input type="radio" name="selfClassFormLinked" value="关联" ${draft.formLinked==='关联'?'checked':''}>关联</label><label><input type="radio" name="selfClassFormLinked" value="不关联" ${draft.formLinked!=='关联'?'checked':''}>不关联</label></span></label></div></div>`; }
  function stageTwo() { return `<div class="self-class-stage-two"><div class="self-class-student-toolbar"><strong>选择学员</strong><span>已选 ${draft.students.length} 人 / 最多 ${draft.capacity} 人</span></div><label class="self-class-student-search">学员姓名 <input type="search" id="selfClassStudentSearch" placeholder="请输入学生姓名或编号进行搜索"></label><div class="self-class-student-choices">${[['授课反馈产品验收','VA100078710','8年级'],['王发发','VA100078711','8年级'],['张同学','VA100078712','AS']].map(([name,number,grade])=>`<label><input type="checkbox" value="${safe(name)}" ${draft.students.includes(name)?'checked':''}><span><strong>${safe(name)}</strong><small>${safe(number)}　${safe(grade)}</small></span></label>`).join('')}</div><p>选中的学员将加入该自组班。可返回上一步调整班级信息。</p></div>`; }
  function stageThree() { return `<div class="self-class-stage-three"><label class="self-class-field"><span><em>*</em> 排课时间要求</span><textarea id="selfClassDescription" required placeholder="请填写具体的排课日期、频次和上课时段">${safe(draft.description)}</textarea></label><label class="self-class-field"><span>排课单备注</span><textarea id="selfClassNotes" placeholder="可填写其他需要教务知晓的信息">${safe(draft.notes)}</textarea></label><div class="self-class-field"><span>上传沟通凭证</span><label class="self-class-upload" for="selfClassFiles"><span class="self-class-upload-cloud">☁</span><span>将文件拖到此处，或 <b>点击上传</b></span><input id="selfClassFiles" type="file" accept=".jpeg,.jpg,.png,.bmp,.mp3,.m4a,.wav" multiple hidden></label><small>仅支持 jpeg、jpg、png、bmp、mp3、m4a、wav，最多上传20个文件，单份文件大小限制20M以内。</small><div id="selfClassFileNames">${uploaded.map((file,index)=>`<span>${safe(file.name)} <button type="button" data-remove-file="${index}" aria-label="移除附件">×</button></span>`).join('')}</div></div></div>`; }
  function renderWizard() { renderSteps(); get('selfClassWizardBody').innerHTML=stage===1?stageOne():stage===2?stageTwo():stageThree(); }
  function captureStage() {
    if(stage===1){
      draft.division=get('selfClassDivision').value;draft.system=get('selfClassSystem').value;draft.item=get('selfClassItem').value;draft.classType=get('selfClassClassType').value;
      draft.registrationFrom=get('selfClassRegistrationFrom').value;draft.registrationTo=get('selfClassRegistrationTo').value;draft.start=get('selfClassStart').value;draft.end=get('selfClassEnd').value;draft.capacity=Number(get('selfClassCapacity').value);draft.minimum=Number(get('selfClassMinimum').value);draft.formLinked=document.querySelector('input[name="selfClassFormLinked"]:checked')?.value||'不关联';
      get('selfClassWizardBody').querySelectorAll('[data-course-index]').forEach(row=>{const course=draft.courses[Number(row.dataset.courseIndex)];row.querySelectorAll('[data-course-field]').forEach(control=>course[control.dataset.courseField]=control.dataset.courseField==='hours'?Number(control.value):control.value);});
    }else if(stage===2){ draft.students=[...get('selfClassWizardBody').querySelectorAll('.self-class-student-choices input:checked')].map(input=>input.value); }
    else {draft.description=get('selfClassDescription').value.trim();draft.notes=get('selfClassNotes').value.trim();}
  }
  function validateStage(){if(stage===1){if(!draft.courses.length){toast('请添加至少一门课程');return false}if(!draft.start||!draft.end||draft.end<draft.start){toast('请选择有效的开课日期和结课日期');return false}if(!draft.registrationFrom||!draft.registrationTo){toast('请选择报名日期');return false}if(!draft.capacity||!draft.minimum||draft.minimum>draft.capacity){toast('请检查开班人数');return false}if(draft.courses.some(course=>!course.hours||course.hours*4%1!==0)){toast('课程课时须为 0.25 的正倍数');return false}}
    if(stage===2&&!draft.students.length){toast('请至少选择一位学员');return false}
    if(stage===3&&!draft.description){toast('请填写排课时间要求');return false}return true;}
  function openWizard(){draft=newDraft();uploaded=[];stage=1;renderWizard();get('selfClassWizard').hidden=false;document.body.classList.add('self-class-dialog-open');}
  function closeWizard(){get('selfClassWizard').hidden=true;document.body.classList.remove('self-class-dialog-open');}
  function appendUploads(files){const accepted=[...files].filter(file=>{const valid=/\.(jpeg|jpg|png|bmp|mp3|m4a|wav)$/i.test(file.name)&&file.size<=20*1024*1024;if(!valid)toast('仅支持指定格式且单个文件不能超过20MB');return valid;});uploaded=[...uploaded,...accepted].slice(0,20);if(uploaded.length===20&&accepted.length)toast('最多上传20个文件');captureStage();renderWizard();}
  function courseModal(open){get('selfClassCourseModal').hidden=!open;get('selfClassCourseBackdrop').hidden=!open;}
  function renderCourseModal(){get('selfClassCourseBody').innerHTML=`<div class="self-class-course-search"><label>科目<select id="selfClassSubjectFilter">${options(['全部科目',...new Set(catalog.map(course=>course.subject))],'全部科目')}</select></label><label>考试局<select id="selfClassBoardFilter">${options(['全部考试局','AQA','CAIE','EDX','OCR'],'全部考试局')}</select></label><button type="button" class="btn primary" id="selfClassCourseSearch">查询</button></div><h3>课程列表</h3><table><thead><tr><th>选择</th><th>科目名称</th><th>考试局</th><th>年级</th><th>授课模式</th></tr></thead><tbody id="selfClassCatalogRows"></tbody></table><h3>已选课程（<span id="selfClassSelectedCount">0</span>）</h3><div id="selfClassSelectedNames"></div>`;renderCatalog();}
  function renderCatalog(){const subject=get('selfClassSubjectFilter').value,board=get('selfClassBoardFilter').value;get('selfClassCatalogRows').innerHTML=catalog.map((course,index)=>({course,index})).filter(({course})=>(subject==='全部科目'||course.subject===subject)&&(board==='全部考试局'||course.board===board)).map(({course,index})=>`<tr><td><input type="checkbox" data-catalog-index="${index}" ${selectedCourseKeys.has(index)?'checked':''}></td><td>${safe(course.subject)}</td><td>${safe(course.board)}</td><td>${safe(course.grade)}</td><td>${safe(course.mode)}</td></tr>`).join('')||'<tr><td colspan="5">暂无课程</td></tr>';get('selfClassSelectedCount').textContent=selectedCourseKeys.size;get('selfClassSelectedNames').textContent=[...selectedCourseKeys].map(index=>catalog[index].subject).join('、')||'暂无已选课程';}
  function submission(){const courses=draft.courses.map(course=>({...course,name:course.subject,system:draft.system,item:draft.item,classType:draft.classType,studentLevel:'--',historicalTeacher:'--',currentTeacher:course.teacher,teacherDiscussed:course.discussed}));return {student:draft.students[0],studentInfo:{name:draft.students[0],number:'VA100078710',grade:'8年级'},package:`${draft.division}-${draft.system}-${draft.item}`,packages:[{name:`${draft.division}-${draft.system}-${draft.item}`,system:draft.system,item:draft.item,courses}],courses,start:draft.start,endMode:'SPECIFIED_DATE',end:draft.end,type:'此科目新排',time:draft.description,requirement:draft.description,extra:{courseNote:draft.notes,vouchers:uploaded.map(file=>file.name)},selfClass:{...draft,uploaded:uploaded.map(file=>file.name)}};}
  function setAiContent(markup){get('selfClassAiContent').innerHTML=markup;}
  let selfClassAnalysis=null;
  function closeAi(){
    const drawer=get('selfClassAiDrawer');
    clearTimeout(selfClassAnalysis);
    window.analysisMotion.cancelSuccessClose(drawer);
    window.analysisMotion.stop(drawer,false);
    drawer.hidden=true;
    get('selfClassAiBackdrop').hidden=true;
  }
  function analyzeSelfClass(supplement=''){
    const drawer=get('selfClassAiDrawer'), content=get('selfClassAiContent');
    const data=submission();
    if(!supplement)setAiContent(`<div class="self-class-ai-columns"><section><h2>班级信息</h2><p>${safe(data.student)}</p><h2>课程信息</h2><p>${data.courses.map(course=>safe(course.subject)).join('、')}</p><h2>排课信息</h2><p>${safe(data.start)} 至 ${safe(data.end)}</p><p>${safe(data.requirement)}</p></section></div>`);
    window.analysisMotion.start(drawer,{title:'正在分析排课策略',description:'核对班级课程和排课时间要求',
      header:drawer.firstElementChild,surface:[content]});
    selfClassAnalysis=setTimeout(()=>{
      if(drawer.hidden)return;
      const {issues,strategy}=analyzeDemoOrderStrategy(data,supplement);
      window.analysisMotion.stop(drawer,Boolean(issues.length));
      if(issues.length){
        showIssue(issues.map(issue=>issue.text).join('；'));
        window.analysisMotion.reveal(content,'.self-class-ai-columns section');
      }else completeSubmission(data,supplement,strategy);
    },1600);
  }
  function openAi(){get('selfClassAiDrawer').hidden=false;get('selfClassAiBackdrop').hidden=false;analyzeSelfClass();}
  function showIssue(issue){setAiContent(`<div class="self-class-ai-columns"><section><h2>班级信息</h2><p><b>课程项</b>${safe(draft.item)}　<b>班型</b>${safe(draft.classType)}</p><h2>学员信息</h2><p>${draft.students.map(safe).join('、')}</p><h2>课程信息</h2><table><thead><tr><th>科目</th><th>考试局</th><th>年级</th><th>模式</th><th>课时</th></tr></thead><tbody>${draft.courses.map(course=>`<tr><td>${safe(course.subject)}</td><td>${safe(course.board)}</td><td>${safe(course.grade)}</td><td>${safe(course.mode)}</td><td>${safe(course.hours)}</td></tr>`).join('')}</tbody></table><h2>排课信息</h2><p>${safe(draft.description)}</p></section><section><h2>AI分析结果 <small>待确认</small></h2><p class="self-class-ai-issue">${safe(issue)}</p><label>补充说明<textarea id="selfClassAiReply" placeholder="请一次性补充所有待确认的排课信息"></textarea></label><div class="self-class-ai-actions"><button type="button" class="btn plain" id="selfClassAiCancel">取消</button><button type="button" class="btn primary" id="selfClassAiSubmit">提交排课</button></div></section></div>`);}
  function completeSubmission(data,supplement,strategy){
    window.clearPendingConsultId?.();
    const order=createDemoOrder(data,supplement?[{time:currentTimestamp(),text:supplement}]:[],[],null,strategy);
    order.type='自组班排课单';
    order.course=`${draft.students[0]}-${draft.system}-${draft.item}-${draft.courses.map(course=>course.subject).join('&')}-${draft.classType}-新增`;
    const item={id:'self-'+Date.now(),name:order.course,number:`010778${new Date().toISOString().slice(2,10).replace(/-/g,'')}-0001`,type:'自组班',status:'新班',registration:'可报名',classType:draft.classType,hours:draft.courses.reduce((sum,course)=>sum+Number(course.hours||0),0),price:'--',teacher:draft.courses[0]?.teacher||'--',students:draft.students.length};
    order.classNumber=item.number;
    order.className=item.name;
    order.classStatus=item.status;
    order.registrationStatus=item.registration;
    order.classTeacher=item.teacher;
    saveDemoOrders();
    rows.unshift(item);persist();renderList();renderListOrders();closeWizard();
    setAiContent('<div class="submission-success-view"><div class="submission-success" role="status"><span class="submission-success-mark" aria-hidden="true">✓</span><h2>排课单提交成功</h2><p>自组班排课单已提交</p></div></div>');
    window.analysisMotion.closeAfterSuccess(get('selfClassAiDrawer'),closeAi);
  }
  function renderListOrders(){try{window.renderList?.()}catch{}}
  get('selfClassCreate').onclick=openWizard;
  get('selfClassClose').onclick=closeWizard;get('selfClassCancel').onclick=closeWizard;
  get('selfClassBack').onclick=()=>{captureStage();if(stage>1){stage--;renderWizard();}};
  get('selfClassNextStep').onclick=()=>{captureStage();if(!validateStage())return;if(stage<3){stage++;renderWizard();}else openAi();};
  get('selfClassWizardBody').addEventListener('click',event=>{const add=event.target.closest('#selfClassAddCourse');if(add){captureStage();selectedCourseKeys=new Set();renderCourseModal();courseModal(true);return;}const remove=event.target.closest('[data-remove-course]');if(remove){captureStage();draft.courses.splice(Number(remove.dataset.removeCourse),1);renderWizard();return;}const hour=event.target.closest('[data-hour-step]');if(hour){const input=hour.parentElement.querySelector('input');input.value=Math.max(.25,Number(input.value||0)+Number(hour.dataset.hourStep)).toFixed(2);return;}const file=event.target.closest('[data-remove-file]');if(file){captureStage();uploaded.splice(Number(file.dataset.removeFile),1);renderWizard();}});
  get('selfClassWizardBody').addEventListener('change',event=>{if(event.target.id==='selfClassFiles')appendUploads(event.target.files);});
  get('selfClassWizardBody').addEventListener('input',event=>{if(event.target.id==='selfClassStudentSearch'){const query=event.target.value.trim().toLowerCase();get('selfClassWizardBody').querySelectorAll('.self-class-student-choices label').forEach(label=>{label.hidden=!label.textContent.toLowerCase().includes(query);});}});
  get('selfClassWizardBody').addEventListener('dragover',event=>{if(event.target.closest('.self-class-upload'))event.preventDefault();});
  get('selfClassWizardBody').addEventListener('drop',event=>{if(!event.target.closest('.self-class-upload'))return;event.preventDefault();appendUploads(event.dataTransfer.files);});
  get('selfClassCourseClose').onclick=()=>courseModal(false);get('selfClassCourseCancel').onclick=()=>courseModal(false);get('selfClassCourseBackdrop').onclick=()=>courseModal(false);
  get('selfClassCourseBody').addEventListener('change',event=>{if(event.target.matches('[data-catalog-index]')){const index=Number(event.target.dataset.catalogIndex);if(event.target.checked)selectedCourseKeys.add(index);else selectedCourseKeys.delete(index);renderCatalog();}});
  get('selfClassCourseBody').addEventListener('click',event=>{if(event.target.id==='selfClassCourseSearch')renderCatalog();});
  get('selfClassCourseConfirm').onclick=()=>{for(const index of selectedCourseKeys){const course=catalog[index];if(!draft.courses.some(item=>item.subject===course.subject&&item.board===course.board&&item.mode===course.mode))draft.courses.push({...course,currentGrade:'',expectedGrade:'',campus:course.mode==='线上'?'/':'雅仕校区',hours:10,teacher:'无',discussed:'是'});}courseModal(false);renderWizard();};
  get('selfClassAiClose').onclick=closeAi;get('selfClassAiBackdrop').onclick=closeAi;
  get('selfClassAiContent').addEventListener('click',event=>{
    if(event.target.id==='selfClassAiCancel'){closeAi();return;}
    if(event.target.id==='selfClassAiSubmit'){
      const answer=get('selfClassAiReply').value.trim();
      if(!answer){toast('请填写补充说明');return;}
      analyzeSelfClass(answer);
    }
  });
  get('selfClassSearch').onclick=()=>{filters={name:get('selfClassNameFilter').value.trim(),teacher:get('selfClassTeacherFilter').value.trim(),type:get('selfClassTypeFilter').value,vacancy:get('selfClassVacancyFilter').value};page=1;renderList();};
  get('selfClassReset').onclick=()=>{['selfClassNameFilter','selfClassTeacherFilter'].forEach(id=>get(id).value='');['selfClassVacancyFilter','selfClassSchoolFilter','selfClassCampusFilter','selfClassTypeFilter'].forEach(id=>get(id).selectedIndex=0);filters={};page=1;renderList();};
  get('selfClassPrev').onclick=()=>{page=Math.max(1,page-1);renderList();};get('selfClassNext').onclick=()=>{page++;renderList();};get('selfClassPageSize').onchange=()=>{page=1;renderList();};
  get('selfClassRows').addEventListener('click',event=>{
    const link=event.target.closest('[data-class-view]');
    if(!link)return;
    const item=rows.find(row=>String(row.id)===link.dataset.classView);
    if(item)window.salesClassDetail.open(item);
  });
  get('selfClassAdvanced').onclick=()=>toast('可通过当前筛选条件查询班级');
  get('myClassesPanel').querySelector('.self-class-tabs').addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;get('myClassesPanel').querySelectorAll('.self-class-tabs button').forEach(tab=>tab.classList.toggle('active',tab===button));});
  renderList();
  if(location.hash==='#my-classes')window.showSalesSection?.('classes');
})();
