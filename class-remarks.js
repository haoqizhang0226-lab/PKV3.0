(() => {
  const paymentDeadline = '虚拟订单，付款截止时间2026-12-21 18:30，超时未付款，系统自动关闭班级';
  const closedClass = '虚拟订单，超时未付款，系统已自动关闭班级';
  const remarks = new Map([
    ['01077801261106-0001',paymentDeadline],
    ['01077801261114-0075',closedClass],
    ['01077801261028-0004','虚拟订单，付款截至时间2026-12-22 15:00'],
    ['01077837261019-0001','虚拟订单，已超时3天2h未付款']
  ]);
  const markedClassNumbers = new Set([
    '01077801261114-0074',
    '070119201261114-0004',
    '01077801261114-0072'
  ]);
  window.smartClassRemark = record => {
    const number = String(record?.number || '');
    if(remarks.has(number))return remarks.get(number);
    const type = String(record?.classType || record?.type || '').toLowerCase();
    return /^1v1(?:试听)?$/.test(type) && markedClassNumbers.has(number) ? paymentDeadline : '--';
  };
})();
