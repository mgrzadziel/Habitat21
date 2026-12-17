import {readFileSync as read, writeFileSync as save} from 'node:fs'
import {gzipSync} from 'node:zlib'
const meta=JSON.parse(read('.work/meta.json'))
const raw=read('.work/irradiance.bin')
if(raw.length!==meta.width*meta.height*4*meta.layers)throw new Error('Bad irradiance dimensions')
const zipped=gzipSync(raw,{level:6})
save('assets/lighting.gz',zipped)
save('assets/lighting.json',JSON.stringify(meta))
console.log('Irradiance',Math.round(zipped.length/1024)+'KiB')
