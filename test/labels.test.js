import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, OrthographicCamera } from 'three';
import { wholePose, topScale, dimensions } from '../src/dimensions.js';
import { rooms, state } from '../src/data.js';
import { layoutLabels, projectFurniture, roomAnchor } from '../src/label-layout.js';

test('room and device labels start hidden',()=>{
  assert.equal(state.tags,false);
});

function overlap(a,b) {
  return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left)) *
         Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
}
const rect=(x,y,dx,dy)=>({left:x-dx,top:y-dy,right:x+dx,bottom:y+dy});

function stage(w,h){
  const mobile=w<600;
  const perspective=new PerspectiveCamera(34,w/h,.05,160);
  const labels=rooms.map(r=>({
    v:roomAnchor(r), width:mobile?24+r.name.length*11.5:42+r.name.length*14.6,
    height:mobile?24:33
  }));
  const ui=[mobile?rect(w/2,62,w/2-12,16):rect(w-275,40,255,23),
    rect(84,24,72,15),rect(78,h-30,68,14),rect(w-40,h-40,28,28)];
  return ([x,y,z,a,b,d])=>{
    const top=b===Math.PI/2;
    const half=d*Math.tan(17*Math.PI/180);
    const camera=top?new OrthographicCamera(-half*w/h,half*w/h,half,-half,.05,160):perspective;
    camera.position.set(x+d*Math.cos(b)*Math.sin(a),y+d*Math.sin(b),z+d*Math.cos(b)*Math.cos(a));
    if(top)camera.up.set(-Math.sin(a),0,-Math.cos(a));
    camera.lookAt(x,y,z);
    camera.updateMatrixWorld();
    const furniture=projectFurniture(camera,w,h,()=>true);
    const blocked=top&&a===0?ui.concat(dimensions({},w,h,x,z,h/(2*half))):ui;
    const pins=layoutLabels(labels,camera,w,h,true,blocked,furniture);
    return {pins,furniture,ui:blocked};
  };
}

test('top view measures the extended balcony and keeps the original bottom span',()=>{
  const w=1388,h=738,svg={};
  const {scale,centerX,centerZ}=topScale(w,h);
  const bounds=dimensions(svg,w,h,centerX,centerZ,scale);
  assert.match(svg.innerHTML,/>2\.00<\/text>.*>3\.00<\/text>.*>8\.40 m<\/text>/);
  const west=w/2+(-4.70-centerX)*scale;
  assert.ok(Math.abs(bounds[0].left+5-west)<1e-6);
  assert.ok(bounds[2].right<west,'left dimension line clears the glass');
});

test('labels grow on approach and retain a readable minimum size',()=>{
  const view=stage(1388,738);
  const pose=wholePose(1388,738);
  const scales=[46,pose[5],15].map(d=>view([...pose.slice(0,5),d]).pins[0].scale);
  assert.ok(scales[0]>=.85 && scales[0]<scales[1] && scales[1]<scales[2] && scales[2]<=1.15);
});

for(const [w,h] of [[1868,906],[1388,738],[974,604],[390,844],[368,506],[298,420]]){
  test('full apartment projection at '+w+' × '+h+', including rotations',()=>{
    const view=stage(w,h);
    let original=0,placed=0;
    const {scale,centerX,centerZ}=topScale(w,h);
    const topPose=[centerX,.84,centerZ,0,Math.PI/2,h/(2*scale*Math.tan(17*Math.PI/180))];
    const {pins:plan}=view(topPose);
    const divider=h/2+(5.90-centerZ)*scale;
    assert.ok(plan[10].pos.y+plan[10].dy<=divider,'the study balcony label stays above the divider');
    assert.ok(plan[9].pos.y-plan[9].dy>=divider,'the bedroom balcony label stays below the divider');
    for(const pose of [wholePose(w,h),wholePose(w,h,true),topPose]){
      for(const angle of [pose[3],...Array.from({length:72},(_,i)=>i*Math.PI/36)]){
        const {pins,furniture,ui}=view([...pose.slice(0,3),angle,...pose.slice(4)]);
        if(angle===pose[3])assert.equal(pins.length,rooms.length);
        const used=ui.slice();
        for(const {ax,ay,dx,dy,pos} of pins){
          assert.ok(pos,'all in-frame anchors must get a button');
          const label=rect(pos.x,pos.y,dx,dy);
          assert.ok(label.left>=0&&label.right<=w&&label.top>=0&&label.bottom<=h);
          assert.ok(!used.some(r=>overlap(r,label)>0),'label overlaps a control or another label');
          used.push(label);
          for (const box of furniture){
            original+=overlap(rect(ax,ay,dx,dy),box);
            placed+=overlap(label,box);
          }
        }
      }
    }
    assert.ok(placed<original*.15,'avoid at least 85% of projected furniture overlap');
  });
}
