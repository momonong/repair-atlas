const $=selector=>document.querySelector(selector)

// Each example starts in a working mode that exhibits the symptom. Restoring
// it changes only the failed component, not the camera or the selected drive.
const examples={
 cooker:{
  label:'煮飯開關',keys:['停','煮飯'],start:1,zoom:'看電熱管',
  symptom:'燈亮不熱',cause:'管內電熱絲斷路，燈亮但不加熱',
  normal:()=> '煮飯燈亮，電熱管加熱外鍋'
 },
 fan:{
  label:'風速',keys:['停','弱','中','強'],start:1,zoom:'看傳動',
  symptom:'有風不擺',cause:'馬達後方的連桿脫落，機頭不擺',
  normal:s=>s.swing?'曲柄帶動連桿，機頭左右擺動':'擺頭已關閉，扇葉繼續轉動'
 },
 dryer:{
  label:'吹風模式',keys:['停','冷風','熱風'],start:2,zoom:'放大風道',
  symptom:'有風不熱',cause:'溫控接點斷開，電熱線不發熱',
  normal:s=>s.speed===2?'葉輪送風，電熱線加熱':'葉輪送風，電熱線關閉'
 },
 kettle:{
  label:'煮水開關',keys:['停','煮水'],start:1,zoom:'看壺蓋',section:'加熱特寫',
  symptom:'水滾不停',cause:'壺蓋漏氣，蒸氣不足以觸發斷電',
  normal:()=> '水沸騰後，蒸氣沿導管到達溫控開關'
 },
 blender:{
  label:'攪拌速度',keys:['停','低速','高速'],start:1,zoom:'看接頭',section:'傳動特寫',
  symptom:'刀片不轉',cause:'接頭磨損，馬達空轉帶不動刀片',
  normal:()=> '上下接頭咬合，馬達帶動刀片旋轉'
 }
}

export function runControls(model,{start,resetView,queue}){
 const example=examples[model],fan=model==='fan',dryer=model==='dryer'
 const run=$('[data-mode=run]'),controls=$('#drive'),keys=$('#speeds')
 const swing=$('#swing'),fault=$('#fault'),detail=$('#driveView'),status=$('#airStatus')
 const state={speed:example.start,swing:fan,fault:false,close:false,running:false}
 if(fan||dryer||example.section){
  $('[data-section=quarter]').textContent=example.section||(fan?'馬達特寫':'風道特寫')
  $('[data-section=front]').textContent='整機剖面'
 }
 keys.setAttribute('aria-label',example.label)
 const buttons=example.keys.map((text,i)=>{
  const button=document.createElement('button')
  button.dataset.speed=i
  button.textContent=text
  button.onclick=()=>select(i)
  keys.append(button)
  return button
 })
 swing.hidden=!fan
 function update(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===state.speed))
  swing.setAttribute('aria-pressed',state.swing)
  fault.setAttribute('aria-pressed',state.fault)
  fault.textContent=state.fault?'恢復正常':example.symptom
  fault.title=state.fault?'恢復正常運作':'故障示例 · '+example.symptom
  detail.setAttribute('aria-pressed',state.close)
  detail.textContent=state.close?(dryer?'看全貌':'看整機'):example.zoom
  const heating=!fan&&model!=='blender'&&state.speed===example.start
  status.dataset.status=state.fault?'fault':!state.speed?'off':heating?'hot':'cold'
  status.textContent=state.fault?'故障示例 · '+example.cause:state.tripped?'水已煮沸，溫控開關跳開斷電':!state.speed?'停機':example.normal(state)
  queue()
 }
 function select(speed){
  state.tripped=false
  state.fault=false
  state.speed=speed
  update()
 }
 if(model==='kettle')state.trip=()=>{
  state.tripped=true
  state.speed=0
  update()
 }
 swing.onclick=()=>{
  state.swing=!state.swing
  select(state.speed)
 }
 fault.onclick=()=>{
  if(fan)state.swing=true
  if((!fan&&model!=='blender')||!state.speed)state.speed=example.start
  state.tripped=false
  state.fault=!state.fault
  update()
 }
 detail.onclick=()=>{
  state.close=!state.close
  update()
  resetView()
 }
 function sync(mode,offline){
  run.hidden=offline
  const running=mode==='run'&&!offline
  controls.hidden=status.hidden=!running
  if(state.running!==running){
   state.running=running
   state.close=state.fault=false
   if(running)select(fan&&state.speed?state.speed:example.start)
  }
 }
 function press(mesh){
  const {speed,oscillator,cool,selector,cook}=mesh.userData
  if(cook){
   if(!state.running)start()
   else select(state.speed?0:1)
  }else if(cool||selector){
   const next=cool?1:state.running?(state.speed+1)%3:2
   if(!state.running)start()
   select(next)
  }else if(speed!==undefined||oscillator){
   if(!state.running){
    if(speed===0)return
    start()
    state.swing=!!oscillator
   }else if(oscillator)state.swing=!state.swing
   select(speed??state.speed)
  }
 }
 return {state,sync,press}
}
