(() => {
  const storageKey = 'teacher-scheduling-v32-educator-assignments';
  const read = () => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; }
    catch { return {}; }
  };
  const packages = order => (order.submission?.packages || []).filter(pack => pack.courses?.length);
  const combined = order => order.packageIndex == null && packages(order).length > 1;
  const isChild = order => order.packageIndex != null
    && (order.combinedPackageCount == null ? Boolean(order.combinedOrderName) : order.combinedPackageCount > 1);
  const combinedName = submission => {
    const names = packages({submission}).map(pack => [pack.system, pack.item].filter(Boolean).join('/') || pack.name);
    return [submission.student || submission.studentInfo?.name, names.filter(Boolean).join('&'), '1V1组合排课单'].filter(Boolean).join('-');
  };
  const apply = (order, assignments = read()) => {
    const change = assignments[String(order.id)];
    return change ? {...order, ...change} : order;
  };

  function children(order, assignments = read()) {
    const coursePackages = packages(order);
    if (order.packageIndex != null || coursePackages.length < 2) return [];
    return coursePackages.map((pack, index) => {
      const positional = order.suborders?.[index];
      const details = order.suborders?.find(item => item?.packageIndex === index)
        ?? (positional?.packageIndex == null ? positional : undefined);
      const ownsStatus = details?.status != null || pack.status != null;
      const sources = pack.courses.map(course => ({...course, system:course.system || pack.system, item:course.item || pack.item}));
      const name = [order.submission.student, pack.system, pack.item, sources.map(course => course.name).join('&')].filter(Boolean).join('-');
      return apply({
        ...order,
        id: `${order.id}:package:${index + 1}`,
        packageIndex:index,
        combinedPackageCount:coursePackages.length,
        combinedOrderName:combinedName(order.submission),
        course:details?.course || details?.name || `${name}-1V1`,
        status:details?.status ?? pack.status ?? order.status,
        handler:details?.handler ?? pack.handler ?? (ownsStatus ? '--' : order.handler),
        finished:details?.finished ?? pack.finished ?? (ownsStatus ? '--' : order.finished),
        rejectReason:details?.rejectReason ?? pack.rejectReason ?? (ownsStatus ? '' : order.rejectReason),
        scheduleCompletion:details?.scheduleCompletion ?? pack.scheduleCompletion,
        hours:sources.reduce((total, course) => total + (Number(course.hours) || 0), 0),
        submission:{...order.submission, courses:sources, packages:[{...pack, courses:sources}]}
      }, assignments);
    });
  }

  function pending(order, assignments = read()) {
    return (combined(order) ? children(order, assignments) : [apply(order, assignments)])
      .filter(child => child.status === '待分配');
  }

  function assign(orders, packageIndex = null) {
    const assignments = read();
    const targets = orders.flatMap(order => pending(order, assignments))
      .filter(child => packageIndex == null || child.packageIndex === packageIndex);
    for (const child of targets) assignments[String(child.id)] = {handler:'李春玲', status:'处理中'};
    if (targets.length) localStorage.setItem(storageKey, JSON.stringify(assignments));
    return targets.length;
  }

  window.packageOrderAssignment = {apply, packages, combined, isChild, combinedName, children, pending, assign};
})();
