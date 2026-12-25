// An offline light may still have a saved value. It cannot illuminate the
// model or participate in a command until it comes back online.
export const brightness=lamp=>lamp.offline?0:lamp.value;

export function lightSummary(list){
  let offline=0,on=0;
  for(const lamp of list){
    if(lamp.offline)offline++;
    else if(brightness(lamp)>0)on++;
  }
  const total=list.length;
  return {on,total,offline,allOn:on>0&&on===total-offline};
}

export function setBrightness(lamp,value){
  if(lamp.offline||!Number.isFinite(value))return;
  if(lamp.value>0)lamp.before=lamp.value;
  lamp.value=Math.max(0,Math.min(100,value));
}

export function toggleLight(lamp){
  setBrightness(lamp,brightness(lamp)?0:lamp.before||100);
}

export function setAllLights(list,on){
  for(const lamp of list)setBrightness(lamp,on?100:0);
}
