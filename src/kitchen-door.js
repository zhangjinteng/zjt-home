import * as T from 'three';
import {walls,wallHeight,zones} from './plan.js';

const wallId=walls.findIndex(w=>w[6]?.[2]==='kitchenDoor');
const [,x,,,,,[start,end],depth]=walls[wallId];
const span=end-start, mid=(start+end)/2;
const jamb=.018, overlap=.026, track=.038;
const width=(span-2*jamb+2*overlap)/3, travel=width-overlap;
const stack=end-jamb-width/2; // Dining side, on the left when viewed from the entry.
const rail=.058, top=wallHeight-rail, bottom=.01;
const champagne=0xb39368, edge=0xe3cba4, seal=0x635343;
export const kitchenOpening={x,z:mid,width:span};
export const kitchenDoorView=spot=>spot==='望向厨房'||spot==='三联动门';

// One soft band of reflected light across the three panes when closed.
function clearGlass({canvas,tex}){
  const ctx=canvas(256,256);
  const sheen=ctx.createLinearGradient(0,0,155,256);
  for(const [at,color] of [[0,'#c4e4ef32'],[.31,'#b9dce62c'],[.45,'#fffef56a'],
    [.46,'#fffef527'],[.48,'#ffffff55'],[.49,'#b9dce623'],[1,'#95c6d651']]){
    sheen.addColorStop(at,color);
  }
  ctx.fillStyle=sheen;ctx.fillRect(0,0,256,256);
  return new T.MeshPhongMaterial({map:tex(ctx),transparent:true,depthWrite:false,
    side:T.DoubleSide,shininess:100,specular:0x454541});
}

export function buildKitchenDoor(tools,open){
  const {part,box,add,movable}=tools;
  // Only the far side of the opening needs a ceiling in the two low views.
  // Face the planes down so they disappear naturally when orbiting above.
  const ceiling=new T.MeshLambertMaterial({color:0xfff6e9});
  for(const [id,x0,z0,x1,z1] of zones){
    if(id!==5&&id!==6&&id!==8)continue;
    part(id===6?'entryCeiling':'kitchenCeiling');
    add(new T.PlaneGeometry(x1-x0,z1-z0),(x0+x1)/2,wallHeight,(z0+z1)/2,ceiling,0,Math.PI/2);
  }
  const wall=part('wall'+wallId);
  const glass=clearGlass(tools);
  box(x,top+rail/2,mid,depth,rail,span,champagne);
  for(const sign of [-1,1]){
    box(x,top/2,mid+sign*(span-jamb)/2,depth,top,jamb,champagne);
    box(x+sign*depth/2,top+.009,mid,.002,.004,span,edge);
  }
  // Suspended tracks and a flush transition between the two floor finishes.
  box(x,.001,mid,depth,.002,span-2*jamb,0xd6c6b6);
  const leaves=[-1,0,1].map((lane,i)=>{
    const cx=x+lane*track;
    box(cx,top-.002,mid,.03,.004,span-2*jamb,seal);
    box(cx,.006,stack,.032,.01,.08,seal);
    return movable(cx,0,stack,()=>{
      const h=top-bottom-.004, y=bottom+h/2, stile=.018;
      for(const side of [-1,1]){
        const z=stack+side*(width-stile)/2;
        box(cx,y,z,.027,h,stile,champagne);
        box(cx,y,z-side*stile/2,.014,h-.05,.003,seal);
        box(cx,y+side*(h-.025)/2,stack,.027,.025,width-2*stile,champagne);
        for(const face of [-1,1]){
          const surface=cx+face*.0135;
          box(surface,y,z+side*.006,.001,h,.003,edge);
          if(i===2&&side===-1){
            // A flush finger pull on each face clears the next lane when stacked.
            box(surface,.978,z,.003,.224,.015,edge,.001);
            box(surface+face*.0015,.978,z,.002,.209,.010,seal,.001);
          }
        }
      }
      const pane=new T.PlaneGeometry(width-2*stile,h-.05), uv=pane.attributes.uv;
      for(let v=0;v<uv.count;v++)uv.setX(v,(uv.getX(v)+i)/3);
      add(pane,cx,y,stack,glass,Math.PI/2);
    });
  });

  let progress=open?1:0;
  function position(){
    const offset=travel*(1-T.MathUtils.smoothstep(progress,0,1));
    leaves[1].position.z=stack-offset;
    leaves[2].position.z=stack-2*offset;
  }
  position();
  const plane=new T.Plane(new T.Vector3(1,0,0),-x);
  return {leaves,
    step(open,seconds){
      if(progress===(open?1:0))return false;
      progress=T.MathUtils.clamp(progress+(open?1:-1)*seconds/.78,0,1);
      position();
      return true;
    },
    hit(ray,first,allowPassage){
      if(!wall.visible)return false;
      if(first&&first.point.z>=start&&first.point.z<=end&&wall.getObjectById(first.object.id))return true;
      // Only the two dedicated views also accept a tap in the empty opening.
      if(!allowPassage)return false;
      const distance=ray.distanceToPlane(plane);
      if(distance==null||(first&&distance>=first.distance))return false;
      const p=ray.at(distance,new T.Vector3());
      return p.y>=0&&p.y<=top&&p.z>=start&&p.z<=end;
    }
  };
}
