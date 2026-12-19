import * as T from 'three'
import {quarterPlanes} from './section.js'
import {faultView} from './fault-marker.js'

// The teaching window is centred on the front-right arc of the real tube.
// Its helix is enlarged to make a break in the wire legible on a phone.
const axis=T.MathUtils.degToRad(56),span=.4
function polar(angle,r,y){
 return new T.Vector3(r*Math.sin(angle),y,r*Math.cos(angle))
}

function filament(heat,temperature){
 const window=new T.Group()
 heat.add(window)
 const wire=new T.ShaderMaterial({
  uniforms:{temperature},
  vertexShader:`varying vec3 n;
   void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float temperature;varying vec3 n;
   void main(){
    float light=max(0.,dot(normalize(n),normalize(vec3(-.45,.8,.5))));
    vec3 metal=vec3(.21,.18,.16)+.42*pow(light,3.);
    gl_FragColor=vec4(mix(metal,vec3(1.,.25+.47*light,.035+.15*light),temperature),1.);
   }`
 })
 function segment(from,to){
  const path=[]
  for(let i=from;i<=to;i++){
   const a=i*Math.PI/8
   path.push(polar(axis+i*span/128,84+2.55*Math.cos(a),42+2.55*Math.sin(a)))
  }
  const curve=new T.CatmullRomCurve3(path)
  const coil=new T.Mesh(new T.TubeGeometry(curve,to-from,.79,10),wire)
  window.add(coil)
  return coil
 }
 segment(-132,-16)
 const bridge=segment(-16,16)
 segment(16,132)
 const ends=[-1,1].map(()=>{
  const cap=new T.Mesh(new T.CircleGeometry(4.5,48),new T.MeshBasicMaterial({color:0xe1d2b9,side:T.DoubleSide}))
  window.add(cap)
  return cap
 })
 function update(opening,broken){
  window.visible=opening>0
  bridge.visible=!broken
  ends.forEach((end,i)=>{
   const angle=axis+(i?opening:-opening)
   end.position.copy(polar(angle,84,42))
   end.rotation.y=angle+Math.PI/2
  })
 }
 // Isolate the coil so the far arc of the copper sheath cannot visually
 // bridge the break in the orthographic view.
 const gap=polar(axis,84,42)
 const drawFault=faultView(window,{
  radius:10,azimuth:axis,center:point=>window.localToWorld(point.copy(gap))
 })
 return {update,drawFault}
}

function steam(basin,temperature){
 const plumes=new T.Group(),time={value:0}
 basin.add(plumes)
 for(let i=0;i<5;i++){
  const points=[]
  for(let j=0;j<=20;j++){
   const t=j/20
   const a=.36+i*.35+Math.sin(t*11+i)*.034
   points.push(polar(a,106+8*t,61+105*t))
  }
  const material=new T.ShaderMaterial({
   uniforms:{time,temperature,offset:{value:i*.43}},transparent:true,depthWrite:false,
   vertexShader:`varying float t;
    void main(){t=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float t;uniform float time,temperature,offset;
    void main(){
     float a=fract(t*1.6-time+offset);
     float fade=smoothstep(0.,.14,t)*(1.-smoothstep(.65,1.,t));
     float opacity=fade*smoothstep(.08,.72,a)*(1.-smoothstep(.76,1.,a));
     gl_FragColor=vec4(.27,.61,.74,.76*opacity*smoothstep(.38,1.,temperature));
    }`
  })
  plumes.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),56,1.35,8),material))
 }
 return (dt,visible)=>{
  plumes.visible=visible&&temperature.value>.38
  time.value+=dt*.67
 }
}

export function cooking({panel,heat,basin,thermostat},lever){
 const tube=heat.getObjectByName('環形電熱管').material.uniforms
 tube.windowAxis.value.set(Math.sin(axis),Math.cos(axis))
 const lamp=panel.getObjectByName('煮飯燈罩').material.uniforms
 const linkage=thermostat.getObjectByName('連桿'),tip=thermostat.getObjectByName('絕緣頭')
 const planes=new T.Vector4(),temperature={value:0}
 const wire=filament(heat,temperature),vapor=steam(basin,temperature)
 let pressed=0,hot=0,dt=0
 function animate(elapsed,state){
  dt=elapsed
  const heating=state.speed&&!state.fault
  pressed=T.MathUtils.damp(pressed,state.speed,15,dt)
  hot=T.MathUtils.damp(hot,heating?1:0,4.5,dt)
  if(Math.abs(pressed-state.speed)<.001)pressed=state.speed
  if(!heating&&hot<.005)hot=0
  return heating||hot>0||pressed!==state.speed
 }
 function update(state,view,opening){
  if(!view.run)hot=pressed=0
  const down=pressed*view.run
  lever.position.y=-22*down
  linkage.rotation.x=-.195+.20*down
  linkage.position.y=26-9*down
  tip.position.y=36-18*down
  lamp.glow.value=down
  temperature.value=hot*view.run
  tube.glow.value=temperature.value
  // The cutaway exposes the heater first, then opens the metal sheath.
  if(view.run){
   tube.quarterPlanes.value=quarterPlanes(planes,opening*(1-view.run))
  }
  tube.windowAngle.value=span*T.MathUtils.smoothstep(view.run,.65,1)
  wire.update(tube.windowAngle.value,state.running&&state.fault)
  vapor(dt,view.run>.88)
  dt=0
 }
 return {animate,update,drawFault:wire.drawFault}
}
