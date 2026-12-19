const {launch,url}=require('./preview.cjs')
const fanUrl=url+'?model=fan'
const assert=require('node:assert/strict')

async function interactive(){
 const {p,browser}=await launch(false,fanUrl)
 try{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  const mode=name=>p.click('[data-mode='+name+']')
  const pressed=selector=>p.getAttribute(selector,'aria-pressed')
  const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const snapshot=async()=>{
   await frame()
   return p.screenshot({clip:{x:260,y:120,width:850,height:690}})
  }
  await p.setViewportSize({width:1380,height:910})
  assert.equal(await p.locator('main.static').count(),0)
  assert.equal(await pressed('#spin'),'false')
  const home=await snapshot()
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.reload()
  await p.mouse.move(627,358)
  assert.equal(await pressed('#spin'),'true','hover must not stop the turntable')
  await p.mouse.down()
  assert.equal(await pressed('#spin'),'false')
  await p.mouse.up()
  await p.emulateMedia({reducedMotion:'reduce'})

  // Pick the actual second-speed key on the model in the panel view.
  await p.locator('nav button').nth(4).click()
  await frame()
  assert.match(await p.innerText('#guide'),/點選按鍵/)
  await p.mouse.click(815,405)
  assert.equal(await p.getAttribute('main','data-view'),'run')
  assert.equal(await pressed('[data-speed="2"]'),'true')
  assert.equal(await pressed('#swing'),'false')
  assert(!(await snapshot()).equals(await snapshot()),'blades should move while the head is fixed')
  await p.click('#swing')
  assert.equal(await pressed('#swing'),'true')
  await p.click('#driveView')
  assert.equal(await pressed('#driveView'),'true')
  assert(!(await snapshot()).equals(await snapshot()),'drive should move')
  for(const n of [3,0,1]){
   const key='[data-speed="'+n+'"]'
   await p.click(key)
   assert.equal(await pressed(key),'true')
  }
  await mode('whole')
  assert((await snapshot()).equals(home))
  console.log('Fan turntable, physical keys, speed, swing and drive view passed')

  await mode('section')
  const cut=await snapshot()
  assert.equal(await p.locator('.callout:visible').count(),10)
  await p.selectOption('#index','stator')
  assert.equal(await p.innerText('h2'),'定子與線圈')
  await p.click('#back')
  assert((await snapshot()).equals(cut))
  await p.click('[data-section=front]')
  assert(!(await snapshot()).equals(cut))
  assert(!await p.isVisible('#range'))
  await mode('explode')
  const expanded=await snapshot()
  assert.equal(await p.locator('.callout:visible').count(),13)
  await p.fill('#range','45')
  assert(!(await snapshot()).equals(expanded))
  await p.fill('#range','100')
  await frame()
  await p.locator('.callout').first().click()
  const names=new Set()
  for(let i=1;i<=13;i++){
   names.add(await p.innerText('h2'))
   assert.equal(await p.innerText('#counter'),String(i).padStart(2,'0')+' / 13')
   assert(!await p.isVisible('#source'))
   await p.click('#next')
  }
  assert.equal(names.size,13)
  await p.click('#back')
  await p.click('#assemble')
  assert((await snapshot()).equals(home))
  console.log('Fan sections, spread, 13 part views and reassembly passed')

  for(const [width,height] of [[320,640],[390,844],[844,390],[1024,660],[1366,768]]){
   await p.setViewportSize({width,height})
   for(const name of ['whole','section','explode','run']){
    await mode(name)
    await frame()
    const outside=await p.evaluate(()=>Array.from(document.querySelectorAll('button')).filter(el=>{
     const r=el.getBoundingClientRect()
     return r.width&&r.height&&(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
    }).map(el=>el.innerText))
    assert.deepEqual(outside,[],width+'x'+height+' '+name+' controls outside window: '+outside)
   }
  }
  await p.selectOption('#models','cooker')
  await p.waitForURL(url)
  assert.equal(await p.innerText('#appliance'),'大同電鍋')
  assert(await p.isVisible('[data-mode=run]'))
  assert(!await p.isVisible('#drive'))
  await p.selectOption('#models','fan')
  await p.waitForURL(fanUrl)
  assert.equal(await p.innerText('#appliance'),'機械式桌扇')
  assert.equal(await p.getAttribute('main','data-view'),'whole')
  await p.close()
  const phone=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',isMobile:true,hasTouch:true,offline:true})
  phone.on('pageerror',e=>errors.push(e.message))
  await phone.goto(fanUrl+'#run')
  assert(await phone.isVisible('#drive'))
  await phone.tap('[data-speed="3"]')
  await phone.tap('#driveView')
  assert.equal(await phone.getAttribute('#driveView','aria-pressed'),'true')
  await phone.tap('[data-mode=explode]')
  await phone.selectOption('#index','drive')
  assert.equal(await phone.innerText('h2'),'擺頭齒輪組')
  await phone.tap('#back')
  await phone.tap('#assemble')
  assert(await phone.isVisible('nav'))
  await phone.locator('nav button').nth(4).tap()
  await phone.touchscreen.tap(320,365)
  assert.equal(await phone.getAttribute('[data-speed="3"]','aria-pressed'),'true')
  assert(await phone.isVisible('#drive'))
  assert.equal(await phone.getAttribute('#swing','aria-pressed'),'false')
  assert.deepEqual(errors,[])
  console.log('Fan desktop, landscape, portrait, touch and #run passed')
 }finally{await browser.close()}
}

async function fallback(){
 const {p,browser}=await launch(true,fanUrl)
 try{
  assert(await p.isVisible('main.static'))
  assert(!await p.isVisible('[data-mode=run]'))
  assert(!await p.isVisible('#spin'))
  const views=new Set()
  const read=async()=>views.add(await p.locator('#still').evaluate(async img=>{
   await img.decode()
   if(img.naturalWidth!==1260)throw Error('Invalid fan still')
   return img.src.length
  }))
  for(let i=0;i<5;i++){
   await p.locator('nav button').nth(i).click()
   await read()
  }
  for(const hash of ['section','section-front','explode']){
   await p.goto(fanUrl+'#'+hash)
   await read()
  }
  assert.equal(views.size,8)
  console.log('Eight distinct offline fan stills passed')
 }finally{await browser.close()}
}

interactive().then(fallback).catch(e=>{console.error(e);process.exitCode=1})
