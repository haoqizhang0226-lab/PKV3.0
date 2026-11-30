(() => {
  const $ = id => document.getElementById(id);
  const contact = document.body.dataset.contact;
  const profile = $('mobileProfile');
  const dialog = $('mobileConsultDialog');
  const frame = $('mobileConsultFrame');
  const formDialog = $('mobileConsultFormDialog');
  const entry = window.wecomConsultEntry;
  const messages = document.querySelector('.wecom-mobile-messages');
  entry.bindEntry(frame, dialog, $('mobileConsultClose'));
  function appendMessage({sender,text,sent}) {
    const message=document.createElement('article');
    const avatar=document.createElement('span');
    const body=document.createElement('p');
    avatar.className='wecom-mobile-avatar';
    avatar.setAttribute('aria-hidden','true');
    avatar.textContent=sender[0];
    if(sent)message.className='sent';
    body.textContent=text;
    message.append(avatar,body);
    messages.append(message);
    return message;
  }
  entry.demoMessages.forEach(appendMessage);

  function renderConsults() {
    const rows = entry.recordsFor(contact);
    const list = $('mobileConsultList');
    list.className = rows.length ? 'consult-list' : 'card-empty';
    list.innerHTML = rows.length ? entry.recordButtons(rows) : '暂无售前咨单';
  }
  function renderTags() {
    let tags;
    try { tags = JSON.parse(localStorage.getItem('wecom-personal-tags') || '[]'); }
    catch { tags = []; }
    const list = $('mobilePersonalTags');
    if (!Array.isArray(tags) || !tags.length) return;
    list.className = 'tag-list';
    list.replaceChildren(...tags.map(value => {
      const tag = document.createElement('span');
      tag.className = 'tag-chip';
      tag.textContent = value;
      return tag;
    }));
  }
  $('mobileProfileOpen').addEventListener('click',()=>{
    renderConsults();
    renderTags();
    profile.showModal();
  });
  $('mobileProfileClose').addEventListener('click',()=>profile.close());
  $('mobileConsultCreate').addEventListener('click',()=>{
    window.WecomConsultForm.mount({body:$('wecomDrawerBody'),footer:$('wecomDrawerFooter'),customerName:contact,mobile:true,
      onSaved:()=>formDialog.close(),
      onSubmitted:analysisDraft=>{
        formDialog.close();
        entry.openEntry({frame,dialog,contact,mobile:true,analysisDraft});
      }
    });
    formDialog.showModal();
  });
  $('wecomDrawerCancel').addEventListener('click',()=>formDialog.close());
  $('mobileConsultFormBack').addEventListener('click',()=>{if(!window.WecomConsultForm.back())formDialog.close();});
  formDialog.addEventListener('close',()=>window.WecomConsultForm.pause());
  $('mobileRenewalOpen').addEventListener('click',()=>entry.openEntry({frame,dialog,contact,mobile:true,renewal:true}));
  $('mobileConsultList').addEventListener('click',event=>{
    const row=event.target.closest('[data-wecom-consult-id]');
    if(row)entry.openEntry({frame,dialog,contact,id:row.dataset.wecomConsultId,mobile:true});
  });
  dialog.addEventListener('close',renderConsults);
  window.addEventListener('storage',event=>{if(event.key===entry.storageKey)renderConsults();});
  $('mobileBindCustomer').addEventListener('click',()=>{
    const number=$('mobileCustomerNumber').value.trim();
    $('mobileBindFeedback').textContent=number?`已输入客户编号 ${number}`:'请输入客户编号';
  });
  document.querySelector('.role-options').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    document.querySelectorAll('.role-options button').forEach(role=>{
      role.classList.toggle('selected',role===button);
      role.setAttribute('aria-pressed',String(role===button));
    });
  });
  $('mobileCompose').addEventListener('submit',event=>{
    event.preventDefault();
    const input=event.currentTarget.querySelector('input');
    const value=input.value.trim();
    if(!value)return;
    const message=appendMessage({sender:'李春玲',text:value,sent:true});
    message.scrollIntoView({block:'nearest'});
    input.value='';
  });
})();
