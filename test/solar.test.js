import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {solarState,chinaClock} from '../src/solar.js';
import {createDaylight,shadowShell} from '../src/daylight.js';
import {northDegrees,zones} from '../src/plan.js';

const june=Date.parse('2026-06-21T13:05:00+08:00');
const december=Date.parse('2026-12-26T13:05:00+08:00');
const hour=3600000;
function near(actual,expected,tolerance=.01){
  assert.ok(Math.abs(actual-expected)<tolerance,actual+' vs '+expected);
}

test('clock and daylight use UTC+8 across midnight and year boundaries',()=>{
  const midnight=Date.parse('2026-12-31T16:00:00Z');
  assert.deepEqual(chinaClock(midnight),{time:'00:00',month:1,date:1,weekday:5});
  assert.equal(chinaClock(midnight-1).time,'23:59');
  const a=solarState(midnight-1),b=solarState(midnight);
  near(a.elevation,b.elevation);
  assert.equal(a.nextRise,b.nextRise);
  assert.equal(b.phase,'夜晚');
});

test('summer and winter solar noon, seasonal daylight and sunrise',()=>{
  near(solarState(june).elevation,82.8,.1);
  near(solarState(december).elevation,36,.1);
  for(const date of [june,december])near(solarState(date).azimuth,180,.5);
  assert.ok(solarState(june+6*hour).elevation>0);
  assert.ok(solarState(december+6*hour).elevation<0);
  for(const [date,expectedHour] of [[june,6],[december,8]]){
    const {nextRise}=solarState(date-9*hour);
    near((nextRise-date)/hour+13+5/60,expectedHour,.06);
    near(solarState(nextRise).elevation,-.833,.03);
  }
});

test('rotating the plan to north-up puts morning sun east and afternoon sun west',()=>{
  for(const sign of [-1,1]){
    const {direction:[x,y,z],azimuth}=solarState(december+sign*4*hour);
    const a=-northDegrees*Math.PI/180;
    const east=x*Math.cos(a)-z*Math.sin(a),south=x*Math.sin(a)+z*Math.cos(a);
    near(Math.hypot(x,y,z),1);
    near(Math.atan2(east,-south)*180/Math.PI+(sign>0?360:0),azimuth);
    assert.ok(y>0&&south>0&&sign*east<0);
  }
  const [x,,z]=solarState(december,'白天').direction;
  assert.ok(x>0&&z>0);
});

test('VR calibration places solar-noon shadows 16 degrees left of plan up',()=>{
  assert.equal(northDegrees,-16);
  const scene=new T.Scene(),light=createDaylight(scene);
  const sun=scene.children.find(x=>x.isDirectionalLight);
  const noon=solarState(december,'白天');
  near(noon.azimuth,180);
  for(const sky of [noon,solarState(noon.ms)]){
    light.update(sky,0);
    assert.ok(sun.castShadow);
    const ray=sun.target.position.clone().sub(sun.position).normalize();
    // Trace the shadow from the top of a one-metre post to the floor.
    const tip=new T.Vector3(0,1,0).addScaledVector(ray,-1/ray.y);
    near(Math.atan2(tip.x,-tip.z)*180/Math.PI,-16);
    near(tip.length(),1/Math.tan(sky.elevation*Math.PI/180));
  }
});

test('previews stay fixed on the date, realtime moves every tick',()=>{
  for(const mode of ['清晨','白天','黄昏','夜晚']){
    const a=solarState(june,mode),b=solarState(june+hour,mode);
    assert.equal(a.phase,mode);
    assert.deepEqual(a,b);
    assert.deepEqual(a.direction,solarState(a.ms).direction);
  }
  assert.notDeepEqual(solarState(june).direction,solarState(june+30000).direction);
});

test('sun movement invalidates cached shadows while lamp brightness cannot create sunlight',()=>{
  const scene=new T.Scene(),light=createDaylight(scene);
  const sun=scene.children.find(x=>x.isDirectionalLight);
  const day=solarState(june),night=solarState(june+9*hour);
  assert.equal(light.update(day,0),true);
  assert.equal(light.update(day,1),false);
  assert.ok(sun.castShadow&&sun.intensity>0);
  const prev=sun.position.clone();
  assert.equal(light.update(solarState(june+30000),1),true);
  assert.ok(prev.distanceTo(sun.position)>0);
  assert.equal(light.update(night,1),true);
  assert.ok(!sun.castShadow&&sun.intensity===0&&light.ground.material.opacity===0);
  assert.equal(light.update(day,0),true);
  assert.ok(sun.castShadow&&sun.intensity>0);
});

test('invisible ceilings block overhead rays in every zone but let low side rays in',()=>{
  const shell=shadowShell([]);
  assert.ok(shell.castShadow&&!shell.material.colorWrite&&!shell.material.depthWrite);
  const ray=new T.Raycaster();
  for(const [,x0,z0,x1,z1] of zones){
    ray.set(new T.Vector3((x0+x1)/2,.01,(z0+z1)/2),new T.Vector3(0,1,0));
    assert.ok(ray.intersectObject(shell).length);
  }
  ray.set(new T.Vector3(2,.9,3.65),new T.Vector3(0,.3,1).normalize());
  assert.equal(ray.intersectObject(shell).length,0);
});
