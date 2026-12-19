import * as T from 'three'
import {add,box,cylinder,group,screw,tau,tube} from './fan-geometry.js'
import {assembly,cameraLayout,hoop,label,lathe,partsList} from './countertop.js'

const parts=partsList([
 ['cap','投料蓋','小蓋嵌在杯蓋中央。透明杯壁下方的凸緣限制插入深度。',[0,265,0],[18,407,10],[29,25]],
 ['lid','杯蓋','杯口內側的彈性唇邊讓杯蓋貼合。往右看，可以找到方便掀起的拉片。',[0,204,0],[-51,387,37],[-18,-24]],
 ['jar','攪拌杯','杯身從上往下收窄，內側的縱向凸筋打亂旋轉的液流。壺嘴與把手位在相對兩側。',[0,158,0],[114,298,8],[-22,17]],
 ['seal','密封圈','環形橡膠墊夾在杯口底緣和刀座之間，封住兩者的接縫。',[0,124,0],[-34,190,32],[18,32]],
 ['blade','刀片與刀座','上下彎折的刀翼鎖在短軸上。翻到底部，能看見和下方驅動接頭咬合的六個齒。',[0,69,0],[19,208,12],[28,17]],
 ['socket','杯座鎖環','鎖環托住刀座和密封圈。從中央圓孔可以看到穿過鎖環的傳動接頭。',[0,21,0],[42,169,43],[-24,28]],
 ['coupler','驅動接頭','馬達軸帶動下接頭，凸齒推動刀座底下的齒。試試「刀片不轉」，看兩排齒之間多出的空隙。',[0,0,0],[-16,150,20],[17,26]],
 ['case','馬達外殼','外殼上方的圓形承座支撐攪拌杯。沿著下緣找一圈散熱槽。',[0,-48,0],[-62,86,48],[-19,19]],
 ['keys','速度按鍵','三個按鍵控制停止、低速和高速。按下其中一顆，其他按鍵就會彈起。',[0,-48,180],[19,68,98],[-18,12]],
 ['field','定子與線圈','固定的鐵芯與兩側銅線圈環繞轉子。從上面看，中間留有讓轉子通過的孔。',[0,-190,0],[-45,75,13],[16,29]],
 ['rotor','轉子與馬達軸','通電後轉子帶動中央的長軸。上端接到驅動接頭，下端連著散熱葉輪。',[0,-330,0],[16,97,8],[24,15]],
 ['floor','底板與腳墊','底板固定馬達座。翻到底面，四個橡膠腳墊分布在螺絲孔外側。',[0,-385,0],[-36,12,59],[-32,-33]]
])

export const blender={
 parts,specs:['ATLAS B12','莓果紅','雙速'],reach:270,
 panel:'點選按鍵試轉',guide:'傳動以慢速示意',
 anchors:{socket:[61,170,0],blade:[-28,212,11],coupler:[-11,143,19],rotor:[13,89,19],field:[-41,80,13],seal:[-48,190,0]},
 ...cameraLayout({
  views:[
   ['立體',-22,13,1,203,0,'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10'],
   ['正面',0,4,1,207,0,'M4 4h13l-2 10H7ZM7 17h8l2 5H5ZM8 1h5M17 6h4l-1 5h-4'],
   ['握把',66,15,1,205,0,'M3 4h12l-2 13H5ZM15 6h6l-1 7-6 1M5 21h8'],
   ['背面',180,12,1,203,0,'M5 3h14l-2 11H7ZM7 17h10l2 5H5ZM10 19h4'],
   ['面板',-8,11,3,71,90,'M3 6h18v12H3ZM7 10v4m5-4v4m5-4v4']
  ],
  section:[-12,11,150],run:[-8,7,203,6],close:[-7,6,151],explode:[-35,10,145],
  fullSize:[302,462],openSize:[520,1150],detailSize:[238,211],closeSize:[163,126]
 }),
 create:(scene,yaw)=>assembly(scene,yaw,parts,81,build)
}

// The same tapered glass wall carries the graduation marks and the pouring lip.
function pitcher(g,m){
 const glass=m.material('glass',0x92b7bb,16),rim=m.material('edge',0x95b6bc,2)
 function lip(mesh){
  const geo=mesh.geometry,p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
   if(x<0)p.setX(i,x-16*Math.exp(-z*z/338)*T.MathUtils.smoothstep(y,342,381))
  }
  geo.computeVertexNormals()
 }
 const jug=lathe(g.jar,glass,[[44,191],[48,191],[53,196],[54,202],[57,238],[64,295],[77,365],[80,376],[80,381],[78,383],[75,383],[74,380],[73,368],[60,296],[53,239],[49,202],[46,198],[42,197],[44,191]],m.cut,120)
 lip(jug)
 lip(lathe(g.jar,rim,[[79,378],[80,380],[80,382],[78,383],[75,383],[74,381],[75,380],[79,378]],m.cut,120))
 lathe(g.jar,rim,[[44,192],[51,192],[53,196],[53,202],[49,202],[44,192]],m.cut)
 for(let i=0;i<12;i++){
  const rib=group(g.jar)
  rib.rotation.y=tau*(i+.5)/12
  const flute=add(rib,tube([[0,202,51],[0,234,54],[0,295,61],[0,340,69],[0,363,73]],2.1,36),glass)
  flute.userData.slice=true
 }
 const path=[[70,347,0],[95,347,0],[116,338,0],[117,307,0],[108,252,0],[97,233,0],[58,218,0]]
 const handle=add(g.jar,tube(path,10,66,20),glass)
 handle.scale.z=1.48
 for(const z of [-12,12])add(g.jar,tube(path.map(([x,y])=>[x,y,z]),1.65,66),rim)
 for(const [x,y] of [[72,347],[57,218]])box(g.jar,rim,[9,28,31],4,x,y,0).rotation.z=-.145
 const scale=m.decal(260,900,c=>{
  c.fillStyle='#233d49';c.font='bold 55px sans-serif'
  c.fillText('ml',100,44)
  for(let i=0;i<=10;i++){
   const y=104+i*72
   if(i%2===0)c.fillText(String(1200-i*100),92,y)
   c.fillRect(i%2?215:188,y-4,i%2?32:59,8)
  }
 })
 const marks=add(g.jar,new T.CylinderGeometry(76,57,132,24,1,true,-.24,.48),scale,0,293)
 marks.userData.slice=true
 // Compression seal and stepped lid with a removable translucent plug.
 lathe(g.lid,m.dark,[[24,381],[68,381],[72,375],[74,375],[74,382],[81,383],[82,387],[80,392],[60,395],[34,395],[30,400],[24,400],[24,381]],m.cut)
 box(g.lid,m.dark,[29,8,29],3,78,387,0)
 lathe(g.lid,m.red,[[32,394],[64,394],[64,396],[31,397],[32,394]],m.cut)
 lathe(g.cap,glass,[[0,368],[19,368],[23,395],[23,400],[28,400],[29,408],[27,412],[0,412]])
 hoop(g.cap,rim,27,405,1.4)
 cylinder(g.cap,m.steel,19,2,0,412,0,'y')
 lathe(g.seal,m.black,[[40,187],[52,187],[52,191],[40,191],[40,187]],m.cut)
 lathe(g.socket,m.dark,[[35,142],[58,142],[61,146],[62,180],[60,189],[53,192],[53,184],[32,180],[30,179],[30,145],[35,142]],m.cut)
 lathe(g.socket,m.chrome,[[60,151],[62,151],[62,157],[60,157],[60,151]],m.cut)
 for(let i=0;i<48;i++){
  const rib=group(g.socket)
  rib.rotation.y=tau*i/48
  box(rib,m.dark,[3,22,3],1.3,0,172,61.5).userData.slice=true
 }
}

function blades(g,m){
 lathe(g.blade,m.steel,[[0,181],[49,181],[52,183],[52,187],[0,187]],m.cut)
 lathe(g.blade,m.zinc,[[7,163],[14,163],[19,181],[18,189],[16,194],[7,194],[7,163]],m.cut)
 const spindle=group(g.blade)
 cylinder(spindle,m.chrome,6,49,0,181,0,'y')
 cylinder(spindle,m.chrome,10,8,0,198,0,'y')
 cylinder(spindle,m.zinc,7.5,6,0,205,0,'y',6)
 for(let i=0;i<4;i++){
  const root=group(spindle,0,i%2?197:202,0)
  root.rotation.y=tau*i/4+.33
  const h=i%2?4:23
  // A bent stainless wing with a thin ground bevel along the leading edge.
  const rows=[[5,0,9],[19,0,9],[30,h*.46,7],[39,h,2]]
  for(const bevel of [false,true]){
   const points=[]
   for(const [r,y,w] of rows)points.push(r,y,bevel?w-1:-w,r,y+(bevel?.6:0),bevel?w+1:w-1)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7])
   geo.computeVertexNormals()
   add(root,geo,bevel?m.chrome:m.steel).rotation.x=-.22
  }
 }
 cylinder(spindle,m.teal,25,6,0,162,0,'y')
 const drive=group(g.coupler)
 cylinder(drive,m.zinc,14,12,0,133,0,'y')
 cylinder(drive,m.brass,25,6,0,140,0,'y')
 for(let i=0;i<3;i++){
  const index=group(drive)
  index.rotation.y=i*tau/3
  box(index,m.zinc,[4,4,1],.45,0,140,25)
 }
 const teeth=[]
 for(let i=0;i<6;i++){
  const upper=group(spindle),lower=group(drive)
  upper.rotation.y=i*tau/6
  lower.rotation.y=upper.rotation.y+tau/12
  box(upper,m.teal,[8.8,9,11],1.2,0,154.5,18.8)
  const tooth=group(lower,0,143,0)
  box(tooth,m.gold,[8.8,12,11],1.2,0,6,18.8)
  teeth.push(tooth)
 }
 return {spindle,drive,teeth}
}

function housing(g,m){
 const body=g.case
 lathe(body,m.red,[[77,15],[83,15],[86,21],[86,30],[84,36],[81,41],[79,49],[77,85],[74,101],[67,114],[61,119],[60,135],[62,138],[61,142],[28,142],[28,135],[54,133],[56,116],[66,100],[71,83],[75,45],[81,25],[77,15]],m.cut)
 for(const [r,y,h] of [[86,18,5],[85.4,31,2],[79,46,2],[61.7,130,4],[62,138,3]]){
  lathe(body,m.chrome,[[r-1,y],[r+.8,y],[r+1,y+h-.5],[r,y+h],[r-1,y+h],[r-1,y]],m.cut)
 }
 for(let i=0;i<48;i++){
  const vent=group(body)
  vent.rotation.y=i*tau/48
  box(vent,m.black,[6,4,1.2],.55,0,26.5,86).userData.slice=true
 }
 const brand=m.decal(620,164,c=>{
  c.fillStyle='#fff6dc';c.font='bold 108px sans-serif'
  c.fillText('A T L A S',310,82)
 })
 const decal=label(body,brand,75.9,98,46,12)
 decal.rotation.x=-.25
 decal.userData.slice=true
 const panel=group(g.keys,0,67,76)
 panel.rotation.x=-.08
 box(panel,m.chrome,[91,35,10],4,0,0,-1)
 box(panel,m.cream,[87,31,8],3,0,0,2)
 const keys=[m.keys[0],m.ivory,m.ivory].map((color,i)=>{
  const key=group(panel,(i-1)*26)
  box(key,m.black,[24,22,4],2,0,0,7)
  const button=box(key,color,[21,19,11],2.5,0,0,11)
  const legend=m.decal(128,128,c=>{
   c.fillStyle='#2c3740';c.font='bold 89px sans-serif';c.fillText(['0','I','II'][i],64,68)
  })
  const mark=add(key,new T.PlaneGeometry(15,15),legend,0,0,16.6)
  button.userData.speed=mark.userData.speed=i
  return key
 })
 lathe(g.floor,m.dark,[[0,6],[75,6],[82,8],[83,12],[83,15],[0,15]],m.cut)
 for(let i=0;i<4;i++){
  const a=tau*(i+.5)/4,x=Math.sin(a),z=Math.cos(a)
  cylinder(g.floor,m.black,10,7,x*65,3.5,z*65,'y').userData.slice=true
  const fastener=screw(g.floor,m,x*46,6,z*46)
  fastener.rotation.x=Math.PI/2
  fastener.traverse(mesh=>{if(mesh.isMesh)mesh.userData.slice=true})
 }
 panel.traverse(mesh=>{if(mesh.isMesh)mesh.userData.slice=true})
 return keys
}

function motor(g,m){
 const rotor=group(g.rotor),brushes=[]
 cylinder(rotor,m.steel,6,115,0,79,0,'y')
 cylinder(rotor,m.zinc,24,47,0,78,0,'y')
 for(let i=0;i<14;i++){
  const turn=group(rotor)
  turn.rotation.y=i*tau/14
  box(turn,m.steel,[6,45,4],1,0,78,23).rotation.z=.08
  box(turn,m.copper,[4.3,15,3],.5,0,40,11.5)
  add(turn,tube([[0,52,12],[0,49,19],[0,53,23],[4,100,23],[5,106,19],[7,106,10]],1.9,24),m.copper)
 }
 for(let i=0;i<10;i++){
  const vane=group(rotor)
  vane.rotation.y=tau*i/10
  box(vane,m.teal,[12,3,23],1,0,119,19).rotation.z=.36
 }
 cylinder(rotor,m.dark,12,9,0,119,0,'y')
 lathe(g.field,m.zinc,[[35,57],[58,57],[58,98],[35,98],[35,57]],m.cut)
 for(const sign of [-1,1]){
  const pole=group(g.field,sign*44,78)
  box(pole,m.zinc,[24,51,30],4,0,0,0)
  for(let i=0;i<9;i++){
   const loop=new T.TorusGeometry(22,2.35,10,42)
   const wire=add(pole,loop,m.copper,(i-4)*3.6)
   wire.scale.set(1,1.24,.77)
   wire.rotation.y=Math.PI/2
  }
  const brush=group(g.field)
  brushes.push({brush,sign})
  box(brush,m.black,[28,12,17],2,sign*29,40,0)
  box(brush,m.gold,[12,14,19],1,sign*43,40,0)
 }
 return {rotor,brushes}
}

function build(g,m){
 m.red=m.material('berry',0xac2734,12)
 pitcher(g,m)
 const {spindle,drive,teeth}=blades(g,m)
 const {rotor,brushes}=motor(g,m),keys=housing(g,m)
 let speed=0,angle=0,blade=0,wear=0
 function animate(dt,state){
  speed=T.MathUtils.damp(speed,[0,3.4,6.8][state.speed],6,dt)
  if(!state.speed&&speed<.01)speed=0
  angle+=speed*dt
  // Keep the jar stationary once the lower teeth are too short to engage.
  // Before re-engaging, align it with the nearest gap between the six teeth.
  const period=tau/6
  if(state.fault){
   wear=Math.min(1,wear+dt*4)
   if(wear<.67)blade+=speed*dt
  }else{
   const delta=angle-blade
   const offset=delta-period*Math.round(delta/period)
   blade+=offset*(wear>.67?1-Math.exp(-22*dt):1)
   wear=Math.max(0,wear-dt*3)
  }
  for(const [i,key] of keys.entries())key.position.z=T.MathUtils.damp(key.position.z,state.speed===i?-5:0,16,dt)
  return speed>0||state.speed>0||wear>0
 }
 function pose(state,view,spread){
  for(const {brush,sign} of brushes)brush.position.x=sign*20*Math.min(1,spread*9)
  if(!state.running&&!view.run)speed=angle=blade=wear=0
  const settle=turn=>turn+(tau-turn%tau)%tau*(1-view.run)
  rotor.rotation.y=drive.rotation.y=settle(angle)
  spindle.rotation.y=settle(blade)
  for(const tooth of teeth)tooth.scale.y=1-.93*wear*view.run
  if(!state.running&&!view.run)keys.forEach((key,i)=>key.position.z=i===0?-5:0)
 }
 const joint={radius:32,center:point=>point.set(0,151,12)}
 return {animate,pose,joint}
}
