(() => {
  'use strict';
  const panel=document.getElementById('hrClassListPage');
  const form=panel.querySelector('form');
  const table=panel.querySelector('table');
  const detail=panel.querySelector('.hr-class-detail-dialog');
  const role=panel.querySelector('[role="switch"]');
  const directory=window.prototypeClassDirectory;
  const owner='李春玲';
  const advisor='李春玲(VA100859)';
  const rows=[
    ['04206401261211-0001','首课5-英研课程-英国大学课程-化学-1v1','新班','1v1','英国大学课程-化学-线上（55555）',[advisor],'2026-12-11','2026-12-11',2,0,owner],
    ['04206446261211-0001','授课反馈产品验收-英研课程-英国大学课程-数学-1v1','待排课','','英国大学课程-数学-AQA-IAL-线上',[],'2026-12-11','2026-12-12',0,10,''],
    ['04206415261210-0001','首课5-英研课程-英国大学课程-工程-1v1试听','新班','1v1试听','英国大学课程-工程-线上（2222）',[advisor],'2026-12-10','2026-12-10',2,0,owner],
    ['0413716601261210-0001','首课5-英研留学-升学规划课-综合&经营-1v1','新班','1v1','升学规划课-经营-线上、升学规划课-综合-线上',[advisor],'2026-12-10','2026-12-11',8,0,owner],
    ['01077801261209-0001','王花花-英联邦学科-ALEVEL-商务-1v1','新班','1v1','ALEVEL-商务-OCR-线上',['测试510',advisor,'测试516'],'2026-12-09','2026-12-13',10,0,owner,'star'],
    ['06037501261208-0001','王花花-高端竞赛-中阶竞赛-BPHO AS&UKMT SMC-1v1','新班','1v1','中阶竞赛-UKMT SMC-线上、中阶竞赛-BPHO AS-线上',[advisor],'2026-12-08','2026-12-09',8,0,owner],
    ['070119901261207-0001','吴天任1-全日制学科-全日制学科高端-地理-1v1','新班','1v1','全日制学科高端-地理-CAIE-线上',['袁瑞'],'2026-12-07','2026-12-07',2,0,owner,'star'],
    ['0413717001261207-0001','测试1130-02-英研留学-学术导师课-学术导师WW写作指导-1v1','新班','1v1','学术导师课-金融-线下、学术导师WW写作指导-线下',[advisor,'成兴玲'],'2026-12-07','2026-12-07',8,0,owner],
    ['01086203261207-0001','吴天任1-英联邦语培-雅思-阅读&听力-1v3','待审核','1v3','雅思-听力-线下、雅思-阅读-线上',[],'2026-12-07','2026-12-11',0,20,'','gold'],
    ['01077803261206-0001','测试1130-03-英联邦学科-ALEVEL-心理-1v3','新班','1v3','ALEVEL-心理-AQA-线下',[advisor],'2026-12-06','2026-12-14',18,0,owner,'gold']
  ].map(([number,name,status,classType,course,courseTeachers,start,end,scheduledHours,remainingHours,homeroom,level])=>({
    number,name,status,classType,course,courseTeachers,start,end,scheduledHours,remainingHours,homeroom,level,
    studentCount:1,dedicatedTeacher:owner
  }));
  const columns=[
    ['name','班级名称',250],['number','班级编号',110],['status','状态',89],['classType','班型',80],
    ['studentCount','当前人数',82],['course','课程',128],['courseTeachers','教师',113],
    ['start','开课日期',100,true],['end','结课日期',100,true],['scheduledHours','已排课时',88,true],
    ['remainingHours','未排课时',88,true],['homeroom','班课班主任',110],['remark','班级备注',168]
  ];
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const display=(value,date=false)=>value===0?'0':value?(date?String(value).replaceAll('-','/'):String(value)):'--';
  const known=value=>value&&value!=='--';
  const includes=(value,query)=>String(value??'').toLowerCase().includes(String(query??'').trim().toLowerCase());
  const heading=panel.querySelector('thead');
  const body=panel.querySelector('tbody');
  const hiddenColumns=new Set();
  let scope='mine',dedicated=true,page=1,pageSize=10,filters={};
  let sort={key:'start',descending:true};

  function classRows(){
    const assigned=directory.readJson(directory.homeroomKey,{});
    const classes=directory.read().map(row=>({
      ...row,homeroom:assigned[row.number]||row.homeroom||row.teacher,
      course:row.courses?.map(course=>course.courseName||[course.item||row.item,course.subject||course.name,course.board,course.mode].filter(known).join('-')).join('、')||row.item
    }));
    const byNumber=new Map(rows.map(row=>[row.number,{...row,homeroom:assigned[row.number]||row.homeroom}]));
    for(const row of classes)byNumber.set(row.number,{...byNumber.get(row.number),...row});
    return [...byNumber.values()].map(row=>({...row,remark:window.smartClassRemark(row)}));
  }

  function filteredRows(data){
    return data.filter(row=>{
      if(scope==='mine'&&(dedicated?row.dedicatedTeacher:row.homeroom)?.split(/[（(]/)[0]!==owner)return false;
      return includes(row.name,filters.name)&&includes(row.number,filters.number)&&
        (!filters.status||row.status===filters.status)&&(!filters.classType||row.classType===filters.classType)&&
        (!filters.from||known(row.end||row.start)&&(row.end||row.start)>=filters.from)&&
        (!filters.to||known(row.start)&&row.start<=filters.to);
    }).sort((a,b)=>{
      const first=a[sort.key],second=b[sort.key];
      if(!known(first)&&first!==0)return !known(second)&&second!==0?0:1;
      if(!known(second)&&second!==0)return -1;
      const result=typeof first==='number'&&typeof second==='number'?first-second:String(first).localeCompare(String(second));
      return sort.descending?-result:result;
    });
  }

  function syncFilterOptions(data){
    for(const key of ['status','classType']){
      const select=form.elements[key];
      const values=[...new Set(data.map(row=>row[key]).filter(known))];
      const current=select.value;
      select.replaceChildren(new Option('请选择...',''),...values.map(value=>new Option(value,value)));
      if(values.includes(current))select.value=current;
    }
  }

  function cell(row,key){
    const text=display(row[key],key==='start'||key==='end');
    if(key==='name')return '<button type="button" class="hr-class-link" data-open-class="'+esc(row.number)+'" title="'+esc(text)+'">'+esc(text)+'</button>';
    if(key==='courseTeachers')return row.courseTeachers?.length?[...new Set(row.courseTeachers)].map(teacher=>
      '<span class="hr-class-teacher" title="'+esc(teacher)+'"><i aria-hidden="true">🏅</i>'+esc(teacher)+'</span>').join(''):'--';
    const badge=key==='course'&&row.level?'<span aria-hidden="true" class="hr-class-course-badge '+row.level+'">'+(row.level==='star'?'◆':'★')+'</span>':'';
    return '<span class="'+(key==='number'?'hr-class-number':'')+'" title="'+esc(text)+'">'+badge+esc(text)+'</span>';
  }

  function render(){
    const data=classRows();
    syncFilterOptions(data);
    const result=filteredRows(data);
    const total=Math.max(1,Math.ceil(result.length/pageSize));
    page=Math.min(page,total);
    const visible=columns.filter(([key])=>!hiddenColumns.has(key));
    table.querySelector('colgroup').innerHTML=visible.map(([, ,width])=>'<col style="width:'+width+'px">').join('');
    heading.innerHTML='<tr>'+visible.map(([key,label,,sortable])=>{
      const active=key===sort.key;
      if(sortable)return '<th scope="col" aria-sort="'+(active?(sort.descending?'descending':'ascending'):'none')+'"><button type="button" class="hr-class-sort" data-class-sort="'+key+'">'+label+
        ' <span aria-hidden="true" class="hr-sort">'+(active?(sort.descending?'▼':'▲'):'▲<br>▼')+'</span></button></th>';
      const settings=key==='remark'?'<button type="button" class="hr-table-settings hr-class-settings" aria-label="列表设置" data-class-settings>☷</button>':'';
      return '<th scope="col">'+label+settings+'</th>';
    }).join('')+'</tr>';
    const current=result.slice((page-1)*pageSize,page*pageSize);
    body.innerHTML=current.map(row=>'<tr>'+visible.map(([key])=>'<td class="hr-class-cell-'+key+'">'+cell(row,key)+'</td>').join('')+'</tr>').join('')||
      '<tr><td colspan="'+visible.length+'" class="hr-empty">暂无符合条件的班级</td></tr>';
    panel.querySelector('[data-class-step="-1"]').disabled=page===1;
    panel.querySelector('[data-class-step="1"]').disabled=page===total;
    panel.querySelector('.hr-page-current').textContent=page;
    panel.querySelector('.hr-class-count').textContent='共 '+result.length+' 条';
  }

  function openDetails(number){
    const row=classRows().find(item=>item.number===number);
    if(!row)return;
    detail.querySelector('h2').textContent='班级信息';
    detail.querySelector('.hr-service-dialog-body').innerHTML='<dl>'+columns.map(([key,label])=>
      '<div><dt>'+label+'</dt><dd>'+esc(display(Array.isArray(row[key])?row[key].join('、'):row[key],key==='start'||key==='end'))+'</dd></div>').join('')+'</dl>';
    detail.showModal();
  }

  function openSettings(){
    detail.querySelector('h2').textContent='列表设置';
    detail.querySelector('.hr-service-dialog-body').innerHTML='<div class="hr-class-columns">'+columns.slice(1,-1).map(([key,label])=>
      '<label><input type="checkbox" data-class-column="'+key+'" '+(hiddenColumns.has(key)?'':'checked')+'> '+label+'</label>').join('')+'</div>';
    detail.showModal();
  }

  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.classScope){
      scope=button.dataset.classScope;
      panel.querySelectorAll('[data-class-scope]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
      panel.querySelector('#hrClassListRole').hidden=scope==='all';
    }else if(button===role){
      dedicated=!dedicated;
      role.setAttribute('aria-checked',String(dedicated));
    }else if(button.dataset.classSort){
      const key=button.dataset.classSort;
      sort={key,descending:key===sort.key?!sort.descending:false};
    }else if(button.dataset.classStep){
      page+=Number(button.dataset.classStep);
      render();
      return;
    }else if(button.dataset.openClass){
      openDetails(button.dataset.openClass);
      return;
    }else if(button.hasAttribute('data-class-settings')){
      openSettings();
      return;
    }else return;
    page=1;
    render();
    if(button.dataset.classSort)heading.querySelector('[data-class-sort="'+sort.key+'"]')?.focus();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(form));
    if(values.from&&values.to&&values.from>values.to){
      form.elements.to.setCustomValidity('结束日期不能早于开始日期');
      form.elements.to.reportValidity();
      return;
    }
    filters=values;
    page=1;
    render();
  });
  form.elements.to.addEventListener('input',()=>form.elements.to.setCustomValidity(''));
  form.elements.from.addEventListener('input',()=>form.elements.to.setCustomValidity(''));
  form.addEventListener('reset',()=>{
    form.elements.to.setCustomValidity('');
    filters={};
    page=1;
    queueMicrotask(render);
  });
  panel.querySelector('.hr-pagination select').addEventListener('change',event=>{
    pageSize=Number(event.target.value);
    page=1;
    render();
  });
  detail.addEventListener('change',event=>{
    const key=event.target.dataset.classColumn;
    if(!key)return;
    if(event.target.checked)hiddenColumns.delete(key);
    else hiddenColumns.add(key);
    render();
  });
  window.addEventListener('hashchange',()=>{
    if(location.hash==='#classes')render();
    else if(detail.open)detail.close();
  });
  window.addEventListener('storage',()=>{
    if(!panel.hidden)render();
  });
  if(location.hash==='#classes')render();
})();
