const assert=require('node:assert/strict')
const {launch,url}=require('./preview.cjs')

// Advance the actual viewer by fixed 50 ms steps. Read the WebGL canvas in
// the same frame, before Chrome discards its drawing buffer. No UI text here.
async function frames(model){
 const canvas=document.querySelector('#surface'),copy=document.createElement('canvas')
 const w=copy.width=390,h=copy.height=844
 const ctx=copy.getContext('2d',{willReadFrequently:true})
 const press=s=>document.querySelector(s).click()
 const raf=window.requestAnimationFrame,now=performance.now
 let time=performance.now(),pending=[]
 window.requestAnimationFrame=fn=>pending.push(fn)
 performance.now=()=>time
 function sample(n){
  for(let i=0;i<n;i++){
   if(!pending.length)throw Error('No animation frame for '+model)
   time+=50
   pending.splice(0).forEach(fn=>fn(time))
  }
  ctx.drawImage(canvas,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  let lamp=0,heater=0,marker=0
  const edge=[],blades=[]
  for(let y=200;y<690;y++){
   let left=w,right=0
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    if(r>225&&g<175&&b<74){
     if(x<140&&y>530)lamp++
     if(x>=140)heater++
    }
    if(r>155&&r<190&&g>40&&g<70&&b<40)marker++
    if(y<520){
     if(r<225&&g<225){left=Math.min(left,x);right=x}
     if(b-r>60)blades.push(i)
    }
   }
   if(y<520)edge.push(left,right)
  }
  return {lamp,heater,marker,edge,blades}
 }
 const change=(a,b)=>a.edge.reduce((sum,x,i)=>sum+Math.abs(x-b.edge[i]),0)
 try{
  press('[data-mode=run]')
  if(model==='fan')press('[data-speed="3"]')
  const normal=sample(8),working=sample(6)
  press('#fault')
  const fault=sample(10),later=sample(6)
  press('#driveView')
  const close=sample(2)
  press('#fault')
  const restored=sample(12)
  press('#driveView')
  const back=sample(6),again=sample(6)
  press('[data-speed="0"]')
  const off=sample(10)
  const bladePixels=new Set(fault.blades)
  return {lamp:[working.lamp,later.lamp,off.lamp],heat:[working.heater,later.heater,back.heater],
   outline:[change(normal,working),change(fault,later),change(back,again)],
   blades:later.blades.filter(i=>!bladePixels.has(i)).length,ring:[close.marker,restored.marker]}
 }finally{
  window.requestAnimationFrame=raf
  performance.now=now
  for(const fn of pending)raf.call(window,fn)
 }
}

async function check(){
 const {p,browser}=await launch()
 try{
  await p.locator('nav button').nth(4).click()
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await p.mouse.click(728,487) // Cook lever in the panel view
  assert.equal(await p.getAttribute('main','data-view'),'run')
  assert.equal(await p.getAttribute('[data-speed="1"]','aria-pressed'),'true')
  await p.close()
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'})
  const errors=[]
  phone.on('pageerror',e=>errors.push(e.message))
  const pressed=button=>phone.getAttribute(button,'aria-pressed')
  for(const model of ['cooker','fan']){
   await phone.goto(url+'?model='+model)
   await phone.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   const result=await phone.evaluate(frames,model)
   const {lamp,heat,outline,ring,blades}=result
   assert(ring[0]>ring[1]+50,'Fault location must be marked in detail view')
   if(model==='cooker'){
    assert(lamp[0]>10&&lamp[1]>=.9*lamp[0]&&lamp[2]<.2*lamp[0],'Lamp stays lit until stop')
    assert(heat[0]>45&&heat[1]<heat[0]*.4&&heat[2]>heat[0]*.9,'Heater cools and recovers')
    console.log('Cooker lamp (on/fault/off)',lamp,'heater (on/fault/restored)',heat)
   }else{
    assert(outline[0]>120&&outline[1]<30&&outline[2]>120,'Head stops and resumes swinging')
    assert(blades>350,'Blades must keep turning even with a detached rod')
    console.log('Fan outline motion (on/fault/restored)',outline,'blade pixels changed in fault',blades)
   }
   await phone.tap('[data-mode=whole]')
   await phone.goto(url+'?model='+model+'#run')
   assert(await phone.isVisible('#drive'))
   if(model==='fan'&&await pressed('#swing')==='true')await phone.tap('#swing')
   await phone.tap('[data-speed="0"]')
   await phone.tap('#fault')
   assert.equal(await pressed('#fault'),'true')
   assert.equal(await phone.innerText('#fault'),'恢復正常')
   assert.equal(await pressed('[data-speed="0"]'),'false')
   if(model==='fan')assert.equal(await pressed('#swing'),'true')
   await phone.tap('#driveView')
   assert.match(await phone.innerText('#airStatus'),model==='fan'?/連桿脫落/:/電熱絲斷路/)
   for(const [width,height] of [[320,640],[844,390],[390,844]]){
    await phone.setViewportSize({width,height})
    const outside=await phone.evaluate(()=>[...document.querySelectorAll('button,#airStatus')].filter(el=>{
     const r=el.getBoundingClientRect()
     return r.width&&r.height&&(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)
    }).map(el=>el.innerText))
    assert.deepEqual(outside,[],width+'×'+height)
   }
   await phone.tap('#fault')
   assert.equal(await pressed('#driveView'),'true')
   assert.equal(await pressed('#fault'),'false')
   assert.equal(await phone.innerText('#fault'),model==='fan'?'有風不擺':'燈亮不熱')
   await phone.tap('#fault')
   await phone.tap('[data-speed="0"]')
   assert.equal(await pressed('#fault'),'false')
   await phone.tap('#fault')
   await phone.tap('[data-mode=section]')
   assert(!await phone.isVisible('#airStatus'))
   await phone.tap('[data-mode=run]')
   assert.equal(await pressed('#fault'),'false')
   assert.equal(await pressed('#driveView'),'false')
  }
  assert.deepEqual(errors,[])
  console.log('Cooker and fan fault isolation, recovery, touch, #run and layout passed')
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
