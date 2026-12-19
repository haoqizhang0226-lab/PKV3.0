(() => {
  const home = document.getElementById('ding-home');
  const approval = document.getElementById('ding-approval');
  const list = document.getElementById('ding-card-list');
  const query = document.getElementById('ding-query');
  const filter = document.getElementById('ding-filter');
  const field = document.getElementById('ding-filter-field');
  const value = document.getElementById('ding-filter-value');
  const clear = document.getElementById('ding-clear');
  const count = document.getElementById('ding-pending-count');
  const detail = document.getElementById('ding-approval-detail');
  const frame = document.getElementById('ding-approval-frame');
  const store = window.schedulingApprovals;
  const tabs = [...document.querySelectorAll('.ding-status-tabs button')];
  let activeStatus = 'pending';
  let openedId;
  let appliedFilter='';
  const tabFor=item=>item.status==='待审批'?'pending':item.result==='通过'?'approved':'rejected';
  function openDetail(item,action){
    openedId=String(item.id);
    const params=new URLSearchParams({'approval-detail':openedId,v:'seven-approval-types'});
    if(action)params.set('action',action);
    frame.src='teaching-workspace.html?'+params;
    approval.hidden=true;
    detail.hidden=false;
    window.scrollTo(0,0);
  }
  function closeDetail(){
    detail.hidden=true;
    frame.removeAttribute('src');
    approval.hidden=false;
    render();
    [...list.querySelectorAll('[data-ding-detail]')].find(button=>button.dataset.dingDetail===openedId)?.focus();
  }
  function actionButton(label,className,onClick){
    const button=document.createElement('button');
    button.type='button';
    button.className=className;
    button.textContent=label;
    button.addEventListener('click',onClick);
    return button;
  }
  function render() {
    const match={
      course:item=>item.subject||'',
      applicant:item=>item.applicant||'',
      source:item=>store.sourceLabel(item),
      type:item=>store.typeLabels(item).join('、')
    }[field.value];
    const items=store.records();
    const pending=items.filter(item=>tabFor(item)==='pending').length;
    count.textContent=pending;
    count.hidden=pending===0;
    const visible=items.filter(item=>tabFor(item)===activeStatus&&
      (!appliedFilter||String(match(item)||'').toLowerCase().includes(appliedFilter)));
    list.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement('div');
      empty.className = 'ding-empty';
      empty.textContent = '暂无相关审批';
      list.append(empty);
      return;
    }
    visible.forEach(item => {
      const card = document.createElement('article');
      card.className = 'ding-card';
      const title=document.createElement('h2');
      title.className='ding-card-title';
      title.textContent=store.typeLabels(item).join('、');
      title.title=title.textContent;
      card.append(title);
      for(const [label,value] of [['审批来源',store.sourceLabel(item)],['授课老师',store.teacherLabel(item)],['排课班型',item.classType],
        ['排课科目',item.subject],['申请人',item.applicant],['申请时间',item.appliedAt]]){
        const row=document.createElement('div');
        row.className='ding-card-row';
        const key=document.createElement('span');
        const content=document.createElement('b');
        key.textContent=label;
        content.textContent=value||'—';
        row.append(key,content);
        card.append(row);
      }
      const view=actionButton('查看详情','ding-card-view',()=>openDetail(item));
      view.dataset.dingDetail=String(item.id);
      const arrow=document.createElement('span');
      arrow.textContent='›';
      arrow.setAttribute('aria-hidden','true');
      view.append(arrow);
      card.append(view);
      if(activeStatus==='pending'){
        const actions=document.createElement('div');
        actions.className='ding-card-actions';
        actions.append(actionButton('驳回','reject',()=>openDetail(item,'reject')),
          actionButton('通过','approve',()=>{if(store.decide(item.id,'通过'))render();else openDetail(item);}));
        card.append(actions);
      }
      list.append(card);
    });
  }
  for(const entry of document.querySelectorAll('[data-open-ding-approval]')){
    entry.addEventListener('click', () => { home.hidden = true; approval.hidden = false; render(); window.scrollTo(0, 0); });
  }
  document.getElementById('ding-back').addEventListener('click', () => { approval.hidden = true; home.hidden = false; window.scrollTo(0, 0); });
  tabs.forEach(tab => tab.addEventListener('click', () => {
    activeStatus = tab.dataset.status;
    tabs.forEach(button => { const selected = button === tab; button.classList.toggle('active', selected); button.setAttribute('aria-selected', String(selected)); });
    render();
  }));
  function refreshFilter() {
    const dropdown=['source','type'].includes(field.value);
    filter.classList.toggle('ding-filter-is-select',dropdown);
    value.hidden=!dropdown;
    query.value='';
    appliedFilter='';
    clear.hidden=true;
    if(dropdown){
      const label=field.options[field.selectedIndex].text;
      const choices=field.value==='source'?store.approvalSources:Object.values(store.approvalTypeLabels);
      value.replaceChildren(new Option('请选择'+label,''),...choices.map(choice=>new Option(choice,choice)));
    }else query.placeholder=field.value==='applicant'?'输入申请人姓名':'请输入关键词查询';
    render();
  }
  field.addEventListener('change',refreshFilter);
  value.addEventListener('change',()=>{appliedFilter=value.value.toLowerCase();render();});
  filter.addEventListener('submit',event=>{event.preventDefault();appliedFilter=(value.hidden?query.value:value.value).trim().toLowerCase();render();});
  query.addEventListener('input',()=>{clear.hidden=!query.value;});
  clear.addEventListener('click',()=>{query.value='';appliedFilter='';clear.hidden=true;render();query.focus();});
  refreshFilter();
  window.addEventListener('message',event=>{
    if(event.origin===(location.protocol==='file:'?'null':location.origin)&&event.source===frame.contentWindow&&event.data?.type==='ding-approval-close')closeDetail();
  });
  window.addEventListener('storage',event=>{if(store.watches(event.key))render();});
})();
