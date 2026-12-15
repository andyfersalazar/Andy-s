const fs=require('fs'),path=require('path');const S=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
const strip=s=>s.replace(/\nif \(typeof module !== 'undefined'\)[^\n]*\n?/,'\n');
let h=S('index.html');
const parts={'/*CSS*/':S('style.css'),'/*ENGINE*/':strip(S('engine.js')),'/*DATA*/':strip(S('data.js')),'/*PUZZLES*/':S('puzzles.json').trim(),'/*APP*/':S('app.js')};
for(const k in parts)h=h.split(k).join(parts[k]);
const out=path.join(__dirname,'../../public/ajedrez/index.html');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,h);
console.log('ok',out,(h.length/1024).toFixed(1)+' KB');
