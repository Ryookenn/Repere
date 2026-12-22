// Settings: grouped lists for account, gyms, programs, exercises and preferences.
function syncState(){
 if(!configured)return {cls:'off',short:'Local',label:'Mode local'};
  if(busy)return {cls:'busy',short:'Sync…',label:'Synchronisation en cours'};
 if(!navigator.onLine)return {cls:'off',short:'Hors ligne',label:'Hors ligne'};
 if(cloudError)return {cls:'bad',short:'À vérifier',label:'Synchronisation à vérifier'};
 if(!token)return {cls:'off',short:'Local',label:'Sur cet appareil'};
 if(box.dirty)return {cls:'busy',short:'En attente',label:'Modifications en attente'};
 return {cls:'ok',short:'Synchro',label:'Synchronisé'};
}
function statusText(){
 const el=document.querySelector('.sync-badge');if(!el)return;
 const st=syncState();el.innerHTML='<i class="sync-dot '+st.cls+'"></i>'+st.short;el.setAttribute('aria-label',st.label);
}
function lastSyncLabel(){return box.lastSync?new Date(box.lastSync).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):'jamais'}
let editPlan=null;
function safetyCopies(){try{return JSON.parse(localStorage.getItem(safetyKey)||'[]')}catch(e){return []}}
function download(data,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function settingsView(){
 if(importer)return importView();
 if(editPlan!==null)return planEditor(editPlan);
 const row=(act,ic,label,value='',id='',cls='')=>btn(act,'<span class="set-ic">'+icon(ic)+'</span><span class="li-copy"><b>'+label+'</b>'+(value?'<small>'+value+'</small>':'')+'</span>'+icon('right','muted'),{id,cls:'list-row '+cls});
 const st=syncState();
 const account='<section><h3 class="section-title">Compte</h3><div class="card list-card">'+
  (!configured?'<p class="pad muted">Mode local. Renseigne config.js pour activer la sauvegarde en ligne.</p>':
  row('login','user',token?esc(token.user.email):'Me connecter',token?'Dernière synchronisation · '+esc(lastSyncLabel()):'Sauvegarde ton carnet et retrouve-le partout')+
  (token?btn('sync','<span class="set-ic">'+icon('cloud')+'</span><span class="li-copy"><b>Synchroniser maintenant</b><small><i class="sync-dot '+st.cls+'"></i> '+st.label+'</small></span>',{cls:'list-row'}):''))+
  (cloudError?'<p class="pad bad">'+esc(cloudError)+'</p>':'')+
  '</div></section>';
 const look='<section><h3 class="section-title">Apparence</h3><div class="card pad">'+segmented('appearance',Object.entries(appearance.choices),appearance.value)+'</div></section>';
 const gyms='<section><h3 class="section-title">Mes salles</h3><div class="card list-card">'+state.gyms.map(g=>row('editGym','map',esc(g.name),plural(doneSessions(g.id).length,'séance')+(g.id===gym?' · salle active':''),g.id)).join('')+btn('addGym','<span class="set-ic accent">'+icon('plus')+'</span><span class="li-copy"><b>Ajouter une salle</b></span>',{cls:'list-row'})+'</div></section>';
 const plans='<section><h3 class="section-title">Programmes</h3><div class="card list-card">'+planNames().map((n,i)=>row('editPlan','list','<i class="pdot p'+i+'"></i>'+esc(n),plural(state.plans[i].length,'exercice'),i)).join('')+'</div></section>';
 const ex='<section><h3 class="section-title">Exercices</h3><div class="card list-card">'+row('newExercise','dumbbell','Créer un exercice',plural(state.ex.length,'exercice')+' dans ta bibliothèque')+'</div></section>';
 const rest='<section><h3 class="section-title">Séance</h3><div class="card list-card">'+row('restDefault','timer','Repos par défaut',state.rest?state.rest+' s entre deux séries':'Désactivé')+'</div></section>';
 const data='<section><h3 class="section-title">Données</h3><div class="card list-card">'+row('openImport','list','Importer mes notes','Retrouve l’historique noté sur ton téléphone')+row('export','export','Exporter mon carnet','Fichier JSON de sauvegarde')+(safetyCopies().length?row('exportSafety','export','Copies de sécurité',plural(safetyCopies().length,'version')+' gardée'+(safetyCopies().length>1?'s':'')+' avant fusion · '+new Date(safetyCopies()[0].at).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})):'')+(state.sessions.some(s=>s.imported)?row('removeImports','trash','Retirer les séances importées',plural(state.sessions.filter(s=>s.imported).length,'séance')+' à date estimée','','danger-text'):'')+'</div></section>';
 return '<header class="wk-top plain">'+btn('go',icon('left')+'Accueil',{id:'home',cls:'back-link'})+'<span></span><span></span></header><header class="page-head"><h1>Réglages</h1></header>'+account+look+gyms+plans+ex+rest+data+'<p class="muted center small">One More · carnet de musculation</p>';
}
function planEditor(i){
 const list=state.plans[i];
 return '<header class="wk-top plain">'+btn('closePlan',icon('left')+'Réglages',{cls:'back-link'})+'<span></span><span></span></header><header class="page-head"><div><small class="eyebrow"><i class="pdot p'+i+'"></i>Programme</small><h1>'+esc(planName(i))+'</h1></div>'+iconBtn('renamePlan','edit','Renommer le programme',{id:i,cls:'soft'})+'</header>'+
 '<div class="card list-card">'+list.map((id,k)=>'<div class="list-row static">'+thumb(id)+'<span class="li-copy"><b>'+esc(exercise(id).name)+'</b><small>'+esc(exercise(id).muscle)+'</small></span><span class="row tight">'+iconBtn('planUp','up','Monter',{id:k,cls:'soft sm'})+iconBtn('planDown','down','Descendre',{id:k,cls:'soft sm'})+iconBtn('planRemove','x','Retirer',{id:k,cls:'soft sm'})+'</span></div>').join('')+'</div>'+
 btn('planAdd',icon('plus')+'Ajouter un exercice',{cls:'secondary wide'});
}
Object.assign(A,{
 addGym(){openSheet(sheetForm('Ajouter une salle',formField('Nom de la salle',textInput('name','','Ex. Basic-Fit Bastille'))),{submit:v=>{
  const name=v.name.trim();if(!name||state.gyms.some(g=>g.name.toLowerCase()===name.toLowerCase())){toast('Choisis un nom de salle distinct.',{kind:'warn'});return}
  gym=uid();state.gyms.push({id:gym,name});localStorage.setItem('repere.gym',gym);changed();render();toast('Salle ajoutée');
 }})},
 editGym(id){
  const g=state.gyms.find(x=>x.id===id);
  openSheet(sheetForm('Renommer la salle',formField('Nom',textInput('name',g.name))),{submit:v=>{const name=v.name.trim();if(name){g.name=name;changed();render()}}});
 },
 editPlan(id){editPlan=+id;render();scrollTo(0,0)},
 renamePlan(id){const i=+id;openSheet(sheetForm('Renommer le programme',formField('Nom',textInput('name',planName(i)))),{submit:v=>{const n=v.name.trim();if(!n)return;state.names??=[];state.names[i]=n;changed();render()}})},
 closePlan(){editPlan=null;render()},
 planUp(id){const l=state.plans[editPlan],i=+id;if(i>0){[l[i-1],l[i]]=[l[i],l[i-1]];changed();render()}},
 planDown(id){const l=state.plans[editPlan],i=+id;if(i<l.length-1){[l[i+1],l[i]]=[l[i],l[i+1]];changed();render()}},
 planRemove(id){state.plans[editPlan].splice(+id,1);changed();render()},
 planAdd(){const p=editPlan;pickExercise('Ajouter au programme',ex=>{state.plans[p].push(ex);changed();render()})},
 newExercise(id){
  const cb=id==='pick'?pickExercise.cb:null;
  openSheet(sheetForm('Créer un exercice',formField('Nom',textInput('name','','Ex. Développé couché'))+formField('Groupe musculaire',textInput('muscle','','Ex. Pectoraux').replace(' autofocus',''))+formField('Type','<select name="kind">'+Object.entries(kinds).map(([k,l])=>option(k,l,'machine')).join('')+'</select>')),{submit:v=>{
   const e={id:uid(),name:v.name.trim(),muscle:v.muscle.trim(),kind:v.kind};state.ex.push(e);changed();
   if(cb){pickExercise.cb=null;cb(e.id)}else{render();toast('Exercice créé')}
  }});
 },
 restDefault(){openSheet(sheetForm('Repos par défaut',restChoices('seconds',state.rest)),{submit:v=>{state.rest=+v.seconds;changed();render()}})},
 login(){openSheet(sheetForm('Connexion',formField('E-mail','<input type="email" name="email" required autocomplete="username" autofocus>')+formField('Mot de passe','<input type="password" name="password" required autocomplete="current-password">'),'Me connecter'),{submit:async v=>{try{await login(v.email,v.password);render();toast('Connecté')}catch(e){toast(e.status===400?'E-mail ou mot de passe incorrect.':esc(e.message),{kind:'warn'})}}})},
 sync(){sync()},
 export(){download(state,'one-more-carnet-'+today()+'.json')},
 exportSafety(){download(safetyCopies(),'one-more-copies-securite-'+today()+'.json')}
});
K.appearance=v=>{appearance.set(v);render()};
