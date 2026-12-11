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

export function sectionFaces(root){
 const material=new T.ShaderMaterial({
  side:T.DoubleSide, polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`void main(){
   float stripe = smoothstep(.27,.33,fract((gl_FragCoord.x+gl_FragCoord.y)*.12));
   gl_FragColor=vec4(mix(vec3(.58,.30,.13),vec3(.96,.66,.33),stripe),1.);
  }`
 })
 const cuts=[]
 root.traverse(o=>{
  if(o.geometry?.parameters?.points && !o.rotation.x && !o.position.length()){
   cuts.push([o,o.geometry.parameters.points])
  }
 })
 for(const pair of cuts){
  const face=new T.Mesh(new T.BufferGeometry(),material)
  face.name='切面'
  pair[0].add(face);pair.push(face)
 }
 let previous
 return depth=>{
  if(previous===depth)return
  previous=depth
  for(const [,profile,face] of cuts){
   face.visible=depth<140
   if(!face.visible)continue
   const shapes=halves(profile,depth).map(points=>new T.Shape(points))
   face.geometry.dispose()
   face.geometry=new T.ShapeGeometry(shapes)
   face.position.z=depth
  }
 }
}
