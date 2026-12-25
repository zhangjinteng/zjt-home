import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildTVWall } from '../src/tv-wall.js';
import { lights, appliances } from '../src/data.js';

test('the floating surround dims independently of TV power', t => {
  const effects=[], materials=[], picture=new T.Texture();
  const noop=()=>{};
  buildTVWall({
    effects, box:(x,y,z,w,h,d,mat)=>new T.Mesh(new T.BoxGeometry(w,h,d),mat), cyl:noop, ball:noop, ao:noop,
    lampMat:()=>new T.MeshBasicMaterial(),
    add:(geometry,x,y,z,material)=>materials.push(material),
    canvas:()=>({createLinearGradient:()=>({addColorStop:noop}),fillRect:noop}),
    tex:()=>new T.Texture()
  }, picture);
  const tv=materials.find(m=>m.isMeshBasicMaterial);
  const wash=materials.find(m=>m.isShaderMaterial);
  const standby=tv.map, lamp=lights[1], device=appliances[0];
  const before={...lamp}, wasOn=device.on;
  t.after(()=>{Object.assign(lamp,before);device.on=wasOn});
  for(const [on,value,offline] of [[true,70,false],[true,0,false],[false,45,false],[true,80,true]]){
    device.on=on;
    Object.assign(lamp,{value,offline});
    effects.forEach(fn=>fn());
    assert.equal(tv.map,on?picture:standby);
    assert.equal(wash.uniforms.level.value,offline?0:value/100);
  }
});
