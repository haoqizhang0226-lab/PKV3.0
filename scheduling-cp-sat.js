(() => {
  'use strict';

  // Candidate times and identifiers are produced by the scheduling workbench.
  // The model jointly selects non-overlapping lessons against the shared limits.
  function solve(candidates,limitsFor,minutesFor,options={}) {
    const trace=options.trace;
    const engine=window.schedulingCpSatRuntime?.engine;
    if(!engine){
      if(trace)trace.status='UNAVAILABLE';
      return null;
    }
    const {CpModel,CpSolverStatus,LinearExpr,solver}=engine;
    const model=new CpModel();
    const weighted=(items,weight)=>new LinearExpr(new Map(items.map(item=>[item.variable.index,BigInt(weight(item))])),0n);
    const days=new Map();
    const groups=new Map();
    const periods=new Map();
    const minutesByCourse=new Map();
    const choices=[];
    const seen=new Set();
    for(const slot of [...candidates].sort((a,b)=>a.priority-b.priority)){
      const key=JSON.stringify([slot.course.id,slot.day,slot.from,slot.to]);
      if(seen.has(key))continue;
      seen.add(key);
      const limits=limitsFor(slot);
      if(!limits||limits.some(([,limit])=>limit===0))continue;
      const item={slot,variable:model.newBoolVar('lesson_'+choices.length)};
      choices.push(item);
      for(const [group,limit] of limits){
        if(!Number.isFinite(limit))continue;
        if(!groups.has(group))groups.set(group,{limit,items:[]});
        const entry=groups.get(group);
        entry.limit=Math.min(entry.limit,limit);
        entry.items.push(item);
      }
      if(!periods.has(slot.period))periods.set(slot.period,[]);
      periods.get(slot.period).push(item);
      if(!minutesByCourse.has(slot.course.id))minutesByCourse.set(slot.course.id,[]);
      minutesByCourse.get(slot.course.id).push(item);
      if(!days.has(slot.day))days.set(slot.day,[]);
      days.get(slot.day).push(item);
      if(slot.priority<0)model.add(item.variable.equals(1));
    }
    if(trace){
      trace.model={
        candidateCount:candidates.length,
        variables:choices.map(({slot,variable})=>({
          id:variable.index,courseId:slot.course.id,teacher:slot.teacher,date:slot.day,startMinute:slot.from,endMinute:slot.to,
          priority:slot.priority,period:{start:slot.period.start,end:slot.period.end,min:slot.period.min,max:slot.period.max}
        })),
        maximums:[...groups.entries()].filter(([,entry])=>entry.items.length>entry.limit).map(([key,{limit,items}])=>({
          group:typeof key==='string'?key:{kind:'period',start:key.start,end:key.end,index:key.index},
          limit,variableIds:items.map(item=>item.variable.index)
        })),
        courseMinuteLimits:Object.fromEntries([...minutesByCourse.keys()].map(id=>[id,minutesFor(id)])),
        noOverlapByDate:Object.fromEntries([...days].filter(([,items])=>items.length>1).map(([date,items])=>[date,items.map(item=>item.variable.index)])),
        teacherGapConflicts:[],
        lockedVariables:choices.filter(({slot})=>slot.priority<0).map(item=>item.variable.index),
        allowRemainder:Boolean(options.allowRemainder)
      };
    }
    if(!choices.length){
      if(trace)trace.status='NO_CANDIDATES';
      return [];
    }
    for(const {limit,items} of groups.values()){
      if(items.length>limit)model.add(weighted(items,()=>1).le(limit));
    }
    for(const [course,items] of minutesByCourse){
      model.add(weighted(items,({slot})=>slot.to-slot.from).le(minutesFor(course)));
      const maxDuration=Math.max(...items.map(({slot})=>slot.to-slot.from));
      const shorter=items.filter(({slot})=>slot.to-slot.from<maxDuration);
      if(options.allowRemainder&&shorter.length)model.add(weighted(shorter,()=>1).le(1));
    }
    for(const items of days.values()){
      const intervals=items.map(({slot,variable})=>model.newOptionalIntervalVar(
        slot.from,slot.to-slot.from,slot.to,variable,'time_'+variable.index));
      if(intervals.length>1)model.addNoOverlap(intervals);
      const sorted=[...items].sort((a,b)=>a.slot.from-b.slot.from);
      for(const [index,first] of sorted.entries()){
        if(!first.slot.teacher)continue;
        for(let j=index+1;j<sorted.length&&sorted[j].slot.from<first.slot.to+10;j++){
          const next=sorted[j];
          if(next.slot.teacher===first.slot.teacher&&next.slot.from>=first.slot.to){
            model.add(first.variable.plus(next.variable).le(1));
            trace?.model.teacherGapConflicts.push([first.variable.index,next.variable.index]);
          }
        }
      }
    }
    const capacity=1+[...minutesByCourse.keys()].reduce((total,course)=>total+minutesFor(course),0);
    const periodWeight=BigInt(capacity);
    const coverageWeight=periodWeight*periodWeight;
    const fixedWeight=coverageWeight*periodWeight;
    const earlyRank=new Map([...days.keys()].sort().map((day,index)=>[day,index]));
    const scores=new Map(choices.map(({slot,variable})=>[
      variable.index,
      BigInt(slot.to-slot.from)*coverageWeight+
      (slot.priority===0?fixedWeight:0n)+
      (slot.priority===1?periodWeight-1n:0n)+
      BigInt(Math.max(0,Math.min(capacity-2,days.size-earlyRank.get(slot.day)-1)))
    ]));
    for(const [period,items] of periods){
      if(!period.min)continue;
      const covered=model.newIntVar(0,period.min,'period_min_'+items[0].variable.index);
      model.add(weighted(items,()=>1).ge(covered));
      scores.set(covered.index,periodWeight);
    }
    model.maximize(new LinearExpr(scores,0n));
    if(trace){
      trace.model.objectiveWeights=Object.fromEntries([...scores].map(([id,weight])=>[id,String(weight)]));
      trace.model.periodMinimumTargets=[...periods].filter(([period])=>period.min).map(([period,items])=>({
        minimum:period.min,variableIds:items.map(item=>item.variable.index)
      }));
      trace.model.crossDates=[...days.keys()].filter(date=>options.crossOn?.(date));
      trace.model.parameters={numWorkers:1,maxTimeInSeconds:options.trial?0.12:0.6,maxCrossRounds:6};
    }
    const chronological=(a,b)=>a.slot.day.localeCompare(b.slot.day)||a.slot.from-b.slot.from;
    const multiple=minutesByCourse.size>1;
    for(let turn=0;turn<6;turn++){
      const result=solver.solve(model,{numWorkers:1,maxTimeInSeconds:options.trial?0.12:0.6});
      const usable=result.status===CpSolverStatus.OPTIMAL||result.status===CpSolverStatus.FEASIBLE;
      const selected=usable?choices.filter(item=>result.value(item.variable)===1).sort(chronological):[];
      const round=trace?{
        status:CpSolverStatus[result.status]||String(result.status),
        wallTimeSeconds:result.wallTime,objectiveValue:result.objectiveValue,bestObjectiveBound:result.bestObjectiveBound,
        selectedVariables:selected.map(item=>item.variable.index),crossCuts:[]
      }:null;
      if(trace){
        trace.status=round.status;
        trace.rounds.push(round);
      }
      if(!usable)return null;
      const pairs=multiple?selected.slice(1).flatMap((second,index)=>{
        const first=selected[index];
        const same=first.slot.course.id===second.slot.course.id;
        return same&&(options.crossOn?.(first.slot.day)||options.crossOn?.(second.slot.day))?[[first,second]]:[];
      }):[];
      if(!pairs.length)return selected.map(item=>item.slot);
      // For cross scheduling, two same-course choices can both be used only if a
      // different course is scheduled between them.
      for(const [first,last] of pairs){
        const between=choices.filter(item=>item.slot.course.id!==first.slot.course.id&&
          chronological(first,item)<0&&chronological(item,last)<0);
        model.add(first.variable.plus(last.variable).minus(weighted(between,()=>1)).le(1));
        round?.crossCuts.push({first:first.variable.index,last:last.variable.index,
          requiresOneOf:between.map(item=>item.variable.index)});
      }
    }
    if(trace)trace.status='CROSS_LIMIT';
    return null;
  }

  window.schedulingCpSat={solve};
})();
