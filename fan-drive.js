import * as T from 'three'
import {add,box,cylinder,group,radial,ring,screw,tau,tube,turned} from './fan-geometry.js'
import {faultMarker} from './fault-marker.js'

export function housing(parent,m){
 // The bell is hollow all the way to the slotted rear cover.
 turned(parent,m.case,[
  [43,-136],[46,-135],[49,-133],[52,-129],[54,-122],[56,-112],[59,-87],
  [60,-74],[60.3,-66],[60.3,-15],[60,-12],[59,-10],[58,-9],[55,-9],
  [56,-17],[56,-67],[55,-84],[52,-112],[50,-121],[48,-127],[44,-131],[42,-132],[43,-136]
 ],m.cut)
 for(const [r,z,mat] of [[60,-14,m.chrome],[60,-17,m.teal],[60.1,-68,m.cream],[60,-71,m.chrome],[54,-119,m.cream]]){
  ring(parent,mat,r,1.05,z)
 }
 turned(parent,m.cream,[[43,-137],[45,-136],[45,-132],[42,-131],[42,-137],[43,-137]],m.cut)
 turned(parent,m.ivory,[[0,-139],[13,-139],[15,-137],[15,-132],[0,-132],[0,-139]],m.cut)
 // The volume between the louvres opens into the gearbox cavity.
 const spoke=new T.BoxGeometry(2.1,28,4).translate(0,28.5,-134.5)
 radial(parent,m.ivory,spoke,40)
 for(const r of [15,28,42])ring(parent,m.cream,r,1.5,-136.5)
 cylinder(parent,m.dark,9,1.5,0,0,-139)
 screw(parent,m,0,0,-140,4,true)
 for(let i=0;i<3;i++){
  const a=tau*(i+.25)/3
  const x=47*Math.cos(a),y=47*Math.sin(a)
  cylinder(parent,m.cream,4.5,7,x,y,-131)
  screw(parent,m,x,y,-134,2.7,true)
 }
 turned(parent,m.teal,[[39,-10],[58,-10],[59,-9],[59,-8],[38,-8],[39,-10]],m.cut)
}

export function motor(stator,rotor,m){
 turned(stator,m.zinc,[[26,-60],[48,-60],[48,-28],[26,-28],[26,-60]],m.cut)
 for(let i=0;i<13;i++)ring(stator,m.steel,48,.38,-29-i*2.5)
 // Six laced coils wrap the poles. Rounded rectangular paths return on the
 // rear side instead of terminating at the surface of the lamination stack.
 const winding=[]
 for(let i=0;i<7;i++){
  const r=10+i*.75,h=21+i*.81
  const path=[
   [-r,35,-h+5],[-r+3,35,-h], [0,35,-h-1],[r-3,35,-h],[r,35,-h+5],
   [r,35,h-5],[r-3,35,h],[0,35,h+1],[-r+3,35,h],[-r,35,h-5]
  ].map(([x,y,z])=>new T.Vector3(x,y,z-44))
  const curve=new T.CatmullRomCurve3(path,true)
  winding.push(new T.TubeGeometry(curve,52,.72,7,true))
 }
 for(let i=0;i<6;i++){
  const coil=group(stator)
  coil.rotation.z=tau*(i+.5)/6
  for(const geo of winding)add(coil,geo,m.copper)
  for(const z of [-69,-19])box(coil,m.cream,[3.8,4.8,10],1.2,0,35,z)
  box(coil,m.zinc,[5,5,63],1.1,25,43,-44)
  screw(coil,m,25,43,-11,2.6)
  screw(coil,m,25,43,-76,2.6,true)
 }
 for(const z of [-75,-13]){
  const end=group(stator,0,0,z)
  turned(end,m.steel,[[5,-3],[15,-3],[17,0],[15,3],[5,3],[5,-3]],m.cut)
  turned(end,m.brass,[[4,-4],[9,-4],[9,4],[4,4],[4,-4]],m.cut)
  for(const sign of [-1,1])ring(end,m.dark,10.5,.8,sign*3)
  ring(end,m.zinc,49.6,2.85,0)
  for(let i=0;i<3;i++){
   const arm=group(end)
   arm.rotation.z=tau*i/3
   box(arm,m.steel,[8,39,4],1.8,0,32,0)
  }
 }
 turned(rotor,m.chrome,[[0,-99],[4,-99],[4,65],[3.4,66],[0,66],[0,-99]],m.cut)
 turned(rotor,m.steel,[[4,-62],[20,-62],[24,-59],[24,-28],[20,-25],[4,-25],[4,-62]],m.cut)
 radial(rotor,m.zinc,new T.BoxGeometry(1.3,.7,30).rotateY(.16).translate(0,24,-44),28)
 for(const z of [-63,-24,20])ring(rotor,m.brass,6.8,2,z)
 const helix=[]
 for(let i=0;i<=144;i++){
  const a=tau*i/72
  helix.push([4.1*Math.cos(a),4.1*Math.sin(a),-96+i/8])
 }
 radial(rotor,m.brass,tube(helix,.95,72,8),3)
}

function gear(parent,m,x,y,z,n,r,material){
 const wheel=group(parent,x,y,z)
 const shape=new T.Shape()
 for(let i=0;i<n;i++){
  for(const [offset,depth] of [[-.5,-1.3],[-.31,-1.3],[-.13,1.1],[.13,1.1],[.31,-1.3]]){
   const a=tau*(i+offset)/n
   const point=[(r+depth)*Math.cos(a),(r+depth)*Math.sin(a)]
   if(i===0&&offset===-.5)shape.moveTo(...point)
   else shape.lineTo(...point)
  }
 }
 shape.closePath()
 for(let i=0;i<5;i++){
  const a=tau*i/5
  const hole=new T.Path()
  hole.absarc(r*.56*Math.cos(a),r*.56*Math.sin(a),r*.14,0,tau,true)
  shape.holes.push(hole)
 }
 const mesh=add(wheel,new T.ExtrudeGeometry(shape,{
  depth:5,bevelThickness:.28,bevelSize:.22,bevelSegments:2,curveSegments:12
 }),material,0,2.5,0)
 mesh.rotation.x=Math.PI/2
 cylinder(wheel,m.steel,r*.26,8,0,0,0,'y')
 cylinder(wheel,m.zinc,r*.15,10,0,0,0,'y')
 return wheel
}

export function gearbox(parent,m){
 const driven=gear(parent,m,20,0,-87,24,16,m.brass)
 const pinion=gear(parent,m,20,9,-87,12,8,m.cream)
 const output=gear(parent,m,0,9,-104,27,18,m.gold)
 cylinder(parent,m.steel,3.3,68,0,-12,-104,'y')
 cylinder(parent,m.steel,2.8,20,20,-1,-87,'y')
 // Bearing plate at the back of the motor, with bosses for the two axes.
 box(parent,m.zinc,[41,3.6,37],1.6,6,-11,-93)
 for(const [x,z] of [[20,-87],[0,-104]]){
  cylinder(parent,m.steel,7.3,6,x,-11,z,'y')
  cylinder(parent,m.brass,5.2,8,x,-11,z,'y')
 }
 for(const x of [-10,22]){
  box(parent,m.zinc,[6,15,5],1.8,x,-16,-76)
  screw(parent,m,x,-18,-79,2.8,true)
 }
 const crank=group(parent,0,-43,-104)
 cylinder(crank,m.zinc,13,4,0,0,0,'y')
 const pin=cylinder(crank,m.brass,3,11,10,-4,0,'y')
 const length=60
 const link=box(parent,m.brass,[7,3.2,length],1.5,0,-48,0)
 const tip=group(link,0,0,-length/2)
 const anchor=group(parent)
 cylinder(anchor,m.brass,4.5,23,0,-56,0,'y')
 box(parent,m.zinc,[12,8,12],2,20,-8,-87)
 // The rod drives an eccentric pin about the vertical neck axis. Solve
 // the triangle at every phase so both ends stay pinned as the head turns.
 const pivotZ=-48,arm=21
 function linkage(phase,drop){
  const x=10*Math.cos(phase),z=-104-10*Math.sin(phase)
  const distance=Math.hypot(x,z-pivotZ)
  const theta=Math.acos(T.MathUtils.clamp((distance**2+arm**2-length**2)/(2*distance*arm),-1,1))
  const angle=Math.atan2(x,z-pivotZ)-theta
  const ax=arm*Math.sin(angle),az=pivotZ+arm*Math.cos(angle)
  anchor.position.set(ax,0,az)
  // With the crank pin disconnected the other end stays anchored. Rotate
  // the free end down around that anchor, preserving the length of the rod.
  const pitch=-.24*drop,half=Math.cos(pitch)/2
  link.position.set(ax+(x-ax)*half,-48+length*Math.sin(pitch)/2,az+(z-az)*half)
  link.rotation.set(pitch,Math.atan2(ax-x,az-z),0,'YXZ')
  return angle
 }
 const straight=linkage(0,0)
 function turn(rotation,phase,crankPhase=phase,drop=0){
  driven.rotation.y=pinion.rotation.y=-rotation*3/24
  output.rotation.y=rotation*3/54+.06
  crank.rotation.y=crankPhase
  const heading=straight-linkage(phase,drop)
  return Math.atan2(Math.sin(heading),Math.cos(heading))
 }
 return {turn,pin,tip}
}

// Look at the very same moving crank and rod from the open side, independent
// of the user's orbit and the angle at which the head stopped swinging.
export function linkageDetail(drive,{pin,tip}){
 const inset=new T.OrthographicCamera(-1,1,1,-1,1,500)
 inset.rotation.set(-.18,Math.PI/2+.18,0,'YXZ')
 inset.position.set(0,-32,-80)
 inset.translateZ(250)
 drive.add(inset)
 inset.layers.enable(1)
 for(const [radius,z,color] of [[67,-321,0xc6cbc9],[66,-320,0xffffff]]){
  const disk=add(inset,new T.CircleGeometry(radius,96),new T.MeshBasicMaterial({color}),0,0,z)
  disk.layers.set(1)
 }
 const overlay=new T.Scene(),ringRadius=22
 const marker=faultMarker(overlay,ringRadius,0,0,0)
 marker.visible=true
 const projected=new T.Vector3(),direction=new T.Vector3()
 return (renderer,camera,{width,height,top,bottom},cut)=>{
  // Follow both ends as the pin revolves and the rod drops away.
  pin.getWorldPosition(marker.position).lerp(tip.getWorldPosition(projected),.5)
  projected.copy(marker.position).applyMatrix4(camera.matrixWorldInverse)
  const projectedRadius=ringRadius*height*camera.projectionMatrix.elements[5]/(-2*projected.z)
  const radius=Math.max(18,projectedRadius)
  projected.applyMatrix4(camera.projectionMatrix)
  const x=(1+projected.x)*width/2,y=(1-projected.y)*height/2
  drive.worldToLocal(direction.copy(camera.position)).normalize()
  const openSide=direction.x>.48&&Math.abs(direction.y)<.55&&direction.z<.5
  const direct=cut===1&&openSide&&
   x-radius>0&&x+radius<width&&y-radius>top&&y+radius<height-bottom
  // Keep the ring readable on a small screen while pointing at the joint
  // in the full cutaway. Only a hidden joint needs the separate inset.
  marker.scale.setScalar(direct?radius/projectedRadius:1)
  const clear=renderer.autoClear
  renderer.autoClear=false
  if(!direct){
   // Reserve the space next to the stand on narrow portrait screens.
   const room=height-top-bottom,portrait=width<room*1.45
   const size=Math.min(222,portrait?width*.34:width*.26,room*.55)
   const cx=Math.min(width-size/2-10,width/2+room*.42+size/2)
   const cy=top+room*(portrait?.75:.48)
   const scale=134/size
   inset.left=-cx*scale;inset.right=(width-cx)*scale
   inset.top=cy*scale;inset.bottom=(cy-height)*scale
   inset.updateProjectionMatrix()
   renderer.clearDepth()
   renderer.render(drive,inset)
  }
  const lens=direct?camera:inset
  lens.getWorldQuaternion(marker.quaternion)
  renderer.clearDepth()
  renderer.render(overlay,lens)
  renderer.autoClear=clear
 }
}
