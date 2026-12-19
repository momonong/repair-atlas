import * as T from 'three'
import {finishes,floorShadow} from './fan-materials.js'
import {group,tau} from './fan-geometry.js'
import {guards,impeller} from './fan-rotor.js'
import {pedestal,pivot} from './fan-stand.js'
import {housing,motor,gearbox} from './fan-drive.js'
import {faultMarker} from './fault-marker.js'

export const fanViews=[
 ['立體',29,12,1,232,12,'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10'],
 ['正面',0,3,1,247,12,'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 18v4M6 22h12M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'],
 ['側面',90,6,1,242,0,'M6 3h3v14H6Q2 10 6 3ZM9 7h7a4 4 0 0 1 0 8H9M14 15v6M6 21h14'],
 ['背面',180,10,1,240,-8,'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 18v4M6 22h12M8 9h8m-8 3h8'],
 ['面板',-9,37,2.75,37,74,'M3 6h18v12H3ZM7 10v4m5-4v4m5-4v4']
]

// The head is 324 mm above the table. The head parts share a horizontal
// Z axis, so the guard, impeller and motor separate along the real shaft.
export const fanParts=/* @__PURE__ */ [
 ['front','前網罩','放射狀鋼絲由環形鋼圈支撐。沿著外圈看，可以找到固定前後網罩的金屬扣片。',[0,0,354],[0,114,97],[28,13]],
 ['nut','扇葉固定帽','固定帽把扇葉壓在轉軸上。沿著外緣排列的細齒，讓手指更容易握住。',[0,0,247],[0,9,72],[29,20]],
 ['blades','三葉扇葉','葉片從根部到末端逐漸扭轉。轉到側面，就能看出葉面推動空氣的角度。',[0,0,132],[14,111,50],[-21,12]],
 ['rear','後網罩','網罩中心的固定盤接在馬達前端。背面上方有提把，外圈與前網罩相扣。',[0,0,8],[0,136,-24],[139,19]],
 ['rotor','轉子與轉軸','轉軸前端帶著扇葉旋轉，後端的螺旋狀蝸桿則把動力傳給擺頭齒輪。',[0,0,-84],[0,0,-36],[71,14]],
 ['stator','定子與線圈','銅線繞成線圈，通電後產生磁場，帶動中央的轉子。線圈及鐵芯的數量與排列為示意。',[0,0,-197],[18,34,-45],[30,14]],
 ['drive','擺頭齒輪組','蝸桿帶動減速齒輪，偏心曲柄透過連桿讓機頭來回轉動。在「看運作」選「有風不擺」，觀察連桿脫落後仍在轉動的曲柄。',[0,0,-273],[2,10,-105],[126,35]],
 ['cover','馬達外殼','外殼包覆馬達與減速機構。轉到背面，可以看到放射狀的散熱孔和中央固定螺絲。',[0,0,-425],[35,26,-101],[146,22]],
 ['pin','擺頭鈕','按下擺頭鈕，曲柄與連桿就能帶著機頭轉向。拉起時，扇葉仍然轉動，機頭會停在當下的方向。',[0,47,-273],[0,70,-104],[136,24]],
 ['pivot','俯仰座','兩側的圓形樞軸支撐機頭，供調整仰角。座下的套環連接立柱，機頭可繞著它左右擺動。',[0,-58,-30],[23,-59,-46],[126,18]],
 ['stand','立柱','立柱從底座向上收窄。頂端的套環承托機頭，機頭左右擺動時立柱保持固定。',[0,-60,0],[16,157,-45],[38,13]],
 ['panel','風速按鍵','四個互鎖按鍵分別對應停止、弱、中、強。回到外觀後可以直接點按鍵試轉。',[0,-57,133],[0,44,80],[-19,45]],
 ['base','底座','寬底座讓機頭擺動時保持平穩。翻到底面，可以看到腳墊、底板固定螺絲和通風槽。',[0,-115,0],[56,20,64],[26,-33]]
].map(([id,name,description,move,anchor,view],i)=>({
 id,name,description,move,anchor,view,number:String(i+1).padStart(2,'0')
}))

export function fan(scene,yaw){
 const root=group(scene)
 const head=group(root,0,324,-48)
 const m=finishes(yaw)
 const shadow=floorShadow(scene,yaw)
 const g={}
 for(const part of fanParts){
  const stationary=['stand','base','panel'].includes(part.id)
  const node=group(stationary?root:head,0,0,stationary?0:48)
  node.name=part.id
  part.group=g[part.id]=node
  part.origin=node.position.clone()
  part.delta=new T.Vector3(...part.move)
  part.anchor3=new T.Vector3(...part.anchor)
 }
 guards(g.front,g.rear,m)
 const spinBlades=group(g.blades),spinCap=group(g.nut),spinRotor=group(g.rotor)
 impeller(spinBlades,spinCap,m)
 const keys=pedestal(g.stand,g.base,g.panel,m)
 const pin=pivot(g.pivot,g.pin,m)
 housing(g.cover,m)
 motor(g.stator,spinRotor,m)
 const drive=gearbox(g.drive,m)
 let phase=0,crankPhase=0,drop=0,angle=0,velocity=0
 drive(0,0)
 root.updateMatrixWorld(true)
 // Share materials within a part but keep clipping and selection independent.
 for(const part of fanParts){
  const box=new T.Box3().setFromObject(part.group,true)
  part.center=box.getCenter(new T.Vector3())
  part.size=box.getSize(new T.Vector3())
  const palette=new Map()
  part.canSlice=['cover','front','rear','stator'].includes(part.id)
  part.guard=['front','nut','blades','rear'].includes(part.id)
  part.faces=[]
  part.group.traverse(mesh=>{
   if(!mesh.isMesh)return
   mesh.userData.part=part
   if(mesh.userData.sectionFace)part.faces.push(mesh)
   const original=mesh.material
   if(!palette.has(original)){
    const mat=original.clone()
    mat.uniforms.facing.value=yaw
    palette.set(original,mat)
   }
   mesh.material=palette.get(original)
  })
  part.materials=[...palette.values()]
 }

 const marker=faultMarker(g.drive,21,17,-50,-104,Math.PI/2)
 function animate(dt,settings){
  const {speed,swing,fault}=settings
  const target=[0,.85,1.6,2.55][speed]
  velocity=T.MathUtils.damp(velocity,target,target?4:3,dt)
  if(!speed&&velocity<.008)velocity=0
  // Slow-motion demonstration. Keep gear engagement visible on low speed.
  const delta=velocity*tau*dt
  angle+=delta
  // The swing switch still engages the crank in the fault example. Only
  // the linkage and head stop. Rejoin at the current crank angle smoothly.
  const step=swing?delta*3/54:0
  crankPhase+=step
  if(!fault){
   phase+=step
   const offset=crankPhase-phase
   const gap=Math.atan2(Math.sin(offset),Math.cos(offset))
   phase=Math.abs(gap)<.001?crankPhase:phase+gap*(1-Math.exp(-8*dt))
  }
  drop=T.MathUtils.damp(drop,fault?1:0,9,dt)
  if(!fault&&drop<.001)drop=0
  head.rotation.y=drive(angle,phase,crankPhase,drop)
  spinRotor.rotation.z=spinCap.rotation.z=spinBlades.rotation.z=angle
  return velocity>0||speed>0||drop>0||crankPhase!==phase
 }

 function update(spread,depth,focus,amount,hover,quarter,settings,view){
  if(!settings.running){
   // Settle the linkage and blades into the inspection pose as the camera
   // moves. Keep the last running orientation for the first frame.
   if(!view.run)velocity=phase=crankPhase=angle=drop=0
   const swing=Math.atan2(Math.sin(phase),Math.cos(phase))*view.run
   const travel=(tau-angle%tau)%tau
   const turn=angle+travel*(1-view.run)
   head.rotation.y=drive(turn,swing,crankPhase+(tau-crankPhase%tau)%tau*(1-view.run),drop*view.run)
   spinRotor.rotation.z=spinCap.rotation.z=spinBlades.rotation.z=turn
  }
  marker.visible=settings.running&&settings.fault&&view.close>.5
  pin.position.y=settings.swing?-7*view.run:0
  keys.forEach((key,i)=>{
   const idle=i===0?-2:4
   key.position.y=T.MathUtils.lerp(idle,i===settings.speed?-2:4,view.run)
  })
  const sin=Math.sin(head.rotation.y),cos=Math.cos(head.rotation.y)
  // The two cut faces sweep outwards from the centre of the near side.
  // At the full 180° opening the two planes coincide with the shaft.
  const tilt=(1-view.cut)*Math.PI/2
  const along=Math.cos(tilt),across=Math.sin(tilt)
  for(const part of fanParts){
   const node=part.group
   node.position.copy(part.origin).addScaledVector(part.delta,spread)
   const alpha=(part===focus?1:1-amount)*(part.guard?1-view.close:1)
   node.visible=alpha>.005
   if(!node.visible)continue
   const slice=view.cut>0&&part.canSlice
   for(const face of part.faces){
    face.visible=slice
    if(slice)face.rotation.z=face.userData.sectionFace*tilt
   }
   for(const mat of part.materials){
    const u=mat.uniforms
    if(slice&&mat.name!=='cut'){
     u.plane.value.set(cos,0,-sin,head.position.z*sin).multiplyScalar(along)
     u.cutEdge.value.set(across,head.position.y*across)
    }else{
     u.plane.value.set(0,0,0,0)
     u.cutEdge.value.set(0,0)
    }
    u.highlight.value=part===hover?1:0
    u.separation.value=Math.min(1,spread*5+amount)
    u.opacity.value=alpha
    mat.transparent=mat.name==='blade'||alpha<1
    mat.depthWrite=!mat.transparent
   }
  }
  shadow.visible=spread<.1&&amount<1
  shadow.material.uniforms.opacity.value=(1-amount)*Math.max(0,1-spread*10)
 }
 return {root,update,animate}
}
