// Notebook model. The stored shape is unchanged so existing Supabase data keeps working.
const programs=['Dos / Biceps','Pectoraux / Triceps / Épaules','Jambes'];
const initialExercises=[
 ['Tractions','Dos','pdc'],['Seated row','Dos','machine'],['Curl biceps à la poulie','Biceps','machine'],['Curl marteau à la poulie','Biceps','machine'],['Élévations latérales aux haltères','Épaules','haltère'],
 ['Pec fly','Pectoraux','machine'],['Extension triceps vers le bas','Triceps','machine'],['Extension triceps au-dessus de la tête','Triceps','machine'],['Shoulder press','Épaules','machine'],['Rear delt','Épaules','machine'],
 ['Squats assistés','Quadriceps','machine'],['Fentes bulgares aux haltères','Quadriceps','haltère'],['Hip thrusts','Fessiers','barre'],['Kick-back à la poulie','Fessiers','machine'],['Back extension','Chaîne postérieure','pdc']
];
// Programs: {id,name,color,rotation,days:[0..6 from Monday],archived,ex:[{id,sets,min,max,rest}]}.
// A session points to its program id; -1 is a free session built on the fly.
const PROG_COLORS={red:'Rouge',ink:'Noir',sand:'Sable',blue:'Bleu',green:'Vert',orange:'Orange',violet:'Violet',teal:'Turquoise'};
const WEEKDAYS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
// Older notebooks had exactly three programs stored by position: convert them once.
// Ids are fixed (p0, p1, p2) so two devices converting separately agree.
function migrateCarnet(st){
 if(!st||Array.isArray(st.programs))return st;
 const plans=st.plans||[[0,1,2,3,4],[5,6,7,8,9,4],[10,11,12,13,14]];
 st.programs=plans.map((ex,i)=>({id:'p'+i,name:st.names?.[i]||programs[i]||'Programme '+(i+1),color:['red','ink','sand'][i]||'blue',rotation:true,ex:ex.map(id=>({id:String(id)}))}));
 const fix=o=>{if(typeof o.plan==='number')o.plan=o.plan>=0?'p'+o.plan:-1};
 (st.sessions||[]).forEach(fix);(st.agenda||[]).forEach(fix);
 delete st.plans;delete st.names;
 return st;
}
const pid=v=>v===-1||v==='-1'||v==null||v===''?-1:String(v);
const prog=id=>state.programs.find(p=>p.id===id);
const activeProgs=()=>state.programs.filter(p=>!p.archived);
const rotationProgs=()=>activeProgs().filter(p=>p.rotation!==false);
const progEx=id=>prog(id)?.ex.map(e=>e.id)||[];
const planName=p=>p===-1||p==null?'Séance libre':prog(p)?.name||'Programme supprimé';
// Colour class of a program (sessions, calendar, cards).
const pcls=p=>'k-'+(p===-1||p==null?'muted':prog(p)?.color||'muted');
const uid=()=>crypto.randomUUID();
const today=()=>localDate(new Date());
function localDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function seed(){return migrateCarnet({gyms:[],ex:initialExercises.map(([name,muscle,kind],i)=>({id:String(i),name,muscle,kind})),sessions:[],rest:90})}
const baseMode=e=>e.kind==='pdc'?'pdc':'charge';
const emptySet=()=>({kg:'',reps:'',ok:false});
const modes={charge:'Charge',pdc:'Poids du corps',lest:'Lesté',aide:'Assisté'};
const kinds={machine:'Machine','haltère':'Haltères',barre:'Barre',pdc:'Poids du corps'};
function valid(r,mode){return r.reps!==''&&Number.isInteger(+r.reps)&&+r.reps>0&&(mode==='pdc'||(String(r.kg).trim()!==''&&Number.isFinite(+r.kg)&&+r.kg>=0))}
function performances(state,gym,id,mode){return state.sessions.filter(s=>s.done&&(gym==='all'||s.gym===gym)).flatMap(s=>{const rows=s.items.filter(x=>x.ex===id&&x.mode===mode).flatMap(x=>x.sets.filter(r=>r.ok&&valid(r,mode)));return rows.length?[{s,rows}]:[]}).sort((a,b)=>a.s.date.localeCompare(b.s.date)||a.s.created-b.s.created)}
function estimate(r){return +r.kg>0&&+r.reps<=10?(+r.reps===1?+r.kg:+r.kg*(1+r.reps/30)):null}
function setText(r,m){return m==='pdc'?r.reps+' rép.':fmt(r.kg)+' kg × '+r.reps}
function setShort(r,m){return m==='pdc'?String(r.reps):fmt(r.kg)+'×'+r.reps}
function volumeOf(rows,mode){return mode==='charge'||mode==='lest'?rows.reduce((n,r)=>n+Number(r.kg)*Number(r.reps),0):0}
function repsOf(rows){return rows.reduce((n,r)=>n+Number(r.reps),0)}
function doneSessions(gym='all',real=false){return state.sessions.filter(s=>s.done&&(!real||!s.imported)&&(gym==='all'||s.gym===gym)).sort((a,b)=>a.date.localeCompare(b.date)||a.created-b.created)}
function sessionDuration(s){
 const times=s.items.flatMap(x=>x.sets.map(r=>r.validatedAt||0)).filter(Boolean);
 if(!times.length||!s.created)return 0;
 const span=Math.max(...times)-Math.min(s.created,...times);
 return span>0&&span<6*3600e3?span:0;
}
function durationLabel(ms){const m=Math.round(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')}
// Headline score used to compare two visits of the same exercise.
function bestSet(rows,mode){
 return rows.reduce((best,r)=>{
  if(!best)return r;
  if(mode==='pdc')return +r.reps>+best.reps?r:best;
  if(mode==='aide')return +r.kg<+best.kg||(+r.kg===+best.kg&&+r.reps>+best.reps)?r:best;
  return +r.kg>+best.kg||(+r.kg===+best.kg&&+r.reps>+best.reps)?r:best;
 },null);
}
