import { dining, walls } from './plan.js';

// Attach both frames to the dining face of the bathroom partition so they
// disappear with that wall when the camera looks in from the other side.
const wall=walls.findIndex(([axis,,,,a,b])=>axis==='x'&&a===7&&b===4);
const face=walls[wall][1]+walls[wall][7]/2;
export const diningPrints=[-.33,.33].map(dx=>[4,dining.tableX+dx,1.48,face+.02,.54,.70,.04,'wall'+wall,4]);

function landscape(canvas,evening){
  const c=canvas(480,660);
  function fill(color,path){
    c.fillStyle=color;
    c.fill(new Path2D(path));
  }
  c.fillStyle=evening?'#92bab6':'#f7dfb6';
  c.fillRect(0,0,480,660);
  c.fillStyle=evening?'#fff2c9':'#dc5935';
  c.beginPath();
  c.arc(evening?315:165,190,104,0,Math.PI*2);
  c.fill();
  for(const [x,y,s] of [[0,0,1],[57,-35,.72],[89,9,.54]]){
    c.save();
    c.translate((evening?66:302)+x,130+y);c.scale(s,s);
    fill('#2b4241','M0 0 Q22 1 29 11 Q40 -4 63 -6 Q42 1 30 21 Q17 6 0 0');
    c.restore();
  }
  if(evening){
    fill('#dae0c5','M0 225 Q96 165 221 260 T480 207 V660 H0Z');
    fill('#62928b','M0 288 Q95 227 231 334 Q371 250 480 237 V660 H0Z');
    fill('#34656b','M0 408 Q165 399 301 328 T480 294 V660 H0Z');
    fill('#22444a','M0 316 Q75 324 168 378 T355 435 H0Z');
    fill('#87b7ae','M0 436 H480 V660 H0Z');
    fill('#ffebbf','M210 456 H405 L310 466Z M250 486 H346 L240 492Z M122 590 H314 L231 600Z');
    fill('#fff7dd','M207 448 V552 H132Z M217 474 L263 552 H217Z');
    fill('#9c4227','M123 560 H279 L253 581 H146Z');
    fill('#234146','M480 514 Q381 601 118 660 H480Z');
  }else{
    fill('#e9ab63','M0 215 Q70 213 189 291 Q289 237 480 225 V660 H0Z');
    fill('#c86c43','M0 357 Q188 389 305 312 T480 272 V660 H0Z');
    fill('#914535','M0 276 Q120 295 227 380 T480 443 V660 H0Z');
    fill('#567874','M0 532 Q161 465 277 444 T480 338 V660 H0Z');
    fill('#223f41','M0 441 Q156 475 278 566 Q362 608 480 615 V660 H0Z');
    for(const [x,y,h] of [[49,464,124],[110,497,213],[178,519,151],[225,555,92]]){
      c.save();
      c.translate(x,y);c.scale(h/100,h/100);
      fill('#223f41','M0 -100 L14 -55 H9 L22 -26 H15 L29 0 H-29 L-15 -26 H-22 L-9 -55 H-14Z');
      c.restore();
    }
  }
  return c;
}

export function hangDiningPrints({part,box,canvas,panel}){
  const rim=.022,walnut=0x71452e;
  diningPrints.forEach(([,x,y,z,w,h,d,group],i)=>{
    part(group);
    box(x,y,z-.006,w-2*rim,h-2*rim,.026,0xfff6e3);
    for(const side of [-1,1]){
      box(x+side*(w-rim)/2,y,z,rim,h,d,walnut);
      box(x,y+side*(h-rim)/2,z,w-2*rim,rim,d,walnut);
    }
    panel(x,y,z+.009,w-.12,h-.12,landscape(canvas,i===1));
  });
}
