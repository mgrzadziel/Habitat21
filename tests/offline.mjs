import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'

// Only the distributable HTML is present in this folder. Production code
// has no test hooks and must start as a plain, offline file: document.
mkdirSync('.work/offline',{recursive:true})
mkdirSync('.work/screens',{recursive:true})
const name=resolve('.work/offline/Leśna baza 21.html')
copyFileSync('index.html',name)
const browser=await launch()
try{
  const context=await browser.newContext({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'})
  const page=await context.newPage()
  await context.route(/^https?:/,request=>request.abort('internetdisconnected'))
  await context.setOffline(true)
  const errors=[],requests=[]
  page.setDefaultTimeout(15500)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,460))})
  page.on('request',req=>{
    if(!['data:','blob:'].includes(new URL(req.url()).protocol))requests.push(req.url().slice(0,260))
  })
  const href=pathToFileURL(name).href
  await page.goto(href)
  await page.waitForSelector('#loading',{state:'hidden'})
  assert.equal(await page.evaluate(()=>typeof window.demo),'undefined')
  // Chromium can report navigator.onLine=true in a file: origin. Check
  // attempted network requests explicitly as well as preventing them.
  assert((await page.title()).includes('Habitat 21'))
  assert.equal(await page.locator('#audio').getAttribute('aria-pressed'),'false')
  assert.deepEqual(requests,[href])
  await page.screenshot({path:'.work/screens/offline.jpg',quality:94})
  const save=async label=>{
    const incoming=page.waitForEvent('download')
    await page.keyboard.press('p')
    const file=await incoming
    assert.match(file.suggestedFilename(),/^Habitat21-.*\.png$/)
    const result=await sharp(await file.path()).resize(126,72).removeAlpha().raw().toBuffer()
    assert(Math.max(...result)-Math.min(...result)>120,label)
    return result
  }
  const first=await save('First picture')
  await page.keyboard.press('g')
  await page.waitForTimeout(425)
  const storm=await save('Heavy rain')
  const delta=storm.reduce((n,x,i)=>n+Math.abs(x-first[i]),0)/first.length
  assert(delta>4)
  await page.click('#options')
  await page.click('[data-phase="0"]')
  await page.waitForFunction(()=>document.querySelector('#phaseName').textContent==='Noc')
  await page.click('#dismiss')
  await page.keyboard.press('2')
  await page.waitForTimeout(420)
  const lab=await save('Laboratory at night')
  assert(storm.reduce((n,x,i)=>n+Math.abs(x-lab[i]),0)/lab.length>15)
  await page.keyboard.press('Escape')
  // Blob worker and secondary shader compilation must work without HTTP.
  await page.click('#camera')
  await page.click('#trace')
  await page.click('[data-count="32"]')
  await page.waitForFunction(()=>document.querySelector('#ptMessage').textContent.includes('/ 32'),null,{timeout:35000})
  await page.click('#trace')
  assert.deepEqual(requests,[href])
  assert.deepEqual(errors,[])
  console.log('Offline launch, graphics, weather, exported PNGs and path tracer OK. Network requests 0.')
}finally{await browser.close()}
