// Shared presentation helpers: formatting, icons, sheets, toasts and haptics.
// Action registries: A for data-act clicks, K for data-key changes. Screens add their own entries.
const A={},K={};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:1});
const atNoon=day=>new Date(day+'T12:00:00');
const dateLabel=d=>atNoon(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});
const shortDate=d=>atNoon(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const longDate=d=>atNoon(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const plural=(n,word)=>n+' '+word+(n>1?'s':'');
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

function relativeDay(d){
 const diff=Math.round((atNoon(today())-atNoon(d))/864e5);
 if(diff===0)return 'Aujourd’hui';
 if(diff===1)return 'Hier';
 if(diff>1&&diff<7)return 'Il y a '+diff+' jours';
 return shortDate(d);
}

const icons={
 home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
 chart:'M4 20V10m6 10V4m6 16v-7m4 7H2',
 calendar:'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 2v4m8-4v4',
 settings:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
 check:'M5 12.5 10 17.5 19.5 7',
 plus:'M12 5v14M5 12h14',
 minus:'M5 12h14',
 x:'M6 6l12 12M18 6 6 18',
 more:'M5 12h.01M12 12h.01M19 12h.01',
 left:'M15 18 9 12l6-6',
 right:'M9 18l6-6-6-6',
 down:'M6 9l6 6 6-6',
 up:'M18 15l-6-6-6 6',
 timer:'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
 trophy:'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
 flame:'M12 22c4 0 7-2.7 7-7 0-3-2-5.5-3.5-7-.4 1.8-1.4 3-2.5 3.5C13 8 12 5 9 2c0 3.5-4 6.5-4 12 0 4.3 3 8 7 8z',
 swap:'M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
 trash:'M4 7h16M10 11v6m4-6v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3',
 edit:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
 play:'M7 4.5v15l12-7.5z',
 dumbbell:'M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11',
 pin:'M12 17v5M9 3h6l-1 6 4 4H6l4-4z',
 cloud:'M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 skip:'M5 5l10 7-10 7zM19 5v14',
 back:'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
 del:'M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM11.5 9.5l5 5m0-5-5 5',
 bolt:'M13 2 4 14h7l-1 8 9-12h-7z',
 target:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
 export:'M12 3v12m0-12L8 7m4-4 4 4M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4',
 user:'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
 map:'M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
 moon:'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z',
 grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
 calendarPlus:'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 2v4m8-4v4M12 13v5m-2.5-2.5h5'
};
function icon(name,cls=''){return '<svg class="icon '+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'}

// data-act buttons are routed by app.js; extra attributes stay readable here.
function btn(act,label,{id='',cls='',aria='',attrs=''}={}){
 return '<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+esc(id)+'"'+(aria?' aria-label="'+esc(aria)+'"':'')+' '+attrs+'>'+label+'</button>';
}
function iconBtn(act,name,aria,{id='',cls=''}={}){return btn(act,icon(name),{id,cls:'icon-btn '+cls,aria})}
const option=(v,label,sel)=>'<option value="'+esc(v)+'"'+(String(v)===String(sel)?' selected':'')+'>'+esc(label)+'</option>';
function segmented(key,choices,value,cls=''){
 return '<div class="segmented '+cls+'" role="radiogroup">'+choices.map(([v,label])=>'<button type="button" role="radio" aria-checked="'+(String(v)===String(value))+'" data-act="seg" data-key="'+key+'" data-id="'+esc(v)+'">'+label+'</button>').join('')+'</div>';
}
function chipRow(key,choices,value){
 return '<div class="chips">'+choices.map(([v,label])=>'<button type="button" class="chip'+(String(v)===String(value)?' on':'')+'" data-act="seg" data-key="'+key+'" data-id="'+esc(v)+'">'+label+'</button>').join('')+'</div>';
}
function thumb(exId,cls=''){return '<span class="thumb '+cls+'">'+exerciseArt(exId)+'</span>'}

// One bottom sheet serves every dialog, form and menu.
let sheetSubmit=null,sheetClose=null;
function openSheet(html,{submit=null,onClose=null,cls=''}={}){
 const d=$('#sheet');
 if(d.open){sheetClose=null;d.close()}
 d.className='sheet '+cls;
 $('#sheetBody').innerHTML='<div class="grabber" aria-hidden="true"></div>'+html;
 sheetSubmit=submit;sheetClose=onClose;
 d.showModal();
 const first=d.querySelector('[autofocus]');if(first)setTimeout(()=>first.focus(),60);
}
function closeSheet(){const d=$('#sheet');if(!d.open)return;const fn=sheetClose;sheetClose=null;sheetSubmit=null;d.close();fn?.()}
function sheetForm(title,fields,submitLabel='Enregistrer',{danger='',note=''}={}){
 // Without an explicit autofocus the dialog would focus its first field: on iPhone a date or a list
 // would then pop its picker open at once. The title takes the focus instead.
 const hold=/autofocus/.test(fields)?'':' tabindex="-1" autofocus';
 return '<h2'+hold+'>'+esc(title)+'</h2>'+(note?'<p class="sheet-note">'+note+'</p>':'')+'<div class="fields">'+fields+'</div><div class="sheet-actions">'+(danger||'')+'<button class="primary wide">'+submitLabel+'</button>'+btn('closeSheet','Annuler',{cls:'ghost wide'})+'</div>';
}
function formField(label,input){return '<label class="field"><span>'+label+'</span>'+input+'</label>'}
function textInput(name,value='',ph=''){return '<input name="'+name+'" value="'+esc(value)+'" placeholder="'+esc(ph)+'" maxlength="80" required pattern=".*[^ ].*" autocomplete="off" autofocus>'}
function menuSheet(title,items,sub=''){
 return '<h2>'+esc(title)+'</h2>'+(sub?'<p class="sheet-note">'+sub+'</p>':'')+'<div class="menu">'+items.filter(Boolean).map(([act,ic,label,id,cls])=>btn(act,icon(ic)+'<span>'+label+'</span>',{id:id??'',cls:'menu-item '+(cls||'')})).join('')+'</div>'+btn('closeSheet','Fermer',{cls:'ghost wide'});
}
function confirmSheet(title,text,label,fn,{danger=true,cancel='Annuler'}={}){
 openSheet('<h2>'+esc(title)+'</h2><p class="sheet-note">'+text+'</p><div class="sheet-actions"><button class="'+(danger?'danger':'primary')+' wide">'+esc(label)+'</button>'+btn('closeSheet',esc(cancel),{cls:'ghost wide'})+'</div>',{submit:fn});
}

let toastTimer;
function toast(text,{undo=null,kind=''}={}){
 let el=$('#toast');
 el.className='toast show '+kind;
 el.innerHTML='<span>'+text+'</span>'+(undo?btn('toastUndo','Annuler',{cls:'toast-action'}):'');
 toast.undo=undo;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{el.className='toast';toast.undo=null},undo?5000:2200);
}
function haptic(pattern=12){navigator.vibrate?.(pattern)}

function animateIn(sel){
 if(reduceMotion())return;
 document.querySelectorAll(sel).forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,delay:i*35,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
}

// Tally marks, as in the One More logo: four bars, the fifth strikes them through.
const BAR=x=>'M'+(x+6)+' 4h9l-5 56h-9z';
function tally(n,{cls='',fresh=-1}={}){
 if(n<=0)return '';
 const groups=[];
 for(let g=0;g*5<n;g++){
  const k=Math.min(5,n-g*5);
  let bars='';
  for(let b=0;b<Math.min(4,k);b++)bars+='<path class="tb'+(g*5+b===fresh?' fresh':'')+'" d="'+BAR(4+b*15)+'"/>';
  if(k===5)bars+='<path class="ts'+(g*5+4===fresh?' fresh':'')+'" d="M1 44l70-28v9L1 53z"/>';
  groups.push('<svg class="tally-g" viewBox="0 0 72 64" aria-hidden="true">'+bars+'</svg>');
 }
 return '<span class="tally '+cls+'" role="img" aria-label="'+n+'">'+groups.join('')+'</span>';
}
const tallyMini=()=>logoMark(false).replace('class="logo-mark','class="logo-mark mini');
// The logo, drawn bar by bar (used when a workout ends).
function logoMark(animated){
 const bars=[0,1,2,3].map(i=>'<path class="lb" style="--i:'+i+'" d="M'+(17+19*i)+' 4h12l-6 64H'+(11+19*i)+'z"/>').join('');
 return '<svg class="logo-mark'+(animated?' play':'')+'" viewBox="0 0 100 72" aria-hidden="true">'+bars+'<path class="ls" d="M1 49l98-37v12L1 61z"/></svg>';
}
