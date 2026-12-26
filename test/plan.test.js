import { test } from 'node:test';
import assert from 'node:assert/strict';
import { axes, balconyEnd, rails, walls, zones } from '../src/plan.js';
import { acs, appliances, lights, rooms } from '../src/data.js';
import { buildShell, showPart } from '../src/architecture.js';
import { sideboardBounds } from '../src/sideboard.js';
import { loungeFurniture } from '../src/lounge.js';

function roomAt(x,z){
  return zones.find(([,left,top,right,bottom])=>left<x && x<right && top<z && z<bottom)?.[0] ?? null;
}

// Sample slightly beyond both faces of the thickest (20 cm) wall.
function adjacentRooms(axis,k,a,b){
  const mid=(a+b)/2;
  return [-.12,.12].map(d=>axis==='x'?roomAt(mid,k+d):roomAt(k+d,mid));
}

test('dimension chains match the four sides of the floor plan in mm',()=>{
  const segments=coords=>coords.slice(1).map((v,i)=>Math.round((v-coords[i])*1000));
  assert.deepEqual(segments(axes.top),[3000,1200,2700]);
  assert.deepEqual(segments(axes.bottom),[1500,3000,3900]);
  assert.deepEqual(segments(axes.left),[2300,3200,3000,3300]);
  assert.deepEqual(segments(axes.right),[1500,2000,6200,2100]);
});

test('floor rectangles have positive area and share at most an edge',()=>{
  for(const [i,[id,x0,z0,x1,z1]] of zones.entries()){
    assert.ok(rooms[id] && x0<x1 && z0<z1,'invalid zone '+i);
    for(const [j,[,a,b,c,d]] of zones.slice(0,i).entries()){
      assert.ok(x1<=a || c<=x0 || z1<=b || d<=z0,`overlap between zones ${i} and ${j}`);
    }
  }
});

test('room anchors and devices are inside their assigned floors',()=>{
  for(const r of rooms)assert.equal(roomAt(r.x,r.z),r.id,r.name);
  for(const d of [...lights,...appliances,...acs]){
    assert.equal(roomAt(d.x,d.z),d.room,d.name ?? 'AC '+d.room);
  }
});

test('walls and openings connect the correct rooms on both sides',()=>{
  for(const [axis,k,start,end,neg,pos,opening] of walls){
    assert.deepEqual(adjacentRooms(axis,k,start,end),[neg,pos],`${axis} wall at ${k}`);
    if(!opening)continue;
    const [a,b,type]=opening;
    assert.ok(start<=a && a<b && b<=end,type);
    assert.deepEqual(adjacentRooms(axis,k,a,b),[neg,pos],`${type} on ${axis} wall at ${k}`);
  }
});

test('the dining room right wall is solid along its entire length',()=>{
  const wall=walls.find(([axis,x,,,room])=>axis==='z' && x===4.20 && room===4);
  assert.deepEqual(wall?.slice(2,7),[-2.40,-.05,4,null,null]);
});

test('doors and living bay face the right way in close-up',()=>{
  for(const [type,axis,k,a,b,room,side] of [
    ['entry','z',1.50,-5.70,-4.70,6,-1],
    ['utility','z',-2.70,-5.15,-4.35,5,1],
    ['balconyDoor','x',2.60,-3.94,-2.80,2,-1],
    ['balconyDoor','x',2.60,-3.94,-2.80,10,1],
    ['balconyDoor','x',5.90,-1.95,-.45,1,-1],
    ['balconyDoor','x',5.90,-1.95,-.45,9,1],
    ['bay','x',3.80,1.30,3.40,0,-1]
  ]){
    const i=walls.findIndex(w=>w[6]?.[2]===type && w[1]===k);
    assert.ok(i>=0,type);
    assert.deepEqual([walls[i][0],walls[i][1],walls[i][6]],[axis,k,[a,b,type]]);
    const visible=s=>showPart('wall'+i,room,axis==='z'?s:0,axis==='x'?s:0);
    assert.ok(visible(side) && !visible(-side),type);
  }
});

test('study and main bedroom doors stand open inside the rooms, clear of the hall',()=>{
  const noop=()=>{}, parts=[];
  let key;
  buildShell({
    part:name=>{key=name}, floor:noop, ao:noop, plant:noop, glass:{}, cyl:noop, ball:noop,
    box(x,y,z,w,h,d){parts.push({key,x,y,z,w,h,d})}
  });
  for(const room of [1,2]){
    const i=walls.findIndex(w=>w.slice(4,6).includes(room)&&w.slice(4,6).includes(0));
    const [axis,k,,,,,[a,b,type],thickness]=walls[i];
    assert.equal(type,'roomDoor');
    const leaves=parts.filter(p=>p.key==='wall'+i && p.h>1.9 && (axis==='x'?p.d:p.w)>.8);
    assert.equal(leaves.length,1);
    const {x,y,z,w,h,d}=leaves[0];
    assert.ok(y-h/2>.018 && y+h/2<1.994,'clear the sill and header');
    assert.ok(Math.abs((axis==='x'?d:w)-(b-a))<.07,'leaf fits the opening');
    if(room===1){
      assert.ok(z-d/2>k+thickness/2 && z+d/2<acs.find(ac=>ac.room===1).z-.954/2);
      assert.ok(x-w/2>b-.10 && x+w/2<b,'main bedroom door rests along the east wall');
    }else{
      assert.ok(x+w/2<k-thickness/2 && x-w/2>-2,'study door clears the planter');
      assert.ok(z-d/2>b-.10 && z+d/2<b,'study door rests along the south wall');
    }
  }
});

test('the kitchen passage retains its oak frame and threshold without a leaf or handle',()=>{
  for(const [room,side,beyond] of [[5,1,8],[8,-1,5]]){
    for(const key of ['floor'+beyond,'room'+beyond]){
      assert.equal(showPart(key,room,side,0),true);
      assert.equal(showPart(key,room,-side,0),false);
    }
  }
  const i=walls.findIndex(w=>w[6]?.[2]==='utility');
  const [a,b]=walls[i][6], parts=[], noop=()=>{};
  let active=false;
  buildShell({
    part:key=>{active=key==='wall'+i}, floor:noop, ao:noop, plant:noop, chair:noop, glass:{},
    cyl:()=>assert.ok(!active,'no hinges'), ball:noop,
    box(x,y,z,w,h,d){
      if(active && z>=a && z<=b)parts.push([x,z,w,h,d].map(v=>Math.round(v*1000)));
    }
  });
  assert.deepEqual(parts.sort((u,v)=>u[1]-v[1] || u[3]-v[3]),[
    [-2700,-5150,175,1994,45],[-2700,-4750,160,18,800],
    [-2700,-4750,175,45,845],[-2700,-4350,175,1994,45]
  ]);
});

for(const [name,room,balcony,expected] of [
  ['study',2,10,[
    [-3916,1000,2600,48,2000],[-3370,9,2600,1044,18],
    [-3370,2025,2600,1140,50],[-2824,1000,2600,48,2000]
  ]],
  ['main bedroom',1,9,[
    [-1926,1000,5900,48,2000],[-1200,9,5900,1404,18],
    [-1200,2025,5900,1500,50],[-474,1000,5900,48,2000]
  ]]
]) test('the '+name+' balcony opening has only its frame and threshold',()=>{
  const i=walls.findIndex(w=>w[4]===room && w[5]===balcony);
  assert.equal(walls[i][6][2],'balconyDoor');
  const [a,b]=walls[i][6], parts=[], noop=()=>{}, glass={};
  let active=false;
  buildShell({
    part:key=>{active=key==='wall'+i}, floor:noop, ao:noop, plant:noop, chair:noop, glass,
    cyl:()=>assert.ok(!active,'no hinges'), ball:noop,
    box(x,y,z,w,h,d,material){
      if(!active || x<a || x>b)return;
      assert.notEqual(material,glass);
      parts.push([x,y,z,w,h].map(v=>Math.round(v*1000)));
    }
  });
  // Two jambs, threshold and header, in millimetres.
  assert.deepEqual(parts.sort((a,b)=>a[0]-b[0] || a[1]-b[1]),expected);
});

test('the utility balcony is one 2.00 × 2.30 m floor with glass only at its outer edges',()=>{
  assert.deepEqual(zones.filter(z=>z[0]===8),[[8,-4.70,-5.90,-2.70,-3.60,'stone']]);
  assert.equal(roomAt(-4.40,-4.75),8);
  assert.deepEqual(rails.filter(r=>r[4]===8),[
    ['x',-5.90,-4.70,-2.70,8],['z',-4.70,-5.90,-3.60,8],['x',-3.60,-4.70,-2.70,8]
  ]);
  assert.deepEqual([rooms[8].x,rooms[8].z],[-3.70,-4.75]);
  for(const d of [...lights,...appliances].filter(d=>d.room===8&&d.name!=='洗衣机'))assert.equal(d.x,rooms[8].x,d.name);
});

test('the three balconies have distinct floors and railings',()=>{
  assert.equal(roomAt(-3.40,-4.80),8);
  assert.equal(roomAt(-3.40,4.20),10);
  assert.equal(roomAt(-3.40,6.20),9);
  assert.equal(roomAt(-1.20,(5.90+balconyEnd)/2),9);
  assert.equal(roomAt(2.35,4.13),null,'bay window is not a balcony');
  assert.deepEqual(new Set(rails.map(r=>r[4])),new Set([8,9,10]));
  const west=rails.filter(([axis,k])=>axis==='z' && k===-4.20).sort((a,b)=>a[2]-b[2]);
  assert.deepEqual(west,[['z',-4.20,2.69,5.80,10],['z',-4.20,6.00,balconyEnd,9]]);
  for(const [i,[axis,k,a,b,id]] of rails.entries()){
    const sides=adjacentRooms(axis,k,a,b);
    assert.deepEqual(new Set(sides),new Set([id,null]),'rail'+i);
    for(const room of [-1,0,8,9,10]){
      assert.equal(showPart('rail'+i,room,1,1),room===-1 || room===id);
    }
  }
});

test('each exposed balcony side has continuous wall-height glazing',()=>{
  const noop=()=>{}, glass={}, parts={};
  let group;
  buildShell({
    part:key=>{group=key}, floor:noop, ao:noop, plant:noop, chair:noop, cyl:noop, ball:noop, glass,
    box(x,y,z,w,h,d,material){
      const bottom=Math.round((y-h/2)*1000), top=Math.round((y+h/2)*1000);
      (parts[group]??=[]).push({bottom,top,material,z,d});
    }
  });
  for(const [room,inside,sides] of [[8,5,3],[9,1,3],[10,2,1]]){
    const wall=walls.findIndex(w=>w.slice(4,6).includes(room) && w.slice(4,6).includes(inside));
    assert.equal(Math.max(...parts['wall'+wall].map(p=>p.top)),2060);
    assert.equal(rails.filter(r=>r[4]===room).length,sides);
  }
  for(const [i,[,,,,room]] of rails.entries()){
    const key='rail'+i, boxes=parts[key];
    const sill=boxes.find(p=>p.bottom===0);
    const cap=boxes.reduce((a,b)=>a.bottom>b.bottom?a:b);
    assert.ok(sill && cap.material!==glass,key+' missing sill or frame');
    assert.equal(cap.top,2060,key+' frame must align with the wall');
    if(room===10){
      for(const {z,d} of [sill,cap]){
        assert.deepEqual([Math.round((z-d/2)*1000),Math.round((z+d/2)*1000)],[2690,5800],
          'study balcony frame must run between the two wall faces');
      }
    }
    const infill=boxes.filter(p=>p!==sill && p!==cap);
    assert.ok(infill.some(p=>p.material===glass),key+' missing glazing');
    assert.ok(infill.filter(p=>p.material!==glass).length>=2,key+' missing posts');
    for(const {bottom,top} of infill){
      assert.ok(bottom<=sill.top && bottom>=sill.bottom,key+' must meet the sill');
      assert.ok(top>=cap.bottom && top<=cap.top,key+' must meet the top frame');
    }
  }
});

test('a solid partition separates the study planters from the bedroom balcony',()=>{
  const i=walls.findIndex(w=>w[4]===10 && w[5]===9);
  assert.deepEqual(walls[i],['x',5.90,-4.20,-2.70,10,9,null,.20]);
  for(const detail of [false,true])assert.ok(showPart('wall'+i,2,0,-1,detail));
  const noop=()=>{}, planters=[];
  let group;
  buildShell({
    part:key=>{group=key}, floor:noop, ao:noop, plant:noop, chair:noop, cyl:noop, ball:noop,
    box(x,y,z,w,h,d){
      if(group==='room10')planters.push(z+d/2);
    }
  });
  assert.equal(planters.length,4);
  assert.ok(Math.max(...planters)<=5.80,'planters must clear the partition');
});

test('each room and balcony pair can see through its own opening from both sides',()=>{
  for(const [room,detail,balcony] of [[1,false,9],[1,true,9],[2,false,10],[2,true,10]]){
    for(const id of [9,10]){
      const keys=['room'+id,'floor'+id];
      for(const [i,rail] of rails.entries())if(rail[4]===id)keys.push('rail'+i);
      for(const key of keys)assert.equal(showPart(key,room,0,-1,detail),id===balcony,key);
    }
    for(const id of [1,2]){
      for(const key of ['room'+id,'floor'+id]){
        assert.equal(showPart(key,balcony,1,1,detail),id===room,key);
        assert.equal(showPart(key,balcony,1,-1,detail),false,key);
      }
    }
  }
});

test('close-ups hide obstructing fixtures',()=>{
  assert.equal(showPart('pendant0',0,0,-1,true),false);
  assert.equal(showPart('pendant0',0,0,-1,false),true);
  for(const r of [0,1,2]){
    assert.equal(showPart('ac'+r,r,1,1),false);
    assert.equal(showPart('ac'+r,r,-1,1),true);
  }
});

test('the two prints sit flush on the dining side of the bathroom wall',()=>{
  const i=walls.findIndex(w=>w[4]===7 && w[5]===4);
  const [,z,start,end,,,,depth]=walls[i];
  const prints=loungeFurniture.filter(f=>f[0]===4 && f[7]==='wall'+i);
  assert.equal(prints.length,2);
  const [left,right]=prints;
  assert.equal(left[2],right[2]);
  assert.ok(left[1]+left[4]/2<right[1]-right[4]/2);
  for(const [,x,y,cz,w,h,d] of prints){
    assert.ok(Math.abs(cz-d/2-(z+depth/2))<1e-6);
    assert.ok(x-w/2>start && x+w/2<end && y-h/2>0 && y+h/2<2.06);
  }
});

test('the sideboard runs along the right dining wall, facing the table',()=>{
  const [room,x,y,z,w,h,d]=sideboardBounds;
  const [,axis,start,end,,,,thickness]=walls.find(([dir,,,,id])=>dir==='z'&&id===room);
  const gap=axis-thickness/2-(x+w/2);
  assert.ok(gap>=0 && gap<.02 && d>w);
  assert.ok(z-d/2>start+.09 && z+d/2<end);
  const purifier=appliances.find(a=>a.room===room&&a.name==='餐厅净化器');
  assert.ok(x-w/2>purifier.x+.193);
  assert.ok(y-h/2>=0 && y+h/2<=2.06);
  const strip=lights.find(l=>l.name==='餐边柜灯带');
  assert.equal(strip.room,room);
  assert.ok(Math.abs(strip.x-x)<w/2 && Math.abs(strip.z-z)<d/2 && Math.abs(strip.y-y)<h/2);
  const downlight=lights.find(l=>l.name==='餐厅筒灯');
  assert.ok(downlight.x+.078<x-w/2);
});

test('the table runs vertically under the pendant, with space for chairs on both sides',()=>{
  const [,tx,,tz,tw,,td]=loungeFurniture.find(f=>f[7]==='diningSet');
  const [,x,,z,w]=sideboardBounds;
  const pendant=lights.find(l=>l.name==='餐厅吊灯');
  assert.ok(td>tw && tz===z);
  assert.deepEqual([pendant.x,pendant.z],[tx,tz]);
  const chairEdge=.61+.25;
  assert.ok(tx-chairEdge>=1.50,'keep the entry passage clear');
  assert.ok(x-w/2-(tx+chairEdge)>=.45,'leave room to swing the cabinet doors');
});

test('the dining set returns in both panoramas and the security camera',()=>{
  for(const key of ['diningSet','ceiling4']){
    assert.equal(showPart(key,4,0,1,true),false);
    for(const room of [-1,0,4])assert.equal(showPart(key,room,0,1),true);
    assert.equal(showPart(key,5,0,1),false);
  }
  assert.equal(showPart('room4',4,0,1,true),true);
  assert.equal(showPart('sideboard',4,-1,0,true),true);
  assert.equal(showPart('sideboard',4,-1,1),true);
  assert.equal(showPart('sideboard',4,0,0),true);
  assert.equal(showPart('sideboard',5,-1,0),false);
  const acrossHall='wall'+walls.findIndex(w=>w[6]?.[2]==='bedroom');
  assert.equal(showPart(acrossHall,4,-1,0,true),false);
  assert.equal(showPart(acrossHall,4,-1,0,false),true);
});

test('the aquarium stands against the living room wall between the sofa and sideboard',()=>{
  const tank=appliances.find(a=>a.name==='鱼缸过滤');
  const sofa=loungeFurniture.find(item=>item[7]==='sofa');
  const wall=walls.find(([axis,x,,,room])=>axis==='z' && x===4.20 && room===0);
  const gap=wall[1]-wall[7]/2-(tank.x+.441/2);
  assert.ok(gap>=0 && gap<.01,'lid is within 1 cm of the wall');
  assert.ok(tank.z-.25>sideboardBounds[3]+sideboardBounds[6]/2);
  assert.ok(tank.z+.25<sofa[3]-sofa[6]/2);
  assert.deepEqual(acs.map(a=>a.room),[1,2]);
  assert.ok(!lights.some(l=>l.room===0 && l.name==='落地灯'));
});
