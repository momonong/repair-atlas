// Common vertical section through a vessel and the mechanism below it.
import * as T from 'three'
import {finishes} from './fan-materials.js'
import {add,group} from './fan-geometry.js'
import {faultMarker} from './fault-marker.js'

export function lathe(parent,mat,profile,cut,segments=96){
 const path=profile.map(([r,y])=>new T.Vector2(r,y))
 const wall=add(parent,new T.LatheGeometry(path,segments),mat)
 if(cut){
  wall.userData.slice=true
  const cap=new T.ShapeGeometry(new T.Shape(path)).rotateY(-Math.PI/2)
  for(const sign of [-1,1]){
   const face=add(parent,cap,cut)
   face.userData.sectionFace=sign
   face.visible=false
  }
 }
 return wall
}

export function hoop(parent,mat,radius,y,gauge=1){
 return add(parent,new T.TorusGeometry(radius,gauge,10,96),mat,0,y).rotateX(Math.PI/2)
}

// Follow a cylindrical label around the front of a vessel.
export function label(parent,mat,radius,y,width,height){
 const arc=width/radius
 return add(parent,new T.CylinderGeometry(radius,radius,height,40,1,true,-arc/2,arc),mat,0,y)
}

export function partsList(rows){
 return rows.map(([id,name,description,move,anchor,view],i)=>({
  id,name,description,move,anchor,view,number:String(i+1).padStart(2,'0')
 }))
}

export function cameraLayout({views,section,run,close,explode,fullSize,openSize,detailSize,closeSize}){
 function home(mode,style,spread,detail){
  if(mode==='whole')return [...views[0].slice(1,6),0,0,0,0,200,0]
  const open=mode==='explode',tight=mode==='section'&&style==='quarter'
  const [az,el,y,x=0]=open?explode:detail?close:tight?section:run
  const target=open?views[0][4]+(y-views[0][4])*spread:y
  return [az,el,1,target,0,0,0,x,open?spread:0,tight||detail?0:200,0]
 }
 function framing(width,height,phone,short,view,pose){
  const top=short?62+32*view.run:phone?201-50*view.whole:102+view.run*(Math.min(162,Math.max(108,.15*height))-64)
  const bottom=short?62:phone?146+50*view.whole:94
  const room=Math.max(130,height-top-bottom)
  const fit=([w,h])=>Math.max(w/width,h/room)
  const full=fit(fullSize),detail=T.MathUtils.lerp(fit(detailSize),fit(closeSize),view.run)
  const base=full+(fit(openSize)-full)*pose[8]+(detail-full)*(1-pose[9]/200)
  return {base,shift:(top-bottom)/2,width,height,top,bottom}
 }
 return {views,home,framing}
}

function shadow(scene,radius){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{fade:{value:1}},
  vertexShader:'varying vec2 p; void main(){p=(uv-.5)*4.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float fade;
   void main(){
    float contact=1.-smoothstep(.81,1.05,length(p));
    float ambient=exp(-1.6*dot(p-vec2(.14),p-vec2(.14)));
    gl_FragColor=vec4(.13,.11,.08,fade*(.58*contact+.32*ambient));
   }`
 })
 return add(scene,new T.PlaneGeometry(radius*4,radius*4),mat).rotateX(-Math.PI/2)
}

export function assembly(scene,yaw,parts,radius,build){
 const root=group(scene),floor=shadow(scene,radius)
 const nodes={}
 for(const part of parts){
  part.group=nodes[part.id]=group(root)
  part.delta=new T.Vector3(...part.move)
  part.anchor3=new T.Vector3(...part.anchor)
 }
 const mechanism=build(nodes,finishes(yaw),root)
 root.updateMatrixWorld(true)
 for(const part of parts){
  const bounds=new T.Box3().setFromObject(part.group,true)
  part.center=bounds.getCenter(new T.Vector3())
  part.size=bounds.getSize(new T.Vector3())
  const whole=new Map(),sliced=new Map()
  part.faces=[]
  part.group.traverse(mesh=>{
   if(!mesh.isMesh)return
   mesh.userData.part=part
   if(mesh.userData.sectionFace)part.faces.push(mesh)
   const palette=mesh.userData.slice?sliced:whole
   const original=mesh.material
   if(!palette.has(original)){
    const mat=original.clone()
    mat.uniforms.facing.value=yaw
    mat.uniforms.cutAxis.value.set(1,0)
    mat.userData.slice=palette===sliced
    palette.set(original,mat)
   }
   mesh.material=palette.get(original)
  })
  part.materials=[...whole.values(),...sliced.values()]
 }
 function update(spread,depth,focus,amount,hover,quarter,state,view){
  const angle=view.cut*Math.PI/2
  for(const part of parts){
   part.group.position.copy(part.delta).multiplyScalar(spread)
   const alpha=part===focus?1:1-amount
   part.group.visible=alpha>.005
   for(const face of part.faces){
    face.visible=angle>0
    face.rotation.y=face.userData.sectionFace*angle
   }
   for(const mat of part.materials){
    const u=mat.uniforms
    if(mat.userData.slice){
     u.plane.value.z=Math.sin(angle)
     u.cutEdge.value.x=Math.cos(angle)
    }
    u.highlight.value=part===hover?1:0
    u.opacity.value=alpha
    mat.transparent=u.finish.value===16||alpha<1
    mat.depthWrite=!mat.transparent
   }
  }
  floor.material.uniforms.fade.value=(1-amount)*Math.max(0,1-10*spread)
  mechanism.pose(state,view,spread)
 }
 return {root,update,animate:mechanism.animate,drawFault:jointView(root,mechanism.joint)}
}

// If the joint leaves the visible cutaway, render the same moving assembly
// from the open side in a small viewport. Never move the user's camera.
function jointView(root,{center,radius,side=1}){
 const overlay=new T.Scene(),point=new T.Vector3(),eye=new T.Vector3()
 const ring=faultMarker(overlay,radius,0,0,0)
 ring.visible=true
 const d=radius*1.55
 const inset=new T.OrthographicCamera(-d,d,d,-d,1,850)
 return (renderer,camera,{width,height,top,bottom},cut)=>{
  center(ring.position)
  point.copy(ring.position).applyMatrix4(camera.matrixWorldInverse)
  const size=radius*height*camera.projectionMatrix.elements[5]/(-2*point.z)
  point.applyMatrix4(camera.projectionMatrix)
  const x=(1+point.x)*width/2,y=(1-point.y)*height/2,r=Math.max(18,size)
  eye.subVectors(camera.position,ring.position).normalize()
  const visible=cut===1&&eye.z>.76&&Math.abs(eye.y)<.36&&
   x>r&&x<width-r&&y>top+r&&y<height-bottom-r
  const clear=renderer.autoClear
  renderer.autoClear=false
  if(!visible){
   const span=Math.round(Math.min(194,width*.36,(height-top-bottom)*.52))
   const left=side>0?width-span-12:12,low=Math.round(bottom+8)
   inset.position.copy(ring.position)
   inset.position.z+=400
   inset.updateMatrixWorld()
   renderer.setScissorTest(true)
   renderer.setScissor(left-2,low-2,span+4,span+4)
   renderer.setClearColor(0xb7bfbe)
   renderer.clear()
   renderer.setScissor(left,low,span,span)
   renderer.setViewport(left,low,span,span)
   renderer.setClearColor(0xf4f4f2)
   renderer.clear()
   renderer.render(root,inset)
  }
  const lens=visible?camera:inset
  ring.scale.setScalar(visible?r/size:1)
  ring.quaternion.copy(lens.quaternion)
  renderer.clearDepth()
  renderer.render(overlay,lens)
  if(!visible){
   renderer.setScissorTest(false)
   renderer.setViewport(0,0,width,height)
  }
  renderer.autoClear=clear
 }
}
