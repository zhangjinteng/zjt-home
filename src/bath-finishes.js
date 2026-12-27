import * as T from 'three';

// All finishes are generated once, locally. Pits of different sizes scatter
// both the highlights and the blurred silhouettes behind the privacy glass.
function noise(x,y) {
  const a=Math.sin(x*127.1+y*311.7)*43758.5453;
  return a-Math.floor(a);
}
function field(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const s=u*u*(3-2*u),t=v*v*(3-2*v);
  return (1-t)*((1-s)*noise(i,j)+s*noise(i+1,j))+t*((1-s)*noise(i,j+1)+s*noise(i+1,j+1));
}
function image(w,h,paint) {
  const pixels=new Uint8ClampedArray(w*h*4);
  for(let j=0,n=0;j<h;j++)for(let i=0;i<w;i++,n+=4) {
    const [r,g,b]=paint(i/w,j/h);
    pixels[n]=r;pixels[n+1]=g;pixels[n+2]=b;pixels[n+3]=255;
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// The ridges of hammered glass catch light along the boundaries between dimples.
function hammeredGlint(x,y){
  let near=Infinity,next=Infinity,slope=0;
  for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
      const dx=x-i-.18-.64*noise(i,j),dy=y-j-.18-.64*noise(i+20,j-37);
      const d=dx*dx+dy*dy;
      if(d<near){next=near;near=d;slope=dy-dx}
      else if(d<next)next=d;
    }
  }
  return slope*(12+81*Math.exp(-8*(next-near)));
}

export function privacyGlass(warm,density=1) {
  const map=image(256,512,(u,v)=>{
    const x=u*36*density, y=v*72*density;
    const a=field(x,y),b=field(x*1.78+74,y*1.78);
    const ripple=.76*a+.24*b-.5;
    const uv=u+.07*ripple, vv=v+.11*ripple;
    const edge=Math.min(uv,1-uv,vv,1-vv);
    const shadow=Math.max(0,.1-edge)*215;
    const haze=field(uv*3.4+7,vv*5.6);
    const grain=30*ripple+28*(haze-.5)+18*(field(3*x,3*y)-.5);
    if(!warm){
      const glint=hammeredGlint(x+.4*ripple,y+.3*b);
      const k=glint+.25*grain+36*uv+20*vv-15*Math.cos(7*uv+2*vv)-shadow;
      return [139+k,167+k,183+k];
    }
    const d=grain+94*(field(x+.28,y-.24)-a)-shadow;
    const light=Math.exp(-((uv-.5)**2*4+(vv-.55)**2*5));
    const band=16*Math.sin(vv*19+uv*1.8);
    return [200+light*52+d+band,185+light*27+d+band,162+light*4+d+band];
  });
  return new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.022,specular:0xfff1e1,shininess:43,
    transparent:true,depthWrite:false,opacity:.968,side:T.DoubleSide,forceSinglePass:true});
}

// Narrow, vertical flutes scatter the wardrobe colours behind the arch door.
// The mipmapped texture averages the ridges when the whole flat is in view.
export function reededGlass(){
  const map=image(512,256,(u,v)=>{
    const phase=u*38*2*Math.PI;
    const ridge=22*Math.sin(phase)+30*Math.max(0,Math.cos(phase))**6;
    const wash=field(4*u+.035*Math.sin(phase),6*v)-.5;
    const light=54*v+26*u+26*wash+ridge;
    return [76+light,125+light,144+light+18*v];
  });
  return new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.003,
    emissiveMap:map,emissive:0x7794aa,specular:0xbaddf1,shininess:66,
    opacity:.92,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
}

export function walnutFinish(){
  const map=image(256,128,(x,y)=>{
    const line=y*38+1.8*field(2*x,3*y)+.67*Math.sin(8*x+5*y);
    const grain=field(7*x,line)+.47*field(11*x,line*2)+.13*noise(x,y);
    const f=28*grain+6*Math.cos(line*7);
    return [91+f,48+f*.78,26+f*.61];
  });
  return new T.MeshPhongMaterial({map,shininess:19,specular:0x382313});
}

// Planar façades use horizontal coordinates in the Z direction, so their
// front faces look out into the entrance hall (towards negative X).
export function relief(add,path,depth,x,y,z,finish) {
  const g=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:32});
  const mesh=add(g,x,y,z,finish,-Math.PI/2);
  if(mesh)mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

export function shapedGlass(add,path,width,height,x,y,z,material) {
  const geo=new T.ShapeGeometry(path,32),{position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/width,position.getY(i)/height);
  const mesh=add(geo,x,y,z,material,-Math.PI/2);
  // Draw before the pendant's amber shade.
  mesh.renderOrder=1;
  return mesh;
}
