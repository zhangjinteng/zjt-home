import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {zones,wallHeight,walls} from './plan.js';

// Keep the cutaway open to the viewer but closed to the sun. The structural
// meshes already have world-space vertices. Transparent panes aren't batched.
export function shadowShell(structure){
  const faces=structure.map(mesh=>{
    mesh.castShadow=false;
    return new T.BufferGeometry().setAttribute('position',mesh.geometry.getAttribute('position'));
  });
  function cover(x0,z0,x1,z1){
    const panel=new T.PlaneGeometry(x1-x0,z1-z0).toNonIndexed();
    panel.rotateX(-Math.PI/2).translate((x0+x1)/2,wallHeight-.01,(z0+z1)/2);
    faces.push(panel.deleteAttribute('normal').deleteAttribute('uv'));
  }
  for(const [,x0,z0,x1,z1] of zones)cover(x0,z0,x1,z1);
  for(const [,z,,,,,opening] of walls){
    if(opening?.[2]==='bay')cover(opening[0],z,opening[1],z+.65);
  }
  const shell=new T.Mesh(mergeGeometries(faces),new T.MeshBasicMaterial({
    colorWrite:false,depthWrite:false,side:T.DoubleSide
  }));
  shell.castShadow=true;
  return shell;
}

export function createDaylight(scene){
  const ambient=new T.HemisphereLight(0xfffaff,0xeae3dc);
  const sun=new T.DirectionalLight();
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:60});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.012;
  sun.shadow.bias=-.0001;
  const ground=new T.Mesh(new T.PlaneGeometry(180,180),new T.ShadowMaterial());
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.24;
  ground.receiveShadow=true;
  scene.add(ambient,sun,ground);

  const daylight=new T.Color(0xfff6e7),sky=new T.Color(0xfffaff),bounce=new T.Color(0xeee2d3);
  const {smoothstep}=T.MathUtils;
  let lastSun;
  function update({ms,elevation,direction},fill){
    const diffuse=smoothstep(elevation,-6,22);
    const direct=smoothstep(elevation,0,14);
    // Indoor lights only lift ambient bounce. They never turn the sun back on.
    ambient.intensity=.44+1.48*diffuse+.42*fill;
    ambient.color.set(0x94affb).lerp(sky,diffuse);
    ambient.groundColor.set(0x7f90bd).lerp(bounce,diffuse);
    sun.color.set(0xff9350).lerp(daylight,smoothstep(elevation,0,32));
    sun.intensity=direct*2.75;
    ground.material.opacity=direct*(.12+.14*smoothstep(elevation,6,28));
    const nextSun=direct>0?ms:null;
    if(nextSun===lastSun)return false;
    lastSun=nextSun;
    sun.castShadow=direct>0;
    sun.position.fromArray(direction).multiplyScalar(24);
    return true;
  }
  return {ground,update};
}
