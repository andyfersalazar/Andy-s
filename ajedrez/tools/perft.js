const E=require('../src/engine.js')();
function perft(p,d){if(!d)return 1;let n=0;for(const m of p.moves()){p.make(m);n+=perft(p,d-1);p.unmake(m);}return n;}
const T=[[E.START,4,197281],['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',3,97862],['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',4,43238],['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',3,9467],['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',3,62379]];
for(const [f,d,x] of T){const p=new E.Pos(f);const t=Date.now();const n=perft(p,d);console.log(n===x?'OK ':'FAIL',n,x,Date.now()-t+'ms', p.fen()===f?'':'FEN MISMATCH '+p.fen());}
const p=new E.Pos();let t=Date.now();let r=E.search(p,{depth:5,time:3000});console.log(E.uci(r.move),r.score,r.depth,r.nodes,Date.now()-t);
const q=new E.Pos('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');console.log('m1',E.uci(E.mateIn(q,1)));
const s=new E.Pos('5r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1');console.log('m2',E.uci(E.mateIn(s,2)), E.mateIn(s,1));
console.log(s.san(s.find('c4g8')));
