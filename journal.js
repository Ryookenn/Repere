// Journal: month calendar, the selected day's sessions, planning and past entries.
let journalDay=today(),movingPlan='';
const statusName=s=>s.planned?'Planifiée':s.imported?'Importée':s.done?'Terminée':'En cours';
function journalView(){
 const date=atNoon(journalDay),month=journalDay.slice(0,7),first=atNoon(month+'-01');
 const entries=[...state.sessions,...(state.agenda||[]).map(t=>({...t,planned:true}))];
 const days=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
 let cells='<span></span>'.repeat((first.getDay()+6)%7);
 for(let n=1;n<=days;n++){
  const day=month+'-'+String(n).padStart(2,'0'),hits=entries.filter(s=>s.date===day);
  const done=hits.find(s=>s.done);
  cells+='<button type="button" data-act="day" data-id="'+day+'" class="cal-day'+(day===today()?' today':'')+(day===journalDay?' sel':'')+(done?' hit p'+done.plan:'')+'" aria-pressed="'+(day===journalDay)+'" aria-label="'+esc(dateLabel(day)+(hits.length?' · '+hits.map(s=>planName(s.plan)+' '+statusName(s)).join(', '):''))+'"><span>'+n+'</span><i>'+hits.filter(s=>!s.done).map(s=>'<b class="p'+s.plan+(s.planned?' planned':' ongoing')+'"></b>').join('')+'</i></button>';
 }
 const selected=entries.filter(s=>s.date===journalDay);
 const moving=state.agenda?.find(t=>t.id===movingPlan);
 const monthCount=state.sessions.filter(s=>s.done&&s.date.startsWith(month)).length;
 const head='<header class="page-head"><h1>Journal</h1>'+btn('day',"Aujourd’hui",{id:today(),cls:'pill-btn ghost'})+'</header>';
 const cal='<section class="card cal">'+(moving?'<div class="move-hint">'+icon('calendar','tiny')+'<span>Touche le nouveau jour pour <b>'+esc(planName(moving.plan))+'</b></span>'+btn('stopMove','Annuler',{cls:'pill-btn ghost'})+'</div>':'')+'<div class="cal-head">'+iconBtn('month','left','Mois précédent',{id:-1,cls:'soft'})+'<div><h2>'+date.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})+'</h2><small>'+plural(monthCount,'séance')+'</small></div>'+iconBtn('month','right','Mois suivant',{id:1,cls:'soft'})+'</div><div class="cal-grid">'+['L','M','M','J','V','S','D'].map(d=>'<small>'+d+'</small>').join('')+cells+'</div><div class="legend">'+planNames().map((n,i)=>'<span><i class="pdot p'+i+'"></i>'+esc(n)+'</span>').join('')+'</div></section>';
 const list=selected.map(s=>{
  const sets=s.items?.reduce((n,x)=>n+x.sets.filter(r=>r.ok).length,0)||0;
  const actions=s.planned?(s.date<=today()?btn('launchPlan',icon('play')+'Démarrer',{id:s.id,cls:'primary sm'}):'')+btn('movePlan','Déplacer',{id:s.id,cls:'secondary sm'})+iconBtn('unplan','trash','Annuler la séance planifiée',{id:s.id,cls:'soft'}):'';
  return '<article class="card day-card p'+s.plan+'"><div class="day-card-top">'+(s.planned?'':'<button type="button" class="day-open" data-act="open" data-id="'+s.id+'">')+'<span class="li-copy"><small><i class="pdot p'+s.plan+'"></i>'+statusName(s)+' · '+esc(gymName(s.gym))+'</small><b>'+esc(planName(s.plan))+'</b>'+(s.planned?'':'<small>'+plural(sets,'série')+(s.imported?' · date estimée':'')+(s.done&&sessionDuration(s)?' · '+durationLabel(sessionDuration(s)):'')+'</small>')+'</span>'+(s.planned?'':icon('right','muted')+'</button>')+'</div>'+(actions?'<div class="row">'+actions+'</div>':'')+'</article>';
 }).join('');
 const day='<section><h3 class="section-title">'+longDate(journalDay)+'</h3>'+(list||'<p class="muted empty-line">Aucune séance ce jour.</p>')+'<div class="row">'+(journalDay<=today()?btn('retro',icon('plus')+'Saisir une séance',{cls:'secondary grow'}):'')+(journalDay>=today()?btn('schedule',icon('calendarPlus')+'Planifier',{cls:'secondary grow'}):'')+'</div></section>';
 return head+cal+day;
}
function chooseSession(title,day,fn,allowDate=false){
 if(!state.gyms.length)return A.addGym();
 openSheet(sheetForm(title,(allowDate?formField('Date','<input type="date" name="date" required value="'+day+'" max="'+today()+'">'):'')+formField('Salle','<select name="gym">'+state.gyms.map(g=>option(g.id,g.name,gym)).join('')+'</select>')+formField('Programme','<select name="plan">'+planNames().map((n,i)=>option(i,n,nextPlan())).join('')+option(-1,'Séance libre',nextPlan())+'</select>'),allowDate?'Commencer la saisie':'Planifier'),{submit:v=>fn({id:uid(),date:v.date||day,gym:v.gym,plan:Number(v.plan)})});
}
Object.assign(A,{
 day(id){
  if(movingPlan){
   const t=state.agenda?.find(x=>x.id===movingPlan);
   if(t&&id>=today()){t.date=id;changed();toast('Séance déplacée au '+shortDate(id))}
   else if(t)toast('Choisis aujourd’hui ou un jour à venir.',{kind:'warn'});
   movingPlan='';
  }
  journalDay=id;render();
 },
 month(id){journalDay=monthShift(journalDay,+id);render()},
 retro(){chooseSession('Saisir une séance passée',journalDay,v=>{gym=v.gym;start(v.plan,{date:v.date})},true)},
 schedule(){chooseSession('Planifier le '+shortDate(journalDay),journalDay,v=>{state.agenda??=[];state.agenda.push(v);changed();render();toast('Séance planifiée')})},
 movePlan(id){movingPlan=id;render();scrollTo({top:0,behavior:'smooth'})},
 stopMove(){movingPlan='';render()},
 unplan(id){
  const t=state.agenda?.find(x=>x.id===id);if(!t)return;
  confirmSheet('Annuler la séance planifiée ?',esc(planName(t.plan))+' · '+dateLabel(t.date)+' · '+esc(gymName(t.gym)),'Annuler la séance',()=>{state.agenda=state.agenda.filter(x=>x.id!==id);changed();render()},{cancel:'Garder'});
 }
});
