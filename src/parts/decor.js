// Knight Shift v0.17 "Looks": living water and ground detail for the bare regions. Everything is worked out from the tile position
// (tl_h, vn), nothing is stored in the world and nothing is solid. DC holds each tile's decoration kind, filled in the first time the
// tile is seen: 1 none · under the ground extras (drawn by tl_ground): 2 mud, 3 flagstones, 4 loose slabs, 5 moss and chips, 6 crack,
// 7 ember crack · over the tiles (dc_pass, plain ground only): 8 tall grass, 9 flower patch, 10 cattails, 11 fallen column ·
// water: 12 lily pads, 13 open sea, 14 open lake, 15/16 river flowing east/south, 17-20 a straight shore with land N/S/W/E.
// Helpers are prefixed dc_. Low detail (dc_on = 0) draws none of it.
const DC=new Uint8Array(W*H),DP=new Uint8Array(W*H),DR=new Uint8Array(W*H); // DR: sides of an open water tile that meet a (lighter) shore tile
let dc_on=1,dc_t=0,dc_night=0,dc_nl=0;
// 1 when tl_water draws this shore tile with its plain straight sides (not a slanted cut), so marks in the middle of it stay on water
function dc_plain(tx,ty,n){
 if(tl_wk(tx,ty,n)>=0)return 0;
 if(n===1||n===2)for(let e=-1;e<=1;e+=2){const N=n|(e<0?4:8),c=tl_same(3,get(tx+e,ty))&&tl_nb(3,tx+e,ty)===N?tl_wk(tx+e,ty,N):-1;if(c>=0&&(c&3)===2)return 0}
 if(n===4||n===8)for(let e=-1;e<=1;e+=2){const N=n|(e<0?1:2),c=tl_same(3,get(tx,ty+e))&&tl_nb(3,tx,ty+e)===N?tl_wk(tx,ty+e,N):-1;if(c>=0&&(c&3)===3)return 0}
 return 1}
function dc_class(tx,ty,i){
 const v=get(tx,ty),rg=REGM[i],r=tl_h(tx,ty)%100;
 if(v===3){
  if(fishAt.has(i))return 1; // a fishing spot keeps its ripples to itself
  const n=tl_nb(3,tx,ty);
  if(!n)for(let s=0;s<4;s++){const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0);if(get(nx,ny)===3){const m=tl_nb(3,nx,ny);if(m&&m!==15)DR[i]|=1<<s}}
  if(rg===5)return(n===15||dc_plain(tx,ty,n))&&r<55?12:n?1:22;
  if(n===15||n&&!dc_plain(tx,ty,n))return 1;
  if(rg>=12){
   if(!n){DP[i]=vn(tx/9,ty/9,341)*255;return rg===13?13:14}
   if(n===1||n===2||n===4||n===8){const s=n===1?0:n===2?1:n===4?2:3;if(tl_gi(tx+(s===3)-(s===2),ty+(s===1)-(s===0))!==4)return 17+s}
   return 1}
  if(n!==0&&n!==1&&n!==2&&n!==4&&n!==8&&n!==3&&n!==12)return 1;
  let a=0,b=0;for(let k=1;k<=5;k++){a+=(get(tx+k,ty)===3)+(get(tx-k,ty)===3);b+=(get(tx,ty+k)===3)+(get(tx,ty-k)===3)}
  if(!n&&a+b>=19){DP[i]=vn(tx/9,ty/9,341)*255;return 14} // a pond or lake inside a land region: still water, not a river
  return a>b?15:16}
 if(v===5)return 1;
 if(v===4)return(tl_pv(get(tx,ty-1))?0:1)|(tl_pv(get(tx,ty+1))?0:2)|(tl_pv(get(tx-1,ty))?0:4)|(tl_pv(get(tx+1,ty))?0:8)&&!(MH[i]&8)?21:1; // a road with a grass edge: stones along it
 const g=tl_gi(tx,ty);
 if(rg===1&&g===0){if(vn(tx/6,ty/6,301)>.56)return r<62?8:r<70?9:1;if(vn(tx/5,ty/5,302)>.64)return r<66?9:1;return r<3?8:1} // meadow: thick patches of tall grass, clumps of flowers
 if(rg===5&&g===3){if(r<60&&(get(tx+1,ty)===3||get(tx-1,ty)===3||get(tx,ty+1)===3||get(tx,ty-1)===3)||vn(tx/5,ty/5,312)>.66&&r<40)return 10;return vn(tx/6,ty/6,311)>.55&&r<38?2:1} // reeds on the banks and in reed beds
 if(rg===6&&g===3){const f=vn(tx/6,ty/6,321);if(f>.64)return r<14?4:3;if(f>.56)return r<50?4:r<75?5:1;return r<4?11:r<10?5:1}
 if(rg===8){const a=vn(tx/6,ty/6,331);if(g===2){if(a>.6)return r<22?7:r<55?6:1;if(a>.5)return r<28?6:1;return r<4?6:1}if(g===1)return a>.6&&r<30?6:1}
 return 1}
function dc_k(tx,ty){if(tx<0||ty<0||tx>=W||ty>=H)return 1;const i=ty*W+tx;return DC[i]||(DC[i]=dc_class(tx,ty,i))}
// ground that replaces the plain tile face: called by tl_ground right after the base colour, under the tile's own extras and lips
function dc_under(k,x,y,tx,ty,h,g){
 if(k===2){ // swamp mud: a soft murky puddle of its own size in each tile, dithered at the rim so patches never show the grid
  const w=8+(h&3)*2,e=6+(h>>>2&3),X=x+1+(h>>>4&7)%(16-w),Y=y+1+(h>>>7&7)%(16-e),M='#38573a',D='#2f4a32';
  R(X+2,Y,w-4,e,M);R(X,Y+2,w,e-4,M);R(X+1,Y+1,w-2,e-2,M);R(X+3,Y+2,w-6,e-4,D);
  R(X+1,Y-1,1,1,M);R(X+w-3,Y+e,1,1,M);R(X-1,Y+3,1,1,M);R(X+w,Y+e-4,1,1,M);R(X+3,Y+e-2,2,1,'#4d6440');
  if((h>>>16&7)<3){const px=X+3+(h>>>19&3),py=Y+2;R(px,py,3,1,'#2c5078');R(px+1,py,1,1,Math.sin(dc_t*1.3+(h&7))>.5?'#5b8fd0':'#3b74b4')}
 }else if(k===3){ // old paving: two courses of worn slabs, moss in the joints, the odd crack
  const A=h>>>8&1?'#7d7a6e':'#8e8b7e',B=h>>>8&1?'#8e8b7e':'#7d7a6e',sx=x+5+(h&3)*2,bx=x+4+(h>>>2&3)*2;
  R(x,y,16,16,'#686559');R(x,y,sx-x,7,A);R(sx+1,y,x+14-sx,7,B);R(x,y+8,bx-x,7,B);R(bx+1,y+8,x+14-bx,7,A);
  R(x,y,sx-x,1,'#9c998b');R(bx+1,y+8,x+14-bx,1,'#9c998b');
  R(sx,y+2+(h>>>4&3),1,2,'#4b7a44');R(x+2+(h>>>6&7),y+7,3,1,'#4b7a44');
  if(!(h>>>9&3)){R(x+3,y+10,2,1,'#55524a');R(x+5,y+11,1,2,'#55524a');R(x+6,y+13,2,1,'#55524a')}
  else if((h>>>9&3)===1)R(x+15,y+9+(h>>>12&3),1,3,'#3f6a3a');
  for(let s=0;s<4;s++){const nx=tx+(s===3)-(s===2),ny=ty+(s===1)-(s===0);if(dc_k(nx,ny)===3)continue;const o=h>>>(s*4+12)&15; // ragged grass lip
   for(let j=0;j<16;j+=4){tl_s(x,y,s,0,1,j,3,'#3f6a3a');tl_s(x,y,s,1,1,j+(o+j&3),2,'#3f6a3a');tl_s(x,y,s,2,1,j+(o>>2)+(j>>2)&15,1,'#4b7a44')}
   tl_s(x,y,s,3+(o&1),1,o,2,'#3f6a3a')}
 }else if(k===4){ // the ragged edge of the paving: two loose slabs in the grass
  const ax=x+1+(h&3),ay=y+1+(h>>>2&3),bx=x+8+(h>>>4&1),by=y+9+(h>>>6&1);
  R(ax,ay,7,5,'#7d7a6e');R(ax,ay,7,1,'#9c998b');R(ax,ay+5,7,1,'#33582f');
  R(bx,by,6,5,'#8e8b7e');R(bx,by,6,1,'#b5b2a3');R(bx,by+5,6,1,'#33582f');R(bx+2,by+2,2,1,'#4b7a44');
 }else if(k===5){ // moss cushion and stone chips
  const px=x+2+(h&7),py=y+3+(h>>>3&7);
  R(px,py+1,5,2,'#4b7a44');R(px+1,py,3,1,'#5f9c47');R(px+1,py+3,3,1,'#33582f');
  R(x+10-(h>>>6&7),y+11-(h>>>9&3),2,2,'#8e8b7e');R(x+12-(h>>>11&7),y+13,2,1,'#6a675c');
 }else{ // 6, 7: a zigzag crack of its own in scorched ground (never joined to the next tile, so no grid shows); ember cracks glow and breathe
  const D=k===7?'#5a1a12':g===1?'#55524a':'#241d21',L=h>>>4&1,cx=x+2+(h&3),cy=y+4+(h>>>2&7);
  R(cx,cy,3,1,D);R(cx+3,cy+1,2,1,D);R(cx+5,cy+(L?2:0),3,1,D);R(cx+8,cy+(L?3:1),2,1,D);R(cx+4,cy+2,1,2,D);R(cx+3,cy+4,1,1,D);
  if(h>>>5&1){R(cx+9,cy+(L?4:2),1,2,D);R(cx+10,cy+(L?6:4),2,1,D)}
  if(k===7){const p=Math.sin(dc_t*1.3+(h>>>12&15)),c=p>.5?'#ffb347':p>-.3?'#ff7a2a':'#c8421c';
   R(cx+1,cy,2,1,c);R(cx+5,cy+(L?2:0),2,1,c);R(cx+3,cy+1,1,1,'#c8421c');R(cx+8,cy+(L?3:1),1,1,'#c8421c');if(p>.5)R(cx+6,cy+(L?2:0),1,1,'#ffd97a');
   if(dc_night>.3&&dc_nl<6&&!(h>>>16&3)){dc_nl++;lights.push([cx+5,cy+1])}}
 }
}
// everything that sits on top of the tiles and may reach a pixel or two past its own tile; x0..y1 are the tiles in view.
// L: last frame's lights as [x,y,radius]; at night each lays a warm, broken reflection on the water around and below it
function dc_pass(x0,y0,x1,y1,t,night,L){
 const w=window.KSWIND||0,moon=night>.3;
 for(let ty=y0;ty<y1;ty++){const row=map[ty],y=ty*16;for(let tx=x0;tx<x1;tx++){
  const i=ty*W+tx,k=DC[i]||(DC[i]=dc_class(tx,ty,i));if(k<8||k<12&&row[tx]!==0)continue;
  const x=tx*16,h=tl_h(tx,ty),rb=DR[i];
  if(rb)for(let s=0;s<4;s++)if(rb>>s&1){const o=h>>>(s*4)&15,L='#3b74b4'; // the light shore band fades out into open water
   tl_s(x,y,s,0,2,0,16,L);tl_s(x,y,s,2,1,o&3,5,L);tl_s(x,y,s,2,1,7+(o&3),6,L);tl_s(x,y,s,3,1,1+(o>>2),3,L);tl_s(x,y,s,3,1,9+(o&3),4,L);tl_s(x,y,s,4,1,4+(o>>1&7),2,L);tl_s(x,y,s,5,1,12-(o&7),1,L)}
  if(k===22)continue;
  if(k===13){ // open sea: wave crests roll south-east in broken fronts; each one rises, caps white, breaks and fades
   const p=fxm(tx*.55+ty*1.25+DP[i]*.012-t*1.5,7);
   if(p<3.2){const cx=x+1+(h>>>2&3),cy=y+5+(h>>>4&3)+(p*1.2|0);
    if(p<1){R(cx+2,cy+1,10,1,'#27548a');R(cx+2,cy,10,1,'#3b74b4');R(cx+4,cy-1,6,1,'#5b8fd0')}
    else if(p<2){R(cx,cy+1,14,1,'#1f4a7c');R(cx,cy,14,1,'#5b8fd0');R(cx+2,cy-1,10,1,'#9cc4ee');R(cx+4+(h>>>6&3),cy-2,5,1,'#eef1f8')}
    else{R(cx+1,cy+1,12,1,'#27548a');R(cx+1,cy,12,1,'#3b74b4');R(cx+2,cy-1,4,1,'#eef1f8');R(cx+8,cy-1,3,1,'#9cc4ee')}}
   if(h>>>20&1){const q=fxm(p+3.5,7);if(q<2.4){const cx=x+3+(h>>>21&3),cy=y+12+(h>>>23&1);R(cx,cy,7,1,'#3b74b4');R(cx+2,cy-1,3,1,q>1?'#9cc4ee':'#5b8fd0')}}
   if(moon&&!((h>>>8)%5)){const q=(t*1.5+(h>>>11&7)|0)&3,px=x+3+(h>>>14&7),py=y+3+(h>>>17&7);if(q<2)R(px,py,q?1:3,1,'#eef1f8')}
  }else if(k===14){ // open lake: calmer ripples drift across in slow bands
   const p=fxm(tx*1.1-ty*.4+DP[i]*.01-t*.45,6);
   if(p<2.6){const cx=x+1+(h>>>2&7),cy=y+4+(h>>>5&7);R(cx,cy+1,9,1,'#27548a');R(cx,cy,9,1,'#5b8fd0');R(cx+2,cy-1,5,1,p>.7&&p<1.8?'#9cc4ee':'#5b8fd0')}
   R(x+2+(h>>>9&7),y+12-(h>>>12&3),5,1,p<1.4?'#5b8fd0':'#3b74b4');
   if(moon&&!((h>>>8)%5)){const q=(t*1.2+(h>>>11&7)|0)&3,px=x+3+(h>>>14&7),py=y+3+(h>>>17&7);if(q<2)R(px,py,q?1:3,1,'#eef1f8')}
  }else if(k===15||k===16){ // river: two streaks slide downstream and wrap inside the tile
   const n=tl_nb(3,tx,ty),s=(t*9+(h&15)|0)&15,s2=(t*7+(h>>>4&15)|0)&15,c=4+(h>>>8&7),c2=4+(h>>>11&7);
   if(k===15){R(x+s,y+c,Math.min(6,16-s),1,'#5b8fd0');if(s<11)R(x+s+5,y+c,1,1,'#eef1f8');R(x+s2,y+c2,Math.min(4,16-s2),1,'#9cc4ee')}
   else{R(x+c,y+s,1,Math.min(6,16-s),'#5b8fd0');if(s<11)R(x+c,y+s+5,1,1,'#eef1f8');R(x+c2,y+s2,1,Math.min(4,16-s2),'#9cc4ee')}
   if(moon&&!n&&!((h>>>14)%4)&&(t*1.5+(h>>>17&7)|0)&2)R(x+5+(h>>>20&7),y+5+(h>>>23&7),2,1,'#eef1f8');
  }else if(k>=17&&k<=20){ // straight sea or lake shore: shallows fade out from the bank and foam washes in on the shore's own beat
   const s=k-17,q=(t*2.2+(s<2?tx:ty)*.8+s|0)&3,o=h>>>3&3;
   const d=11-2*q;tl_s(x,y,s,d,1,o,6,'#5b8fd0');tl_s(x,y,s,d+1,1,o+8,5,'#5b8fd0');tl_s(x,y,s,d-1,1,o+2,2,'#9cc4ee'); // ripples run in to the bank
   if(q>1){tl_s(x,y,s,q===2?2:1,1,1+o,4,'#eef1f8');tl_s(x,y,s,q===2?2:1,1,8+(h>>>5&3),5,'#eef1f8');if(q===3)tl_s(x,y,s,2,1,5+o,6,'#9cc4ee')}
  }else if(k===21){ // road edge: a worn darker rut along the grass and small stones half sunk in the verge
   const n=(tl_pv(get(tx,ty-1))?0:1)|(tl_pv(get(tx,ty+1))?0:2)|(tl_pv(get(tx-1,ty))?0:4)|(tl_pv(get(tx+1,ty))?0:8);
   for(let s=0;s<4;s++){if(!(n>>s&1))continue;const v=get(tx+(s===3)-(s===2),ty+(s===1)-(s===0));if(v===3||v===6||v===22)continue;const o=h>>>(s*5+3)&31;
    if(night<.5){tl_s(x,y,s,3,1,0,16,'#a3865a');tl_s(x,y,s,4,1,(o&7),7,'#a3865a')} // the rut is lost in the dark; the stones still catch the lamps
    if(o&24){const j=1+(o&3);tl_s(x,y,s,1,2,j,3,'#6a675c');tl_s(x,y,s,1,1,j,2,'#b5b2a3')}
    if((o&24)!==8){const j=9+(o>>2&3);tl_s(x,y,s,2,2,j,2,'#6a675c');tl_s(x,y,s,2,1,j,1,'#9c998b')}}
  }else if(k===12){ // lily pads rock a pixel on the swell: a big notched pad, often a small one, one in three in flower
   const b=Math.sin(t*1.1+(h&15))>.6?1:0,px=x+2+(h>>>4&3),py=y+3+(h>>>6&3)+b;
   R(px+1,py,5,6,'#245a22');R(px,py+1,7,4,'#245a22');R(px+1,py+1,5,3,'#3e8a45');R(px+1,py+1,3,1,'#6fae52');R(px+3,py+3,1,3,'#2d5f9a');R(px+1,py+6,5,1,'#1f4a7c');
   if(h>>>8&3){const qx=x+10-(h>>>9&1),qy=y+11-(h>>>10&1)*8-b;R(qx,qy,4,3,'#245a22');R(qx,qy,3,2,'#3e8a45');R(qx,qy,2,1,'#6fae52')}
   if(!((h>>>11)%3)){const c=h>>>14&1?'#e86a8a':'#f5f5f5',fx=px+2,fy=py;R(fx,fy+1,4,2,c);R(fx+1,fy,2,4,c);R(fx+1,fy+1,2,2,'#f2d74e')}
  }else if(k===8){ // tall grass: clumps of tall blades at a random spot in the tile, in three shapes; tips lean with the gusts, some carry seed heads
   const g=w*(.65+.35*Math.sin(t*2.3+tx*2.1+ty*1.3)),f=g>.22?1:g<-.22?-1:Math.sin(t*1.7+(h&31))>.94?1:0,bx=x+(h>>>5&7)%7,by=y+12+(h>>>8&3),S=h>>>10&1?'#e8d59a':'#86c063',m=(h>>>11)%3;
   if(night>.5){R(bx+2,by-8,1,8,'#6fae52');R(bx+5+f,by-10,1,10,'#5f9c47');continue} // in the dark a few blades read the same
   if(m===0){R(bx-1,by-1,11,2,'#3e7430');R(bx,by-6,1,6,'#5f9c47');R(bx+f,by-8,1,2,'#6fae52');R(bx+2,by-8,1,8,'#6fae52');R(bx+2+f,by-11,1,3,S);
    R(bx+4,by-6,1,6,'#4f8a3a');R(bx+4+f,by-9,1,3,'#6fae52');R(bx+6,by-9,1,9,'#6fae52');R(bx+6+f,by-12,1,3,S);R(bx+8,by-5,1,5,'#5f9c47');R(bx+8+f,by-7,1,2,'#6fae52')}
   else if(m===1){R(bx,by-1,6,2,'#3e7430');R(bx+1,by-7,1,7,'#5f9c47');R(bx+1+f,by-9,1,2,S);R(bx+3,by-10,1,10,'#6fae52');R(bx+3+f,by-13,1,3,S);R(bx+5,by-6,1,6,'#5f9c47');R(bx+5+f,by-8,1,2,'#6fae52')}
   else{R(bx,by-1,4,2,'#3e7430');R(bx+1,by-5,1,5,'#6fae52');R(bx+1+f,by-7,1,2,S);R(bx+3,by-4,1,4,'#5f9c47');
    const cx=x+9-(h>>>13&3),cy=y+8+(h>>>15&3);R(cx,cy-1,5,2,'#3e7430');R(cx+1,cy-7,1,7,'#6fae52');R(cx+1+f,cy-9,1,2,S);R(cx+3,cy-5,1,5,'#5f9c47')}
  }else if(k===9){ // flower clump: one kind per patch, five open blooms on dark leaves, the odd white one
   const c=tl_FC[whash(tx>>2,ty>>2,303)*3|0],d=h>>>20&1?'#f5f5f5':c,ox=x+1+(h>>>5&3),oy=y+1+(h>>>7&3);
   if(night>.5){for(let j=0;j<5;j++)R(ox+[2,7,11,4,9][j],oy+[3,1,5,8,10][j],1,1,j===3?d:c);continue} // at night only the blooms catch the light
   R(ox+2,oy+5,8,3,'#3e7430');R(ox+5,oy+9,6,2,'#3e7430');
   for(let j=0;j<5;j++){const px=ox+[1,6,10,3,8][j]+(h>>>(9+j*2)&1),py=oy+[2,0,4,7,9][j],e=j===3?d:c;R(px,py+1,3,1,e);R(px+1,py,1,3,e);R(px+1,py+1,1,1,'#c08a2e')}
  }else if(k===10){ // cattails: tall stems with brown heads, nodding in the wind
   const g=w*(.65+.35*Math.sin(t*1.9+tx*1.7+ty)),f=g>.22?1:g<-.22?-1:0,bx=x+1+(h>>>5&7)%6,by=y+13+(h>>>8&3)%3;
   R(bx-1,by,10,1,'#2c4430');R(bx,by-8,1,8,'#4b7a44');R(bx+3,by-11,1,11,'#5f9c47');R(bx+6,by-7,1,7,'#4b7a44');
   R(bx+1,by-5,1,4,'#6fae52');R(bx+5,by-4,1,3,'#6fae52');R(bx-1,by-3,1,2,'#5f9c47');R(bx+8,by-3,1,3,'#6fae52');
   R(bx+f,by-11,2,4,'#5a3a1c');R(bx+f,by-11,1,3,'#8a5a2b');R(bx+3+f,by-15,2,4,'#5a3a1c');R(bx+3+f,by-15,1,3,'#8a5a2b');R(bx+3+f,by-17,1,2,'#4b7a44');R(bx+6+f,by-10,2,3,'#5a3a1c');R(bx+6+f,by-10,1,2,'#8a5a2b');
  }else{ // 11: a fallen column drum, or the square base it stood on
   const px=x+2+(h>>>5&3),py=y+5+(h>>>7&3);
   if(h>>>9&1){R(px+1,py+5,10,1,'#00000040');R(px,py,10,5,'#8e8b7e');R(px,py,10,1,'#b5b2a3');R(px,py+4,10,1,'#6a675c');R(px+2,py+1,1,3,'#6a675c');R(px+5,py+1,1,3,'#6a675c');R(px+9,py+1,1,3,'#9c998b');R(px+3,py,2,1,'#4b7a44')}
   else{R(px+1,py+7,9,1,'#00000040');R(px,py+2,9,5,'#7d7a6e');R(px,py+2,9,1,'#9c998b');R(px,py+6,9,1,'#55524a');R(px+2,py,5,4,'#8e8b7e');R(px+2,py,5,1,'#b5b2a3');R(px+6,py+1,1,3,'#6a675c');R(px,py+4,2,1,'#4b7a44')}
  }
 }}
 if(night>.15&&L)for(let j=0;j<L.length;j++){const lx=L[j][0],ly=L[j][1],r=Math.min(L[j][2]||0,160);if(r<24)continue;
  const ax=Math.max(x0,(lx-r)/16|0),bx=Math.min(x1-1,(lx+r)/16|0),ay=Math.max(y0,(ly-r)/16|0),by=Math.min(y1-1,(ly+r)/16|0),lt=lx/16|0;
  for(let ty=ay;ty<=by;ty++)for(let tx=ax;tx<=bx;tx++){if(get(tx,ty)!==3)continue;if(dc_k(tx,ty)<12){const n=tl_nb(3,tx,ty);if(n===15||n&&!dc_plain(tx,ty,n))continue}
   const X=tx*16,Y=ty*16,d=Math.hypot(X+8-lx,Y+8-ly);if(d>=r)continue;
   const h=tl_h(tx,ty),q=(t*3+(h&7)|0)&3;ctx.globalAlpha=Math.min(1,(1-d/r)*2.2)*Math.min(1,night*2);
   R(X+3+(h>>>3&3)+(q&1),Y+5+(h>>>5&3),4,1,'#ffd97a');R(X+8+(h>>>7&3)-(q>>1),Y+10+(h>>>9&1),3,1,q<2?'#ffe9a8':'#f5b942');
   if(tx===lt&&Y>ly){R(X+5+(q>>1),Y+2+q,5,1,'#ffe9a8');R(X+6-(q&1),Y+8+(q>>1),4,1,'#ffd97a')}} // straight below the light: the brighter broken column
  ctx.globalAlpha=1}
}
