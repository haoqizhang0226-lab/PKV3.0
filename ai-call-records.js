(() => {
  'use strict';
  const key='vision-scheduling-ai-call-records-v1';
  const limit=100;
  const scenes={initial:'新增排课分析',change:'变更排课分析',conditionCheck:'变更要求检测'};
  const statuses={PASS:'通过',NOT_PASS:'待确认',ERROR:'调用失败'};
  const dateFormat=new Intl.DateTimeFormat('zh-CN',{
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false
  });

  function read(){
    try {
      const records=JSON.parse(localStorage.getItem(key)||'[]');
      return Array.isArray(records)?records:[];
    } catch {return [];}
  }
  function start({scene,source,input}){
    const time=new Date().toISOString();
    let finished=false;
    return (status,output,actualInput=input)=>{
      if(finished)return;
      finished=true;
      const records=[{time,scene,source,status,input:actualInput,output},...read()]
        .sort((first,second)=>second.time.localeCompare(first.time)).slice(0,limit);
      while(records.length){
        try {
          localStorage.setItem(key,JSON.stringify(records));
          window.dispatchEvent(new Event('ai-call-records-updated'));
          return;
        } catch {records.pop();}
      }
    };
  }
  window.schedulingAiCallLog={start};

  const endpointKey='vision-ark-preview-endpoint';
  const tokenKey='vision-ark-preview-access-token';
  const savedConnectionKey='vision-ark-preview-remembered-connection';
  function savedConnection(){
    try{
      const connection=JSON.parse(localStorage.getItem(savedConnectionKey)||'null');
      return connection?.endpoint&&connection?.token?connection:null;
    }catch{return null;}
  }
  window.schedulingArkConnection=()=>{
    try{
      const endpoint=localStorage.getItem(endpointKey);
      const token=sessionStorage.getItem(tokenKey);
      const saved=savedConnection();
      if(saved?.endpoint===endpoint)return saved;
      return endpoint&&token?{endpoint,token}:null;
    }catch{return null;}
  };
  const connectionForm=document.getElementById('arkConnectionForm');
  if(connectionForm){
    const status=document.getElementById('arkConnectionStatus');
    const {endpoint,token,remember}=connectionForm.elements;
    try{endpoint.value=localStorage.getItem(endpointKey)||'';}catch{}
    if(savedConnection()?.endpoint===endpoint.value){
      remember.checked=true;
      status.textContent='已记住连接。再次打开原型时会自动使用方舟。';
    }else if(window.schedulingArkConnection())status.textContent='当前标签页已连接方舟后端。';
    connectionForm.addEventListener('submit',async event=>{
      event.preventDefault();
      const submit=connectionForm.querySelector('[type="submit"]');
      const disconnect=connectionForm.querySelector('[data-ark-disconnect]');
      submit.disabled=disconnect.disabled=true;
      status.textContent='正在检查连接…';
      try{
        const url=new URL(endpoint.value.trim());
        if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.pathname.endsWith('/api/scheduling-analysis')){
          throw new Error('请填写以 /api/scheduling-analysis 结尾的 HTTPS 接口地址。');
        }
        const previous=window.schedulingArkConnection();
        const secret=token.value.trim()||(previous?.endpoint===url.href?previous.token:'');
        if(!/^[a-zA-Z0-9_-]{32,}$/.test(secret))throw new Error('请填写后端设置的连接口令。');
        const response=await fetch(url,{
          headers:{Authorization:`Bearer ${secret}`},redirect:'error',signal:AbortSignal.timeout(10_000)
        });
        if(!response.ok||!(await response.json()).ready){
          throw new Error(response.status===401?'连接口令无效。':'该地址未返回方舟接口的就绪状态。');
        }
        localStorage.setItem(endpointKey,url.href);
        if(remember.checked){
          localStorage.setItem(savedConnectionKey,JSON.stringify({endpoint:url.href,token:secret}));
          sessionStorage.removeItem(tokenKey);
        }else{
          localStorage.removeItem(savedConnectionKey);
          sessionStorage.setItem(tokenKey,secret);
        }
        token.value='';
        status.textContent=remember.checked?'连接已保存。以后打开原型即可直接发起分析。':'连接成功。当前标签页可以发起分析。';
      }catch(error){
        status.textContent=error instanceof TypeError?'无法连接，请核对接口地址和后端允许的站点来源。':error.message;
      }finally{
        submit.disabled=disconnect.disabled=false;
      }
    });
    connectionForm.querySelector('[data-ark-disconnect]').addEventListener('click',()=>{
      localStorage.removeItem(savedConnectionKey);
      sessionStorage.removeItem(tokenKey);
      token.value='';
      status.textContent='已断开方舟连接。';
    });
  }

  const table=document.getElementById('aiCallRecordRows');
  if(!table)return;
  const cell=(row,text)=>{
    const node=row.insertCell();
    node.textContent=text;
    return node;
  };
  function payloadCell(row,record,label){
    const node=cell(row,'');
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=label;
    const payload=document.createElement('pre');
    payload.textContent=JSON.stringify(record??null,null,2);
    details.append(summary,payload);
    node.append(details);
  }
  function render(){
    table.replaceChildren();
    const records=read();
    if(!records.length){
      const empty=cell(table.insertRow(),'暂无 AI 调用记录');
      empty.colSpan=6;
      empty.className='record-empty';
      return;
    }
    for(const record of records){
      const row=table.insertRow();
      cell(row,dateFormat.format(new Date(record.time)));
      cell(row,scenes[record.scene]||'排课分析');
      cell(row,record.source==='ark'?'火山方舟':'演示分析');
      const status=cell(row,statuses[record.status]||record.status);
      status.dataset.status=record.status;
      payloadCell(row,record.input,'查看输入');
      payloadCell(row,record.output,'查看输出');
    }
  }
  render();
  window.addEventListener('storage',event=>{if(event.key===key||event.key===null)render();});
  window.addEventListener('pageshow',render);
  window.addEventListener('ai-call-records-updated',render);
})();
