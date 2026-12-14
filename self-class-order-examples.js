(() => {
  const course = (subject, item, board, mode, campus, hours, teacherDiscussed, grade = '') => ({
    subject, name:subject, item, system:'英联邦学科', board, mode, campus, hours, teacherDiscussed, grade
  });
  const pendingCourses=[course('心理','ALEVEL','AQA','线下','舜元中心',20,'是','AS')];
  const completedCourses=[
    course('数学','GCSE','WJEC','线上','雅仕校区',2,'否'),
    course('经济','GCSE','','线上','雅仕校区',2,'否')
  ];
  function makeOrder({id,student,item,number,created,applicant,from,to,courses,completed=false}){
    const className=[student,'英联邦学科',item,courses.map(course=>course.subject).join('&'),'1v3'].join('-');
    return {
      id,course:className+'-新增',type:'自组班排课单',attribute:'新增排课单',applicant,handler:applicant,
      created,status:completed?'已完成':'处理中',finished:completed?'2026-11-26 11:30:00':'--',start:from,
      className,classNumber:number,classOwner:completed?applicant:'无',classTeacher:'李春玲',
      classStatus:completed?'新班':'待排课',registrationStatus:completed?'可报名':'不可报名',
      packageLevel:completed?'':'明星',supplements:[],strategyAnalysis:{status:'SUCCESS'},
      submission:{student,start:from,end:to,endMode:'SPECIFIED_DATE',time:'模糊排课',
        requirement:completed?'':'排课',courses,selfClass:{
          division:'英联邦',system:'英联邦学科',item,classType:'1v3',students:[student],capacity:completed?10:3,
          minimum:2,registrationFrom:from,registrationTo:to,
          ...(completed?{introduction:'暂无班级介绍',studentRequirement:'暂无学员要求',learningGoal:'暂无教学目标'}:{})
        }}
    };
  }
  const processing=makeOrder({id:-2301,student:'测试1130-03',item:'ALEVEL',number:'01077803261206-0001',
    created:'2026-12-06 13:04:40',applicant:'李春玲',from:'2026-12-06',to:'2026-12-31',courses:pendingCourses});
  const completed=makeOrder({id:-2302,student:'营地学员07',item:'GCSE',number:'01071003261126-0001',
    created:'2026-11-26 11:09:09',applicant:'成兴玲',from:'2026-11-01',to:'2026-11-30',courses:completedCourses,completed:true});
  completed.scheduleCompletion={
    start:'2026-11-25',end:'2026-11-28',
    lessons:[25,26,27,28].map(day=>({
      date:'2026-11-'+day,time:'10:00 ~ 11:00',course:day<27?'GCSE-数学-WJEC-线上':'GCSE-经济-线上',
      teacher:'田震宇',teacherLevel:'金牌',mode:'线上',hours:1
    }))
  };
  window.selfClassOrderExamples=[processing,completed];
})();
