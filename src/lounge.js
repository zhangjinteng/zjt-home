import {buildTVWall} from './tv-wall.js';
import * as T from 'three';
import { appliances, lights } from './data.js';
import { sideboardBounds } from './sideboard.js';
import { diningPrints, hangDiningPrints } from './dining-art.js';
import { dining } from './plan.js';

// Keep the open circulation area at x < 1.50 clear beside the dining table.
// Coordinates below follow the 3.90 x 6.20 m open living / dining room.
export const loungeFurniture = [
  [0, .55, 1.19, 2.20, .16, 1.30, 2.68], // TV
  [0, appliances[2].x, .99, appliances[2].z, .42, .51, .46,'aquarium'], // aquarium
  [0, 3.53, .68, 2.12, 1.02, .73, 2.80, 'sofa'],
  [0, 2.19, .45, 2.22, .85, .23, 1.30],
  [4, dining.tableX, .82, dining.z, .82, .23, 1.485, 'diningSet'],
  ...diningPrints,
  sideboardBounds
];

export function sunsetTexture(canvas,tex) {
  const sky=canvas(600,340),g=sky.createLinearGradient(0,0,0,340);
  g.addColorStop(0,'#506ed1');g.addColorStop(.6,'#f1a29d');g.addColorStop(1,'#312967');
  sky.fillStyle=g;sky.fillRect(0,0,600,340);
  sky.fillStyle='#fff3bf';sky.beginPath();sky.arc(400,170,45,0,Math.PI*2);sky.fill();
  for(let j=0;j<4;j++){
    sky.fillStyle=['#7270ac','#55598a','#303461','#14203e'][j];sky.beginPath();sky.moveTo(0,340);
    for(let i=0;i<=600;i+=20)sky.lineTo(i,195+34*j+29*Math.sin(i*.017+j*4)+13*Math.cos(i*.037+j*2));
    sky.lineTo(600,340);sky.fill();
  }
  return tex(sky);
}

export function furnishLounge(tools) {
  const {part,ao,box,ball,cyl,plant,cabinet,pendant,chair,shine,tex,canvas,panel}=tools;
  const white=0xfffbf5,ivory=0xf2e8d9,linen=0xe3d4c2,oak=0xb8794d,walnut=0x72462e;
  const charcoal=0x252737,sage=0x61837f,amber=0xca794e,pi=Math.PI;

  part('room0');
  buildTVWall(tools,sunsetTexture(canvas,tex));

  // The 44.1 cm lid stops just short of the inner wall at x = 4.10.
  part('aquarium');
  const tank=appliances[2], ax=tank.x, az=tank.z;
  cabinet(ax,az,.409,.69,.47,walnut,1,true);
  const water=new T.MeshPhongMaterial({color:0x79cad5,transparent:true,opacity:.36,depthWrite:false,shininess:75});
  box(ax,.99,az,.416,.499,.465,water);
  box(ax+.194,.99,az,.035,.479,.46,0x356b76);
  box(ax,.754,az,.411,.061,.46,0xd8b588);
  box(ax,1.249,az,.441,.042,.491,charcoal,.012);
  for(let i=0;i<6;i++)ball(ax+.106,.85,az-.186+.073*i,.034,.09+.05*(i%3),.029,0x598e6c,.22*Math.cos(i));
  for(const [offset,y] of [[-.084,1.06],[.105,.94]]){
    ball(ax-.073,y,az+offset,.021,.033,.059,0xffaf45);
    ball(ax-.073,y,az+offset-.064,.012,.041,.016,0xff8b43);
  }
  shine(ax-.216,1.08,az,.54,0x91ffff,()=>tank.on?.22:0);
  part('room0');

  // Looped rug with a border and two nested tables.
  ao(2.275,2.195,2.035,2.413,.17);
  box(2.275,.013,2.195,2.035,.026,2.413,0xbda88d,.012);
  box(2.275,.029,2.195,1.98,.014,2.36,0xe9ddc9);
  for(const s of [-1,1]){
    box(2.275,.038,2.195+s*1.069,1.78,.003,.017,0xb8a290);
    box(2.275+s*.89,.038,2.195,.017,.003,2.154,0xb8a290);
  }
  cyl(2.23,.242,2.01,.266,.412,walnut,.257);
  for(let i=0;i<24;i++)cyl(2.23+.261*Math.sin(i*pi/12),.242,2.01+.261*Math.cos(i*pi/12),.014,.387,oak);
  cyl(2.23,.467,2.01,.417,.055,white);
  cyl(2.097,.187,2.586,.169,.3,walnut);
  cyl(2.097,.342,2.586,.293,.048,oak);
  box(2.06,.383,2.56,.21,.035,.283,sage,.008,.21);
  box(2.08,.415,2.569,.207,.027,.26,ivory,.007,.10);
  cyl(2.264,.509,2.036,.166,.028,oak);
  for(const z of [1.974,2.094]){
    cyl(2.252,.56,z,.046,.074,ivory,.034);
    cyl(2.252,.598,z,.038,.004,walnut);
  }
  pendant(2.19,2.19,1.86,0,.167);

  part('sofa');
  ao(3.54,2.12,1.057,2.81,.42);
  box(3.56,.116,2.12,.83,.226,2.57,walnut,.05);
  box(3.56,.289,2.12,.987,.289,2.815,0xb29e8b,.104);
  box(3.917,.633,2.12,.255,.768,2.773,linen,.101);
  for(const i of [-1,0,1]){
    box(3.435,.469,2.12+i*.833,.841,.208,.824,ivory,.084);
    box(3.747,.788,2.12+i*.833,.24,.624,.819,linen,.09,0,0,-.133);
    if(i)box(3.485,.768,2.12+i*.975,.208,.448,.489,i===1?sage:amber,.093,.17*i,0,-.213,.18*i);
  }
  for(const side of [-1,1])box(3.522,.539,2.12+side*1.326,.989,.49,.17,linen,.083);

  hangDiningPrints({part,box,canvas,panel});
  part('room4');
  cyl(1.84,.35,-2.05,.193,.70,white);
  cyl(1.84,.71,-2.05,.165,.021,charcoal);
  cyl(1.84,.721,-2.05,.114,.008,sage);

  part('diningSet');
  const {tableX:tx,z:tz}=dining;
  ao(tx,tz,.818,1.466,.4);
  box(tx,.754,tz,.82,.086,1.485,oak,.042);
  box(tx,.798,tz,.816,.005,.31,0xd6c4a9);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    cyl(tx+sx*.31,.36,tz+sz*.606,.046,.72,walnut,.032);
    const x=tx+sx*.218,z=tz+sz*.392;
    chair(tx+sx*.61,z,sx*pi/2,sz===1?0xb59578:0xd6bc9c);
    cyl(x,.812,z,.137,.027,ivory,.097);
    cyl(x,.828,z,.098,.012,white);
    cyl(x,.842,z+sz*.197,.041,.091,0xc6d2cf,.032);
    for(const n of [0,1])box(x,.809,z-sz*(.154+.016*n),.201,.008,.008,walnut);
  }
  plant(tx,.804,tz,.448);
  pendant(tx,tz,lights[14].y,14,.143);
}
