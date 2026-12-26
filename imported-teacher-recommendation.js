(() => {
  const data=globalThis.importedTeacherRecommendationData;
  const all=new Map();
  const calendars=new Map();
  const bySubject=new Map();
  const normalize=value=>String(value??'').normalize('NFKC').trim().toUpperCase();
  const split=value=>String(value??'').split(/[-–—－]/u).map(normalize);
  const noFilter=value=>!value||['不限','--','—','/'].includes(value);
  const canonicalMode=value=>value==='线上/线下'?'OMO':value;
  for(const row of data?.teachers||[]){
    const name=`${row.name}(${row.id})`;
    const profile={level:['普通','金牌','明星'][row.level]||'',position:'全职',
      modes:[],campuses:[],studentLevels:[],styles:[]};
    all.set(name,{...row,profile});
    for(const [course,mode,campus,count] of row.history){
      const [item,subject,...details]=split(course);
      if(!item||!subject)continue;
      const key=item+'|'+subject;
      if(!bySubject.has(key))bySubject.set(key,[]);
      bySubject.get(key).push({name,details,mode,campus,count});
      if(!profile.modes.includes(mode))profile.modes.push(mode);
      if(campus&&!profile.campuses.includes(campus))profile.campuses.push(campus);
    }
  }
  function matches(course,requirement){
    const base=course.name.replace(/[-–—－](线上\/线下|线上|线下|OMO)(?:[-–—－].*)?$/iu,'');
    const [item,subject,...details]=split(base);
    const records=bySubject.get(item+'|'+subject)||[];
    const expectedModes=[course.mode,requirement.mode].filter(value=>!noFilter(value)).map(canonicalMode);
    const expectedCampuses=[course.campus,requirement.campus].filter(value=>!noFilter(value));
    const matched=new Map();
    for(const row of records){
      if(!details.every((detail,index)=>noFilter(detail)||row.details[index]===detail))continue;
      if(expectedModes.some(mode=>mode!==row.mode))continue;
      if(row.mode!=='线上'&&(!row.campus||expectedCampuses.some(campus=>campus!==row.campus)))continue;
      matched.set(row.name,(matched.get(row.name)||0)+row.count);
    }
    return [...matched].map(([name,preference])=>({name,preference,periods:[]}));
  }
  function calendar(name){
    if(!calendars.has(name)){
      const raw=atob(all.get(name).occupied);
      const days=new Map();
      const number=offset=>raw.charCodeAt(offset)+raw.charCodeAt(offset+1)*256;
      for(let offset=0;offset<raw.length;offset+=7){
        const day=number(offset);
        if(!days.has(day))days.set(day,[]);
        days.get(day).push([number(offset+2),number(offset+4),raw.charCodeAt(offset+6)]);
      }
      calendars.set(name,days);
    }
    return calendars.get(name);
  }
  const toMinutes=value=>{
    const [hour,minute]=value.split(':').map(Number);
    return hour*60+minute;
  };
  function status(name,date,time){
    if(!all.has(name))return null;
    if(date<data.firstDate||date>data.lastDate)return 'unknown';
    const day=(Date.parse(date+'T00:00:00Z')-data.epoch)/86_400_000;
    if(!Number.isInteger(day))return 'unknown';
    const [from,to]=time.split('-').map(toMinutes);
    if(!(from<to))return 'unknown';
    const entries=calendar(name).get(day)||[];
    let result='available';
    for(const [lower,upper,kind] of entries){
      if(from>=upper||to<=lower)continue;
      if(kind===2)return 'leave';
      result='busy';
    }
    return result;
  }
  globalThis.importedTeacherRecommendation=Object.freeze({all,matches,status});
})();
