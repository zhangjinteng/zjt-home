import { Vector3 } from 'three';
import { furniture } from './furniture.js';
import { zones } from './plan.js';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Raise labels for the narrow utility rooms and entry above their partitions.
export function roomAnchor({id,x,z}) {
  return new Vector3(x, [6,7,8,10].includes(id)?1.52:.94, z);
}

// Split long surfaces so a rotated sofa or table doesn't block empty floor
// at the corners of its screen-space bounding rectangle.
const surfaces = furniture.flatMap(([room, x, y, z, w, h, d, group, weight]) => {
  const count = Math.ceil(Math.max(w,d)/.85);
  return Array.from({length:count},(_,i)=>{
    const start = i/count-.5;
    const corners = [];
    for (const a of [-.5, .5]) for (const b of [-.5, .5]) for (const c of [-.5, .5]) {
      const u=w>d ? start+(a+.5)/count : a;
      const v=w>d ? c : start+(c+.5)/count;
      corners.push(new Vector3(x + u*w, y + b*h, z + v*d));
    }
    return { group:group || 'room'+room, corners, weight };
  });
});

export function projectFurniture(camera, width, height, visible, fixtures=[]) {
  const result = [], p = new Vector3();
  for (const { group, corners, weight=1 } of surfaces.concat(fixtures)) {
    if (!visible(group)) continue;
    let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
    for (const corner of corners) {
      p.copy(corner).project(camera);
      if (Math.abs(p.z)>1) continue;
      const x = (1+p.x)*width/2, y = (1-p.y)*height/2;
      left=Math.min(x,left); right=Math.max(x,right);
      top=Math.min(y,top); bottom=Math.max(y,bottom);
    }
    if (left<width && top<height && right>0 && bottom>0) result.push({left,top,right,bottom,weight});
  }
  return result;
}

function intersects(x,y,dx,dy,box) {
  return x+dx>box.left && x-dx<box.right && y+dy>box.top && y-dy<box.bottom;
}

// The badge must clear the other buttons. Furniture is a soft constraint:
// if space runs out, keep the room clickable and close to its anchor.
function place(pin, pins, blocked, surfaces, width, height, whole) {
  const {ax,ay,dx,dy,item}=pin, unit=dy*2;
  const reach = whole ? Math.max(unit*4,pin.row?2*dx+2*unit:0) : Math.max(unit*4, Math.min(230,height*.29));
  const nearby = surfaces.filter(r=>intersects(ax,ay,reach+dx,reach+dy,r));
  const previous = item.offset;
  let best=null, lowest=Infinity;
  function tryAt(cx,cy) {
    const x=clamp(cx,dx+7,width-dx-7), y=clamp(cy,dy+7,height-dy-7);
    const u=x-ax, v=y-ay;
    let score=(u*u+v*v)/(unit*unit);
    if (pin.row && (y-dy<pin.row.top || y+dy>pin.row.bottom)) score+=26;
    if (score>=lowest || blocked.some(r=>intersects(x,y,dx+4,dy+4,r))) return;
    // Prefer the current side when two alternatives have similar scores.
    if (previous) {
      const change=((u-previous.x)**2+(v-previous.y)**2)/(unit*unit);
      score+=Math.min(2,change)*1.8;
    }
    for (const r of nearby) {
      const overlapX=Math.min(x+dx+2,r.right)-Math.max(x-dx-2,r.left);
      const overlapY=Math.min(y+dy+2,r.bottom)-Math.max(y-dy-2,r.top);
      if (overlapX>0 && overlapY>0) score+=(r.weight??1)*(2+45*overlapX*overlapY/(4*dx*dy));
    }
    if (score>=lowest) return;
    // Don't steal a neighbouring room's anchor, or cover a previous leader.
    let nearest=(u*u+v*v);
    for (const other of pins) {
      if (other===pin) continue;
      if (whole) nearest=Math.min(nearest,(x-other.ax)**2+(y-other.ay)**2);
      if (Math.abs(x-other.ax)<dx+4 && Math.abs(y-other.ay)<dy+4) score+=24;
      if (other.pos) {
        const mx=(other.ax+other.pos.x)/2, my=(other.ay+other.pos.y)/2;
        if (Math.abs(x-mx)<dx && Math.abs(y-my)<dy) score+=14;
        if (Math.abs((ax+x)/2-other.pos.x)<other.dx && Math.abs((ay+y)/2-other.pos.y)<other.dy) score+=14;
      }
    }
    if (whole) score+=Math.min(10, 3*(u*u+v*v-nearest)/(unit*unit));
    if (score<lowest) { best={x,y}; lowest=score; }
  }
  tryAt(ax,ay);
  if (lowest>0) {
    if (previous) tryAt(ax+previous.x,ay+previous.y);
    // Test nearby boundaries exactly, then look for gaps on diagonals.
    for (const box of [...blocked,...nearby]) {
      const gap=5;
      for (const x of [box.left-dx-gap,box.right+dx+gap]) if (Math.abs(x-ax)<=reach) tryAt(x,ay);
      for (const y of [box.top-dy-gap,box.bottom+dy+gap]) if (Math.abs(y-ay)<=reach) tryAt(ax,y);
    }
    for (let r=unit*.55;r<=reach && (r/unit)**2<lowest;r+=unit*.55) {
      for (const [a,b] of directions) tryAt(ax+r*a,ay+r*b);
    }
  }
  // A very crowded view can exhaust the local candidates (e.g. a small
  // landscape screen). Keep the button accessible in the nearest free gap.
  if (!best) {
    const xs=[ax], ys=[ay];
    for (const box of blocked) {
      xs.push(box.left-dx-5,box.right+dx+5);
      ys.push(box.top-dy-5,box.bottom+dy+5);
    }
    for (const x of xs) for (const y of ys) tryAt(x,y);
  }
  if (best) {
    blocked.push({left:best.x-dx,top:best.y-dy,right:best.x+dx,bottom:best.y+dy});
    item.offset={x:best.x-ax,y:best.y-ay};
  }
  return best;
}
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8), Math.sin(i*Math.PI/8)]);

export function layoutLabels(items, camera, width, height, whole, ui, furnitureRects) {
  const pins=[], blocked=ui.slice();
  const reference=whole ? 23*Math.max(1,height/width) : 5.5*Math.max(1,1.25*height/width);
  for (const item of items) {
    const p=item.v.clone().project(camera);
    if (Math.abs(p.z)>1 || Math.abs(p.x)>1 || Math.abs(p.y)>1) { item.offset=null; continue; }
    const distance=camera.position.distanceTo(item.v);
    const scale=clamp(Math.sqrt(reference/distance),width<600 ? .91 : .85, whole ? 1.15 : 1.08);
    const ay=(1-p.y)*height/2;
    // In the dimensioned plan, move narrow balcony labels sideways before
    // letting them cross the partition onto the neighbouring balcony.
    let row;
    if (whole && camera.isOrthographicCamera && camera.up.z<-.999999) {
      const {x,z}=item.v;
      const deck=zones.find(([,l,t,r,b,finish])=>finish==='deck' && x>l && x<r && z>t && z<b);
      if (deck) {
        const pixels=height/(camera.top-camera.bottom);
        row={top:ay+(deck[2]-z)*pixels,bottom:ay+(deck[4]-z)*pixels};
      }
    }
    pins.push({item, ax:(1+p.x)*width/2, ay, scale, row,
      dx:item.width*scale/2, dy:item.height*scale/2});
  }
  for (const pin of pins) pin.pos=place(pin,pins,blocked,furnitureRects,width,height,whole);
  return pins;
}
