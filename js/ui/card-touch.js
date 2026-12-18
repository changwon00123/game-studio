// Pixel-style interactive effects drawn over the card. Purely decorative: no game state.
const TAU=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(1,n));
export const TOUCH_PROFILES=Object.freeze({
 common:{life:720,count:12,palette:['#a8f7ff','#56c7e9','#e5ffff']},
 rare:{life:540,count:5,palette:['#81c9ff','#b4a8ff','#e1faff']},
 epic:{life:1000,count:26,palette:['#ffdc77','#ff9bcf','#ab9aff','#92e8ff','#fff4b5']}
});
export function createTouchEffects(canvas,tier,{reduced=false,random=Math.random}={}){
 const profile=TOUCH_PROFILES[tier]||TOUCH_PROFILES.common,g=canvas.getContext('2d');
 let bursts=[],w=0,h=0,last=-Infinity;
 const resize=()=>{const r=canvas.getBoundingClientRect();let nw=Math.max(1,Math.round(r.width/2)),nh=Math.max(1,Math.round(r.height/2));if(nw!==w||nh!==h){w=canvas.width=nw;h=canvas.height=nh;if(g)g.imageSmoothingEnabled=false}return r};
 function add(clientX,clientY,now){if(!g||now-last<45)return false;const r=resize();if(!r.width||!r.height)return false;last=now;
  const x=clamp((clientX-r.left)/r.width),y=clamp((clientY-r.top)/r.height);
  const parts=Array.from({length:profile.count},(_,i)=>({a:i/profile.count*TAU+(random()-.5)*.55,v:16+random()*34,s:1+Math.floor(random()*3),color:profile.palette[i%profile.palette.length],zig:Array.from({length:5},()=>random()-.5)}));
  bursts.push({x,y,at:now,parts});if(bursts.length>16)bursts.shift();return true;
 }
 function pixel(x,y,s,c){g.fillStyle=c;g.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)}
 function ring(x,y,r,c,alpha){g.globalAlpha=alpha;g.strokeStyle=c;g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()}
 function paint(now){if(!g)return;resize();g.clearRect(0,0,w,h);bursts=bursts.filter(b=>now-b.at<profile.life);for(const b of bursts){const p=clamp((now-b.at)/profile.life),x=b.x*w,y=b.y*h,fade=(1-p)**.7;
  if(reduced){ring(x,y,10,profile.palette[0],fade*.8);g.globalAlpha=fade;pixel(x,y,3,profile.palette[1]);continue}
  if(tier==='rare'){
   // Branching bolts radiate from the actual point of contact; one smooth fade, no flicker.
   for(const a of b.parts){const len=a.v*(.75+.25*Math.min(1,p*5));let pts=[[x,y]];for(let i=1;i<=5;i++){let along=len*i/5,side=a.zig[i-1]*14;pts.push([x+Math.cos(a.a)*along-Math.sin(a.a)*side,y+Math.sin(a.a)*along+Math.cos(a.a)*side])}
    const trace=()=>{g.beginPath();pts.forEach(([xx,yy],i)=>i?g.lineTo(Math.round(xx),Math.round(yy)):g.moveTo(Math.round(xx),Math.round(yy)));g.stroke()};g.globalAlpha=fade*.45;g.strokeStyle='#6991ff';g.lineWidth=5;trace();g.globalAlpha=fade;g.strokeStyle=a.color;g.lineWidth=1.5;trace();}
   ring(x,y,5+22*p,'#96ddff',fade*.65);
  }else if(tier==='epic'){
   // Firework stars split outward with short trails and gravity.
   ring(x,y,6+45*p,'#ffe2a0',fade*.6);
   for(const a of b.parts){let d=a.v*(1-(1-p)**2)*1.5,dx=Math.cos(a.a)*d,dy=Math.sin(a.a)*d+22*p*p;g.globalAlpha=fade*.5;pixel(x+dx*.82,y+dy*.82,1,a.color);g.globalAlpha=fade;pixel(x+dx,y+dy,a.s,a.color);if(a.s===3){pixel(x+dx-3,y+dy,1,a.color);pixel(x+dx+3,y+dy,1,a.color);pixel(x+dx,y+dy-3,1,a.color);pixel(x+dx,y+dy+3,1,a.color)}}
  }else{
   // Two ripples and round-ish pixel droplets, with a small splash arc.
   ring(x,y,4+35*p,'#8eeaff',fade*.9);ring(x,y,2+24*p,'#c6ffff',fade*.55);
   for(const a of b.parts){let d=a.v*p,xx=x+Math.cos(a.a)*d,yy=y+Math.sin(a.a)*d+18*p*p;g.globalAlpha=fade;pixel(xx,yy,a.s+1,a.color);pixel(xx,yy-a.s/2,1,'#e5ffff')}
  }
 }g.globalAlpha=1;}
 return {add,paint,clear(){bursts=[];if(g)g.clearRect(0,0,w,h)},get count(){return bursts.length}};
}
