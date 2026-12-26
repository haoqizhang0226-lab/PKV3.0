(() => {
  'use strict';
  const order = document.getElementById('orderPage');
  const orderList = document.getElementById('orderListPage');
  const result = document.getElementById('resultPage');
  const management = document.getElementById('teacherManagementPage');
  const whitelist = document.getElementById('teacherWhitelistPage');
  const aiRules = document.getElementById('aiRulesPage');
  const consult = document.getElementById('educatorConsultPage');
  const classManagement = document.getElementById('classManagementPage');
  const consultFrame = document.getElementById('educatorConsultFrame');
  const frame = document.getElementById('teacherManagementFrame');
  const scheduleMenu = document.getElementById('scheduleMenu');
  const consultMenu = document.getElementById('consultMenu');
  const classMenu = document.getElementById('classMenu');
  const smartConfigMenu = document.getElementById('smartConfigMenu');
  const smartConfigSubmenu = document.getElementById('smartConfigSubmenu');
  const teacherScheduleMenu = document.getElementById('teacherScheduleMenu');
  const teacherWhitelistMenu = document.getElementById('teacherWhitelistMenu');
  const aiRulesMenu = document.getElementById('aiRulesMenu');
  document.getElementById('importedTeacherScheduleMenu')?.addEventListener('click',()=>{
    location.href='edu-imported-teacher-schedule.html';
  });
  let previousPage = location.hash.startsWith('#flow-order=') ? 'order' : 'list';
  let configuration = null;
  let consultCatalog = [];
  let awaitingLinkedConsults = false;
  let consultRequest = 0;
  const consultTabs = document.getElementById('educatorConsultViewTabs');
  const consultViewBody = document.getElementById('educatorConsultViewBody');
  const clearConsultTabs = () => {
    consultTabs.hidden = true;
    consultTabs.replaceChildren();
    consultViewBody.removeAttribute('role');
    consultViewBody.removeAttribute('aria-labelledby');
  };
  const selectedConsultIds=new Set();
  const currentOrder = () => window.currentEducatorFlowOrder;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const weekdayOf = date => {
    const parsed = new Date((date || '') + 'T00:00:00');
    return Number.isNaN(parsed.getTime()) ? '--' : ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][parsed.getDay()];
  };
  const sendCurrentOrder = () => {
    if (currentOrder()?.id) consultFrame.contentWindow?.postMessage({kind:'SYNC_EDUCATOR_ORDER',order:currentOrder()},'*');
    consultFrame.contentWindow?.postMessage({kind:'REQUEST_CONSULT_CATALOG'},'*');
  };
  const linkedConsults = () => {
    const order = currentOrder();
    if (!order) return [];
    const orderId = String(order.id);
    const parentId = window.packageOrderAssignment.isChild(order) ? orderId.split(':package:')[0] : orderId;
    return consultCatalog.filter(item => (item.linkedOrderIds || []).some(id => [orderId,parentId].includes(String(id)))
      || (order.consultId || order.submission?.consultId) === item.id);
  };
  const renderConsultCard = () => {
    const body = document.getElementById('educatorConsultCardBody');
    const linked = linkedConsults();
    body.innerHTML = linked.length ? linked.map(item => '<button type="button" class="educator-consult-linked-plan" data-consult-view="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + '</button>').join('') : '<span class="educator-consult-unlinked">暂无关联售前咨单</span>';
  };
  const renderConsultChoices = () => {
    const search = document.getElementById('educatorConsultLinkSearch').value.trim().toLowerCase();
    const linkedIds = linkedConsults().map(item => item.id);
    const items = consultCatalog.filter(item => ['已完结','教务已完结'].includes(item.status) && !linkedIds.includes(item.id) && (!search || item.name.toLowerCase().includes(search) || item.customer.toLowerCase().includes(search)));
    document.getElementById('educatorConsultLinkChoices').innerHTML = items.length ? items.map(item => '<label><input type="checkbox" name="educatorConsultChoice" value="' + escapeHtml(item.id) + '"' + (selectedConsultIds.has(item.id) ? ' checked' : '') + '><span>' + escapeHtml(item.name) + '</span><small>' + escapeHtml(item.customer) + '</small></label>').join('') : '<p>暂无可关联的已完成方案</p>';
  };
  const closeLinkModal = () => {
    document.getElementById('educatorConsultLinkBackdrop').hidden = true;
    document.getElementById('educatorConsultLinkModal').hidden = true;
    selectedConsultIds.clear();
  };
  const closeConsultView = () => {
    awaitingLinkedConsults = false;
    consultRequest++;
    clearConsultTabs();
    document.getElementById('educatorConsultViewBackdrop').hidden = true;
    document.getElementById('educatorConsultViewModal').hidden = true;
  };
  const showConsultView = (content,title='售前咨单详情') => {
    document.getElementById('educatorConsultViewTitle').textContent = title;
    document.getElementById('educatorConsultViewBody').innerHTML = content;
    document.getElementById('educatorConsultViewBackdrop').hidden = false;
    document.getElementById('educatorConsultViewModal').hidden = false;
  };
  const requestConsultDetail = id => {
    showConsultView('<p class="educator-consult-view-message">正在读取售前咨单…</p>','售前咨单');
    consultViewBody.scrollTop = 0;
    consultFrame.contentWindow?.postMessage({kind:'REQUEST_CONSULT_DETAIL',consultId:id,requestId:++consultRequest},'*');
  };
  const selectConsultTab = tab => {
    for(const button of consultTabs.children){
      button.setAttribute('aria-selected',String(button===tab));
      button.tabIndex=button===tab?0:-1;
    }
    consultViewBody.setAttribute('role','tabpanel');
    consultViewBody.setAttribute('aria-labelledby',tab.id);
    requestConsultDetail(tab.dataset.linkedConsultId);
  };
  const openLinkedConsultsFromCatalog = () => {
    const linked = linkedConsults();
    if (!linked.length) {
      showConsultView('<p class="educator-consult-view-message">当前排课单暂无关联售前咨单</p>');
    } else if (linked.length === 1) {
      requestConsultDetail(linked[0].id);
    } else {
      consultTabs.replaceChildren(...linked.map((item,index)=>{
        const tab=document.createElement('button');
        tab.type='button';
        tab.id='educatorConsultTab'+index;
        tab.dataset.linkedConsultId=item.id;
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-controls',consultViewBody.id);
        tab.textContent=item.name;
        return tab;
      }));
      consultTabs.hidden=false;
      selectConsultTab(consultTabs.firstElementChild);
    }
  };
  window.openEducatorLinkedConsults = () => {
    consultRequest++;
    clearConsultTabs();
    awaitingLinkedConsults = true;
    showConsultView('<p class="educator-consult-view-message">正在读取已关联的售前咨单…</p>');
    sendCurrentOrder();
  };
  const renewalRowId=row=>window.packageOrderAssignment.renewalRowId(row);
  const selectedRenewalIds=new Set();
  const readRenewalRows=()=>{
    try {
      const rows=JSON.parse(localStorage.getItem('homeroom-renewal-plans-v1')||'[]');
      return Array.isArray(rows)?rows.filter(Boolean):[];
    } catch {return [];}
  };
  const linkedRenewals = () => {
    const order=currentOrder();
    if(!order?.id)return [];
    const orderId=String(order.id);
    const parentId=window.packageOrderAssignment.isChild(order)?orderId.split(':package:')[0]:orderId;
    const renewalId=order.renewalId??order.submission?.renewalId;
    const links=window.packageOrderAssignment.readRenewalLinks();
    const manualIds=new Set([...(links.get(orderId)||[]),...(links.get(parentId)||[])]);
    return readRenewalRows().filter(row=>manualIds.has(renewalRowId(row))||
      (renewalId!=null&&[row.id,row.schemeNo].some(id=>String(id)===String(renewalId)))||
      row.linkedOrderIds?.some(id=>[orderId,parentId].includes(String(id))));
  };
  const orderDetailParams=new URLSearchParams(location.search);
  const canLinkRenewal=()=>{
    const order=currentOrder();
    return orderDetailParams.has('embed-homeroom-order-detail')&&orderDetailParams.has('link-renewal')&&
      window.packageOrderAssignment.linkedPlanKind(order)==='renewal';
  };
  const renewalCard=document.getElementById('homeroomRenewalCard');
  const renewalCardBody=document.getElementById('homeroomRenewalCardBody');
  const renewalLinkDialog=document.getElementById('homeroomRenewalLinkDialog');
  const renewalLinkSearch=document.getElementById('homeroomRenewalLinkSearch');
  const renewalLinkChoices=document.getElementById('homeroomRenewalLinkChoices');
  const renewalLinkConfirm=document.getElementById('homeroomRenewalLinkConfirm');
  const renewalLinkError=document.getElementById('homeroomRenewalLinkError');
  const renderRenewalCard=()=>{
    renewalCard.hidden=window.packageOrderAssignment.linkedPlanKind(currentOrder())!=='renewal';
    document.getElementById('homeroomRenewalAssociate').parentElement.hidden=!canLinkRenewal();
    if(renewalCard.hidden)return;
    renewalCardBody.innerHTML=linkedRenewals().map(row=>
      `<button type="button" class="educator-consult-linked-plan" data-order-renewal-id="${escapeHtml(renewalRowId(row))}">${escapeHtml(row.name)}</button>`
    ).join('')||'<span class="educator-consult-unlinked">暂无关联续排方案</span>';
  };
  const availableRenewals=()=>readRenewalRows().filter(row=>row.transferredAt?
    !row.closedAt&&['教务已完结','已完结','已完成'].includes(row.status):
    row.creator===currentOrder()?.applicant);
  function renderRenewalChoices(){
    const search=renewalLinkSearch.value.trim().toLowerCase();
    const linked=new Set(linkedRenewals().map(renewalRowId));
    const rows=availableRenewals().filter(row=>!linked.has(renewalRowId(row))&&(!search||
      [row.name,row.schemeNo,row.student].some(value=>String(value||'').toLowerCase().includes(search))));
    renewalLinkChoices.innerHTML=rows.map(row=>{
      const id=renewalRowId(row);

      return `<label><input type="checkbox" name="renewal" value="${escapeHtml(id)}" ${selectedRenewalIds.has(id)?'checked':''}>
        <span>${escapeHtml(row.name||row.schemeNo)}</span><small>${escapeHtml(row.student||'--')}</small></label>`;
    }).join('')||'<p>暂无符合条件的续排方案</p>';
    renewalLinkConfirm.disabled=!selectedRenewalIds.size;
  }
  document.getElementById('homeroomRenewalAssociate').addEventListener('click',()=>{
    if(!canLinkRenewal())return;
    selectedRenewalIds.clear();
    renewalLinkSearch.value='';
    renewalLinkError.hidden=true;
    renderRenewalChoices();
    renewalLinkDialog.showModal();
    renewalLinkSearch.focus();
  });
  renewalLinkSearch.addEventListener('input',renderRenewalChoices);
  renewalLinkChoices.addEventListener('change',event=>{
    if(event.target.name!=='renewal')return;
    if(event.target.checked)selectedRenewalIds.add(event.target.value);
    else selectedRenewalIds.delete(event.target.value);
    renewalLinkConfirm.disabled=!selectedRenewalIds.size;
    renewalLinkError.hidden=true;
  });
  renewalLinkDialog.querySelectorAll('[data-close-renewal-link]').forEach(button=>
    button.addEventListener('click',()=>renewalLinkDialog.close()));
  renewalLinkDialog.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!canLinkRenewal())return;
    const available=new Set(availableRenewals().map(renewalRowId));
    const ids=[...selectedRenewalIds];
    if(!ids.length||ids.some(id=>!available.has(id)))return;
    if(!window.packageOrderAssignment.linkRenewalOrders([currentOrder().id],ids)){
      renewalLinkError.textContent='续排方案关联未保存，请重试';renewalLinkError.hidden=false;return;
    }
    renewalLinkDialog.close();
    renderRenewalCard();
  });
  renewalCardBody.addEventListener('click',event=>{
    const button=event.target.closest('[data-order-renewal-id]');
    const row=button&&linkedRenewals().find(item=>renewalRowId(item)===button.dataset.orderRenewalId);
    if(row){clearConsultTabs();showRenewal(row);}
  });
  document.addEventListener('DOMContentLoaded',renderRenewalCard,{once:true});
  window.addEventListener('storage',event=>{
    if(event.key===window.packageOrderAssignment.renewalLinkStore||event.key==='homeroom-renewal-plans-v1')renderRenewalCard();
  });
  const showRenewal = row => {
    const order=row.previewOrder;
    const snapshot=order?.renewalPreview;
    const fields=[['方案名称',row.name],['客户姓名',row.student],['创建人',row.creator],['创建时间',row.created]];
    const lessons=(snapshot?.resultLessons||[]).map(([date,slot,id])=>{
      const course=order.submission.courses[Number(id.replace('course-',''))-1];
      const name=course?[course.item,course.subject||course.name,course.board,course.mode].filter(Boolean).join('-'):'--';
      const values=[date+' '+slot,weekdayOf(date),name,snapshot.direct?.[id]||snapshot.selected?.[id]||'--'];
      return '<tr>'+values.map(value=>'<td>'+escapeHtml(value)+'</td>').join('')+'</tr>';
    }).join('')||'<tr><td colspan="4" class="educator-consult-view-empty">暂无预排课程</td></tr>';
    showConsultView('<div class="educator-consult-view-fields">'+fields.map(([label,value])=>
      '<div><small>'+label+'</small><strong>'+escapeHtml(value||'--')+'</strong></div>').join('')+
      '</div><section class="educator-consult-view-section"><h3>预排课表</h3><div class="educator-consult-view-table-wrap"><table class="educator-consult-view-table">'+
      '<thead><tr><th>上课时间</th><th>星期</th><th>课程</th><th>授课老师</th></tr></thead><tbody>'+lessons+'</tbody></table></div></section>','续排方案');
  };
  window.openEducatorLinkedRenewals = () => {
    awaitingLinkedConsults=false;
    consultRequest++;
    clearConsultTabs();
    const linked=linkedRenewals();
    if(!linked.length){showConsultView('<p class="educator-consult-view-message">当前排课单暂无关联续排方案</p>','续排方案');return;}
    if(linked.length===1){showRenewal(linked[0]);return;}
    showConsultView('<div class="educator-consult-view-choices">'+linked.map(row=>
      '<button type="button" data-linked-renewal-id="'+escapeHtml(row.id??row.name)+'"><strong>'+escapeHtml(row.name)+'</strong><span>'+escapeHtml(row.student)+'</span></button>').join('')+'</div>','已关联的续排方案');
  };
  const consultLessonRows = item => {
    const lessons = ['已完成','已完结','教务已完结'].includes(item?.status) ? (item.preview?.lessons || []) : [];
    return lessons.slice().sort((a,b) => (a.date+' '+a.slot).localeCompare(b.date+' '+b.slot)).map(lesson => {
      const course = item.courses?.[Number(lesson.courseIndex)] || {};
      const start = (lesson.slot || '08:20-10:20').split('-')[0];
      const minutes = Number(start.slice(0,2))*60 + Number(start.slice(3,5)) + Math.round((Number(lesson.durationHours)||2)*60);
      const end = String(Math.floor(minutes/60)%24).padStart(2,'0') + ':' + String(minutes%60).padStart(2,'0');
      const courseName = course.name || [course.system,course.item,course.subject,course.board,course.grade].filter(Boolean).join('-');
      return '<tr><td>' + escapeHtml((lesson.date||'')+' '+start+'—'+end) + '</td><td>' + escapeHtml(weekdayOf(lesson.date)) + '</td><td>' + escapeHtml(courseName||'--') + '</td><td>' + escapeHtml(String(lesson.teacher||'--').replace(/\([^)]*\)/g,'')) + '</td><td>' + escapeHtml(course.mode||'--') + '</td><td>' + escapeHtml((Number(lesson.durationHours)||2)+' 课时') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="educator-consult-view-empty">暂无预排课程</td></tr>';
  };
  const renderConsultView = item => {
    if (!item) return;
    document.getElementById('educatorConsultViewTitle').textContent = '售前咨单';
    const fields = [['客户姓名',item.customerDisplay],['发起人',item.initiatorDisplay],['发起时间',item.created],['处理时间',item.processedAt]];
    const renderField = ([label,value],full=false) => '<div' + (full?' class="full"':'') + '><small>' + escapeHtml(label) + '</small><strong>' + escapeHtml(value||'--') + '</strong></div>';
    document.getElementById('educatorConsultViewBody').innerHTML = '<div class="educator-consult-view-fields">' + fields.map(field=>renderField(field)).join('') +
      '</div>' + window.processingOrderDetail.renderTransferRecord(item) + '<section class="educator-consult-view-section"><h3>预排课表</h3><div class="educator-consult-view-table-wrap"><table class="educator-consult-view-table"><thead><tr><th>上课时间</th><th>星期</th><th>课程</th><th>授课老师</th><th>授课模式</th><th>课节时长</th></tr></thead><tbody>' + consultLessonRows(item) + '</tbody></table></div></section>';
    document.getElementById('educatorConsultViewBackdrop').hidden = false;
    document.getElementById('educatorConsultViewModal').hidden = false;
  };

  window.getTeacherPriorityConfiguration = () => configuration;
  const selectMenu = page => {
    scheduleMenu.classList.toggle('active', page === 'schedule');
    consultMenu.classList.toggle('active', page === 'consult');
    classMenu.classList.toggle('active', page === 'classes');
    smartConfigMenu.classList.toggle('active', page === 'rules' || page === 'whitelist' || page === 'aiRules');
    teacherScheduleMenu.classList.toggle('active', page === 'rules');
    teacherWhitelistMenu.classList.toggle('active', page === 'whitelist');
    aiRulesMenu.classList.toggle('active', page === 'aiRules');
  };
  smartConfigMenu.addEventListener('click', () => {
    smartConfigSubmenu.hidden = !smartConfigSubmenu.hidden;
    smartConfigMenu.setAttribute('aria-expanded', String(!smartConfigSubmenu.hidden));
  });
  teacherScheduleMenu.addEventListener('click', () => {
    if (!management.hidden) return;
    if (!order.hidden || !result.hidden || !orderList.hidden) previousPage = !result.hidden ? 'result' : !order.hidden ? 'order' : 'list';
    orderList.hidden = true;
    order.hidden = true;
    result.hidden = true;
    consult.hidden = true;
    classManagement.hidden = true;
    whitelist.hidden = true;
    aiRules.hidden = true;
    management.hidden = false;
    document.body.classList.remove('formal-page-active');
    smartConfigSubmenu.hidden = false;
    smartConfigMenu.setAttribute('aria-expanded', 'true');
    selectMenu('rules');
    frame.contentWindow?.postMessage({ kind: 'REQUEST_TEACHER_PRIORITY_CONFIG' }, '*');
  });
  function showConfigPage(target, menu) {
    if (!target.hidden) return;
    if (!order.hidden || !result.hidden || !orderList.hidden) previousPage = !result.hidden ? 'result' : !order.hidden ? 'order' : 'list';
    for (const page of [orderList,order,result,consult,classManagement,management,whitelist,aiRules]) page.hidden = page !== target;
    document.body.classList.remove('formal-page-active');
    selectMenu(menu);
  }
  teacherWhitelistMenu.addEventListener('click', () => showConfigPage(whitelist, 'whitelist'));
  aiRulesMenu.addEventListener('click', () => showConfigPage(aiRules, 'aiRules'));
  scheduleMenu.addEventListener('click', () => {
    management.hidden = true;
    whitelist.hidden = true;
    aiRules.hidden = true;
    consult.hidden = true;
    classManagement.hidden = true;
    orderList.hidden = false;
    order.hidden = true;
    result.hidden = true;
    previousPage = 'list';
    document.body.classList.remove('formal-page-active');
    if (location.hash.startsWith('#flow-order=')) history.replaceState(null, '', location.pathname + location.search);
    selectMenu('schedule');
  });
  consultMenu.addEventListener('click', () => {
    if (!order.hidden || !result.hidden || !orderList.hidden) previousPage = !result.hidden ? 'result' : !order.hidden ? 'order' : 'list';
    orderList.hidden = true;
    order.hidden = true;
    result.hidden = true;
    management.hidden = true;
    classManagement.hidden = true;
    whitelist.hidden = true;
    aiRules.hidden = true;
    consult.hidden = false;
    document.body.classList.remove('formal-page-active');
    selectMenu('consult');
    sendCurrentOrder();
  });
  classMenu.addEventListener('click', () => {
    orderList.hidden = true;
    order.hidden = true;
    result.hidden = true;
    management.hidden = true;
    whitelist.hidden = true;
    aiRules.hidden = true;
    consult.hidden = true;
    classManagement.hidden = false;
    document.body.classList.remove('formal-page-active');
    selectMenu('classes');
    window.renderEducatorClasses?.();
  });
  consultFrame.addEventListener('load',sendCurrentOrder);
  document.addEventListener('DOMContentLoaded',sendCurrentOrder,{once:true});
  document.getElementById('educatorConsultAssociate').addEventListener('click',() => {
    selectedConsultIds.clear();
    document.getElementById('educatorConsultLinkSearch').value = '';
    document.getElementById('educatorConsultLinkError').hidden = true;
    renderConsultChoices();
    document.getElementById('educatorConsultLinkBackdrop').hidden = false;
    document.getElementById('educatorConsultLinkModal').hidden = false;
    document.getElementById('educatorConsultLinkSearch').focus();
  });
  document.getElementById('educatorConsultCardBody').addEventListener('click',event => {
    const button = event.target.closest('[data-consult-view]');
    if (!button) return;
    awaitingLinkedConsults=false;
    clearConsultTabs();
    requestConsultDetail(button.dataset.consultView);
  });
  document.getElementById('educatorConsultViewBody').addEventListener('click',event => {
    const renewalButton=event.target.closest('[data-linked-renewal-id]');
    if(renewalButton){
      const row=linkedRenewals().find(item=>String(item.id??item.name)===renewalButton.dataset.linkedRenewalId);
      if(row)showRenewal(row);
      return;
    }
  });
  consultTabs.addEventListener('click',event=>{
    const tab=event.target.closest('[role="tab"]');
    if(tab&&tab.getAttribute('aria-selected')!=='true')selectConsultTab(tab);
  });
  consultTabs.addEventListener('keydown',event=>{
    const tabs=[...consultTabs.children];
    const index=tabs.indexOf(event.target);
    const positions={ArrowLeft:(index-1+tabs.length)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
    const next=tabs[positions[event.key]];
    if(!next)return;
    event.preventDefault();
    selectConsultTab(next);
    next.focus();
  });
  for (const id of ['educatorConsultViewClose','educatorConsultViewDone','educatorConsultViewBackdrop']) document.getElementById(id).addEventListener('click',closeConsultView);
  for (const id of ['educatorConsultLinkClose','educatorConsultLinkCancel','educatorConsultLinkBackdrop']) document.getElementById(id).addEventListener('click',closeLinkModal);
  document.addEventListener('keydown',event => { if (event.key !== 'Escape') return; if (!document.getElementById('educatorConsultViewModal').hidden) closeConsultView(); else if (!document.getElementById('educatorConsultLinkModal').hidden) closeLinkModal(); });
  document.getElementById('educatorConsultLinkSearch').addEventListener('input',renderConsultChoices);
  document.getElementById('educatorConsultLinkChoices').addEventListener('change',event => {
    if(event.target.name!=='educatorConsultChoice')return;
    if(event.target.checked)selectedConsultIds.add(event.target.value);
    else selectedConsultIds.delete(event.target.value);
  });
  document.getElementById('educatorConsultLinkConfirm').addEventListener('click',() => {
    if (!selectedConsultIds.size || !currentOrder()?.id) {
      const error = document.getElementById('educatorConsultLinkError');
      error.textContent = '请选择售前咨单'; error.hidden = false;
      return;
    }
    consultFrame.contentWindow?.postMessage({kind:'LINK_CONSULT_TO_ORDER',consultIds:[...selectedConsultIds],order:currentOrder()},'*');
  });
  frame.addEventListener('load', () => frame.contentWindow?.postMessage({ kind: 'REQUEST_TEACHER_PRIORITY_CONFIG' }, '*'));
  window.addEventListener('message', event => {
    const messageOrigin=location.protocol==='file:'?'null':location.origin;
    if (event.origin !== messageOrigin || event.data?.kind !== 'SCHEDULING_DRAWER') return;
    const page = event.source === consultFrame.contentWindow ? consult : event.source === frame.contentWindow ? management : null;
    if (page) page.classList.toggle('educator-drawer-frame', event.data.open === true);
  });
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.data?.kind !== 'TEACHER_PRIORITY_CONFIG') return;
    if (!Array.isArray(event.data.rules) || !event.data.published || typeof event.data.published !== 'object') return;
    configuration = { rules: event.data.rules, published: event.data.published };
  });
  window.addEventListener('message',event => {
    if (event.source !== consultFrame.contentWindow) return;
    if (event.data?.kind === 'CONSULT_CATALOG' && Array.isArray(event.data.consults)) {
      consultCatalog = event.data.consults;
      renderConsultCard();
      if (awaitingLinkedConsults) { awaitingLinkedConsults = false; openLinkedConsultsFromCatalog(); }
      if (!document.getElementById('educatorConsultLinkModal').hidden) renderConsultChoices();
    }
    if (event.data?.kind === 'CONSULT_ASSOCIATION_RESULT') {
      if (event.data.success) closeLinkModal();
      else { const error = document.getElementById('educatorConsultLinkError'); error.textContent = '关联失败，请重试'; error.hidden = false; }
    }
    if (event.data?.kind === 'CONSULT_DETAIL' && event.data.requestId === consultRequest) {
      if (event.data.consult) renderConsultView(event.data.consult);
      else if (!document.getElementById('educatorConsultViewModal').hidden) showConsultView('<p class="educator-consult-view-message">未找到该售前咨单</p>');
    }
  });
})();
