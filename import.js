// Import from free-form notes: one block per exercise, one line per visit, oldest first.
// "27 kg - 12 / 10 / (9 à 23kg)", "aide de 34 kg 10/8 + 5 négatives à 7kg", "3 séries de 12"…
const N_='(\\d+(?:[.,]\\d+)?)';
const num=s=>Number(String(s).replace(',','.'));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

function parseNotes(text){
 const blocks=[];let cur=null;
 for(const raw of String(text).split(/\r?\n/)){
  const line=raw.replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
  if(!line)continue;
  const head=line.match(/^([^\d(/+].*?)\s*-\s*(.*)$/);
  if(head&&!/^(aide|poids|lest|départ)/i.test(head[1])&&!head[1].includes('/')){
   cur={name:head[1].trim(),visits:[],ignored:0};blocks.push(cur);
   if(head[2].trim())addVisit(cur,head[2]);
   continue;
  }
  if(!/\d/.test(line)&&line===line.toUpperCase()){cur=null;continue} // section title such as "JAMBES"
  if(cur)addVisit(cur,line);
 }
 for(const b of blocks)b.assisted=b.visits.some(v=>v.sets.some(r=>r.mode==='aide'));
 return {blocks:blocks.filter(b=>b.visits.length),ignored:blocks.reduce((n,b)=>n+b.ignored,0)};
}
function addVisit(block,text){
 const v=parseVisit(text);
 if(v.sets.length||v.neg.length)block.visits.push(v);else block.ignored++;
}
// Split on a separator outside parentheses.
function splitTop(s,sep){
 const out=[];let depth=0,buf='';
 for(const c of s){if(c==='(')depth++;if(c===')')depth=Math.max(0,depth-1);if(c===sep&&!depth){out.push(buf);buf=''}else buf+=c}
 out.push(buf);return out;
}
function parseVisit(text){
 const sets=[],neg=[];
 let ctx={mode:'bare',kg:''};
 const put=(list,mode,kg,reps)=>{reps=Math.round(num(reps));if(reps>0&&reps<1000)list.push({mode,kg:mode==='pdc'?'':kg,reps})};
 for(let seg of splitTop(text,'+')){
  seg=seg.trim().replace(/-+\s*$/,'').trim();if(!seg)continue;
  // Every minute on the minute: "départ minute 3 tractions sur 10mn à 7kg".
  let m=seg.match(new RegExp('départ\\s+(?:chaque\\s+)?minute\\s*(\\d+).*?sur\\s*(\\d+)\\s*m(?:i?n)?(?:.*?à\\s*'+N_+')?','i'));
  if(m){const kg=m[3]?num(m[3]):ctx.kg,mode=m[3]&&ctx.mode==='pdc'?'bare':ctx.mode;for(let k=0;k<+m[2];k++)put(sets,kg===''?'pdc':mode,kg,m[1]);continue}
  m=seg.match(new RegExp('(\\d+)\\s*négatives?(?:\\s*à\\s*'+N_+')?','i'));
  if(m){put(neg,m[2]?'bare':'pdc',m[2]?num(m[2]):'',m[1]);continue}
  if((m=seg.match(new RegExp('^aide\\s*(?:de\\s*)?'+N_+'\\s*(?:kg)?\\s*-?\\s*','i')))){ctx={mode:'aide',kg:num(m[1])};seg=seg.slice(m[0].length)}
  else if((m=seg.match(new RegExp('^lest(?:é|e)?\\s*(?:de\\s*)?'+N_+'\\s*(?:kg)?\\s*-?\\s*','i')))){ctx={mode:'lest',kg:num(m[1])};seg=seg.slice(m[0].length)}
  else if((m=seg.match(/^(poids du corps|pdc)\s*-?\s*/i))){ctx={mode:'pdc',kg:''};seg=seg.slice(m[0].length)}
  else if((m=seg.match(new RegExp('^'+N_+'\\s*kgs?\\s*-?\\s*','i')))){ctx={mode:ctx.mode==='aide'||ctx.mode==='lest'?ctx.mode:'bare',kg:num(m[1])};seg=seg.slice(m[0].length)}
  // "27 / 23 / 18 à 3 séries de 12": one load per set.
  if((m=seg.match(new RegExp('^((?:'+N_+'\\s*(?:kg)?\\s*/\\s*)*'+N_+')\\s*(?:kg)?\\s*à\\s*(\\d+)\\s*séries?\\s*(?:de\\s*)?(\\d+)','i')))){
   const kgs=m[1].split('/').map(x=>num(x.replace(/kg/i,'')));
   for(let k=0;k<+m[m.length-2];k++)put(sets,'bare',kgs[Math.min(k,kgs.length-1)],m[m.length-1]);
   continue;
  }
  if((m=seg.match(/^(\d+)\s*(?:x|séries?\s*(?:de)?)\s*(\d+)/i))){for(let k=0;k<+m[1];k++)put(sets,ctx.kg===''?'pdc':ctx.mode,ctx.kg,m[2]);continue}
  // A load at the end applies to the whole list: "7/6 à 7kg", "10 à 20kg".
  let mode=ctx.mode,kg=ctx.kg;
  if(!/\)\s*$/.test(seg)&&(m=seg.match(new RegExp('^(.*?)\\s*à\\s*'+N_+'\\s*(?:kg)?\\s*$','i')))&&/\d/.test(m[1])){seg=m[1];kg=num(m[2]);if(mode==='pdc')mode='bare'}
  if(kg===''&&mode!=='pdc'&&mode!=='aide')mode='pdc';
  for(let part of splitTop(seg,'/')){
   part=part.trim().replace(/-+$/,'').trim();if(!part)continue;
   if(part.startsWith('(')){
    const inner=part.replace(/[()]/g,' ').trim();
    const im=inner.match(new RegExp('^(.*?)\\s*à\\s*'+N_+'\\s*(?:kg)?','i'));
    if(!im)continue;
    const reps=im[1].split(/\bet\b|,|\/|&/).map(x=>x.trim()).filter(x=>/^\d+$/.test(x));
    for(const r of reps)put(sets,mode==='pdc'?'bare':mode,num(im[2]),r);
    continue;
   }
   const pm=part.match(/^(\d+)\b/);
   if(pm)put(sets,mode,kg,pm[1]);
  }
 }
 return {sets,neg};
}

// Exercise matching: a known alias, then shared words.
function guessMuscle(name){
 const n=norm(name);
 const table=[[/triceps/,'Triceps'],[/biceps|curl/,'Biceps'],[/traction|dorsa|row|tirage|pull/,'Dos'],[/pec|chest|developpe couche|fly|ecarte|pompe|dips/,'Pectoraux'],
  [/epaule|shoulder|lateral|elevation|delt|militaire|oiseau/,'Épaules'],[/abduct|fessier|hip|glute|kick/,'Fessiers'],[/adduct/,'Adducteurs'],[/ischio|leg curl/,'Ischios'],
  [/mollet|calf/,'Mollets'],[/abdo|crunch|gainage|plank/,'Abdos'],[/squat|presse|fente|leg|quadri|hack/,'Quadriceps'],[/lombaire|back extension/,'Lombaires']];
 for(const [re,m] of table)if(re.test(n))return m;
 return 'Autres';
}
function guessKind(name,block){
 if(block?.assisted||block?.visits.some(v=>v.sets.some(r=>r.mode==='pdc')))return 'pdc';
 const n=norm(name);
 if(/haltere|dumbbell/.test(n)||(/marteau|fente/.test(n)&&!/poulie|machine/.test(n)))return 'haltère';
 if(/barre|barbell|hip thrust/.test(n))return 'barre';
 return 'machine';
}
const ALIASES=[[/^lateral raise/,/elevations? laterales?/],[/^seated row/,/seated row|rowing assis/],[/^pec fly/,/pec fly|butterfly|ecarte/],
 [/^fentes? bulgares?/,/fentes? bulgares?/],[/^squats? assistes?/,/squats? assistes?/],[/^shoulder press/,/shoulder press|developpe (militaire|epaules)/],
 [/^tractions?$/,/^tractions?$/],[/^biceps poulie/,/curl biceps a la poulie/],[/^curl marteau poulie/,/curl marteau a la poulie/],
 [/^triceps poulie avant/,/extension triceps vers le bas/],[/^triceps poulie arriere/,/extension triceps au dessus/]];
function matchExercise(name,kind){
 const n=norm(name);
 for(const [a,b] of ALIASES)if(a.test(n)){const e=state.ex.find(x=>b.test(norm(x.name))&&(!kind||x.kind===kind||kind!=='machine'||x.kind!=='haltère'));if(e)return e.id}
 const exact=state.ex.find(x=>norm(x.name)===n);if(exact)return exact.id;
 return '';
}
function guessPlan(exId,muscle){
 const inPlan=activeProgs().find(p=>p.ex.some(e=>e.id===exId));
 if(inPlan)return inPlan.id;
 let best=-1,score=0;
 activeProgs().forEach(p=>{const n=p.ex.filter(e=>exercise(e.id).muscle===muscle).length;if(n>score){score=n;best=p.id}});
 return best;
}

// Rows of the import: each block (and its negatives) is mapped to an exercise.
function importRows(blocks){
 const rows=[];
 blocks.forEach((b,i)=>{
  if(b.visits.some(v=>v.sets.length)){
   const kind=guessKind(b.name,b);
   rows.push({key:i+'',block:i,neg:false,name:b.name,kind,muscle:guessMuscle(b.name),target:matchExercise(b.name,kind)||'new',visits:b.visits.filter(v=>v.sets.length).length,sets:b.visits.reduce((n,v)=>n+v.sets.length,0)});
  }
  if(b.visits.some(v=>v.neg.length)){
   const name=b.name+' négatives';
   rows.push({key:i+'n',block:i,neg:true,name,kind:'pdc',muscle:guessMuscle(b.name),target:matchExercise(name,'pdc')||'new',visits:b.visits.filter(v=>v.neg.length).length,sets:b.visits.reduce((n,v)=>n+v.neg.length,0)});
  }
 });
 return rows;
}
const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);
function resolveMode(mode,kind,assisted){
 if(kind==='pdc')return mode==='bare'?(assisted?'aide':'lest'):mode;
 return 'charge';
}
// Builds dated sessions: per program, visits are spread evenly over the period, oldest first.
function buildImport(blocks,rows,{gym:g,start,end,tag}){
 const newEx=[],exOf={};
 for(const r of rows){
  if(r.target==='skip')continue;
  if(r.target==='new'){
   const name=capital(r.name);
   const e={id:uid(),name,muscle:r.muscle,kind:r.kind};newEx.push(e);exOf[r.key]=e;
  }else exOf[r.key]=state.ex.find(e=>e.id===r.target);
 }
 const lookup=id=>newEx.find(e=>e.id===id)||exercise(id);
 // Visits per program.
 const plans={};
 for(const r of rows){
  const e=exOf[r.key];if(!e)continue;
  const p=guessPlan(e.id,e.muscle),b=blocks[r.block];
  (plans[p]??={blocks:new Map()}).blocks.set(r.block,b);
 }
 const span=Math.max(1,Math.round((atNoon(end)-atNoon(start))/864e5));
 const used=new Set(state.sessions.filter(s=>s.gym===g).map(s=>s.date));
 const sessions=[];
 for(const [p,{blocks:bs}] of Object.entries(plans)){
  const N=Math.max(...[...bs.values()].map(b=>b.visits.length));
  const slots=Array.from({length:N},(_,k)=>({items:[],day:Math.floor((k+.5)*span/N)}));
  for(const [bi,b] of bs){
   const n=b.visits.length;
   b.visits.forEach((v,k)=>{
    const slot=slots[n===N?k:Math.min(N-1,Math.round((k+.5)*N/n-.5))];
    for(const [list,suffix] of [[v.sets,''],[v.neg,'n']]){
     const e=exOf[bi+suffix];if(!e||!list.length)continue;
     const kind=lookup(e.id).kind;
     for(const r of list){
      const mode=resolveMode(r.mode,kind,b.assisted||suffix==='n');
      let item=slot.items.findLast(x=>x.ex===e.id&&x.mode===mode);
      if(!item||slot.items.at(-1)!==item&&slot.items.at(-1).ex!==e.id){item={id:uid(),ex:e.id,mode,sets:[]};slot.items.push(item)}
      item.sets.push({kg:mode==='pdc'?'':r.kg,reps:r.reps,ok:true});
     }
    }
   });
  }
  for(const sl of slots){
   if(!sl.items.length)continue;
   let d=sl.day,date;
   for(let t=0;t<span;t++){const c=d+(t%2?-(t+1)/2:t/2);if(c<0||c>span)continue;const day=addDays(start,c);if(!used.has(day)){date=day;break}}
   date??=addDays(start,d);used.add(date);
   sessions.push({id:uid(),gym:g,plan:pid(p),date,created:atNoon(date).getTime(),done:true,imported:tag,items:sl.items});
  }
 }
 sessions.sort((a,b)=>a.date.localeCompare(b.date));
 return {sessions,newEx};
}
function addDays(day,n){const d=atNoon(day);d.setDate(d.getDate()+n);return localDate(d)}

// Screen, under Settings.
let importer=null;
function importDefaults(){
 const g=gym||state.gyms[0]?.id||'';
 const first=state.sessions.filter(s=>s.gym===g&&s.done&&!s.imported).map(s=>s.date).sort()[0];
 const end=first?addDays(first,-1):today();
 return {step:'text',text:'',gym:g,start:addDays(end,-120),end};
}
function importView(){
 const im=importer;
 const top='<header class="wk-top plain">'+btn('closeImport',icon('left')+'Réglages',{cls:'back-link'})+'<span></span><span></span></header><header class="page-head"><div><small class="eyebrow">Données</small><h1>Importer mes notes</h1></div></header>';
 if(im.step==='text')return top+
  '<section class="card pad import-help"><p>Colle tes notes telles quelles : <b>le nom de l’exercice suivi d’un tiret</b>, puis <b>une ligne par séance</b>, de la plus ancienne à la plus récente.</p><pre>Seated Row -\n45 kg - 12/12/12\n50kg - 12/12 + 54kg - 11\n\nTractions -\naide de 13 kg 10/8/(10 à 20kg)</pre></section>'+
  '<label class="field"><span>Mes notes</span><textarea id="importText" rows="12" placeholder="Colle tes notes ici" spellcheck="false">'+esc(im.text)+'</textarea></label>'+
  btn('analyseImport',icon('list')+'Analyser',{cls:'primary wide big'});
 const rows=im.rows,options=[['new','Créer un nouvel exercice'],['skip','Ne pas importer'],...state.ex.map(e=>[e.id,e.name])];
 const total=rows.filter(r=>r.target!=='skip').reduce((n,r)=>n+r.sets,0);
 return top+
  '<section><h3 class="section-title">Exercices reconnus</h3><div class="card list-card">'+rows.map(r=>'<div class="list-row static import-row"><span class="li-copy"><b>'+esc(r.name)+'</b><small>'+plural(r.visits,'séance')+' · '+plural(r.sets,'série')+(r.target==='new'?' · '+esc(r.muscle)+' · '+esc(kinds[r.kind]):'')+'</small></span><select data-key="importMap:'+r.key+'" aria-label="Exercice pour '+esc(r.name)+'">'+options.map(([v,l])=>option(v,l,r.target)).join('')+'</select></div>').join('')+'</div>'+(im.ignored?'<p class="muted small">'+plural(im.ignored,'ligne')+' sans série lisible ignorée'+(im.ignored>1?'s':'')+'.</p>':'')+'</section>'+
  '<section><h3 class="section-title">Période</h3><div class="card pad fields">'+
   formField('Salle','<select data-key="importGym">'+state.gyms.map(g=>option(g.id,g.name,im.gym)).join('')+'</select>')+
   '<div class="row">'+formField('Début','<input type="date" data-key="importStart" value="'+im.start+'" max="'+today()+'">')+formField('Fin','<input type="date" data-key="importEnd" value="'+im.end+'" max="'+today()+'">')+'</div>'+
   '<p class="muted small">Sans date dans tes notes, les séances sont réparties régulièrement sur cette période, programme par programme. Elles sont marquées « date estimée » et ne comptent pas dans ta régularité.</p></div></section>'+
  btn('runImport',icon('check')+'Importer '+plural(total,'série'),{cls:'primary wide big'})+btn('backImport','Modifier le texte',{cls:'ghost wide'});
}
K.importMap=(v,key)=>{const r=importer.rows.find(x=>x.key===key.split(':')[1]);if(r)r.target=v;render()};
K.importGym=v=>{importer.gym=v};
K.importStart=v=>{importer.start=v};
K.importEnd=v=>{importer.end=v};
Object.assign(A,{
 openImport(){importer=importDefaults();render();scrollTo(0,0)},
 closeImport(){importer=null;render()},
 backImport(){importer.step='text';render()},
 analyseImport(){
  const text=$('#importText').value;importer.text=text;
  const {blocks,ignored}=parseNotes(text);
  if(!blocks.length){toast('Aucune série reconnue. Vérifie le format : « Exercice - » puis une ligne par séance.',{kind:'warn'});return}
  Object.assign(importer,{step:'map',blocks,rows:importRows(blocks),ignored});
  render();scrollTo(0,0);
 },
 runImport(){
  const im=importer;
  if(!im.gym)return toast('Ajoute d’abord une salle.',{kind:'warn'});
  if(!(im.start<im.end))return toast('La date de début doit précéder la date de fin.',{kind:'warn'});
  const {sessions,newEx}=buildImport(im.blocks,im.rows,{gym:im.gym,start:im.start,end:im.end,tag:uid()});
  if(!sessions.length)return toast('Rien à importer.',{kind:'warn'});
  confirmSheet('Importer '+plural(sessions.length,'séance')+' ?','Du '+dateLabel(sessions[0].date)+' au '+dateLabel(sessions.at(-1).date)+' · '+esc(gymName(im.gym))+(newEx.length?'<br>'+plural(newEx.length,'nouvel exercice').replace('nouvel exercices','nouveaux exercices')+' : '+newEx.map(e=>esc(e.name)).join(', '):''),'Importer',()=>{
   state.ex.push(...newEx);state.sessions.push(...sessions);changed();
   importer=null;statsTab='ex';go('stats');toast('Historique importé · '+plural(sessions.length,'séance'),{kind:'ok'});
  },{danger:false});
 },
 removeImports(){
  const n=state.sessions.filter(s=>s.imported).length;
  confirmSheet('Retirer les séances importées ?',plural(n,'séance')+' à date estimée seront supprimées. Tes séances enregistrées dans l’appli ne sont pas touchées.','Retirer',()=>{state.sessions=state.sessions.filter(s=>!s.imported);changed();render();toast('Séances importées retirées')});
 }
});
