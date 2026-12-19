import {parts} from './parts.js'
import {sectionFaces, quarterPlanes} from './section.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { materials, printTexture, makeShadow } from './studio.js'
import { cooking } from './cooker-run.js'

// millimetres, y up. Front is +Z. Shape study of TAC-10L-DG.
// Catalogue silhouette & markings: https://www.tatung.com/Product/Consumer/5037
const pi=Math.PI
const point=(x,y)=>new T.Vector2(x,y)
function lathe(profile,segments=144){
 const points=[point(...profile[0])]
 for(const seg of profile.slice(1)){
  if(seg.length===2) points.push(point(...seg))
  else {
   const [x1,y1,x2,y2,x3,y3,n=12]=seg
   const arc=new T.CubicBezierCurve(points.at(-1),point(x1,y1),point(x2,y2),point(x3,y3))
   points.push(...arc.getPoints(n).slice(1))
  }
 }
 return new T.LatheGeometry(points,segments)
}
function add(parent,name,geo,material,x=0,y=0,z=0){
 const obj=new T.Mesh(geo,material)
 obj.name=name;obj.position.set(x,y,z);parent.add(obj);return obj
}
function rounded(parent,name,sz,rad,mat,x,y,z,n=4){
 return add(parent,name,new RoundedBoxGeometry(...sz,n,rad),mat,x,y,z)
}
function wire(parent,name,points,r,mat){
 const path=new T.CurvePath()
 let last=points[0]
 for(let i=1;i<points.length-1;i++){
  const p=points[i],a=p.clone().lerp(points[i-1],3/p.distanceTo(points[i-1])),b=p.clone().lerp(points[i+1],3/p.distanceTo(points[i+1]))
  path.add(new T.LineCurve3(last,a));path.add(new T.QuadraticBezierCurve3(a,p,b));last=b
 }
 path.add(new T.LineCurve3(last,points.at(-1)))
 add(parent,name,new T.TubeGeometry(path,132,r,14,false),mat)
}
function housing(groups,m){
 const {body:root,basin,base,feet}=groups
 add(root,'翠綠烤漆外殼',lathe([
  [96,10.4],[97,10.25],[98,9.8],[99,9.5],[103,9.5],
  [110,9.5,112.2,14.1,113.7,19.8,16],
  [125.7,65.5,136.4,131.6,137.3,182.5,48],
  [137.35,184],[137.38,185.1,137.24,185.8,136.8,186.2],[136.35,186.42],[135.7,182.1],
  [134.7,130,124.1,66,112,20,48],[110.5,14,108,11.3,102,11.3],[96,11.8],[96,10.4]
 ],256),m.paint)
 add(basin,'外鍋與翻邊',lathe([
  [135.1,186.6],[137.2,185.45],[138.1,185.45],[138.5,185.7],[138.55,186.2],[138.8,192.6],
  [139.1,193.2,139.6,193.6,139.55,194.25,8],
  [139.5,196.25,136.1,196.3,135.95,194.2,12],
  [135.95,194.2,135.35,188.2,135.15,186,8],[134.9,184.8,134.1,184.25,132.7,184.3,8],
  [128,184.3],[126.3,184.3,125,183.7,124.8,182.4],
  [122,146,118.6,99,112.5,69,36],[110.5,59,103,56,94,56,18],[0,56],
  [0,53],[94,53],[106,53,112,56,115,68,18],[120,95,125,147,127,181,36],
  [130,181.5],[134,181.7,135,184,135.1,186.6]
 ],256),m.rim)
 add(basin,'鍋沿接縫',lathe([[129,183.87],[133.83,183.95],[133.9,184.1],[129,184.1]],224),m.seal)
 bottomCover(base,m)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  add(feet,'防滑腳',lathe([[0,0],[6,0],[7.6,.05,7.6,.45,8.2,2],[11.2,9.6],[11.3,10.8],[0,11]],64),m.foot,sx*86.4,0,sz*43)
 }
}
function lid({lid:cover,knob:root},m){
 add(cover,'外鍋蓋',lathe([
  [0,234.8],[36.5,234.8,77.5,230.35,114.2,218.25,64],
  [117.8,217,119.4,215.9,120.2,212.9,14],[122.5,205.2,125,193.7,126.55,187.15,14],
  [126.8,185.4,127.3,184.45,129.3,184.45],[132.8,184.45,133.5,185.2,133.4,186.05,6],
  [133.25,187.38,129.4,187.3,128.25,187.55,12],[127.9,187.85],
  [126.5,193.7,123.9,205.3,121.55,213.25,16],
  [120.55,216.63,118.25,218.45,114.7,219.6,22],
  [77.5,231.65,36.5,236.15,0,236.15,64]
 ],320),m.lid)
 add(root,'鍋鈕座',lathe([[0,234.85],[21.35,234.85],[22.15,235.15],[22.05,235.6],[0,236]]),m.seal)
 add(root,'鍋蓋鈕',lathe([
  [0,235.1],[21.7,235.1],[22.2,235.1,22.6,235.27,22.55,235.73],
  [22.28,237.6,22,238.7,21.92,239.25,6],
  [21.89,239.46],[21.68,239.6],[21.68,239.8],[21.94,239.98],[22,240.3],
  [22.8,247.8,24.74,257.5,25.8,263.4,18],
  [25.94,264.22,25.43,264.53,24.76,264.53,10],[21.8,264.53],[0,264.53]
 ],160),m.knob)
 // Raised concentric arcs on the lid button.
 for(let i=0;i<3;i++){
  const g=new T.Group();g.rotation.y=i*pi*2/3;root.add(g)
  for(const [r,w,gap] of [[10.4,3.15,.205],[17,3.55,.134]]){
   let p=new T.Shape()
   const a=-pi/3+gap,b=pi/3-gap
   p.absarc(0,0,r+w/2,a,b,false);p.absarc(0,0,r-w/2,b,a,true);p.closePath()
   const geo=new T.ExtrudeGeometry(p,{steps:1,depth:.3,bevelEnabled:true,bevelSize:.13,bevelThickness:.16,bevelSegments:3,curveSegments:25})
   geo.rotateX(-pi/2);geo.rotateY(-pi/6)
   add(g,'鍋鈕浮雕',geo,m.emboss,0,264.53,0)
  }
  rounded(g,'鍋鈕浮雕線',[3.4,.7,10.85],.28,m.emboss,0,264.65,-14.62)
 }
}
function handle(root,m,side){
 const group=new T.Group()
 group.scale.x=side;root.add(group)
 // Injection moulded flared ear grip, swept vertically then out from the shell.
 const s=new T.Shape()
 s.moveTo(134.3,150.6);s.lineTo(140.5,150.6)
 s.bezierCurveTo(141.78,150.6,142.1,151.1,142.1,152.7)
 s.lineTo(142.1,169.45)
 s.bezierCurveTo(142.1,173.1,142.82,174.7,146.1,176.6)
 s.bezierCurveTo(151.72,179.78,158.24,182.3,164.7,184.4)
 s.bezierCurveTo(166.3,184.9,167,184.7,168.9,183.48)
 s.bezierCurveTo(169.78,182.91,170.73,182.85,171.42,184.16)
 s.lineTo(172.78,186.9)
 s.bezierCurveTo(173.35,188.1,171.52,191.84,169.25,191.56)
 s.bezierCurveTo(157.9,190.17,146.86,186.01,136.45,181.4)
 s.lineTo(132.15,179.6);s.lineTo(132.15,151.55);s.lineTo(134.3,150.6)
 const geo=new T.ExtrudeGeometry(s,{steps:30,depth:47,curveSegments:10,bevelThickness:1.25,bevelSize:1.03,bevelSegments:6})
 const pos=geo.attributes.position
 // Curve the flanks around the belly and reduce the width at the outer end.
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)-23.5
  const t=T.MathUtils.smoothstep(x,138,173),c=z*z/590
  pos.setXYZ(i,x-c*(2.15+.45*t)-.58*t,y-.96*c,z*(1-.135*t))
 }
 // Original extrusion stores a face normal per triangle. Smooth only the moulded band.
 const start=geo.groups[1].start
 const normals=geo.attributes.normal, accum=new Map()
 geo.computeVertexNormals()
 const key=i=>Math.round(pos.getX(i)*1e3)+'/'+Math.round(pos.getY(i)*1e3)+'/'+Math.round(pos.getZ(i)*1e3)
 for(let i=start;i<pos.count;i++){
  let k=key(i); if(!accum.has(k))accum.set(k,new T.Vector3())
  accum.get(k).add(new T.Vector3().fromBufferAttribute(normals,i))
 }
 for(let i=start;i<pos.count;i++){let n=accum.get(key(i)).normalize();normals.setXYZ(i,n.x,n.y,n.z)}
 add(group,'防燙耳把',geo,m.handle)
 // fastener and countersink
 add(group,'耳把沉孔',new T.CylinderGeometry(3.75,3.75,1,48),m.seal,143,160,0).rotation.z=-pi/2
 screw(group,m,143.43,160,0,pi/2,2.65)
 if(side<0){
  const pts=[[140.5,169.7,23.2],[144.2,170.7,26.4],[146.75,201,26.4],[159,197.75,26.4],[159,197.75,-26.4],[146.75,201,-26.4],[144.2,170.7,-26.4],[140.5,169.7,-23.2]]
  wire(group,'鍋蓋架',pts.map(v=>new T.Vector3(...v)),1.18,m.chrome)
  for(const sn of [-1,1]){add(group,'架軸',new T.CylinderGeometry(2.35,2.35,2.2,32),m.seal,140.8,169.9,sn*24.1).rotation.x=pi/2}
 }
}
function screw(parent,m,x,y,z,turn=0,r=2.95){
 const g=new T.Group();g.rotation.y=turn;parent.add(g);g.position.set(x,y,z)
 add(g,'固定螺絲',lathe([[0,-1],[r,-1],[r,0],[r,.75,r*.62,1.48,0,1.48]],48),m.chrome).rotation.x=pi/2
 for(const a of [0,pi/2]){
  const cross=add(g,'螺絲十字槽',new T.BoxGeometry(.66,1.12*r,.225),m.seal,0,0,1.367)
  cross.rotation.z=a+.28
 }
 return g
}
function faceplate(root,m){
 // Each section follows the curved trapezoidal face. The back skirt nests in the shell.
 const outer=new T.Shape()
 outer.moveTo(0,8);outer.lineTo(26.7,8)
 outer.bezierCurveTo(30.3,8,31.6,9.7,31.7,12.9)
 outer.bezierCurveTo(32.05,34.7,28.55,57.22,21.7,75.6)
 outer.bezierCurveTo(21.05,77.54,20.1,78.1,18.24,78.1)
 outer.quadraticCurveTo(0,77.1,-18.24,78.1)
 outer.bezierCurveTo(-20.1,78.1,-21.05,77.54,-21.7,75.6)
 outer.bezierCurveTo(-28.55,57.22,-32.05,34.7,-31.7,12.9)
 outer.bezierCurveTo(-31.6,9.7,-30.3,8,-26.7,8);outer.lineTo(0,8)
 const path=outer.getPoints(18).slice(0,-1)
 function loft(name,rings,mat,cap=false){
  let a=[],idx=[],n=path.length
  for(let j=0;j<rings.length;j++){
   const [sx,sy,y0,z0]=rings[j]
   path.forEach((v,i)=>{
    let x=v.x*sx,y=(v.y-8)*sy+y0,z=typeof z0==='number'?z0:z0(x,y)
    a.push(x,y,z)
    if(!j)return
    let ai=(j-1)*n+i,bi=(j-1)*n+(i+1)%n
    idx.push(ai,bi,ai+n,bi,bi+n,ai+n)
   })
  }
  if(cap){
   let k=a.length/3,n0=k-n;a.push(0,40,rings.at(-1)[3])
   for(let i=0;i<n;i++)idx.push(n0+i,n0+(i+1)%n,k)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals()
  add(root,name,g,mat)
 }
 const back=(x,y)=>Math.sqrt(Math.pow(108+.292*y-.00092*y*y,2)-x*x)
 const ring=(f)=> [(1-.023*f),1-.021*f,8+.52*f,(x,y)=>T.MathUtils.lerp(back(x,y)-5,141.8,f)]
 loft('電鍋開關座',[ring(0),ring(.15),ring(.85),ring(1),[.978,.976,8.7,142.45],[.965,.967,9,143.14],[.944,.956,9.25,143.58],[.924,.943,9.45,143.75],[.897,.919,9.84,143.76],[.877,.878,10.1,143.4],[.864,.856,10.45,142.58],[.858,.844,10.75,141.86],[.855,.84,10.9,141.35]],m.bezel)
 loft('面板密封邊',[[.86,.85,10.7,141.8],[.839,.834,11.15,141.9],[.831,.821,11.42,141.8]],m.seal,true)
 loft('開關鋁板',[[.84,.833,11.12,141.78],[.832,.823,11.56,142.13],[.819,.807,11.99,142.13]],m.plate,true)
 screw(root,m,0,66.42,142.08)
 rounded(root,'開關滑槽',[4.2,19.3,.66],.33,m.seal,0,38.45,142.21)
 for(const y of [28.8,48.1])add(root,'滑槽圓角',new T.CylinderGeometry(2.1,2.1,.63,40),m.seal,0,y,142.2).rotation.x=pi/2
 // Brushed collar around the sliding post.
 const lever=new T.Group()
 root.add(lever)
 const collar=rounded(lever,'開關壓圈',[15.85,10.36,9.5],4.6,m.chrome,0,53.1,142.05,8)
 collar.scale.z=.51
 rounded(lever,'開關軸套',[12.5,8.9,5.5],2.4,m.seal,0,53,142.3,6)
 add(lever,'開關桿',new T.CylinderGeometry(2.9,2.9,7,48),m.rim,0,53,146.24).rotation.x=pi/2
 rounded(lever,'按把',[12.08,8.35,14.2],4.12,m.lever,0,53,148.15,8)
 lever.children.forEach(o=>{o.userData.cook=true})
 rounded(root,'煮飯燈框',[21.25,6.9,1.6],.72,m.seal,0,16.26,142.35)
 rounded(root,'煮飯燈罩',[19.87,5.6,1.81],.82,m.lens,0,16.26,142.54)
 return lever
}
function connector(root,m){
 const g=new T.Group();g.rotation.set(.254,Math.PI,0,"YXZ");g.position.y=55.5;root.add(g)
 rounded(g,'背面插座框',[35,19,9.5],2.25,m.paintEdge,0,0,116.5)
 rounded(g,'插座內緣',[31.2,15.6,1.8],.85,m.bezel,0,0,120.92)
 rounded(g,'插座凹面',[27.7,12.7,.85],.4,m.seal,0,0,121.46)
 for(const x of [-7.6,7.6])add(g,'接點',new T.CylinderGeometry(1.35,1.55,1.3,32),m.rim,x,0,122.13).rotation.x=pi/2
}

// Punched sheet, with real openings on both sides.
function disc(group,name,r,h,y,rows,mat){
 const shape=new T.Shape()
 shape.absarc(0,0,r,0,pi*2,false)
 for(const [radius,count,hole] of rows){
  for(let i=0;i<count;i++){
   const angle=(i+.5)*2*pi/count
   const cut=new T.Path()
   cut.absarc(radius*Math.cos(angle),radius*Math.sin(angle),hole,0,pi*2,true)
   shape.holes.push(cut)
  }
 }
 const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:10})
 geo.rotateX(-pi/2)
 add(group,name,geo,mat,0,y,0)
}
function ring(group,name,R,r,y,mat){
 const torus=new T.TorusGeometry(R,r,14,144)
 torus.rotateX(-pi/2)
 return add(group,name,torus,mat,0,y,0)
}
function bottomCover(root,m){
 disc(root,'底蓋沖孔',91,1.7,9,[[56,20,3.2],[66,24,3.2],[76,28,3.2]],m.zinc)
 add(root,'底蓋捲邊',lathe([[90,9],[94,9],[97,9.3],[97.8,9.8],[97.8,10.4],[91,10.8],[90,9]]),m.rim)
 for(const r of [22,46,85])ring(root,'加強筋',r,1.2,9,m.zinc)
 for(const a of [0,pi/2,pi,pi*1.5]){
  const g=new T.Group();g.rotation.y=a;root.add(g)
  add(g,'固定柱',new T.CylinderGeometry(4,5,7,32),m.zinc,0,14,87)
  screw(g,m,0,8.7,87).rotation.x=pi/2
 }
}
function cookware({smallLid,bowl,tray},m){
 add(smallLid,'內鍋蓋',lathe([
  [0,193.2],[63,193.2],[88,192.5],[102,188.6],[110,185.2],[115.8,185],
  [119,185,119,187.7,116,187.7],[111,187.7],[102,190.4],[88,194],[63,195],[0,195]
 ],216),m.stainless)
 add(smallLid,'提鈕',lathe([[0,195],[12,195],[12,197],[8,198],[7.5,204],[17,205],
  [19,205,19,211,16,211],[0,211]]),m.knob)
 add(bowl,'內鍋',lathe([
  [0,69],[83,69],[98,69,104,74,105,87,24],
  [109,141],[111,180],[111,182.5,112.4,182.6,115.6,182.6],
  [119.8,182.6,119.6,185.1,116,185.1],[113,185.1],
  [110,185.1,109.1,183.7,109,181],[103,87],
  [102,75,97,71,83,71,24],[0,71]
 ],240),m.stainless)
 ring(bowl,'壓紋',108.7,.55,134,m.zinc)
 disc(tray,'蒸孔',98,1.65,67,[[0,1,4],[16,6,4.1],[31,12,4.1],[46,18,4.1],[61,24,4.1],[76,30,4.1],[90,36,4.1]],m.stainless)
 ring(tray,'捲邊',98.4,1.45,67.6,m.stainless)
 for(let i=0;i<3;i++){
  const g=new T.Group();g.rotation.y=i*2*pi/3;tray.add(g)
  wire(g,'蒸盤支腳',[[-19,67,68],[-13,57.3,68],[13,57.3,68],[19,67,68]].map(v=>new T.Vector3(...v)),1.3,m.chrome)
 }
}
function mechanism({heat,thermostat:t},m){
 add(heat,'導熱盤',lathe([[0,44],[38,44],[41,46],[92,46],[96,44],[99,44],
  [101,45],[101,51],[97,53],[0,53]]),m.cast)
 for(let i=0;i<40;i++){
  const g=new T.Group();g.rotation.y=i*pi/20;heat.add(g)
  rounded(g,'散熱筋',[8,2,12],1,m.cast,0,45.6,63)
 }
 for(const r of [35,47,72,96])ring(heat,'導熱盤凸環',r,1.6,45,m.cast)
 // Sheathed element, simplified without wiring.
 const arc=new T.TorusGeometry(84,4.6,20,156,pi*1.85)
 arc.rotateZ(.575*pi);arc.rotateX(-pi/2)
 add(heat,'環形電熱管',arc,m.copper,0,42,0)
 for(const sign of [-1,1]){
  const x=19.6*sign
  add(heat,'絕緣端座',new T.CylinderGeometry(6,6,14,32),m.porcelain,x,37,-81)
  add(heat,'接柱',new T.CylinderGeometry(2.7,2.7,7,24),m.copper,x,27,-81)
 }
 for(const a of [.2,.8,1.2,1.8]){
  const g=new T.Group();g.rotation.y=a*pi;t.add(g)
  rounded(g,'壓板',[13,3,40],1.4,m.zinc,0,38,45)
  rounded(g,'支座',[12,6,11],1.5,m.zinc,0,41,59)
  screw(g,m,0,36.3,59,0,4.2).rotation.x=pi/2
 }
 add(t,'溫控座',new T.CylinderGeometry(34,35,6,80),m.zinc,0,39,0)
 rounded(t,'開關支架',[34,4,79],1.4,m.cast,0,33,8)
 rounded(t,'絕緣座',[25,12,25],2,m.brick,0,25,20)
 rounded(t,'彈片',[16,2.3,55],1,m.copper,0,24,-12).rotation.x=.12
 for(const x of [-11,11]){
  rounded(t,'支架',[4,15,51],1.7,m.zinc,x,25,-6)
  for(const z of [-24,10])screw(t,m,x,17,z).rotation.x=pi/2
 }
 for(const x of [-6,6])screw(t,m,x,18.7,20).rotation.x=pi/2
 rounded(t,'連桿',[8.6,3.4,91],1.5,m.zinc,0,26,72).rotation.x=-.195
 rounded(t,'絕緣頭',[11,8,14],2,m.brick,0,36,117)
 const heater=new T.Group();heater.rotation.y=-.35;t.add(heater)
 rounded(heater,'保溫片',[22,9,51],2,m.porcelain,51,30,0)
 rounded(heater,'保溫片壓條',[8,3,59],1.4,m.zinc,51,24,0)
 for(const z of [-19,19]){
  screw(heater,m,51,22.6,z).rotation.x=pi/2
  add(heater,'端子',new T.CylinderGeometry(2.1,2.1,7,24),m.copper,59,24,z)
 }
}
export function cooker(scene,yaw){
 const root=new T.Group();scene.add(root)
 const ink=printTexture(),m=materials(yaw,ink,new T.Vector3())
 const groups={}
 for(const {id} of parts){
  const group=groups[id]=new T.Group()
  group.name=id;root.add(group)
 }
 housing(groups,m);lid(groups,m);handle(groups.left,m,-1);handle(groups.right,m,1)
 const lever=faceplate(groups.panel,m)
 connector(groups.body,m)
 cookware(groups,m);mechanism(groups,m)
 const shadow=makeShadow(scene,yaw)
 for(const part of parts){
  const group=part.group=groups[part.id]
  part.delta=new T.Vector3(...part.move)
  part.anchor3=new T.Vector3(...part.anchor)
  const box=new T.Box3().setFromObject(group)
  part.center=box.getCenter(new T.Vector3())
  part.size=box.getSize(new T.Vector3())
  // A material instance is shared only inside its moving subassembly, so
  // reflections follow the camera while decals stay attached to the mesh.
  const palette=materials(yaw,ink,group.position),used=new Set()
  group.traverse(o=>{
   if(!o.isMesh)return
   o.material=palette[o.material.name]
   used.add(o.material)
  })
  part.materials=[...used]
  part.section=sectionFaces(group)
  group.traverse(o=>{o.userData.part=part})
 }
 const closedPlanes = new T.Vector4(0,0,0,0)
 const openPlanes = new T.Vector4()
 const run=cooking(groups,lever)
 function update(spread,depth,focus,amount,hover,quarter,state,view){
  const opening = quarter ? Math.PI / 2 * T.MathUtils.clamp(1 - depth / 200, 0, 1) : 0
  quarterPlanes(openPlanes, opening)
  for(const part of parts){
   const {group,delta}=part
   group.position.copy(delta).multiplyScalar(spread)
   const alpha=part===focus?1:1-amount
   // Keep small non-axisymmetric assemblies intact where the cut passes
   // through their centre, so they remain recognizable without open backs.
   const preserve=({left:-24,right:-24,thermostat:-34,panel:116})[part.id]
   const plane = quarter ? 200 : preserve===undefined ? depth : depth>=preserve ? 200 : -200
   const partOpening = part.id==='thermostat' || part.id==='panel' || part.id==='left' ? 0 : opening
   group.visible=alpha>.005
   if(!group.visible)continue
   part.section(plane,partOpening)
   for(const mat of part.materials){
    mat.uniforms.cut.value=plane
    mat.uniforms.quarterPlanes.value = partOpening > 0 ? openPlanes : closedPlanes
    mat.uniforms.separated.value=Math.min(1,spread*6+amount)
    mat.uniforms.visibility.value=alpha
    mat.uniforms.highlight.value=part===hover?1:0
    mat.transparent=alpha<1
    mat.depthWrite=alpha===1
   }
  }
  run.update(state,view,opening)
  const opacity=(1-amount)*Math.max(0,1-spread*6)*(.075+.925*T.MathUtils.smoothstep(depth,15,140))
  shadow.visible=opacity>.01
  shadow.material.uniforms.opacity.value=opacity
 }
 return {root,update,animate:run.animate,drawFault:run.drawFault}
}
