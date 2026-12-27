import * as T from 'three';
import {balconyArch, walls, wallHeight} from './plan.js';
import {reededGlass, relief, shapedGlass} from './bath-finishes.js';

export const archSpot='拱形单开门';
const {x,z,radius:r,spring,depth,leafWidth,leafHeight}=balconyArch;
const ivory=0xfffaf0,paint=0xf8efdf,shade=0xcdbb9f,brass=0xad783b;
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

function arch(radius,sill,rise=spring){
  const s=new T.Shape();
  s.moveTo(-radius,sill);s.lineTo(radius,sill);s.lineTo(radius,rise);
  s.absarc(0,rise,radius,0,pi,false);s.closePath();
  return s;
}

// Small fabric bear suspended from the balcony-side lever.
function charm({ball,cyl,add},cx,cy,cz){
  const fur=0x794a31,cream=0xe5c7a0,dark=0x39251d;
  add(new T.TorusGeometry(.021,.0025,6,24),cx-.012,cy-.010,cz,fur,0,pi/2);
  ball(cx,cy-.076,cz,.047,.055,.060,fur);
  for(const sign of [-1,1]){
    ball(cx,cy-.041,cz+sign*.042,.014,.022,.021,fur);
    ball(cx+.041,cy-.073,cz+sign*.023,.006,.006,.006,dark);
    ball(cx,cy-.139,cz+sign*.056,.020,.021,.044,fur,sign*.42);
    ball(cx,cy-.204,cz+sign*.039,.025,.042,.025,fur,sign*.32);
    ball(cx+.016,cy-.225,cz+sign*.045,.012,.021,.019,cream);
  }
  ball(cx+.042,cy-.090,cz,.015,.024,.027,cream);
  ball(cx+.056,cy-.082,cz,.006,.006,.009,dark);
  ball(cx,cy-.153,cz,.042,.063,.048,fur);
  cyl(cx,cy-.118,cz,.041,.014,0xa82d29);
}

export function buildBalconyArch(tools){
  const {part,box,add,cyl,movable}=tools;
  part('wall'+walls.findIndex(w=>w[6]?.[2]==='balconyArch'));
  const stamp=(profile,width,offset,color)=>relief(add,profile,width,x+offset+width/2,0,z,color);
  const leafR=leafWidth/2,jamb=leafR+.005;
  const head=new T.Shape();
  head.moveTo(-r,spring);head.absarc(0,spring,r,pi,0,true);
  head.lineTo(r,wallHeight);head.lineTo(-r,wallHeight);head.closePath();
  stamp(head,depth,0,ivory);
  stamp(casing(jamb,r),depth+.006,0,paint);
  stamp(casing(leafR+.001,jamb),.009,.037,0x927f69);
  for(const face of [-1,1]){
    const surface=depth/2;
    stamp(casing(jamb,r+.040),.012,face*(surface+.006),shade);
    stamp(casing(jamb+.003,r+.037),.012,face*(surface+.013),paint);
    // A pair of rounded beads follow the full arch down to the floor.
    for(const [radius,bead] of [[jamb+.012,.009],[r+.024,.013]]){
      const cx=x+face*(surface+.018);
      add(new T.TorusGeometry(radius,bead,10,64,pi),cx,spring,z,ivory,-pi/2);
      for(const sign of [-1,1])cyl(cx,spring/2,z+sign*radius,bead,spring,ivory);
    }
  }

  // Right-hand offset hinge as seen from the balcony. Swing past 90 degrees
  // to take the inside lever out of the path to the wardrobe.
  const faceX=depth/2+.007,hingeX=x+depth/2+.037,hingeZ=z-r;
  const hinges=[.24,.89,1.46];
  for(const y of hinges)cyl(hingeX,y,hingeZ,.006,.070,shade);
  const paneR=.26,sill=.765,bar=.028,handleZ=z+leafR-.062,handleY=.818;
  const leaf=movable(hingeX,0,hingeZ,()=>{
    const strap=r-leafR+.018;
    for(const y of hinges)box(hingeX-.006,y,hingeZ+strap/2,.009,.038,strap,paint,.001);
    const door=arch(leafR,spring+leafR-leafHeight),pane=arch(paneR,sill);
    door.holes.push(pane);
    stamp(door,.040,faceX,paint);
    const glassHeight=spring+paneR-sill;
    shapedGlass(add,arch(paneR,0,spring-sill),2*paneR,glassHeight,x+faceX,sill,z,reededGlass());

    // A single centre bar and two cross rails divide the glass into six lights.
    box(x+faceX,sill+glassHeight/2,z,.032,glassHeight,bar,ivory,.002);
    for(const y of [sill+glassHeight/3,sill+2*glassHeight/3]){
      for(const sign of [-1,1]){
        box(x+faceX,y,z+sign*(paneR+bar/2)/2,.032,bar,paneR-bar/2,ivory,.002);
      }
    }
    for(const face of [-1,1]){
      const surface=faceX+face*.020;
      const X=d=>x+surface+face*d;
      for(const [outer,inner,h,color] of [[.025,.021,.004,shade],[.021,.012,.011,ivory],[.012,.005,.014,paint],[.005,0,.007,shade]]){
        const trim=arch(paneR+outer,sill-outer);
        trim.holes.push(arch(paneR+inner,sill-inner));
        stamp(trim,h,surface+face*h/2,color);
      }
      // Align the lower panel with the outside of the glazing trim.
      const width=2*(paneR+.025);
      const frame=(w,h,lip,d,color)=>{
        for(const dir of [-1,1]){
          box(X(d/2),.38+dir*(h-lip)/2,z,d,lip,w,color,.002);
          box(X(d/2),.38,z+dir*(w-lip)/2,d,h-2*lip,lip,color,.002);
        }
      };
      frame(width,.48,.030,.004,shade);
      frame(width-.006,.474,.023,.010,paint);
      frame(width-.014,.466,.011,.016,ivory);
      frame(width-.046,.434,.008,.012,ivory);
      box(X(.003),.38,z,.006,.409,width-.071,paint,.003);

      const disc=(d,rad,len,color)=>cyl(X(d),handleY,handleZ,rad,len,color,rad,0,pi/2);
      disc(.005,.032,.010,0x78532f);
      disc(.012,.028,.006,brass);
      disc(.017,.022,.006,0xdcb678);
      disc(.035,.011,.036,brass);
      cyl(X(.053),handleY,handleZ-.060,.009,.132,brass,.011,pi/2);
      for(const u of [0,.121])tools.ball(X(.053),handleY,handleZ-u,.013,.013,.013,0xd4a362);
      if(face>0)charm(tools,X(.065),handleY,handleZ-.052);
    }
  });
  let progress=0;
  return {leaf,step(open,dt){
    if(progress===(open?1:0))return false;
    progress=T.MathUtils.clamp(progress+(open?1:-1)*dt/.64,0,1);
    leaf.rotation.y=T.MathUtils.degToRad(100)*progress*progress*(3-2*progress);
    return true;
  }};
}
