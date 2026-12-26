import * as T from 'three';
import {balconyArch, walls, wallHeight} from './plan.js';
import {privacyGlass, relief, shapedGlass} from './bath-finishes.js';

const {x,z,radius:r,spring,depth}=balconyArch;
const ivory=0xfffaf0, paint=0xfbf4e6, edge=0xfffcf4, shade=0xd6c6ae, gold=0xc59650;
const pi=Math.PI;

// All profiles share one centre of curvature. Horizontal coordinates run along Z.
function casing(inner,outer){
  const s=new T.Shape();
  s.moveTo(-outer,0);s.lineTo(-outer,spring);
  s.absarc(0,spring,outer,pi,0,true);s.lineTo(outer,0);
  s.lineTo(inner,0);s.lineTo(inner,spring);
  s.absarc(0,spring,inner,0,pi,false);s.lineTo(-inner,0);s.closePath();
  return s;
}

function halfArch(sign,inner,outer,sill){
  const s=new T.Shape();
  s.moveTo(sign*inner,sill);s.lineTo(sign*outer,sill);s.lineTo(sign*outer,spring);
  const sweep=Math.acos(inner/outer);
  s.absarc(0,spring,outer,sign>0?0:pi,sign>0?sweep:pi-sweep,sign<0);
  s.closePath();
  return s;
}

export function buildBalconyArch({part,box,add,cyl,movable}){
  part('wall'+walls.findIndex(w=>w[6]?.[2]==='balconyArch'));
  const stamp=(profile,width,offset,color)=>relief(add,profile,width,x+offset+width/2,0,z,color);
  const head=new T.Shape();
  head.moveTo(-r,spring);head.absarc(0,spring,r,pi,0,true);
  head.lineTo(r,wallHeight);head.lineTo(-r,wallHeight);head.closePath();
  stamp(head,depth,0,ivory);
  stamp(casing(r-.016,r),depth+.006,0,paint);
  for(const face of [-1,1]){
    const surface=depth/2;
    stamp(casing(r-.016,r+.066),.012,face*(surface+.006),shade);
    stamp(casing(r-.014,r+.062),.012,face*(surface+.015),paint);
    stamp(casing(r-.012,r+.001),.008,face*(surface+.025),edge);
    stamp(casing(r+.045,r+.057),.006,face*(surface+.024),edge);
  }

  const glass=privacyGlass(false,2.65);
  glass.color.set(0xffe7d8);glass.opacity=.88;
  glass.emissiveMap=glass.map;glass.emissive.set(0x8c796d);
  const faceX=depth/2-.011, hingeX=x+depth/2+.031, leafR=r-.022;
  const sill=.77,inner=.124,outer=leafR-.116;
  const leaves=[-1,1].map(sign=>{
    const hingeZ=z+sign*(r-.016);
    const at=u=>z+sign*u;
    for(const y of [.25,.82,1.35])cyl(hingeX,y,hingeZ,.008,.078,gold);
    return movable(hingeX,0,hingeZ,()=>{
      for(const y of [.25,.82,1.35])box(hingeX-.012,y,hingeZ-sign*.005,.026,.051,.009,gold,.001);
      // The inner corners sweep slightly towards one another at the start.
      const leaf=halfArch(sign,.005,leafR,.012);
      const pane=halfArch(sign,inner,outer,sill);
      leaf.holes.push(pane);
      stamp(leaf,.046,faceX,paint);
      // A small rebated lip hides the daylight gap while keeping swing clearance.
      const crown=spring+leafR;
      box(x+faceX+.022,(crown+.012)/2,at(.007),.006,crown-.012,.012,paint,.001);
      shapedGlass(add,pane,2*outer,spring+outer,x+faceX,0,z,glass);
      const mid=(inner+outer)/2,top=spring+Math.sqrt(outer**2-mid**2);
      box(x+faceX,(top+sill)/2,at(mid),.026,top-sill,.019,edge,.002);
      for(const y of [1.015,1.26,1.505]){
        const end=Math.sqrt(outer**2-Math.max(0,y-spring)**2);
        box(x+faceX,y,at((inner+end)/2),.026,.019,end-inner,edge,.002);
      }

      // Stepped glazing beads and a recessed panel on both faces of each leaf.
      for(const face of [-1,1]){
        const surface=faceX+face*.023;
        const X=d=>x+surface+face*d;
        for(const [lip,h,color] of [[.023,.004,shade],[.019,.009,edge],[.009,.013,paint]]){
          const trim=halfArch(sign,inner-lip,outer+lip,sill-lip);
          trim.holes.push(pane);
          stamp(trim,h,surface+face*h/2,color);
        }
        // Build the moulding around the field so its centre stays recessed.
        const frame=(w,h,lip,d,color)=>{
          for(const dir of [-1,1]){
            box(X(d/2),.384+dir*(h-lip)/2,at(mid),d,lip,w,color,.002);
            box(X(d/2),.384,at(mid+dir*(w-lip)/2),d,h-2*lip,lip,color,.002);
          }
        };
        frame(.32,.51,.043,.004,shade);
        frame(.313,.503,.037,.009,paint);
        frame(.302,.492,.012,.016,edge);
        frame(.266,.456,.01,.012,edge);
        box(X(.003),.384,at(mid),.006,.42,.23,paint,.003);
        const handleZ=at(.053);
        const disc=(y,d,rad,len,c)=>cyl(X(d),y,handleZ,rad,len,c,rad,0,pi/2);
        for(const y of [.792,.862]){
          disc(y,.005,.025,.010,0x956632);
          disc(y,.011,.021,.006,0xeac386);
        }
        disc(.862,.032,.012,.041,gold);
        box(X(.054),.862,at(.101),.019,.017,.128,0xdfb573,.008);
        disc(.792,.015,.009,.004,gold);
      }
    });
  });
  let progress=0;
  return {leaves,step(open,dt){
    if(progress===(open?1:0))return false;
    progress=T.MathUtils.clamp(progress+(open?1:-1)*dt/.64,0,1);
    const angle=pi/2*progress*progress*(3-2*progress);
    leaves[0].rotation.y=angle;
    leaves[1].rotation.y=-angle;
    return true;
  }};
}
