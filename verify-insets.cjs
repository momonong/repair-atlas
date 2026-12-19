const assert=require('node:assert/strict')
const {launch,url}=require('./preview.cjs')

// Read the actual WebGL frame. Locate a square in the bottom right by its
// border, then check for a full circle and visible hardware inside the ring.
async function inspectInset(){
 const w=innerWidth,h=innerHeight
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 // Keep a two-pixel frame distinct from the housing at fractional pixel ratios.
 ctx.imageSmoothingEnabled=false
 dispatchEvent(new Event('resize'))
 await new Promise(done=>requestAnimationFrame(done))
 ctx.drawImage(document.querySelector('#surface'),0,0,w,h)
 const data=ctx.getImageData(0,0,w,h).data
 const top=document.querySelector('#airStatus').getBoundingClientRect().bottom
 const bottom=document.querySelector('footer').getBoundingClientRect().top
 const border=(x,y)=>{
  const i=(y*w+x)*4
  return Math.abs(data[i]-183)<5&&Math.abs(data[i+1]-191)<5&&Math.abs(data[i+2]-190)<5
 }
 let right=0,low=0,span=0
 for(let x=w-5;x>w-32;x--){
  let run=0
  for(let y=Math.floor(top);y<bottom;y++){
   run=border(x,y)?run+1:0
   if(run>span){span=run;right=x;low=y}
  }
 }
 if(span<70)return 'absent'
 const cx=right-span/2,cy=low-span/2
 if(cx<w/2||cy<h/2||low>bottom-4||low-span<top)return 'misplaced'
 const sectors=new Set()
 let detail=0
 for(let y=low-span+2;y<low;y++)for(let x=right-span+2;x<right;x++){
  const i=(w*y+x)*4,r=data[i],g=data[i+1],b=data[i+2]
  const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)/span
  if(d>.22&&d<.34&&Math.abs(r-177)<15&&Math.abs(g-55)<15&&Math.abs(b-22)<15)
   sectors.add(Math.floor((Math.atan2(dy,dx)+Math.PI)*8/Math.PI)%16)
  if(d<.23&&Math.min(r,g,b)<176)detail++
 }
 if(sectors.size!==16||detail<span*.3)return 'incomplete '+[sectors.size,detail,span]
 return 'visible'
}

async function check(){
 const {p,browser}=await launch()
 try{
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  const models=await p.locator('#models option').evaluateAll(opts=>opts.map(o=>o.value))
  for(const id of models){
   await p.setViewportSize({width:390,height:844})
   await p.goto(url+'?model='+id+'#run')
   const expect=async state=>{
    const got=await p.evaluate(inspectInset)
    assert.equal(got,state,id+' '+p.viewportSize().width+'px expected '+state+' got '+got)
   }
   const drag=async (start,end)=>{
    await p.mouse.move(start,410)
    await p.mouse.down()
    await p.mouse.move(end,410)
    await p.mouse.up()
   }
   await p.click('#fault')
   await expect('absent')
   await p.click('#driveView')
   await p.click('#in')
   await expect('absent')
   await drag(48,343)
   await expect('visible')
   await drag(343,48)
   await expect('absent')
   assert.equal(await p.innerText('#percent'),'122%')
   await drag(48,343)
   for(const [width,height] of [[320,640],[844,390],[1280,800]]){
    await p.setViewportSize({width,height})
    await expect('visible')
   }
   await p.click('#fault')
   await expect('absent')
   await p.click('#fault')
   await expect('visible')
   await p.click('[data-speed="0"]')
   await expect('absent')
   console.log(id,'fault detail, zoom, orbit, bottom-right inset and cleanup passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1})
module.exports={inspectInset}
