(() => {
  const salesRemarks = new Map([
    ['01077801261106-0001','虚拟订单，距自动关闭还有 3d 25m 33s'],
    ['01077801261114-0075','虚拟订单，超时未付款，已自动关闭'],
    ['01077801261028-0004','虚拟订单，剩余付款时间 3d 25m 33s'],
    ['01077837261019-0001','虚拟订单，付款已超时 3d 25m 33s']
  ]);
  const markedClassNumbers = new Set([
    '01077801261106-0001',
    '01077801261028-0004',
    '01077837261019-0001',
    '01077801261114-0074',
    '070119201261114-0004',
    '01077801261114-0072'
  ]);
  const remark = '虚拟订单，将于3d25m30s后关闭';
  const closedClassNumbers = new Set(['01077801261114-0075']);
  window.smartClassRemark = (record,{sales=false}={}) => {
    if(sales&&salesRemarks.has(record?.number))return salesRemarks.get(record.number);
    const type = String(record?.classType || record?.type || '').toLowerCase();
    if (/^1v1(?:试听)?$/.test(type) && record?.status === '已关闭' && closedClassNumbers.has(String(record?.number || ''))) return '超时未付款，系统自动关闭';
    return /^1v1(?:试听)?$/.test(type) && markedClassNumbers.has(String(record?.number || '')) ? remark : '--';
  };
})();
