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
  let lamp=0,heater=0,marker=0,cut=0,headMarker=0
  const edge=[],blades=[]
  for(let y=200;y<690;y++){
   let right=0
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    if(r>225&&g<175&&b<74){
     if(x<140&&y>530)lamp++
     if(x>=140)heater++
    }
    // In the 390 × 844 overview the cut motor housing is to the right
    // of the shaft. A separate inset beside the stand is outside this area.
    const head=x>w/2&&y<480
    if(head&&r>172&&r<242&&r-g>53&&r-g<82&&g-b>15&&g-b<35)cut++
    if(r>155&&r<190&&g>40&&g<70&&b<40){
     marker++
     if(head)headMarker++
    }
    if(y<520){
     if(r<225&&g<225)right=x
     if(b-r>60)blades.push(i)
    }
   }
   // The exposed blade tips change the left edge even when the head
   // has stopped. Track the rear silhouette above the moving crank.
   if(y<400)edge.push(right)
  }
  return {lamp,heater,marker,cut,headMarker,edge,blades}
 }
 const change=(a,b)=>a.edge.reduce((sum,x,i)=>sum+Math.abs(x-b.edge[i]),0)
 try{
  press('[data-mode=run]')
  if(model==='fan')press('[data-speed="3"]')
  const normal=sample(8),working=sample(6)
  press('#fault')
  const first=sample(1),fault=sample(9),later=sample(6)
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
   blades:later.blades.filter(i=>!bladePixels.has(i)).length,ring:[close.marker,restored.marker],
   housing:[working.cut,later.cut,back.cut],
   wholeRing:[working.marker,first.headMarker,later.headMarker,back.marker]}
 }finally{
  window.requestAnimationFrame=raf
  performance.now=now
  for(const fn of pending)raf.call(window,fn)
 }
}

// Use the rendered ring to locate the joint, so a circle over an empty
// housing, a flattened ellipse or a marker under the controls cannot pass.
async function visibleLinkage(){
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 const copy=document.createElement('canvas')
 const w=copy.width=innerWidth,h=copy.height=innerHeight
 const ctx=copy.getContext('2d')
 ctx.drawImage(document.querySelector('#surface'),0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h).data
 let left=w,right=0,top=h,bottom=0
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
  if(r>155&&r<190&&g>40&&g<70&&b<40){
   const x=i/4%w,y=Math.floor(i/4/w)
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
 }
 const diameter=right-left
 if(diameter<26||Math.abs(diameter-(bottom-top))>3||left<=0||right>=w-1||
    top<=document.querySelector('#airStatus').getBoundingClientRect().bottom||
    bottom>=document.querySelector('#drive').getBoundingClientRect().top)return false
 const cx=(left+right)/2,cy=(top+bottom)/2
 let brass=0
 for(let y=Math.ceil(cy);y<bottom;y++)for(let x=left;x<right;x++){
  if(Math.hypot(x-cx,y-cy)>diameter*.39)continue
  const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
  if(r>105&&r-g>12&&g-b>24&&g>r*.6)brass++
 }
 return brass>6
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
   const {lamp,heat,outline,ring,wholeRing,housing,blades}=result
   assert(ring[0]>ring[1]+50,'Fault location must be marked in detail view')
   if(model==='cooker'){
    assert(lamp[0]>10&&lamp[1]>=.9*lamp[0]&&lamp[2]<.2*lamp[0],'Lamp stays lit until stop')
    assert(heat[0]>45&&heat[1]<heat[0]*.4&&heat[2]>heat[0]*.9,'Heater cools and recovers')
    console.log('Cooker lamp (on/fault/off)',lamp,'heater (on/fault/restored)',heat)
   }else{
    assert(Math.min(...housing)>500,'Motor cut faces must remain visible during operation: '+housing)
    const [before,first,later,after]=wholeRing
    assert(Math.min(first,later)>Math.max(before,after)+50,
     'Fan fault must be circled on the head before pressing 看傳動 and clear on recovery: '+wholeRing)
    assert(outline[0]>120&&outline[1]<30&&outline[2]>120,'Head stops and resumes swinging')
    assert(blades>350,'Blades must keep turning even with a detached rod')
    console.log('Fan outline motion (on/fault/restored)',outline,'blade pixels changed in fault',blades,'whole ring',wholeRing)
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
    if(model==='fan'){
     assert(await phone.evaluate(visibleLinkage),'Circled rod in transmission view at '+width)
     await phone.tap('#driveView')
     assert(await phone.evaluate(visibleLinkage),'Circled rod in whole view at '+width)
     await phone.tap('#driveView')
    }
   }
   if(model==='fan'){
    await phone.mouse.move(90,400)
    await phone.mouse.down()
    await phone.mouse.move(365,400)
    await phone.mouse.up()
    assert(await phone.evaluate(visibleLinkage),'The hidden side needs a visible detail')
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
