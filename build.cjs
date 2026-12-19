const fs=require('node:fs')
const esbuild=require('esbuild')

const image=file=>'data:image/svg+xml;base64,'+fs.readFileSync(file).toString('base64')
const stills=file=>fs.existsSync(file)?fs.readFileSync(file,'utf8'):'[]'
const {outputFiles:[code]}=esbuild.buildSync({
 entryPoints:['main.js'],bundle:true,write:false,format:'iife',minify:true,
 charset:'utf8',target:'es2020',
 define:{
  __STILLS__:stills('stills.json'),__FAN_STILLS__:stills('fan-stills.json'),
  __FAN_ICON__:JSON.stringify(image('fan.svg')),
  __DRYER_ICON__:JSON.stringify(image('dryer.svg')),__DRYER_STILLS__:stills('dryer-stills.json')
 }
})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
const template=fs.readFileSync('viewer.html','utf8')
 .replace('/*EXTRA_CSS*/',fs.readFileSync('fan.css','utf8'))
 .replace('/*BUNDLE*/',()=> '/* '+license+' */\n'+code.text.replace(/<\/script/gi,'<\\/script'))

fs.mkdirSync('dist',{recursive:true})
// All local entry points work offline. Only index.html is needed on the server.
for(const [file,model] of [['index','cooker'],['fan','fan'],['dryer','dryer']]){
 const html=template.replace('__DEFAULT__',model).replace('__FAVICON__',image('favicon.svg'))
 fs.writeFileSync('dist/'+file+'.html',html)
}
