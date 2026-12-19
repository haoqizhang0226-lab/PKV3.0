window.renewalQueueData=(()=>{
  const storageKey='homeroom-renewal-plans-v1';
  const plans=window.planIdentifiers;
  function read(){
    try{
      const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
      return Array.isArray(data)?data:[];
    }catch{return [];}
  }
  function renewalCourseSummary(row){
    const packages=row.previewOrder?.submission?.packages;
    if(packages?.length)return plans.courseSummary(packages.map(group=>({
      name:group.name&&group.name!==group.item?group.name:[group.division,group.system,group.item,'1V1'].filter(Boolean).join('-'),
      courses:group.courses.map(course=>course.course||course.courseName||
        [course.item,course.subject||course.name,course.board,course.grade,course.mode].filter(value=>value&&value!=='--'&&value!=='/').join('-'))
    })));
    const names=String(row.package||'').split('、').filter(Boolean);
    const grouped=new Map();
    for(const course of String(row.course||'').split('、').filter(Boolean)){
      const item=course.split('-')[0];
      const name=names.find(pack=>pack.split('-').includes(item))||names[0]||'课程包';
      if(!grouped.has(name))grouped.set(name,[]);
      grouped.get(name).push(course);
    }
    return plans.courseSummary([...grouped].map(([name,courses])=>({name,courses})));
  }
  function transferredStatus(row){
    if(row.closedAt||['教务已关闭','教务已驳回','已驳回','已撤回','已关闭'].includes(row.status))return '教务已驳回';
    if(row.confirmedPreplanId||row.formalGeneratedAt||row.linkedOrderIds?.length||
      ['教务已完结','已完结','已完成'].includes(row.status))return '教务已完结';
    if(row.status==='教务待分配')return '教务待分配';
    const assigned=[row.handlerName,row.handler].some(value=>value&&!['--','—','教务'].includes(value));
    return row.assignedAt||assigned||['待确认','教务处理中'].includes(row.status)
      ?'教务处理中':'教务待分配';
  }

  function queueItems(){
    const rows=read();
    plans.normalize(rows);
    return rows.filter(row=>row.transferredAt).map(row=>({
      ...row,id:String(row.id||row.name),name:plans.name(row,'续排方案'),isRenewal:true,transferredToEducator:true,consultType:'1V1',
      customerName:row.student,initiatorRole:'学管师',initiator:row.creator,
      handlerName:row.handlerName||row.handler,completedAt:row.completedAt||row.formalGeneratedAt,
      status:transferredStatus(row)
    }));
  }
  function assign(ids,staff,stamp,assignedBy){
    const rows=read();
    plans.normalize(rows);
    const targets=rows.filter(row=>ids.includes(String(row.id||row.name))&&row.transferredAt&&
      !row.assignedAt&&transferredStatus(row)==='教务待分配');
    if(!targets.length)return 0;
    for(const row of targets){
      Object.assign(row,{handler:staff.name,handlerName:staff.name,handlerNo:staff.no,
        assignedAt:stamp,assignedBy,status:'教务处理中'});
    }
    try{localStorage.setItem(storageKey,JSON.stringify(rows));return targets.length;}
    catch{return 0;}
  }
  function approval(row){
    let records;
    try{records=JSON.parse(localStorage.getItem('smart-scheduling-teacher-approvals-v1')||'[]');}
    catch{return '--';}
    if(!Array.isArray(records))return '--';
    const selection=row.previewOrder?.renewalProgress||row.previewOrder?.renewalPreview||row.renewalGeneratedPreview;
    return plans.approvalResult(records.filter(record=>{
      try{
        const [source,id]=JSON.parse(record.orderKey);
        if(source!=='homeroom-renewal'||String(id)!==String(row.id))return false;
        const teacher=selection?.direct?.[record.courseId]||selection?.selected?.[record.courseId];
        return !teacher||teacher===record.teacher;
      }catch{return false;}
    }));
  }
  return {storageKey,queueItems,assign,transferredStatus,approval,courseSummary:renewalCourseSummary};
})();
