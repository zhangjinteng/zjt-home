import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHouse} from '../src/house.js';
import {walls} from '../src/plan.js';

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

test('looking through the hall opening shows the kitchen floor and both cabinet runs',()=>{
  model.cut(6,true,1,0,false,'全景');
  for(const key of ['room6','floor6','wall'+passage,'floor5','room5','floor8'])assert.ok(group(key).visible,key);
  assert.ok(!group('wall'+entry).visible,'front door stays out of the foreground');
  const [,x,,,,,[a,b]]=walls[passage];
  const eye=new T.Vector3((x+walls[entry][1])/2,.6,(a+b)/2);
  const meshes=[];
  model.home.updateMatrixWorld(true);
  model.home.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj)});
  // Check the central aisle all the way to the balcony, then both cabinet runs.
  const aisle=new T.Raycaster(eye,new T.Vector3(-1,0,0));
  const end=aisle.intersectObjects(meshes,false)[0];
  const utilityWall=walls.find(w=>w[6]?.[2]==='utility');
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
