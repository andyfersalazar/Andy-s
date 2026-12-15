const E=require('../src/engine.js')();const D=require('../src/data.js');
let bad=0;const err=(l,i,m)=>{bad++;console.log('✗',l.id,'step',i,m)};
function starsMin(fen,stars){ // BFS sobre (posición pieza-única, estrellas recogidas)
  const start=new E.Pos(fen);const S=stars.map(E.sqIdx);
  const q=[[start.fen(),0,0]];const seen=new Set();
  while(q.length){const [f,mask,d]=q.shift();if(mask===(1<<S.length)-1)return d;if(d>8)continue;
    const p=new E.Pos(f);p.turn='w';
    for(const m of p.moves()){p.make(m);p.turn='w';p.ep=-1;let nm=mask;S.forEach((s,i)=>{if(m.t===s)nm|=1<<i});
      const k=p.fen().split(' ')[0]+nm;if(!seen.has(k)){seen.add(k);q.push([p.fen(),nm,d+1]);}
      p.turn='b';p.unmake(m);p.turn='w';}
  }return -1;}
for(const u of D.units)for(const l of u.lessons)l.steps.forEach((s,i)=>{
  try{
  if(s.fen)new E.Pos(s.fen);
  if(s.t==='stars'){const d=starsMin(s.fen,s.stars);if(d<0||d>s.par)err(l,i,'stars min '+d+' par '+s.par);else if(d<s.par)console.log('  note',l.id,i,'min',d,'par',s.par);}
  if(s.t==='move'){const p=new E.Pos(s.fen);for(const u of s.ok)if(!p.find(u))err(l,i,'illegal '+u); if(p.inCheck()&&0){} }
  if(s.t==='mate'){const p=new E.Pos(s.fen);const m=E.mateIn(p,s.n);if(!m)err(l,i,'no mate');else{console.log('  ',l.id,i,'mate',E.uci(m), s.n>1&&E.mateIn(p,s.n-1)?'(¡también más corto!)':'');}}
  if(s.t==='check'){const p=new E.Pos(s.fen);if(!p.moves().some(m=>{p.make(m);const c=p.inCheck();p.unmake(m);return c}))err(l,i,'no check');}
  if(s.t==='line'){const p=new E.Pos(s.fen);for(const u of s.line){const m=p.find(u);if(!m){err(l,i,'illegal line '+u);break}p.play(m);}
     if(s.alt)for(const k in s.alt){const p2=new E.Pos(s.fen);for(const a of s.alt[k])if(!p2.find(a))err(l,i,'alt illegal '+a)}}
  if(s.t==='win'){const p=new E.Pos(s.fen);if(p.status())err(l,i,'over')}
  if(s.t==='quiz'&&!(s.a<s.o.length))err(l,i,'quiz');
  }catch(e){err(l,i,e.message)}
});
const P=require('../src/puzzles.json');for(const z of P){const p=new E.Pos(z.pre);const m=p.find(z.last);if(!m){bad++;console.log('puz bad last',z.id);continue}p.play(m);const s=p.find(z.sol);p.make(s);if(!E.mated(p,z.n-1)){bad++;console.log('puz bad',z.id)}}
console.log(bad?bad+' errores':'Todo válido ✓', P.length,'problemas');
