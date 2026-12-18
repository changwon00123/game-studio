import {ITEMS,isFurniture} from './items.js?v=2.3.1';
import {QUESTIONS} from './questions.js?v=2.3.1';
import {CHALLENGE_QUESTIONS} from './challenge-questions.js?v=2.3.1';
import {ROUND_EXTRA} from './round-questions-extra.js?v=2.3.1';
export const CARD_TYPES=[{id:'furniture',name:'가구',art:'sofa_0',color:'#efb977'},{id:'theme',name:'방',art:'theme_8',color:'#83cfc4'},{id:'pet',name:'펫',art:'pet_0',color:'#ed9abd'},{id:'skin',name:'스킨',art:'skin_22',color:'#ab9bea'}];
export const CARD_TIERS=[{id:'common',name:'일반',price:100,color:'#b7d9c3'},{id:'rare',name:'희귀',price:220,color:'#8ac6ff'},{id:'epic',name:'레어',price:400,color:'#dfafff'}];
export const petArts=new Set(['pet','penguin','fox','jelly']);
export function cardType(item){if(item.category==='theme')return 'theme';if(petArts.has(item.art))return 'pet';if(isFurniture(item.id))return 'furniture';return 'skin'}
// Divide by original price within each category. Each tier always has a distinct pool.
export const CARD_POOLS=Object.fromEntries(CARD_TYPES.map(({id})=>{let list=ITEMS.filter(i=>i.price>0&&!i.groupExclusive&&cardType(i)===id).sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id));let n=list.length;return [id,Object.fromEntries(CARD_TIERS.map((tier,j)=>[tier.id,list.slice(Math.floor(n*j/3),Math.floor(n*(j+1)/3))]))]}));
export const ROUND_LEVELS=[{id:'easy',name:'쉬움',reward:150,color:'#94d4ab'},{id:'normal',name:'보통',reward:300,color:'#8ac6ff'},{id:'hard',name:'어려움',reward:600,color:'#ed9ac6'}];
import {NEWS_QUESTIONS,NEWS_SOURCES,NEWS_ORDER} from './news-questions.js?v=2.3.1';
import {formatRoundQuestion} from './round-format.js?v=2.3.1';
export {NEWS_SOURCES,NEWS_ORDER};
export const ROUND_QUESTIONS=[...NEWS_QUESTIONS,...[...QUESTIONS.filter(q=>['easy','normal'].includes(q.level)),...ROUND_EXTRA,...CHALLENGE_QUESTIONS].map(formatRoundQuestion)];
