// In-app number pad: no system keyboard jumping over the set list, big targets, ± steps.
let kp=null;
function openKeypad(i,j,key){
 const s=session(),x=s.items[i];if(!x?.sets[j])return;
 if(x.mode==='pdc')key='reps';
 const shown=displayedSet(s,x,j);
 kp={i,j,key,fresh:true,val:String(shown[key]??'')};
 openSheet(keypadHTML(),{cls:'keypad',onClose:()=>{kp=null;render()}});
}
function keypadHTML(){
 const s=session(),x=s.items[kp.i],e=exercise(x.ex),r=displayedSet(s,x,kp.j);
 const tab=(key,label,val,unit)=>btn('kpTab','<small>'+label+'</small><b>'+(val===''?'–':esc(String(val).replace('.',',')))+(unit&&val!==''?' <i>'+unit+'</i>':'')+'</b>',{id:key,cls:'kp-tab'+(kp.key===key?' on':'')});
 const kgVal=kp.key==='kg'?kp.val:r.kg,repVal=kp.key==='reps'?kp.val:r.reps;
 const tabs=x.mode==='pdc'?tab('reps','Répétitions',repVal,''):tab('kg',x.mode==='aide'?'Assistance':x.mode==='lest'?'Lest':'Charge',kgVal,'kg')+tab('reps','Répétitions',repVal,'');
 const step=kp.key==='kg'?loadStep(s,x):1;
 const keys=['1','2','3','4','5','6','7','8','9',kp.key==='kg'?',':'','0','del'];
 const ok=x.sets[kp.j].ok;
 return '<div class="kp-head"><small>Série '+(kp.j+1)+' · '+esc(e.name)+'</small></div><div class="kp-tabs">'+tabs+'</div>'+
  '<div class="kp-steps">'+btn('kpStep','−'+fmt(step),{id:-1,cls:'kp-step'})+'<output class="kp-value">'+(kp.val===''?'0':esc(kp.val.replace('.',',')))+'<span>'+(kp.key==='kg'?'kg':'rép.')+'</span></output>'+btn('kpStep','+'+fmt(step),{id:1,cls:'kp-step'})+'</div>'+
  '<div class="kp-grid">'+keys.map(k=>k===''?'<span></span>':btn('kp',k==='del'?icon('del'):k,{id:k,cls:'kp-key',aria:k==='del'?'Effacer':''})).join('')+'</div>'+
  '<div class="kp-actions">'+iconBtn('kpDelete','trash','Supprimer la série',{cls:'soft'})+(x.mode!=='pdc'&&kp.key==='kg'?btn('kpTab','Suivant'+icon('right'),{id:'reps',cls:'secondary grow'}):'')+btn('kpDone',ok?'Enregistrer':icon('check')+'Valider',{cls:'primary grow'})+'</div>';
}
function kpCommit(){
 const s=session(),x=s.items[kp.i];
 const r=materialize(s,x,kp.j);
 let v=kp.val.replace(',','.');
 if(v.endsWith('.'))v=v.slice(0,-1);
 r[kp.key]=v===''?'':kp.key==='reps'?String(Math.round(+v)):String(+v);
 changed();
}
function kpRefresh(){
 const body=$('#sheetBody');if(!body||!kp)return;
 body.innerHTML='<div class="grabber" aria-hidden="true"></div>'+keypadHTML();
}
Object.assign(A,{
 kp(k){
  if(!kp)return;
  if(k==='del'){kp.val=kp.fresh?'':kp.val.slice(0,-1);kp.fresh=false}
  else{
   if(kp.fresh){kp.val='';kp.fresh=false}
   if(k===','){if(kp.val.includes('.'))return;kp.val=(kp.val||'0')+'.'}
   else{
    const next=kp.val==='0'?k:kp.val+k;
    const [int,dec='']=next.split('.');
    if(int.length>(kp.key==='kg'?3:3)||dec.length>2)return;
    kp.val=next;
   }
  }
  haptic(5);kpCommit();kpRefresh();
 },
 kpStep(dir){
  if(!kp)return;
  const s=session(),x=s.items[kp.i],step=kp.key==='kg'?loadStep(s,x):1;
  const cur=Number(kp.val.replace(',','.'))||0;
  const next=Math.max(kp.key==='reps'?1:0,Math.round((cur+(+dir)*step)*100)/100);
  kp.val=String(next);kp.fresh=true;haptic(5);kpCommit();kpRefresh();
 },
 kpTab(key){if(!kp)return;const s=session(),x=s.items[kp.i];kp.key=key;kp.fresh=true;kp.val=String(displayedSet(s,x,kp.j)[key]??'');kpRefresh()},
 kpDone(){
  if(!kp)return;
  const s=session(),x=s.items[kp.i],j=kp.j,i=kp.i,r=x.sets[j];
  if(r.ok){
   if(!valid(r,x.mode)){toast('Valeur incomplète : vérifie la charge et les répétitions.',{kind:'warn'});return}
   closeSheet();toast('Série '+(j+1)+' modifiée');return;
  }
  const shown=displayedSet(s,x,j);
  if(!valid(shown,x.mode)){
   const missing=x.mode!=='pdc'&&(String(shown.kg).trim()===''||!Number.isFinite(+shown.kg))?'kg':'reps';
   if(missing!==kp.key){A.kpTab(missing);return}
   toast(missing==='kg'?'Indique la charge.':'Indique le nombre de répétitions.',{kind:'warn'});return;
  }
  sheetClose=null;closeSheet();kp=null;toggleSet(i,j);
 },
 kpDelete(){
  if(!kp)return;
  const s=session(),x=s.items[kp.i],j=kp.j;
  sheetClose=null;closeSheet();kp=null;
  x.sets.splice(j,1);if(!x.sets.length)x.sets.push(emptySet());
  changed();render();toast('Série supprimée');
 }
});
