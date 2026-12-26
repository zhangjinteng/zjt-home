// Room centres and device positions in the coordinate system of plan.js.
import {dining,laundry,utility} from './plan.js';
export const rooms=[
 ['客厅','Sofa',2.07,1.96,28,19],
 ['主卧','BedDouble',-1.25,4.36,26.5,26],
 ['书房','Monitor',-2.47,1.12,30,15],
 ['次卧','BedDouble',-1.28,-2.04,26.8,22],
 ['餐厅','Utensils',dining.tableX,dining.z,27.1,21],
 ['厨房','CookingPot',-1.17,-4.78,27.8,24],
 ['玄关','DoorOpen',.91,-4.89,27.3,19],
 ['卫生间','Bath',2.86,-3.38,26.3,35],
 ['生活阳台','Shirt',utility.x,utility.z,25.6,25],
 ['主卧阳台','Sun',-1.91,6.88,26.5,23],
 ['书房阳台','Sprout',-3.39,4.25,26.5,23]
].map(([name,icon,x,z,temp,humidity],id)=>({id,name,icon,x,z,temp,humidity}));
export const lights=[
 ['客厅吊灯',0,2.19,2.19,1.86,90],['电视背景灯',0,.467,2.20,1.817,70],
 ['沙发筒灯',0,3.45,2.17,1.94,88],['主卧阳台灯',9,-1.30,6.41,1.93,80],['玄关筒灯',6,.90,-4.52,1.89,100],
 ['主卧吊灯',1,-1.25,4.34,1.88,66],['床头灯',1,-2.34,5.40,.81,46],['衣柜筒灯',1,-1.40,3.40,1.94,52],['卫生间顶灯',7,2.025,-3.66,2.024,85],
 ['书房顶灯',2,-2.40,1.23,1.94,90],['桌面氛围灯',2,-2.40,-.19,.83,68],
 ['次卧顶灯',3,-1.19,-1.72,1.86,91],['展示柜灯带',3,-1.46,-3.21,1.397,86],['桌面台灯',3,-1.275,-3.33,.89,0,true],
 ['餐厅吊灯',4,dining.tableX,dining.z,1.64,63],['餐边柜灯带',4,dining.cabinetBack-dining.stripDepth,dining.z,1.36,38],
 ['餐厅筒灯',4,3.38,-1.76,1.93,11],['生活阳台灯',8,utility.x,-4.97,1.91,72],
 ['厨房顶灯',5,-1.27,-4.74,1.95,20]
].map(([name,room,x,z,y,value,offline=false],id)=>({id,name,room,x,z,y,value,offline}));
export const byRoom=(room,r)=>room===-1||r===room;
export const lamps=r=>lights.filter(l=>byRoom(r,l.room));
export const appliances=[
 ['电视',0,'Tv',.586,2.20,1.19,false],['小爱音箱',0,'Speaker',.691,1.642,.402,true],
 ['鱼缸过滤',0,'Waves',3.875,.25,.99,true],['加湿器',1,'Droplets',-2.34,3.37,.66,false],
 ['电脑主机',2,'Monitor',-1.44,.04,1.08,true],['台扇',3,'Fan',-.486,-3.32,.897,false],
 ['餐厅净化器',4,'Wind',1.84,-2.05,.71,true],['厨房油烟机',5,'Wind',-.49,-5.53,1.60,false],
 ['玄关夜灯',6,'Moon',.875,-5.584,.25,false],['智能晾衣架',8,'Shirt',utility.x,-4.18,1.80,false],
 ['浴霸',7,'Fan',3.68,-3.42,1.977,false],['排风扇',7,'Fan',2.945,-2.58,1.81,false],
 ['洗衣机',8,'Waves',laundry.x+(laundry.width-laundry.bayWidth)/2-.01,laundry.z+laundry.depth/2-.024,.775,false]
].map(([name,room,icon,x,z,y,on],id)=>({id,name,room,icon,x,z,y,on}));
export const acs=[[1,.06,4.11],[2,-1.09,.79]].map(([room,x,z])=>({room,x,z,y:1.81,on:false,temp:26,mode:'制冷',fan:'自动'}));
export const acByRoom=Object.fromEntries(acs.map(a=>[a.room,a]));
export const state={room:-1,tab:'概览',view:'等轴',pan:false,tags:false,panel:true,mode:'实时',scene:'',spot:'全景',studyChair:true,bathOpen:true,archOpen:false,kitchenOpen:true,vac:'清扫中',armed:false,central:false};
