(() => {
  const home = document.getElementById('ding-home');
  const approval = document.getElementById('ding-approval');
  const list = document.getElementById('ding-card-list');
  const query = document.getElementById('ding-query');
  const count = document.getElementById('ding-pending-count');
  const detail = document.getElementById('ding-approval-detail');
  const frame = document.getElementById('ding-approval-frame');
  const store = window.schedulingApprovals;
  const tabs = [...document.querySelectorAll('.ding-status-tabs button')];
  let activeStatus = 'pending';
  let openedId;
  const tabFor=item=>item.status==='待审批'?'pending':item.result==='通过'?'approved':'rejected';
  function openDetail(item,action){
    openedId=String(item.id);
    const params=new URLSearchParams({'approval-detail':openedId,v:'ding-availability-list'});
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
    const keyword = query.value.trim();
    const items=store.records();
    count.textContent=items.filter(item=>tabFor(item)==='pending').length;
    const visible=items.filter(item=>tabFor(item)===activeStatus&&
      (!keyword||[store.typeLabel(item),store.sourceLabel(item),store.studentName(item),item.subject,item.applicant].some(value=>value?.includes(keyword))));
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
      title.textContent=store.typeLabel(item);
      card.append(title);
      for(const [label,value] of [['审批来源',store.sourceLabel(item)],['学生姓名',store.studentName(item)],
        ['排课科目',item.subject],['首课日期',store.firstDate(item)],['申请人',item.applicant]]){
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
  document.getElementById('open-scheduling-approval').addEventListener('click', () => { home.hidden = true; approval.hidden = false; render(); window.scrollTo(0, 0); });
  document.getElementById('ding-back').addEventListener('click', () => { approval.hidden = true; home.hidden = false; window.scrollTo(0, 0); });
  tabs.forEach(tab => tab.addEventListener('click', () => {
    activeStatus = tab.dataset.status;
    tabs.forEach(button => { const selected = button === tab; button.classList.toggle('active', selected); button.setAttribute('aria-selected', String(selected)); });
    render();
  }));
  document.getElementById('ding-search-button').addEventListener('click', render);
  query.addEventListener('keydown', event => { if (event.key === 'Enter') render(); });
  window.addEventListener('message',event=>{
    if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.type==='ding-approval-close')closeDetail();
  });
  window.addEventListener('storage',event=>{if(store.watches(event.key))render();});
})();
