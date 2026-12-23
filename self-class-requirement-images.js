(() => {
  const imageTypes = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',bmp:'image/bmp',webp:'image/webp'};
  let database;

  function openDatabase(){
    database??=new Promise((resolve,reject)=>{
      const request=indexedDB.open('smart-scheduling-order-attachments',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('images');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    }).catch(error=>{
      database=null;
      throw error;
    });
    return database;
  }

  function prepare(file,images){
    const record={name:file.name,size:file.size,type:file.type,imageId:file.imageId};
    const type=imageTypes[file.name.split('.').at(-1)?.toLowerCase()];
    if(file instanceof Blob&&type&&!record.imageId){
      record.imageId=crypto.randomUUID();
      images.set(record.imageId,file.slice(0,file.size,type));
    }
    return record;
  }

  async function writeImages(images){
    if(!images.size)return;
    const db=await openDatabase();
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('images','readwrite');
      const store=transaction.objectStore('images');
      transaction.oncomplete=resolve;
      transaction.onabort=()=>reject(transaction.error);
      for(const [id,blob] of images)store.put(blob,id);
    });
  }

  async function save(files){
    const images=new Map();
    const records=files.map(file=>prepare(file,images));
    await writeImages(images);
    return records;
  }

  function capture(file){
    const images=new Map();
    const record=prepare(file,images);
    writeImages(images).catch(()=>{delete record.imageId;});
    return record;
  }

  async function readImage(id){
    const db=await openDatabase();
    return new Promise((resolve,reject)=>{
      const request=db.transaction('images').objectStore('images').get(id);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  }

  function render(container){
    for(const image of container.querySelectorAll('img[data-self-class-image]')){
      readImage(image.dataset.selfClassImage).then(blob=>{
        if(!image.isConnected||!(blob instanceof Blob))return;
        const url=URL.createObjectURL(blob);
        image.addEventListener('load',()=>{image.hidden=false;URL.revokeObjectURL(url);},{once:true});
        image.addEventListener('error',()=>URL.revokeObjectURL(url),{once:true});
        image.src=url;
      }).catch(()=>{});
    }
  }

  let preview;
  function createPreview(){
    const dialog=document.createElement('dialog');
    dialog.className='requirement-image-preview';
    dialog.setAttribute('aria-labelledby','requirementImagePreviewTitle');
    dialog.innerHTML=`<header><h2 id="requirementImagePreviewTitle">图片预览</h2>
      <button type="button" aria-label="关闭图片预览" autofocus>×</button></header>
      <div class="requirement-image-preview-body"><p role="status"></p><img hidden></div>`;
    document.body.append(dialog);
    const title=dialog.querySelector('h2');
    const status=dialog.querySelector('[role="status"]');
    const image=dialog.querySelector('img');
    let url;
    let request=0;
    function reset(){
      request++;
      image.hidden=true;
      image.removeAttribute('src');
      if(url)URL.revokeObjectURL(url);
      url=undefined;
    }
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{if(!dialog.open)reset();});
    window.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||!dialog.open)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      dialog.close();
    },true);
    return async (id,name)=>{
      reset();
      const current=request;
      title.textContent=name||'图片预览';
      image.alt=name||'图片附件';
      status.textContent='正在加载图片…';
      status.hidden=false;
      if(!dialog.open)dialog.showModal();
      const isCurrent=()=>dialog.open&&current===request;
      try{
        const blob=await readImage(id);
        if(!isCurrent())return;
        if(!(blob instanceof Blob)){
          status.textContent='图片附件已不可用';
          return;
        }
        url=URL.createObjectURL(blob);
        image.src=url;
        await image.decode();
        if(!isCurrent())return;
        image.hidden=false;
        status.hidden=true;
      }catch{
        if(isCurrent())status.textContent='图片加载失败，请关闭后重试';
      }
    };
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-requirement-image]');
    if(!button)return;
    preview??=createPreview();
    preview(button.dataset.requirementImage,button.textContent.trim());
  });

  window.selfClassRequirementImages={save,capture,render,readImage};
})();
