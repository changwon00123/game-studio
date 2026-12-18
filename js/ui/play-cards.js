import {CARD_TYPES,CARD_TIERS} from '../../data/gameplay.js?v=2.3.1';
import {BY_ID,isFurniture} from '../../data/items.js?v=2.3.1';
import {availableCards,freeSpot} from '../core/gameplay.js?v=2.3.1';
import {el,button,itemPreview,error} from './common.js?v=2.3.1';
import {animateCatalog} from './catalog.js?v=2.3.1';
import {openCardReveal} from './card-reveal.js?v=2.3.1';
const preview=id=>{let item=BY_ID[id],c=itemPreview(item);c.dataset.art=id;c._item=item;return c};
export function makeCards({getWallet,getRoom,draw,onRoom,onChange}){
 let type=null,result=null,busy=false,active=true,cancelReveal=()=>{},resultTier=null;
 function reset(){cancelReveal();type=null;result=null;resultTier=null;active=true}
 function render(c){active=true;let p=el('section','panel play-panel card-shop');c.append(p);let top=el('div','row between');top.append(el('h2','',result?'새 아이템!':type?`${type.name} 상점`:'상점'));if(type&&!result&&!busy)top.append(button('‹ 뒤로',()=>{type=null;onChange()}));p.append(top);
 if(result){let reveal=el('div','card-result');let stage=el('div','reveal-stage');let card=el('div','revealed-item');card.append(preview(result.item.id));stage.append(card);reveal.style.setProperty('--result-color',resultTier?.color||'#e2c18a');reveal.append(el('span','result-grade',resultTier?.name||''),stage,el('h2','',result.item.name),el('span','reward-pill',isFurniture(result.item.id)?'내 방에 놓았어요!':'자동 적용 완료!'));let b=button('내 집 보기',()=>{reset();onRoom()},'primary big-action');let again=button('상점으로',()=>{result=null;type=null;onChange()});reveal.append(b,again);p.append(reveal);return animateCatalog(p)}
 if(!type){let grid=el('div','card-grid');for(const kind of CARD_TYPES){let b=button('',()=>{type=kind;onChange()},'pack-card');b.style.setProperty('--pack',kind.color);b.append(el('span','pack-star','✦'),preview(kind.art),el('strong','',`${kind.name}`));grid.append(b)}p.append(grid);return animateCatalog(p)}
 let grid=el('div','tier-grid');const w=getWallet(),r=getRoom();for(const tier of CARD_TIERS){let pool=availableCards(w,type.id,tier.id);let fits=pool.length&&pool.every(i=>!isFurniture(i.id)||freeSpot(r,i.id));let b=button('',async()=>{if(busy)return;busy=true;grid.querySelectorAll('button').forEach(x=>x.disabled=true);b.classList.add('opening-pack');try{const drawn=await draw(type.id,tier.id);if(!active){busy=false;return}result=drawn;resultTier=tier;try{cancelReveal=openCardReveal(drawn.item,tier,type,{onDone:()=>{busy=false;if(active)onChange()}})}catch(e){console.error(e);busy=false;if(active)onChange()}}catch(e){busy=false;error(e);if(active)onChange()}},'tier-card');b.style.setProperty('--pack',tier.color);b.append(el('span','pack-star',tier.id==='common'?'✦':tier.id==='rare'?'✦ ✦':'✦ ✦ ✦'),el('strong','',tier.name),el('span','tier-price',`◆ ${tier.price}`));if(!pool.length)b.append(el('small','','수집 완료'));else if(!fits)b.append(el('small','','방이 가득 찼어요'));else if(w.coins<tier.price)b.append(el('small','','코인 부족'));b.disabled=busy||!pool.length||!fits||w.coins<tier.price;grid.append(b)}p.append(grid,el('p','tiny-note','등급 내 미보유 아이템이 같은 확률로 나와요.'));return ()=>{};
 }
 return {render,reset,deactivate(){active=false;cancelReveal();busy=false},get busy(){return busy},get revealing(){return !!result}};
}
