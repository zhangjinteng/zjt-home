import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createHouse } from '../src/house.js';
import { walls } from '../src/plan.js';
import { lights, state } from '../src/data.js';

// Keep Three.js geometry and transforms real. Only texture painting needs a DOM shim.
function makeHouse(){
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
const wallIndex=walls.findIndex(w=>w[6]?.[2]==='bath');
const entry=group('wall'+wallIndex);
const pane=entry.children.find(c=>c.geometry?.type==='ShapeGeometry');
const door=group('bathPartition').children.find(c=>c.isGroup);
const vanity=group('bathVanity').children.find(c=>c.isGroup);
const cabinet=new T.Box3();
model.home.updateMatrixWorld(true);
// Exclude the mirror's glow sprites from collision bounds.
vanity.traverse(c=>{if(c.isMesh)cabinet.expandByObject(c)});

test('from the hall the arch and vanity are to the right of the entrance',()=>{
  model.cut(7,true,-1,0,true,'干区入口');
  for(const g of [entry,group('bathVanity'),group('bathPartition'),group('bathWet')])assert.ok(g.visible);
  const right=walls[wallIndex][6][1];
  const arch=new T.Box3().setFromObject(pane);
  assert.ok(arch.min.z>right && cabinet.min.z>right);
  assert.ok(arch.max.x<cabinet.min.x && cabinet.max.x<door.position.x);
});

test('the wet-zone door is open from the first frame and stays open across views',()=>{
  assert.equal(state.bathOpen,true);
  assert.equal(door.rotation.y,Math.PI/2);
  for(const room of [-1,1,2,7]){
    model.cut(room,room>=0);
    assert.equal(model.bathDoor.step(state.bathOpen,.05),false);
    assert.equal(door.rotation.y,Math.PI/2);
  }
});

test('the wet-zone door pivots 90 degrees clear of the vanity, toilet and shower tray',()=>{
  const meshes=[];
  model.home.traverse(c=>{if(c.isMesh)meshes.push(c)});
  const hinge=door.position.clone();
  for(const open of [false,true]){
    for(let frame=0;frame<20;frame++){
      model.bathDoor.step(open,.05);
      assert.ok(door.position.equals(hinge),'hinge stays fixed');
      const panel=new T.Box3().setFromObject(door,true);
      assert.ok(!panel.intersectsBox(cabinet),'door must clear vanity');
      assert.ok(panel.min.z>-4.29 && panel.max.z<-3.385,'door clears wall, latch jamb and WC');
      assert.ok(panel.max.x<3.3155,'door stays short of raised shower tray');
      assert.ok(panel.min.y>.012 && panel.max.y<1.949,'door clears sill and header');
      if(open && frame===4)assert.ok(door.rotation.y>0 && door.rotation.y<Math.PI/2);
    }
    assert.ok(Math.abs(door.rotation.y-(open?Math.PI/2:0))<.0001);
    // Probe the left passage from the hall (+X) at shin, waist and head heights.
    for(const z of [-4,-3.8,-3.63])for(const y of [.3,1,1.75]){
      const ray=new T.Raycaster(new T.Vector3(1,y,z),new T.Vector3(1,0,0),0,2.8);
      const hit=ray.intersectObjects(meshes,false)[0];
      if(open)assert.ok(!hit,'passage blocked at '+[y,z]);
      else assert.ok(hit && door.getObjectById(hit.object.id),'closed panel must block passage');
    }
  }
});

test('the shower projects from the wall opposite the WC over the same tray',()=>{
  const wet=group('bathWet');
  const probe=(x,y,z,dir,range)=>new T.Raycaster(new T.Vector3(x,y,z),dir,0,range)
    .intersectObject(wet,true)[0];
  const down=new T.Vector3(0,-1,0), towardWall=new T.Vector3(0,0,-1);
  const head=probe(3.71,2,-3.934,down,.3);
  assert.ok(head && head.point.y>1.83,'overhead spray above the far end of the tray');
  assert.ok(!probe(3.71,2,-2.856,down,.3),'no spray left on the WC side');
  assert.ok(probe(3.71,1.45,-4,towardWall,.3),'riser on the far wall');
  assert.ok(probe(3.82,.934,-4,towardWall,.3),'mixer below the riser');
});

test('bathroom cutaways keep the full ceiling at the entrance and a clear view of the mirror',()=>{
  model.cut(7,true,-1,0,true,'干区入口');
  assert.ok(group('bathCeiling').visible && group('room7').visible);
  model.cut(7,true,0,-1,true,'洗漱台');
  assert.ok(group('bathVanity').visible);
  for(const name of ['bathWet','bathCeiling','room7'])assert.equal(group(name).visible,false);
  model.cut(7,true,0,1,true,'淋浴区');
  assert.ok(group('bathWet').visible && !group('bathHeater').visible);
  assert.ok(!group('bathFan').visible);
  model.cut(-1,false);
  assert.ok(group('room7').visible && group('bathFan').visible && !group('bathCeiling').visible);
});

test('the arch pendant and glass follow the bathroom ceiling light',()=>{
  const light=lights.find(l=>l.name==='卫生间顶灯'), initial=light.value;
  const pendant=entry.getObjectByProperty('isPointLight',true);
  function levels(value){
    light.value=value;
    model.update();
    return [pendant.intensity,pane.material.emissiveIntensity];
  }
  try{
    assert.deepEqual(levels(0),[0,0]);
    const dim=levels(30), bright=levels(100);
    assert.ok(dim.every((v,i)=>v>0 && v<bright[i]));
  }finally{levels(initial)}
});
