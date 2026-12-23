// Programs: create, duplicate, archive, order, rotation, colour, usual days and per-exercise settings.
const sessionsOf=id=>state.sessions.filter(s=>s.plan===id).length+(state.agenda||[]).filter(t=>t.plan===id).length;
function progSummary(p){
 const days=p.days?.length?[...p.days].sort().map(d=>WEEKDAYS[d].slice(0,3).toLowerCase()).join(', '):'';
 return [plural(p.ex.length,'exercice'),p.rotation===false?'hors alternance':'',days].filter(Boolean).join(' · ');
}
function exSummary(en){
 const parts=[en.sets?plural(en.sets,'série'):'',rangeLabel(en),en.rest!=null?(en.rest?en.rest+' s de repos':'sans repos'):''].filter(Boolean);
 return parts.length?parts.join(' · '):'Réglages automatiques';
}
function freeColor(){const used=new Set(activeProgs().map(p=>p.color));return Object.keys(PROG_COLORS).find(c=>!used.has(c))||'blue'}
function sortRow(inner){return '<div class="list-row sort-row" data-sort><span class="grip" aria-hidden="true">'+icon('grip')+'</span>'+inner+'</div>'}

function programsSection(){
 const active=activeProgs(),arch=state.programs.filter(p=>p.archived);
 return '<section><h3 class="section-title">Programmes</h3>'+
  (active.length?'<div class="card list-card" data-sort-act="sortProgs">'+active.map(p=>sortRow(btn('editPlan','<i class="pdot '+pcls(p.id)+'"></i><span class="li-copy"><b>'+esc(p.name)+'</b><small>'+progSummary(p)+'</small></span>'+icon('right','muted'),{id:p.id,cls:'sort-open'}))).join('')+'</div>':'<p class="muted pad">Aucun programme actif.</p>')+
  btn('newProgram',icon('plus')+'Créer un programme',{cls:'secondary wide gap-top'})+
  (arch.length?'<details class="archived"><summary>Programmes archivés · '+arch.length+'</summary><div class="card list-card">'+arch.map(p=>'<div class="list-row static"><i class="pdot '+pcls(p.id)+'"></i><span class="li-copy"><b>'+esc(p.name)+'</b><small>'+plural(sessionsOf(p.id),'séance')+' dans l’historique</small></span>'+btn('restoreProgram','Restaurer',{id:p.id,cls:'pill-btn ghost sm'})+(sessionsOf(p.id)?'':iconBtn('destroyProgram','trash','Supprimer définitivement',{id:p.id,cls:'soft sm'}))+'</div>').join('')+'</div></details>':'')+
  '</section>';
}

function programEditor(id){
 const p=prog(id);
 if(!p){editPlan=null;return settingsView()}
 const head='<header class="wk-top plain">'+btn('closePlan',icon('left')+'Réglages',{cls:'back-link'})+'<span></span><span></span></header><header class="page-head"><div><small class="eyebrow"><i class="pdot '+pcls(p.id)+'"></i>Programme</small><h1>'+esc(p.name)+'</h1></div>'+iconBtn('renamePlan','edit','Renommer le programme',{id:p.id,cls:'soft'})+'</header>';
 const look='<section class="card pad prog-settings"><h3>Couleur</h3><div class="swatches">'+Object.entries(PROG_COLORS).map(([k,l])=>btn('progColor','',{id:k,cls:'swatch k-'+k+(p.color===k?' on':''),aria:l})).join('')+'</div>'+
  '<h3>Jours habituels</h3><div class="day-chips">'+WEEKDAYS.map((d,k)=>btn('progDay',d[0],{id:k,cls:'day-chip'+(p.days?.includes(k)?' on':''),aria:d,attrs:'aria-pressed="'+!!p.days?.includes(k)+'"'})).join('')+'</div><p class="muted small">Ces jours-là, l’accueil te propose ce programme.</p></section>';
 const rot='<div class="card list-card">'+btn('progRotation','<span class="li-copy"><b>Dans l’alternance</b><small>'+(p.rotation===false?'Lancé seulement à la demande':'Proposé à son tour comme « Prochaine séance »')+'</small></span><span class="toggle'+(p.rotation!==false?' on':'')+'"><i></i></span>',{cls:'list-row',attrs:'role="switch" aria-checked="'+(p.rotation!==false)+'"'})+'</div>';
 const list='<section><h3 class="section-title">Exercices · '+p.ex.length+'</h3>'+(p.ex.length?'<div class="card list-card" data-sort-act="sortProgEx">'+p.ex.map((en,k)=>sortRow(btn('progEx',thumb(en.id)+'<span class="li-copy"><b>'+esc(exercise(en.id).name)+'</b><small>'+exSummary(en)+'</small></span>'+icon('right','muted'),{id:k,cls:'sort-open'}))).join('')+'</div>':'<p class="muted">Aucun exercice pour l’instant.</p>')+
  btn('planAdd',icon('plus')+'Ajouter des exercices',{cls:'secondary wide gap-top'})+'</section>';
 const actions='<div class="row">'+btn('duplicateProgram',icon('swap')+'Dupliquer',{id:p.id,cls:'secondary grow'})+btn('archiveProgram',icon('trash')+'Archiver',{id:p.id,cls:'ghost grow danger-text'})+'</div>';
 return head+look+rot+list+actions;
}

const numSelect=(name,value,from,to,empty)=>'<select name="'+name+'">'+option('',empty,value??'')+Array.from({length:to-from+1},(_,k)=>option(from+k,String(from+k),value??'')).join('')+'</select>';
Object.assign(A,{
 editPlan(id){editPlan=id;render();scrollTo(0,0)},
 closePlan(){editPlan=null;render()},
 renamePlan(id){const p=prog(id);openSheet(sheetForm('Renommer le programme',formField('Nom',textInput('name',p.name))),{submit:v=>{const n=v.name.trim();if(!n)return;p.name=n;changed();render()}})},
 newProgram(){
  openSheet(sheetForm('Créer un programme',formField('Nom',textInput('name','','Ex. Haut du corps'))+formField('Partir de','<select name="from">'+option('','Programme vide','')+activeProgs().map(p=>option(p.id,'Copie de '+p.name,'')).join('')+'</select>')),{submit:v=>{
   const name=v.name.trim();if(!name)return;
   const src=prog(v.from);
   const p={id:uid(),name,color:freeColor(),rotation:true,ex:src?clone(src.ex):[]};
   state.programs.push(p);changed();editPlan=p.id;render();scrollTo(0,0);toast('Programme créé');
  }});
 },
 duplicateProgram(id){
  const src=prog(id),p={...clone(src),id:uid(),name:src.name+' (copie)',color:freeColor(),archived:false};
  state.programs.splice(state.programs.indexOf(src)+1,0,p);changed();editPlan=p.id;render();scrollTo(0,0);toast('Programme dupliqué');
 },
 archiveProgram(id){
  const p=prog(id);
  confirmSheet('Archiver « '+p.name+' » ?','Il disparaît de l’accueil et de l’alternance. Tes séances passées gardent son nom et restent dans tes statistiques. Tu peux le restaurer depuis les réglages.','Archiver',()=>{
   p.archived=true;if(homeProgram===id)homeProgram=null;editPlan=null;changed();render();
   toast('Programme archivé',{undo:()=>{p.archived=false;changed();render()}});
  },{cancel:'Garder'});
 },
 restoreProgram(id){const p=prog(id);p.archived=false;changed();render();toast('« '+esc(p.name)+' » restauré')},
 destroyProgram(id){
  const p=prog(id);
  confirmSheet('Supprimer définitivement ?','« '+esc(p.name)+' » n’est utilisé par aucune séance.','Supprimer',()=>{state.programs=state.programs.filter(x=>x.id!==id);changed();render()});
 },
 progColor(k){prog(editPlan).color=k;changed();render()},
 progDay(k){const p=prog(editPlan),d=+k;p.days=p.days?.includes(d)?p.days.filter(x=>x!==d):[...(p.days||[]),d].sort();if(!p.days.length)delete p.days;changed();render()},
 progRotation(){const p=prog(editPlan);p.rotation=p.rotation===false;changed();render()},
 planAdd(){
  const p=prog(editPlan);
  pickExercise('Ajouter au programme',ids=>{
   const added=ids.filter(id=>!p.ex.some(e=>e.id===id));
   added.forEach(id=>p.ex.push({id}));changed();render();
   if(added.length)toast(plural(added.length,'exercice')+' ajouté'+(added.length>1?'s':''));
  },{multi:true,except:p.ex.map(e=>e.id)});
 },
 progEx(k){
  const p=prog(editPlan),en=p.ex[+k],e=exercise(en.id),rests=[0,45,60,90,120,150,180,240];
  const restSel='<select name="rest">'+option('','Par défaut · '+(e.rest??state.rest)+' s',en.rest??'')+rests.map(n=>option(n,n?(n>=60?Math.floor(n/60)+' min'+(n%60?' '+n%60:''):n+' s'):'Aucun',en.rest??'')).join('')+'</select>';
  openSheet(sheetForm(e.name,
   formField('Séries prévues',numSelect('sets',en.sets,1,8,'Auto · comme la dernière fois'))+
   '<div class="row">'+formField('Répétitions min.',numSelect('min',en.min,1,30,'—'))+formField('Répétitions max.',numSelect('max',en.max,1,50,'Auto'))+'</div>'+
   formField('Repos',restSel),'Enregistrer',
   {note:'Propre à ce programme. Quand toutes tes séries atteignent le max, One More te propose de monter la charge.',
    danger:btn('progExReplace',icon('swap')+'Remplacer l’exercice',{id:k,cls:'secondary wide'})+btn('progExRemove',icon('trash')+'Retirer du programme',{id:k,cls:'ghost wide danger-text'})}),
   {submit:v=>{
    for(const key of ['sets','min','max','rest']){if(v[key]==='')delete en[key];else en[key]=+v[key]}
    if(en.min&&en.max&&en.min>en.max)[en.min,en.max]=[en.max,en.min];
    changed();render();
   }});
 },
 progExReplace(k){
  const p=prog(editPlan),i=+k;
  pickExercise('Remplacer par…',id=>{if(p.ex.some((e,j)=>e.id===id&&j!==i)){toast('Déjà dans le programme.',{kind:'warn'});return}p.ex[i]={...p.ex[i],id};changed();render()});
 },
 progExRemove(k){
  const p=prog(editPlan),i=+k,en=p.ex[i];
  p.ex.splice(i,1);changed();render();
  toast(esc(exercise(en.id).name)+' retiré',{undo:()=>{p.ex.splice(i,0,en);changed();render()}});
 },
 sortProgs(m){
  const [from,to]=m.split(':').map(Number),list=activeProgs(),[p]=list.splice(from,1);
  list.splice(to,0,p);state.programs=[...list,...state.programs.filter(x=>x.archived)];changed();render();
 },
 sortProgEx(m){const [from,to]=m.split(':').map(Number),l=prog(editPlan).ex,[en]=l.splice(from,1);l.splice(to,0,en);changed();render()}
});

// Drag to reorder: grab a row by its handle. Pointer events cover touch and mouse alike.
let sortDrag=null;
document.addEventListener('pointerdown',e=>{
 const g=e.target.closest('.grip'),row=g?.closest('[data-sort]'),list=row?.parentElement;
 if(!list?.dataset.sortAct)return;
 e.preventDefault();
 const rows=[...list.children].filter(r=>r.hasAttribute('data-sort'));
 sortDrag={row,list,rows,from:rows.indexOf(row),to:rows.indexOf(row),y:e.clientY,h:row.offsetHeight,pointer:e.pointerId};
 row.classList.add('dragging');list.classList.add('sorting');haptic(8);
});
document.addEventListener('pointermove',e=>{
 if(!sortDrag||e.pointerId!==sortDrag.pointer)return;
 const {row,rows,from,h}=sortDrag,dy=e.clientY-sortDrag.y;
 row.style.transform='translateY('+dy+'px)';
 const to=Math.max(0,Math.min(rows.length-1,from+Math.round(dy/h)));
 if(to!==sortDrag.to){sortDrag.to=to;haptic(4)}
 rows.forEach((r,k)=>{if(r===row)return;const shift=from<to&&k>from&&k<=to?-h:from>to&&k<from&&k>=to?h:0;r.style.transform=shift?'translateY('+shift+'px)':''});
},{passive:true});
const endSort=()=>{
 if(!sortDrag)return;const {rows,list,from,to}=sortDrag;sortDrag=null;
 rows.forEach(r=>{r.style.transform='';r.classList.remove('dragging')});list.classList.remove('sorting');
 if(to!==from)A[list.dataset.sortAct]?.(from+':'+to);
};
document.addEventListener('pointerup',endSort);document.addEventListener('pointercancel',endSort);
