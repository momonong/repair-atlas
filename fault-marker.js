import * as T from 'three'

// Mark the failed joint in its own assembly so it follows the camera orbit
// and disappears behind the housing when viewed from the other side.
export function faultMarker(parent,radius,x,y,z,azimuth=0){
 const marker=new T.Group()
 marker.position.set(x,y,z)
 marker.rotation.y=azimuth
 for(const [inner,outer,color] of [[.8,1,0xfff5d6],[.855,.95,0xb13716]]){
  const ring=new T.Mesh(new T.RingGeometry(inner*radius,outer*radius,64),new T.MeshBasicMaterial({color}))
  ring.position.z=(inner-.8)*radius
  marker.add(ring)
 }
 marker.visible=false
 parent.add(marker)
 return marker
}
