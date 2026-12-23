// Session report: what was done, what improved, and the records beaten.
let finishNotice='';
function compareRows(a,b,m){
 if(!a?.length||!b?.length)return {text:'Première référence',tone:''};
 const n=Math.min(a.length,b.length),first=a.slice(0,n),last=b.slice(0,n);
 const extra=b.length-a.length;
 const suffix=extra?' · '+Math.abs(extra)+' série'+(Math.abs(extra)>1?'s':'')+' '+(extra>0?'en plus':'en moins'):'';
 if(m==='pdc'||first.every((r,i)=>+r.kg===+last[i].kg)){
  const gain=last.reduce((v,r,i)=>v+Number(r.reps)-Number(first[i].reps),0);
  return {text:(gain?signed(gain)+' rép.':'Identique')+(m==='pdc'?'':' à charge égale')+suffix,tone:gain>0?'up':gain<0?'down':''};
 }
 const ba=bestSet(a,m),bb=bestSet(b,m);
 const diff=Number(bb.kg)-Number(ba.kg);
 const better=m==='aide'?diff<0:diff>0;
 return {text:(diff?signed(diff)+' kg':'Charges ajustées')+' · '+setShort(ba,m)+' → '+setShort(bb,m)+suffix,tone:diff?(better?'up':'down'):''};
}
function recordMessage(hist,index,mode){
 if(index<1)return '';
 const past=hist.slice(0,index).flatMap(h=>h.rows),rows=hist[index].rows;
 if(!past.length||!rows.length)return '';
 const low=mode==='aide';
 if(mode!=='pdc'){
  const extreme=rs=>rs.reduce((v,r)=>low?Math.min(v,+r.kg):Math.max(v,+r.kg),low?Infinity:-Infinity);
  const value=extreme(rows),old=extreme(past);
  if(low?value<old:value>old)return (low?'Assistance minimale':mode==='lest'?'Lest maximal':'Charge maximale')+' · '+fmt(value)+' kg';
 }
 for(const r of rows){
  const same=past.filter(p=>mode==='pdc'||+p.kg===+r.kg);
  if(!same.length)continue;
  const current=rows.filter(p=>mode==='pdc'||+p.kg===+r.kg).reduce((v,p)=>Math.max(v,+p.reps),0);
  if(same.every(p=>current>+p.reps))return current+' rép.'+(mode==='pdc'?'':' à '+fmt(r.kg)+' kg');
 }
 return '';
}
function reportView(s){
 const celebrate=finishNotice===s.id;
 const seen=new Set(),cards=[];let records=0,ups=0;
 for(const x of s.items){
  const key=x.ex+'|'+x.mode;if(seen.has(key))continue;seen.add(key);
  const hist=performances(state,s.gym,x.ex,x.mode),index=hist.findIndex(p=>p.s.id===s.id);
  if(index<0)continue;
  const rows=hist[index].rows,prev=hist[index-1];
  const cmp=compareRows(prev?.rows,rows,x.mode),rec=recordMessage(hist,index,x.mode);
  if(rec)records++;if(cmp.tone==='up')ups++;
  const e=exercise(x.ex);
  cards.push('<article class="card r-card">'+'<div class="r-head">'+thumb(x.ex)+'<button type="button" class="li-copy r-link" data-act="exChart" data-id="'+esc(x.ex+'|'+x.mode)+'"><b>'+esc(e.name)+'</b><small>'+esc(e.muscle)+(x.mode===baseMode(e)?'':' · '+modes[x.mode])+'</small></button>'+btn('exChart',icon('chart'),{id:x.ex+'|'+x.mode,cls:'icon-btn soft',aria:'Voir la progression'})+'</div>'+
   '<div class="set-chips">'+rows.map((r,k)=>{const o=prev?.rows[k];const up=o&&(x.mode==='pdc'||+o.kg===+r.kg)&&+r.reps>+o.reps;return '<span class="set-chip'+(up?' up':'')+'"><small>'+(k+1)+'</small>'+setShort(r,x.mode)+'</span>'}).join('')+'</div>'+
   '<div class="r-foot"><span class="delta '+cmp.tone+'">'+(cmp.tone==='up'?icon('up','tiny'):cmp.tone==='down'?icon('down','tiny'):'')+esc(cmp.text)+'</span>'+(prev?'<small>vs '+shortDate(prev.s.date)+'</small>':'')+'</div>'+
   (rec?'<div class="record">'+icon('trophy','tiny')+'Nouveau record · '+esc(rec)+'</div>':'')+'</article>');
 }
 const all=s.items.flatMap(x=>x.sets.filter(r=>r.ok));
 const vol=s.items.reduce((n,x)=>n+volumeOf(x.sets.filter(r=>r.ok),x.mode),0),dur=sessionDuration(s);
 const head='<header class="wk-top plain">'+iconBtn('reportBack','left','Retour',{cls:'ghost'})+'<span></span><span class="row tight">'+iconBtn('shareReport','export','Partager le bilan',{id:s.id,cls:'ghost'})+btn('editReport',icon('edit')+'Modifier',{id:s.id,cls:'pill-btn ghost'})+'</span></header>';
 const hero='<section class="report-hero'+(celebrate?' celebrate':'')+'">'+(celebrate?confetti():'')+logoMark(celebrate)+'<small class="eyebrow">'+(celebrate?'Séance terminée':longDate(s.date)+(s.imported?' · date estimée':''))+'</small><h1>'+esc(planName(s.plan))+'</h1><p class="muted">'+esc(gymName(s.gym))+(celebrate?'':' · '+relativeDay(s.date))+'</p>'+'<div class="report-tally">'+tally(all.length)+'</div>'+
  '<div class="stat-row big">'+statTile(all.length,'séries')+statTile(repsOf(all),'répétitions')+(vol?statTile(fmt(Math.round(vol)),'kg soulevés'):'')+(dur?statTile(durationLabel(dur),'durée'):'')+'</div>'+
  (records||ups?'<p class="report-line">'+(records?'<b>'+plural(records,'record')+'</b>'+(ups?' · ':''):'')+(ups?plural(ups,'exercice')+' en progrès':'')+'</p>':'')+'</section>';
 return head+hero+'<section class="stack">'+cards.join('')+'</section>'+planDrift(s)+(s.plan===-1?btn('savePlan',icon('list')+'Enregistrer comme programme',{id:s.id,cls:'secondary wide'}):'')+(celebrate?btn('shareReport',icon('export')+'Partager ma séance',{id:s.id,cls:'secondary wide'})+btn('go',icon('home')+'Retour à l’accueil',{id:'home',cls:'primary wide big'}):'')+btn('deleteSession',icon('trash')+'Supprimer cette séance',{id:s.id,cls:'ghost wide danger-text'});
}
function planDrift(s){
 const p=prog(s.plan);if(!p||p.archived||s.imported||s.planChecked||!s.done)return '';
 const ids=[...new Set(s.items.map(x=>x.ex))],was=p.ex.map(e=>e.id);
 const added=ids.filter(e=>!was.includes(e)),removed=was.filter(e=>!ids.includes(e));
 if(!added.length&&!removed.length)return '';
 const names=l=>l.map(e=>esc(exercise(e).name)).join(', ');
 return '<section class="card pad drift">'+'<h3>'+icon('list','tiny')+'Mettre à jour « '+esc(p.name)+' » ?</h3><p class="muted small">'+(added.length?'Ajouté'+(added.length>1?'s':'')+' : <b>'+names(added)+'</b>. ':'')+(removed.length?'Retiré'+(removed.length>1?'s':'')+' : <b>'+names(removed)+'</b>.':'')+'</p><div class="row">'+btn('applyToPlan','Appliquer au programme',{id:s.id,cls:'primary grow sm'})+btn('keepPlan','Garder tel quel',{id:s.id,cls:'ghost sm'})+'</div></section>';
}
function confetti(){
 if(reduceMotion())return '';
 const colors=['var(--accent)','var(--p1)','var(--p2)','#FFC53D'];
 return '<div class="confetti" aria-hidden="true">'+Array.from({length:26},(_,k)=>'<i style="--x:'+(Math.random()*100).toFixed(1)+'%;--d:'+(Math.random()*.5).toFixed(2)+'s;--r:'+Math.round(Math.random()*360)+'deg;--c:'+colors[k%4]+'"></i>').join('')+'</div>';
}
Object.assign(A,{
 savePlan(id){
  const s=state.sessions.find(t=>t.id===id);if(!s)return;
  const ids=[...new Set(s.items.map(x=>x.ex))];
  openSheet(sheetForm('Enregistrer comme programme',formField('Programme','<select name="plan">'+option('new','Nouveau programme','new')+activeProgs().map(p=>option(p.id,'Remplacer « '+p.name+' »','new')).join('')+'</select>')+formField('Nom',textInput('name','','Ex. Haut du corps').replace(' required','').replace(' autofocus','')),'Enregistrer',{note:plural(ids.length,'exercice')+' : '+ids.map(e=>esc(exercise(e).name)).join(', ')}),{submit:v=>{
   let p=prog(v.plan);
   if(!p){p={id:uid(),name:v.name.trim()||'Nouveau programme',color:freeColor(),rotation:true,ex:[]};state.programs.push(p)}
   else if(v.name.trim())p.name=v.name.trim();
   p.ex=ids.map(id=>p.ex.find(e=>e.id===id)||{id});s.plan=p.id;changed();render();toast('Programme « '+esc(p.name)+' » enregistré');
  }});
 },
 // The session drifted from its program (exercise swapped, added, removed): apply it in one tap.
 applyToPlan(id){
  const s=state.sessions.find(t=>t.id===id),p=prog(s?.plan);if(!p)return;
  const ids=[...new Set(s.items.map(x=>x.ex))];
  p.ex=ids.map(e=>p.ex.find(en=>en.id===e)||{id:e});s.planChecked=true;changed();render();toast('« '+esc(p.name)+' » mis à jour');
 },
 keepPlan(id){const s=state.sessions.find(t=>t.id===id);if(s){s.planChecked=true;changed();render()}},

 reportBack(){go(lastTab==='history'?'history':'home')},
 editReport(id){active=id;const s=session();if(!s)return;focusItem(s,0)},
 exChart(id){const [ex,m]=id.split('|');const s=session();if(s){gym=s.gym;returnTo={report:s.id}}openDetail(ex,m);go('stats')}
});
