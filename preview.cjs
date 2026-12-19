const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(require('path').resolve('dist/index.html')).href
const fanUrl=pathToFileURL(require('path').resolve('dist/fan.html')).href
const dryerUrl=pathToFileURL(require('path').resolve('dist/dryer.html')).href
async function launch(disable=false,pageUrl=url){
 let browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome',args:[...(disable?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--disable-dev-shm-usage']})
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:'reduce'})
 p.on('console',m=>{if(!disable&&m.type()!=='debug')console.log(m.type(),m.text().slice(0,1600))})
 p.on('pageerror',m=>console.error('exception',m))
 p.on('request',r=>{if(/^https?:/.test(r.url())) throw Error('external dependency')})
 await p.goto(pageUrl)
 return {p,browser}
}
async function shot(p,f){await p.waitForTimeout(220);await p.screenshot({path:f+'.png',timeout:10000})}
module.exports={shot,launch,url,fanUrl,dryerUrl}
