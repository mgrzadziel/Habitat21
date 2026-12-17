import {DataArrayTexture,CanvasTexture,Texture,LinearFilter,MirroredRepeatWrapping} from 'three'
import {graphics} from '../scene/graphics.js'

function imageAsset(source) {
  const img=new Image()
  img.src=source
  return img.decode().then(()=>img)
}
async function inflate(source) {
  const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(source):Uint8Array.from(atob(source),ch=>ch.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
function texture(img,repeat=true) {
  const t=new Texture(img)
  t.flipY=false
  t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=MirroredRepeatWrapping
  t.needsUpdate=true
  return t
}
export async function makeTextures(g,data){
  const [ravine,rainwood,marsh,fronds,bark,steel,paint,paper,baked]=await Promise.all([
    ...['ravine','rainwood','marsh','fronds','bark','steel','enamel','fieldnotes'].map(name=>imageAsset(data[name])),inflate(data.radiance)
  ])
  const {height,width,count,objects,layers}=data.meta
  if(g.atlas.h!==height||g.atlas.n!==count||objects!==g.count||layers!==6||baked.length!==width*height*4*layers)
    throw Error('Oświetlenie nie pasuje do modelu. Przelicz je za pomocą tools/bake.sh.')
  const art=new CanvasTexture(graphics(g,paper))
  art.flipY=false
  art.anisotropy=8
  // Six light bases share a single texture unit in both shader stages.
  const maps=new DataArrayTexture(baked,width,height,layers)
  maps.magFilter=maps.minFilter=LinearFilter
  maps.needsUpdate=true
  return {
    ravine:texture(ravine),rainwood:texture(rainwood),marsh:texture(marsh),
    fronds:texture(fronds,false),bark:texture(bark),steel:texture(steel),paint:texture(paint),art,maps
  }
}
