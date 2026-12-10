// Anatomical muscle map. Each region is drawn once for the left half of the body and mirrored.
// Primary muscles are filled in red, secondary ones hatched at the angle of the One More bar.
const MUSCLES={
 trapSup:'Trapèze supérieur',trapMoy:'Trapèze moyen',trapInf:'Trapèze inférieur',rhombo:'Rhomboïdes',
 infra:'Infra-épineux et petit rond',grandRond:'Grand rond',dorsal:'Grand dorsal',lomb:'Lombaires',
 deltAnt:'Deltoïde antérieur',deltLat:'Deltoïde latéral',deltPost:'Deltoïde postérieur',
 pecs:'Pectoraux',biceps:'Biceps',triceps:'Triceps',avbras:'Avant-bras',
 abdos:'Abdominaux',obliques:'Obliques',
 fessier:'Grand fessier',moyFessier:'Moyen fessier',quadri:'Quadriceps',adduct:'Adducteurs',ischios:'Ischio-jambiers',mollets:'Mollets'
};
// [view, muscle, points] in a 100 × 214 box; x < 50 is the figure's side shown on the left.
const REGIONS=[
 // Back view
 ['back','trapSup',[[49.6,24],[46,27.5],[41,31.5],[34,34.5],[30.5,37],[37,38.2],[44,37.2],[49.6,36.4]]],
 ['back','trapMoy',[[49.6,37.4],[44,38.2],[37,39.3],[36.5,42.5],[41.5,43.6],[49.6,43.4]]],
 ['back','rhombo',[[49.6,44.4],[41.8,44.6],[39.6,46.5],[41.5,52.5],[46.5,56.2],[49.6,56.4]]],
 ['back','trapInf',[[49.6,57.4],[46.6,57.4],[44.8,61],[47.4,67.5],[49.6,73.5]]],
 ['back','deltPost',[[30,36.4],[26.2,38.6],[24,43.6],[24.2,51],[27.6,50.6],[31.4,45.4],[35.4,39.6]]],
 ['back','infra',[[36.2,40.6],[32.6,45.4],[31.3,50.5],[34.3,54.3],[39.6,52.6],[38.6,45.6]]],
 ['back','grandRond',[[30.8,51.7],[30.6,56],[34.3,59.3],[37.6,57.2],[34,55.3]]],
 ['back','dorsal',[[40.6,53.8],[35.3,56],[38.4,58.4],[34.7,61],[33.8,67],[35.4,77],[38.4,87],[42.6,94.6],[46.2,94],[45.2,84],[46.6,72],[44.3,62],[45.8,57.5]]],
 ['back','lomb',[[49.6,74.6],[47.4,76],[46.3,85],[46.8,95],[47.8,103],[49.6,105.4]]],
 ['back','triceps',[[25.6,52.6],[23.6,58],[22.8,66],[23.4,74],[25.6,78],[28.6,75],[30.8,66],[31,58],[29.4,53.6]]],
 ['back','avbras',[[23.2,80],[21,88],[19.6,98],[19,107.6],[21.8,108.4],[24.8,99],[27.8,90],[29.2,82]]],
 ['back','moyFessier',[[37.4,96.4],[35.2,101],[34.7,106.4],[39.4,104],[44.6,99.6],[42,95.6]]],
 ['back','fessier',[[34.6,107.6],[33.6,114],[35.2,121],[40,125.2],[46.4,125.6],[49.6,121],[49.6,106.6],[46.2,101],[40,105.3]]],
 ['back','ischios',[[34.6,126.6],[34.5,137],[36,149],[38.6,159],[42.6,159.5],[45.2,150],[46.8,138],[47.4,127.4],[40.4,127]]],
 ['back','mollets',[[37,164.5],[35.4,172],[36,181],[38.6,189],[41.4,188.4],[43.5,181],[44.6,172],[43.8,164.4],[40.6,162.4]]],
 // Front view
 ['front','trapSup',[[47.2,27],[43.6,30.4],[37.4,33.6],[42,34.6],[47.6,33]]],
 ['front','deltAnt',[[36,35.4],[31.8,36.6],[29.6,41],[29.4,49],[32.6,47.6],[36.4,43.4],[38.6,38]]],
 ['front','deltLat',[[31,35.6],[27.4,37.2],[24.6,41.4],[23.6,48],[25,53],[28,50.6],[28.8,42.6]]],
 ['front','pecs',[[49.6,38.6],[42,38.6],[38.4,41],[35,46],[34.4,51.6],[38.4,56.4],[44.6,58],[49.6,56.6]]],
 ['front','biceps',[[28.6,52.6],[25.6,56],[23.8,63],[24,71],[25.6,76.6],[28.6,75],[30.6,68],[31,59],[30.4,54]]],
 ['front','avbras',[[24.6,79.8],[22.2,87],[20.4,97],[19.4,107.6],[22.4,108.6],[25.4,100],[28,91],[29.4,82.4]]],
 ['front','abdos',[[49.6,59.4],[44.6,59.6],[43.4,66],[43.4,75],[43.8,85],[45.4,95],[47.6,101.6],[49.6,103.4]]],
 ['front','obliques',[[42.6,59.6],[38.6,58.6],[36.6,64],[36.8,73],[38.4,83],[41.4,92],[44.2,96],[42.6,85],[42.2,72]]],
 ['front','quadri',[[36.8,106.6],[34.8,114],[34.2,124],[34.8,136],[36.6,147],[38.8,156],[44,157.2],[46.2,149],[46.4,137],[45.6,124],[43.2,113],[40.6,108]]],
 ['front','adduct',[[45.4,110.8],[47.6,116],[48.8,124],[48.2,134],[46.8,141],[46.4,128],[44.4,116]]],
 ['front','mollets',[[37.4,165],[36.4,174],[37.2,184],[39.6,192],[41.6,190],[42.4,180],[42.4,170],[41.4,163.6]]]
];
// Continuous silhouette behind the muscles: the left outline, mirrored back up the right side.
const OUTLINE=[[50,21.6],[46.6,22.4],[45.6,27],[43,30],[36,33],[30,35.2],[26.4,37.6],[24,42],[23,48],[22.4,54],[21.6,62],[21.4,70],[22,77],[20.8,84],[19.2,94],[18,104],[17.6,110],[18.4,116],[20.4,121],[22.8,120.4],[24.2,115],[24.8,110],[25.8,102],[27.8,92],[29.6,84],[30.8,77],[31.4,69],[31.8,61],[33,55.6],[34.6,60],[35.4,70],[36.4,81],[36.2,91],[34.6,100],[33.4,109],[33,119],[33.4,131],[34.6,143],[36.2,153],[37,160],[36,168],[35.2,178],[36.4,190],[36.2,198],[35,203.6],[36.6,206.4],[42.6,206.4],[43.2,199],[42.6,190],[44.4,178],[45.2,168],[44.6,160],[46.6,150],[48.2,136],[49,126],[50,121.6]];
const mirror=pts=>pts.map(([x,y])=>[100-x,y]);
function smooth(pts){
 // Closed Catmull-Rom spline through the points, as cubic Bézier segments.
 const n=pts.length,p=i=>pts[(i+n)%n];
 let d='M'+p(0).map(v=>v.toFixed(1)).join(' ');
 for(let i=0;i<n;i++){
  const [a,b,c,e]=[p(i-1),p(i),p(i+1),p(i+2)],t=.17;
  const c1=[b[0]+(c[0]-a[0])*t,b[1]+(c[1]-a[1])*t],c2=[c[0]-(e[0]-b[0])*t,c[1]-(e[1]-b[1])*t];
  d+='C'+[c1,c2,c].map(q=>q.map(v=>v.toFixed(1)).join(' ')).join(' ');
 }
 return d+'Z';
}
const regionPath={};
for(const [view,m,pts] of REGIONS)(regionPath[view+'|'+m]??=[]).push(smooth(pts),smooth(mirror(pts)));
const silhouette=smooth([...OUTLINE,...mirror(OUTLINE).reverse().slice(1,-1)]);
const headPath='M50 2.6C55.4 2.6 58.2 6.8 58.2 12.6C58.2 18.4 55 23.4 50 23.4C45 23.4 41.8 18.4 41.8 12.6C41.8 6.8 44.6 2.6 50 2.6Z';

// Which muscles each exercise works: by its id for the starter library, otherwise by name and muscle group.
const EX_MUSCLES={
 '0':[['dorsal','grandRond','biceps'],['rhombo','trapInf','trapMoy','deltPost','avbras']],
 '1':[['dorsal','rhombo','trapMoy'],['trapInf','grandRond','deltPost','biceps','infra']],
 '2':[['biceps'],['avbras']],
 '3':[['biceps','avbras'],[]],
 '4':[['deltLat'],['trapSup','deltAnt']],
 '5':[['pecs'],['deltAnt']],
 '6':[['triceps'],[]],
 '7':[['triceps'],[]],
 '8':[['deltAnt','deltLat'],['triceps','trapSup']],
 '9':[['deltPost'],['rhombo','trapMoy','infra']],
 '10':[['quadri','fessier'],['adduct','ischios']],
 '11':[['quadri','fessier'],['ischios','adduct','moyFessier']],
 '12':[['fessier'],['ischios','moyFessier']],
 '13':[['fessier'],['ischios','moyFessier']],
 '14':[['lomb'],['fessier','ischios']]
};
const KEYWORDS=[
 [/traction|pull.?up|lat.?pull|tirage vertical|pulldown/,[['dorsal','grandRond','biceps'],['rhombo','trapInf','deltPost']]],
 [/rowing|row|tirage horizontal|tirage/,[['dorsal','rhombo','trapMoy'],['trapInf','deltPost','biceps']]],
 [/shrug|haussement/,[['trapSup'],['trapMoy']]],
 [/face.?pull|oiseau|rear|arrière/,[['deltPost'],['rhombo','trapMoy','infra']]],
 [/développé couché|bench|pompe|push.?up|dips|écarté|fly|pec/,[['pecs'],['deltAnt','triceps']]],
 [/militaire|shoulder press|overhead|développé épaules/,[['deltAnt','deltLat'],['triceps','trapSup']]],
 [/latéral/,[['deltLat'],['trapSup']]],
 [/frontal|front raise/,[['deltAnt'],['pecs']]],
 [/curl/,[['biceps'],['avbras']]],
 [/triceps|extension.*(bras|coude)|barre au front|skull/,[['triceps'],[]]],
 [/soulevé de terre|deadlift/,[['ischios','fessier','lomb'],['dorsal','trapSup','quadri','avbras']]],
 [/squat|presse|leg press|fente|lunge|hack/,[['quadri','fessier'],['adduct','ischios']]],
 [/leg extension|extension jambe/,[['quadri'],[]]],
 [/leg curl|ischio/,[['ischios'],['mollets']]],
 [/hip thrust|pont|kick.?back|fessier/,[['fessier'],['ischios','moyFessier']]],
 [/abduct/,[['moyFessier'],['fessier']]],
 [/adduct/,[['adduct'],[]]],
 [/mollet|calf/,[['mollets'],[]]],
 [/crunch|gainage|plank|abdo/,[['abdos'],['obliques']]],
 [/lombaire|back extension|hyperext/,[['lomb'],['fessier','ischios']]]
];
const GROUPS=[
 [/trap/,['trapSup','trapMoy'],[]],[/dos/,['dorsal','rhombo','trapMoy'],['trapInf','grandRond']],[/lombaire|chaîne postérieure/,['lomb'],['fessier','ischios']],
 [/pector|pec/,['pecs'],['deltAnt']],[/épaule|deltoïde/,['deltAnt','deltLat'],['deltPost']],[/biceps/,['biceps'],['avbras']],[/triceps/,['triceps'],[]],
 [/avant-bras/,['avbras'],[]],[/abdo|core|sangle/,['abdos'],['obliques']],[/oblique/,['obliques'],['abdos']],
 [/quadri|cuisse/,['quadri'],['adduct']],[/ischio/,['ischios'],[]],[/fessier|glute/,['fessier'],['moyFessier']],[/adduct/,['adduct'],[]],[/mollet/,['mollets'],[]],[/jambe/,['quadri','fessier'],['ischios']]
];
function musclesOf(e){
 if(e.muscles)return e.muscles;
 if(EX_MUSCLES[e.id])return EX_MUSCLES[e.id];
 const name=(e.name||'').toLowerCase(),group=(e.muscle||'').toLowerCase();
 for(const [re,m] of KEYWORDS)if(re.test(name))return m;
 for(const [re,p,s] of GROUPS)if(re.test(group))return [p,s];
 return [[],[]];
}
function viewOf(primary){
 const backCount=primary.filter(m=>REGIONS.some(r=>r[0]==='back'&&r[1]===m)&&!REGIONS.some(r=>r[0]==='front'&&r[1]===m)).length;
 const frontCount=primary.filter(m=>REGIONS.some(r=>r[0]==='front'&&r[1]===m)&&!REGIONS.some(r=>r[0]==='back'&&r[1]===m)).length;
 return backCount>frontCount?'back':frontCount?'front':primary.some(m=>m.startsWith('trap')||m==='rhombo')?'back':'front';
}
const HATCH='<defs><pattern id="hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-69)"><rect width="2.4" height="2.4" fill="var(--muscle-2)"/><rect width="1" height="2.4" fill="var(--accent)"/></pattern></defs>';
function bodySVG(view,[primary,secondary],{crop=null,cls=''}={}){
 const fill=m=>primary.includes(m)?'var(--accent)':secondary.includes(m)?'url(#hatch)':'var(--muscle)';
 const parts=REGIONS.filter(r=>r[0]===view).map(r=>r[1]).filter((m,i,a)=>a.indexOf(m)===i)
  .map(m=>'<path class="mu'+(primary.includes(m)?' p':secondary.includes(m)?' s':'')+'" fill="'+fill(m)+'" d="'+regionPath[view+'|'+m].join('')+'"><title>'+MUSCLES[m]+'</title></path>').join('');
 const box=crop||'0 0 100 214';
 return '<svg class="body-map '+cls+'" viewBox="'+box+'" aria-hidden="true">'+HATCH+'<path class="mu-base" d="'+headPath+silhouette+'"/>'+parts+'</svg>';
}
// A square crop around the worked muscles, so a small thumbnail stays readable.
function cropFor(view,muscles){
 const pts=REGIONS.filter(r=>r[0]===view&&muscles.includes(r[1])).flatMap(r=>[...r[2],...mirror(r[2])]);
 if(!pts.length)return '0 0 100 214';
 let [x0,x1,y0,y1]=[Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[1]))];
 const size=Math.max(x1-x0,y1-y0,46)+10,cx=(x0+x1)/2,cy=(y0+y1)/2;
 return [(cx-size/2).toFixed(1),(cy-size/2).toFixed(1),size.toFixed(1),size.toFixed(1)].join(' ');
}
function exerciseArt(id){
 const e=state.ex.find(x=>x.id===id)||{id};
 const m=musclesOf(e),view=viewOf(m[0]);
 return bodySVG(view,m,{crop:cropFor(view,m[0].length?m[0]:m[1]),cls:'thumb-map'});
}
function muscleBoard(id){
 const e=state.ex.find(x=>x.id===id)||{id},[p,s]=musclesOf(e);
 const label=list=>list.map(m=>MUSCLES[m]).join(', ');
 return '<div class="muscle-board"><div class="maps">'+bodySVG('front',[p,s])+bodySVG('back',[p,s])+'</div><div class="muscle-legend">'+(p.length?'<p><i class="sw p"></i><span><small>Muscles principaux</small>'+label(p)+'</span></p>':'')+(s.length?'<p><i class="sw s"></i><span><small>Muscles secondaires</small>'+label(s)+'</span></p>':'')+'</div></div>';
}
