import * as T from 'three'
import {add,box,cylinder,group,moulding,ring,screw,tau,tube} from './fan-geometry.js'
import {wordmark} from './fan-rotor.js'

function switchBank(parent,m){
 const deck=group(parent,0,37.4,74)
 deck.rotation.x=.123
 box(deck,m.cream,[181,11,65],4.5,0,-5.7,0)
 box(deck,m.steel,[180,5,64],2.45,0,-1,0)
 box(deck,m.teal,[177,3,61],1.48,0,1,0)
 const trim=m.decal(1720,564,ctx=>{
  ctx.fillStyle='#174553';ctx.fillRect(0,0,1720,564)
  ctx.strokeStyle='#d7bd84';ctx.lineWidth=4
  ctx.beginPath();ctx.roundRect(8,8,1704,548,30);ctx.stroke()
  ctx.fillStyle='#fff5db'
  wordmark(ctx,231,241,1.75)
  ctx.font='bold 28px Arial, sans-serif';ctx.fillText('D E S K    F A N    1 2',235,352)
  ctx.fillRect(455,86,3,390)
  ctx.font='bold 63px Arial, sans-serif'
  for(let i=0;i<4;i++)ctx.fillText(String(i),653+i*290,477)
  for(let i=0;i<5;i++){
   ctx.fillStyle=['#698a96','#77a7ae','#98c1c3','#afced0','#d7e5de'][i]
   ctx.fillRect(530,44+i*8,1112,6)
  }
 })
 add(deck,new T.PlaneGeometry(172,56.4),trim,0,2.58,0).rotation.x=-Math.PI/2
 box(deck,m.black,[117,2,33],.99,22.8,2.5,-3)
 const buttons=[]
 for(let i=0;i<4;i++){
  const x=-20.7+29*i
  box(deck,m.steel,[28.7,1.6,31],.7,x,3.1,-3)
  box(deck,m.black,[27.9,1.2,29.8],.58,x,3.52,-3)
  const key=group(deck,x,4,-3)
  const cap=box(key,m.keys[i],[25.7,13,28],2.6,0,2.2,0)
  cap.userData.speed=i
  for(let j=-1;j<=1;j++){
   const ridge=box(key,m.keys[i],[18,.65,.8],.28,0,8.69,6+j*2.1)
   ridge.userData.speed=i
  }
  buttons.push(key)
 }
 return buttons
}

export function pedestal(stand,base,panel,m){
 // One continuous curved ABS shell rolls over a separate lower pan and trim.
 moulding(base,m.dark,[[4,183,202,30],[5,199,221,36],[9,204,225,39],[13,204,225,39]])
 moulding(base,m.steel,[[10,207,227,39],[11,212,231,42],[13,213,232,42],[14,211,231,42]])
 moulding(base,m.foot,[
  [13,210,230,42],[14,214,234,43],[17,215,235,43],[21,214,234,42],
  [27,211,231,40],[31,206,226,37],[34,199,218,34],[36,188,204,31,-2],
  [38,171,167,33,-14],[40,148,128,39,-32],[42,115,98,39,-43],
  [43,87,81,35,-48],[43,68,62,30,-48]
 ])
 for(const x of [-74,74])for(const z of [-83,83]){
  cylinder(base,m.rubber,10.4,6,x,3,z,'y')
  cylinder(base,m.black,6.7,.5,x,.15,z,'y')
  screw(base,m,x,5,z*.67,3.3).rotation.x=Math.PI/2
 }
 for(let i=-5;i<=5;i++)box(base,m.black,[2.4,1.6,42],.75,i*8,3.8,24)
 const feetLabel=m.decal(660,290,ctx=>{
  ctx.fillStyle='#f4efd9';ctx.fillRect(0,0,660,290)
  ctx.fillStyle='#272f31';ctx.font='bold 42px Arial';ctx.fillText('ATLAS     •     TABLE FAN',330,60)
  ctx.fillRect(22,100,616,3)
  ctx.font='32px Arial';ctx.fillText('12″    /    THREE SPEEDS',330,153)
  ctx.font='28px Arial';ctx.fillText('REPAIR ATLAS    ·    STUDY MODEL',330,226)
 })
 add(base,new T.PlaneGeometry(64,28),feetLabel,0,3.85,-45).rotation.x=Math.PI/2
 // Recessed power inlet on the back of the foot.
 box(base,m.cream,[37,17,5],2,0,22,-115)
 box(base,m.dark,[31,13,4],1.8,0,22,-116.2)
 for(const x of [-5,5]){
  cylinder(base,m.black,5,.8,x,22,-118.25)
  cylinder(base,m.steel,1.45,2,x,22,-118.6)
 }
 moulding(stand,m.neck,[
  [42,97,85,32,-48],[46,92,81,31,-48],[51,81,72,31,-48],
  [62,66,62,27,-49],[93,53,53,24,-51],[159,43,45,20,-52],
  [209,44,46,20,-50],[230,49,49,21,-48],[239,51,51,22,-48],[240,49,49,22,-48]
 ])
 for(const [r,h,y,mat] of [[26.5,4,238,m.chrome],[25,4,242,m.teal],[24,4,245,m.steel]]){
  cylinder(stand,mat,r,h,0,y,-48,'y')
 }
 // A narrow inlaid accent follows the taper of the column.
 for(const x of [-5.3,5.3]){
  add(stand,tube([[x,63,-18.7],[x,93,-24.5],[x,159,-29.5],[x,209,-27],[x,224,-24.3]],.94),m.cream)
 }
 const buttons=switchBank(panel,m)
 return buttons
}

export function pivot(parent,button,m){
 box(parent,m.cream,[43,40,45],14,0,-60,-48)
 cylinder(parent,m.ivory,24,50,0,-59,-48,'x')
 for(const sign of [-1,1]){
  cylinder(parent,m.chrome,20,3,sign*26,-59,-48,'x')
  cylinder(parent,m.teal,18,3,sign*28,-59,-48,'x')
  cylinder(parent,m.ivory,15,3,sign*30,-59,-48,'x')
  const bolt=screw(parent,m,sign*32,-59,-48,6)
  bolt.rotation.y=sign*Math.PI/2
 }
 // Pin on top of the gearbox, seated on a bright sleeve.
 const pin=group(button,0,0,-104)
 cylinder(button,m.chrome,9,4,0,55,-104,'y')
 cylinder(button,m.dark,6.9,4.5,0,55,-104,'y')
 cylinder(pin,m.steel,4.8,58,0,39,0,'y')
 cylinder(pin,m.teal,8,3,0,66,0,'y')
 cylinder(pin,m.ivory,9.5,11,0,72,0,'y')
 const lip=ring(pin,m.cream,8.7,1,0,0,77)
 lip.rotation.x=Math.PI/2
 for(let i=0;i<30;i++){
  const a=tau*i/30
  cylinder(pin,m.cream,.36,8,9.42*Math.cos(a),72,9.42*Math.sin(a),'y',6)
 }
 pin.traverse(o=>{o.userData.oscillator=true})
 return pin
}
