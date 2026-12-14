(() => {
  const imageTypes = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',bmp:'image/bmp'};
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

  function render(container){
    for(const image of container.querySelectorAll('img[data-self-class-image]')){
      openDatabase().then(db=>{
        const request=db.transaction('images').objectStore('images').get(image.dataset.selfClassImage);
        request.onsuccess=()=>{
          if(!image.isConnected||!(request.result instanceof Blob))return;
          const url=URL.createObjectURL(request.result);
          image.addEventListener('load',()=>{image.hidden=false;URL.revokeObjectURL(url);},{once:true});
          image.addEventListener('error',()=>URL.revokeObjectURL(url),{once:true});
          image.src=url;
        };
      }).catch(()=>{});
    }
  }

  window.selfClassRequirementImages={save,capture,render};
})();
