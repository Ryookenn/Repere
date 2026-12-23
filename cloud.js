// Cloud sync. Nothing is ever thrown away: when the online notebook and this device both changed,
// the two versions are merged item by item (sessions, exercises, gyms…) against the last common version.
const cfg=window.REPERE_CONFIG;
const configured=Boolean(cfg.url&&cfg.key);
const storageKey='repere.carnet.v1',stampKey='repere.carnet.stamp',safetyKey='onemore.safety';
let box=JSON.parse(localStorage.getItem(storageKey)||'null')||{state:seed(),rev:0,dirty:false,owner:null};
let state=migrateCarnet(box.state), token=JSON.parse(localStorage.getItem('repere.auth')||'null');
// `conflict` is kept for older views: merges make it obsolete, it stays false.
let busy=false, conflict=false, cloudError='', job;
let myStamp=localStorage.getItem(stampKey)||'',shared=clone(state);

function clone(o){return o==null?o:JSON.parse(JSON.stringify(o))}
// Key order differs once the notebook went through Postgres (jsonb): compare canonically.
function stable(o){
 if(Array.isArray(o))return '['+o.map(stable).join(',')+']';
 if(o&&typeof o==='object')return '{'+Object.keys(o).sort().filter(k=>o[k]!==undefined).map(k=>JSON.stringify(k)+':'+stable(o[k])).join(',')+'}';
 return JSON.stringify(o??null);
}
const same=(a,b)=>stable(a)===stable(b);
const okSets=s=>(s?.items||[]).reduce((n,x)=>n+x.sets.filter(r=>r.ok).length,0);
// When both sides edited the same session, keep the more complete one.
function preferSession(l,r){
 if(!!r.done!==!!l.done)return r.done?r:l;
 return okSets(r)>okSets(l)?r:l;
}
function mergeList(base,local,remote,key,prefer){
 const map=a=>new Map((a||[]).map(o=>[key(o),o]));
 const B=map(base),L=map(local),R=map(remote),out=[];
 const ids=[...L.keys(),...[...R.keys()].filter(k=>!L.has(k))];
 for(const id of ids){
  const b=B.get(id),l=L.get(id),r=R.get(id);
  if(l&&r){out.push(same(l,r)||same(r,b)?l:same(l,b)?r:prefer?prefer(l,r):l);continue}
  const only=l||r;
  // Present on one side only: dropped if the other side deleted it unchanged, kept otherwise.
  if(b&&same(only,b))continue;
  out.push(only);
 }
 return out;
}
const listKeys={programs:o=>o.id,gyms:o=>o.id,ex:o=>o.id,sessions:o=>o.id,agenda:o=>o.id,pins:o=>o.ex+'|'+o.mode+'|'+o.gym};
function mergeCarnet(base,local,remote){
 base=migrateCarnet(clone(base)||{programs:[]});migrateCarnet(local);migrateCarnet(remote);
 const out={};
 for(const k of new Set([...Object.keys(local||{}),...Object.keys(remote||{})])){
  if(listKeys[k])out[k]=mergeList(base[k],local[k],remote[k],listKeys[k],k==='sessions'?preferSession:null);
  else out[k]=same(local[k],base[k])&&k in remote?clone(remote[k]):clone(local[k]);
 }
 return out;
}
// The last three local versions replaced by a merge stay on the device, just in case.
function keepSafety(reason){
 try{
  const list=JSON.parse(localStorage.getItem(safetyKey)||'[]');
  list.unshift({at:Date.now(),reason,state});
  localStorage.setItem(safetyKey,JSON.stringify(list.slice(0,3)));
 }catch(e){}
}
function useState(next){migrateCarnet(next);box.state=next;state=next}
// Several copies of the app can be open (tabs, a page restored from the background):
// before writing, take in what another copy saved meanwhile instead of overwriting it.
function adoptStored(){
 const stamp=localStorage.getItem(stampKey)||'';
 if(stamp===myStamp)return false;
 const stored=JSON.parse(localStorage.getItem(storageKey)||'null');
 myStamp=stamp;
 if(!stored)return false;
 if(stored.owner&&box.owner&&stored.owner!==box.owner)return false;
 const mine=box,merged=mergeCarnet(shared,state,stored.state);
 const newer=(stored.rev||0)>=(mine.rev||0)?stored:mine;
 box={...stored,rev:newer.rev,base:newer.base,lastSync:Math.max(stored.lastSync||0,mine.lastSync||0),dirty:!!(stored.dirty||mine.dirty)||!same(merged,stored.state),state:merged};
 state=merged;shared=clone(merged);
 if(box.dirty)queueSync();
 return true;
}
function persist(){
 adoptStored();
 myStamp=Date.now()+'-'+Math.random().toString(36).slice(2,8);
 localStorage.setItem(storageKey,JSON.stringify(box));
 localStorage.setItem(stampKey,myStamp);
 shared=clone(state);
}
function refreshFromStorage(){if(adoptStored()&&typeof render==='function'&&!$('#sheet')?.open)render()}
function synced(){box.lastSync=Date.now();persist()}
function changed(){box.dirty=true;persist();queueSync();statusText()}
function queueSync(){clearTimeout(job);job=setTimeout(sync,800)}
function keepToken(t){token=t;if(t)localStorage.setItem('repere.auth',JSON.stringify(t));else localStorage.removeItem('repere.auth')}
async function call(path,options={},access=null){
 const res=await fetch(cfg.url.replace(/\/$/,'')+path,{...options,headers:{apikey:cfg.key,'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{}),...options.headers}});
 if(!res.ok){const err=new Error('Supabase '+res.status);err.status=res.status;throw err}
 return res.status===204?null:JSON.parse((await res.text())||'null');
}
async function login(email,password){
 const t=await call('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
 if(box.owner&&box.owner!==t.user.id)throw Error('Cet appareil contient le carnet d’un autre compte.');
 keepToken(t);box.owner=t.user.id;persist();await sync();
}
async function access(){if(token.expires_at*1000<Date.now()+60000)keepToken(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:token.refresh_token})}));return token.access_token}
const redraw=()=>{if(typeof render==='function'&&!$('#sheet')?.open)render()};
async function sync(){
 if(!configured||!token||!navigator.onLine||busy)return;
 busy=true;cloudError='';statusText();
 try{
  adoptStored();
  const jwt=await access(),path='/rest/v1/repere_carnets',filter='?owner_id=eq.'+token.user.id;
  for(let attempt=0;attempt<4;attempt++){
   const [remote]=await call(path+filter+'&select=carnet,revision',{},jwt);
   if(remote&&remote.revision!==box.rev){
    if(!box.dirty){useState(remote.carnet);box.rev=remote.revision;box.base=clone(remote.carnet);synced();redraw();return}
    // Both sides changed: merge, then push the merged notebook.
    keepSafety('fusion');
    const merged=mergeCarnet(box.base,state,remote.carnet);
    useState(merged);box.rev=remote.revision;box.base=clone(remote.carnet);
    box.dirty=!same(merged,remote.carnet);persist();redraw();
    if(!box.dirty){synced();return}
   }
   if(!box.dirty&&remote){synced();return}
   const snapshot=JSON.stringify(state),rev=box.rev+1;
   const data={carnet:JSON.parse(snapshot),revision:rev};
   if(!remote)data.owner_id=token.user.id;
   let result;
   try{result=await call(remote?path+filter+'&revision=eq.'+box.rev:path,{method:remote?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(data)},jwt)}
   catch(e){if(e.status===409)continue;throw e}
   if(!result?.length)continue; // someone wrote first: fetch again and merge
   box.rev=rev;box.base=JSON.parse(snapshot);box.dirty=JSON.stringify(state)!==snapshot;synced();if(box.dirty)queueSync();
   return;
  }
  cloudError='La synchronisation n’a pas abouti, nouvel essai bientôt.';queueSync();
 }catch(e){cloudError=e.message}finally{busy=false;statusText();if(page==='settings'&&!$('#sheet')?.open)render()}
}
window.addEventListener('online',()=>sync());window.addEventListener('offline',()=>statusText());
window.addEventListener('storage',e=>{if(e.key===stampKey)refreshFromStorage()});
window.addEventListener('pageshow',()=>{refreshFromStorage();sync()});
window.addEventListener('focus',()=>refreshFromStorage());
