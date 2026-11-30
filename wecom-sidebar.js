(() => {
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const consultEntry = window.wecomConsultEntry;
  const conversations = [
    ['blue','张','张同学',consultEntry.demoMessages.at(-1).text,'12:28']
  ];
  $('conversationList').innerHTML = conversations.map(([tone,icon,name,preview,time]) => `<div class="conversation-row active"><span class="conversation-icon ${tone}">${icon}</span><div><strong>${safe(name)}</strong><small>${safe(preview)}</small></div><time>${safe(time)}</time></div>`).join('');
  $('chatMessages').innerHTML = consultEntry.demoMessages.map(({sender,text,sent}) => `<div class="message${sent?' sent':''}"><small>${safe(sender)}</small><div class="chat-bubble">${safe(text)}</div></div>`).join('');
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const tags = read('wecom-personal-tags');
  const renderTags = () => { $('personalTagContent').className = tags.length ? 'tag-list' : 'card-empty'; $('personalTagContent').innerHTML = tags.length ? tags.map(tag => `<span class="tag-chip">${safe(tag)}</span>`).join('') : '<span class="empty-icon">▱</span><span>客户未添加个人标签~</span>'; };
  const contact = document.querySelector('.wecom-customer').dataset.currentWechatName;
  const pcDialog = $('wecomPcConsultDialog');
  const pcFrame = $('wecomPcConsultFrame');
  consultEntry.bindEntry(pcFrame,pcDialog,$('wecomPcConsultClose'));
  const renderConsults = () => {
    const consults = consultEntry.recordsFor(contact);
    $('consultContent').className = consults.length ? 'consult-list' : 'card-empty';
    $('consultContent').innerHTML = consults.length ? consultEntry.recordButtons(consults) : '<span class="empty-icon">▤</span><span>暂无售前咨单</span>';
  };
  renderTags(); renderConsults();
  window.addEventListener('storage',event=>{if(event.key===consultEntry.storageKey)renderConsults();});
  $('consultContent').addEventListener('click',event=>{
    const row=event.target.closest('[data-wecom-consult-id]');
    if(row)consultEntry.openEntry({frame:pcFrame,dialog:pcDialog,contact,id:row.dataset.wecomConsultId});
  });
  $('wecomRenewalOpen').addEventListener('click',()=>consultEntry.openEntry({frame:pcFrame,dialog:pcDialog,contact,renewal:true}));
  const layer = $('wecomDrawerLayer');
  let returnFocus = null;
  const openDrawer = kind => {
    returnFocus = document.activeElement;
    const isConsult = kind === 'consult';
    const title = $('wecomDrawerTitle');
    title.hidden = isConsult;
    title.textContent = isConsult ? '' : '新增个人标签';
    $('wecomBottomDrawer').setAttribute('aria-label', isConsult ? '售前咨单' : '新增个人标签');
    if (isConsult) {
      window.WecomConsultForm.mount({body:$('wecomDrawerBody'),footer:$('wecomDrawerFooter'),customerName:contact,
        onSubmitted:analysisDraft=>{
          closeDrawer();
          consultEntry.openEntry({frame:pcFrame,dialog:pcDialog,contact,analysisDraft});
        }});
    } else {
      $('wecomDrawerBody').innerHTML = '';
      ['wecomDrawerPrevious','wecomDrawerNext','wecomDrawerSubmit'].forEach(id => { $(id).hidden = true; });
      $('wecomDrawerCancel').textContent = '取消';
      $('wecomDrawerCancel').hidden = false;
    }
    layer.setAttribute('aria-hidden', 'false');
    layer.classList.add('open');
    $('wecomDrawerCancel').focus();
  };
  const closeDrawer = () => {
    window.WecomConsultForm?.pause();
    layer.classList.remove('open');
    layer.setAttribute('aria-hidden', 'true');
    returnFocus?.focus();
  };
  $('addPersonalTag').addEventListener('click', () => openDrawer('tag'));
  $('addConsult').addEventListener('click', () => openDrawer('consult'));
  $('wecomDrawerCancel').addEventListener('click', closeDrawer);
  layer.querySelector('[data-drawer-close]').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && layer.classList.contains('open')) { event.preventDefault(); closeDrawer(); } });
  $('bindCustomer').addEventListener('click', () => { const number = $('customerNumber').value.trim(); $('bindFeedback').textContent = number ? `已绑定客户编号：${number}` : '请输入客户编号'; });
  document.querySelectorAll('.role-options button').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('.role-options button').forEach(item => item.classList.remove('selected')); button.classList.add('selected'); }));
})();
