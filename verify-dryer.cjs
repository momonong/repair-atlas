const {launch,dryerUrl,url}=require('./preview.cjs')
const assert=require('node:assert/strict')

async function interactive(){
 const {p,browser}=await launch(false,dryerUrl)
 try{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  await p.setViewportSize({width:1380,height:910})
  const mode=name=>p.click('[data-mode='+name+']')
  const pressed=button=>p.getAttribute(button,'aria-pressed')
  const grip=()=>p.locator('nav button').nth(4).click()
  const frame=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const snapshot=async()=>{
   await frame()
   return p.screenshot({clip:{x:210,y:130,width:970,height:685}})
  }
  assert(!await p.isVisible('main.static'))
  assert.equal(await p.innerText('#appliance'),'手持吹風機')
  assert.equal(await pressed('#spin'),'false')
  const home=await snapshot()
  await grip()
  await frame()
  await p.mouse.click(678,348) // Snowflake on the handle
  assert(await p.isVisible('#airStatus'))
  assert.equal(await pressed('[data-speed="1"]'),'true')
  await mode('whole')
  await grip()
  await frame()
  await p.mouse.click(694,538) // Selector in its lower position
  assert.equal(await pressed('[data-speed="2"]'),'true')
  assert.match(await p.innerText('#airStatus'),/加熱/)
  // Sample the coil in a rendered frame, independently of the mode label.
  const checkHeat=hot=>p.waitForFunction(hot=>{
   const c=document.createElement('canvas')
   c.width=120;c.height=90
   const ctx=c.getContext('2d'),src=document.querySelector('#surface')
   ctx.drawImage(src,src.width*.446,src.height*.288,src.width*.15,src.height*.206,0,0,120,90)
   const {data}=ctx.getImageData(0,0,120,90)
   let bright=0
   for(let i=0;i<data.length;i+=4){
    if(data[i]>222&&data[i+1]<194&&data[i+2]<85)bright++
   }
   return hot?bright>560:bright<260
  },hot)
  await checkHeat(true)
  await p.click('#fault')
  assert.equal(await pressed('#fault'),'true')
  assert.equal(await p.innerText('#fault'),'恢復正常')
  assert.equal(await pressed('[data-speed="2"]'),'true')
  assert.match(await p.innerText('#airStatus'),/接點斷開/)
  await checkHeat(false)
  const rotor=()=>p.screenshot({clip:{x:990,y:250,width:90,height:215}})
  const first=await rotor()
  await frame()
  assert(!(await rotor()).equals(first),'The impeller must keep spinning in the fault example')
  await p.click('#driveView')
  assert.equal(await pressed('#driveView'),'true')
  await p.click('#fault')
  assert.match(await p.innerText('#airStatus'),/加熱/)
  assert.equal(await pressed('#driveView'),'true')
  await p.click('#driveView')
  await checkHeat(true)
  await p.click('[data-speed="0"]')
  assert.match(await p.innerText('#airStatus'),/停機/)
  console.log('Dryer physical controls, coil heat, fault, continued airflow and stop passed')

  await mode('section')
  const cut=await snapshot()
  assert.equal(await p.locator('.callout:visible').count(),10)
  await p.mouse.click(741,589) // Ceramic base of the thermostat
  assert.equal(await p.innerText('h2'),'溫控開關')
  await p.click('#back')
  await p.click('[data-section=front]')
  assert(!(await snapshot()).equals(cut))
  await mode('explode')
  const split=await snapshot()
  assert.equal(await p.locator('.callout:visible').count(),12)
  await p.fill('#range','35')
  assert(!(await snapshot()).equals(split))
  await p.fill('#range','100')
  await p.selectOption('#index','nozzle')
  const parts=new Set()
  for(let i=1;i<=12;i++){
   parts.add(await p.innerText('h2'))
   assert.equal(await p.innerText('#counter'),String(i).padStart(2,'0')+' / 12')
   await p.click('#next')
  }
  assert.equal(parts.size,12)
  await p.click('#back')
  await p.click('#assemble')
  assert((await snapshot()).equals(home))
  console.log('Dryer cutaways, selection, spread, 12 parts and reassembly passed')
  await p.close()
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:true})
  phone.on('pageerror',e=>errors.push(e.message))
  phone.setDefaultTimeout(10000)
  await phone.goto(url+'?model=dryer#run')
  await phone.tap('#fault')
  await phone.tap('#driveView')
  assert.equal(await phone.getAttribute('#fault','aria-pressed'),'true')
  assert.equal(await phone.getAttribute('#driveView','aria-pressed'),'true')
  for(const [width,height] of [[320,640],[844,390],[390,844]]){
   await phone.setViewportSize({width,height})
   const outside=await phone.evaluate(()=>[...document.querySelectorAll('button,#airStatus')].filter(el=>{
    const r=el.getBoundingClientRect()
    return r.width&&r.height&&(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
   }).map(el=>el.innerText))
   assert.deepEqual(outside,[],width+'×'+height)
  }
  await phone.tap('[data-speed="1"]')
  assert.equal(await phone.getAttribute('#fault','aria-pressed'),'false')
  await phone.tap('[data-mode=explode]')
  await phone.selectOption('#index','thermostat')
  assert.equal(await phone.innerText('h2'),'溫控開關')
  await phone.tap('#back')
  await phone.tap('#assemble')
  await phone.selectOption('#models','fan')
  await phone.waitForURL(url+'?model=fan')
  assert.equal(await phone.innerText('#appliance'),'機械式桌扇')
  assert.deepEqual(errors,[])
  console.log('Dryer deep link, touch, portrait, landscape and switch to fan passed')
 }finally{await browser.close()}
}

async function fallback(){
 const {p,browser}=await launch(true,dryerUrl)
 try{
  assert(await p.isVisible('main.static'))
  assert(!await p.isVisible('[data-mode=run]'))
  const views=new Set()
  for(const view of [0,1,2,3,4,'section','section-front','explode']){
   if(typeof view==='number')await p.locator('nav button').nth(view).click()
   else await p.goto(dryerUrl+'#'+view)
   views.add(await p.locator('#still').evaluate(async img=>{
    await img.decode()
    if(img.naturalWidth!==1260||img.naturalHeight!==1110)throw Error('Invalid dryer still')
    return img.src
   }))
  }
  assert.equal(views.size,8)
  console.log('Eight distinct offline dryer stills passed')
 }finally{await browser.close()}
}
interactive().then(fallback).catch(e=>{console.error(e);process.exitCode=1})
