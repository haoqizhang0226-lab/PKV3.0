(() => {
  const weekdays=['星期一','星期二','星期三','星期四','星期五','星期六','星期日'];
  const standardSlots=Object.freeze(['08:20-10:20','10:30-12:30','13:30-15:30','16:00-18:00','18:30-20:30']);
  const earlyLateRuleKey='smart-scheduling-early-late-rules';
  function readEarlyLateRules(){
    try{return new Map(JSON.parse(localStorage.getItem(earlyLateRuleKey)||'[]'));}
    catch{return new Map();}
  }
  function saveEarlyLateRules(rules){
    localStorage.setItem(earlyLateRuleKey,JSON.stringify([...rules]));
  }
  const formatTime=new Intl.DateTimeFormat('zh-CN',{
    timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

  function weeksFromDays(days){
    const weeks=new Map();
    for(const {date,times} of days){
      const parsed=new Date(date+'T00:00:00Z');
      if(Number.isNaN(parsed.getTime()))continue;
      const weekday=(parsed.getUTCDay()+6)%7;
      parsed.setUTCDate(parsed.getUTCDate()-weekday);
      const monday=parsed.toISOString().slice(0,10);
      if(!weeks.has(monday))weeks.set(monday,Array(7).fill(null));
      const week=weeks.get(monday);
      week[weekday]={date,times:[...new Set([...(week[weekday]?.times||[]),...times.map(time=>time.replace(/[–—]/g,'-'))])]};
    }
    return [...weeks].sort(([a],[b])=>a.localeCompare(b)).map(([,week])=>week);
  }

  function formatCapturedAt(value){
    if(!value)return '';
    const local=typeof value==='string'&&value.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2}))?$/);
    const date=new Date(local?local[1]+'T'+local[2]+':'+(local[3]||'00')+'+08:00':value);
    return Number.isNaN(date.getTime())?'':formatTime.format(date).replaceAll('/','-');
  }

  function render({weeks=[],capturedAt}={}){
    const statisticalTime=formatCapturedAt(capturedAt)||'--';
    const hasAvailable=weeks.some(week=>week.some(cell=>cell?.times.length));
    const body=hasAvailable?weeks.map(week=>{
      const dates=week.map(cell=>cell?`<td><time class="availability-date" datetime="${escape(cell.date)}">${escape(cell.date)}</time></td>`:'<td></td>').join('');
      const stacks=week.some(cell=>cell?.times.length)?`<tr class="availability-day-slots">${week.map(cell=>{
        const slots=[...new Set(cell?.times)].sort().map(time=>`<div class="availability-slot"><time>${escape(time)}</time></div>`).join('');
        return `<td>${slots}</td>`;
      }).join('')}</tr>`:'';
      return `<tbody><tr class="availability-date-row">${dates}</tr>${stacks}</tbody>`;
    }).join(''):'<tbody><tr><td colspan="7" class="availability-empty">暂无共同可排时段</td></tr></tbody>';
    const markup=`<div class="teacher-availability-calendar"><p class="availability-stat-time">老师可排课时段统计时间：${escape(statisticalTime)}</p>
      <div class="availability-scroll"><table class="availability-table"><thead><tr>${weekdays.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>${body}</table></div></div>`;
    return {markup,hasAvailable,statisticalTime};
  }

  window.teacherAvailabilityCalendar={standardSlots,weeksFromDays,formatCapturedAt,render,readEarlyLateRules,saveEarlyLateRules};
})();
