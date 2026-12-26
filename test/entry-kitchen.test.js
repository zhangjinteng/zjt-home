import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHouse} from '../src/house.js';
import {walls} from '../src/plan.js';
import {state} from '../src/data.js';

function makeHouse(){
  // Only canvas painting is stubbed. Use the rendered meshes for sight lines.
  const noop=()=>{}, gradient=()=>({addColorStop:noop});
  globalThis.document={createElement:()=>({getContext(){
    const ctx={canvas:this,createLinearGradient:gradient,createRadialGradient:gradient,getTransform:()=>({a:1})};
    return new Proxy(ctx,{get:(o,key)=>o[key]??noop});
  }})};
  globalThis.Path2D=class {};
  try{return createHouse(new T.Scene())}
  finally{delete globalThis.document;delete globalThis.Path2D}
}

const model=makeHouse(), group=name=>model.home.getObjectByName(name);
const passage=walls.findIndex(w=>w[4]===5&&w[5]===6);
const entry=walls.findIndex(w=>w[6]?.[2]==='entry');

function visibleMeshes(){
  const meshes=[];
  model.home.updateMatrixWorld(true);
  model.home.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj)});
  return meshes;
}

test('the 1.40 m kitchen door starts stacked on the dining side and slides on three tracks',t=>{
  const door=model.kitchenDoor, {leaves}=door;
  const move=(opening,frames=60)=>{for(let i=0;i<frames;i++)door.step(opening,.04)};
  const [,x,,,,,[a,b],depth]=walls[passage];
  const mm=v=>Math.round(v*1000);
  const bounds=()=>leaves.map(leaf=>new T.Box3().setFromObject(leaf,true));
  const positions=()=>bounds().map(box=>mm(box.min.z));
  assert.equal(mm(b-a),1400);
  assert.equal(state.kitchenOpen,true);
  assert.equal(leaves.length,3);
  const open=bounds();
  for(const [i,box] of open.entries()){
    assert.equal(mm(box.max.z-box.min.z),472);
    assert.equal(mm(b-box.max.z),18);
    assert.ok(box.min.x>=x-depth/2 && box.max.x<=x+depth/2,'fits inside the wall');
    for(const other of open.slice(0,i))assert.ok(!box.intersectsBox(other),'separate tracks');
  }
  assert.equal(mm(open[0].min.z-a)-18,892,'clear width between the jamb and the stack');
  assert.equal(door.step(true,.04),false);

  t.after(()=>move(true));
  const stacked=positions();
  move(false,7);
  const [fixed,middle,lead]=positions();
  assert.equal(fixed,stacked[0]);
  assert.ok(lead<middle && middle<fixed);
  assert.ok(Math.abs((fixed-lead)-2*(fixed-middle))<=1,'middle moves half as far');
  assert.ok(door.step(true,.04));
  assert.ok(positions()[2]>lead && positions()[2]<fixed,'reverse without snapping');

  move(false);
  assert.equal(door.step(false,.04),false);
  const closed=bounds();
  assert.equal(mm(closed[2].min.z-a),18,'closes against the opposite jamb');
  for(const [i,box] of closed.entries()){
    if(i)assert.equal(mm(box.max.z-closed[i-1].min.z),26,'overlap at each joint');
    const z=(box.min.z+box.max.z)/2;
    const ray=new T.Raycaster(new T.Vector3(x+.5,1.2,z),new T.Vector3(-1,0,0));
    const hit=ray.intersectObject(leaves[i],true)[0];
    assert.ok(hit?.object.material.transparent,'clear glazing in each leaf');
  }
  move(true);
  assert.deepEqual(positions(),stacked);
});

test('glass responds from either side and only the close-ups make the clear passage clickable',t=>{
  const door=model.kitchenDoor, [,x]=walls[passage];
  t.after(()=>{door.step(true,1);model.cut(-1,false)});
  for(const [room,side,spot] of [[6,1,'望向厨房'],[5,-1,'三联动门']]){
    model.cut(room,true,side,0,true,spot);
    assert.ok(group('floor5').visible&&group('floor6').visible);
    for(const id of [4,17,18])assert.ok(!group(model.fixtures[id].group).visible);
    const pick=(z,allowPassage)=>{
      const ray=new T.Raycaster(new T.Vector3(x+.5*side,1.2,z),new T.Vector3(-side,0,0));
      const first=ray.intersectObjects(visibleMeshes(),false)[0];
      return door.hit(ray.ray,first,allowPassage);
    };
    assert.ok(pick(-4,false),'stacked leaves');
    assert.ok(!pick(-4.7,false),'unobstructed opening in overview');
    assert.ok(pick(-4.7,true),'open passage in close-up');
    assert.ok(!pick(-5.35,true),'wall outside the opening');
    door.step(false,1);
    assert.ok(pick(-4.7,false),'closed glass');
    door.step(true,1);
  }
  model.cut(-1,false);
  const ray=new T.Raycaster(new T.Vector3(2,1.2,-4.95),new T.Vector3(-1,0,0));
  const first=ray.intersectObjects(visibleMeshes(),false)[0];
  assert.ok(group('wall'+entry).getObjectById(first.object.id));
  assert.ok(!door.hit(ray.ray,first,true),'front door blocks the ray');
  model.cut(1,true,1,0);
  assert.ok(!door.hit(ray.ray,undefined,true),'cut-away wall cannot receive taps');
});

test('looking through the hall opening shows the kitchen floor and both cabinet runs',()=>{
  model.cut(6,true,1,0,false,'全景');
  for(const key of ['room6','floor6','wall'+passage,'floor5','room5','floor8'])assert.ok(group(key).visible,key);
  assert.ok(!group('wall'+entry).visible,'front door stays out of the foreground');
  // The widened part of the opening houses the stack. Aim down the original aisle.
  const utilityWall=walls.find(w=>w[6]?.[2]==='utility');
  const [,x]=walls[passage], [a,b]=utilityWall[6];
  const eye=new T.Vector3((x+walls[entry][1])/2,.6,(a+b)/2);
  const meshes=visibleMeshes();
  // Check the central aisle all the way to the balcony, then both cabinet runs.
  const aisle=new T.Raycaster(eye,new T.Vector3(-1,0,0));
  const end=aisle.intersectObjects(meshes,false)[0];
  assert.ok(end&&end.point.x<utilityWall[1],'line of sight reaches the utility balcony');
  for(const dz of [-.22,.22]){
    const ray=new T.Raycaster(eye,new T.Vector3(-1,0,dz).normalize());
    const hit=ray.intersectObjects(meshes,false)[0];
    assert.ok(hit && hit.point.x<x,'line of sight through the doorway');
    assert.ok(['kitchenRun','fridge'].some(name=>group(name).getObjectById(hit.object.id)),
      'first visible surface belongs to the kitchen cabinets');
  }
});

test('the entry preset keeps the kitchen intact when viewed at an angle',()=>{
  for(const sideZ of [-1,1]){
    model.cut(6,true,1,sideZ,true,'望向厨房');
    for(const name of ['kitchenRun','fridge','floor5','floor8'])assert.ok(group(name).visible,name);
    assert.ok(!group('floor7').visible,'bathroom stays out of the foreground');
  }
});

test('the kitchen cuts away again when turning toward the front door or changing rooms',()=>{
  for(const [room,sideX,sideZ,spot] of [[6,-1,0,'全景'],[6,-1,0,'入户门'],[1,1,0,'全景']]){
    model.cut(room,true,sideX,sideZ,spot!=='全景',spot);
    assert.equal(group('wall'+entry).visible,room===6);
    for(const name of ['floor5','kitchenRun','fridge','floor8']){
      assert.ok(!group(name).visible,name+' hidden in '+spot);
    }
  }
});
