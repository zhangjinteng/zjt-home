import * as T from 'three';
import {lights} from './data.js';
import {brightness} from './lighting.js';
import {dining} from './plan.js';

// Local dimensions in metres. X is measured from the centre line, depth
// from the back towards the dining table. The counter is the deepest slab.
const {cabinetBack:backX,z:centerZ}=dining;
const width=1.76, height=2.035, depth=.35, centerX=backX-depth/2;
export const sideboardBounds=[4,centerX,height/2,centerZ,depth,height,width,'sideboard'];
export const sideboardView=[centerX,1.075,centerZ,-81,17,4.57];

const ivory=0xede4d6, porcelain=0xfff9f0, sage=0x628580, terracotta=0xb56543;
const oak=0xb77a4e, walnut=0x72452f, edge=0x563722, recess=0x533727;
const brass=0xb98a4e, black=0x252630, steel=0x969697;

export function furnishSideboard({part,box:slab,cyl:round,ball,plant,ao,lampMat,shine,movable,canvas,tex}) {
  // Mount the entire cabinet, including its hinges and drawer tracks, facing -X.
  const cabinet=part('sideboard');
  cabinet.position.set(backX,0,centerZ);
  cabinet.rotation.y=-Math.PI/2;
  cabinet.updateWorldMatrix(true,false);
  const strip=lampMat(15), leaves=[];
  const glass=canvas(128,256);
  const reflection=glass.createLinearGradient(0,0,128,128);
  for(const [pos,color] of [[0,'#96c6ce30'],[.57,'#90bbc520'],[.58,'#f7ffff45'],
    [.69,'#f7ffff45'],[.7,'#90bbc520'],[.74,'#90bbc520'],[.75,'#ffffff3d'],
    [.78,'#ffffff3d'],[.79,'#90bbc520'],[1,'#56838323']])reflection.addColorStop(pos,color);
  glass.fillStyle=reflection;glass.fillRect(0,0,128,256);
  const pane=new T.MeshBasicMaterial({map:tex(glass),transparent:true,depthWrite:false});

  function plates(x,y,z,r,n,color=porcelain) {
    for(let i=0;i<n;i++)round(x,y+.012+i*.019,z,r,.023,color,r*.78);
  }
  function bowl(x,y,z,r,color) {
    round(x,y+.35*r,z,r,.7*r,color,r*.50);
    round(x,y+.7*r,z,.88*r,.004,0xdacca9);
  }
  function cup(x,y,z,color,handle=1) {
    round(x,y+.041,z,.048,.082,color,.038);
    round(x,y+.082,z,.041,.003,0x563626);
    for(const dy of [.022,.067])slab(x+handle*.053,y+dy,z,.031,.009,.012,color);
    slab(x+handle*.068,y+.044,z,.009,.054,.012,color);
  }
  function jar(x,y,z,h,r,color) {
    round(x,y+h/2,z,r,h,color);
    round(x,y+h+.007,z,r+.002,.018,oak);
    round(x,y+h+.022,z,r*.23,.012,walnut);
  }
  function bottle(x,y,z,color) {
    round(x,y+.067,z,.04,.134,color);
    round(x,y+.15,z,.017,.032,color,.04);
    round(x,y+.195,z,.016,.058,color);
    round(x,y+.221,z,.019,.027,brass);
    round(x,y+.066,z,.041,.065,ivory);
  }

  // Pivot independently of the room's static batches. Mount the hardware
  // and (for drawers) the entire tray and its contents on the same carrier.
  function mount(x,y,z,w,h,sign,build) {
    const hinge=x+sign*w/2;
    const pivot=movable(hinge,0,z,build);
    const apply=sign ? k=>pivot.rotation.y=sign*1.09*k : k=>pivot.position.z=z+.238*k;
    const opening=new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,.024))
      .applyMatrix4(cabinet.matrixWorld);
    leaves.push({pivot,opening,apply,value:0,target:0});
  }
  function pull(x,y,z,horizontal=false) {
    const a=horizontal ? .092 : 0, b=horizontal ? 0 : .055;
    for(const s of [-1,1])round(x+s*a,y+s*b,z+.009,.008,.024,brass,.008,Math.PI/2);
    round(x,y,z+.021,.008,horizontal ? .219 : .144,brass,.008,0,horizontal?Math.PI/2:0);
  }
  function door(x,y,z,w,h,s,glazed=false) {
    mount(x,y,z,w,h,s,()=>{
      if(glazed){
        const rail=.025;
        for(const i of [-1,1]){
          slab(x+i*(w-rail)/2,y,z,rail,h,.023,edge);
          slab(x,y+i*(h-rail)/2,z,w-2*rail,rail,.023,edge);
        }
        slab(x,y,z,w-2*rail,h-2*rail,.004,pane);
      }else{
        slab(x,y,z,w,h,.024,0xe7ddcf,.005);
        // Shallow inset panelling catches a thin edge of light.
        for(const i of [-1,1]){
          slab(x+i*(w/2-.037),y,z+.015,.009,h-.065,.006,0xcab8a2);
          slab(x,y+i*(h/2-.037),z+.015,w-.083,.009,.006,0xcab8a2);
        }
      }
      pull(x-s*(w/2-(glazed ? .013 : .065)),y+(y<1 ? .185 : -.15),z+.012);
    });
  }
  function drawer(i) {
    const y=.20+.231*i;
    mount(0,y,.296,.709,.222,0,()=>{
      slab(0,y,.296,.709,.222,.024,ivory,.005);
      pull(0,y+.024,.308,true);
      const floor=y+(i===2 ? .046 : -.012);
      slab(0,floor-.007,.159,.672,.014,.25,oak);
      for(const s of [-1,1])slab(s*.33,(floor+y+.09)/2,.159,.014,y+.09-floor,.25,oak);
      slab(0,(floor+y+.09)/2,.041,.646,y+.09-floor,.014,oak);
      if(i===2){
        for(const x of [-.15,0,.15])slab(x,floor+.018,.16,.009,.036,.231,walnut);
        for(let k=0;k<12;k++){
          const x=Math.floor(k/3)*.156-.234+(k%3-1)*.041;
          const c=k<6?steel:walnut;
          slab(x,floor+.006,.166,.011,.011,.18,c);
          if(k<6)ball(x,floor+.007,.103,.018,.006,.033,c);
        }
      }else{
        for(const x of [-.21,0,.21])plates(x,floor,.16,.093,4,i?porcelain:sage);
      }
    });
  }

  ao(backX-.17,centerZ,.31,1.69,.32,.13);
  slab(0,.04,.142,1.665,.08,.273,recess);
  for(const [base,top,d] of [[.08,.79,.282],[1.409,2.01,.244]]){
    const y=(base+top)/2,h=top-base;
    slab(0,y,.01,1.734,h,.02,recess);
    for(const s of [-1,1]){
      slab(.855*s,y,d/2,.024,h,d,walnut);
      slab(.865*s,y,d+.016,.012,h,.032,walnut);
      slab(.36*s,y,(d+.02)/2,.018,h-.04,d-.02,edge);
      slab(0,y+s*(h/2-.01),(d+.02)/2,1.686,.02,d-.02,walnut);
      slab(.606*s,y,(d+.02)/2,.474,.019,d-.02,oak);
    }
  }
  slab(0,.8125,depth/2,width,.045,depth,walnut,.008);
  slab(0,height-.0125,.142,width,.025,.284,walnut,.005);
  for(const s of [-1,1]){
    door(s*.611,.435,.296,.495,.692,s);
    door(s*.611,1.709,.258,.495,.585,s);
    door(s*.180,1.709,.258,.350,.585,s,true);
  }
  for(let i=0;i<3;i++)drawer(i);

  // Pantry and everyday crockery behind the solid doors.
  for(const [j,x] of [-.749,-.608,-.467].entries()){
    jar(x,.10,.157,.15+j*.03,.058,j===1?sage:ivory);
    bottle(x,.445,.151,[0x374837,0x734433,0x374837][j]);
    jar(x,1.719,.133,.145+j*.02,.051,porcelain);
    cup(x,1.429,.13,ivory);
    cup(-x,1.719,.13,sage,-1);
  }
  for(const x of [.49,.721]){
    plates(x,.1,.154,.107,5);
    bowl(x,.20,.154,.09,sage);
    bowl(x,.445,.154,.102,porcelain);
    plates(x,1.429,.137,.099,5,sage);
  }
  // Central glazed display with a continuous shelf and two lit reveals.
  slab(0,1.71,.137,.702,.019,.23,oak);
  for(const y of [1.684,1.975])slab(0,y,.215,.664,.012,.023,strip);
  for(const x of [-.255,-.109])bottle(x,1.429,.13,x<-.2?0x35463c:0x804734);
  plates(.174,1.429,.13,.105,4);
  bowl(.174,1.509,.13,.089,sage);
  for(const s of [-1,1]){
    plates(s*.18,1.72,.135,.093,2,terracotta);
    cup(s*.18,1.76,.135,porcelain,s);
  }

  // Recessed oak coffee station. Side stiles stop short of the counter edge.
  slab(0,1.1025,.017,1.734,.535,.034,oak);
  for(const s of [-1,1]){
    slab(s*.854,1.1025,.158,.026,.535,.248,walnut);
    for(let i=0;i<6;i++)slab(s*(.823-i*.03),1.1025,.041,.016,.535,.014,0x985c36);
  }
  slab(0,1.3895,.171,width,.039,.342,walnut,.005);
  slab(0,1.36,dining.stripDepth,1.65,.02,.035,strip);
  for(const x of [-.54,0,.54])shine(x,1.33,.205,.68,0xffc072,()=>brightness(lights[15])/410);

  // Espresso machine, recessed brew head, steam wand and slotted drip tray.
  const mx=-.578;
  slab(mx,1.018,.123,.313,.366,.161,black,.02);
  slab(mx,1.143,.221,.312,.114,.146,black,.017);
  slab(mx,1.146,.294,.277,.073,.007,0x494749,.003);
  for(const s of [-1,1])round(mx+s*.10,1.146,.307,.021,.019,brass,.021,Math.PI/2);
  slab(mx,1.146,.301,.093,.034,.006,black);
  for(let i=-1;i<=1;i++)round(mx+i*.026,1.146,.305,.005,.004,ivory,.005,Math.PI/2);
  slab(mx,.855,.249,.309,.04,.154,black,.009);
  for(let i=-6;i<=6;i++)slab(mx+i*.021,.877,.263,.012,.005,.099,steel);
  round(mx,1.072,.246,.043,.03,steel);
  round(mx,1.047,.246,.014,.021,black);
  round(mx+.109,1.013,.248,.008,.143,steel);
  cup(mx,.88,.26,porcelain,-1);

  // Serving board, tea jars on a raised tray, and greenery.
  slab(.274,1.002,.072,.222,.334,.033,0xcd945b,.016);
  slab(.274,1.202,.072,.056,.115,.031,0xcd945b,.015);
  round(.274,1.227,.089,.011,.003,walnut,.011,Math.PI/2);
  slab(-.034,.849,.207,.527,.028,.201,0x925632,.01);
  for(const [i,h] of [.244,.197,.157].entries())jar(-.207+i*.172,.863,.211,h,.071,porcelain);
  plant(.606,.835,.185,.56);
  return mechanisms(leaves);
}

// A reversible eased motion. Time is limited to the current transition,
// so a rapid second click reverses without jumping to a new start pose.
function mechanisms(leaves) {
  const pivots=leaves.map(leaf=>leaf.pivot);
  const ease=t=>t*t*(3-2*t);
  let last=0;
  return {
    toggle(ray,now){
      const hit=ray.intersectObjects(pivots,true)[0];
      // The opening stays clickable when a swinging door is edge-on.
      const leaf=hit ? leaves.find(l=>l.pivot===hit.object.parent.parent)
        : leaves.find(l=>l.target&&ray.ray.intersectsBox(l.opening));
      if(!leaf)return false;
      leaf.target=1-leaf.target;
      last=now;
      return true;
    },
    step(now){
      const delta=Math.max(0,now-last)/340;
      last=now;
      let changing=false;
      for(const l of leaves){
        if(l.target===l.value)continue;
        changing=true;
        l.value+=Math.sign(l.target-l.value)*Math.min(delta,Math.abs(l.target-l.value));
        l.apply(ease(l.value));
      }
      return changing;
    },
    showClosed(closed){
      for(const l of leaves)l.apply(closed?0:ease(l.value));
    },
    reset(){
      for(const l of leaves){l.value=l.target=0;l.apply(0)}
    }
  };
}
