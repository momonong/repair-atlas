import * as T from 'three'
import {add,box,cylinder,group,ring,screw,tau,tube} from './fan-geometry.js'
import {assembly,cameraLayout,hoop,label,lathe,partsList} from './countertop.js'

const parts=partsList([
 ['lid','鉸鏈壺蓋','壺蓋合上時，蒸氣能沿導管抵達溫控開關。看左邊的密封邊和右邊的轉軸。',[0,237,0],[-26,226,27],[-26,22]],
 ['handle','隔熱握把','握把固定在壺身右側。上端的金屬軸支撐壺蓋，下端避開電源撥桿。',[83,0,0],[131,146,8],[32,14]],
 ['spout','壺嘴與濾網','導流槽將水集中到壺嘴。從上方看，靠壺身的一排細孔可攔住較大的水垢。',[-73,10,0],[-93,209,12],[-128,32]],
 ['body','雙層壺身','外殼包住不鏽鋼內膽。上方的捲邊接住壺蓋，底部開口和加熱盤密合。',[0,0,0],[-74,116,32],[-24,24]],
 ['pipe','蒸氣導管','上端的彎口收集蒸氣，管子穿過加熱盤旁邊，把熱帶到下方的感溫片。',[0,190,0],[49,164,1],[-32,9]],
 ['plate','加熱盤','壺底的金屬盤將下方電熱管的熱傳給水。沿外緣看，可以找到密封圈。',[0,-46,0],[-49,56,36],[30,-24]],
 ['heater','環形電熱管','電流通過時電熱管升溫。彎成環形的部分貼在金屬盤底下，兩端接到絕緣端子。',[0,-81,0],[-38,48,4],[28,-36]],
 ['switch','溫控開關','蒸氣加熱感溫片，讓接點跳開。看金色接片和壺外的撥桿如何一起移動。',[64,-111,0],[71,34,8],[-22,19]],
 ['collar','下殼與插座','下殼托住加熱組。翻到底面看中央的圓形插座，放回底座時會對準供電接頭。',[0,-156,0],[-32,37,69],[28,-35]],
 ['base','供電底座','中央的同心圓接頭對準壺底插座，壺身轉向時也能接合。底面有防滑腳墊。',[0,-208,0],[22,21,2],[29,29]]
])

export const kettle={
 parts,specs:['ATLAS K15','海霧藍','1.5 L'],reach:276,
 panel:'按下撥桿試煮',guide:'加熱時間與蒸氣流向為示意',
 anchors:{plate:[-56,55,0],heater:[-28,47,34],switch:[51,38,5],collar:[79,36,0],base:[-34,17,0],pipe:[49,78,0]},
 ...cameraLayout({
  views:[
   ['立體',-24,17,1,117,0,'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10'],
   ['正面',0,4,1,119,0,'M5 6h10l2 14H3ZM15 8q9-3 5 6l-3 2M8 3h4M3 22h14'],
   ['壺嘴',-87,24,1,119,0,'M4 7l2 13h12l2-13H4M7 7l5 5 5-5M10 3h4'],
   ['俯視',0,89,1,120,0,'M3 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0ZM19 9h3v6h-3M8 12h6'],
   ['開關',49,17,2.85,41,2,'M4 4h16v16H4ZM8 14l8-5m-8 5h8',87]
  ],
  section:[-8,6,56,8],run:[-6,5,119,4],close:[-9,4,212,-43],explode:[-16,10,138],
  fullSize:[317,300],openSize:[505,752],detailSize:[236,154],closeSize:[149,103]
 }),
 create:(scene,yaw)=>assembly(scene,yaw,parts,84,build)
}

function vessel(g,m){
 const enamel=m.material('sea',0x27677a,12)
 lathe(g.body,enamel,[[80,53],[84,54],[86,57],[87,63],[86,86],[83,120],[78,162],[71,201],[67,215],[65,217],[62,216],[65,201],[75,153],[82,81],[81,56],[80,53]],m.cut)
 lathe(g.body,m.steel,[[76,53],[80,53],[81,78],[77,122],[71,168],[61,212],[60,216],[62,218],[67,217],[67,219],[65,220],[60,220],[58,217],[59,212],[69,168],[75,122],[79,78],[78,57],[76,53]],m.cut)
 lathe(g.body,m.chrome,[[83,53],[85,53],[86,55],[86.6,58],[86.6,60],[85,60],[83,53]],m.cut)
 const badge=m.decal(640,226,c=>{
  c.fillStyle='#f7eedc';c.font='bold 108px sans-serif';c.fillText('A T L A S',320,68)
  c.font='500 50px sans-serif';c.fillText('K 1 5   /   1 . 5   L',320,169)
 })
 const brand=label(g.body,badge,87.5,86,50,18)
 brand.rotation.x=-.064
 brand.userData.slice=true
 // The enamel fascia follows the slope of the vessel.
 const scale=m.decal(200,804,c=>{
  c.fillStyle='#16333c';c.beginPath();c.roundRect(5,4,190,796,88);c.fill()
  c.lineWidth=7;c.strokeStyle='#bccecd';c.stroke()
  c.fillStyle='#e5e9de';c.font='bold 48px sans-serif'
  for(let i=0;i<=8;i++){
   const y=125+i*70
   c.fillRect(23,y,i%2?25:44,6)
   if(i%4===0)c.fillText((1.5-i/8).toFixed(1),123,y+4)
  }
 })
 const sight=label(g.body,scale,80,151,18,71)
 sight.rotation.x=-.142
 sight.userData.slice=true
 // Lid, release paddle and the hinge pin share a pivot at the handle.
 const hinge=group(g.lid,61,221),lid=group(hinge,-61,-221)
 lathe(lid,m.dark,[[0,217],[56,217],[59,218],[60,220],[65,220],[65,223],[62,225],[0,226]])
 lathe(lid,enamel,[[0,225],[63,223],[63,225],[60,227],[50,229],[28,231],[0,231]])
 hoop(lid,m.chrome,62.6,224,1.1)
 lathe(lid,m.dark,[[0,229],[19,229],[20,231],[17,234],[16,238],[23,241],[23,244],[21,246],[0,247]])
 hoop(lid,m.brass,20,243,1)
 cylinder(lid,m.ivory,17,1,0,246.6,0,'y')
 box(lid,m.dark,[32,10,26],4,61,222,0)
 cylinder(lid,m.zinc,5,34,65,222,0)
 screw(lid,m,65,222,17,3.5)
 const grip=[[63,207,0],[86,206,0],[122,196,0],[134,177,0],[130,142,0],[116,94,0],[102,80,0],[82,77,0]]
 add(g.handle,tube(grip,12.3,72,20),m.dark).scale.z=1.22
 add(g.handle,tube(grip.slice(1,-1).map(([x,y])=>[x,y,14]),1.25,56),m.brass)
 for(const [x,y,angle] of [[74,206,-.15],[89,77,.09]]){
  box(g.handle,m.dark,[26,26,35],7,x,y,0).rotation.z=angle
  box(g.handle,m.steel,[5,27,36],2,x-6,y,0).rotation.z=angle
  screw(g.handle,m,x+4,y,17.7)
 }
 // Open, folded metal pour channel. Its sides taper into the rolled lip.
 const positions=[],indices=[]
 for(let i=0;i<=20;i++){
  const t=i/20
  for(let j=0;j<=22;j++){
   const a=Math.PI*j/22
   positions.push(-64-47*t-4*Math.sin(a),213+10*t-(39-32*t)*Math.sin(a),Math.cos(a)*(26-12*t))
   const k=i*23+j
   if(i&&j)indices.push(k-24,k-1,k,k-24,k,k-23)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 add(g.spout,geo,m.steel)
 for(const s of [-1,1])add(g.spout,tube([[-64,213,26*s],[-85,217,21*s],[-111,223,14*s]],1.7),m.chrome)
 const rim=[]
 for(let j=positions.length-23*3;j<positions.length;j+=3)rim.push(positions.slice(j,j+3))
 add(g.spout,tube(rim,1.35),m.chrome)
 for(let j=-5;j<=5;j++)add(g.spout,tube([[-73,185+Math.abs(j)*3,j*4],[-72,209,j*4],[-72,214,j*4]],.7),m.zinc)
 return hinge
}

function lower(g,m){
 lathe(g.base,m.dark,[[0,3],[78,3],[82,4],[84,7],[84,14],[82,17],[71,19],[0,19]],m.cut)
 lathe(g.base,m.chrome,[[83,9],[84.5,9],[84.5,14],[83,14],[83,9]],m.cut)
 for(let i=0;i<4;i++){
  const a=i*tau/4+.75
  cylinder(g.base,m.black,9,3,65*Math.sin(a),1.5,65*Math.cos(a),'y').userData.slice=true
  const fastener=screw(g.base,m,48*Math.sin(a),3,48*Math.cos(a))
  fastener.rotation.x=Math.PI/2
  fastener.traverse(mesh=>{if(mesh.isMesh)mesh.userData.slice=true})
 }
 for(const [r,h,mat] of [[23,6,m.black],[17,9,m.brass],[13,12,m.dark],[8,14,m.gold],[5,16,m.black]]){
  cylinder(g.base,mat,r,h,0,18+h/2,0,'y')
 }
 lathe(g.collar,m.dark,[[24,20],[77,20],[81,24],[85,49],[85,53],[81,53],[78,30],[74,26],[24,26],[24,20]],m.cut)
 lathe(g.collar,m.zinc,[[20,21],[24,21],[24,37],[0,37],[0,34],[20,34],[20,21]],m.cut)
 lathe(g.plate,m.steel,[[0,53],[76,53],[78,54],[78,58],[75,58],[73,56],[0,56]],m.cut)
 lathe(g.plate,m.black,[[75,52],[80,52],[80,56],[78,56],[75,52]],m.cut)
 const hot=m.material('element',0x909698,13)
 const loop=new T.TorusGeometry(44,4.8,14,96,tau-1.16).rotateZ(.58).rotateX(Math.PI/2)
 const heater=add(g.heater,loop,hot,0,48.3)
 for(const sign of [-1,1]){
  cylinder(g.heater,m.ivory,5.1,12,37,43,24*sign,'y')
  cylinder(g.heater,m.copper,2.6,7,37,34,24*sign,'y')
 }
 // Longitudinally open tube with a flared steam inlet and a sensing disc.
 const path=[[36,197,-2],[47,196,-2],[49,185,-2],[49,66,-2],[49,54,-2],[49,45,-2]]
 const outer=add(g.pipe,tube(path,6.8,72,24),m.zinc)
 outer.userData.slice=true
 for(const x of [42.7,55.3])cylinder(g.pipe,m.chrome,1.1,138,x,114,-.1,'y')
 cylinder(g.pipe,m.brass,7,5,36,197,-2,'x')
 const arm=group(g.switch,70,35)
 cylinder(g.switch,m.gold,10,2,49,43,0,'y')
 box(g.switch,m.black,[33,4,20],1,56,25,0)
 box(g.switch,m.brass,[22,3,12],1,51,37.5,0)
 box(arm,m.copper,[29,2,8],.65,-14,0,0)
 cylinder(arm,m.steel,3.5,20,0,0,0)
 box(arm,m.dark,[24,5,15],2,12,0,0)
 const key=box(arm,m.keys[0],[27,7,24],3,27,.8,0)
 const lamp=box(arm,m.material('indicator',0x994327,13),[10,3,20],1.3,31,4,0)
 key.userData.cook=lamp.userData.cook=true
 for(const z of [-12,12])ring(g.switch,m.chrome,3.1,.55,z,70,35)
 return {heater,arm,lamp,path}
}

function boiling(root,path){
 const effects=group(root)
 const water=new T.MeshBasicMaterial({color:0x4ba5bd,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide})
 const surface=add(effects,new T.CircleGeometry(70,64,0,Math.PI),water,0,139,0).rotateX(-Math.PI/2)
 const face=add(effects,new T.ShapeGeometry(new T.Shape([[-77,57],[77,57],[71,139],[-71,139]].map(p=>new T.Vector2(...p)))),water)
 face.renderOrder=1
 const bubbles=[],steam=[]
 const foam=new T.MeshBasicMaterial({color:0xdcfcff,transparent:true,depthWrite:false})
 const dot=new T.SphereGeometry(1,10,7)
 for(let i=0;i<44;i++){
  const b=add(effects,dot,foam)
  b.renderOrder=2
  bubbles.push(b)
 }
 const flow=new T.MeshBasicMaterial({color:0x8ceaf6,transparent:true,depthWrite:false})
 const normal=new T.CatmullRomCurve3([[0,140,-2],[12,178,-2],...path].map(p=>new T.Vector3(...p)))
 const leak=new T.CatmullRomCurve3([[0,140,-2],[-16,190,-2],[-54,226,-2],[-78,232,-1],[-91,247,1],[-87,259,2]].map(p=>new T.Vector3(...p)))
 for(let i=0;i<17;i++)steam.push(add(effects,dot,flow))
 return (time,heat,run,gap)=>{
  effects.visible=run>0
  if(!effects.visible)return
  water.opacity=run*.57
  surface.position.y=139+Math.sin(time*7)*heat
  foam.opacity=T.MathUtils.smoothstep(heat,.28,.76)*run*.95
  flow.opacity=T.MathUtils.smoothstep(heat,.54,.91)*run
  bubbles.forEach((b,i)=>{
   const t=(i*.39+time*(.57+(i%5)*.08))%1
   b.position.set(Math.sin(i*8.7)*61+Math.sin(time*6+i)*2,60+78*t,-4-i%8)
   b.scale.setScalar((.8+i%4*.5)*Math.sin(Math.PI*t)**.43)
  })
  steam.forEach((b,i)=>{
   const t=(i/steam.length+time*.55)%1
   const route=gap>.45?leak:normal
   route.getPointAt(t,b.position)
   b.position.z=2
   b.scale.setScalar((gap>.45?1.7:2.65)*(.85+.14*Math.cos(i)))
   b.scale.y*=1.5
  })
 }
}

function build(g,m,root){
 const hinge=vessel(g,m)
 const lip=group(hinge,-121,-1,0)
 const {heater,arm,lamp,path}=lower(g,m)
 const water=boiling(root,path)
 let time=0,heat=0,elapsed=0,gap=0,press=0
 function animate(dt,state){
  const on=state.speed>0
  time+=dt
  elapsed=on&&!state.fault?elapsed+dt:0
  if(elapsed>=6.5)state.trip()
  heat=T.MathUtils.damp(heat,on?1:0,on?1.4:2,dt)
  const targetGap=state.fault?1:0
  gap=T.MathUtils.damp(gap,targetGap,9,dt)
  // Land on the mechanical stop instead of drifting by subpixel amounts.
  if(Math.abs(gap-targetGap)<.001)gap=targetGap
  press=T.MathUtils.damp(press,on?1:0,15,dt)
  if(!on&&heat<.002)heat=gap=press=0
  return on||heat>0
 }
 function pose(state,view){
  if(!state.running&&!view.run)time=heat=elapsed=gap=press=0
  hinge.rotation.z=-.17*gap*view.run
  arm.rotation.z=.265*(1-press*view.run)
  heater.material.uniforms.heat.value=heat*view.run
  lamp.material.uniforms.heat.value=press*view.run
  water(time,heat,view.run,gap)
 }
 const joint={radius:19,center:point=>{
  lip.getWorldPosition(point)
  point.y=(point.y+220)/2
 }}
 return {animate,pose,joint}
}
