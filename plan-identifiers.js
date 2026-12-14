window.planIdentifiers = (() => {
  const statuses = ['待提交','处理中','待确认','已完结','待分配','教务处理中','教务已完结','教务已驳回'];
  const progressOptions = ['处理中','已完结','教务待分配','教务处理中','教务已完结','教务已驳回'];
  const approvalOptions = ['--','审批中','审批通过','审批驳回'];

  function listProgress(status,transferred) {
    if(status==='待分配'||status==='教务待分配')return '教务待分配';
    if(['已关闭','教务已关闭','教务已驳回','已驳回','已撤回'].includes(status))return '教务已驳回';
    if(status==='已完结'||status==='已完成'||status==='教务已完结'){
      return transferred||status==='教务已完结'?'教务已完结':'已完结';
    }
    return transferred||status==='教务处理中'?'教务处理中':'处理中';
  }
  const customerInfo = (name,number) => `${name||'--'}（${number||'未入库'}）`;
  const courseSummary = groups => ({
    courseGroups:groups,
    course:groups.flatMap(group=>group.courses).join('、')||'--',
    courseTitle:groups.map(group=>`${group.name}\n${group.courses.join('、')}`).join('\n\n')||'--'
  });
  const timestamp = () => new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'});
  const date = item => String(item.created||'').match(/^\d{4}[-./]\d{2}[-./]\d{2}/)?.[0].replace(/[-./]/g,'')
    || String(item.id||'').match(/^ZD(\d{8})/)?.[1] || timestamp().slice(0,10).replace(/-/g,'');
  const customer = item => item.customerNo||item.customerName||item.student||'';
  const nameKey = item => JSON.stringify([date(item),customer(item)]);
  const fields = [
    {field:'schemeNo',group:date,min:0,max:9999,read:(item,key)=>typeof item.schemeNo==='string'&&/^\d{12}$/.test(item.schemeNo)&&item.schemeNo.startsWith(key)?Number(item.schemeNo.slice(-4)):null,
      format:(value,key)=>key+String(value).padStart(4,'0')},
    {field:'nameSequence',group:nameKey,min:1,max:999,read:item=>Number.isInteger(item.nameSequence)&&item.nameSequence>=1&&item.nameSequence<=999?item.nameSequence:null,
      format:value=>value}
  ];

  function normalize(items) {
    let changed=false;
    const ordered=[...items].sort((a,b)=>String(a.created||'').localeCompare(String(b.created||''))
      ||String(a.id||a.name||'').localeCompare(String(b.id||b.name||'')));
    for(const {field,group,min,max,read,format} of fields){
      const groups=new Map(), missing=[];
      for(const item of ordered){
        const key=group(item);
        if(!groups.has(key))groups.set(key,{used:new Set(),next:min});
        const state=groups.get(key);
        const value=read(item,key);
        if(value===null||state.used.has(value)){missing.push(item);continue;}
        state.used.add(value);
        state.next=Math.max(state.next,value+1);
      }
      for(const item of missing){
        const key=group(item),state=groups.get(key);
        const value=state.next<=max?format(state.next++,key):undefined;
        if(item[field]!==value){item[field]=value;changed=true;}
      }
    }
    return changed;
  }

  function allocate(items,item){
    for(const {field,group,min,max,read,format} of fields){
      const key=group(item);
      const next=items.reduce((value,entry)=>group(entry)===key?Math.max(value,(read(entry,key)??(min-1))+1):value,min);
      if(next>max)return false;
      item[field]=format(next,key);
    }
    return true;
  }

  function name(item,label){
    const day=date(item);
    return [item.customerName||item.student||item.customerNo||'未填写客户姓名',label,day.slice(0,4),day.slice(4,6),day.slice(6,8),
      String(item.nameSequence||1).padStart(3,'0')].join('-');
  }

  function approvalResult(records){
    if(!records.length)return '--';
    if(records.some(record=>record.result==='驳回'))return '审批驳回';
    if(records.some(record=>record.result!=='通过'))return '审批中';
    return '审批通过';
  }
  return {statuses,progressOptions,approvalOptions,listProgress,customerInfo,courseSummary,timestamp,normalize,allocate,name,approvalResult};
})();
