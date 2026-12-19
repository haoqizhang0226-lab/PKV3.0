(() => {
  if (document.documentElement.classList.contains('embedded-consult') || document.body.classList.contains('consult-preview-mode')) return;
  const tabs = document.querySelector('.topbar .workspace-tabs, .legacy-topbar .workspace-tabs');
  if (!tabs) return;
  const bar = document.createElement('div');
  bar.className = 'prototype-global-nav';
  bar.append(tabs);
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'prototype-reset-data';
  reset.textContent = '初始化数据';
  const demoStores = new Set([
    'teacher-scheduling-v3-full-flow-orders','teacher-scheduling-v3-consultant-orders',
    'teacher-scheduling-v3-pending-submissions','teacher-scheduling-v3-pending-submissions-homeroom',
    'teacher-scheduling-v3-homeroom-educator-orders','teacher-scheduling-v32-educator-assignments',
    'teacher-scheduling-v3-self-classes','teacher-schedule-v3-full-flow-archive-preview',
    'homeroom-renewal-plans-v1','homeroom-order-renewal-links-v1','smart-scheduling-v32-consults','smart-scheduling-class-change-orders',
    'smart-scheduling-student-slot-locks','smart-scheduling-teacher-approvals-v1','smart-scheduling-demo-approval-decisions'
  ]);
  const demoPrefixes = ['educator-verified-strategy:','pending-workbench-analysis:','homeroom-schedule-operation:',
    'homeroom-cancelled-lessons:','homeroom-classroom-schedule-v1:','teacher-schedule-v3-full-flow-versions-','wecom-consult-draft:',
    'class-change-course-info:'];
  reset.addEventListener('click', () => {
    if (!window.confirm('恢复初始演示数据？本浏览器中对排课单、续排方案、售前咨单和课表的演示操作将被清除。')) return;
    try {
      for (const key of Object.keys(localStorage)) {
        if (demoStores.has(key) || demoPrefixes.some(prefix => key.startsWith(prefix))) localStorage.removeItem(key);
      }
    } catch {
      window.alert('无法访问本地数据，初始化未完成。');
      return;
    }
    const url = new URL(location.href);
    if (url.hash.startsWith('#flow-order=')) {
      const mode = url.searchParams.get('order-mode');
      url.hash = '';
      url.search = mode ? new URLSearchParams({'order-mode':mode}).toString() : '';
      location.replace(url.href);
    } else {
      location.reload();
    }
  });
  bar.append(reset);
  document.body.prepend(bar);
  document.body.classList.add('prototype-nav-active');
})();
