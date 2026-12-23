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
