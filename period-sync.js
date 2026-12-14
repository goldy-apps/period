/* Account-scoped Period sync. Requires deployed owner-only Firestore rules. */
(()=>{'use strict';
function mergePeriodData(base,local,remote,defaults){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const clean=r=>({id:String(r.id),start:r.start,end:r.end||'',flow:r.flow||'',pain:r.pain||'',notes:r.notes||''});
 const map=d=>new Map((d?.records||[]).map(r=>[r.id,clean(r)]));
 const bm=map(base),lm=map(local),rm=map(remote),result=[],conflicts=[];
 for(const id of new Set([...bm.keys(),...lm.keys(),...rm.keys()])){
  const b=bm.get(id),l=lm.get(id),r=rm.get(id);
  let v;
  if(eq(l,r))v=l;else if(eq(l,b))v=r;else if(eq(r,b))v=l;
  else if(!base&&l&&!r)v=l;else if(!base&&!l&&r)v=r;
  else{conflicts.push(id);continue}
  if(v)result.push(v);
 }
 const unique=new Map();
 for(const r of result.sort((a,b)=>a.id.localeCompare(b.id))){
  const prev=unique.get(r.start);if(!prev){unique.set(r.start,r);continue}
  const {id:ai,...ar}=prev,{id:bi,...br}=r;
  if(!eq(ar,br))conflicts.push(r.start);
  else if(bm.has(r.id)&&!bm.has(prev.id))unique.set(r.start,r);
 }
 const settings={};
 for(const k of Object.keys(defaults)){
  const b=base?.settings?.[k]??defaults[k],l=local.settings?.[k]??defaults[k],r=remote?.settings?.[k]??defaults[k];
  if(!remote)settings[k]=l;else if(l===r||r===b)settings[k]=l;else if(l===b)settings[k]=r;else conflicts.push('settings:'+k);
 }
 const records=[...unique.values()].sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
 return {value:{records,settings},conflicts};
}
const defaults={cycle:28,duration:5,minCycle:24,maxCycle:38,minPeriod:3,maxPeriod:8};
const clone=v=>JSON.parse(JSON.stringify(v)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const storageKey=uid=>'goldy.period.cloud.v1:'+uid;
let uid=null,env=null,seen=null,db=null,fs=null,auth=null,epoch=0,timer=null,running=false,status='guest',detail='',queued=false,active=false;
const store=()=>window.GoldyPeriodData;
function report(s,d=''){status=s;detail=d;store()?.statusChanged();}
function write(next){const k=storageKey(uid),old=localStorage.getItem(k);if(old!==seen)throw Error('stale-tab');const raw=JSON.stringify(next);localStorage.setItem(k,raw);seen=raw;env=next}
function valid(v){if(!v||!Array.isArray(v.records)||!v.settings)throw Error('invalid-data');const ids=new Set();for(const r of v.records){if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||!store().valid(r.start)||(r.end&&(!store().valid(r.end)||r.end<r.start)))throw Error('invalid-record');ids.add(r.id)}for(const k of Object.keys(defaults))if(!Number.isInteger(v.settings[k])||v.settings[k]<1||v.settings[k]>365)throw Error('invalid-settings');return v}
function schedule(delay=350){clearTimeout(timer);if(uid&&env?.enabled&&active)timer=setTimeout(()=>void sync(),delay)}
function switchUser(user){
 const next=user?.emailVerified?user.uid:null;
 if(next===uid){if(next&&env?.enabled)schedule();return}
 epoch++;clearTimeout(timer);uid=next;env=null;seen=null;active=false;
 if(!next){store()?.guest();report(user?'unverified':'guest');return}
 try{seen=localStorage.getItem(storageKey(next));env=seen?JSON.parse(seen):{enabled:false,base:null,data:{records:[],settings:clone(defaults)}};
 valid(env.data);if(env.base)valid(env.base);active=true;store().account(clone(env.data));report(env.enabled?'pending':'consent');if(env.enabled)schedule(0)
 }catch(e){active=false;store()?.account({records:[],settings:clone(defaults)});report('error',e.message)}
}
function enable(includeGuest){
 if(!uid||!env||!active)return false;
 try{let data=env.data;if(includeGuest){const g=store().guestData();const m=mergePeriodData(null,data,g,defaults);if(m.conflicts.length){report('conflict','本机与账号记录有冲突 / Local and account records conflict');return false}data=m.value}
 write({...env,enabled:true,data});store().account(clone(data));report('pending');schedule(0);return true
 }catch(e){report('error',e.message);return false}
}
function save(records,settings){
 if(!uid)return null;
 if(!active||!env)return false;
 try{write({...env,data:valid(clone({records,settings}))});report(env.enabled?'pending':'consent');schedule();return true}catch(e){report('error',e.message);return false}
}
async function sync(){
 if(!uid||!env?.enabled||!active)return;if(running){queued=true;return}
 if(!navigator.onLine){report('offline');return}
 const u=uid,g=epoch,alive=()=>uid===u&&epoch===g&&auth?.currentUser?.uid===u&&auth.currentUser.emailVerified;
 running=true;queued=false;let watchdog=setTimeout(()=>{if(alive())report('timeout')},20000);
 try{
  if(!fs||!db)throw Error('cloud-not-ready');
  if(localStorage.getItem(storageKey(u))!==seen)throw Error('stale-tab');
  const snap=clone(env.data),base=clone(env.base),ref=fs.doc(db,'goldyPeriodV1',u);
  report('syncing');
  const committed=await fs.runTransaction(db,async tx=>{
   if(!alive())throw Error('account-changed');
   const d=await tx.get(ref);if(!alive())throw Error('account-changed');
   if(localStorage.getItem(storageKey(u))!==seen)throw Error('stale-tab');
   const remote=d.exists()?valid(JSON.parse(d.data().value)):null;
   if(base&&!remote)throw Error('cloud-missing');
   const m=mergePeriodData(base,snap,remote,defaults);if(m.conflicts.length)throw Object.assign(Error('merge-conflict'),{conflicts:m.conflicts});
   valid(m.value);const value=JSON.stringify(m.value);if(new TextEncoder().encode(value).length>800000)throw Error('size-limit');
   if(!remote||!eq(remote,m.value))tx.set(ref,{value,revision:(d.data()?.revision||0)+1,updatedAt:fs.serverTimestamp()});
   return m.value
  });
  if(!alive())return;
  const next=mergePeriodData(snap,env.data,committed,defaults);
  if(next.conflicts.length){report('conflict');return}
  write({...env,data:next.value,base:committed});
  store().remote(clone(next.value));report(eq(next.value,committed)?'synced':'pending');if(!eq(next.value,committed))queued=true;
 }catch(e){if(alive())report(!navigator.onLine?'offline':e.conflicts?'conflict':'error',e.code||e.message)}
 finally{clearTimeout(watchdog);running=false;if(queued||epoch!==g)schedule(0)}
}
window.GoldyPeriodSync={connect(app,a,sdk){auth=a; sdk.onIdTokenChanged(a,u=>switchUser(u),()=>report('error','auth'));import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js').then(f=>{fs=f;db=f.getFirestore(app);schedule(0)}).catch(()=>report('error','cloud-sdk'))},refreshUser(){switchUser(auth?.currentUser)},save,enable,sync,info:()=>({uid,enabled:!!env?.enabled,status,detail}),isAccount:()=>!!uid};
window.addEventListener('online',()=>schedule(0));window.addEventListener('focus',()=>schedule(0));document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(0)});
window.addEventListener('storage',e=>{if(uid&&e.key===storageKey(uid)&&e.newValue!==seen)report('error','stale-tab')});
setInterval(()=>{if(!document.hidden&&navigator.onLine)schedule(0)},60000);
})();
