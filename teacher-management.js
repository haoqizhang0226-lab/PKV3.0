(() => {
  'use strict';
  const order = document.getElementById('orderPage');
  const orderList = document.getElementById('orderListPage');
  const result = document.getElementById('resultPage');
  const management = document.getElementById('teacherManagementPage');
  const whitelist = document.getElementById('teacherWhitelistPage');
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
  let previousPage = location.hash.startsWith('#flow-order=') ? 'order' : 'list';
  let configuration = null;
  let consultCatalog = [];
  let awaitingLinkedConsults = false;
  let selectedConsultId = null;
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
    if (!items.some(item => item.id === selectedConsultId)) selectedConsultId = null;
    document.getElementById('educatorConsultLinkChoices').innerHTML = items.length ? items.map(item => '<label><input type="radio" name="educatorConsultChoice" value="' + escapeHtml(item.id) + '"' + (item.id === selectedConsultId ? ' checked' : '') + '><span>' + escapeHtml(item.name) + '</span><small>' + escapeHtml(item.customer) + '</small></label>').join('') : '<p>暂无可关联的已完成方案</p>';
  };
  const closeLinkModal = () => {
    document.getElementById('educatorConsultLinkBackdrop').hidden = true;
    document.getElementById('educatorConsultLinkModal').hidden = true;
    selectedConsultId = null;
  };
  const closeConsultView = () => {
    awaitingLinkedConsults = false;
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
    showConsultView('<p class="educator-consult-view-message">正在读取售前咨单…</p>');
    consultFrame.contentWindow?.postMessage({kind:'REQUEST_CONSULT_DETAIL',consultId:id},'*');
  };
  const openLinkedConsultsFromCatalog = () => {
    const linked = linkedConsults();
    if (!linked.length) {
      showConsultView('<p class="educator-consult-view-message">当前排课单暂无关联售前咨单</p>');
    } else if (linked.length === 1) {
      requestConsultDetail(linked[0].id);
    } else {
      showConsultView('<div class="educator-consult-view-choices">' + linked.map(item => '<button type="button" data-linked-consult-id="' + escapeHtml(item.id) + '"><strong>' + escapeHtml(item.name) + '</strong><span>' + escapeHtml(item.customer || '') + '</span></button>').join('') + '</div>','已关联的售前咨单');
    }
  };
  window.openEducatorLinkedConsults = () => {
    awaitingLinkedConsults = true;
    showConsultView('<p class="educator-consult-view-message">正在读取已关联的售前咨单…</p>');
    sendCurrentOrder();
  };
  const consultLessonRows = item => {
    const lessons = item?.status === '已完成' ? (item.preview?.lessons || []) : [];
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
    const fields = [['客户姓名',item.customerDisplay],['发起人',item.initiatorDisplay],['发起时间',item.created],['处理人',item.handlerDisplay],['处理时间',item.processedAt]];
    const renderField = ([label,value],full=false) => '<div' + (full?' class="full"':'') + '><small>' + escapeHtml(label) + '</small><strong>' + escapeHtml(value||'--') + '</strong></div>';
    document.getElementById('educatorConsultViewBody').innerHTML = '<div class="educator-consult-view-fields">' + fields.map(field=>renderField(field)).join('') +
      (item.transferFields||[]).map(field=>renderField(field,true)).join('') + '</div><section class="educator-consult-view-section"><h3>预排课表</h3><div class="educator-consult-view-table-wrap"><table class="educator-consult-view-table"><thead><tr><th>上课时间</th><th>星期</th><th>课程</th><th>授课老师</th><th>授课模式</th><th>课节时长</th></tr></thead><tbody>' + consultLessonRows(item) + '</tbody></table></div></section>';
    document.getElementById('educatorConsultViewBackdrop').hidden = false;
    document.getElementById('educatorConsultViewModal').hidden = false;
  };

  window.getTeacherPriorityConfiguration = () => configuration;
  const selectMenu = page => {
    scheduleMenu.classList.toggle('active', page === 'schedule');
    consultMenu.classList.toggle('active', page === 'consult');
    classMenu.classList.toggle('active', page === 'classes');
    smartConfigMenu.classList.toggle('active', page === 'rules' || page === 'whitelist');
    teacherScheduleMenu.classList.toggle('active', page === 'rules');
    teacherWhitelistMenu.classList.toggle('active', page === 'whitelist');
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
    management.hidden = false;
    document.body.classList.remove('formal-page-active');
    smartConfigSubmenu.hidden = false;
    smartConfigMenu.setAttribute('aria-expanded', 'true');
    selectMenu('rules');
    frame.contentWindow?.postMessage({ kind: 'REQUEST_TEACHER_PRIORITY_CONFIG' }, '*');
  });
  teacherWhitelistMenu.addEventListener('click', () => {
    if (!whitelist.hidden) return;
    if (!order.hidden || !result.hidden || !orderList.hidden) previousPage = !result.hidden ? 'result' : !order.hidden ? 'order' : 'list';
    orderList.hidden = true;
    order.hidden = true;
    result.hidden = true;
    consult.hidden = true;
    classManagement.hidden = true;
    management.hidden = true;
    whitelist.hidden = false;
    document.body.classList.remove('formal-page-active');
    smartConfigSubmenu.hidden = false;
    smartConfigMenu.setAttribute('aria-expanded', 'true');
    selectMenu('whitelist');
  });
  scheduleMenu.addEventListener('click', () => {
    management.hidden = true;
    whitelist.hidden = true;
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
    consult.hidden = true;
    classManagement.hidden = false;
    document.body.classList.remove('formal-page-active');
    selectMenu('classes');
    window.renderEducatorClasses?.();
  });
  consultFrame.addEventListener('load',sendCurrentOrder);
  document.addEventListener('DOMContentLoaded',sendCurrentOrder,{once:true});
  document.getElementById('educatorConsultAssociate').addEventListener('click',() => {
    selectedConsultId = null;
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
    requestConsultDetail(button.dataset.consultView);
  });
  document.getElementById('educatorConsultViewBody').addEventListener('click',event => {
    const button = event.target.closest('[data-linked-consult-id]');
    if (button) requestConsultDetail(button.dataset.linkedConsultId);
  });
  for (const id of ['educatorConsultViewClose','educatorConsultViewDone','educatorConsultViewBackdrop']) document.getElementById(id).addEventListener('click',closeConsultView);
  for (const id of ['educatorConsultLinkClose','educatorConsultLinkCancel','educatorConsultLinkBackdrop']) document.getElementById(id).addEventListener('click',closeLinkModal);
  document.addEventListener('keydown',event => { if (event.key !== 'Escape') return; if (!document.getElementById('educatorConsultViewModal').hidden) closeConsultView(); else if (!document.getElementById('educatorConsultLinkModal').hidden) closeLinkModal(); });
  document.getElementById('educatorConsultLinkSearch').addEventListener('input',renderConsultChoices);
  document.getElementById('educatorConsultLinkChoices').addEventListener('change',event => {if(event.target.name==='educatorConsultChoice')selectedConsultId=event.target.value;});
  document.getElementById('educatorConsultLinkConfirm').addEventListener('click',() => {
    if (!selectedConsultId || !currentOrder()?.id) {
      const error = document.getElementById('educatorConsultLinkError');
      error.textContent = '请选择售前咨单'; error.hidden = false;
      return;
    }
    consultFrame.contentWindow?.postMessage({kind:'LINK_CONSULT_TO_ORDER',consultId:selectedConsultId,order:currentOrder()},'*');
  });
  frame.addEventListener('load', () => frame.contentWindow?.postMessage({ kind: 'REQUEST_TEACHER_PRIORITY_CONFIG' }, '*'));
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.kind !== 'SCHEDULING_DRAWER') return;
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
    if (event.data?.kind === 'CONSULT_DETAIL') {
      if (event.data.consult) renderConsultView(event.data.consult);
      else if (!document.getElementById('educatorConsultViewModal').hidden) showConsultView('<p class="educator-consult-view-message">未找到该售前咨单</p>');
    }
  });
})();
