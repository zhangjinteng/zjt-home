import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHouse} from '../src/house.js';
import {zones} from '../src/plan.js';
import {wholePose} from '../src/dimensions.js';
import {fitDepth,startOrbit} from '../src/orbit.js';

// Exercise the real merged meshes and materials without a browser canvas.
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
const bounds=new T.Box3().setFromObject(model.home).getBoundingSphere(new T.Sphere());

test('each floor has one visible, clickable top surface at zero elevation',()=>{
  for(const [id,x0,z0,x1,z1] of zones){
    const origin=new T.Vector3(x0+.37*(x1-x0),1,z0+.41*(z1-z0));
    const hits=new T.Raycaster(origin,new T.Vector3(0,-1,0)).intersectObject(group('floor'+id));
    assert.equal(hits.length,1,'floor'+id);
    const [{point,object}]=hits;
    assert.ok(Math.abs(point.y)<1e-6 && object.receiveShadow && object.material.map);
    assert.equal(object.userData.room,id);
  }
});

test('the dining contact shadow switches with the chairs without another plane',t=>{
  const table=group('diningSet');
  const {material}=group('floor4').children.find(o=>o.userData.room===4);
  const original=material.map;
  assert.ok(!table.children.some(o=>o.geometry instanceof T.PlaneGeometry));
  t.after(()=>model.cut(-1,false));
  model.cut(4,true,1,0,true,'餐边柜');
  assert.ok(!table.visible && material.map && material.map!==original);
  model.cut(-1,false);
  assert.ok(table.visible && material.map===original);
});

test('orbit depth covers the house after panning and gives sub-millimetre precision at distance',()=>{
  for(const [w,h] of [[384,777],[1280,800]]){
    const cam=new T.PerspectiveCamera(34,w/h);
    const [x,y,z,,pitch,d]=wholePose(w,h);
    for(const distance of [d,2*d])for(const shift of [0,4,-4])for(let i=0;i<24;i++){
      const target=new T.Vector3(x+shift,y,z);
      cam.position.setFromSphericalCoords(distance,Math.PI/2-pitch,i*Math.PI/12).add(target);
      cam.lookAt(target);cam.updateMatrixWorld();
      fitDepth(cam,bounds);
      const depth=-bounds.center.clone().applyMatrix4(cam.matrixWorldInverse).z;
      assert.ok(cam.near>0 && cam.near<depth-bounds.radius && cam.far>depth+bounds.radius);
      const step=depth**2*(1/cam.near-1/cam.far)/(2**24-1);
      assert.ok(step<.0001,'24-bit depth step below 0.1 mm');
      assert.ok(Math.abs(bounds.center.clone().project(cam).z)<1);
    }
    cam.position.set(0,1,3);cam.lookAt(0,1,1);cam.updateMatrixWorld();
    fitDepth(cam,bounds);
    assert.equal(cam.near,.05,'close-ups retain their near plane');
  }
});

test('single-finger drags ignore small reversals and keep the original axis until release',()=>{
  const horizontal=startOrbit(true);
  assert.equal(horizontal(3,1),undefined);
  assert.equal(horizontal(2,0),undefined);
  assert.deepEqual(horizontal(4,1),{turn:8,tilt:0});
  assert.equal(horizontal(-1,3),undefined);
  assert.equal(horizontal(1,-3),undefined);
  assert.deepEqual(horizontal(-10,4),{turn:-8,tilt:0});
  assert.deepEqual(horizontal(-.5,2),{turn:-.5,tilt:0});
  const vertical=startOrbit(true);
  assert.deepEqual(vertical(2,-9),{turn:0,tilt:-8});
  assert.deepEqual(vertical(-3,-4),{turn:0,tilt:-4});
});

test('diagonal drags retain both axes and mouse input keeps pixel precision',()=>{
  const diagonal=startOrbit(true);
  assert.deepEqual(diagonal(-8,7),{turn:-7,tilt:6});
  assert.deepEqual(diagonal(-2,14),{turn:-2,tilt:14});
  const mouse=startOrbit(false);
  assert.deepEqual(mouse(4,1),{turn:4,tilt:0});
  assert.deepEqual(mouse(-1,2),{turn:-1,tilt:0});
  assert.deepEqual(startOrbit(false)(5,6),{turn:5,tilt:6});
});
