// X increases to the right on the supplied plan, Z towards the bottom.
// Dimensions follow the drawing's wall centrelines, in metres.
export const axes={
  top: [-2.70,.30,1.50,4.20],
  bottom: [-4.20,-2.70,.30,4.20],
  left: [-5.90,-3.60,-.40,2.60,5.90],
  right: [-5.90,-4.40,-2.40,3.80,5.90]
};
// Beike VR floor plan: clockwise from the top, north is 16° to the left.
export const northDegrees=-16;
export const wallHeight=2.06;
// The table and sideboard share a centreline along the right-hand wall.
export const dining={tableX:2.37,z:-1.16,cabinetBack:4.09,stripDepth:.322};
export const balconyEnd=7.90; // Beyond the 11.8 m chain, estimated from the drawing.
export const glazing={cap:.056,capDepth:.064,pane:.019,sill:.16};
// The opening and the finished leaf share a spring line. Leave 10 mm below
// the leaf and 50 mm above the opening for the rounded casing.
const leafWidth=.80,leafHeight=1.95;
export const balconyArch={x:-2.17,z:6.93,radius:.45,spring:leafHeight+.01-leafWidth/2,depth:.12,leafWidth,leafHeight};
// The two returns face each other, centred on the arched doorway.
export const wardrobe={depth:.50,aisle:.80,height:2};
const {depth,aisle}=wardrobe;
const westEdge=axes.bottom[0]+.07;
const start=westEdge+depth+.02, end=balconyArch.x-balconyArch.depth/2-.06;
export const wardrobeRacks=[
  {group:'wardrobeWest',x:westEdge+depth/2,z:balconyArch.z,width:2*depth+aisle,yaw:Math.PI/2},
  ...[-1,1].map(sign=>({
    group:sign<0?'wardrobeNorth':'wardrobeSouth',x:(start+end)/2,
    z:balconyArch.z+sign*(aisle+depth)/2,width:end-start,yaw:sign<0?0:Math.PI
  }))
];
// One continuous floor extending out from the kitchen wall.
const utilityWidth=2.00;
export const utility={
  left:axes.top[0]-utilityWidth,right:axes.top[0],top:axes.left[0],bottom:axes.left[1],
  x:axes.top[0]-utilityWidth/2,z:(axes.left[0]+axes.left[1])/2
};
// Keep the back clear of the glazing sill and the front behind the kitchen jamb.
export const laundry={x:utility.x,z:utility.top+.40,width:1.60,bayWidth:.68,depth:.64,height:.92};
export const zones=[
  // Room, left, top, right, bottom, floor finish
  [0,.30,-.05,4.20,3.80,'tile'],
  [0,-.85,-.40,.30,2.60,'tile'], // bedroom passage
  [1,-2.70,2.60,.30,5.90,'oak'],
  [2,-4.20,-.40,-.85,2.60,'oak'],
  [3,-2.70,-3.60,.30,-.40,'oak'],
  [4,.30,-2.40,4.20,-.05,'tile'],
  [5,-2.70,-5.90,.30,-3.60,'stone'],
  [6,.30,-5.90,1.50,-2.40,'tile'],
  [7,1.50,-4.40,4.20,-2.40,'stone'],
  [8,utility.left,utility.top,utility.right,utility.bottom,'stone'],
  [10,-4.20,2.60,-2.70,5.90,'deck'],
  [9,-4.20,5.90,.30,balconyEnd,'deck']
];
// Axis along the wall, fixed coordinate, start, end, room on either
// side (negative then positive), opening [start,end,style], thickness.
export const walls=[
  ['x',-5.90,-2.70,.30,null,5,null,.18],['x',-5.90,.30,1.50,null,6,null,.18],
  ['z',-2.70,-5.90,-3.60,8,5,[-5.15,-4.35,'utility'],.13],
  ['z',.30,-5.90,-3.60,5,6,[-5.14,-3.74,'kitchenDoor'],.12],
  ['z',1.50,-5.90,-4.40,6,null,[-5.70,-4.70,'entry'],.12],
  ['x',-4.40,1.50,4.20,null,7,null,.20],
  ['z',1.50,-4.40,-2.40,6,7,[-4.08,-3.24,'bath'],.12],
  ['z',4.20,-4.40,-2.40,7,null,null,.20],
  ['x',-2.40,1.50,4.20,7,4,null,.18],
  ['x',-3.60,-2.70,.30,5,3,null,.20],
  ['z',-2.70,-3.60,-.40,null,3,[-2.75,-1.20,'window'],.16],
  ['z',.30,-3.60,-2.40,3,6,null,.20],
  ['z',.30,-2.40,-.40,3,4,null,.20],
  ['x',-.40,-4.20,-2.70,null,2,null,.20],
  ['x',-.40,-2.70,-.85,3,2,null,.14],
  ['x',-.40,-.85,.30,3,0,[-.75,.13,'bedroom'],.14],
  ['z',-4.20,-.40,2.60,null,2,null,.20],
  ['z',-.85,-.40,2.60,2,0,[1.50,2.42,'roomDoor'],.12],
  ['z',.30,.70,2.60,0,0,null,.16],
  ['x',2.60,-4.20,-2.70,2,10,[-3.94,-2.80,'balconyDoor'],.18],
  ['x',2.60,-2.70,-.85,2,1,null,.18],
  ['x',2.60,-.85,.30,0,1,[-.85,.10,'roomDoor'],.18],
  ['z',-2.70,2.60,5.90,10,1,null,.20],
  ['z',.30,2.60,3.80,1,0,null,.18],
  ['z',.30,3.80,5.90,1,null,null,.20],
  ['x',5.90,-4.20,-2.70,10,9,null,.20],
  ['x',5.90,-2.70,.30,1,9,[-1.95,-.45,'balconyDoor'],.20],
  ['z',4.20,-2.40,-.05,4,null,null,.20],
  ['z',4.20,-.05,3.80,0,null,null,.20],
  ['x',3.80,.30,4.20,0,null,[1.30,3.40,'bay'],.20],
  ['z',balconyArch.x,6.00,balconyEnd-glazing.capDepth/2,9,9,
    [balconyArch.z-balconyArch.radius,balconyArch.z+balconyArch.radius,'balconyArch'],balconyArch.depth]
];
export const rails=[
  ['x',utility.top,utility.left,utility.right,8],
  ['z',utility.left,utility.top,utility.bottom,8],
  ['x',utility.bottom,utility.left,utility.right,8],
  // Meet the faces of the 18 cm study wall and the 20 cm balcony divider.
  ['z',-4.20,2.69,5.80,10],['z',-4.20,6.00,balconyEnd,9],
  ['x',balconyEnd,-4.20,.30,9],['z',.30,6.00,balconyEnd,9]
];
