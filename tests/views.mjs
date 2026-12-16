import {inspect} from './browser.mjs'
const poses={
 start:null,lab:[-.2,1.47,-.95,.12,-.06],
 hall:[.015,1.425,1.84,.006,-.044],
 specimens:[-.948,1.361,-1.529,1.566,-.579],
 herbarium:[-.764,1.407,-5.171,1.573,-.606],
 greenhouse:[.41,1.43,-.68,.74,-.063],fig:[.1,1.42,-7.7,1.43,-.05],
 hero:[.32,1.43,-7.28,.64,-.063],porthole:[.02,1.5,2.38,1.6,-.03],
 lagoon:[.12,1.41,3.187,3.09,-.09],trunk:[-.927,1.362,-8.92,1.63,-.04],
 canyon:[-.664,1.43,-9.41,-.285,-.062],
 lab2:[-.45,1.39,-5.7,Math.PI,-.04],
 bridge:[.24,1.53,-6.8,.12,-.06],bay:[.87,1.38,-7.44,.95,-.2],
 bunk:[.22,1.43,.68,3.09,-.07],sun:[.36,1.34,-.32,.81,-.079],
 window:[-1.17,1.55,-3.3,1.57,-.03],rear:[.35,1.52,4.45,.07,-.12],
 floor:[.23,1.53,-2,.05,-.8],ceil:[0,1.6,-2,.4,.6],
}
const args=process.argv.slice(2)
const {browser,page,errors}=await inspect({width:+process.env.W||1440,height:+process.env.H||900})
try {
 for(const name of args.length?args:Object.keys(poses)){
  if(name.startsWith('phase'))await page.evaluate(i=>window.demo.view.lighting.set(i,true),Number(name.slice(5)))
  if(name.startsWith('rain'))await page.evaluate(i=>window.demo.view.lighting.setRain(i/100,true),Number(name.slice(4)))
  if(name.startsWith('time'))await page.evaluate(t=>{window.demo.clock.fixed=t;window.demo.view.history=0},Number(name.slice(4)))
  const pose=poses[name]??(name.includes(',')?name.split(',').map(Number):null)
  if(name==='blind')await page.evaluate(()=>window.demo.view.blinds.set(1,true))
  if(name.startsWith('jump'))await page.evaluate(i=>window.demo.controls.goto(i-1),Number(name.slice(4)))
  if(name==='seat')await page.evaluate(()=>{window.demo.move(.08,1.425,-7.82,-.21,-.19); window.demo.controls.interact()})
  if(name==='panel')await page.click('#options')
  if(name==='image')await page.click('#tabCamera')
  if(name==='help')await page.click('#tabHelp')
  if(name==='clean'){await page.keyboard.press('Escape');await page.keyboard.press('h')}
  if(pose)await page.evaluate(p=>window.demo.move(...p),pose)
  await page.waitForTimeout(+process.env.WAIT||540)
  await page.screenshot({path:'.work/screens/'+name+'.jpg',quality:94})
  console.log('rendered',name)
  if(errors.length){process.exitCode=1;break}
 }
}finally{await browser.close()}
