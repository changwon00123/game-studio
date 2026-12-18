import {BY_ID,THEMES} from '../../data/items.js?v=2.3.1';
import {rect as R,poly as P,star,ellipse} from './pixels.js?v=2.3.1';
import {itemArt} from './items.js?v=2.3.1';import {slime} from './slime.js?v=2.3.1';
export const WIDTH=320,HEIGHT=240;
export const tile=(x,y)=>({x:39+x*34,y:116+y*24});
export const toTile=(x,y)=>({x:Math.max(0,Math.min(7,Math.round((x-39)/34))),y:Math.max(0,Math.min(4,Math.round((y-116)/24)))});
export function roomArt(g,r,t=0,opt={}){g.imageSmoothingEnabled=false;let q=THEMES[BY_ID[r?.theme]?.color??0]||THEMES[0];R(g,0,0,320,240,'#273b45');R(g,7,7,306,225,'#1f303b');R(g,13,13,294,91,q[0]);R(g,13,13,294,5,q[1]);for(let x=15;x<307;x+=18){R(g,x,19,1,82,q[2]);R(g,x+1,19,1,82,q[1]+'44')}R(g,13,98,294,6,q[5]);R(g,13,104,294,121,q[3]);for(let y=104;y<225;y+=12){R(g,13,y,294,1,q[4]);for(let x=13+((y/12|0)%2)*18;x<307;x+=36)R(g,x,y,1,12,q[4])}R(g,13,225,294,6,q[5]);R(g,13,13,3,212,q[5]);R(g,304,13,3,212,q[5]);
 // animated landscape behind the window
 let dark=[2,4,8,10].includes(BY_ID[r?.theme]?.color);R(g,121,27,78,58,q[5]);R(g,124,30,72,50,'#f7e6c9');R(g,128,34,64,42,dark?'#34446a':'#90cbd7');if(dark){ellipse(g,177,45,7,7,'#f2e6ba');ellipse(g,180,43,6,6,'#34446a');for(let i=0;i<6;i++)star(g,133+i*9,40+(i*7)%27,'#d8e7ff',1+(Math.sin(t/650+i)>.6?1:0))}else{let cloud=Math.round(Math.sin(t/2800)*4);R(g,133+cloud,43,20,4,'#f6f2dc');R(g,138+cloud,40,11,5,'#f6f2dc');P(g,[[128,76],[146,55],[165,76]],'#8eb59c');P(g,[[149,76],[177,57],[192,72],[192,76]],'#639b91');}R(g,158,31,4,49,'#f7e6c9');R(g,125,54,70,4,'#f7e6c9');R(g,119,80,82,5,'#fff0d3');
 R(g,56,37,32,25,q[5]);R(g,59,40,26,19,q[1]);P(g,[[61,57],[70,46],[78,57],[84,50],[84,57]],q[6]);star(g,80,44,'#fff2b4',2);R(g,237,35,25,27,q[5]);R(g,240,38,19,21,q[1]);ellipse(g,249,48,6,6,q[6]);star(g,249,48,q[5],3);
 if(!r)return;const furn=(r.furniture||[]).filter(f=>BY_ID[f.id]&&Number.isFinite(f.x)&&Number.isFinite(f.y));for(const f of furn.filter(f=>BY_ID[f.id].art==='rug')){let p=tile(f.x,f.y);itemArt(g,BY_ID[f.id],p.x,p.y,t,f.flip,.82)}
 if(opt.grid){for(let y=0;y<5;y++)for(let x=0;x<8;x++){const p=tile(x,y);R(g,p.x-1,p.y-1,3,3,'#fff3c888')}}
 const list=furn.filter(f=>BY_ID[f.id].art!=='rug').map(f=>({...f,...{px:tile(f.x,f.y).x,py:tile(f.x,f.y).y}}));const pos=opt.pos||{x:160,y:188};list.push({isSlime:true,px:pos.x,py:pos.y});list.sort((a,b)=>a.py-b.py).forEach(f=>{if(f.isSlime)slime(g,f.px,f.py,t,r,opt.moving,.95);else{itemArt(g,BY_ID[f.id],f.px,f.py,t+(f.x*161+f.y*127),f.flip,.82);if(f.key===opt.selected){R(g,f.px-11,f.py+3,23,2,'#fff2a0');star(g,f.px,f.py-53,'#fff2a0',3)}}});
 if(opt.target){const {x,y}=tile(opt.target.x,opt.target.y);R(g,x-14,y-8,28,2,'#fff6b4');R(g,x-14,y+7,28,2,'#fff6b4');R(g,x-14,y-8,2,17,'#fff6b4');R(g,x+12,y-8,2,17,'#fff6b4');if(opt.target.id)itemArt(g,BY_ID[opt.target.id],x,y,t,false,.82)}
}
export function runRoom(canvas,getRoom,getOptions=()=>({})){canvas.width=WIDTH;canvas.height=HEIGHT;const g=canvas.getContext('2d');let raf=0,active=true;function frame(t){if(!active)return;roomArt(g,getRoom(),t,getOptions(t));raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);return()=>{active=false;cancelAnimationFrame(raf)}}
export function thumbnail(room){const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;roomArt(c.getContext('2d'),room,1000);c.className='thumb';return c}
