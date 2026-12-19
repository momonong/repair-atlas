const {launch,url}=require('./preview.cjs')
const assert=require('node:assert/strict')

// Measure the actual canvas, not just the pressed buttons. Advance the clock
// one frame at a time so a slow software renderer cannot skip the first frame.
async function check(p,model,width,height){
 await p.setViewportSize({width,height})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.goto(url+'?model='+model)
 assert(!await p.isVisible('main.static'))
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.evaluate(model=>{
  const screen=document.querySelector('#surface')
  const thumb=document.createElement('canvas')
  thumb.width=256;thumb.height=256
  const ctx=thumb.getContext('2d')
  const raf=window.requestAnimationFrame,now=performance.now.bind(performance)
  const frames=[]
  let time=now()
  window.requestAnimationFrame=fn=>frames.push(fn)
  performance.now=()=>time
  const sample=ms=>{
   time+=ms
   if(!frames.length)throw Error('Missing transition frame')
   frames.splice(0).forEach(fn=>fn(time))
   ctx.drawImage(screen,0,0,256,256)
   return thumb.toDataURL()
  }
  const click=name=>document.querySelector('[data-mode="'+name+'"],[data-section="'+name+'"]').click()
  try{
   click('whole')
   const home=sample(1000)
   let last=home
   const begin=name=>{
    click(name)
    if(sample(0)!==last)throw Error('First frame jumped on entry to '+name)
   }
   function move(name,ms){
    begin(name)
    const middle=sample(ms/2),end=sample(ms/2)
    if(last===middle||middle===end||last===end)throw Error('Missing intermediate frame for '+name)
    last=end
    return middle
   }
   const opening=move('section',880)
   const cut=last
   move('front',480)
   move('quarter',480)
   if(last!==cut)throw Error('Primary cutaway did not return to the same view')
   if(move('whole',880)!==opening||last!==home)throw Error('Closing is not the reverse of opening')
   begin('section')
   last=sample(340)
   move('explode',880)
   move('section',880)
   if(last!==cut)throw Error('Disassembled parts did not rejoin at the cutaway')
   if(model!=='dryer'){
    move('front',480)
    move('run',880)
    move('whole',880)
    if(last!==home)throw Error(model+' did not reset after operation')
    if(['fan','blender','kettle'].includes(model)){
     move('run',880)
     move('whole',880)
     if(last!==home)throw Error(model+' running cutaway did not close on return to the exterior')
    }
   }
  }finally{
   window.requestAnimationFrame=raf
   performance.now=now
  }
 },model)
 console.log(model,width+'×'+height,'section first frames, zoom, reverse, retarget and assembly passed')
}

;(async()=>{
 const {p,browser}=await launch(false,url+'?model=fan')
 try{
  await check(p,'cooker',390,844)
  await check(p,'fan',960,680)
  await check(p,'fan',390,844)
  await check(p,'dryer',360,740)
  await check(p,'kettle',390,844)
  await check(p,'blender',390,844)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
