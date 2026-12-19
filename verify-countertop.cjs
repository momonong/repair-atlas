const assert=require('node:assert/strict')
const {launch,url}=require('./preview.cjs')

const appliances=[
 {id:'kettle',part:'heater',name:'環形電熱管',count:10,key:[214,402],joint:[170,470]},
 {id:'blender',part:'coupler',name:'驅動接頭',count:12,key:[185,400],joint:[183,464]}
]
const frame=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))

// The ring must stay round and above the controls, with the joint visible inside it.
// Sample the WebGL canvas in a draw frame, before its buffer is discarded.
async function marker({id,inset}){
 const $=s=>document.querySelector(s)
 const canvas=document.createElement('canvas'),w=canvas.width=innerWidth,h=canvas.height=innerHeight
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
 const ctx=canvas.getContext('2d')
 ctx.drawImage($('#surface'),0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h).data
 let x0=w,y0=h,x1=0,y1=0
 for(let i=0;i<pixels.length;i+=4){
  if(Math.abs(pixels[i]-177)>8||Math.abs(pixels[i+1]-55)>8||Math.abs(pixels[i+2]-22)>8)continue
  const x=i/4%w,y=Math.floor(i/4/w)
  x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 }
 const d=x1-x0,cx=(x0+x1)/2,cy=(y0+y1)/2
 const top=$('#airStatus').getBoundingClientRect().bottom,bottom=$('#drive').getBoundingClientRect().top
 if(d<26||Math.abs(d-y1+y0)>3||x0<1||x1>=w-1||y0<top||y1>bottom)
  throw Error(id+' clipped or missing ring '+[w,h,x0,x1,y0,y1,top,bottom])
 if(!inset&&cy>top+(bottom-top)*.73)throw Error(id+' expected the joint in place')
 let above=0,below=0
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  if(Math.hypot(x-cx,y-cy)>.397*d)continue
  const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
  if(y<cy&&b-r>10&&r<145)above++
  if(y>cy&&(id==='kettle'?r<210&&g<210&&b<210:r>125&&r-g>10&&g-b>25))below++
 }
 if(Math.min(above,below)<4)throw Error(id+' empty joint '+[w,h,above,below])
}

async function interactive(p,{id,part,name,count,key,joint}){
 const link=url+'?model='+id
 const pressed=s=>p.getAttribute(s,'aria-pressed')
 const mode=name=>p.click('[data-mode='+name+']')
 const snap=async clip=>{await frame(p);return p.screenshot({clip})}
 await p.setViewportSize({width:390,height:844})
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.mouse.move(194,425)
 await p.goto(link)
 assert.equal(await pressed('#spin'),'true')
 await p.mouse.move(19,405);await p.mouse.move(194,425)
 assert.equal(await pressed('#spin'),'true')
 await p.mouse.down()
 assert.equal(await pressed('#spin'),'false')
 await p.mouse.up()
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.reload()
 assert.equal(await pressed('#spin'),'false')
 const modelArea={x:0,y:155,width:390,height:496}
 const exterior=await snap(modelArea)
 await p.locator('nav button').last().click()
 await frame(p)
 await p.mouse.click(...key)
 assert.equal(await pressed('[data-mode=run]'),'true',id+' physical switch')
 await mode('section')
 await frame(p)
 await p.mouse.click(...joint)
 assert.equal(await p.innerText('h2'),name)
 await p.keyboard.press('Escape')
 await p.goto(link+'#section-front')
 assert.equal(await pressed('[data-section=front]'),'true')
 await p.goto(link+'#explode')
 const images=new Set()
 for(const value of ['0','50','100','50']){
  await p.fill('#range',value)
  images.add((await snap()).toString('base64'))
 }
 assert.equal(images.size,3)
 await p.click('#in')
 await p.selectOption('#index',part)
 assert.equal(await p.innerText('h2'),name)
 await p.click('#back')
 assert.equal(await p.inputValue('#range'),'50')
 assert.equal(await p.innerText('#percent'),'122%')
 await p.fill('#range','100')
 await p.selectOption('#index',{index:1})
 const names=new Set()
 for(let i=1;i<=count;i++){
  assert.equal(await p.innerText('#counter'),String(i).padStart(2,'0')+' / '+count)
  names.add(await p.innerText('h2'))
  await p.click('#next')
 }
 assert.equal(names.size,count)
 await p.click('#back')
 await p.click('#assemble')
 assert((await snap(modelArea)).equals(exterior),id+' reassembly')
 await p.goto(link+'#run')
 assert.equal(await pressed('#fault'),'false')
 if(id==='blender'){
  await p.click('[data-speed="2"]')
  const blade=()=>snap({x:138,y:413,width:99,height:42})
  const shaft=()=>snap({x:170,y:548,width:38,height:70})
  assert(!(await blade()).equals(await blade()),'blade must turn')
  await p.click('#fault')
  await p.waitForTimeout(650)
  assert.equal(await pressed('[data-speed="2"]'),'true')
  assert((await blade()).equals(await blade()),'worn coupler must stop blade')
  assert(!(await shaft()).equals(await shaft()),'motor must keep turning')
  await p.click('#fault')
  assert(!(await blade()).equals(await blade()),'blade must restart')
 }else{
  await p.waitForFunction(()=>document.querySelector('#airStatus').textContent.includes('跳開'),null,{timeout:60000})
  assert.equal(await pressed('[data-speed="0"]'),'true')
  const lid=()=>snap({x:160,y:269,width:72,height:58})
  const shut=await lid()
  await p.click('#fault')
  await p.waitForTimeout(750)
  assert(!(await lid()).equals(shut),'lid must lift')
  const bubbles=()=>snap({x:124,y:445,width:100,height:64})
  assert(!(await bubbles()).equals(await bubbles()),'water must keep boiling')
  await p.click('#fault')
  await p.waitForTimeout(1400)
  assert((await lid()).equals(shut),'restored lid must seal')
 }
 console.log(id,'entry, switch, cutaway picking, parts, assembly and mechanism passed')
}

async function touch(p,{id,part}){
 await p.goto(url+'?model='+id+'#run')
 for(const [width,height] of [[390,844],[320,640],[844,390],[1280,800]]){
  await p.setViewportSize({width,height})
  await p.tap('[data-speed="0"]')
  await p.tap('#fault')
  assert.equal(await p.getAttribute('[data-speed="1"]','aria-pressed'),'true')
  await p.evaluate(marker,{id})
  await p.tap('#driveView')
  await p.evaluate(marker,{id})
  await p.tap('#fault')
  await p.tap('#fault')
  await p.tap('#driveView')
  await p.evaluate(marker,{id})
  const bad=await p.evaluate(()=>[...document.querySelectorAll('button,#airStatus')].filter(el=>{
   const r=el.getBoundingClientRect()
   return r.width&&r.height&&(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)
  }).map(el=>el.innerText))
  assert.deepEqual(bad,[])
  await p.tap('[data-speed="1"]')
  assert.equal(await p.getAttribute('#fault','aria-pressed'),'false')
 }
 await p.setViewportSize({width:390,height:844})
 await p.tap('#fault')
 const cdp=await p.context().newCDPSession(p)
 const send=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:410,id}))})
 await send('touchStart',340)
 await send('touchMove',69)
 await send('touchEnd')
 await p.evaluate(marker,{id,inset:true})
 await send('touchStart',142,246)
 await send('touchMove',101,287)
 await send('touchEnd')
 assert(parseInt(await p.innerText('#percent'))>125)
 await p.evaluate(marker,{id,inset:true})
 await p.tap('[data-mode=explode]')
 await p.selectOption('#index',part)
 await p.tap('#back')
 await p.tap('[data-mode=run]')
 assert.equal(await p.getAttribute('#fault','aria-pressed'),'false')
 await p.tap('#fault')
 await p.selectOption('#models',id==='kettle'?'blender':'kettle')
 await p.waitForSelector('main[data-view=whole]')
 console.log(id,'in-place and inset fault markers, touch, pinch, control layout and switching passed')
}

async function fallback(p,{id}){
 const entry=new URL(id+'.html',url).href
 await p.goto(entry)
 assert.equal(await p.inputValue('#models'),id)
 assert(await p.isVisible('main.static'))
 assert(!await p.isVisible('[data-mode=run]'))
 const images=new Set()
 for(const view of [0,1,2,3,4,'section','section-front','explode']){
  if(typeof view==='string')await p.goto(entry+'#'+view)
  else await p.locator('nav button').nth(view).click()
  images.add(await p.locator('#still').evaluate(async img=>{
   await img.decode()
   if(img.naturalWidth!==1260||img.naturalHeight!==1110)throw Error('Invalid still')
   return img.src
  }))
 }
 assert.equal(images.size,8)
 console.log(id,'eight distinct offline stills passed')
}

;(async()=>{
 const {p,browser}=await launch()
 const errors=[]
 const watch=page=>{page.setDefaultTimeout(12000);page.on('pageerror',err=>errors.push(err.message))}
 watch(p)
 try{
  for(const appliance of appliances)await interactive(p,appliance)
  await p.close()
  const phone=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:true})
  watch(phone)
  for(const appliance of appliances)await touch(phone,appliance)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
 const still=await launch(true)
 try{
  for(const appliance of appliances)await fallback(still.p,appliance)
 }finally{await still.browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
