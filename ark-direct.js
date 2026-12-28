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
    (!rule.days.includes('DAILY')||rule.days.length===1) && rule.days.every(day => days.has(day)) && timePattern.test(rule.startTime) &&
    timePattern.test(rule.endTime) && rule.startTime < rule.endTime;
  const listOf = (list, predicate) => Array.isArray(list) && list.every(predicate);
  const keysAre = (object, ...fields) => object && Object.keys(object).length === fields.length &&
    fields.every(field => Object.hasOwn(object, field));
  const validCampus = ({courseName,campus}) => typeof campus==='string' &&
    (courseName.endsWith('-线上')?campus==='':campus.trim().length>0);

  function validCourseStage(stage) {
    if (!dated(stage) || !optionalCap(stage.weekMax) || !nonNegativeInt(stage.dayMax) ||
        !listOf(stage.availabilityRange?.windows, timed) ||
        !listOf(stage.slotRequirements, item => timed(item) && ['FIXED','PREFERRED'].includes(item.type)) ||
        !listOf(stage.blocked, item => dated(item) && timed(item))) return false;
    switch (stage.mode) {
      case 'FREQUENCY': return ['WEEK','BIWEEK'].includes(stage.cycle) &&
        nonNegativeInt(stage.freqMin) && nonNegativeInt(stage.freqMax) && stage.freqMin <= stage.freqMax &&
        (stage.cycle !== 'WEEK' || stage.weekMax === stage.freqMax);
      case 'LESSON_COUNT': return Number.isInteger(stage.lessonCount) && stage.lessonCount > 0;
      case 'UNTIL_REMAINING': return true;
      default: return false;
    }
  }

  function validStrategy(result,courses) {
    return keysAre(result,'analysisStatus','global','courses') && typeof result.global?.summary === 'string' &&
      listOf(result.global.stages, stage => dated(stage) &&
        optionalCap(stage.dayMax) && ['CROSS','RANDOM'].includes(stage.multiMode)) &&
      result.global.stages.length > 0 && Array.isArray(result.courses) && result.courses.length === courses.length &&
      result.courses.every((course,index) =>
        course?.courseUid === courses[index].courseUid &&
        course?.campus === courses[index].campus &&
        course?.courseName === courses[index].courseName && typeof course.summary === 'string' &&
        Number.isFinite(course.courseHours) && course.courseHours > 0 &&
        course.courseHours <= courses[index].courseHours &&
        validLessonHours(course.lessonHours) &&
        listOf(course.stages,validCourseStage) && course.stages.length > 0);
  }

  // Only convert the known single-stage wire format. Never discard unknown constraints.
  function expandFlatStrategy(raw,input){
    const g=raw.global;
    if(!g || !Object.hasOwn(g,'startDate') || g.stages)return null;
    const fail=reason=>{throw new Error('方舟返回的排课策略无法安全转换，'+reason+'。请重新分析。');};
    const only=(obj,fields)=>obj&&Object.keys(obj).every(key=>fields.includes(key));
    const targets=input.business.courses;
    const supplements=input.supplements||[];
    const texts=[input.business.orderText,...supplements.map(item=>item.supplementText)];
    // Flat output has no way to represent dated exceptions, stage changes, or fixed slots.
    if(input.attachments?.length||supplements.some(item=>item.attachments?.length)||
       texts.some(text=>/禁排|不可排|不能上课|不上课|停排|不安排|排除|除外|固定|分阶段|从.+起改/u.test(text))){
      fail('当前要求含附件、固定时段或可能涉及阶段和例外，请返回完整分阶段策略');
    }
    if(!keysAre(raw,'analysisStatus','global','courses')||
       !only(g,['startDate','endDate','summary','dayMax','weekMax','multiMode'])||
       !Array.isArray(raw.courses)||raw.courses.length!==targets.length)fail('全局字段或课程数量不匹配');
    const dates={start:g.startDate,end:g.endDate==='UNTIL_COMPLETE'?null:g.endDate};
    if(!dated(dates))fail('全局起止日期无效');
    const globalStage={...dates,dayMax:g.dayMax??null,multiMode:g.multiMode??'RANDOM'};
    const dayMap={WEEKDAY:['MON','TUE','WED','THU','FRI'],WEEKEND:['SAT','SUN'],DAILY:['DAILY']};
    const used=new Set();
    const courses=targets.map(target=>{
      const name=target.courseName;
      const matches=raw.courses.filter(c=>{
        if (!c || (Object.hasOwn(c,'courseUid') && c.courseUid!==target.courseUid)) return false;
        if (Object.hasOwn(c,'campus') && c.campus!==target.campus) return false;
        return c.courseName===name || (
          c.campus===target.campus && typeof c.courseName==='string' &&
          c.courseName.replace(/(-(线上|线下|OMO))-.+$/u,'$1')===name
        );
      });
      if(matches.length!==1||used.has(matches[0]))fail(name+' 无法唯一匹配课程和校区');
      const c=matches[0];
      used.add(c);
      if(!only(c,['courseUid','courseName','campus','summary','courseHours','lessonHours','frequencyType','cycle','freqMin','freqMax','weekMax','dayMax','timeWindows'])||
         c.frequencyType!=='FREQUENCY'||!Array.isArray(c.timeWindows)||!c.timeWindows.length)fail(name+' 缺少频次时段或含未识别的限制');
      const windows=[],slots=[];
      for(const w of c.timeWindows){
        if(!only(w,['dayType','start','end','preferred'])||!Object.hasOwn(dayMap,w.dayType)||
           (w.preferred!==undefined&&typeof w.preferred!=='boolean'))fail(name+' 的 timeWindows 不完整');
        const window={days:dayMap[w.dayType],startTime:w.start,endTime:w.end};
        if(!timed(window))fail(name+' 的时段无效');
        windows.push(window);
        if(w.preferred)slots.push({type:'PREFERRED',...window});
      }
      const lessonHours = Array.isArray(c.lessonHours) ? c.lessonHours : [c.lessonHours];
      if(!validLessonHours(lessonHours))fail(name+' 的 lessonHours 应只包含一个正数，例如 [2]');
      const [duration] = lessonHours;
      let hours=c.courseHours;
      if(hours===undefined){
        if(input.scene!=='initial'||dates.end!==null||input.business.end!=='UNTIL_COMPLETE'||
           texts.some(t=>/只排|仅排|总共|合计|共排|(?:先|本次|这次|一共)\s*(?:安排|排|上)?\s*[\d一二三四五六七八九十两]+\s*(?:节|课时)/u.test(t)))
          fail(name+' 缺少本次目标课时 courseHours');
        hours=Number((Math.floor(target.courseHours/duration+1e-9)*duration).toFixed(8));
      }
      const stage={...dates,mode:'FREQUENCY',cycle:c.cycle,freqMin:c.freqMin,freqMax:c.freqMax,
        weekMax:c.weekMax??(c.cycle==='WEEK'?c.freqMax:null),dayMax:c.dayMax??1,
        availabilityRange:{windows},slotRequirements:slots,blocked:[]};
      if(!validCourseStage(stage)||!Number.isFinite(hours)||hours<=0||hours>target.courseHours)fail(name+' 的课时或频次无效');
      const times=c.timeWindows.map(w=>({WEEKDAY:'工作日',WEEKEND:'周末',DAILY:'每天'})[w.dayType]+(w.preferred?'优先':'')+w.start+'–'+w.end);
      return {courseUid:target.courseUid,courseName:name,campus:target.campus,courseHours:hours,lessonHours:lessonHours,stages:[stage],
        summary:c.summary||[name,hours+'课时','每节'+duration+'课时',(c.cycle==='WEEK'?'每周':'每两周')+c.freqMin+'–'+c.freqMax+'节',...times].join('，')};
    });
    const summary=g.summary||[dates.start+'起',dates.end?'至'+dates.end:'排完全部课程',g.dayMax!=null?'每天最多'+g.dayMax+'节':'',
      globalStage.multiMode==='CROSS'?'交叉排课':'随机排课'].filter(Boolean).join('，');
    return {analysisStatus:'PASS',global:{summary,stages:[globalStage]},courses};
  }

  function validateInput({scene,business}) {
    if (scene === 'conditionCheck') {
      if(!keysAre(business,'changeType','changeText')||typeof business.changeText!=='string')throw new Error('变更检测入参不完整。');
      if (!business.changeType?.trim()) throw new Error('请先选择变更类型。');
      return;
    }
    if(!keysAre(business,'courses','orderText','start','end',...(scene==='change'?['originalLessons']:[])) || typeof business.orderText!=='string')throw new Error('排课分析入参不完整。');
    if (!Array.isArray(business.courses)||!business.courses.length || business.courses.some(course =>
      !keysAre(course,'courseUid','courseName','campus','courseHours') ||
      !(typeof course.courseUid==='string' && course.courseUid.trim() || Number.isSafeInteger(course.courseUid)) ||
      typeof course.courseName!=='string'|| !course.courseName.trim() || !validCampus(course) ||
      !Number.isFinite(course.courseHours) || course.courseHours <= 0)) {
      throw new Error('请确认目标课程及课时后重试。');
    }
    if(new Set(business.courses.map(course=>course.courseUid)).size!==business.courses.length){
      throw new Error('本次目标课程的 courseUid 重复，请核对课程标识。');
    }
    if (!validDate(business.start) ||
      business.end !== 'UNTIL_COMPLETE' && (!validDate(business.end) || business.end < business.start)) {
      throw new Error('请确认开结课日期后重试。');
    }
    if (scene==='change' && !business.originalLessons?.length) throw new Error('请确认本次变更涉及的原课节。');
    if (business.originalLessons?.some(lesson => !keysAre(lesson,'courseName','campus','lessonDate','startTime','endTime') ||
        typeof lesson.courseName!=='string'||!lesson.courseName.trim()||!validCampus(lesson)||
        !validDate(lesson.lessonDate) || !timePattern.test(lesson.startTime) ||
        !timePattern.test(lesson.endTime) || lesson.startTime >= lesson.endTime)) {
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
      minimum+=Math.min(stage.freqMin,Math.floor(course.courseHours/course.lessonHours[0]+1e-9));
    }
    const maximum=(global.dayMax??Infinity)*7;
    if(minimum<=maximum)return '';
    return '各科每周最低合计需要 '+minimum+' 节，但按全局日上限推算每周最多 '+maximum+
      ' 节。请降低部分科目的每周最低频次，或提高全局日上限。';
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


  // The workbench and persisted solver drafts use the original field names.
  let internalFields;
  function renameFields(value, names) {
    if (Array.isArray(value)) return value.map(item=>renameFields(item,names));
    if (!value || typeof value !== 'object' || value instanceof Blob) return value;
    return Object.fromEntries(Object.entries(value).map(([key,item])=>[
      Object.hasOwn(names,key) ? names[key] : key, renameFields(item,names)
    ]));
  }
  const toWire = value=>renameFields(value,globalThis.legacyPromptFields);
  function toWorkbench(value) {
    internalFields ??= Object.fromEntries(
      Object.entries(globalThis.legacyPromptFields).map(([oldKey,key])=>[key,oldKey])
    );
    return renameFields(value,internalFields);
  }

  function systemMessage(template,scene) {
    const date = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
    const prompt = globalThis.prepareSchedulingPrompt?.(scene,template) ?? template;
    return {role:'system',content:prompt.replaceAll('{{analysisDate}}',date)+(scene==='conditionCheck'?'':'\n\n全局阶段仅输出 start、end、dayMax、multiMode。weekMax 仅用于科目阶段。')};
  }

  async function buildMessages(input,template) {
    if(!Object.hasOwn(globalThis.schedulingAiPromptDefaults,input.scene)) throw new Error('分析场景无效。');
    validateInput(input);
    const checking = input.scene === 'conditionCheck';
    const system = systemMessage(template,input.scene);
    if (!checking) {
      const {start,end}=input.business;
      const facts=[];
      if (start) facts.push('表单开课日为'+start);
      if (end) facts.push(end==='UNTIL_COMPLETE'?'表单已选排完全部课程结束，无须确认截止日或是否排完':'表单结课日为'+end);
      if (facts.length) system.content+='\n\n'+facts.join('，')+'。区分整单边界与阶段边界，已填写的值无需再次确认。';
      if (input.supplements?.length) system.content+='\n按轮次更新学生要求，仅校验更新后各阶段自身有效的规则。新阶段全天可排不继承前段专属禁排。全天与仍有效的局部禁排可直接做差，不构成冲突。不要把历史提问当作待答清单。';
    }
    if(input.confirmedDates?.start||input.confirmedDates?.end){
      const {start,end}=input.business;
      const dates=[
        input.confirmedDates.start&&'开课日期 '+start,
        input.confirmedDates.end&&(end==='UNTIL_COMPLETE'?'结课方式为排完全部课程，最后一个全局阶段的 end 为 null':'结课日期 '+end)
      ].filter(Boolean);
      system.content+='\n\n本轮用户已在日期表单确认 '+dates.join('，')+'。这些值优先于历史原文和旧补充中的同一字段。全局阶段须覆盖确认的边界，并按最新范围重新生成科目阶段和课时。';
    }
    return [
      system,
      ...await Promise.all([
        userMessage(checking ? input.business : [input.business],input.attachments),
        ...(input.supplements||[]).map(({attachments,confirmationMessage='',supplementText},index) =>
          userMessage([{supplementOrder:index+1,confirmationMessage,supplementText}],attachments))
      ])
    ];
  }

  async function sendAnalysis(input,messages,configuration) {
    const checking = input.scene === 'conditionCheck';
    const audit = {input:messages.map(auditMessage)};
    try {
      const response = await fetch(endpoint,{
        method:'POST',headers:{Authorization:`Bearer ${configuration.key}`,'Content-Type':'application/json'},
        redirect:'error',signal:AbortSignal.timeout(300_000),
        body:JSON.stringify({model:configuration.model,stream:false,thinking:{type:'disabled'},
          response_format:{type:'json_object'},messages})
      });
      if ([408,504].includes(response.status)) return {audit,error:`火山方舟服务端或网关超时（HTTP ${response.status}），请稍后重试。`};
      if (!response.ok) return {audit,error:response.status===401 || response.status===403
        ? '方舟 API Key 无效或没有调用权限。' : `火山方舟调用失败（HTTP ${response.status}）。`};
      const completion = (await response.json()).choices?.[0];
      if (completion?.finish_reason !== 'stop') return {audit,error:'火山方舟未返回完整分析结果，请重试。'};
      let result = JSON.parse(completion.message.content);
      audit.output = result;
      result = toWire(result);
      if (result?.analysisStatus === 'NOT_PASS' && keysAre(result,'analysisStatus','confirmationMessage') &&
        typeof result.confirmationMessage === 'string' && result.confirmationMessage.trim()) {
        return {audit,questions:[result.confirmationMessage]};
      }
      if (result?.analysisStatus === 'PASS') {
        if (checking && keysAre(result,'analysisStatus','confirmationMessage') && result.confirmationMessage === '') return {audit,questions:[]};
        if(!checking){
          try{
            const expanded=expandFlatStrategy(result,input);
            if(expanded){audit.normalized=expanded;result=expanded;}
          }catch(error){return {audit,error:error.message};}
        }
        if (!checking && validStrategy(result,input.business.courses)){
          if(result.global.stages.some(stage=>Object.hasOwn(stage,'weekMax'))){
            const stages=result.global.stages.map(({start,end,dayMax,multiMode})=>({start,end,dayMax,multiMode}));
            result={...result,global:{...result.global,stages}};
            audit.normalized=result;
          }
          const {start,end}=input.business;
          const globalStages=result.global.stages;
          const expectedEnd=end==='UNTIL_COMPLETE'?null:end;
          const endChanged=input.confirmedDates?.end;
          const wrongStart=input.confirmedDates?.start&&(globalStages[0].start!==start||
            result.courses.some(course=>course.stages.some(stage=>stage.start<start)));
          const wrongEnd=endChanged&&(globalStages.at(-1).end!==expectedEnd||
            expectedEnd&&result.courses.some(course=>course.stages.some(stage=>stage.start>expectedEnd||stage.end>expectedEnd)));
          if(wrongStart||wrongEnd){
            const dateError='AI 未按本轮确认的开结课日期生成策略，请重新分析。';
            audit.validation={analysisStatus:'NOT_PASS',confirmationMessage:dateError};
            return {audit,error:dateError,dateMismatch:true};
          }
          const question=weeklyCapacityQuestion(result);
          if(question){
            audit.validation={analysisStatus:'NOT_PASS',confirmationMessage:question};
            return {audit,questions:[question]};
          }
          return {audit,questions:[],strategy:{global:result.global,courses:result.courses}};
        }
      }
      const issue=!checking&&Array.isArray(result?.courses)&&result.courses.some((c,index)=>c?.courseUid!==input.business.courses[index]?.courseUid)?'输出的 courseUid 与入参不一致':
        !checking&&Array.isArray(result?.courses)&&result.courses.some((c,index)=>c?.campus!==input.business.courses[index]?.campus)?'输出的 campus 与入参不一致':
        !checking&&Array.isArray(result?.courses)&&result.courses.some(c=>!validLessonHours(c?.lessonHours))?'lessonHours 应为只含一个正数的数组，例如 [2]':
        !checking&&Array.isArray(result?.courses)&&result.courses.some(c=>Array.isArray(c?.stages)&&c.stages.some(s=>s?.mode==='FREQUENCY'&&s.cycle==='WEEK'&&s.weekMax!==s.freqMax))?'每周频次上限与科目周上限不一致':'请查看 AI 调用记录';
      return {audit,error:'火山方舟返回的分析格式无效，'+issue+'。请重新分析。'};
    } catch(error) {
      return {audit,error:error.name==='TimeoutError'?'等待火山方舟完整响应超过 5 分钟，请重试。':
        error instanceof SyntaxError?'火山方舟返回的分析格式无效，请重试。':'浏览器无法读取火山方舟的响应。请检查网络、方舟 API Key 和模型调用权限后重试。'};

    }
  }

  async function request(input,prompt) {
    const configuration = settings();
    if (!configuration) throw new Error('请先在方舟配置保存 API Key 和模型。');
    const template = prompt || window.schedulingAiPromptDefaults?.[input.scene];
    if (!template) throw new Error('该场景缺少分析提示词。');
    const messages=await buildMessages(input,template);
    const result=await sendAnalysis(input,messages,configuration);
    if(!result.dateMismatch)return result;
    messages[0].content+='\n\n请重新计算并核对全局阶段的首尾日期和各科目阶段的日期，以本轮确认值为准。';
    return sendAnalysis(input,messages,configuration);
  }

  globalThis.arkSchedulingTransport=Object.freeze({defaultModel,buildMessages,sendAnalysis,toWire,toWorkbench});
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
