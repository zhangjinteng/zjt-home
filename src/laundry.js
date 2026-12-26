import * as T from 'three';
import {laundry} from './plan.js';

const {x,z,width,bayWidth,depth,height}=laundry;
const left=x-width/2,right=x+width/2,back=z-depth/2,front=z+depth/2;
const cabinetWidth=width-bayWidth,divider=right-bayWidth;
const sinkX=left+cabinetWidth/2,sinkZ=z+.046,underside=height-.045;
const white=0xfffcf6,linen=0xeee9df,steel=0x9aa5ab,chrome=0xdce2e3,shadow=0x676568;
const pi=Math.PI;

// A single slab with a real opening. The same rounded rim also starts the
// sloping bowl, so the basin stays hollow when viewed from the side or above.
function worktop({add,cyl}){
  function outline(w,d,r){
    const points=[];
    for(let i=0;i<4;i++)for(let j=0;j<=8;j++){
      const a=(i+j/8)*pi/2;
      points.push(new T.Vector2((i===0||i===3?w-r:r-w)+r*Math.cos(a),
        (i<2?d-r:r-d)+r*Math.sin(a)));
    }
    return points;
  }
  const rim=outline(.267,.196,.043);
  const slab=new T.Shape(outline(width/2-.003,depth/2-.003,.009));
  slab.holes.push(new T.Path(rim.map(p=>new T.Vector2(sinkX-x+p.x,z-sinkZ-p.y))));
  const top=new T.ExtrudeGeometry(slab,{depth:height-underside-.006,bevelSize:.003,
    bevelThickness:.003,bevelSegments:2});
  add(top.rotateX(-pi/2),x,underside+.003,z,white);

  const positions=[],colors=[],indices=[],n=rim.length;
  function section(points,y,color){
    const start=positions.length/3;
    const tint=new T.Color(color);
    for(const p of points){
      positions.push(p.x,y,p.y);
      colors.push(tint.r,tint.g,tint.b);
    }
    if(start)for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n;
      indices.push(a-n,a,b,b,b-n,a-n);
    }
  }
  section(rim,-.002,0xfffcf6);
  section(outline(.262,.191,.040),-.013,0xf4f2ec);
  section(outline(.241,.170,.046),-.163,0xbec6c6);
  section(outline(.217,.146,.056),-.191,0xa7b2b1);
  section(outline(.034,.034,.033),-.202,0xdee1dd);
  const bowl=new T.BufferGeometry();
  bowl.setIndex(indices);
  bowl.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  bowl.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  bowl.computeVertexNormals();
  const ceramic=new T.MeshPhongMaterial({vertexColors:true,shininess:48,specular:0x403d38});
  const basin=add(bowl,sinkX,height,sinkZ,ceramic);
  basin.receiveShadow=true;
  cyl(sinkX,height-.201,sinkZ,.039,.004,steel);
  cyl(sinkX,height-.198,sinkZ,.028,.003,0x52595d);
  cyl(sinkX,height-.195,sinkZ,.021,.005,chrome);
}

function fittings({add,box,cyl}){
  box(x,height+.029,back+.015,width-.02,.058,.026,white,.004);

  // A high loop with the nozzle directed into the bowl.
  const tapZ=back+.111;
  cyl(sinkX,height+.009,tapZ,.034,.018,steel);
  cyl(sinkX,height+.080,tapZ,.024,.132,chrome);
  cyl(sinkX,height+.104,tapZ,.019,.081,steel,.019,0,pi/2);
  box(sinkX-.043,height+.137,tapZ,.012,.078,.016,chrome,.004);
  const loop=new T.CubicBezierCurve3(...[[0,.14,0],[0,.47,0],[-.025,.47,.214],[-.025,.246,.214]].map(p=>new T.Vector3(...p)));
  add(new T.TubeGeometry(loop,32,.013,12,false),sinkX,height,tapZ,steel);
  cyl(sinkX-.025,height+.22,tapZ+.214,.019,.065,chrome,.021);
  cyl(sinkX-.025,height+.186,tapZ+.214,.016,.005,shadow);
}

// Tint the porthole with a soft drum rim and a reflection of the balcony panes.
function doorGlass({canvas,tex}){
  const c=canvas(256,256);
  const shade=c.createRadialGradient(118,116,12,128,128,132);
  for(const [t,color] of [[0,'#192128'],[.69,'#29343d'],[.81,'#394752'],[.88,'#1a242d'],[1,'#0c1118']])shade.addColorStop(t,color);
  c.fillStyle=shade;c.fillRect(0,0,256,256);
  c.fillStyle='#afc3cf42';
  for(let i=0;i<55;i++){
    const a=2*pi*i/55;
    c.beginPath();c.arc(128+102*Math.cos(a),128+102*Math.sin(a),1.1,0,2*pi);c.fill();
  }
  c.save();c.rotate(-.44);
  const light=c.createLinearGradient(0,15,0,290);
  light.addColorStop(0,'#dfebf16b');light.addColorStop(1,'#cad6e500');
  c.fillStyle=light;
  c.fillRect(98,0,62,318);c.fillRect(166,0,12,318);c.restore();
  return new T.MeshPhongMaterial({map:tex(c),specular:0x484b58,shininess:65});
}

function frontLoader(tools,washer){
  const {box,add,cyl,canvas,tex,effects}=tools;
  const {x:cx,z:face}=washer,aluminium=0xb5b8bb,trim=0x828990;
  box(cx,.015,face-.29,.564,.03,.535,shadow,.008);
  box(cx,.44,face-.29,.60,.84,.58,aluminium,.012);
  box(cx,.719,face+.001,.58,.004,.002,trim);
  // Detergent drawer, rotary selector, LED screen and two keys.
  box(cx-.181,.79,face+.002,.214,.122,.009,trim,.006);
  box(cx-.181,.79,face+.007,.209,.117,.008,0xc4c7c9,.005);
  box(cx-.183,.763,face+.012,.17,.026,.008,shadow,.004);
  box(cx-.183,.758,face+.017,.164,.019,.011,chrome,.004);
  cyl(cx,.793,face+.005,.039,.011,trim,.039,pi/2);
  cyl(cx,.793,face+.020,.034,.023,chrome,.034,pi/2);
  box(cx,.817,face+.032,.003,.014,.002,shadow);
  box(cx+.154,.792,face+.003,.151,.089,.011,0x222934,.008);
  const lcd=canvas(256,128);
  lcd.fillStyle='#101d23';lcd.fillRect(0,0,256,128);
  lcd.fillStyle='#adefff';lcd.font='bold 60px monospace';lcd.fillText('1:26',90,66);
  lcd.font='bold 28px sans-serif';lcd.fillText('40°',12,43);lcd.fillText('800',12,78);
  for(let i=0;i<5;i++)lcd.fillRect(14+i*48,99,35,5);
  const display=new T.MeshBasicMaterial({map:tex(lcd)});
  add(new T.PlaneGeometry(.142,.073),cx+.154,.792,face+.009,display);
  effects.push(()=>display.color.setScalar(washer.on?1:.065));
  for(const y of [.764,.819]){
    box(cx+.26,y,face+.003,.029,.037,.009,trim,.005);
    box(cx+.26,y,face+.008,.023,.031,.007,chrome,.005);
  }
  box(cx+.179,.098,face+.001,.151,.115,.004,trim,.006);
  box(cx+.179,.098,face+.004,.145,.109,.005,aluminium,.006);
  box(cx+.179,.147,face+.007,.029,.004,.002,shadow);

  const center=.432;
  const ring=(r,t,d,col)=>add(new T.TorusGeometry(r,t,10,72),cx,center,face+d,col);
  add(new T.CylinderGeometry(.258,.258,.029,72),cx,center,face+.013,trim,0,pi/2);
  ring(.249,.012,.022,chrome);
  ring(.233,.015,.028,0x515964);
  ring(.219,.005,.037,0xa6afb7);
  add(new T.CircleGeometry(.219,72),cx,center,face+.038,doorGlass(tools));
  add(new T.TorusGeometry(.252,.015,10,24,.56).rotateZ(-.19),cx,center,face+.036,chrome);
}

export function buildLaundry(tools,washer){
  const {ao,box}=tools;
  ao(x,z,width,depth,.36,.17);
  // Recess the plinth and leave a finger pull between the apron and doors.
  box(sinkX,.025,z,cabinetWidth-.058,.05,depth-.11,shadow);
  // Stop the cabinet below the drain. Only its sides and apron reach the slab.
  box(sinkX,.37,z-.018,cabinetWidth-.024,.65,depth-.055,0xb9b2a7);
  box(left+.021,underside/2,z,.02,underside,depth-.036,linen,.003);
  box(sinkX,.76,front-.033,cabinetWidth-.024,.228,.024,linen,.004);
  box(sinkX,.634,front-.045,cabinetWidth-.06,.022,.006,0x938c82);
  const doorPitch=(cabinetWidth-.024)/2;
  for(const side of [-1,1]){
    box(sinkX+side*doorPitch/2,.331,front-.033,doorPitch-.006,.583,.024,linen,.004);
  }
  // The right bay is open at floor level, between the divider and end panel.
  for(const side of [divider,right-.021])box(side,underside/2,z,.02,underside,depth-.036,linen,.003);
  box(divider+bayWidth/2,.437,back+.015,bayWidth-.03,.874,.024,shadow);
  worktop(tools);
  fittings(tools);
  frontLoader(tools,washer);
}
