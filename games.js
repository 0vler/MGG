// SAMPLE LIST, to be replaced. Each entry is name:drawing, and drawings live in art.js.
// READY names the games that have a file in games/, by id. Everything else is shown as a sample.
const READY=['chess','checkers','four-in-a-row','dots-and-boxes','sea-battle'];
export const CATS={Board:'Checkers:chk,Four in a Row:four,Reversi:rev,Dots and Boxes:box,Five in a Line:rev,Backgammon:dice',
 Cards:'Crazy Eights:card,Go Fish:wave,Memory Match:mem,High Card:card,Rummy:card,Snap:mem',
 Action:'Paddle Ball:pong,Snake Duel:snake,Tank Maze:maze,Air Hockey:pong,Meteor Dodge:bub,Bubble Pop:bub',
 Puzzle:'Minefield:mem,Block Drop:blk,Sliding Tiles:word,Picture Grid:blk,Maze Race:maze,Number Grid:box',
 Word:'Word Guess:word,Letter Ladder:word,Crossword:blk,Anagrams:word,Word Search:box,Rhyme Time:draw',
 Drawing:'Sketch and Guess:draw,Pixel Art:blk,One Line:draw,Mirror Draw:rose,Finish My Drawing:draw,Spirals:rose',
 Racing:'Slot Cars:track,Boat Race:wave,Kart Loop:track,Downhill:wave,Drag Race:track,Snail Race:snake',
 Sports:'Mini Golf:golf,Darts:dart,Pool:bub,Archery:dart,Table Tennis:pong,Putting Green:golf',
 Party:'Trivia:card,Dice Roll:dice,Quick Draw:dart,Odd One Out:mem,Truth or Bluff:card,Beat the Clock:rose',
 Strategy:'Chess:chess,Hex:hex,Territory:hex,Sea Battle:sea,Tower Siege:blk,Connections:box'};
export const G=[];
Object.entries(CATS).forEach(([cat,s],ci)=>['','Mini ','Blitz ','Giant '].forEach((v,vi)=>s.split(',').forEach((x,i)=>{const [n,m]=x.split(':'),h=(ci*7+i*3+vi*2);
 const name=v+n,id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');G.push({id,ready:READY.includes(id),name,cat,m,k:h%5,v:vi,min:[5,3,2,20][vi]+(i%3)*(vi==3?10:2),calm:(ci*3+i*2)%3})})));
export const find=Object.fromEntries(G.map(g=>[g.id,g]));
export const by=Object.fromEntries(Object.keys(CATS).map(c=>[c,G.filter(g=>g.cat==c)]));
export const time=g=>g.min<5?'Quick':g.min<=15?'Medium':'Long';
export const MOOD=['Calm','Lively','Intense'];
