const E=require('../src/engine.js')();
let seed=12345;Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const out=[],seen=new Set();
const want={1:45,2:45};const have={1:0,2:0};
function rate(pos,sol,n){
  // dificultad heurística
  const legal=pos.moves().length;let r=n===1?650:1250;
  const san=pos.san(sol);
  if(!san.includes('+'))r+=n===1?0:250; // primera jugada silenciosa
  if(sol.c===''&&n===1)r+=80;
  if(sol.c&&E.VAL[sol.c.toLowerCase()]<E.VAL[sol.p.toLowerCase()])r+=40;
  // sacrificio: la pieza movida puede ser capturada
  pos.make(sol);const hang=pos.moves().some(m=>m.t===sol.t);pos.unmake(sol);
  if(hang)r+=n===1?120:220;
  r+=Math.min(200,legal*4);
  // cuántas soluciones distintas (menos = más difícil)
  let cnt=0;for(const m of pos.moves()){pos.make(m);if(E.mated(pos,n-1))cnt++;pos.unmake(m);}
  if(cnt===1)r+=120; else r-=cnt*30;
  return Math.max(400,Math.round(r/10)*10);
}
let games=0;
while((have[1]<want[1]||have[2]<want[2])&&games<3000){
  games++;const p=new E.Pos();
  for(let ply=0;ply<160;ply++){
    if(p.status())break;
    const fenBefore=p.fen();
    const r=E.search(p,{depth:2,time:200,noise:ply<8?90:45});
    if(!r.move)break;
    p.play(r.move);
    if(ply<14||p.status())continue;
    // ¿el bando que mueve tiene mate?
    const m1=E.mateIn(p,1);
    let n=0,sol=null;
    if(m1){n=1;sol=m1;} else if(have[2]<want[2]){const m2=E.mateIn(p,2);if(m2){n=2;sol=m2;}}
    if(!n||have[n]>=want[n])continue;
    const fen=p.fen(); const k=fen.split(' ').slice(0,2).join(' ');
    if(seen.has(k))continue;
    // material mínimo para que no sea trivial ni absurdo
    const pieces=p.b.filter(Boolean).length; if(pieces<7)continue;
    seen.add(k);have[n]++;
    out.push({id:'p'+out.length,pre:fenBefore,last:E.uci(r.move),n,sol:E.uci(sol),r:rate(p,sol,n)});
    break; // un problema por partida, variedad
  }
}
out.sort((a,b)=>a.r-b.r);out.forEach((x,i)=>x.id='z'+(i+1));
console.error('games',games,have,out.map(x=>x.r).join(','));
require('fs').writeFileSync(__dirname+'/../src/puzzles.json',JSON.stringify(out));
