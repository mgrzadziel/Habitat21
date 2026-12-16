import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import sharp from 'sharp'

const read=path=>readFileSync(path,'utf8')
const font=(name,range)=>{
  const path=name==='sans'?'@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-'+range+'-wght-normal.woff2':'@fontsource/ibm-plex-mono/files/ibm-plex-mono-'+range+'-500-normal.woff2'
  return 'data:font/woff2;base64,'+readFileSync('node_modules/'+path).toString('base64')
}
const images=['ravine','rainwood','marsh','fronds','bark','enamel','steel','fieldnotes']
const parts=await Promise.all(images.map(async name=>{
  const source=sharp('assets/art/'+name+'.png')
  const alpha=name==='fronds'
  const data=await (alpha?source.webp({quality:95,alphaQuality:96}):source.jpeg({quality:name==='fieldnotes'?96:93,mozjpeg:true,chromaSubsampling:'4:4:4'})).toBuffer()
  return [name,'data:image/'+(alpha?'webp':'jpeg')+';base64,'+data.toString('base64')]
}))
const data=Object.fromEntries(parts)
data.meta=JSON.parse(read('assets/lighting.json'))
data.radiance=readFileSync('assets/lighting.gz').toString('base64')
const code=await build({entryPoints:['src/main.js'],format:'iife',bundle:true,target:'es2022',write:false,legalComments:'inline',minify:true})
const css=read('src/style.css').replaceAll(/#FONT-(sans|mono)-(latin(?:-ext)?)/g,(_,name,lang)=>font(name,lang))
const shell=read('src/shell.html').replace('/*STYLE*/',()=>css)
const license=['three','@fontsource/ibm-plex-mono','@fontsource-variable/ibm-plex-sans']
  .map(mod=>mod+'\n'+read('node_modules/'+mod+'/LICENSE')).join('\n')
const html=shell.replace('/*APP*/',()=> '/*\n'+license+'\n*/\nconst DATA='+JSON.stringify(data)+';\n'+code.outputFiles[0].text.replaceAll('</script','<\\/script'))
mkdirSync('.work',{recursive:true})
writeFileSync('.work/index.html',html)
renameSync('.work/index.html','index.html')
console.log('index.html', (Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
