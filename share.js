// Share a session as a One More image (story format), drawn on a canvas.
async function shareImage(s){
 const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;
 const g=c.getContext('2d');
 const F='"One More Display", "Arial Narrow", sans-serif';
 try{await Promise.all(['800 italic 100px','700 italic 40px','700 40px'].map(f=>document.fonts.load(f+' "One More Display"')))}catch{}
 const ink='#F5F2ED',dim='rgba(245,242,237,.56)',red='#E5342A';
 g.fillStyle='#0D0C0B';g.fillRect(0,0,W,H);
 // Big slash in the background, at the angle of the logo.
 g.save();g.globalAlpha=.08;g.fillStyle=red;g.translate(W/2,H*.42);g.rotate(-21*Math.PI/180);g.fillRect(-W,-60,W*2,120);g.restore();
 // Logo and wordmark.
 const logo=(x,y,sc)=>{g.save();g.translate(x,y);g.scale(sc,sc);g.fillStyle=ink;for(let i=0;i<4;i++)g.fill(new Path2D('M'+(17+19*i)+' 4h12l-6 64H'+(11+19*i)+'z'));g.fillStyle=red;g.fill(new Path2D('M1 49l98-37v12L1 61z'));g.restore()};
 logo(80,96,1.1);
 g.fillStyle=ink;g.font='800 italic 64px '+F;g.textBaseline='alphabetic';g.fillText('ONE MORE',210,158);
 // Title.
 const all=s.items.flatMap(x=>x.sets.filter(r=>r.ok));
 g.fillStyle=red;g.font='700 italic 40px '+F;g.fillText((s.imported?'SÉANCE · DATE ESTIMÉE':longDate(s.date).toUpperCase()),80,330);
 g.fillStyle=ink;let size=130;g.font='800 italic '+size+'px '+F;
 const title=planName(s.plan).toUpperCase();
 while(g.measureText(title).width>W-160&&size>70){size-=6;g.font='800 italic '+size+'px '+F}
 wrap(g,title,80,330+size+10,W-160,size*.95);
 // Tally of the sets.
 let tx=80,ty=760;const bar=new Path2D('M10 4h9l-5 56h-9z');
 for(let k=0;k<all.length&&k<40;k++){
  const grp=Math.floor(k/5),pos=k%5,gx=tx+(grp%6)*150,gy=ty+Math.floor(grp/6)*100;
  g.save();g.translate(gx,gy);g.scale(1.3,1.3);
  if(pos<4){g.translate(pos*15,0);g.fillStyle=ink;g.fill(bar)}else{g.fillStyle=red;g.fill(new Path2D('M1 44l70-28v9L1 53z'))}
  g.restore();
 }
 // Stats.
 const vol=s.items.reduce((n,x)=>n+volumeOf(x.sets.filter(r=>r.ok),x.mode),0),dur=sessionDuration(s);
 const stats=[[all.length,'SÉRIES'],[repsOf(all),'RÉPÉTITIONS'],vol?[fmt(Math.round(vol)),'KG SOULEVÉS']:null,dur?[durationLabel(dur),'DURÉE']:null].filter(Boolean).slice(0,3);
 const sy=ty+Math.ceil(Math.min(all.length,40)/30)*100+150;
 stats.forEach(([v,l],k)=>{const x=80+k*(W-160)/stats.length;g.fillStyle=ink;g.font='800 italic 96px '+F;g.fillText(String(v),x,sy);g.fillStyle=dim;g.font='700 30px '+F;g.fillText(l,x,sy+46)});
 // Exercises with their progress.
 let y=sy+150;
 const seen=new Set();
 for(const x of s.items){
  const key=x.ex+'|'+x.mode;if(seen.has(key)||y>H-260)continue;seen.add(key);
  const hist=performances(state,s.gym,x.ex,x.mode),i=hist.findIndex(p=>p.s.id===s.id);if(i<0)continue;
  const rows=hist[i].rows,cmp=compareRows(hist[i-1]?.rows,rows,x.mode),rec=recordMessage(hist,i,x.mode);
  g.fillStyle='rgba(245,242,237,.14)';g.fillRect(80,y-58,W-160,2);
  g.fillStyle=ink;g.font='700 italic 46px '+F;g.fillText(clip(g,exercise(x.ex).name.toUpperCase(),W-420),80,y);
  g.fillStyle=dim;g.font='700 32px '+F;g.fillText(clip(g,rows.map(r=>setShort(r,x.mode)).join('  ·  '),W-420),80,y+44);
  g.textAlign='right';g.font='800 italic 40px '+F;
  g.fillStyle=rec?red:cmp.tone==='up'?red:dim;g.fillText(rec?'RECORD':cmp.tone==='up'?cmp.text.split(' · ')[0].toUpperCase():'',W-80,y+20);
  g.textAlign='left';
  y+=130;
 }
 g.fillStyle=dim;g.font='700 italic 36px '+F;g.fillText(gymName(s.gym).toUpperCase(),80,H-100);
 g.fillStyle=red;g.textAlign='right';g.font='800 italic 44px '+F;g.fillText('ONE MORE.',W-80,H-100);g.textAlign='left';
 return new Promise(res=>c.toBlob(res,'image/png'));
}
function wrap(g,text,x,y,max,lh){
 const words=text.split(' ');let line='';
 for(const w of words){const t=line?line+' '+w:w;if(g.measureText(t).width>max&&line){g.fillText(line,x,y);y+=lh;line=w}else line=t}
 g.fillText(line,x,y);
}
function clip(g,t,max){if(g.measureText(t).width<=max)return t;while(t.length>1&&g.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'}
A.shareReport=async id=>{
 const s=state.sessions.find(t=>t.id===id);if(!s)return;
 const blob=await shareImage(s);if(!blob)return toast('Image indisponible sur cet appareil.',{kind:'warn'});
 const file=new File([blob],'one-more-'+s.date+'.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'One More · '+planName(s.plan)})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
