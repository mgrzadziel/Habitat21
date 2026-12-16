import {station} from '../src/scene/station.js'
console.time('build')
const g=station()
console.timeEnd('build')
console.log('Objects',g.count,'draws',g.parts.length,'atlas',g.atlas.n,g.atlas.h,'labels',g.signs.size)
console.log('Vertices',g.parts.reduce((n,p)=>p.n+n,0),'faces',g.parts.reduce((n,p)=>n+p.count/3,0))
for(const b of g.parts)console.log(b.name,b.n,b.count/3)
