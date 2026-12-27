import * as T from 'three';
import {layoutLabels,projectFurniture,roomAnchor} from './label-layout.js';
import {createHouse} from './house.js';
import {archSpot} from './balcony-arch.js';
import {wetDoor} from './bathroom.js';
import {kitchenDoorView,kitchenOpening} from './kitchen-door.js';
import {sideboardView} from './sideboard.js';
import {brightness,lightSummary} from './lighting.js';
import {rooms,lamps,acs,state as s,appliances,byRoom} from './data.js';

import {balconyArch,dining,laundry,northDegrees,wardrobeRacks} from './plan.js';
import {topScale,dimensions,wholePose} from './dimensions.js';
import {fitDepth,startOrbit} from './orbit.js';

const rad=Math.PI/180;
const [west,north,south]=wardrobeRacks;
export const wardrobeViews={
 '货架衣柜':[(west.x+balconyArch.x)/2,1.01,balconyArch.z,90,24,5.70],
 '短衣区':[north.x-.16,1.05,north.z+.2,20,10,4.85],
 '长衣区':[south.x-.16,1.05,south.z-.2,160,10,4.85]
};
const closeups=[
 [2.25,.92,2.02,13,46,6.88],[-1.32,.81,4.32,40,43,6.26],[-2.36,.90,.96,24,37,5.9],
 [-1.22,.87,-2.02,-29,29,6.95],[2.58,1.05,dining.z,-37,37,6.55],[-1.24,.84,-4.77,103,29,6.94],
 [.98,1,-4.36,-55,39,6.10],[2.84,.95,-3.41,-177,43,5.96],[rooms[8].x,1.04,rooms[8].z,-54,29,7.04],
 [-1.95,.94,6.90,35,39,7.95],[-3.45,.96,4.25,-99,26,6.55]
];
export const views=[
 {'电视墙':[.558,.995,2.2,103,5,4.68],'鱼缸':[appliances[2].x,.68,appliances[2].z,-79,16,3.36],'飘窗':[2.35,.91,3.97,178,27,4.25]},
 {'床头':[-2.03,.88,4.37,65,28,3.5],'阳台通道':[-1.2,.85,5.98,164,32,4.30]},
 {'电脑桌':[-2.38,1,.1,7,19,3.36],'书架':[-3.93,1,.68,76,25,3.78],'阳台门':[-3.37,1.02,2.7,169,26,4.55]},
 {'整墙柜':[-1.44,1.025,-3.12,-8,10,4.32],'床铺':[-1.72,.67,-2.045,8,37,4.77]},
 {'餐边柜':sideboardView},
 {'灶台':[-.49,1.13,-5.49,22,30,3.1],'水槽':[-2.03,1,-5.49,16,38,3.1],'冰箱地柜':[-1.25,1.01,-3.99,160,12,4.68],
  '三联动门':[kitchenOpening.x,1,kitchenOpening.z,-84,8,4.76]},
 {'入户门':[1.39,1,-5.18,-77,17,3.95],'鞋柜':[.875,1,-5.69,-19,17,3.86],
  '望向厨房':[kitchenOpening.x,1,kitchenOpening.z,83,8,4.76]},
 {'干区入口':[1.49,1.087,-3.32,-93,3,4.07],'拱窗':[1.458,1.38,-2.898,-103,3,2.42],
  '洗漱台':[2.02,1.135,-2.787,178,16,3.89],'湿区门':[wetDoor.x,1.025,wetDoor.z,81,2,4.22],
  '淋浴区':[3.38,1.04,-3.62,5,25,4.56]},
 {'洗衣台':[laundry.x,.65,laundry.z,8,16,3.10],
  '洗衣机':[appliances[12].x,.53,appliances[12].z,12,9,2.14]},
 {[archSpot]:[balconyArch.x,1.00,balconyArch.z,90,3,4.52],
  ...wardrobeViews},
 {'花架':[-3.88,.83,4.605,75,30,3.9],'书房门':[-3.37,1.02,2.75,25,32,4.75]}
];
export function makeView(el,choose,act){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const canvas=renderer.domElement;el.prepend(canvas);
 const perspective=new T.PerspectiveCamera(34),scene=new T.Scene(),model=createHouse(scene);
 const ortho=new T.OrthographicCamera();
 // Exclude the large shadow catcher outside the house.
 const bounds=new T.Box3().setFromObject(model.home).getBoundingSphere(new T.Sphere());
 const dims=el.querySelector('.dimensions');
 let camera=perspective,dimBounds=[];
 const labels=el.querySelector('.labels'),compass=el.querySelector('.compass');
 let w,h,frame=0,tween=null,pose,drag,items=[],pts=new Map(),lastDist;
 const controls=[...el.querySelectorAll('.title,.tools,.hint,.compass')];
 let ui=[],measure=true,zoomLimit=46;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function gotoPose(){
  const room=s.room,top=s.view==='俯视',low=s.view==='低角';
  const aspect=w/h;
  if(room>=0){
   let [x,y,z,az,alt,d]=views[room]?.[s.spot]||closeups[room];
   if(top){alt=89.97;az=0;d*=1.39;y=.4;z=rooms[room].z}
   if(low){alt=21;d*=1.06}
   // Leave room for the second row of controls above the doorway on narrow screens.
   const doorView=s.spot===archSpot||s.spot==='湿区门'||kitchenDoorView(s.spot);
   if(doorView&&matchMedia('(max-width:960px)').matches){
     if(s.spot===archSpot){y=1.17;d=5.20}
     else{y=1.22;d=4.85}
   }
   const minAspect=(wardrobeViews[s.spot]||s.spot==='洗衣台') ? 1.02 : s.spot==='餐边柜' ? .96 : doorView ? .81 :
     (room===7||room===8)&&s.spot!=='全景' ? .86 : 1.25;
   return [x,y,z,az*rad,alt*rad,d*Math.max(1,minAspect/aspect)];
  }
  if(top){
    const {scale,centerX,centerZ}=topScale(w,h);
    return [centerX,.84,centerZ,0,Math.PI/2,h/(2*scale*Math.tan(17*rad))];
  }
  return wholePose(w,h,low);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 function resize(){
   const cw=el.clientWidth,ch=el.clientHeight;if(!cw||!ch)return;
   measure=true;w=cw;h=ch;perspective.aspect=w/h;renderer.setSize(w,h,false);
   tween=null;pose=gotoPose();
   zoomLimit=Math.max(46,1.25*21.6*Math.max(1,1.56*h/w));
   for(const it of items)it.offset=null;
   schedule();
 }
 function fly(immediate=false){
   const to=gotoPose();
   if(immediate){pose=to;tween=null}
   else{
    to[3]+=Math.round((pose[3]-to[3])/(2*Math.PI))*2*Math.PI;
    tween={start:performance.now(),from:[...pose],to};
   }
   schedule();
 }
 function tag(v,label,action,on,hot=false,group=null){
   const node=document.createElement('button');node.className='tag'+(hot?' hot':'')+(on?' lit':'');node.textContent=label;node.onclick=action;
   const link=document.createElement('i');link.className='tag-link';link.hidden=true;link.setAttribute('aria-hidden','true');
   node.style.visibility='hidden';labels.append(link,node);items.push({v,node,link,group});
 }
 function syncLighting(sky){
   if(model.update(sky))renderer.shadowMap.needsUpdate=true;
 }
 function update(sky){
   if(s.spot!=='餐边柜')model.sideboard.reset();
   syncLighting(sky);measure=true;items=[];labels.replaceChildren();
   if(s.tags){
    if(s.room<0)for(const room of rooms){
      const {id,name}=room;
      tag(roomAnchor(room),name,()=>choose(id),lightSummary(lamps(id)).on,id===0);
    }else{
     // Keep device labels off the architectural close-ups.
     if(kitchenDoorView(s.spot)||(s.room===7&&s.spot!=='全景')||wardrobeViews[s.spot]||['阳台通道','阳台门','书房门','整墙柜','冰箱地柜','电视墙','洗衣台',archSpot].includes(s.spot)){schedule();return}
     for(const l of lamps(s.room)){
      if(s.spot==='洗衣机')continue;
      if(s.spot==='餐边柜'&&l.id!==15)continue;
      const {anchor,group}=model.fixtures[l.id],value=brightness(l);
      const pin=l.id===15?anchor.clone().add(new T.Vector3(0,0,-.76)):anchor;
      tag(pin,l.name+' · '+(l.offline?'离线':value?value+'%':'关闭'),()=>act('light',l.id),value,false,group);
     }
     if(s.spot==='餐边柜'){schedule();return}
     for(const a of appliances.filter(a=>byRoom(s.room,a.room))){
      if(s.spot==='洗衣机'&&a.name!==s.spot)continue;
      tag(new T.Vector3(a.x,a.y,a.z),a.name+' · '+(a.on?'开启':'关闭'),()=>act('app',a.id),a.on);
     }
     for(const a of acs.filter(a=>a.room===s.room))tag(new T.Vector3(a.x,a.y,a.z),'空调 · '+(a.on?a.temp+'°C':'已关闭'),()=>act('ac',a.room),a.on,false,'ac'+a.room);
    }
   }
   schedule();
 }
 let doorTick=0;
 function draw(now){
  frame=0;
  const dt=Math.min(.055,(now-doorTick)/1000);
  const bathMoving=model.bathDoor.step(s.bathOpen,dt);
  const archMoving=model.archDoor.step(s.archOpen,dt);
  const kitchenMoving=model.kitchenDoor.step(s.kitchenOpen,dt);
  if(bathMoving||archMoving||kitchenMoving){
   renderer.shadowMap.needsUpdate=true;
   schedule();
  }
  doorTick=now;
  if(s.spot==='餐边柜'&&model.sideboard.step(now)){
    renderer.shadowMap.needsUpdate=true;
    schedule();
  }
  if(tween){
   const t=clamp((now-tween.start)/810,0,1),k=t*t*(3-2*t);
   pose=tween.from.map((n,i)=>n+(tween.to[i]-n)*k);
   if(t===1)tween=null;else schedule();
  }
  const [x,y,z,a,b,d]=pose;
  const near=s.room>=0 && d<Math.max(15,13.5*h/w);
  const side=n=>Math.abs(n*Math.cos(b))>.27?Math.sign(n):0;
  const sideX=side(Math.sin(a)),sideZ=side(Math.cos(a));
  const detail=s.spot!=='全景';
  // Remove the ceiling when orbiting up from the hall to look into the bath.
  const cutSpot=s.room===7&&b>25*rad&&['干区入口','拱窗','湿区门'].includes(s.spot)?'全景':s.spot;
  const key=near?[s.room,sideX,sideZ,cutSpot,s.studyChair].join('/'):'whole';
  if(model.key!==key){
    model.key=key;model.cut(s.room,near,sideX,sideZ,detail,cutSpot);
    renderer.shadowMap.needsUpdate=true;
  }
  // Use parallel projection to preserve the same scale across the plan.
  const top=s.room<0 && s.view==='俯视' && !tween && b>89.9*rad;
  camera=top?ortho:perspective;
  dimBounds=[];
  if(top){
    const half=d*Math.tan(17*rad);
    Object.assign(ortho,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
    if(Math.cos(a)>.999999)dimBounds=dimensions(dims,w,h,x,z,h/(2*half));
  }
  if(!dimBounds.length)dims.replaceChildren();
  camera.up.set(0,1,0);
  if(top)camera.up.set(-Math.sin(a),0,-Math.cos(a));
  camera.position.set(x+d*Math.cos(b)*Math.sin(a),y+d*Math.sin(b),z+d*Math.cos(b)*Math.cos(a));
  camera.lookAt(x,y,z);camera.updateMatrixWorld();
  fitDepth(camera,bounds);
  renderer.render(scene,camera);
  compass.style.transform='rotate('+(a+northDegrees*rad)+'rad)';
  // Reposition after a preset flight. Manual rotation and zoom stay live.
  labels.classList.toggle('flying',!!tween);
  if(!tween)drawLabels();
 }
 function drawLabels(){
  if(!items.length)return;
  // Read unscaled dimensions as one batch, only when the UI has changed.
  if(measure){
    for(const it of items){it.width=it.node.offsetWidth;it.height=it.node.offsetHeight}
    const bounds=labels.getBoundingClientRect();
    ui=controls.map(control=>{
      const r=control.getBoundingClientRect();
      return {left:r.left-bounds.left,top:r.top-bounds.top,
              right:r.right-bounds.left,bottom:r.bottom-bounds.top};
    });
    measure=false;
  }
  const surfaces=projectFurniture(camera,w,h,model.visible,s.room<0?[]:model.fixtures);
  const visible=items.filter(it=>!it.group||model.visible(it.group));
  const pins=layoutLabels(visible,camera,w,h,s.room<0,ui.concat(dimBounds),surfaces);
  const shown=new Set();
  for(const {item,ax,ay,dx,dy,scale,pos} of pins){
    if(!pos)continue;
    shown.add(item);
    const {node,link}=item, x=pos.x-ax, y=pos.y-ay;
    node.style.visibility='visible';
    node.style.transform='translate('+ (pos.x-dx)+'px,'+(pos.y-dy)+'px) scale('+scale+')';
    link.hidden=Math.hypot(Math.max(0,Math.abs(x)-dx),Math.max(0,Math.abs(y)-dy))<5;
    if(!link.hidden){
      link.style.width=Math.hypot(x,y)+'px';
      link.style.transform='translate('+ax+'px,'+ay+'px) rotate('+Math.atan2(y,x)+'rad)';
    }
  }
  for(const it of items)if(!shown.has(it)){it.node.style.visibility='hidden';it.link.hidden=true}
 }
 let fittingHit=false;
 function pick(e){
   fittingHit=false;
   const bath=s.spot==='湿区门';
   if(s.room!==-1&&s.room!==5&&s.room!==6&&s.spot!=='餐边柜'&&s.spot!==archSpot&&!bath)return;
   const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();
   ray.setFromCamera({x:2*(e.clientX-b.left)/w-1,y:1-2*(e.clientY-b.top)/h},camera);
   if(s.spot==='餐边柜'){
     fittingHit=model.sideboard.toggle(ray,performance.now());
     if(fittingHit)schedule();
     return;
   }
   if(s.spot===archSpot||bath){
     // The opening stays clickable even when the leaf swings out of view.
     const op=bath?'bathDoor':'archDoor';
     fittingHit=ray.intersectObject(model[op].leaf,true).length>0;
     if(!fittingHit){
       const {x,z}=bath?wetDoor:balconyArch;
       const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),-x),new T.Vector3());
       fittingHit=!!hit&&(bath
         ?hit.y>=wetDoor.bottom&&hit.y<=wetDoor.top&&Math.abs(hit.z-z)<=wetDoor.width/2
         :hit.y>=0&&Math.hypot(hit.z-z,Math.max(0,hit.y-balconyArch.spring))<=balconyArch.radius);
     }
     if(fittingHit)act(op);
     return;
   }
   const meshes=[];
   model.home.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj)});
   const hits=ray.intersectObjects(meshes,false);
   fittingHit=model.kitchenDoor.hit(ray.ray,hits[0],kitchenDoorView(s.spot));
   if(fittingHit)return act('kitchenDoor');
   const hit=hits.find(i=>i.object.userData.room!=null);
   if(hit&&s.room===-1)choose(hit.object.userData.room)
 }
 const offset=new T.Vector3();
 const span=()=>{const [a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);
   drag={x:e.x,y:e.y,moved:false};if(pts.size===2){lastDist=span();drag.moved=true}
 };
 canvas.onpointermove=e=>{
   if(!pts.has(e.pointerId)||!drag)return;
   pts.set(e.pointerId,e);const dx=e.x-drag.x,dy=e.y-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<3)return;
   drag.x=e.x;drag.y=e.y;drag.moved=true;
   if(pts.size===2){let n=span();pose[5]=clamp(pose[5]*lastDist/(n||1),2,zoomLimit);lastDist=n}
   else if(s.pan||e.buttons===2||e.shiftKey){
    drag.orbit=null;
    // Translate in the screen plane at the target depth, even in low-angle close-ups.
    const unitsPerPixel=2*pose[5]*Math.tan(17*rad)/h;
    offset.set(-dx,dy,0).applyQuaternion(camera.quaternion).multiplyScalar(unitsPerPixel);
    pose[0]+=offset.x;pose[1]+=offset.y;pose[2]+=offset.z;
   }else{
    drag.orbit??=startOrbit(e.pointerType==='touch');
    const step=drag.orbit(dx,dy);
    if(!step)return;
    pose[3]-=step.turn*.006;
    if(step.tilt)pose[4]=clamp(pose[4]+step.tilt*.006,.16,1.5704);
   }
   tween=null;
   schedule()
 };
 canvas.onpointerup=e=>{
   pts.delete(e.pointerId);
   if(drag&&!drag.moved&&e.button===0)pick(e);
   const next=[...pts.values()][0];drag=next?{x:next.x,y:next.y,moved:true}:null;
 };
 canvas.onpointercancel=()=>{drag=null;pts.clear()};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onwheel=e=>{e.preventDefault();tween=null;pose[5]=clamp(pose[5]*Math.exp(e.deltaY*.001),2,zoomLimit);schedule()};
 canvas.ondblclick=()=>{if(!fittingHit)choose(-1)};
 resize();new ResizeObserver(resize).observe(el);
 return {fly,update,redraw(sky){syncLighting(sky);measure=true;schedule()},reset:()=>fly(),roomCamera(){
   const cam=new T.PerspectiveCamera(72,16/9,.03,35);
   cam.position.set(.53,1.96,-2.28);
   cam.lookAt(dining.tableX+.12,.85,dining.z+.20);
   const ceiling=new T.Mesh(new T.PlaneGeometry(24,24),new T.MeshLambertMaterial({color:0xfff6e9}));
   ceiling.rotation.x=Math.PI/2;ceiling.position.y=2.065;scene.add(ceiling);
   try{
     model.sideboard.showClosed(true);
     renderer.setSize(960,540,false);model.cut(-1,false);renderer.shadowMap.needsUpdate=true;
     renderer.render(scene,cam);return canvas.toDataURL('image/jpeg',.92)
   }finally{
     model.sideboard.showClosed(false);
     scene.remove(ceiling);ceiling.geometry.dispose();ceiling.material.dispose();
     renderer.setSize(w,h,false);model.key=null;cancelAnimationFrame(frame);draw(performance.now())
   }
 }};
}
