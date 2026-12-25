import * as T from 'three';

const cx=2.015,back=0,halfPi=Math.PI/2;

// A single continuous casting, from the front apron over the radiused lip
// and down into the waste. Each cross section is a soft rectangle.
function porcelainBasin(){
  const positions=[],colors=[],indices=[];
  const steps=10, stride=4*(steps+1);
  function ring(w,d,r,z,y,color){
    const base=positions.length/3, tint=new T.Color(color);
    for(let i=0;i<4;i++)for(let k=0;k<=steps;k++){
      const a=(i+k/steps)*halfPi;
      const x0=i===0||i===3?w-r:r-w, z0=i<2?d-r:r-d;
      positions.push(x0+r*Math.cos(a),y,z+z0+r*Math.sin(a));
      colors.push(tint.r,tint.g,tint.b);
    }
    if(base)for(let j=0;j<stride;j++){
      const a=base+j,b=base+(j+1)%stride;
      indices.push(a-stride,a,b,b,b-stride,a-stride);
    }
  }
  ring(.397,.182,.033,.19,.757,0xd2bfa6);
  ring(.405,.190,.041,.19,.765,0xf8efdf);
  ring(.405,.190,.041,.19,.810,0xfff9ef);
  ring(.402,.187,.038,.19,.817,0xfffcf4);
  ring(.395,.180,.031,.19,.820,0xfffcf8);
  ring(.266,.128,.088,.223,.820,0xfffcf8);
  ring(.256,.118,.078,.223,.817,0xf7eee1);
  ring(.250,.112,.074,.223,.810,0xe2d7c8);
  ring(.233,.095,.071,.223,.750,0xece4d9);
  ring(.215,.084,.067,.223,.722,0xeee9e0);
  ring(.189,.070,.064,.223,.708,0xf7f2e9);
  ring(.152,.058,.055,.223,.703,0xfff9ee);
  ring(.025,.025,.0249,.223,.695,0xddd1bd);
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

function arch(radius){
  const path=new T.Shape(),y=1.657,bottom=1.373-radius;
  path.moveTo(-radius,y);
  path.lineTo(-radius,bottom+.035);
  path.quadraticCurveTo(-radius,bottom,-radius+.035,bottom);
  path.lineTo(radius-.035,bottom);
  path.quadraticCurveTo(radius,bottom,radius,bottom+.035);
  path.lineTo(radius,y);
  path.absarc(0,y,radius,0,Math.PI,false);
  return path;
}

// Soft bands of reflected daylight. Use a small texture rather than a second
// camera so the mirror also works in the plan and on lower-powered devices.
function silveredGlass(){
  const g=new T.ShapeGeometry(arch(.298),32),{position,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
    uv.setXY(i,position.getX(i)/.596+.5,(position.getY(i)-1.075)/.88);
  }
  const size=128,data=new Uint8Array(size*size*4);
  for(let j=0,n=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size,v=j/size,k=u-.48*v;
    const light=55*v+11*Math.sin(u*4)+19*Math.exp(-((k+.04)**2)*70);
    const highlight=(k>.035&&k<.132?19:k>.153&&k<.174?12:0);
    const shade=light+highlight-24*Math.exp(-Math.abs(k-.61)*11);
    data[n++]=153+shade;data[n++]=168+shade*.90;data[n++]=171+shade*.83;data[n++]=255;
  }
  const map=new T.DataTexture(data,size,size);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  return [g,new T.MeshBasicMaterial({map})];
}

// Model in local coordinates with the back at z=0. Turn the assembly
// towards the passage on the right when entering from the hallway.
export function buildVanity(tools,wood,level){
  const wall=-2.508;
  tools.ao(cx,wall-.16,.73,.30,.34,.21);
  const pivot=tools.movable(cx,0,0,()=>furnish(tools,wood,level));
  pivot.rotation.y=Math.PI;
  pivot.position.z=wall;
}

function furnish({box,cyl,ball,add,shine,effects},wood,level){
  const gold=0xc59955,highlight=0xe5bf7b,patina=0x896037,edge=0x573320;

  // Suspended walnut case. The upper drawer has space for the bowl behind it.
  box(cx,.457,back+.158,.775,.424,.316,wood,.012);
  for(const s of [-1,1])box(cx+s*.375,.71,back+.158,.025,.10,.316,wood,.006);
  box(cx,.5,back+.317,.771,.51,.008,0x341f18);
  for(const y of [.377,.628]){
    box(cx,y,back+.331,.762,.243,.023,wood,.008);
    for(const s of [-1,1]){
      box(cx+s*.351,y,back+.344,.009,.192,.005,edge,.002);
      box(cx,y+s*.092,back+.344,.70,.009,.005,edge,.002);
      box(cx,y+s*.086,back+.345,.694,.003,.004,0xa66f42);
      const x=cx+s*.087;
      cyl(x,y,back+.346,.018,.007,patina,.018,halfPi);
      cyl(x,y,back+.356,.009,.02,gold,.010,halfPi);
      ball(x,y,back+.366,.011,.011,.011,highlight);
    }
    cyl(cx,y,back+.366,.007,.175,gold,.007,0,halfPi);
  }

  const ceramic=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x493f33});
  const basin=add(porcelainBasin(),cx,0,back,ceramic);
  if(basin)basin.castShadow=basin.receiveShadow=true;
  cyl(cx,.695,back+.223,.028,.004,patina);
  cyl(cx,.698,back+.223,.024,.003,0x36281f);
  cyl(cx,.700,back+.223,.019,.005,highlight,.017);
  box(cx,.848,back+.009,.79,.059,.018,0xf8f2e4,.007);

  // Bridge tap, curved spout and two porcelain cross handles.
  const faucet=back+.059;
  for(const i of [-1,0,1]){
    const x=cx+.098*i;
    cyl(x,.826,faucet,.025,.012,patina,.030);
    cyl(x,.836,faucet,.019,.010,highlight,.023);
    cyl(x,.865,faucet,.015,.053,gold);
    cyl(x,.890,faucet,.018,.009,highlight);
    if(i){
      cyl(x,.904,faucet,.008,.028,patina);
      box(x,.92,faucet,.076,.011,.013,gold,.005);
      box(x,.92,faucet,.013,.011,.067,gold,.005);
      cyl(x,.924,faucet,.011,.009,0xfff7e7);
    }
  }
  cyl(cx,.871,faucet,.009,.196,gold,.009,0,halfPi);
  const curve=new T.CubicBezierCurve3(...[[0,.891,0],[0,1.107,0],[0,1.055,.128],[0,.963,.128]].map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(curve,24,.012,12,false),cx,0,faucet,gold);
  cyl(cx,.955,faucet+.128,.016,.027,highlight);
  cyl(cx,.941,faucet+.128,.012,.003,patina);

  // A small stone tray with an amber pump bottle and a soap bar.
  const tray=cx+.328;
  box(tray,.83,back+.16,.118,.020,.219,0xcabd9f,.009);
  box(tray,.84,back+.16,.108,.005,.207,0xebe1cf,.002);
  cyl(tray,.897,back+.116,.037,.11,0x69401e);
  cyl(tray,.90,back+.116,.0375,.055,0xf3e3c5);
  ball(tray,.952,back+.116,.037,.017,.037,0x69401e);
  cyl(tray,.973,back+.116,.017,.022,patina);
  cyl(tray,.993,back+.116,.007,.02,gold);
  box(tray-.017,1.003,back+.116,.053,.009,.014,highlight,.004);
  box(tray,.855,back+.214,.081,.025,.059,0xb6c4af,.012,.15);

  const glow=new T.MeshBasicMaterial(),off=new T.Color(0xb69b75),lit=new T.Color(0xffe2a0);
  add(new T.ShapeGeometry(arch(.326),32),cx,0,back+.001,glow);
  add(new T.ExtrudeGeometry(arch(.311),{depth:.029,bevelSize:.003,bevelThickness:.003,
    bevelSegments:2,curveSegments:32}),cx,0,back+.005,gold);
  add(new T.ShapeGeometry(arch(.303),32),cx,0,back+.038,patina);
  const [glass,silver]=silveredGlass();
  add(glass,cx,0,back+.039,silver);
  for(const side of [-1,1])for(const y of [1.21,1.59]){
    shine(cx+side*.315,y,back+.009,.45,0xffbd62,()=>level()*.39);
  }
  shine(cx,1.953,back+.009,.57,0xffc474,()=>level()*.42);
  effects.push(()=>{
    const strength=level();
    glow.color.copy(off).lerp(lit,strength);
    silver.color.setScalar(.42+.58*strength);
  });
}
