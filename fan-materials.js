import * as T from 'three'
import {studioLighting} from './studio.js'

// Colours here, like the cooker materials, are display-referred. Trim, lacquer
// and tinted acrylic all reflect the same studio as the camera moves around.
const vertexShader=`
varying vec3 world,normalW,local;
varying float innerWall;
varying vec2 tex;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 world=p.xyz;local=position;
 innerWall=dot(position.xz,normal.xz);
 normalW=normalize(mat3(modelMatrix)*normal);
 tex=uv;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragmentShader=`
varying vec3 world,normalW,local;
varying float innerWall;
varying vec2 tex;
uniform vec2 facing;
uniform vec3 tint;
uniform float opacity,highlight,separation,heat;
uniform vec4 plane;
uniform vec2 cutEdge,cutAxis;
uniform sampler2D artwork;
uniform int finish;
${studioLighting}
void main(){
 // A zero edge gives a flat cut. A pair of mirrored edges opens the
 // fan housing around its horizontal shaft, including during oscillation.
 if(dot(vec4(world,1.),plane)>abs(dot(world.xy,cutAxis)*cutEdge.x-cutEdge.y)+.001)discard;
 vec3 N=normalize(normalW)*(gl_FrontFacing?1.:-1.);
 vec3 n=turn(N),v=turn(normalize(cameraPosition-world));
 vec3 r=reflect(-v,n);
 float nv=sat(dot(n,v)),fres=pow(1.-nv,3.2);
 float key=dot(n,normalize(vec3(-.85,.78,.53)));
 float fill=dot(n,normalize(vec3(.58,.24,.76)));
 float grain=hash(gl_FragCoord.xy)-.5;
 float l=.80+.205*key+.105*fill+.087*n.y;
 float a=opacity;
 float blur=finish==1?.038:finish==2?.14:finish==3?.078:.23;
 vec3 env=studio(r,blur);
 vec3 col=tint*(l-.035)+env*(.13+.28*fres);
 if(finish==10){
  // Average the bright and dark flags on wires thinner than a few pixels.
  float width=length(fwidth(normalize(normalW)));
  float softness=smoothstep(.16,1.1,width);
  vec3 silver=tint*(.31+.71*env);
  col=mix(silver,tint*(.67+.135*key+.085*n.y),.77*softness);
  col+=.05*smoothstep(.3,.9,r.y);
 }else if(finish==1){
  // Chrome wire and the turned retaining rings.
  col=tint*(.114+.92*env)+.018*grain;
  col+=.04*g((r.y-.25)/.18);
 }else if(finish==2){
  col=tint*(.53+.2*key+.46*env)+.07*fres+.03*grain;
 }else if(finish==3){
  // A continuous moulded highlight curls around the lip of each blade.
  float radius=length(local.xy);
  float thin=smoothstep(.08,.78,nv);
  float caustic=g((r.x+.74+.11*r.y)/.22);
  float glow=.29*caustic+.27*g((r.x-.77)/.115)+.39*fres;
  float light=.59+.21*key+.09*fill+.24*smoothstep(.1,.9,tex.y);
  light*=.82+.18*smoothstep(36.,60.,radius);
  col=tint*light+env*(.16+glow)+vec3(.0,.06,.115)*g((tex.x-.86)/.24);
  float band=bar(atan(r.x,r.z),-.88,.21,.08);
  col+=vec3(.055,.09,.10)*g((tex.y-.94)/.07)+band*.12;
  float edge=min(tex.x,1.-tex.x);
  col*=1.-.41*exp(-edge*130.);
  col+=.16*g((edge-.014)/.009);
  col=mix(col,vec3(.012,.16,.19)+.36*env,(1.-thin)*.75);
  a*=.49+.21*sat(1.-tex.y)+.24*fres;
 }else if(finish==16){
  // Polished transparent walls with a darker silhouette and long softbox reflections.
  float strip=g((r.x-.76)/.12)+.68*g((r.x+.67)/.22);
  col=mix(tint,env,.38)+.24*strip-.23*fres;
  a*=.17+.45*strip+.62*fres;
 }else if(finish==4){
  // Enamel transfer on a flat badge or fascia.
  vec4 print=texture2D(artwork,tex);
  if(print.a<.45)discard;
  col=print.rgb*(.88+.11*key+.065*fill)+.078*env+.05*fres;
 }else if(finish==5){
  col=tint*(.45+.30*key+.12*fill+.49*env)+.09*env+.024*grain;
 }else if(finish==6||finish==15){
  float h=((finish==15?world.x:world.z)+world.y)*.245;
  float stripe=1.-smoothstep(.04,.04+fwidth(h),abs(fract(h)-.5));
  col=mix(tint,vec3(.52,.275,.20),stripe*.5);
 }else if(finish==12){
  // Coloured moulded plastic, satin on the inside and polished outside.
  float inner=1.-smoothstep(-25.,-8.,innerWall);
  float gloss=.10+.34*fres+.13*g((r.x+.63)/.15);
  col=tint*(.79+.22*key+.17*fill+.06*n.y)+env*gloss;
  col+=vec3(.058,.047,.024)*g((r.y-.47)/.09)+grain*.01;
  col*=1.-.53*inner;
 }else if(finish==13){
  vec3 cold=tint*(.51+.18*key+.49*env);
  col=mix(cold,vec3(1.,.24,.033)+vec3(0.,.45,.19)*nv*nv,heat);
 }else if(finish==14){
  col=tint*(.67+.2*key+.09*fill)+.087*env+.02*grain;
  col+=heat*vec3(.27,.055,.0);
 }else if(finish==7){
  col=tint*l+.037*env+.012*grain;
 }else{
  col+=.026*g((r.x+.82)/.053)+.013*grain;
  col-=max(col-vec3(.79),vec3(0.))*.50;
  if(finish==11){
   float inside=1.-smoothstep(-28.,-7.,innerWall);
   col*=1.-inside*(.38+.22*g((local.y+69.)/53.));
   col*=1.-.12*g((local.y+14.)/6.);
  }
  if(finish==8){
   float socket=max(box2(vec2(world.x,world.z+48.),vec2(41.,38.),14.),0.);
   float panel=max(box2(vec2(world.x,world.z-74.),vec2(90.,32.),6.),0.);
   float ao=.26*exp(-socket/13.)+.24*exp(-panel/3.);
   ao+=.055*g((world.x-12.)/81.)*g((world.z-10.)/89.);
   col*=1.-(1.-separation)*ao*smoothstep(24.,37.,world.y);
  }
  if(finish==9){
   float contact=exp(-abs(world.y-44.)/15.)+exp(-abs(world.y-252.)/16.);
   col*=1.-(1.-separation)*(.28*contact+.07*smoothstep(175.,262.,world.y));
  }
 }
 col=mix(col,vec3(.97,.98,.98),.21*highlight);
 gl_FragColor=vec4(col,a);
}`

export function finishes(facing){
 const material=(name,color,finish=0,map=null)=>{
  const tint=new T.Color(color).convertLinearToSRGB()
  const surface=new T.ShaderMaterial({
   name,vertexShader,fragmentShader,side:T.DoubleSide,
   transparent:finish===3,depthWrite:finish!==3,
   uniforms:{
    facing:{value:facing},tint:{value:tint},finish:{value:finish},
    artwork:{value:map},opacity:{value:1},highlight:{value:0},
    heat:{value:0},separation:{value:0},plane:{value:new T.Vector4(0,0,0,0)},cutEdge:{value:new T.Vector2()},cutAxis:{value:new T.Vector2(0,1)}
   }
  })
  return surface
 }
 function decal(width,height,paint){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const ctx=c.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  paint(ctx)
  const texture=new T.CanvasTexture(c)
  texture.anisotropy=8
  return material('transfer',0xffffff,4,texture)
 }
 return {
  decal,material,
  ivory:material('ivory',0xece7d9),foot:material('foot',0xece7d9,8),
  neck:material('neck',0xece7d9,9),cream:material('cream',0xd8cdb7),
  chrome:material('chrome',0xf1f4f6,1),wire:material('wire',0xd3d7db,10),backWire:material('backWire',0xc2c5c7,10),
  steel:material('steel',0xb1b7b8,2),gold:material('gold',0xe0bc78,2),
  dark:material('dark',0x2d3d42,7),black:material('black',0x14181b,7),
  case:material('motor',0xece7d9,11),blade:material('blade',0x007c9d,3),hub:material('hub',0x087994),
  teal:material('teal',0x0a4f5d),rubber:material('rubber',0x6e706b,7),
  keys:[0xe48b46,0xaddee0,0x49a8b6,0x14687e].map(c=>material('button',c)),
  copper:material('copper',0xc76d34,5),brass:material('brass',0xc59a50,5),
  zinc:material('zinc',0x687075,2),
  cut:material('cut',0xe7a187,6)
 }
}

export function floorShadow(scene,facing){
 const material=new T.ShaderMaterial({
  vertexShader,transparent:true,depthWrite:false,
  uniforms:{facing:{value:facing},opacity:{value:1}},
  fragmentShader:`
  varying vec3 world;
  uniform vec2 facing;
  uniform float opacity;
  ${studioLighting}
  void main(){
   vec2 p=world.xz;
   vec2 q=turn(world).xz;
   float d=box2(p,vec2(103.,115.),40.);
   float a=.20*g(length((q-vec2(48.,-29.))/vec2(139.,106.)));
   a+=.32*(1.-smoothstep(-21.,22.,d))+.29*(1.-smoothstep(-19.,2.,d));
   a+=.32*g(length((abs(p)-vec2(74.,83.))*.057));
   gl_FragColor=vec4(.085,.072,.059,opacity*min(.91,a));
  }`})
 const floor=new T.Mesh(new T.PlaneGeometry(1100,1100),material)
 floor.rotation.x=-Math.PI/2
 scene.add(floor)
 return floor
}
