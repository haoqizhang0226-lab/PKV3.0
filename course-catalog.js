window.prototypeCourseCatalog = (() => {
  const catalogRows = [
    ['计算机','AQA','AS','线上'],['物理','AQA','AS','线下'],['心理','AQA','AS','线下'],
    ['物理','CAIE','AS','线下'],['物理','AQA','AS','线上'],['商务','OCR','AS','线上'],
    ['计算机','OCR','AS','线上'],['经济','AQA','AS','线上'],['计算机','AQA','AS','线下'],
    ['中文','EDX','AS','线下'],['会计','EDX','AS','线下'],['化学','CAIE','AS','线上'],
    ['数学','EDX','IAL-AS','线下'],['英语','CAIE','AS','线上'],['写作','AQA','AS','线下'],
    ['听力','AQA','AS','线上'],['口语','CAIE','AS','线下'],['阅读','CAIE','AS','线上'],
    ['综合','AQA','AS','线下'],['物理','EDX','A2','线上'],['化学','EDX','A2','线下'],
    ['数学','CAIE','A2','线上'],['商务','AQA','A2','线下'],['经济','OCR','A2','线上']
  ];
  const packages = [
    {name:'英联邦-英联邦学科-雅思-1V1',system:'英联邦学科',item:'雅思',stats:['100','23.25','25','25']},
    {name:'英联邦-英联邦学科-ALEVEL-1v1',system:'英联邦学科',item:'ALEVEL',stats:['600','120.5','202.5','277']},
    {name:'英联邦-英联邦学科-GCSE-1v1',system:'英联邦学科',item:'GCSE',stats:['120','24','31','65']},
    {name:'英联邦-英联邦学科-IGCSE-1v1',system:'英联邦学科',item:'IGCSE',stats:['100','18','22','60']},
    {name:'全日制-全日制学科-1v1',system:'全日制',item:'全日制',stats:['200','36','45','119']},
    {name:'托福-托福课程-1v1',system:'托福',item:'托福',stats:['80','12','18','50']},
    {name:'雅思-雅思课程-1v1',system:'雅思',item:'雅思',stats:['80','14','16','50']}
  ].map(pack=>({...pack,packageLevel:'金牌'}));
  const productionPackages = (window.productionOrderCatalog || []).map(([division,system,item,classType,coursePriceUid,rows]) => {
    const name = [division,system,item,classType].join('-');
    const demoPackage = packages.find(pack=>pack.name===name);
    return {name,division,system,item,classType,coursePriceUid,
      stats:demoPackage?.stats || ['—','—','—','—'],
      packageLevel:demoPackage?.packageLevel || '普通',
      courses:rows.map(([subject,board,grade,mode,courseBaseUid])=>({subject,board,grade,mode,courseBaseUid,module:'/'}))
    };
  });
  const baseCatalog = [
    ['商务','OCR','AS','P1','线上'],['会计','EDX','AS','/','线下'],
    ['物理','CAIE','AS','/','线下'],['化学','EDX','AS','/','线上'],
    ['数学','CAIE','AS','/','线下'],['英语','CAIE','AS','/','线上'],
    ['经济','AQA','AS','/','线下'],['计算机','AQA','AS','/','线上'],
    ['写作','AQA','AS','/','线下'],['听力','AQA','AS','/','线上'],
    ['口语','CAIE','AS','/','线下'],['阅读','CAIE','AS','/','线上'],
    ['计算机','AQA','AS','/','线上'],['物理','AQA','AS','/','线下'],
    ['心理','AQA','AS','/','线下'],['物理','AQA','AS','/','线上'],
    ['商务','OCR','AS','/','线上'],['计算机','OCR','AS','/','线上'],
    ['经济','AQA','AS','/','线上'],['计算机','AQA','AS','/','线下'],
    ['中文','EDX','AS','/','线下'],['化学','CAIE','AS','/','线上'],
    ['数学','EDX','IAL-AS','/','线下'],['综合','AQA','AS','/','线下'],
    ['物理','EDX','A2','/','线上'],['化学','EDX','A2','/','线下'],
    ['数学','CAIE','A2','/','线上'],['商务','AQA','A2','/','线下'],
    ['经济','OCR','A2','/','线上']
  ];
  const courseHierarchy = {
    高端:{高端牛剑:['高阶笔试'],高端竞赛:['高端竞赛']},
    全日制:{全日制学校:['上海远见']},
    择校:{择校备考:['择校初升高']},
    英联邦:{英联邦语言:['托福','雅思'],英联邦学科:['学科引流课','IG引流课','GCSE高端','ALEVEL高端','GCSE','ALEVEL','IGCSE'],
      英联邦其他:[],英联邦留学:[]},
    英研:{英研课程:['英国大学课程']},
    橡沐:{橡沐学科:['美高同步']},
    青少:{}
  };
  const planDivisions = ['全日制','择校','高端','英联邦','橡沐','青少'];
  const systemsFor = division => Object.keys(courseHierarchy[division]||{});
  const planSystemLabel = system => system==='英联邦语言'?'英联邦语培':system;
  const divisionForSystem = system => Object.keys(courseHierarchy).find(division =>
    Object.hasOwn(courseHierarchy[division],system)) || '';
  const itemsFor = (division,system) => courseHierarchy[division]?.[system] || [];
  const courseSystems = Object.values(courseHierarchy).flatMap(group => Object.keys(group));
  const consultCourseItem = (system,item) => system==='高端竞赛'&&item==='高端竞赛'?'高阶竞赛':item;
  const planPackageName = (group,type='1V1') => group.system&&group.item
    ? [group.division||divisionForSystem(group.system),group.system,consultCourseItem(group.system,group.item),type].filter(Boolean).join('-')
    : group.name||'';
  const planPackageHeading = (group,type='1V1') => {
    const name=planPackageName(group,type);
    return name?name+'-'+window.teacherLevelPicker.requiredLevels(group.teacherLevels??group.teacherLevel).join('&'):'';
  };
  const consultProgressField = ({system,item}) => system==='高端竞赛'&&consultCourseItem(system,item)==='高阶竞赛'
    ? {label:'目前成绩',key:'studentResult'} : {label:'学生水平',key:'studentLevel'};
  const consultStudentLevels = ['先修/同步-B及以上','先修/同步-B及以下','备考-B及以上','不限'];
  const consultCampuses = ['舜元中心','雅仕校区','鸿寿校区','浦东校区','苏悦校区','望京校区','海淀校区','南山校区'];
  function catalogFor(item) {
    if (item === '高阶竞赛') item = '高端竞赛';
    if (item === 'GCSE高端') item = 'GCSE';
    if (item === 'ALEVEL高端') item = 'ALEVEL';
    if (item === 'IG引流课') item = 'IGCSE';
    let source = catalogRows;
    if (item === 'ALEVEL') {
      source = [...catalogRows, ['数学','CAIE','AS','线下']];
    } else if (item === '托福' || item === '雅思') {
      source = ['听力','口语','阅读','写作'].flatMap(subject => [[subject,'--','--','线上'],[subject,'--','--','线下']]);
    } else if (item === '择校' || item === '择校初升高') {
      source = ['综合','数学','英语','物理','化学'].flatMap(subject => [[subject,'--','8年级','线下'],[subject,'--','8年级','线上']]);
    } else if (item === 'GCSE' || item === 'IGCSE') {
      source = catalogRows.filter(row => ['物理','化学','数学','英语','商务','经济'].includes(row[0]))
        .map(row => [row[0],row[1],item,row[3]]);
    } else if (item === '高阶笔试' || item === '高端竞赛' || item === '上海远见' || item === '英国大学课程' || item === '美高同步') {
      const subjects = {
        高阶笔试:['数学','物理','化学','英语'],高端竞赛:['数学','物理','化学'],
        上海远见:['数学','英语','综合'],英国大学课程:['商科','数学','英语'],
        美高同步:['数学','英语','物理','化学']
      }[item];
      source = subjects.flatMap(subject => [[subject,'--','--','线上'],[subject,'--','--','线下']]);
    }
    return source.map(([subject,board,grade,mode]) => ({subject,board,grade,mode}));
  }
  function orderCatalogFor(item, packageName) {
    const productionPackage = productionPackages.find(pack=>pack.name===packageName);
    if (productionPackage) return productionPackage.courses;
    let rows = baseCatalog;
    if (item === '托福' || item === '雅思') rows = ['听力','口语','阅读','写作'].flatMap(subject => [[subject,'--','--','/','线上'],[subject,'--','--','/','线下']]);
    else if (item === 'GCSE' || item === 'IGCSE') rows = baseCatalog.filter(row => ['物理','化学','数学','英语','商务','经济'].includes(row[0])).map(row => [row[0],row[1],item,row[3],row[4]]);
    else if (item === '全日制') rows = ['数学','英语','物理','化学','生物','综合'].flatMap(subject => [[subject,'--','8年级','/','线下'],[subject,'--','8年级','/','线上']]);
    return [...new Map(rows.map(([subject,board,grade,module,mode]) => {
      const course = {subject,board,grade,module,mode};
      return [[subject,board,grade,module,mode].join('|'),course];
    })).values()];
  }
  return {defaultNewCourseHours:10,orderPackages:packages,productionPackages,orderCatalogFor,courseSystems, planDivisions, systemsFor, planSystemLabel, divisionForSystem, itemsFor, catalogFor,consultCourseItem,consultProgressField,consultStudentLevels,consultCampuses,planPackageName,planPackageHeading};
})();
