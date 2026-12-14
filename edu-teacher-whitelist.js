(() => {
  'use strict';
  const page = document.getElementById('teacherWhitelistPage');
  if (!page) return;
  const courseDialog = document.getElementById('wlCourseTagsDialog');
  const teacherDialog = document.getElementById('wlTeacherTagsDialog');
  const addDialog = document.getElementById('wlAddTeacherDialog');
  const rows = document.getElementById('wlRows');
  const addRows = document.getElementById('wlAddRows');
  const total = page.querySelector('.wl-page-total');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const toast = message => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
  };
  const renumber = () => {
    const list = rows.querySelectorAll('tr');
    list.forEach((row, index) => {
      const seq = row.querySelector('.wl-seq');
      if (seq) seq.textContent = String(index + 1);
    });
    if (total) total.textContent = `共 ${1015 + list.length - 10} 条`;
  };
  const rowHtml = (data, seq) => `<tr><td class="wl-check"><input type="checkbox"></td><td class="wl-seq">${seq}</td><td class="wl-teacher-info">${esc(data.info)}</td><td class="wl-dept">${esc(data.dept)}</td><td>${esc(data.campus)}</td><td>${esc(data.status)}</td><td>${esc(data.position)}</td><td>${esc(data.level)}</td><td>${esc(data.subject)}</td><td>${esc(data.mode)}</td><td>${esc(data.gender)}</td><td>${esc(data.style)}</td><td><button type="button" class="wl-link wl-remove-one">移出白名单</button></td><td class="wl-setting">☷</td></tr>`;
  const updateAddSelection = () => {
    const boxes = [...addRows.querySelectorAll('.wl-check input')];
    const count = boxes.filter(box => box.checked && !box.closest('tr')?.hidden).length;
    const info = document.getElementById('wlAddSelectedInfo');
    if (info) info.textContent = `已选 ${count} 位教师`;
    const all = document.getElementById('wlAddSelectAll');
    if (all) {
      const visible = boxes.filter(box => !box.closest('tr')?.hidden);
      all.checked = visible.length > 0 && visible.every(box => box.checked);
      all.indeterminate = count > 0 && !all.checked;
    }
  };
  const queryAdd = () => {
    const filters = [...addDialog.querySelectorAll('[data-add-field]')]
      .map(field => ({ key: field.dataset.addField, value: field.value.trim().toLowerCase() }))
      .filter(item => item.value);
    addRows.querySelectorAll('tr').forEach(row => {
      const match = filters.every(({ key, value }) => {
        if (key === 'info') return `${row.dataset.name || ''} ${row.dataset.code || ''}`.toLowerCase().includes(value);
        return String(row.dataset[key] || '').toLowerCase().includes(value);
      });
      row.hidden = !match;
      const box = row.querySelector('.wl-check input');
      if (box && !match) box.checked = false;
    });
    updateAddSelection();
  };
  const resetAdd = () => {
    addDialog.querySelectorAll('[data-add-field]').forEach(field => { field.value = ''; });
    addRows.querySelectorAll('tr').forEach(row => { row.hidden = false; });
    const count = document.getElementById('wlAddResultCount');
    if (count) count.textContent = `共 ${addRows.querySelectorAll('tr').length} 位教师`;
    updateAddSelection();
  };
  const confirmAdd = () => {
    const selected = [...addRows.querySelectorAll('tr')].filter(row => !row.hidden && row.querySelector('.wl-check input')?.checked);
    if (!selected.length) { toast('请先选择要加入的教师'); return; }
    const start = rows.querySelectorAll('tr').length;
    selected.forEach((row, index) => {
      const d = row.dataset;
      rows.insertAdjacentHTML('beforeend', rowHtml({
        info: `${d.name}(${d.code})`, dept: d.dept, campus: d.campus, status: d.status,
        position: d.position, level: d.level, subject: d.subject, mode: d.mode,
        gender: d.gender, style: d.style
      }, start + index + 1));
      const box = row.querySelector('.wl-check input');
      if (box) box.checked = false;
    });
    renumber();
    updateAddSelection();
    addDialog?.close();
    toast(`已加入 ${selected.length} 位教师`);
  };
  const bulkRemove = () => {
    const checked = [...rows.querySelectorAll('.wl-check input:checked')];
    if (!checked.length) { toast('请先选择要移出的教师'); return; }
    checked.forEach(box => box.closest('tr')?.remove());
    renumber();
    const all = document.getElementById('wlSelectAll');
    if (all) all.checked = false;
    toast(`已移出 ${checked.length} 位教师`);
  };

  page.addEventListener('click', event => {
    if (event.target.closest('#wlAddWhite')) { addDialog?.showModal(); return; }
    if (event.target.closest('#wlAddCancel')) { addDialog?.close(); return; }
    if (event.target.closest('#wlAddConfirm')) { confirmAdd(); return; }
    if (event.target.closest('#wlAddQuery')) { queryAdd(); return; }
    if (event.target.closest('#wlAddReset')) { resetAdd(); return; }
    if (event.target.closest('#wlRemoveWhite')) { bulkRemove(); return; }
    const removeOne = event.target.closest('.wl-remove-one');
    if (removeOne) { removeOne.closest('tr')?.remove(); renumber(); toast('已移出白名单'); return; }
    if (event.target.closest('.wl-view-tags')) courseDialog?.showModal();
    if (event.target.closest('#wlTeacherTagLink')) teacherDialog?.showModal();
    const close = event.target.closest('.wl-dialog-close');
    if (close) close.closest('dialog')?.close();
    const group = event.target.closest('.wl-tag-group-title');
    if (group) {
      const items = group.nextElementSibling;
      const wasHidden = items.hidden;
      items.hidden = !wasHidden;
      group.textContent = (wasHidden ? '▾ ' : '▸ ') + '教师标签组1';
    }
    const pageButton = event.target.closest('.wl-page-btn');
    if (pageButton && !pageButton.disabled) {
      page.querySelectorAll('.wl-page-btn').forEach(button => button.classList.remove('active'));
      pageButton.classList.add('active');
    }
  });

  page.addEventListener('change', event => {
    if (event.target.id === 'wlSelectAll') {
      rows.querySelectorAll('.wl-check input').forEach(box => { box.checked = event.target.checked; });
    }
    if (event.target.id === 'wlAddSelectAll') {
      addRows.querySelectorAll('tr').forEach(row => {
        if (row.hidden) return;
        const box = row.querySelector('.wl-check input');
        if (box) box.checked = event.target.checked;
      });
      updateAddSelection();
    }
  });
  addRows.addEventListener('change', event => {
    if (event.target.matches('.wl-check input')) updateAddSelection();
  });

  for (const dialog of [courseDialog, teacherDialog, addDialog]) {
    dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }

  // 查询条件与列表字段一一对应：按 data-wl-field 指向的列做包含匹配
  const queryWhite = () => {
    const filters = [...page.querySelectorAll('.wl-filters [data-wl-field]')]
      .map(field => ({ col: Number(field.dataset.wlField), value: field.value.trim().toLowerCase() }))
      .filter(item => item.value);
    let visible = 0;
    rows.querySelectorAll('tr').forEach(row => {
      const match = filters.every(({ col, value }) => (row.children[col]?.textContent || '').toLowerCase().includes(value));
      row.hidden = !match;
      const box = row.querySelector('.wl-check input');
      if (box && !match) box.checked = false;
      if (match) visible++;
    });
    if (total) total.textContent = `共 ${visible} 条`;
    const all = document.getElementById('wlSelectAll');
    if (all) all.checked = false;
  };
  const resetWhite = () => {
    page.querySelectorAll('.wl-filters [data-wl-field]').forEach(field => { field.value = ''; });
    rows.querySelectorAll('tr').forEach(row => { row.hidden = false; });
    renumber();
    const all = document.getElementById('wlSelectAll');
    if (all) all.checked = false;
  };
  page.querySelector('.wl-query')?.addEventListener('click', queryWhite);
  page.querySelector('.wl-reset')?.addEventListener('click', resetWhite);
  updateAddSelection();
})();
