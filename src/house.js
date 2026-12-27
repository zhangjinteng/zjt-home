import {brightness} from './lighting.js';
import {createDaylight,shadowShell} from './daylight.js';
import {solarState} from './solar.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {lights,acs,state} from './data.js';
import {buildShell,showPart} from './architecture.js';
import {furnishLounge} from './lounge.js';
import {furnishSideboard} from './sideboard.js';
import {furnishService} from './service.js';
import {furnishDryZone} from './bathroom.js';
import {buildBalconyArch} from './balcony-arch.js';
import {buildKitchenDoor} from './kitchen-door.js';
import {furnishWardrobes} from './wardrobes.js';
import {furnishBedrooms} from './bedrooms.js';

const cream=0xfff8ed,white=0xfffdfb,oak=0xb77c4d,wood=0x774830,dark=0x322933,black=0x202431,brass=0xb9945e;
const pi=Math.PI;
export function createHouse(scene){
 const home=new T.Group();scene.add(home);
 const groups=new Map(),effects=[],batches=new Map();
 let group;
 function part(id){
   if(!groups.has(id)){const g=new T.Group();g.name=id;home.add(g);groups.set(id,g)}
   group=groups.get(id);
   return group;
 }
 const uLights=lights.map(l=>new T.Vector4(l.x,l.y,l.z,0));
 const common=new T.MeshLambertMaterial({vertexColors:true});
 common.onBeforeCompile=s=>{
  s.uniforms.sources={value:uLights};
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwp=(modelMatrix*vec4(transformed,1.0)).xyz;');
  s.fragmentShader='varying vec3 wp; uniform vec4 sources['+uLights.length+'];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 normalW=inverseTransformDirection(normal,viewMatrix);
   vec3 lampIrradiance=vec3(0.);
   for(int i=0;i<${uLights.length};i++){
     vec3 ray=sources[i].xyz-wp;
     float dd=dot(ray,ray);
     float reach=max(0.,1.-dd*.107);
     float strength=reach*reach*(.3+.7*max(0.,dot(normalW,normalize(ray))))/(.58+dd*.37);
     lampIrradiance+=sources[i].w*strength*(i==10?vec3(1.,.14,.48):vec3(1.,.805,.56));
   }
   outgoingLight+=diffuseColor.rgb*lampIrradiance;
   vec3 highlights=max(outgoingLight-.72,0.0);
   outgoingLight=outgoingLight-highlights+.28*highlights/(.28+highlights);
   #include <opaque_fragment>`);
 };
 function add(geo,x,y,z,color,ry=0,rx=0,rz=0){
   if(color?.isMaterial){const m=new T.Mesh(geo,color);m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');group.add(m);return m}
   if(geo.index)geo=geo.toNonIndexed();
   geo.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z);
   const col=new T.Color(color),colors=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<colors.length;i+=3)col.toArray(colors,i);
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   if(!batches.has(group))batches.set(group,[]);batches.get(group).push(geo);
 }
 function box(x,y,z,w,h,d,c,r=0,rot=0,rz=0,rx=0){
  return add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z,c,rot,rx,rz);
 }
 function cyl(x,y,z,r,h,c,r2=r,rx=0,rz=0){return add(new T.CylinderGeometry(r,r2,h,24),x,y,z,c,0,rx,rz)}
 function ball(x,y,z,a,b,c,color,rx=0,rz=0){return add(new T.SphereGeometry(1,16,10).scale(a,b,c),x,y,z,color,0,rx,rz)}
 function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
 function tex(ctx){const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;return t}
 const halo=canvas(128,128),gr=halo.createRadialGradient(64,64,0,64,64,64);
 for(const [i,o] of [[0,1],[.12,.6],[.38,.19],[.66,.054],[1,0]])gr.addColorStop(i,'rgba(255,255,255,'+o+')');
 halo.fillStyle=gr;halo.fillRect(0,0,128,128);
 const glow=tex(halo);
 function shine(x,y,z,size,color,get){
   const material=new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color});
   let s=new T.Sprite(material);s.position.set(x,y,z);s.scale.setScalar(size);group.add(s);effects.push(()=>material.opacity=get());
 }
 function lampMat(i){
  const m=new T.MeshBasicMaterial(),litColor=new T.Color(i===10?0xff81c0:0xfff7dd);
  m.userData.lampId=i;
  effects.push(()=>{
   const level=brightness(lights[i]);
   if(!level)m.color.set(0x777474);
   else m.color.set(i===10?0x9e5877:0xba8050).lerp(litColor,level/100);
  });
  return m;
 }
 // Printed surfaces share the room lighting.
 function panel(x,y,z,w,h,ctx,rx=0){
   const m=common.clone();m.onBeforeCompile=common.onBeforeCompile;m.map=tex(ctx);
   const geo=new T.PlaneGeometry(w,h);
   geo.setAttribute('color',new T.Float32BufferAttribute(Array(12).fill(1),3));
   const p=add(geo,x,y,z,m,0,rx);p.receiveShadow=true;
   return p;
 }
 // Per-floor contact shadows are painted once and shaded with the room lights.
 const floors=[];
 function floor(id,x1,z1,x2,z2,c,planks=0){
   part('floor'+id);const w=x2-x1,d=z2-z1,x=(x1+x2)/2,z=(z1+z2)/2;
   // The printed floor is the slab's only top face. Keep the sides and base
   // in the solid batch, meeting the finish at y=0 without a second surface.
   const thickness=.233,slab=new T.BoxGeometry(w,thickness,d);
   slab.setIndex(Array.from(slab.index.array).filter(i=>slab.attributes.normal.getY(i)<=0));
   slab.clearGroups();
   add(slab,x,-thickness/2,z,0xdbc6af);
   const ctx=canvas(Math.round(w*104),Math.round(d*104));ctx.scale(ctx.canvas.width/w,ctx.canvas.height/d);ctx.translate(-x1,-z1);
   ctx.fillStyle=c;ctx.fillRect(x1,z1,w,d);
   for(let j=z1,n=0;j<z2;j+=planks?.21:.86,n++){
    for(let i=x1-(planks?(n%3)*.45:0);i<x2;i+=planks?1.5:.86){
      ctx.fillStyle='rgba(97,55,26,'+(.018*(1+Math.sin(i*22+j*57)))+')';ctx.fillRect(i,j,planks?1.5:.86,planks?.21:.86);
      ctx.strokeStyle=planks?'#70482422':'#7a675423';ctx.lineWidth=.007;ctx.strokeRect(i,j,planks?1.5:.86,planks?.21:.86);
    }
   }
   const top=panel(x,0,z,w,d,ctx,-pi/2);
   top.userData.room=id;
   floors.push({ctx,x1,x2,z1,z2,material:top.material});
 }
 function ao(x,z,w,d,alpha=.29,blur=.19){
  for(const floor of floors){
   const {x1,x2,z1,z2}=floor;
   if(x+w/2+.8<x1||x-w/2-.8>x2||z+d/2+.8<z1||z-d/2-.8>z2)continue;
   let ctx=floor.ctx;
   // These contact shadows must disappear along with the table and chairs.
   if(group.name==='diningSet'){
     if(!floor.diningLayer){
       const layer=canvas(ctx.canvas.width,ctx.canvas.height);
       layer.setTransform(ctx.getTransform());
       floor.diningLayer=layer;
     }
     ctx=floor.diningLayer;
   }
   ctx.save();ctx.shadowColor='rgba(45,26,22,'+alpha+')';ctx.shadowBlur=blur*104;ctx.shadowOffsetX=2500;ctx.fillStyle='#121010';
   ctx.fillRect(x-w/2-2500/ctx.getTransform().a,z-d/2,w,d);ctx.restore();
  }
 }
 const glass=new T.MeshPhongMaterial({color:0x9fd4f8,opacity:.21,transparent:true,depthWrite:false,shininess:120,side:T.DoubleSide});
 function plant(x,y,z,k=1){
  cyl(x,y+.12*k,z,.147*k,.24*k,cream,.105*k);cyl(x,y+.24*k,z,.12*k,.018,wood);
  for(let i=0;i<10;i++){let a=i*2.4;
   const dx=Math.cos(a),dz=Math.sin(a),s=k*(.7+.18*(i%3));
   cyl(x+dx*.055*s,y+.39*s,z+dz*.055*s,.009*s,.39*s,0x526136,.009*s,dz*.4,-dx*.4);
   ball(x+dx*.12*s,y+.59*s,z+dz*.12*s,.071*s,.164*s,.074*s,[0x475e39,0x7b9257,0x597547][i%3],dz*.91,-dx*.91);
  }
 }
 function painting(x,y,z,rot=false){
  const pic=(off,h,w,d,c)=>box(x+(rot?off:0),h,z+(rot?0:off),rot?d:w,w,rot?w:d,c);
  pic(0,y,.61,.05,wood);pic(.031,y,.54,.02,cream);
  ball(x+(rot?.06:0),y+.045,z+(rot?0:.06),rot?.015:.13,.155,rot?.13:.015,0xe58f59);
  pic(.07,y-.09,.125,.02,0x798a76);
 }
 function cabinet(x,z,w,h,d,color=cream,n=3,side=false){
   ao(x,z,w,d);box(x,h/2,z,w,h,d,color,.022);box(x,h+.018,z,w+.03,.045,d+.03,wood,.012);
   for(let i=1;i<n;i++)box(x+(side?w/2:(i/n-.5)*w),h/2,z+(side?(i/n-.5)*d:d/2),.012,h-.04,.012,0xa9917c);
 }
 function book(x,y,z,i){box(x,y+.1,z,.105,.15+(i%4)*.033,.045,[0xf29b83,0x7687a2,cream,0xe7bb68,0x8ab7be][i%5],.008)}
 function pendant(x,z,y,i,r=.235){
    const parent=group;
    part('pendant'+lights[i].room);
    cyl(x,(2.25+y)/2,z,.012,2.25-y,dark);cyl(x,y+r,z,.054,.09,brass);
    ball(x,y,z,r,r,r,lampMat(i));shine(x,y,z,r*4.8,0xffdaa5,()=>brightness(lights[i])/175);group=parent;
 }
 function chair(x,z,a=0,c=0xc39c7b){
  ao(x,z,.49,.49);box(x,.47,z,.46,.09,.5,c,.045,a);
  box(x+Math.sin(a)*.205,.74,z+Math.cos(a)*.205,.46,.53,.068,c,.035,a);
  for(let s of [-1,1])for(let f of [-1,1])cyl(x+.17*s,.22,z+.17*f,.023,.45,dark);
 }
 // Keep a movable fitting and its hardware in one batch, in the same
 // coordinates as its parent until animated about the specified pivot.
 function movable(x,y,z,build){
   const parent=group, pivot=new T.Group();
   parent.add(pivot);pivot.position.set(x,y,z);
   group=new T.Group();pivot.add(group);group.position.set(-x,-y,-z);
   build();
   group=parent;
   return pivot;
 }
 const tools={part,add,floor,panel,ao,box,ball,cyl,plant,painting,cabinet,book,pendant,chair,lampMat,shine,tex,canvas,effects,glass,movable};
 buildShell(tools);
 const kitchenDoor=buildKitchenDoor(tools,state.kitchenOpen);
 const archDoor=buildBalconyArch(tools);
 furnishWardrobes(tools);
 furnishLounge(tools);
 const sideboard=furnishSideboard(tools);
 furnishBedrooms(tools);
 furnishService(tools);
 const bathDoor=furnishDryZone(tools);
 // Composite after all permanent shadows have been painted. Switching maps
 // keeps the table's shadow on the same surface, even in a distant overview.
 const diningFloors=[];
 for(const {ctx,diningLayer,material} of floors){
   if(!diningLayer)continue;
   diningLayer.resetTransform();
   diningLayer.globalCompositeOperation='destination-over';
   diningLayer.drawImage(ctx.canvas,0,0);
   const furnished=tex(diningLayer);
   diningFloors.push({material,empty:material.map,furnished});
   material.map=furnished;
 }
 for(const ac of acs){
  part('ac'+ac.room);
  box(ac.x,ac.y,ac.z,.274,.333,.954,white,.049);
  const vent=new T.MeshBasicMaterial();
  box(ac.x-.134,ac.y-.101,ac.z,.02,.036,.79,vent);
  effects.push(()=>vent.color.set(ac.on?(ac.mode==='制热'?0xffab69:0x77e6ff):0x8a9098));
 }
 for(const l of lights){
  if([0,1,5,6,10,11,12,13,14,15].includes(l.id))continue;
  part(([4,6,8].includes(l.room)?'ceiling':'room')+l.room);
  const {x,y,z}=l;
  cyl(x,y,z,.078,.048,lampMat(l.id));
  shine(x,y,z,.82,0xffdd9a,()=>brightness(l)/129);
 }
 const structure=[];
 for(const [g,geos] of batches){
   const mesh=new T.Mesh(mergeGeometries(geos),common);
   mesh.castShadow=!g.name.startsWith('floor')&&g.name!=='pendant3';mesh.receiveShadow=true;
   if(/^(wall|rail)\d+$/.test(g.name))structure.push(mesh);
   g.add(mesh);geos.forEach(geo=>geo.dispose());
 }
 batches.clear();
 // Attach labels to the actual light meshes. For a shared material (e.g.
 // desk strip and PC accents), pick the emitter nearest the control point.
 const fixtures=[];
 home.traverse(mesh=>{
   const id=mesh.material?.userData?.lampId;
   if(id==null)return;
   const bounds=new T.Box3().setFromObject(mesh);
   const anchor=bounds.getCenter(new T.Vector3()),distance=anchor.distanceToSquared(uLights[id]);
   if(fixtures[id]?.distance<=distance)return;
   const corners=[];
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])
     for(const z of [bounds.min.z,bounds.max.z])corners.push(new T.Vector3(x,y,z));
   fixtures[id]={anchor,group:mesh.parent.name,corners,distance};
 });

 scene.add(shadowShell(structure));
 const daylight=createDaylight(scene);
 function update(sky=solarState(Date.now(),state.mode)){
  const capacity=lights.filter(l=>!l.offline).length*100;
  const fill=lights.reduce((sum,l)=>sum+brightness(l),0)/(capacity||1);
  lights.forEach((l,i)=>uLights[i].w=.0108*brightness(l));
  effects.forEach(fn=>fn());
   return daylight.update(sky,fill);
 }
 function cut(room,close,sideX=0,sideZ=0,detail=false,spot=''){
   daylight.ground.visible=!close;
   for(const [key,g] of groups)g.visible=showPart(key,close?room:-1,sideX,sideZ,detail,spot);
   for(const {material,empty,furnished} of diningFloors)material.map=groups.get('diningSet').visible?furnished:empty;
 }
 update();return {home,update,cut,fixtures,sideboard,bathDoor,archDoor,kitchenDoor,visible:key=>groups.get(key)?.visible!==false};
}
