import * as T from 'three';
import {walls} from './plan.js';
import {lights,state} from './data.js';
import {brightness} from './lighting.js';
import {privacyGlass,walnutFinish,relief,shapedGlass} from './bath-finishes.js';
import {placeFlowers} from './bath-flowers.js';
import {buildVanity} from './bath-vanity.js';

const wallId=walls.findIndex(w=>w[6]?.[2]==='bath');
const [,axis,,end,,,[entranceL,entranceR]]=walls[wallId];
const walnut=0x603821, brass=0xbd873e, cream=0xfff6e7;
const pi=Math.PI;
const z0=-2.865, sill=.835, spring=1.674, radius=.275;
const divider=2.50, jambL=-4.205, jambR=-3.365;
export const bathFurniture=[
  [7,2.015,.82,-2.698,.81,.24,.38,'bathVanity'],
  [7,2.015,1.515,-2.53,.652,.936,.046,'bathVanity'],
  [7,1.44,1.315,z0,.245,.96,.55,'wall'+wallId],
  [7,divider,.96,(jambL+jambR)/2,.12,1.92,jambR-jambL,'bathPartition']
];

function arch(r,base,crown){
  const s=new T.Shape();
  s.moveTo(-r,base);s.lineTo(r,base);s.lineTo(r,crown);
  s.absarc(0,crown,r,0,pi,false);s.closePath();
  return s;
}

// Brass canopy, cord, turned walnut socket and fluted amber bell.
function pendant({add,cyl,ball,shine,effects,part},level){
  const x=1.43, z=z0;
  cyl(x,1.939,z,.055,.022,brass);
  cyl(x,1.924,z,.031,.012,0x906322);
  cyl(x,1.773,z,.0036,.304,walnut);
  const socket=[[.006,1.550],[.011,1.565],[.008,1.58],[.017,1.61],[.012,1.626],[.004,1.635]];
  add(new T.LatheGeometry(socket.map(p=>new T.Vector2(...p)),20),x,0,z,walnut);
  cyl(x,1.548,z,.014,.038,brass);
  cyl(x,1.53,z,.028,.008,brass);
  const amber=new T.MeshPhongMaterial({color:0xb26423,emissive:0xff7712,specular:0xffefbf,
    shininess:38,side:T.FrontSide,transparent:true,opacity:.54,depthWrite:false});
  const bulb=new T.MeshBasicMaterial(),lit=new T.Color(0xfff9cb);
  const profile=[[.075,1.421],[.071,1.433],[.061,1.493],[.053,1.512],[.034,1.526],[.013,1.53]];
  const bell=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80);
  const pos=bell.attributes.position;
  for(let i=0;i<pos.count;i++){
    const k=1+.033*Math.sin(20*Math.atan2(pos.getX(i),pos.getZ(i)));
    pos.setXYZ(i,pos.getX(i)*k,pos.getY(i),pos.getZ(i)*k);
  }
  bell.computeVertexNormals();
  add(bell,x,0,z,amber).renderOrder=3;
  add(new T.TorusGeometry(.074,.003,6,48),x,1.422,z,brass,0,pi/2);
  ball(x,1.467,z,.042,.048,.042,bulb);
  const pool=new T.PointLight(0xffae54,0,.62,1.42);
  pool.position.set(x,1.458,z);
  part('wall'+wallId).add(pool);
  effects.push(()=>{
    const f=level();
    pool.intensity=.48*f;
    amber.emissiveIntensity=.72*f;
    bulb.color.set(0x9c8d77).lerp(lit,Math.sqrt(f));
  });
  shine(x-.06,1.465,z,.38,0xffad43,()=>level()*.62);
}

function entryScreen(tools,wood,level){
  const {part,ao,add,box,effects}=tools;
  part('wall'+wallId);
  // The right return is a solid plaster extrusion with an actual opening.
  const face=new T.Shape();
  face.moveTo(entranceR-z0,0);face.lineTo(end-z0,0);
  face.lineTo(end-z0,2.06);face.lineTo(entranceR-z0,2.06);face.closePath();
  face.holes.push(arch(radius,sill-.032,spring));
  relief(add,face,.245,1.59,0,z0,cream);
  box(axis,2.031,(entranceL+entranceR)/2,.12,.058,entranceR-entranceL,cream);
  box(1.467,.041,(end+entranceR)/2,.263,.082,end-entranceR,0xcbbaa6);
  ao(1.465,(entranceR+end)/2,.245,end-entranceR,.42,.18);
  box(1.453,sill-.018,z0,.279,.036,.676,wood,.004);
  box(1.455,sill-.043,z0,.257,.014,.641,walnut,.003);
  box(1.323,sill-.04,z0,.006,.004,.643,brass,.001);
  const frame=arch(radius+.001,sill-.001,spring);
  frame.holes.push(arch(radius-.021,sill+.021,spring));
  relief(add,frame,.041,1.582,0,z0,walnut);
  const bead=arch(radius-.020,sill+.020,spring);
  bead.holes.push(arch(radius-.025,sill+.025,spring));
  relief(add,bead,.018,1.572,0,z0,brass);
  const pane=privacyGlass(true);
  pane.emissive.set(0xffa654);
  effects.push(()=>pane.emissiveIntensity=.21*level());
  shapedGlass(add,arch(radius-.021,0,spring-sill),2*radius,spring+radius-sill,1.565,sill,z0,pane);
  for(const y of [1.202,1.56])box(1.562,y,z0,.024,.009,2*(radius-.02),walnut);
  box(1.562,(sill+spring+radius)/2,z0,.025,spring+radius-sill-.04,.013,walnut);
  tools.ball(1.43,sill+.0005,z0,.046,.001,.07,0x452617);
  placeFlowers(tools,1.43,sill+.001,z0);
  pendant(tools,level);
}

// Hinge the leaf at the wall end so it swings into the wet zone, away from the WC.
function partition({part,box,cyl,add,movable}){
  part('bathPartition');
  const top=1.971, mid=(jambL+jambR)/2, x=divider-.01;
  for(const [a,b] of [[-4.30,jambL],[jambR,-2.49]]) {
    box(divider,1.03,(a+b)/2,.09,2.06,b-a,cream);
    box(divider,.04,(a+b)/2,.104,.08,b-a,0xcbbaa6);
  }
  box(divider,2.017,mid,.09,.086,jambR-jambL,cream);
  for(const z of [jambL,jambR])box(divider,top/2,z,.101,top,.04,walnut);
  box(divider,top,mid,.103,.044,.884,walnut);
  box(2.505,.006,mid,.132,.012,.80,0xe6d8c3);
  // Plate and walnut trim on the dry side of the door.
  box(2.449,1.124,-3.211,.016,.096,.18,0xd4c4ac,.004);
  for(const z of [-3.251,-3.171])box(2.439,1.124,z,.009,.074,.073,0xfff7e8,.004);
  for(const y of [1.024,1.396])box(2.431,y,-3.193,.049,.029,.249,walnut,.004);
  // Leave 5 mm on either side inside the two 40 mm jambs.
  const width=jambR-jambL-.05, stile=.065, clear=width-2*stile;
  const hingeX=x+.023, hingeZ=jambL+.022;
  const hinges=[.245,.982,1.72];
  for(const y of hinges){
    cyl(hingeX,y,hingeZ,.009,.103,brass);
    box(hingeX,y,hingeZ-.018,.005,.084,.031,brass,.001);
  }
  const door=movable(hingeX,0,hingeZ,()=>{
    for(const side of [-1,1]){
      box(x,.982,mid+side*(width-stile)/2,.042,1.926,stile,walnut,.003);
    }
    for(const y of hinges)box(hingeX-.001,y,hingeZ+.018,.004,.084,.032,brass,.001);
    for(const y of [.056,1.908])box(x,y,mid,.042,.074,clear,walnut,.002);
    const panel=new T.Shape(), r=clear/2, h=1.782;
    panel.moveTo(-r,0);panel.lineTo(r,0);panel.lineTo(r,h);panel.lineTo(-r,h);panel.closePath();
    shapedGlass(add,panel,clear,h,x,.091,mid,privacyGlass(false));
    for(const y of [.536,.982,1.428])box(x,y,mid,.024,.012,clear,walnut);
    box(x,.982,mid,.024,h,.013,walnut);
    const latchZ=mid+width/2-stile/2;
    for(const side of [-1,1]){
      cyl(x+.025*side,.965,latchZ,.026,.009,brass,.026,0,pi/2);
      cyl(x+.045*side,.965,latchZ,.012,.04,brass,.012,0,pi/2);
      box(x+.065*side,.965,latchZ-.052,.02,.023,.128,brass,.009);
      cyl(x+.026*side,.867,latchZ,.02,.012,brass,.02,0,pi/2);
    }
  });
  // Match the panel before the first frame, without a startup swing.
  let progress=state.bathOpen?1:0;
  door.rotation.y=pi/2*progress;
  return {
    step(open,seconds){
      const target=open?1:0;
      if(progress===target)return false;
      progress=T.MathUtils.clamp(progress+(open?1:-1)*seconds/.52,0,1);
      door.rotation.y=pi/2*progress*progress*(3-2*progress);
      return true;
    }
  };
}

export function furnishDryZone(tools) {
  const {part,box}=tools,wood=walnutFinish();
  const circuit=lights.find(l=>l.name==='卫生间顶灯');
  const level=()=>brightness(circuit)/100;
  entryScreen(tools,wood,level);
  part('bathVanity');
  buildVanity(tools,wood,level);
  box(2.014,.009,-3.22,.711,.017,.487,0xc4946f,.008);
  box(2.014,.019,-3.22,.673,.005,.447,0xf3e4cb,.002);
  for(const dx of [-.298,.298])box(2.014+dx,.022,-3.22,.014,.002,.445,0xc4946f);
  part('bathCeiling');
  box(2.83,2.065,-3.395,2.54,.022,1.81,cream);
  return partition(tools);
}
