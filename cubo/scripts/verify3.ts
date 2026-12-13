import { getGeo, applyAlg, solvedState, colorsOf, invertAlg } from '../src/engine/puzzles'
import { OLL_FULL, PLL_FULL, OLL_2LOOK_CORNERS, OLL_2LOOK_EDGES, PLL_2LOOK, F2L_BASIC, BEGINNER_ALGS, BLD_ALGS } from '../src/data/algs3'
const g=getGeo('nxn',3); const base=applyAlg(g,solvedState(g),'z2'); const c0=colorsOf(g,base)
const top=g.slots.map(s=>s.c[1]>0.9) // top layer stickers
const uface=g.slots.map(s=>s.n[1]>0.9)
let bad=0
function check(name:string, alg:string, kind:'ll'|'pll'|'f2l'){
  const s=colorsOf(g,applyAlg(g,base,alg))
  for(let i=0;i<s.length;i++){
    if(kind!=='f2l' && !top[i] && s[i]!==c0[i]){console.log('BREAKS F2L',name);bad++;return}
    if(kind==='pll' && uface[i] && s[i]!==3){console.log('PLL not oriented',name);bad++;return}
  }
}
OLL_FULL.forEach(a=>check(a.name,a.moves,'ll')); PLL_FULL.forEach(a=>check(a.name,a.moves,'pll'))
OLL_2LOOK_CORNERS.forEach(a=>check(a.name,a.moves,'ll')); OLL_2LOOK_EDGES.forEach(a=>check(a.name,a.moves,'ll')); PLL_2LOOK.forEach(a=>check(a.name,a.moves,'pll'))
// OLL distinct cases
const pats=new Set<string>()
for(const a of OLL_FULL){ const st=colorsOf(g,applyAlg(g,base,invertAlg(a.moves)))
  const pat=(arr:number[])=>g.slots.map((s,i)=>top[i]?(arr[i]===3?'1':'0'):'').join('')
  let best=''
  let cur=applyAlg(g,base,invertAlg(a.moves))
  for(let r=0;r<4;r++){ const p=pat(colorsOf(g,cur)); if(!best||p<best)best=p; cur=applyAlg(g,cur,'U') }
  if(pats.has(best)) {console.log('DUPLICATE OLL case',a.name); bad++}
  pats.add(best); void st
}
console.log('OLL distinct',pats.size)
// F2L: must keep everything except U layer and FR slot pieces
const fr=(i:number)=>{const c=g.slots[i].c; return c[0]>0.9&&c[2]>0.9}
for(const a of F2L_BASIC){ const s=colorsOf(g,applyAlg(g,base,a.moves)); for(let i=0;i<s.length;i++) if(!top[i]&&!fr(i)&&s[i]!==c0[i]){
  // allow front-left slot for F' algs? report
  console.log('F2L alg touches other slot',a.name, g.slots[i].c); bad++; break } }
for(const [k,a] of Object.entries(BEGINNER_ALGS)){ const s=colorsOf(g,applyAlg(g,base,a.moves)); let n=0; for(let i=0;i<s.length;i++) if(!top[i]&&s[i]!==c0[i]) n++; console.log('beginner',k,'non-top changed',n) }
for(const a of BLD_ALGS){ const s=colorsOf(g,applyAlg(g,solvedState(g),a.moves)); let n=0; const c1=colorsOf(g,solvedState(g)); for(let i=0;i<s.length;i++) if(s[i]!==c1[i]) n++; console.log('bld',a.name,n) }
console.log(bad? `FAIL ${bad}`:'ALL OK')
