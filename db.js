const DB_NAME = 'GPTrainerDB_v2';
const DB_VERSION = 1;
let DB;

function openDB(){ return new Promise((res, rej)=>{
  const rq = indexedDB.open(DB_NAME, DB_VERSION);
  rq.onupgradeneeded = (e)=>{
    const db = e.target.result;
    if(!db.objectStoreNames.contains('users')) db.createObjectStore('users', {keyPath:'id'});
    if(!db.objectStoreNames.contains('workouts')) db.createObjectStore('workouts', {keyPath:'id', autoIncrement:true});
    if(!db.objectStoreNames.contains('challenges')) db.createObjectStore('challenges', {keyPath:'id'});
  };
  rq.onsuccess = (e)=>{ DB = e.target.result; res(DB); };
  rq.onerror = (e)=> rej(e);
}); }

function put(store, item){ return new Promise((res,rej)=>{
  const tx = DB.transaction(store,'readwrite'); const os = tx.objectStore(store);
  const rq = os.put(item);
  rq.onsuccess = ()=> res(rq.result); rq.onerror = rej;
}); }

function add(store, item){ return new Promise((res,rej)=>{
  const tx = DB.transaction(store,'readwrite'); const os = tx.objectStore(store);
  const rq = os.add(item);
  rq.onsuccess = ()=> res(rq.result); rq.onerror = rej;
}); }

function getAll(store){ return new Promise((res,rej)=>{
  const tx = DB.transaction(store,'readonly'); const os = tx.objectStore(store);
  const rq = os.getAll();
  rq.onsuccess = ()=> res(rq.result); rq.onerror = rej;
}); }

function get(store, key){ return new Promise((res,rej)=>{
  const tx = DB.transaction(store,'readonly'); const os = tx.objectStore(store);
  const rq = os.get(key);
  rq.onsuccess = ()=> res(rq.result); rq.onerror = rej;
}); }
