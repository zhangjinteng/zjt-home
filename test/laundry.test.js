import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {laundry,utility,walls,rails} from '../src/plan.js';
import {appliances} from '../src/data.js';
import {createHouse} from '../src/house.js';

// Keep the actual batched geometry for ray tests, skipping only canvas painting.
function makeHouse(){
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  globalThis.document={createElement:()=>({getContext(){
    const ctx={canvas:this,createLinearGradient:gradient,createRadialGradient:gradient,getTransform:()=>({a:1})};
    return new Proxy(ctx,{get:(o,key)=>o[key]??noop});
  }})};
  globalThis.Path2D=class {};
  try{return createHouse(new T.Scene())}
  finally{delete globalThis.document;delete globalThis.Path2D}
}

const model=makeHouse(),group=name=>model.home.getObjectByName(name);
model.home.updateMatrixWorld(true);
const meshes=group('room8').children.filter(c=>c.isMesh);
const washer=appliances.find(a=>a.name==='洗衣机');
const {x,z,width,bayWidth,height,depth}=laundry;
const left=x-width/2,divider=x+width/2-bayWidth,sinkX=(left+divider)/2;
const probe=(origin,direction)=>new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...direction))
  .intersectObjects(meshes,false)[0];

test('the laundry counter clears the glazing sill and kitchen jamb',()=>{
  const jamb=walls.find(w=>w[6]?.[2]==='utility')[6][0]-.045/2;
  assert.ok(z+depth/2<jamb && z-depth/2>utility.top+.105/2);
  assert.ok(x-width/2>utility.left+.105/2 && x+width/2<utility.right-.065);
  assert.equal(width,1.60);
  assert.equal(bayWidth,.68);
  assert.ok(washer.x-.30>divider+.01 && washer.x+.30<x+width/2-.031);
  const topAt=u=>probe([u,height+.10,z],[0,-1,0]).point.y;
  for(const u of [x-width/2+.02,x,washer.x,x+width/2-.02]){
    assert.ok(Math.abs(topAt(u)-height)<.001,'continuous counter above cabinet and machine');
  }
  assert.ok(topAt(sinkX)<height-.18,'the cabinet must not fill the sink');
});

test('both doors span the wider sink cabinet and the window above stays clear',()=>{
  const frontAt=(u,y)=>probe([u,y,z+1],[0,0,-1]);
  for(const u of [left+.06,divider-.06]){
    assert.ok(Math.abs(frontAt(u,.35).point.z-(z+depth/2-.021))<.001);
  }
  for(const u of [x,x+.145,x+.343,x+.49]){
    for(const y of [1.03,1.48])assert.equal(frontAt(u,y),undefined);
  }
  assert.ok(frontAt(sinkX,1.02),'the tap is still fitted above the bowl');
});

test('the recessed washer sits below the slab and its screen follows the appliance',t=>{
  const fromInside=dir=>probe([washer.x,.867,z],[0,dir,0]).point.y;
  assert.ok(Math.abs(fromInside(1)-(height-.045))<.001);
  assert.ok(Math.abs(fromInside(-1)-.86)<.001);
  const lcd=probe([washer.x+.154,.792,z+1],[0,0,-1]).object.material;
  const initial=washer.on;
  t.after(()=>{washer.on=initial;model.update()});
  washer.on=false;model.update();
  const standby=lcd.color.r;
  washer.on=true;model.update();
  assert.ok(lcd.color.r>standby*5);
});

test('laundry close-ups clear the foreground and restore it in the panorama',()=>{
  const front=rails.findIndex(r=>r[4]===8&&r[0]==='x'&&r[1]===utility.bottom);
  for(const spot of ['洗衣台','洗衣机','全景']){
    model.cut(8,true,0,1,spot!=='全景',spot);
    assert.ok(group('room8').visible);
    for(const key of ['rail'+front,'utilityPlants','utilityRack'])assert.equal(group(key).visible,spot==='全景');
  }
});
