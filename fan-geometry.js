import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const tau=2*Math.PI
export function add(parent,geometry,material,x=0,y=0,z=0){
 const mesh=new T.Mesh(geometry,material)
 mesh.position.set(x,y,z)
 parent.add(mesh)
 return mesh
}

export function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 g.position.set(x,y,z)
 parent.add(g)
 return g
}

export function box(parent,material,size,round,x,y,z){
 return add(parent,new RoundedBoxGeometry(...size,3,round),material,x,y,z)
}

export function cylinder(parent,material,radius,length,x,y,z,axis='z',segments=60){
 const mesh=add(parent,new T.CylinderGeometry(radius,radius,length,segments),material,x,y,z)
 if(axis==='z')mesh.rotation.x=Math.PI/2
 if(axis==='x')mesh.rotation.z=-Math.PI/2
 return mesh
}

export function ring(parent,material,radius,gauge,z,x=0,y=0){
 return add(parent,new T.TorusGeometry(radius,gauge,10,Math.max(56,Math.ceil(radius*1.45))),material,x,y,z)
}

// A section through a turned component has two profiles on the axial plane.
// These faces belong to the component and follow it during disassembly.
export function turned(parent,material,profile,cutMaterial,segments=96){
 const shape=profile.map(([r,z])=>new T.Vector2(r,z))
 const shell=add(parent,new T.LatheGeometry(shape,segments),material)
 shell.rotation.x=Math.PI/2
 if(cutMaterial){
  // Each half can turn about the shaft to cap a widening sector.
  for(const sign of [-1,1]){
   const half=new T.Shape(profile.map(([r,z])=>new T.Vector2(sign*r,z)))
   const face=new T.ShapeGeometry(half)
   face.rotateY(-Math.PI/2)
   face.rotateX(Math.PI/2)
   const cap=add(parent,face,cutMaterial)
   cap.userData.sectionFace=sign
   cap.visible=false
  }
 }
 return shell
}

export function tube(points,radius,segments=32,sides=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 return new T.TubeGeometry(curve,segments,radius,sides,false)
}

// Merge the many identical wires into a single draw while keeping their round sections.
export function radial(parent,material,geometry,count,angle=0){
 const pieces=[]
 for(let i=0;i<count;i++)pieces.push(geometry.clone().rotateZ(angle+tau*i/count))
 return add(parent,mergeGeometries(pieces),material)
}

export function screw(parent,m,x,y,z,radius=3,back=false){
 const unit=group(parent,x,y,z)
 if(back)unit.rotation.y=Math.PI
 cylinder(unit,m.zinc,radius*1.15,.65,0,0,0)
 cylinder(unit,m.steel,radius,1.2,0,0,.64)
 ring(unit,m.chrome,radius-.22,.24,1.14)
 const cross=group(unit,0,0,1.26)
 cross.rotation.z=.48+x*.03
 for(const angle of [0,Math.PI/2]){
  const slot=add(cross,new T.BoxGeometry(radius*1.38,radius*.27,.09),m.dark)
  slot.rotation.z=angle
 }
 return unit
}

// Loft a succession of rounded rectangles. Each row is one moulding station,
// ordered from bottom to top: y, width, depth, corner radius, z centre.
export function moulding(parent,material,rows){
 const points=[],indices=[],steps=12,count=(steps+1)*4
 for(const [y,width,depth,r,z=0] of rows){
  for(let j=0;j<4;j++){
   const cx=(width/2-r)*(j===0||j===3?1:-1)
   const cz=(depth/2-r)*(j<2?1:-1)
   for(let i=0;i<=steps;i++){
    const a=(j+i/steps)*Math.PI/2
    points.push(cx+r*Math.cos(a),y,z+cz+r*Math.sin(a))
   }
  }
 }
 for(let j=0;j<rows.length-1;j++){
  for(let i=0;i<count;i++){
   const a=j*count+i,b=j*count+(i+1)%count
   indices.push(a,a+count,b,b,a+count,b+count)
  }
 }
 const top=(rows.length-1)*count
 for(let i=1;i<count-1;i++)indices.push(0,i,i+1,top,top+i+1,top+i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return add(parent,geo,material)
}
