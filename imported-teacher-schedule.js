(() => {
  const get = id => document.getElementById(id);
  const data = globalThis.importedTeacherScheduleIndex;
  const profiles = new Map((globalThis.importedTeacherRecommendationData?.teachers||[]).map(item=>[item.id,item]));
  const summary = get('datasetSummary');
  if (!data) {
    summary.textContent = '未找到已导入的教师日程数据。';
    get('scheduleForm').hidden = true;
    return;
  }
  summary.textContent = `共 ${data.teachers.length} 位脱敏教师、${data.total.toLocaleString('zh-CN')} 条日程。日期范围 ${data.firstDate} 至 ${data.lastDate}，使用北京时间。`;
  const shards = globalThis.importedTeacherScheduleShards = {};
  const loading = new Map();
  const teacher = get('importedTeacher');
  const search = get('teacherSearch');
  const start = get('importedStart');
  const end = get('importedEnd');
  const status = get('scheduleStatus');
  const table = get('scheduleRows');
  const previous = get('previousPage');
  const next = get('nextPage');
  const pageSize = 50;
  let results = [];
  let page = 0;
  let request = 0;

  function loadShard(id) {
    if (shards[id]) return Promise.resolve(shards[id]);
    if (!loading.has(id)) {
      const pending = new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = `imported-teacher-schedules/shard-${id}.js`;
        script.onload = () => shards[id] ? resolve(shards[id]) : reject(new Error('数据文件为空'));
        script.onerror = () => reject(new Error('数据文件无法加载'));
        document.head.append(script);
      });
      loading.set(id,pending);
      pending.catch(() => loading.delete(id));
    }
    return loading.get(id);
  }
  function updateTeachers() {
    const query = search.value.trim().toUpperCase();
    const selected = teacher.value;
    teacher.replaceChildren(...data.teachers.filter(row=>`${row.id} ${row.name}`.toUpperCase().includes(query))
      .map(row=>new Option(`${row.name}（${row.id}）`,row.id)));
    if ([...teacher.options].some(option=>option.value===selected)) teacher.value=selected;
    return teacher.value!==selected;
  }
  function renderTeacherProfile(entry){
    const panel=get('teacherProfile');
    panel.hidden=!entry;
    const facts=get('teacherProfileFacts');
    const rows=get('teacherCourseRows');
    facts.replaceChildren();
    rows.replaceChildren();
    if(!entry)return;
    const profile=profiles.get(entry.id);
    for(const [label,value] of [
      ['脱敏姓名',entry.name],['导入编号',entry.id],['岗位','全职'],
      ['教师级别',['普通','金牌','明星'][profile?.level]||'—'],['日程记录',entry.count]
    ]){
      const group=document.createElement('div');
      const title=document.createElement('dt');
      const description=document.createElement('dd');
      title.textContent=label;
      description.textContent=value;
      group.append(title,description);
      facts.append(group);
    }
    const history=[...(profile?.history||[])].sort((a,b)=>a[0].localeCompare(b[0],'zh-CN')||a[1].localeCompare(b[1])||a[2].localeCompare(b[2],'zh-CN'));
    if(!history.length){
      const cell=rows.insertRow().insertCell();
      cell.colSpan=4;
      cell.textContent='暂无可用于匹配的历史授课记录';
      return;
    }
    for(const [course,mode,campus,count] of history){
      const row=rows.insertRow();
      for(const value of [course,mode,campus||'—',count])row.insertCell().textContent=value;
    }
  }
  function render() {
    table.replaceChildren();
    const offset = page*pageSize;
    for (const [date,from,to,type,holiday,course,place] of results.slice(offset,offset+pageSize)) {
      const label = type===1?'课节':type===3?`休假（代码 ${holiday??'—'}）`:`其他日程（类型 ${type}）`;
      const row = table.insertRow();
      for (const value of [date,from,to,label,course||'—',place||'—']) row.insertCell().textContent=value;
    }
    previous.disabled=page===0;
    next.disabled=offset+pageSize>=results.length;
    status.textContent=results.length?`共 ${results.length} 条，第 ${page+1} / ${Math.ceil(results.length/pageSize)} 页`:'所选日期没有导入的日程记录。';
  }
  async function query() {
    const token=++request;
    const entry=data.teachers.find(row=>row.id===teacher.value);
    renderTeacherProfile(entry);
    const from=start.value,to=end.value;
    page=0;
    results=[];
    render();
    if (!entry || !from || !to || from>to) {
      status.textContent='请选择教师，并填写有效的日期范围。';
      return;
    }
    status.textContent='正在读取教师日程…';
    try {
      const days=(await loadShard(entry.shard))[entry.id]||{};
      if (token!==request) return;
      results=Object.keys(days).filter(date=>date>=from&&date<=to).sort()
        .flatMap(date=>days[date].map(row=>[date,...row]));
      render();
    } catch {
      if (token===request) status.textContent='未能读取该教师的日程，请重新查询。';
    }
  }
  search.addEventListener('input',()=>{if(updateTeachers())query();});
  teacher.addEventListener('change',query);
  get('scheduleForm').addEventListener('submit',event=>{event.preventDefault();query();});
  previous.addEventListener('click',()=>{page--;render();});
  next.addEventListener('click',()=>{page++;render();});
  updateTeachers();
  teacher.value=data.teachers.find(row=>row.count>0)?.id||'';
  start.value=start.min=end.min=data.firstDate;
  end.value=start.max=end.max=data.lastDate;
  query();
})();
