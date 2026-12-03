(() => {
  const $ = id => document.getElementById(id);
  const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const storageKey = 'teacher-scheduling-v32-ai-rule-settings';
  const scopes = [
    ['formal','AI排课分析黑名单'],
    ['plans','AI咨单分析黑名单']
  ];
  const prompts = [
    ['initial','新增排课提示词','分析售前咨单、续排方案和新增排课单的排课要求。结合课程、开结课日期、原始文字与图片，以及按提交顺序排列的补充要求进行分析。要求明确时按已定义的字段输出排课策略；需要确认时分别说明开结课日期和排课时间要求中的待确认问题。'],
    ['change','变更排课提示词','依据原课节和本次变更要求，仅分析本次变更涉及的课程和日期范围。结合变更类型、开结课日期和历次补充要求生成同一结构的排课策略；存在无法确定的条件时，用自然语言分别返回开结课日期或排课时间要求中的待确认问题。']
  ];

  const catalog = window.prototypeCourseCatalog;
  const paths = ['全日制','择校','高端','英联邦','橡沐','青少','英研'].flatMap(division =>
    catalog.systemsFor(division).flatMap(system=>catalog.itemsFor(division,system).map(item=>[division,system,catalog.consultCourseItem(system,item)])));
  paths.push(['英联邦','英联邦学科','IB'],['橡沐','橡沐学科','AP'],['橡沐','橡沐语培','SAT'],['橡沐','橡沐语培','GRE']);
  const courseItems = new Map(paths.map(([division,system,item])=>[item,[division,catalog.planSystemLabel(system),item]]));
  const courses = [...courseItems.values()];

  function read() {
    try {return JSON.parse(localStorage.getItem(storageKey)||'null')||{};}
    catch {return {};}
  }

  function save(section,key,value,status) {
    try {
      const saved=read();
      const next={...saved,[section]:{...saved[section],[key]:value}};
      localStorage.setItem(storageKey,JSON.stringify(next));
      status.textContent='已保存';
    } catch {
      status.textContent='保存失败，请重试。';
    }
  }

  function heading(title) {
    return '<div class="smart-config-crumb">排课规则配置 <span>／</span> '+title+'</div>'+
      '<div class="smart-config-heading"><h1>'+title+'</h1></div>';
  }

  const classTypes=['1V1','自组班','预设班'];
  const courseLabel=item=>courseItems.get(item)?.join(' / ')||item;
  const dimensions={
    courseItems:{label:'课程项',choices:courses.map(([, ,item])=>item),description:courseLabel},
    classTypes:{label:'班型',choices:classTypes,description:value=>value}
  };
  function blacklist(scope) {
    const settings=read();
    const saved=settings.blacklists?.[scope];
    if(saved&&!Array.isArray(saved))return saved;
    return {
      courseItems:[...new Set((saved||[]).map(entry=>entry.item).concat(settings.disabledCourseItems?.[scope]||[]))],
      classTypes:[...new Set((saved||[]).map(entry=>entry.classType).filter(type=>classTypes.includes(type)))]
    };
  }

  function scopeForm(key,title) {
    const lists=Object.entries(dimensions).map(([name,{label,choices,description}])=>{
      const options=choices.map(value=>'<option value="'+escape(value)+'">'+escape(description(value))+'</option>').join('');
      return '<section class="ai-blacklist-dimension" data-blacklist-dimension="'+name+'" aria-label="'+label+'黑名单"><div class="ai-blacklist-controls"><label>'+
        label+'<select name="'+name+'" aria-label="'+label+'"><option value="">请选择'+label+'</option>'+options+
        '</select></label><button type="button" data-add-blacklist>添加'+label+'</button></div>'+
        '<div class="smart-config-table-wrap"><table class="smart-config-table ai-rule-table"><thead><tr><th scope="col">'+label+
        '</th><th scope="col">操作</th></tr></thead><tbody></tbody></table></div></section>';
    }).join('');
    return '<form class="smart-config-card ai-rule-card" data-analysis-scope="'+key+'" aria-label="'+title+'"><header><h2>'+title+'</h2></header>'+
      '<div class="ai-blacklist-dimensions">'+lists+'</div>'+
      '<footer><span role="status"></span><button type="submit" class="smart-config-primary">保存黑名单</button></footer></form>';
  }

  function promptForm(key,title,defaultPrompt) {
    const value = read().prompts?.[key]??defaultPrompt;
    return '<form class="smart-config-card ai-rule-card" data-analysis-prompt="'+key+'"><header><h2><label for="aiPrompt-'+key+'">'+title+'</label></h2></header>'+
      '<div class="ai-prompt-editor"><textarea id="aiPrompt-'+key+'" name="prompt" rows="9" maxlength="12000" required>'+escape(value)+'</textarea></div>'+
      '<footer><span role="status"></span><button type="submit" class="smart-config-primary">保存提示词</button></footer></form>';
  }

  $('aiRulesPage').innerHTML=heading('AI规则配置')+scopes.map(([key,title])=>scopeForm(key,title)).join('')+
    '<section class="ai-prompt-management"><h2>AI提示词管理</h2>'+prompts.map(values=>promptForm(...values)).join('')+'</section>';

  for (const form of document.querySelectorAll('[data-analysis-scope]')) {
    const scope=form.dataset.analysisScope;
    const status=form.querySelector('[role="status"]');
    const blacklistDraft=blacklist(scope);
    for(const list of form.querySelectorAll('[data-blacklist-dimension]')){
      const name=list.dataset.blacklistDimension;
      const {label,description}=dimensions[name];
      const body=list.querySelector('tbody');
      const picker=form.elements.namedItem(name);
      const entries=blacklistDraft[name];
      function renderEntries(){
        body.innerHTML=entries.map((value,index)=>'<tr><td>'+escape(description(value))+'</td>'+
          '<td><button type="button" class="ai-blacklist-remove" data-remove-blacklist="'+index+'" aria-label="移除 '+escape(value)+'">移除</button></td></tr>').join('')||
          '<tr class="ai-blacklist-empty"><td colspan="2">暂无'+label+'黑名单</td></tr>';
      }
      list.addEventListener('click',event=>{
        const button=event.target.closest('button');
        if(button?.hasAttribute('data-add-blacklist')){
          const value=picker.value;
          if(!value){status.textContent='请选择'+label;picker.focus();return;}
          if(entries.includes(value)){status.textContent=label+'已在黑名单中';return;}
          entries.push(value);
        }else if(button?.hasAttribute('data-remove-blacklist')){
          entries.splice(Number(button.dataset.removeBlacklist),1);
        }else return;
        renderEntries();
        status.textContent='有未保存的修改';
      });
      renderEntries();
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      save('blacklists',scope,blacklistDraft,status);
    });
  }

  for (const form of document.querySelectorAll('[data-analysis-prompt]')) {
    const input=form.elements.namedItem('prompt');
    const status=form.querySelector('[role="status"]');
    input.addEventListener('input',()=>{status.textContent='';});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const value=input.value.trim();
      if(!value){status.textContent='请填写提示词。';input.focus();return;}
      save('prompts',form.dataset.analysisPrompt,value,status);
    });
  }

  window.schedulingAiRules = {
    isEnabled(scope,item,classType) {
      const normalized=item==='高端竞赛'?'高阶竞赛':item;
      const type=/^1v1/i.test(classType||'')?'1V1':classType;
      const excluded=blacklist(scope);
      return !excluded.courseItems.includes(normalized)&&!excluded.classTypes.includes(type);
    },
    promptFor(key) {
      return read().prompts?.[key]??prompts.find(([type])=>type===key)?.[2];
    }
  };
})();
