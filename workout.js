// Live workout: one exercise at a time, every set visible, values prefilled from the last visit.
const session=()=>state.sessions.find(s=>s.id===active);
const exercise=id=>state.ex.find(e=>e.id===id)||{id,name:'Exercice supprimé',muscle:'',kind:'machine'};
const gymName=id=>state.gyms.find(g=>g.id===id)?.name||'Salle';
let undoSet=null,freshSet={key:'',t:0};

// Next program in the rotation, after the last real session of a rotation program.
function nextPlan(){
 const rot=rotationProgs();if(!rot.length)return activeProgs()[0]?.id??-1;
 const last=doneSessions('all',true).filter(s=>rot.some(p=>p.id===s.plan)).at(-1);
 if(!last)return rot[0].id;
 return rot[(rot.findIndex(p=>p.id===last.plan)+1)%rot.length].id;
}
// Per-program settings of an exercise (planned sets, rep range, rest), when the session follows a program.
function progEntry(s,x){return prog(s?.plan)?.ex.find(e=>e.id===x.ex)}
function restFor(s,x){return progEntry(s,x)?.rest??exercise(x.ex).rest??state.rest}
function rangeLabel(en){return en?.min&&en?.max?en.min+'–'+en.max+' rép.':en?.max?'jusqu’à '+en.max+' rép.':''}
// A bodyweight exercise keeps the variant (assisted, weighted) used the last time.
function lastMode(id){
 const kind=exercise(id).kind;if(kind!=='pdc')return baseMode(exercise(id));
 const last=doneSessions().reverse().flatMap(s=>s.items).find(x=>x.ex===id&&x.sets.some(r=>r.ok));
 return last?.mode||'pdc';
}
function newItem(id){return {id:uid(),ex:id,mode:lastMode(id),sets:[emptySet()]}}
function previous(s,x){return performances(state,s.gym,x.ex,x.mode).filter(p=>p.s.id!==s.id&&(p.s.date<s.date||(p.s.date===s.date&&p.s.created<s.created))).at(-1)}
function targetSets(s,x){return +progEntry(s,x)?.sets||previous(s,x)?.rows.length||3}
function loadStep(s,x){return Number(exercise(x.ex).steps?.[s.gym])||(exercise(x.ex).kind==='haltère'?1:2.5)}
// The "One More" goal: one more rep on the weakest set, or the next load once every set reaches the top of the range.
function topReps(x,s=session()){return Number(progEntry(s,x)?.max)||Number(exercise(x.ex).top)||(x.mode==='charge'||x.mode==='lest'?12:10)}
function oneMoreGoal(s,x){
 const prev=previous(s,x);if(!prev||s.done)return null;
 const rows=prev.rows,top=topReps(x,s),m=x.mode;
 if(m==='pdc'){const j=rows.reduce((b,r,k)=>+r.reps<+rows[b].reps?k:b,0);return {j,reps:+rows[j].reps+1,short:'+1 rép. · série '+(j+1),text:'Série '+(j+1)+' : <b>'+(+rows[j].reps+1)+' rép.</b>'}}
 const key=m==='aide'?Math.min(...rows.map(r=>+r.kg)):Math.max(...rows.map(r=>+r.kg));
 const at=rows.map((r,k)=>({r,k})).filter(o=>+o.r.kg===key);
 if(at.length===rows.length&&at.every(o=>+o.r.reps>=top)){
  const step=loadStep(s,x),next=m==='aide'?Math.max(0,key-step):key+step;
  return {j:-1,load:next,short:(m==='aide'?'aide ':'')+fmt(next)+' kg',text:(m==='aide'?'Réduis l’aide à ':'Passe à ')+'<b>'+fmt(next)+' kg</b>'+(m==='aide'?'':' · tu as fait '+top+' rép. partout')};
 }
 const low=at.filter(o=>+o.r.reps<top).sort((a,b)=>+a.r.reps-+b.r.reps||a.k-b.k)[0]||at[0];
 return {j:low.k,reps:+low.r.reps+1,short:'+1 rép. · série '+(low.k+1),text:'Série '+(low.k+1)+' : <b>'+(+low.r.reps+1)+' rép.</b> à '+fmt(key)+' kg'};
}
// Planned rows appear once per item so the whole exercise is visible from the start.
function ensureSets(s,x){
 if(s.done||x.planned)return;
 x.planned=true;
 if(x.sets.some(r=>r.ok))return;
 while(x.sets.length<targetSets(s,x))x.sets.push(emptySet());
}
function position(s){
 const saved=localStorage.getItem('onemore.exercise.'+s.id);
 const index=s.items.findIndex(item=>item.id===saved);
 return index<0?0:index;
}
function setPosition(s,i){if(s.items[i])localStorage.setItem('onemore.exercise.'+s.id,s.items[i].id)}

// Suggested values stay virtual until edited or validated: they never enter statistics.
function recommendation(s,x,j){
 const rows=previous(s,x)?.rows||[];
 const k=x.sets.slice(0,j).findLastIndex(r=>r.ok||r.edited),mine=x.sets[k];
 const ref=rows[j]||mine||rows.at(-1)||emptySet();
 // A load changed earlier in this session carries forward to the next sets.
 if(mine&&rows[j]&&x.mode!=='pdc'&&+mine.kg!==+(rows[k]?.kg??mine.kg))return {kg:mine.kg,reps:ref.reps};
 return ref;
}
function displayedSet(s,x,j){
 const row=x.sets[j];
 if(!s.done&&!row.ok&&!row.edited&&row.kg===''&&row.reps===''){
  // Prefilled with the previous visit to this gym; the One More target stays a hint above.
  const ref=recommendation(s,x,j);
  return {kg:x.mode==='pdc'?'':ref.kg,reps:ref.reps,ok:false,virtual:true};
 }
 return row;
}
function materialize(s,x,j){
 const {virtual,...row}=displayedSet(s,x,j);
 Object.assign(x.sets[j],row,{edited:true});
 return x.sets[j];
}

function start(idx,{first=0,date=null}={}){
 if(!state.gyms.length)return A.addGym();
 const s={id:uid(),gym,plan:idx,date:date||today(),created:Date.now(),done:false,items:progEx(idx).map(newItem)};
 state.sessions.push(s);active=s.id;
 s.items.forEach(x=>ensureSets(s,x));
 if(s.items[first]){s.items[first].started=true;setPosition(s,first)}
 changed();go('session');
}
function focusItem(s,i){
 if(!s.items[i])return;
 if(!s.done&&!s.items[i].started){s.items[i].started=true;changed()}
 ensureSets(s,s.items[i]);setPosition(s,i);
 go('session');
}

function elapsedLabel(s){
 if(s.done||s.date!==today())return '';
 const sec=Math.max(0,Math.floor((Date.now()-s.created)/1000));
 if(sec>6*3600)return '';
 const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),ss=sec%60;
 return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(ss).padStart(2,'0');
}
function itemState(x){
 const ok=x.sets.filter(r=>r.ok).length;
 if(x.finished&&ok)return 'done';
 if(ok&&x.sets.every(r=>r.ok))return 'done';
 return ok?'partial':'todo';
}

// The record is only worth showing when the last visit came close to it.
function nearRecord(rows,record,m,step){
 const b=bestSet(rows,m);if(!b)return false;
 if(m==='pdc')return +b.reps>=+record.reps-2;
 if(m==='aide')return +b.kg<=+record.kg+step;
 return +b.kg>=+record.kg-step;
}
function workoutView(s){
 if(!s.items.length)return workoutEmpty(s);
 const i=Math.min(position(s),s.items.length-1),x=s.items[i],e=exercise(x.ex);
 ensureSets(s,x);
 const prev=previous(s,x),hist=performances(state,s.gym,x.ex,x.mode).filter(p=>p.s.id!==s.id);
 const record=bestSet(hist.flatMap(p=>p.rows),x.mode);
 const elapsed=elapsedLabel(s);
 const top='<header class="wk-top">'+iconBtn('leaveWorkout','left','Revenir à l’accueil',{cls:'ghost'})+
  btn('sessionSheet','<span class="wk-title">'+esc(planName(s.plan))+icon('down','tiny')+'</span><small>'+(s.done?'Modification · '+shortDate(s.date):s.date!==today()?'Saisie · '+shortDate(s.date):esc(gymName(s.gym)))+(elapsed?' · <time id="elapsed">'+elapsed+'</time>':'')+'</small>',{cls:'wk-center'})+
  btn('finish',s.done?'Enregistrer':'Terminer',{cls:'pill-btn'})+'</header>';
 const strip='<nav class="ex-strip" aria-label="Exercices de la séance">'+s.items.map((item,k)=>{
  const st=itemState(item),n=item.sets.filter(r=>r.ok).length;
  return btn('focus','<span class="dot">'+(st==='done'?icon('check'):k+1)+'</span><span>'+esc(exercise(item.ex).name)+'</span>'+(st==='partial'?tally(n,{cls:'chip-tally'}):''),{id:k,cls:'ex-chip '+st+(k===i?' current':''),attrs:k===i?'aria-current="step"':''});
 }).join('')+btn('addItem',icon('plus'),{cls:'ex-chip add',aria:'Ajouter un exercice'})+'</nav>';
 const variant=e.kind==='pdc'?segmented('mode:'+i,[['pdc','Poids du corps'],['lest','Lesté'],['aide','Assisté']],x.mode,'small'):'';
 const goal=oneMoreGoal(s,x);
 const hints=[goal?'<span class="goal">'+tallyMini()+'<span>One more · '+goal.text+'</span></span>':'',prev?'':'<span>'+icon('target','tiny')+'Première fois ici : tes valeurs deviendront ta référence.</span>',
  record&&prev&&nearRecord(prev.rows,record,x.mode,loadStep(s,x))?'<span>'+icon('trophy','tiny')+'Record à portée : <b>'+setText(record,x.mode)+'</b></span>':''].join('');
 const pending=x.sets.findIndex(r=>!r.ok);
 const kgLabel=x.mode==='pdc'?'':x.mode==='aide'?'Aide kg':x.mode==='lest'?'Lest kg':e.kind==='haltère'?'kg / main':'kg';
 const rows=x.sets.map((r,j)=>setRow(s,x,i,j,prev,j===pending,goal?.j===j)).join('');
 const table='<div class="sets'+(x.mode==='pdc'?' no-kg':'')+'"><div class="sets-head"><span>Série</span><span>Précédent</span>'+(x.mode==='pdc'?'':'<span>'+kgLabel+'</span>')+'<span>Rép.</span><span class="sr">Valider</span></div>'+rows+'</div>';
 const card='<section class="ex-card" id="exPanel"><div class="ex-head">'+thumb(x.ex,'lg')+'<div class="ex-title"><small>'+esc(e.muscle)+(rangeLabel(progEntry(s,x))?' · '+rangeLabel(progEntry(s,x)):'')+(x.mode!==baseMode(e)?' · '+modes[x.mode]:'')+'</small>'+btn('chart','<h1>'+esc(e.name)+'</h1>'+icon('chart','tiny'),{id:i,cls:'ex-name',aria:'Voir la progression de '+esc(e.name)})+tally(x.sets.filter(r=>r.ok).length,{cls:'ex-tally',fresh:freshSet.key.startsWith(i+',')&&Date.now()-freshSet.t<800?x.sets.filter(r=>r.ok).length-1:-1})+'</div>'+iconBtn('exMenu','more','Options de l’exercice',{id:i,cls:'soft'})+'</div>'+variant+'<div class="hints">'+hints+'</div>'+table+(!s.done&&!localStorage.getItem('onemore.swiped')&&pending>=0?'<p class="swipe-tip">'+icon('right','tiny')+'Glisse une série vers la droite pour la valider</p>':'')+(pending<0&&x.sets.length&&!s.done?btn('addSet','<span>Une de plus ?</span>'+icon('plus'),{id:i,cls:'add-set one-more'}):btn('addSet',icon('plus')+'Ajouter une série',{id:i,cls:'add-set'}))+'</section>';
 const nextIdx=s.items.findIndex((item,k)=>k>i&&itemState(item)!=='done');
 const anyNext=nextIdx>=0?nextIdx:s.items.findIndex((item,k)=>k!==i&&itemState(item)!=='done');
 const allDone=pending<0&&x.sets.length>0;
 let foot;
 if(s.done)foot=btn('finish',icon('check')+'Enregistrer les modifications',{cls:'primary wide'});
 else if(anyNext>=0)foot=btn('nextItem',(allDone?'':'<small>Passer à</small>')+'<span>'+(allDone?'Exercice suivant · ':'')+esc(exercise(s.items[anyNext].ex).name)+'</span>'+icon('right'),{id:anyNext,cls:(allDone?'primary':'secondary')+' wide next-btn'});
 else foot=btn('finish',icon('flame')+'Terminer la séance',{cls:allDone?'primary wide':'secondary wide'});
 return top+strip+card+'<div class="wk-foot">'+restPill(s)+foot+'</div>';
}
function setRow(s,x,i,j,prev,current,goal){
 const r=displayedSet(s,x,j),ref=prev?.rows[j];
 const cls='set-row'+(r.ok?' ok':'')+(current?' current':'')+(r.virtual?' virtual':'')+(freshSet.key===i+','+j&&Date.now()-freshSet.t<800?' fresh':'');
 const cell=(key,val)=>'<button type="button" class="cell" data-act="cell" data-id="'+i+','+j+','+key+'" aria-label="'+(key==='kg'?'Charge':'Répétitions')+' série '+(j+1)+'">'+(val===''||val==null?'<span class="empty">–</span>':fmt(val))+'</button>';
 return '<div class="'+cls+'" data-row="'+i+','+j+'"><span class="set-n">'+(j+1)+(goal&&!r.ok?'<i class="goal-dot" aria-label="objectif One More">+1</i>':'')+'</span><span class="set-prev">'+(ref?setShort(ref,x.mode):'—')+'</span>'+(x.mode==='pdc'?'':cell('kg',r.kg))+cell('reps',r.reps)+'<button type="button" class="check" data-act="check" data-id="'+i+','+j+'" aria-pressed="'+!!r.ok+'" aria-label="'+(r.ok?'Annuler la validation de la série ':'Valider la série ')+(j+1)+'">'+icon('check')+'</button></div>';
}
function workoutEmpty(s){
 return '<header class="wk-top">'+iconBtn('leaveWorkout','left','Revenir',{cls:'ghost'})+'<div class="wk-center"><span class="wk-title">'+esc(planName(s.plan))+'</span></div>'+btn('cancelDraft','Annuler',{id:s.id,cls:'pill-btn ghost'})+'</header><div class="empty-state">'+icon('dumbbell','xl')+'<h2>Aucun exercice</h2><p>Ajoute un premier exercice pour commencer.</p>'+btn('addItem',icon('plus')+'Ajouter un exercice',{cls:'primary'})+'</div>';
}

function restPill(s){
 if(s?.done)return '';
 return '<div class="rest" id="rest" hidden><div class="rest-ring"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="track"/><circle cx="18" cy="18" r="15.5" class="bar"/></svg>'+icon('timer')+'</div><div class="rest-copy"><small>Repos</small><time>0:00</time></div>'+btn('extraRest','+15 s',{cls:'rest-btn'})+btn('stopRest',icon('skip'),{cls:'rest-btn',aria:'Passer le repos'})+'</div>';
}
function updateRest(){
 const el=$('#rest');
 const end=Number(localStorage.getItem('repere.timer'))||0;
 const left=Math.max(0,end-Date.now());
 const owner=localStorage.getItem('onemore.timerOwner');
 const mini=$('#miniRest');
 const show=left>0;
 if(el){el.hidden=!show||owner!==active;}
 if(mini)mini.hidden=!show||page==='session';
 if(!show)return;
 const sec=Math.ceil(left/1000),label=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 const startT=Number(localStorage.getItem('onemore.restStart'))||end-90000;
 const pct=Math.max(0,Math.min(100,100*left/Math.max(1,end-startT)));
 for(const box of [el,mini]){if(!box)continue;box.querySelector('time').textContent=label;box.querySelector('.bar').style.strokeDashoffset=(97.4*(1-pct/100)).toFixed(2)}
}

// Actions
Object.assign(A,{
 leaveWorkout(){const s=session();go(s?.done?'report':'home')},
 focus(id){focusItem(session(),+id)},
 nextItem(id){const s=session(),x=s.items[position(s)];if(x.sets.some(r=>r.ok))x.finished=true;changed();focusItem(s,+id);slideHint(1)},
 cell(id){const [i,j,key]=id.split(',');openKeypad(+i,+j,key)},
 check(id){const [i,j]=id.split(',').map(Number);toggleSet(i,j)},
 addSet(id){
  const s=session(),x=s.items[+id];x.finished=false;
  const last=x.sets.at(-1),shown=last?displayedSet(s,x,x.sets.length-1):null;
  x.sets.push(shown&&(last.ok||last.edited)?{kg:shown.kg,reps:shown.reps,ok:false,edited:true}:emptySet());
  changed();render();
  document.querySelector('.set-row:last-child')?.animate?.([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220});
 },
 exMenu(id){
  const s=session(),i=+id,x=s.items[i],e=exercise(x.ex);
  openSheet(muscleBoard(x.ex)+menuSheet(e.name,[
   ['chart','chart','Voir ma progression',i],
   ['restEx','timer','Temps de repos · '+restFor(s,x)+' s',i],
   ['topEx','target','Objectif · jusqu’à '+topReps(x,s)+' rép.',i],
   x.mode==='pdc'?null:['stepSize','plus','Pas de charge · '+fmt(loadStep(s,x))+' kg',i],
   ['replace','swap','Remplacer l’exercice',i],
   i>0?['moveUp','up','Monter dans la séance',i]:null,
   i<s.items.length-1?['moveDown','down','Descendre dans la séance',i]:null,
   ['skip','trash','Retirer de la séance',i,'danger-text']
  ],esc(e.muscle)+' · '+(kinds[e.kind]||'')));
 },
 sessionSheet(){
  const s=session();
  openSheet('<h2>'+esc(planName(s.plan))+'</h2><p class="sheet-note">'+esc(gymName(s.gym))+' · '+dateLabel(s.date)+'</p><div class="sheet-list">'+s.items.map((x,k)=>btn('focus',thumb(x.ex)+'<span class="li-copy"><b>'+esc(exercise(x.ex).name)+'</b><small>'+x.sets.filter(r=>r.ok).length+' / '+x.sets.length+' séries</small></span>'+(itemState(x)==='done'?'<span class="ok-badge">'+icon('check')+'</span>':icon('right','muted')),{id:k,cls:'list-row'})).join('')+'</div><div class="menu">'+btn('addItem',icon('plus')+'<span>Ajouter un exercice</span>',{cls:'menu-item'})+btn('editDate',icon('calendar')+'<span>Modifier la date</span>',{cls:'menu-item'})+(!s.done?btn('cancelDraft',icon('trash')+'<span>Annuler la séance</span>',{id:s.id,cls:'menu-item danger-text'}):'')+'</div>'+btn('closeSheet','Fermer',{cls:'ghost wide'}));
 },
 editDate(){
  const s=session();
  openSheet(sheetForm('Date de la séance',formField('Date','<input type="date" name="date" required value="'+s.date+'" max="'+today()+'">')),{submit:v=>{if(v.date&&v.date<=today()){s.date=v.date;changed();render()}}});
 },
 addItem(){pickExercise('Ajouter un exercice',id=>{const s=session();s.items.push(newItem(id));changed();focusItem(s,s.items.length-1)})},
 replace(id){const s=session(),i=+id;guardErase(s.items[i],()=>pickExercise('Remplacer par…',ex=>{s.items[i]=newItem(ex);changed();focusItem(s,i)}))},
 moveUp(id){const s=session(),i=+id;[s.items[i-1],s.items[i]]=[s.items[i],s.items[i-1]];changed();render()},
 moveDown(id){const s=session(),i=+id;[s.items[i+1],s.items[i]]=[s.items[i],s.items[i+1]];changed();render()},
 skip(id){const s=session(),i=+id;guardErase(s.items[i],()=>{s.items.splice(i,1);if(s.items.length)setPosition(s,Math.min(i,s.items.length-1));changed();render()})},
 topEx(id){const s=session(),x=s.items[+id],e=exercise(x.ex),v=topReps(x);openSheet(sheetForm('Haut de fourchette · '+e.name,'<div class="choice-grid">'+[5,6,8,10,12,15,20].map(n=>'<label class="choice"><input type="radio" name="top" value="'+n+'"'+(n===v?' checked':'')+'><span>'+n+' rép.</span></label>').join('')+'</div>','Enregistrer',{note:'Quand toutes tes séries atteignent ce nombre, One More te propose de monter la charge.'}),{submit:f=>{const en=progEntry(s,x);if(en)en.max=+f.top;else e.top=+f.top;changed();render()}})},
 restEx(id){const s=session(),x=s.items[+id],e=exercise(x.ex);openSheet(sheetForm('Repos · '+e.name,restChoices('seconds',restFor(s,x))),{submit:v=>{const en=progEntry(s,x);if(en)en.rest=+v.seconds;else e.rest=+v.seconds;changed();render();toast('Repos réglé à '+v.seconds+' s')}})},
 stepSize(id){const s=session(),x=s.items[+id];openSheet(sheetForm('Pas de charge',formField('Incrément en kg dans cette salle','<input name="step" type="number" inputmode="decimal" min="0.25" max="50" step="0.25" required value="'+loadStep(s,x)+'" autofocus>'),'Enregistrer',{note:'Utilisé par les boutons − et + du pavé numérique.'}),{submit:v=>{const e=exercise(x.ex);e.steps??={};e.steps[s.gym]=+v.step;changed();render()}})},
 chart(id){const s=session(),x=s.items[+id];returnTo={session:s.id,item:x.id};gym=s.gym;openDetail(x.ex,x.mode);go('stats')},
 extraRest(){const end=Number(localStorage.getItem('repere.timer'));if(end>Date.now())localStorage.setItem('repere.timer',end+15000);tick()},
 stopRest(){localStorage.removeItem('repere.timer');tick()},
 finish(){
  const s=session(),all=s.items.flatMap(x=>x.sets),okCount=all.filter(r=>r.ok).length;
  if(!okCount){toast('Valide au moins une série avant de terminer.',{kind:'warn'});return}
  const exCount=s.items.filter(x=>x.sets.some(r=>r.ok)).length;
  const left=all.filter(r=>!r.ok&&r.edited).length;
  const commit=()=>{
   const first=!s.done;
   s.items.forEach(x=>{x.sets=x.sets.filter(r=>r.ok)});s.items=s.items.filter(x=>x.sets.length);s.done=true;
   if(first){finishNotice=s.id;haptic([20,40,30]);localStorage.removeItem('repere.timer');tick()}
   journalDay=s.date;changed();go('report');
  };
  if(s.done)return commit();
  openSheet('<div class="finish-sheet">'+icon('flame','xl accent')+'<h2>Terminer la séance ?</h2><p class="sheet-note">'+plural(okCount,'série')+' validée'+(okCount>1?'s':'')+' sur '+plural(exCount,'exercice')+'.'+(left?' Les séries non validées ne seront pas enregistrées.':'')+'</p></div><div class="sheet-actions"><button class="primary wide">Terminer et voir le bilan</button>'+btn('closeSheet','Continuer la séance',{cls:'ghost wide'})+'</div>',{submit:commit});
 },
 cancelDraft(id){
  const s=state.sessions.find(t=>t.id===id);if(!s||s.done)return;
  confirmSheet('Annuler cette séance ?',esc(planName(s.plan))+' · '+esc(gymName(s.gym))+' · '+dateLabel(s.date)+'<br>Le brouillon et ses séries seront supprimés.','Supprimer la séance',()=>{
   state.sessions=state.sessions.filter(t=>t.id!==s.id);
   localStorage.removeItem('onemore.exercise.'+s.id);
   if(localStorage.getItem('onemore.timerOwner')===s.id){localStorage.removeItem('repere.timer');localStorage.removeItem('onemore.timerOwner');tick()}
   undoSet=null;active='';changed();go('home');toast('Séance annulée');
  },{cancel:'Garder ma séance'});
 }
});
K['mode']=(v,key)=>{const s=session(),x=s.items[+key.split(':')[1]];if(x.mode===v)return;guardErase(x,()=>{x.mode=v;x.finished=false;x.planned=false;x.sets=[emptySet()];ensureSets(s,x);changed();render()},()=>render())};

function guardErase(x,fn,cancel){
 if(!x.sets.some(r=>r.ok||r.edited))return fn();
 confirmSheet('Effacer les séries saisies ?','Les valeurs déjà saisies pour cet exercice seront perdues.','Continuer',fn);
 if(cancel)sheetClose=cancel;
}
function restChoices(name,value){
 const opts=[0,45,60,90,120,150,180,240];if(!opts.includes(+value))opts.push(+value);opts.sort((a,b)=>a-b);
 return '<div class="choice-grid">'+opts.map(n=>'<label class="choice"><input type="radio" name="'+name+'" value="'+n+'"'+(+value===n?' checked':'')+'><span>'+(n?(n>=60?Math.floor(n/60)+' min'+(n%60?' '+n%60:''):n+' s'):'Aucun')+'</span></label>').join('')+'</div>';
}
// Most used exercises over the last two months, most frequent first.
function recentExercises(n=6){
 const since=localDate(new Date(Date.now()-60*864e5)),count=new Map();
 for(const s of state.sessions)if(s.date>=since)for(const x of s.items)if(x.sets.some(r=>r.ok))count.set(x.ex,(count.get(x.ex)||0)+1);
 return [...count].sort((a,b)=>b[1]-a[1]).map(([id])=>state.ex.find(e=>e.id===id)).filter(Boolean).slice(0,n);
}
function pickExercise(title,cb,{multi=false,except=[]}={}){
 const groups={},recent=recentExercises();
 if(recent.length)groups['Récents']=recent;
 for(const e of state.ex)(groups[e.muscle||'Autres']??=[]).push(e);
 openSheet('<h2>'+esc(title)+'</h2><input class="search" type="search" placeholder="Rechercher" data-filter="pick" autocomplete="off"><div class="sheet-list pick-list">'+Object.entries(groups).map(([m,list])=>'<h3>'+esc(m)+'</h3>'+list.map(e=>btn(multi?'pickToggle':'pickEx',thumb(e.id)+'<span class="li-copy"><b>'+esc(e.name)+'</b><small>'+esc(kinds[e.kind]||'')+(except.includes(e.id)?' · déjà dans le programme':'')+'</small></span>'+(multi?'<span class="pick-box">'+icon('check')+'</span>':''),{id:e.id,cls:'list-row',attrs:'data-name="'+(m==='Récents'?'':esc((e.name+' '+e.muscle).toLowerCase()))+'"'})).join('')).join('')+'</div>'+(multi?btn('pickDone','Choisis des exercices',{cls:'primary wide pick-done',attrs:'disabled'}):btn('newExercise',icon('plus')+'Créer un exercice',{id:'pick',cls:'ghost wide'}))+btn('closeSheet','Annuler',{cls:'ghost wide'}),{cls:'tall'});
 pickExercise.cb=cb;pickExercise.sel=[];
}
// Multiple choice: tick several exercises, then add them in one go, in the order ticked.
A.pickToggle=(id,el)=>{
 const sel=pickExercise.sel,k=sel.indexOf(id);
 if(k<0)sel.push(id);else sel.splice(k,1);
 document.querySelectorAll('.pick-list [data-id="'+CSS.escape(id)+'"]').forEach(r=>r.classList.toggle('sel',k<0));
 const done=$('.pick-done');if(done){done.disabled=!sel.length;done.textContent=sel.length?'Ajouter '+plural(sel.length,'exercice'):'Choisis des exercices'}
};
A.pickDone=()=>{const ids=[...pickExercise.sel];closeSheet();if(ids.length)pickExercise.cb?.(ids)};
A.pickEx=id=>{closeSheet();pickExercise.cb?.(id)};

function toggleSet(i,j){
 const s=session(),x=s.items[i],row=x.sets[j];
 if(row.ok){row.ok=false;x.finished=false;undoSet=null;changed();render();return}
 const value=displayedSet(s,x,j);
 if(!valid(value,x.mode)){openKeypad(i,j,x.mode!=='pdc'&&(String(value.kg).trim()===''||!Number.isFinite(+value.kg))?'kg':'reps');return}
 const before=JSON.stringify(x.sets),priorTimer=localStorage.getItem('repere.timer');
 const hist=performances(state,s.gym,x.ex,x.mode).filter(p=>p.s.id!==s.id).flatMap(p=>p.rows);
 const r=materialize(s,x,j);r.ok=true;r.validatedAt=Date.now();x.started=true;freshSet={key:i+','+j,t:Date.now()};
 haptic(15);
 const seconds=restFor(s,x);
 if(!s.done&&s.date===today()&&seconds){localStorage.setItem('onemore.restStart',Date.now());localStorage.setItem('onemore.timerOwner',s.id);localStorage.setItem('repere.timer',Date.now()+seconds*1000)}
 undoSet={session:s.id,item:x.id,before,after:JSON.stringify(x.sets),priorTimer};
 changed();render();tick();
 const el=document.querySelector('[data-row="'+i+','+j+'"]');
 if(el&&!reduceMotion())el.animate([{transform:'scale(.98)'},{transform:'scale(1.01)'},{transform:'none'}],{duration:260,easing:'ease-out'});
 const beat=isRecord(r,hist,x.mode);
 const allDone=x.sets.every(t=>t.ok);
 // "One more": beating the same set of the last visit, at the same load, by at least one rep.
 const ref=previous(s,x)?.rows[j],gain=ref&&(x.mode==='pdc'||+ref.kg===+r.kg)?+r.reps-+ref.reps:0;
 const nextIdx=allDone&&!s.done?s.items.findIndex((t,k)=>k>i&&itemState(t)!=='done'):-1;
 if(nextIdx>=0){x.finished=true;changed();setTimeout(()=>{if(page==='session'&&session()===s&&position(s)===i&&x.sets.every(t=>t.ok)&&!$('#sheet').open){focusItem(s,nextIdx);slideHint(1)}},1300)}
 const text=beat?icon('trophy')+' Nouveau record · '+setText(r,x.mode):gain>0?'<b class="plus-one">+'+gain+'</b> One more · '+gain+' rép. de plus que la dernière fois':'Série '+(j+1)+' validée'+(nextIdx>=0?' · suite : '+esc(exercise(s.items[nextIdx].ex).name):allDone?' · exercice complet':'');
 toast(text,{undo:s.done?null:undoValidation,kind:beat||gain>0?'record':'ok'});
 if(beat)haptic([15,40,15]);
}
function isRecord(r,hist,mode){
 if(!hist.length)return false;
 if(mode==='pdc')return hist.every(p=>+r.reps>+p.reps);
 if(mode==='aide')return hist.every(p=>+r.kg<+p.kg||(+r.kg===+p.kg&&+r.reps>+p.reps));
 return hist.every(p=>+r.kg>+p.kg||(+r.kg===+p.kg&&+r.reps>+p.reps));
}
function undoValidation(){
 const s=session();if(!undoSet||!s||s.id!==undoSet.session)return;
 const x=s.items.find(t=>t.id===undoSet.item);if(!x||JSON.stringify(x.sets)!==undoSet.after)return;
 x.sets=JSON.parse(undoSet.before);x.finished=false;setPosition(s,s.items.indexOf(x));
 if(undoSet.priorTimer)localStorage.setItem('repere.timer',undoSet.priorTimer);else localStorage.removeItem('repere.timer');
 undoSet=null;changed();render();tick();
}

// Swipe a set to the right to validate it.
let rowSwipe=null,swipeGuard={t:0,row:''};
document.addEventListener('touchstart',e=>{const row=e.target.closest('.set-row');if(page!=='session'||!row||row.classList.contains('ok'))return;const t=e.touches[0];rowSwipe={row,x:t.clientX,y:t.clientY,dx:0,on:false}},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!rowSwipe)return;const t=e.touches[0],dx=t.clientX-rowSwipe.x,dy=t.clientY-rowSwipe.y;
 if(!rowSwipe.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){rowSwipe=null;return}if(dx<12)return;rowSwipe.on=true;rowSwipe.row.classList.add('swiping')}
 rowSwipe.dx=Math.max(0,dx);rowSwipe.row.style.transform='translateX('+Math.min(rowSwipe.dx*.8,110)+'px)';
 const armed=rowSwipe.dx>80;if(armed!==rowSwipe.row.classList.contains('armed')){rowSwipe.row.classList.toggle('armed',armed);if(armed)haptic(8)}
},{passive:true});
const endRowSwipe=()=>{
 if(!rowSwipe)return;const {row,dx,on}=rowSwipe;rowSwipe=null;if(!on)return;
 swipeGuard={t:Date.now(),row:row.dataset.row};row.style.transform='';row.classList.remove('swiping','armed');
 if(dx>80){const [i,j]=row.dataset.row.split(',').map(Number);if(session()?.items[i]?.sets[j]&&!session().items[i].sets[j].ok){localStorage.setItem('onemore.swiped','1');toggleSet(i,j)}}
};
document.addEventListener('touchend',endRowSwipe);document.addEventListener('touchcancel',endRowSwipe);

// Horizontal swipe on the exercise card moves between exercises.
let swipe=null;
document.addEventListener('touchstart',e=>{if(page!=='session'||!e.target.closest('#exPanel')||e.target.closest('.segmented'))return;const t=e.touches[0];swipe={x:t.clientX,y:t.clientY,inSets:!!e.target.closest('.sets')}},{passive:true});
document.addEventListener('touchend',e=>{
 if(!swipe)return;const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y,from=swipe;swipe=null;
 // In the set list a right swipe validates a set: only a left swipe changes exercise there.
 if(Math.abs(dx)<70||Math.abs(dy)>45||(from.inSets&&dx>0))return;
 const s=session(),i=position(s),n=i+(dx<0?1:-1);
 if(n>=0&&n<s.items.length){focusItem(s,n);slideHint(dx<0?1:-1)}
},{passive:true});
function slideHint(dir){
 const el=$('#exPanel');if(!el||reduceMotion())return;
 el.animate([{opacity:.3,transform:'translateX('+(dir*28)+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
 document.querySelector('.ex-chip.current')?.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'});
}

// Keep the screen awake during a workout, where the browser allows it.
let wakeLock=null;
async function syncWakeLock(){
 const want=page==='session'&&!session()?.done&&document.visibilityState==='visible';
 try{
  if(want&&!wakeLock&&navigator.wakeLock){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>{wakeLock=null})}
  else if(!want&&wakeLock){await wakeLock.release();wakeLock=null}
 }catch{wakeLock=null}
}
