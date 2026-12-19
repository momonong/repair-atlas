import * as T from 'three'

// Only the print is a decal. Its UVs come from the cylindrical shell and the plane
// of the switch plate; the dials, shell, lettering on the knob and hardware are meshes.
export function printTexture(){
 const c=document.createElement('canvas');c.width=1024;c.height=1536
 const ctx=c.getContext('2d')
 ctx.scale(12,12);ctx.translate(1024/24,128)
 ctx.fillStyle=ctx.strokeStyle='#11120f'
 ctx.save();ctx.translate(-19.9,-113.2);ctx.lineWidth=.77
 for(let i=0;i<3;i++){
  ctx.rotate(Math.PI*2/3)
  for(const r of [2.96,4.37]){
   ctx.beginPath();ctx.arc(0,0,r,-.397,1.441);ctx.stroke()
  }
  ctx.fillRect(-.39,-5.48,.78,2.8)
 }
 ctx.restore()
 // Stencil for the condensed, square-shouldered logotype.
 const glyphs={
  T:'M0 0H56V15H37V64H18V15H0Z',
  A:'M0 64L20 0H46L66 64H45L42 51H23L19 64ZM26 37H39L32.5 13Z',
  U:'M1 0H21V46Q21 49 25 49H37Q41 49 41 46V0H61V52Q61 64 48 64H14Q1 64 1 52Z',
  N:'M0 64V0H22L45 36V0H63V64H42L18 27V64Z',
  G:'M63 20H43V15H21V49H43V40H31V28H63V52Q63 64 51 64H12Q1 64 1 52V12Q1 0 12 0H51Q63 0 63 12Z'}
 ctx.save();ctx.translate(-14.2,-116.5);ctx.scale(.1,.102)
 for(const [ch,x] of [['T',0],['A',49],['T',107],['U',168],['N',235],['G',303]]){
  ctx.save();ctx.translate(x,0);ctx.fill(new Path2D(glyphs[ch]),'evenodd');ctx.restore()
 }
 ctx.restore()
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='500 48px "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei",sans-serif'
 for(const [t,y] of [['保溫',61.07],['煮飯',23.06]]){
  ctx.save();ctx.translate(0,-y);ctx.scale(.109,.087)
  for(let i=0;i<2;i++)ctx.fillText(t[i],i===0?-30:30,0)
  ctx.restore()
 }
 let tex=new T.CanvasTexture(c);tex.anisotropy=8
 return tex
}

const vert=`
varying vec3 world, N;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 world=p.xyz;N=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*p;
}`

// Analytic studio lighting. Large diffusion panels and black flags are reflected
// by the actual normal and view ray. World units are millimetres.
export const studioLighting=`float sat(float x){return clamp(x,0.,1.);}
float sq(float v){return v*v;}
float g(float v){return exp(-v*v);}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float box2(vec2 p,vec2 b,float r){
 vec2 q=abs(p)-b+r;
 return min(max(q.x,q.y),0.)+length(max(q,0.))-r;
}
vec3 turn(vec3 v){
 return vec3(v.x*facing.x-v.z*facing.y,v.y,v.z*facing.x+v.x*facing.y);
}
float bar(float x,float center,float radius,float blur){
 return 1.-smoothstep(radius-blur,radius+blur,abs(x-center));
}
vec3 studio(vec3 r,float blur){
 float a=atan(r.x,r.z);
 float h=r.y;
 float b=blur;
 // A softbox at left, a broad fill at right, an overhead silk and two narrow flags.
 float side=.016+.072*smoothstep(-.3,.88,h);
 float heightMask=bar(h,.21,.64,b+.095);
 float left=bar(a,-.92,.59,b+.021)*heightMask;
 side+=left*(.9+.22*sat(-a-.52)-.14*h);
 side+=bar(a,-1.70,.045,b+.026)*.32*heightMask;
 side+=bar(a,-2.39,.35,b+.085)*(.68+.41*h);
 side+=bar(a,.93,.51,b+.022)*heightMask*(.72+.26*sat(h+.3)+.085*g((a-.69)/.32));
 side+=bar(a,1.62,.08,b+.035)*heightMask*.28;
 side+=bar(a,2.4,.24,b+.05)*(.92+.12*h);
 side+=bar(a,0.,.28,b+.06)*.027;
 side*=1.-.35*bar(a,.12,.115,b+.05);
 float ground=.77+.18*smoothstep(-.9,-.28,h)-.14*g((h+.41)/.13)+.035*r.x;
 float grey=mix(ground,side,smoothstep(-.47-b,-.27+b,h));
 float high=.71-.33*r.x-.14*r.z;
 high+=.41*g((r.x+.36)/.32)*g((r.z+.34)/.73);
 high+=.18*bar(r.z,-.61,.115,b+.08);
 high-=.32*bar(r.x,.46,.09,b+.07)*bar(r.z,-.2,.53,b+.18);
 grey=mix(grey,high,smoothstep(.58-b,.92+b,h));
 float ceiling=.72+.17*g((r.x+.34)/.7)-.21*g((r.x-.66)/.29)+.092*g((h-.32)/.22);
 ceiling+=.07*bar(r.x,-.47,.24,b+.18)-.038*bar(r.x,.5,.21,b+.03);
 grey=mix(grey,ceiling,smoothstep(.42-b,.65+b,-r.z)*smoothstep(.04,.28,h));
 return vec3(grey)*mix(vec3(1.02,1.,.964),vec3(.965,.987,1.04),smoothstep(-.6,.85,h)*.88)
   +vec3(.027,.03,.04)*sat(1.-grey*2.);
}
`

const frag=`
uniform vec2 facing;
uniform int part;
uniform vec3 displacement;
uniform vec4 quarterPlanes;
uniform float cut, separated, visibility, highlight, glow, windowAngle;
uniform vec2 windowAxis;
uniform sampler2D ink;
varying vec3 world,N;
${studioLighting}float onPrint(float x,float y){
 vec2 uv=vec2(x/85.3333+.5,y/128.);
 return texture2D(ink,uv).a*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
}
float knobShadow(vec3 p, vec3 ray){
 float t=clamp(-dot(p.xz,ray.xz)/max(dot(ray.xz,ray.xz),.0001),0.,60.);
 float nearDist=length(p.xz+ray.xz*t);
 float yy=p.y+t*ray.y;
 float d=max(nearDist-(22.+.125*(yy-238.)),max(yy-264.8,235.-yy));
 float dCap=length(p.xz+ray.xz*((264.8-p.y)/max(.001,ray.y)))-25.6;
 float blur=1.7+.095*t;
 return (1.-smoothstep(-blur,blur,min(d,dCap)))*smoothstep(0.,.125,ray.y);
}
void main(){
 vec3 P=world-displacement;
 if(P.z>cut || (dot(P.xz,quarterPlanes.xy)>0. && dot(P.xz,quarterPlanes.zw)>0.))discard;
 vec3 V=normalize(cameraPosition-world);
 vec3 worldN=normalize(N);
 vec3 n=turn(worldN),v=turn(V);
 vec3 p=turn(P);
 vec3 R=reflect(-V,worldN);
 vec3 r=turn(R);
 float nv=sat(dot(v,n)),fres=pow(1.-nv,4.);
 float radius=length(P.xz);
 float grain=hash(gl_FragCoord.xy)-.5;
 float key=dot(n,normalize(vec3(-.83,.67,.51)));
 float fill=dot(n,normalize(vec3(.69,.34,.56)));
 float diffuse=.66+.33*key+.12*fill+.09*n.y;
 float h=P.y;
 vec3 col=vec3(.5);
 if(part==1 || part==12){
  // Powder-coated aluminium. Directional tint, rim reflection and local occlusion.
  float l=.814+.191*key+.081*fill+.023*n.y-.09*sq(sat((83.-h)/94.));
  l+=.034*g((h-176.)/72.)-.024*g((h-52.)/30.);
  l-=.075*pow(sat(1.-nv),1.6);
  vec3 base=vec3(.757,.852,.59)*l;
  float a=atan(r.x,r.z);
  float sheen=.33*bar(a,-1.28,.355,.41)+.18*bar(a,1.38,.53,.45)
   +.44*bar(a,-2.52,.19,.27)+.3*bar(a,2.56,.18,.24);
  sheen*=.69+.31*smoothstep(10.,180.,h);
  col=base+vec3(.026,.023,.017)*g((a+.68)/.82);
  col=mix(col,vec3(.96,.985,1.),.51*sheen+.19*fres);
  col+=vec3(.021,.023,.026)*g((a+1.125)/.074)*g((h-118.)/86.);
  col+=vec3(.018)*g((a-1.74)/.036)*g((h-132.)/78.);
  col+=vec3(.057)*fres;
  col+=vec3(.039,.037,.039)*bar(a,-1.49,.43,.18)*g((h-131.)/112.);
  col+=vec3(.033,.032,.032)*bar(a,1.93,.105,.055)*g((h-146.)/126.);
  col+=vec3(.027,.025,.022)*bar(a,2.14,.025,.014)*g((h-160.)/122.);
  col+=.025*g((a+.18)/.63)*smoothstep(40.,185.,h);
  col-=vec3(.012,.009,.01)*bar(a,.11,.195,.19)*g((h-154.)/80.);
  if(part==1){
   float ao=1.-.225*exp(-max(0.,185.6-h)/1.15)-.06*exp(-max(0.,185.5-h)/5.6);
   float ear=max(box2(vec2(P.z,h-167.),vec2(23.6,16.7),4.),0.);
   ao*=1.-.46*exp(-ear/2.7)-.155*exp(-ear/11.);
   float w=31.7-.00218*sq(max(0.,h-10.));
   float panel=max(0.,box2(vec2(P.x,h-43.),vec2(w,35.),3.));
   if(P.z>0.){
    ao*=1.-.28*exp(-panel/1.65)-.095*exp(-panel/10.);
    float d=box2(vec2(P.x-6.,h-38.),vec2(w+1.,34.),6.);
    ao*=1.-.065*exp(-max(0.,d)/6.);
    float logo=onPrint(atan(P.x,P.z)*132.,h)*step(95.,h);
    col=mix(col,vec3(.065,.068,.052)+.047*sheen,logo);
   }else{
    float socket=box2(vec2(P.x,h-25.),vec2(17.3,9.3),2.);
    ao*=1.-.18*exp(-max(0.,socket)/1.85);
   }
   col*=mix(ao,1.,separated);
   if(dot(P.xz,worldN.xz)<-20.)col*=.64;
  }
  col+=grain*.007;
 }else if(part==2||part==3||part==4){
  bool isLid=part==2;
  bool trim=part==3;
  float top=smoothstep(.54,.96,n.y);
  float blur=isLid?.013:trim?.112:.046;
  vec3 env=studio(r,blur);
  if(isLid){
   float rr=length(P.xz);
   float streak=(hash(vec2(floor(rr*8.),.73))-.5);
   float phase=rr*5.32+1.6*sin(rr*1.2);
   float brush=(.011*sin(phase)+streak*.033)*sat(.72/max(.06,fwidth(rr)))+.013*grain;
   brush+=.005*sin(rr*2.23+.5*sin(rr*3.04))+.004*sin(rr*1.3);
   float alpha=atan(p.x,p.z);
   float aniso=.095*sin(2.*alpha-.93)+.028*sin(6.*alpha-.9);
   float brushed=.64-.19*abs(v.y);
   env=mix(env,vec3(.775,.773,.768)+.086*n.y+.86*(-n.x)*vec3(.78,.73,.68)+aniso+brush,brushed*top);
   env+=vec3(.055)*g((h-221.)/4.5)*top;
   env+=vec3(.067)*g((r.y-.32)/.27)*top;
   env-=vec3(.085)*bar(r.x,.025,.24,.202)*top*g((r.y-.5)/.44);
   env+=vec3(.045)*g((r.x+.61)/.15)*top;
   env+=vec3(.032)*g((r.x-.62)/.09)*top;
   env+=vec3(.005)*grain*top;
   // Reflection of the dark bakelite knob, rim and soft contact around the seat.
   float contact=exp(-max(0.,rr-21.9)/4.8);
   float shadow=g((p.x-7.)/21.)*g((p.z+5.)/27.);
   env*=1.-(1.-separated)*top*(.35*contact+.185*shadow);
   float k=knobShadow(P,R);
   env=mix(env,vec3(.084,.085,.09)+.094*abs(r.x),k*.73*top*(1.-separated));
   if(n.y<.8 && h<221.){
    float theta=atan(P.x,P.z);
    float steelWave=.022*sin(8.*theta+.153*h)+.009*cos(19.*theta+.12*h);
    env+=vec3(steelWave)*(.35+.65*env.r);
    float catchLight=g((r.x+.95)/.028)*bar(r.z,.04,.22,.06);
    env+=vec3(.075)*catchLight;
   }
   env*=1.-.53*(1.-separated)*exp(-max(0.,h-186.)/4.75);
   env+=grain*.012;
  }
  if(trim){
   env=mix(env,vec3(.79,.793,.78)+.08*key,.54);
   env+=.022*sin(43.*h)*sat(.105/max(fwidth(h),.01))+.018*grain+.025;
   if(h>183.&&radius<136.1)env*=.46+.45*smoothstep(187.,195.,h);
   if(h<15.)env*=.55;
   if(h>30.&&h<183.)env*=.78+.12*key+.09*n.y+.08*smoothstep(70.,180.,h);
  }
  col=env*vec3(.972,.978,.987)+grain*.008;
  col=col-min(vec3(.25),max(col-.93,vec3(0.))*.72);
 }else if(part>=15){
  vec3 env=studio(r,.09);
  float brush=.018*grain+.009*sin(13.*mix(radius,h,1.-abs(n.y)));
  if(part==15){
   // Drawn stainless, alternating studio flags and concentric polish.
   float aniso=.10*sin(2.*atan(p.x,p.z)-.65)*abs(n.y);
   col=vec3(.72,.735,.75)*(.78+.20*key+aniso)+brush+.28*env;
   col=mix(col,.95*env,.32*(1.-abs(n.y)));
   if(h>65.&&h<178.&&dot(P.xz,worldN.xz)<0.)col*=.58+.38*smoothstep(68.,185.,h);
   col*=.98-.16*exp(-abs(h-70.)/6.);
  }else if(part==16){
   col=vec3(.45,.44,.42)*(.85+.38*key)+.23*env+.086*grain;
  }else if(part==17){
   if(windowAngle>0. && dot(P.xz,windowAxis)>radius*cos(windowAngle))discard;
   col=vec3(.81,.49,.27)*(.68+.33*key+.49*env)+brush+.1*fres;
   col+=glow*vec3(.41,.095,.01);
  }else if(part==18){
   col=vec3(.98,.93,.82)*(.78+.25*key)+.12*env+brush;
  }else if(part==19){
   col=vec3(.54,.14,.067)*diffuse+.12*env+brush;
  }else{
   col=vec3(.335,.35,.37)*(.62+.30*key)+.53*env+brush;
   col*=.74+.26*separated;
  }
 }else if(part==8){
  float speckle=.019*grain+.011*sin(P.y*41.)*sat(.1/fwidth(P.y));
  col=vec3(.931,.929,.921)*(.79+.21*diffuse+.041*g((p.x+40.)/53.))+speckle;
  float letter=onPrint(P.x,P.y);
  col=mix(col,vec3(.076,.071,.057),letter);
  float edge=box2(vec2(P.x,h-40.),vec2(26.45-.00235*sq(max(h-14.,0.)),28.75),4.);
  col*=1.-.25*exp(-max(0.,-edge)/1.65);
  col*=1.-.28*exp(-max(0.,length(vec2(P.x,h-66.4))-2.8)/1.1);
  col*=1.-.35*exp(-max(0.,box2(vec2(P.x,h-53.),vec2(7.,5.1),2.))/1.0);
  col*=1.-.37*g((P.x-4.7)/8.)*g((h-47.7)/6.2);
  col*=1.-.32*exp(-max(0.,box2(vec2(P.x,h-16.6),vec2(10.7,3.25),.7))/1.1);
 }else{
  float softness=part==5?.22:part==6?.135:part==11?.37:.093;
  vec3 env=studio(r,softness);
  float spec=part==5?.184:part==6?.176:part==7?.29:part==9?.25:.058;
  float skin=part==5?.09:part==6?.072:part==11?.078:.059;
  col=vec3(.98,1.,1.05)*skin*(.48+.92*diffuse)+env*(spec+.4*fres);
  if(part==5 || part==13){
   float rr=length(P.xz);
   float ring=bar(rr,13.5,5.5,.45)*step(264.45,h);
   col*=1.-.12*ring;
   col*=.7+.30*smoothstep(235.,242.,h);
   col+=.022*grain;
   col+=.039*g((n.x+.52)/.33);
   col+=.035*g((n.x-.82)/.123);
   if(part==13)col+=.075+.13*env;
  }
  if(part==6){
   col*=.45+.55*smoothstep(134.,150.,abs(P.x));
   col+=grain*.022;
  }
  if(part==7){
   col*=.58+.42*smoothstep(117.,142.,abs(P.z));
   col+=grain*.009;
   col+=.046*sat(key)*g((h-41.)/21.);
   col+=.081*g((n.x+.44)/.15)*smoothstep(138.,144.,P.z);
  }
  if(part==10)col=vec3(.019,.018,.015)+.02*env;
  if(part==11)col*=.44+.56*sat(h/10.);
  if(part==14){
   col=vec3(.089,.045,.031)+env*(.17+fres*.32)+.025*cos(P.x*6.86)+.04*g((P.y-17.95)/.65);
   col*=.7+.3*smoothstep(14.,19.,P.y);
   col+=glow*vec3(1.,.32,.014)*(.78+.47*g(P.x/7.));
  }
 }
 col=mix(col,vec3(.96,.967,.96),.16*highlight);
 gl_FragColor=vec4(col,visibility);
}`
export function materials(facing,ink,displacement){
 const types=['paint','lid','rim','chrome','knob','handle','bezel','plate','lever','seal','foot','paintEdge','emboss','lens','stainless','cast','copper','porcelain','brick','zinc']
 return Object.fromEntries(types.map((name,i)=>[name,new T.ShaderMaterial({
  name,uniforms:{
   displacement:{value:displacement},cut:{value:200},quarterPlanes:{value:new T.Vector4(0,0,0,0)},
   visibility:{value:1},separated:{value:0},highlight:{value:0},glow:{value:0},
   windowAngle:{value:0},windowAxis:{value:new T.Vector2()},part:{value:i+1},ink:{value:ink},facing:{value:facing}
  },vertexShader:vert,fragmentShader:frag
 })]))
}
export function makeShadow(scene,facing){
 const mat=new T.ShaderMaterial({uniforms:{facing:{value:facing},opacity:{value:1}},transparent:true,depthWrite:false,
 vertexShader:vert,fragmentShader:`
 varying vec3 world;
 uniform float opacity;
 uniform vec2 facing;
 void main(){
  vec2 p=world.xz;
  vec2 q=vec2(p.x*facing.x-p.y*facing.y,p.y*facing.x+p.x*facing.y);
  float d=length(p);
  float a=.203*exp(-pow(length((q-vec2(39.,-24.))/vec2(141.,115.)),2.));
  a+=.147*exp(-pow(length((q-vec2(14.,-3.))/vec2(115.,104.)),4.));
  a+=.32*(1.-smoothstep(68.,130.,d));
  a+=.21*(1.-smoothstep(82.,114.,d));
  a+=.46*exp(-pow(length(abs(p)-vec2(86.4,43.))*.101,2.));
  a+=.38*exp(-pow(length((p-vec2(2.,124.))/vec2(34.,21.)),2.));
  gl_FragColor=vec4(.065,.056,.041,opacity*min(.92,a));
 }`})
 const shadow=new T.Mesh(new T.PlaneGeometry(900,900),mat);shadow.rotation.x=-Math.PI/2
 scene.add(shadow);return shadow
}
