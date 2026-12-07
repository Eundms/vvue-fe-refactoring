// The schedule id and date also identify visits that have no occurrence id yet.
export function visitDraftKey(userId:number, coupleId:number, scheduleId:number, date:string) {
  return [userId,coupleId,scheduleId,date].join(':');
}

let connection:Promise<IDBDatabase> | undefined;
export function openDraftStore() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('vvue-private-memory-drafts',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();connection=undefined;};
        resolve(db);
      };
    }).catch(error=>{connection=undefined;throw error;});
  }
  return connection;
}

export function draftTransaction<T>(db:IDBDatabase, mode:IDBTransactionMode,
    operation:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T> {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('drafts',mode);
    const request=operation(tx.objectStore('drafts'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error ?? request.error);
    tx.onerror=()=>reject(tx.error ?? request.error);
  });
}
