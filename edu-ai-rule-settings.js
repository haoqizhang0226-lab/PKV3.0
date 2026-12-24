(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const storageKey = 'teacher-scheduling-v32-ai-rule-settings';
  const scopes = [
    ['formal','AI排课分析黑名单'],
    ['plans','AI咨单分析黑名单']
  ];
  const defaults = {
    formal: { courseItems: ['上海远见','ALEVEL','美高同步'], classTypes: ['自组','1V1','预设班'] },
    plans: { courseItems: ['上海远见','ALEVEL','美高同步'], classTypes: ['自组','1V1','试听'] }
  };
  const prompts = [
    ['initial','新增排课提示词','适用于新增排课、续排方案和售前咨单AI分析','分析售前咨单、续排方案和新增排课单的排课要求。结合课程、开结课日期、原始文字与图片，以及按提交顺序排列的补充要求进行分析。要求明确时按已定义的字段输出排课策略；需要确认时分别说明开结课日期和排课时间要求中的待确认问题。'],
    ['change','变更排课提示词','适用于学管、教务的指定类型的变更排课AI分析','依据原课节和本次变更要求，仅分析本次变更涉及的课程和日期范围。结合变更类型、开结课日期和历次补充要求生成同一结构的排课策略；存在无法确定的条件时，用自然语言分别返回开结课日期或排课时间要求中的待确认问题。'],
    ['conditionCheck','变更要求检测提示词','适用于顾问变更排课与学管换老师AI检测','依据学管变更单的原课节、变更类型和排课时间要求，仅分析所选课节和目标课程。生成结构化排课策略。要求不明确时，列出待确认的课程和具体问题。']
  ];
  const listTitles = {
    formal: { courseItems:'课程项名单', classTypes:'班型名单' },
    plans: { courseItems:'课程项名单', classTypes:'咨单类型名单' }
  };
  const dialogTitles = {
    formal: { courseItems:'加入课程项黑名单', classTypes:'加入班型黑名单' },
    plans: { courseItems:'加入课程项黑名单', classTypes:'加入咨单类型黑名单' }
  };
  const typeChoices = {
    formal: [['自组','自组班'],['1V1','1V1'],['预设班','预设班']],
    plans: [['自组','自组班'],['1V1','1V1'],['试听','试听'],['诊断','诊断']]
  };

  const catalog = window.prototypeCourseCatalog;
  const paths = ['全日制','择校','高端','英联邦','橡沐','青少','英研'].flatMap(division =>
    catalog.systemsFor(division).flatMap(system => catalog.itemsFor(division, system).map(item => [division, system, catalog.consultCourseItem(system, item)])));
  paths.push(['英联邦','英联邦学科','IB'],['橡沐','橡沐学科','AP'],['橡沐','橡沐语培','SAT'],['橡沐','橡沐语培','GRE']);
  const courseItems = new Map(paths.map(([division,system,item]) => [item,[division,system,item]]));
  const divisions = [...new Set(paths.map(path => path[0]))];
  const systemsFor = division => [...new Set(paths.filter(path => path[0] === division).map(path => path[1]))];
  const allSystems = [...new Set(paths.map(path => path[1]))];
  const itemOptions = [...new Set(paths.map(path => path[2]))];

  function read() {
    try { return JSON.parse(localStorage.getItem(storageKey) || 'null') || {}; }
    catch { return {}; }
  }
  function save(section, key, value, status) {
    try {
      const saved = read();
      const next = { ...saved, [section]: { ...saved[section], [key]: value } };
      localStorage.setItem(storageKey, JSON.stringify(next));
      if (status) status.textContent = '已保存';
      return true;
    } catch {
      if (status) status.textContent = '保存失败，请重试。';
      return false;
    }
  }
  function blacklist(scope, settings = read()) {
    const fallback = defaults[scope];
    const saved = settings.blacklists?.[scope];
    if (saved && !Array.isArray(saved)) return { courseItems: [...fallback.courseItems], classTypes: [...fallback.classTypes], ...saved };
    const source = Array.isArray(saved) ? saved : [];
    const disabled = settings.disabledCourseItems?.[scope] || [];
    if (!source.length && !disabled.length) return { courseItems: [...fallback.courseItems], classTypes: [...fallback.classTypes] };
    return {
      courseItems: [...new Set(source.map(entry => entry.item).concat(disabled))],
      classTypes: [...new Set(source.map(entry => entry.classType).filter(Boolean))]
    };
  }
  function describe(scope, name, value) {
    if (name === 'courseItems') return courseItems.get(value) || [value, '--', value];
    return [typeChoices[scope].find(([item]) => item === value)?.[1] || value];
  }
  function dialogId(scope, name) { return `aiRuleDialog-${scope}-${name}`; }

  const state = {
    formal: { ...blacklist('formal') },
    plans: { ...blacklist('plans') }
  };

  function renderRows(scope, name) {
    const body = document.querySelector(`[data-list-body="${scope}-${name}"]`);
    if (!body) return;
    const isCourse = name === 'courseItems';
    body.closest('table').querySelector('thead').innerHTML = '<tr>' +
      (isCourse ? '<th scope="col">归属事业部</th><th scope="col">课程体系</th><th scope="col">课程项</th>' : `<th scope="col">${scope === 'plans' ? '咨单类型' : '班型'}</th>`) +
      '<th scope="col">操作</th></tr>';
    const values = state[scope][name];
    body.innerHTML = values.map(value => '<tr>' +
      describe(scope, name, value).map(text => `<td>${escape(text)}</td>`).join('') +
      `<td><button type="button" class="ai-rule-remove" data-remove-scope="${scope}" data-remove-name="${name}" data-remove-value="${escape(value)}">移除</button></td></tr>`).join('') ||
      `<tr class="ai-rule-empty"><td colspan="${isCourse ? 4 : 2}">暂无名单</td></tr>`;
  }

  function listCard(scope, name) {
    return `<article class="ai-rule-list-card">
      <header><h3><span class="ai-rule-mark"></span>${listTitles[scope][name]}</h3>
        <button type="button" class="ai-rule-add" data-open-dialog="${scope}:${name}"><span aria-hidden="true">⊕</span> 加入黑名单</button></header>
      <div class="smart-config-table-wrap"><table class="smart-config-table ai-rule-table"><thead></thead><tbody data-list-body="${scope}-${name}"></tbody></table></div>
    </article>`;
  }

  function courseDialog(scope, name) {
    const id = dialogId(scope, name);
    const rows = paths.map(([division, system, item]) => `<tr data-division="${escape(division)}" data-system="${escape(system)}" data-item="${escape(item)}">
      <td><input type="checkbox" value="${escape(item)}"${state[scope][name].includes(item) ? ' checked' : ''}></td>
      <td>${escape(division)}</td><td>${escape(system)}</td><td>${escape(item)}</td></tr>`).join('');
    const divisionOptions = divisions.map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
    const systemOptions = allSystems.map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
    const itemOpts = itemOptions.map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
    return `<dialog class="ai-rule-dialog ai-course-dialog" id="${id}" data-dialog-scope="${scope}" data-dialog-name="${name}">
      <form><header><h2>${dialogTitles[scope][name]}</h2><button type="button" class="ai-rule-dialog-close" data-close-dialog aria-label="关闭">×</button></header>
        <div class="ai-course-filters">
          <label>归属事业部<select data-filter="division"><option value="">请选择归属事业部</option>${divisionOptions}</select></label>
          <label>课程体系<select data-filter="system"><option value="">请选择课程体系</option>${systemOptions}</select></label>
          <label>课程项<select data-filter="item"><option value="">请选择课程项</option>${itemOpts}</select></label>
          <button type="button" data-dialog-reset>重置</button><button type="button" class="smart-config-primary" data-dialog-query>查询</button>
        </div>
        <div class="smart-config-table-wrap"><table class="smart-config-table ai-rule-table ai-select-table">
          <thead><tr><th><input type="checkbox" data-select-all checked aria-label="全选"></th><th>归属事业部</th><th>课程体系</th><th>课程项</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
        <footer><span role="alert"></span><button type="button" data-close-dialog>取消</button><button type="button" class="smart-config-primary" data-dialog-confirm>加入</button></footer>
      </form></dialog>`;
  }

  function typeDialog(scope, name) {
    const id = dialogId(scope, name);
    const choices = typeChoices[scope].map(([value,label]) =>
      `<label><input type="checkbox" value="${escape(value)}"${state[scope][name].includes(value) ? ' checked' : ''}>${escape(label)}</label>`).join('');
    return `<dialog class="ai-rule-dialog ai-type-dialog" id="${id}" data-dialog-scope="${scope}" data-dialog-name="${name}">
      <form><header><h2>${dialogTitles[scope][name]}</h2><button type="button" class="ai-rule-dialog-close" data-close-dialog aria-label="关闭">×</button></header>
        <div class="ai-type-options"><span>${scope === 'plans' ? '咨单类型' : '班型'}：</span>${choices}</div>
        <footer><span role="alert"></span><button type="button" data-close-dialog>取消</button><button type="button" class="smart-config-primary" data-dialog-confirm>加入</button></footer>
      </form></dialog>`;
  }

  function savedPrompt(key) {
    const prompts = read().prompts;
    const value=prompts?.[key] ?? (key === 'conditionCheck' ? prompts?.homeroomChange : undefined);
    return typeof value==='string' ? window.enforceSchedulingLessonHours?.(key,value)??value : value;
  }

  function promptCard([key, title, scopeText, defaultText]) {
    const saved = savedPrompt(key);
    return `<article class="ai-prompt-card" data-analysis-prompt="${key}">
      <header><h3><span class="ai-rule-mark"></span>${escape(title)}</h3>
        <button type="button" class="ai-prompt-edit">编辑</button></header>
      <p class="ai-prompt-scope">(${escape(scopeText)})</p>
      <p class="ai-prompt-text">${escape(saved ?? window.schedulingAiPromptDefaults?.[key] ?? defaultText)}</p>
    </article>`;
  }

  $('aiRulesPage').innerHTML =
    '<div class="smart-config-crumb">排课规则配置 <span>／</span> AI规则配置</div>' +
    scopes.map(([scope,title]) => `<section class="ai-rule-section" data-analysis-scope="${scope}">
      <h2>${title}</h2><div class="ai-rule-panel">${listCard(scope,'courseItems')}${listCard(scope,'classTypes')}</div></section>`).join('') +
    '<section class="ai-prompt-management"><h2>AI提示词管理</h2><div class="ai-prompt-grid">' + prompts.map(promptCard).join('') + '</div></section>' +
    '<p class="ai-rule-save-error" id="aiRuleSaveError" role="alert" hidden></p>' +
    courseDialog('formal','courseItems') + typeDialog('formal','classTypes') + courseDialog('plans','courseItems') + typeDialog('plans','classTypes') +
    `<dialog class="ai-rule-dialog ai-prompt-dialog" id="aiRulePromptDialog">
      <form><header><h2 id="aiRulePromptDialogTitle">编辑提示词</h2><button type="button" class="ai-rule-dialog-close" data-close-dialog aria-label="关闭">×</button></header>
        <div class="ai-prompt-editor"><textarea name="prompt" rows="10" maxlength="24000" required></textarea></div>
        <footer><span role="status"></span><button type="button" data-close-dialog>取消</button><button type="submit" class="smart-config-primary">保存提示词</button></footer>
      </form></dialog>`;

  for (const [scope] of scopes) {
    renderRows(scope, 'courseItems');
    renderRows(scope, 'classTypes');
  }

  function syncCourseSelectAll(dialog) {
    const rows=[...dialog.querySelectorAll('tbody tr:not([hidden]) input[type="checkbox"]')];
    const selected=rows.filter(box=>box.checked).length;
    const all=dialog.querySelector('[data-select-all]');
    all.checked=rows.length>0&&selected===rows.length;
    all.indeterminate=selected>0&&!all.checked;
  }

  function saveBlacklist(scope, name, entries) {
    const error = $('aiRuleSaveError');
    const ok = save('blacklists', scope, { ...blacklist(scope), [name]: entries }, error);
    error.hidden = ok;
    if (!ok) return false;
    state[scope][name] = entries;
    renderRows(scope, name);
    return true;
  }

  $('aiRulesPage').addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-scope]');
    if (remove) {
      const { removeScope: scope, removeName: name, removeValue: value } = remove.dataset;
      saveBlacklist(scope, name, state[scope][name].filter(entry => entry !== value));
      return;
    }
    const open = event.target.closest('[data-open-dialog]');
    if (open) {
      const [scope, name] = open.dataset.openDialog.split(':');
      const dialog = $(dialogId(scope, name));
      if (!dialog) return;
      if (dialog.classList.contains('ai-course-dialog')) {
        const checks = dialog.querySelectorAll('tbody input[type="checkbox"]');
        checks.forEach(check => { check.checked = state[scope][name].includes(check.value); });
        dialog.querySelector('[data-dialog-reset]').click();
      } else {
        dialog.querySelectorAll('input[type="checkbox"]').forEach(check => { check.checked = state[scope][name].includes(check.value); });
      }
      dialog.querySelector('[role="alert"]').textContent = '';
      dialog.showModal();
      return;
    }
    const close = event.target.closest('[data-close-dialog]');
    if (close) close.closest('dialog')?.close();
  });

  for (const dialog of document.querySelectorAll('dialog[data-dialog-scope]')) {
    const scope = dialog.dataset.dialogScope;
    const name = dialog.dataset.dialogName;
    if (dialog.classList.contains('ai-course-dialog')) {
      const filterSelect = dialog.querySelector('[data-filter="division"]');
      const systemSelect = dialog.querySelector('[data-filter="system"]');
      filterSelect.addEventListener('change', () => {
        systemSelect.innerHTML = '<option value="">请选择课程体系</option>' + systemsFor(filterSelect.value).map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
      });
      dialog.querySelector('[data-dialog-reset]').addEventListener('click', () => {
        dialog.querySelectorAll('[data-filter]').forEach(select => { select.value = ''; });
        systemSelect.innerHTML = '<option value="">请选择课程体系</option>' + allSystems.map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
        dialog.querySelectorAll('tbody tr').forEach(row => { row.hidden = false; });
        syncCourseSelectAll(dialog);
      });
      dialog.querySelector('[data-dialog-query]').addEventListener('click', () => {
        const division = dialog.querySelector('[data-filter="division"]').value;
        const system = dialog.querySelector('[data-filter="system"]').value;
        const item = dialog.querySelector('[data-filter="item"]').value;
        dialog.querySelectorAll('tbody tr').forEach(row => {
          row.hidden = !!(division && row.dataset.division !== division) ||
            !!(system && row.dataset.system !== system) || !!(item && row.dataset.item !== item);
        });
        syncCourseSelectAll(dialog);
      });
      dialog.addEventListener('change', event => {
        if (event.target.matches('[data-select-all]')) {
          dialog.querySelectorAll('tbody tr:not([hidden]) input[type="checkbox"]').forEach(check => { check.checked = event.target.checked; });
        }
        if (event.target.matches('input[type="checkbox"]')) syncCourseSelectAll(dialog);
      });
    }
    dialog.querySelector('[data-dialog-confirm]').addEventListener('click', () => {
      const values = [...dialog.querySelectorAll(dialog.classList.contains('ai-course-dialog') ? 'tbody tr:not([hidden]) input[type="checkbox"]:checked' : 'input[type="checkbox"]:checked')].map(check => check.value);
      const entries = [...new Set([...state[scope][name], ...values])];
      if (saveBlacklist(scope, name, entries)) dialog.close();
      else dialog.querySelector('[role="alert"]').textContent = '保存失败，请重试。';
    });
  }

  const promptDialog = $('aiRulePromptDialog');
  const promptForm = promptDialog.querySelector('form');
  const promptInput = promptForm.elements.namedItem('prompt');
  const promptStatus = promptForm.querySelector('[role="status"]');
  let activePrompt;
  for (const card of document.querySelectorAll('[data-analysis-prompt]')) {
    card.querySelector('.ai-prompt-edit').addEventListener('click', () => {
      activePrompt = card;
      const key = card.dataset.analysisPrompt;
      $('aiRulePromptDialogTitle').textContent = '编辑' + prompts.find(([item]) => item === key)[1];
      promptInput.value = card.querySelector('.ai-prompt-text').textContent;
      promptStatus.textContent = '';
      promptDialog.showModal();
    });
  }
  promptDialog.addEventListener('click', event => {
    const close = event.target.closest('[data-close-dialog]');
    if (close) promptDialog.close();
  });
  promptInput.addEventListener('input', () => { promptStatus.textContent = ''; });
  promptForm.addEventListener('submit', event => {
    event.preventDefault();
    const raw = promptInput.value.trim();
    const value = raw && (window.enforceSchedulingLessonHours?.(activePrompt.dataset.analysisPrompt,raw)??raw);
    if (!value) { promptStatus.textContent = '请填写提示词。'; promptInput.focus(); return; }
    if (!save('prompts', activePrompt.dataset.analysisPrompt, value, promptStatus)) return;
    activePrompt.querySelector('.ai-prompt-text').textContent = value;
    promptDialog.close();
  });

  window.schedulingAiRules = {
    isEnabled(scope, item, classType) {
      const normalized = item === '高端竞赛' ? '高阶竞赛' : item;
      const type = /^1v1/i.test(classType || '') ? '1V1' : (classType || '').replace(/班$/, '');
      const excluded = blacklist(scope);
      return !excluded.courseItems.includes(normalized) && !excluded.classTypes.includes(type);
    },
    promptFor(key) {
      return savedPrompt(key) ?? window.schedulingAiPromptDefaults?.[key] ?? prompts.find(([item]) => item === key)?.[3];
    }
  };
})();
