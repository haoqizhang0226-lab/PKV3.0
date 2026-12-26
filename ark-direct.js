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
  const validDate=value=>typeof value==='string'&&datePattern.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
  const timePattern = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;
  const days = new Set(['DAILY','MON','TUE','WED','THU','FRI','SAT','SUN']);
  const nonNegativeInt = value => Number.isInteger(value) && value >= 0;
  const validLessonHours = value => Array.isArray(value) && value.length === 1 &&
    Number.isFinite(value[0]) && value[0] > 0;
  const optionalCap = value => value === null || nonNegativeInt(value);
  const dated = (stage, allowOpenEnd = true) => stage && validDate(stage.start) &&
    (allowOpenEnd && stage.end === null || validDate(stage.end) && stage.end >= stage.start);
  const timed = rule => rule && Array.isArray(rule.days) && rule.days.length > 0 &&
    (!rule.days.includes('DAILY')||rule.days.length===1) && rule.days.every(day => days.has(day)) && timePattern.test(rule.start_time) &&
    timePattern.test(rule.end_time) && rule.start_time < rule.end_time;
  const listOf = (list, predicate) => Array.isArray(list) && list.every(predicate);
  const keysAre = (object, ...fields) => object && Object.keys(object).length === fields.length &&
    fields.every(field => Object.hasOwn(object, field));
  const validCampus = ({courses_name,campus}) => typeof campus==='string' &&
    (courses_name.endsWith('-线上')?campus==='':campus.trim().length>0);

  function validCourseStage(stage) {
    if (!dated(stage) || !optionalCap(stage.week_max) || !nonNegativeInt(stage.day_max) ||
        !listOf(stage.availability_range?.windows, timed) ||
        !listOf(stage.slot_requirements, item => timed(item) && ['FIXED','PREFERRED'].includes(item.type)) ||
        !listOf(stage.blocked, item => dated(item) && timed(item))) return false;
    switch (stage.mode) {
      case 'FREQUENCY': return ['WEEK','BIWEEK'].includes(stage.cycle) &&
        nonNegativeInt(stage.freq_min) && nonNegativeInt(stage.freq_max) && stage.freq_min <= stage.freq_max &&
        (stage.cycle !== 'WEEK' || stage.week_max === stage.freq_max);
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
        course?.coursesUid === courses[index].coursesUid &&
        course?.campus === courses[index].campus &&
        course?.courses_name === courses[index].courses_name && typeof course.summary === 'string' &&
        Number.isFinite(course.courses_hours) && course.courses_hours > 0 &&
        course.courses_hours <= courses[index].courses_hours &&
        validLessonHours(course.lesson_hours) &&
        listOf(course.stages,validCourseStage) && course.stages.length > 0);
  }

  // Only convert the known single-stage wire format. Never discard unknown constraints.
  function expandFlatStrategy(raw,input){
    const g=raw.global;
    if(!g || !Object.hasOwn(g,'start_date') || g.stages)return null;
    const fail=reason=>{throw new Error('方舟返回的排课策略无法安全转换，'+reason+'。请重新分析。');};
    const only=(obj,fields)=>obj&&Object.keys(obj).every(key=>fields.includes(key));
    const targets=input.business.courses;
    const supplements=input.supplements||[];
    const texts=[input.business.order_text,...supplements.map(item=>item.supplement_text)];
    // Flat output has no way to represent dated exceptions, stage changes, or fixed slots.
    if(input.attachments?.length||supplements.some(item=>item.attachments?.length)||
       texts.some(text=>/禁排|不可排|不能上课|不上课|停排|不安排|排除|除外|固定|分阶段|从.+起改/u.test(text))){
      fail('当前要求含附件、固定时段或可能涉及阶段和例外，请返回完整分阶段策略');
    }
    if(!keysAre(raw,'analysis_status','global','courses')||
       !only(g,['start_date','end_date','summary','day_max','week_max','multi_mode'])||
       !Array.isArray(raw.courses)||raw.courses.length!==targets.length)fail('全局字段或课程数量不匹配');
    const dates={start:g.start_date,end:g.end_date==='UNTIL_COMPLETE'?null:g.end_date};
    if(!dated(dates))fail('全局起止日期无效');
    const globalStage={...dates,week_max:g.week_max??null,day_max:g.day_max??null,multi_mode:g.multi_mode??'RANDOM'};
    const dayMap={WEEKDAY:['MON','TUE','WED','THU','FRI'],WEEKEND:['SAT','SUN'],DAILY:['DAILY']};
    const used=new Set();
    const courses=targets.map(target=>{
      const name=target.courses_name;
      const matches=raw.courses.filter(c=>{
        if (!c || (Object.hasOwn(c,'coursesUid') && c.coursesUid!==target.coursesUid)) return false;
        if (Object.hasOwn(c,'campus') && c.campus!==target.campus) return false;
        return c.courses_name===name || (
          c.campus===target.campus && typeof c.courses_name==='string' &&
          c.courses_name.replace(/(-(线上|线下|OMO))-.+$/u,'$1')===name
        );
      });
      if(matches.length!==1||used.has(matches[0]))fail(name+' 无法唯一匹配课程和校区');
      const c=matches[0];
      used.add(c);
      if(!only(c,['coursesUid','courses_name','campus','summary','courses_hours','lesson_hours','frequency_type','cycle','freq_min','freq_max','week_max','day_max','time_windows'])||
         c.frequency_type!=='FREQUENCY'||!Array.isArray(c.time_windows)||!c.time_windows.length)fail(name+' 缺少频次时段或含未识别的限制');
      const windows=[],slots=[];
      for(const w of c.time_windows){
        if(!only(w,['day_type','start','end','preferred'])||!Object.hasOwn(dayMap,w.day_type)||
           (w.preferred!==undefined&&typeof w.preferred!=='boolean'))fail(name+' 的 time_windows 不完整');
        const window={days:dayMap[w.day_type],start_time:w.start,end_time:w.end};
        if(!timed(window))fail(name+' 的时段无效');
        windows.push(window);
        if(w.preferred)slots.push({type:'PREFERRED',...window});
      }
      const lessonHours = Array.isArray(c.lesson_hours) ? c.lesson_hours : [c.lesson_hours];
      if(!validLessonHours(lessonHours))fail(name+' 的 lesson_hours 应只包含一个正数，例如 [2]');
      const [duration] = lessonHours;
      let hours=c.courses_hours;
      if(hours===undefined){
        if(input.scene!=='initial'||dates.end!==null||input.business.end!=='UNTIL_COMPLETE'||
           texts.some(t=>/只排|仅排|总共|合计|共排|(?:先|本次|这次|一共)\s*(?:安排|排|上)?\s*[\d一二三四五六七八九十两]+\s*(?:节|课时)/u.test(t)))
          fail(name+' 缺少本次目标课时 courses_hours');
        hours=Number((Math.floor(target.courses_hours/duration+1e-9)*duration).toFixed(8));
      }
      const stage={...dates,mode:'FREQUENCY',cycle:c.cycle,freq_min:c.freq_min,freq_max:c.freq_max,
        week_max:c.week_max??(c.cycle==='WEEK'?c.freq_max:null),day_max:c.day_max??1,
        availability_range:{windows},slot_requirements:slots,blocked:[]};
      if(!validCourseStage(stage)||!Number.isFinite(hours)||hours<=0||hours>target.courses_hours)fail(name+' 的课时或频次无效');
      const times=c.time_windows.map(w=>({WEEKDAY:'工作日',WEEKEND:'周末',DAILY:'每天'})[w.day_type]+(w.preferred?'优先':'')+w.start+'–'+w.end);
      return {coursesUid:target.coursesUid,courses_name:name,campus:target.campus,courses_hours:hours,lesson_hours:lessonHours,stages:[stage],
        summary:c.summary||[name,hours+'课时','每节'+duration+'课时',(c.cycle==='WEEK'?'每周':'每两周')+c.freq_min+'–'+c.freq_max+'节',...times].join('，')};
    });
    const summary=g.summary||[dates.start+'起',dates.end?'至'+dates.end:'排完全部课程',g.day_max!=null?'每天最多'+g.day_max+'节':'',
      g.week_max!=null?'每周最多'+g.week_max+'节':'',globalStage.multi_mode==='CROSS'?'交叉排课':'随机排课'].filter(Boolean).join('，');
    return {analysis_status:'PASS',global:{summary,stages:[globalStage]},courses};
  }

  function validateInput({scene,business}) {
    if (scene === 'conditionCheck') {
      if(!keysAre(business,'change_type','change_text')||typeof business.change_text!=='string')throw new Error('变更检测入参不完整。');
      if (!business.change_type?.trim()) throw new Error('请先选择变更类型。');
      return;
    }
    if(!keysAre(business,'courses','order_text','start','end',...(scene==='change'?['original_lessons']:[])) || typeof business.order_text!=='string')throw new Error('排课分析入参不完整。');
    if (!Array.isArray(business.courses)||!business.courses.length || business.courses.some(course =>
      !keysAre(course,'coursesUid','courses_name','campus','courses_hours') ||
      !(typeof course.coursesUid==='string' && course.coursesUid.trim() || Number.isSafeInteger(course.coursesUid)) ||
      typeof course.courses_name!=='string'|| !course.courses_name.trim() || !validCampus(course) ||
      !Number.isFinite(course.courses_hours) || course.courses_hours <= 0)) {
      throw new Error('请确认目标课程及课时后重试。');
    }
    if(new Set(business.courses.map(course=>course.coursesUid)).size!==business.courses.length){
      throw new Error('本次目标课程的 coursesUid 重复，请核对课程标识。');
    }
    if (!validDate(business.start) ||
      business.end !== 'UNTIL_COMPLETE' && (!validDate(business.end) || business.end < business.start)) {
      throw new Error('请确认开结课日期后重试。');
    }
    if (scene==='change' && !business.original_lessons?.length) throw new Error('请确认本次变更涉及的原课节。');
    if (business.original_lessons?.some(lesson => !keysAre(lesson,'courses_name','campus','lesson_date','start_time','end_time') ||
        typeof lesson.courses_name!=='string'||!lesson.courses_name.trim()||!validCampus(lesson)||
        !validDate(lesson.lesson_date) || !timePattern.test(lesson.start_time) ||
        !timePattern.test(lesson.end_time) || lesson.start_time >= lesson.end_time)) {
      throw new Error('原课节的日期或上下课时间不完整，请确认后重试。');
    }
  }

  function weeklyCapacityQuestion(strategy){
    // The first full week of a shared, open-ended stage must fit all applicable weekly minimums.
    const [global]=strategy.global.stages;
    if(strategy.global.stages.length!==1||global.end!==null)return '';
    const firstDay=new Date(global.start+'T00:00:00Z').getUTCDay();
    if(firstDay!==1)return '';
    let minimum=0;
    for(const course of strategy.courses){
      const [stage]=course.stages;
      if(course.stages.length!==1||stage.start!==global.start||stage.end!==null||
         stage.mode!=='FREQUENCY'||stage.cycle!=='WEEK')continue;
      minimum+=Math.min(stage.freq_min,Math.floor(course.courses_hours/course.lesson_hours[0]+1e-9));
    }
    const maximum=Math.min(global.week_max??Infinity,(global.day_max??Infinity)*7);
    if(minimum<=maximum)return '';
    return '各科每周最低合计需要 '+minimum+' 节，但全局限制每周最多 '+maximum+
      ' 节。请降低部分科目的每周最低频次，或提高全局日／周上限。';
  }

  async function readAttachment(attachment) {
    const link = typeof attachment === 'string' ? attachment : attachment?.url ?? attachment?.image_url?.url;
    if (/^https:\/\//i.test(link || '') || /^data:image\/[a-z0-9.+-]+;base64,/i.test(link || '')) return link;
    const blob = attachment?.imageId ? await globalThis.selfClassRequirementImages?.readImage(attachment.imageId) : attachment;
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
      : 'PASS 仅包含 analysis_status、global 和 courses。输出 courses[].coursesUid、courses_name、campus 必须与同一目标课程入参一致。campus 是独立的校区代码字段，线上保留空字符串。courses_name 不拼接校区。每门课 lesson_hours 输出只含一个正数的 JSON 数组，例如 [2]。有多个有效时长时只保留最长值。FREQUENCY 且 cycle=WEEK 时，科目 week_max 必须等于 freq_max。科目 day_max 未指定填 1。';
    const contract = '最终 PRD 接口约定：每轮补充使用 supplement_order、confirmation_message、supplement_text，confirmation_message 是上一轮待确认项。' +
      format + ' NOT_PASS 仅包含 analysis_status 和非空 confirmation_message。不输出 check_type。此约定优先于旧提示词中的字段或示例。';
    const prompt = globalThis.prepareSchedulingPrompt?.(scene,template) ?? template;
    return {role:'system',content:[prompt.replaceAll('{{analysis_date}}',date),contract].join('\n\n')};
  }

  async function buildMessages(input,template) {
    if(!Object.hasOwn(globalThis.schedulingAiPromptDefaults,input.scene)) throw new Error('分析场景无效。');
    validateInput(input);
    const checking = input.scene === 'conditionCheck';
    return [
      systemMessage(template,input.scene),
      ...await Promise.all([
        userMessage(checking ? input.business : [input.business],input.attachments),
        ...(input.supplements||[]).map(({attachments,confirmation_message='',supplement_text},index) =>
          userMessage([{supplement_order:index+1,confirmation_message,supplement_text}],attachments))
      ])
    ];
  }

  async function sendAnalysis(input,messages,configuration) {
    const checking = input.scene === 'conditionCheck';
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
      let result = JSON.parse(completion.message.content);
      audit.output = result;
      if (result?.analysis_status === 'NOT_PASS' && keysAre(result,'analysis_status','confirmation_message') &&
        typeof result.confirmation_message === 'string' && result.confirmation_message.trim()) {
        return {audit,questions:[result.confirmation_message]};
      }
      if (result?.analysis_status === 'PASS') {
        if (checking && keysAre(result,'analysis_status','confirmation_message') && result.confirmation_message === '') return {audit,questions:[]};
        if(!checking){
          try{
            const expanded=expandFlatStrategy(result,input);
            if(expanded){audit.normalized=expanded;result=expanded;}
          }catch(error){return {audit,error:error.message};}
        }
        if (!checking && validStrategy(result,input.business.courses)){
          const question=weeklyCapacityQuestion(result);
          if(question){
            audit.validation={analysis_status:'NOT_PASS',confirmation_message:question};
            return {audit,questions:[question]};
          }
          return {audit,questions:[],strategy:{global:result.global,courses:result.courses}};
        }
      }
      const issue=!checking&&Array.isArray(result?.courses)&&result.courses.some((c,index)=>c?.coursesUid!==input.business.courses[index]?.coursesUid)?'输出的 coursesUid 与入参不一致':
        !checking&&Array.isArray(result?.courses)&&result.courses.some((c,index)=>c?.campus!==input.business.courses[index]?.campus)?'输出的 campus 与入参不一致':
        !checking&&Array.isArray(result?.courses)&&result.courses.some(c=>!validLessonHours(c?.lesson_hours))?'lesson_hours 应为只含一个正数的数组，例如 [2]':
        !checking&&Array.isArray(result?.courses)&&result.courses.some(c=>Array.isArray(c?.stages)&&c.stages.some(s=>s?.mode==='FREQUENCY'&&s.cycle==='WEEK'&&s.week_max!==s.freq_max))?'每周频次上限与科目周上限不一致':'请查看 AI 调用记录';
      return {audit,error:'火山方舟返回的分析格式无效，'+issue+'。请重新分析。'};
    } catch(error) {
      return {audit,error:error.name==='TimeoutError'?'火山方舟分析超时，请重试。':
        error instanceof SyntaxError?'火山方舟返回的分析格式无效，请重试。':'浏览器无法读取火山方舟的响应。请检查网络、方舟 API Key 和模型调用权限后重试。'};
    }
  }

  async function request(input,prompt) {
    const configuration = settings();
    if (!configuration) throw new Error('请先在方舟配置保存 API Key 和模型。');
    const template = prompt || window.schedulingAiPromptDefaults?.[input.scene];
    if (!template) throw new Error('该场景缺少分析提示词。');
    return sendAnalysis(input,await buildMessages(input,template),configuration);
  }

  globalThis.arkSchedulingTransport=Object.freeze({defaultModel,buildMessages,sendAnalysis});
  if(typeof window==='undefined')return;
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
