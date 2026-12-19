import * as T from 'three'
import {finishes} from './fan-materials.js'
import {add,group,tau,tube} from './fan-geometry.js'
import {axisHeight,casing} from './dryer-shell.js'
import {core} from './dryer-core.js'
import {electrics} from './dryer-electrics.js'
import {faultMarker} from './fault-marker.js'

// Assembly and callout coordinates are in millimetres in the common world frame.
export const dryerParts=[
 ['nozzle','集風嘴','從圓形收窄成扁平出口，讓氣流集中。轉到出風口一側，可以看到兩片導流片。',[-205,2,0],[-118,222,19],[-39,16]],
 ['outlet','出風護網','金屬護網位在風嘴後方，將出風口和電熱線隔開。',[-168,2,0],[-64,236,6],[-55,17]],
 ['barrel','前筒與隔熱層','橘色前筒包覆加熱區，內側的隔熱筒把熱風導向出風口。',[-128,2,0],[-38,244,15],[-36,17]],
 ['coil','電熱線','細電阻線先繞成彈簧，再盤繞在雲母支架外圍。切到「看運作」可以比較冷風與熱風。',[-43,2,0],[-27,228,16],[-22,19]],
 ['mica','雲母支架','交叉的耐熱絕緣片讓線圈保持形狀和間距，片與片之間則留出風道。',[-49,-88,0],[-31,195,11],[-41,23]],
 ['thermostat','溫控開關','溫度過高時，接點會分開，切斷加熱電流。「看運作」模擬接點保持斷開，葉輪仍轉動的情形。',[-155,-91,0],[0,181,10],[-20,30]],
 ['motor','馬達與轉軸','馬達帶動進風側的葉輪，周圍的支架把它固定在風道中央。',[-16,2,0],[32,201,15],[-24,18]],
 ['rotor','送風葉輪','斜置的葉片沿著軸向推動空氣。風從握把上方的後網進入，經過馬達，再通過加熱區。',[22,2,0],[66,242,25],[48,12]],
 ['filter','進風濾網','後方的放射狀護罩支撐細網，減少毛髮和棉絮進入風道。',[182,2,0],[100,229,16],[50,15]],
 ['body','機身與握把','後筒包圍送風組件，握把內部則容納開關和配線。握把下端有電源線的固定座。',[130,2,0],[53,233,48],[-37,11]],
 ['control','冷熱風開關','握把前方的滑鍵有停機、冷風和熱風三段。上方雪花鍵可切換到冷風。',[30,-20,0],[19,113,11],[-38,11]],
 ['cord','電源線','握把下方的彈性護套讓電線彎曲時有緩衝空間。模型縮短了電線，方便觀察兩端。',[-63,-37,0],[-73,8,44],[-18,36]]
].map(([id,name,description,move,anchor,view],i)=>({
 id,name,description,move,anchor,view,number:String(i+1).padStart(2,'0')
}))

function finishesForDryer(yaw){
 const m=finishes(yaw)
 return Object.assign(m,{
  cut:m.material('cut',0xe7a187,15),orange:m.material('tangerine',0xea6823,12),handle:m.material('peel',0xeb6927),
  burnt:m.material('seam',0x9a431e,7),espresso:m.material('espresso',0x392821,7),
  cord:m.material('cord',0x403531,7),coal:m.material('ebonite',0x211e1b,7),
  insulation:m.material('red',0xae3926,7),insulator:m.material('resin',0x733d23,7),
  turbine:m.material('turbine',0x246677),filament:m.material('nichrome',0x714841,13),
  mica:m.material('mica',0xe5d7b7,14),liner:m.material('liner',0x907d65,14)
 })
}

function streamlines(parent){
 const jets=group(parent,0,axisHeight,0)
 const time={value:0},heat={value:0},strength={value:0}
 for(let i=-2;i<=2;i++){
  const pts=[[153,i*20,6],[123,i*16,12],[88,i*12,17],[49,i*12,20],[0,i*10,25],
   [-54,i*8,20],[-80,i*7,14],[-109,i*4,13],[-137,i*3.6,10],[-171,i*5,6],[-221,i*11,2]]
  const mat=new T.ShaderMaterial({
   uniforms:{time,heat,strength,offset:{value:i*2.83}},transparent:true,depthWrite:false,
   vertexShader:`varying float t;
    void main(){ t=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
   fragmentShader:`uniform float time,heat,strength,offset;
    varying float t;
    void main(){
     float phase=fract(6.0*t-time+offset);
     float streak=smoothstep(.14,.83,phase)*(1.-smoothstep(.91,1.,phase));
     float hot=heat*smoothstep(.39,.65,t);
     vec3 ink=mix(vec3(.025,.61,.86),vec3(.99,.29,.055),hot);
     float fade=smoothstep(.0,.12,t)*(1.-smoothstep(.82,1.,t));
     float through=1.-.64*smoothstep(.16,.22,t)*(1.-smoothstep(.68,.78,t));
     gl_FragColor=vec4(ink,strength*fade*through*(.19+.8*streak));
    }`
  })
  add(jets,tube(pts,.77,108,7),mat)
 }
 return {jets,time,heat,strength}
}

function shadow(parent){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 pos;
   float pool(vec2 p,vec2 w){p/=w;return exp(-dot(p,p));}
   void main(){
    float v=.14*pool(pos-vec2(18.,-4.),vec2(105.,37.));
    v+=.32*pool(pos-vec2(-61.,-44.),vec2(33.,11.));
    v+=.08*pool(pos-vec2(55.,-7.),vec2(23.,11.));
    gl_FragColor=vec4(.15,.075,.033,v);
   }`
 })
 const mesh=add(parent,new T.PlaneGeometry(550,320),mat,0,-1,0)
 mesh.rotation.x=-Math.PI/2
 return mesh
}

export function dryer(scene,yaw){
 const root=group(scene),g={},m=finishesForDryer(yaw)
 for(const p of dryerParts){
  p.group=g[p.id]=group(root)
  p.group.name=p.id
  p.delta=new T.Vector3(...p.move)
  p.anchor3=new T.Vector3(...p.anchor)
 }
 casing(g,m)
 const {rotor,lever}=core(g,m)
 const slide=electrics(g,m)
 const air=streamlines(scene),shade=shadow(scene)
 root.updateMatrixWorld(true)
 for(const p of dryerParts){
  const box=new T.Box3().setFromObject(p.group,true)
  p.center=box.getCenter(new T.Vector3())
  p.size=box.getSize(new T.Vector3())
  const palette=new Map()
  p.faces=[]
  p.canSlice=['nozzle','barrel','outlet','filter','body'].includes(p.id)
  p.group.traverse(mesh=>{
   if(!mesh.isMesh)return
   mesh.userData.part=p
   if(mesh.userData.sectionFace)p.faces.push(mesh)
   const original=mesh.material
   if(!palette.has(original)){
    const mat=original.clone()
    mat.uniforms.facing.value=yaw
    palette.set(original,mat)
   }
   mesh.material=palette.get(original)
  })
  p.materials=[...palette.values()]
 }
 // Circle the gap only in the fault demonstration. Keep the rings in
 // the contact frame so the housing still occludes them from the back.
 const marker=faultMarker(lever.parent,10,-3,7.5,20)
 let speed=0
 function animate(dt,state){
  const hot=state.speed===2&&!state.fault
  speed=T.MathUtils.damp(speed,state.speed?1:0,6,dt)
  if(!state.speed&&speed<.005)speed=0
  air.heat.value=T.MathUtils.damp(air.heat.value,hot?1:0,5,dt)
  air.strength.value=speed
  air.time.value+=dt*speed*1.25
  rotor.rotation.z+=tau*dt*speed*.86
  lever.rotation.z=state.fault?-.32:0
  slide.position.y=-21+12*state.speed
  return speed>0||state.speed>0||air.heat.value>.01
 }
 function update(spread,cut,focus,amount,hover,quarter,state,view){
  if(!state.running){
   slide.position.y=-21
   speed=air.heat.value=air.strength.value=rotor.rotation.z=lever.rotation.z=0
  }
  marker.visible=state.running&&state.fault
  shade.visible=spread<.03&&!focus
  air.jets.visible=state.running&&speed>0
  // Sweep in from beyond the 54 mm shell. Reveal the flat cut faces
  // only as the moving plane reaches their midline.
  const depth=56*(1-view.cut)
  for(const p of dryerParts){
   const obj=p.group
   obj.position.copy(p.delta).multiplyScalar(spread)
   const opacity=p===focus?1:1-amount
   obj.visible=opacity>.005
   if(!obj.visible)continue
   const slice=view.cut>0&&p.canSlice
   for(const cap of p.faces)cap.visible=slice&&depth<4
   for(const mat of p.materials){
    const u=mat.uniforms
    if(slice&&mat.name!=='cut')u.plane.value.set(0,0,1,-depth)
    else u.plane.value.set(0,0,0,0)
    u.heat.value=air.heat.value
    u.highlight.value=p===hover?1:0
    u.opacity.value=mat.name==='cut'?opacity*(1-T.MathUtils.smoothstep(depth,0,4)):opacity
    mat.transparent=u.opacity.value<1
    mat.depthWrite=!mat.transparent
   }
  }
 }
 return {root,update,animate}
}
