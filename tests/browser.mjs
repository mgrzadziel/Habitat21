import {chromium} from 'playwright'
import {homedir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {existsSync,mkdirSync} from 'node:fs'
const candidate=homedir()+'/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell'
export async function launch(){
  const executablePath=process.env.CHROME||(existsSync(candidate)?candidate:undefined)
  const flags=process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[]
  return chromium.launch({executablePath,args:flags})
}
export async function inspect({width=1440,height=900,dpr=1,mobile=false}={}) {
  const browser=await launch()
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('console',msg=>{
    if(msg.type()==='error'||/WebGL: INVALID|Shader Error|failed to compile/i.test(msg.text()))errors.push(msg.text())
    if(errors.length>6)return
    console.log(msg.type(),msg.text().slice(0,2200))
  })
  page.on('pageerror',msg=>{console.error(msg.message.slice(0,1500));errors.push(msg.message)})
  await page.route(/https?:.*/,route=>route.abort())
  const t=Date.now()
  await page.goto(pathToFileURL(resolve('index.html')).href+'?inspect')
  await page.waitForFunction(()=>!!window.demo||document.querySelector('#loading .bar')?.hidden,null,{timeout:25000})
  if(!(await page.evaluate(()=>!!window.demo))) {
    const message=await page.textContent('#loadText')
    await browser.close()
    throw new Error(message)
  }
  console.log('Initial load',Date.now()-t,'ms')
  mkdirSync('.work/screens',{recursive:true})
  return {browser,page,errors}
}
