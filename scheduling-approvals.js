(() => {
  const formalApprovalSources = ['教务正式排课','学管正式排课'];
  const approvalSources = ['顾问售前咨单','教务正式排课','教务售前咨单','学管老生续排','学管正式排课'];
  const approvalTypeLabels = {
    排课状态:'排课状态审批',科目状态:'科目排课审批',试听:'试听审批',诊断:'诊断审批',
    单日排课超8小时:'单日排课超8小时审批',今明两天紧急课:'紧急课审批',
    当前跑校区超1次:'当日跑校区超1次审批'
  };
  const approvalSourceLabels = {排课单:'教务正式排课',顾问咨单:'顾问售前咨单',学管咨单:'学管老生续排'};
  const approvals = [
    { id: '01', student: '刘大礼', source: '排课单', type: '排课状态', types: ['排课状态','科目状态'], classType: '1V1', subject: 'ALEVEL-化学-CAIE-AS-线下', scheduleType: '此科目新排', applicant: '李春玲', appliedAt: '2026-11-16 10:24', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '02', student: '陈同学', source: '学管正式排课', type: '科目状态', classType: '自组班', subject: 'ALEVEL-物理-AQA-AS-线下', scheduleType: '此科目续排', applicant: '王若华', appliedAt: '2026-11-16 09:12', status: '已审批', result: '通过', reviewer: '陈主任', reviewedAt: '2026-11-16 09:40' },
    { id: '03', student: '张同学', source: '顾问咨单', type: '试听', classType: '1V1', subject: 'ALEVEL-英语-CAIE-AS-线上', scheduleType: '此科目新排', applicant: '李春玲', appliedAt: '2026-11-15 16:38', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '04', student: '王同学', source: '学管咨单', type: '诊断', classType: '1V1', subject: 'ALEVEL-数学-EDX-AS-线下', scheduleType: '此科目新排', applicant: '王小花', appliedAt: '2026-11-15 14:05', status: '已审批', result: '驳回', reviewer: '陈主任', reviewedAt: '2026-11-15 14:30', rejectReason:'老师的预排课节与已有日程重叠，请调整时段后重新提交。' },
    { id: '05', student: '刘同学', source: '排课单', type: '单日排课超8小时', classType: '1V1', subject: 'ALEVEL-计算机-AQA-AS-线上', scheduleType: '此科目续排', applicant: '刘敏', appliedAt: '2026-11-14 11:26', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '06', student: '周同学', source: '排课单', type: '当前跑校区超1次', types: ['单日排课超8小时','当前跑校区超1次'], classType: '自组班', subject: 'ALEVEL-英语-CAIE-AS-线下', scheduleType: '此科目新排', applicant: '周晨', appliedAt: '2026-11-14 09:41', status: '已审批', result: '通过', reviewer: '李春玲', reviewedAt: '2026-11-14 10:15' },
    { id: '07', student: '张同学', source: '顾问售前咨单', type: '今明两天紧急课', classType: '1V1', subject: 'ALEVEL-数学-CAIE-AS-线下', scheduleType: '此科目新排', applicant: '李春玲', appliedAt: '2026-11-29 09:00', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '08', student: '王同学', source: '学管老生续排', type: '今明两天紧急课', classType: '1V1', subject: 'ALEVEL-物理-AQA-AS-线上', scheduleType: '此科目续排', applicant: '王小花', appliedAt: '2026-11-29 08:50', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '09', student: '陈同学', source: '教务售前咨单', type: '科目状态', classType: '1V1', subject: 'ALEVEL-商务-OCR-AS-线上', scheduleType: '此科目新排', applicant: '王若华', appliedAt: '2026-11-28 15:10', status: '已审批', result: '通过', reviewer: '李春玲', reviewedAt: '2026-11-28 16:00' },
    { id: '10', student: '刘同学', source: '教务正式排课', type: '今明两天紧急课', classType: '1V1', subject: 'ALEVEL-会计-EDX-AS-线下', scheduleType: '此科目新排', applicant: '王若华', appliedAt: '2026-11-29 09:10', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '11', student: '张同学', source: '学管正式排课', type: '试听', classType: '1V1', subject: 'ALEVEL-数学-CAIE-AS-线上', scheduleType: '此科目新排', applicant: '王小花', appliedAt: '2026-11-29 09:20', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' },
    { id: '12', student: '王同学', source: '教务正式排课', type: '诊断', classType: '1V1', subject: 'ALEVEL-物理-AQA-AS-线下', scheduleType: '此科目续排', applicant: '王若华', appliedAt: '2026-11-29 09:30', status: '待审批', result: '—', reviewer: '—', reviewedAt: '—' }
  ];
  const approvalSchedules = {
    '01': { teacher: '张博雅（VA000914）', schedulingStatus: '待审批-新生&老生（审批时间：2026-12-01 - 2027-01-01）', subjectApprovalStatus: '新老师均需审批', sessions: [
      ['2026-11-17', '08:20–10:20', '刘大礼-1V1', '舜元校区', '2'],
      ['2026-11-19', '10:30–12:30', '刘大礼-1V1', '舜元校区', '2'],
      ['2026-11-21', '13:30–15:30', '刘大礼-1V1', '舜元校区', '2']
    ] },
    '02': { teacher: '王若华（VA000465）', subjectApprovalStatus: '新老师均需审批', sessions: [
      ['2026-11-18', '08:20–10:20', '物理自组班-01', '舜元校区', '2'],
      ['2026-11-20', '13:30–15:30', '物理自组班-01', '舜元校区', '2']
    ] },
    '04': { teacher: '崔昕瑜（VA001736）', sessions: [
      ['2026-11-18','08:20–10:20','数学诊断-1V1','舜元校区','2'],
      ['2026-11-19','10:30–12:30','数学诊断-1V1','舜元校区','2',true]
    ] },
    '05': { teacher: '刘敏（VA000583）', sessions: [
      ['2026-11-18', '08:20–10:20', '计算机-1V1', '线上教室', '2'],
      ['2026-11-18', '10:30–12:30', '计算机-1V1', '线上教室', '2'],
      ['2026-11-18', '13:30–15:30', '计算机-1V1', '线上教室', '2'],
      ['2026-11-18', '16:00–18:00', '计算机-1V1', '线上教室', '2'],
      ['2026-11-18', '18:30–20:30', '计算机-1V1', '线上教室', '2']
    ] },
    '06': { teacher: '周晨（VA000770）', sessions: [
      ['2026-11-17', '08:20–10:20', '英语自组班-02', '雅仕校区', '2'],
      ['2026-11-17', '13:30–17:30', '英语自组班-02', '鸿寿校区', '4'],
      ['2026-11-17', '18:30–21:30', '英语自组班-02', '雅仕校区', '3']
    ] },
    '09': { teacher: '张博雅（VA000914）', subjectApprovalStatus: '新老师均需审批', sessions: [['2026-11-30','18:30–20:30','商务-1V1','—','2']] },
    '10': { teacher: '王若华（VA000465）', sessions: [['2026-11-30','10:30–12:30','会计-1V1','雅仕校区','2']] },
    '11': { teacher: '张博雅（VA000914）', sessions: [['2026-12-01','18:30–20:30','数学试听-1V1','—','2']] },
    '12': { teacher: '刘敏（VA000583）', sessions: [['2026-12-01','16:00–18:00','物理诊断-1V1','舜元校区','2']] }
  };
  const sourceLabel=record=>{
    if(record.source==='排课单'&&/^\["homeroom(?:-change)?",/.test(record.orderKey||''))return '学管正式排课';
    return approvalSourceLabels[record.source]||record.source;
  };
  const legacyApprovalTypes={
    科目排课状态审批:'科目状态',试听课审批:'试听',诊断课审批:'诊断',
    今明两天紧急课审批:'今明两天紧急课',紧急课:'今明两天紧急课',
    单日跑校区超1次审批:'当前跑校区超1次',当日跑校区超1次:'当前跑校区超1次'
  };
  const typeLabel=record=>approvalTypeLabels[legacyApprovalTypes[record.type]||record.type]||record.type;
  const typeLabels=record=>[...new Set([...(record.types||[]),record.type]
    .filter(type=>type&&type!=='排课'&&type!=='排课审批').map(type=>typeLabel({type})))];
  const pickerApprovalStore='smart-scheduling-teacher-approvals-v1';
  const demoDecisionStore='smart-scheduling-demo-approval-decisions';
  function readStorage(key,fallback){
    try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}
  }
  function pickerApprovalRecords(){
    const records=readStorage(pickerApprovalStore,[]);
    return Array.isArray(records)?records:[];
  }
  const records=()=>{
    const decisions=readStorage(demoDecisionStore,{});
    return [...pickerApprovalRecords(),...approvals.map(record=>({...record,...decisions[record.id]}))]
      .filter(record=>typeLabels(record).length);
  };
  function studentName(record){
    if(record.student)return record.student;
    try{return JSON.parse(record.orderKey)[3]||'—';}catch{return '—';}
  }
  function personLabel(name,number){
    const match=String(name||'').match(/^(.+?)\s*[(（]([^()（）]+)[)）]\s*$/);
    if(match)return match[1].trim()+'（'+match[2].trim()+'）';
    return name&&number?name+'（'+number+'）':name||'—';
  }
  function teacherLabel(record){
    const teacher=record.teacher||record.detail?.teacher||approvalSchedules[record.id]?.teacher||(!record.orderKey?'夏红微（VA002413）':'');
    return personLabel(teacher,record.teacherNo||record.teacherNumber||record.detail?.teacherNo);
  }
  function studentLabel(record){
    const number=record.studentNo||record.studentNumber||record.customerNo||record.detail?.studentNo||
      (approvals.some(item=>item.id===record.id)&&!record.orderKey?'VA1000'+record.id.padStart(4,'0'):'');
    return personLabel(studentName(record),number);
  }
  function firstDate(record){
    return record.detail?.firstDate||record.detail?.sessions?.[0]?.date||
      (record.orderKey?'':approvalSchedules[record.id]?.sessions[0]?.[0]||(record.type==='今明两天紧急课'?'2026-11-30':'2026-11-18'));
  }
  function decide(id,result,reason=''){
    if(!['通过','驳回'].includes(result)||result==='驳回'&&!reason.trim())return false;
    const current=records().find(record=>String(record.id)===String(id));
    if(!current||current.status!=='待审批')return false;
    const changes={status:'已审批',result,reviewer:'李春玲',
      reviewedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai',hour12:false}).slice(0,16),
      rejectReason:result==='驳回'?reason.trim():''};
    try{
      if(current.orderKey){
        const saved=pickerApprovalRecords();
        const index=saved.findIndex(record=>String(record.id)===String(id));
        if(index<0||saved[index].status!=='待审批')return false;
        saved[index]={...saved[index],...changes};
        localStorage.setItem(pickerApprovalStore,JSON.stringify(saved));
      }else{
        const saved=readStorage(demoDecisionStore,{});
        saved[current.id]=changes;
        localStorage.setItem(demoDecisionStore,JSON.stringify(saved));
      }
      return true;
    }catch{return false;}
  }
  function refreshPickerDemoApprovals(records){
    const pending=records.filter(record=>record.status==='待审批').reverse()
      .sort((first,second)=>String(first.appliedAt||'').localeCompare(String(second.appliedAt||'')));
    const submissions=new Map();
    for(const record of pending){
      const key=JSON.stringify([record.courseId,record.teacher]);
      if(!submissions.has(key))submissions.set(key,[]);
      submissions.get(key).push(record);
    }
    // The prototype demonstrates one submission passing and the second being rejected.
    [...submissions.values()].forEach((submission,index)=>{
      const result=index===1?'驳回':'通过';
      const reason=index===1?'该老师目前课量较满，请更换授课老师或补充说明后重新申请。':'';
      for(const record of submission)decide(record.id,result,reason);
    });
  }
  const watches=key=>key===pickerApprovalStore||key===demoDecisionStore||key===null;
  window.schedulingApprovals={formalApprovalSources,approvalSources,approvalTypeLabels,approvalSchedules,
    pickerApprovalStore,pickerApprovalRecords,records,sourceLabel,typeLabel,typeLabels,studentName,teacherLabel,studentLabel,firstDate,decide,refreshPickerDemoApprovals,watches};
})();
