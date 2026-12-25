import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lamps } from '../src/data.js';
import { lightSummary, setBrightness, toggleLight, setAllLights } from '../src/lighting.js';

const lamp=(value,offline=false)=>({value,offline});

test('the whole home shows 18/19 and the dining room shows 3/3',()=>{
  const home=lamps(-1).map(l=>({...l}));
  const dining=home.filter(l=>l.room===4);
  assert.deepEqual(dining.map(l=>[l.name,l.value]),[
    ['餐厅吊灯',63],['餐边柜灯带',38],['餐厅筒灯',11]
  ]);
  assert.deepEqual(lightSummary(home),{on:18,total:19,offline:1,allOn:true});
  assert.deepEqual(lightSummary(dining),{on:3,total:3,offline:0,allOn:true});
  toggleLight(dining[1]);
  assert.deepEqual(lightSummary(dining),{on:2,total:3,offline:0,allOn:false});
  assert.deepEqual(lightSummary(home),{on:17,total:19,offline:1,allOn:false});
});

test('a light starts at full brightness without a saved level and remembers later changes',()=>{
  const light=lamp(0);
  toggleLight(light);
  assert.equal(light.value,100);
  setBrightness(light,42);
  assert.equal(light.value,42);
  toggleLight(light);
  assert.equal(light.value,0);
  toggleLight(light);
  assert.equal(light.value,42);
});

test('moving the slider to zero preserves the last nonzero level',()=>{
  const light=lamp(84);
  setBrightness(light,1);
  assert.equal(lightSummary([light]).on,1);
  setBrightness(light,0);
  assert.equal(light.value,0);
  assert.equal(lightSummary([light]).on,0);
  toggleLight(light);
  assert.equal(light.value,1);
});

test('all off and all on skip offline lights and leave individual recall available',()=>{
  const list=[lamp(84),lamp(0),lamp(60,true)];
  setAllLights(list,false);
  assert.deepEqual(list.map(l=>l.value),[0,0,60]);
  assert.deepEqual(lightSummary(list),{on:0,total:3,offline:1,allOn:false});
  toggleLight(list[0]);
  assert.equal(list[0].value,84);
  setAllLights(list,true);
  assert.deepEqual(list.map(l=>l.value),[100,100,60]);
  assert.deepEqual(lightSummary(list),{on:2,total:3,offline:1,allOn:true});
});

test('an empty or fully offline room is never all on',()=>{
  const list=[lamp(0,true),lamp(75,true)];
  toggleLight(list[0]);
  setBrightness(list[1],12);
  assert.deepEqual(list.map(l=>l.value),[0,75]);
  assert.deepEqual(lightSummary(list),{on:0,total:2,offline:2,allOn:false});
  assert.deepEqual(lightSummary([]),{on:0,total:0,offline:0,allOn:false});
});
