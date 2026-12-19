import * as T from 'three'
import { cooker } from './rice.js'
import {cutContains, quarterStart, quarterEnd} from './section.js'
import {parts as cookerParts} from './parts.js'
import {fan,fanViews,fanParts} from './fan.js'
import {fanControls,fanHome,fanFraming,fanAnchors} from './fan-controls.js'

const $=q=>document.querySelector(q)
const canvas=$('#surface'), main=$('main'), nav=$('nav')
const models=$('#models'),page=new URL(location.href)
const requested=page.searchParams.get('model')
models.value=[...models.options].some(o=>o.value===requested)?requested:main.dataset.default
const isFan=models.value==='fan'
const parts=isFan?fanParts:cookerParts
const title=models.selectedOptions[0].text
const [number,color,size]=isFan?['ATLAS 12','湖水藍','三段風速']:['TAC-10L-DG','翠綠','10 人份']
document.title=title+' · Repair Atlas 維修圖鑑'
$('#appliance').textContent=title
$('#specs').innerHTML=number+'<span>·</span>'+color+'<span>·</span><b class="capacity" style="font-weight:400">'+size+'</b>'
main.setAttribute('aria-label','Repair Atlas '+title+'立體圖鑑')
canvas.setAttribute('aria-label',title+canvas.getAttribute('aria-label'))
$('#still').alt=title+'模型的靜態視圖'
if(isFan){
 $('#fanStyle').media='all'
 $('link[rel=icon]').href=__FAN_ICON__
}
models.onchange=()=>{
 const next=new URL(location.href)
 if(models.value===main.dataset.default)next.searchParams.delete('model')
 else next.searchParams.set('model',models.value)
 next.hash=''
 // Keep the selector in sync when returning via the back/forward cache.
 models.value=isFan?'fan':'cooker'
 location.assign(next)
}
$('.tools').prepend($('#spinButton').content.cloneNode(true))
const spin=$('#spin')
const views=isFan?fanViews:[
 ['立體',-23,14,1,119,0,'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10'],
 ['正面',0,4,1,130,0,'M4 9h16l-1.5 10H5.5ZM4 7l2-3h12l2 3M10 15h4v4h-4ZM2 9h20'],
 ['側面',-90,9,1,124,0,'M5 8h14l-1 11H6ZM6 6l1-2h10l1 2M9 9h6v3H9z'],
 ['俯視',0,89.98,1,126,0,'M3.5 12a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0M2 10v4m20-4v4'],
 ['面板',-6,4,2.85,59,135,'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M10 7h4l2 10H8Z']
]
const buttons=views.map(([name,,,,,,d],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+name
 b.onclick=()=>select(i);nav.append(b);return b
})
const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
const drive=isFan?fanControls({
 start:()=>changeMode('run'),resetView:reset,queue
}):null
const modeButtons=[...document.querySelectorAll('[data-mode]')]
const index=$('#index'),range=$('#range'),catalog=$('#catalog'),detail=$('#detail')
const annotations=$('#annotations'),control=$('#control'),stills=isFan?__FAN_STILLS__:__STILLS__
const yaw=new T.Vector2(1,0),reduced=matchMedia('(prefers-reduced-motion:reduce)')
const ray=new T.Raycaster(),v3=new T.Vector3()
let renderer,camera,scene,model,W,H,base=1,shift=0,centerX=0,phone,short
let active=0,mode='whole',offline=false,focus=null,hover=null,restore=null
let sectionStyle='quarter'
const sectionOptions=$('#sectionOptions')
const sectionButtons=[...sectionOptions.querySelectorAll('button')]
let spinning=false,frame,last,tween,spread=1,depth=0
// azimuth, elevation, zoom, target Y/Z, pan X/Y, target X, spread, cut Z, isolation
let pose=[-23,14,1,119,0,0,0,0,0,200,0]
const home=()=>isFan?fanHome(mode,sectionStyle,spread,drive.state.close,phone):mode==='whole'?[...views[0].slice(1,6),0,0,0,0,200,0]:
 mode==='section'?(sectionStyle==='quarter'?[42,17,1,127,0,0,0,0,0,0,0]:[-5,11,1,127,0,0,0,0,0,depth,0]):
 [-11,6,1,124+161*spread,0,0,0,0,spread,200,0]

function refresh(){
 const zoom=pose[2],inspecting=!!(focus&&!restore?.leaving)
 main.classList.toggle('closeup',!offline&&(zoom>1.12||(isFan&&pose[9]<100)))
 drive?.sync(mode,offline)
 const inspectingParts=mode==='section'||mode==='explode'
 main.classList.toggle('explore',mode!=='whole')
 main.dataset.view=mode
 modeButtons.forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode))
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===active))
 nav.hidden=mode!=='whole'
 catalog.hidden=control.hidden=!inspectingParts||inspecting
 sectionOptions.hidden=mode!=='section'
 sectionButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.section===sectionStyle))
 $('#adjust').hidden=offline||(isFan&&mode==='section')||(mode==='section'&&sectionStyle==='quarter')
 detail.hidden=$('#back').hidden=!inspecting
 $('#back').lastChild.textContent=mode==='section'?'返回剖面':'返回分解圖'
 $('#guide').textContent=offline?'目前顯示模型截圖，3D 操作需要 WebGL 2':
  isFan&&active===4?'點選按鍵試轉　0 鍵停止':
  isFan&&mode==='run'?'慢速運轉示意':
  !inspecting&&inspectingParts?'點選零件看特寫':matchMedia('(pointer:coarse)').matches?'單指旋轉　雙指縮放':
  zoom>1.12?'拖曳旋轉　右鍵平移':'拖曳旋轉　滾輪縮放'
 $('#percent').textContent=Math.round(zoom*100)+'%'
 $('#out').disabled=zoom<=.65
 $('#in').disabled=zoom>=5.5
 if(offline)$('#still').src=stills[mode==='whole'?Math.max(0,active):mode==='section'?(sectionStyle==='quarter'?5:7):6]||stills[0]
}
function fallback(){
 offline=true;setSpin(false);tween=null;focus=restore=null
 if(mode==='run'){mode='whole';active=0}
 main.classList.add('static')
 $('#hint svg').style.display='none'
 refresh()
}
function transition(to,ms=630){
 setSpin(false);hover=null
 to[0]+=360*Math.round((pose[0]-to[0])/360)
 tween={from:[...pose],to,start:performance.now(),ms:reduced.matches?0:ms}
 if(!ms||reduced.matches)interpolate(1)
 refresh();queue()
}
function interpolate(u){
 const {from,to}=tween
 const t=u*u*(3-2*u)
 pose=from.map((x,i)=>mix(x,to[i],t))
 if(u===1){
  tween=null;pose=to
  if(restore?.leaving){focus=restore=null;index.value=''}
 }
}
function finish(){
 if(tween){interpolate(1);refresh()}
}
function select(i,instant=false){
 active=i
 if(offline){refresh();return}
 transition([...views[i].slice(1,6),0,0,0,0,200,0],instant?0:500)
}
function changeMode(next,style='quarter'){
 if(next===mode&&!focus){if(!offline)reset();return}
 finish()
 const wasFocused=!!focus
 if(focus)restore.leaving=true
 if(next==='section')sectionStyle=style
 mode=next;active=mode==='whole'?0:-1
 drive?.sync(mode,offline)
 const section=mode==='section'
 control.querySelector('label').textContent=section?'剖面深度':'展開程度'
 range.value=section?Math.round(50-depth/(depth<0?2.25:3.12)):Math.round(spread*100)
 control.querySelector('output').value=range.value+'%'
 if(offline){refresh();return}
 transition(home(),wasFocused?650:880)
}
function setSectionStyle(style){
 if(sectionStyle===style)return
 finish()
 sectionStyle=style
 if(offline){refresh();return}
 pose[9]=200
 transition(home(),480)
}
for(const button of sectionButtons)button.onclick=()=>setSectionStyle(button.dataset.section)
for(const b of modeButtons)b.onclick=()=>changeMode(b.dataset.mode)
$('#assemble').onclick=()=>changeMode('whole')
range.oninput=()=>{
 finish();setSpin(false)
 const ratio=Number(range.value)/100
 if(mode==='explode'){
  spread=pose[8]=ratio
  pose[3]=isFan?236-55*spread:124+161*spread
 }else depth=pose[9]=(.5-ratio)*(ratio>.5?225:312)
 control.querySelector('output').value=range.value+'%'
 queue()
}
function partPose(){
 const center=focus.center.clone().addScaledVector(focus.delta,pose[8])
 return [...focus.view,1,center.y,center.z,0,0,center.x,pose[8],200,1]
}
function inspect(part){
 finish()
 if(!part||offline||mode==='whole')return
 if(!focus)restore={pose:[...pose]}
 else pose[10]=0
 focus=part;index.value=part.id
 $('#counter').textContent=part.number+' / '+parts.length
 $('h2').textContent=part.name
 $('#description').textContent=part.description
 $('#source').hidden=!part.href
 if(part.href){
  $('#source').href=part.href;$('#source span').textContent=part.link
 }
 transition(partPose(),550)
}
function back(){
 finish()
 if(!focus)return
 restore.leaving=true
 transition([...restore.pose],520)
}
$('#back').onclick=back
function step(direction){
 if(focus)inspect(parts[(parts.indexOf(focus)+direction+parts.length)%parts.length])
}
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
index.onchange=()=>inspect(parts.find(part=>part.id===index.value))
function reset(){
 finish()
 if(mode==='whole')return select(0)
 transition(focus?partPose():home(),450)
}
function queue(){if(!frame&&!offline)frame=requestAnimationFrame(draw)}
function draw(time){
 frame=0
 if(offline)return
 if(tween){
  interpolate(tween.ms?clamp((time-tween.start)/tween.ms,0,1):1)
  refresh()
 }
 const elapsed=Math.max(0,Math.min(50,time-(last??time)))
 if(spinning&&!tween)pose[0]-=elapsed*.016
 const moving=mode==='run'&&model.animate(elapsed/1000,drive.state)
 last=time
 const [az,el,zoom,y,z,px,py,x,s,cut,f]=pose
 const a=az*Math.PI/180,b=el*Math.PI/180
 const distance=isFan?mix(1900,3900,s):mix(1560+1120*(1-T.MathUtils.smoothstep(el,4,14)),5400,s)
 yaw.set(Math.cos(a),Math.sin(a))
 camera.position.set(x+distance*Math.cos(b)*Math.sin(a),y+distance*Math.sin(b),z+distance*Math.cos(b)*Math.cos(a))
 camera.lookAt(x,y,z)
 const mid=Math.sin(Math.PI*clamp((el-14)/76,0,1))
 const reserve=short?112:phone?(mode==='whole'?304:324):165
 const room=Math.max(125,H-reserve)
 const whole=Math.max((phone&&!short?383:408)/W,354/room)*(1+.121*mid)
 const exploded=Math.max((phone?655:850)/W,1175/room)
 base=mix(whole,exploded,s)
 shift=short?0:phone?(mode==='whole'?4:33):0
 centerX=W/2
 if(isFan){
  const fit=fanFraming(W,H,phone,short,mode,pose)
  base=fit.base;shift=fit.shift
 }else if(mode==='section')base=Math.max(base,(phone?502:685)/W)
 if(focus){
  const dim=focus.size
  const span=Math.max(dim.x,dim.z,dim.y, .76*dim.length())
  const h=phone?Math.max(108,H-412):room
  const fit=Math.max(1.39*span/(W*(phone?1:.63)),1.32*span/h)
  base=mix(base,fit,f)
  centerX+=phone?0:f*W*.155
  shift=mix(shift,phone?-69:0,f)
 }
 camera.near=distance*.32;camera.far=distance+1650
 camera.fov=2*Math.atan(H*base/(2*distance*zoom))*180/Math.PI
 camera.setViewOffset(W,H,W/2-centerX-px,-py-shift+mid*9/whole*(1-f)*(1-s),W,H)
 camera.updateProjectionMatrix()
 model.update(s,cut,focus,f,hover,sectionStyle==='quarter',drive?.state)
 renderer.render(scene,camera)
 drawLabels()
 if(spinning||tween||moving)queue()
}
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight
 if(!W||!H||offline)return
 phone=matchMedia('(max-width:980px) and (orientation:portrait), (max-width:730px) and (min-height:611px)').matches
 short=H<=610&&W>H
 renderer.setPixelRatio(Math.max(1,Math.min(2,window.devicePixelRatio*(isFan?1.72:1.22),Math.sqrt(3650000/W/H))))
 renderer.setSize(W,H,false)
 queue()
}

// Label anchors follow the camera. Keep each column ordered and on screen.
const cutAnchors=isFan?fanAnchors:{
 knob:[-11,253,0],lid:[90,227,0],smallLid:[-60,194,0],bowl:[108,136,0],
 tray:[-82,68,0],basin:[-119,112,0],body:[123,82,0],heat:[64,50,0],thermostat:[-17,27,0]
}
for(const part of parts){
 index.add(new Option(part.number+'　'+part.name,part.id))
 const button=part.button=document.createElement('button')
 button.className='callout'
 button.innerHTML='<span>'+part.number+'</span>'+part.name
 button.onclick=()=>inspect(part)
 button.onpointerenter=()=>highlight(part)
 button.onpointerleave=()=>highlight(null)
 annotations.append(button)
 $('#leaders').insertAdjacentHTML('beforeend','<g><path/><circle r="3.5"/></g>')
 part.leader=$('#leaders').lastElementChild
}
function drawLabels(){
 const section=mode==='section'
 const quarter=section&&sectionStyle==='quarter'
 const azimuth=isFan?pose[0]-home()[0]:quarter?pose[0]-42:pose[0]
 annotations.hidden=!!(mode==='whole'||mode==='run'||focus||tween||spinning||pose[2]>1.14||
  short||(!section&&pose[8]<.8)||Math.abs(pose[1])>35||Math.cos(azimuth*Math.PI/180)<.77||
  (section&&(isFan?!quarter:Math.abs(pose[9])>5))||(isFan&&(phone||W<1020)))
 if(annotations.hidden)return
 const top=isFan?Math.max(222,H*.24):phone?(H<741?182:205):108, bottom=H-(phone?126:95)
 const gap=phone?30:36
 const width=section?182:177
 const margin=phone?(section?48:82):135
 const offset=isFan?Math.min(W/2-146,(section?199:535)/base):Math.min(W*.5-margin,Math.max(phone?93:W*.172,width/base*pose[2],section?0:306/base))
 const columns=[[],[]]
 for(const p of parts){
  const {id,button,leader}=p
  const skip=(section&&!cutAnchors[id])||(phone&&
   !(section?['bowl','basin','smallLid','heat']:['lid','bowl','tray','basin','body','heat','thermostat','base']).includes(id))
  button.hidden=skip;leader.style.display=skip?'none':''
  if(skip)continue
  const point=section?v3.fromArray(cutAnchors[id]):v3.copy(p.anchor3)
  if(isFan)p.group.localToWorld(point)
  else if(!section)point.add(p.group.position)
  let left=point.x<0
  if(!isFan && quarter && id!=='thermostat'){
   const radius=Math.abs(point.x)
   const angle=left?quarterStart:quarterEnd
   point.x=radius*Math.sin(angle)
   point.z=radius*Math.cos(angle)
  }
  point.project(camera)
  if(isFan)left=point.x<0
  const x=(point.x+1)*W*.5,y=(1-point.y)*H*.5
  columns[left?0:1].push({p,x,y})
 }
 columns.forEach((column,i)=>{
  const space=Math.min(gap,(bottom-top)/Math.max(1,column.length-1))
  if(space<26){annotations.hidden=true;return}
  let prev=top-space
  column.sort((a,b)=>a.y-b.y)
  for(const [j,{p,x,y}] of column.entries()){
   const {button,leader}=p
   const by=clamp(y,prev+space,bottom-space*(column.length-j-1))
   prev=by
   const bx=W/2+(i?offset:-offset)
   button.toggleAttribute('data-left',!i)
   button.style.left=bx+'px';button.style.top=by+'px'
   button.classList.toggle('linked',p===hover)
   leader.firstChild.setAttribute('d','M'+x+' '+y+'L'+(bx+(i?-15:15))+' '+by+'H'+bx)
   leader.lastChild.setAttribute('cx',x);leader.lastChild.setAttribute('cy',y)
  }
 })
}
function pick(x,y){
 if(offline||focus||tween)return null
 ray.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
 for(const {object,point} of ray.intersectObject(model.root)){
  const part=object.userData.part
  if(!object.visible||!part?.group.visible)continue
  if(!object.isMesh)continue
  const uniforms=object.material.uniforms
  if(isFan){
   const plane=uniforms.plane.value
   if(point.x*plane.x+point.z*plane.z+plane.w>.001)continue
  }else if(cutContains(point,part.group,uniforms))continue
  return object
 }
 return null
}
function hit(x,y){
 return pick(x,y)?.userData.part
}
function highlight(part){
 if(hover!==part){hover=part;queue()}
 canvas.style.cursor=part?'pointer':''
}
function setSpin(enable){
 spinning=enable
 spin.setAttribute('aria-pressed',String(enable));spin.querySelector('span').textContent=enable?'暫停旋轉':'自動旋轉'
 spin.setAttribute('aria-label',spin.title=spin.textContent)
 if(enable){
  if(active!==0)active=-1
  last=performance.now();refresh()
 }
 queue()
}
function manual(){
 finish();setSpin(false);hover=null;active=-1;refresh();queue()
}
function zoomBy(factor,x=centerX,y=H/2+shift){
 manual()
 const zm=clamp(pose[2]*factor,.65,5.5),k=zm/pose[2]
 pose[5]=pose[5]*k+(x-centerX)*(1-k)
 pose[6]=pose[6]*k+(y-H/2-shift)*(1-k)
 if(mode==='whole'&&zm<pose[2]&&pose[4]>views[0][4]){
  const blend=Math.max(0,(zm-1)/Math.max(.01,pose[2]-1))
  pose[4]=mix(views[0][4],pose[4],blend)
  pose[3]=mix(isFan?views[0][3]:125,pose[3],blend)
 }
 pose[2]=zm
 limitPan();refresh()
}
function limitPan(){
 const edge=Math.max(0,pose[2]-.98)*Math.max(W,H)*.48
 pose[5]=clamp(pose[5],-edge,edge);pose[6]=clamp(pose[6],-edge,edge)
}
function orbit(dx,dy){
 manual()
 pose[0]-=dx*238/Math.min(810,W)
 pose[1]=clamp(pose[1]+dy*156/Math.min(710,H),mode==='whole'?1.7:-89.98,89.98)
}
let tap
const pointers=new Map()
function gesture(){
 const a=Array.from(pointers.values())
 if(a.length!==2)return null
 return [(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2,Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y)]
}
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==2)return
 canvas.setPointerCapture(e.pointerId);canvas.dataset.held=''
 if(spinning&&(mode!=='whole'||hit(e.clientX,e.clientY)))setSpin(false)
 tap=e.button===0&&!pointers.size?{x:e.clientX,y:e.clientY}:null
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){
  if(e.pointerType==='mouse')highlight(mode==='whole'||mode==='run'?null:hit(e.clientX,e.clientY))
  return
 }
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<5)return
 tap=null
 const prev=gesture(),p=pointers.get(e.pointerId)
 let dx=e.clientX-p.x,dy=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 const now=gesture()
 if(now&&prev){
  zoomBy(now[2]/Math.max(prev[2],1),prev[0],prev[1])
  pose[5]+=now[0]-prev[0];pose[6]+=now[1]-prev[1];limitPan()
 }else if(e.shiftKey||e.buttons===2){
  manual();pose[5]+=dx;pose[6]+=dy;limitPan()
 }else if(pointers.size===1)orbit(dx,dy)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(e.type==='pointerup'&&tap){
  if(mode==='section'||mode==='explode')inspect(hit(e.clientX,e.clientY))
  else if(drive){
   const mesh=pick(e.clientX,e.clientY)
   if(mesh)drive.press(mesh)
  }
 }
 tap=null
 pointers.delete(e.pointerId);if(!pointers.size)delete canvas.dataset.held
}
canvas.addEventListener('wheel',e=>{
 e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-200,200)*.0015),e.clientX,e.clientY)
},{passive:false})
canvas.ondblclick=e=>{if(mode!=="whole")return;if(pose[2]>1.2)select(0);else zoomBy(2,e.clientX,e.clientY)}
$('#in').onclick=()=>zoomBy(1.22)
$('#out').onclick=()=>zoomBy(1/1.22)
$('#reset').onclick=reset
$('#percent').onclick=()=>{if(mode==="whole"&&pose[4]>views[0][4])select(0);else zoomBy(1/pose[2])}
spin.onclick=()=>setSpin(!spinning)
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else main.requestFullscreen()}
document.addEventListener('fullscreenchange',()=>{
 const isFull=!!document.fullscreenElement,b=$('#full')
 b.setAttribute('aria-label',b.title=isFull?'退出全螢幕':'全螢幕')
 b.querySelector('path').setAttribute('d',isFull?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5')
})
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||offline||e.target.matches('input,select'))return
 if(e.key==="Escape"&&focus)return back()
 const action={'ArrowRight':()=>orbit(30,0),'ArrowLeft':()=>orbit(-30,0),'ArrowUp':()=>orbit(0,30),'ArrowDown':()=>orbit(0,-30),Home:reset,'+':()=>zoomBy(1.2),'=':()=>zoomBy(1.2),'-':()=>zoomBy(1/1.2)}
 if(action[e.key]){action[e.key]();e.preventDefault()}
})
if(matchMedia('(pointer:coarse)').matches){$('#guide').textContent='單指旋轉　雙指縮放';$('#hint svg').style.display='none'}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
 renderer.setClearColor(0xf4f4f2)
 scene=new T.Scene();camera=new T.PerspectiveCamera(16,1,10,6000)
 model=isFan?fan(scene,yaw):cooker(scene,yaw)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 window.addEventListener('resize',resize)
 resize();select(0,true)
}catch(e){console.error(e);fallback();refresh()}
function openLinkedView(){
 const hash=location.hash
 if(hash==='#section-front'||hash==='#section'){
  const style=hash==='#section-front'?'front':'quarter'
  if(mode==='section'&&!focus)setSectionStyle(style)
  else changeMode('section',style)
 }else if(hash==='#explode')changeMode('explode')
 else if(isFan&&hash==='#run'&&!offline)changeMode('run')
}
window.addEventListener('hashchange',openLinkedView)
openLinkedView()
if(!offline&&mode==='whole'&&!reduced.matches)setSpin(true)
reduced.addEventListener('change',e=>{if(e.matches&&spinning)setSpin(false)})
