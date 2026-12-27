import {Vector3} from 'three';

const center=new Vector3();

// Measure along the actual viewing direction. After panning, the orbit target
// can be well outside the house. Leave room for moving doors and cast shadows.
export function fitDepth(camera,bounds){
  const depth=-center.copy(bounds.center).applyMatrix4(camera.matrixWorldInverse).z;
  camera.near=Math.max(.05,(depth-bounds.radius-1)*.25);
  camera.far=Math.max(40,depth+bounds.radius+36);
  camera.updateProjectionMatrix();
}

// Decide once per drag. Keep small reversals in a one-pixel buffer on touch
// screens, so even very slow intentional motion accumulates without inertia.
export function startOrbit(touch){
  const threshold=touch?7:3,dominance=touch?1.7:2.5,slack=touch?1:0;
  let axis,x=0,y=0;
  const trim=n=>Math.sign(n)*Math.max(0,Math.abs(n)-slack);
  return (dx,dy)=>{
    x+=dx;y+=dy;
    if(!axis){
      if(Math.hypot(x,y)<threshold)return;
      const a=Math.abs(x),b=Math.abs(y);
      axis=a>=dominance*b?'x':b>=dominance*a?'y':'both';
    }
    if(axis==='x')y=0;
    if(axis==='y')x=0;
    const turn=trim(x),tilt=trim(y);
    x-=turn;y-=tilt;
    if(turn||tilt)return {turn,tilt};
  };
}
