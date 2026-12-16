import {inspect} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const {browser,page,errors}=await inspect({width:1152,height:720})
try{
  const until=async f=>page.waitForFunction(f,null,{timeout:35000})
  const key=k=>page.keyboard.press(k)
  const click=selector=>page.click(selector,{timeout:7500})
  const image=name=>page.screenshot({path:'.work/screens/'+name+'.jpg',quality:94})
  const status=()=>page.evaluate(()=>{
    const {view,p}=window.demo
    const {enabled,ready,samples,distance,focus,aperture,target}=view.photo
    return {enabled,ready,samples,distance,focus,aperture,target,z:p.z}
  })
  await image('menu')
  await click('#camera')
  await image('photoMenu')
  await click('#trace')
  await click('[data-count="32"]')
  await page.focus('#aperture')
  await key('ArrowRight')
  await page.focus('#distance')
  await key('End')
  await until(()=>window.demo.view.photo.samples>=4)
  console.log('Preparing',await status())
  const state=await status()
  assert.equal(state.aperture,12)
  assert.equal(state.distance,24)
  await image('photoActive')
  await click('#dismiss')
  await page.keyboard.down('w')
  await until(()=>window.demo.p.z< -7.52)
  assert.equal((await status()).samples,0)
  await page.keyboard.up('w')
  await until(()=>window.demo.view.photo.samples>1)
  await key('k')
  assert.equal((await status()).enabled,false)
  await key('r')
  await key('k')
  await until(()=>window.demo.view.photo.done)
  await image('photoWeb')
  const download=page.waitForEvent('download')
  await key('p')
  const dl=await download
  await dl.saveAs('.work/screens/photoSaved.png')
  assert.ok((await sharp('.work/screens/photoSaved.png').stats()).channels[1].stdev>25)
  await key('t')
  await until(()=>!window.demo.view.photo.samples)
  await until(()=>window.demo.view.photo.samples>2)
  await key('k')
  await key('Escape')
  await click('#options')
  await click('#tabPhoto')
  await click('#reset')
  assert.equal((await status()).aperture,11)
  assert.deepEqual(errors,[])
  console.log('Photo controls and export OK')
}catch(err){console.error(String(err.stack||err).slice(0,2000));process.exitCode=1}
finally{await browser.close()}
