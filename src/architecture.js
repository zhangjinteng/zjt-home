import {zones,walls,rails,utility,glazing,wallHeight as H} from './plan.js';
import {kitchenDoorView} from './kitchen-door.js';
import {archSpot} from './balcony-arch.js';

const ivory=0xfffaf0,oak=0xbb8862,walnut=0x77513a,frame=0x4f5a66,stone=0xe8e3d9,metal=0xc3c7c6;
const finishes={tile:'#f5ede1',oak:'#e8ccaa',stone:'#dacfc3',deck:'#c69f78'};

export function buildShell({part,floor,ao,box,cyl,ball,glass,plant}){
  for(const [id,x0,z0,x1,z1,surface] of zones){
    floor(id,x0,z0,x1,z1,finishes[surface],surface==='oak'||surface==='deck');
  }
  // Use the same wall primitives on both axes. The local t coordinate
  // always increases from left to right or from the top down.
  function run(axis,fixed){
    const alongX=axis==='x';
    return (t,y,length,height,depth,color,offset=0,r=0)=>{
      if(length<.001)return;
      box(alongX?t:fixed+offset,y,alongX?fixed+offset:t,
        alongX?length:depth,height,alongX?depth:length,color,r);
    };
  }
  walls.forEach(([axis,k,start,end,neg,pos,opening,W],i)=>{
    part('wall'+i);
    const beam=run(axis,k);
    function solid(a,b){
      const len=b-a,mid=(a+b)/2;
      if(len<=.001)return;
      const horizontal=axis==='x';
      ao(horizontal?mid:k,horizontal?k:mid,horizontal?len:W,horizontal?W:len,.39,.24);
      beam(mid,H/2,len,H,W,ivory);
      beam(mid,.049,len,.098,W+.018,0xc9b8a2);
    }
    if(!opening){solid(start,end);return}
    const [a,b,type]=opening, span=b-a,mid=(a+b)/2;
    solid(start,a);
    // The dry-zone entrance is open. Its arched return is built in bathroom.js.
    if(type==='bath')return;
    solid(b,end);
    if(type==='kitchenDoor')return; // The sliding assembly includes its own jambs.
    if(type==='balconyArch'){
      // Close the small recess between the projecting cap and the pane.
      const gap=(glazing.capDepth-glazing.pane)/2,top=H-glazing.cap;
      beam(end+gap/2,(top+glazing.sill)/2,gap,top-glazing.sill,W,ivory);
      return;
    }
    if(type==='balconyDoor'){
      // Both balcony passages have only walnut trim and a stone threshold.
      for(const x of [a+.024,b-.024])beam(x,1,.048,2,W+.03,walnut);
      beam(mid,2.025,span,.05,W+.03,walnut);
      beam(mid,.009,span-.096,.018,W+.03,stone);
      return;
    }
    if(type==='bay'){
      // A deep window seat above floor level, no balcony floor or outside door.
      beam(mid,.234,span,.468,.76,stone,.28);
      beam(mid,.482,span+.04,.048,.82,ivory,.28);
      beam(mid,.54,span-.09,.084,.52,0x9bbcb7,.22,.035);
      for(const side of [-1,1]){
        box(mid+side*.76,.67,4.13,.31,.27,.18,side<0?0xede3c9:0xc98e70,.065,.1*side);
        beam(mid+side*span/2,1.22,.036,1.45,.66,glass,.32);
        beam(mid+side*span/2,1.951,.048,.047,.68,frame,.32);
      }
    }
    if(type==='window'||type==='bay'){
      const base=type==='bay'?.5:.59, off=type==='bay'?.65:0;
      if(type==='window'){
        beam(mid,base/2,span,base,W,ivory);
        beam(mid,base,span+.035,.045,W+.11,oak);
      }
      const top=1.98, sections=span>1.7?3:2;
      beam(mid,(base+top)/2,span,top-base,.017,glass,off);
      for(let j=0;j<=sections;j++)beam(a+j*span/sections,(base+top)/2,.04,top-base,.063,frame,off);
      for(const h of [top,base+.019])beam(mid,h,span+.035,.048,.087,frame,off);
      return;
    }
    const entry=type==='entry';
    for(const p of [a,b])beam(p,.997,.045,1.994,W+.045,entry?walnut:oak);
    beam(mid,.009,span,.018,W+.03,0xbaad9b);
    if(type==='utility'||type==='roomDoor'){
      beam(mid,1.994+.045/2,span+.045,.045,W+.045,oak);
      if(type==='utility')return;
      // Hinge at the far jamb and turn 90° into the room, away from the hall (0).
      const inward=neg===0?1:-1, hinge=k+inward*(W+.045)/2;
      const length=span-.055,center=hinge+inward*(.003+length/2),edge=b-.05;
      const leaf=run(axis==='x'?'z':'x',edge);
      const brass=0xbe9051;
      leaf(center,1.004,length,1.956,.042,0xe8cfb7,0,.004);
      for(const y of [.25,1.01,1.77]){
        const pin=edge+.024;
        cyl(axis==='x'?pin:hinge,y,axis==='x'?hinge:pin,.008,.1,brass);
      }
      const latch=center+inward*(length/2-.076);
      for(const face of [-1,1]){
        leaf(center,1.004,length-.20,1.70,.006,0xc69c78,face*.023,.002);
        leaf(center,1.004,length-.22,1.68,.006,0xeed9c3,face*.026,.002);
        leaf(latch,.968,.046,.116,.009,walnut,face*.025,.004);
        leaf(latch,.992,.022,.022,.039,brass,face*.047);
        leaf(latch-inward*.05,.992,.131,.021,.02,brass,face*.065,.006);
      }
      return;
    }
    if(entry){
      beam(mid,.98,span-.04,1.96,.055,0x704630);
      for(const side of [-1,1]){
        beam(mid,1.08,span-.20,1.5,.014,0x583422,side*.033);
        beam(mid+span*.32,1,.078,.27,.023,frame,side*.046);
        beam(mid+span*.26,1,.15,.032,.057,0xd7b887,side*.08);
      }
    }else{
      // Open leaves in the direction shown on the drawing.
      const leaf=run(axis==='x'?'z':'x',b-.028);
      leaf(k-span/2,.972,span-.04,1.944,.05,0xe8cfb7);
      leaf(k-span+.14,.97,.11,.035,.142,walnut);
    }
  });
  rails.forEach(([axis,k,start,end,room],i)=>{
    part('rail'+i);
    const beam=run(axis,k),mid=(start+end)/2,len=end-start,panels=Math.ceil(len/1.18);
    // Glazing and posts meet the underside of the wall-height top frame.
    const {cap,capDepth,pane,sill}=glazing,top=H-cap;
    beam(mid,sill/2,len,sill,.105,stone);
    beam(mid,(top+sill-.005)/2,len,top-sill+.005,pane,glass);
    // The study cap spans exactly between two walls, with no corner overhang.
    if(room===10)beam(mid,H-cap/2,len,cap,capDepth,frame);
    else if(room===9 && axis==='z')beam(mid-capDepth/4,H-cap/2,len-capDepth/2,cap,capDepth,frame);
    else beam(mid,H-cap/2,len+(room===9?capDepth:.045),cap,capDepth,frame);
    const inset=room===10?.044/2:0;
    for(let j=0;j<=panels;j++)beam(start+inset+j*(len-2*inset)/panels,(top+.109)/2,.039,top-.109,.044,frame);
  });
  // Two non-walkable outdoor condenser ledges marked AC in the drawing.
  part('outside');
  for(const [x,z,turn] of [[-3.28,-.805,false],[.67,4.55,true]]){
    const beam=run(turn?'z':'x',turn?x:z),t=turn?z:x;
    beam(t,-.078,1.13,.148,.75,stone);
    beam(t,.33,.91,.62,.496,metal,0,.025);
    for(let i=-4;i<=4;i++)beam(t,.33+i*.055,.78,.021,.514,0x7a868a);
    beam(t,.657,.945,.042,.53,ivory);
  }
  // Leave the study doorway clear and stop short of the divider.
  part('room10');
  for(let i=0;i<4;i++){
    const z=3.78+i*.55;
    box(-3.88,.191,z,.386,.38,.49,0x9f684b,.022);
    plant(-3.88,.39,z,.78+.18*(i%3));
  }
  part('room9');
  plant(-.09,0,6.45,1.15);
  plant(-.13,0,7.42,1.82);plant(-.6,0,7.54,1.12);
  plant(-.09,0,6.96,.87);
}

// In a close-up, show only the selected room and its back walls.
// The living and dining zones stay connected, including the short passage.
export function showPart(key,room,sideX,sideZ,detail=false,spot=''){
  const fromHall=room===7&&['干区入口','拱窗'].includes(spot)&&sideX<0;
  const fromWetDoor=room===7&&spot==='湿区门'&&sideX>0;
  if(key==='bathCeiling')return fromHall||fromWetDoor;
  if(key==='kitchenCeiling')return room===6&&spot==='望向厨房'&&sideX>0;
  if(key==='entryCeiling')return (room===5&&spot==='三联动门'&&sideX<0)||fromWetDoor;
  if(room<0)return true;
  const archView=room===9&&spot===archSpot;
  const closetView=room===9&&['货架衣柜','短衣区','长衣区'].includes(spot);
  if(closetView&&key==='room9')return false;
  if(archView&&key==='room9'&&sideX>0)return false;
  // Hide the floating ceiling fixture in close-ups of the fittings.
  if(kitchenDoorView(spot)&&['room5','ceiling6','ceiling8'].includes(key))return false;
  if(key==='room5'&&room===5&&spot==='冰箱地柜')return false;
  if(key==='room7'&&room===7&&['洗漱台','淋浴区'].includes(spot))return false;
  // The kitchen and utility balcony doorways line up when viewed from the entry.
  const kitchenFromEntry=room===6&&sideX>0;
  const entryFromKitchen=room===5&&spot==='三联动门'&&sideX<0;
  const hallView=(room===6&&sideX<0)||entryFromKitchen;
  if(key==='bathWet'||key==='bathHeater'||key==='bathFan'){
    if(fromWetDoor)return false;
    // In the shower close-up the near wall is cut away with its fan.
    if(room===7&&spot==='淋浴区')return key==='bathWet'||(key==='bathFan'&&sideZ<=0);
    return (room===7&&spot!=='洗漱台')||hallView;
  }
  if(key==='bathVanity')return (room===7&&spot!=='淋浴区')||hallView;
  if(key==='bathPartition')return room===7||hallView;
  if(key==='floor7'&&hallView)return true;
  if(key==='floor6'&&(fromHall||fromWetDoor))return true;
  // Looking through a doorway reveals only the space on its other side.
  const deck=sideZ<0 ? (room===2?10:room===1?9:-1) : -1;
  const includes=id=>id===room||id===deck||((room===0||room===4)&&(id===0||id===4))
    ||(kitchenFromEntry&&(id===5||id===8))
    ||(entryFromKitchen&&id===6)
    ||(room===8&&sideX<0&&id===5)||(room===5&&sideX>0&&id===8)
    ||(room===10&&sideZ>0&&id===2)||(room===9&&!closetView&&sideZ>0&&id===1);
  if(key.startsWith('wardrobe')){
    if(!includes(9)||(archView&&sideX<0))return false;
    // Cut away only the opposing rack for the front elevations.
    if(spot==='短衣区'&&key==='wardrobeSouth')return false;
    if(spot==='长衣区'&&key==='wardrobeNorth')return false;
    return true;
  }
  if(key.startsWith('wall')){
    const [axis,,,,neg,pos,opening]=walls[Number(key.slice(4))];
    if(opening?.[2]==='balconyArch')return includes(9)&&!closetView;
    if(fromHall && (opening?.[2]==='bath'||neg===7||pos===7))return true;
    if(fromWetDoor&&(pos===6||opening?.[2]==='entry'))return true;
    if(hallView && (axis==='x'||entryFromKitchen)&&(neg===7||pos===7))return true;
    if(kitchenFromEntry&&axis==='x'&&(neg===5||pos===5))return true;
    // The open bedroom door projects into the camera's path across the hall.
    if(room===4&&detail&&opening?.[2]==='bedroom')return false;
    const side=axis==='x'?sideZ:sideX;
    if(pos===neg)return includes(pos)&&side>=0;
    return (includes(neg)&&side<=0)||(includes(pos)&&side>=0);
  }
  // Cut away the foreground glass and furnishings only for the laundry close-ups.
  const laundryDetail=room===8&&detail;
  if(key==='utilityPlants'||key==='utilityRack')return includes(8)&&!laundryDetail;
  if(key.startsWith('rail')){
    const [axis,k,,,id]=rails[Number(key.slice(4))];
    if(id===9&&archView&&axis==='z'&&k*sideX>0)return false;
    if(id===9&&closetView&&(axis==='x'?sideZ>0:k*sideX>0))return false;
    if(laundryDetail&&id===8&&axis==='x'&&sideZ>0&&k===utility.bottom)return false;
    return includes(id);
  }
  if(key==='outside')return false;
  if(room===4&&detail&&['diningSet','ceiling4','sofa'].includes(key))return false;
  if(key.startsWith('ac'))return includes(Number(key.slice(2)))&&sideX<=0;
  if(key.startsWith('pendant'))return !detail && includes(Number(key.slice(7)));
  if(key==='diningSet'||key==='ceiling4')return includes(4);
  if(key==='sideboard')return includes(4)&&(sideX<=0||(room===4&&detail));
  if(key==='aquarium')return includes(0)&&spot!=='电视墙';
  if(key==='sofa')return includes(0)&&sideX<=0;
  if(key==='kitchenRun')return includes(5)&&!(room===5&&detail&&sideZ<0);
  if(key==='fridge')return includes(5)&&!entryFromKitchen&&(sideZ<=0||kitchenFromEntry);
  const match=key.match(/^(?:room|floor|ceiling)(\d+)$/);
  return match?includes(Number(match[1])):true;
}
