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
  function finish(id,lessons){
    return update(id,{status:'已完成',finished:timestamp(),scheduleCompletion:{lessons}});
  }
  function updatePackages(id,indexes,patch){
    const order=read().find(item=>item.id===id);
    const assignment=window.packageOrderAssignment;
    if(!order||!assignment.combined(order))return null;
    const children=assignment.children(order);
    const suborders=assignment.packages(order).map((pack,packageIndex)=>{
      const previous=order.suborders?.find(item=>item.packageIndex===packageIndex)||{packageIndex};
      if(!indexes.includes(packageIndex))return previous;
      return {...previous,handler:children[packageIndex].handler,...patch,
        ...(patch.scheduleCompletion?{scheduleCompletion:{lessons:patch.scheduleCompletion.lessons.filter(lesson=>lesson.package===pack.name)}}:{})};
    });
    return save({...order,suborders});
  }
  window.addEventListener('storage',event=>{
    if(event.key===key)window.dispatchEvent(new Event('class-change-orders-updated'));
  });
  window.classChangeOrders={id,read,save,update,finish,updatePackages,timestamp};
})();
