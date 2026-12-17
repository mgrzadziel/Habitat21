import {inspect} from './browser.mjs'
const {browser,page,errors}=await inspect({width:1600,height:1000})
try{
  const result=await page.evaluate(async()=>{
    const {view,p}=window.demo
    const stop=()=>new Promise(ok=>requestAnimationFrame(ok))
    async function run(moving){
      const samples=[]
      let t=await stop()
      for(let i=0;i<60;i++){
        if(moving){p.z-=.072;p.yaw=.35*Math.sin(i/23)}
        const now=await stop()
        samples.push(now-t)
        t=now
      }
      const mean=+((samples.slice(5).reduce((a,b)=>a+b)/55)).toFixed(2)
      return {mean,rate:+(1000/mean).toFixed(1),worstFrames:samples.slice(5).sort((a,b)=>b-a).slice(0,5)}
    }
    const stationary=await run(false)
    window.demo.controls.goto(3)
    const lab=await run(false)
    window.demo.controls.goto(-2)
    const walk=await run(true)
    return {stationary,lab,walk,resources:view.renderer.info.memory}
  })
  console.log(result)
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
