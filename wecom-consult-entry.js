(() => {
  const storageKey = 'smart-scheduling-v32-consults';
  const demoMessages = [
    {sender:'张同学',text:'想先了解一下 ALEVEL 数学能安排哪些上课时间。'},
    {sender:'李春玲',text:'我先帮您匹配授课老师，再确认可以安排的时段。',sent:true},
    {sender:'张同学',text:'周三晚和周末都可以，先看看老师的时间吧。'}
  ];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function recordsFor(contact) {
    try {
      const records = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(records) ? records.filter(item => (item.wecomContact||item.customerName) === contact) : [];
    } catch { return []; }
  }
  function recordButtons(records) {
    return records.map(item => {
      const number = /^\d{12}$/.test(item.schemeNo) ? 'ZD' + item.schemeNo : '待生成';
      const status = item.status === '进行中' ? '处理中' : (item.status || '处理中');
      return `<button type="button" class="consult-list-item wecom-consult-link" data-wecom-consult-id="${safe(item.id)}"><strong>${safe(item.consultType || '1V1')} · ${safe(item.customerName)}</strong><small>${safe(number)}　${safe(status)}</small></button>`;
    }).join('');
  }
  function openEntry({frame, dialog, contact, id, mobile=false, renewal=false, analysisDraft}) {
    dialog.querySelector('header h2').textContent=renewal?'续排方案':'售前咨单';
    frame.title=renewal?'续排方案工作区':'售前咨单工作区';
    if(renewal){
      frame.src='homeroom-workspace.html?embed-wecom-renewal=1#renewal-plans';
      dialog.showModal();
      return;
    }
    const params = new URLSearchParams({'embed-wecom-consult':mobile?'mobile':'pc',contact});
    if (id) params.set('consult-id',id);
    if (analysisDraft) {
      frame.wecomConsultDraft=analysisDraft;
      params.set('consult-action','analyze');
    }
    else if (!id) params.set('consult-action','create');
    params.set('v','ai-draft-resume');
    frame.src = 'index.html?' + params + '#smart-consult';
    dialog.showModal();
  }
  function bindEntry(frame,dialog,close) {
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{
      delete frame.wecomConsultDraft;
      frame.removeAttribute('src');
    });
    window.addEventListener('message',event=>{
      if(event.origin===location.origin&&event.source===frame.contentWindow&&event.data?.kind==='WECOM_CONSULT_CLOSE'&&dialog.open)dialog.close();
    });
  }
  window.wecomConsultEntry={storageKey,demoMessages,recordsFor,recordButtons,openEntry,bindEntry};
})();
