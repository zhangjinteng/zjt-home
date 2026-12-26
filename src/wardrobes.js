import {wardrobe,wardrobeRacks} from './plan.js';
import {hangClothes} from './wardrobe-clothes.js';

const white=0xfffdf7, steel=0xe2e3df, shadow=0xb2aea4, nickel=0x989899;
const {depth,height}=wardrobe, top=height-.26, rod=top-.097;
const half=depth/2, post=.031;

// A dot pattern on the exposed ends keeps the perforations legible without
// adding thousands of cylinders to the full apartment model.
function pegboard(canvas){
  const ctx=canvas(384,704);
  ctx.fillStyle='#eeeae2';
  ctx.fillRect(0,0,384,704);
  for(let y=16;y<704;y+=16)for(let x=16;x<384;x+=16){
    ctx.fillStyle='#fffdf6';
    ctx.beginPath();ctx.arc(x,y+1.4,2.8,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#989893';
    ctx.beginPath();ctx.arc(x,y,2.55,0,2*Math.PI);ctx.fill();
  }
  return ctx;
}

// All positions below are local to one rack, facing +Z. Shelf heights refer
// to the finished surface, so each box sits exactly on its shelf.
function structure({box,cyl,panel},width,end,pattern){
  const edge=width/2-post/2;
  for(const side of [-1,1])for(const face of [-1,1]){
    const x=side*edge,z=face*(half-post/2);
    box(x,top/2+.01,z,post,top-.02,post-.002,white);
    box(x,.011,z,post,.022,post,0x787574);
    if(face===1){
      for(let i=0;i<32;i++)box(x,.105+i*.05,half-.0005,.006,.017,.001,0x998f82);
    }
  }
  function shelf(y){
    box(0,y-.012,0,width-.01,.024,depth-.012,steel);
    for(const s of [-1,1]){
      box(0,y-.019,s*(half-.01),width-2*post,.038,.018,white);
      box(s*edge,y-.019,0,post,.038,depth-2*post,white);
    }
  }
  function rail(y){
    cyl(0,y,0,.012,width-post,nickel,.012,0,Math.PI/2);
    for(const s of [-1,1]){
      box(s*edge,y,0,.022,.026,depth-2*post,steel);
      cyl(s*(edge-.017),y,0,.018,.023,white,.018,0,Math.PI/2);
    }
  }
  shelf(.077);shelf(top);rail(rod);
  // The short-hang rack has two pegboards. Leave the long garments
  // accessible from the end, with a smaller panel beside the lower bin.
  const panels=end===1?[[.09,.86],[.924,1.69]]:end===-1?[[.09,.348]]:[];
  for(const [base,cap] of panels){
    const y=(base+cap)/2,h=cap-base;
    box(end*edge,y,0,.021,h,.426,white,.008);
    const p=panel(end*(edge+.0116),y,0,.416,h-.012,pattern);
    p.material.map.repeat.y=h/.77;
    p.rotation.y=end*Math.PI/2;
  }
  return {shelf,rail};
}

function bin({box},x,y,w,h,color,lidded=false){
  const d=.423;
  box(x,y+h/2,0,w,h,d,color,.015);
  if(lidded){
    box(x,y+h-.019,0,w+.01,.008,d+.01,shadow);
    box(x,y+h-.008,0,w+.014,.016,d+.014,white,.006);
    for(let i=1;i<6;i++)box(x,y+.022*i,d/2,w-.03,.004,.004,steel);
  }
  // Recessed label pull, with a small leather grip.
  box(x,y+h*.67,d/2,.125,.047,.005,0xfaf4e8,.002);
  box(x,y+h*.67,d/2+.003,.084,.018,.006,0x776051,.003);
  box(x,y+h*.67+.008,d/2+.008,.089,.01,.012,0xc48d60,.003);
}

function folded({box},x,y,w,seed){
  const fabric=[0xdba394,0xa4b5b1,0xfff6e6,0x61819a,0xe2c297,0x8e6865];
  for(let i=0;i<4;i++){
    box(x+.006*Math.sin(i+seed),y+.03+i*.057,.034,w-i*.005,.06,.344,
      fabric[(seed+i)%fabric.length],.022,.035*Math.sin(i*3+seed));
  }
}

function storageRow(tools,width,y,n,lidded){
  const pitch=(width-.08)/n;
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*pitch;
    if(!lidded&&i===1)folded(tools,x,y,pitch-.043,n);
    else bin(tools,x,y,pitch-.031,.26,lidded?0xf2efe8:i===0?0xc8bbaa:0xe7daca,lidded);
  }
}

export function furnishWardrobes(tools){
  const pattern=pegboard(tools.canvas);
  for(const {group,x,z,width,yaw} of wardrobeRacks){
    const rack=tools.part(group);
    rack.position.set(x,0,z);
    rack.rotation.y=yaw;
    const west=group==='wardrobeWest', north=group==='wardrobeNorth';
    tools.ao(x,z,west?depth:width,west?width:depth,.32,.11);
    const {shelf,rail}=structure(tools,width,west?0:north?1:-1,pattern);
    storageRow(tools,width,top,west?4:3,true);
    if(north){
      const middle=.91;
      shelf(middle);rail(middle-.097);
      hangClothes(tools,0,rod,width-.125,.69,0);
      hangClothes(tools,0,middle-.097,width-.15,.69,4);
    }else{
      shelf(.395);
      storageRow(tools,width,.077,west?4:3,false);
      hangClothes(tools,0,rod,width-.14,1.11,west?1:2);
    }
  }
}
