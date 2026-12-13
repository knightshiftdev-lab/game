// Knight Shift v0.5 interiors: room shell, rug and furniture for the insides of players' houses.
// Uses R, thash, lights from the game script. Helpers are prefixed in_.
const in_O='#1a1420',in_SH='#00000055',in_HL='#ffffff33',in_DK='#00000033';
const in_F1=['#a3865a','#967a50','#ad9062'],in_F2=['#b07c42','#a8743c','#b98548'],in_F3=['#a39a84','#ada48e','#989079'];

// ---------- room shell ----------
// top face of a wall run seen from above: lit edge, shaded edge, joints every s px (s=0: none)
function in_wtop(x,y,w,h,c,hi,sh,s){
 if(w<1||h<1)return;
 R(x,y,w,h,c);
 if(w>h){R(x,y,w,1,hi);R(x,y+h-1,w,1,sh);if(s)for(let i=x+s-1;i<x+w-1;i+=s)R(i,y+1,1,h-2,sh)}
 else{R(x,y,1,h,hi);R(x+w-1,y,1,h,sh);if(s)for(let i=y+s-1;i<y+h-1;i+=s)R(x+1,i,w-2,1,sh)}
}
// what a window looks out on
function in_sky(x,y,w,h,night){
 if(night){
  R(x,y,w,h,'#1c2a52');R(x,y+h-3,w,3,'#263a6b');
  R(x+1,y+2,1,1,'#eef1f8');R(x+2,y+h-4,1,1,'#c9d1e6');R(x+w-2,y+h-2,1,1,'#eef1f8');
  R(x+w-4,y+1,1,1,'#ffe9a8');R(x+w-3,y+2,1,2,'#ffe9a8');R(x+w-4,y+4,1,1,'#ffe9a8');
 }else{
  R(x,y,w,h,'#5b8fd0');R(x,y+h-4,w,4,'#9cc4ee');
  R(x+2,y+2,3,1,'#eef1f8');R(x+1,y+3,5,1,'#eef1f8');
 }
}
// lv1: rough planks of uneven length and tone
function in_floor1(ox,oy,fw,fh){
 for(let j=0,y=oy;y<oy+fh;j++,y+=8){
  let x=ox,k=0;
  while(x<ox+fw){
   const h=thash(j*7+k,j+31)>>>3,w=Math.min(ox+fw-x,18+(h%5)*7);
   R(x,y,w,8,in_F1[h%3]);R(x,y,w,1,'#ffffff1c');R(x,y+7,w,1,'#5e4428');R(x+w-1,y,1,7,'#5e4428');
   if(h&8)R(x,y+6,w,1,'#00000030');
   if(w>12){
    R(x+3+(h>>4)%(w-9),y+3,5,1,'#8f744c');
    if(h&16)R(x+2+(h>>8)%(w-6),y+2+(h>>6&1)*2,2,2,'#7a5f3c');
   }
   R(x+1,y+1,1,1,'#5e4428');
   x+=w;k++;
  }
 }
}
// lv2: neat boards with staggered joints
function in_floor2(ox,oy,fw,fh){
 for(let j=0,y=oy;y<oy+fh;j++,y+=8){
  for(let x=ox-(j*12)%32,k=0;x<ox+fw;x+=32,k++){
   const x0=x<ox?ox:x,w=Math.min(x+32,ox+fw)-x0;
   R(x0,y,w,8,in_F2[(thash(k+3,j+5)>>>3)%3]);
   if(x>ox){R(x,y,1,7,'#8a5a2b');R(x+2,y+2,1,1,'#8a5a2b');R(x+2,y+5,1,1,'#8a5a2b')}
  }
  R(ox,y,fw,1,'#ffffff26');R(ox,y+7,fw,1,'#8a5a2b');
 }
}
// lv3: stone flags in running bond inside a plank border
function in_floor3(ox,oy,fw,fh){
 const ix=ox+8,iy=oy+8,iw=fw-16,ih=fh-16;
 R(ox,oy,fw,fh,'#8a5a2b');
 R(ox,oy,fw,1,'#a8743c');R(ox,oy+fh-8,fw,1,'#a8743c');R(ox,oy+8,1,fh-16,'#a8743c');R(ox+fw-8,oy+8,1,fh-16,'#a8743c');
 R(ox,oy+4,fw,1,'#6b4420');R(ox,oy+fh-4,fw,1,'#6b4420');R(ox+4,oy+8,1,fh-16,'#6b4420');R(ox+fw-4,oy+8,1,fh-16,'#6b4420');
 for(let i=ox+23;i<ox+fw-1;i+=24){R(i,oy,1,4,'#6b4420');R(i-12,oy+5,1,3,'#6b4420');R(i,oy+fh-8,1,4,'#6b4420');R(i-12,oy+fh-3,1,3,'#6b4420')}
 for(let i=oy+27;i<oy+fh-9;i+=24){R(ox,i,4,1,'#6b4420');R(ox+5,i-10,3,1,'#6b4420');R(ox+fw-8,i,4,1,'#6b4420');R(ox+fw-3,i-10,3,1,'#6b4420')}
 R(ix-1,iy-1,iw+2,ih+2,'#4a2f17');R(ix,iy,iw,ih,'#756f60');
 for(let j=0,y=iy;y<iy+ih;j++,y+=16){
  for(let x=ix-(j&1)*8,k=0;x<ix+iw;x+=16,k++){
   const x0=x<ix?ix:x,w=Math.min(x+16,ix+iw)-x0-1,h=thash(k+11,j+90)>>>3;
   if(w<1)continue;
   R(x0,y,w,15,in_F3[h%3]);R(x0,y,w,1,'#ffffff26');R(x0,y,1,15,'#ffffff1a');R(x0+w-1,y+1,1,14,'#00000014');
   if(w>8&&(h&4))R(x0+3+(h>>3)%(w-7),y+4+(h>>7)%8,3,1,'#00000026');
  }
 }
}
// lv1 window: small opening with open plank shutters
function in_win1(x,y,night){
 R(x-6,y-1,20,10,'#4a2f17');in_sky(x,y,8,8,night);
 R(x+4,y,1,8,'#4a2f17');R(x,y+4,8,1,'#4a2f17');
 R(x-5,y,4,8,'#a8743c');R(x+9,y,4,8,'#a8743c');R(x-5,y,4,1,'#c9a066');R(x+9,y,4,1,'#c9a066');
 R(x-5,y+3,4,1,'#6b4420');R(x-5,y+6,4,1,'#6b4420');R(x+9,y+3,4,1,'#6b4420');R(x+9,y+6,4,1,'#6b4420');
 R(x-2,y+9,12,1,'#c9a066');R(x-2,y+10,12,1,in_DK);
}
// lv2 window: timber frame, cross bars, red curtains
function in_win2(x,y,night){
 R(x-1,y-1,13,1,'#4a2f17');R(x,y,11,13,'#6b4420');in_sky(x+1,y+1,9,11,night);
 R(x+5,y+1,1,11,'#6b4420');R(x+1,y+6,9,1,'#6b4420');
 R(x+1,y+1,2,11,'#9c3b2e');R(x+8,y+1,2,11,'#9c3b2e');R(x+1,y+1,1,11,'#c0563f');R(x+8,y+1,1,11,'#c0563f');
 R(x+3,y+1,1,3,'#9c3b2e');R(x+7,y+1,1,3,'#9c3b2e');
 R(x-1,y+13,13,1,'#a8743c');R(x-1,y+14,13,1,in_DK);
}
// lv3 window: tall leaded light between drapes
function in_win3(x,y,night){
 R(x-1,y,11,20,'#4a4046');in_sky(x+1,y+1,7,17,night);
 R(x+1,y+1,1,1,'#4a4046');R(x+7,y+1,1,1,'#4a4046');R(x+4,y+1,1,17,'#4a4046');R(x+1,y+6,7,1,'#4a4046');R(x+1,y+12,7,1,'#4a4046');
 R(x-3,y-1,3,20,'#9c3b2e');R(x+9,y-1,3,20,'#9c3b2e');R(x-3,y-1,1,20,'#c0563f');R(x+9,y-1,1,20,'#c0563f');R(x-1,y+3,1,16,'#7a2c22');R(x+11,y+3,1,16,'#7a2c22');
 R(x-4,y-2,17,1,'#f5b942');R(x-4,y-1,17,1,'#c08a2e');
 R(x-1,y+19,11,2,'#9c998b');R(x-1,y+21,11,1,in_DK);
}
// wall torch in an iron bracket; (x,y) is the top-left of the 3 px wide cup
function in_torch(x,y,t){
 const f=((Math.floor(t*9+x)%3)+3)%3;
 R(x-4,y-8,11,13,'#ffb34718');R(x-2,y-6,7,9,'#ffb34730');
 R(x,y+2,3,8,in_O);R(x+1,y+3,1,6,'#8a5a2b');R(x-1,y,5,4,in_O);R(x,y+1,3,2,'#5a4e54');R(x,y+1,3,1,'#7f8bad');
 R(x-1,y+8,5,2,in_O);R(x,y+8,3,1,'#5a4e54');
 R(x,y-3,3,4,'#c8421c');R(x,y-2,3,3,'#ff7a2a');R(x+1,y-1,1,2,'#ffb347');R(x+f,y-5+(f&1),1,2,'#ff7a2a');R(x+1,y-4,1,1,'#ffb347');
 lights.push([x+1,y-2]);
}
// back walls: (x,y,w) is the full 28 px tall face including the 4 px top cap
function in_wall1(ox,oy,fw,night){
 const x=ox-6,w=fw+12,y=oy-28;
 in_wtop(x,y,w,4,'#8a5a2b','#b98548','#4a2f17',0);
 for(let j=0;j<3;j++){
  const ly=y+4+j*8;
  R(x,ly,w,8,'#8a5a2b');R(x,ly,w,1,'#a8743c');R(x,ly+1,w,1,'#b98548');R(x,ly+5,w,2,'#6b4420');R(x,ly+7,w,1,'#3a2412');
  for(let i=x+9+j*5;i<x+w-12;i+=23){const h=thash(i,j+7)>>>3;R(i+h%9,ly+3,4+h%5,1,'#6b4420');if(h&32)R(i+11,ly+2,2,2,'#5e3b1c')}
  R(x,ly,4,7,'#c9a066');R(x+1,ly+2,2,3,'#a8743c');R(x+4,ly,1,7,'#4a2f17');
  R(x+w-4,ly,4,7,'#c9a066');R(x+w-3,ly+2,2,3,'#a8743c');R(x+w-5,ly,1,7,'#4a2f17');
 }
 in_win1(ox+12,oy-19,night); // left of the shelf the engine hangs at ox+30
}
function in_wall2(ox,oy,fw,night){
 const x=ox-6,w=fw+12,y=oy-28,cx=ox+(fw>>1),bm='#6b4420',bh='#8a5a2b',d=Math.round(((fw>>1)-30)*.35);
 in_wtop(x,y,w,4,bm,bh,'#4a2f17',0);
 R(x,y+4,w,24,'#e8dcc0');R(x,y+6,w,2,'#00000022');R(x,y+19,w,5,'#ddd0b0');
 for(let i=x+7;i<x+w-6;i+=13){const h=thash(i,3)>>>3;R(i+h%7,y+9+(h>>4)%9,2,1,'#d3c5a3')}
 R(x,y+4,w,2,bm);R(x,y+24,w,4,bm);R(x,y+24,w,1,bh);R(x,y+27,w,1,'#4a2f17');
 R(x,y+6,3,18,bm);R(x,y+6,1,18,bh);R(x+w-3,y+6,3,18,bm);R(x+w-3,y+6,1,18,bh);
 R(cx-32,y+6,3,18,bm);R(cx-32,y+6,1,18,bh);R(cx+29,y+6,3,18,bm);R(cx+29,y+6,1,18,bh);
 in_win2(ox+d-6,oy-21,night);in_win2(ox+fw-d-5,oy-21,night);
}
function in_wall3(ox,oy,fw,t,night){
 const x=ox-6,w=fw+12,y=oy-28,cx=ox+(fw>>1),z=(fw>>1)-30,sd='#6a675c';
 in_wtop(x,y,w,4,'#8e8b7e','#9c998b',sd,12);
 R(x,y+4,w,24,'#8e8b7e');
 for(let j=0;j<4;j++){
  const cy=y+4+j*6;
  R(x,cy,w,1,'#9c998b');R(x,cy+5,w,1,sd);
  for(let i=x+6+(j&1)*8;i<x+w-1;i+=16)R(i,cy+1,1,4,sd);
 }
 R(x,y+4,w,2,'#00000022');
 // one window each side of the shelf the engine hangs at ox+30, both left of the fireplace zone
 in_win3(ox+8,oy-25,night);in_win3(ox+z-15,oy-25,night);
 // torches flank the fireplace; the right one stays out of the trophy third
 in_torch(cx-26,oy-17,t);in_torch(Math.min(cx+23,ox+((fw*2/3)|0)-7),oy-17,t+.4);
}
function in_room(lv,ox,oy,rw,rh,t,night){
 ox=Math.round(ox);oy=Math.round(oy);
 const fw=rw*16,fh=rh*16,by=oy+fh,gx=ox+(fw>>1)-10;
 const st=lv===3||lv===5,c=st?'#8e8b7e':lv>1?'#6b4420':'#8a5a2b',hi=st?'#9c998b':lv>1?'#8a5a2b':'#b98548',sh=st?'#6a675c':'#4a2f17',s=st?12:0;
 R(ox-7,oy-29,fw+14,fh+36,in_O);
 if(lv===4)in_floor4(ox,oy,fw,fh);else if(lv===5)in_floor5(ox,oy,fw,fh);else if(lv>2)in_floor3(ox,oy,fw,fh);else if(lv>1)in_floor2(ox,oy,fw,fh);else in_floor1(ox,oy,fw,fh);
 // the back and left walls shade the floor; a thin dark line seats the other two
 R(ox,oy,fw,2,'#00000050');R(ox,oy+2,fw,2,'#00000028');R(ox,oy+4,2,fh-4,'#00000028');
 R(ox+fw-1,oy+4,1,fh-4,'#0000001c');R(ox,by-1,fw,1,'#0000001c');
 if(lv===4)in_wall4(ox,oy,fw,t,night);else if(lv===5)in_wall5(ox,oy,fw,t,night);else if(lv>2)in_wall3(ox,oy,fw,t,night);else if(lv>1)in_wall2(ox,oy,fw,night);else in_wall1(ox,oy,fw,night);
 // side walls and the bottom wall with its door gap
 in_wtop(ox-6,oy,6,fh+6,c,hi,sh,s);in_wtop(ox+fw,oy,6,fh+6,c,hi,sh,s);
 in_wtop(ox,by,gx-ox,6,c,hi,sh,s);in_wtop(gx+20,by,ox+fw-gx-20,6,c,hi,sh,s);
 R(ox-1,oy,1,fh,in_DK);R(ox-5,by,5,1,hi);R(ox+fw,by,5,1,hi);
 // stone threshold with a woven mat lying across it
 R(gx,by,20,6,in_O);R(gx+1,by,18,6,'#a3865a');R(gx+1,by+5,18,1,'#8f744c');
 R(gx+1,by-5,18,10,'#00000066');R(gx+2,by-4,16,8,'#c9ad7c');R(gx+2,by-4,16,1,'#e0c898');R(gx+2,by+3,16,1,'#a3865a');
 R(gx+3,by-2,14,1,'#9c3b2e');R(gx+3,by+1,14,1,'#9c3b2e');
 for(let i=0;i<4;i++)R(gx+4+i*4,by-1,2,2,'#8f744c');
}

// ---------- rug ----------
function in_rug(x,y,w,h,col){
 const bx=x+2,bw=w-4;
 for(let i=1;i<h-1;i+=2){R(x,y+i,2,1,'#e8dcc0');R(x+w-2,y+i,2,1,'#e8dcc0')}
 R(bx,y,bw,h,col);R(bx,y,bw,h,'#00000059');R(bx+1,y+1,bw-2,h-2,col);R(bx+1,y+1,bw-2,h-2,'#0000002b');
 if(bw<14||h<14)return;
 // border band with a dashed weave, then a pale line around the field
 for(let i=bx+3;i<bx+bw-4;i+=4){R(i,y+2,2,1,'#ffffff77');R(i,y+h-3,2,1,'#ffffff77')}
 for(let j=y+5;j<y+h-6;j+=4){R(bx+2,j,1,2,'#ffffff77');R(bx+bw-3,j,1,2,'#ffffff77')}
 R(bx+4,y+4,bw-8,h-8,'#ffe9a8aa');R(bx+5,y+5,bw-10,h-10,col);
 R(bx+5,y+5,bw-10,1,'#ffffff1e');R(bx+5,y+h-6,bw-10,1,'#00000026');R(bx+bw-6,y+5,1,h-10,'#00000026');
 // centre lozenge and corner knots
 const mx=bx+(bw>>1),my=y+(h>>1),r=Math.min(h-14>>1,bw-14>>1,7);
 for(let k=0;k<r;k++){R(mx-(r-k)*2,my-k-1,(r-k)*4,1,'#ffffff2e');R(mx-(r-k)*2,my+k,(r-k)*4,1,'#ffffff2e')}
 if(r>2){R(mx-2,my-2,4,4,'#00000040');R(mx-1,my-1,2,2,'#ffe9a8aa')}
 R(bx+7,y+7,2,2,'#ffe9a888');R(bx+bw-9,y+7,2,2,'#ffe9a888');R(bx+7,y+h-9,2,2,'#ffe9a888');R(bx+bw-9,y+h-9,2,2,'#ffe9a888');
}

// ---------- furniture ----------
function in_bed(x,y){
 const bl='#2a4a8a',bd='#1f3668';
 R(x+2,y+30,17,1,in_SH);R(x+18,y+4,1,26,in_SH);
 R(x,y,18,30,in_O);
 // headboard
 R(x+1,y+1,16,5,'#8a5a2b');R(x+1,y+1,16,1,'#c9a066');R(x+1,y+2,16,1,'#a8743c');R(x+1,y+5,16,1,'#6b4420');
 R(x+1,y+2,2,4,'#6b4420');R(x+15,y+2,2,4,'#6b4420');R(x+6,y+3,1,2,'#6b4420');R(x+11,y+3,1,2,'#6b4420');
 // side rails, sheet, pillow
 R(x+1,y+6,1,20,'#a8743c');R(x+16,y+6,1,20,'#6b4420');
 R(x+2,y+6,14,7,'#efe6cc');R(x+2,y+6,14,1,'#c9bd9c');
 R(x+4,y+7,10,4,'#fbf6e6');R(x+4,y+11,10,1,'#c9bd9c');R(x+13,y+8,1,3,'#ddd2b4');R(x+4,y+7,1,1,'#efe6cc');R(x+13,y+7,1,1,'#efe6cc');
 // blanket: turned-back top, gold stripe, soft folds
 R(x+2,y+13,14,13,bl);R(x+2,y+13,14,2,'#4a72b8');R(x+2,y+15,14,1,bd);
 R(x+2,y+16,1,10,'#3b62a8');R(x+14,y+16,2,10,bd);R(x+2,y+25,14,1,bd);
 R(x+6,y+21,1,4,'#24407a');R(x+10,y+20,1,5,'#24407a');
 R(x+2,y+17,14,2,'#f5b942');R(x+2,y+17,12,1,'#ffd97a');R(x+14,y+17,2,2,'#c08a2e');
 // footboard
 R(x+1,y+26,16,3,'#8a5a2b');R(x+1,y+26,16,1,'#a8743c');R(x+1,y+28,16,1,'#6b4420');R(x+1,y+27,2,2,'#6b4420');R(x+15,y+27,2,2,'#6b4420');
}
function in_band(x,y){
 R(x,y+1,2,12,'#5a4e54');R(x,y+1,1,12,'#7f8bad');R(x,y+1,2,1,'#c9d1e6');R(x,y+6,2,1,'#3a3238');R(x+1,y+3,1,1,'#c9d1e6');R(x+1,y+10,1,1,'#c9d1e6');
}
function in_chest(x,y){
 R(x+2,y+14,17,1,in_SH);R(x+18,y+3,1,11,in_SH);
 R(x,y,18,14,in_O);
 // lid seen from above, then the front
 R(x+1,y+1,16,5,'#a8743c');R(x+1,y+1,16,1,'#c9a066');R(x+1,y+3,16,1,'#96672f');R(x+16,y+2,1,4,'#8a5a2b');
 R(x+1,y+6,16,7,'#8a5a2b');R(x+1,y+6,16,1,'#4a2f17');R(x+1,y+7,1,5,'#a8743c');R(x+16,y+7,1,6,'#6b4420');R(x+1,y+9,16,1,'#7a4e25');R(x+1,y+12,16,1,'#6b4420');
 in_band(x+3,y);in_band(x+13,y);
 // gold lock
 R(x+6,y+4,6,6,in_O);R(x+7,y+5,4,4,'#f5b942');R(x+7,y+5,4,1,'#ffd97a');R(x+7,y+8,4,1,'#c08a2e');R(x+8,y+6,2,2,in_O);
}
function in_fire(x,y,t){
 const st='#8e8b7e',sl='#9c998b',sd='#6a675c',f=t*10,g=Math.sin(t*7)>0?1:0;
 // warm glow on the floor in front
 R(x+2,y+30,32,3,'#ffb34740');R(x+5-g,y+33,26+g*2,3,'#ffb3472c');R(x+9,y+36,18,2,'#ffb3471a');
 R(x+5,y,26,9,in_O);R(x,y+7,36,6,in_O);R(x+1,y+12,34,18,in_O);
 // chimney breast
 R(x+6,y+1,24,7,st);R(x+6,y+1,24,1,sl);R(x+6,y+2,1,6,sl);R(x+28,y+2,2,6,sd);R(x+6,y+4,24,1,sd);
 R(x+13,y+2,1,2,sd);R(x+22,y+2,1,2,sd);R(x+10,y+5,1,3,sd);R(x+18,y+5,1,3,sd);R(x+25,y+5,1,3,sd);
 // wooden mantel
 R(x+1,y+8,34,4,'#8a5a2b');R(x+1,y+8,34,1,'#c9a066');R(x+1,y+9,34,1,'#a8743c');R(x+1,y+11,34,1,'#6b4420');
 // stone surround
 R(x+2,y+12,32,17,st);R(x+2,y+12,32,1,sd);R(x+2,y+13,1,16,sl);R(x+32,y+13,2,16,sd);
 R(x+2,y+18,7,1,sd);R(x+27,y+18,7,1,sd);R(x+2,y+24,7,1,sd);R(x+27,y+24,7,1,sd);R(x+5,y+13,1,5,sd);R(x+30,y+19,1,5,sd);R(x+6,y+25,1,4,sd);R(x+29,y+25,1,4,sd);
 R(x+9,y+13,18,2,sl);R(x+13,y+13,1,2,sd);R(x+22,y+13,1,2,sd);R(x+17,y+13,2,2,'#b0ad9e');
 // opening, back wall lit by the fire
 R(x+8,y+15,20,14,in_O);R(x+9,y+16,18,13,'#2a1a1c');
 R(x+10,y+19,16,10,'#7a1f1070');R(x+12,y+21,12,8,'#c8421c40');
 // flames: three nested layers of flickering tongues
 for(let i=0;i<6;i++){
  const h=8-Math.abs(i*2-5)+Math.round(1.5*Math.sin(f+i*2.3)),fx=x+12+i*2;
  R(fx,y+27-h,2,h,'#c8421c');
  if(h>2)R(fx,y+29-h,2,h-2,'#ff7a2a');
  if(h>4)R(fx,y+31-h,2,h-4,'#ffb347');
  if(h>6)R(fx,y+33-h,2,h-6,'#ffe9a8');
 }
 const sp=Math.floor(t*11)%8;R(x+13+(sp*5)%10,y+23-sp,1,1,'#ffb347');
 // logs and embers
 R(x+10,y+25,16,4,in_O);R(x+11,y+26,14,2,'#6b4420');R(x+11,y+26,14,1,'#8a5a2b');R(x+11,y+26,2,2,'#c9a066');R(x+23,y+26,2,2,'#c9a066');
 R(x+14,y+28,8,1,'#ff7a2a');R(x+15+g*3,y+28,2,1,'#ffb347');
 lights.push([x+18,y+24]);
}
function in_stool(x,y){
 R(x,y,7,5,in_O);R(x,y+4,3,3,in_O);R(x+4,y+4,3,3,in_O);R(x+1,y+5,1,1,'#6b4420');R(x+5,y+5,1,1,'#6b4420');
 R(x+1,y+1,5,3,'#a8743c');R(x+1,y+1,5,1,'#c9a066');R(x+1,y+3,5,1,'#8a5a2b');
}
function in_table(x,y){
 R(x+2,y+13,27,4,in_DK);R(x+3,y+17,26,1,in_SH);
 // legs, top, apron
 R(x+1,y+12,4,5,in_O);R(x+25,y+12,4,5,in_O);R(x+2,y+13,2,3,'#6b4420');R(x+26,y+13,2,3,'#6b4420');
 R(x,y+3,30,10,in_O);
 R(x+1,y+4,28,6,'#a8743c');R(x+1,y+4,28,1,'#c9a066');R(x+1,y+7,28,1,'#96672f');R(x+27,y+5,2,5,'#96672f');
 R(x+1,y+10,28,2,'#8a5a2b');R(x+1,y+11,28,1,'#6b4420');
 in_stool(x+5,y+11);in_stool(x+18,y+11);
 // loaf
 R(x+3,y+4,8,5,in_O);R(x+4,y+5,6,3,'#c9903c');R(x+4,y+5,6,1,'#e6b866');R(x+6,y+5,1,2,'#8f5f24');R(x+8,y+5,1,2,'#8f5f24');R(x+4,y+7,6,1,'#a8743c');
 // mug
 R(x+21,y+3,5,6,in_O);R(x+26,y+5,1,3,in_O);R(x+22,y+4,3,4,'#aeb8d3');R(x+22,y+4,1,4,'#eef1f8');R(x+24,y+5,1,3,'#7f8bad');R(x+22,y+4,3,1,'#efe6cc');
 // candle in a brass dish, steady flame
 R(x+12,y+6,6,3,in_O);R(x+13,y+7,4,1,'#f5b942');R(x+13,y+7,1,1,'#ffd97a');
 R(x+14,y+2,3,5,in_O);R(x+15,y+3,1,4,'#efe6cc');
 R(x+14,y,3,3,'#ffd97a40');R(x+15,y,1,2,'#ffb347');R(x+15,y+1,1,1,'#ffe9a8');
 lights.push([x+15,y+1]);
}
// in_shelf(x,y,raids): raids (optional) is the knight's Raid Trophy count; up to three trophies take the places of the
// jars, book and pot from the right, and any beyond three show as gold studs along the plank
function in_shelf(x,y,raids){
 const k=Math.min(3,raids|0);
 // plank on two brackets
 R(x,y+7,22,4,in_O);R(x+1,y+8,20,2,'#a8743c');R(x+1,y+8,20,1,'#c9a066');R(x+1,y+9,20,1,'#8a5a2b');
 R(x+3,y+10,3,2,in_O);R(x+16,y+10,3,2,in_O);R(x+4,y+10,1,1,'#6b4420');R(x+17,y+10,1,1,'#6b4420');
 R(x+6,y+11,10,1,in_DK);
 if(k<3){ // clay pot
  R(x+2,y,5,3,in_O);R(x+1,y+2,7,5,in_O);R(x+3,y+1,3,1,'#c97a4c');R(x+3,y+2,3,1,'#8a4426');
  R(x+2,y+3,5,4,'#b0623a');R(x+2,y+3,1,3,'#c97a4c');R(x+6,y+3,1,4,'#8a4426');R(x+3,y+5,1,1,'#e8dcc0');R(x+5,y+5,1,1,'#e8dcc0');
 }
 if(k<2){ // book
  R(x+8,y+1,5,6,in_O);R(x+9,y+2,3,5,'#9c3b2e');R(x+9,y+2,1,5,'#c0563f');R(x+9,y+3,3,1,'#f5b942');R(x+9,y+6,3,1,'#f5b942');
 }
 if(k<1){
  // honey jar
  R(x+13,y+1,5,6,in_O);R(x+14,y+2,3,1,'#c9a066');R(x+14,y+3,3,4,'#f5b942');R(x+14,y+3,1,4,'#ffd97a');R(x+16,y+4,1,3,'#c08a2e');
  // small glazed pot
  R(x+17,y+3,5,4,in_O);R(x+18,y+4,3,3,'#3b74b4');R(x+18,y+4,3,1,'#5b8fd0');R(x+20,y+5,1,2,'#2d5f9a');
 }
 for(let i=0;i<k;i++){if(typeof raidTrophy==='function')raidTrophy(x+13-i*6,y-3);else{R(x+14-i*6,y-1,6,8,in_O);R(x+15-i*6,y,4,6,'#ffc95a')}}
 for(let i=3;i<Math.min(raids|0,9);i++)R(x+2+(i-3)*3,y+9,2,1,'#ffd97a');
}

// ---------- trophies ----------
function in_tgoblin(x,y){
 const g1='#86b83c',g2='#a9d455',g3='#5c8a2a';
 R(x,y+5,4,5,in_O);R(x+12,y+5,4,5,in_O);R(x+1,y+6,3,2,g1);R(x+1,y+6,2,1,g2);R(x+2,y+8,2,1,g3);R(x+12,y+6,3,2,g1);R(x+12,y+8,2,1,g3);
 R(x+3,y+4,10,10,in_O);R(x+4,y+5,8,8,g1);R(x+4,y+5,8,1,g2);R(x+4,y+6,1,5,g2);R(x+11,y+6,1,7,g3);R(x+4,y+12,8,1,g3);
 R(x+5,y+7,2,2,'#ffd23a');R(x+9,y+7,2,2,'#ffd23a');R(x+6,y+8,1,1,in_O);R(x+9,y+8,1,1,in_O);R(x+7,y+9,2,1,g3);
 R(x+5,y+11,6,1,in_O);R(x+6,y+11,1,1,'#efe6cc');R(x+9,y+11,1,1,'#efe6cc');
 R(x+4,y,8,5,in_O);R(x+5,y+3,6,1,'#f5b942');R(x+5,y+1,1,2,'#f5b942');R(x+7,y+1,2,2,'#ffd97a');R(x+10,y+1,1,2,'#c08a2e');R(x+7,y+3,2,1,'#d9533b');
}
function in_togre(x,y){
 const a='#9c998b',b='#b8b5a6',c='#6a675c',bn='#efe6cc';
 R(x+1,y+4,3,5,in_O);R(x+12,y+4,3,5,in_O);R(x+2,y+5,1,3,a);R(x+13,y+5,1,3,c);
 R(x+2,y+1,12,13,in_O);R(x+3,y+2,10,11,a);R(x+3,y+2,10,1,b);R(x+3,y+3,1,9,b);R(x+12,y+3,1,10,c);R(x+3,y+12,10,1,c);
 R(x+9,y+2,1,2,c);R(x+5,y+3,2,1,c);
 // heavy brow, ember eyes, tusks rising past the mouth
 R(x+3,y+5,10,2,'#4a4840');R(x+5,y+7,2,1,'#ffb347');R(x+9,y+7,2,1,'#ffb347');R(x+7,y+7,2,3,b);R(x+7,y+9,2,1,c);
 R(x+5,y+11,6,1,in_O);
 R(x+3,y+8,3,5,in_O);R(x+10,y+8,3,5,in_O);R(x+4,y+9,1,3,bn);R(x+11,y+9,1,3,bn);R(x+4,y+9,1,1,'#f7f4e8');R(x+11,y+11,1,1,'#d8c79a');
}
function in_tknight(x,y){
 const a='#2e2238',b='#4a3860',c='#1a1a22';
 R(x+3,y+1,10,14,in_O);R(x+4,y+2,8,12,a);R(x+4,y+2,8,1,'#6a5484');R(x+4,y+3,2,10,b);R(x+10,y+3,2,11,c);
 R(x+7,y+2,2,12,b);R(x+7,y+2,2,1,'#8a6ab0');
 R(x+4,y+6,8,3,in_O);R(x+5,y+7,6,1,'#b44dff');R(x+6,y+7,1,1,'#f0d6ff');R(x+9,y+7,1,1,'#f0d6ff');
 R(x+5,y+10,1,1,in_O);R(x+5,y+12,1,1,in_O);R(x+10,y+10,1,1,in_O);R(x+10,y+12,1,1,in_O);
 R(x+3,y+9,10,1,'#6a5484');
}
function in_tdragon(x,y){
 const a='#8e1f2a',b='#b8323e',c='#5c1220',bn='#efe6cc'; // same crimson as the living dragon
 R(x+1,y,4,6,in_O);R(x+11,y,4,6,in_O);R(x+2,y+1,2,4,bn);R(x+12,y+1,2,4,bn);R(x+3,y+3,1,2,'#d8c79a');R(x+13,y+3,1,2,'#d8c79a');
 R(x+2,y+4,12,8,in_O);R(x+3,y+5,10,6,a);R(x+3,y+5,10,1,b);R(x+3,y+6,1,4,b);R(x+12,y+6,1,5,c);
 R(x+4,y+10,8,6,in_O);R(x+5,y+10,6,5,a);R(x+5,y+10,1,4,b);R(x+10,y+10,1,5,c);R(x+5,y+14,6,1,c);
 R(x+7,y+5,2,7,b);
 R(x+4,y+7,3,2,'#ffd23a');R(x+9,y+7,3,2,'#ffd23a');R(x+5,y+7,1,2,in_O);R(x+10,y+7,1,2,in_O);R(x+4,y+6,3,1,c);R(x+9,y+6,3,1,c);
 R(x+6,y+12,1,1,in_O);R(x+9,y+12,1,1,in_O);R(x+6,y+15,1,1,bn);R(x+9,y+15,1,1,bn);
}
function in_twolf(x,y){
 const a='#8a8f9e',b='#b4b9c6',c='#5f6372';
 R(x+2,y,4,6,in_O);R(x+10,y,4,6,in_O);R(x+3,y+1,2,4,a);R(x+11,y+1,2,4,a);R(x+3,y+1,1,2,b);R(x+4,y+3,1,2,'#d9a0a0');R(x+11,y+3,1,2,'#d9a0a0');
 R(x+1,y+6,3,5,in_O);R(x+12,y+6,3,5,in_O);R(x+2,y+7,2,3,a);R(x+12,y+7,2,3,c);
 R(x+3,y+4,10,8,in_O);R(x+4,y+5,8,6,a);R(x+4,y+5,8,1,b);R(x+4,y+6,1,4,b);R(x+11,y+6,1,5,c);
 R(x+5,y+9,6,7,in_O);R(x+6,y+9,4,6,'#d3d6de');R(x+6,y+9,1,5,'#eef1f8');R(x+9,y+10,1,5,b);
 R(x+7,y+12,2,2,in_O);R(x+7,y+14,2,1,'#b4b9c6');
 R(x+5,y+7,2,1,'#ffd23a');R(x+9,y+7,2,1,'#ffd23a');R(x+6,y+7,1,1,in_O);R(x+9,y+7,1,1,in_O);
}
function in_tspider(x,y){
 // four legs a side, mirrored about the centre
 for(let s=0;s<2;s++){
  const m=s?1:-1,cx=s?x+10:x+5;
  R(cx+m*2,y+2,1,3,in_O);R(cx+m,y+4,1,2,in_O);
  R(cx+m*3,y+6,1,2,in_O);R(cx+m,y+7,1,1,in_O);R(cx+m*2,y+7,1,1,in_O);
  R(cx+m*3,y+10,1,2,in_O);R(cx+m,y+9,1,1,in_O);R(cx+m*2,y+9,1,1,in_O);
  R(cx+m*2,y+12,1,3,in_O);R(cx+m,y+11,1,2,in_O);
 }
 R(x+4,y+2,8,8,in_O);R(x+5,y+3,6,6,'#6a5484');R(x+5,y+3,6,1,'#8a6ab0');R(x+5,y+4,1,4,'#8a6ab0');R(x+10,y+4,1,5,'#4a3860');R(x+7,y+5,2,2,'#b0a0d0');
 R(x+5,y+9,6,6,in_O);R(x+6,y+10,4,4,'#6a5484');R(x+9,y+10,1,4,'#4a3860');
 R(x+6,y+11,1,1,'#ff3b30');R(x+9,y+11,1,1,'#ff3b30');R(x+7,y+10,2,1,'#ff3b30');R(x+7,y+13,1,1,'#e8e4d4');R(x+8,y+13,1,1,'#e8e4d4');
}
function in_tskeleton(x,y){
 const a='#e8e4d4',b='#f7f4e8',c='#b9b39e';
 R(x+2,y+1,12,10,in_O);R(x+3,y+2,10,8,a);R(x+3,y+2,10,1,b);R(x+3,y+3,1,6,b);R(x+12,y+3,1,7,c);
 R(x+4,y+10,8,5,in_O);R(x+5,y+10,6,4,a);R(x+10,y+10,1,4,c);
 R(x+4,y+5,3,3,in_O);R(x+9,y+5,3,3,in_O);R(x+7,y+8,2,2,in_O);R(x+5,y+6,1,1,'#5a4474');R(x+10,y+6,1,1,'#5a4474');
 R(x+5,y+12,6,1,in_O);R(x+6,y+11,1,3,in_O);R(x+8,y+11,1,3,in_O);R(x+10,y+11,1,3,c);
}
function in_tswords(x,y){
 for(let s=0;s<2;s++)for(let k=0;k<9;k++)R(s?x+11-k:x+3+k,y+12-k,3,3,in_O);
 for(let s=0;s<2;s++)for(let k=0;k<9;k++){
  const px=s?x+12-k:x+4+k,py=y+13-k;
  R(px,py,1,1,k<2?'#6b4420':k>2?(s?'#c9d1e6':'#eef1f8'):'#f5b942');
 }
 // cross-guards and pommels
 R(x+4,y+10,3,3,in_O);R(x+9,y+10,3,3,in_O);R(x+5,y+10,1,1,'#f5b942');R(x+7,y+12,1,1,'#f5b942');R(x+10,y+10,1,1,'#f5b942');R(x+8,y+12,1,1,'#f5b942');
 R(x+6,y+11,1,1,'#ffd97a');R(x+9,y+11,1,1,'#ffd97a');R(x+4,y+13,1,1,'#ffd97a');R(x+12,y+13,1,1,'#ffd97a');
}
function in_trophy(x,y,base){
 // shield-shaped wooden plaque
 R(x+1,y,14,14,in_O);R(x+2,y+14,12,2,in_O);R(x+4,y+16,8,1,in_O);R(x+6,y+17,4,1,in_O);R(x+15,y+2,1,12,in_DK);
 R(x+2,y+1,12,12,'#8a5a2b');R(x+3,y+13,10,2,'#8a5a2b');R(x+5,y+15,6,1,'#8a5a2b');R(x+7,y+16,2,1,'#6b4420');
 R(x+2,y+1,12,1,'#c9a066');R(x+2,y+2,1,11,'#a8743c');R(x+13,y+2,1,11,'#6b4420');R(x+11,y+13,2,2,'#6b4420');R(x+9,y+15,2,1,'#6b4420');
 if(base==='goblin')in_tgoblin(x,y);else if(base==='ogre')in_togre(x,y);else if(base==='knight')in_tknight(x,y);
 else if(base==='dragon')in_tdragon(x,y);else if(base==='wolf')in_twolf(x,y);else if(base==='spider')in_tspider(x,y);
 else if(base==='skeleton')in_tskeleton(x,y);else in_tswords(x,y);
}

// ---------- small decorations ----------
function in_barrel(x,y){
 R(x+2,y+14,11,1,in_SH);R(x+12,y+4,1,9,in_SH);
 R(x+1,y,10,14,in_O);R(x,y+2,12,10,in_O);
 R(x+2,y+1,8,12,'#8a5a2b');R(x+1,y+3,10,8,'#8a5a2b');
 R(x+1,y+4,2,7,'#a8743c');R(x+2,y+11,1,2,'#a8743c');R(x+9,y+4,2,7,'#6b4420');R(x+8,y+11,2,2,'#6b4420');
 R(x+4,y+4,1,9,'#6b4420');R(x+7,y+4,1,9,'#6b4420');
 // lid
 R(x+2,y+1,8,3,'#c9a066');R(x+3,y+2,6,1,'#a8743c');R(x+2,y+3,8,1,'#6b4420');R(x+2,y+1,1,1,'#a8743c');R(x+9,y+1,1,1,'#a8743c');
 // iron hoops
 R(x+1,y+5,10,1,'#7f8bad');R(x+1,y+5,2,1,'#c9d1e6');R(x+9,y+5,2,1,'#5a4e54');
 R(x+1,y+10,10,1,'#7f8bad');R(x+1,y+10,2,1,'#c9d1e6');R(x+9,y+10,2,1,'#5a4e54');
}
function in_plant(x,y){
 R(x+2,y+14,8,1,in_SH);
 // terracotta pot
 R(x+1,y+8,8,3,in_O);R(x+2,y+10,6,4,in_O);R(x+2,y+9,6,1,'#c97a4c');R(x+2,y+9,1,1,'#e09a6c');R(x+7,y+9,1,1,'#8a4426');
 R(x+3,y+10,4,3,'#b0623a');R(x+3,y+10,1,3,'#c97a4c');R(x+6,y+10,1,3,'#8a4426');
 // leaves
 R(x+2,y,6,9,in_O);R(x,y+2,10,6,in_O);
 R(x+3,y+1,4,7,'#3a7d33');R(x+1,y+3,8,4,'#3a7d33');
 R(x+3,y+1,2,2,'#58a14a');R(x+1,y+3,2,1,'#58a14a');R(x+5,y+3,2,1,'#58a14a');R(x+2,y+5,1,1,'#58a14a');
 R(x+7,y+5,2,2,'#2f6b2a');R(x+4,y+5,2,3,'#245a22');R(x+6,y+7,1,1,'#2f6b2a');
 R(x+6,y+2,1,1,'#ffd97a');R(x+2,y+6,1,1,'#d9533b');
}

// ---------- v0.14 levels 4 and 5 (agent B) ----------
// Engine contract: ROOM[4]=[14,9], ROOM[5]=[15,10] (suggested); in_room(4|5,...) draws their floor and walls. in_extra(lv,ox,oy,rw,rh) gives the
// extra furniture for levels 4-5 in the engine's f format {k,x,y,w,h,wall?} (push them after the usual ones); IN_FN maps the new kinds to
// their draw functions (x,y): stairs (lv4, up to the loft), tower (lv5, a spiral stair turret), bookcase, desk, armor (lv5 armour stand).
// Suggested THING lines: stairs 'The stairs creak up to the loft', tower 'The tower stair winds up into the dark', bookcase 'Old books and older maps',
// desk 'Ink, a quill and unpaid letters', armor 'Your old plate, polished'.
function in_extra(lv,ox,oy,rw,rh){
 const fw=rw*16,fh=rh*16,f=[{k:'bookcase',x:ox+58,y:oy-20,w:30,h:26,wall:1}];
 if(lv===4)f.push({k:'stairs',x:ox+fw-30,y:oy+24,w:28,h:62},{k:'desk',x:ox+5,y:oy+46,w:26,h:18});
 else if(lv>4)f.push({k:'tower',x:ox+1,y:oy+42,w:36,h:40},{k:'armor',x:ox+fw-22,y:oy+28,w:16,h:26},{k:'desk',x:ox+fw-40,y:oy+fh-48,w:26,h:18});
 return lv>3?f:[];
}
// lv4: parquet in a basket weave of 16 px squares inside a dark border
function in_floor4(ox,oy,fw,fh){
 R(ox,oy,fw,fh,'#5a3a1c');R(ox+3,oy+3,fw-6,fh-6,'#3a2412');
 for(let y=oy+4,j=0;y<oy+fh-4;y+=16,j++)for(let x=ox+4,i=0;x<ox+fw-4;x+=16,i++){const w=Math.min(16,ox+fw-4-x),h=Math.min(16,oy+fh-4-y),v=(i+j)&1;
  R(x,y,w,h,v?'#a8743c':'#9a6834');R(x,y,w,1,'#ffffff1e');for(let k=4;k<(v?w:h);k+=4)v?R(x+k,y,1,h,'#7a4e25'):R(x,y+k,w,1,'#7a4e25')}
}
// lv5: polished chequered stone with a dark border
function in_floor5(ox,oy,fw,fh){
 R(ox,oy,fw,fh,'#4a4046');R(ox+4,oy+4,fw-8,fh-8,'#2a2226');
 for(let y=oy+5,j=0;y<oy+fh-5;y+=16,j++)for(let x=ox+5,i=0;x<ox+fw-5;x+=16,i++){const w=Math.min(15,ox+fw-5-x),h=Math.min(15,oy+fh-5-y),v=(i+j)&1;
  R(x,y,w,h,v?'#bdb6a6':'#958e80');R(x,y,w,1,v?'#d2ccbe':'#a8a294');R(x,y+h-1,w,1,v?'#a39c8c':'#7c7568');if((thash(i,j)&3)===0)R(x+3,y+5,5,1,v?'#aaa392':'#878072')}
}
function in_wall4(ox,oy,fw,t,night){ // plaster over a panelled wainscot, a ceiling beam, one window left of the shelf, sconces either side of the fire
 const x=ox-6,w=fw+12,y=oy-28,cx=ox+(fw>>1);
 in_wtop(x,y,w,4,'#6b4420','#8a5a2b','#4a2f17',0);
 R(x,y+4,w,12,'#e8dcc0');R(x,y+4,w,3,'#6b4420');R(x,y+4,w,1,'#8a5a2b');R(x,y+7,w,1,'#00000030');
 R(x,y+16,w,12,'#8a5a2b');R(x,y+16,w,1,'#c9a066');R(x,y+17,w,1,'#6b4420');R(x,y+27,w,1,'#4a2f17');
 for(let i=x+3;i<x+w-12;i+=14){R(i,y+19,11,6,'#6b4420');R(i+1,y+20,9,4,'#9a6834');R(i+1,y+20,9,1,'#b07c42')}
 in_win2(ox+10,oy-22,night);in_torch(cx-26,oy-17,t);in_torch(Math.min(cx+23,ox+((fw*2/3)|0)-7),oy-17,t+.4);
}
function in_wall5(ox,oy,fw,t,night){ // coursed stone, a tall window left of the shelf, a red-and-gold hanging each side of the fire
 const x=ox-6,w=fw+12,y=oy-28,cx=ox+(fw>>1),sd='#6a675c';
 in_wtop(x,y,w,4,'#8e8b7e','#9c998b',sd,12);R(x,y+4,w,24,'#8e8b7e');
 for(let j=0;j<4;j++){const cy=y+4+j*6;R(x,cy,w,1,'#9c998b');R(x,cy+5,w,1,sd);for(let i=x+6+(j&1)*8;i<x+w-1;i+=16)R(i,cy+1,1,4,sd)}
 R(x,y+4,w,2,'#00000022');in_win3(ox+10,oy-25,night);
 for(const X of [cx-30,cx+22]){R(X-1,oy-27,12,25,in_O);R(X,oy-26,10,22,'#8c2b3a');R(X,oy-26,10,2,'#f5b942');R(X,oy-26,1,22,'#b0444f');R(X+8,oy-24,2,20,'#5e1c27');
  R(X+3,oy-19,4,5,'#f5b942');R(X+4,oy-18,2,3,'#8c2b3a');for(let i=0;i<5;i++)R(X+i*2,oy-4,1,2+(i&1),'#8c2b3a')}
}
function in_stairs(x,y){ // a straight flight up the right wall into the loft, a banister with a newel post on the open side
 R(x+3,y+62,26,1,in_SH);R(x,y-1,28,63,in_O);
 for(let i=0;i<10;i++){const ty=y+i*6,k=i<3?i:3;R(x+5,ty,22,6,['#2a1a10','#5a3a1c','#7a4e25','#a8743c'][k]);if(k>1){R(x+5,ty,22,1,'#c9a066');R(x+5,ty+4,22,2,'#6b4420')}}
 R(x+26,y,2,62,'#4a2f17');R(x+1,y,4,62,'#6b4420');R(x+1,y,1,62,'#8a5a2b');for(let j=y+14;j<y+58;j+=4)R(x+2,j,1,3,'#4a2f17');R(x+1,y+10,4,1,'#c9a066');
 R(x,y+54,6,8,in_O);R(x+1,y+55,4,6,'#8a5a2b');R(x+1,y+55,4,1,'#c9a066');R(x+2,y+52,2,3,in_O);R(x+2,y+53,2,1,'#f5b942');
}
function in_tower(x,y){ // the foot of the round stair tower: its wall top seen from above round the dark stairwell, an arched door with the first steps winding up, an arrow slit, a sconce
 const S1='#8e8b7e',S2='#9c998b',S3='#6a675c';R(x+3,y+40,32,1,in_SH);R(x+34,y+10,2,30,in_SH);
 R(x,y+3,36,37,in_O);R(x+3,y,30,4,in_O);R(x+1,y+4,34,35,S1);R(x+4,y+1,28,4,S2);R(x+1,y+4,34,6,S2);R(x+5,y+3,26,5,'#2a2226');R(x+8,y+3,20,1,'#1a1420');R(x+6,y+6,8,2,S3);R(x+22,y+5,7,2,'#4a4640');
 R(x+1,y+10,34,1,S3);for(let j=0;j<5;j++){const yy=y+11+j*6;R(x+1,yy+5,34,1,S3);for(let i=x+4+(j&1)*5;i<x+34;i+=10)R(i,yy,1,5,S3)}
 R(x+1,y+10,4,29,'#ffffff22');R(x+30,y+10,5,29,'#00000033');R(x+33,y+10,2,29,'#00000022');
 R(x+11,y+22,14,18,in_O);R(x+12,y+24,12,16,'#1a1420');R(x+13,y+22,10,2,in_O);R(x+12,y+23,12,1,'#1a1420');R(x+14,y+22,8,1,'#1a1420');
 R(x+13,y+36,10,3,'#8e8b7e');R(x+13,y+36,10,1,'#b5b2a3');R(x+13,y+32,7,3,'#6a675c');R(x+13,y+32,7,1,'#8e8b7e');R(x+13,y+28,4,3,'#4a4640');R(x+13,y+28,4,1,'#6a675c');
 R(x+16,y+12,4,8,in_O);R(x+17,y+13,2,6,'#1c2a52');R(x+28,y+22,3,5,in_O);R(x+29,y+20,1,2,'#ffb347');R(x+29,y+23,1,3,'#5a4e54');R(x+26,y+18,7,7,'#ffb34722');lights.push([x+29,y+21]);
}
function in_bookcase(x,y){
 R(x+2,y+26,28,1,in_SH);R(x,y,30,26,in_O);R(x+1,y+1,28,24,'#6b4420');R(x+1,y+1,28,1,'#a8743c');R(x+1,y+1,2,24,'#8a5a2b');R(x+27,y+1,2,24,'#4a2f17');
 const C=['#9c3b2e','#2d5f9a','#2b7f5a','#c08a2e','#6b4a8a','#efe6cc','#7a2c22'];
 for(let r=0;r<3;r++){const sy=y+2+r*8;R(x+3,sy,24,7,'#2a1a10');for(let i=0,bx=x+3;bx<x+26;i++){const h=thash(x+i,r)>>>3,w=1+(h&1),bh=4+(h>>1)%3;if(!(h%9))bx+=2;R(bx,sy+7-bh,w,bh,C[(h>>3)%7]);if(w>1)R(bx,sy+8-bh,1,1,'#f5b942');bx+=w}R(x+3,sy+7,24,1,'#a8743c')}
 R(x+1,y+25,28,1,'#4a2f17');
}
function in_desk(x,y){ // writing desk: papers, an inkwell with a quill, a candle, a chair pulled up to it
 R(x+2,y+17,24,1,in_SH);R(x,y+2,26,11,in_O);R(x+1,y+3,24,5,'#8a5a2b');R(x+1,y+3,24,1,'#a8743c');R(x+1,y+8,24,4,'#6b4420');R(x+2,y+9,6,2,'#4a2f17');R(x+18,y+9,6,2,'#4a2f17');R(x+4,y+9,2,1,'#f5b942');R(x+20,y+9,2,1,'#f5b942');
 R(x+1,y+12,3,5,in_O);R(x+22,y+12,3,5,in_O);R(x+2,y+12,1,4,'#4a2f17');R(x+23,y+12,1,4,'#4a2f17');
 R(x+4,y+3,7,4,'#efe6cc');R(x+5,y+4,5,1,'#8f744c');R(x+5,y+5,3,1,'#8f744c');R(x+9,y+2,6,4,'#fbf6e6');R(x+10,y+3,4,1,'#8f744c');
 R(x+16,y+4,3,3,in_O);R(x+17,y+5,1,1,'#2d5f9a');R(x+18,y,1,5,'#f7efdc');R(x+19,y-1,1,2,'#efe6cc');
 R(x+21,y+1,3,4,in_O);R(x+22,y+2,1,3,'#efe6cc');R(x+22,y-1,1,2,'#ffb347');R(x+21,y-2,3,3,'#ffd97a40');lights.push([x+22,y]);
 in_stool(x+10,y+12);
}
function in_armor(x,y){ // armour stand: a steel cuirass and a plumed helm on a T of oak, a round shield leaning against it
 R(x+2,y+25,14,1,in_SH);R(x+7,y+8,3,17,in_O);R(x+8,y+9,1,15,'#8a5a2b');R(x+3,y+23,11,3,in_O);R(x+4,y+24,9,1,'#6b4420');
 R(x+2,y+8,13,11,in_O);R(x+3,y+9,11,9,'#aeb8d3');R(x+3,y+9,11,1,'#eef1f8');R(x+3,y+9,1,8,'#c9d1e6');R(x+11,y+10,3,8,'#7f8bad');R(x+8,y+10,1,7,'#eef1f8');R(x+3,y+16,11,1,'#7f8bad');
 R(x+4,y,9,9,in_O);R(x+5,y+1,7,7,'#c9d1e6');R(x+5,y+1,7,1,'#eef1f8');R(x+5,y+4,7,1,'#1a1420');R(x+10,y+2,2,6,'#aeb8d3');R(x+7,y-3,3,4,in_O);R(x+8,y-2,1,3,'#d9533b');
 R(x+10,y+14,8,10,in_O);R(x+11,y+15,6,8,'#8c2b3a');R(x+11,y+15,6,1,'#b0444f');R(x+13,y+17,2,4,'#f5b942');R(x+12,y+18,4,1,'#f5b942');
}
const IN_FN={stairs:in_stairs,tower:in_tower,bookcase:in_bookcase,desk:in_desk,armor:in_armor};
