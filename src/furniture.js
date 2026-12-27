// [roomId, centreX, centreY, centreZ, width, height, depth, mesh group?, label overlap weight?]
import { wardrobe, wardrobeRacks, balconyArch, walls } from './plan.js';
import { loungeFurniture } from './lounge.js';
import { bedroomFurniture } from './bedrooms.js';
import { serviceFurniture } from './service.js';
const archHeight=balconyArch.spring+balconyArch.radius;
export const furniture=[
  ...loungeFurniture, ...bedroomFurniture, ...serviceFurniture,
  [0,2.35,.54,4.1,2.1,.18,.58,'wall'+walls.findIndex(w=>w[6]?.[2]==='bay')],
  ...wardrobeRacks.map(({x,z,width,yaw,group})=>[9,x,wardrobe.height/2,z,
    yaw===Math.PI/2?wardrobe.depth:width,wardrobe.height,yaw===Math.PI/2?width:wardrobe.depth,group]),
  [9,balconyArch.x,archHeight/2,balconyArch.z,balconyArch.depth,archHeight,2*balconyArch.radius,
    'wall'+walls.findIndex(w=>w[6]?.[2]==='balconyArch')],
  [10,-3.88,.75,4.605,.44,.52,2.14]
];
