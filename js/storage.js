import {clone,validateState,initialState,readLegacy,parseBackup} from './model.js';
export const DB_NAME='BodySculpt-v2';
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const completed=t=>new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onabort=()=>reject(t.error||new Error('Storage transaction aborted'));t.onerror=()=>{}});
export function openDatabase(factory=globalThis.indexedDB){return new Promise((resolve,reject)=>{if(!factory)return reject(new Error('IndexedDB is unavailable.'));const r=factory.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Close other Body Sculpt tabs and reload.'))})}
export class Store {
  constructor(db){this.db=db;this.state=null;this.queue=Promise.resolve()}
  async read(key){const t=this.db.transaction('data','readonly');return request(t.objectStore('data').get(key))}
  async init(legacyStorage){
    let current=await this.read('current');
    if(current){this.state=validateState(current);return this.state}
    const initial=readLegacy(legacyStorage)??initialState();
    const t=this.db.transaction('data','readwrite'),done=completed(t),os=t.objectStore('data');
    current=await request(os.get('current'));
    if(!current){os.put(initial,'current');os.put(initial,'recovery');current=initial}
    await done;this.state=validateState(current);return this.state;
  }
  run(fn){const p=this.queue.then(fn);this.queue=p.catch(()=>{});return p}
  async mutate(change,{snapshot=false}={}){
    return this.run(async()=>{
      const t=this.db.transaction('data','readwrite'),done=completed(t),os=t.objectStore('data');
      try{
        const existing=validateState(await request(os.get('current')));
        const draft=clone(existing);change(draft);draft.revision=existing.revision+1;
        const next=validateState(draft);
        if(snapshot){os.put(existing,'recovery');os.put({date:new Date().toISOString()},'recoveryMeta')}
        os.put(next,'current');await done;this.state=next;return next;
      }catch(e){try{t.abort()}catch{};await done.catch(()=>{});throw e}
    })
  }
  async replace(backup){const validated=parseBackup(backup);return this.mutate(d=>{Object.assign(d,validated)},{snapshot:true})}
  async recover(){
    return this.run(async()=>{
      const t=this.db.transaction('data','readwrite'),done=completed(t),os=t.objectStore('data');
      try{const previous=validateState(await request(os.get('recovery'))),raw=await request(os.get('current'));
        let current;try{current=validateState(raw)}catch{if(raw!==undefined)os.put(raw,'quarantine')}
        previous.revision=(current?.revision??previous.revision)+1;
        if(current){os.put(current,'recovery');os.put({date:new Date().toISOString()},'recoveryMeta')}
        os.put(previous,'current');await done;this.state=previous;return previous;
      }catch(e){try{t.abort()}catch{};await done.catch(()=>{});throw e}
    })
  }
}
