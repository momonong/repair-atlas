import * as T from 'three'
import {add,box,cylinder,group,moulding,radial,ring,screw,tau,tube,turned} from './fan-geometry.js'
import {wordmark} from './fan-rotor.js'

// In the barrel frame local +Z points towards the outlet, +X towards the viewer.
export const axisHeight=211
export function axial(parent){
 const a=group(parent,0,axisHeight,0)
 a.rotation.y=-Math.PI/2
 return a
}

// Sweep a hollow rounded outlet. A circular collar becomes a narrow slot.
// Both lips and the two cut edges follow the same stations as the outer shell.
function nozzle(parent,m){
 const rows=[
  [68,33,33,2],[69,34,34,2],[71,34.6,34.6,2],[77,34.6,34.6,2],
  [81,34.1,34,2],[86,33,31,2.05],[94,31.8,24,2.25],[104,31.5,17,2.8],
  [116,32,12,3.55],[132,33.5,10.6,4.4],[137,33.8,10.6,4.5],
  [138,33.6,10.4,4.5],[138.6,32.7,9.5,4.5],[138,31.5,8.3,4.5],
  [137,31.2,8.1,4.5],[132,31.1,8.1,4.4],[116,29.6,9.5,3.55],
  [104,29,14.5,2.8],[94,29.3,21.5,2.25],[86,30.5,28.5,2.05],
  [81,31,31,2],[77,31,31,2],[68,31,31,2],[68,33,33,2]
 ]
 const p=[],faces=[],n=128
 const signed=(a,p)=>Math.sign(a)*Math.abs(a)**(2/p)
 for(const [z,w,h,power] of rows){
  for(let i=0;i<n;i++){
   const a=tau*i/n
   p.push(w*signed(Math.cos(a),power),h*signed(Math.sin(a),power),z)
  }
 }
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
  faces.push(a,b,a+n,b,b+n,a+n)
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(p,3))
 shell.setIndex(faces);shell.computeVertexNormals()
 const warm=m.material('porcelain',0xe6d5b6,12)
 // Local radial distance must be measured around the barrel axis.
 shell.rotateX(-Math.PI/2)
 add(parent,shell,warm).rotation.x=Math.PI/2
 const profiles=[1,-1].map(side=>new T.Shape(rows.map(([z,,h])=>new T.Vector2(z,side*h))))
 const cap=add(parent,new T.ShapeGeometry(profiles),m.cut)
 cap.rotation.y=-Math.PI/2
 cap.visible=false;cap.userData.sectionFace=true
 for(const z of [72.4,74.1,75.8])ring(parent,m.cream,34.48,.32,z)
 for(const sign of [-1,1]){
  box(parent,m.cream,[.86,17,17],.38,sign*14,0,128)
 }
}

function outlet(parent,m){
 turned(parent,m.coal,[[31,59],[34,60],[34,66],[33.5,68],[30,68],[29,67],[29,62],[31,59]],m.cut)
 for(const r of [5,11,17,23,29])ring(parent,m.steel,r,.78,64)
 radial(parent,m.zinc,new T.BoxGeometry(1,27,1.5).translate(0,16,64),12)
 cylinder(parent,m.steel,4.8,2.1,0,0,64)
 screw(parent,m,0,0,65,2.3)
}

function intake(parent,m){
 turned(parent,m.espresso,[[39,-101],[42,-101],[45,-99],[48,-95],[50,-89],[51,-83],[50,-81],
  [46,-81],[45,-88],[43,-93],[40,-96],[38,-98],[39,-101]],m.cut)
 for(const [r,z] of [[50.2,-86],[49.7,-88],[48.9,-90],[47.8,-92.5]])ring(parent,m.coal,r,.62,z)
 turned(parent,m.ivory,[[38,-102],[41,-102],[44,-100],[46,-97],[45,-96],[42,-98],[38,-99],[38,-102]],m.cut)
 ring(parent,m.brass,41,.7,-102)
 // Fine removable mesh under an arched guard.
 for(let i=0;i<46;i++){
  const a=-38+i*76/45,half=Math.sqrt(Math.max(0,39*39-a*a))
  for(const k of [0,1]){
   const wire=add(parent,new T.BoxGeometry(2*half,.38,.38).translate(0,a,-96+k*.27),m.black)
   wire.rotation.z=k*Math.PI/2+.63
  }
 }
 for(const [r,z] of [[12,-105],[23,-104],[32,-103],[38.5,-101.1]])ring(parent,m.espresso,r,1.54,z)
 radial(parent,m.espresso,tube([[10,0,-105],[20,0,-104.3],[33,0,-102.6],[39,0,-101]],.9,12,8),40)
 turned(parent,m.espresso,[[0,-107],[9,-107],[12,-105],[12,-101],[0,-101],[0,-107]],m.cut)
 ring(parent,m.brass,9,.62,-107)
 screw(parent,m,0,0,-107,3.1,true)
 for(let i=0;i<32;i++){
  const trim=box(parent,m.espresso,[2.7,1.5,8.6],.60,0,0,0)
  trim.geometry.rotateX(.34).translate(0,49.6,-89)
  trim.rotation.z=tau*i/32
 }
}

const barrelProfile=[
 [47,-11],[46.9,-8],[46,-2],[44,8],[40.2,25],[37.6,40],[36.7,51],[36.6,60],
 [36.1,62],[35,63],[33,63],[33,49],[34.3,38],[37,24],[40.5,8],[43.6,-9],[43,-11],[47,-11]
]
const backProfile=[
 [49,-84],[51,-82],[52.4,-78],[53.2,-70],[53.6,-57],[53.45,-49],[52.7,-41],
 [51.4,-33],[49.5,-23],[47.4,-13],[47,-10],[43.3,-10],[46.5,-24],
 [49.2,-40],[50.2,-53],[50,-68],[49,-76],[47,-81],[46,-84],[49,-84]
]

// An actual curved transfer, with artwork following the varying radius of the shell.
function print(parent,material,profile,side,from,to,arc,center=0){
 const mesh=new T.PlaneGeometry(1,1,62,24)
 const pos=mesh.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)+.5,v=pos.getY(i)
  const z=T.MathUtils.lerp(from,to,side===1?1-u:u)
  const j=profile.findIndex((r,i)=>i>0&&r[1]>=z)
  const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
  const radius=T.MathUtils.lerp(r0,r1,(z-z0)/(z1-z0))+.13
  const angle=center+arc*v
  pos.setXYZ(i,side*radius*Math.cos(angle),radius*Math.sin(angle),z)
 }
 mesh.computeVertexNormals()
 add(parent,mesh,material)
}

function graphics(front,back,m){
 const label=m.decal(1024,512,c=>{
  c.fillStyle='#fff4d1'
  wordmark(c,484,191,4.45)
  c.fillRect(108,361,809,5)
  c.font='bold 59px Arial,sans-serif';c.fillText('A I R    1 2 0 0',512,443)
 })
 const stripe=m.decal(1024,288,c=>{
  for(const [i,color] of ['#ffdfa1','#ffa835','#953219'].entries()){
   c.fillStyle=color;c.beginPath()
   const y=12+94*i
   c.moveTo(0,y+41);c.lineTo(1000,y);c.lineTo(1000,y+76);c.closePath();c.fill()
  }
 })
 for(const side of [-1,1]){
  print(back,label,backProfile,side,-76,-17,.58,.10)
  print(front,stripe,barrelProfile,side,-8,54,.28,.08)
 }
}

function grip(parent,m){
 // The tilted handle has its own mould line and two recessed fasteners.
 const handle=group(parent,51,54,0)
 handle.rotation.z=.205
 const marking=m.decal(156,800,c=>{
  c.font='bold 90px Arial';c.fillStyle='#ffefc8'
  for(const [i,v] of ['II','I','0'].entries())c.fillText(v,78,148+i*249)
 })
 const label=add(handle,new T.PlaneGeometry(7.2,39),marking,-12,49,17.5)
 label.rotation.y=-.60
 const rows=[
  [0,30,32,12],[1,35,36,13],[4,38,38,14],[9,39,39,15],
  [28,38.5,38.6,15],[52,37.5,38,15],[73,39,39.5,15],
  [92,45,43,16],[105,54,49,19],[119,70,56,22],[131,72,54,23]
 ]
 moulding(handle,m.handle,rows)
 moulding(handle,m.espresso,[[-4,29,31,13],[-3,32,34,13],[.5,32,34,13],[1.5,30,32,13]])
 for(const side of [-1,1]){
  for(const [y,w] of [[14,19.6],[95,22]]){
   const hole=group(handle,6,y,side*(w-1))
   if(side<0)hole.rotation.y=Math.PI
   cylinder(hole,m.burnt,4.1,1.6,0,0,0)
   cylinder(hole,m.coal,3.35,.48,0,0,.89)
   screw(hole,m,0,0,1,2.30)
  }
 }
 for(let i=0;i<8;i++){
  const y=28+i*5.1
  const x=19.1-.5*Math.sin((y-25)/49*Math.PI)
  const groove=[[x-2.6,y,-11],[x,y,-5],[x+.5,y,0],[x,y,5],[x-2.6,y,11]]
  add(handle,tube(groove,.76,14,8),m.handle)
 }
 // The two new planar faces close the half shell around the switch bay.
 const contour=rows.map(([y,w,,,d=0])=>new T.Vector2(-w/2,y-d))
 for(const [y,w,,,d=0] of rows.slice().reverse())contour.push(new T.Vector2(w/2,y-d))
 const shape=new T.Shape(contour)
 const inside=new T.Path()
 inside.moveTo(-16,7);inside.lineTo(-16,105);inside.lineTo(15,105);inside.lineTo(15,7);inside.closePath()
 shape.holes.push(inside)
 const cut=add(handle,new T.ShapeGeometry(shape),m.cut)
 cut.userData.sectionFace=true;cut.visible=false
 return handle
}

export function casing(g,m){
 const front=axial(g.barrel),back=axial(g.body)
 turned(front,m.orange,barrelProfile,m.cut,144)
 turned(back,m.orange,backProfile,m.cut,144)
 turned(front,m.liner,[[33,60],[33,39],[36,23],[40,5],[42,-10],[40,-10],[37,4],[34,21],[31,39],[31,60],[33,60]],m.cut)
 turned(front,m.espresso,[[35.8,60],[36.9,61],[37.2,63],[37,66],[36.3,67],[32.3,67],[31,65],[31,62],[35.8,60]],m.cut)
 ring(front,m.gold,36.95,.75,62.4)
 ring(front,m.chrome,36.6,.48,66.1)
 ring(back,m.espresso,47,.9,-10.1)
 ring(back,m.brass,47,.5,-12.2)
 ring(back,m.espresso,51.6,1.15,-81)
 ring(back,m.gold,52.1,.69,-79.2)
 // Shell seam expressed as a fine bead along the lower and upper meridians.
 for(const sign of [-1,1]){
  for(const [node,profile,n] of [[front,barrelProfile,8],[back,backProfile,11]]){
   add(node,tube(profile.slice(0,n).map(([r,z])=>[0,r*sign,z]),.32,36,6),m.burnt)
  }
 }
 graphics(front,back,m)
 grip(g.body,m)
 nozzle(axial(g.nozzle),m)
 outlet(axial(g.outlet),m)
 intake(axial(g.filter),m)
}
