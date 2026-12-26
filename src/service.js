import {MeshBasicMaterial} from 'three';
import {appliances} from './data.js';
import {bathFurniture} from './bathroom.js';
import {utility,walls} from './plan.js';

// Between the fridge and the entry wall. Depth includes doors and worktop.
const base={x:-.80,back:-3.70,width:2,depth:.50};
// The tall unit ends at the counter edge. The cabinet doors share the fridge face.
const tower={width:.80,depth:.62,top:2.035,side:.034};
const fridgeX=base.x-(base.width+tower.width)/2, faceZ=base.back-tower.depth;
// Project from the inside face of the wall opposite the WC, into the shower tray.
const showerWall=walls.find(w=>w[0]==='x'&&w[5]===7);
const wallZ=showerWall[1]+showerWall[7]/2, showerX=3.71, headZ=wallZ+.366;
const washer=appliances[12],rack=appliances[9];

// Only the surfaces that need to stay legible in the close-up and floor plan.
export const serviceFurniture = [
  [5,-2.03,.91,-5.49,.66,.09,.41],       // 水槽
  [5,-.49,.91,-5.49,.79,.09,.42],        // 双眼灶
  [5,-.49,1.60,-5.53,.83,.12,.48],       // 油烟机
  [5,fridgeX,1.52,base.back-tower.depth/2,tower.width,1.03,tower.depth,'fridge'],
  [5,base.x,.873,base.back-base.depth/2,base.width,.054,base.depth,'fridge'],
  [6,.875,1.01,-5.696,.94,.14,.22],     // 鞋柜
  [6,.875,1.52,-5.765,.61,.61,.09],     // 玄关挂画
  ...bathFurniture,
  [7,2.945,.46,-2.89,.42,.16,.59,'bathWet'],  // 马桶
  [7,showerX,1.83,headZ,.29,.06,.29,'bathWet'], // 花洒
  [8,washer.x,.51,washer.z,.64,.86,.61], // 洗衣机
  [8,rack.x,rack.y,rack.z,.97,.06,.30]   // 晾衣架
];

export function furnishService({part,ao,box,ball,cyl,plant,painting,effects}){
  const ivory=0xfffcf6, stone=0xeae4d9, oak=0xc69369, walnut=0x835938;
  const metal=0x879296, steel=0xc8d0d0, black=0x242932, dark=0x48494a;
  const sage=0x87a69b, blue=0x748ea5, brass=0xc19a6d, halfPi=Math.PI/2;
  function indicator(id,on=0x71f5dc,off=0x41474c){
    const material=new MeshBasicMaterial({color:off});
    effects.push(()=>material.color.set(appliances[id]?.on?on:off));
    return material;
  }
  function tap(x,y,z){
    cyl(x,y+.105,z,.014,.21,metal);
    cyl(x,y+.21,z+.073,.014,.17,metal,.014,halfPi);
    cyl(x,y+.19,z+.145,.017,.061,metal);
    box(x+.04,y+.058,z,.081,.013,.016,metal);
  }

  // Kitchen. The utility opening runs from z -5.15 to -4.35.
  part('kitchenRun');
  ao(-1.20,-5.50,2.76,.60);
  box(-1.20,.431,-5.505,2.76,.844,.556,walnut);
  box(-1.20,.873,-5.49,2.775,.054,.608,stone,.009);
  for(let i=0;i<5;i++){
    const x=-2.304+i*.552;
    box(x,.478,-5.214,.544,.747,.033,0xe1c2a0,.008);
    box(x,.779,-5.189,.17,.014,.018,walnut,.006);
  }
  // Recessed sink with brushed rim, spout and drain.
  box(-2.03,.904,-5.49,.66,.017,.418,steel,.008);
  box(-2.03,.915,-5.49,.59,.012,.35,metal,.006);
  box(-2.03,.922,-5.49,.53,.004,.29,0x9aa8a9);
  cyl(-2.03,.927,-5.49,.036,.006,dark);
  tap(-2.03,.90,-5.742);
  box(-1.288,.917,-5.48,.43,.028,.305,oak,.012,-.10);
  plant(-2.469,.90,-5.605,.47);
  for(let i=0;i<3;i++){
    const x=-1.43+.135*i;
    cyl(x,1,-5.707,.051,.19,[ivory,blue,sage][i]);
    cyl(x,1.104,-5.707,.054,.028,walnut);
  }
  box(-.49,.914,-5.49,.79,.026,.423,black,.012);
  for(const x of [-.70,-.28]){
    cyl(x,.936,-5.51,.138,.022,dark);
    cyl(x,.948,-5.51,.111,.01,metal);
    cyl(x,.956,-5.51,.095,.012,black);
    for(const a of [0,halfPi])box(x,.967,-5.51,.298,.014,.013,black,0,a);
  }
  for(const x of [-.545,-.435])cyl(x,.948,-5.34,.029,.042,steel);
  // Both upper runs use the same height, depth and brass edge pulls.
  function upperCabinet(cx,backZ,pitch,facing){
    const depth=.337;
    box(cx,1.786,backZ+facing*depth/2,pitch-.008,.498,depth,ivory,.009);
    box(cx,1.546,backZ+facing*(depth+.0065),pitch-.025,.012,.017,brass);
  }
  for(let i=0;i<4;i++)upperCabinet(-2.38+i*.414,-5.7985,.414,1);
  box(-.49,1.836,-5.633,.393,.413,.318,metal,.009);
  box(-.49,1.60,-5.53,.837,.125,.49,black,.017);
  box(-.49,1.618,-5.282,.79,.059,.01,dark);
  box(-.49,1.62,-5.275,.088,.017,.007,indicator(7));
  part('fridge');
  const fx=fridgeX, graphite=0x53565c, reveal=0x1c2026;
  const {top,side}=tower, clear=tower.width-2*side, capBottom=1.747;
  ao(fx,base.back-tower.depth/2,tower.width,tower.depth);
  const caseDepth=tower.depth-.022;
  // Full-height end panels, a recessed shadow line and a two-door overhead cupboard.
  for(const sign of [-1,1]){
    box(fx+sign*(tower.width-side)/2,top/2,base.back-caseDepth/2,side,top,caseDepth,ivory,.003);
    box(fx+sign*tower.width/4,(top+capBottom)/2,faceZ+.011,
        tower.width/2-.006,top-capBottom,.022,0xedeae4,.004);
  }
  box(fx,(top+capBottom)/2,base.back-caseDepth/2,clear,top-capBottom,caseDepth,ivory);
  box(fx,(top+capBottom)/2,faceZ+.013,.005,top-capBottom-.004,.016,0x958e84);
  box(fx,1.732,faceZ+.035,clear,.03,.031,reveal,.002);

  // Keep the original body height and footprint, with flush, handle-free fronts.
  box(fx,.87,-4.01,.714,1.699,.584,reveal,.012);
  box(fx,.038,faceZ+.042,.7,.076,.04,reveal,.003);
  for(const sign of [-1,1]){
    box(fx+sign*.18,1.182,faceZ+.015,.352,1.062,.03,graphite,.009);
  }
  for(const y of [.202,.48]){
    box(fx,y,faceZ+.015,.712,.252,.03,graphite,.008);
    box(fx,y+.119,faceZ+.001,.684,.006,.003,0x74777c,.001);
  }
  // Narrow touch panel on the right door, viewed from the kitchen aisle.
  box(fx-.115,1.343,faceZ-.002,.061,.244,.006,0x171a20,.003);
  for(const y of [1.413,1.382,1.30,1.266])
    box(fx-.115,y,faceZ-.0055,.024,.004,.0015,steel);
  box(fx-.115,1.343,faceZ-.0055,.016,.006,.0015,0x84c9ed);

  // Match the opposite worktop and keep the pulls within its front edge.
  const {x,back,width,depth}=base,front=back-depth,step=width/4;
  ao(x,back+(.05-depth)/2,width-.05,depth-.07);
  box(x,.05,back-depth/2+.024,width-.06,.10,depth-.07,walnut);
  box(x,.473,back-depth/2+.022,width-.016,.746,depth-.054,walnut);
  box(x,.873,back-depth/2,width,.054,depth,stone,.009);
  for(let i=0;i<4;i++){
    const doorX=x+(i-1.5)*step;
    box(doorX,.473,front+.036,step-.008,.74,.03,0xe1c2a0,.008);
    box(doorX,.779,front+.012,.17,.014,.018,walnut,.006);
    upperCabinet(doorX,back,step,-1);
  }

  // Entry: face the hall from the short end wall (inner face z = -5.81).
  // Leave the entry jamb and the mat clear of the shallow console.
  part('room6');
  const center=.875;
  ao(center,-5.696,.924,.218);
  box(center,.554,-5.709,.922,.812,.192,walnut,.011);
  box(center,.983,-5.696,.94,.049,.22,oak,.009);
  for(let i=-1;i<=1;i++){
    const x=center+.306*i;
    box(x,.565,-5.602,.301,.766,.023,ivory,.007);
    box(x,.88,-5.583,.112,.019,.015,brass);
  }
  const night=appliances[8];
  box(night.x,night.y,night.z,.168,.047,.014,indicator(8,0xffdf9c,0xbfb2a2),.006);
  painting(center,1.52,-5.784);
  plant(center+.327,1.008,-5.698,.55);
  cyl(center-.31,1.036,-5.696,.085,.055,walnut,.068);
  box(.914,.012,-5.19,.888,.023,.768,0xa98d74,.008);
  box(.914,.027,-5.19,.82,.008,.70,0xd3bca4);
  for(let i=0;i<7;i++)box(.681+i*.077,.033,-5.19,.012,.004,.69,0xc19f7f);

  // WC and exhaust fan stay on the dining-room wall.
  part('bathWet');
  ao(2.945,-2.842,.392,.633);
  box(2.945,.44,-2.619,.38,.81,.225,ivory,.038);
  cyl(2.945,.85,-2.62,.037,.013,metal);
  cyl(2.945,.168,-2.848,.16,.336,ivory,.126);
  ball(2.945,.36,-2.903,.207,.106,.279,ivory);
  ball(2.945,.45,-2.905,.209,.037,.28,0xc5cccc);
  ball(2.945,.474,-2.905,.209,.035,.28,ivory);
  part('bathFan');
  box(2.945,1.81,-2.537,.28,.27,.081,ivory,.013);
  for(let i=0;i<6;i++)box(2.945,1.726+i*.032,-2.58,.225,.011,.009,metal);
  box(3.058,1.706,-2.581,.018,.018,.009,indicator(11));
  part('bathWet');
  box(3.706,.026,-3.395,.781,.049,1.778,0xb8c8c7,.009);
  box(3.71,.054,-2.6,.584,.011,.048,metal);
  const riserZ=wallZ+.083;
  for(const x of [showerX-.09,showerX+.09])cyl(x,.934,wallZ+.036,.017,.072,brass,.017,halfPi);
  box(showerX,.934,riserZ,.308,.038,.048,brass,.014);
  cyl(showerX,1.381,riserZ,.013,.91,brass);
  cyl(showerX,1.69,wallZ+.042,.011,.084,brass,.011,halfPi);
  cyl(showerX,1.844,(riserZ+headZ)/2,.014,headZ-riserZ+.02,brass,.014,halfPi);
  cyl(showerX,1.825,headZ,.143,.039,brass);
  cyl(showerX,1.801,headZ,.131,.01,dark);
  part('bathHeater');
  box(3.68,1.977,-3.42,.436,.034,.325,ivory,.015);
  box(3.68,1.956,-3.42,.36,.01,.244,indicator(10,0xffbf74,0xcdd1d1));

  // Utility balcony. Keep the centre unobstructed for access from the kitchen.
  part('room8');
  const {x:wx,z:wz}=washer;
  ao(wx,wz,.648,.625);
  box(wx,.484,wz,.643,.922,.604,ivory,.031);
  box(wx,.835,wz+.308,.597,.135,.024,stone,.009);
  cyl(wx+.018,.84,wz+.339,.042,.032,metal,.042,halfPi);
  box(wx+.185,.837,wz+.324,.156,.065,.012,black,.005);
  box(wx+.174,.837,wz+.333,.091,.022,.011,indicator(washer.id));
  for(const [dz,r,c] of [[.314,.231,steel],[.338,.211,dark],[.358,.177,0x324454]]){
    cyl(wx,.451,wz+dz,r,.038,c,r,halfPi);
  }
  ball(wx-.054,.514,wz+.383,.083,.021,.006,0x667d8b,0,.453);
  for(let i=0;i<2;i++){
    box(wx-.20+.159*i,.998+i*.021,wz-.10,.126,.231+i*.043,.116,i?blue:ivory,.022);
    cyl(wx-.20+.159*i,1.122+i*.043,wz-.10,.033,.047,i?ivory:blue);
  }
  for(const side of [-1,1]){
    cyl(rack.x,rack.y,rack.z+side*.134,.016,.974,steel,.016,0,halfPi);
    box(rack.x+side*.41,1.818,rack.z,.044,.045,.316,metal);
    cyl(rack.x+side*.41,1.945,rack.z,.011,.232,metal);
  }
  box(rack.x,2.024,rack.z,.922,.067,.125,ivory,.012);
  box(rack.x,1.994,rack.z+.067,.102,.012,.012,indicator(rack.id));
  plant(utility.left+.324,0,-3.944,1.04);
  plant(utility.left+.788,0,-3.928,.724);
}
