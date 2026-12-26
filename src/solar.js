import {northDegrees} from './plan.js';

// Approximate neighbourhood centre, WGS84. No street or unit identifiers.
const rad=Math.PI/180, latitude=30.634*rad, longitude=104.150;
const minute=60000, day=1440*minute, offset=8*60;
const sinLat=Math.sin(latitude),cosLat=Math.cos(latitude);
const {sin,cos,tan,asin,acos,atan2}=Math;

// NOAA solar calculator (Meeus). Angles in radians, equation of time in minutes.
// https://gml.noaa.gov/grad/solcalc/calcdetails.html
function ephemeris(ms){
  const t=(ms/day-10957.5)/36525; // Julian centuries from J2000.0
  const l=(280.46646+t*(36000.76983+.0003032*t))*rad;
  const m=(357.52911+t*(35999.05029-.0001537*t))*rad;
  const e=.016708634-t*(.000042037+.0000001267*t);
  const centre=sin(m)*(1.914602-t*(.004817+.000014*t))+
    sin(2*m)*(.019993-.000101*t)+sin(3*m)*.000289;
  const omega=(125.04-1934.136*t)*rad;
  const lambda=l+(centre-.00569-.00478*sin(omega))*rad;
  const tilt=(23+(26+(21.448-t*(46.815+t*(.00059-.001813*t)))/60)/60+.00256*cos(omega))*rad;
  const y=tan(tilt/2)**2;
  const equation=4/rad*(y*sin(2*l)-2*e*sin(m)+4*e*y*sin(m)*cos(2*l)
    -.5*y*y*sin(4*l)-1.25*e*e*sin(2*m));
  return {declination:asin(sin(tilt)*sin(lambda)),equation};
}

export function chinaClock(ms){
  const d=new Date(ms+offset*minute);
  return {time:d.toISOString().slice(11,16),month:d.getUTCMonth()+1,date:d.getUTCDate(),weekday:d.getUTCDay()};
}

function noon(equation){return 720+offset-4*longitude-equation}
function hourAngle(declination,height){
  return acos((sin(height*rad)-sinLat*sin(declination))/(cosLat*cos(declination)));
}

// The four previews use this local date's path and stay put as the clock ticks.
function preview(midnight,mode){
  const {declination,equation}=ephemeris(midnight+13*60*minute);
  const peak=noon(equation);
  const angle=mode==='清晨'?-hourAngle(declination,10):mode==='黄昏'?hourAngle(declination,6):0;
  return midnight+(mode==='夜晚'?22*60:peak+angle/rad*4)*minute;
}

// Standard sunrise includes the solar radius and refraction at the horizon.
function sunrise(midnight){
  const {declination,equation}=ephemeris(midnight+7*60*minute);
  return midnight+(noon(equation)-hourAngle(declination,-.833)/rad*4)*minute;
}

export function solarState(now,mode='实时'){
  const midnight=Math.floor((now+offset*minute)/day)*day-offset*minute;
  const ms=mode==='实时'?now:preview(midnight,mode);
  const {declination:d,equation}=ephemeris(ms);
  const hour=((ms-midnight)/minute-noon(equation))/4*rad;
  const east=-cos(d)*sin(hour),north=cosLat*sin(d)-sinLat*cos(d)*cos(hour);
  const up=sinLat*sin(d)+cosLat*cos(d)*cos(hour);
  const elevation=asin(up)/rad,azimuth=(atan2(east,north)/rad+360)%360;
  // The plan has +X to the right, +Z down. Rotate true north with the compass.
  const angle=northDegrees*rad;
  const direction=[east*cos(angle)+north*sin(angle),up,east*sin(angle)-north*cos(angle)];
  const phase=elevation<=-6?'夜晚':elevation>=22?'白天':east>0?'清晨':'黄昏';
  const nextRise=elevation<-.833?sunrise(hour>0?midnight+day:midnight):null;
  return {ms,elevation,azimuth,direction,phase,nextRise};
}
