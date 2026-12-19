const $=selector=>document.querySelector(selector)

export function fanControls({start,resetView,queue}){
 const run=document.createElement('button')
 run.dataset.mode='run'
 run.innerHTML='<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>看運作'
 $('#modes').append(run)
 const controls=document.createElement('div')
 controls.id='drive'
 controls.hidden=true
 controls.innerHTML=`
  <div role="group" aria-label="風速" id="speeds">
   <button data-speed="0">停</button><button data-speed="1">弱</button>
   <button data-speed="2">中</button><button data-speed="3">強</button>
  </div>
  <button id="swing"><svg viewBox="0 0 24 24"><path d="M2 15a12 12 0 0 1 20 0M2 9v6h6m8 0h6V9"/></svg>擺頭</button>
  <button id="driveView">看傳動</button>`
 $('footer').append(controls)
 $('[data-section=quarter]').textContent='馬達特寫'
 $('[data-section=front]').textContent='整機剖面'
 const state={speed:1,swing:true,close:false,running:false,section:false}
 const buttons=controls.querySelectorAll('[data-speed]')
 function update(){
  for(const b of buttons)b.setAttribute('aria-pressed',+b.dataset.speed===state.speed)
  $('#swing').setAttribute('aria-pressed',state.swing)
  $('#driveView').setAttribute('aria-pressed',state.close)
  $('#driveView').textContent=state.close?'看整機':'看傳動'
  state.section=state.close
  queue()
 }
 for(const b of buttons)b.onclick=()=>{
  state.speed=+b.dataset.speed
  update()
 }
 $('#swing').onclick=()=>{
  state.swing=!state.swing
  update()
 }
 $('#driveView').onclick=()=>{
  state.close=!state.close
  update()
  resetView()
 }
 function sync(mode,offline){
  run.hidden=offline
  const running=mode==='run'&&!offline
  controls.hidden=!running
  if(state.running!==running){
   state.running=running
   state.close=false
   if(running){
    if(state.speed===0)state.speed=1
    update()
   }
  }
  state.section=mode==='section'||(running&&state.close)
 }
 function press(mesh){
  const {speed,oscillator}=mesh.userData
  if(speed===undefined&&!oscillator)return
  if(!state.running){
   if(speed===0)return
   start()
   state.swing=!!oscillator
  }else if(oscillator)state.swing=!state.swing
  if(speed!==undefined)state.speed=speed
  update()
 }
 return {state,sync,press}
}

// Last two modes frame the gearbox at the same scale on different devices.
// The tenth pose component interpolates between the two framing distances.
export function fanHome(mode,style,spread,close,phone){
 if(mode==='explode')return [phone?51:66,12,1,236-55*spread,0,0,0,0,spread,200,0]
 if(mode==='section'&&style==='front')return [99,9,1,230,-3,0,0,0,0,200,0]
 if(close)return [108,25,1,324,phone?-47:-56,0,0,0,0,0,0]
 if(mode==='section')return [104,11,1,324,phone?-17:-27,0,0,0,0,0,0]
 return [29,12,1,232,12,0,0,0,0,200,0]
}

export const fanAnchors={
 front:[0,81,100],nut:[0,0,71],blades:[-5,42,48],rear:[0,-60,-4],
 rotor:[0,0,2],stator:[0,33,-44],drive:[0,4,-104],cover:[0,43,-129],
 pin:[0,70,-104],pivot:[0,-60,-48]
}

export function fanFraming(width,height,phone,short,mode,pose){
 const spread=pose[8],frame=pose[9]
 const whole=mode==='whole',running=mode==='run'
 const top=short?62:phone?(whole||running?149:200):102
 const bottom=short?61:phone?(whole?195:145):92
 const room=Math.max(130,height-top-bottom)
 // Follow the camera from the front grille to the selector. Leave room
 // for the 181 mm panel, including both ends, on tall phone screens.
 const panel=whole?Math.max(0,(pose[4]-12)/(74-12)):0
 const full=Math.max((405+165*panel)/width,534/room)
 const exploded=Math.max((phone?1010:1100)/width,716/room)
 const close=running
  ?Math.max((phone?226:323)/width,207/room)
  :Math.max((phone?296:435)/width,206/room)
 const blend=1-frame/200
 const base=(1-blend)*(full+(exploded-full)*spread)+blend*close
 return {base,shift:(top-bottom)/2}
}
