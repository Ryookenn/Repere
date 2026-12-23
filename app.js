// Router, rendering, event delegation and the one-second clock.
let page='home',lastTab='home',active='',gym=localStorage.getItem('repere.gym'),shownPage='';
// Settings are rarely visited: they live behind an icon on the home screen, not in the tab bar.
const tabs=[['home','home','Accueil'],['stats','chart','Progrès'],['history','calendar','Journal']];

function go(p){
 page=p;
 if(!toast.undo||p!=='session'){clearTimeout(toastTimer);$('#toast').className='toast';toast.undo=null}
 if(tabs.some(([id])=>id===p))lastTab=p;
 render();scrollTo(0,0);
}
function render(){
 if(!state.gyms.some(g=>g.id===gym))gym=state.gyms[0]?.id||'';
 if(['session','report'].includes(page)&&!session())page='home';
 const workout=page==='session';
 document.body.classList.toggle('in-workout',workout);
 const current=page==='report'?lastTab:page==='settings'?'home':page;
 $('#tabbar').innerHTML=tabs.map(([id,ic,label])=>btn('go',icon(ic)+'<span>'+label+'</span>',{id,cls:current===id?'on':'',attrs:current===id?'aria-current="page"':''})).join('');
 const view=page==='session'?workoutView(session()):page==='report'?reportView(session()):page==='stats'?statsView():page==='history'?journalView():page==='settings'?settingsView():homeView();
 $('#app').innerHTML=view;
 statusText();updateRest();syncWakeLock();
 const key=page+(detail?'d':'')+(editPlan!==null?'p':'')+(importer?'i'+importer.step:'');
 if(key!==shownPage){shownPage=key;animateIn('#app > section, #app > .card, #app .hero, #app .r-card, #app .stat')}
 if(page==='session')document.querySelector('.ex-chip.current')?.scrollIntoView({inline:'center',block:'nearest'});
 finishNotice='';
}

document.addEventListener('click',e=>{
 const d=$('#sheet');
 if(e.target===d){closeSheet();return}
 const el=e.target.closest('[data-act]');if(!el)return;
 if(Date.now()-swipeGuard.t<450&&el.closest('.set-row')?.dataset.row===swipeGuard.row)return;
 const act=el.dataset.act,id=el.dataset.id||'';
 if(act==='seg'){const key=el.dataset.key;(K[key]||K[key.split(':')[0]])?.(id,key);return}
 if(act==='closeSheet'){closeSheet();return}
 if(act==='toastUndo'){const fn=toast.undo;$('#toast').className='toast';toast.undo=null;fn?.();return}
 if(act==='go'){if(id==='stats'&&page==='stats'&&detail){detail=null;returnTo=null}if(id!=='settings'){editPlan=null;importer=null}if(id==='stats')returnTo=null;go(id);return}
 if(act==='miniRest'){const s=state.sessions.find(t=>t.id===localStorage.getItem('onemore.timerOwner'));if(s){active=s.id;focusItem(s,position(s))}return}
 const fn=A[act];
 if(fn){
  // Menu items act on the current page: close their sheet first.
  if(el.closest('#sheet')&&!act.startsWith('kp')&&!['pickEx','newExercise','pickToggle','pickDone','progColor','progDay','progRotation'].includes(act))closeSheet();
  fn(id,el,e);
 }
});
document.addEventListener('change',e=>{const key=e.target.dataset.key;if(key)(K[key]||K[key.split(':')[0]])?.(e.target.value,key)});
document.addEventListener('input',e=>{
 if(e.target.dataset.filter!=='pick')return;
 const q=e.target.value.trim().toLowerCase();
 document.querySelectorAll('.pick-list .list-row').forEach(r=>{r.hidden=q&&!r.dataset.name.includes(q)});
 document.querySelectorAll('.pick-list h3').forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&n.tagName!=='H3'){if(!n.hidden)any=true;n=n.nextElementSibling}h.hidden=!any});
});
$('#sheetBody').addEventListener('submit',e=>{
 e.preventDefault();
 const values=Object.fromEntries(new FormData(e.target));
 const fn=sheetSubmit;sheetSubmit=null;sheetClose=null;closeSheet();
 Promise.resolve(fn?.(values)).catch(err=>toast(esc(err.message),{kind:'warn'}));
});
// Escape or a tap outside closes the sheet natively; a sheet reopened meanwhile keeps its handlers.
$('#sheet').addEventListener('close',()=>{if($('#sheet').open)return;const fn=sheetClose;sheetClose=null;sheetSubmit=null;fn?.()});

let lastRestEnd=0;
function tick(){
 const end=Number(localStorage.getItem('repere.timer'))||0;
 if(end&&end<=Date.now()&&lastRestEnd!==end){
  lastRestEnd=end;
  if(Date.now()-end<5000&&document.visibilityState==='visible'){haptic([30,60,30]);toast(icon('timer')+' Repos terminé · c’est reparti !',{kind:'ok'})}
  localStorage.removeItem('repere.timer');
 }
 updateRest();
 const el=$('#elapsed'),s=session();
 if(el&&s)el.textContent=elapsedLabel(s);
}
setInterval(tick,1000);
// Reopening the app during a workout goes straight back to it.
for(const k of Object.keys(localStorage))if(k.startsWith('onemore.restAlert.'))localStorage.removeItem(k);
{
 const live=state.sessions.filter(s=>!s.done&&s.date===today()).sort((a,b)=>b.created-a.created)[0];
 const last=live?Math.max(live.created||0,...live.items.flatMap(x=>x.sets.map(r=>r.validatedAt||0))):0;
 if(live&&Date.now()-last<3*3600e3){active=live.id;gym=live.gym;page='session'}
}
render();tick();sync();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();sync()}syncWakeLock()});
if('serviceWorker' in navigator){
 // A new version takes over at once: reload when no sheet is open, so nothing typed is lost.
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!$('#sheet').open)location.reload()});
 navigator.serviceWorker.register('./sw.js').catch(console.error);
}
