import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHouse} from '../src/house.js';
import {balconyArch,balconyEnd,rails,walls,wallHeight} from '../src/plan.js';

// Use the actual batched wall, glass and hinged meshes, skipping canvas painting.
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

const model=makeHouse(), {x,z,radius,spring,depth}=balconyArch;
const index=walls.findIndex(w=>w[6]?.[2]==='balconyArch');
const partition=model.home.getObjectByName('wall'+index);
const meshes=[];
model.home.updateMatrixWorld(true);
model.home.traverse(c=>{if(c.isMesh)meshes.push(c)});

// Shoot across the partition from the bedroom passage toward the dressing area.
function probe(offset,y){
  const ray=new T.Raycaster(new T.Vector3(x+.65,y,z+offset),new T.Vector3(-1,0,0),0,.95);
  return ray.intersectObjects(meshes,false)[0]?.object;
}

test('the divider runs from the bedroom wall to the glazing, beside the existing opening',()=>{
  const bedroom=walls.find(w=>w[4]===1&&w[5]===9);
  const [axis,k,start,end,neg,pos,[a,b]]=walls[index];
  assert.deepEqual([axis,k,neg,pos],['z',x,9,9]);
  assert.ok(x+depth/2<bedroom[6][0] && x-depth/2>-2.70);
  assert.equal(start,bedroom[1]+bedroom[7]/2);
  assert.ok(end>=balconyEnd-.033 && end<balconyEnd);
  for(const offset of [(start+a)/2-z,(end+b)/2-z]){
    for(const y of [.2,2.04])assert.ok(partition.getObjectById(probe(offset,y)?.id));
  }
  for(const side of [-1,1]){
    model.cut(9,true,side,0,true,'拱形单开门');
    assert.ok(partition.visible,'visible from either side');
    assert.equal(model.visible('room9'),side<0,'hide the plants in front of the door');
  }
  model.cut(-1,false);
  assert.ok(partition.visible);
});

function boundsOf(name){
  const group=model.home.getObjectByName(name);
  assert.ok(group,'missing '+name);
  return new T.Box3().setFromObject(group,true);
}

test('three 50 cm racks fit between the sill, skirting and arch around an 80 cm clear aisle',()=>{
  const eps=1e-5;
  const west=boundsOf('wardrobeWest'), north=boundsOf('wardrobeNorth'), south=boundsOf('wardrobeSouth');
  const sill=axis=>boundsOf('rail'+rails.findIndex(r=>r[0]===axis && r[4]===9 && (axis==='x' || r[1]<x)));
  const wall=boundsOf('wall'+walls.findIndex(w=>w[4]===10 && w[5]===9));
  const space=new T.Box3(
    new T.Vector3(sill('z').max.x,0,wall.max.z),
    new T.Vector3(boundsOf(partition.name).min.x,wallHeight,sill('x').min.z)
  ).expandByScalar(eps);
  for(const [rack,axis] of [[west,'x'],[north,'z'],[south,'z']]){
    assert.ok(Math.abs(rack.max[axis]-rack.min[axis]-.50)<eps,'outside depth includes uprights and contents');
    assert.ok(space.containsBox(rack),'clear of glass, skirting and arch trim');
  }
  assert.ok(west.max.x<=Math.min(north.min.x,south.min.x)+eps,'side racks stop at the back rack');
  assert.ok(north.max.z<=z-.40+eps && south.min.z>=z+.40-eps,'aisle aligned with the doorway');
});

test('wardrobe close-ups cut away foreground obstacles and restore them in the panorama',()=>{
  const racks=['wardrobeWest','wardrobeNorth','wardrobeSouth'];
  for(const [spot,sideZ,visible] of [
    ['货架衣柜',0,[true,true,true]],
    ['短衣区',1,[true,true,false]],
    ['长衣区',-1,[true,false,true]]
  ]){
    model.cut(9,true,1,sideZ,true,spot);
    assert.equal(partition.visible,false,spot);
    assert.deepEqual(racks.map(model.visible),visible,spot);
  }
  model.cut(9,true,1,1,false,'全景');
  assert.ok(partition.visible && racks.every(model.visible));
  model.cut(-1,false);
});

test('a single 80 × 195 cm leaf fits the 90 × 201 cm arch with the lever on the left',()=>{
  const {leaf}=model.archDoor;
  const [a,b]=walls[index][6];
  assert.equal(Math.round((b-a)*1000),900);
  assert.equal(Math.round((spring+radius)*1000),2010);
  assert.equal(partition.children.filter(c=>c.isGroup).length,1);
  assert.ok(leaf.position.z<z && leaf.rotation.y===0,'hinge on the right as seen from the balcony');
  const bounds=new T.Box3().setFromObject(leaf,true);
  assert.equal(Math.round(bounds.min.y*1000),10,'floor gap');
  assert.equal(Math.round((bounds.max.y-bounds.min.y)*1000),1950);
  for(const sign of [-1,1]){
    assert.ok(leaf.getObjectById(probe(sign*.399,.50)?.id));
    assert.ok(!leaf.getObjectById(probe(sign*.402,.50)?.id));
    // Stop just short of the door face to hit only the projecting hardware.
    const ray=new T.Raycaster(new T.Vector3(x+.3,.818,z+sign*.338),new T.Vector3(-1,0,0),0,.19);
    assert.equal(ray.intersectObject(leaf,true).length>0,sign>0);
  }
});

test('one arched pane has two columns and three rows of glass',()=>{
  const {leaf}=model.archDoor;
  const pane=probe(.14,1.32);
  assert.ok(pane?.material.transparent && leaf.getObjectById(pane.id));
  for(const y of [.96,1.32,1.74]){
    for(const sign of [-1,1])assert.equal(probe(sign*.14,y)?.id,pane.id);
    assert.equal(probe(0,y)?.material.transparent,false,'centre bar');
  }
  for(const y of [1.117,1.468]){
    for(const sign of [-1,1])assert.equal(probe(sign*.14,y)?.material.transparent,false,'cross rail');
  }
});

test('the single leaf swings outward 100 degrees, clearing the wardrobes and the entrance',()=>{
  const {leaf}=model.archDoor,pivot=leaf.position.clone();
  const racks=boundsOf('wardrobeWest').union(boundsOf('wardrobeNorth')).union(boundsOf('wardrobeSouth'));
  assert.ok(racks.max.x<x-depth/2,'furniture stays behind the divider');
  const plants=new T.Box3();
  model.home.getObjectByName('room9').traverse(o=>{
    if(o.isMesh && o.material.userData.lampId==null)plants.expandByObject(o,true);
  });
  assert.ok(!plants.isEmpty());
  for(const open of [false,true,false]){
    for(let frame=0;frame<25;frame++){
      model.archDoor.step(open,.04);
      assert.ok(leaf.position.equals(pivot),'hinge stays fixed');
      const bounds=new T.Box3().setFromObject(leaf,true);
      assert.ok(bounds.min.z>6 && bounds.max.z<balconyEnd-.053,'clear of wall and glass');
      assert.ok(bounds.min.x>racks.max.x && !bounds.intersectsBox(plants),'clear of racks and plants');
    }
    model.home.updateMatrixWorld(true);
    assert.equal(leaf.rotation.y,open?T.MathUtils.degToRad(100):0);
    for(const offset of [-.24,0,.24])for(const y of [.3,1.1,1.67]){
      const hit=probe(offset,y);
      if(open)assert.ok(!hit,'clear passage when open');
      else assert.ok(hit && leaf.getObjectById(hit.id),'door blocks passage when closed');
    }
    if(open){
      const bounds=new T.Box3().setFromObject(leaf,true);
      assert.ok(bounds.max.x>x+.90 && bounds.max.z<z-.40,'door rests beside the full 80 cm aisle');
      for(const sign of [-1,1])assert.ok(!probe(sign*.399,1),'clear to both jambs');
      const y=spring+radius*.80;
      for(const sign of [-1,1]){
        assert.ok(!probe(sign*.09,y),'clear below the crown');
        assert.ok(probe(sign*radius*.84,y),'solid wall above each shoulder');
      }
    }
  }
});
