// [roomId, centreX, centreY, centreZ, width, height, depth, mesh group?, label overlap weight?]
import { walls } from './plan.js';
import { loungeFurniture } from './lounge.js';
import { bedroomFurniture } from './bedrooms.js';
import { serviceFurniture } from './service.js';
export const furniture=[
  ...loungeFurniture, ...bedroomFurniture, ...serviceFurniture,
  [0,2.35,.54,4.1,2.1,.18,.58,'wall'+walls.findIndex(w=>w[6]?.[2]==='bay')],
  [9,-2.95,.57,6.89,1.64,.28,.66],
  [10,-3.88,.75,4.605,.44,.52,2.14]
];
