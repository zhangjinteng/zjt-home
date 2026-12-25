import {furnishSmallBedroom} from './small-bedroom.js';
import {brightness} from './lighting.js';
import * as T from 'three';
import {appliances, lights} from './data.js';
import {sunsetTexture} from './lounge.js';

// Project the most recognisable surfaces, leaving clear space for room labels.
export const bedroomFurniture=[
  [1,-1.49,.61,4.38,2.04,.4,1.57],
  [1,-2.34,.82,5.4,.26,.35,.26],
  [2,-2.40,1.24,-.055,1.04,.56,.08],
  [2,-3.16,1.24,-.055,.33,.69,.08],
  [2,-1.44,1.08,.04,.34,.55,.46],
  [2,-2.28,.81,.22,2.19,.1,.46],
  [2,-3.93,1.21,.68,.3,1.21,1.74],
  [3,-1.93,.48,-1.99,1.22,.33,1.99],
  [3,-1.46,1.28,-3.31,2.26,.21,.3],
  [3,-.07,1.04,-2.17,.53,2.02,1.44]
];

export function furnishBedrooms(tools) {
  const {part,ao,box,ball,cyl,plant,painting,cabinet,book,pendant,lampMat,shine,tex,canvas,effects}=tools;
  const linen=0xfffaf0, walnut=0x73503f, oak=0xb68963, brass=0xc39760, ink=0x232637;
  const pi=Math.PI;
  // A recessed plinth and small brass pulls keep the wardrobes clear of the door jambs.
  function wardrobe(x,z,w,d,side=false) {
    ao(x,z,w,d);
    box(x,.96,z,w,1.8,d,oak,.016);
    box(x,.044,z,w-.06,.088,d-.05,walnut);
    const span=(side?d:w)/4;
    for(let i=0;i<4;i++){
      const u=span*(i-1.5), grip=u+(i%2?-1:1)*(span/2-.045);
      if(side){
        box(x-w/2,.96,z+u,.035,1.74,span-.01,0xe0d4be,.009);
        box(x-w/2-.024,1,z+grip,.03,.23,.015,brass,.005);
      }else{
        box(x+u,.96,z+d/2,span-.01,1.74,.035,0xefe0cc,.009);
        box(x+grip,1,z+d/2+.024,.015,.23,.03,brass,.005);
      }
    }
  }

  // 主卧 · 留出东侧通道，从入口可直达南侧阳台。
  part('room1');
  wardrobe(-1.76,2.946,1.63,.438);
  ao(-1.48,4.38,2.16,1.59,.46);
  box(-1.35,.014,4.38,2.36,.028,2,0xc9a78e,.014);
  box(-1.35,.031,4.38,2.29,.01,1.93,0xf4dfcc);
  box(-2.515,.635,4.38,.135,1.14,1.68,walnut,.053);
  for(const i of [-1,1])box(-2.455,.85,4.38+i*.402,.09,.57,.79,0xae8677,.045);
  box(-1.485,.22,4.38,2.07,.338,1.54,walnut,.075);
  box(-1.485,.474,4.38,2.045,.228,1.516,linen,.095);
  box(-1.18,.596,4.38,1.48,.174,1.59,0xeab5ae,.084);
  box(-1.791,.686,4.38,.32,.094,1.58,0xffdfca,.045);
  box(-.786,.676,4.38,.395,.056,1.603,0xb97066,.026);
  for(const i of [-1,1]){
    box(-.786+i*.149,.705,4.38,.022,.006,1.56,0xeac5a6);
    box(-2.224,.674,4.38+i*.37,.386,.2,.705,linen,.096,0,-.17);
    box(-2.016,.706,4.38+i*.37,.24,.18,.59,0xf5cec3,.083,0,-.23);
    cabinet(-2.34,4.38+i*.996,.436,.45,.328,0xe5caae,1,true);
  }
  painting(-2.575,1.598,4.38,true);
  cyl(-2.34,.52,5.4,.113,.036,brass);
  cyl(-2.34,.671,5.4,.021,.288,brass);
  ball(-2.34,.81,5.4,.127,.136,.127,lampMat(6));
  shine(-2.34,.81,5.4,.62,0xffcc89,()=>brightness(lights[6])/145);
  cyl(-2.34,.642,3.37,.11,.272,linen,.127);
  cyl(-2.34,.784,3.37,.084,.015,0xaec4c4);
  const power=new T.MeshBasicMaterial();
  effects.push(()=>power.color.set(appliances[3].on?0x5bded9:0xaaaaaa));
  ball(-2.215,.628,3.37,.006,.017,.017,power);
  pendant(-1.25,4.34,1.88,5,.154);

  // 书房 · 双屏书桌，靠左墙整面书架。
  part('room2');
  ao(-3.927,.679,.353,1.87);
  box(-4.053,.959,.68,.044,1.862,1.87,walnut);
  for(const z of [-.246,.68,1.606])box(-3.925,.96,z,.315,1.86,.035,oak);
  for(let j=0;j<6;j++){
    const y=.059+j*.362;
    box(-3.925,y,.68,.316,.033,1.87,oak);
    if(j===5)break;
    for(let k=0;k<2;k++){
      const z=-.13+k*.926;
      if((j===2&&k===1)||(j===3&&k===0)){
        plant(-3.926,y+.017,z+.284,.449);
        for(let n=0;n<3;n++)box(-3.865,y+.035+n*.036,z+.614,.16,.036,.247,[0xf2deb6,0x809896,0xd48062][n]);
      }else{
        for(let i=0;i<10;i++)book(-3.856,y+.032,z+i*.062,i+j+k);
      }
    }
  }
  ao(-2.28,.069,2.239,.735);
  box(-2.28,.756,.069,2.233,.072,.735,0xebd7b9,.029);
  cabinet(-3.15,.044,.393,.68,.606,0xd0b294,1);
  for(const y of [.218,.439])box(-3.15,y,.351,.364,.009,.015,walnut);
  for(const z of [-.17,.32])cyl(-1.269,.368,z,.037,.724,ink);
  const screen=new T.MeshBasicMaterial({map:sunsetTexture(canvas,tex)});
  effects.push(()=>screen.color.set(appliances[4].on?0xffffff:0x111322));
  for(const [x,w,h] of [[-2.4,1.04,.56],[-3.16,.33,.69]]){
    box(x,.808,-.083,.258,.021,.166,ink,.007);
    box(x,1.024,-.088,.058,.449,.05,ink);
    box(x,1.24,-.055,w+.027,h+.033,.058,ink,.02);
    box(x,1.24,-.023,w,h,.01,screen);
  }
  box(-2.424,.797,.254,1.081,.008,.313,0x445160,.004);
  box(-2.516,.816,.239,.58,.029,.181,ink,.012);
  for(let i=0;i<4;i++)box(-2.516,.836,.178+i*.04,.543,.015,.031,0xe6d7ce);
  ball(-2.056,.838,.242,.045,.032,.069,linen);
  box(-1.44,1.075,.04,.342,.564,.45,ink,.028);
  const glow=lampMat(10);
  for(const y of [.949,1.194]){
    cyl(-1.44,y,.273,.1,.019,glow,.1,pi/2);
    cyl(-1.44,y,.284,.078,.012,ink,.078,pi/2);
  }
  box(-2.4,.83,-.19,1.825,.047,.046,glow,.011);
  shine(-2.4,.864,-.109,1.55,0xff65b9,()=>brightness(lights[10])/125);
  ao(-2.428,1.02,.705,.655,.4);
  for(let i=0;i<3;i++)box(-2.428,.075,1.02,.705,.05,.062,ink,.018,i*pi/3);
  cyl(-2.428,.282,1.02,.043,.452,ink);
  box(-2.428,.516,1.02,.552,.143,.54,0x354251,.065);
  box(-2.428,.983,1.255,.543,.925,.134,ink,.059,0,0,-.114);
  box(-2.428,1.318,1.319,.401,.166,.135,0x627783,.062);
  for(const dir of [-1,1]){
    box(-2.428+dir*.293,.621,1.037,.04,.218,.05,ink);
    box(-2.428+dir*.293,.725,1.037,.071,.06,.368,ink,.025);
  }
  plant(-2.34,0,2.24,1.13);

  furnishSmallBedroom(tools);
}
