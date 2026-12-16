import {inspect} from './browser.mjs'
import assert from 'node:assert/strict'
const width=+process.env.W||960
const {browser,page,errors}=await inspect({width,height:+process.env.H||Math.round(width*.625)})
const count=+process.env.COUNT||32
try{
  const args=process.argv.slice(2)
  await page.keyboard.press('h')
  if(args[0])await page.evaluate(p=>window.demo.move(...p),args[0].split(',').map(Number))
  if(process.env.PHASE)await page.evaluate(t=>window.demo.view.lighting.set(t,true),+process.env.PHASE)
  await page.waitForTimeout(620)
  const base='.work/screens/'+(process.env.NAME||'pt')
  await page.screenshot({path:base+'-ref.jpg',quality:94})
  const start=Date.now()
  console.log('Preparing photo')
  console.log(await page.evaluate(async({count,distance,aperture})=>{
    const v=window.demo.view
    const photo=v.photo
    photo.target=count
    photo.aperture=aperture
    photo.distance=distance
    await photo.set(true)
    return {enabled:photo.enabled,ready:photo.ready,err:photo.error}
  },{count,distance:+process.env.FOCUS||0,aperture:Number(process.env.APERTURE??'11')}))
  const ready=Date.now()
  console.log('Initialization',ready-start)
  await page.waitForFunction(()=>window.demo.view.photo.samples>=2,null,{timeout:35000})
  const drawing=Date.now()
  console.log('First samples',drawing-ready)
  if(count>12)await page.screenshot({path:base+'-first.jpg',quality:94})
  await page.waitForFunction(()=>window.demo.view.photo.done,null,{timeout:Math.max(30000,1400*count*width*width/1000000)})
  const total=Date.now()-drawing
  console.log('Tracing',total,'ms',+(total/(count-2)).toFixed(2),'ms/sample')
  console.log(await page.evaluate(()=>{
    const {view}=window.demo
    return {n:view.photo.samples,distance:view.photo.focus,state:view.photo.status,error:view.renderer.getContext().getError()}
  }))
  await page.screenshot({path:base+'.jpg',quality:96})
  await page.evaluate(()=>window.demo.view.photo.set(false))
  await page.waitForTimeout(340)
  assert.deepEqual(errors,[])
}catch(err){console.error(String(err.stack||err).slice(0,2000));process.exitCode=1}
finally{await browser.close()}
