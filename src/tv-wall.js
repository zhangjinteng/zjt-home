import * as T from 'three';
import {appliances,lights} from './data.js';
import {brightness} from './lighting.js';

const center=2.20, height=1.19, width=2.68, slabHeight=1.30;
const ledge=.318, charcoal=0x25242a, black=0x121218, porcelain=0xf7f4ef;
const pi=Math.PI;

// Measure distance to the panel in metres, so the wash remains even at the corners.
function indirectLight({add,box,lampMat,effects}){
  const level={value:0}, led=lampMat(1);
  for(const sign of [-1,1]){
    box(.467,height+sign*(slabHeight/2-.023),center,.008,.009,width-.054,led);
    box(.467,height,center+sign*(width/2-.023),.008,slabHeight-.046,.009,led);
  }
  // Continue the warm light under the ceiling return.
  box(.469,1.995,center,.014,.010,2.96,led);
  const size=new T.Vector2(2.994,2.052);
  const wash=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{level,size:{value:size},halfPanel:{value:new T.Vector2(width/2,slabHeight/2)},
              offset:{value:height-1.03}},
    vertexShader:`
      varying vec2 local;
      uniform vec2 size;
      uniform float offset;
      void main(){
        local=(uv-.5)*size-vec2(0.,offset);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      uniform float level;
      uniform vec2 halfPanel;
      void main(){
        vec2 edge=abs(local)-halfPanel;
        float d=length(max(edge,0.))+min(0.,max(edge.x,edge.y));
        float glow=exp(-max(0.,d)/.074);
        float cove=exp(-abs(local.y-.805)/.036);
        float strength=1.-exp(-level*(3.6*glow+1.45*cove));
        vec3 light=mix(vec3(1.,.52,.19),vec3(1.,.91,.71),max(glow,cove));
        float shade=.34*exp(-max(0.,d)/.05);
        gl_FragColor=vec4(mix(vec3(.055,.032,.018),light,smoothstep(0.,.25,level)),max(strength,shade*(1.-level)));
        #include <colorspace_fragment>
      }`
  });
  add(new T.PlaneGeometry(size.x,size.y),.406,1.03,center,wash,pi/2);
  effects.push(()=>{level.value=brightness(lights[1])/100});
}

// A single mitre-free border with a true cutout and a recessed black reveal.
function surround({box,add}){
  const frame=new T.Shape(), hole=new T.Path();
  const w=width/2,h=slabHeight/2,a=1.17,b=.52;
  frame.moveTo(-w,-h);frame.lineTo(-w,h);frame.lineTo(w,h);frame.lineTo(w,-h);frame.closePath();
  hole.moveTo(-a,-b);hole.lineTo(a,-b);hole.lineTo(a,b);hole.lineTo(-a,b);hole.closePath();
  frame.holes.push(hole);
  const geo=new T.ExtrudeGeometry(frame,{depth:.119,bevelThickness:.003,bevelSize:.003,bevelSegments:2});
  add(geo,.488,height,center,porcelain,pi/2);
  box(.479,height,center,.026,1.122,2.444,black,.006);
  for(const sign of [-1,1]){
    box(.546,height+sign*.516,center,.116,.011,2.336,black);
    box(.546,height,center+sign*1.166,.116,1.024,.011,black);
  }
}

function screen({add,box,canvas,tex,effects},picture){
  const glass=canvas(768,432), reflection=glass.createLinearGradient(0,20,768,410);
  for(const [v,c] of [[0,'#29313e'],[.32,'#141820'],[.321,'#10131a'],[.84,'#20232a'],[1,'#181921']])
    reflection.addColorStop(v,c);
  glass.fillStyle=reflection;glass.fillRect(0,0,768,432);
  const standby=tex(glass), tv=new T.MeshBasicMaterial({map:standby});
  box(.535,height,center,.086,.986,1.735,0x08090d,.012);
  add(new T.PlaneGeometry(1.704,.9585),.579,height,center,tv,pi/2);
  const diode=new T.MeshBasicMaterial();
  box(.58,.703,center-.77,.003,.004,.01,diode);
  effects.push(()=>{
    const on=appliances[0].on;
    tv.map=on?picture:standby;
    diode.color.set(on?0x676767:0xee563c);
  });
}

// 斜晖胡桃. One continuous sheet of veneer across the six fronts.
function consoleWalnut(){
  const w=1536,h=128,pixels=new Uint8Array(w*h*4);
  const noise=n=>{const v=Math.sin(n*31.73)*43758.5453;return v-Math.floor(v)-.5};
  const grain=t=>{
    const i=Math.floor(t),f=t-i;
    return noise(i)+(noise(i+1)-noise(i))*f*f*(3-2*f);
  };
  for(let i=0;i<w;i++){
    const x=i/w,drift=.022*Math.sin(x*13)+.01*grain(16*x);
    for(let j=0;j<h;j++){
      const y=j/h, line=y+drift+.028*Math.sin(10*x+4*y)+.011*grain(8*x+5*y);
      const shade=13*grain(line*8)+18*grain(line*35+x*.8)+13*grain(line*109)+7*noise(i+j*w);
      const n=4*(i+j*w);
      pixels[n]=120+shade;pixels[n+1]=87+shade*.86;pixels[n+2]=68+shade*.72;pixels[n+3]=255;
    }
  }
  const map=new T.DataTexture(pixels,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return new T.MeshLambertMaterial({name:'斜晖胡桃',map});
}

function consoleUnit({box,cyl,ao,effects}){
  const length=2.87,wood=consoleWalnut();
  function board(x,y,z,depth,h,width,r){
    const mesh=box(x,y,z,depth,h,width,wood,r);
    mesh.castShadow=mesh.receiveShadow=true;
    const {position,uv,normal}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const side=Math.abs(normal.getZ(i))>.5;
      const along=side?position.getX(i):center-z-position.getZ(i);
      uv.setXY(i,.5+along/(length+.01),.5+(y+position.getY(i)-.20)/.215);
    }
  }
  ao(.592,center,.32,length-.026,.37,.24);
  board(.576,.196,center,.34,.202,length,.006);
  for(let i=0;i<6;i++){
    const pitch=length/6;
    board(.758,.192,center+(i-2.5)*pitch,.026,.19,pitch-.005,.003);
  }
  board(.589,.298,center,.38,.014,length+.006,.003);
  box(.589,.311,center,.377,.014,length+.003,0xeee8dd,.003);
  box(.683,ledge+.025,center,.089,.05,.806,charcoal,.018);
  box(.728,ledge+.025,center,.004,.032,.774,0x17161a,.002);
  const speaker=appliances[1],ring=new T.MeshBasicMaterial();
  cyl(speaker.x,ledge+.077,speaker.z,.055,.154,charcoal);
  cyl(speaker.x,ledge+.155,speaker.z,.053,.005,ring);
  cyl(speaker.x,ledge+.158,speaker.z,.047,.004,black);
  effects.push(()=>ring.color.set(speaker.on?0x88daff:0x45464b));
}

function ornaments({box,ball,cyl}){
  // A pair of seated hares, with their legs hanging over the top lip.
  function hare(z,k){
    const y=height+slabHeight/2+.003;
    const oval=(dx,dy,dz,u,v,w,tilt=0)=>ball(.573+dx*k,y+dy*k,z+dz*k,u*k,v*k,w*k,black,tilt);
    oval(0,.034,0,.039,.041,.032);
    oval(.006,.081,0,.027,.027,.026);
    for(const s of [-1,1]){
      oval(.005,.122,s*.018,.009,.032,.008,s*.225);
      oval(.031,.016,s*.017,.027,.01,.008);
      oval(.053,-.018,s*.017,.006,.038,.006);
      oval(.06,-.054,s*.017,.013,.007,.008);
    }
  }
  hare(1.115,1.08);hare(.99,.83);

  // Layered monochrome prints.
  for(const [x,z,w,h,light] of [[.638,3.375,.185,.274,true],[.685,3.24,.164,.19,false]]){
    box(x,ledge+h/2,z,.016,h,w,black,.003);
    box(x+.009,ledge+h/2,z,.004,h-.013,w-.013,light?porcelain:charcoal);
    if(light){
      for(let i=0;i<7;i++)box(x+.012,ledge+h-.031,z+(i-3)*.018,.003,.024,.013,black);
      ball(x+.012,ledge+.126,z,.003,.068,.046,0xbab2a4,-.35);
      box(x+.014,ledge+.116,z,.002,.002,.108,black,0,0,0,.8);
    }else for(const u of [-1,0,1])for(const v of [-1,0,1])
      ball(x+.012,ledge+h/2+.05*u,z+.045*v,.002,.022,.019,porcelain);
  }
  // A miniature telescope sits on the black sill.
  const silver=0xbab7b2;
  for(const s of [-1,1])box(.552,.754,1.248+s*.035,.007,.166,.007,silver,.002,0,0,-s*.44);
  cyl(.552,.833,1.248,.006,.029,silver);
  cyl(.552,.842,1.248,.01,.155,silver,.006,pi/2+.29);

  // White ceramic figures with glossy balloons beside the speaker.
  for(const [z,k,color] of [[1.047,.82,0x164376],[.895,1,0x9c1d2e]]){
    const x=.685;
    const oval=(y,dz,a,b,c,t=0)=>ball(x,ledge+y*k,z+dz*k,a*k,b*k,c*k,porcelain,t);
    oval(.092,0,.042,.062,.049);
    oval(.158,0,.045,.047,.047);
    for(const s of [-1,1]){
      oval(.024,s*.026,.026,.029,.021);
      oval(.12,s*.053,.017,.041,.016,s*.47);
      oval(.189,s*.035,.015,.017,.015);
    }
    ball(x+.043*k,ledge+.158*k,z,.008,.008,.01,0x932931);
    cyl(x,ledge+.26*k,z+.067*k,.002,.267*k,black);
    const glaze=new T.MeshPhongMaterial({color,specular:0xffffff,shininess:65});
    ball(x,ledge+.433*k,z+.067*k,.053*k,.059*k,.053*k,glaze);
    ball(x+.035*k,ledge+.463*k,z+.086*k,.006,.008,.008,porcelain);
  }
}

export function buildTVWall(tools,picture){
  const {box}=tools;
  // Wall and lower trim stop at the passage and the bay return.
  box(.393,1.03,center,.022,2.058,3.0,0xd4c9bb);
  box(.432,2.029,center,.098,.058,2.998,porcelain,.004);
  indirectLight(tools);
  surround(tools);
  screen(tools,picture);
  consoleUnit(tools);
  ornaments(tools);
}
