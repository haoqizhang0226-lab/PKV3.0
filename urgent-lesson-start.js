(() => {
  const startFields = 'input[type="date"]:is([aria-label="开课日期"], [data-ai-start], [data-educator-analysis-date="start"], #aiPrecheckStartDate, #selfClassStart, #consultIssueStart, [name="start"])';
  const shanghaiDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const confirmedDates = new WeakMap();
  let dialog;
  let pending;

  function showUrgentWarning() {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'urgent-lesson-dialog';
      dialog.setAttribute('aria-labelledby', 'urgentLessonTitle');
      dialog.setAttribute('aria-describedby', 'urgentLessonMessage');
      dialog.innerHTML = '<form method="dialog"><header><strong id="urgentLessonTitle">紧急排课</strong></header><p id="urgentLessonMessage">今、明两天紧急排课需教学审批，确认发起紧急排课？</p><footer><button type="submit" value="cancel" autofocus>取消</button><button type="submit" value="confirm">确认</button></footer></form>';
      dialog.addEventListener('close',()=>{
        const current=pending;
        pending=null;
        if(!current?.input.isConnected)return;
        const {input,date,previous}=current;
        if(dialog.returnValue==='confirm')confirmedDates.set(input,date);
        else{
          input.value=previous;
          input.dispatchEvent(new Event('input',{bubbles:true}));
          input.dispatchEvent(new Event('change',{bubbles:true}));
        }
        input.focus({preventScroll:true});
      });
      document.body.append(dialog);
    }
    if (!dialog.open) {
      dialog.returnValue='';
      dialog.showModal();
    }
  }

  document.addEventListener('focusin',event=>{
    const input=event.target;
    if(input.matches?.(startFields))confirmedDates.set(input,input.value);
  });
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input.matches?.(startFields) || input.hasAttribute('data-confirmed-start')) return;
    const previous=confirmedDates.get(input)??input.defaultValue;
    if(input.value===previous)return;
    const today = shanghaiDate.format(new Date());
    const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
    if (input.value === today || input.value === tomorrow) {
      pending={input,date:input.value,previous};
      showUrgentWarning();
    }else confirmedDates.set(input,input.value);
  }, true);
})();
