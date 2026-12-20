(() => {
  const {planDivisions,systemsFor,itemsFor,consultCourseItem,planSystemLabel}=window.prototypeCourseCatalog;
  const label=({division,system,item})=>[division,planSystemLabel(system),item].filter(Boolean).join(' / ');
  let active=null;

  function open(trigger,initial,onSelect,{includeItem=()=>true}={}) {
    if(active?.trigger===trigger){active.close();return;}
    active?.close(false);
    const panel=document.createElement('div');
    panel.className='consult-package-picker';
    panel.setAttribute('popover','manual');
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label','选择课程包');
    const branch={...initial};
    const fields=['division','system','item'];
    const titles=['事业部','课程体系','课程项'];
    const divisions=initial.division&&!planDivisions.includes(initial.division)?[...planDivisions,initial.division]:planDivisions;
    const controller=new AbortController();
    const signal=controller.signal;

    function render(focusField) {
      const values=[divisions,systemsFor(branch.division),
        itemsFor(branch.division,branch.system).map(value=>consultCourseItem(branch.system,value))
          .filter(item=>includeItem({division:branch.division,system:branch.system,item}))];
      panel.replaceChildren(...fields.map((field,index)=>{
        const column=document.createElement('div');
        column.className='consult-package-column';
        column.setAttribute('role','group');
        column.setAttribute('aria-label',titles[index]);
        column.dataset.packageColumn=field;
        for(const value of values[index]){
          const selected=branch[field]===value;
          const checked=initial.item&&initial[field]===value&&fields.slice(0,index).every(parent=>initial[parent]===branch[parent]);
          const button=document.createElement('button');
          button.type='button';
          button.dataset.packageChoice=value;
          button.setAttribute('aria-pressed',String(selected));
          const marker=document.createElement('span');
          marker.className='consult-package-check';
          marker.setAttribute('aria-hidden','true');
          marker.textContent=checked?'✓':'';
          button.append(marker,field==='system'?planSystemLabel(value):value);
          if(field!=='item'){
            const arrow=document.createElement('span');
            arrow.className='consult-package-arrow';
            arrow.setAttribute('aria-hidden','true');
            arrow.textContent='›';
            button.append(arrow);
          }
          button.onclick=()=>{
            if(field==='item'){
              close(false);
              onSelect({...branch,item:value});
              if(trigger.isConnected)trigger.focus({preventScroll:true});
              return;
            }
            if(!selected){
              branch[field]=value;
              for(const key of fields.slice(index+1))branch[key]='';
            }
            render(fields[index+1]);
          };
          column.append(button);
        }
        if(!values[index].length){
          const empty=document.createElement('span');
          empty.className='consult-package-empty';
          empty.textContent=index===1?(branch.division?'暂无课程体系':'请先选择事业部'):(branch.system?'暂无课程项':'请先选择课程体系');
          column.append(empty);
        }
        return column;
      }));
      if(focusField){
        const column=panel.querySelector('[data-package-column="'+focusField+'"]');
        const previous=column.previousElementSibling;
        (column.querySelector('[aria-pressed=true]')||column.querySelector('button')||previous?.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
      }
    }
    function position() {
      const rect=trigger.getBoundingClientRect();
      const gutter=8;
      const left=Math.max(gutter,Math.min(rect.left,window.innerWidth-panel.offsetWidth-gutter));
      const below=window.innerHeight-rect.bottom;
      const above=rect.top;
      const bottom=below>=190||below>=above;
      const height=Math.max(72,Math.min(186,(bottom?below:above)-12));
      panel.style.left=left+'px';
      panel.style.top=(bottom?rect.bottom+4:Math.max(gutter,rect.top-height-4))+'px';
      panel.style.height=height+'px';
    }
    function close(restoreFocus=true) {
      controller.abort();
      trigger.setAttribute('aria-expanded','false');
      panel.remove();
      active=null;
      if(restoreFocus&&trigger.isConnected)trigger.focus({preventScroll:true});
    }
    active={trigger,close};
    render();
    (trigger.closest('dialog')||document.body).append(panel);
    trigger.setAttribute('aria-expanded','true');
    panel.showPopover();
    position();
    (panel.querySelector('[data-package-column=division] [aria-pressed=true]')||panel.querySelector('button'))?.focus({preventScroll:true});
    document.addEventListener('pointerdown',event=>{
      if(!panel.contains(event.target)&&!trigger.contains(event.target))close(false);
    },{signal,capture:true});
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
        return;
      }
      const column=event.target.closest?.('[data-package-column]');
      if(!column||!panel.contains(column))return;
      const adjacent=event.key==='ArrowLeft'?column.previousElementSibling:event.key==='ArrowRight'?column.nextElementSibling:null;
      if(adjacent){event.preventDefault();(adjacent.querySelector('[aria-pressed=true]')||adjacent.querySelector('button'))?.focus();return;}
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){
        event.preventDefault();
        const next=event.key==='ArrowUp'?event.target.previousElementSibling:event.target.nextElementSibling;
        next?.focus();
      }
    },{signal,capture:true});
    window.addEventListener('resize',position,{signal});
    document.addEventListener('scroll',position,{signal,capture:true});
  }
  window.consultPackagePicker={open,label};
})();
