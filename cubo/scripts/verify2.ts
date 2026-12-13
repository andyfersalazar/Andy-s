import { getGeo, applyAlg, solvedState, colorsOf } from '../src/engine/puzzles'
import { dot, norm } from '../src/engine/math'
import * as A from '../src/data/algsOther'
const rep=(label:string, sim:any, n:number, algs:any[], allowed:(g:any,i:number)=>boolean)=>{
  const g=getGeo(sim,n)
  for(const a of algs){ const base=a.prep?applyAlg(g,solvedState(g),a.prep):solvedState(g); const c0=colorsOf(g,base)
    let s; try{ s=colorsOf(g,applyAlg(g,base,a.moves)) }catch(e:any){ console.log('ERR',label,a.name,e.message); continue }
    const ch=c0.map((c,i)=>c!==s[i]?i:-1).filter(i=>i>=0); const bad=ch.filter(i=>!allowed(g,i))
    console.log(bad.length?'✗':'✓',label,a.name,'changed',ch.length,'outside',bad.length) }
}
const top=(n:number)=>(g:any,i:number)=>g.slots[i].c[1]>n/2-1+0.01
rep('222','nxn',2,A.OLL_222,top(2)); rep('222','nxn',2,A.PBL_222,(g,i)=>g.slots[i].n[1]===0 && true)
rep('222','nxn',2,A.LBL_222.slice(1),top(2))
rep('444','nxn',4,A.P444,top(4)); rep('555','nxn',5,A.P555,top(5)); rep('777','nxn',7,A.P777,top(7)); rep('666','nxn',6,A.P666,top(6))
rep('pyra','pyraminx',0,A.PYRA,(g,i)=>dot(g.slots[i].c,[0,1,0])>1/9)
rep('skewb','skewb',0,A.SKEWB,(g,i)=>g.slots[i].c[1]<0.01)
const mg=getGeo('megaminx',0); const up=mg.slots[0].n; // U face normal
rep('minx','megaminx',0,A.MINX,(g,i)=>dot(g.slots[i].c,[0,1,0])>0.9*0+ (()=>{return 0})() + 0.0 && dot(g.slots[i].c,[0,1,0])> 1.05)
void up; void norm
