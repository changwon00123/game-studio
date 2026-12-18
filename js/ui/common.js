import {BY_ID} from '../../data/items.js?v=2.3.1';import {itemArt} from '../render/items.js?v=2.3.1';
export const $=(s,root=document)=>root.querySelector(s);
export const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x};
export const button=(text,fn,cls='')=>{let b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};
let timer;export function toast(message){const t=$('#toast');t.textContent=message;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2800)}
export function error(e){console.error(e);const msg=e?.code==='permission-denied'?'권한이 없어요. 수업 단계 또는 Firebase 규칙을 확인해 주세요.':e?.code==='unavailable'?'연결이 불안정해요. 다시 시도해 주세요.':e?.message||'오류가 발생했어요.';toast(msg)}
export async function busy(b,fn){if(b?.disabled)return;if(b)b.disabled=true;try{return await fn()}catch(e){error(e)}finally{if(b)b.disabled=false}}
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function itemPreview(item){let c=el('canvas');c.width=72;c.height=70;let g=c.getContext('2d');g.imageSmoothingEnabled=false;itemArt(g,item,36,61,1100,false,.86);return c}
export function confetti(){let c=el('div','confetti');for(let i=0;i<55;i++){let p=el('i');p.style.left=`${Math.random()*100}%`;p.style.background=['#f7d888','#a4e0be','#ed9fae','#b6a5eb'][i%4];p.style.animationDelay=`${Math.random()*1.2}s`;c.append(p)}document.body.append(c);setTimeout(()=>c.remove(),4400)}
export function formatTime(ms){let s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
