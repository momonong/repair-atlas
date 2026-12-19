import * as T from 'three'
import {add,box,cylinder,group,radial,ring,screw,tau,tube,turned} from './fan-geometry.js'
import {axial} from './dryer-shell.js'

function motor(p,m){
 // Brushed can motor, bearing bells, cooling slots and a three-arm mount.
 turned(p,m.steel,[[0,-52],[13,-52],[16,-51],[17,-49],[17,-17],[16,-14],[11,-13],[0,-13],[0,-52]])
 for(const z of [-48,-17])ring(p,m.zinc,16.98,.5,z)
 for(const z of [-43,-22]){
  for(let j=0;j<12;j++){
   const vent=group(p)
   vent.rotation.z=tau*j/12
   box(vent,m.coal,[3.6,.58,6.6],.25,0,16.92,z)
   for(let i=0;i<3;i++)box(vent,m.copper,[2.8,.15,.45],.06,0,17.23,z+1.55*(i-1))
  }
 }
 for(const z of [-52,-12.7]){
  cylinder(p,m.zinc,10.3,2,0,0,z)
  cylinder(p,m.brass,5.7,4,0,0,z)
  ring(p,m.espresso,6.5,.56,z)
 }
 cylinder(p,m.chrome,2.6,77,0,0,-43)
 for(const x of [-10,10]){
  box(p,m.gold,[4,1.4,7],.42,x,-6,-11.7)
  screw(p,m,x,6,-13,1.95)
 }
 ring(p,m.zinc,46,2.4,-30)
 ring(p,m.zinc,18,1.2,-30)
 for(let i=0;i<3;i++){
  const spider=group(p)
  spider.rotation.z=tau*(i+.5)/3
  box(spider,m.steel,[5.4,30,6.2],1.3,0,31,-30)
  screw(spider,m,0,44,-27,2.15)
 }
}

function impeller(p,m){
 const rotor=group(p)
 // Swept vanes with a varying blade pitch, closed at the leading/trailing edges.
 const verts=[],indices=[],length=24,width=12
 for(let i=0;i<=length;i++){
  const u=i/length,r=10+34*u
  for(let j=0;j<2*(width+1);j++){
   const v=j<=width?j/width:2-(j-1)/width
   const a=.43*(v-.5)-u*u*.43
   const z=-66+(v-.5)*(21-8*u)+2*Math.sin(v*Math.PI)+(j<=width?.65:-.65)
   verts.push(r*Math.cos(a),r*Math.sin(a),z)
  }
 }
 const count=2*(width+1)
 for(let i=0;i<length;i++)for(let j=0;j<count;j++){
  const a=i*count+j,b=i*count+(j+1)%count
  indices.push(a,b,a+count,b,b+count,a+count)
 }
 for(let i=0;i<width;i++){
  const a=length*count+i,b=(length+1)*count-i-1
  indices.push(a,b,a+1,a+1,b,b-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 radial(rotor,m.turbine,geo,9)
 turned(rotor,m.turbine,[[3,-80],[9,-78],[12,-75],[13,-72],[13,-58],[10,-56],[3,-56],[3,-80]])
 cylinder(rotor,m.brass,4.7,5,0,0,-78)
 screw(rotor,m,0,0,-81,2.6,true)
 for(const z of [-60,-72])ring(rotor,m.turbine,13,.7,z)
 ring(rotor,m.turbine,44,.88,-64)
 return rotor
}

function heater(wire,support,m){
 // A single helix wound around a second, tapered helix. Resolve the
 // little turns in a frame that follows the length of the heating cage.
 const winding=[],points=1800
 for(let i=0;i<=points;i++){
  const t=i/points,a=tau*4.25*t,b=tau*156*t
  const r=26.7-5.4*t+2.55*Math.cos(b)
  winding.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,-3+56*t+2.55*Math.sin(b)))
 }
 const path=new T.CatmullRomCurve3(winding)
 add(wire,new T.TubeGeometry(path,points,.565,7,false),m.filament)
 for(const [x,y,z] of [winding[0].toArray(),winding[points].toArray()]){
  const clamp=group(wire,x,y,z)
  clamp.rotation.z=Math.atan2(y,x)
  box(clamp,m.brass,[5.3,5,7],.4,0,0,0)
  screw(clamp,m,0,0,3.5,1.85)
 }
 // Slotted mica sheets form a tapered cross. The notched rim supports the wire.
 const sheet=new T.Shape()
 sheet.moveTo(-4,-6);sheet.lineTo(59,-6);sheet.lineTo(59,23)
 for(let z=58;z>=-4;z--){
  const t=(z+3)/56,r=26.7-5.4*t
  const dist=Math.abs(t*4.25-Math.round(t*4.25))
  sheet.lineTo(z,r+1.6-4.7*Math.exp(-((dist/.21)**2)))
 }
 sheet.closePath()
 for(const z of [3,15,27,39,51]){
  const hole=new T.Path()
  hole.absarc(z,9,3.55,0,tau,true);sheet.holes.push(hole)
 }
 const plate=new T.ExtrudeGeometry(sheet,{depth:1.15,bevelEnabled:false,curveSegments:12})
 plate.translate(0,0,-.575).rotateY(-Math.PI/2)
 for(let i=0;i<4;i++){
  const arm=group(support)
  arm.rotation.z=tau*(i+.5)/4
  add(arm,plate,m.mica)
  box(arm,m.ivory,[3.3,4,4],.65,0,22,57.2)
 }
 for(const z of [-5,58]){
  cylinder(support,m.cream,6,4,0,0,z)
  screw(support,m,0,0,z+2.1,2.4)
 }
 cylinder(support,m.steel,1.75,66,0,0,26)
}

function thermostat(p,m){
 // The contacts are exaggerated slightly to make their opening legible.
 const relay=group(p,10,-30,0)
 relay.rotation.y=Math.PI/2
 box(relay,m.ivory,[35,5.4,11],1.4,0,-5.1,0)
 for(const x of [-13,13]){
  cylinder(relay,m.brass,3,10,x,-3,0,'y')
  cylinder(relay,m.ivory,3.9,3.1,x,-.6,0,'y')
  box(relay,m.copper,[6,1,9],.35,x,-8,1)
  screw(relay,m,x,-4.8,5.5,1.7)
 }
 box(relay,m.brass,[13,1.2,6],.3,-8,1,0)
 cylinder(relay,m.chrome,2,2,-3,2.2,0,'y')
 const lever=group(relay,13,4.5,0)
 box(lever,m.steel,[20,1.3,6.5],.45,-7,0,0)
 box(lever,m.copper,[20,.7,5.8],.21,-7,.87,0)
 cylinder(lever,m.chrome,2,1.4,-16,-1,0,'y')
 box(relay,m.zinc,[4,4,6],.7,13,2,0)
 return lever
}

export function core(g,m){
 motor(axial(g.motor),m)
 heater(axial(g.coil),axial(g.mica),m)
 return {rotor:impeller(axial(g.rotor),m),lever:thermostat(axial(g.thermostat),m)}
}
