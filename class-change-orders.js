(() => {
  const key='smart-scheduling-class-change-orders';
  const timestamp=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'});
  const id=()=>`change-${crypto.randomUUID()}`;
  function read(){
    let entries=[];
    try{
      const stored=JSON.parse(localStorage.getItem(key)||'[]');
      if(Array.isArray(stored))entries=stored;
    }catch{}
    const existing=new Set(entries.map(order=>order.id));
    const examples=(window.classChangeExamples||[]).filter(example=>!existing.has(example.id));
    return [...entries,...structuredClone(examples)];
  }
  function save(order,...relatedOrders){
    const entries=read();
    const saved=[...relatedOrders,order].map(record=>{
      const index=entries.findIndex(item=>String(item.id)===String(record.id));
      const number=record.orderNumber||entries[index]?.orderNumber||
        `PK${String(record.created||'').slice(0,10).replace(/\D/g,'')}${String(record.id).slice(-8).toUpperCase()}`;
      const item={...record,orderNumber:number};
      if(index<0)entries.unshift(item);
      else entries[index]=item;
      return item;
    });
    localStorage.setItem(key,JSON.stringify(entries));
    window.dispatchEvent(new Event('class-change-orders-updated'));
    return saved.at(-1);
  }
  function update(id,patch){
    const order=read().find(item=>String(item.id)===String(id));
    return order?save({...order,...patch}):null;
  }
  function finish(id,lessons,method){
    return update(id,{...(method?{method}:{}),status:'已完成',finished:timestamp(),scheduleCompletion:{lessons}});
  }
  function updatePackages(id,lessonsByPackage,patch){
    const order=read().find(item=>item.id===id);
    const assignment=window.packageOrderAssignment;
    if(!order||!assignment.combined(order))return null;
    const children=new Map(assignment.children(order).map(child=>[child.packageIndex,child]));
    const suborders=assignment.packages(order).map((_,packageIndex)=>{
      const previous=order.suborders?.find(item=>item.packageIndex===packageIndex)||{packageIndex};
      const child=children.get(packageIndex);
      if(!child||!lessonsByPackage.has(packageIndex))return previous;
      return {...previous,handler:child.handler,...patch,scheduleCompletion:{lessons:lessonsByPackage.get(packageIndex)}};
    });
    return save({...order,suborders});
  }
  window.addEventListener('storage',event=>{
    if(event.key===key)window.dispatchEvent(new Event('class-change-orders-updated'));
  });
  window.classChangeOrders={id,read,save,update,finish,updatePackages,timestamp};
})();
