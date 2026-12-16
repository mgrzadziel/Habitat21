import {DataTexture,CanvasTexture,Texture,LinearFilter,LinearMipmapLinearFilter,MirroredRepeatWrapping,RGBAFormat,UnsignedByteType} from 'three'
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
  const [orbit,coast,steel,paint,paper,baked]=await Promise.all([
    ...['orbit','coast','steel','enamel','paper'].map(name=>imageAsset(data[name])),inflate(data.radiance)
  ])
  const {height,width,count,objects}=data.meta
  if(g.atlas.h!==height||g.atlas.n!==count||objects!==g.count||baked.length!==width*height*16)
    throw Error('Lighting does not match the scene. Run the bake again.')
  const art=new CanvasTexture(graphics(g,paper))
  art.flipY=false
  art.anisotropy=8
  const maps=[0,1,2,3].map(i=>{
    const len=width*height*4
    const t=new DataTexture(baked.subarray(len*i,len*(i+1)),width,height,RGBAFormat,UnsignedByteType)
    t.magFilter=t.minFilter=LinearFilter
    t.needsUpdate=true
    return t
  })
  return {orbit:texture(orbit),coast:texture(coast),steel:texture(steel),paint:texture(paint),art,maps}
}
