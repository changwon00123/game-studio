import {GROUP_EFFECTS} from './group-quiz.js?v=2.3.1';
import {EXTRA_ITEMS,EXTRA_THEMES} from './items-extra.js?v=2.3.1';
// Add items here. `art` chooses a pixel sprite in js/render/items.js; `color` is a palette index.
const group=(category,art,names,prices,colors=[])=>names.map((name,i)=>({id:`${art}_${i}`,name,category,art,color:colors[i]??i,price:prices[i]??prices[0]}));
export const CATEGORIES={furniture:'가구',tech:'전자·게임',nature:'자연·펫',fantasy:'판타지',theme:'벽·바닥',skin:'슬라임',hat:'머리 장식',wear:'꾸미기',effect:'오라'};
export const ITEMS=[
 ...group('furniture','bed',['딸기 침대','민트 침대','별빛 침대','왕실 침대'],[80,100,160,240]),
 ...group('furniture','sofa',['복숭아 소파','숲속 소파','라벤더 소파','황금 소파'],[90,110,160,220]),
 ...group('furniture','table',['원목 테이블','민트 테이블','마법 테이블'],[60,80,130]),
 ...group('furniture','shelf',['작은 책장','동화 책장','연구 자료실'],[100,140,180]),
 ...group('furniture','rug',['꽃잎 러그','초록 러그','별자리 러그','왕실 러그'],[45,65,95,130]),
 ...group('furniture','lamp',['노을 스탠드','민트 스탠드','달빛 스탠드'],[60,90,140]),
 ...group('furniture','piano',['작은 피아노','별빛 피아노'],[180,300]),
 ...group('furniture','fire',['벽난로','마법 벽난로'],[150,250]),
 ...group('tech','pc',['홈 PC','민트 게이밍 PC','네온 게이밍 PC'],[120,180,300]),
 ...group('tech','arcade',['레트로 오락기','우주 오락기','황금 오락기'],[150,220,340]),
 ...group('tech','tv',['레트로 TV','홀로그램 TV'],[100,220]),
 ...group('tech','robot',['꼬마 로봇','우주 로봇','골드 로봇'],[160,230,350]),
 ...group('tech','rocket',['미니 로켓','달 탐사 로켓'],[200,340]),
 ...group('nature','plant',['작은 화분','꽃 화분','마법 새싹'],[45,75,140]),
 ...group('nature','tank',['금붕어 수족관','해파리 수족관','심해 수족관'],[120,190,300]),
 ...group('nature','pet',['아기 고양이','아기 토끼','아기 드래곤'],[100,160,320]),
 ...group('nature','tree',['미니 나무','벚꽃 나무','별빛 나무'],[90,150,240]),
 ...group('fantasy','crystal',['분홍 수정','에메랄드 수정','별의 수정','태양 수정'],[100,150,220,350]),
 ...group('fantasy','chest',['보물 상자','마법 상자','황금 상자'],[90,160,260]),
 ...group('fantasy','mushroom',['빨간 버섯','초록 버섯','빛나는 버섯'],[45,70,110]),
 ...group('fantasy','portal',['달빛 포털','숲의 포털','우주 포털'],[200,260,400]),
 ...group('fantasy','fountain',['작은 분수','마법 분수'],[170,280]),
 ...group('theme','theme',['포근한 원목','민트 정원','보랏빛 마법','왕실 크림','심해 기지','딸기 우유'],[0,60,100,120,180,80]),
 ...group('skin','skin',['민트','딸기','소다','푸딩','포도','복숭아','밤하늘','무지개','유령','고양이','토끼','로봇'],[0,0,0,0,0,60,120,180,120,140,140,220]),
 ...group('hat','hat',['왕관','마법사 모자','새싹','버섯 모자','리본','고양이 귀','토끼 귀','우주 헬멧','베레모','별 머리핀','해적 모자','파티 모자'],[50,80,0,70,50,70,80,180,60,100,120,90]),
 ...group('wear','wear',['빨간 목도리','민트 리본','둥근 안경','천사 날개','박쥐 날개','용사 망토','헤드셋','별 목걸이'],[50,60,70,150,150,120,100,120]),
 ...group('effect','effect',['별빛','하트','눈꽃','마법 불꽃','무지개'],[100,100,130,180,220]),
 ...EXTRA_ITEMS,
 ...GROUP_EFFECTS
];
export const BY_ID=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
export const ROOM_CATS=['furniture','tech','nature','fantasy'];
export const FREE=ITEMS.filter(i=>i.price===0).map(i=>i.id);
export const STARTER=['bed_0','rug_0','plant_0','table_0'];
export const isFurniture=id=>ROOM_CATS.includes(BY_ID[id]?.category);
export const THEMES=[['#c5d5b6','#e4ebca','#b1c2a2','#d8aa80','#c39472','#755d58','#80aa88'],['#8fcbb7','#b8e3c7','#6eb5a6','#c5c99a','#afb884','#567d73','#e6edb6'],['#8e80ac','#b4a0d0','#70688c','#a99ac3','#8f80ad','#554868','#d9bcfa'],['#efd8aa','#fff0cb','#d0ae83','#d3b695','#b79a82','#927050','#f2c47e'],['#465b83','#6f91ae','#34486e','#7188a3','#5c7292','#303a56','#89e4e5'],['#e7aebb','#f9d6d8','#c98d9f','#e6b9b2','#cf9fa2','#985c78','#f6e9cc'],...EXTRA_THEMES];
export const DIFFICULTIES=[{id:'easy',name:'쉬움',reward:50},{id:'normal',name:'보통',reward:100},{id:'hard',name:'어려움',reward:200},{id:'expert',name:'전문가',reward:350}];

export const rarity=item=>item.groupExclusive?'단체 레어':item.price>=450?'전설':item.price>=260?'특별':item.price>=130?'희귀':'일반';
