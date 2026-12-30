// Looks and drawings. Everything on screen comes from the equations in this file; there are no images.
const {PI,cos,sin,abs,max,min,exp}=Math;

// bg, surface, ink, muted, accent, text on accent, dark?, thumbnail grounds, light piece, dark piece
export const PAL={
 Chalk:['#ffffff','#f1f1ef','#131313','#5c5c5a','#2340e8','#ffffff',0,['#ff7a59','#ffc83d','#3fb58f','#5b8cff','#e58fd0'],'#fffdf6','#1b1b2a'],
 Graphite:['#17181a','#25272a','#f3f3f1','#a9acb1','#ff7d6b','#1d0a07',1,['#ff7d6b','#8fb8ff','#e5d3a0','#6fc4ab','#b9a2f0'],'#fffaf2','#1a1c22'],
 Lagoon:['#053b40','#0d4e54','#eafaf6','#a6d2ce','#ffb199','#3a1206',1,['#ffb199','#12979a','#f2dca6','#5fd0c0','#e8637a'],'#f4fffb','#04282c'],
 Currant:['#2b1030','#3e1c45','#fdeefb','#d3b0d6','#ff86b6','#3a0720',1,['#ff86b6','#8a5cd6','#ffc1a1','#e0507f','#9fc3ff'],'#fff3fb','#210a26'],
 Butter:['#ffe07a','#ffedb0','#221c05','#625310','#c9261b','#ffffff',0,['#e2412f','#2f6fde','#f59a23','#2d9d78','#f7a8b8'],'#fffaea','#221c05'],
 Sky:['#c4e5ff','#e2f3ff','#0a2239','#3a5974','#bf3a08','#ffffff',0,['#ff7a3d','#2f7fe0','#ffd257','#fa9ab0','#1fa39a'],'#ffffff','#0a2239'],
 Blossom:['#ffd5da','#ffe9ec','#3a0b1c','#783d4e','#b3123f','#ffffff',0,['#e8456b','#ff9d7a','#7d6be0','#f4c04e','#4aa7b5'],'#fff8f5','#3a0b1c'],
 Mono:['#f6f6f6','#e7e7e7','#0a0a0a','#575757','#0a0a0a','#ffffff',0,['#8c8c8c','#c2c2c2','#6f6f6f','#a8a8a8','#d4d4d4'],'#ffffff','#111111']};

// every tile shape is one polar equation r(angle); 120 points each, so any shape morphs into any other
const sup=n=>t=>(abs(cos(t))**n+abs(sin(t))**n)**(-1/n);
export const SHP={
 Sharp:[t=>1/max(abs(cos(t)),abs(sin(t))),0], Soft:[sup(9),12], Squircle:[sup(4),18], Circle:[()=>1,99],
 Hexagon:[t=>{let s=0;for(let i=0;i<6;i++)s+=max(0,cos(t-PI/6-i*PI/3))**22;return .88*s**(-1/22)},8],
 Flower:[t=>.93+.07*cos(8*t),99]};
export const poly=f=>'polygon('+Array.from({length:120},(_,i)=>{const t=i*PI/60,r=f(t);return (50+50*r*cos(t)).toFixed(2)+'% '+(50+50*r*sin(t)).toFixed(2)+'%'}).join()+')';

// a damped spring, nudged so it lands on exactly 1 (a leftover fraction shows up as a snap on the last frame)
const spring=(z,w)=>{const d=w*Math.sqrt(1-z*z),f=t=>1-exp(-z*w*t)*(cos(d*t)+z*w/d*sin(d*t)),miss=1-f(1);return t=>f(t)+miss*t**3};
export const MOT={Spring:[520,spring(.62,11)],Glide:[480,t=>1-(1-t)**4],Snap:[150,t=>1-(1-t)**2],Bouncy:[850,spring(.36,19)],Still:[0,()=>1]};
export const ART=['Flat','Paper','Line','Dots'];
export const SYS='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
export const TYP={Clean:['Figtree','Figtree',700],Round:['Nunito','Nunito',900],Geometric:['Outfit','Outfit',600],Wide:['Unbounded','Figtree',700],Technical:['Martian Mono','Martian Mono',600],'Built-in':['','',700]};

// One drawing per game, on a 100 by 100 field. paint() restyles the same drawing for every thumbnail style.
// p.c circle, p.r rounded square, p.l line through points. Colours: 0 light, 1 dark, 2 ground tint
export const curve=(f,n=80)=>Array.from({length:n+1},(_,i)=>f(i/n));
const DRAW={
 chess(p){p.r(0,72,100,28,0,2);p.r(25,72,25,28,0,1);p.r(75,72,25,28,0,1);
  [[35,1,.86],[62,0,1]].forEach(([x,c,k])=>{const y=84,at=(a,b)=>[x+a*k,y+b*k];
   p.l([...curve(t=>at(-17+t*10,-9-t*27-6*sin(t*PI)),12),...curve(t=>at(7+t*10,-36+t*27-6*sin(t*PI)*-1),12)],0,c);p.r(x-19*k,y-11*k,38*k,10*k,3,c);p.r(x-12*k,y-41*k,24*k,6*k,3,c);p.c(x,y-52*k,12.5*k,c)})},
 chk(p,v){const n=4,s=100/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if((x+y)%2)p.r(x*s,y*s,s,s,0,2);[[1,0,0],[3,0,0],[0,1,0],[2,3,1],[0,3,1],[1+v%2*2,2,1]].forEach(([x,y,c])=>p.c(x*s+s/2,y*s+s/2,9,c))},
 four(p){for(let y=0;y<4;y++)for(let x=0;x<4;x++)p.c(20+x*20,20+y*20,7.6,x+y==3?0:(x*3+y*5)%4==1?1:2)},
 rev(p){for(let i=1;i<4;i++){p.l([[i*25,8],[i*25,92]],1.5,2);p.l([[8,i*25],[92,i*25]],1.5,2)}[[1,1,0],[2,1,1],[1,2,1],[2,2,0],[3,1,0],[3,3,1]].forEach(([x,y,c])=>p.c(x*25,y*25,10.5,c))},
 box(p){p.r(24,24,26,26,0,0);p.r(50,50,26,26,0,1);p.l([[24,24],[50,24],[50,76],[76,76],[76,50],[24,50],[24,24]],4,1);for(let y=0;y<3;y++)for(let x=0;x<3;x++)p.c(24+x*26,24+y*26,5,1)},
 dice(p){p.r(16,16,44,44,9,0);p.r(46,46,40,40,9,1);[[27,27],[49,27],[38,38],[27,49],[49,49]].forEach(a=>p.c(...a,3.8,1));[[57,57],[66,66],[75,75]].forEach(a=>p.c(...a,3.6,0))},
 card(p){p.r(20,24,36,52,6,2);p.r(32,20,36,54,6,1);p.r(44,26,36,54,6,0);p.l(curve(t=>{const a=t*2*PI;return[62+.72*16*sin(a)**3,52-.72*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))]}),0,1)},
 mem(p,v){for(let y=0;y<3;y++)for(let x=0;x<3;x++){const o=(x*2+y+v)%4==0;p.r(17+x*23,17+y*23,20,20,4,o?0:2);if(o)p.c(27+x*23,27+y*23,5.5,1)}},
 pong(p,v){for(let y=10;y<95;y+=16)p.r(48.5,y,3,8,1.5,2);p.r(14,20+v*5,8,32,4,0);p.r(78,50-v*4,8,32,4,1);p.l([[26,38],[50,22],[62,42]],2,2);p.c(62,42,7,0)},
 snake(p){p.l([[20,28],[62,28],[62,50],[34,50],[34,74],[66,74]],13,1);p.c(68,74,8.5,1);p.c(70,72,2.4,0);p.c(83,48,6,0)},
 maze(p){[[14,14,86,14,86,86,14,86,14,32],[32,14,32,50,50,50],[50,32,68,32,68,68],[32,86,32,68,50,68]].forEach(a=>p.l(a.reduce((r,x,i)=>(i%2?r[r.length-1].push(x):r.push([x]),r),[]),5,1));p.c(23,24,5,0);p.c(77,77,5,0)},
 bub(p){[[34,36,20,0],[68,28,11,2],[70,62,19,1],[36,74,12,2],[52,52,5,0]].forEach(a=>p.c(...a));p.c(28,30,4,2);p.c(63,55,3.6,2)},
 blk(p,v){const s=17;[[1,4,1],[2,4,1],[3,4,0],[4,4,0],[0,4,2],[1,3,1],[4,3,0],[0,3,2],[2+v%2,1,0],[1+v%2,1,0],[2+v%2,0,0],[2+v%2,2,0]].forEach(([x,y,c])=>p.r(8+x*s,8+y*s,15,15,2.5,c))},
 word(p){[[14,0,'P'],[38,1,'L'],[62,0,'A']].forEach(([x,c,s])=>{p.r(x,26,22,22,4,c);p.t(x+11,37.8,s,1-c)});[[26,0,'Y'],[50,2,'']].forEach(([x,c,s])=>{p.r(x,52,22,22,4,c);if(s)p.t(x+11,63.8,s,1)})},
 draw(p,v){p.l(curve(t=>[14+t*62,52+(24-v*2)*sin(t*PI*3)*(1-t*.4)]),6,0);p.l([[74,58],[88,30]],9,1);p.c(76,56,3.5,0)},
 rose(p,v){const k=3+v;p.l(curve(t=>{const a=t*2*PI,r=36*cos(k*a);return[50+r*cos(a),50+r*sin(a)]},200),3.2,0);p.c(50,50,6,1)},
 track(p){const o=curve(t=>{const a=t*2*PI;return[50+35*cos(a),50+22*sin(a)+9*sin(2*a)]});p.l(o,17,1);p.l(o,1.6,2);p.r(70,53,14,8,3,0);p.r(20,38,14,8,3,2)},
 wave(p,v){p.c(70,28,11,0);[[52,2],[66,0],[80,1]].forEach(([y,c],i)=>p.l([...curve(t=>[t*100,y+5*sin(t*4*PI+i*1.7+v)]),[100,101],[0,101]],0,c));p.l([[24,46],[52,46],[45,56],[31,56]],0,1);p.l([[38,20],[38,42],[54,42]],0,0)},
 sea(p){for(let y=0;y<4;y++)for(let x=0;x<4;x++)p.c(20+x*20,20+y*20,1.8,2);p.r(11,31,58,18,9,0);p.r(71,51,18,38,9,1);p.c(40,80,11,2);p.c(40,80,4.5,0);p.l([[34,34],[46,46]],4,1);p.l([[46,34],[34,46]],4,1)},
 golf(p){p.l(curve(t=>[t*100,68+9*sin(t*PI*1.6+.5)]).concat([[100,101],[0,101]]),0,1);p.l([[66,70],[66,18]],2.6,0);p.l([[66,18],[88,27],[66,36]],0,0);p.c(26,69,6,0);p.l(curve(t=>[30+t*32,64-t*32*(1-t)*4*.8]),1.4,2)},
 dart(p){[[38,1],[30,0],[21,1],[12,0],[5,1]].forEach(([r,c])=>p.c(50,50,r,c));p.l([[55,45],[82,18]],4,2);p.l([[78,22],[92,20],[80,8]],0,2)},
 hex(p){const h=(x,y,c)=>p.l(curve(t=>{const a=PI/6+t*2*PI;return[x+13.5*cos(a),y+13.5*sin(a)]},6),0,c);[[1,0,2],[2,0,0],[0,1,2],[1,1,0],[2,1,1],[0,2,0],[1,2,1],[2,2,2]].forEach(([x,y,c])=>h(20+x*25+(y%2?0:0)+(y==1?5:-8+8),22+y*25,c))}};
const mixc=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const tiny=document.createElement('canvas').getContext('2d',{willReadFrequently:true});tiny.canvas.width=tiny.canvas.height=25;
function pen(x,cols,line,one,bg){const f=(c)=>{const k=one||cols[c];if(line){x.fillStyle=bg;x.fill();x.lineWidth=2.4;x.strokeStyle=k;x.stroke()}else{x.fillStyle=k;x.fill()}};
 return{c(a,b,r,c){x.beginPath();x.arc(a,b,r,0,7);f(c);if(line&&!c&&r<13)x.fillStyle=cols[0],x.fill()},r(a,b,w,h,q,c){x.beginPath();x.roundRect(a,b,w,h,q);f(c)},
 l(p,w,c){x.beginPath();p.forEach(q=>x.lineTo(...q));if(!w){x.closePath();f(c)}else{x.lineCap=x.lineJoin='round';x.lineWidth=line?max(2.4,min(w,3)):w;x.strokeStyle=one||cols[c];x.stroke()}},
 t(a,b,s,c){x.font='700 15px '+SYS;x.textAlign='center';x.textBaseline='middle';x.fillStyle=line?cols[0]:one||cols[c];x.fillText(s,a,b)}}}
// paints game g on canvas cv, px pixels wide, in palette pal and style art
export function paint(cv,g,px,pal,art){const P=PAL[pal],gr=P[7][g.k],hi=P[8],lo=P[9],cols=[hi,lo,mixc(gr,lo,.24)],x=cv.getContext('2d');
 cv.width=cv.height=px;const s=px/100;x.scale(s,s);
 const line=art=='Line',bg=line?mixc(P[1],P[2],.07):art=='Dots'?lo:gr;x.fillStyle=bg;x.fillRect(0,0,100,100);
 if(line)DRAW[g.m](pen(x,[P[2],P[2],mixc(gr,P[2],P[6]?0:.3)],1,0,bg),g.v);
 else if(art=='Dots'){tiny.setTransform(.25,0,0,.25,0,0);tiny.fillStyle=mixc(gr,lo,.45);tiny.fillRect(0,0,100,100);DRAW[g.m](pen(tiny,[hi,gr,mixc(gr,lo,.2)]),g.v);
  const d=tiny.getImageData(0,0,25,25).data;for(let j=0;j<25;j++)for(let i=0;i<25;i++){const o=(j*25+i)*4,l=(d[o]*.3+d[o+1]*.6+d[o+2]*.1)/255;x.fillStyle=`rgb(${d[o]},${d[o+1]},${d[o+2]})`;x.beginPath();x.arc(i*4+2,j*4+2,.5+1.6*l,0,7);x.fill()}}
 else{if(art=='Paper'){x.fillStyle=mixc(gr,hi,.22);x.beginPath();x.moveTo(0,0);x.lineTo(100,0);x.lineTo(0,100);x.fill();x.save();x.translate(4,5);DRAW[g.m](pen(x,cols,0,mixc(gr,lo,.42)),g.v);x.restore()}DRAW[g.m](pen(x,cols),g.v)}}
