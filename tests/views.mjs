import {inspect} from './browser.mjs'
const poses={
 start:null,lab:[-.2,1.47,-.95,.12,-.06],
 hall:[.015,1.425,1.84,.006,-.044],
 airlock:[.704,1.43,-4.47,-Math.PI/2,-.048],
 junction:[-.274,1.425,-2.841,-1.03,-.078],
 bio:[3.535,1.425,-4.7,-1.635,-.09],
 culture:[5.605,1.431,-4.283,-1.426,-.039],
 bench:[3.607,1.36,-4.441,-2.927,-.194],
 sample:[4.357,1.341,-3.982,-2.417,-.491],
 pumps:[3.966,1.333,-4.066,-.245,-.12],
 backlab:[6.143,1.41,-4.114,1.655,-.11],
 hatch:[2.899,1.43,-4.47,Math.PI/2,-.03],
 jars:[7.667,1.399,-5.431,.22,-.164],
 chart:[7.721,1.387,-3.527,3.012,-.043],
 rearvat:[8.302,1.348,-4.788,1.802,.039],
 turn:[6.034,1.473,-5.029,-1.082,-.136],
 table:[3.749,1.322,-3.862,-3.14,-.357],
 assay:[4.195,1.284,-3.948,2.827,-.239],
 microscope:[5.498,1.357,-4.046,-3.275,-.182],
 rack:[5.486,1.257,-4.59,-.267,-.302],
 port:[-.232,1.45,-4.51,-Math.PI/2,-.04],
 fielddesk:[.276,1.454,-1.854,-1.653,-.254],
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
  if(name==='observe'||name==='work')await page.evaluate(on=>window.demo.view.lighting.observe(on,true),name==='observe')
  if(name==='dark')await page.evaluate(()=>{window.demo.view.lighting.bulbs=0})
  if(name.startsWith('jump'))await page.evaluate(i=>window.demo.controls.goto(i-1),Number(name.slice(4)))
  if(name==='seat')await page.evaluate(()=>{window.demo.move(.08,1.425,-7.82,-.21,-.19); window.demo.controls.interact()})
  if(name==='panel')await page.click('#options')
  if(name==='map')await page.keyboard.press('n')
  if(name==='discover')await page.click('#discover')
  if(name==='mapLab')await page.click('[data-room="04"]')
  if(name==='mapField')await page.click('[data-room="02"]')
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
