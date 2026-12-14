(() => {
  'use strict';
  const seeds = [
    ['01077801261114-0074','宇-英联邦学科-ALEVEL-高数-1v1','待排课','2026-11-14','1v1','张浩宇(S100994384)','英联邦学科','ALEVEL','--'],
    ['01077801261114-0075','虚拟订单超时关闭-英联邦学科-ALEVEL-数学-1v1','已关闭','2026-11-14','1v1','示例学员(S100994385)','英联邦学科','ALEVEL','--',0],
    ['02110501261114-0004','溪-橡沐学科-AP-微观经济-1v1','新班','2026-11-21','1v1','蒋亦涵(S100968303)','橡沐学科','AP','李坤言(VA000812)'],
    ['070119201261114-0004','全日制学科-全日制学科-数学-1v1','待排课','2027-02-22','1v1','彭梓璐(S101232865)','全日制学科','全日制学科','--'],
    ['01077801261114-0073','en-英联邦学科-ALEVEL-化学&数学-1v1','待排课','2026-11-14','1v1','冯嘉成Kayden(S100197020)','英联邦学科','ALEVEL','--'],
    ['06055101261114-0010','剑-模拟面试非牛剑-IC生物医学工程-1v1','待排课','2026-11-14','1v1','张子越(S103412208)','高端牛剑','模拟面试非牛剑','--'],
    ['02128301261114-0002','语培-托福-口语&阅读&听力&写作-1v1','待排课','2026-11-14','1v1','高家锐(S101052250)','橡沐语培','托福','--'],
    ['01077801261114-0072','俞-英联邦学科-ALEVEL-经济-1v1','待排课','2026-11-14','1v1','张哲瑜(S102394731)','英联邦学科','ALEVEL','--'],
    ['02110501261114-0003','橡沐学科-AP-微观经济&微积分ab&心理-1v1','待排课','2026-11-14','1v1','Kristine李奕江(S103521282)','橡沐学科','AP','--'],
    ['02111415261114-0001','橡沐学科-IBHL-英文A-1v1试听','新班','2026-11-14','1v1试听','史思祺(S100456021)','橡沐学科','IBHL','陈美玲(VA000262)'],
    ['01077801261114-0071','Jason-英联邦学科-ALEVEL-高数-1v1','新班','2027-01-03','1v1','张恒梓雯Jason(S101113148)','英联邦学科','ALEVEL','杨舒晴(VA000591)']
  ];
  const seedRows = seeds.map(([number,name,status,start,classType,student,system,item,teacher,studentCount=1]) => ({number,name,status,start,classType,student,system,item,teacher,studentCount}));
  const homeroomKey = 'teacher-scheduling-v32-class-homerooms';
  const readJson = (key,fallback) => {try {const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback;} catch {return fallback;}};
  const readClasses = () => {
    const orders=readJson('teacher-scheduling-v3-full-flow-orders',[]);
    const saved=readJson('teacher-scheduling-v3-self-classes',[]);
    const teachers=readJson(homeroomKey,{});
    const created=(Array.isArray(saved)?saved:[]).map(row=>{
      const order=(Array.isArray(orders)?orders:[]).find(item=>item.classNumber===row.number||item.className===row.name);
      const submission=order?.submission||row.submission||{};
      const draft=submission.selfClass||{};
      const courses=submission.courses||[];
      const completion=order?.scheduleCompletion;
      const roster=draft.students||[];
      const total=Number(row.hours);
      const scheduled=completion?.lessons?.reduce((hours,lesson)=>hours+(Number(lesson.hours??lesson.durationHours)||0),0);
      return {
        number:row.number,name:row.name,status:row.status,classType:row.classType||row.type,
        start:completion?.start||submission.start||draft.start||'--',end:completion?.end||submission.end||draft.end,
        student:roster.map(student=>student?.name||student).join('、')||'--',
        system:draft.system||'--',item:draft.item||'--',teacher:row.teacher||'--',studentCount:row.students||0,
        courses,courseTeachers:[
          ...(completion?.lessons||[]).map(lesson=>lesson.teacher?.name||lesson.teacher),
          ...courses.map(course=>course.currentTeacher||course.teacher),
          row.teacher
        ].filter(name=>name&&!['--','无'].includes(name)),
        homeroom:row.homeroom||order?.classOwner||order?.classTeacher,
        dedicatedTeacher:submission.studentInfo?.homeroom||roster[0]?.homeroom,
        scheduledHours:scheduled??(row.status==='待排课'?0:undefined),
        remainingHours:Number.isFinite(total)?Math.max(0,total-(scheduled||0)):undefined
      };
    });
    const savedNumbers=new Set(created.map(row=>row.number));
    return [...created,...seedRows.filter(row=>!savedNumbers.has(row.number))].map(row=>({...row,teacher:teachers[row.number]||row.teacher||'--'}));
  };
  window.prototypeClassDirectory={read:readClasses,readJson,homeroomKey};
})();
