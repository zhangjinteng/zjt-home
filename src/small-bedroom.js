import * as T from 'three';
import {lights,appliances,state} from './data.js';
import {brightness} from './lighting.js';
import {walls} from './plan.js';

const ivory=0xf8f3e9, cream=0xeee2d3, oak=0xbc8556, honey=0xd4a477;
const seam=0x907b64, ink=0x39322f, taupe=0xb49274, pi=Math.PI;
const left=-2.59, right=-.33, mid=(left+right)/2, span=right-left, top=.745;

export function furnishSmallBedroom(tools){
  const {part,box,ball,cyl,ao,lampMat,effects,canvas,tex}=tools;
  part('room3');
  // The window is on the left here. The opposite run stops short of the door swing.
  ao(-.07,-2.47,.54,2.05,.4);
  box(-.067,.04,-2.46,.49,.08,2.03,seam);
  box(-.056,1.058,-2.17,.498,1.974,1.49,0xd4c6b5);
  box(.015,1.058,-3.205,.356,1.974,.58,0xd4c6b5);
  box(-.069,1.06,-1.433,.522,1.98,.023,ivory);
  for(let i=0;i<3;i++){
    const z=-1.683-i*.49;
    box(-.317,1.06,z,.025,1.966,.483,ivory,.003);
    if(i!==1)box(-.332,.875,z+(i===0?-.221:.221),.009,.91,.015,ink,.004);
  }
  for(const [y,h] of [[.397,.65],[1.718,.65]])
    box(-.317,y,-3.205,.025,h,.572,ivory,.003);
  box(-.169,1.06,-3.204,.012,.667,.574,honey);
  for(const y of [.735,1.074,1.386])box(-.255,y,-3.2,.16,.022,.58,oak);
  // An oak surface continues across the linen cupboard and the open knee space.
  box(mid,top-.017,-3.242,span,.034,.506,oak,.006);
  box(-1.96,.356,-3.258,1.25,.702,.46,seam);
  for(let i=0;i<3;i++)box(-2.375+i*.416,.385,-3.021,.41,.644,.022,ivory,.003);
  box(-.841,.661,-3.243,.978,.096,.478,ivory,.006);
  box(-.84,.698,-3,.3,.009,.007,taupe);
  box(-.345,.358,-3.24,.03,.716,.493,ivory);
  box(mid,.975,-3.481,span,.46,.024,cream);

  // Five flush fronts and a twin niche with a continuous open shelf below.
  box(mid,1.307,-3.477,span,.224,.023,honey);
  for(const x of [left+.01,right-.01])box(x,1.625,-3.338,.02,.84,.308,ivory);
  for(const y of [1.205,1.414,2.036])box(mid,y,-3.333,span,.022,.32,ivory,.003);
  for(const [a,b,count] of [[left,-1.44,3],[-1.105,right,2]]){
    box((a+b)/2,1.725,-3.353,b-a,.605,.28,0xb4a691);
    for(let i=0;i<count;i++){
      const w=(b-a)/count;
      box(a+w*(i+.5),1.725,-3.195,w-.006,.609,.035,ivory,.003);
    }
  }
  const niche=-1.2725;
  box(niche,1.725,-3.473,.335,.605,.03,honey);
  for(const x of [-1.435,-1.11])box(x,1.725,-3.336,.014,.61,.31,ivory);
  box(niche,1.725,-3.329,.319,.018,.31,ivory);

  // Diffused LED wash on the backs of the open sections, driven by the same dimmer.
  const strip=lampMat(12),gradient=canvas(4,128);
  const fade=gradient.createLinearGradient(0,0,0,128);
  fade.addColorStop(0,'#fff6bf');fade.addColorStop(.28,'#ffcf76cc');fade.addColorStop(1,'#ffb34700');
  gradient.fillStyle=fade;gradient.fillRect(0,0,4,128);
  const wash=new T.MeshBasicMaterial({map:tex(gradient),transparent:true,depthWrite:false});
  effects.push(()=>{wash.opacity=brightness(lights[12])*.011});
  for(const [x,y,w,h,z] of [[mid,1.397,2.218,.18,-3.46],[mid,1.188,2.218,.438,-3.463],
    [niche,1.709,.302,.282,-3.454],[niche,2.018,.302,.282,-3.454]]){
    box(x,y,-3.21,w,.012,.021,strip);
    box(x,y-h/2,z,w,h,.002,wash);
  }

  // Small fabric animals on the ledge and the window end of the desk.
  function plush(x,y,z,s,c,kind='bear'){
    const rabbit=kind==='rabbit',dark=kind==='panda'?ink:c;
    const oval=(u,v,d,w,h,b,color)=>ball(x+u*s,y+v*s,z+d*s,w*s,h*s,b*s,color);
    oval(0,.35,0,.31,.35,.26,c);
    for(const k of [-1,1]){
      oval(k*.284,rabbit?1.14:.945,0,rabbit?.105:.139,rabbit?.315:.137,.09,dark);
      if(rabbit)oval(k*.284,1.14,.07,.053,.239,.03,0xe7ac9d);
      oval(k*.295,.382,.09,.117,.197,.12,dark);
      oval(k*.204,.128,.18,.151,.127,.17,dark);
    }
    oval(0,.739,0,.393,.349,.315,c);
    oval(0,.64,.29,.165,.117,.047,ivory);
    for(const k of [-1,1]){
      if(kind==='panda')oval(k*.151,.765,.287,.101,.116,.038,ink);
      oval(k*.143,.77,.306,.028,.038,.022,kind==='panda'?ivory:ink);
    }
    oval(0,.672,.34,.046,.03,.02,ink);
    oval(0,.455,.193,.264,.046,.081,0xbc6852);
  }
  plush(-2.38,top,-3.263,.26,0xe9a9a1,'rabbit');
  plush(-2.12,top,-3.264,.218,ivory,'rabbit');
  plush(niche,1.735,-3.3,.218,ivory);
  for(const [x,size,color,kind] of [[-2.402,.15,ivory,'panda'],[-2.211,.152,0xce9463],
    [-1.998,.122,ivory,'rabbit'],[-1.54,.148,cream],[-1.373,.138,ivory,'panda'],
    [-.783,.12,0xf0bdb0,'rabbit'],[-.606,.153,0xbb7748]])
    plush(x,1.216,-3.288,size,color,kind);
  const red=0xc33724;
  for(const [x,h] of [[-1.859,.154],[-1.793,.088],[-1.735,.105]])box(x,1.216+h/2,-3.253,.025,h,.038,red,.009);
  box(-1.825,1.304,-3.253,.083,.033,.037,red,.014);
  ball(-1.735,1.348,-3.253,.017,.017,.018,red);
  const books=[0xc16f4c,ivory,0x849381,0xf0c487,0xe7d4bd,0x687479,ivory];
  function stack(x,y,z,n){
    for(let i=0;i<n;i++){
      const h=.148+(i*7%5)*.014;
      box(x+i*.037,y+h/2,z,.035,h,.126,books[i%books.length],.002);
      box(x+i*.037,y+h*.8,z+.064,.027,.007,.003,honey);
    }
  }
  for(let i=0;i<6;i++){
    const z=-3.174+i*.038,h=.19+.024*(i%3);
    box(-.251,1.085+h/2,z,.152,h,.036,books[i],.002);
    box(-.328,1.128,z,.003,.016,.03,ivory);
  }
  stack(-1.397,1.425,-3.307,7);
  stack(-1.189,top,-3.392,5);
  for(let i=0;i<3;i++)box(-1.081,1.233+i*.035,-3.298,.253,.034,.13,books[i],.003,.06*i);
  desk(tools);
  bedding(tools);
  overhead(tools);
  // A shallow folded blind follows the side wall when the view cuts it away.
  part('wall'+walls.findIndex(w=>w[5]===3&&w[6]?.[2]==='window'));
  for(let i=0;i<5;i++)box(-2.573,1.979-i*.071,-1.975,.055,.088,1.626,i%2?cream:ivory,.024);
}

function desk({box,cyl,ball,movable,effects,lampMat}){
  // Print, books and small amber mushroom lamp.
  box(-1.789,.915,-3.403,.292,.34,.02,taupe,.005,0,0,-.13);
  box(-1.789,.915,-3.391,.265,.316,.008,ivory,0,0,0,-.13);
  ball(-1.79,.94,-3.384,.076,.077,.017,0xd98956);
  for(let i=0;i<3;i++)box(-1.79,.835-i*.015,-3.373,.156-i*.02,.005,.004,ink);
  for(let i=0;i<3;i++)box(-1.494,top+.014+i*.028,-3.284,.193,.028,.146,[cream,oak,ivory][i],.004,.05*i);
  ball(-1.494,.887,-3.28,.061,.061,.061,0xe6a33f);
  const lamp=lights[13],fan=appliances[5];
  cyl(lamp.x,top+.009,lamp.z,.066,.018,oak);
  cyl(lamp.x,.817,lamp.z,.018,.122,honey);
  ball(lamp.x,lamp.y,lamp.z,.077,.041,.077,lampMat(13));
  ball(lamp.x,.908,lamp.z,.078,.044,.078,0xd38238);
  cyl(fan.x,.754,fan.z,.073,.018,cream);
  cyl(fan.x,.826,fan.z,.012,.15,seam);
  cyl(fan.x,fan.y,fan.z,.087,.055,taupe,.087,pi/2);
  for(let i=0;i<9;i++)box(fan.x,fan.y,fan.z+.031,.169,.005,.006,ivory,0,0,i*pi/9);
  cyl(fan.x,fan.y,fan.z+.039,.023,.014,ivory,.023,pi/2);
  const graphite=0x373838;
  box(-.858,.749,-3.151,.686,.008,.291,graphite,.004);
  box(-.894,.761,-3.163,.359,.016,.231,0x999490,.007);
  box(-.894,.769,-3.189,.325,.003,.124,ink);
  box(-.894,.769,-3.089,.116,.003,.063,seam);
  box(-.894,.887,-3.3,.361,.239,.014,ink,.007,0,0,-.21);
  box(-.894,.887,-3.291,.34,.215,.006,0x293039,0,0,0,-.21);
  ball(-.596,.771,-3.123,.033,.022,.057,cream);
  const x=-.796,z=-2.657;
  const seat=movable(x,0,z,()=>{
    const chrome=0x999995;
    cyl(x,.256,z,.039,.342,chrome);
    for(let i=0;i<5;i++){
      const a=i*2*pi/5,dx=Math.sin(a),dz=Math.cos(a);
      box(x+dx*.137,.097,z+dz*.137,.038,.036,.279,chrome,.012,a);
      ball(x+dx*.26,.043,z+dz*.26,.039,.043,.039,ink);
    }
    box(x,.454,z,.493,.116,.461,cream,.055);
    box(x,.502,z,.48,.055,.455,ivory,.027);
    box(x,.725,z+.216,.105,.605,.045,chrome,.017);
    for(const y of [.69,.956]){
      box(x,y,z+.21,.473,.261,.117,cream,.056,0,0,.095);
      for(const k of [-1,1]){
        ball(x+k*.105,y,z+.151,.012,.012,.007,taupe);
        ball(x+k*.105,y,z+.269,.014,.014,.007,0xc7b59f);
      }
    }
    for(const k of [-1,1]){
      box(x+k*.247,.536,z+.022,.024,.251,.035,chrome,.01);
      box(x+k*.247,.665,z,.059,.055,.311,cream,.021);
    }
  });
  effects.push(()=>{seat.visible=state.studyChair});
}

function bedding({box,ball,cyl,ao,canvas,tex,effects}){
  const x=-1.93;
  ao(x,-1.987,1.225,1.99,.44);
  for(const dx of [-.528,.528])for(const z of [-1.103,-2.854])cyl(x+dx,.082,z,.036,.164,oak,.031);
  box(x,.199,-1.988,1.22,.157,1.99,honey,.03);
  box(x,.335,-1.988,1.214,.176,1.981,ivory,.061);

  // A double-line woven check wraps over the duvet and pillows.
  function checked(cols,rows){
    const cloth=canvas(cols*64,rows*64);
    cloth.fillStyle='#f9efdb';cloth.fillRect(0,0,cols*64,rows*64);
    for(let pass=0;pass<2;pass++){
      for(let i=0;i<=(pass?rows:cols);i++){
        for(const [offset,width,color] of [[-4,6,'#caaa813d'],[0,1.8,'#a88461c9'],[5,1,'#bc976baa']]){
          cloth.fillStyle=color;cloth.fillRect(i*64+offset,0,width,Math.max(cols,rows)*64);
        }
      }
      cloth.transform(0,1,1,0,0,0);
    }
    const m=new T.MeshLambertMaterial({map:tex(cloth),emissive:0xffdfab});
    effects.push(()=>{m.emissiveIntensity=.0015*brightness(lights[11])+.0005*brightness(lights[12])});
    return m;
  }
  const quilt=checked(9,11),pillow=checked(5,4);
  const duvet=box(x,.456,-1.69,1.272,.177,1.493,quilt,.088);
  duvet.castShadow=duvet.receiveShadow=true;
  box(x,.538,-2.295,1.26,.082,.268,cream,.04,0,0,-.07);
  box(x,.566,-2.18,1.195,.016,.018,ivory,.007);
  box(x-.219,.616,-2.796,.657,.46,.228,pillow,.108,.065,.06,-.37).castShadow=true;
  box(x+.287,.571,-2.759,.52,.366,.251,ivory,.112,-.18,-.055,-.43);
  box(x+.126,.524,-2.563,.622,.203,.261,pillow,.098,-.092).castShadow=true;
  cyl(x-.26,.528,-2.454,.091,.425,0xe3c597,.091,0,pi/2);
  for(const dir of [-1,1]){
    cyl(x-.26+dir*.18,.528,-2.454,.093,.013,ivory,.093,0,pi/2);
    ball(x-.26+dir*.216,.528,-2.454,.029,.089,.089,cream);
  }
}

function overhead({part,ball,cyl,lampMat,shine}){
  part('pendant3');
  const lamp=lights[11],{x,y,z}=lamp;
  cyl(x,2.01,z,.079,.092,ivory);
  cyl(x,1.951,z,.014,.081,honey);
  ball(x,y,z,.188,.063,.188,lampMat(11));
  for(let i=0;i<10;i++){
    const angle=i*pi/5;
    ball(x+.164*Math.cos(angle),y+.019,z+.164*Math.sin(angle),.083,.071,.083,ivory);
  }
  cyl(x+.154,y-.115,z,.003,.206,honey);
  ball(x+.154,y-.231,z,.04,.04,.04,0xde9843);
  shine(x,y-.065,z,.56,0xffdc98,()=>brightness(lamp)/165);
}
