import * as T from 'three'

// Slice a closed surface of revolution on z = depth. Clip its meridian to
// r >= |depth| first, then mirror x = sqrt(r² - depth²) for the two edges.
function halves(profile,depth){
 const radius=Math.abs(depth), side=[]
 let a=profile.at(-1)
 for(const b of profile){
  if((a.x<radius)!==(b.x<radius)){
   const t=(radius-a.x)/(b.x-a.x)
   side.push(new T.Vector2(0,T.MathUtils.lerp(a.y,b.y,t)))
  }
  if(b.x>=radius)side.push(new T.Vector2(Math.sqrt(b.x*b.x-depth*depth),b.y))
  a=b
 }
 return side.length<3 ? [] : [side,side.map(v=>new T.Vector2(-v.x,v.y))]
}

// Measured from the front (+Z) toward the right handle (+X).
export const quarterStart = T.MathUtils.degToRad(16)
export const quarterEnd = quarterStart + Math.PI / 2

export function quarterPlanes(normals, opening) {
 const end = quarterStart + opening
 return normals.set(Math.cos(quarterStart), -Math.sin(quarterStart), -Math.cos(end), Math.sin(end))
}

// Ray hits must use the same two half-spaces as the visible WebGL fragments.
export function cutContains(point, group, uniforms) {
 if (!uniforms?.cut) return false
 const x = point.x - group.position.x
 const z = point.z - group.position.z
 const planes = uniforms.quarterPlanes.value
 return z > uniforms.cut.value + .01 ||
   (x * planes.x + z * planes.y > .01 && x * planes.z + z * planes.w > .01)
}

function surface(contours, material, edgeMaterial) {
 const face = new T.Mesh(new T.ShapeGeometry(contours.map(points => new T.Shape(points))), material)
 const segments = []
 for (const points of contours) {
  for (let i = 0; i < points.length; i++) {
   const a = points[i], b = points[(i + 1) % points.length]
   if (a.x === 0 && b.x === 0) continue // The mirrored plane halves share this seam.
   segments.push(a.x, a.y, 0, b.x, b.y, 0)
  }
 }
 const outline = new T.BufferGeometry()
 outline.setAttribute('position', new T.Float32BufferAttribute(segments, 3))
 const lines = new T.LineSegments(outline, edgeMaterial)
 lines.position.z = .04
 lines.raycast = () => {}
 face.add(lines)
 face.name = '切面'
 return face
}

export function sectionFaces(root) {
 const material = new T.ShaderMaterial({
  side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  uniforms: {hatched: {value: ['knob', 'smallLid', 'heat'].includes(root.name) ? 1 : 0}},
  vertexShader: `varying vec2 planePoint;
   void main(){planePoint=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float hatched;
   varying vec2 planePoint;
   void main(){
    float t=(planePoint.x+planePoint.y)/6.5;
    float distanceToLine=abs(fract(t+.5)-.5);
    float aa=max(fwidth(t),.012);
    float ink=(1.-smoothstep(.035-aa*.45,.035+aa*.45,distanceToLine))*hatched;
    gl_FragColor=vec4(mix(vec3(.8157,.5451,.4431),vec3(.573,.327,.25),.7*ink),1.);
   }`
 })
 const edges = new T.LineBasicMaterial({color: 0x865648, toneMapped: false, depthWrite: false})
 const cuts = []
 for (const mesh of root.children) {
  const profile = mesh.geometry?.parameters?.points
  if (!profile || mesh.rotation.x || mesh.position.length()) continue
  const first = surface([profile], material, edges)
  const second = first.clone()
  first.rotation.y = quarterStart - Math.PI / 2
  mesh.add(first, second)
  first.visible = second.visible = false
  cuts.push({mesh, profile, first, second, front: null})
 }
 let previousDepth
 return (depth, opening) => {
  for (const cut of cuts) {
   cut.first.visible = cut.second.visible = opening > 0
   if (opening > 0) cut.second.rotation.y = cut.first.rotation.y + opening
   if (depth !== previousDepth && depth < 140) {
    if (cut.front) {
     cut.mesh.remove(cut.front)
     cut.front.geometry.dispose()
     cut.front.children[0].geometry.dispose()
    }
    cut.front = surface(halves(cut.profile, depth), material, edges)
    cut.front.position.z = depth
    cut.front.userData.part = cut.mesh.userData.part
    cut.mesh.add(cut.front)
   }
   if (cut.front) cut.front.visible = depth < 140
  }
  previousDepth = depth
 }
}
