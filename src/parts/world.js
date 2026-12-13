// ---------- map ----------
// v0.5: 1600×1200 world. The old 160×120 map is the "core" with its top-left corner at (CX0,CY0); the rest is generated wilderness.
const W=1600,H=1200,CX0=720,CY0=540;
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647; // world gen only: must stay deterministic, never call at runtime
const map=[],gnd=[];for(let y=0;y<H;y++){map.push(new Uint8Array(W));gnd.push(new Uint8Array(W))}
const set=(x,y,v)=>{if(x>=0&&y>=0&&x<W&&y<H)map[y][x]=v};
const get=(x,y)=>(x<0||y<0||x>=W||y>=H)?1:map[y][x];
// tiles: 0 ground 1 tree 2 rock 3 water 4 path 5 bridge 6 plot 7 npc house 8 stump 9 rubble 10 flowers 11 oak 12 iron 13 board 15 well 18 ruin wall 19 grave 20 dead tree 21 tent 22 lava
// gnd: 0 grass 1 stone 2 ash 3 dark swamp grass 4 snow 5 sand
// v0.6: 23 lamp post 24 lore sign 25 lore grave 26 daily board (all drawn by the engine on plain ground)
// v0.7: 27 waystone (drawn by the engine)
// v0.9: 28 cliff face; 30-39 lair decorations (see the end of the file), drawn by sprites.js
const SOLID=new Set([1,2,3,7,11,12,13,15,18,19,20,21,22,23,24,25,26,27,28,30,33,36,37,38]);
// ---------- regions ----------
// region ids index RK; 'goblin', 'village' and 'dragon' exist only in the core, ids >=12 are open water
const RK=['village','meadow','goblin','forest','dark','swamp','ruins','mount','ash','dragon','snow','desert','lake','sea'];
const REG={village:'The Village',meadow:'The Meadows',goblin:'Goblin Woods',forest:'The Wildwood',dark:'The Darkwood',swamp:'The Swamp',ruins:'The Ruins',mount:'Troll Mountains',ash:'The Ashlands',dragon:'Dragon Peak',snow:'The Frostlands',desert:'The Desert',lake:'The Lake',sea:'The Sea'};
const inCore=(x,y)=>x>=CX0&&x<CX0+160&&y>=CY0&&y<CY0+120;
const coreReg=(tx,ty)=>{ // the v0.4 region logic, in core-local tiles
 if(tx>=50&&tx<=87&&ty>=50&&ty<=80)return 0;
 if(tx>=112&&ty<42)return 9;
 if(tx<112&&ty<46+Math.sin(tx/9)*4)return 7;
 if(tx>=91&&ty>=92)return 5;
 if(tx>=91)return 2;
 if(tx<46&&ty>=68)return 6;
 if(tx<46)return 4;
 return 1};
const whash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,362437)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=whash(xi,yi,s),b=whash(xi+1,yi,s),c=whash(xi,yi+1,s),d=whash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y,s)=>(vn(x,y,s)*4+vn(x*2,y*2,s+1)*2+vn(x*4,y*4,s+2))/7; // 3 octaves, 0..1, mean .5
const BIO=new Uint8Array(400*300); // biome id per 4×4 tiles
{const SEAM=[1,1,3,3,4,5,6,7,8,8]; // core region -> the biome that continues outside the core
 for(let cy=0;cy<300;cy++)for(let cx=0;cx<400;cx++){const x=cx*4+2,y=cy*4+2,lx=x-CX0,ly=y-CY0;let b;
  if(Math.hypot(Math.max(-lx,0,lx-159),Math.max(-ly,0,ly-119))<30+30*fbm(cx/9,cy/9,40))b=SEAM[coreReg(Math.max(0,Math.min(159,lx)),Math.max(0,Math.min(119,ly)))];
  else{const e=fbm(cx/40,cy/40,10),m=fbm(cx/50,cy/50,20),t=cy/300+(fbm(cx/30,cy/30,30)-.5)*.3; // temperature: north cold, south hot
   const edge=((x/800-1)**4+(y/600-1)**4)**.25; // rounded-rectangle falloff: 0 centre, 1 at the map edge
   if(Math.min(x,y,W-1-x,H-1-y)<10||e<(edge-.88)*7)b=13;
   else if(e<.28)b=12;
   else if(e>.63)b=e>.7&&t>.55?8:7;
   else if(t<.22)b=10;
   else if(t>.8)b=11;
   else if(fbm(cx/14,cy/14,50)>.7)b=6;
   else if(m>.6)b=e<.47?5:4;
   else if(m>.5)b=3;
   else b=1}
  BIO[cy*400+cx]=b}}
// the v0.7 lookup (4×4 cells, ±2 tiles of jitter): kept only so the wilderness bosses and waystones are placed exactly where they were
const regOld=(tx,ty)=>{if(inCore(tx,ty))return coreReg(tx-CX0,ty-CY0);
 const h=whash(tx,ty,7)*25|0,jx=tx+h%5-2,jy=ty+(h/5|0)-2;
 return BIO[((jy<0?0:jy>=H?H-1:jy)>>2)*400+((jx<0?0:jx>=W?W-1:jx)>>2)]};
// v0.8: the region of every tile, worked out once. Smooth noise moves each lookup up to ~9 tiles (domain warp) and the 4 nearest biome cells vote
// by distance, so borders curve instead of stepping in 4-tile squares; the core's straight borders bend the same way. The village keeps its exact rectangle.
const nearV=(x,y)=>Math.max(0,1-Math.hypot(Math.max(CX0+50-x,0,x-CX0-87),Math.max(CY0+50-y,0,y-CY0-80))/28); // 1 at the village, 0 from 28 tiles out
const REGM=new Uint8Array(W*H);
(()=>{const WX=new Float32Array(401*301),WY=new Float32Array(401*301); // the warp on a 4-tile grid, read bilinearly (noise per tile cost 4× more)
 for(let j=0;j<=300;j++)for(let i=0;i<=400;i++){const x=i*4,y=j*4;WX[j*401+i]=(vn(x/24,y/24,61)-.5)*14+(vn(x/7,y/7,63)-.5)*4;WY[j*401+i]=(vn(x/24,y/24,62)-.5)*14+(vn(x/7,y/7,64)-.5)*4}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const lx=x-CX0,ly=y-CY0;let r=0;
 if(!(lx>=50&&lx<=87&&ly>=50&&ly<=80)){const gi=(y>>2)*401+(x>>2),gu=(x&3)*.25,gv=(y&3)*.25,k=lx>21&&lx<116&&ly>21&&ly<109?1-nearV(x,y)**3:1, // borders right by the village bend less
   w00=(1-gu)*(1-gv)*k,w10=gu*(1-gv)*k,w01=(1-gu)*gv*k,w11=gu*gv*k,
   wx=x+WX[gi]*w00+WX[gi+1]*w10+WX[gi+401]*w01+WX[gi+402]*w11,wy=y+WY[gi]*w00+WY[gi+1]*w10+WY[gi+401]*w01+WY[gi+402]*w11;
  if(wx>=CX0&&wx<CX0+160&&wy>=CY0&&wy<CY0+120)r=coreReg(wx-CX0,wy-CY0)||1; // warped into the village: meadow
  else{const fx=Math.min(399,Math.max(0,wx/4-.5)),fy=Math.min(299,Math.max(0,wy/4-.5)),x0=Math.min(398,fx|0),y0=Math.min(298,fy|0),i=y0*400+x0,a=BIO[i],b=BIO[i+1],c=BIO[i+400],d=BIO[i+401];
   if(a===b&&a===c&&a===d)r=a;
   else{const u=fx-x0,v=fy-y0,wa=(1-u)*(1-v),wb=u*(1-v),wc=(1-u)*v,wd=u*v; // each corner's biome scores the weight of every corner that shares it
    const sa=wa+(b===a?wb:0)+(c===a?wc:0)+(d===a?wd:0),sb=wb+(a===b?wa:0)+(c===b?wc:0)+(d===b?wd:0),sc=wc+(a===c?wa:0)+(b===c?wb:0)+(d===c?wd:0),sd=wd+(a===d?wa:0)+(b===d?wb:0)+(c===d?wc:0);
    r=a;let bw=sa;if(sb>bw){bw=sb;r=b}if(sc>bw){bw=sc;r=c}if(sd>bw)r=d}}}
 REGM[y*W+x]=r}})();
// v0.9: organic shores. Lake and sea are blurred over 7×7 tiles and the 50% line is pushed in and out by two octaves of noise (up to 3 tiles),
// then a 3×3 majority pass drops one-tile spits and holes: coasts wind in coves and points instead of stepping in straight runs.
// A tile that turns to land takes the land region beside it, one that floods takes the water's. The core is left as it was.
(()=>{const N=W*H,M=new Uint8Array(N),B=new Uint8Array(N),O=new Uint8Array(N);for(let i=0;i<N;i++)M[i]=REGM[i]>=12;
 for(let y=0;y<H;y++){const o=y*W;let s=0;for(let x=-3;x<W+3;x++){if(x+3<W)s+=M[o+x+3];if(x-4>=0)s-=M[o+x-4];if(x>=0&&x<W)B[o+x]=s}} // row sums of 7
 for(let x=0;x<W;x++){let s=0;for(let y=-3;y<H+3;y++){if(y+3<H)s+=B[(y+3)*W+x];if(y-4>=0)s-=B[(y-4)*W+x];if(y>=0&&y<H)O[y*W+x]=s}} // 7×7 sums, 0..49
 const core=(x,y)=>x>=CX0-4&&x<CX0+164&&y>=CY0-4&&y<CY0+124;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,s=O[i];
  B[i]=s===0||s===49||core(x,y)?M[i]:s/49+(vn(x/7,y/7,81)-.5)*1.1+(vn(x/2.6,y/2.6,82)-.5)*.42>.5}
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,s=O[i];if(s===0||s===49||core(x,y))continue;
  const want=B[i-W-1]+B[i-W]+B[i-W+1]+B[i-1]+B[i]+B[i+1]+B[i+W-1]+B[i+W]+B[i+W+1]>=5;
  if(want===!!M[i])continue;let r=-1; // the tile changes: borrow the region of the nearest original tile of the other kind
  for(let d=1;d<6&&r<0;d++)for(let j=-d;j<=d;j++)for(let q=-d;q<=d;q+=Math.abs(j)===d?1:2*d){const v=REGM[Math.min(H-1,Math.max(0,y+j))*W+Math.min(W-1,Math.max(0,x+q))];if(want===v>=12){r=v;j=q=99}}
  REGM[i]=r<0?(want?12:1):r}})();
// v0.9: the Troll Mountains get height. MH per tile: bits 0-1 terrace 0..3 (noise; the range's edge is no step), 4 scree, 8 cliff face, 16 snow cap.
// A face is the south edge of a terrace (the tile above a lower one): solid tile 28, drawn as a dark wall one tile tall. Where noise says so
// (or the run would be under 3 tiles) the step is a scree slope instead, walkable. Snow lies on the highest ground only.
const MH=new Uint8Array(W*H);
(()=>{const D=new Uint16Array(W*H);for(let i=0;i<W*H;i++)D[i]=REGM[i]===7?65535:0;
 for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(D[i])D[i]=Math.min(D[i],D[i-1]+3,D[i-W]+3,D[i-W-1]+4,D[i-W+1]+4)} // chamfer distance to the range's edge, ×3
 for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;if(D[i])D[i]=Math.min(D[i],D[i+1]+3,D[i+W]+3,D[i+W+1]+4,D[i+W-1]+4)}
 for(let i=0;i<W*H;i++){if(!D[i])continue;const x=i%W,y=(i-x)/W,d=D[i]/3,e=vn(x/18,y/18,91)*.8+vn(x/7,y/7,92)*.1+.14;
  MH[i]=(e>.42)+(e>.6)+(e>.78)|(e>.9&&vn(x/5,y/5,94)>.5?16:0)}
 const C=new Uint8Array(W*H); // candidate faces; a chain of under 5 (joined across corners, so a cliff can step down a slope) turns to scree
 const st=i=>REGM[i+W]===7&&(MH[i]&3)>(MH[i+W]&3); // a step down to the south; one with no step beside it is a 45° stair, better as scree
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(st(i)){if(vn(x/13,y/13,93)>.25&&(st(i-1)||st(i+1)))C[i]=1;else MH[i]|=4}}
 for(let i0=0;i0<W*H;i0++){if(C[i0]!==1)continue;const g=[i0];C[i0]=2;
  for(let k=0;k<g.length;k++){const i=g[k];for(const j of [i-1,i+1,i-W-1,i-W,i-W+1,i+W-1,i+W,i+W+1])if(C[j]===1){C[j]=2;g.push(j)}}
  for(const i of g)MH[i]|=g.length>=5?8:4}})();
const regId=(tx,ty)=>REGM[(ty<0?0:ty>=H?H-1:ty|0)*W+(tx<0?0:tx>=W?W-1:tx|0)];
function region(tx,ty){return RK[regId(tx,ty)]}
// v0.8: trees, rocks, ruins and ponds grow in groves and clusters with clearings between. grove() is 0 in a clearing (~40% of the land)
// and up to 2.4 in a thick grove, mean ~.85 (noise lattice 9 tiles; the cap keeps a crowded view no costlier to draw than v0.7); near the village it fades to an even 1 so the first quests find wood, stone and iron close by.
// two grove fields (A for each region's main growth, B for the second kind) on a 2-tile grid, read bilinearly; freed after world gen
let GA=new Float32Array(801*601),GB=new Float32Array(801*601);for(let j=0;j<=600;j++)for(let i=0;i<=800;i++){GA[j*801+i]=vn(i/4.5,j/4.5,31);GB[j*801+i]=vn(i/4.5,j/4.5,37)}
const gf=(G,x,y)=>{const i=(y>>1)*801+(x>>1),u=(x&1)*.5,v=(y&1)*.5;return(G[i]*(1-u)+G[i+1]*u)*(1-v)+(G[i+801]*(1-u)+G[i+802]*u)*v};
const grove=(x,y,G)=>{const g=gf(G,x,y)-.44;return g>0?Math.min(2.4,g*8.6):0};
const gq=(G,x,y,n)=>{const v=grove(x,y,G);return v+(1-v)*n}; // grove, evened out by n near the village
// one tile of landscape for region id b with roll r (uniform 0..1); core and wilderness share it (core meadow is a bit woodier)
const deco=(x,y,b,r,wild)=>{const g=gnd[y],h=whash(x,y,5),n=wild?0:nearV(x,y);
 if(b===7){const i=y*W+x,m=MH[i];g[x]=m&16?4:1;if(m&8)return set(x,y,28); // v0.9: cliff faces; boulders gather in the two rows under a face, flat terraces stay open
  if(r<(MH[i-W]&8?.22:MH[i-W-W]&8?.12:m&4?.03:.085)*Math.min(1.6,gq(GA,x,y,n)))set(x,y,h<.3?12:2)}
 else if(b===8||b===9){g[x]=2;if(gf(GB,x,y)>.87)set(x,y,22);else if(r<.065*gq(GA,x,y,n))set(x,y,20);else if(h<.035*gq(GB,x,y,n))set(x,y,2)} // lava pools, rocks round them
 else if(b===2||b===3){if(r<.18*gq(GA,x,y,n))set(x,y,h<.3?11:1)}
 else if(b===4){g[x]=3;if(r<.23*gq(GA,x,y,n))set(x,y,h<.4?11:1)}
 else if(b===6){g[x]=3;const w=grove(x,y,GA);if(r<.02*w*w)set(x,y,18);else if(h<.05*gq(GB,x,y,n))set(x,y,19);else if(r>1-.03*gq(GB,x,y,n))set(x,y,1)} // ruined houses, graveyards
 else if(b===5){g[x]=3;if(gf(GB,x,y)>.8)set(x,y,3);else if(r<.12*gq(GA,x,y,n))set(x,y,1)} // ponds
 else if(b===1){if(r<(wild?.05:.075)*gq(GA,x,y,n))set(x,y,1);else if(h<.06*gq(GB,x,y,n))set(x,y,10)} // copses, flower patches
 else if(b===10){g[x]=4;if(r<.10*gq(GA,x,y,n))set(x,y,1);else if(h<.04*gq(GB,x,y,n))set(x,y,2)}
 else if(b===11){g[x]=5;const o=gq(GB,x,y,n);if(r<.035*o)set(x,y,2);else if(h<.015*o)set(x,y,1);else if(h>1-.018*gq(GA,x,y,n))set(x,y,20)}
 else if(b>=12)set(x,y,3);
 else if(r<.04)set(x,y,10)};
// the v0.7 generator drew one more random number for a tree in these regions: keep drawing it, so everything placed by rnd() afterwards
// (the wilderness bosses on their rings) lands exactly where it did
const drawOld=(b,r)=>{if((b===2||b===3)&&r<.22||b===4&&r<.28)rnd()};
// v0.7: the Fallen Knight has 20% less health and damage (QA: he was only beatable at max gear, which needs the dragon's gems)
const BOSS={grukk:{n:'Goblin King Grukk',base:'goblin',k:2,hp:120,d:6,s:40,xp:150,g:[60,60],ag:110,gem:1,at:[CX0+135,CY0+66]},morg:{n:'Morg the Stone Troll',base:'ogre',k:2,hp:240,d:10,s:30,xp:320,g:[120,120],ag:110,gem:2,at:[CX0+28,CY0+14]},fallen:{n:'The Fallen Knight',base:'knight',k:2,hp:290,d:10,s:44,xp:520,g:[200,200],ag:120,gem:3,at:[CX0+22,CY0+104]},dragon:{n:'Emberscale the Dragon',base:'dragon',k:2,hp:650,d:18,s:36,xp:1000,g:[400,400],ag:140,gem:6,rad:11,at:[CX0+140,CY0+13]}};
const arena=([bx,by])=>{const l=MH[by*W+bx]&19;for(let y=by-6;y<=by+6;y++)for(let x=bx-6;x<=bx+6;x++)if(Math.hypot(x-bx,y-by)<=5.2&&get(x,y)!==3){set(x,y,0);if(MH[y*W+x])MH[y*W+x]=l}}; // v0.9: a lair in the mountains is one flat terrace
const road=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const v=get(x,y);set(x,y,v===3||v===5?5:4)}}; // water -> bridge, and a bridge stays a bridge
const npcHouses=[[54,54],[75,54],[76,63]].map(([x,y])=>[x+CX0,y+CY0]);
const PLOTS=[],pidAt={}; // pidAt[y][x] = plot id; rows exist only where plots are
// ---------- core: the v0.4 generator in core-local tiles. Runs first so it draws the same rnd sequence as before -> the same map ----------
{const cs=(x,y,v)=>set(x+CX0,y+CY0,v),cg=(x,y)=>get(x+CX0,y+CY0),croad=(x0,y0,x1,y1)=>road(x0+CX0,y0+CY0,x1+CX0,y1+CY0),river=y=>88+Math.round(Math.sin(y/5)*1.5);
 // (1) base; the old 2-tile tree border is left to the wilderness
 for(let y=2;y<118;y++)for(let x=2;x<158;x++){const r=rnd();if(r<.28)drawOld(coreReg(x,y),r);deco(x+CX0,y+CY0,regId(x+CX0,y+CY0),r)}
 // (2) river and lake
 for(let y=2;y<118;y++){cs(river(y),y,3);cs(river(y)+1,y,3)}
 for(let y=103;y<=113;y++)for(let x=116;x<=140;x++)if(((x-128)/12)**2+((y-108)/5)**2<=1)cs(x,y,3);
 // (3) village
 for(let y=51;y<=78;y++)for(let x=51;x<=85;x++)if(cg(x,y)!==10)cs(x,y,0);
 // (4) boss arenas and decorations
 for(const k in BOSS)arena(BOSS[k].at);
 [[131,63],[139,63],[131,69],[139,69]].forEach(([x,y])=>cs(x,y,21));
 for(let a=0;a<360;a+=15){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180); // +y is south
  if(s<=.3)cs(140+Math.round(7*c),13+Math.round(7*s),22);   // dragon: open to the south
  if(s>=-.3)cs(22+Math.round(6*c),104+Math.round(6*s),18);  // fallen knight: open to the north
 }
 // (5) roads
 croad(4,61,152,61);croad(24,20,146,20);croad(18,100,150,100);croad(67,6,67,112);croad(58,48,58,62);croad(52,70,84,70);
 croad(135,61,135,65);croad(28,15,28,20);croad(22,100,22,103);croad(140,14,140,20);croad(63,57,71,64);
 // (6) square
 cs(65,58,13);cs(66,58,13);cs(70,63,15);
 // (7) houses
 npcHouses.forEach(([hx,hy])=>{for(let y=0;y<2;y++)for(let x=0;x<3;x++)set(hx+x,hy+y,7)});
 // (8) plots
 [53,58,62,71,75,80].forEach(px=>{PLOTS.push({x:px+CX0,y:66+CY0});PLOTS.push({x:px+CX0,y:72+CY0})});
 PLOTS.forEach((p,i)=>{p.id='p'+(i+1);for(let y=0;y<2;y++)for(let x=0;x<3;x++){set(p.x+x,p.y+y,6);(pidAt[p.y+y]||(pidAt[p.y+y]={}))[p.x+x]=p.id}})}
// (9) npcs
const NPCS=[{id:'aldric',name:'Old Aldric',x:(CX0+63.5)*T,y:(CY0+60)*T},{id:'brenna',name:'Brenna the Merchant',x:(CX0+70.5)*T,y:(CY0+59)*T}];
// ---------- wilderness ----------
for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(x>=CX0+2&&x<CX0+158&&y>=CY0+2&&y<CY0+118)continue;const r=rnd();if(r<.28)drawOld(regOld(x,y),r);deco(x,y,regId(x,y),r,1)}
GA=GB=null;
// 16 wilderness bosses b0..b15 on three rings around the square (0.75× vertically so they stay inside the map)
{const TYPE={1:['wolf','Wolf Mother'],3:['goblin','Goblin Chieftain'],4:['spider','Spider Queen'],5:['ogre','Swamp Troll'],6:['skeleton','Skeleton King'],7:['ogre','Mountain Giant'],8:['dragon','Fire Drake'],10:['dragon','Frost Drake'],11:['dragon','Desert Drake']};
 const HER=['Vyra','Ylva','Sigrun','Morwen','Brynja','Eisa','Fenja','Nidra','Hild','Skadi','Runa','Thyra','Astrid','Embla','Gudrun','Idun'],HIS=['Skarn','Draug','Hakon','Thrym','Ulfar','Gorm','Raukr','Surt','Varg','Brokk','Eldar','Hrym','Hrolf','Njal','Orm','Styr'];
 // land: not lake/sea here or 6 tiles to any side, and at least 8 tiles from the king's roads
 // (v0.8: judged on the v0.7 region lookup so they keep their v0.7 spots, and on the new one so no shore moved onto them)
 const land=(x,y)=>Math.abs(x-CX0-67)>=8&&Math.abs(y-CY0-61)>=8&&regOld(x,y)<12&&regOld(x-6,y)<12&&regOld(x+6,y)<12&&regOld(x,y-6)<12&&regOld(x,y+6)<12&&regId(x,y)<12&&regId(x-3,y)<12&&regId(x+3,y)<12&&regId(x,y-3)<12&&regId(x,y+3)<12;
 let i=0;[[4,200,450,14,700,250,4],[6,350,900,22,1500,500,7],[6,500,1800,32,3000,1000,12]].forEach(([n,R,hp,d,xp,g,gem])=>{const a0=rnd()*6.2832;
  for(let j=0;j<n;j++,i++){const a=a0+j*6.2832/n,cx=Math.round(CX0+67+R*Math.cos(a)),cy=Math.round(CY0+63+.75*R*Math.sin(a));
   let best=1e9,bx=cx,by=cy; // snap to the nearest land tile
   for(let y=cy-60;y<=cy+60;y++)for(let x=cx-60;x<=cx+60;x++){const q=(x-cx)**2+(y-cy)**2;if(q<best&&land(x,y)){best=q;bx=x;by=y}}
   const [base,title]=TYPE[regOld(bx,by)]||TYPE[1],b=BOSS['b'+i]={n:title+' '+(base==='wolf'||base==='spider'?HER:HIS)[i],base,k:2,hp,d,s:40,xp,g:[g,g],ag:120,gem,at:[bx,by]};
   if(base==='dragon')b.rad=11;
   arena(b.at)}})}
// king's roads: one full row and one full column through the square
road(12,CY0+61,W-13,CY0+61);road(CX0+67,12,CX0+67,H-13);
// ---------- monsters ----------
// base = sprite to draw (defaults to the key)
const MT={goblin:{n:'Goblin',hp:12,d:2,s:38,xp:10,g:[2,5],ag:70,drop:['bone',.25]},wolf:{n:'Wolf',hp:18,d:3,s:56,xp:16,g:[0,0],ag:90,drop:['pelt',.6]},spider:{n:'Giant Spider',hp:16,d:4,s:48,xp:18,g:[1,3],ag:60,drop:['bone',.1]},skeleton:{n:'Skeleton',hp:28,d:5,s:32,xp:28,g:[4,9],ag:80,drop:['bone',.7]},ogre:{n:'Troll',hp:50,d:8,s:30,xp:50,g:[8,16],ag:80,drop:['pelt',.5]},
 icewolf:{n:'Ice Wolf',base:'wolf',hp:22,d:4,s:58,xp:20,g:[0,0],ag:95,drop:['pelt',.6]},frosttroll:{n:'Frost Troll',base:'ogre',hp:58,d:9,s:30,xp:58,g:[9,18],ag:80,drop:['pelt',.5]},mummy:{n:'Mummy',base:'skeleton',hp:32,d:6,s:30,xp:32,g:[5,11],ag:80,drop:['bone',.7]},sandspider:{n:'Sand Spider',base:'spider',hp:18,d:5,s:52,xp:21,g:[1,4],ag:65,drop:['bone',.1]},ashgoblin:{n:'Ash Goblin',base:'goblin',hp:16,d:3,s:40,xp:14,g:[3,6],ag:75,drop:['bone',.25]}};
const mons=[],monById={},tierT={}; // tierT: scaled copies of MT per key+tier
// tier is 1 in the core and grows with the distance from the square outside it; bosses keep their own stats
function spawn(key,tx,ty,boss){const tier=inCore(tx,ty)?1:Math.min(8,2+Math.floor(Math.hypot(tx-CX0-67,ty-CY0-63)/130)),f=tier-1;let t=boss?BOSS[key]:MT[key];const k=boss?t.k:1;
 if(!boss&&f)t=tierT[key+tier]||(tierT[key+tier]={...t,hp:Math.round(t.hp*(1+.6*f)),d:Math.round(t.d*(1+.45*f)),xp:Math.round(t.xp*(1+.7*f)),g:t.g.map(v=>Math.round(v*(1+.6*f)))});
 const m={id:'m'+mons.length,key,t,boss:!!boss,base:t.base||key,tier,k,x:tx*T+8,y:ty*T+8,hx:tx*T+8,hy:ty*T+8,hp:t.hp,dead:false,rt:0,cd:0,fl:0,aggro:0,dir:1,wt:0,rad:(t.rad||7)*k,slam:0,slamCd:3}; // slam: boss wind-up timer
 mons.push(m);monById[m.id]=m}
for(const k in BOSS)spawn(k,BOSS[k].at[0],BOSS[k].at[1],true);
{const homes=Object.values(BOSS).map(b=>b.at);
 // a monster may stand on open ground only, 16+ tiles from the village and 7+ from a boss home
 const free=(x,y)=>{const v=map[y][x];return !SOLID.has(v)&&v!==4&&v!==5&&Math.hypot(Math.max(CX0+50-x,0,x-CX0-87),Math.max(CY0+50-y,0,y-CY0-80))>=16&&!homes.some(h=>Math.hypot(x-h[0],y-h[1])<7)};
 // core: the v0.4 scatter with 1.5× the counts
 const scatter=(key,n,ok)=>{let tries=0;
  while(n>0&&tries++<200000){const x=2+Math.floor(rnd()*156),y=2+Math.floor(rnd()*116);
   if(!ok(regId(x+CX0,y+CY0),y)||!free(x+CX0,y+CY0))continue;
   spawn(key,x+CX0,y+CY0);n--}};
 scatter('goblin',39,r=>r===2);
 scatter('wolf',24,(r,y)=>r===7&&y<34);
 scatter('spider',24,r=>r===4);
 scatter('spider',15,r=>r===5);
 scatter('skeleton',27,r=>r===6);
 scatter('ogre',15,r=>r===9);
 scatter('wolf',9,(r,y)=>r===1&&y>90);
 // wilderness: 0-3 tries per 16×16 chunk; [type a, type b, share of a, chance to skip] by biome id, meadows are sparse
 const WILD={1:['wolf','wolf',1,.5],3:['goblin','wolf',.65],4:['spider','spider',1],5:['spider','ogre',.7],6:['skeleton','skeleton',1],7:['wolf','ogre',.6],8:['ashgoblin','ogre',.6],10:['icewolf','frosttroll',.65],11:['mummy','sandspider',.5]};
 for(let cy=0;cy<H;cy+=16)for(let cx=0;cx<W;cx+=16)for(let n=Math.floor(rnd()*3.7);n>0;n--){
  const x=cx+Math.floor(rnd()*16),y=cy+Math.floor(rnd()*16),o=WILD[regId(x,y)];
  if(!o||inCore(x,y)||!free(x,y)||rnd()<(o[3]||0))continue;
  spawn(rnd()<o[2]?o[0]:o[1],x,y)}}
// ---------- v0.6 additions ----------
// Placed last and without rnd(), so the generated world and its monsters stay exactly where they were.
// spot: nearest plain ground tile to (sx,sy), optionally inside region id rid, with walkable ground just south of it (so it can be used from below)
const spot=(sx,sy,rid)=>{for(let r=0;r<400;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx+=(Math.abs(dy)===r?1:2*r)){const x=sx+dx,y=sy+dy;if(x<3||y<3||x>W-4||y>H-4)continue;const v=map[y][x],b=map[y+1][x];
 if((v===0||v===10)&&(b===0||b===10||b===4)&&(rid==null||regId(x,y)===rid))return[x,y]}return null};
const put=(x,y,v,rid)=>{const p=spot(x,y,rid)||[x,y];set(p[0],p[1],v);return p};
// something to mine and chop within 12 tiles of the square
[[59,56],[75,58],[60,63]].forEach(([x,y])=>put(x+CX0,y+CY0,2,0));
[[57,58],[71,53],[77,59],[57,64],[62,53],[79,62],[69,67]].forEach(([x,y])=>put(x+CX0,y+CY0,1,0));
const LAMPS=[[61,57],[73,57],[61,64],[74,64],[66,68]].map(([x,y])=>put(x+CX0,y+CY0,23,0)); // five village lamp posts, tile coords
const BOARD=put(CX0+61,CY0+59,26,0); // the daily board next to Aldric
const WICK={x:(CX0+69.5)*T,y:(CY0+65.5)*T}; // the lamplighter stands here from dusk to dawn
// ten lore scraps: [seed x, seed y, region id, tile, title, text] -> {x,y,n,t,grave}
const SCRAPS=[[CX0+86,CY0+62,0,24,'Village gate','Night Shift starts at dusk. Day Shift does not exist yet.'],
 [CX0+26,CY0+98,6,25,'A grave in the Ruins','Here lies Sir Pell. He asked to be relieved. Unanswered.'],
 [CX0+98,CY0+62,2,24,'A note in the Goblin Woods',"Grukk, please stop shouting 'Halt!' at the pigeons. — the cook"],
 [CX0+38,CY0+62,4,24,'A post in the Darkwood','Lantern 14. Out of oil. Out of patience.'],
 [CX0+40,CY0+22,7,24,'Scratched into the rock','Morg was here. Morg is STILL here.'],
 [CX0+100,CY0+98,5,24,'A soggy page','Shift ledger, page 7: night is longer than planned.'],
 [CX0+69,230,10,24,'A frozen sign','Even the frost knows when to knock off.'],
 [CX0+69,990,11,25,'A grave in the sand','A guard, a flask, a very patient hourglass.'],
 [CX0+142,CY0+24,9,24,'A scorched sign','Emberscale: keep the fire in. Do NOT sit on it.'],
 [CX0+69,CY0+86,1,24,'A sign in the Meadows','Moths love lanterns. Lanterns do not love moths.'],
 // v0.7, chapter 2: eight more (bits 10-17 of the saved scraps mask)
 [CX0+80,CY0+92,1,24,'A moth tally','Moth count tonight: 40. Moth count last night: 39. Somebody invited a cousin.'],
 [CX0+122,CY0+50,2,24,'An order list','Lantern order list: oil, wicks, one very large blanket. Do not ask who it is for.'],
 [CX0+20,CY0+56,4,24,'A map nailed to a post','Lantern 15 was never built. The map says it was. The map is nervous.'],
 [CX0+150,CY0+96,5,24,'A ledger stub','Page 8 of the ledger is torn out. Neatly. By someone who knew the ledger.'],
 [CX0+10,CY0+84,6,25,"Sir Pell's last log","Sir Pell's last log: 'The fifth shift never came home. I suspect it is still asleep.'"],
 [CX0+95,CY0+30,7,24,'A sign by a hole','Morg dug a hole to the bottom. There was already a very big hole.'],
 [CX0+30,200,10,24,'A frosted sign','Something large breathed here at night. The frost wrote down the time.'],
 [CX0+100,1000,11,24,'A sign in the sand','The hourglass counts nights in threes. Nobody asked it to.']].map(([x,y,rid,v,n,t])=>{const p=put(x,y,v,rid);return{x:p[0],y:p[1],n,t,grave:v===25}});
// ---------- v0.7 additions (also placed last and without rnd()) ----------
// 27 waystone (solid, drawn by the engine). One per region, at a point 6+ tiles inside it and beside a road (within 3 tiles); region by region,
// the point farthest from the stones already placed, so they spread over the world. A region no road crosses takes its point nearest the square.
// Snapped to plain ground there; the lake and sea stones stand on the nearest shore. The village stone (index 0) stands by the square.
// waystone names and the inscription read when one is woken, in region order (RK)
const STONE_TXT=[['Lantern Rest','Every road starts where somebody left a light on.'],['Moth Meadow Stone','Rest here. The moths will take the next shift.'],['Shouting Post','Halt! Oh. It is only you. Carry on.'],['Hollow Oak Stone','This stone remembers when the trees were taller. They disagree.'],['Lantern 14 Stone','Out of oil, but not out of road.'],['Soggy Mile','Dry feet are a myth. Travel anyway.'],["Pell's Rest",'For Sir Pell, who asked for a day off. Granted, late.'],["Morg's Seat",'Morg sat here. Morg is now elsewhere. Sitting.'],['Cinder Mark','Warm to the touch. Do not ask why.'],['Emberscale Rest','Keep the fire in. Do not sit on it.'],['Knock-Off Stone','Even the frost knows when to stop. Almost.'],['Hourglass Stone','A very patient hourglass lived here. It still is.'],['Quiet Shore','The fish talk about you. Mostly in compliments.'],['Edge of the Map','Beyond this, the ledger has only question marks.']];
const STONES=(()=>{const cx=CX0+67,cy=CY0+63,near=RK.map(()=>[1e18,null]),road=RK.map(()=>[]),rd=(x,y)=>{const v=map[y][x];return v===4||v===5};
 for(let y=8;y<H-8;y+=4)for(let x=8;x<W-8;x+=4){const r=regOld(x,y),d=(x-cx)**2+(y-cy)**2;let by=false;for(let i=-3;i<=3&&!by;i++)by=rd(x+i,y)||rd(x,y+i);
  if((by||d<near[r][0])&&regOld(x+6,y)===r&&regOld(x-6,y)===r&&regOld(x,y+6)===r&&regOld(x,y-6)===r){if(d<near[r][0])near[r]=[d,[x,y]];if(by)road[r].push([x,y])}}
 const placed=[];
 return RK.map((k,r)=>{let b=r?near[r][1]||[cx,cy]:[CX0+65,CY0+55],bd=-1;
  if(r)for(const c of road[r]){let d=1e18;for(const q of placed)d=Math.min(d,(q[0]-c[0])**2+(q[1]-c[1])**2);if(d>bd){bd=d;b=c}}
  placed.push(b);const p=spot(b[0],b[1],r<12?r:null)||spot(b[0],b[1]);set(p[0],p[1],27);return{x:p[0],y:p[1],n:STONE_TXT[r][0],w:STONE_TXT[r][1],reg:REG[k]}})})();
const stoneAt=new Map(STONES.map((s,i)=>[s.y*W+s.x,i]));
// fishing spots: in each 12x12 chunk the water tile (not a lone puddle) beside walkable land with the highest hash
const FISH=[],fishAt=new Map();
for(let cy=0;cy<H;cy+=12)for(let cx=0;cx<W;cx+=12){let b=null,bh=-1;
 for(let y=Math.max(2,cy);y<Math.min(H-2,cy+12);y++)for(let x=Math.max(2,cx);x<Math.min(W-2,cx+12);x++){
  if(map[y][x]!==3)continue;const l=v=>v===0||v===4||v===10;
  if(!(l(map[y][x-1])||l(map[y][x+1])||l(map[y-1][x])||l(map[y+1][x])))continue;
  let w=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(map[y+j][x+i]===3)w++;
  const h=whash(x,y,9);if(w>=4&&h>bh){bh=h;b=[x,y]}}
 if(b){fishAt.set(b[1]*W+b[0],FISH.length);FISH.push({x:b[0],y:b[1],rest:0})}}
// ---------- v0.9: each Warden's lair gets a look of its own ----------
// Placed on open ground round the lair centres (never under a boss, never on a road): Grukk's war banners, fire pit and gnawed bones;
// Morg's quarry of cracked boulders and rubble; the Fallen Knight's chapel floor, altar and candles; Emberscale's nest and bone piles.
// Solid: 30 cracked boulder, 33 altar, 36 banner, 37 fire pit, 38 cut blocks. Underfoot: 31 flagstones, 39 quarry floor, 32 candles, 34 bones, 35 nest (drawn by sprites.js)
{const L=(k,v,pts)=>{const [bx,by]=BOSS[k].at;for(const [dx,dy] of pts){const x=bx+dx,y=by+dy,c=get(x,y);if(c===0||c===10||c===9||(c===31||c===39)&&v!==35)set(x,y,v)}},
  floor=(k,r,v)=>{const [bx,by]=BOSS[k].at;for(let y=by-5;y<=by+5;y++)for(let x=bx-5;x<=bx+5;x++)if(Math.hypot(x-bx,y-by)<r&&get(x,y)===0)set(x,y,v)};
 L('grukk',36,[[-2,-3],[2,-3]]);L('grukk',37,[[-2,3]]);L('grukk',34,[[-2,4],[3,4],[-4,1]]);
 floor('morg',4.3,39);L('morg',30,[[-4,-2],[4,-3],[-3,3],[5,1],[-5,1]]);L('morg',38,[[3,3],[-2,-4]]);L('morg',9,[[-3,-3],[3,-2],[-2,2],[4,2],[1,3]]);
 floor('fallen',4.7,31);
 L('fallen',33,[[0,3]]);L('fallen',32,[[-2,3],[2,3],[-3,0],[3,0],[-2,-3],[2,-3]]);
 L('dragon',35,[[4,-1]]);L('dragon',34,[[-4,1],[4,3],[-3,-3],[2,-4],[-5,-1],[2,4],[-2,3]])}
// ---------- v0.9: nothing is walled in by cliffs ----------
// Flood from the square; trees and rocks count as open (they can be felled and mined). A face with flooded ground on one side and walled-in
// ground on the other becomes scree, so every pocket gets one way in. Then each boss lair, waystone and lore scrap that cannot be walked to
// without felling or mining gets the shortest path to open ground cleared of trees and rocks.
{const N=W*H,Q=new Int32Array(N),A=new Uint8Array(N),Z=new Uint8Array(N),OPEN=new Uint8Array(256),SOFT=new Uint8Array(256);
 for(let v=0;v<256;v++){OPEN[v]=!SOLID.has(v);SOFT[v]=OPEN[v]||v===1||v===2||v===11||v===12}const soft=v=>SOFT[v];
 const fill=(F,i0,ok)=>{let n=0;if(F[i0])return;F[i0]=1;Q[n++]=i0;const go=(j,v)=>{if(!F[j]&&ok[v]){F[j]=1;Q[n++]=j}};
  while(n){const i=Q[--n],x=i%W,y=(i-x)/W,r=map[y];if(y>0)go(i-W,map[y-1][x]);if(y<H-1)go(i+W,map[y+1][x]);if(x>0)go(i-1,r[x-1]);if(x<W-1)go(i+1,r[x+1])}};
 const home=(CY0+63)*W+CX0+67;fill(A,home,SOFT);
 const faces=[];for(let y=1;y<H-1;y++)for(let x=0;x<W;x++)if(map[y][x]===28)faces.push(y*W+x);
 for(let more=1;more;){more=0;for(const f of faces){const x=f%W,y=(f-x)/W;if(map[y][x]!==28||A[f-W]===A[f+W])continue;const o=A[f-W]?f+W:f-W;
  if(!soft(map[(o/W)|0][o%W]))continue;set(x,y,0);MH[f]=MH[f]&~8|4;fill(A,f,SOFT);more=1}}
 fill(Z,home,OPEN);
 const goals=Object.values(BOSS).map(b=>b.at[1]*W+b.at[0]).concat(STONES.map(s=>(s.y+1)*W+s.x),SCRAPS.flatMap(s=>[-W,W,-1,1].map(d=>(s.y*W+s.x+d)).filter(j=>!SOLID.has(map[(j/W)|0][j%W])).slice(0,1)));
 for(const g of goals){if(Z[g]||!A[g])continue;const P=new Map([[g,-1]]),q=[g];let end=-1; // breadth first through open ground, trees and rocks
  for(let k=0;k<q.length&&end<0&&k<40000;k++){const i=q[k],x=i%W;for(const j of [i-W,i+W,x?i-1:-1,x<W-1?i+1:-1])if(j>=0&&!P.has(j)&&soft(map[(j/W)|0][j%W])){P.set(j,i);if(Z[j]){end=j;break}q.push(j)}}
  for(let i=end;i>=0;i=P.get(i)){const x=i%W,y=(i-x)/W;if(SOLID.has(map[y][x]))set(x,y,0)}
  if(end>=0)fill(Z,g,OPEN)}}
// ---------- v0.10, chapter 3: the Undercroft under the village well ----------
// A floor is a 48×36 grid of its own (never the overworld map), made from a seed of the floor number and the player id: a knight gets the same
// floor every time, another knight a different one. Codes (the art contract uc_tile): 0 floor 1 wall 2 door 3 stairs down 4 torch wall 5 chest
// 6 rubble 7 puddle 8 roots; 9 is the engine's own (Lantern 15 on floor 5, drawn as floor plus a lamp). Solid: 1, 4, 5, 9.
const UCW=48,UCH=36,UC_SOLID=new Set([1,4,5,9]);
// fb: an existing drawMon key drawn until the art for the new one lands; sp: the sprite key when it is not the monster key
const UCM={wisp:{n:'Hush Wisp',hp:10,d:3,s:46,xp:14,g:[2,4],ag:80,fb:'spider'},boneguard:{n:'Boneguard',hp:30,d:5,s:30,xp:30,g:[3,8],ag:80,drop:['bone',.5],fb:'skeleton'},
 mimic:{n:'Lantern Mimic',hp:26,d:7,s:56,xp:36,g:[8,16],ag:36,fb:'goblin'},
 ledgerkeeper:{n:'The Ledger Keeper',hp:260,d:9,s:34,xp:400,g:[150,150],ag:130,gem:2,k:2,rad:9,fb:'knight'},
 sergeant:{n:'Sergeant of the Fifth',sp:'boneguard',hp:420,d:12,s:32,xp:700,g:[260,260],ag:130,gem:3,k:2,rad:9,fb:'skeleton'}};
// -> {f,w,h,g,start,stairs,lan,mons:[[key,tx,ty]],boss:[key,tx,ty]|null}. Rooms are chained nearest first from the leftmost; the last room holds
// the stairs (and on every 5th floor the mini-boss: the Ledger Keeper on 5, 15 ..., the Sergeant on 10, 20 ...). Corridors are one tile wide.
function genFloor(f,pid){
 let s=hash('uc:'+pid+':'+f)||1;const r=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296,ri=(a,b)=>a+Math.floor(r()*(b-a+1));
 const w=UCW,h=UCH,g=new Uint8Array(w*h).fill(1),at=(x,y)=>x<0||y<0||x>=w||y>=h?1:g[y*w+x],put=(x,y,v)=>{g[y*w+x]=v};
 const rooms=[];
 for(let k=0;rooms.length<9&&k<500;k++){const rw=ri(5,10),rh=ri(4,7),x=ri(2,w-rw-2),y=ri(3,h-rh-2); // 3 rows above a room: its wall shows a front face
  if(!rooms.some(o=>x<o.x+o.w+2&&x+rw+2>o.x&&y<o.y+o.h+3&&y+rh+3>o.y))rooms.push({x,y,w:rw,h:rh,cx:x+(rw>>1),cy:y+(rh>>1)})}
 rooms.sort((a,b)=>a.cx-b.cx);const chain=[rooms.shift()];
 while(rooms.length){const l=chain[chain.length-1];let bi=0,bd=1e9;rooms.forEach((o,i)=>{const d=Math.abs(o.cx-l.cx)+Math.abs(o.cy-l.cy);if(d<bd){bd=d;bi=i}});chain.push(rooms.splice(bi,1)[0])}
 for(const o of chain)for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)put(x,y,0);
 const dig=(a,b)=>{const hf=r()<.5;let x=a.cx,y=a.cy;const step=(tx,ty)=>{while(x!==tx||y!==ty){x+=Math.sign(tx-x);y+=Math.sign(ty-y);if(at(x,y)===1)put(x,y,0)}};
  if(hf){step(b.cx,y);step(x,b.cy)}else{step(x,b.cy);step(b.cx,y)}};
 for(let i=1;i<chain.length;i++)dig(chain[i-1],chain[i]);
 if(chain.length>4)dig(chain[ri(0,chain.length-3)],chain[chain.length-1-ri(0,1)]); // one loop, so the way is not always a line
 // doors where a corridor meets a room wall; two torches on each room's top wall
 for(const o of chain){for(let y=o.y;y<o.y+o.h;y++)for(const x of [o.x-1,o.x+o.w])if(at(x,y)===0&&at(x,y-1)===1&&at(x,y+1)===1)put(x,y,2);
  for(let x=o.x;x<o.x+o.w;x++)for(const y of [o.y-1,o.y+o.h])if(at(x,y)===0&&at(x-1,y)===1&&at(x+1,y)===1)put(x,y,2);
  for(let k=0;k<2;k++){const x=o.x+(k?o.w-1-ri(0,1):ri(0,1));if(at(x,o.y-1)===1)put(x,o.y-1,4)}}
 const a=chain[0],z=chain[chain.length-1],boss=f%5===0?(f%10?'ledgerkeeper':'sergeant'):null;
 put(z.cx,z.cy,3);
 const lr=f===5?chain[chain.length>>1]:null;if(lr)put(lr.cx,lr.cy,9);
 // a chest in a room corner whose two outer neighbours are wall, so it never blocks a way in
 const wl=(x,y)=>{const v=at(x,y);return v===1||v===4},chest=o=>{for(const [x,y,dx,dy] of [[o.x,o.y,-1,-1],[o.x+o.w-1,o.y,1,-1],[o.x,o.y+o.h-1,-1,1],[o.x+o.w-1,o.y+o.h-1,1,1]])if(at(x,y)===0&&wl(x+dx,y)&&wl(x,y+dy)){put(x,y,5);return}};
 const cr=chain[1+ri(0,Math.max(0,chain.length-3))];if(cr)chest(cr);
 if(boss)chest(z);
 const keep=(x,y)=>Math.abs(x-a.cx)<=1&&Math.abs(y-a.cy)<=2||Math.abs(x-z.cx)<=1&&Math.abs(y-z.cy)<=1||lr&&Math.abs(x-lr.cx)<=1&&Math.abs(y-lr.cy)<=1;
 for(const o of chain)for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)if(at(x,y)===0&&!keep(x,y)&&r()<.06)put(x,y,6+ri(0,2));
 const pool=f<=2?['wisp']:f<=4?['wisp','boneguard']:['wisp','boneguard','mimic'],mons=[];
 for(const o of chain.slice(1)){const n=Math.min(4,1+Math.floor((f+ri(0,2))/3))-(o===z&&boss?1:0);
  for(let k=0,tr=0;k<n&&tr<40;tr++){const x=ri(o.x,o.x+o.w-1),y=ri(o.y,o.y+o.h-1);if(at(x,y)!==0||keep(x,y)||mons.some(m=>m[1]===x&&m[2]===y))continue;mons.push([pool[ri(0,pool.length-1)],x,y]);k++}}
 return{f,w,h,g,start:{x:a.cx,y:a.cy},stairs:{x:z.cx,y:z.cy},lan:lr&&{x:lr.cx,y:lr.cy},mons,boss:boss&&[boss,z.cx-2>=z.x?z.cx-2:z.cx,z.cy]};
}
// ---------- v0.13 "A living world": outposts, places to discover, landmarks, signposts, travellers' roads ----------
// Placed last and without rnd() (whash and fixed salts only), so everything above stays exactly where it was. Codes 40-79 follow the art
// contract: 40 is a solid filler, every other code is the anchor at the top-left of its footprint. A walkable object keeps plain ground (0)
// under the rest of its footprint; the standing stones (58) are solid only at the four corners, so you can walk in between.
// Every object keeps a one-tile ring of open ground round it that no other object may take, and that ring must already be walkable
// from the square: so a new object never walls anything in, and every object can be walked to.
const FOOT={41:[3,2],42:[3,2],43:[2,2],44:[3,2],45:[3,2],46:[2,2],47:[2,1],48:[1,2],49:[1,1],51:[1,1],52:[2,1],53:[1,1],54:[1,1],55:[1,1],56:[2,2],57:[1,1],58:[3,3],59:[4,2],60:[3,3],61:[4,2],62:[1,2],63:[2,2],64:[1,2],65:[2,1],66:[1,1],67:[1,1],68:[2,2],69:[1,1],70:[6,6],71:[5,5],72:[3,5],73:[3,4],74:[2,4]};
const WALKOBJ=new Set([51,65,68,69]);
SOLID.add(40);for(const v in FOOT)if(!WALKOBJ.has(+v))SOLID.add(+v);
// PLACED: every object {v,x,y,w,h,kind:'out'|'beacon'|'extra'|'poi'|'sign',i}; OUT_AT[i] per outpost (null if it found no spot):
// {i,x,y,w,h,nx,ny (npc, world px),bx,by (beacon tile),rx,ry (road turn-off tile or -1)}; POI_AT[i] per POI: its PLACED entry or null;
// SIGNS: {x,y,t}; TRAV: travellers that found a road {i,path (tile indices)}; SAFEM: 1 within 16 tiles of an outpost (no monster goes there)
const PLACED=[],OUT_AT=[],POI_AT=[],SIGNS=[],TRAV=[],placeMiss=[],SAFEM=new Uint8Array(W*H);
{const N=W*H,RES=new Uint8Array(N),Z=new Uint8Array(N),OPEN=new Uint8Array(256);for(let v=0;v<256;v++)OPEN[v]=!SOLID.has(v);
 {const Q=new Int32Array(N);let n=0;const h=(CY0+63)*W+CX0+67;Z[h]=1;Q[n++]=h; // Z: walkable from the square now
  const go=j=>{if(!Z[j]&&OPEN[map[(j/W)|0][j%W]]){Z[j]=1;Q[n++]=j}};
  while(n){const i=Q[--n],x=i%W;if(i>=W)go(i-W);if(i<N-W)go(i+W);if(x)go(i-1);if(x<W-1)go(i+1)}}
 const lairs=Object.values(BOSS).map(b=>b.at),pins=STONES.concat(SCRAPS);
 const fits=(v,x,y,rid)=>{const f=FOOT[v];if(!f)return false;const [w,h]=f;if(x<4||y<4||x+w>W-4||y+h>H-4)return false;const lv=MH[y*W+x]&3;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Y=y+j,k=Y*W+X,t=map[Y][X];if(t!==0&&t!==10||RES[k]||inCore(X,Y)||MH[k]&12||(MH[k]&3)!==lv||rid!=null&&regId(X,Y)!==rid)return false}
  let reach=0;for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){if(i>=0&&i<w&&j>=0&&j<h)continue;const X=x+i,Y=y+j;if(!OPEN[map[Y][X]])return false;reach|=Z[Y*W+X]}
  if(!reach)return false;
  for(const [bx,by] of lairs)if(bx>x-10&&bx<x+w+9&&by>y-10&&by<y+h+9)return false; // a lair and its decorations stay clear
  for(const p of pins)if(p.x>x-4&&p.x<x+w+3&&p.y>y-4&&p.y<y+h+3)return false; // waystones and lore scraps keep room round them
  return true};
 // v0.14 (QA): every tile within k of a footprint that is not water lies in region rid, so a knight who walks up to it is in that region too
 const inReg=(x,y,w,h,rid,k)=>{if(rid==null)return true;for(let j=-k;j<h+k;j++)for(let i=-k;i<w+k;i++)if(get(x+i,y+j)!==3&&regId(x+i,y+j)!==rid)return false;return true};
 const place=(v,x,y,kind,i,ghost)=>{const [w,h]=FOOT[v],walk=WALKOBJ.has(v);
  if(!ghost)for(let j=0;j<h;j++)for(let q=0;q<w;q++)map[y+j][x+q]=!q&&!j?v:walk||v===58&&(q===1||j===1)?0:40;
  for(let j=-1;j<=h;j++)for(let q=-1;q<=w;q++)RES[(y+j)*W+x+q]=1;
  const e={v,x,y,w,h,kind,i};PLACED.push(e);return e};
 const spiral=(sx,sy,R,ok)=>{for(let r=0;r<=R;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx+=Math.abs(dy)===r?1:2*r)if(ok(sx+dx,sy+dy))return[sx+dx,sy+dy];return null};
 const isRoad=(x,y)=>{const t=get(x,y);return t===4||t===5};
 // outposts: 8-22 tiles from the region's waystone, on its own terrace, as close to a road as it gets, on the side away from the nearest
 // other waystone or outpost and 30+ tiles from every other outpost; the beacon beside the main building
 OUTPOSTS.forEach((o,i)=>{OUT_AT[i]=null;const rid=RK.indexOf(o&&o.reg),st=STONES[rid],v=FOOT[o&&o.style]?o.style:41;if(rid<1||rid>=12||!st){placeMiss.push(o&&o.id);return}
  const [w,h]=FOOT[v],cand=[],oth=STONES.slice(1,12).filter(q=>q!==st).map(q=>[q.x,q.y]).concat(OUT_AT.filter(Boolean).map(q=>[q.x+q.w/2,q.y+q.h/2]));
  const nb=oth.reduce((b,q)=>Math.hypot(q[0]-st.x,q[1]-st.y)<Math.hypot(b[0]-st.x,b[1]-st.y)?q:b,[1e9,1e9]),ux=nb[0]-st.x,uy=nb[1]-st.y,ul=Math.hypot(ux,uy)||1;
  for(let y=st.y-24;y<=st.y+24;y++)for(let x=st.x-24;x<=st.x+24;x++){const d=Math.hypot(x+w/2-st.x-.5,y+h/2-st.y-.5);if(d<8||d>22||!fits(v,x,y,rid)||OUT_AT.some(q=>q&&Math.hypot(q.x+q.w/2-x-w/2,q.y+q.h/2-y-h/2)<30))continue;
   let rd=6;for(let j=-4;j<h+4;j++)for(let q=-4;q<w+4;q++)if(isRoad(x+q,y+j))rd=Math.min(rd,Math.max(q<0?-q:q>=w?q-w+1:0,j<0?-j:j>=h?j-h+1:0));
   cand.push([rd*6+(inReg(x,y,w,h,rid,3)?0:40)+Math.abs(d-13)+((x+w/2-st.x)*ux+(y+h/2-st.y)*uy)/(d*ul)*12+whash(x,y,131)*3,x,y])}
  cand.sort((a,b)=>a[0]-b[0]);
  for(const [,x,y] of cand){const bx=[x-2,x+w+1].find(bx=>fits(48,bx,y+h-2,null));if(bx==null)continue;
   place(v,x,y,'out',i);const dx=x+(w>>1),out=OPEN[map[y+h+1][dx]]&&!RES[(y+h+1)*W+dx];if(out)RES[(y+h+1)*W+dx]=1; // the keeper stands a step out from the door when there is room
   const nx=(dx+.5)*T,ny=(y+h+(out?1:0))*T+(out?8:9),a=OUT_AT[i]={i,x,y,w,h,nx,ny,bx,by:y+h-2,rx:-1,ry:-1};place(48,bx,y+h-2,'beacon',i);
   for(let k=Math.max(0,(o.npc?0:0));k<(o.extra||[]).length&&k<4;k++){const e=o.extra[k];if(!FOOT[e])continue; // extras round the main building, nearest first from a hashed side
    const p=spiral(x+(whash(i,k,7)<.5?-3:w+2),y+h,6,(px,py)=>fits(e,px,py,null)&&!(py<y&&py+FOOT[e][1]>y-4&&px<x+w+1&&px+FOOT[e][0]>x-1));if(p)place(e,p[0],p[1],'extra',i)}
   const r=spiral(Math.floor(nx/T),Math.floor(ny/T),30,isRoad);if(r){a.rx=r[0];a.ry=r[1]}
   break}
  if(!OUT_AT[i])placeMiss.push(o.id)});
 const outs=OUT_AT.filter(Boolean),cen=o=>[o.x+o.w/2,o.y+o.h/2];
 for(const o of outs){const [cx,cy]=cen(o);for(let y=Math.floor(cy-17);y<=cy+17;y++)for(let x=Math.floor(cx-17);x<=cx+17;x++)if(x>=0&&y>=0&&x<W&&y<H&&Math.hypot(x+.5-cx,y+.5-cy)<=17)SAFEM[y*W+x]=1} // 16 tiles and a margin
 // places to discover: 40+ tiles from each other and from the outposts. Landmarks go to their region's middle (the lighthouse to the
 // stretch of sea coast nearest the village); the rest take the first spot that fits in a hashed order of points spread over the region
 const C=RK.map(()=>[]);for(let y=8;y<H-8;y+=5)for(let x=8;x<W-8;x+=5)if(!inCore(x,y)){const r=regId(x,y);if(r&&r<12)C[r].push([x,y,whash(x,y,1301)])}
 C.forEach(c=>c.sort((a,b)=>b[2]-a[2]));
 const taken=outs.map(cen),far=(x,y,w,h)=>taken.every(([a,b])=>Math.hypot(x+w/2-a,y+h/2-b)>=40);
 const wet=(x,y,w,h,k)=>{for(let j=-k;j<h+k;j++)for(let i=-k;i<w+k;i++)if(get(x+i,y+j)===3)return true;return false};
 const sea=(x,y,w,h)=>{for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++)if(get(x+i,y+j)===3&&regId(x+i,y+j)>=12)return true;return false}; // v0.14: the sea or the lake
 const ok=(p,v,x,y,rid)=>fits(v,x,y,rid)&&far(x,y,...FOOT[v])&&(v!==59||wet(x,y,4,2,2))&&(v!==73||sea(x,y,3,4))&&inReg(x,y,...FOOT[v],rid,3);
 const WET=new Set(['sunk_shrine','stuck_wagon']); // v0.14 (QA): these stand by water when the region has a spot for them
 const order=(POIS||[]).map((p,i)=>i).sort((a,b)=>(POIS[b].v>=70)-(POIS[a].v>=70)); // landmarks first
 for(const i of order){const p=POIS[i],v=p&&p.v,rid=RK.indexOf(p&&p.reg);POI_AT[i]=null;if(!FOOT[v]||rid<1||rid>=12){placeMiss.push(p&&p.id);continue}
  const [w,h]=FOOT[v];let at=null;
  if(v===73){const cs=[];for(let y=6;y<H-6;y+=3)for(let x=6;x<W-6;x+=3)if(map[y][x]===3&&regId(x,y)>=12&&[[3,0],[-3,0],[0,3],[0,-3]].some(([a,b])=>get(x+a,y+b)!==3&&regId(x+a,y+b)===rid))cs.push([Math.hypot(x-CX0-67,y-CY0-63),x,y]);
   cs.sort((a,b)=>a[0]-b[0]);for(const [,x,y] of cs.slice(0,400))if(at=spiral(x,y,6,(qx,qy)=>ok(p,v,qx,qy,rid)))break} // v0.14 (QA): the coast of its own region (meadow) nearest the village
  else if(v>=70){const c=C[rid];if(c.length){let sx=0,sy=0;for(const q of c){sx+=q[0];sy+=q[1]}at=spiral(Math.round(sx/c.length),Math.round(sy/c.length),160,(qx,qy)=>ok(p,v,qx,qy,rid))}}
  else{if(WET.has(p.id))for(const [x,y] of C[rid])if(wet(x,y,w,h,2)&&ok(p,v,x,y,rid)){at=[x,y];break}
   if(!at)for(const [x,y] of C[rid])if(ok(p,v,x,y,rid)){at=[x,y];break}}
  if(!at){placeMiss.push(p.id);continue}
  POI_AT[i]=place(v,at[0],at[1],'poi',i,!!p.night);taken.push([at[0]+w/2,at[1]+h/2])}
 const sTxt=pl=>pl.map(([n,dx,dy])=>{const d=Math.round(Math.hypot(dx,dy));return Math.abs(dx)>=Math.abs(dy)?dx<0?`← ${n} ${d}`:`${n} ${d} →`:dy<0?`${n} ${d} ↑`:`${n} ${d} ↓`}).join(' / ');
 // signposts: by the road where each outpost turns off it (the only road crossings outside the village core are in the core itself)
 for(const o of outs){if(o.rx<0||SIGNS.length>=12)continue;const p=spiral(o.rx+Math.sign(o.x+1-o.rx),o.ry+Math.sign(o.y+1-o.ry),6,(x,y)=>fits(49,x,y,null)&&Math.hypot(x-o.bx,y-o.by-1)>=4&&Math.hypot(x+.5-o.nx/T,y+.5-o.ny/T)>=3);if(!p)continue; // clear of the beacon and the door
  const pl=[['Village',CX0+67,CY0+63]].concat(outs.map(q=>[OUTPOSTS[q.i].name,q.x+1,q.y+1])).map(([n,x,y])=>[n,x-p[0],y-p[1]]).sort((a,b)=>Math.hypot(a[1],a[2])-Math.hypot(b[1],b[2])).slice(0,2);
  place(49,p[0],p[1],'sign',SIGNS.length);SIGNS.push({x:p[0],y:p[1],t:sTxt(pl)})}
 // v0.14 (QA): a signpost where each king's road leaves the village, naming the two nearest outposts that way (inside the core, beside the road)
 for(const [px,py,dx,dy] of [[CX0+49,CY0+60,-1,0],[CX0+84,CY0+60,1,0],[CX0+68,CY0+49,0,-1],[CX0+68,CY0+81,0,1]]){
  const p=spiral(px,py,4,(x,y)=>{const t=map[y][x];if(t!==0&&t!==10||RES[y*W+x])return false;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const v=map[y+j][x+i];if(Math.abs(i)<2&&Math.abs(j)<2&&!OPEN[v]||v===1||v===2||v===11||v===12)return false}return true});if(!p)continue; // clear of trees and rocks, so E there still chops and mines
  const os=outs.map(q=>[OUTPOSTS[q.i].name,q.x+1-p[0],q.y+1-p[1]]).sort((a,b)=>Math.hypot(a[1],a[2])-Math.hypot(b[1],b[2])),way=os.filter(([,x,y])=>(x*dx+y*dy)/Math.hypot(x,y)>.34);
  const pl=way.length?way.slice(0,2):os.slice(0,1);if(!pl.length)continue;
  place(49,p[0],p[1],'sign',SIGNS.length);SIGNS.push({x:p[0],y:p[1],t:sTxt(pl)})}
 // monsters inside a safe zone, or on a tile that is now solid, move to the nearest free spot outside every zone (same id, same kind)
 const homes=lairs,free=(x,y)=>x>2&&y>2&&x<W-3&&y<H-3&&OPEN[map[y][x]]&&map[y][x]!==4&&map[y][x]!==5&&!SAFEM[y*W+x]&&Math.hypot(Math.max(CX0+50-x,0,x-CX0-87),Math.max(CY0+50-y,0,y-CY0-80))>=16&&!homes.some(h=>Math.hypot(x-h[0],y-h[1])<7);
 for(const m of mons){if(m.boss)continue;const tx=(m.hx-8)/T,ty=(m.hy-8)/T;if(!SAFEM[ty*W+tx]&&OPEN[map[ty][tx]])continue;const p=spiral(tx,ty,40,free);if(p){m.x=m.hx=p[0]*T+8;m.y=m.hy=p[1]*T+8}}
 // travellers' roads, from the square or an outpost's turn-off to the other end. v0.14 (QA): they keep to the road but step round the outposts,
 // their wagons and keepers, and the Wardens' camps: cheapest path (road 2, open ground 5, +80 next to a footprint or keeper or within 9 of a lair)
 // through a corridor 5 tiles either side of the roads
 const end=id=>{if(id==='village')return(CY0+63)*W+CX0+67;const k=OUTPOSTS.findIndex(o=>o.id===id),o=OUT_AT[k];return o&&o.rx>=0?o.ry*W+o.rx:-1};
 const COR=new Uint8Array(N),AV=new Uint8Array(N),box=(x0,y0,x1,y1,A)=>{for(let y=Math.max(0,y0);y<=Math.min(H-1,y1);y++)A.fill(1,y*W+Math.max(0,x0),y*W+Math.min(W-1,x1)+1)};
 for(let y=5;y<H-5;y++){const r=map[y];for(let x=5;x<W-5;x++)if(r[x]===4||r[x]===5)box(x-5,y-5,x+5,y+5,COR)}
 for(const e of PLACED)box(e.x-1,e.y-2,e.x+e.w,e.y+e.h,AV);for(const o of outs)box((o.nx/T|0)-2,(o.ny/T|0)-2,(o.nx/T|0)+2,(o.ny/T|0)+2,AV);
 const FB=new Uint8Array(N);for(const e of PLACED){box(e.x-1,e.y-1,e.x+e.w,e.y+e.h,FB);if(e.kind==='out')box(e.x-12,e.y-12,e.x+e.w+12,e.y+e.h+12,COR)} // room to walk round an outpost // a tile round every footprint: travellers walk round, not along the wall
 const LA=new Uint8Array(N); // v0.14 (QA): Wardens' camps are walled off for travellers, and a ring round each camp joins the corridor so they can walk round it
 for(const [bx,by] of lairs)for(let y=by-15;y<=by+15;y++)for(let x=bx-15;x<=bx+15;x++){const d=Math.hypot(x-bx,y-by);if(d<=9)AV[y*W+x]=LA[y*W+x]=1;else if(d<=15)COR[y*W+x]=1}
 const hp=(Q,e)=>{Q.push(e);for(let k=Q.length-1;k;){const p=(k-1)>>1;if(Q[p][0]<=e[0])break;Q[k]=Q[p];Q[p]=e;k=p}},
  hq=Q=>{const top=Q[0],l=Q.pop();if(Q.length){Q[0]=l;for(let k=0;;){const a=2*k+1,b=a+1;let m=k;if(a<Q.length&&Q[a][0]<Q[m][0])m=a;if(b<Q.length&&Q[b][0]<Q[m][0])m=b;if(m===k)break;[Q[m],Q[k]]=[Q[k],Q[m]];k=m}}return top};
 (TRAVELLERS||[]).forEach((t,i)=>{const a=end(t&&t.from),b=end(t&&t.to);if(a<0||b<0||a===b){placeMiss.push(t&&t.id);return}
  const ax=a%W,ay=(a/W)|0,bx=b%W,by=(b/W)|0,near=j=>{const x=j%W,y=(j/W)|0;return Math.abs(x-ax)+Math.abs(y-ay)<=6||Math.abs(x-bx)+Math.abs(y-by)<=6};
  const route=()=>{const D=new Map([[a,0]]),P=new Map([[a,-1]]),Q=[[0,a]];
   while(Q.length){const [c,k]=hq(Q);if(k===b)break;if(c>D.get(k))continue;const x=k%W;
    for(const j of [k-W,k+W,x?k-1:-1,x<W-1?k+1:-1]){if(j<0||j>=N||!COR[j])continue;const v=map[(j/W)|0][j%W];if(!OPEN[v])continue;
     const nc=c+(v===4||v===5?2:5)+(AV[j]?80:0)+((LA[j]||FB[j]&&!near(j))?2000:0);if(!D.has(j)||nc<D.get(j)){D.set(j,nc);P.set(j,k);hp(Q,[nc,j])}}}return P};
  const P=route(); // camps and the tile round a footprint cost 2000: walked through only where there is no way round
  if(!P.has(b)){placeMiss.push(t.id);return}const path=[];for(let c=b;c>=0;c=P.get(c))path.push(c);TRAV.push({i,path:path.reverse()})})}
// ---------- v0.14 "Stables, homes, upgrades": the stable and its paddock, Rosk the stablehand, Lantern Row ----------
// Hand-placed last, without rnd(), on village ground that held only grass and flowers: the stable (75, 4x3, art in places_art.js) just above
// the king's road east of the square, a fenced paddock (54) behind it with a gate at the bottom, and eight more plots, p13-p20, in a row
// south of the old ones with a road under their doors. NEWFP lists every tile rectangle this block changed (world_test masks them).
FOOT[75]=[4,3];SOLID.add(75);
const STABLE={x:CX0+79,y:CY0+58,w:4,h:3},NEWFP=[];
{const put=(v,x,y,kind)=>{const [w,h]=FOOT[v];for(let j=0;j<h;j++)for(let i=0;i<w;i++)map[y+j][x+i]=!i&&!j?v:40;PLACED.push({v,x,y,w,h,kind,i:-1});NEWFP.push([x,y,w,h])};
 put(75,STABLE.x,STABLE.y,'stable');
 for(let x=CX0+79;x<=CX0+85;x++)for(const y of [CY0+51,CY0+56])if(y===CY0+51||x<CX0+81||x>CX0+82)put(54,x,y,'fence');
 for(let y=CY0+52;y<=CY0+55;y++)for(const x of [CX0+79,CX0+85])put(54,x,y,'fence');
 NPCS.push({id:'rosk',name:'Rosk the Stablehand',x:(CX0+78.5)*T,y:(CY0+60)*T+9});
 [51,55,59,63,69,73,77,81].forEach((px,k)=>{const p={x:CX0+px,y:CY0+77,id:'p'+(13+k)};PLOTS.push(p);NEWFP.push([p.x,p.y,3,2]);
  for(let y=0;y<2;y++)for(let x=0;x<3;x++){set(p.x+x,p.y+y,6);(pidAt[p.y+y]||(pidAt[p.y+y]={}))[p.x+x]=p.id}});
 road(CX0+51,CY0+79,CX0+85,CY0+79);NEWFP.push([CX0+51,CY0+79,35,1])}
