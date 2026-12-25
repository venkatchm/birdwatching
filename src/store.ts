import type { Species } from './sim/optics'
import { decide, type Decision, type Photograph, type RecordEntry } from './sim/journal'

export class LocalJournal{
  private db:Promise<IDBDatabase>
  constructor(){
    this.db=new Promise((resolve,reject)=>{
      const request=indexedDB.open('pallikaranai.firstlight',1)
      request.onupgradeneeded=()=>request.result.createObjectStore('sightings',{keyPath:'key'})
      request.onsuccess=()=>{
        const db=request.result
        db.onversionchange=()=>db.close()
        resolve(db)
      }
      request.onerror=()=>reject(request.error)
      request.onblocked=()=>reject(new Error('Database is open in an older tab'))
    })
  }

  async list(){
    const db=await this.db
    return new Promise<RecordEntry[]>((resolve,reject)=>{
      const records=db.transaction('sightings','readonly').objectStore('sightings').getAll()
      records.onsuccess=()=>resolve((records.result as RecordEntry[]).sort((a,b)=>b.taken-a.taken))
      records.onerror=()=>reject(records.error)
    })
  }

  // Includes the duplicate check in the same transaction as the write.
  // Simultaneous tabs can only confirm a particular encounter once.
  async save(shot:Photograph,guess:Species|null){
    const db=await this.db
    return new Promise<Decision>((resolve,reject)=>{
      const tx=db.transaction('sightings','readwrite')
      const store=tx.objectStore('sightings')
      // An unidentified exposure never replaces a record. Use the store's
      // unique key directly so navigation cannot interrupt a read callback
      // before we queue the photograph. A duplicate leaves the first JPEG
      // and any subsequent identification or notes intact.
      if(guess===null){
        const result=decide(shot,null)
        if(result.kind!=='saved'){resolve(result);return}
        store.add(result.record)
        tx.oncomplete=()=>resolve(result)
        tx.onabort=()=>tx.error?.name==='ConstraintError'?resolve({kind:'duplicate'}):reject(tx.error)
        tx.commit?.()
        return
      }
      const request=store.get(shot.key)
      let decision:Decision
      request.onsuccess=()=>{
        decision=decide(shot,guess,request.result)
        if(decision.kind==='saved')store.put(decision.record)
      }
      tx.oncomplete=()=>resolve(decision)
      tx.onabort=()=>reject(tx.error)
    })
  }
  async annotate(key:string,note:string){
    const db=await this.db
    return new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('sightings','readwrite'),store=tx.objectStore('sightings')
      const request=store.get(key)
      request.onsuccess=()=>{
        if(request.result)store.put({...request.result,note:note.trim().slice(0,600)})
        else tx.abort()
      }
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(tx.error)
    })
  }
}
export function preference(key:string,value?:string){
  try{
    const k='firstLight.'+key
    if(value!==undefined)localStorage.setItem(k,value)
    return localStorage.getItem(k)
  }catch{return null}
}
