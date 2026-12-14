(() => {
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  let activeCell;
  let closeTimer;

  function cell({course,courseGroups}) {
    if (!courseGroups.some(group => group.courses.length)) return '<td>--</td>';
    const groups = courseGroups.filter(group => group.courses.length).map(group => `
      <section class="plan-course-group">
        <strong>${escape(group.name || '课程包')}</strong>
        <ul>${group.courses.map(name => `<li>${escape(name)}</li>`).join('')}</ul>
      </section>`).join('');
    return `<td data-plan-course-cell>
      <button type="button" class="plan-course-trigger">${escape(course)}</button>
      <template>${groups}</template>
    </td>`;
  }

  const tip = document.createElement('div');
  tip.id = 'plan-course-tooltip';
  tip.className = 'plan-course-tooltip';
  tip.setAttribute('role','tooltip');
  tip.setAttribute('popover','manual');
  document.body.append(tip);

  function close() {
    clearTimeout(closeTimer);
    if (!activeCell) return;
    activeCell.querySelector('button').removeAttribute('aria-describedby');
    activeCell = null;
    tip.hidePopover();
  }

  function show(cell) {
    clearTimeout(closeTimer);
    if (cell === activeCell) return;
    close();
    activeCell = cell;
    tip.replaceChildren(cell.querySelector('template').content.cloneNode(true));
    tip.showPopover();
    cell.querySelector('button').setAttribute('aria-describedby',tip.id);

    const anchor = cell.getBoundingClientRect();
    const gap = 6;
    const top = anchor.bottom + gap + tip.offsetHeight > innerHeight - gap
      ? anchor.top - tip.offsetHeight - gap : anchor.bottom + gap;
    tip.style.left = Math.max(gap,Math.min(anchor.left,innerWidth - tip.offsetWidth - gap)) + 'px';
    tip.style.top = Math.max(gap,top) + 'px';
  }

  function leave(event) {
    if (activeCell?.contains(event.relatedTarget) || tip.contains(event.relatedTarget)) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(close,100);
  }

  for (const eventName of ['pointerover','focusin','click']) {
    document.addEventListener(eventName,event => {
      const anchor = event.target.closest('[data-plan-course-cell]');
      if (anchor) show(anchor);
    });
  }
  for (const eventName of ['pointerout','focusout']) {
    document.addEventListener(eventName,event => {
      if (activeCell?.contains(event.target)) leave(event);
    });
  }
  tip.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  tip.addEventListener('pointerleave',leave);
  document.addEventListener('pointerdown',event => {
    if (activeCell && !activeCell.contains(event.target) && !tip.contains(event.target)) close();
  });
  document.addEventListener('scroll',event => {
    if (event.target !== tip) close();
  },true);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape') close();
  });
  window.addEventListener('resize',close);
  window.planCourseTooltip = {cell,close};
})();
