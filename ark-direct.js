(() => {
  'use strict';
  const endpoint='https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  const defaultModel='deepseek-v4-1-flash-261214';
  const storageKey='vision-ark-direct-settings-v1';

  function settings(){
    try{
      const value=JSON.parse(localStorage.getItem(storageKey)||'null');
      return value?.key&&value?.model?value:null;
    }catch{return null;}
  }

  function validStrategy(result,input){
    return Array.isArray(result.global?.stages)&&result.global.stages.length&&
      Array.isArray(result.courses)&&result.courses.length===input.business.courses.length&&
      result.courses.every((course,index)=>
        course?.courses_name===input.business.courses[index].courses_name&&
        Number.isFinite(course.courses_hours)&&course.courses_hours>0&&
        course.courses_hours<=input.business.courses[index].courses_hours&&
        course.lesson_hours?.length===1&&course.lesson_hours[0]>0&&Number.isInteger(course.lesson_hours[0]*4)&&
        Array.isArray(course.stages)&&course.stages.length&&course.stages.every(stage=>
          Array.isArray(stage.availability_range?.windows)&&Array.isArray(stage.slot_requirements)&&Array.isArray(stage.blocked)));
  }

  async function request(input,prompt){
    const configuration=settings();
    if(!configuration)throw new Error('请先在方舟配置保存 API Key 和模型。');
    const template=prompt||window.schedulingAiPromptDefaults?.[input.scene];
    if(!template)throw new Error('该场景缺少分析提示词。');
    const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
    const checking=input.scene==='conditionCheck';
    const messages=[
      {role:'system',content:template.replaceAll('{{analysis_date}}',date)},
      {role:'user',content:JSON.stringify(checking?input.business:[input.business])},
      ...input.supplements.map(supplement=>({role:'user',content:JSON.stringify([supplement])}))
    ];
    const audit={input:messages};
    try{
      const response=await fetch(endpoint,{
        method:'POST',headers:{Authorization:`Bearer ${configuration.key}`,'Content-Type':'application/json'},
        redirect:'error',signal:AbortSignal.timeout(45_000),
        body:JSON.stringify({model:configuration.model,stream:false,thinking:{type:'disabled'},
          response_format:{type:'json_object'},messages})
      });
      if(!response.ok)return {audit,error:response.status===401||response.status===403?
        '方舟 API Key 无效或没有调用权限。':`火山方舟调用失败（HTTP ${response.status}）。`};
      const completion=(await response.json()).choices?.[0];
      if(completion?.finish_reason!=='stop')return {audit,error:'火山方舟未返回完整分析结果，请重试。'};
      const result=JSON.parse(completion.message.content);
      audit.output=result;
      if(result?.analysis_status==='NOT_PASS'&&typeof result.confirmation_message==='string'&&result.confirmation_message.trim()){
        return {audit,questions:[result.confirmation_message]};
      }
      if(result?.analysis_status==='PASS'){
        if(checking&&result.confirmation_message==='')return {audit,questions:[]};
        if(!checking&&validStrategy(result,input))return {audit,questions:[],strategy:{global:result.global,courses:result.courses}};
      }
      return {audit,error:'火山方舟返回的分析格式无效，请重试。'};
    }catch(error){
      return {audit,error:error.name==='TimeoutError'?'火山方舟分析超时，请重试。':
        error instanceof SyntaxError?'火山方舟返回的分析格式无效，请重试。':'无法连接火山方舟，请检查网络后重试。'};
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
