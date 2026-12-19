// Refresh the eight offline fallback images from the real scene.
const {launch,fanUrl,dryerUrl}=require('./preview.cjs')
const isFan=process.argv[2]==='fan',isDryer=process.argv[2]==='dryer'
const fs=require('node:fs')
;(async()=>{
 const {p,browser}=await launch(false,isDryer?dryerUrl:isFan?fanUrl:undefined)
 await p.setViewportSize({width:1260,height:1110})
 if(await p.locator('main.static').count())throw Error('WebGL 2 required to render stills')
 await p.addStyleTag({content:'main > :not(canvas){visibility:hidden!important}'})
 const all=[]
 for(let i=0;i<8;i++){
  await p.evaluate(i=>{
   const button=i===7?document.querySelector('[data-section=front]'):i<5?document.querySelectorAll('nav button')[i]:document.querySelectorAll('#modes button')[i-4]
   if(i===7)document.querySelector('[data-mode=section]').click()
   button.click()
  },i)
  const data=await p.evaluate(async()=>{
   // WebGL's drawing buffer is not preserved. Copy during its render frame.
   const canvas=document.querySelector('canvas')
   dispatchEvent(new Event('resize'))
   return new Promise(resolve=>requestAnimationFrame(()=>{
    const copy=document.createElement('canvas')
    copy.width=1260;copy.height=1110
    copy.getContext('2d').drawImage(canvas,0,0,copy.width,copy.height)
    resolve(copy.toDataURL('image/webp',.91))
   }))
  })
  if(data.length<6000||all.includes(data))throw Error('Invalid WebGL still '+i)
  all.push(data)
 }
 fs.writeFileSync(isDryer?'dryer-stills.json':isFan?'fan-stills.json':'stills.json',JSON.stringify(all)+'\n')
 console.log('Eight fallback views', all.map(s=>s.length))
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
