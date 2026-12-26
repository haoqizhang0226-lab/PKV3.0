(() => {
  const storageKey = 'teacher-scheduling-v32-educator-assignments';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; }
    catch { return {}; }
  };
  const packages = order => {
    const submission = order.submission;
    const valid = (submission?.packages || []).filter(pack => pack?.courses?.length);
    if (valid.length) return valid;
    // Older submissions may store the selected package against each course.
    const courses = submission?.courses || [];
    if (!courses.length || courses.some(course => !course.package)) return [];
    const grouped = new Map();
    for (const course of courses) {
      const name = course.package;
      if (!grouped.has(name)) grouped.set(name,{name,system:course.system,item:course.item,courses:[]});
      if(course.packageLevel&&!grouped.get(name).packageLevel)grouped.get(name).packageLevel=course.packageLevel;
      grouped.get(name).courses.push(course);
    }
    return [...grouped.values()];
  };
  const combined = order => order.packageIndex == null && packages(order).length > 1;
  const isChild = order => order.packageIndex != null
    && (order.combinedPackageCount == null ? Boolean(order.combinedOrderName) : order.combinedPackageCount > 1);
  const className = (submission, pack) => {
    if (pack.className || submission.className) return pack.className || submission.className;
    const first = pack.courses[0] || {};
    const subjects = [...new Set(pack.courses.map(course => course.subject || course.name).filter(Boolean))];
    return [submission.student || submission.studentInfo?.name, pack.system || first.system,
      pack.item || first.item, subjects.join('&'), (first.classType || '1v1').toUpperCase()].filter(Boolean).join('-');
  };
  const withOrderSuffix = (name, suffix) => name && name.replace(/-(?:新增|变更)$/u,'') + '-' + suffix;
  const newOrderName = name => withOrderSuffix(name,'新增');
  const changeOrderName = name => withOrderSuffix(name,'变更');
  const packageName = (submission, pack) => newOrderName(className(submission, pack));
  const packageLevel = pack => {
    const explicit = [pack?.packageLevel, pack?.level, pack?.tier].find(value => ['普通','金牌','明星'].includes(value));
    return explicit || String(pack?.name || '').match(/(?:金牌|明星)/)?.[0] || '';
  };
  const isNew = order => order.attribute === '新增排课单';
  const combinedName = submission => {
    const names = packages({submission}).map(pack => [pack.system, pack.item].filter(Boolean).join('/') || pack.name);
    return [submission.student || submission.studentInfo?.name, names.filter(Boolean).join('&'), '1V1组合排课单'].filter(Boolean).join('-');
  };
  const combinedOrderName = order => {
    const name=combinedName(order.submission);
    return order.attribute==='变更排课单'?changeOrderName(name):name;
  };
  function schedulingHandler(order) {
    if(order.transferredToEducator)return 'educator';
    if(order.source==='advisor')return 'educator';
    if(order.source==='homeroom-change'){
      const changes=order.change?.types||[];
      return order.change?.type==='teacher'||changes.some(type=>['换老师','更换老师','变更老师'].includes(type))
        ?'educator':'self';
    }
    return order.submission?.schedulingHandler;
  }
  function linkedPlanKind(order){
    if((order?.attribute||order?.property)!=='新增排课单')return '';
    if(order.type==='自组班排课单'||order.submission?.selfClass||order.source==='advisor')return 'consult';
    const homeroom=order.source==='homeroom'||order.renewalId||['self','educator'].includes(order.submission?.schedulingHandler)||
      ['班主任','学管','学管师'].includes(order.applicantRole||order.initiatorRole);
    return homeroom?'renewal':'consult';
  }
  function initialRouting(order) {
    return schedulingHandler(order)==='educator'
      ? {status:'待分配',handler:'--'}
      : {status:'处理中',handler:order.applicant};
  }
  const apply = (order, assignments = read()) => {
    const change = assignments[String(order.id)];
    const record = change ? {...order, ...change,...(order.attribute==='变更排课单'&&order.status==='已完成'?{status:order.status,finished:order.finished}:{})}
      : !order.combinedScheduleScope&&order.status==='处理中'&&(!order.handler||order.handler==='--'||order.handler===order.applicant)&&
        schedulingHandler(order)==='educator'&&!String(order.id).startsWith('change-demo-') ? {...order,...initialRouting(order)} : order;
    if(record.attribute==='变更排课单'){
      const name=String(record.id).startsWith('change-demo-')?record.className:record.course;
      const course=combined(record)?combinedOrderName(record):changeOrderName(name||record.className);
      return course&&course!==record.course?{...record,course}:record;
    }
    if (!isNew(record) || combined(record) || record.combinedScheduleScope || !record.course) return record;
    const [pack] = packages(record);
    const name = record.className || pack?.className || record.submission?.className || record.course.replace(/-新增$/,'');
    return {...record,className:name,course:newOrderName(name)};
  };

  function packageOrders(order, assignments) {
    const coursePackages = packages(order);
    if (order.packageIndex != null || coursePackages.length < 2) return [];
    const sourceCount=coursePackages.reduce((sum,pack)=>sum+pack.courses.length,0);
    let courseOffset=0;
    return coursePackages.map((pack, index) => {
      const indexes=pack.courses.map(()=>courseOffset++);
      const positional = order.suborders?.[index];
      const details = order.suborders?.find(item => item?.packageIndex === index)
        ?? (positional?.packageIndex == null ? positional : undefined);
      const ownsStatus = details?.status != null || pack.status != null;
      const lessons=pack.name&&order.scheduleCompletion?.lessons?.filter(lesson=>lesson.package===pack.name);
      const sources = pack.courses.map(course => ({...course, system:course.system || pack.system, item:course.item || pack.item}));
      return apply({
        ...order,
        id: `${order.id}:package:${index + 1}`,
        packageIndex:index,
        combinedOrderId:order.id,
        combinedPackageCount:coursePackages.length,
        combinedOrderName:combinedOrderName(order),
        className:pack.className || details?.className || className({...order.submission,className:''},pack),
        classNumber:details?.classNumber||details?.classNo||pack.classNumber||pack.classNo||order.classNumber||order.classNo,
        classTeacher:details?.classTeacher||details?.homeroomTeacher||pack.classTeacher||pack.homeroomTeacher||order.classTeacher,
        course:details?.course || details?.name || (isNew(order) ? packageName(order.submission,pack) : className(order.submission,pack)),
        orderNumber:details?.orderNumber || (order.orderNumber || order.orderNo ? (order.orderNumber || order.orderNo) + '-' + (index + 1) : undefined),
        strategyAnalysis:details?.strategyAnalysis ?? (window.orderAnalysisSummary?.projectStrategyAnalysis(order.strategyAnalysis,indexes,sourceCount) ?? order.strategyAnalysis),
        method:details?.method ?? order.method,
        status:details?.status ?? pack.status ?? order.status,
        handler:details?.handler ?? pack.handler ?? (ownsStatus ? '--' : order.handler),
        finished:details?.finished ?? pack.finished ?? (ownsStatus ? '--' : order.finished),
        rejectReason:details?.rejectReason ?? pack.rejectReason ?? (ownsStatus ? '' : order.rejectReason),
        scheduleCompletion:details?.scheduleCompletion??pack.scheduleCompletion??(lessons?.length?{lessons}:undefined),
        ...(order.attribute==='变更排课单'?{
          change:{...order.change,original:details?.change?.original??order.change?.original?.filter(lesson=>lesson.package===pack.name)??[]}
        }:{}),
        hours:sources.reduce((total, course) => total + (Number(course.hours) || 0), 0),
        submission:{...order.submission, courses:sources, packages:[{...pack, courses:sources}]}
      }, assignments);
    });
  }

  const firstHandler = value => String(value??'').split(/[、，,；;]+/u)
    .map(name=>name.trim()).find(name=>name&&!['--','—'].includes(name));
  function inheritCombinedHandler(order, childOrders, assignments) {
    const saved=assignments[String(order.id)]?.handler;
    const active=childOrders.filter(child=>child.status==='处理中');
    const handler=saved!=null ? firstHandler(saved) :
      active.map(child=>firstHandler(child.handler)).find(Boolean) ||
      (!childOrders.some(child=>child.status==='待分配')
        ? firstHandler(order.handler)||childOrders.map(child=>firstHandler(child.handler)).find(Boolean)
        : undefined);
    return childOrders.map(child=>({...child,handler:handler||'--'}));
  }

  function children(order, assignments = read()) {
    const attached=packageOrders(order,assignments).filter(child=>!assignments[child.id]?.detached);
    return inheritCombinedHandler(order,attached,assignments);
  }

  function detachedOrders(order, assignments = read()) {
    return packageOrders(order,assignments).filter(child=>assignments[child.id]?.detached).map(child=>{
      const {packageIndex,combinedOrderId,combinedPackageCount,combinedOrderName,suborders,...standalone}=child;
      return standalone;
    });
  }

  function canDetach(order,index,assignments=read()){
    const group=children(order,assignments);
    return group.length>1&&group.some(child=>child.status==='待分配')&&group.some(child=>
      child.packageIndex===index&&['待分配','处理中'].includes(child.status));
  }

  const terminal = new Set(['已完成','已驳回','已撤回','已取消','已关闭','已完结']);
  function summarize(order) {
    const assignments = read();
    const childOrders = children(order,assignments);
    const status = childOrders.some(child=>child.status==='待分配')?'待分配':
      childOrders.length&&childOrders.every(child=>terminal.has(child.status))?(childOrders.every(child=>child.status==='已驳回')?'已驳回':'已完成'):'处理中';
    const finished=terminal.has(status)
      ?childOrders.map(child=>child.finished).filter(date=>date&&date!=='--').sort().at(-1)||order.finished
      :order.finished;
    const methods=[...new Set(childOrders.map(child=>child.method).filter(method=>method&&method!=='--'))];
    return {...order,course:combinedOrderName(order),childOrders,status,finished,method:methods.length===1?methods[0]:order.method,
      handler:childOrders[0]?.handler||'--'};
  }

  function pending(order, assignments = read()) {
    return (combined(order) ? children(order, assignments) : [apply(order, assignments)])
      .filter(child => child.status === '待分配');
  }

  const educators=[
    {name:'李春玲',no:'VA000811'},{name:'刘敏',no:'VA000821'},{name:'周晓雯',no:'VA000822'}
  ];
  const educatorLabel=staff=>staff.name+'（'+staff.no+'）';
  const findEducator=value=>educators.find(staff=>[staff.name,staff.no,educatorLabel(staff)].includes(value.trim()));
  const educatorOptions=educators.map(staff=>'<option value="'+educatorLabel(staff)+'"></option>').join('');

  function assign(orders, packageIndex = null, handler='李春玲') {
    const assignments = read();
    const name=handler.trim();
    if(!name||firstHandler(name)!==name)return 0;
    let count=0;
    for(const order of orders){
      if(order.packageIndex!=null||packageIndex!=null&&!canDetach(order,packageIndex,assignments))continue;
      const targets=packageIndex!=null?children(order,assignments).filter(child=>child.packageIndex===packageIndex)
        :combined(order)&&pending(order,assignments).length?children(order,assignments).filter(child=>!terminal.has(child.status))
        :pending(order,assignments);
      for(const child of targets){
        assignments[child.id]={...assignments[child.id],handler:name,status:'处理中',...(packageIndex!=null?{detached:true}:{})};
        count++;
      }
      if(targets.length&&combined(order)&&packageIndex==null)
        assignments[order.id]={...assignments[order.id],handler:name};
    }
    if(count)localStorage.setItem(storageKey,JSON.stringify(assignments));
    return count;
  }

  function reject(order,reason,packageIndex=null){
    const assignments=read();
    const current=combined(order)?summarize(order):apply(order,assignments);
    if(!['待分配','处理中'].includes(current.status)||!reason.trim()||
      packageIndex!=null&&!canDetach(order,packageIndex,assignments))return 0;
    const targets=combined(order)?current.childOrders.filter(child=>!terminal.has(child.status)&&
      (packageIndex==null||child.packageIndex===packageIndex)):[current];
    const finished=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai',hour12:false});
    for(const child of targets){
      const id=String(child.id);
      assignments[id]={...assignments[id],status:'已驳回',finished,rejectReason:reason.trim(),
        ...(packageIndex!=null?{detached:true}:{})};
    }
    if(targets.length)localStorage.setItem(storageKey,JSON.stringify(assignments));
    return targets.length;
  }

  function transferToEducator(order,{reasons,remark}){
    if(!Array.isArray(reasons)||!reasons.length)return false;
    const assignments=read();
    const targets=(combined(order)?children(order,assignments):[apply(order,assignments)])
      .filter(child=>schedulingHandler(child)==='self'&&child.status==='处理中');
    if(!targets.length)return false;
    const transferredAt=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai',hour12:false});
    for(const child of targets){
      assignments[child.id]={...assignments[child.id],status:'待分配',handler:'--',
        transferredToEducator:true,transferredAt,transferReasons:reasons,transferRemark:remark};
    }
    if(combined(order))assignments[String(order.id)]={...assignments[String(order.id)],handler:'--'};
    try{localStorage.setItem(storageKey,JSON.stringify(assignments));return true;}
    catch{return false;}
  }

  function finishScheduling(targets,{finished,method}){
    if(!targets.length)return false;
    const assignments=read();
    for(const {id,lessons} of targets){
      if(assignments[id]?.status==='已完成')continue;
      assignments[id]={...assignments[id],status:'已完成',finished,method,scheduleCompletion:{lessons}};
    }
    try{localStorage.setItem(storageKey,JSON.stringify(assignments));return true;}
    catch{return false;}
  }

  const renewalLinkStore='homeroom-order-renewal-links-v1';
  const renewalRowId=row=>String(row.id??row.name);
  function readRenewalLinks(){
    try{
      const entries=JSON.parse(localStorage.getItem(renewalLinkStore)||'[]');
      return new Map(entries.map(([orderId,ids])=>[String(orderId),(Array.isArray(ids)?ids:[ids]).map(String)]));
    }catch{return new Map();}
  }
  function linkRenewalOrders(orderIds,renewalIds){
    if(!orderIds.length||!renewalIds.length)return false;
    const links=readRenewalLinks();
    for(const id of orderIds.map(String)){
      links.set(id,[...new Set([...(links.get(id)||[]),...renewalIds.map(String)])]);
    }
    try{localStorage.setItem(renewalLinkStore,JSON.stringify([...links]));return true;}
    catch{return false;}
  }

  window.packageOrderAssignment = {renewalLinkStore,renewalRowId,readRenewalLinks,linkRenewalOrders,transferToEducator,finishScheduling,apply, packages, combined, isChild, className, newOrderName, changeOrderName, packageName, packageLevel, combinedName, combinedOrderName, children, detachedOrders, canDetach, summarize, pending, assign,reject,findEducator,educatorOptions,schedulingHandler,initialRouting,linkedPlanKind};
})();
