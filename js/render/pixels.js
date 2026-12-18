export function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
export function poly(g,pts,c){g.fillStyle=c;g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fill()}
export function box(g,x,y,w,h,d,front,side,top){rect(g,x,y,w,h,front);poly(g,[[x+w,y],[x+w+d,y-d/2],[x+w+d,y+h-d/2],[x+w,y+h]],side);poly(g,[[x,y],[x+d,y-d/2],[x+w+d,y-d/2],[x+w,y]],top);rect(g,x,y+h-1,w,1,side)}
export function star(g,x,y,c,r=3){rect(g,x,y-r,1,r*2+1,c);rect(g,x-r,y,r*2+1,1,c);rect(g,x-1,y-1,3,3,c)}
export function ellipse(g,x,y,rx,ry,c){for(let j=-ry;j<=ry;j++){let a=Math.floor(rx*Math.sqrt(1-j*j/(ry*ry||1)));rect(g,x-a,y+j,a*2+1,1,c)}}
export const shades=[['#e89aab','#b56d86','#ffe0d6'],['#8ecdb0','#568e85','#d9efb6'],['#aaa0e8','#746ba9','#e1d2ff'],['#e8c06e','#a67b50','#fff0b5'],['#73b5d7','#455d92','#c5edfc']];
