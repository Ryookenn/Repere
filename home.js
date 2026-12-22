// Home: one obvious next action, then a glance at the week and the last session.
let homeProgram=null;
function homeView(){
 if(configured&&!token&&!localStorage.getItem('onemore.local'))return onboardingView();
 const draft=state.sessions.filter(s=>!s.done).sort((a,b)=>b.created-a.created)[0];
 const planned=(state.agenda||[]).filter(t=>t.date===today());
 const hour=new Date().getHours();
 const hello=hour<5?'Bonsoir':hour<18?'Bonjour':'Bonsoir';
 const head='<div class="brand-row"><span class="brand"><span class="brand-mark" aria-hidden="true"></span>One More</span><span class="row tight">'+syncBadge()+iconBtn('go','settings','Réglages',{id:'settings',cls:'soft'})+'</span></div><header class="page-head"><div><small class="eyebrow">'+longDate(today())+'</small><h1>'+hello+'</h1></div></header>';
 let hero;
 if(!state.gyms.length)hero='<section class="hero card">'+icon('map','xl accent')+'<h2>Bienvenue sur One More</h2><p>Commence par ajouter ta salle : tes performances sont suivies salle par salle.</p>'+btn('addGym',icon('plus')+'Ajouter ma salle',{cls:'primary wide'})+'</section>';
 else if(draft)hero=resumeCard(draft);
 else hero=startCard(planned[0]);
 const others=state.sessions.filter(s=>!s.done&&s.id!==draft?.id);
 return head+installCard()+hero+(others.length?'<section><h3 class="section-title">Autres séances en cours</h3>'+others.map(s=>btn('open','<span class="li-copy"><b>'+esc(planName(s.plan))+'</b><small>'+esc(gymName(s.gym))+' · '+relativeDay(s.date)+'</small></span>'+icon('right','muted'),{id:s.id,cls:'list-row card'})).join('')+'</section>':'')+weekCard()+lastCard();
}
function resumeCard(s){
 const total=s.items.length,done=s.items.filter(x=>itemState(x)==='done').length,sets=s.items.reduce((n,x)=>n+x.sets.filter(r=>r.ok).length,0);
 const planned=s.items.reduce((n,x)=>n+Math.max(x.sets.length,1),0),pct=planned?Math.round(100*sets/planned):0;
 return '<section class="hero card live">'+logoMark(false).replace('logo-mark','logo-mark hero-deco')+'<div class="hero-top"><span class="badge live-badge"><i></i>En cours</span><small>'+esc(gymName(s.gym))+' · '+relativeDay(s.date)+'</small></div><h2>'+esc(planName(s.plan))+'</h2><div class="meter"><i style="width:'+pct+'%"></i></div><p class="hero-meta">'+done+' / '+total+' exercices · '+plural(sets,'série')+'</p>'+btn('open',icon('play')+'Reprendre la séance',{id:s.id,cls:'primary wide big'})+'</section>';
}
function startCard(plannedEntry){
 const idx=plannedEntry?plannedEntry.plan:homeProgram??nextPlan();
 if(plannedEntry&&plannedEntry.gym)gym=plannedEntry.gym;
 const list=state.plans[idx]||[];
 const last=doneSessions('all',true).filter(s=>s.plan===idx).at(-1);
 const tabs='<div class="prog-tabs" role="tablist">'+planNames().map((n,i)=>btn('homeProgram',esc(n),{id:i,cls:'prog-tab p'+i+(i===idx?' on':''),attrs:'role="tab" aria-selected="'+(i===idx)+'"'})).join('')+'</div>';
 return '<section class="hero card p'+idx+'">'+logoMark(false).replace('logo-mark','logo-mark hero-deco')+'<div class="hero-top"><span class="badge">'+(plannedEntry?icon('calendar','tiny')+'Prévue aujourd’hui':idx===nextPlan()?icon('bolt','tiny')+'Prochaine séance':'Séance choisie')+'</span>'+btn('gymSheet',icon('map','tiny')+esc(gymName(gym))+icon('down','tiny'),{cls:'gym-chip'})+'</div>'+
  '<h2>'+esc(planName(idx))+'</h2><p class="hero-meta">'+plural(list.length,'exercice')+(last?' · dernière fois '+relativeDay(last.date).toLowerCase():'')+'</p>'+
  btn(plannedEntry?'launchPlan':'start',icon('play')+'Démarrer',{id:plannedEntry?plannedEntry.id:idx,cls:'primary wide big'})+
  '<div class="hero-list goals">'+list.map((id,k)=>{
   // Tapping an exercise starts the session right on it; its One More target is shown in advance.
   const g=previewGoal(id),inner=thumb(id,'sm')+'<span class="li-copy"><b>'+esc(exercise(id).name)+'</b>'+(g?'<small>'+tallyMini()+esc(g.short)+'</small>':'')+'</span>';
   return plannedEntry?'<div class="hero-item">'+inner+'</div>':btn('startAt',inner+icon('play','tiny'),{id:idx+':'+k,cls:'hero-item',aria:'Commencer par '+esc(exercise(id).name)});
  }).join('')+'</div></section>'+(plannedEntry?'':tabs+btn('start',icon('plus')+'Séance libre<small>choisis tes exercices au fil de l’eau</small>',{id:-1,cls:'free-start'}));
}
function previewGoal(id){
 const fake={id:'preview',gym,date:today(),created:Date.now(),done:false,items:[]};
 const g=oneMoreGoal(fake,{ex:id,mode:lastMode(id),sets:[]});
 return g&&g.short?g:null;
}
function weekCard(){
 const now=atNoon(today()),monday=new Date(now);monday.setDate(now.getDate()-(now.getDay()+6)%7);
 const days=Array.from({length:7},(_,k)=>{const d=new Date(monday);d.setDate(monday.getDate()+k);return localDate(d)});
 const done=doneSessions();
 const cells=days.map((d,k)=>{
  const hits=done.filter(s=>s.date===d),plan=(state.agenda||[]).some(t=>t.date===d);
  return '<div class="wd'+(d===today()?' today':'')+(hits.length?' hit p'+hits[0].plan:'')+(plan&&!hits.length?' planned':'')+'"><small>'+'LMMJVSD'[k]+'</small><span>'+(hits.length?icon('check'):atNoon(d).getDate())+'</span></div>';
 }).join('');
 const count=done.filter(s=>s.date>=days[0]).length;
 // Streak: consecutive weeks (ending this or last week) with at least one session.
 let streak=0;const wk=new Date(monday);
 const hasWeek=start=>{const end=new Date(start);end.setDate(end.getDate()+7);const a=localDate(start),b=localDate(end);return done.some(s=>s.date>=a&&s.date<b)};
 if(!hasWeek(wk))wk.setDate(wk.getDate()-7);
 while(hasWeek(wk)){streak++;wk.setDate(wk.getDate()-7)}
 return '<section class="card week"><div class="card-head"><h3>Cette semaine</h3>'+tally(count,{cls:'week-tally'})+(streak>1?'<span class="badge flame">'+icon('flame','tiny')+streak+' semaines d’affilée</span>':'')+'</div><div class="week-row">'+cells+'</div><p class="muted small">'+(count?plural(count,'séance')+' cette semaine':'Aucune séance cette semaine pour l’instant')+'</p></section>';
}
function lastCard(){
 const s=doneSessions('all',true).at(-1);if(!s)return '';
 const rows=s.items.flatMap(x=>x.sets);
 const vol=s.items.reduce((n,x)=>n+volumeOf(x.sets,x.mode),0),dur=sessionDuration(s);
 return '<section><h3 class="section-title">Dernière séance</h3>'+btn('open','<div class="last-top"><span class="li-copy"><b>'+esc(planName(s.plan))+'</b><small>'+relativeDay(s.date)+' · '+esc(gymName(s.gym))+'</small></span>'+icon('right','muted')+'</div><div class="stat-row">'+statTile(rows.length,'séries')+statTile(repsOf(rows),'répétitions')+(vol?statTile(fmt(Math.round(vol)),'kg soulevés'):'')+(dur?statTile(durationLabel(dur),'durée'):'')+'</div>',{id:s.id,cls:'card last-card'})+'</section>';
}
// Installation hint: a PWA must be added to the home screen to feel like an app.
let installEvent=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;if(page==='home')render()});
function installCard(){
 const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 if(standalone||localStorage.getItem('onemore.installTip'))return '';
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
 if(!ios&&!installEvent)return '';
 const body=ios?'<ol><li>Touche '+icon('export','tiny inline')+' <b>Partager</b> en bas de Safari</li><li>Choisis <b>Sur l’écran d’accueil</b></li></ol>':'<p>Ajoute One More à ton écran d’accueil pour l’ouvrir en plein écran, même hors ligne.</p>'+btn('installApp','Installer',{cls:'primary sm'});
 return '<section class="card install">'+iconBtn('hideInstall','x','Masquer',{cls:'ghost sm install-x'})+'<h3>Installe One More</h3>'+body+'</section>';
}
function statTile(v,label){return '<span class="stat"><b>'+v+'</b><small>'+label+'</small></span>'}
function syncBadge(){
 const st=syncState();
 return btn('go','<i class="sync-dot '+st.cls+'"></i>'+st.short,{id:'settings',cls:'sync-badge',aria:st.label});
}
function onboardingView(){
 return '<section class="onboard">'+logoMark(true)+'<h1>One More</h1><p>Ton carnet de musculation. Note chaque série en un geste et vois tes progrès séance après séance.</p>'+btn('login','Me connecter',{cls:'primary wide big'})+btn('local','Continuer sur cet appareil',{cls:'ghost wide'})+'</section>';
}
Object.assign(A,{
 homeProgram(id){homeProgram=+id;render()},
 start(id){start(+id)},
 startAt(id){const [p,k]=id.split(':').map(Number);start(p,{first:k})},
 open(id){active=id;const s=session();if(!s)return;gym=s.gym;if(s.done)go('report');else focusItem(s,position(s))},
 launchPlan(id){
  const t=state.agenda?.find(item=>item.id===id);if(!t||t.date>today())return;
  gym=t.gym;state.agenda=state.agenda.filter(item=>item.id!==id);start(t.plan);
 },
 gymSheet(){
  openSheet('<h2>Salle</h2><div class="sheet-list">'+state.gyms.map(g=>btn('pickGym',icon('map')+'<span class="li-copy"><b>'+esc(g.name)+'</b><small>'+plural(doneSessions(g.id).length,'séance')+'</small></span>'+(g.id===gym?'<span class="ok-badge">'+icon('check')+'</span>':''),{id:g.id,cls:'list-row'})).join('')+'</div>'+btn('addGym',icon('plus')+'Ajouter une salle',{cls:'ghost wide'})+btn('closeSheet','Fermer',{cls:'ghost wide'}));
 },
 pickGym(id){gym=id;localStorage.setItem('repere.gym',gym);closeSheet();render()},
 installApp(){installEvent?.prompt();installEvent?.userChoice.finally(()=>{installEvent=null;render()})},
 hideInstall(){localStorage.setItem('onemore.installTip','1');render()},
 local(){localStorage.setItem('onemore.local','1');render()}
});
