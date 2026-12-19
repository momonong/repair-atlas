import * as T from 'three'

// The circle and the inset share one world-space target. The reference view
// follows the assembly (including the fan's moving head), not the user's orbit.
export function faultView(assembly,{center,radius,azimuth=0,elevation=0}){
 const overlay=new T.Scene(),marker=new T.Group()
 overlay.add(marker)
 for(const [inner,outer,color] of [[.8,1,0xfff5d6],[.855,.95,0xb13716]]){
  const ring=new T.Mesh(new T.RingGeometry(inner*radius,outer*radius,64),new T.MeshBasicMaterial({color}))
  ring.position.z=(inner-.8)*radius
  marker.add(ring)
 }
 const point=new T.Vector3(),eye=new T.Vector3()
 const offset=new T.Quaternion().setFromEuler(new T.Euler(-elevation,azimuth,0,'YXZ'))
 const d=radius*1.55
 const inset=new T.OrthographicCamera(-d,d,d,-d,1,850)
 const background=new T.Color()
 return (renderer,camera,{width,height,top,bottom})=>{
  center(marker.position)
  assembly.getWorldQuaternion(inset.quaternion).multiply(offset)
  inset.position.copy(marker.position)
  inset.translateZ(400)
  inset.updateMatrixWorld()
  // Project the complete ring, allowing for touch-screen readability. An
  // oblique view can hide the joint even while its centre is still on screen.
  point.copy(marker.position).applyMatrix4(camera.matrixWorldInverse)
  const size=radius*height*camera.projectionMatrix.elements[5]/(-2*point.z)
  point.applyMatrix4(camera.projectionMatrix)
  const x=(1+point.x)*width/2,y=(1-point.y)*height/2,r=Math.max(18,size)
  eye.subVectors(camera.position,marker.position).transformDirection(inset.matrixWorldInverse)
  const direct=eye.z>.76&&Math.abs(eye.y)<.36&&
   x>r&&x<width-r&&y>top+r&&y<height-bottom-r
  const clear=renderer.autoClear
  renderer.autoClear=false
  if(!direct){
   // Redraw the same moving parts inside a bordered square above the controls.
   const span=Math.round(Math.min(194,width*.36,(height-top-bottom)*.52))
   const left=width-span-12,low=bottom
   renderer.getClearColor(background)
   renderer.setScissorTest(true)
   renderer.setScissor(left-2,low-2,span+4,span+4)
   renderer.setClearColor(0xb7bfbe)
   renderer.clear()
   renderer.setScissor(left,low,span,span)
   renderer.setViewport(left,low,span,span)
   renderer.setClearColor(background)
   renderer.clear()
   renderer.render(assembly,inset)
  }
  const lens=direct?camera:inset
  marker.scale.setScalar(direct?r/size:1)
  marker.quaternion.copy(lens.quaternion)
  renderer.clearDepth()
  renderer.render(overlay,lens)
  if(!direct){
   renderer.setScissorTest(false)
   renderer.setViewport(0,0,width,height)
  }
  renderer.autoClear=clear
 }
}
