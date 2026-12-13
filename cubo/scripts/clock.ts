// Clock model in physical (front-view) coords. f = front readings, b = back readings (back cell at same physical spot)
type G = number[][]
const Q: Record<string, [number, number][]> = {
  UL: [[0,0],[0,1],[1,0],[1,1]], UR: [[0,1],[0,2],[1,1],[1,2]], DL: [[1,0],[1,1],[2,0],[2,1]], DR: [[1,1],[1,2],[2,1],[2,2]],
}
const corner = (r:number,c:number)=>r!==1&&c!==1
const m12 = (x:number)=>((x%12)+12)%12
function turnFront(f:G,b:G,up:string[],k:number){ // wheel with pin up, pins in `up` are up (front)
  const cells = new Set<string>(); up.forEach(p=>Q[p].forEach(([r,c])=>cells.add(r+','+c)))
  cells.forEach(s=>{const [r,c]=s.split(',').map(Number); f[r][c]=m12(f[r][c]+k); if(corner(r,c)) b[r][c]=m12(b[r][c]-k)})
}
// operate from the back: mirror columns so back-view procedure can reuse front logic
const mir = (p:string)=>p.replace('L','x').replace('R','L').replace('x','R')
function solveSide(f:G,b:G,turn:(up:string[],k:number)=>void, view:(r:number,c:number)=>number){
  const v=view
  turn(['DL','DR'], m12(v(0,1)-v(1,1)))
  turn(['UR'], m12(v(1,0)-v(0,1)))
  turn(['UL'], m12(v(1,2)-v(0,1)))
  turn(['UL','UR'], m12(v(2,1)-v(0,1)))
  const cs:[string,number,number][]=[['UL',0,0],['UR',0,2],['DL',2,0],['DR',2,2]]
  for (const [p,r,c] of cs){ const others=cs.map(x=>x[0]).filter(x=>x!==p); turn(others, m12(v(r,c)-v(1,1))) }
  turn(['UL','UR','DL','DR'], m12(0-v(1,1)))
}
let ok=0
for (let t=0;t<2000;t++){
  const f:G=[[0,0,0],[0,0,0],[0,0,0]], b:G=[[0,0,0],[0,0,0],[0,0,0]]
  // random scramble: random pin configs and turns from either side
  for(let i=0;i<20;i++){ const pins=['UL','UR','DL','DR'].filter(()=>Math.random()<0.5); if(!pins.length) continue; const k=Math.floor(Math.random()*12)
    if(Math.random()<0.5) turnFront(f,b,pins,k); else { const down=['UL','UR','DL','DR'].filter(p=>!pins.includes(p)); if(!down.length) continue; // back move: back cells in down-quadrants rotate -k(as seen from back +k), front corners -k
      const cells=new Set<string>(); down.forEach(p=>Q[p].forEach(([r,c])=>cells.add(r+','+c))); cells.forEach(s=>{const [r,c]=s.split(',').map(Number); b[r][c]=m12(b[r][c]+k); if(corner(r,c)) f[r][c]=m12(f[r][c]-k)}) } }
  solveSide(f,b,(up,k)=>turnFront(f,b,up,k),(r,c)=>f[r][c])
  // flip: back side; in back-view coords, column c -> 2-c, pin names mirrored; pins up from back = down from front
  const turnBack=(upBackView:string[],k:number)=>{ const phys=upBackView.map(mir); const cells=new Set<string>(); phys.forEach(p=>Q[p].forEach(([r,c])=>cells.add(r+','+c))); cells.forEach(s=>{const [r,c]=s.split(',').map(Number); b[r][c]=m12(b[r][c]+k); if(corner(r,c)) f[r][c]=m12(f[r][c]-k)}) }
  solveSide(f,b,turnBack,(r,c)=>b[r][2-c])
  if ([...f.flat(),...b.flat()].every(x=>x===0)) ok++
}
console.log('solved', ok, '/ 2000')
