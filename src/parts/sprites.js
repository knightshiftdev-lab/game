// Knight Shift terrain + nature art: tile(), tree(), rock(), deadtree(), wall(), grave(), tent(), lairObj(), uc_tile() (the Undercroft), minimap.
// Engine note: tile(v,x,y,tx,ty,t) is unchanged; biome lips and grass variants read neighbours through gnd/get, so no new argument is needed.
// Uses R, ctx, T, thash, lights, W, H, map, gnd, get from the game script. Helpers here are prefixed tl_.
const GC=[['#4f8a3a','#5f9c47','#3e7430'],['#7d7a6e','#8e8b7e','#6a675c'],['#4a4046','#5a4e54','#3a3238'],['#3f6a3a','#4b7a44','#33582f'],['#e6edf5','#f6f9fc','#c9d6e6'],['#d9c07a','#e8d59a','#c2a760']]; // grass, stone, ash, dark grass, snow, sand
let tl_t=0; // time of the current frame, set by tile(), read by the object sprites
const tl_OL='#1a1420',tl_SH='#00000055';
const tl_FC=['#f2d74e','#e86a8a','#f5f5f5','#8f6fd6','#e0604e'],tl_FM=['#c08a2e','#ffd97a','#f5b942','#ffd97a','#ffd97a']; // last two stand in for white on snow, yellow on sand
const tl_RB=[['#8e8b7e','#b5b2a3','#55524a'],['#9c998b','#b5b2a3','#55524a'],['#62565c','#7c6f76','#2c2529'],['#6f7a6a','#8f9a88','#2b4a28'],['#8e939e','#f6f9fc','#5e6470'],['#b08a52','#cfaa74','#7a5c34']];
const tl_RK=[['#7f8598','#9aa1b4','#c3c9d8','#5a6075','#6c7286','#3d4256','#c0703a'],['#b78f5c','#cfaa74','#e6cd98','#8a6640','#a07a4c','#5c4226','#93421f']]; // boulder tones: grey, sandstone
// thash's low bits form a checkerboard, so scramble it before picking variations (no visible grid)
function tl_h(tx,ty){let h=thash(tx,ty);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);return(h^h>>>15)>>>0}
function tl_gi(tx,ty){const r=gnd[ty];return r?r[tx]|0:0}
function tl_pv(v){return v===4||v===13||v===15||v===5} // path-like for rims (bridge joins the path)
function tl_wv(v){return v===3||v===5}
// strip along one tile side. s: 0 N, 1 S, 2 W, 3 E; d px in from that edge, w thick, from a along the edge, l long
function tl_s(x,y,s,d,w,a,l,c){if(s<2)R(x+a,y+(s?16-d-w:d),l,w,c);else R(x+(s===3?16-d-w:d),y+a,w,l,c)}

// which ground spills over which at a biome border (higher wins): ash < stone < dark grass < grass < sand < snow
const tl_PR=[3,1,0,2,5,4];
const tl_SP=[['#d7e1ed','#f6f9fc','#dde6f0'],['#ccb26b','#e4cf93','#d0b771']]; // soft speck tones for snow, sand: shade, light, wide patch
function tl_own(v){return v===3||v===5||v===4||v===13||v===15||v===6||v===22||v===28} // tiles that paint their own rim
// dithered lip, 4 px deep, in the colour of a higher-ranked neighbouring ground: 75% / 50% / 25% / one stray pixel
function tl_lip(g,x,y,tx,ty,h){
 const p=tl_PR[g]|0;
 for(let s=0;s<4;s++){
  const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0);if(nx<0||ny<0||nx>=W||ny>=H)continue;
  const n=tl_gi(nx,ny);if(n===g||(tl_PR[n]|0)<p||tl_own(get(nx,ny)))continue;
  const c=(GC[n]||GC[0])[0],o=h>>>(s*5+3)&31;
  for(let i=0;i<16;i+=4){tl_s(x,y,s,0,1,i+(o&1),3,c);tl_s(x,y,s,1,1,i+(o&2),2,c);tl_s(x,y,s,2,1,i+(o+(i>>2)&3),1,c)}
  tl_s(x,y,s,3,1,o>>>1,1,c);
 }
}
// grass breakup: one of four tuft layouts per tile, 15% clover, 5% darker patch; everything comes from the tile hash
function tl_grass(x,y,h,D){
 const L='#6fae52',q=Math.imul(h,0x9e3779b1)>>>0,ax=x+1+(h>>>23&15)%11,ay=y+2+(h>>>27)%11,bx=x+1+(h>>>9&15)%12,by=y+2+(h>>>5&15)%11;
 if((q>>>4&127)<6){const px=x+1+(q>>>11&15)%9,py=y+1+(q>>>15&15)%11;R(px,py+1,6,2,'#457f35');R(px+1,py,4,4,'#457f35')}
 switch(q>>>30){
  case 0:R(ax,ay,1,2,L);R(ax+2,ay,1,2,L);R(ax+1,ay+1,1,1,D);R(bx,by,1,2,D);R(bx+2,by+1,1,2,D);break;
  case 1:R(ax,ay+1,1,2,L);R(ax+2,ay,1,3,L);R(ax+4,ay+1,1,2,L);R(ax+1,ay+3,3,1,D);break;
  case 2:R(ax,ay,1,2,L);R(bx,by,1,2,L);R(ax+3,ay+2,1,1,D);R(bx+2,by+1,1,2,D);break;
  default:R(ax,ay,1,1,L);R(bx,by,2,1,D);
 }
 const r=q>>>19&127;
 if(r<19){ // clover: two trefoils, now and then a white blossom
  const px=x+1+(q>>>26&15)%11,py=y+1+(q>>>22&15)%10,e=q&8?2:0,py2=py+2-e; // e flips which trefoil sits higher
  R(px,py+e+1,3,1,'#2f6b2a');R(px+1,py+e,1,3,'#2f6b2a');R(px+1,py+e+1,1,1,'#7cc05e');
  R(px+3,py2+1,3,1,'#2f6b2a');R(px+4,py2,1,3,'#2f6b2a');R(px+4,py2+1,1,1,'#7cc05e');
  if(r<5)R(px+3,py+2,1,1,'#eef1f8');
 }else if(r<24){R(bx,by+3,2,2,'#8e8b7e');R(bx,by+3,1,1,'#b5b2a3');R(bx,by+5,2,1,D)} // pebble
 else if(r<28){R(bx,by+3,3,1,'#eef1f8');R(bx+1,by+2,1,3,'#eef1f8');R(bx+1,by+3,1,1,'#f5b942')} // daisy
}
// the same idea, quieter, for snow and sand: a few soft specks per tile
function tl_speck(x,y,h,c){
 const q=Math.imul(h,0x9e3779b1)>>>0,ax=x+1+(q>>>8&15)%12,ay=y+1+(q>>>12&15)%13,bx=x+1+(q>>>16&15)%13,by=y+1+(q>>>20&15)%13;
 if((q>>>4&127)<6){const px=x+1+(q>>>24&15)%9;R(px,ay,6,2,c[2]);R(px+1,ay-1,4,4,c[2])}
 switch(q>>>30){
  case 1:R(ax,ay,2,1,c[0]);R(bx,by,1,1,c[0]);break;
  case 2:R(ax,ay,3,1,c[1]);R(ax+1,ay+1,2,1,c[0]);break;
  case 3:R(ax,ay,1,1,c[0]);R(ax+1,ay+1,1,1,c[0]);R(bx,by,2,1,c[1]);
 }
}
// region extras ride on the existing per-tile roll m: Darkwood lantern-cap mushrooms (they glow at night), Swamp reed clumps,
// Ruins broken pillars and rubble, Ashlands scorch marks; v is the map tile, so only open ground (v 0) lets a mushroom cast light
function tl_ground(g,x,y,tx,ty,h,v){
 const c=GC[g]||GC[0],k=h>>>16&7,m=h>>>19&15;
 R(x,y,T,T,c[0]);
 if(k<5){const px=x+(h&15)%11,py=y+(h>>>4&15)%13;R(px,py,4,1,c[1]);R(px+1,py+1,4,1,c[1])}
 if(k>1){const px=x+(h>>>8&15)%12,py=y+(h>>>12&15)%13+1;R(px+1,py,3,1,c[2]);R(px,py+1,3,1,c[2])}
 if(dc_on&&v!==1&&v!==11&&v!==10){const k=DC[ty*W+tx]||dc_k(tx,ty);if(k>1&&k<8)dc_under(k,x,y,tx,ty,h,g)} // v0.17: mud, paving, cracks
 const mt=(g===1||g===4)&&REGM[ty*W+tx]===7;
 if(v>=8&&v<=10){tl_lip(g,x,y,tx,ty,h);if(mt)tl_mtn(x,y,tx,ty,h,g);return}
 const px=x+1+(h>>>23&15)%12,py=y+2+(h>>>27)%11;
 if(g===0)tl_grass(x,y,h,c[2]);
 else if(g===1){ // stone: branching cracks, pebble scatter, gravel, lichen, a flat slab; kept inside the tile
  const qx=x+2+(h>>>23&7),qy=y+3+(h>>>27&7),D='#55524a',L='#9c998b';
  if(m<3){R(qx,qy,3,1,D);R(qx+2,qy+1,1,2,D);R(qx+3,qy+3,3,1,D);R(qx+3,qy+2,1,1,L);R(qx+5,qy+4,1,1,D);R(qx-1,qy-1,1,1,D)}
  else if(m<6){R(qx,qy,2,1,'#b5b2a3');R(qx,qy+1,2,1,D);R(qx+4,qy+3,1,1,L);R(qx+4,qy+4,1,1,D);R(qx-1,qy+4,1,1,L);R(qx+5,qy,1,1,D)}
  else if(m<8){R(qx,qy,1,1,D);R(qx+2,qy+1,1,1,L);R(qx+1,qy+3,1,1,D);R(qx+4,qy+2,1,1,D)}
  else if(m<9){R(qx,qy+1,3,2,'#6f7a5a');R(qx+1,qy,2,1,'#808c64');R(qx+3,qy+2,1,1,'#5f6a4a')}
  else if(m<10){R(qx-1,qy,6,3,'#8e8b7e');R(qx-1,qy,6,1,'#9c998b');R(qx-1,qy+3,6,1,'#6a675c');R(qx+2,qy+1,1,2,'#6a675c')}
 }else if(g===2){
  if(m<3){R(px,py,3,1,'#7a1f10');R(px+2,py+1,1,2,'#7a1f10');R(px+3,py+2,1,1,'#7a1f10');R(px+1,py,1,1,Math.sin(tl_t*2+h%7)>.3?'#ff7a2a':'#c8421c')}
  else if(m<6){const qx=x+2+(h>>>23&7),qy=y+3+(h>>>27&7); // scorch mark: char ring, black heart, one ember still breathing
   R(qx-1,qy+2,9,1,'#3a3238');R(qx,qy+1,7,3,'#3a3238');R(qx+1,qy,5,5,'#3a3238');R(qx+1,qy+1,5,3,'#2c2529');R(qx+2,qy+2,3,1,'#1e181c');R(qx+3+(h&1),qy+2,1,1,Math.sin(tl_t*1.7+h%5)>.2?'#c8421c':'#7a1f10')}
  else if(m<9){R(px,py,1,1,'#2c2529');R(px+2,py+2,2,1,'#2c2529');R(px+3,py,1,1,'#6e6068')}
 }else if(g===3){
  const rg=m<8?region(tx,ty):'';
  if(rg==='dark'&&m<2){ // lantern-cap mushrooms
   R(px,py+2,1,2,'#e8dcc0');R(px-1,py,3,2,'#f5b942');R(px-1,py,2,1,'#ffd97a');R(px+1,py+1,1,1,'#c08a2e');
   R(px+3,py+3,1,1,'#e8dcc0');R(px+2,py+2,3,1,'#ffb347');R(px+3,py+2,1,1,'#ffe9a8');
   if(v===0)lights.push([px+1,py+1]);
  }else if(rg==='swamp'&&m<5){ // reed clump, heads nodding in the wind
   const s=Math.sin(tl_t*1.5+(h&7))>.4?1:0;
   R(px-1,py+5,7,1,'#2c5078');R(px,py,1,5,'#5f9c47');R(px+2,py-1,1,6,'#4b7a44');R(px+4,py+1,1,4,'#5f9c47');
   R(px+2+s,py-3,1,3,'#6b4420');R(px+s,py-1,1,2,'#8a5a2b');
  }else if(rg==='ruins'&&m<4){
   if(m<2){const qx=x+2+(h>>>23&7),qy=y+3+(h>>>27&7); // broken pillar stub with a fallen chunk
    R(qx-1,qy+5,7,2,'#33582f');R(qx,qy,5,6,'#8e8b7e');R(qx,qy,1,6,'#b5b2a3');R(qx+4,qy,1,6,'#6a675c');R(qx+2,qy+1,1,5,'#7d7a6e');
    R(qx,qy-1,2,1,'#b5b2a3');R(qx+3,qy-2,2,2,'#8e8b7e');R(qx-1,qy+5,7,1,'#6a675c');R(qx+5,qy+4,2,2,'#9c998b')}
   else{R(px,py,2,2,'#8e8b7e');R(px,py,1,1,'#b5b2a3');R(px+3,py+2,3,1,'#6a675c');R(px+4,py+1,1,1,'#9c998b')}
  }
  else if(m<3){R(px,py,1,4,'#5f9c47');R(px+2,py+1,1,3,'#4b7a44');R(px+3,py-1,1,5,'#5f9c47');R(px+3,py-1,1,2,'#6b4420')}
  else if(m<6){R(px,py,4,1,'#4a4530');R(px-1,py+1,5,2,'#4a4530');R(px,py+1,2,1,'#5d573c')}
  else if(m<8){R(px-1,py+1,5,2,'#2c5078');R(px,py,3,1,'#2c5078');R(px,py+1,2,1,'#3b74b4')}
 }else if(g===4){ // snow: drift, dry grass poking through, ice glint
  tl_speck(x,y,h,tl_SP[0]);
  if(m<4){R(px,py,3,1,c[1]);R(px-1,py+1,5,1,c[1]);R(px,py+2,4,1,c[2])}
  else if(m<6){R(px,py+1,1,2,'#a89a58');R(px+1,py,1,3,'#8a7c44');R(px+3,py+1,1,2,'#a89a58');R(px,py+3,4,1,c[2])}
  else if(m<8){R(px,py,1,1,Math.sin(tl_t*3+h%11)>.6?'#ffffff':'#9cc4ee');R(px+2,py+2,1,1,'#b9d4ee')}
 }else{ // sand: long dune crests across the desert, wind ripples, pebbles, dry shrub, bleached bone
  if(!tl_dune(x,y,c))tl_speck(x,y,h,tl_SP[1]);
  if(m<5){R(px-1,py,4,1,c[2]);R(px+1,py+1,3,1,c[2])}
  if(m<2){const qx=x+2+(h>>>9&15)%11,qy=y+3+(h>>>5&15)%10;R(qx-1,qy,4,1,c[2]);R(qx+1,qy+1,3,1,c[2])}
  else if(m===5||m===6){R(px,py,2,1,'#9c998b');R(px,py+1,2,1,'#8f744c');R(px+3,py+2,1,1,'#8f744c')}
  else if(m===7){R(px+1,py+1,1,3,'#6b4420');R(px,py,1,2,'#8a6a3a');R(px+2,py,1,2,'#8a6a3a');R(px+3,py+1,1,1,'#7d8a4a');R(px,py+4,3,1,c[2])}
  else if(m===8&&h&1){R(px,py+1,3,1,'#f3ecd8');R(px-1,py,1,3,'#f3ecd8');R(px+3,py,1,3,'#f3ecd8');R(px,py+2,3,1,c[2])}
 }
 if(v===0&&(g===0||g===3)&&(h>>>3&7)<3){const a=get(tx-1,ty),b=get(tx+1,ty),u=get(tx,ty-1);if(a===1||a===11||b===1||b===11||u===1||u===11)tl_under(x,y,h,g)}
 tl_lip(g,x,y,tx,ty,h);if(mt)tl_mtn(x,y,tx,ty,h,g);
}
// ---------- v0.9 Troll Mountains: terraces (MH from world.js: bits 0-1 level, 4 scree, 8 face, 16 snow), cliff faces, scree ----------
// rims on the higher tile (lit crest on the north and west, shaded side on the east), shadows on the lower tile (under a face, east of a
// plateau), and loose stones where a terrace steps down without a cliff
const tl_TN=['#1a14202e','#1a14200c','#fff8e618','#fff8e636']; // terrace tint by level: the low ground a shade darker, high terraces lighter
function tl_mtn(x,y,tx,ty,h,g){
 const i=ty*W+tx,m=MH[i],l=m&3,n=REGM[i-W]===7?MH[i-W]&3:l,s=REGM[i+W]===7?MH[i+W]&3:l,w=REGM[i-1]===7?MH[i-1]&3:l,e=REGM[i+1]===7?MH[i+1]&3:l; // the range's edge is no step
 if(g===1)R(x,y,T,T,tl_TN[l]);
 if(n>l){if(get(tx,ty-1)===28)tl_cfoot(x,y,tx,ty,h,n-l); // v0.10: the face goes on down into this tile
  else if(MH[i-W]&4)tl_scree(x,y-8,h>>>5,1)}
 if(w>l)R(x,y,2,T,'#00000026');
 if(n<l)for(let k=0;k<16;k+=4){const o=h>>>k&1;R(x+k,y+o,4,1,'#c3c0b1');R(x+k,y+o+1,4,1,'#a5a294')} // crest, wavering a pixel
 if(w<l)for(let k=0;k<16;k+=4){const o=h>>>(k+1)&1;R(x+o,y+k,1,4,'#bdbaab');R(x+o+1,y+k,1,4,'#9c998b')}
 if(e<l)for(let k=0;k<16;k+=4){const o=h>>>(k+2)&1;R(x+14-o,y+k,2+o,4,'#55524a');R(x+13-o,y+k,1,4,'#a5a294')}
 if(s<l){if(m&4)tl_scree(x,y+4,h,0);else{R(x,y+13,T,1,'#bdbaab');R(x,y+14,T,2,'#5a574e')}}
}
// scree: a band of loose stones 8 px deep from y, lit tops and dark undersides; top: the spill into the tile under a slope (sparser)
function tl_scree(x,y,h,top){
 const y0=top?y+8:y;if(!top){R(x,y0+2,T,6,'#00000012');R(x,y0+1,T,1,'#a9a697')}
 for(let k=0;k<(top?4:8);k++){const px=x+(h>>>(k*3)&15)%15,py=y0+(top?(h>>>(k*2+9)&3):1+(h>>>(k*2+9)&7)%7),c=k%3;
  R(px,py,c?2:3,1,'#b3b0a1');R(px,py+1,c?2:3,1,'#5f5c52');if(!c)R(px+1,py,1,1,'#cfccbc')}
}
// cliff face (tile 28), v0.10: the terrace's ground at the top, an uneven lit lip with a dark overhang under it, then the wall: a lit band
// darkening towards the foot, rock grain in world space (so it runs on into the foot below) and two short cracks. The face carries on into
// the tile below (tl_cfoot: 6 px, 10 px under a drop of two terraces), so a cliff reads taller than one tile. The ends of a run round off.
const tl_FR=['#2e2a26','#4a453e','#6a6357','#665f54','#615a50','#5c564c','#575148','#524c44','#4d4840','#49443d','#45403a','#413c36'],
 tl_FF=['#3d3833','#39352f','#35312c','#312d29','#2d2a26','#2a2723','#272421','#24221f','#22201d','#201e1b'];
function tl_grain(x,tx,y,n){for(let i=0;i<3;i++){const X=x+1+(tl_h(tx*3+i,77)&15)%14;R(X,y,1,n,'#34302b');R(X-1,y+1,1,n-2,'#5f584e')}}
function tl_cliff(x,y,tx,ty,h){
 const g=tl_gi(tx,ty),G=GC[g]||GC[0],sn=g===4,l=MH[ty*W+tx]&3,we=get(tx-1,ty)!==28&&get(tx-1,ty+1)!==28,ee=get(tx+1,ty)!==28&&get(tx+1,ty+1)!==28; // a run that steps down to a face below joins it with no end cap
 R(x,y,T,4,G[0]);if(!sn)R(x,y,T,4,tl_TN[l]);
 for(let r=0;r<12;r++)R(x,y+4+r,T,1,tl_FR[r]);
 tl_grain(x,tx,y+6,10);
 for(let k=0;k<2;k++){const q=h>>>(k*7+3),cx=x+2+(q&15)%12,cy=y+7+(q>>>4&3);R(cx,cy,1,4,'#2e2a26');R(cx+1,cy+3,2,1,'#2e2a26');R(cx-1,cy+1,1,2,'#7a7366')}
 for(let k=0;k<16;k+=2){const X=x+k,v=Math.sin(X*.37)+Math.sin(X*.13+ty*1.7),d=v>.7?4:v<-.7?2:3; // the lip: ground overhanging in a slow wave that runs on from tile to tile
  if(d>3)R(X,y+4,2,1,sn?'#f6f9fc':G[0]);R(X,y+d,2,1,sn?'#ffffff':'#d6d0bf');R(X,y+d+1,2,1,sn?'#c9d6e6':'#948e80')}
 if(we){R(x,y+6,1,10,'#857f72');R(x,y+3,2,3,G[0])}
 if(ee){R(x+15,y+5,1,11,'#1e1c19');R(x+14,y+3,2,3,G[0])}
}
// the foot of a cliff in the tile under it: the face carrying on down, darker, then fallen grit and a soft shadow on the ground. d: terraces dropped
function tl_cfoot(x,y,tx,ty,h,d){
 const k=d>1?10:6;
 for(let r=0;r<k;r++)R(x,y+r,T,1,tl_FF[r*10/k|0]);
 tl_grain(x,tx,y,k-1);
 R(x,y+k,T,2,'#00000038');R(x,y+k+2,T,1,'#0000001c');
 R(x+(h&7),y+k-1,4,1,'#5f5a52');R(x+8+(h>>>3&7)%7,y+k-1,3,1,'#55504a');R(x+2+(h>>>6&7),y+k,2,1,'#8e8b7e');R(x+9+(h>>>9&3),y+k+1,1,1,'#8e8b7e');
 if(get(tx-1,ty-1)!==28)R(x,y,1,k-1,'#6a645a');if(get(tx+1,ty-1)!==28)R(x+15,y,1,k,'#1e1c19');
}
// dune crest: one wavy line every 72 px of world height, sampled per half tile; lit crest, shaded lee side under it
function tl_dune(x,y,c){
 let n=0;
 for(let i=0;i<16;i+=8){const X=x+i+4,f=y-2+((6*Math.sin(X*.021)+3*Math.sin(X*.053+1)+302-y)%72+72)%72|0; // the crest may sit 2 px up in the tile above
  if(f<y+16){if(f>=y)R(x+i,f,8,1,c[1]);const a=f<y-1?y:f+1,b=f+3>y+16?y+16:f+3;R(x+i,a,8,b-a,c[2]);n++}}
 return n;
}
// undergrowth beside trees: a fern or a low berry bush
function tl_under(x,y,h,g){
 const qx=x+4+(h>>>9&7),qy=y+4+(h>>>12&7),D=g===4?'#4b7a44':'#2f6b2a';
 if(h&1){R(qx,qy+2,1,3,D);R(qx-2,qy+1,2,1,'#3a7d33');R(qx+1,qy,2,1,'#3a7d33');R(qx-3,qy+3,2,1,D);R(qx+1,qy+3,3,1,D);R(qx-1,qy-1,1,2,'#58a14a')}
 else{R(qx-1,qy+4,7,1,'#00000030');R(qx,qy+1,6,3,'#245a22');R(qx+1,qy,4,3,'#3a7d33');R(qx+1,qy,2,1,'#58a14a');R(qx+4,qy+2,1,1,h&2?'#c03a3a':'#eef1f8')}
}
// road: soft edges where the neighbouring ground spills over in the same dither as the biome lips (tl_lip), wheel ruts on
// straight runs, now and then a pebble or a half-buried stone. n: sides that are not path, bits 1 N 2 S 4 W 8 E (= tl_s side)
function tl_road(x,y,tx,ty,h){
 const D='#8f744c',M='#a3865a',L='#c9ad7c';
 R(x,y,T,T,'#b89a6a');
 R(x+2+(h&7),y+3+(h>>>3&7),3,1,(h>>>11&1)?M:L);
 const n=(tl_pv(get(tx,ty-1))?0:1)|(tl_pv(get(tx,ty+1))?0:2)|(tl_pv(get(tx-1,ty))?0:4)|(tl_pv(get(tx+1,ty))?0:8),a=h>>>22&3;
 if(n===3&&h>>>20&3){R(x,y+5,16-a*3,1,M);R(x+a*2,y+10,16-a*2,1,M)} // ruts, broken on one tile in four
 else if(n===12&&h>>>20&3){R(x+5,y,1,16-a*3,M);R(x+10,y+a*2,1,16-a*2,M)}
 if(MH[ty*W+tx]&8&&!(n&3)){for(let k=2;k<16;k+=5){R(x+2,y+k,12,1,'#c9ad7c');R(x+2,y+k+1,12,2,'#8f744c')}R(x+1,y,1,T,'#8f744c');R(x+14,y,1,T,'#8f744c')} // a ramp cut through a cliff: steps
 const r=h>>>12&7,px=x+4+(h>>>14&7),py=y+4+(h>>>17&7);
 if(r===0){R(px,py,2,1,L);R(px,py+1,2,1,D)}
 else if(r===1){R(px,py,3,2,'#9c998b');R(px,py,2,1,'#b5b2a3');R(px,py+2,3,1,D)}
 for(let s=0;s<4;s++){
  if(!(n>>s&1))continue;
  const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0),v=get(nx,ny);
  if(v===3||v===6||v===22){tl_s(x,y,s,0,1,0,16,D);continue} // water, plots and lava paint their own rim
  const c=(GC[tl_gi(nx,ny)]||GC[0])[0],o=h>>>(s*5+3)&31;
  // the lip's dither, cheaper than tl_lip: a full row with two road pixels left open, then thinning runs deeper in
  tl_s(x,y,s,0,1,0,16,c);tl_s(x,y,s,0,1,2+(o&3),1,'#b89a6a');tl_s(x,y,s,0,1,10+(o>>>2&3),1,'#b89a6a');
  for(let i=0;i<16;i+=8){tl_s(x,y,s,1,1,i+(o>>>1&3),3,c);tl_s(x,y,s,2,1,i+5-(o>>>3&1)*2,1,c)}
  tl_s(x,y,s,2,1,(o>>>2)+5,1,D); // one worn dark pixel where the grass stops
 }
 for(let k=0;k<4;k++){ // inner corners: the lip turns the corner with the path
  if(n>>(k>>1)&1||n>>(2+(k&1))&1)continue;
  const v=get(tx+(k&1?1:-1),ty+(k&2?1:-1));if(tl_pv(v)||v===3||v===6||v===22)continue;
  const c=(GC[tl_gi(tx+(k&1?1:-1),ty+(k&2?1:-1))]||GC[0])[0];tl_q(x,y,k,0,0,2,1,c);tl_q(x,y,k,0,1,1,1,c);
 }
}
// ---------- liquids: water and lava share one shore autotile ----------
// rim, line, shallow, bright, foam: open water, water under a snow bank (still ice), lava (dark crust, cooling crust, dark melt, glow)
const tl_LQ=[['#1f4a7c','#5b8fd0','#3b74b4','#eef1f8','#9cc4ee'],['#7f9cbc','#cfe6f7','#5b8fd0','#f6f9fc','#cfe6f7'],['#2c2026','#7a1f10','#9e3016','#ffb347','#ff7a2a']];
function tl_same(o,v){return o===22?v===22:v===3||v===5} // a bridge keeps the water under it
function tl_nb(o,tx,ty){return(tl_same(o,get(tx,ty-1))?0:1)|(tl_same(o,get(tx,ty+1))?0:2)|(tl_same(o,get(tx-1,ty))?0:4)|(tl_same(o,get(tx+1,ty))?0:8)}
function tl_lc(nx,ny){const v=get(nx,ny);return tl_pv(v)?'#b89a6a':v===6?'#7a5a36':(GC[tl_gi(nx,ny)]||GC[0])[0]} // colour of the bank
function tl_bk(tx,ty){for(let s=0;s<4;s++){const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0);if(!tl_pv(get(nx,ny)))return nx+ny*W}return tx+(ty-1)*W} // a bank tile that is not path
// rect dx,dy in from corner k (bit 0 right, bit 1 bottom)
function tl_q(x,y,k,dx,dy,w,h,c){R(k&1?x+16-dx-w:x+dx,k&2?y+16-dy-h:y+dy,w,h,c)}
// outer corners (land on both sides) round off with radius 5; inner corners (land only on the diagonal) get a 1 px notch
// that joins the two neighbours' rims. The straight strips of both sides are already drawn underneath.
function tl_corners(x,y,tx,ty,o,n){
 for(let k=0;k<4;k++){
  const a=n>>(k>>1)&1,b=n>>(2+(k&1))&1,ny=ty+(k&2?1:-1),nx=tx+(k&1?1:-1);
  if(a&&b){const G=tl_lc(tx,ny),P=tl_LQ[o===22?2:tl_gi(tx,ny)===4?1:0],F1=dc_on&&P===tl_LQ[0]?'#9cc4ee':P[1];
   tl_q(x,y,k,0,0,5,1,G);tl_q(x,y,k,0,1,3,1,G);tl_q(x,y,k,0,2,2,1,G);tl_q(x,y,k,0,3,1,2,G);
   tl_q(x,y,k,3,1,2,1,P[0]);tl_q(x,y,k,2,2,1,1,P[0]);tl_q(x,y,k,1,3,1,2,P[0]);
   tl_q(x,y,k,3,2,2,1,F1);tl_q(x,y,k,2,3,1,2,F1);
  }else if(!a&&!b&&!tl_same(o,get(nx,ny))){const P=tl_LQ[o===22?2:tl_gi(nx,ny)===4?1:0],F1=dc_on&&P===tl_LQ[0]?'#9cc4ee':P[1];
   tl_q(x,y,k,0,0,1,1,tl_lc(nx,ny));tl_q(x,y,k,1,0,1,1,P[0]);tl_q(x,y,k,0,1,1,1,P[0]);
   tl_q(x,y,k,2,0,1,1,F1);tl_q(x,y,k,1,1,1,1,F1);tl_q(x,y,k,0,2,1,1,F1);
  }
 }
}
// a liquid tile with land on all four sides is a rounded pool (one of four sizes/placements) in the bank's ground:
// an oval from three rects at X,Y w×e, then the same oval inset by one (line ring) and by two (body)
function tl_pool(x,y,tx,ty,h,t,o){
 const b=tl_bk(tx,ty),bx=b%W,by=(b-bx)/W,P=tl_LQ[o===22?2:tl_gi(bx,by)===4?1:0],w=14-(h>>>9&1)*2,e=12-(h>>>10&1)*2,X=x+1+(h>>>11&1)*(14-w),Y=y+2+(h>>>12&1)*(12-e);
 R(x,y,T,T,tl_lc(bx,by));
 R(X+3,Y,w-6,e,P[0]);R(X+1,Y+1,w-2,e-2,P[0]);R(X,Y+3,w,e-6,P[0]);
 R(X+3,Y+1,w-6,e-2,P[o===22?1:2]);R(X+2,Y+2,w-4,e-4,P[o===22?1:2]);R(X+1,Y+3,w-2,e-6,P[o===22?1:2]);
 if(o===22){ // lava: cooling crust ring with two glowing cracks, molten heart, a bubble
  R(X+3,Y+2,w-6,e-4,'#c8421c');R(X+2,Y+3,w-4,e-6,'#c8421c');R(X+3,Y+3,w-7,e-6,'#ff7a2a');R(X+4,Y+4,w-9,e-8,'#ffb347');
  const q=Math.floor(t*2+(h&7))&3;R(X+5+(q>>1),Y+4,2,1,'#ffd97a');
  R(X+1+(h&1)*(w-3),Y+4+(h>>>1&1),1,1,q===1?'#ffd97a':'#ff7a2a');R(X+4+(h>>>3&3),Y+1+(h>>>5&1)*(e-3),1,1,q===3?'#ffd97a':'#ff7a2a');
  const ph=(t*1.1+(h>>>20&31)/32)%1;if(ph<.6){const qx=X+4+(h>>>13&3),qy=Y+e-5-(ph>.3);R(qx,qy,1,1,'#ffb347');R(qx,qy+1,1,1,'#7a1f10')}
  if(thash(tx,ty)%3===0)lights.push([x+8,y+8]);
  return;
 }
 R(X+3,Y+2,w-6,e-4,'#2d5f9a');R(X+2,Y+3,w-4,e-6,'#2d5f9a');
 const k=(t*2.2+tx*.8|0)&3;
 R(X+3,Y+e-2,w-6,1,o===3&&P!==tl_LQ[0]?P[1]:k===3?P[3]:P[4]); // light where the far bank meets the water
 R(X+3+(h>>>13&3),Y+3+(h>>>15&1)*2,3,1,P===tl_LQ[0]?tl_WS[(t*1.7+(h>>>5&7)*.5|0)&3]:P[3]);
}
// water: deep base, a slow per-tile shimmer (three dashes at fixed spots that fade in and out on their own beat), and on shores
// a dark rim, a light line and a foam crest that rolls in towards the bank in three steps and breaks white; the beat runs
// along the shore so the waves travel. Under a snow bank the shore is a still ice shelf instead.
const tl_WS=['#2d5f9a','#3b74b4','#5b8fd0','#3b74b4'];
// v0.9/v0.10: shores that run on a slant are cut along one straight line instead of stepping round each tile. The line goes through the
// coast's inner corners: 45° (one tile across per tile down) cuts a corner tile corner to corner; a 2-step slant (two across per one down,
// or one across per two down) runs across the corner tile and its straight neighbour, half a tile per tile. k: the land corner (as tl_q);
// the land covers c(j)=a-b*j px of row j counted from that corner.
const tl_DK={5:0,9:1,6:2,10:3},tl_BG=[0,1,2,2],tl_SN=new Float32Array(17).map((_,i)=>Math.sin(Math.PI*i/16)); // bulge size by hash, bulge profile (0 at both tile ends)
function tl_wcut(x,y,tx,ty,t,k,a,b,G){
 const q=(t*2.2+(tx+ty)*.8|0)&3,d=q<3?3-q:1,fc=q===2?'#eef1f8':'#9cc4ee',A=b===1?tl_BG[tl_h(tx,ty)>>>20&3]:0; // 45° shores bulge a little
 R(x,y,T,T,dc_on?'#3b74b4':'#2d5f9a');
 for(let j=0;j<16;j++){const v=a-b*j+A*tl_SN[j];if(v<=0)break;const c=v>16?16:Math.round(v),nx=a-b*(j+1)+A*tl_SN[j+1],n=nx>16?16:nx<0?0:Math.round(nx),w=c-n>1?c-n:1;
  if(c)tl_q(x,y,k,0,j,c,1,G);if(c>=16)continue;
  tl_q(x,y,k,c,j,Math.min(w,16-c),1,'#1f4a7c');const e=c+w;
  if(e<16)tl_q(x,y,k,e,j,1,1,dc_on?'#9cc4ee':'#5b8fd0');if(e<15)tl_q(x,y,k,e+1,j,Math.min(2,15-e),1,'#3b74b4');
  if((j+q)&1&&e+d<16)tl_q(x,y,k,e+d,j,1,1,fc)}
 R(x+6,y+8,3,1,tl_WS[(t*1.7+tx*.5|0)&3]);
}
// how the outer-corner water tile tx,ty with land sides n is cut: -1 rounded, else k*4 + 1 (45°), 2 (2-step, shallow), 3 (2-step, steep)
function tl_wk(tx,ty,n){
 const k=tl_DK[n];if(k===undefined)return -1;
 const sx=k&1?-1:1,sy=k&2?-1:1;
 if(tl_gi(tx,ty-sy)===4||tl_gi(tx-sx,ty)===4)return -1; // under a snow bank the shore stays an ice shelf
 if(tl_same(3,get(tx+sx,ty-sy))||tl_same(3,get(tx-sx,ty+sy)))return k*4+1;
 const sh=tl_same(3,get(tx+2*sx,ty-sy)),st=tl_same(3,get(tx-sx,ty+2*sy));
 return sh!==st?k*4+(sh?2:3):-1;
}
function tl_water(x,y,tx,ty,h,t){
 const n=tl_nb(3,tx,ty);if(n===15)return tl_pool(x,y,tx,ty,h,t,3);
 const wk=tl_wk(tx,ty,n);
 if(wk>=0){const k=wk>>2,m=wk&3;return tl_wcut(x,y,tx,ty,t,k,m===1?15:m===2?32:16,m===1?1:m===2?2:.5,tl_lc(tx,ty+(k&2?1:-1)))}
 if(n===1||n===2){for(let e=-1;e<=1;e+=2){const N=n|(e<0?4:8),c=tl_same(3,get(tx+e,ty))&&tl_nb(3,tx+e,ty)===N?tl_wk(tx+e,ty,N):-1;if(c>=0&&(c&3)===2)return tl_wcut(x,y,tx,ty,t,c>>2,16,2,tl_lc(tx,ty+(n===2?1:-1)))}} // second half of a shallow slant
 if(n===4||n===8){for(let e=-1;e<=1;e+=2){const N=n|(e<0?1:2),c=tl_same(3,get(tx,ty+e))&&tl_nb(3,tx,ty+e)===N?tl_wk(tx,ty+e,N):-1;if(c>=0&&(c&3)===3)return tl_wcut(x,y,tx,ty,t,c>>2,8,.5,tl_lc(tx+(n===8?1:-1),ty))}} // second half of a steep slant
 const F='#9cc4ee',Wf='#eef1f8';
 R(x,y,T,T,dc_on&&n?'#3b74b4':'#2d5f9a'); // v0.17: shore tiles are lighter shallows
 R(x+1+(h&7),y+2+(h>>>3&3),4,1,tl_WS[(t*1.7+(h>>>5&7)*.5|0)&3]);
 R(x+3+(h>>>8&7),y+9+(h>>>11&3),3,1,tl_WS[(t*1.4+(h>>>13&7)*.5+2|0)&3]);
 R(x+1+(h>>>16&7),y+6+(h>>>19&1),2,1,'#3b74b4');
 for(let s=0;s<4;s++){
  if(!(n>>s&1))continue;
  const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0),hs=h>>>(s*4+16)&15;
  if(tl_gi(nx,ny)===4){const P=tl_LQ[1];tl_s(x,y,s,0,3,0,16,P[2]);tl_s(x,y,s,0,1,0,16,P[0]);tl_s(x,y,s,1,1,0,16,P[1]);tl_s(x,y,s,2,1,1+(hs&3),5,P[1]);tl_s(x,y,s,2,1,9+(hs>>>2),3,P[3]);continue}
  const k=(t*2.2+(s<2?tx:ty)*.8+s|0)&3,d=k<3?3-k:1,c=k===2?Wf:F;
  tl_s(x,y,s,0,3,0,16,'#3b74b4');tl_s(x,y,s,0,1,0,16,'#1f4a7c');tl_s(x,y,s,1,1,0,16,dc_on?F:'#5b8fd0');tl_s(x,y,s,1,1,hs&7,5+(hs>>>2&3)*2,k===3?Wf:F);
  tl_s(x,y,s,1+d,1,1+(hs&3),5,c);tl_s(x,y,s,1+d+(k===0),1,9+(hs>>>2),k===3?2:4,c);
  const A=tl_BG[h>>>(s*2+1)&3];if(A){const G=tl_lc(nx,ny);for(let i=2;i<14;i+=2){const b=Math.round(A*tl_SN[i+1]);if(!b)continue; // v0.10: the bank bulges a little, so a long shore is not ruler-straight
   tl_s(x,y,s,0,b,i,2,G);tl_s(x,y,s,b,1,i,2,'#1f4a7c');tl_s(x,y,s,b+1,1,i,2,dc_on?F:'#5b8fd0');if(i&2)tl_s(x,y,s,b+1+d,1,i,1,c)}}
 }
 tl_corners(x,y,tx,ty,3,n);
 const k=(Math.floor(t*2)+(h>>>8))%29; // occasional two-frame sparkle
 if(k<2){const px=x+4+(h>>>4&7),py=y+4+(h>>>12&7);if(k){R(px-1,py,3,1,F);R(px,py-1,1,3,F)}R(px,py,1,1,'#eef1f8')}
}
// shortcut: planks and rails assume east-west travel (every road crosses water that way); add a rotated variant if a north-south bridge appears
function tl_bridge(x,y){
 R(x,y,T,T,'#2d5f9a');R(x,y+15,T,1,'#1f4a7c');
 R(x,y+3,T,12,'#4a2f17');
 for(let i=0;i<T;i+=4){R(x+i,y+4,3,8,'#8a5a2b');R(x+i,y+4,1,8,'#a8743c');R(x+i+1,y+(i&4?5:10),1,1,'#3a2412')}
 R(x,y+1,T,2,'#a8743c');R(x,y+1,T,1,'#c9955a');
 R(x,y+12,T,2,'#a8743c');R(x,y+12,T,1,'#c9955a');
 R(x+3,y,2,3,'#6b4420');R(x+11,y,2,3,'#6b4420');R(x+3,y+11,2,3,'#6b4420');R(x+11,y+11,2,3,'#6b4420');
}
function tl_plot(x,y,tx,ty,h){
 R(x,y,T,T,'#7a5a36');
 for(let i=1;i<T;i+=4){R(x,y+i,T,1,'#8f6c44');R(x,y+i+1,T,1,'#5c4226')}
 R(x+2+(h&7),y+1+(h>>>3&3)*4,3,2,'#7a5a36');
 for(let s=0;s<4;s++){
  if(get(tx+(s===3)-(s===2),ty+(s===1)-(s===0))===6)continue;
  tl_s(x,y,s,s&1?2:1,1,0,16,'#d8c79a');tl_s(x,y,s,s&1?1:2,1,0,16,'#4a2f17'); // rope with its shadow below/right
 }
 for(let s=0;s<2;s++){ // posts along the north and south edges, plus the east corners
  if(get(tx,ty+(s?1:-1))===6)continue;
  const py=y+(s?11:0);
  R(x,py,2,4,'#6b4420');R(x,py,2,1,'#c9955a');
  if(get(tx+1,ty)!==6){R(x+14,py,2,4,'#6b4420');R(x+14,py,2,1,'#c9955a')}
 }
}
// lava: molten base with a hot blob that drifts, and on its banks a dark crust rim, a cooling crust line with glowing cracks
function tl_lava(x,y,tx,ty,h,t){
 const n=tl_nb(22,tx,ty);if(n===15)return tl_pool(x,y,tx,ty,h,t,22);
 const p=Math.floor(t*2+(h&7))&3,q=p===3?1:p,bx=x+3+(h>>>3&3),by=y+4+(h>>>5&3);
 R(x,y,T,T,'#c8421c');
 R(bx,by,5+(h>>>13&3),5,'#ff7a2a');R(bx+1,by-1,5,7,'#ff7a2a');
 R(bx+1+q,by+1,3,2,'#ffb347');R(bx+2+q,by+1,1,1,'#ffd97a');R(bx+5-q,by+3,2,1,'#ffb347');
 R(x+2+(h>>>7&7),y+2+q,2,1,'#9e3016');R(x+11-(h>>>10&7),y+13-q,3,1,'#9e3016');
 for(let s=0;s<4;s++){
  if(!(n>>s&1))continue;
  const hs=h>>>(s*4+12)&15;
  tl_s(x,y,s,0,2,0,16,'#9e3016');tl_s(x,y,s,0,1,0,16,'#2c2026');tl_s(x,y,s,1,1,0,16,'#7a1f10');tl_s(x,y,s,2,1,2+(hs&7),4,'#7a1f10');
  tl_s(x,y,s,1,1,3+(hs>>>1)+(hs&1)*4,1,(p+s&3)===0?'#ffd97a':'#ff7a2a'); // a crack in the crust, glowing on its own beat
 }
 tl_corners(x,y,tx,ty,22,n);
 for(let i=0;i<2;i++){ // two bubbles per tile: swell, rise one pixel, pop
  const ph=(t*(.9+i*.5)+(h>>>(i*5+20)&31)/32)%1;if(ph>.62)continue;
  const px=x+4+(h>>>(i*4+8)&15)%8,py=y+5+(h>>>(i*4+16)&15)%6-(ph>.34);
  R(px,py+1,1,1,'#7a1f10');R(px,py,1,1,'#ffb347');
 }
 if(thash(tx,ty)%3===0)lights.push([x+8,y+8]);
}
function tl_flowers(x,y,h,g){
 const k=h%3;
 for(let i=0;i<3;i++){
  const px=x+3+i*4+(h>>>(i*3+3)&3),py=y+4+(i*5+2)%9+(h>>>(i*3+12)&1),f0=i===2?(k+1)%3:k,f=g===4&&f0===2?3:g===5&&f0===0?4:f0;
  R(px,py+1,1,4,'#2f6b2a');R(px+1,py+3,1,1,'#58a14a');
  R(px-1,py,3,1,tl_FC[f]);R(px,py-1,1,3,tl_FC[f]);R(px,py,1,1,tl_FM[f]);
 }
}
function tl_stump(x,y,g){
 R(x+3,y+13,11,2,tl_SH);
 R(x+3,y+3,10,11,tl_OL);R(x+2,y+11,12,3,tl_OL);
 R(x+4,y+9,8,4,'#6b4420');R(x+4,y+9,2,4,'#8a5a2b');R(x+10,y+9,2,4,'#4a2f17');
 R(x+3,y+12,2,1,'#8a5a2b');R(x+11,y+12,2,1,'#4a2f17');R(x+7,y+10,1,3,'#4a2f17');
 R(x+4,y+4,8,5,'#d9b77e');R(x+5,y+5,6,3,'#a8743c');R(x+6,y+6,4,1,'#d9b77e');
 if(g===4){R(x+4,y+4,8,2,'#f6f9fc');R(x+5,y+6,3,1,'#f6f9fc')}
}
function tl_rubble(g,x,y,h){
 const c=tl_RB[g]||tl_RB[0],a=h>>>5&1,b=h>>>6&1;
 R(x+2+a,y+8,6,4,c[2]);R(x+2+a,y+7,5,4,c[0]);R(x+2+a,y+7,4,1,c[1]);R(x+2+a,y+8,1,2,c[1]);
 R(x+9,y+10+b,5,3,c[2]);R(x+9,y+9+b,4,3,c[0]);R(x+9,y+9+b,3,1,c[1]);
 R(x+6+b,y+3,4,3,c[2]);R(x+6+b,y+3,3,2,c[0]);R(x+6+b,y+3,2,1,c[1]);
 R(x+12-a,y+5,2,2,c[2]);R(x+12-a,y+5,1,1,c[1]);R(x+5,y+13,2,1,c[2]);
}
function tile(v,x,y,tx,ty,t){
 tl_t=t;const h=tl_h(tx,ty);
 if(v===3)return tl_water(x,y,tx,ty,h,t);
 if(v===5)return tl_bridge(x,y);
 if(v===4||v===13||v===15)return tl_road(x,y,tx,ty,h);
 if(v===6)return tl_plot(x,y,tx,ty,h);
 if(v===28)return tl_cliff(x,y,tx,ty,h);
 if(v>=31&&v<=33)return tl_flag(x,y,tx,ty,h); // the candles and the altar stand on the chapel floor
 if(v===39||v===38)return tl_quarry(x,y,tx,ty,h);
 if(v===22)return tl_lava(x,y,tx,ty,h,t);
 const g=tl_gi(tx,ty);
 tl_ground(g,x,y,tx,ty,h,v);
 if(v===10)tl_flowers(x,y,h,g);else if(v===8)tl_stump(x,y,g);else if(v===9)tl_rubble(g,x,y,h);
}

// leaf lobe w wide: rounded lit cap with a dark crescent underneath
function tl_cl(x,y,w,l,d){R(x+1,y,w-2,1,l);R(x,y+1,w,2,l);R(x+1,y+3,w-1,1,d)}
// conifer: n tiers of three steps; hw0/st set the tier widths (slim or broad), sn caps each tier with snow, P = needle
// greens [base, shade, deep, light]; f shifts the top tier with the wind
const tl_PW=[2,1,3]; // tier step: normal, slim, broad
const tl_PN=[['#1e5a50','#154038','#0f2e2a','#2f7466'],['#2a6a3a','#1f5230','#163e24','#3f8a4a'],['#2f6e40','#245a34','#1a4628','#4a9452']];
function tl_pine(x,y,n,st,c,sn,P,f){
 const t0=y+9-n*7,S='#f6f9fc',B=P[0],D=P[1];
 R(c-1,y+13,22,2,'#0000002a');R(c+2,y+12,17,4,'#0000002a');
 R(x+5,y+8,6,8,tl_OL);R(x+6,y+8,4,7,'#6b4420');R(x+6,y+8,1,7,'#8a5a2b');R(x+9,y+8,1,7,'#4a2f17');
 for(let i=0;i<n;i++){const e=i?0:f;for(let j=0;j<3;j++){const hw=1+st*i+2*j;R(c+e+7-hw,t0+i*7+j*2-1,2*hw+2,j<2?4:5,tl_OL)}}
 for(let i=0;i<n;i++){const a=t0+i*7,hw=1+st*i,d=c+(i?0:f);
  R(d+8-hw,a,2*hw,2,sn?S:P[3]);
  R(d+6-hw,a+2,2*hw+4,2,B);R(d+6-hw,a+2,2*hw+2,1,sn?S:P[3]);
  R(d+4-hw,a+4,2*hw+8,3,B);
  if(sn){R(d+6-hw,a+3,2,1,S);R(d+4-hw,a+4,2,1,S);R(d+10+hw,a+4,2,1,'#c9d6e6')}else R(d+4-hw,a+4,3,1,P[3]);
  R(d+9,a+3,hw+1,4,D);R(d+10+hw,a+5,2,2,D);R(d+4-hw,a+6,2*hw+8,1,P[2]);
 }
}
// palm crown around column x, row y, drawn twice: grown by 1 px as outline, then left fronds l and right fronds r
function tl_fr(x,y,g,l,r){const w=g*2;
 R(x-6-g,y-1-g,6+w,2+w,l);R(x-8-g,y-g,2+w,4+w,l);R(x-5-g,y-4-g,4+w,2+w,l);R(x-7-g,y-3-g,2+w,2+w,l);
 R(x+1-g,y-1-g,6+w,2+w,r);R(x+7-g,y-g,2+w,4+w,r);R(x+2-g,y-4-g,4+w,2+w,r);R(x+6-g,y-3-g,2+w,2+w,r);
 R(x-1-g,y-5-g,3+w,5+w,l);
}
// one palm: trunk base centre bx, bottom row by, curving m (-1 left, 1 right) up to crown row cy; f = crown sway
function tl_palm(bx,by,cy,m,f){
 const tx=bx-1,cx=bx+2*m+f;
 R(m<0?tx-2:tx-1,by-12,6,14,tl_OL);R(tx+2*m-1,cy-1,5,by-cy-9,tl_OL);
 R(tx,by-5,3,6,'#a8743c');R(tx+m,by-11,3,6,'#a8743c');R(tx+2*m,cy,3,by-11-cy,'#a8743c');
 tl_fr(cx,cy,1,tl_OL,tl_OL);tl_fr(cx,cy,0,'#4f8a3a','#3e7430');
 R(cx-5,cy-2,4,1,'#2f6b2a');R(cx+2,cy-2,4,1,'#2f6b2a'); // shaded gap between the frond layers
 R(cx-6,cy-1,6,1,'#6fae52');R(cx-5,cy-4,5,1,'#6fae52');
}
// leafy canopies: a soft oval from four nested rects [dx from centre, dy from top, w, h], worked out once here for
// tree (round, tall, bushy; big then small) and oak; [w,h] per shape
const tl_CW=[[16,21],[12,25],[20,15],[13,17],[10,20],[16,12],[20,24],[15,28],[22,17],[16,19],[12,22],[18,14]];
const tl_CR=new Int8Array(tl_CW.length*16);
tl_CW.forEach(([w,h],i)=>{const I=[.31,.19,.06,0],A=[0,.1,.24,.43],B=[.95,1,.9,.81];
 for(let j=0;j<4;j++){const o=i*16+j*4,a=Math.round(I[j]*w),t=Math.round(A[j]*h);tl_CR[o]=a-(w>>1);tl_CR[o+1]=t;tl_CR[o+2]=w-2*a;tl_CR[o+3]=Math.round(B[j]*h)-t}});
// leaf greens: base, shade, deep, light, highlight; three slight variations each for tree and oak
const tl_LV=[['#3a7d33','#2f6b2a','#245a22','#58a14a','#6fae52'],['#3f8034','#33702d','#275d24','#5ea64c','#76b558'],['#36793a','#2c6831','#225627','#52a050','#6aaf62'],
 ['#276b33','#1f5a2a','#174a22','#3e8a45','#58a14a'],['#2c6d31','#225c29','#1a4c21','#448c45','#5ca356'],['#246838','#1c5730','#154727','#3a874d','#539f5e']];
// leaf lobes as fractions of the canopy [x, y, width]: four lit ones up and left, three in shade down and right
const tl_LB=[.31,0,.31, .12,.19,.38, 0,.43,.38, .38,.38,.38, .5,.14,.31, .69,.48,.31, .25,.62,.38];
function tl_wind(x,y){const k=(window.KSWIND||0)*(.65+.35*Math.sin(tl_t*2.3+x*.13+y*.07));return k>.45?1:k<-.45?-1:0} // crown sway, 0..1 px
// v0.16: what a tree or rock gives, read from its tile and where it stands (the same tests tree() and rock() draw by), so the world's layout is untouched.
// tile 11 is an oak everywhere; tile 1 is a pine on snow and (one in three) in the woods, a palm on sand, a willow in the Swamp, else a plain tree.
function treeKind(tx,ty,v){if(v===11)return 'oak';const g=tl_gi(tx,ty);return g===4?'pine':g===5?'palm':tl_h(tx,ty)%3===1&&tl_PR0(tx,ty)?'pine':region(tx,ty)==='swamp'?'willow':'wood'}
// tile 12 is iron everywhere; a share of the plain rocks (tile 2) carries the ore of its region
const tl_ORE={mount:['copper',.3],ash:['coal',.5],dragon:['coal',.5],snow:['silver',.25],desert:['gold_ore',.2]};
const tl_RKN=['stone','copper','coal','silver','gold_ore'],tl_RKC=new Uint8Array(W*H); // each rock's kind is worked out once (rock() asks every frame)
function rockKind(tx,ty,v){if(v===12)return 'iron';const i=ty*W+tx;let c=tl_RKC[i];if(!c){const o=tl_ORE[region(tx,ty)];c=tl_RKC[i]=1+(o&&whash(tx,ty,71)<o[1]?tl_RKN.indexOf(o[0]):0)}return tl_RKN[c-1]}
const tl_WLV=['#6f9a4a','#5a8340','#466c34','#8db65c','#a6c96c']; // willow greens
function tree(x,y,oak){
 const tx=x>>4,ty=y>>4,g=tl_gi(tx,y+8>>4),h=tl_h(tx,ty),f=tl_wind(x,y),sh=h%3,big=h>>>2&3; // big: 0 = small (one in four)
 if(g===4)return tl_pine(x,y,oak?4:3,oak?2-(sh&1):tl_PW[sh],x,1,tl_PN[0],f); // the oak stays the bigger pine, so the two still read apart
 if(g===5){
  const c=x+f;
  R(x+1,y+15,14,1,tl_SH);R(x+3,y+16,10,1,tl_SH);
  if(oak){tl_palm(x+7,y+14,y-4,-1,f);tl_palm(x+9,y+14,y-12,1,f);R(c+8,y-11,2,2,'#6b4420');R(c+2,y-3,2,2,'#6b4420')}
  else{
   tl_palm(x+6,y+14,y-8,1,f);
   R(x+7,y+9,1,6,'#6b4420');R(x+8,y+3,1,6,'#6b4420');R(x+9,y-6,1,9,'#6b4420');
   R(x+5,y+11,2,1,'#6b4420');R(x+6,y+5,2,1,'#6b4420');R(x+7,y,2,1,'#6b4420');R(x+7,y-4,2,1,'#6b4420');
   R(c+5,y-7,2,2,'#6b4420');R(c+10,y-7,2,2,'#4a2f17');
  }
  return;
 }
 if(!oak&&sh===1&&tl_PR0(tx,ty))return tl_pine(x,y,big?4:3,big===3?1:2,x,0,tl_PN[1+(h>>>5&1)],f); // woods: the tall kind is a pine
 const wl=!oak&&region(tx,ty)==='swamp',i=(oak?6:0)+(wl?2:sh)+(big?0:3),P=wl?tl_WLV:tl_LV[(oak?3:0)+(h>>>7)%3],w=tl_CW[i][0],ch=tl_CW[i][1],cx=x+8,top=y+(big?9:10)-ch,l=cx-(w>>1),o=i*16;
 R(l+3,y+12,w,3,'#0000002e');R(l+5,y+11,w-4,5,'#0000002e'); // canopy shadow on the ground, cast to the lower right
 if(oak){R(x+4,y+8,8,8,tl_OL);R(x+2,y+12,12,4,tl_OL);
  R(x+5,y+8,6,7,'#6b4420');R(x+3,y+13,10,2,'#6b4420');R(x+5,y+8,2,7,'#8a5a2b');R(x+3,y+13,2,1,'#8a5a2b');
  R(x+9,y+8,2,7,'#4a2f17');R(x+11,y+13,2,2,'#4a2f17');R(x+7,y+11,1,2,'#4a2f17')}
 else{R(x+5,y+7,6,9,tl_OL);R(x+3,y+13,10,3,tl_OL);
  R(x+6,y+7,4,8,'#6b4420');R(x+4,y+14,8,1,'#6b4420');R(x+6,y+7,1,8,'#8a5a2b');R(x+4,y+14,1,1,'#8a5a2b');R(x+9,y+7,1,8,'#4a2f17');R(x+10,y+14,2,1,'#4a2f17')}
 for(let j=0;j<4;j++){const q=o+j*4,d=j?0:f;R(cx+tl_CR[q]+d-1,top+tl_CR[q+1]-1,tl_CR[q+2]+2,tl_CR[q+3]+2,tl_OL)}
 for(let j=0;j<4;j++){const q=o+j*4,d=j?0:f;R(cx+tl_CR[q]+d,top+tl_CR[q+1],tl_CR[q+2],tl_CR[q+3],P[0])}
 // shade down the right side and along the lower left, deep green under the bottom rim (rects 1, 2, 3 of the oval)
 const x1=cx+tl_CR[o+4],b1=top+tl_CR[o+5]+tl_CR[o+7],x2=cx+tl_CR[o+8],t2=top+tl_CR[o+9],r2=x2+tl_CR[o+10],b2=t2+tl_CR[o+11],x3=cx+tl_CR[o+12],t3=top+tl_CR[o+13],b3=t3+tl_CR[o+15];
 R(r2-4,t2,4,t3-t2,P[1]);R(x3+w-6,t3,6,tl_CR[o+15]-2,P[1]);R(x3,b3-3,w*.62|0,3,P[1]);
 R(x2,b2-2,r2-x2,2,P[2]);R(x1,b1-2,tl_CR[o+6],2,P[2]);
 for(let j=0;j<21;j+=3){const lw=Math.max(4,tl_LB[j+2]*w+.5|0),lx=l+(tl_LB[j]*w|0)+(j?0:f),ly=top+(tl_LB[j+1]*ch|0);
  if(j<12)tl_cl(lx,ly,lw,P[3],P[1]);else tl_cl(lx,ly,lw,P[0],P[2])}
 for(let j=0;j<12;j+=3)R(l+(tl_LB[j]*w|0)+1+(j?0:f),top+(tl_LB[j+1]*ch|0),2,1,P[4]);
 if(wl)for(let j=0;j<6;j++){const sx=l+1+(j*(w-3)/5|0),sy=top+ch-(j%5?3:5),n=4+(h>>>j*2&3);R(sx+(j&1?f:0),sy,1,n,j&1?P[1]:P[0]);R(sx+f,sy+n,1,2,P[3])} // a willow: the wide crown, paler, with hanging strands that sway
 if(oak){const a='#c9954a';R(l+(w*.7|0),top+(ch*.12|0)+2,1,2,a);R(l+(w*.2|0),top+(ch*.42|0),1,2,a);R(l+(w*.62|0),top+(ch*.38|0),1,2,a);R(l+(w*.85|0),top+(ch*.6|0),1,2,a);R(l+(w*.35|0),top+(ch*.8|0),1,2,a)}
}
// pines grow among the leafy trees in the Wildwood, Goblin Woods and Darkwood
function tl_PR0(tx,ty){const r=region(tx,ty);return r==='forest'||r==='goblin'||r==='dark'}
// rocks: 4 shapes (boulder, standing stone, slab, cluster) x 3 sizes, picked by the tile hash. Each is up to 3 lumps
// [dx,dy,w,h] (fill box, outline outside it), drawn back to front; 0 width ends the list
const tl_RS=new Int8Array([
 4,7,9,7, 0,0,0,0, 0,0,0,0,   3,4,11,10, 11,10,4,4, 0,0,0,0,   2,2,13,12, 0,11,4,3, 0,0,0,0,      // boulder
 5,4,7,10, 0,0,0,0, 0,0,0,0,  5,0,7,14, 10,9,5,5, 0,0,0,0,     4,-3,8,17, 10,6,5,8, 1,11,4,3,     // standing stone
 3,9,10,5, 0,0,0,0, 0,0,0,0,  1,7,14,7, 0,0,0,0, 0,0,0,0,      5,2,7,5, 0,5,16,9, 0,0,0,0,        // slab
 3,8,6,6, 8,10,5,4, 0,0,0,0,  2,4,8,9, 8,7,7,7, 1,11,4,3,      1,2,9,11, 8,5,8,9, 4,10,5,4]);     // cluster
// one lump: outline rounded on top (radius 2) and flat on the ground (radius 1), lit top face with a bright rim, shaded right side and underside, a crack on big ones,
// ore veins on iron, snow on top in the Frostlands. c: base, lit, rim light, shade, mid shade, dark, ore
function tl_lump(X,Y,w,h,c,iron,sn,hh){ // iron: 0, or the ore's [vein, glint] colours
 const th=(h+1)>>1;
 if(w>5&&h>4){R(X+2,Y-1,w-4,1,tl_OL);R(X+1,Y,w-2,h+1,tl_OL);R(X,Y+1,w,h-1,tl_OL);R(X-1,Y+2,w+2,h-3,tl_OL);
  R(X+2,Y,w-4,1,c[0]);R(X+1,Y+1,w-2,h-1,c[0]);R(X,Y+2,w,h-3,c[0]);
  R(X+1,Y+1,w-3,th-1,c[1]);R(X+2,Y,w-5,1,c[2]);R(X,Y+2,1,th-2,c[2]);
  R(X+w-2,Y+2,1,h-3,c[4]);R(X+w-1,Y+3,1,h-6,c[3]);R(X+2,Y+h-2,w-3,1,c[3]);R(X+3,Y+h-1,w-6,1,c[5]);
  if(w>8){const cx=X+3+hh%(w-6);R(cx,Y+th-1,1,2,c[5]);R(cx+(hh&2?1:-1),Y+th+1,1,2,c[5])}
 }else{R(X,Y-1,w,h+2,tl_OL);R(X-1,Y,w+2,h,tl_OL);R(X,Y,w,h,c[0]);R(X,Y,w-1,th-1,c[1]);R(X,Y,w-2,1,c[2]);R(X+w-1,Y+1,1,h-1,c[3]);R(X,Y+h-1,w,1,c[3])}
 if(sn){R(X+1,Y,w-2,2,'#f6f9fc');R(X+(w>5?2:1),Y+2,w-(w>5?4:3),1,'#f6f9fc');R(X+w-3,Y+2,1,1,'#c9d6e6')}
 if(iron){const a=Y+th;
  if(w>5){R(X+1,a-1,2,1,iron[0]);R(X+2,a,4,1,iron[0]);R(X+5,a+1,2,1,iron[0]);R(X+w-4,Y+1,2,2,iron[0]);R(X+2,Y+h-3,2,1,iron[0]);R(X+3,a,1,1,iron[1]);R(X+w-4,Y+1,1,1,iron[2]||iron[1])}
  else{R(X+1,a,2,1,iron[0]);R(X+1,a,1,1,iron[1])}
  if(!iron[2]&&w>5){R(X+w-5,Y+h-4,2,2,iron[0]);R(X+3,Y+2,2,1,iron[0]);R(X+w-4,Y+h-5,2,1,iron[1]);R(X+2,a-2,2,1,iron[1])} // v0.16 ores: two more nuggets, so the kind reads at a glance
 }
}
function rock(x,y,v){ // v: the tile (2 a rock, 12 iron); its ore comes from rockKind
 const g=tl_gi(x>>4,y+8>>4),c=tl_RK[g===5?1:0],h=tl_h(x>>4,y>>4),k=rockKind(x>>4,y>>4,v),iron=k==='iron'?[c[6],'#e59a52','#ffb347']:ITEMS[k].ore||0,z=v===12?1+(h>>>2&1):tl_RZ[h>>>2&3],o=((h&3)*3+z)*12;
 for(let i=o;i<o+12&&tl_RS[i+2];i+=4){const X=x+tl_RS[i],Y=y+tl_RS[i+1],w=tl_RS[i+2],e=tl_RS[i+3];R(X+1,Y+3,w+2,e,'#00000024');R(X+2,Y+4,w,e-1,'#00000024')} // soft shadow, lower right
 for(let i=o;i<o+12&&tl_RS[i+2];i+=4)tl_lump(x+tl_RS[i],y+tl_RS[i+1],tl_RS[i+2],tl_RS[i+3],c,iron,g===4,h>>>(i&15));
 if(iron){const p=Math.floor(tl_t*4+x*.7)%9,X=x+tl_RS[o]+2,Y=y+tl_RS[o+1]+(tl_RS[o+3]>>1); // one tiny blinking sparkle on the ore
  if(p<2&&k!=='coal'){const sc=k==='silver'?'#ffffff':'#ffd97a';if(p){R(X-1,Y,3,1,sc);R(X,Y-1,1,3,sc)}R(X,Y,1,1,'#fff6d8')}} // coal does not glint
}
const tl_RZ=[0,1,1,2]; // size odds: small, medium, medium, large
// dead trees (v0.10, in the new tree style): three gnarled shapes [x, y, w, h] from the tile's top-left, base at y 15, mirrored on half the
// tiles; drawn twice (1 px fatter in the outline colour, then the bark), each limb lit on its left and shaded on its right, a canopy-style
// shadow cast to the lower right. Bark by ground: weathered brown; charred on ash (embers breathing in the cracks); bleached on sand; snow on snow.
const tl_DT=[new Int8Array([6,4,4,11, 4,13,8,2, 7,-1,3,6, 5,1,2,3, 4,-2,2,3, 3,-5,2,3, 2,-8,1,3, 0,-7,2,1, 10,0,2,3, 11,-3,2,3, 12,-6,2,3, 13,-9,1,3, 14,-4,2,1, 8,-5,2,4, 8,-8,1,3, 3,5,3,1, 2,3,1,2]),
 new Int8Array([6,3,4,12, 4,13,8,2, 7,-4,3,7, 8,-7,2,3, 4,0,3,2, 2,-2,2,2, 1,-5,2,3, 0,-8,1,3, 10,4,2,2, 12,2,1,2, 10,-2,3,1, 12,-4,1,2]),
 new Int8Array([6,1,4,14, 4,13,8,2, 7,-7,2,8, 7,-10,1,3, 4,-2,3,1, 3,-4,1,2, 2,-6,1,2, 9,-4,3,1, 11,-7,1,3, 12,-9,1,2, 4,5,2,1, 3,3,1,2, 10,6,3,1, 12,4,1,2])];
const tl_DB=[['#5c4a3e','#86705c','#3a2e28','#2a2024'],['#54423a','#7a6252','#33261f','#1a1214'],['#a89880','#d0c4aa','#76685a','#5a4e44']]; // base, lit, shade, crack
function deadtree(x,y){
 const tx=x>>4,ty=y>>4,h=tl_h(tx,ty),g=tl_gi(tx,y+8>>4),D=tl_DT[h%3],m=h>>>3&1,B=tl_DB[g===2?1:g===5?2:0];
 R(x+3,y+14,14,2,'#0000002e');R(x+6,y+13,10,4,'#0000002e');
 for(let p=1;p>=0;p--)for(let i=0;i<D.length;i+=4){const w=D[i+2],X=x+(m?16-D[i]-w:D[i]);R(X-p,y+D[i+1]-p,w+2*p,D[i+3]+2*p,p?tl_OL:B[0])}
 for(let i=0;i<D.length;i+=4){const w=D[i+2],e=D[i+3],X=x+(m?16-D[i]-w:D[i]),Y=y+D[i+1];if(w>2)R(X+w-1,Y,1,e,B[2]);if(w>1)R(X,Y,1,e,B[1])}
 const cx=x+(m?8:7),cy=y+5+(h>>>5&3);R(cx,cy,1,4,B[3]);R(cx+(m?-1:1),cy+5,1,3,B[3]);R(x+(m?5:10),y+14,2,1,B[2]); // bark cracks, a root in shade
 if(g===2){const k=Math.sin(tl_t*1.9+(h&15))>.3;R(cx,cy+1,1,2,k?'#ff7a2a':'#c8421c');if(k)R(cx,cy+1,1,1,'#ffb347');R(x+(m?7:8),y-4,1,2,'#241a18')} // embers in the char, a burnt tip
 else if(g===4){R(x+(m?12:3),y-6,2,1,'#f6f9fc');R(x+(m?2:12),y-4,2,1,'#f6f9fc');R(x+6,y+3,4,1,'#f6f9fc')}
}
function wall(x,y){
 const m=thash(x>>4,y>>4)>>>5&1,w=m?9:0,l=m?1:10; // m: tall end on the right instead of the left
 R(x+1,y+16,15,1,tl_SH);
 R(x,y+4,16,12,tl_OL);R(x+w,y-1,7,6,tl_OL);R(x+6-m,y+1,5,4,tl_OL);
 R(x+1,y+5,14,10,'#6c6f7a');R(x+w+1,y,5,6,'#6c6f7a');R(x+6,y+2,4,4,'#6c6f7a');
 R(x+w+1,y,5,1,'#8a8d98');R(x+6,y+2,4,1,'#8a8d98');R(x+l,y+5,5,1,'#8a8d98');R(x+1,y+(m?6:1),1,m?9:14,'#8a8d98');
 R(x+14,y+6,1,9,'#565963');R(x+2,y+14,13,1,'#565963');
 R(x+w+2,y+3,4,1,'#565963');R(x+2,y+7,12,1,'#565963');R(x+2,y+11,12,1,'#565963');
 R(x+w+4,y+1,1,2,'#565963');R(x+8,y+3,1,4,'#565963');R(x+5,y+8,1,3,'#565963');R(x+11,y+8,1,3,'#565963');R(x+3,y+12,1,2,'#565963');R(x+8,y+12,1,2,'#565963');R(x+12,y+12,1,2,'#565963');
 R(x+6,y+8,2,1,'#8a8d98');R(x+12,y+8,2,1,'#8a8d98');R(x+4,y+12,2,1,'#8a8d98');R(x+9,y+12,2,1,'#8a8d98');
 R(x+w+1,y,3,1,'#5f9c47');R(x+w+2,y+1,1,2,'#4b7a44');R(x+l+1,y+5,3,1,'#5f9c47');R(x+l+2,y+6,1,2,'#4b7a44');R(x+6,y+13,3,2,'#4b7a44');R(x+7,y+12,1,1,'#5f9c47');R(x+13-m*10,y+10,1,1,'#4b7a44');
}
function grave(x,y){
 const k=thash(x>>4,y>>4)>>>7&3,d=k===1?-1:k===2?1:0,e=d*2; // half stand upright, the rest lean left or right
 R(x+2,y+14,13,2,tl_SH);
 R(x+3,y+9,10,7,tl_OL);R(x+3+d,y+4,10,6,tl_OL);R(x+3+e,y+2,10,3,tl_OL);R(x+4+e,y+1,8,1,tl_OL);R(x+5+e,y,6,1,tl_OL);
 R(x+4,y+10,8,5,'#8a8d98');R(x+4+d,y+5,8,5,'#8a8d98');R(x+4+e,y+3,8,2,'#8a8d98');R(x+5+e,y+2,6,1,'#8a8d98');R(x+6+e,y+1,4,1,'#8a8d98');
 R(x+4,y+10,1,5,'#a5a8b3');R(x+4+d,y+5,1,5,'#a5a8b3');R(x+4+e,y+3,1,2,'#a5a8b3');R(x+6+e,y+1,3,1,'#a5a8b3');
 R(x+11,y+10,1,5,'#6e717c');R(x+11+d,y+5,1,5,'#6e717c');R(x+11+e,y+3,1,2,'#6e717c');
 R(x+7+e,y+3,2,2,'#565963');R(x+7+d,y+5,2,5,'#565963');R(x+7,y+10,2,2,'#565963');R(x+5+d,y+6,6,2,'#565963');
 R(x+3,y+14,3,1,'#4b7a44');R(x+10,y+14,3,1,'#4b7a44');R(x+4,y+13,1,1,'#5f9c47');R(x+11,y+13,1,1,'#4b7a44');
}
const tl_TL=[6,5,4,3,2,1,0],tl_TT=[-3,-1,2,5,8,11,13,15]; // tent steps: left inset, top row
function tent(x,y){
 const f=Math.sin(tl_t*4+x)>0?1:0;
 R(x,y+16,17,1,tl_SH);R(x+16,y+14,2,2,tl_SH);
 for(let i=0;i<7;i++){const l=tl_TL[i],p=tl_TT[i];R(x+l-1,y+p-1,18-2*l,17-p,tl_OL)}
 for(let i=0;i<7;i++){const l=tl_TL[i],p=tl_TT[i];R(x+l,y+p,8-l,15-p,'#a3704a');R(x+8,y+p,8-l,15-p,'#6e4429');R(x+l,y+p,1,tl_TT[i+1]-p,'#c08a5e')}
 R(x+7,y-2,1,2,'#6e4429');R(x+7,y+1,1,2,'#6e4429');R(x+5,y+3,1,2,'#6e4429');R(x+4,y+6,1,2,'#6e4429');R(x+3,y+9,1,2,'#6e4429');R(x+2,y+12,1,2,'#6e4429');
 R(x+10,y+3,1,2,'#a3704a');R(x+11,y+6,1,2,'#a3704a');R(x+12,y+9,1,2,'#a3704a');R(x+13,y+12,1,2,'#a3704a');
 R(x+6,y+8,4,7,'#2a1a10');R(x+7,y+5,2,3,'#2a1a10');R(x+5,y+9,1,6,'#c08a5e');R(x+10,y+9,1,6,'#4a2f17');
 R(x+6,y-8,3,5,tl_OL);R(x+8,y-8,6,4,tl_OL);R(x+7,y-7,1,5,'#8a5a2b');
 R(x+8,y-7,3,2,'#c03a3a');R(x+11,y-7+f,2,2,'#c03a3a');R(x+8,y-7,2,1,'#e0604e');
}

// ---------- v0.9 lairs: chapel flagstones (tile 31) and the lair objects (30, 32-37), drawn by lairObj from the engine's object pass ----------
function tl_flag(x,y,tx,ty,h){
 R(x,y,T,T,'#3e3a36');
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=h>>>(i*3+j*6)&7,X=x+i*8+(j?-3:0),c=q<2?'#7f7b72':q<5?'#736f67':'#69655e'; // slabs in staggered courses
  for(const ox of j?[0,8]:[0]){const sx=Math.max(x,X+ox),ex=Math.min(x+16,X+ox+7);if(ex<=sx)continue;R(sx,y+j*8,ex-sx,7,c);R(sx,y+j*8,ex-sx,1,'#908b80');R(ex-1,y+j*8+1,1,6,'#5a564f')}
  if(q===7){R(X+ (j?5:2),y+j*8+3,3,1,'#4a4640');R(X+(j?7:4),y+j*8+4,1,2,'#4a4640')}}
 if((h>>>13&3)===0)R(x+7,y+(h>>>15&7)+4,1,3,'#4b6a3a');
 for(let s=0;s<4;s++){const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0),v=get(nx,ny);if(v>=31&&v<=33)continue; // the wild grows over the floor's edge
  tl_edge(x,y,s,(GC[tl_gi(nx,ny)]||GC[0])[0],h>>>(s*4+16)&15)}
}
function tl_edge(x,y,s,c,o){tl_s(x,y,s,0,1,0,16,c);tl_s(x,y,s,1,1,o&7,5,c);tl_s(x,y,s,1,1,9+(o>>>1&3),3,c);tl_s(x,y,s,2,1,3+(o&3),2,c)}
// Morg's quarry floor: pale cut stone dust with chisel grooves and chips; the mountain ground creeps back in at its edges
function tl_quarry(x,y,tx,ty,h){
 R(x,y,T,T,'#9d998c');R(x+(h&7),y+(h>>>3&7)+2,6,3,'#a9a597');
 for(let k=0;k<3;k++){const a=x+(h>>>(k*4+6)&15)%12,b=y+2+(h>>>(k*3+18)&7)+k*2;R(a,b,4,1,'#837f74');R(a+1,b+1,3,1,'#b8b4a6')}
 R(x+(h>>>9&15)%14,y+(h>>>13&15)%14,2,1,'#c9c5b8');R(x+(h>>>17&15)%14,y+(h>>>21&15)%14,1,1,'#6a675c');
 for(let s=0;s<4;s++){const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0),v=get(nx,ny);if(v===39||v===38||v===30||v===9&&tl_near39(nx,ny))continue;tl_edge(x,y,s,(GC[tl_gi(nx,ny)]||GC[0])[0],h>>>(s*4+16)&15)}
}
function tl_near39(x,y){return get(x-1,y)===39||get(x+1,y)===39||get(x,y-1)===39||get(x,y+1)===39}
function lairObj(v,x,y,t){const h=tl_h(x>>4,y>>4);
 if(v===36){ // goblin war banner: spear pole, crossbar, red cloth with a bone skull, swaying in the wind
  const f=tl_wind(x,y),c=x+3+f;R(x+3,y+14,11,2,tl_SH);
  R(x+6,y-13,4,29,tl_OL);R(x+7,y-12,2,27,'#6b4420');R(x+7,y-12,1,27,'#8a5a2b');R(x+7,y-18,2,6,tl_OL);R(x+7,y-17,2,4,'#c9d1e6');R(x+7,y-17,1,2,'#eef1f8');
  R(c-1,y-11,12,15,tl_OL);R(c,y-10,10,13,'#8c2b3a');R(c,y-10,10,1,'#b0444f');R(c,y-10,1,13,'#a8394a');R(c+8,y-9,2,12,'#5e1c27');
  R(c+2,y+3,2,1,tl_OL);R(c+6,y+3,2,1,tl_OL);R(c,y+2,2,1,'#5e1c27');R(c+4,y+2,2,1,'#5e1c27');R(c+8,y+2,2,1,'#3e1219');
  R(c+3,y-7,4,4,'#e8dcc0');R(c+3,y-7,4,1,'#fff8e8');R(c+4,y-6,1,1,tl_OL);R(c+6,y-6,1,1,tl_OL);R(c+4,y-3,3,1,'#e8dcc0');R(c+2,y-4,1,2,'#e8dcc0');R(c+7,y-4,1,2,'#e8dcc0');
  R(x+1,y-12,14,3,tl_OL);R(x+2,y-11,12,1,'#a8743c');return}
 if(v===37){ // fire pit: a ring of stones, crossed logs, flames on three frames, sparks; it lights the camp at night
  const k=Math.floor(t*9+(x>>4))%3;R(x,y+12,16,3,tl_SH);
  R(x+3,y+8,10,3,tl_OL);R(x+4,y+9,8,1,'#6b4420');R(x+2,y+10,12,3,tl_OL);R(x+3,y+11,10,1,'#4a2f17');R(x+5,y+11,2,1,'#ff7a2a');
  const F=[[5,2,6,7],[4,3,8,6],[6,1,5,8]][k];R(x+F[0],y+F[1]+1,F[2],F[3],'#c8421c');R(x+F[0]+1,y+F[1],F[2]-2,F[3],'#ff7a2a');R(x+F[0]+2,y+F[1]+2,F[2]-3,F[3]-3,'#ffb347');R(x+7,y+6,2,2,'#fff1c2');
  const sp=(t*1.3+(h&7)*.1)%1;if(sp<.7)R(x+5+(h>>>3&7),y-1-Math.round(sp*9),1,1,sp<.4?'#ffd97a':'#ff7a2a');
  for(const [a,b] of [[0,9],[3,12],[8,13],[12,11],[13,7],[1,5]]){R(x+a,y+b,4,3,tl_OL);R(x+a+1,y+b,2,2,'#8e8b7e');R(x+a+1,y+b,1,1,'#b5b2a3')}
  lights.push([x+8,y+6],[x+8,y+6]);return}
 if(v===30){ // cracked quarry boulder: a split, a wedge still in it, chips at its foot
  const c=tl_RK[0];R(x+2,y+14,14,2,'#00000030');tl_lump(x+1,y+2,14,12,c,false,false,h);
  R(x+8,y+2,1,3,'#2a2e3c');R(x+7,y+5,1,3,'#2a2e3c');R(x+8,y+8,1,3,'#2a2e3c');R(x+7,y+11,1,3,'#2a2e3c');R(x+9,y+3,1,3,c[1]);R(x+8,y+6,1,2,c[1]);
  R(x+6,y,4,3,tl_OL);R(x+7,y,2,2,'#c9d1e6');R(x+7,y,1,1,'#eef1f8');R(x+3,y+15,2,1,c[0]);R(x+12,y+15,3,1,c[3]);R(x+14,y+13,2,2,c[0]);return}
 if(v===32){ // a cluster of candles on the chapel floor, flames flickering on their own beat, a wax puddle
  R(x+2,y+13,12,2,'#d8c79a');R(x+3,y+13,10,1,'#efe6cc');
  for(const [a,b,c] of [[3,8,5],[7,5,8],[11,9,4]]){R(x+a-1,y+b-1,4,c+2,tl_OL);R(x+a,y+b,2,c,'#efe6cc');R(x+a,y+b,1,c,'#fff8e8');R(x+a+1,y+b+c-1,1,1,'#c9b98a');
   const f=Math.sin(t*11+a*2.3+(h&15))>0?1:0;R(x+a,y+b-3-f,2,2+f,'#ffd97a');R(x+a,y+b-1,1,1,'#ff7a2a');R(x+a+1,y+b-4-f,1,1,'#fff1c2')}
  lights.push([x+8,y+5]);return}
 if(v===33){ // the chapel altar: a stone block under a purple runner, the knight's broken sword laid on it, two candles
  R(x,y+14,16,2,tl_SH);R(x,y+4,16,11,tl_OL);R(x+1,y+5,14,3,'#a5a294');R(x+1,y+5,14,1,'#c3c0b1');R(x+1,y+8,14,6,'#7d7a6e');R(x+1,y+13,14,1,'#5a574e');R(x+14,y+8,1,6,'#6a675c');
  R(x+5,y+5,6,9,'#4a2e5c');R(x+6,y+5,4,8,'#6a4a80');R(x+6,y+13,1,1,'#4a2e5c');R(x+9,y+13,1,1,'#4a2e5c');R(x+7,y+9,2,2,'#f5b942');
  R(x+2,y+5,9,1,'#c9d1e6');R(x+10,y+4,1,3,'#f5b942');R(x+11,y+5,2,1,'#8a5a2b');
  for(const a of [1,13]){R(x+a,y+1,2,4,'#efe6cc');const f=Math.sin(t*10+a)>0?1:0;R(x+a,y-1-f,2,2+f,'#ffd97a');R(x+a,y,1,1,'#ff7a2a')}
  lights.push([x+2,y+1],[x+14,y+1]);return}
 if(v===34){ // gnawed bones: a long one, a short one across it, now and then a skull
  R(x+2,y+12,12,2,'#00000030');
  R(x+1,y+8,12,4,tl_OL);R(x+3,y+9,8,2,'#e8dcc0');R(x+3,y+9,8,1,'#fff8e8');R(x+1,y+8,3,2,'#e8dcc0');R(x+1,y+10,3,2,'#d8c79a');R(x+10,y+8,3,2,'#e8dcc0');R(x+10,y+10,3,2,'#d8c79a');
  R(x+5,y+11,6,4,tl_OL);R(x+6,y+12,4,2,'#d8c79a');R(x+5,y+12,1,2,'#e8dcc0');R(x+10,y+12,1,2,'#e8dcc0');
  if(h&1){R(x+9,y+2,7,7,tl_OL);R(x+10,y+3,5,4,'#efe6cc');R(x+10,y+3,5,1,'#fff8e8');R(x+11,y+7,3,1,'#d8c79a');R(x+11,y+5,1,1,tl_OL);R(x+13,y+5,1,1,tl_OL)}return}
 if(v===38){ // cut stone blocks stacked at the quarry, chisel marks on their faces
  R(x+1,y+14,15,2,'#00000030');
  R(x,y+7,16,8,tl_OL);R(x+1,y+8,14,2,'#d2cec0');R(x+1,y+10,14,4,'#aaa697');R(x+14,y+10,1,4,'#7d7a6e');R(x+7,y+10,1,4,'#7d7a6e');R(x+3,y+11,2,1,'#8e8b7e');R(x+10,y+12,2,1,'#8e8b7e');
  R(x+3,y+1,10,7,tl_OL);R(x+4,y+2,8,2,'#dcd8ca');R(x+4,y+4,8,3,'#b3afa0');R(x+11,y+4,1,3,'#7d7a6e');R(x+6,y+5,3,1,'#8e8b7e');return}
 if(v===35){ // Emberscale's nest: a wide ring of charred branches round a bed of embers and three eggs with glowing cracks
  const cx=x+8,cy=y+8,p=Math.sin(t*2.2)*.5+.5;
  R(cx-25,cy-6,50,14,tl_OL);R(cx-22,cy-9,44,20,tl_OL);R(cx-16,cy-11,32,24,tl_OL);
  R(cx-24,cy-5,48,12,'#4a2f17');R(cx-21,cy-8,42,18,'#4a2f17');R(cx-15,cy-10,30,22,'#4a2f17');
  R(cx-15,cy-6,30,12,'#2a1a10');R(cx-18,cy-4,36,8,'#2a1a10');R(cx-12,cy-4,24,8,p>.5?'#7a1f10':'#5a170c');R(cx-8,cy-2,16,4,'#c8421c');
  for(let i=0;i<9;i++){const a=i*.7+(h&3),ex=Math.round(Math.cos(a)*19),ey=Math.round(Math.sin(a)*8);R(cx+ex-3,cy+ey,6,1,i&1?'#6b4420':'#8a5a2b');R(cx+ex-2,cy+ey-1,2,1,'#a8743c')}
  for(const [a,b] of [[-7,-5],[0,-7],[6,-4]]){R(cx+a-3,cy+b-1,7,9,tl_OL);R(cx+a-2,cy+b,5,7,'#5e1c27');R(cx+a-2,cy+b,2,3,'#8c2b3a');R(cx+a,cy+b+2,1,3,p>.3?'#ffb347':'#ff7a2a');R(cx+a+1,cy+b+4,1,2,'#ff7a2a')}
  R(cx-10+(h&7),cy+3,2,1,'#ffd97a');R(cx+5-(h>>>3&3),cy+4,1,1,'#ffd97a');
  lights.push([cx,cy],[cx-8,cy-2],[cx+8,cy-2]);return}
}

// ---------- v0.10 the Undercroft: the old cellar of the fifth watch under the village well ----------
// uc_tile(x,y,code,t,below): one 16x16 tile at world x,y (top-left), t in seconds. Codes:
//  0 floor: dusty blue-grey flagstones, 3 variants by position (plain; dusty, now and then a ledger scrap or a glint of lantern glass; cracked)
//  1 wall: a lit top face over a dark front face of brick courses (now and then a root, the watch's tally marks, a niche of ledgers, a damp stain)
//  2 door: a plank door in a stone arch, warm light under it   3 stairs down: steps into the dark, a lantern glowing far below
//  4 torch wall: a wall with a torch burning in an iron sconce (animated; pushes a light)   5 chest: the watch's strongbox on the floor
//  6 rubble: fallen blocks on a cracked floor   7 puddle: a drip pool catching the torchlight   8 roots: roots breaking up through the floor
// below (optional, added to the contract): the code of the tile under this one. A wall (1) with a wall, door or torch wall below shows only its
// top face, so a thick wall reads as one mass; a door with a wall below is a door in a north-south wall. Left out, every wall shows its front face.
const UC_F=['#555c6b','#4f5664','#5a6170','#4c5260'],UC_T=['#4a505e','#555b6a','#424856'],UC_FF=[6,1,5,6, 7,0,4,7, 6,2,5,5];
function uc_tile(x,y,code,t,below){
 const h=tl_h(x>>4,y>>4);t=t||0;
 if(code===1||code===4){
  if(code===1&&(below===1||below===2||below===4))return uc_top(x,y,16);
  uc_top(x,y,6);uc_front(x,y,h,code===1);if(code===4)uc_torch(x,y,h,t);return}
 if(code===2){if(below===1||below===4)return uc_sdoor(x,y);uc_top(x,y,6);uc_front(x,y,h,0);return uc_door(x,y,t)}
 const v=h%20;uc_floor(x,y,code===6?2:code?0:v<12?0:v<17?1:2,h,t);
 if(code===3)uc_stairs(x,y,t);else if(code===5)uc_chest(x,y,h,t);else if(code===6)uc_rubble(x,y,h);else if(code===7)uc_puddle(x,y,h,t);else if(code===8)uc_roots(x,y,h);
}
// flagstones of 8 or 16 px in courses 8 px tall, joints decided in world space (each course shifted by its own hash)
// so stones run on across tiles; each stone gets its tone from its first cell; lit top edge, shaded right edge
function uc_j(c,r){const q=(c+(tl_h(r,7)&3))&3;return!q||q===2&&tl_h(c,r)&1} // stones of 8 or 16 px
function uc_floor(x,y,v,h,t){
 R(x,y,T,T,'#2c303b');
 for(let j=0;j<2;j++){const r=(y>>3)+j,Y=y+j*8,c0=x>>2;let s=c0;while(!uc_j(s,r))s--;
  for(let c=c0+1;c<=c0+4;c++){const jn=uc_j(c,r);if(c<c0+4&&!jn)continue;const a=s<c0?x:s*4,e=jn?c*4-1:c*4;
   R(a,Y,e-a,7,UC_F[tl_h(s,r+99)&3]);R(a,Y,e-a,1,'#666e7d');if(jn)R(e-1,Y+1,1,6,'#464c5a');s=c}}
 const px=x+2+(h>>>8&7),py=y+2+(h>>>11&7);
 if(v===1){ // dust drifted into a corner; now and then a ledger scrap or a glint of lantern glass
  R(px,py+3,5,2,'#5f5d5c');R(px+1,py+2,3,1,'#5f5d5c');R(px+1,py+3,2,1,'#6e6a64');
  const k=h>>>24&7;
  if(k===0){R(px+1,py-1,5,4,'#2c303b');R(px,py-2,5,4,'#d8cba8');R(px,py-2,5,1,'#efe4c4');R(px+1,py-1,3,1,'#6b5a48');R(px+1,py+1,2,1,'#6b5a48')}
  else if(k===1){R(px+5,py,2,1,'#c08a2e');R(px+6,py-1,1,1,(t*1.5+(h&7))%3<.2?'#fff1c2':'#e8942c')}
 }else if(v===2){R(px,py,3,1,'#262a33');R(px+2,py+1,1,2,'#262a33');R(px+3,py+3,3,1,'#262a33');R(px+3,py+2,1,1,'#6a7180');R(px+5,py+4,1,1,'#262a33');R(px-1,py+1,1,1,'#6a7180')}
 else if((h>>>24&7)===0)R(px,py,2,1,'#3d4250');
}
// wall top face n px tall: the rough rock mass of the cellar seen from above, a few loose capstones placed in world space; n<16 ends in a lit lip
function uc_top(x,y,n){
 R(x,y,T,n,UC_T[0]);
 for(let k=0;k<3;k++){const q=tl_h((x>>3)+k*31,y>>3),X=x+(q&15)%12,Y=y+(q>>>4&15)%(n<16?3:13);
  R(X,Y,4,2,UC_T[1]);R(X,Y,3,1,'#5d6473');R(X+1,Y+2,4,1,UC_T[2]);if(q>>>9&1)R(X+6,Y+(q>>>10&1)*2,1,1,'#2c303b')}
 if(n<16){R(x,y+n-1,T,1,'#9aa0ae');R(x,y+n-2,T,1,'#5d6473')}
}
// front face from y+6: three brick courses, darker towards the floor, joints staggered in world space; d: room for a little story
function uc_front(x,y,h,d){
 R(x,y+6,T,10,'#373c49');R(x,y+6,T,1,'#22252e');
 for(let c=0;c<3;c++){const Y=y+7+c*3,o=((y>>4)*3+c&1)*3;
  R(x,Y,T,1,c<2?'#4a505e':'#3f4452');if(c===2)R(x,Y+1,T,1,'#30343f');R(x,Y+2,T,1,'#1e2129');
  for(let X=x+5-((x+o)%6);X<x+16;X+=6)if(X>=x)R(X,Y,1,2,'#1e2129')}
 R(x,y+15,T,1,'#16181f');
 if(!d)return;
 const k=h>>>20&15,px=x+3+(h&7);
 if(k<2){R(px,y+7,1,2,'#16181f');R(px+1,y+9,1,2,'#16181f');R(px,y+11,1,3,'#16181f');R(px+1,y+7,1,1,'#5d6473')} // a crack through the courses
 else if(k===2){for(let i=0;i<4;i++)R(x+4+i*2,y+10,1,4,'#a9a496');R(x+3,y+12,9,1,'#c9c3b2')} // four shifts tallied, struck through: the fifth was never marked
 else if(k===3){R(x+4,y+8,8,6,'#121419');R(x+4,y+8,8,1,'#5d6473');R(x+5,y+10,2,4,'#7a2e2a');R(x+7,y+9,2,5,'#2e4a6b');R(x+9,y+11,2,3,'#8a6a3a');R(x+5,y+10,1,1,'#c08a2e');R(x+7,y+9,1,1,'#9aa0ae')} // niche of old ledgers
 else if(k===4){R(px+1,y+7,3,8,'#2f3a3e');R(px+2,y+9,1,5,'#3c4b4f');R(px+2,y+15,1,1,'#5b7a8a')} // damp stain
 else if(k===5){R(px+2,y+9,3,3,'#16181f');R(px+3,y+10,1,1,'#7f8bad');R(px+2,y+12,3,1,'#16181f')} // iron ring bolt
}
function uc_torch(x,y,h,t){
 const k=Math.floor(t*8+(h&7))%3*4,F=UC_FF,ga=ctx.globalAlpha;
 ctx.globalAlpha=ga*.13;R(x+3,y,10,15,'#ffb347');R(x+1,y+3,14,9,'#ffb347');ctx.globalAlpha=ga*.2;R(x+5,y+2,6,10,'#ffd97a');R(x+4,y+4,8,6,'#ffd97a');ctx.globalAlpha=ga; // warm pool on the stone
 R(x+6,y+11,5,2,tl_OL);R(x+7,y+11,3,1,'#6a6470');R(x+8,y+13,1,2,'#1a1420');
 R(x+7,y+6,3,6,tl_OL);R(x+8,y+7,1,4,'#8a5a2b');R(x+7,y+6,3,1,'#4a2f17');
 R(x+F[k]-1,y+F[k+1],F[k+2]+2,F[k+3],tl_OL);R(x+F[k],y+F[k+1]+1,F[k+2],F[k+3]-1,'#c8421c');R(x+F[k]+1,y+F[k+1],F[k+2]-2,F[k+3]-1,'#ff7a2a');
 R(x+7,y+3+(k>>2&1),3,3,'#ffb347');R(x+8,y+4,1,2,'#fff1c2');
 const s=(t*1.1+(h&15)/16)%1;if(s<.6)R(x+7+(h>>>4&3),y+1-Math.round(s*6),1,1,s<.3?'#ffd97a':'#ff7a2a');
 lights.push([x+8,y+5]);
}
// plank door in a stone arch with a keystone, iron bands and a ring; light from the next room shows under it
function uc_door(x,y,t){
 R(x+2,y+6,12,10,tl_OL);R(x+4,y+4,8,2,tl_OL);R(x+6,y+3,4,1,'#9aa0ae');R(x+7,y+3,2,2,'#8b91a1');
 R(x+3,y+7,10,8,'#6b4420');R(x+5,y+5,6,2,'#6b4420');R(x+4,y+6,8,1,'#6b4420');
 R(x+3,y+7,1,8,'#8a5a2b');R(x+6,y+5,1,10,'#8a5a2b');R(x+9,y+5,1,10,'#8a5a2b');R(x+8,y+5,1,10,'#4a2f17');R(x+11,y+6,1,9,'#4a2f17');
 R(x+3,y+8,10,1,'#2a2630');R(x+3,y+12,10,1,'#2a2630');R(x+4,y+8,1,1,'#7f8bad');R(x+11,y+12,1,1,'#7f8bad');
 R(x+10,y+9,2,2,'#c08a2e');R(x+10,y+9,1,1,'#ffd97a');
 R(x+3,y+15,10,1,Math.sin(t*2.3)>-.6?'#c98a4a':'#a8743c');
}
// a door in a north-south wall, seen from above: the north jamb, then the closed leaf running down the middle
function uc_sdoor(x,y){
 uc_floor(x,y,0,0,0);
 R(x,y,T,3,UC_T[0]);R(x,y+2,T,1,'#9aa0ae');R(x+5,y+3,6,13,tl_OL);
 R(x+6,y+3,4,13,'#6b4420');R(x+6,y+3,1,13,'#8a5a2b');R(x+9,y+3,1,13,'#4a2f17');R(x+6,y+6,4,1,'#2a2630');R(x+6,y+12,4,1,'#2a2630');R(x+8,y+9,1,2,'#c08a2e');
}
// stairs down: the far wall of the well, then four steps, each darker, narrowing towards the bottom; a lantern glows far below
function uc_stairs(x,y,t){
 R(x+1,y+1,14,15,tl_OL);R(x+2,y+2,12,3,'#1c1f27');R(x+2,y+2,12,1,'#2a2e39');
 R(x+6,y+3,4,1,Math.sin(t*1.7)>0?'#c98a4a':'#8a5a2b');R(x+7,y+3,2,1,'#ffd97a');
 const S=['#2b2f39','#3f4452','#545b69','#6a7180'],D=['#16181f','#22252e','#2f333e','#3a3f4c'];
 for(let i=0;i<4;i++){const Y=y+5+i*3-(i>2),a=3-i;R(x+2+(a>>1),Y,12-(a>>1)*2,1,D[i]);R(x+2+(a>>1),Y+1,12-(a>>1)*2,2,S[i]);R(x+2+(a>>1),Y+1,12-(a>>1)*2,1,i===3?'#8b91a1':S[i+1>3?3:i+1])}
 R(x+2,y+5,1,9,'#1c1f27');R(x+13,y+5,1,9,'#2a2e39');R(x+1,y+15,14,1,'#9aa0ae');
}
function uc_chest(x,y,h,t){
 R(x+2,y+14,13,2,tl_SH);
 R(x+2,y+3,12,1,tl_OL);R(x+1,y+4,14,11,tl_OL);
 R(x+2,y+4,12,4,'#8a5a2b');R(x+3,y+4,10,1,'#a8743c');R(x+2,y+7,12,1,'#6b4420');R(x+2,y+8,12,1,tl_OL);
 R(x+2,y+9,12,5,'#6b4420');R(x+2,y+9,1,5,'#8a5a2b');R(x+2,y+13,12,1,'#4a2f17');
 R(x+4,y+4,2,10,'#4a4552');R(x+10,y+4,2,10,'#4a4552');R(x+4,y+4,1,10,'#7a7484');R(x+10,y+4,1,10,'#7a7484');
 R(x+7,y+6,2,5,'#c08a2e');R(x+7,y+6,2,1,'#ffd97a');R(x+7,y+9,1,1,tl_OL);
 if((t*.9+(h&7)*.37)%3.2<.18){R(x+6,y+7,4,1,'#fff1c2');R(x+7,y+6,1,3,'#fff1c2')}
}
function uc_rubble(x,y,h){
 const a=h>>>5&1,b=h>>>6&1;
 for(let i=0;i<3;i++){const X=x+(i===0?1+a:i===1?8:7+b),Y=y+(i===0?7:i===1?2+b:10),w=i===1?5:i===0?7:6,e=i===2?4:5;
  R(X+1,Y+e,w,1,'#00000050');R(X,Y-1,w,e+1,tl_OL);R(X-1,Y,w+2,e-1,tl_OL);R(X,Y,w,e-1,'#6b7282');R(X,Y,w,1,'#8b91a1');R(X+w-1,Y+1,1,e-2,'#4b515f')}
 R(x+4+b,y+3,2,1,'#6b7282');R(x+13,y+8+a,2,1,'#5d6473');R(x+3,y+14,3,1,'#5f5d5c');R(x+11,y+15,2,1,'#5f5d5c');
}
function uc_puddle(x,y,h,t){
 const X=x+2+(h&3),Y=y+4+(h>>>2&3),w=11,e=8,cx=X+3+(h>>>4&3),cy=Y+3;
 R(X+1,Y-1,w-2,e+2,'#41475480');R(X-1,Y+1,w+2,e-2,'#41475480');R(X+2,Y,w-4,e,'#262c38');R(X,Y+2,w,e-4,'#262c38');R(X+1,Y+1,w-2,e-2,'#262c38');
 R(X+2,Y+1,w-4,e-2,'#303a4d');R(X+1,Y+2,w-2,e-4,'#303a4d');R(X+2,Y+e-2,w-4,1,'#3c4860');
 R(X+3,Y+2,3,1,'#6f80a0');R(X+2,Y+3,1,1,'#4e5d78');R(X+w-4,Y+e-3,2,1,Math.sin(t*2.6+(h&7))>0?'#c98a4a':'#8a6a4a'); // torchlight caught in the water
 const p=(t*.45+(h>>>8&15)/16)%1;
 if(p<.3){const r=1+(p*10|0);R(cx-r,cy,1,1,'#7d8aa6');R(cx+r,cy,1,1,'#7d8aa6');R(cx,cy-(r>>1),1,1,'#7d8aa6');R(cx,cy+(r>>1),1,1,'#7d8aa6')}
 else if(p>.96)R(cx,cy-1,1,1,'#9cb0cc');
}
// roots breaking up through a crack by the top edge and crawling over the floor: soil spilled round the crack, then runs
// [x, y, length, width] going down the tile; a lit left column, a dark right one, a soft shadow beside; mirrored on half the tiles
const UC_RT=new Int8Array([5,0,4,3, 6,3,3,3, 7,5,3,3, 8,7,3,3, 9,9,3,2, 10,11,3,2, 11,13,3,2, 4,5,2,2, 3,6,3,2, 2,8,3,2, 1,10,2,1, 10,2,2,2, 11,3,3,2, 12,5,2,1]);
function uc_roots(x,y,h){
 const m=h&1;R(x+2,y,9,3,'#3e3832');R(x+3,y+3,6,1,'#3e3832');R(x+3,y,7,1,'#16181f');R(x+4,y+1,5,1,'#24201d');
 for(let i=0;i<UC_RT.length;i+=4){const w=UC_RT[i+3],X=x+(m?16-UC_RT[i]-w:UC_RT[i]),Y=y+UC_RT[i+1],l=UC_RT[i+2];
  R(m?X-1:X+w,Y+1,1,l,'#00000048');R(X,Y,w,l,'#5a3a22');R(m?X+w-1:X,Y,1,l,'#8a6040');if(w>2)R(m?X:X+w-1,Y,1,l,'#3a2416')}
 R(x+(m?3:12),y+15,1,1,'#d8c79a');R(x+(m?14:1),y+12,1,1,'#c9b98a'); // pale rootlet tips
 if(h&2){const X=x+(m?2:11);R(X-1,y+11,5,1,'#00000040');R(X,y+9,3,2,tl_OL);R(X,y+8,3,1,'#d9a35a');R(X,y+9,3,1,'#a8743c');R(X+1,y+10,1,1,'#efe6cc')} // a cellar mushroom
}

const mini=document.createElement('canvas');mini.width=W;mini.height=H;
const MINI_C={28:'#4a4740',38:'#aaa697',39:'#9d998c',30:'#7f8598',31:'#736f67',33:'#7d7a6e',35:'#c8421c',36:'#8c2b3a',37:'#e2632a',1:'#2f6b2a',11:'#1f5a2a',2:'#7f8598',12:'#c0703a',3:'#2d5f9a',4:'#b89a6a',13:'#b89a6a',15:'#b89a6a',5:'#8a5a2b',6:'#7a5a36',7:'#9c3b2e',18:'#a5a8b3',19:'#a5a8b3',20:'#2a2226',21:'#8a5a3a',22:'#e2632a'};
function buildMini(){const c=mini.getContext('2d');for(let y=0;y<H;y++)for(let x=0;x<W;x++){c.fillStyle=MINI_C[map[y][x]]||(GC[gnd[y][x]]||GC[0])[0];c.fillRect(x,y,1,1)}}
