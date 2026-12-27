import {createElement,House,Sofa,BedDouble,Monitor,Grid2x2,Utensils,CookingPot,DoorOpen,Bath,Sun,Sprout,Lightbulb,Snowflake,Bot,ShieldCheck,ChevronRight,PanelRight,Scan,Tags,Wifi,Zap,Tv,Speaker,Waves,Droplets,Fan,Wind,Moon,Shirt,Video,Camera,X,RotateCcw,Power,ArrowLeft,Play,Pause,BatteryCharging,Check,CloudSun,Maximize2,Rotate3D,Move} from 'lucide';
import {rooms,lights,lamps,acs,acByRoom,byRoom,state as s,appliances} from './data.js';
import {brightness,lightSummary,setBrightness,setAllLights,toggleLight} from './lighting.js';
import {makeView,views,wardrobeViews} from './view.js';
import {archSpot} from './balcony-arch.js';
import {kitchenDoorView,kitchenOpening} from './kitchen-door.js';
import {balconyArch,wardrobe,wardrobeRacks} from './plan.js';
import {chinaClock,solarState} from './solar.js';
import {MathUtils} from 'three';
const icons={House,Sofa,BedDouble,Monitor,Grid2x2,Utensils,CookingPot,DoorOpen,Bath,Sun,Sprout,Lightbulb,Snowflake,Bot,ShieldCheck,ChevronRight,PanelRight,Scan,Tags,Wifi,Zap,Tv,Speaker,Waves,Droplets,Fan,Wind,Moon,Shirt,Video,Camera,X,RotateCcw,Power,ArrowLeft,Play,Pause,BatteryCharging,Check,CloudSun,Maximize2,Rotate3D,Move};
const $=s=>document.querySelector(s),ico=k=>createElement(icons[k]).outerHTML;
const icon=n=>'<span class="ic">'+ico(n)+'</span>';
const btn=(name,op,cls='',title='')=>'<button type="button" class="'+cls+'" data-do="'+op+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+name+'</button>';
const row=(a,b='',cls='')=>'<div class="row '+cls+'">'+a+b+'</div>';
const line=(ic,t,info='')=>'<div class="line">'+icon(ic)+'<div><b>'+t+'</b>'+(info?'<small>'+info+'</small>':'')+'</div></div>';
const div='<i class="divider"></i>',chev=ico('ChevronRight');
const options=(values,op,active,cls='')=>values.map(k=>btn(k,op+':'+k,cls+(k===active?' active':''))).join('');
const toggle=(op,on)=>btn('',op,'switch '+(on?'on':''),on?'关闭':'开启');
const countLights=list=>{
 const {on,total}=lightSummary(list);
 return on+'/'+total;
};
function masterLights(){
 const {on,total,offline,allOn}=lightSummary(lights);
 const status=(offline===total?'无在线灯光':allOn?'在线灯全开':on?on+' 路已开':'灯光全关')+(offline?' · '+offline+' 路离线':'');
 const action=allOn?'全屋关灯':'全屋点亮';
 return '<small id="light-status" role="status">'+status+'</small>'+
  '<button type="button" class="all'+(allOn?' lit':'')+'" aria-describedby="light-status" title="'+status+'，仅控制灯光" data-do="lamps:'+(allOn?'off':'on')+'"'+(offline===total?' disabled':'')+'>'+ico('Lightbulb')+action+'</button>';
}
const env=id=>rooms[id]||{name:'全屋',icon:'Grid2x2',temp:27.3,humidity:19};
const air=t=>t.temp+'°C　'+t.humidity+'%';
const energy='能源',tabs=['概览','灯光','空调','家电','清洁','安防','网络',energy],skies=['实时','清晨','白天','黄昏','夜晚'];
let view,lastToast,month=0;
const display=$('#stage'),cont=$('#contents'),modal=$('dialog');
function clearToast(){clearTimeout(lastToast);const message=$('output');message.classList.remove('show');message.textContent=''}
function toast(t){clearTimeout(lastToast);$('output').textContent=t;$('output').classList.add('show');lastToast=setTimeout(clearToast,2300)}
let sky;
function syncTime(){
 const now=Date.now(),n=chinaClock(now);
 $('time').innerHTML=n.time+'<small>'+n.month+'月'+n.date+'日　周'+'日一二三四五六'[n.weekday]+'</small>';
 sky=solarState(now,s.mode);
 const {ms,phase,azimuth,elevation,nextRise}=sky;
 display.dataset.phase=phase;
 display.style.setProperty('--twilight',MathUtils.smoothstep(elevation,-6,5));
 display.style.setProperty('--daylight',MathUtils.smoothstep(elevation,6,22));
 const bearing=['北','东北','东','东南','南','西南','西','西北'][Math.round(azimuth/45)%8];
 const status=nextRise?'日出约 '+chinaClock(nextRise+30000).time:
   bearing+' '+(Math.round(azimuth)%360)+'° · 高度 '+elevation.toFixed(1)+'°';
 $('#solar').innerHTML=ico(nextRise?'Moon':'Sun')+s.mode+' '+chinaClock(ms).time+' · '+status;
 const marker=$('.compass i');
 marker.hidden=elevation<=0;
 marker.style.transform='rotate('+azimuth+'deg)';
}
function tick(){
 if(document.hidden)return;
 const previous=sky;
 syncTime();
 if(previous?.ms!==sky.ms)view?.redraw(sky);
}
syncTime();
setInterval(tick,30000);
document.addEventListener('visibilitychange',tick);
window.addEventListener('pageshow',e=>{if(e.persisted)tick()});
function allTabs(){
 if(s.room<0)return tabs;
 const local=[];
 if(lamps(s.room).length)local.push('灯光');
 if(acByRoom[s.room])local.push('空调');
 if(appliances.some(a=>a.room===s.room))local.push('家电');
 if(!local.length)local.push('概览');
 return [...local,'清洁','安防'];
}
function syncDragMode(){
 const button=$('.tools [data-do="dragMode"]');
 const [mode,next]=s.pan?['平移','旋转']:['旋转','平移'];
 button.innerHTML=ico(s.pan?'Move':'Rotate3D')+mode;
 button.title='点击切换为'+next;
 button.setAttribute('aria-label',mode+'，'+button.title);
 button.classList.toggle('active',s.pan);
 display.classList.toggle('pan',s.pan);
}
function chrome(){
 document.body.classList.toggle('central',s.central);
 const curr=env(s.room),list=lamps(s.room);
 $('#brand').innerHTML='<span>'+ico('House')+'</span>我的家<small>8.4 × 11.8 m</small>';
 $('nav').innerHTML=[-1,...rooms.map(r=>r.id)].map(id=>btn(ico(env(id).icon)+env(id).name,'room:'+id,(id===s.room?'active ':'')+(lightSummary(lamps(id)).on?'lit':''))).join('');
 const nav=$('nav'),active=nav.querySelector('.active');
 if(active)nav.scrollLeft=active.offsetLeft-nav.firstElementChild.offsetLeft+(active.offsetWidth-nav.clientWidth)/2;
 $('#summary').innerHTML=btn('灯光 <b>'+countLights(lights)+'</b>','global:灯光')+btn('空调 <b>'+acs.filter(a=>a.on).length+'/'+acs.length+'</b>','global:空调')+btn('设备 <b>85 项</b>','global:概览');
 $('.title').innerHTML='<h1>'+curr.name+'</h1><div class="badge">'+air(curr)+' <span class="good">优</span></div>';
 $('.tools').innerHTML=btn(ico(s.room<0?'House':'ArrowLeft')+(s.room<0?'全屋':'返回全屋'),'room:-1')+div+options(['等轴','低角','俯视'],'view',s.view)+div+
  btn('','dragMode')+div+btn(ico('Tags')+'标签','tags',s.tags?'active':'')+btn(ico('PanelRight')+'面板','panel')+btn(ico('Scan')+(s.central?'退出':'中控'),'central');
 syncDragMode();
 const lightHint=list.length?ico('Lightbulb')+countLights(list)+' 盏灯开启':'暂无独立灯光';
 const doorSpot=s.room===5?'三联动门':s.room===6?'望向厨房':'';
 $('.hint').innerHTML=kitchenDoorView(s.spot)?'三联动门 · 点击门扇或门洞'+(s.kitchenOpen?'关门':'开门'):
   s.spot==='湿区门'?'点击门扇或门洞'+(s.bathOpen?'关门':'开门'):
   doorSpot&&s.central?btn(ico('DoorOpen')+'查看推拉门'+chev,'spot:'+doorSpot):
   s.spot==='餐边柜'?'点击柜门或抽屉开合':
   wardrobeViews[s.spot]?'柜深 '+Math.round(wardrobe.depth*100)+' cm · 通道 '+Math.round(wardrobe.aisle*100)+' cm':
   s.spot===archSpot?'点击门扇或门洞'+(s.archOpen?'关门':'开门'):lightHint+(s.room>=0?' · 双击空白返回':'');
 $('footer').innerHTML='<small>光照</small>'+options(skies,'sky',s.mode)+div+'<small>场景</small>'+options(['观影','晚安','全关','回家','离家'],'scene',s.scene,'scene')+masterLights();
 $('aside').hidden=!s.panel;
 display.dataset.sky=s.mode;
 $('#sideHead').innerHTML=row('<div><small>'+(s.room<0?'全屋':'当前房间')+'</small><h2>'+(s.room<0?'全屋设备':curr.name)+'</h2></div>',btn(icon(curr.icon),'room:-1','','返回全屋'))+'<small>'+air(curr)+'　空气 <span class="good">优</span>　AQI 27</small>';
 $('#tabs').innerHTML=options(allTabs(),'tab',s.tab);
}
function tile(ic,name,status,info,tab){return btn(row('<div class="line">'+icon(ic)+name+'</div>',chev)+'<b>'+status+'</b><small>'+info+'</small>','tab:'+tab,'tile')}
function overview(){
 if(s.room===10)return btn(line('Monitor','进入书房','花架旁的门洞直通书房')+chev,'room:2','room row');
 const {on:n,total,allOn}=lightSummary(lights),ac=acs.filter(a=>a.on).length;
 return '<div class="grid overview">'+
 tile('Lightbulb','灯光',n+'<span>/'+total+' 路</span>',n===0?'全部关闭':allOn?'全部可用灯已开启':'部分灯光开启','灯光')+
 tile('Snowflake','空调',ac+'<span>/'+acs.length+' 台</span>',ac?ac+' 台运行中':'全部关闭','空调')+
 tile('Bot','清洁洗护',s.vac,'电量 70% · '+(s.vac==='充电中'?'基站':'主卧'),'清洁')+
 tile('ShieldCheck','安防监控',s.armed?'已布防':'无报警','6/6 传感器在线 · 已锁','安防')+'</div>'+
 row('<h3>房间</h3>','<small>点击进入房间控制</small>','section')+
 rooms.map(r=>btn(line(r.icon,r.name,r.id===10?'花架 · 直通书房':'灯光 '+countLights(lamps(r.id))+(acByRoom[r.id]?' · 空调'+(acByRoom[r.id].on?acByRoom[r.id].temp+'°C':'已关'):'')+(r.id===0?' · 室温 '+r.temp+'°C':r.id===1?' · '+s.vac:r.id===2?' · 主机'+(appliances[4].on?'开机':'关闭'):r.id===3?' · 台扇'+(appliances[5].on?'开启':'关闭'):r.extra?' · '+r.extra:'')), 'room:'+r.id,'room row').replace('</button>',chev+'</button>')).join('')+
 btn(line('Zap','能源与耗材中心','电费 · 燃气 · 水费 · 设备功耗')+chev,'energy','room row');
}
function card(ic,title,body,extra=''){return '<section class="card">'+row(line(ic,title),extra)+body+'</section>'}
function device(n,content,note=''){return '<div class="device">'+row('<span>'+n+'</span>',content)+(note?'<small>'+note+'</small>':'')+'</div>'}
function roomLightStatus(list){
 return '<i class="dot'+(lightSummary(list).on?' lit':'')+'"></i>'+countLights(list)+' 路灯光';
}
function roomTools(){
 if(s.room<0)return '';
 const l=lamps(s.room);
 const doorControl=(name,open,op,info='')=>device(name,btn(open?'关门':'开门',op,'action'),info+(open?'已打开':'已关闭'));
 const details=wardrobeViews[s.spot]?device('货架衣柜',wardrobeRacks.length+' 组',
   '俯视图左侧宽 '+Math.round(wardrobeRacks[0].width*100)+' cm，上下各宽 '+Math.round(wardrobeRacks[1].width*100)+' cm'):
   s.room===5||s.room===6?doorControl('三联动玻璃门',s.kitchenOpen,'kitchenDoor','门洞 '+Math.round(kitchenOpening.width*100)+' cm · '):
   s.room===7?doorControl('湿区平开门',s.bathOpen,'bathDoor'):
   s.room===9?doorControl(archSpot,s.archOpen,'archDoor',
     '门扇 '+Math.round(balconyArch.leafWidth*100)+' × '+Math.round(balconyArch.leafHeight*100)+' cm · '):'';
 const tv=s.spot==='电视墙'?device('电视',btn(appliances[0].on?'关闭电视':'打开电视','app:0','action')):'';
 const seat=s.room===3?device('显示办公椅','<button type="button" class="switch'+(s.studyChair?' on':'')+'" role="switch" aria-checked="'+s.studyChair+'" aria-label="显示办公椅" data-do="seat"></button>'):'';
 return '<div class="caps">'+(l.length?'<span id="room-lights">'+roomLightStatus(l)+'</span>':'')+(acByRoom[s.room]?'<span><i class="dot'+(acByRoom[s.room].on?' ok':'')+'"></i>空调'+(acByRoom[s.room].on?'运行中':'已关')+'</span>':'')+'</div>'+
 (views[s.room]?card('Scan',env(s.room).name+'视角','<div class="chips">'+options(['全景',...Object.keys(views[s.room])],'spot',s.spot)+'</div>'+seat+details+tv):'');
}
function lightControl(l){
 const on=brightness(l)>0;
 return '<small class="'+(on?'gold':'')+'">'+(on?l.value+'%':'已关闭')+'</small>'+
  '<button type="button" class="switch'+(on?' on':'')+'" role="switch" aria-checked="'+on+'" aria-label="'+l.name+'" title="'+(on?'关闭':'开启')+l.name+'" data-do="light:'+l.id+'"></button>';
}
function lightPane(){
 return (s.room<0?row(btn('全部开启','lamps:on','action'),btn('全部关闭','lamps:off','action'),'section'):'')+
 (s.room<0?rooms.map(r=>r.id):[s.room]).map(id=>{
  const roomLights=lamps(id);
  if(!roomLights.length)return '';
  return card('Lightbulb',env(id).name+'灯光',roomLights.map(l=>
   device(l.name,l.offline?'<small>离线</small>':'<div class="light-control" id="lv'+l.id+'">'+lightControl(l)+'</div>',l.room===7?'同步调节拱窗吊灯和镜后灯':'')+
   (l.offline?'':'<input aria-label="'+l.name+'亮度" type="range" min="0" max="100" value="'+l.value+'" data-id="'+l.id+'">')
   ).join(''),'<small id="room-count'+id+'">'+countLights(roomLights)+' 路开启</small>')
 }).join('')
}
function acPane(){
 return acs.filter(a=>s.room<0||s.room===a.room).map(a=>card('Snowflake',env(a.room).name+'空调',
 '<small>室温 '+env(a.room).temp+'°C · '+(a.on?a.mode+'中':'已关闭')+'</small>'+
 row(btn('−','degree:'+a.room+':-1','action','调低一度'),'<div class="temp">'+a.temp+'°C</div>'+btn('+','degree:'+a.room+':1','action','调高一度'),'section')+
 '<div class="chips">'+options(['制冷','制热','除湿','送风'],'condition:'+a.room,a.mode)+'</div>'+
 '<div class="section">风速</div><div class="chips">'+options(['自动','低','中','高'],'fan:'+a.room,a.fan)+'</div>',toggle('ac:'+a.room,a.on))).join('');
}
function appPane(){return appliances.filter(a=>byRoom(s.room,a.room)).map(a=>card(a.icon,a.name,'<small>'+env(a.room).name+' · '+(a.on?'已开启':'已关闭')+'</small>',toggle('app:'+a.id,a.on))).join('')}
function cleanPane(){return card('Bot','扫地机器人','<small>'+(s.vac==='充电中'?'基站':'主卧')+' · 电量 70%</small><div class="section"><h2>'+s.vac+'</h2></div><progress value="70" max="100"></progress><div class="chips">'+btn(s.vac==='清扫中'?'暂停清扫':'开始清扫','vac')+btn('返回充电','dock')+'</div>','<span class="good">在线</span>')+card('Waves','洗衣机','<small>生活阳台 · '+(appliances[12].on?'洗涤中':'待机')+'</small>',toggle('app:12',appliances[12].on))+card('BatteryCharging','耗材剩余寿命',durability()+btn('查看能源与耗材','energy','action big'))}
function durability(){return ['主刷','边刷','滤网','拖布'].map((k,i)=>device(k,[78,64,48,81][i]+'%')+'<progress max="100" value="'+[78,64,48,81][i]+'"></progress>').join('')}
function securePane(){
 return card('Camera','摄像头',line('Video','餐厅摄像机','模型模拟画面 · 未接入真实设备')+btn(ico('Play')+'查看模拟画面','camera','action big'),'<span class="good">演示</span>')+
 card('ShieldCheck','安防模式',device('离家布防',toggle('arm',s.armed))+device('入户门锁','<span class="good">已上锁</span>'))+
 [['生活阳台','水浸传感器','干燥正常'],['主卧','人在传感器','无人'],['卫生间','水浸传感器','干燥正常'],['书房','人在传感器','无人'],['厨房','燃气传感器','正常'],['入户门','门窗传感器','已闭合']].map(([a,b,c])=>card('ShieldCheck',a,device(b,'<span class="good">'+c+'</span>'))).join('')
}
function network(){return card('Wifi','家庭网络',device('无线网络','<span class="good">正常</span>')+device('接入设备','34 台')+device('下载 / 上传','32.8 / 4.7 Mbps')+device('网络延迟','17 ms'))+card('Grid2x2','智能网关',device('米家蓝牙网关','模拟在线')+device('Zigbee 网关','模拟在线')+device('离线设备',lightSummary(lights).offline+' 路灯光')+btn('数据来源','about','action big'))}
function render(reset=false){
 const y=reset?0:cont.scrollTop;
 if(!allTabs().includes(s.tab))s.tab=allTabs()[0];
 chrome();
 cont.innerHTML=roomTools()+({'概览':overview,'灯光':lightPane,'空调':acPane,'家电':appPane,'清洁':cleanPane,'安防':securePane,'网络':network}[s.tab]||overview)()+'<small>全屋 3D 看板　·　本地模拟数据</small>';
 cont.scrollTop=y;view?.update(sky)
}
function choose(id){
 s.room=id;s.spot='全景';s.tab=id<0?'概览':'灯光';s.view='等轴';render(true);view?.fly()
}
function scene(k){
 s.scene=k;
 for(const l of lights){
   let value=0;
   if(k==='观影'&&[1,5,6,7,8,9,10,11].includes(l.id))value=l.id===1?20:55;
   if(k==='晚安'&&[4,6,8].includes(l.id))value=12;
   if(k==='回家'&&[0,1,2,4,14,15,16,18].includes(l.id))value=85;
   setBrightness(l,value);
 }
 appliances[0].on=k==='观影';appliances[4].on=k==='观影';
 if(k==='离家'||k==='全关'){acs.forEach(a=>a.on=false);appliances.forEach(a=>a.on=false);if(k==='离家')s.vac='清扫中'}
 if(k==='离家'||k==='回家')s.armed=k==='离家';
 toast({'观影':'观影模式 · 电视已开启，灯光已调暗','晚安':'晚安模式 · 保留低亮度夜灯','全关':'灯光、空调和家电已关闭','回家':'回家模式 · 玄关与公共区已点亮','离家':'离家模式 · 关闭设备并布防'}[k])
}
const metrics=values=>'<div class="metrics">'+values.map(([k,v])=>'<div class="metric"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
function dialog(label,title,content){
 $('#modal').innerHTML=row('<div><small>'+label+'</small><h2>'+title+'</h2></div>',btn(ico('X'),'close','','关闭'),'modalHead')+'<div class="modalBody">'+content+'</div>';
 if(!modal.open)modal.showModal()
}
function energyCenter(){
 const series=[9,6,5,7,6,6,4,6,7,7,6,5,11,7,8,6,7,6,5,10,8,6,10,8];
 const today=new Date(),days=month?new Date(today.getFullYear(),today.getMonth()-month+1,0).getDate():Math.max(1,today.getDate()-1);
 const data=Array.from({length:days},(_,i)=>month?4+(i*7+month*2)%8:series[i%series.length]);
 const sum=data.reduce((a,b)=>a+b,0),avg=sum/data.length,peak=Math.max(...data),n=new Date();
 const date=new Date(n.getFullYear(),n.getMonth()-month,1);
 const total=acs.filter(a=>a.on).length*625+3,watts=appliances[4].on?143:2;
 const bars=data.map((v,i)=>'<button class="bar '+(v===peak?'peak':'')+'" aria-label="'+(i+1)+'日 · '+v+' kWh" style="height:'+v/15*100+'%">'+(i===0||i===data.length-1||(i+1)%5===0&&i<data.length-2?'<span>'+(i+1)+'</span>':'')+'</button>').join('');
 dialog('水电气账单　·　家电功耗　·　滤芯寿命　/　模拟数据','能源与耗材中心',
 '<h3>国网用电</h3>'+metrics([['账户余额','¥175.36'],['当月电费','¥'+(sum*.39).toFixed(2)],['最近日用量',data.at(-1)+' kWh'],['本年累计','410 kWh']])+
 '<section class="card">'+row('<div><small>'+date.getFullYear()+'年'+(date.getMonth()+1)+'月 累计用电</small><h2>'+sum+' kWh</h2></div>','<div class="segments">'+[0,1,2].map(i=>btn(i?((n.getMonth()+12-i)%12+1)+'月':'本月','month:'+i,i===month?'active':'')).join('')+'</div>')+
 '<small>已统计 '+data.length+' 天　日均 '+avg.toFixed(1)+' kWh　最高 '+peak+' kWh</small><div class="chart">'+bars+'<div class="mean" style="bottom:'+avg/15*100+'%">日均 '+avg.toFixed(1)+'</div></div></section>'+
 '<h3>燃气与自来水</h3><div class="grid">'+card('Wind','燃气',device('账户余额','¥27.34')+device('本月用气','14 m³')+device('今年累计','70.9 m³'))+card('Droplets','自来水',device('账户余额','¥77.00')+device('本月用水','5.04 m³')+device('当前水价','¥3.00/m³'))+'</div>'+
 '<h3>实时功率与设备用电</h3>'+metrics([['空调合计',total+' W'],['智能插座','39 W'],['主机功耗',watts+' W'],['当前合计',total+39+watts+' W']])+
 '<div class="grid">'+card('Bot','扫地机累计清扫',device('清扫面积','6636 m²')+device('清扫时间','150.3 小时'))+card('BatteryCharging','耗材寿命',durability())+'</div>')
}
function act(op,n,arg){
 const i=Number(n);let reset=false;
 switch(op){
 case 'room':return choose(i);
 case 'bathDoor':s.bathOpen=!s.bathOpen;break;
 case 'archDoor':s.archOpen=!s.archOpen;break;
 case 'kitchenDoor':s.kitchenOpen=!s.kitchenOpen;break;
 case 'seat':s.studyChair=!s.studyChair;break;
 case 'spot':s.spot=n;s.view='等轴';view?.fly();break;
 case 'view':s.view=n;s.spot='全景';view?.fly();break;
 case 'reset':s.spot='全景';s.view='等轴';view?.fly();break;
 case 'panel':if(s.central){s.central=false;s.panel=true}else s.panel=!s.panel;break;
 case 'central':s.central=!s.central;break;
 case 'dragMode':s.pan=!s.pan;return syncDragMode();
 case 'tags':s.tags=!s.tags;break;
 case 'sky':s.mode=n;syncTime();break;
 case 'scene':scene(n);break;
 case 'global':s.room=-1;s.view='等轴';s.spot='全景';s.panel=true;view?.fly();
 case 'tab':if(n===energy){month=0;return energyCenter()}s.tab=n;reset=true;break;
 case 'light':{
  const l=lights[i];
  if(l.offline)return toast(l.name+' · 设备离线');
  clearToast();toggleLight(l);s.scene='';break
 }
 case 'lamps':{
  setAllLights(lights,n==='on');s.scene='';
  const {on,total,offline}=lightSummary(lights);
  toast((n==='on'?on+' 路灯已点亮':(total-offline)+' 路灯已关闭')+(offline?' · 已跳过 '+offline+' 路离线灯':''));
  break
 }
 case 'app':appliances[i].on=!appliances[i].on;s.scene='';break;
 case 'ac':acByRoom[i].on=!acByRoom[i].on;s.scene='';break;
 case 'degree':s.scene='';acByRoom[i].temp=Math.max(16,Math.min(30,acByRoom[i].temp+Number(arg)));acByRoom[i].on=true;break;
 case 'condition':s.scene='';acByRoom[i].mode=arg;acByRoom[i].on=true;break;
 case 'fan':acByRoom[i].fan=arg;break;
 case 'vac':s.vac=s.vac==='清扫中'?'已暂停':'清扫中';break;
 case 'dock':s.vac='充电中';break;
 case 'arm':s.armed=!s.armed;break;
 case 'month':month=i;return energyCenter();
 case 'energy':month=0;return energyCenter();
 case 'close':return modal.close();
 case 'camera':if(!view)return toast('模拟画面需要启用 WebGL 2');return dialog('安防监控　/　虚拟摄像机','餐厅摄像机','<div class="camera"><img alt="餐厅模型视角" src="'+view.roomCamera()+'"><span>模拟画面 · '+new Date().toLocaleTimeString()+'</span></div>'+btn('刷新画面','camera','action big'));
 case 'about':return dialog('我的家　/　3D 智能看板','本地演示','<p>户型按原图 8.4 米 × 11.8 米的标注轴线绘制，主卧阳台进深按图估算。打开全屋俯视可核对尺寸。墙高、家具和设备为示意。设备、环境、能耗与安防均为模拟数据，仅在当前页面生效，刷新后恢复默认。未连接米家或 Home Assistant。</p><p>工具栏显示当前拖动模式，点击「旋转」或「平移」即可切换。单指或鼠标左键拖动画面，双指或滚轮缩放。右键拖动或按住 Shift 用左键拖动可随时平移。点击房间看近景，双击画布返回全屋。点击指南针复位，按 Esc 退出中控。</p>');
 default:return;
 }
 render(reset)
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act(...b.dataset.do.split(':'));if(e.target===modal){const r=modal.getBoundingClientRect();if(e.x<r.left||e.x>r.right||e.y<r.top||e.y>r.bottom)modal.close()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){if(s.central)act('central');else if(s.room>=0)choose(-1)}});
cont.addEventListener('input',e=>{
 if(!e.target.matches('input[type=range]'))return;
 const l=lights[e.target.dataset.id],wasOn=brightness(l)>0;
 setBrightness(l,e.target.valueAsNumber);
 clearToast();
 // Preserve the live range input and its pointer capture / keyboard focus.
 $('#lv'+l.id).innerHTML=lightControl(l);
 if(wasOn!==(brightness(l)>0)||s.scene){
  s.scene='';
  chrome();
  const list=lamps(l.room);
  if(s.room>=0)$('#room-lights').innerHTML=roomLightStatus(list);
  $('#room-count'+l.room).textContent=countLights(list)+' 路开启';
 }
 view?.update(sky)
});
const initialSpot=new URLSearchParams(location.search).get('spot');
if(initialSpot==='fish'){
 Object.assign(s,{room:0,spot:'鱼缸',tab:'家电'});
}else if(initialSpot==='tv'){
 Object.assign(s,{room:0,spot:'电视墙',tab:'灯光'});
 appliances[0].on=true;
}else if(initialSpot==='dry'){
 Object.assign(s,{room:7,spot:'干区入口',tab:'灯光'});
}else if(initialSpot==='bath-door'){
 Object.assign(s,{room:7,spot:'湿区门',tab:'灯光',bathOpen:false});
}else if(initialSpot==='vanity'){
 Object.assign(s,{room:7,spot:'洗漱台',tab:'灯光'});
}else if(initialSpot==='shower'){
 Object.assign(s,{room:7,spot:'淋浴区',tab:'灯光'});
}else if(initialSpot==='bedroom'){
 Object.assign(s,{room:3,spot:'整墙柜',tab:'灯光'});
}else if(initialSpot==='kitchen'){
 Object.assign(s,{room:5,spot:'冰箱地柜',tab:'灯光'});
}else if(initialSpot==='entry-kitchen'){
 Object.assign(s,{room:6,spot:'望向厨房',tab:'灯光'});
}else if(initialSpot==='kitchen-entry'){
 Object.assign(s,{room:5,spot:'三联动门',tab:'灯光'});
}else if(initialSpot==='utility'){
 Object.assign(s,{room:8,spot:'全景',tab:'灯光'});
}else if(initialSpot==='laundry'){
 Object.assign(s,{room:8,spot:'洗衣台',tab:'家电'});
}else if(initialSpot==='arch'){
 Object.assign(s,{room:9,spot:archSpot,tab:'灯光'});
}else if(initialSpot==='wardrobe'){
 Object.assign(s,{room:9,spot:'货架衣柜',tab:'灯光'});
}else if(initialSpot==='master-balcony'){
 Object.assign(s,{room:9,spot:'全景',tab:'灯光'});
}else if(initialSpot==='study-balcony'){
 Object.assign(s,{room:10,spot:'全景',tab:'概览'});
}else if(initialSpot==='sideboard'){
 Object.assign(s,{room:4,spot:'餐边柜',tab:'灯光'});
}
// Start the whole-home view in control mode, keeping room links with their panels.
s.central=s.room<0;
render();
try{view=makeView(display,choose,act);view?.update(sky)}catch(err){console.error(err);$('.labels').innerHTML='<p style="padding:25% 5%;text-align:center">3D 视图加载失败，请启用浏览器 WebGL 2 后刷新。</p>'}
