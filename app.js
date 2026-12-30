import {PAL,SHP,MOT,ART,TYP,SYS,poly,curve,paint} from './art.js';
import {G,by,find,time,MOOD} from './games.js';
import {room} from './room.js';
import {play} from './play.js';

const $=i=>document.getElementById(i),{abs,max,min}=Math;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- style options (personal to each player) ---------- */
const LAY={Folders:'M0 2h20v14H0zM24 2h20v14H24zM0 20h20v14H0zM24 20h20v14H24z',
 Shelves:'M0 3h12v12H0zM16 3h12v12H16zM32 3h12v12H32zM0 21h12v12H0zM16 21h12v12H16zM32 21h12v12H32z',
 'Filter grid':'M0 0h12v5H0zM15 0h12v5H15zM0 9h9v9H0zM12 9h9v9h-9zM24 9h9v9h-9zM36 9h8v9h-8zM0 22h9v9H0zM12 22h9v9h-9zM24 22h9v9h-9zM36 22h8v9h-8z',
 'A to Z':'M0 2h7v7H0zM11 4h24v3H11zM0 14h7v7H0zM11 16h20v3H11zM0 26h7v7H0zM11 28h24v3H11zM41 2h3v31h-3z'};
const KEYS=['pal','shp','art','typ','lay','mot'];
const SETS={Original:['Graphite','Soft','Line','Technical','Folders','Glide'],Quiet:['Chalk','Squircle','Flat','Clean','Shelves','Glide'],Toybox:['Butter','Flower','Paper','Round','Filter grid','Bouncy'],
 Printout:['Mono','Sharp','Line','Technical','A to Z','Snap'],Seaside:['Lagoon','Circle','Dots','Wide','Shelves','Spring'],Sunday:['Sky','Hexagon','Flat','Round','Folders','Glide']};
const NAMES={set:'Looks',lay:'Organize',pal:'Color',shp:'Shape',art:'Thumbnails',typ:'Lettering',mot:'Motion'};
const LIST={set:Object.keys(SETS),pal:Object.keys(PAL),shp:Object.keys(SHP),art:ART,typ:Object.keys(TYP),lay:Object.keys(LAY),mot:Object.keys(MOT)};
const look=n=>Object.fromEntries(KEYS.map((k,i)=>[k,SETS[n][i]]));

const S=look('Original'), Q={cat:'All',time:'',mood:'',fold:null,seed:0,q:'',pl:'2',pick:false,n:60};
let tab='set',ease='ease';
const pickGood=o=>o&&KEYS.forEach(k=>{if(LIST[k].includes(o[k]))S[k]=o[k]});
pickGood(store.get('hub-look'));
const calm=matchMedia('(prefers-reduced-motion:reduce)'),dur=()=>calm.matches?0:MOT[S.mot][0];

function theme(){const p=PAL[S.pal],s=document.documentElement.style,[a,b,w]=TYP[S.typ],[d,f]=MOT[S.mot];
 ['bg','sf','ink','mu','ac','on'].forEach((n,i)=>s.setProperty('--'+n,p[i]));document.body.style.colorScheme=p[6]?'dark':'light';
 s.setProperty('--cp',poly(SHP[S.shp][0]));s.setProperty('--r',SHP[S.shp][1]+'px');
 s.setProperty('--ft',(a?`"${a}",`:'')+SYS);s.setProperty('--fb',(b?`"${b}",`:'')+SYS);s.setProperty('--fw',w);
 ease='linear('+Array.from({length:101},(_,i)=>i==100?1:+f(i/100).toFixed(4)).join()+')';
 if(!CSS.supports('transition-timing-function',ease))ease='cubic-bezier(.2,1.2,.4,1)';
 s.setProperty('--d',d+'ms');s.setProperty('--e',ease)}

/* ---------- room ---------- */
const COL=['#ff7d6b','#ffb23e','#f4e04d','#8bd450','#3ec9a7','#56b8ff','#7f8cff','#c48bff','#ff8fc7','#e8e4da'];
const me=Object.assign({name:'',col:COL[Math.random()*COL.length|0]},store.get('hub-me'));
if(!COL.includes(me.col))me.col=COL[0];
// room.js owns the connection. This file only shows it. The preview page can't connect, so it offers a pretend friend.
const preview=!!window.claude||/claude/.test(location.hostname);let fake=null,shown='';
const others=()=>fake?[fake]:room.others;
const face=p=>`<span class="face" style="background:${p.col};color:#14151a" aria-hidden="true">${esc([...(p.name||'?')][0].toUpperCase())}</span>`;
const LABEL={starting:'Connecting',joining:'Joining',lost:'Retrying',offline:'Offline'};
function drawRoom(){const o=others(),code=room.code||'····';
 $('mine').textContent=$('huge').textContent=code;$('rl').textContent=LABEL[room.status]||'Room code';
 const h=`<li><button data-me aria-label="You, ${esc(me.name||'no name yet')}. Change name and color">${face(me)}<span>${esc(me.name||'Name')}</span></button></li>`+
  (o.length?o.map(p=>`<li><button data-room class="${p.away?'away':''}" aria-label="${esc(p.name)} ${p.away?'is disconnected':'is in the room'}">${face(p)}<span>${esc(p.name)}</span></button></li>`).join(''):`<li><button data-room class="open"><span class="face" aria-hidden="true">+</span><span>Invite</span></button></li>`);
 if(h!=shown)$('who').innerHTML=shown=h;
 $('say').textContent=room.note||'';$('leave').hidden=!room.others.length;$('inv').disabled=!room.code;
 $('note').hidden=!preview;$('fake').textContent=fake?'Remove the sample friend':'Show a sample friend';goLabel()}
function drawMe(){$('face').innerHTML=face(me);const used=others().map(p=>p.col);
 $('cols').innerHTML=COL.map((c,i)=>`<button type="button" data-c="${c}" style="background:${c};color:#14151a" aria-label="Color ${i+1}" aria-pressed="${c==me.col}" ${used.includes(c)?'disabled':''}>${c==me.col?'✓':''}</button>`).join('')}
const saveMe=()=>{store.set('hub-me',me);room.setMe(me);drawRoom()};
$('who').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('me' in b.dataset){$('name').value=me.name;drawMe();show($('me'))}else openRoom()};
$('name').oninput=e=>{me.name=e.target.value.trim();$('face').innerHTML=face(me);saveMe()};
$('cols').onclick=e=>{const c=e.target.dataset.c;if(c){me.col=c;saveMe();drawMe();$('cols').querySelector(`[data-c="${c}"]`).focus()}};
$('mf').onsubmit=e=>{e.preventDefault();hide($('me'))};
const openRoom=()=>{$('jm').textContent='';$('inv').textContent='Copy invite link';show($('rd'))};
$('rb').onclick=openRoom;
$('inv').onclick=async()=>{const u=location.href.split('#')[0]+'#'+room.code;try{await navigator.clipboard.writeText(u);$('inv').textContent='Link copied'}catch{$('inv').textContent='Copying is blocked here. Share the code instead'}};
$('jf').onsubmit=async e=>{e.preventDefault();const b=$('jf').querySelector('button');b.disabled=true;$('jm').textContent='Joining…';
 const r=await room.join($('code').value);b.disabled=false;$('jm').textContent=r.ok?'':r.why;if(r.ok){$('code').value='';hide($('rd'))}};
$('code').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'');
$('fake').onclick=()=>{fake=fake?null:{name:'Sam',col:COL.find(c=>c!=me.col&&c!=COL[0])};drawRoom()};
$('leave').onclick=()=>{room.leave();hide($('rd'))};

/* ---------- thumbnails: draw only what is on screen, free it when it leaves ---------- */
const draw=c=>{paint(c,find[c.dataset.g],size(c),S.pal,S.art);c.dataset.on=1};
const io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target;
 if(e.isIntersecting){if(!c.dataset.on)draw(c)}else if(c.dataset.on){c.width=c.height=0;delete c.dataset.on}}),{rootMargin:'300px'});
// long grids grow as you scroll, so a huge list costs the same as a short one
const PAGE=60;let rest=[];
const more=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting)||!rest.length)return;const g=box.querySelector('.grid'),at=g.children.length;Q.n+=PAGE;
 g.insertAdjacentHTML('beforeend',rest.splice(0,PAGE).map(card).join(''));for(const c of [...g.children].slice(at))io.observe(c.querySelector('canvas'));const m=box.querySelector('.more');more.unobserve(m);if(rest.length)more.observe(m)},{rootMargin:'900px'});
const watch=b=>{b.querySelectorAll('canvas').forEach(c=>io.observe(c));const m=b.querySelector('.more');if(m)more.observe(m)};

/* ---------- ways to browse ---------- */
const th=g=>`<span class="th"><canvas data-g="${g.id}" width="0" height="0"></canvas></span>`;
const card=g=>`<button class="card" data-id="${g.id}">${th(g)}<b>${esc(g.name)}</b><small>${g.ready?g.min+' min':'Sample'}</small></button>`;
const strip=()=>`<div class="hd"><h2>Ready to play</h2></div><div class="row ready">${G.filter(g=>g.ready).map(card).join('')}</div>`;
const grid=l=>{rest=l.slice(Q.n);return `<div class="grid">${l.slice(0,Q.n).map(card).join('')}</div><i class="more"></i>`};
const chips=(k,a)=>a.map(x=>`<button data-k="${k}" data-v="${x}" aria-pressed="${Q[k]==x}">${x}</button>`).join('');
const TIMES=['Quick','Medium','Long'];
const VIEW={
 Folders:()=>Q.fold?`<div class="hd"><h2>${Q.fold}</h2><button class="soft" data-fold="">All folders</button></div>${grid(by[Q.fold])}`
  :`<div class="fold">${Object.keys(by).map(c=>`<button data-fold="${c}"><span class="four">${by[c].slice(0,4).map(th).join('')}</span><b>${c}</b><small>${by[c].length} games</small></button>`).join('')}</div>`,
 Shelves:()=>Object.keys(by).map(c=>`<section class="shelf"><header><h2>${c}</h2><button data-all="${c}">See all ${by[c].length}</button><button data-mv="-1" aria-label="Scroll ${c} back">←</button><button data-mv="1" aria-label="Scroll ${c} forward">→</button></header><div class="row">${by[c].map(card).join('')}</div></section>`).join(''),
 'Filter grid':()=>`<div class="chips">${chips('cat',['All',...Object.keys(by)])}</div><div class="chips">${chips('time',TIMES)}</div>${grid(G.filter(g=>(Q.cat=='All'||g.cat==Q.cat)&&(!Q.time||time(g)==Q.time)))}`,
 'A to Z'(){const m={};[...G].sort((a,b)=>a.name.localeCompare(b.name)).forEach(g=>(m[g.name[0]]??=[]).push(g));return `<div id="az"><div>${Object.entries(m).map(([l,a])=>`<section class="let" data-sec="${l}"><h2>${l}</h2>${a.map(card).join('')}</section>`).join('')}</div><nav id="rail" aria-label="Jump to letter">${Object.keys(m).map(l=>`<button data-l="${l}">${l}</button>`).join('')}</nav></div>`}};
function picks(){const l=G.filter(g=>(!Q.time||time(g)==Q.time)&&(!Q.mood||MOOD[g.calm]==Q.mood)),n=l.length,a=[...new Set([0,1,2].map(i=>(Q.seed*3+i*(n/3|0)+i)%n))].map(i=>l[i]);
 return `<div class="hd"><h2>Pick for us</h2><button class="soft" data-out>All games</button></div><div class="ask"><div><p>How long have you got?</p><div class="chips">${chips('time',TIMES)}</div></div><div><p>What mood are you in?</p><div class="chips">${chips('mood',MOOD)}</div></div></div>${n?`<div class="three">${a.map(card).join('')}</div><button class="soft" data-seed>Three more from ${n} matches</button>`:'<p>No games match both. Try another time or mood.</p>'}`}
function body(){const q=Q.q.trim().toLowerCase();
 if(Q.pl!='2')return `<div class="later"><h2>${Q.pl=='4'?'Games for up to 4':'Games for 5 or more'}</h2><p class="mu">This list comes later. Two-player games are first.</p></div>`;
 if(q){const l=G.filter(g=>(g.name+' '+g.cat).toLowerCase().includes(q));return l.length?grid(l):`<h2>No games match "${esc(Q.q.trim())}"</h2>`}
 return Q.pick?picks():(Q.fold?'':strip())+VIEW[S.lay]()}

const seen=r=>r.bottom>-60&&r.top<innerHeight+60&&r.right>0&&r.left<innerWidth;
const size=c=>min(320,Math.ceil((c.clientWidth||48)*min(devicePixelRatio||1,2)));
/* How screens change without snapping:
   1. remember where every visible thumbnail is, 2. swap the content, 3. paint new thumbnails before the first frame,
   4. thumbnails on both screens glide from old place to new, the rest fade in, 5. the old screen fades out on top.
   Movement uses `transform`; hover and press use `translate` and `scale`, so the two never fight at the end. */
let box=null;
const places=()=>{const m=new Map();if(box)for(const t of box.querySelectorAll('.th')){const r=t.getBoundingClientRect();if(r.top>innerHeight+60)break;if(seen(r))m.set(t.firstChild.dataset.g,[r,t])}return m};
function glide(was,fresh){const d=dur();let n=0;
 const list=[];for(const c of box.querySelectorAll('.card,.fold>button')){const r=c.getBoundingClientRect();if(r.top>innerHeight+60)break;if(seen(r))list.push(c)}
 const all=list.map(c=>[c,[...c.querySelectorAll('.th')].map(t=>[t,t.getBoundingClientRect()])]);
 for(const [c,ts] of all){let shared=0;
  for(const [t,r] of ts){const w=!c.closest('.row')&&was.get(t.firstChild.dataset.g)?.[0];if(!w)continue;shared=1;
   const k=w.width/r.width,x=w.x-r.x,y=w.y-r.y;if(abs(x)+abs(y)<1&&abs(k-1)<.01)continue;
   const whole=ts.length==1&&abs(k-1)<.02;
   (whole?c:t).animate([{transformOrigin:'0 0',transform:`translate(${x}px,${y}px) scale(${whole?1:k})`},{transformOrigin:'0 0',transform:'none'}],{duration:d,easing:ease});
   if(!whole&&fresh)for(const e of c.children)if(!e.contains(t))e.animate([{opacity:0},{opacity:1}],{duration:d*.6,easing:'ease-out'})}
  if(!shared&&fresh){const o={duration:d,delay:min(n++*(d>200?10:3),160),fill:'backwards'};
   c.animate([{transform:'translateY(14px)'},{transform:'none'}],{...o,easing:ease});c.animate([{opacity:0},{opacity:1}],{...o,duration:d*.6,easing:'ease-out'})}}}
// top: return to the start of the list. fade: same screen in a new style, so just crossfade.
function render({top,fade}={}){const V=$('view'),d=dur(),old=box,was=d&&!fade?places():new Map(),r0=old?.getBoundingClientRect(),rows=fade&&old?[...old.querySelectorAll('.row')].map(r=>r.scrollLeft):[];
 document.querySelectorAll('.ghost').forEach(g=>g.remove());io.disconnect();more.disconnect();
 document.querySelectorAll('[data-p]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p==Q.pl));
 box=document.createElement('div');box.innerHTML=body();V.replaceChildren(box);if(top)top0();
 rows.forEach((x,i)=>{const r=box.querySelectorAll('.row')[i];if(x&&r)r.scrollLeft=x});
 for(const t of box.querySelectorAll('.th')){const r=t.getBoundingClientRect();if(r.top>innerHeight+60)break;if(seen(r))draw(t.firstChild)}
 watch(box);if(!d)return;
 if(old){const now=V.getBoundingClientRect();old.className='ghost';old.inert=true;old.style.top=r0.top-now.top+'px';old.style.height=max(0,min(r0.height,innerHeight-r0.top+80))+'px';
  if(!fade)for(const t of box.querySelectorAll('.th')){const w=was.get(t.firstChild.dataset.g);if(w&&!t.closest('.row'))w[1].style.visibility='hidden'}
  V.append(old);rows.forEach((x,i)=>old.querySelectorAll('.row')[i].scrollLeft=x);
  old.animate([{opacity:1},{opacity:0}],{duration:fade?350:min(180,d),easing:'ease-out',fill:'forwards'}).onfinish=()=>old.remove()}
 if(!fade)glide(was,true)}
const top0=()=>{const y=$('bar').getBoundingClientRect().top+scrollY-84;if(scrollY>y)scrollTo(0,y)};

/* ---------- style panel, built the first time it opens ---------- */
function icon(k,o){
 if(k=='pal'){const p=PAL[o];return `<i class="sw">${[p[0],p[4],...p[7].slice(0,3)].map(c=>`<span style="background:${c}"></span>`).join('')}</i>`}
 if(k=='set'){const p=PAL[SETS[o][0]];return `<i style="width:44px;height:40px;background:${p[0]};border-radius:8px;box-shadow:0 0 0 1px #8885"><span style="width:26px;height:26px;background:${p[4]};clip-path:${poly(SHP[SETS[o][1]][0])}"></span></i>`}
 if(k=='shp')return `<i><span style="width:36px;height:36px;background:var(--ink);clip-path:${poly(SHP[o][0])}"></span></i>`;
 if(k=='art')return `<i><canvas data-art="${o}"></canvas></i>`;
 if(k=='typ'){const t=TYP[o];return `<i class="big" style="font-family:${t[0]?`'${t[0]}',`:''}system-ui,sans-serif;font-weight:${t[2]}">Ag</i>`}
 if(k=='lay')return `<i><svg viewBox="0 0 44 36"><path fill="currentColor" d="${LAY[o]}"/></svg></i>`;
 const f=MOT[o][1];return `<i><svg viewBox="0 0 44 36"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M${curve(t=>[2+t*40,32-(o=='Still'?1:f(t))*22],40).map(a=>a.map(n=>n.toFixed(1))).join('L')}"/></svg></i>`}
function build(){if($('tabs').firstChild)return;
 $('tabs').innerHTML=Object.keys(NAMES).map(k=>`<button data-t="${k}">${NAMES[k]}</button>`).join('');
 $('opts').innerHTML=Object.keys(NAMES).map(k=>`<section id="o-${k}"><h2>${k=='set'?'Full looks':NAMES[k]}</h2><div class="os">${LIST[k].map(o=>`<button data-o="${k}" data-v="${o}">${icon(k,o)}${o}</button>`).join('')}</div></section>`).join('')+(calm.matches?'<p>Your device asks for reduced motion, so animations are off.</p>':'')}
function marks(){if($('dock').hidden)return;
 document.querySelectorAll('[data-o]').forEach(b=>{const k=b.dataset.o,v=b.dataset.v;b.setAttribute('aria-pressed',k=='set'?KEYS.every((q,i)=>SETS[v][i]==S[q]):S[k]==v)});
 document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==tab));
 Object.keys(NAMES).forEach(k=>$('o-'+k).classList.toggle('on',k==tab));
 document.querySelectorAll('[data-art]').forEach(c=>paint(c,{m:'dice',k:0,v:0},80,S.pal,c.dataset.art))}
function set(o){const was={...S};Object.assign(S,o);store.set('hub-look',S);theme();marks();const ch=k=>S[k]!=was[k];
 if(ch('lay')){Object.assign(Q,{fold:null,pl:'2',pick:false,q:'',n:PAGE});$('q').value='';render({top:1})}
 else if(ch('pal')||ch('art')||ch('typ'))render({fade:1});
 else if(ch('mot')||(o.mot&&!o.pal))glide(new Map(),true)}
function panel(on){const D=$('dock'),phone=innerWidth<=900,d=dur(),put=()=>{D.hidden=!on;document.body.classList.toggle('styling',on)};
 $('style').setAttribute('aria-expanded',on);const off=phone?'translateY(100%)':'translateX(100%)';
 if(!on)$('style').focus({preventScroll:true});
 if(!on&&phone&&d){const a=D.animate([{transform:'none'},{transform:off}],{duration:min(d,260),easing:'ease-in',fill:'forwards'});a.onfinish=()=>{put();a.cancel()};return}
 const was=d?places():0;put();if(on){build();marks()}if(!d)return;if(!phone)glide(was,false);if(on)D.animate([{transform:off},{transform:'none'}],{duration:min(d,420),easing:'cubic-bezier(.2,.8,.2,1)'})}
$('style').onclick=()=>panel($('dock').hidden);
$('dock').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {o,v,t}=b.dataset;
 if(t){tab=t;marks()}else if(o=='set')set(look(v));else if(o)set({[o]:v});
 else if(b.id=='mix')set(Object.fromEntries(KEYS.map(k=>[k,LIST[k][Math.random()*LIST[k].length|0]])));
 else if(b.id=='reset')set(look('Original'));else panel(false)};

/* ---------- main screen ---------- */
$('view').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
 if(D.id)open(find[D.id],b);
 else if(D.k){Q[D.k]=Q[D.k]==D.v&&D.k!='cat'?'':D.v;Q.seed=0;Q.n=PAGE;render();$('view').querySelector(`[data-k="${D.k}"][data-v="${D.v}"]`)?.focus({preventScroll:true})}
 else if(D.all){Q.cat=D.all;Q.time='';set({lay:'Filter grid'})}
 else if(D.mv)b.closest('.shelf').querySelector('.row').scrollBy({left:D.mv*innerWidth*.5,behavior:dur()?'smooth':'auto'});
 else if('fold' in D){Q.fold=D.fold||null;Q.n=PAGE;render({top:1});box.querySelector(D.fold?'[data-fold=""]':'.fold>button')?.focus({preventScroll:true})}
 else if('seed' in D){Q.seed++;render()}
 else if('out' in D){Q.pick=false;Q.time=Q.mood='';Q.n=PAGE;render()}
 else if(D.l)jump(D.l)};
const jump=l=>box.querySelector(`[data-sec="${l}"]`)?.scrollIntoView();
$('view').addEventListener('pointermove',e=>{if(!e.buttons||!e.target.closest('#rail'))return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-l]');if(b)jump(b.dataset.l)});
$('pl').onclick=e=>{const p=e.target.dataset.p;if(p){Q.pl=p;Q.pick=false;Q.n=PAGE;render()}};
$('q').oninput=e=>{Q.pl='2';Q.q=e.target.value;Q.n=PAGE;render()};
$('pick').onclick=()=>{Object.assign(Q,{pick:true,pl:'2',q:'',seed:Math.random()*G.length|0,time:'',mood:''});$('q').value='';render({top:1})};

let game=null;
function goLabel(){if(!game)return;const b=$('go');b.disabled=!game.ready;b.textContent=!game.ready?'Sample, not playable yet':others().length?'Play together':'Invite a friend to play'}
// Dialogs: the background fades, the words rise a little, and a game's thumbnail flies out of the list and back into it.
let from=null;
const parts=d=>[...d.querySelector('.in').children].filter(e=>!e.classList.contains('th'));
function fly(d,back){const T=dur(),out=min(T,260),o={duration:back?out:T,easing:back?'ease-in-out':ease,fill:'both'},t=d.querySelector('.th'),A=[];
 const run=(e,a,b,x)=>A.push(e.animate(back?[b,a]:[a,b],{...o,...x}));
 run(d.querySelector('.scrim'),{opacity:0},{opacity:.97},{duration:back?out:min(T,300),easing:'ease-out'});
 parts(d).forEach(e=>{run(e,{opacity:0},{opacity:1},{duration:back?out*.6:T*.6,easing:'ease-out'});if(!back)run(e,{transform:'translateY(12px)'},{transform:'none'})});
 if(t){const s=from?.isConnected&&from.querySelector('.th'),r=s&&s.getBoundingClientRect(),q=t.getBoundingClientRect();
  if(r&&seen(r)){s.style.visibility='hidden';run(t,{transform:`translate(${r.x+r.width/2-q.x-q.width/2}px,${r.y+r.height/2-q.y-q.height/2}px) scale(${r.width/q.width})`},{transform:'none'})}
  else run(t,{opacity:0},{opacity:1},{easing:'ease-out'})}
 return Promise.all(A.map(a=>a.finished)).then(()=>A,()=>A)}
function show(d){d.showModal();if(dur())fly(d).then(A=>A.forEach(a=>a.cancel()))}
async function hide(d){if(!d.open||d.dataset.going)return;d.dataset.going=1;const A=dur()?await fly(d,true):[];
 if(d==$('dlg')&&from)from.querySelector('.th').style.visibility='';d.close();A.forEach(a=>a.cancel());delete d.dataset.going}
function open(g,el){from=el||null;$('gn').textContent=g.name;$('gi').textContent=`${g.cat}, 2 players, about ${g.min} minutes`;game=g;goLabel();paint($('bigc'),g,520,S.pal,S.art);show($('dlg'))}
$('go').onclick=async()=>{if(fake){$('go').textContent='Playing works on the real site';return}
 const g=game;await hide($('dlg'));if(!room.others.length)openRoom();else if(!await play.start(g.id))openRoom()};
['dlg','rd','me'].map($).forEach(d=>{d.oncancel=e=>{e.preventDefault();hide(d)};d.addEventListener('click',e=>{if(e.target.className=='scrim'||'close' in e.target.dataset)hide(d)})});

const start=d=>{if(d?.S){pickGood(d.S);Object.assign(Q,d.Q);$('q').value=Q.q}theme();play.me=()=>me;room.addEventListener('change',drawRoom);room.addEventListener('together',()=>hide($('rd')));room.start(me);drawRoom();
 // wait briefly for the lettering, so words don't shift after they appear
 const t=TYP[S.typ];Promise.race([Promise.all([t[0],t[1]].filter(Boolean).map(f=>document.fonts.load(`${t[2]} 16px "${f}"`))),new Promise(r=>setTimeout(r,400))]).catch(()=>{}).then(()=>render())};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({S,Q}));
hot?.ready?hot.ready(start):start(hot?.data);
