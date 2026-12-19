import * as T from 'three'
import {add,box,cylinder,group,ring,screw,tau,tube} from './fan-geometry.js'

function cord(parent,m){
 const flex=group(parent,51,54,0)
 flex.rotation.z=.205
 cylinder(flex,m.espresso,9,9,0,-6,0,'y')
 cylinder(flex,m.coal,6.9,27,0,-17,0,'y')
 for(let i=0;i<7;i++){
  cylinder(flex,m.espresso,9-i*.45,2.35,0,-9-i*3.8,0,'y')
 }
 const loop=[[4,-3,0],[15,-5,0],[25,-11,0],[24,-21,0],[18,-25,0],[8,-18,0],[5,-16,0]]
 add(flex,tube(loop,2.35,36,10),m.espresso)
 const line=[[56.8,26,0],[59,16,0],[60,10,1],[56,5,4],[40,3.4,11],
  [14,3.3,15],[-12,3.3,13],[-37,3.3,3],[-52,3.3,-10],[-55,3.3,-23],
  [-47,3.3,-34],[-26,3.3,-39],[16,3.3,-40],[64,3.3,-29],[89,3.3,-12],
  [91,3.3,12],[73,3.3,31],[42,3.3,42],[13,3.3,44],[-24,7.3,44]]
 add(parent,tube(line,3.22,168,14),m.cord)
 const plug=group(parent,-61,9.1,44)
 box(plug,m.espresso,[41,17,25],6,0,0,0)
 box(plug,m.coal,[5.6,18,26],2,-19,0,0)
 for(let i=0;i<5;i++)cylinder(plug,m.espresso,6.9-i*.6,4.2,21+4.2*i,0,0,'x')
 for(let i=0;i<5;i++){
  const x=-9+i*4.7
  box(plug,m.coal,[2.1,1.1,20],.45,x,8.2,0)
  box(plug,m.coal,[2.1,1.1,20],.45,x,-8.2,0)
 }
 const pin=new T.Shape()
 pin.moveTo(-21,-3.2);pin.lineTo(-36,-3.2)
 pin.quadraticCurveTo(-39,-3.2,-39,0);pin.quadraticCurveTo(-39,3.2,-36,3.2)
 pin.lineTo(-21,3.2);pin.closePath()
 const hole=new T.Path()
 hole.absarc(-34.5,0,1.32,0,tau,true);pin.holes.push(hole)
 const prong=new T.ExtrudeGeometry(pin,{depth:1.3,bevelSize:.12,bevelThickness:.12,bevelSegments:2})
 for(const side of [-1,1])add(plug,prong,m.brass,0,0,side*6.35-.65)
 screw(plug,m,-7,0,12.36,2.7)
}

function switches(parent,m){
 const grip=group(parent,51,54,0)
 grip.rotation.z=.205
 // The selector runs along the front face of the inclined grip.
 const console=group(grip,-18.8,58,0)
 console.rotation.y=-Math.PI/2
 box(console,m.coal,[24,78,11],5,0,0,-3)
 box(console,m.espresso,[21,74,5],2.35,0,0,1)
 box(console,m.black,[16,38,2],.95,0,-9,3)
 const track=box(console,m.zinc,[6,28,.8],.4,0,-9,4.2)
 track.userData.selector=true
 const slide=group(console,0,-21,5.8)
 box(slide,m.ivory,[15.4,15,7.8],2.65,0,0,1)
 for(let i=0;i<5;i++)box(slide,m.cream,[11,.82,.88],.39,0,-4+i*2,4.92)
 slide.traverse(o=>{o.userData.selector=true})
 const cap=cylinder(console,m.ivory,7.3,6,0,23,4.4)
 cap.userData.cool=true
 ring(console,m.gold,7.6,.6,4.3,0,23)
 const snow=m.decal(250,250,c=>{
  c.strokeStyle='#16607a';c.lineWidth=11
  c.translate(125,125)
  for(let i=0;i<6;i++){
   c.beginPath();c.moveTo(0,0);c.lineTo(0,-100);c.moveTo(-24,-58);c.lineTo(0,-78);c.lineTo(24,-58);c.stroke()
   c.rotate(tau/6)
  }
 })
 add(console,new T.CircleGeometry(5.1,44),snow,0,23,7.45).userData.cool=true
 box(grip,m.insulator,[15,48,16],2,-6,51,0)
 for(let i=0;i<3;i++){
  box(grip,m.copper,[10,3,5],.61,2,34+i*17,5)
  screw(grip,m,-4,34+i*17,8,2.1)
 }
 // Coloured looms remain part of the selector assembly as it separates.
 for(const [mat,points] of [
  [m.cord,[[51,53,0],[48,65,0],[42,79,0],[42,87,5]]],
  [m.insulation,[[55,53,1],[54,69,3],[47,85,5],[40,104,5]]],
  [m.insulation,[[35,120,5],[33,143,7],[28,165,7],[20,172,10],[13,173,10]]],
  [m.cord,[[40,104,4],[44,128,3],[41,154,3],[32,177,3],[16,187,6],[12,205,10]]],
  [m.cream,[[31,122,6],[27,138,6],[25,154,4],[12,170,6],[-4,170,9],[-13,173,10]]]
 ])add(parent,tube(points,1.47,35,9),mat)
 return slide
}

export function electrics(g,m){
 cord(g.cord,m)
 return switches(g.control,m)
}
