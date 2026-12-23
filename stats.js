// Progress: a list of exercises with sparklines, an exercise detail with a scrubbable chart, and regularity.
let statsTab='ex',detail=null,metric='load',loadFilter=null,period='3',regGym='all',returnTo=null;
function inPeriod(day){return period==='all'||day>=monthShift(today(),-Number(period))}
function monthShift(day,months){
 const d=atNoon(day),n=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+months);
 const end=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(end,n));return localDate(d);
}
function openDetail(ex,mode){detail={ex,mode};statsTab='ex';metric=defaultMetric(mode);loadFilter=null}
function defaultMetric(mode){return mode==='pdc'?'reps':'load'}
function metricsFor(mode){
 if(mode==='pdc')return [['reps','Meilleure série'],['total','Total rép.']];
 if(mode==='charge')return [['load','Charge max'],['rm','1RM estimé'],['volume','Volume'],['reps','Rép. à charge fixe']];
 if(mode==='lest')return [['load','Lest max'],['volume','Volume'],['reps','Rép. à charge fixe']];
 return [['load','Assistance min'],['reps','Rép. à charge fixe']];
}
function metricValue(rows,m,mode,load){
 const at=rows.filter(r=>mode==='pdc'||load==null||+r.kg===+load);
 if(m==='reps')return at.length?Math.max(...at.map(r=>+r.reps)):null;
 if(m==='total')return at.length?repsOf(at):null;
 if(m==='volume')return volumeOf(rows,mode)||null;
 if(m==='rm'){const v=rows.map(estimate).filter(v=>v!==null);return v.length?Math.max(...v):null}
 if(m==='load')return rows.length?(mode==='aide'?Math.min(...rows.map(r=>+r.kg)):Math.max(...rows.map(r=>+r.kg))):null;
 return null;
}
const metricUnit=m=>m==='reps'||m==='total'?'rép.':'kg';

function statsView(){
 const tabs=segmented('statsTab',[['ex','Exercices'],['reg','Régularité']],statsTab);
 if(statsTab==='reg')return '<header class="page-head"><h1>Progrès</h1></header>'+tabs+regularityView();
 if(detail)return detailView();
 return '<header class="page-head"><h1>Progrès</h1>'+btn('gymSheetStats',icon('map','tiny')+esc(gymName(gym))+icon('down','tiny'),{cls:'gym-chip'})+'</header>'+tabs+exerciseList();
}
function exerciseList(){
 const pins=state.pins||[];
 const keys=new Map();
 for(const s of doneSessions(gym))for(const x of s.items)if(x.sets.some(r=>r.ok))keys.set(x.ex+'|'+x.mode,{ex:x.ex,mode:x.mode,last:s.date});
 if(!keys.size)return '<div class="empty-state">'+icon('chart','xl')+'<h2>Pas encore de données</h2><p>Termine une séance dans cette salle pour voir tes progrès ici.</p></div>';
 const entries=[...keys.values()];
 const pinned=entries.filter(k=>pins.some(p=>p.ex===k.ex&&p.mode===k.mode&&p.gym===gym));
 const byPlan=activeProgs().map(p=>({n:p.name,i:p.id,list:entries.filter(k=>!pinned.includes(k)&&p.ex.some(e=>e.id===k.ex))}));
 const rest=entries.filter(k=>!pinned.includes(k)&&!activeProgs().some(p=>p.ex.some(e=>e.id===k.ex)));
 const block=(title,list,cls='')=>list.length?'<section><h3 class="section-title '+cls+'">'+title+'</h3><div class="card list-card">'+list.map(exRow).join('')+'</div></section>':'';
 return block(icon('pin','tiny')+'Épinglés',pinned)+byPlan.map(g=>block('<i class="pdot '+pcls(g.i)+'"></i>'+esc(g.n),g.list)).join('')+block('Autres exercices',rest);
}
function exRow(k){
 const hist=performances(state,gym,k.ex,k.mode),m=defaultMetric(k.mode);
 const pts=hist.slice(-8).map(p=>metricValue(p.rows,m,k.mode,null)).filter(v=>v!==null);
 const last=hist.at(-1),best=bestSet(last.rows,k.mode);
 const first=pts[0],now=pts.at(-1),d=pts.length>1?now-first:0,better=k.mode==='aide'?d<0:d>0;
 const e=exercise(k.ex);
 return btn('exDetail',thumb(k.ex)+'<span class="li-copy"><b>'+esc(e.name)+(k.mode!==baseMode(e)?' <em>'+modes[k.mode]+'</em>':'')+'</b><small>'+setText(best,k.mode)+' · '+relativeDay(last.s.date)+'</small></span>'+spark(pts,k.mode==='aide')+(d?'<span class="delta '+(better?'up':'down')+'">'+signed(d)+'</span>':'<span class="delta">=</span>'),{id:k.ex+'|'+k.mode,cls:'list-row ex-row'});
}
function spark(vals,invert){
 if(vals.length<2)return '<svg class="spark" viewBox="0 0 60 24"></svg>';
 const lo=Math.min(...vals),hi=Math.max(...vals);
 const pts=vals.map((v,i)=>[2+56*i/(vals.length-1),hi===lo?12:(invert?2+20*(v-lo)/(hi-lo):22-20*(v-lo)/(hi-lo))]);
 return '<svg class="spark" viewBox="0 0 60 24" aria-hidden="true"><polyline points="'+pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')+'"/><circle cx="'+pts.at(-1)[0]+'" cy="'+pts.at(-1)[1]+'" r="2.4"/></svg>';
}
function detailView(){
 const {ex,mode}=detail,e=exercise(ex),hist=performances(state,gym,ex,mode);
 const allowed=metricsFor(mode);if(!allowed.some(([k])=>k===metric))metric=allowed[0][0];
 const loads=[...new Set(hist.flatMap(p=>p.rows.map(r=>+r.kg)))].sort((a,b)=>a-b);
 const needsLoad=(metric==='reps'||metric==='total')&&mode!=='pdc';
 if(needsLoad&&!loads.includes(loadFilter))loadFilter=+(hist.at(-1)?.rows.at(-1)?.kg??loads.at(-1));
 const windowed=hist.filter(p=>inPeriod(p.s.date));
 const points=windowed.map(p=>({s:p.s,rows:p.rows,v:metricValue(p.rows,metric,mode,needsLoad?loadFilter:null)})).filter(p=>p.v!==null);
 const pinned=(state.pins||[]).some(p=>p.ex===ex&&p.mode===mode&&p.gym===gym);
 const back=returnTo?btn('backToWorkout',icon('left')+(returnTo.report?'Bilan':'Séance'),{cls:'back-link'}):btn('closeDetail',icon('left')+'Progrès',{cls:'back-link'});
 const head='<header class="wk-top plain">'+back+'<span></span>'+iconBtn('pin','pin',pinned?'Désépingler':'Épingler',{cls:pinned?'soft on':'soft'})+'</header><div class="ex-head detail">'+thumb(ex,'lg')+'<div class="ex-title"><small>'+esc(e.muscle)+' · '+esc(gymName(gym))+'</small><h1>'+esc(e.name)+'</h1></div></div>'+muscleBoard(ex);
 const variant=e.kind==='pdc'?segmented('detailMode',[['pdc','Poids du corps'],['lest','Lesté'],['aide','Assisté']],mode,'small'):'';
 const unit=metricUnit(metric);
 let headline='';
 if(points.length){
  const first=points[0].v,last=points.at(-1).v,d=last-first,better=metric==='load'&&mode==='aide'?d<0:d>0;
  headline='<div class="headline"><div><small>'+esc(allowed.find(([k])=>k===metric)[1])+(needsLoad?' à '+fmt(loadFilter)+' kg':'')+'</small><b>'+fmt(Math.round(last*10)/10)+' <i>'+unit+'</i></b></div>'+(points.length>1?'<span class="delta '+(d?better?'up':'down':'')+'">'+(d?signed(Math.round(d*10)/10)+' '+unit:'Stable')+'<small>depuis le '+shortDate(points[0].s.date)+'</small></span>':'')+'</div>';
 }
 const controls=chipRow('metric',allowed,metric)+(needsLoad&&loads.length>1?'<div class="chips load-chips"><small>Charge</small>'+loads.map(l=>'<button type="button" class="chip'+(l===loadFilter?' on':'')+'" data-act="seg" data-key="loadFilter" data-id="'+l+'">'+fmt(l)+' kg</button>').join('')+'</div>':'');
 const chart='<div class="card chart-card">'+headline+areaChart(points,unit)+segmented('period',[['1','1 mois'],['3','3 mois'],['6','6 mois'],['all','Tout']],period,'small')+'</div>';
 const recs=recordTiles(hist,mode);
 const list=hist.length?'<section><h3 class="section-title">Historique</h3><div class="card list-card">'+hist.slice().reverse().map((p,k,arr)=>{
  const older=arr[k+1],cmp=compareRows(older?.rows,p.rows,mode);
  return btn('open','<span class="li-copy"><b>'+dateLabel(p.s.date)+'</b><span class="set-chips mini">'+p.rows.map(r=>'<span class="set-chip">'+setShort(r,mode)+'</span>').join('')+'</span></span>'+(older?'<span class="delta '+cmp.tone+'">'+(cmp.tone==='up'?icon('up','tiny'):cmp.tone==='down'?icon('down','tiny'):'')+'</span>':''),{id:p.s.id,cls:'list-row hist-row'});
 }).join('')+'</div></section>':'';
 return head+variant+controls+chart+recs+list;
}
function recordTiles(hist,mode){
 const all=hist.flatMap(p=>p.rows.map(r=>({r,s:p.s})));
 if(!all.length)return '';
 const pick=(score,low=false)=>{let rec=null;for(const it of all){const v=score(it.r);if(v!==null&&(!rec||(low?v<rec.v:v>rec.v)))rec={...it,v}}return rec};
 const tiles=[];
 const reps=pick(r=>+r.reps);if(reps)tiles.push(['Max répétitions',setText(reps.r,mode),reps.s.date]);
 if(mode!=='pdc'){const l=pick(r=>+r.kg,mode==='aide');if(l)tiles.push([mode==='aide'?'Assistance min':'Charge max',setText(l.r,mode),l.s.date])}
 if(mode==='charge'){const rm=pick(estimate);if(rm)tiles.push(['1RM estimé',fmt(Math.round(rm.v*10)/10)+' kg',rm.s.date])}
 const vols=hist.map(p=>({v:volumeOf(p.rows,mode),s:p.s})).filter(v=>v.v);if(vols.length){const b=vols.reduce((a,c)=>c.v>a.v?c:a);tiles.push(['Volume max',fmt(Math.round(b.v))+' kg',b.s.date])}
 return '<section><h3 class="section-title">'+icon('trophy','tiny')+'Records</h3><div class="rec-grid">'+tiles.map(([l,v,d])=>'<div class="card rec-tile"><small>'+l+'</small><b>'+v+'</b><small>'+shortDate(d)+'</small></div>').join('')+'</div></section>';
}
function areaChart(points,unit){
 if(!points.length)return '<p class="muted chart-empty">Aucune donnée sur cette période.</p>';
 const W=340,H=170,L=8,R=8,T=18,B=26;
 const vals=points.map(p=>p.v);let lo=Math.min(...vals),hi=Math.max(...vals);
 if(hi===lo){hi+=1;lo-=1}
 const pad=(hi-lo)*.15;lo-=pad;hi+=pad;
 const t=points.map(p=>atNoon(p.s.date).getTime()),t0=t[0],span=t.at(-1)-t0;
 const xy=points.map((p,i)=>[span?L+(W-L-R)*(t[i]-t0)/span:W/2,T+(H-T-B)*(1-(p.v-lo)/(hi-lo))]);
 const line=xy.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
 const area=points.length>1?line+'L'+xy.at(-1)[0].toFixed(1)+' '+(H-B)+'L'+xy[0][0].toFixed(1)+' '+(H-B)+'Z':'';
 const grid=[0,.5,1].map(f=>{const y=T+(H-T-B)*f;return '<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'"/>'}).join('');
 const data=points.map((p,i)=>'<g data-x="'+xy[i][0].toFixed(1)+'" data-y="'+xy[i][1].toFixed(1)+'" data-label="'+esc(dateLabel(p.s.date))+'" data-value="'+esc(fmt(Math.round(p.v*10)/10)+' '+unit)+'" data-sets="'+esc(p.rows.map(r=>setShort(r,detail.mode)).join(' · '))+'"></g>').join('');
 const lastPt=xy.at(-1);
 return '<div class="chart" data-chart><div class="chart-tip" hidden><b></b><small></small><small class="tip-sets"></small></div><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Évolution de '+esc(fmt(vals[0]))+' à '+esc(fmt(vals.at(-1)))+' '+unit+'"><defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><g class="grid">'+grid+'</g>'+(area?'<path class="area" d="'+area+'"/>':'')+'<path class="line" d="'+line+'"/>'+xy.map(p=>'<circle class="pt" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3"/>').join('')+'<line class="cursor" x1="'+lastPt[0]+'" x2="'+lastPt[0]+'" y1="'+T+'" y2="'+(H-B)+'" hidden/><circle class="focus" cx="'+lastPt[0]+'" cy="'+lastPt[1]+'" r="5.5"/>'+data+'</svg><div class="chart-axis"><small>'+shortDate(points[0].s.date)+'</small><small>'+shortDate(points.at(-1).s.date)+'</small></div></div>';
}
// Scrub: drag across the chart to read each visit.
document.addEventListener('pointerdown',ev=>{
 const box=ev.target.closest('[data-chart]');if(!box)return;
 const svg=box.querySelector('svg'),nodes=[...svg.querySelectorAll('g[data-x]')],tip=box.querySelector('.chart-tip');
 const cursor=svg.querySelector('.cursor'),focus=svg.querySelector('.focus');
 const read=e=>{
  const rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*340;
  const n=nodes.reduce((a,b)=>Math.abs(+b.dataset.x-x)<Math.abs(+a.dataset.x-x)?b:a);
  cursor.hidden=false;for(const a of ['x1','x2'])cursor.setAttribute(a,n.dataset.x);
  focus.setAttribute('cx',n.dataset.x);focus.setAttribute('cy',n.dataset.y);
  tip.hidden=false;tip.querySelector('b').textContent=n.dataset.value;tip.querySelector('small').textContent=n.dataset.label;tip.querySelector('.tip-sets').textContent=n.dataset.sets;
  const px=+n.dataset.x/340*rect.width;tip.style.left=Math.max(60,Math.min(rect.width-60,px))+'px';
 };
 box.setPointerCapture?.(ev.pointerId);read(ev);
 box.onpointermove=read;
 box.onpointerup=box.onpointercancel=()=>{box.onpointermove=null;setTimeout(()=>{tip.hidden=true;cursor.hidden=true},1600)};
});

function regularityView(){
 const sessions=doneSessions(regGym,true).filter(s=>inPeriod(s.date));
 const gymChips=state.gyms.length>1?chipRow('regGym',[['all','Toutes les salles'],...state.gyms.map(g=>[g.id,esc(g.name)])],regGym):'';
 const startDay=atNoon(period==='all'?(sessions[0]?.date||today()):monthShift(today(),-Number(period)));
 startDay.setDate(startDay.getDate()-(startDay.getDay()+6)%7);
 const weeks=[];for(const d=new Date(startDay);localDate(d)<=today();d.setDate(d.getDate()+7))weeks.push({d:localDate(d),n:0});
 for(const s of sessions){const d=atNoon(s.date);d.setDate(d.getDate()-(d.getDay()+6)%7);const w=weeks.find(w=>w.d===localDate(d));if(w)w.n++}
 const maxW=Math.max(1,...weeks.map(w=>w.n));
 const avg=weeks.length?sessions.length/weeks.length:0;
 const bars='<div class="bars">'+weeks.map(w=>'<span title="'+esc(shortDate(w.d))+' · '+w.n+'"><i style="height:'+(w.n?Math.max(8,100*w.n/maxW):3)+'%"></i></span>').join('')+'</div><div class="chart-axis"><small>'+shortDate(weeks[0]?.d||today())+'</small><small>Cette semaine</small></div>';
 const cyc=state.programs.filter(p=>!p.archived||sessions.some(s=>s.plan===p.id)),counts=cyc.map(p=>sessions.filter(s=>s.plan===p.id).length);
 const muscles={};for(const s of sessions)for(const x of s.items){const m=exercise(x.ex).muscle||'Autres';muscles[m]=(muscles[m]||0)+x.sets.filter(r=>r.ok).length}
 const maxM=Math.max(1,...Object.values(muscles));
 const vol=sessions.reduce((n,s)=>n+s.items.reduce((v,x)=>v+volumeOf(x.sets,x.mode),0),0);
 return gymChips+segmented('period',[['1','1 mois'],['3','3 mois'],['6','6 mois'],['all','Tout']],period,'small')+
  '<div class="stat-row cards">'+statTile(sessions.length,'séances')+statTile(fmt(Math.round(avg*10)/10),'par semaine')+statTile(vol>=1000?fmt(Math.round(vol/100)/10)+' t':fmt(Math.round(vol))+' kg','soulevés')+'</div>'+
  '<section class="card"><div class="card-head"><h3>Séances par semaine</h3></div>'+bars+'</section>'+
  '<section class="card"><div class="card-head"><h3>Ton cycle</h3></div>'+cyc.map((p,i)=>'<div class="hbar"><span><i class="pdot '+pcls(p.id)+'"></i>'+esc(p.name)+'</span><b>'+counts[i]+'</b><div class="track '+pcls(p.id)+'"><i style="width:'+100*counts[i]/Math.max(1,...counts)+'%"></i></div></div>').join('')+'</section>'+
  '<section class="card"><div class="card-head"><h3>Séries par muscle</h3></div>'+(Object.keys(muscles).length?Object.entries(muscles).sort((a,b)=>b[1]-a[1]).map(([m,v])=>'<div class="hbar"><span>'+esc(m)+'</span><b>'+v+'</b><div class="track"><i style="width:'+100*v/maxM+'%"></i></div></div>').join(''):'<p class="muted">Aucune séance sur la période.</p>')+'</section>';
}
Object.assign(A,{
 exDetail(id){const [ex,m]=id.split('|');openDetail(ex,m);render();scrollTo(0,0)},
 closeDetail(){detail=null;render();scrollTo(0,0)},
 backToWorkout(){
  const back=returnTo;returnTo=null;detail=null;
  if(back?.report){active=back.report;go('report');return}
  active=back.session;const s=session();if(!s)return go('home');
  focusItem(s,Math.max(0,s.items.findIndex(x=>x.id===back.item)));
 },
 pin(){
  const {ex,mode}=detail,pins=state.pins||[],m=p=>p.ex===ex&&p.mode===mode&&p.gym===gym;
  const on=pins.some(m);state.pins=on?pins.filter(p=>!m(p)):[...pins,{ex,mode,gym}];
  changed();render();toast(on?'Exercice désépinglé':'Exercice épinglé');
 },
 gymSheetStats(){A.gymSheet()}
});
Object.assign(K,{
 statsTab(v){statsTab=v;render();scrollTo(0,0)},
 metric(v){metric=v;render()},
 loadFilter(v){loadFilter=+v;render()},
 period(v){period=v;render()},
 regGym(v){regGym=v;render()},
 detailMode(v){detail.mode=v;metric=defaultMetric(v);loadFilter=null;render()}
});
