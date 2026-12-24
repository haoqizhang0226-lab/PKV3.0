(() => {
  'use strict';

  const limit=100;
  const key='vision-scheduling-cp-sat-records-v1';
  const changed='cp-sat-records-updated';
  let database;

  function openDatabase(){
    database??=new Promise((resolve,reject)=>{
      const request=indexedDB.open(key,1);
      request.onupgradeneeded=()=>request.result.createObjectStore('runs',{keyPath:'sequence',autoIncrement:true});
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    }).catch(error=>{database=null;throw error;});
    return database;
  }

  async function store(record){
    const db=await openDatabase();
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('runs','readwrite');
      const runs=transaction.objectStore('runs');
      transaction.oncomplete=resolve;
      transaction.onabort=()=>reject(transaction.error);
      runs.add(record);
      const cursor=runs.openCursor(null,'prev');
      let count=0;
      cursor.onsuccess=()=>{
        const row=cursor.result;
        if(!row)return;
        if(++count>limit)row.delete();
        row.continue();
      };
    });
  }

  function readBackup(){
    try{
      const value=JSON.parse(localStorage.getItem(key)||'[]');
      return Array.isArray(value)?value:[];
    }catch{return [];}
  }

  async function write(record){
    try { await store(record); }
    catch {
      const records=[record,...readBackup()].slice(0,limit);
      while(records.length){
        try {localStorage.setItem(key,JSON.stringify(records));break;}
        catch {records.pop();}
      }
    }
    window.dispatchEvent(new Event(changed));
  }

  async function read(){
    try {
      const db=await openDatabase();
      const records=await new Promise((resolve,reject)=>{
        const request=db.transaction('runs').objectStore('runs').getAll();
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
      return records.reverse();
    }catch{return readBackup();}
  }
  window.schedulingCpSatLog={write,read};

  const table=document.getElementById('cpSatRecordRows');
  if(!table)return;

  const search=document.getElementById('cpSatOrderSearch');
  const filterCount=document.getElementById('cpSatFilterCount');
  const dateFormat=new Intl.DateTimeFormat('zh-CN',{
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false
  });
  const statuses={OPTIMAL:'最优解',FEASIBLE:'可行解',INFEASIBLE:'无可行解',UNKNOWN:'未找到可用解',
    MODEL_INVALID:'模型无效',NO_CANDIDATES:'无候选时段',UNAVAILABLE:'求解器未就绪',CROSS_LIMIT:'交叉排课未收敛',ERROR:'求解异常'};
  let cached=[];
  let refreshNumber=0;

  function payloadCell(row,value,label){
    const node=row.insertCell();
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=label;
    details.append(summary);
    details.addEventListener('toggle',()=>{
      if(!details.open||details.querySelector('pre'))return;
      const content=document.createElement('pre');
      content.textContent=JSON.stringify(value??null,null,2);
      details.append(content);
    });
    node.append(details);
  }

  function render(){
    const query=search.value.trim().toLowerCase();
    const records=cached.filter(record=>[record.order.id,record.order.name,record.order.type].some(value=>String(value??'').toLowerCase().includes(query)));
    filterCount.textContent=records.length+' 条记录';
    table.replaceChildren();
    if(!records.length){
      const cell=table.insertRow().insertCell();
      cell.colSpan=6;
      cell.className='record-empty';
      cell.textContent=query?'没有找到匹配的排课单':'暂无 CP-SAT 求解记录';
      return;
    }
    for(const record of records){
      const row=table.insertRow();
      row.insertCell().textContent=dateFormat.format(new Date(record.time));
      const order=row.insertCell();
      order.textContent=record.order.name||record.order.id||'排课演示';
      if(record.order.id&&record.order.name){
        const code=document.createElement('small');
        code.className='record-order-number';
        code.textContent=record.order.id;
        order.append(code);
      }
      row.insertCell().textContent=record.scene;
      const status=row.insertCell();
      const value=record.output.status;
      status.dataset.status=value==='FEASIBLE'||value==='OPTIMAL'?'PASS':value==='ERROR'?'ERROR':'NOT_PASS';
      status.textContent=(statuses[value]||value)+(record.output.usedFallback?' · 已回退':'');
      payloadCell(row,record.input,'查看输入');
      payloadCell(row,record.output,'查看输出');
    }
  }

  async function refresh(){
    const current=++refreshNumber;
    const records=await read();
    if(current!==refreshNumber)return;
    cached=records;
    render();
  }
  search.addEventListener('input',render);
  window.addEventListener('storage',event=>{if(event.key===key||event.key===null)refresh();});
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener(changed,refresh);
  refresh();
})();
