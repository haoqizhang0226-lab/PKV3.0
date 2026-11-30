(() => {
  const options = ['普通', '金牌', '明星'];
  const normalize = value => options.filter(level => Array.isArray(value) ? value.includes(level) : value === level);
  const requiredLevels = value => {
    const levels = normalize(value);
    return levels.length ? levels : ['普通'];
  };
  const label = values => values.join('、') || '不限';

  function render(value, attribute, {required = false} = {}) {
    const selected = required ? requiredLevels(value) : normalize(value);
    return `<details class="teacher-level-menu" data-teacher-level-menu ${required ? 'data-level-required' : ''} ${attribute}>
      <summary aria-label="教师级别：${label(selected)}"><span>${label(selected)}</span><b aria-hidden="true">⌄</b></summary>
      <div class="teacher-level-menu-options" role="group" aria-label="${required ? '教师级别（至少选择一项，可多选）' : '教师级别（可多选）'}">${options.map(level =>
        `<label><input type="checkbox" value="${level}" ${selected.includes(level) ? 'checked' : ''} ${required && selected.length === 1 && selected[0] === level ? 'disabled title="至少保留一个教师级别"' : ''}>${level}</label>`).join('')}</div>
    </details>`;
  }
  function read(menu) {
    return [...menu.querySelectorAll('input:checked')].map(input => input.value);
  }
  document.addEventListener('change', event => {
    const menu = event.target.closest('[data-teacher-level-menu]');
    if (!menu) return;
    const summary = menu.querySelector('summary');
    const selected = read(menu);
    if (menu.hasAttribute('data-level-required')) {
      menu.querySelectorAll('input').forEach(input => {
        input.disabled = selected.length === 1 && input.checked;
        input.title = input.disabled ? '至少保留一个教师级别' : '';
      });
    }
    const text = label(selected);
    summary.querySelector('span').textContent = text;
    summary.setAttribute('aria-label', `教师级别：${text}`);
  });
  document.addEventListener('click', event => {
    document.querySelectorAll('[data-teacher-level-menu][open]').forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });
  document.addEventListener('keydown', event => {
    const menu = event.target.closest('[data-teacher-level-menu][open]');
    if (event.key !== 'Escape' || !menu) return;
    event.stopImmediatePropagation();
    menu.open = false;
    menu.querySelector('summary').focus();
  }, true);
  window.teacherLevelPicker = {options, normalize, requiredLevels, render, read};
})();
