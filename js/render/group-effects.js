// Exclusive layered pixel auras; each animation is computed locally, no network writes.
import {rect as R,poly as P,star,ellipse} from './pixels.js?v=2.3.1';
const rainbow=['#ff8bac','#ffc77e','#fff0a0','#a6f7b2','#81dcff','#b5a9ff'];
const pixelLine=(g,x,y,xx,yy,color,size=2)=>{let steps=Math.max(1,Math.ceil(Math.max(Math.abs(xx-x),Math.abs(yy-y))));for(let i=0;i<=steps;i++){let p=i/steps;R(g,x+(xx-x)*p,y+(yy-y)*p,size,size,color)}};
export function groupAura(g,n,top,t,front){
 if(n<90||n>95)return;
 const cy=top+13,phase=t/550,pulse=(Math.sin(t/350)+1)/2;
 if(!front){
  if(n===90){for(let k=0;k<3;k++)for(let i=0;i<32;i++){const a=i/32*Math.PI*2+phase*.25;R(g,Math.cos(a)*35,cy+Math.sin(a)*17+k*2,2,2,['#7f75e0','#b5a3ff','#77d8f5'][k]+'88')}}
  if(n===91){ellipse(g,0,cy,38,23,'#597fd344');for(let side of [-1,1]){let x=side*31;pixelLine(g,x,top-16,x-side*6,top+1,'#94dfff',2);pixelLine(g,x-side*6,top+1,x+side*4,top-2,'#c4f8ff',2);pixelLine(g,x+side*4,top-2,x-side*3,top+14,'#b3dcff',2)}}
  if(n===92){for(let i=0;i<20;i++){let a=i*.19+phase*.45;R(g,Math.cos(a)*40,cy+Math.sin(a)*21,4,3,i%2?'#6bc99a77':'#bcf5ab88')}}
  if(n===93){for(let a of [-1,1]){let z=Math.sin(phase*1.6)*4;for(let k=0;k<4;k++){let x=a*(13+k*6);P(g,[[a*10,top+20],[x,top+3-k*5+z],[a*(18+k*5),top+14-k*2],[a*12,top+24]],['#e47a55','#f49e53','#ffd16d','#fff0a3'][k])}}}
  if(n===94){for(let k=0;k<6;k++)for(let i=0;i<22;i++){const a=i/22*Math.PI;R(g,Math.cos(a)*(20+k*3),top-4-Math.sin(a)*(9+k*2),3,2,rainbow[k]+'cc')}}
  if(n===95){for(let i=0;i<36;i++){const a=i/36*Math.PI*2+phase*.12;R(g,Math.cos(a)*36,cy+Math.sin(a)*23,2,2,i%2?'#fff1b0':'#dfac51')}for(let k=0;k<8;k++){const a=k/8*Math.PI*2+phase*.2;pixelLine(g,Math.cos(a)*23,cy+Math.sin(a)*16,Math.cos(a)*(33+pulse*6),cy+Math.sin(a)*(21+pulse*5),'#f7cf6a66',2)}}
  return;
 }
 for(let i=0;i<13;i++){
  const a=phase*(n===91?1.8:.55)+i*Math.PI*2/13,x=Math.round(Math.cos(a)*(29+(i%3)*4)),y=cy+Math.round(Math.sin(a)*22);
  const palette=n===90?['#e8dbff','#78d4ff','#baa4ff']:n===91?['#d8faff','#8bd9ff','#fee9a7']:n===92?['#e8ffc9','#7edba6','#f7e7a1']:n===93?['#ffe5ab','#fbad67','#f47f73']:n===94?rainbow:['#fff6bd','#f4cc63','#e6a84c'];
  if(i%3===0)star(g,x,y,palette[i%palette.length],2+(Math.sin(phase+i)>.6?1:0));else R(g,x,y,2,2,palette[i%palette.length]);
 }
 if(n===92){let a=phase*.9,x=Math.cos(a)*36,y=cy+Math.sin(a)*22,dir=Math.sin(a)>0?-1:1;for(let i=5;i>0;i--){let b=a-i*.17;ellipse(g,Math.cos(b)*36,cy+Math.sin(b)*22,3,2,'#65b78a')}R(g,x-5,y-4,10,7,'#408d71');R(g,x-4,y-5,8,6,'#aee6a2');R(g,x+dir*3,y-4,2,2,'#3d5e54');R(g,x-3,y-7,2,3,'#fff3a4');R(g,x+2,y-7,2,3,'#fff3a4');R(g,x-2,y+2,5,2,'#f1c58f')}
 if(n===91){const a=phase*2;let x=Math.round(Math.cos(a)*32),y=cy+Math.round(Math.sin(a)*20);pixelLine(g,x,y-8,x-4,y,'#e6fbff',2);pixelLine(g,x-4,y,x+4,y-3,'#c2e8ff',2);pixelLine(g,x+4,y-3,x,y+7,'#e6fbff',2)}
 if(n===95){let z=top-12-Math.round(pulse*2);R(g,-10,z+4,20,3,'#d49b44');R(g,-9,z-1,18,6,'#ffd665');for(const x of [-8,-1,6])R(g,x,z-5,3,6,'#ffe8a2');R(g,-1,z+1,3,3,'#f8a6a7')}
}
