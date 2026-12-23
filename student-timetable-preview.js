(() => {
  const previewUrl=new URL('student-timetable-zoom-demo.html?embedded=1&v=default-overview',document.currentScript.src);
  const buttonMarkup="<button type=\"button\" class=\"student-timetable-preview-button\" data-student-timetable-preview>速览学生课表</button>";
  let dialog;
  let frame;
  let opener;

  function createPreview(){
    dialog=document.createElement('dialog');
    dialog.className='student-timetable-preview-modal';
    dialog.autofocus=true;
    dialog.setAttribute('aria-label','速览学生课表');
    frame=document.createElement('iframe');
    frame.title='速览学生课表';
    dialog.append(frame);
    dialog.addEventListener('close',()=>opener?.focus());
    document.body.append(dialog);
    frame.src=previewUrl.href;
  }

  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-student-timetable-preview]');
    if(!button||dialog?.open)return;
    opener=button;
    if(!dialog)createPreview();
    dialog.showModal();
  });

  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!dialog?.open)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dialog.close();
  },true);

  window.addEventListener('message',event=>{
    if(dialog?.open&&event.source===frame.contentWindow&&(previewUrl.protocol==='file:'||event.origin===previewUrl.origin)&&
      event.data?.kind==='close-student-timetable-preview')dialog.close();
  });

  window.studentTimetablePreview={buttonMarkup};
})();
