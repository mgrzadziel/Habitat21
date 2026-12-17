// Base colors are sRGB. Shading and all light transport happen in linear space.
export const PAINT=0, METAL=1, DECK=2, RUBBER=3, CLOTH=4, GLASS=5, BULB=6,
  LED=7, CRT=8, LEAF=9, PAPER=10, LEATHER=11, TIMBER=12, TILE=13, SUNSCREEN=14,
  LIQUID=15, SPECIMEN=16, FIBER=17, COUNTER=18
export function mat(hex, rough=.54, metal=.09, surface=PAINT, watts=0) {
  return [(hex>>16)/255, ((hex>>8)&255)/255, (hex&255)/255, rough,metal,surface,watts]
}
export const tint=(a,k)=>a.map((v,i)=>i<3?Math.min(v*k,1):v)
// For optical surfaces the last component is the optical path radius in
// metres. The metal slot gives the scattering density of the enclosed fluid.
export const clearGlass=(r,hex=0xc6f4f2,fog=0)=>mat(hex,.052,fog,GLASS,r)
export const counter=mat(0x9ca49a,.195,.673,COUNTER)
export const BENCH_HEIGHT=.93
export const solution=(hex,glow=1)=>mat(hex,.122,.028,LIQUID,glow)
export const silk=(hex,glow=1)=>mat(hex,.36,.065,FIBER,glow)
export const mint=solution(0x2dffcd,1.66),honey=solution(0xff9a27,2.1),
  cobalt=solution(0x44befe,1.76),iris=solution(0xb388fa,1.43),pollen=solution(0xb8fc5e,1.26),
  coral=solution(0xfc5742,1.48),ice=solution(0x67ede9,1.41)
export const ivory=mat(0xdacfb6), bone=mat(0xc9bea5), white=mat(0xebe4d3),
  sand=mat(0xb7a386), oat=mat(0xa58e74), putty=mat(0xb7afa0), bluegray=mat(0x788681),
  sage=mat(0x868670), mist=mat(0xa1aaa3), ash=mat(0x666762), olive=mat(0x52533e),
  espresso=mat(0x604331), basalt=mat(0x424340), slate=mat(0x3c4748),
  charcoal=mat(0x303433,.43,.28), black=mat(0x181916,.38,.16,RUBBER),
  rubber=mat(0x2a2925,.72,.01,RUBBER), vinyl=mat(0x2c302d,.39,.01,RUBBER),
  red=mat(0xaa3221,.38,.16), vermilion=mat(0xcf4623,.43),
  orange=mat(0xe37432,.38,.09), peach=mat(0xcf764a), rust=mat(0x85341c),
  wine=mat(0x742721,.52), cream=mat(0xf4d9a8,.41), mustard=mat(0xd59933,.43),
  teal=mat(0x267171,.43), pine=mat(0x1e4942), cyan=mat(0x38848e),
  navy=mat(0x253438), corn=mat(0xfac246),
  steel=mat(0x9b9790,.38,.75,METAL), nickel=mat(0xcec9bf,.29,.86,METAL),
  bright=mat(0xf8f2e7,.2,.91,METAL), gunmetal=mat(0x55514b,.38,.68,METAL),
  pewter=mat(0x7d7b6f,.46,.59,METAL), brass=mat(0xbd8b52,.33,.74,METAL),
  copper=mat(0xb76139,.36,.67,METAL), darkBronze=mat(0x694835,.49,.59,METAL),
  deck=mat(0x635f55,.35,.47,DECK), blackDeck=mat(0x444849,.43,.42,DECK),
  leather=mat(0x883b20,.53,.01,LEATHER), saddle=mat(0xa34522,.49,.04,LEATHER),
  darkHide=mat(0x503225,.45,.05,LEATHER), parchment=mat(0xe4ddca,.76,.02,PAPER),
  linen=mat(0xd9cbb3,.89,0,CLOTH), canvas=mat(0xb69b77,.83,.03,CLOTH),
  webbing=mat(0x64523b,.8,.02,CLOTH), orangeBag=mat(0xc7602a,.8,.01,CLOTH),
  redBag=mat(0x982e1c,.76,.01,CLOTH), moss=mat(0x58614a,.86,.01,CLOTH),
  petrol=mat(0x395454,.87,.01,CLOTH), coal=mat(0x333632,.86,.02,CLOTH),
  glass=mat(0x202823,.13,.2,GLASS), glazing=mat(0xc9ded8,.1,.04,GLASS,-1),
  enamel=mat(0xe1dbcd,.26,.06,PAINT), walnut=mat(0x844732,.49,0,TIMBER),
  lamp=mat(0xffdfaf,.42,0,BULB,9), strip=mat(0xfff0d1,.51,0,BULB,5),
  stripCold=mat(0xd6f3ee,.5,0,BULB,5), filament=mat(0xffc475,.4,0,BULB,12),
  ledRed=mat(0xff3211,.3,0,LED,4.6), ledAmber=mat(0xff9a27,.3,0,LED,3.8),
  ledGreen=mat(0x85e08b,.29,0,LED,1.8), ledBlue=mat(0x85edff,.25,0,LED,2),
  ledWhite=mat(0xffebb5,.23,0,LED,2.4), unlit=mat(0x421a12,.27,.12,GLASS),
  phosphor=mat(0xfff9ea,.18,.1,CRT,1.4)
