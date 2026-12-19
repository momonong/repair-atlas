import * as T from 'three'
import {add,box,cylinder,group,radial,ring,screw,tau,tube,turned} from './fan-geometry.js'

// Each station is the left edge, right edge and span of the blade. The pitch
// is largest near the hub. A rounded rim connects the two skins of the aerofoil.
function bladeGeometry(){
 const stations=[
  [-12,15,17],[-20,23,30],[-35,32,48],[-51,37,70],[-65,40,94],
  [-69,38,111],[-64,33,124],[-54,24,135],[-40,11,144],[-24,-6,149],[-16,-16,150]
 ]
 const span=60,chord=28
 const edge=side=>new T.CatmullRomCurve3(stations.map(row=>new T.Vector3(row[side],row[2],0)))
 const left=edge(0),right=edge(1)
 const vertices=[],uv=[],indices=[]
 const section=[]
 for(let j=0;j<=chord;j++)section.push([j/chord,0,1])
 for(let j=1;j<6;j++)section.push([1,Math.sin(j*Math.PI/6),Math.cos(j*Math.PI/6)])
 for(let j=chord;j>=0;j--)section.push([j/chord,0,-1])
 for(let j=1;j<6;j++)section.push([0,-Math.sin(j*Math.PI/6),-Math.cos(j*Math.PI/6)])
 const count=section.length
 for(let i=0;i<=span;i++){
  const t=i/span
  const a=left.getPoint(t),b=right.getPoint(t)
  for(const [u,dx,dz] of section){
   const radius=(1.76-.6*t)*Math.min(1,(span-i)/2)
   const x=T.MathUtils.lerp(a.x,b.x,u)+dx*radius
   const y=T.MathUtils.lerp(a.y,b.y,u)
   const pitch=.54-.30*(y/150)
   const camber=6.8*Math.sin(Math.PI*u)*Math.sin(t*Math.PI)
   const z=44+(x+13)*pitch+camber+dz*radius
   vertices.push(x,y,z);uv.push(u,t)
  }
 }
 for(let i=0;i<span;i++){
  for(let j=0;j<count;j++){
   const a=i*count+j,b=i*count+(j+1)%count
   indices.push(a,b,a+count,b,b+count,a+count)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}

export function impeller(blades,nut,m){
 const shape=bladeGeometry()
 for(let i=0;i<3;i++){
  const a=i*tau/3-.31
  add(blades,shape,m.blade).rotation.z=a
  const rib=group(blades)
  rib.rotation.z=a
  add(rib,tube([[0,24,52],[0,32,52.5],[-3,42,52],[-6,54,51.6]],1.25,16),m.hub)
 }
 turned(blades,m.hub,[[6,26],[27,26],[31,27],[32.5,29],[32,54],[31,58],[28,60],[6,60],[6,26]],m.cut)
 for(const z of [28,32,55])ring(blades,m.hub,32,.8,z)
 turned(blades,m.brass,[[4,22],[8,22],[8,60],[4,60],[4,22]],m.cut)
 turned(nut,m.ivory,[[5,60],[22,60],[24,61],[24,70],[23,72],[18,75],[9,76],[0,76],[0,69],[5,69],[5,60]],m.cut)
 radial(nut,m.cream,new T.CylinderGeometry(.6,.6,7,8).rotateX(Math.PI/2).translate(23.9,0,65.7),48)
 ring(nut,m.cream,15,.7,75.1)
 cylinder(nut,m.chrome,5,1,0,0,76)
}

// Custom italic lettering drawn on the enamel badge and speed selector.
export function wordmark(ctx,x,y,size){
 ctx.save()
 ctx.translate(x,y)
 ctx.transform(size,0,-size*.23,size,0,0)
 ctx.translate(-92,-26)
 const letters=[
  'M0 53 19 1H38L55 53H40L37 43H17L14 53ZM21 32H34L28 12Z',
  'M60 6H74V15H84V25H74V39Q74 44 79 44H84V53H71Q60 53 60 42V25H54V15H60Z',
  'M90 1H104V53H90Z',
  'M111 26Q112 14 131 14Q149 14 149 28V53H136L135 49Q129 55 120 54Q109 52 109 42Q109 32 124 30L135 28Q135 21 129 22Q124 22 124 26ZM135 36Q121 37 123 43Q125 48 132 44Q135 42 135 36Z',
  'M154 41H167Q168 46 174 46Q179 46 179 42Q179 40 168 38Q154 36 154 26Q154 14 172 14Q190 14 191 26H178Q177 22 172 22Q167 22 167 25Q167 28 178 30Q193 32 193 42Q193 54 173 54Q154 54 154 41Z'
 ]
 for(const path of letters)ctx.fill(new Path2D(path),'evenodd')
 ctx.restore()
}

function badge(front,m){
 turned(front,m.chrome,[[0,108],[40,108],[41.5,109],[41.5,112],[40,114],[36,115],[0,115],[0,108]],m.cut)
 ring(front,m.dark,39,.8,114)
 ring(front,m.gold,35.2,.85,115.2)
 const face=m.decal(768,768,ctx=>{
  ctx.fillStyle='#113846';ctx.fillRect(0,0,768,768)
  const sheen=ctx.createLinearGradient(80,0,640,768)
  sheen.addColorStop(0,'#3f7f89');sheen.addColorStop(.43,'#155565');sheen.addColorStop(1,'#0a2939')
  ctx.fillStyle=sheen;ctx.fillRect(0,0,768,768)
  ctx.strokeStyle='#f6dca3';ctx.lineWidth=3
  ctx.beginPath();ctx.arc(384,384,354,0,tau);ctx.stroke()
  ctx.fillStyle='#fff6d9';wordmark(ctx,372,352,3)
  ctx.font='bold 32px Arial, sans-serif';ctx.fillText('E L E C T R I C',384,519)
 })
 add(front,new T.CircleGeometry(34.75,100),face,0,0,115.6)
}

export function guards(front,rear,m){
 // Bowed radial wires are welded to hoops on the inside of the cage.
 const face=tube([[40,0,108],[70,0,104],[108,0,98],[138,0,90],[156,0,81],
  [165,0,72],[169,0,61],[170,0,48]],.99,32,8)
 const back=tube([[55,0,-4],[90,0,.1],[128,0,5],[148,0,10],[163,0,18],
  [168,0,25],[170,0,39]],1.03,28,8)
 radial(front,m.wire,face,72)
 radial(rear,m.backWire,back,56,Math.PI/60)
 for(const [r,z] of [[41,106.7],[87,100],[135,88.8],[165,67.5],[170,48]])ring(front,m.wire,r,1.55,z)
 for(const [r,z] of [[56,-4],[110,4.3],[160,18.2],[170,39]])ring(rear,m.backWire,r,1.55,z)
 // The split rim and clasp are separately modelled, down to the latch screw.
 turned(front,m.ivory,[[168,43],[172,43],[173,44],[173,50],[172,51.5],[168,51.5],[168,43]],m.cut,160)
 turned(rear,m.ivory,[[168,35],[172,35],[173,36],[173,42],[172,43],[168,43],[168,35]],m.cut,160)
 for(const [piece,z] of [[front,44],[rear,42]])ring(piece,m.chrome,172.6,.93,z)
 ring(rear,m.dark,172.5,.5,43)
 for(const a of [0,1.17,-1.17,2.21,-2.21]){
  const clip=group(front)
  clip.rotation.z=a
  box(clip,m.steel,[13,3.5,20],1.6,0,-173,43)
  box(clip,m.chrome,[13,9,2.8],1.2,0,-170,52)
  box(clip,m.chrome,[13,8,2.8],1.2,0,-170,34)
  screw(clip,m,0,-170,53,2.35)
 }
 turned(rear,m.steel,[[19,-8],[60,-8],[61,-6],[60,-2],[20,-2],[19,-8]],m.cut)
 for(let i=0;i<4;i++)screw(rear,m,43*Math.cos(i*tau/4),43*Math.sin(i*tau/4),-1.9,3.9)
 // Folded carry handle behind the top edge.
 const grip=[[-54,120,7],[-53,129,-13],[-45,134,-24],[-31,136,-25],
  [31,136,-25],[45,134,-24],[53,129,-13],[54,120,7]]
 add(rear,tube(grip,2.65,56),m.chrome)
 cylinder(rear,m.cream,5.6,66,0,136,-25,'x')
 for(const x of [-32,32])cylinder(rear,m.steel,5.85,2.8,x,136,-25,'x')
 badge(front,m)
}
