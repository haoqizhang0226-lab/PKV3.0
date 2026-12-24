(() => {
  'use strict';
  const endpoint='https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  const defaultModel='doubao-seed-2-1-pro-260915';
  const storageKey='vision-ark-direct-settings-v1';

  function settings(){
    try{
      const value=JSON.parse(localStorage.getItem(storageKey)||'null');
      return value?.key&&value?.model?value:null;
    }catch{return null;}
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const timePattern = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;
  const days = new Set(['DAILY','MON','TUE','WED','THU','FRI','SAT','SUN']);
  const nonNegativeInt = value => Number.isInteger(value) && value >= 0;
  const optionalCap = value => value === null || nonNegativeInt(value);
  const dated = (stage, allowOpenEnd = true) => stage && datePattern.test(stage.start) &&
    (allowOpenEnd && stage.end === null || datePattern.test(stage.end) && stage.end >= stage.start);
  const timed = rule => rule && Array.isArray(rule.days) && rule.days.length > 0 &&
    rule.days.every(day => days.has(day)) && timePattern.test(rule.start_time) &&
    timePattern.test(rule.end_time) && rule.start_time < rule.end_time;
  const listOf = (list, predicate) => Array.isArray(list) && list.every(predicate);
  const keysAre = (object, ...fields) => object && Object.keys(object).length === fields.length &&
    fields.every(field => Object.hasOwn(object, field));

  function validCourseStage(stage) {
    if (!dated(stage) || !optionalCap(stage.week_max) || !nonNegativeInt(stage.day_max) ||
        !listOf(stage.availability_range?.windows, timed) ||
        !listOf(stage.slot_requirements, item => timed(item) && ['FIXED','PREFERRED'].includes(item.type)) ||
        !listOf(stage.blocked, item => dated(item) && timed(item))) return false;
    switch (stage.mode) {
      case 'FREQUENCY': return ['WEEK','BIWEEK'].includes(stage.cycle) &&
        nonNegativeInt(stage.freq_min) && nonNegativeInt(stage.freq_max) && stage.freq_min <= stage.freq_max;
      case 'LESSON_COUNT': return Number.isInteger(stage.lesson_count) && stage.lesson_count > 0;
      case 'UNTIL_REMAINING': return true;
      default: return false;
    }
  }

  function validStrategy(result,courses) {
    return keysAre(result,'analysis_status','global','courses') && typeof result.global?.summary === 'string' &&
      listOf(result.global.stages, stage => dated(stage) && optionalCap(stage.week_max) &&
        optionalCap(stage.day_max) && ['CROSS','RANDOM'].includes(stage.multi_mode)) &&
      result.global.stages.length > 0 && Array.isArray(result.courses) && result.courses.length === courses.length &&
      result.courses.every((course,index) =>
        course?.courses_name === courses[index].courses_name && typeof course.summary === 'string' &&
        Number.isFinite(course.courses_hours) && course.courses_hours > 0 &&
        course.courses_hours <= courses[index].courses_hours &&
        Number.isFinite(course.lesson_hours) && course.lesson_hours > 0 &&
        listOf(course.stages,validCourseStage) && course.stages.length > 0);
  }

  function validateInput({scene,business}) {
    if (scene === 'conditionCheck') {
      if (!business.change_type?.trim()) throw new Error('请先选择变更类型。');
      return;
    }
    if (!business.courses.length || business.courses.some(course =>
      !course.courses_name?.trim() || !Number.isFinite(course.courses_hours) || course.courses_hours <= 0)) {
      throw new Error('请确认目标课程及课时后重试。');
    }
    if (!datePattern.test(business.start) ||
      business.end !== 'UNTIL_COMPLETE' && (!datePattern.test(business.end) || business.end < business.start)) {
      throw new Error('请确认开结课日期后重试。');
    }
    if (business.original_lessons?.some(lesson => !lesson.courses_name?.trim() ||
        !datePattern.test(lesson.lesson_date) || !timePattern.test(lesson.start_time) ||
        !timePattern.test(lesson.end_time) || lesson.start_time >= lesson.end_time)) {
      throw new Error('原课节的日期或上下课时间不完整，请确认后重试。');
    }
  }

  async function readAttachment(attachment) {
    const link = typeof attachment === 'string' ? attachment : attachment?.url ?? attachment?.image_url?.url;
    if (/^https:\/\//i.test(link || '') || /^data:image\/[a-z0-9.+-]+;base64,/i.test(link || '')) return link;
    const blob = attachment?.imageId ? await window.selfClassRequirementImages?.readImage(attachment.imageId) : attachment;
    if (blob instanceof Blob && blob.type.startsWith('image/')) {
      return new Promise((resolve,reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('排课要求中的图片读取失败，请重新上传。'));
        reader.readAsDataURL(blob);
      });
    }
    throw new Error('排课要求中的图片已不可用，请重新上传。');
  }

  async function userMessage(data,attachments = []) {
    const text = JSON.stringify(data);
    if (!attachments.length) return {role:'user',content:text};
    const images = await Promise.all(attachments.map(async attachment => {
      const url = await readAttachment(attachment);
      return {type:'image_url',image_url:{url}};
    }));
    return {role:'user',content:[{type:'text',text},...images]};
  }

  function auditMessage(message) {
    if (!Array.isArray(message.content)) return message;
    return {...message,content:message.content.map(part => part.image_url?.url.startsWith('data:')
      ? {...part,image_url:{url:'[本地图片，已发送]'}} : part)};
  }

  function systemMessage(template,scene) {
    const checking = scene === 'conditionCheck';
    const date = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
    const format = checking
      ? 'PASS 仅包含 analysis_status 和空字符串 confirmation_message。'
      : 'PASS 仅包含 analysis_status、global 和 courses。每门课的 lesson_hours 为单个数值，例如 2。';
    const contract = '最终 PRD 接口约定：每轮补充使用 supplement_order、confirmation_message、supplement_text，confirmation_message 是上一轮待确认项。' +
      format + ' NOT_PASS 仅包含 analysis_status 和非空 confirmation_message。不输出 check_type。此约定优先于旧提示词中的字段或示例。';
    const rule = window.schedulingAiRequiredRules?.[scene];
    const content = [template.replaceAll('{{analysis_date}}',date),contract];
    if (rule && !template.includes(rule)) content.push(rule);
    if (window.schedulingAiSupplementPriority) content.push(window.schedulingAiSupplementPriority);
    const prompt=content.join('\n\n');
    return {role:'system',content:window.enforceSchedulingLessonHours?.(scene,prompt)??prompt};
  }

  async function request(input,prompt) {
    const configuration = settings();
    if (!configuration) throw new Error('请先在方舟配置保存 API Key 和模型。');
    const template = prompt || window.schedulingAiPromptDefaults?.[input.scene];
    if (!template) throw new Error('该场景缺少分析提示词。');
    validateInput(input);
    const checking = input.scene === 'conditionCheck';
    const messages = [
      systemMessage(template,input.scene),
      ...await Promise.all([
        userMessage(checking ? input.business : [input.business],input.attachments),
        ...input.supplements.map(({attachments,...supplement}) => userMessage([supplement],attachments))
      ])
    ];
    const audit = {input:messages.map(auditMessage)};
    try {
      const response = await fetch(endpoint,{
        method:'POST',headers:{Authorization:`Bearer ${configuration.key}`,'Content-Type':'application/json'},
        redirect:'error',signal:AbortSignal.timeout(45_000),
        body:JSON.stringify({model:configuration.model,stream:false,thinking:{type:'disabled'},
          response_format:{type:'json_object'},messages})
      });
      if (!response.ok) return {audit,error:response.status===401 || response.status===403
        ? '方舟 API Key 无效或没有调用权限。' : `火山方舟调用失败（HTTP ${response.status}）。`};
      const completion = (await response.json()).choices?.[0];
      if (completion?.finish_reason !== 'stop') return {audit,error:'火山方舟未返回完整分析结果，请重试。'};
      const result = JSON.parse(completion.message.content);
      audit.output = result;
      if (result?.analysis_status === 'NOT_PASS' && keysAre(result,'analysis_status','confirmation_message') &&
        typeof result.confirmation_message === 'string' && result.confirmation_message.trim()) {
        return {audit,questions:[result.confirmation_message]};
      }
      if (result?.analysis_status === 'PASS') {
        if (checking && keysAre(result,'analysis_status','confirmation_message') && result.confirmation_message === '') return {audit,questions:[]};
        if (!checking && validStrategy(result,input.business.courses)) return {audit,questions:[],strategy:{global:result.global,courses:result.courses}};
      }
      return {audit,error:'火山方舟返回的分析格式无效，请重试。'};
    } catch(error) {
      return {audit,error:error.name==='TimeoutError'?'火山方舟分析超时，请重试。':
        error instanceof SyntaxError?'火山方舟返回的分析格式无效，请重试。':'浏览器无法读取火山方舟的响应。请检查网络、方舟 API Key 和模型调用权限后重试。'};
    }
  }

  window.arkDirect={isConfigured:()=>Boolean(settings()),request};

  const form=document.getElementById('arkDirectForm');
  if(!form)return;
  const status=document.getElementById('arkDirectStatus');
  const {apiKey,model}=form.elements;
  model.value=settings()?.model||defaultModel;
  if(settings())status.textContent='本浏览器已保存方舟设置。提交分析时会直接调用方舟。';
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const key=apiKey.value.trim()||settings()?.key||'';
    const selectedModel=model.value.trim();
    if(!/^\S{12,}$/.test(key)||!selectedModel||/\s/.test(selectedModel)){
      status.textContent='请填写有效的方舟 API Key 和模型 ID。';
      return;
    }
    try{
      localStorage.setItem(storageKey,JSON.stringify({key,model:selectedModel}));
      apiKey.value='';
      status.textContent='已保存。返回工作台后，提交分析即可直接调用方舟。';
    }catch{status.textContent='浏览器未能保存方舟设置，请检查站点存储权限。';}
  });
  form.querySelector('[data-ark-clear]').addEventListener('click',()=>{
    localStorage.removeItem(storageKey);
    apiKey.value='';
    status.textContent='本浏览器的方舟设置已清除。';
  });
})();
