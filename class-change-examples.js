(() => {
  const statuses=['待分配','处理中','已完成'];
  window.classChangeExamples=[false,true].flatMap(grouped=>statuses.map((status,index)=>{
    const classType=grouped?'1v3':'1v1';
    const serial=(grouped?4:1)+index;
    const student=`变更演示学员0${serial}`;
    const subject=grouped?'心理':'数学';
    const className=`${student}-英联邦学科-ALEVEL-${subject}-${classType}`;
    const courseName=`ALEVEL-${subject}-AQA-线下`;
    const course={name:subject,subject,item:'ALEVEL',system:'英联邦学科',board:'AQA',grade:'AS',mode:'线下',
      campus:'舜元中心',hours:2,currentTeacher:'李春玲',classType};
    const original={date:'2026-12-08',time:'16:00-18:00',course:courseName,mode:'线下',teacher:'李春玲',
      teacherLevel:'明星',hours:2,campus:'舜元中心'};
    const requirement='原课节需要调整，请优先安排在学生有空的时段。';
    const studentInfo={name:student,level:'黑金',advisor:'李春玲',homeroom:'李春玲',joinedAt:'2026-12-06 10:00:00'};
    const completed=status==='已完成';
    const analysisStatus=['NOT_STARTED','BUSINESS_FAILED','SUCCESS'][index];
    return {
      id:`change-demo-${grouped?'group':'1v1'}-${index+1}`,
      orderNumber:`PK20261206DEMO0${serial}`,course:`${className}-变更`,
      source:grouped?'homeroom-change':'advisor',type:grouped?'自组班排课单':'1V1排课单',
      attribute:'变更排课单',status,applicant:'李春玲',handler:index===0?'--':'李春玲',
      created:`2026-12-06 13:0${serial}:00`,finished:completed?'2026-12-06 15:30:00':'--',
      start:original.date,className,classNumber:`01077803261206-000${serial}`,
      classTeacher:'李春玲',classOwner:grouped?'无':'李春玲',packageLevel:'明星',
      submission:{student,studentInfo,requirement,originalTimeRequirement:requirement,start:original.date,end:'2026-12-15',
        endMode:'SPECIFIED_DATE',courses:[course],...(grouped?{selfClass:{division:'英联邦',system:'英联邦学科',item:'ALEVEL',classType,students:[studentInfo]}}:{})},
      change:{original:[original],requirement,discussed:'是',types:grouped&&index===0?['更换老师']:['变更上课时间'],reasons:['学生原因 / 学校活动']},
      supplements:index===0?[]:[
        {text:'周二下午参加学校活动，希望调整到周末。'},
        {text:completed?'已确认周六 16:00–18:00 可以上课。':'周末下午优先，具体时段还需要确认。'}
      ],
      strategyAnalysis:{status:analysisStatus,...(index===1?{questions:['请确认周末可用的具体上课时段。']}:{})},
      ...(completed?{scheduleCompletion:{lessons:[{...original,date:'2026-12-12'}]}}:{})
    };
  }));

  const student='授课反馈产品验收';
  const created='2026-12-04 10:35:20';
  const finished='2026-12-04 10:38:05';
  const teacher='李春玲';
  const className=student+'-英联邦学科-ALEVEL-数学-1v1';
  const classNumber='01077804261119-0003';
  const course={name:'数学',subject:'数学',item:'ALEVEL',system:'英联邦学科',board:'AQA',mode:'线上',hours:2};
  const submission={student,studentInfo:{name:student,number:'VA100078710'},courses:[course],schedulingHandler:'self'};
  const order={className,classNumber,classTeacher:teacher,type:'1V1排课单',status:'已完成',
    applicant:teacher,handler:teacher,created,finished,submission,strategyAnalysis:{status:'NOT_REQUIRED'}};
  const lesson={course:'ALEVEL-数学-AQA-线上',className,classNumber,classTeacher:teacher,teacher,mode:'线上',hours:2};
  const original={...lesson,date:'2026-12-08',time:'16:00-18:00'};
  const scheduled={...lesson,date:'2026-12-10',time:'18:30-20:30'};
  window.classChangeExamples.push(
    {...order,id:'replan-demo-cancel',orderNumber:'PK20261204DEMORE1',source:'homeroom-change',attribute:'变更排课单',
      course:className+'-变更',start:original.date,linkedNewOrderId:'replan-demo-new',
      change:{type:'cancel',types:['取消课节'],original:[original]},scheduleCompletion:{lessons:[]}},
    {...order,id:'replan-demo-new',orderNumber:'PK20261204DEMORE2',source:'homeroom',attribute:'新增排课单',
      course:className+'-新增',start:scheduled.date,created:finished,linkedChangeOrderId:'replan-demo-cancel',
      scheduleCompletion:{lessons:[scheduled]}}
  );
})();
