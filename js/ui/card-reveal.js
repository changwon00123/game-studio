import {createTouchEffects} from './card-touch.js?v=2.3.1';
import {el,itemPreview} from './common.js?v=2.3.1';
import {animateCatalog} from './catalog.js?v=2.3.1';

// Visual ceremony only: draw() has already committed the prize and the price.
export const REVEAL_TIMING=Object.freeze({common:4600,rare:5200,epic:5800});
export const REVEAL_PROFILES=Object.freeze({
 common:{name:'일반',color:'#a6f7b9',dark:'#122b28',mid:'#245a49',palette:['#e5ffdc','#a6f7b9','#55cc94','#ffe2a0'],particles:36,rays:8,rings:1,seal:2700,spread:.72},
 rare:{name:'희귀',color:'#8be5ff',dark:'#101c43',mid:'#164984',palette:['#e8fbff','#76dfff','#6d92ff','#c6baff'],particles:68,rays:16,rings:2,seal:3200,spread:1.08},
 epic:{name:'레어',color:'#f8ceff',dark:'#160c35',mid:'#592d8b',palette:['#fff4bd','#ffc95e','#f8a8ff','#a18aff','#fff2ff'],particles:110,rays:24,rings:3,seal:3700,spread:1.48}
});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=n=>1-Math.pow(1-clamp(n),3);
const TAU=Math.PI*2;
const pixel=(g,x,y,s,color,alpha=1)=>{g.globalAlpha=clamp(alpha);g.fillStyle=color;g.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s);g.globalAlpha=1};
function star(g,x,y,s,color,alpha=1){pixel(g,x,y,s,color,alpha);pixel(g,x,y-s,s/3,color,alpha);pixel(g,x,y+s,s/3,color,alpha);pixel(g,x-s,y,s/3,color,alpha);pixel(g,x+s,y,s/3,color,alpha)}
function polygon(g,x,y,r,n,angle,color,alpha=1,fill=false){g.globalAlpha=clamp(alpha);g.beginPath();for(let i=0;i<=n;i++){let a=angle+i/n*TAU,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;i?g.lineTo(xx,yy):g.moveTo(xx,yy)}g.closePath();if(fill){g.fillStyle=color;g.fill()}else{g.strokeStyle=color;g.lineWidth=1.5;g.stroke()}g.globalAlpha=1}
function effect(canvas,profile,id){
 const g=canvas.getContext('2d');if(!g)return {paint(){},resize(){}};
 let w=0,h=0;const resize=()=>{const r=canvas.getBoundingClientRect();const nw=Math.max(1,Math.round(r.width/2)),nh=Math.max(1,Math.round(r.height/2));if(nw!==w||nh!==h){w=canvas.width=nw;h=canvas.height=nh;g.imageSmoothingEnabled=false}};
 const motes=Array.from({length:profile.particles},(_,i)=>({a:i*2.399963,r:.38+(i*37%101)/101*.65,s:1+(i*11%4),phase:(i*17%83)/83,color:profile.palette[i%profile.palette.length]}));
 function paint(ms,reduced=false){resize();const cx=w/2,cy=h*.43,unit=Math.min(w,h),far=Math.hypot(w,h),t=ms/1000,charge=clamp(ms/profile.seal),after=ms-profile.seal,burst=clamp(after/1750),opened=after>=0;
  const grad=g.createRadialGradient(cx,cy,0,cx,cy,far*.65);grad.addColorStop(0,profile.mid);grad.addColorStop(.46,profile.dark);grad.addColorStop(1,'#080d1c');g.fillStyle=grad;g.fillRect(0,0,w,h);
  // Screen-wide starfield remains visible during both charge and reveal.
  for(let i=0;i<motes.length;i++){let m=motes[i],x=(i*71.31%101)/101*w,y=(i*39.79%103)/103*h;let a=reduced?.55:.28+.45*(.5+.5*Math.sin(t*1.65+i));star(g,x,y,i%6===0?2:1,m.color,a)}
  const glow=g.createRadialGradient(cx,cy,0,cx,cy,unit*(opened?.78:.35+.22*charge));glow.addColorStop(0,profile.color+'55');glow.addColorStop(.46,profile.color+'24');glow.addColorStop(1,profile.color+'00');g.fillStyle=glow;g.fillRect(0,0,w,h);
  // Distinct silhouettes: emerald ring, sapphire hexagons, golden astral portal.
  const rot=reduced?0:t*.22;
  if(id==='common'){
   polygon(g,cx,cy,unit*.31,32,rot,profile.color,.62);for(let i=0;i<8;i++){let a=i/8*TAU+rot;star(g,cx+Math.cos(a)*unit*.35,cy+Math.sin(a)*unit*.35,3,profile.palette[i%4],.85)}
  }else if(id==='rare'){
   polygon(g,cx,cy,unit*.34,6,rot,profile.color,.9);polygon(g,cx,cy,unit*.43,6,-rot,profile.palette[2],.62);for(let i=0;i<6;i++){let a=i/6*TAU-rot;polygon(g,cx+Math.cos(a)*unit*.46,cy+Math.sin(a)*unit*.46,6,4,a,profile.color,.8,true)}
  }else{
   polygon(g,cx,cy,unit*.33,32,rot,profile.color,.7);polygon(g,cx,cy,unit*.44,8,rot,profile.palette[1],.92);polygon(g,cx,cy,unit*.53,8,-rot,profile.palette[3],.75);for(let i=0;i<12;i++){let a=i/12*TAU+rot;star(g,cx+Math.cos(a)*unit*.55,cy+Math.sin(a)*unit*.55,i%3===0?5:3,profile.palette[i%5],.85)}
  }
  if(opened){
   // Broad steady rays, not a flash. Higher tiers extend beyond the screen.
   let rayAlpha=(id==='common'?.11:id==='rare'?.23:.34)*(1-.38*burst);
   for(let i=0;i<profile.rays;i++){let a=i/profile.rays*TAU+rot*.5;let radius=far*profile.spread;g.globalAlpha=rayAlpha;g.fillStyle=profile.palette[i%profile.palette.length];g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a-.033)*radius,cy+Math.sin(a-.033)*radius);g.lineTo(cx+Math.cos(a+.033)*radius,cy+Math.sin(a+.033)*radius);g.closePath();g.fill();g.globalAlpha=1}
   for(let i=0;i<profile.rings;i++){let p=clamp((after-i*120)/1300),r=unit*.22+ease(p)*far*.63*profile.spread;polygon(g,cx,cy,r,id==='rare'?6:40,rot,profile.palette[i%profile.palette.length],.8*(1-p))}
   for(let i=0;i<motes.length;i++){let m=motes[i],p=clamp((after-m.phase*180)/1650),r=unit*.09+ease(p)*far*.52*m.r*profile.spread;let x=cx+Math.cos(m.a)*r,y=cy+Math.sin(m.a)*r+(p*p*unit*.12);if(p<1)star(g,x,y,m.s+(id==='epic'?1:0),m.color,(1-p*.8)*.95);else if(id!=='common')pixel(g,(i*71.31%101)/101*w,((i*39.79+t*12)%103)/103*h,2,m.color,.46)}
  }else if(!reduced){
   for(let m of motes){let p=(t*.56+m.phase)%1,r=unit*.10+(1-p)*far*.42*m.r;let a=m.a+t*(id==='common'?.28:.7);let x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;star(g,x,y,m.s,m.color,Math.sin(p*Math.PI)*.92)}
  }
 }
 return {paint,resize};
}
export function openCardReveal(item,tier,type,{onDone=()=>{}}={}){
 const id=REVEAL_PROFILES[tier.id]?tier.id:'common',profile=REVEAL_PROFILES[id],duration=REVEAL_TIMING[id];
 const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const overlay=el('div',`summon-overlay summon-${id}${reduced?' summon-reduced':''}`);
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',`${profile.name} 아이템 공개`);overlay.tabIndex=-1;
 // Critical geometry is inline, so an old cached stylesheet cannot hide the ceremony.
 Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483000',display:'grid',placeItems:'center',overflow:'hidden',background:profile.dark,color:'#fff8df'});overlay.style.setProperty('--summon-color',profile.color);
 const oldFocus=document.activeElement,app=document.getElementById('app'),wasInert=app?.inert;
 const fx=el('canvas','summon-fx');fx.setAttribute('aria-hidden','true');Object.assign(fx.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',imageRendering:'pixelated'});
 const touchCanvas=el('canvas','summon-touch-fx');touchCanvas.setAttribute('aria-hidden','true');Object.assign(touchCanvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'3',pointerEvents:'none',imageRendering:'pixelated'});
 const content=el('div','summon-content'),grade=el('div','summon-grade',profile.name+' 아이템'),stage=el('div','summon-stage'),card=el('div','summon-card');
 const back=el('div','summon-back');back.append(el('span','summon-emblem','✦'),el('span','summon-back-stars','✦'.repeat(id==='common'?1:id==='rare'?2:3)),el('small','',`${type.name}`));
 const front=el('div','summon-front');front.hidden=true;const art=itemPreview(item);art.dataset.art=item.id;art._item=item;front.append(el('span','summon-grade',profile.name),art,el('span','summon-item-name',item.name));card.append(back,front);stage.append(card);
 const caption=el('div','summon-caption','아이템을 여는 중');caption.setAttribute('aria-live','polite');const meter=el('div','summon-meter'),bar=el('i');meter.append(bar);
 const skip=el('button','summon-skip','건너뛰기');skip.type='button';content.append(grade,stage,caption,meter);overlay.append(fx,content,touchCanvas,skip);document.body.append(overlay);if(app)app.inert=true;overlay.focus({preventScroll:true});
 let ended=false,raf=0,finishTimer=0,stopArt=()=>{},revealed=false;const start=performance.now();const renderer=effect(fx,profile,id),touchFX=createTouchEffects(touchCanvas,id,{reduced});
 overlay.addEventListener('pointerdown',e=>{if(ended||e.target.closest('button')||e.button!==0)return;touchFX.add(e.clientX,e.clientY,performance.now())});
 function showPrize(){if(revealed)return;revealed=true;overlay.classList.add('summon-unsealed');back.hidden=true;front.hidden=false;caption.textContent=item.name;grade.textContent=`${profile.name} 획득!`;if(!reduced)stopArt=animateCatalog(overlay)}
 function close(complete=false){if(ended)return;ended=true;clearTimeout(finishTimer);cancelAnimationFrame(raf);stopArt();touchFX.clear();overlay.remove();if(app)app.inert=wasInert??false;if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true});if(complete)onDone()}
 skip.addEventListener('click',()=>close(true));
 function frame(now){if(ended)return;const ms=clamp(now-start,0,duration),after=ms-profile.seal;renderer.paint(reduced?profile.seal+1750:ms,reduced);bar.style.width=`${ms/duration*100}%`;touchFX.paint(now);
  if(reduced){showPrize();card.style.transform='none'}else{
   let appear=ease(ms/550),float=Math.sin(ms/320)*(id==='epic'?5:3);let xScale=1,scale=.78+appear*.22;
   if(after>=-280&&after<280){xScale=Math.max(.035,Math.abs(after)/280);if(after>=0)showPrize()}
   else if(after>=280){showPrize();scale=1+.10*Math.max(0,1-(after-280)/650)}
   else{scale*=1+.025*Math.sin(ms/220);if(ms>profile.seal-850)caption.textContent='개봉 중…'}
   card.style.transform=`translateY(${float}px) scale(${scale}) scaleX(${xScale})`;card.style.opacity=String(.25+.75*appear);
  }
  if(ms>=duration)close(true);else raf=requestAnimationFrame(frame)
 }
 // First frame is synchronous. No dependency on CSS animationend or motion preference.
 renderer.paint(reduced?profile.seal+1750:0,reduced);if(reduced)showPrize();raf=requestAnimationFrame(frame);finishTimer=setTimeout(()=>close(true),duration+250);
 return ()=>close(false);
}
