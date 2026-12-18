import {rarity} from '../../data/items.js?v=2.3.1';
import {itemArt} from '../render/items.js?v=2.3.1';
export function filterCatalog(items,wallet,cat,{owned=false,search='',grade='',sort='default',affordable=false}={}){
 const term=search.trim().toLowerCase();const result=items.filter(i=>i.category===cat&&(!i.groupExclusive||wallet.owned.includes(i.id))&&(!owned||wallet.owned.includes(i.id))&&(!term||i.name.toLowerCase().includes(term))&&(!grade||rarity(i)===grade)&&(!affordable||wallet.owned.includes(i.id)||i.price<=wallet.coins));
 if(sort==='low')result.sort((a,b)=>a.price-b.price);if(sort==='high')result.sort((a,b)=>b.price-a.price);return result;
}
// Only canvases on the visible portion of the active catalog are animated, capped at 12 FPS.
export function animateCatalog(grid){let raf=0,last=-100,active=true;function frame(t){if(!active||!grid.isConnected)return;if(t-last>83){last=t;for(const c of grid.querySelectorAll('canvas[data-art]')){const r=c.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;let g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);itemArt(g,c._item,36,61,t,false,.86)}}raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame);return()=>{active=false;cancelAnimationFrame(raf)}}
