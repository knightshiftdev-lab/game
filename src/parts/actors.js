// Knight Shift actors: houses, plot stakes, notice board, well, market stall, knight, elder, merchant, lamp, signpost, gravestone, wick, sack, badge.
// Uses R, ctx, lights from the game script. Helpers are prefixed ac_.
const ac_O='#1a1420',ac_SH='#00000055',ac_HL='#ffffff33',ac_DK='#00000033';
const ac_STREAK=['#ffffffcc','#ffffffaa','#ffffff77','#ffffff44'];
const ac_GLOW=['#9cc4ee22','#9cc4ee44','#9cc4ee66'],ac_GEM=['#3b74b4','#5b8fd0','#7fb0e6'],ac_CORE=['#9cc4ee','#d6e9fb','#ffffff'];

// ---------- buildings ----------
// 7x7 window: dark frame, four panes and a sill; at night it glows and registers a light
function ac_win(wx,wy,night){
 if(night){R(wx-2,wy-1,11,9,'#ffb34722');R(wx-1,wy-2,9,11,'#ffb34722');R(wx-1,wy-1,9,9,'#ffd36b55')} // warm light spilling round the frame
 R(wx,wy,7,7,'#4a2f17');R(wx+1,wy+1,5,5,night?'#ffd36b':'#5b8fd0');R(wx+1,wy+1,2,2,night?'#fff1c2':'#9cc4ee');
 R(wx+3,wy+1,1,5,'#4a2f17');R(wx+1,wy+3,5,1,'#4a2f17');R(wx-1,wy+7,9,1,night?'#e0a860':'#a8743c');
 if(night)lights.push([wx+3,wy+3]);
}
// flower box under a window; h (the house's tile hash) picks the two flower colours
const ac_FL=['#e86a8a','#f5f5f5','#f5b942','#c03a3a','#b48ae0','#ff9a3a'];
function ac_fbox(wx,wy,h){
 const a=ac_FL[h%6],b=ac_FL[(h>>4)%6];
 R(wx-1,wy+8,9,3,ac_O);R(wx,wy+8,7,2,'#8a5a2b');R(wx,wy+8,7,1,'#a8743c');R(wx+2,wy+9,1,1,'#6b4420');R(wx+4,wy+9,1,1,'#6b4420');
 R(wx-1,wy+7,9,1,'#3a7d33');R(wx,wy+6,1,1,'#58a14a');R(wx+6,wy+6,1,1,'#58a14a');
 R(wx+1,wy+6,1,1,a);R(wx+3,wy+5,1,2,b);R(wx+5,wy+6,1,1,a);R(wx,wy+7,1,1,b);R(wx+6,wy+7,1,1,b);R(wx+3,wy+5,1,1,'#fff1c2');
}
// one roof tier: outline on top and sides, fill, shaded lower edge
function ac_roof(x,y,w,h,c){R(x-1,y-1,w+2,h+1,ac_O);R(x,y,w,h,c);R(x,y+h-1,w,1,ac_DK)}
// shingle joints in courses ch rows tall; k (0/1) shifts the first course by half a shingle
function ac_shingle(x,y,w,h,ch,gap,k){
 for(let j=0;j<h;j+=ch,k^=1){
  if(j)R(x,y+j-1,w,1,ac_DK);
  for(let i=3+k*(gap>>1);i<w-1;i+=gap)R(x+i,y+j,1,Math.min(ch,h-j)-1,ac_DK);
 }
}
// stone chimney; its top is at (x+41,y-12) where the engine spawns smoke
function ac_chim(x,y){
 R(x+37,y-10,8,7,ac_O);R(x+38,y-10,6,6,'#7d7a6e');R(x+38,y-10,1,6,'#9c998b');R(x+42,y-10,2,6,'#6a675c');
 R(x+36,y-13,10,4,ac_O);R(x+37,y-12,8,2,'#8e8b7e');R(x+39,y-12,4,1,'#3a3238');
}
function ac_door(x,y,w,h){
 R(x-1,y-1,w+2,h+1,ac_O);R(x,y,w,h,'#8a5a2b');R(x,y,w,1,'#a8743c');R(x+(w>>1)-1,y+1,1,h-1,'#6b4420');R(x+w-3,y+(h>>1),1,2,'#f5b942');
}
function ac_hut(x,y,night){
 const st='#b8963e',sd='#8f6f2c',sl='#d4b455';
 R(x+6,y+32,40,1,ac_SH);R(x+44,y+16,2,16,ac_SH);
 R(x+4,y+11,40,21,ac_O);R(x+5,y+12,38,20,'#8a5a2b');
 for(let i=0;i<6;i++)R(x+10+i*6,y+12,1,20,'#6b4420');
 R(x+5,y+12,1,20,'#a8743c');R(x+41,y+12,2,20,'#6b4420');R(x+5,y+14,38,2,'#00000044');
 // thatch, three tiers from the eaves up
 R(x+1,y+5,46,9,ac_O);R(x+2,y+6,44,7,st);R(x+6,y,36,6,ac_O);R(x+7,y+1,34,5,st);R(x+11,y-5,26,6,ac_O);R(x+12,y-4,24,5,st);
 R(x+12,y-4,24,2,sl);R(x+7,y+1,34,1,sl);R(x+2,y+6,44,1,sl);R(x+2,y+11,44,2,sd);
 for(let i=0;i<8;i++){R(x+4+i*6,y+8+(i&1),1,3,sd);R(x+2+i*6,y+13,2,1,sd)}
 for(let i=0;i<5;i++)R(x+10+i*7,y+2+(i&1),1,3,sd);
 R(x+31,y-8,7,8,ac_O);R(x+32,y-7,5,7,'#7d7a6e');R(x+32,y-7,1,7,'#9c998b');R(x+35,y-7,2,7,'#6a675c');R(x+32,y-7,5,1,'#3a3238');R(x+32,y-4,5,1,'#6a675c');
 const T=fxT,wd=window.KSWIND||0;
 for(let i=0;i<3;i++){const ph=(T*.45+i/3)%1,z=ph<.3?2:ph<.7?3:4;R(Math.round(x+34-(z>>1)+ph*(2+wd*5)+Math.sin(T*2+i*2)*.6),Math.round(y-10-ph*14),z,z-1,ph<.3?'#eef0f4ee':ph<.7?'#d6dae2bb':'#b9bdc877')}
 ac_door(x+20,y+19,8,13);ac_win(x+9,y+17,night);ac_fbox(x+9,y+17,thash(x>>4,y>>4));
}
function ac_cottage(x,y,roof,night){
 const bm='#6b4420';
 R(x+4,y+32,46,1,ac_SH);R(x+47,y+14,2,18,ac_SH);
 R(x+1,y+7,46,25,ac_O);R(x+2,y+8,44,16,'#e8dcc0');R(x+2,y+24,44,8,'#7d7a6e');
 R(x+2,y+24,44,1,'#9c998b');R(x+2,y+28,44,1,'#6a675c');
 R(x+9,y+25,1,3,'#6a675c');R(x+37,y+25,1,3,'#6a675c');R(x+14,y+29,1,3,'#6a675c');R(x+33,y+29,1,3,'#6a675c');
 R(x+2,y+8,2,16,bm);R(x+16,y+8,2,16,bm);R(x+30,y+8,2,16,bm);R(x+44,y+8,2,16,bm);R(x+2,y+22,44,2,bm);
 R(x+2,y+10,44,2,'#00000044');
 R(x-4,y+9,56,1,ac_O);ac_roof(x-3,y-1,54,10,roof);ac_roof(x+2,y-8,44,7,roof);R(x+2,y-8,44,6,'#ffffff22');R(x+2,y-8,44,1,ac_HL);
 ac_shingle(x-3,y-1,54,10,5,10,0);ac_shingle(x+2,y-8,44,7,4,10,1);
 ac_chim(x,y);
 ac_win(x+7,y+13,night);ac_win(x+34,y+13,night);ac_door(x+20,y+18,8,14);
 const h=thash(x>>4,y>>4);ac_fbox(h&2?x+34:x+7,y+13,h);if(h&8)ac_fbox(h&2?x+7:x+34,y+13,h>>2);
}
function ac_manor(x,y,roof,night){
 const sd='#6a675c';
 R(x+4,y+32,46,1,ac_SH);R(x+48,y+10,2,22,ac_SH);
 R(x,y+4,48,28,ac_O);R(x+1,y+5,46,27,'#8e8b7e');
 for(let j=0;j<4;j++){R(x+1,y+11+j*5,46,1,sd);R(x+4+(j&1)*3,y+12+j*5,1,4,sd);R(x+43-(j&1)*3,y+12+j*5,1,4,sd)}
 R(x+18,y+12,1,4,sd);R(x+29,y+12,1,4,sd);
 R(x+1,y+5,1,27,'#9c998b');R(x+45,y+5,2,27,'#7d7a6e');R(x+1,y+7,46,2,'#00000044');
 R(x-4,y+6,56,1,ac_O);ac_roof(x-3,y-1,54,7,roof);ac_roof(x+2,y-7,44,6,roof);ac_roof(x+9,y-13,28,6,roof);
 R(x+2,y-7,44,5,'#ffffff1a');R(x+9,y-13,28,5,'#ffffff33');R(x+9,y-13,28,1,ac_HL);
 ac_shingle(x-3,y-1,54,7,7,12,0);ac_shingle(x+2,y-7,44,6,6,12,0);ac_shingle(x+9,y-13,28,6,6,12,0);
 ac_chim(x,y);
 // gold banner on a pole, emblem in the owner's colour
 R(x+5,y-24,1,17,'#4a2f17');R(x+6,y-23,9,10,ac_O);R(x+7,y-22,7,8,'#f5b942');R(x+7,y-22,7,1,'#ffd97a');R(x+12,y-21,2,7,'#c08a2e');
 R(x+10,y-21,1,5,roof);R(x+8,y-19,5,1,roof);
 ac_win(x+7,y+11,night);ac_win(x+34,y+11,night);
 ac_fbox(x+7,y+11,thash(x>>4,y>>4)); // the right window has the door lantern under it
 // stone doorway, iron-banded door, lantern
 R(x+17,y+15,14,17,ac_O);R(x+18,y+16,12,16,'#9c998b');ac_door(x+20,y+18,8,14);R(x+20,y+22,8,1,'#3a3238');
 R(x+32,y+19,5,7,ac_O);R(x+33,y+20,3,5,'#3a3238');R(x+33,y+21,3,3,night?'#ffd36b':'#c9ad7c');
 if(night)lights.push([x+34,y+22]);
}
function house(x,y,lv,roof,night){
 if(lv===1)ac_hut(x,y,night);else if(lv===2)ac_cottage(x,y,roof,night);else ac_manor(x,y,roof,night);
}

// ---------- plot and village props ----------
function ac_stake(x,y){R(x-1,y+7,6,1,ac_SH);R(x-1,y-1,5,8,ac_O);R(x,y,3,7,'#a8743c');R(x,y,3,1,'#d8c79a');R(x+2,y+1,1,6,'#6b4420')}
function ac_log(x,y,w){R(x-1,y-1,w+2,5,ac_O);R(x,y,w,3,'#8a5a2b');R(x,y,w,1,'#a8743c');R(x,y,3,3,'#c9a066');R(x+1,y+1,1,1,'#8a5a2b')}
function stakes(x,y){
 const rp='#d8c79a';
 ac_stake(x+2,y+1);ac_stake(x+43,y+1);
 R(x+5,y+3,38,1,rp);R(x+5,y+4,38,1,ac_DK);R(x+3,y+8,1,15,rp);R(x+44,y+8,1,15,rp);
 // sign
 R(x+12,y+18,4,6,ac_O);R(x+13,y+18,2,5,'#6b4420');R(x+11,y+23,6,1,ac_SH);
 R(x+7,y+9,14,10,ac_O);R(x+8,y+10,12,8,'#a8743c');R(x+8,y+10,12,1,'#c9a066');R(x+10,y+12,8,1,'#4a2f17');R(x+10,y+14,5,1,'#4a2f17');
 // log pile
 R(x+25,y+23,18,1,ac_SH);ac_log(x+25,y+19,16);ac_log(x+26,y+15,14);ac_log(x+28,y+11,11);
 ac_stake(x+2,y+23);ac_stake(x+43,y+23);
 R(x+5,y+25,38,1,rp);R(x+5,y+26,38,1,ac_DK);R(x+13,y+26,2,2,'#c03a3a');R(x+33,y+26,2,2,'#c03a3a');
}
function board(x,y){
 const p='#efe6cc',l='#8f744c';
 R(x+3,y+16,27,1,ac_SH);
 R(x+3,y+12,4,4,ac_O);R(x+4,y+12,2,4,'#6b4420');R(x+25,y+12,4,4,ac_O);R(x+26,y+12,2,4,'#6b4420');
 R(x+2,y,28,13,ac_O);R(x+3,y+1,26,11,'#6b4420');R(x+4,y+2,24,9,'#a8743c');R(x+4,y+5,24,1,'#8a5a2b');R(x+4,y+8,24,1,'#8a5a2b');
 R(x,y-4,32,5,ac_O);R(x+1,y-3,30,3,'#9c3b2e');R(x+1,y-3,30,1,'#c0563f');R(x+1,y-1,30,1,'#7a2c22');
 R(x+5,y+3,6,6,p);R(x+6,y+5,4,1,l);R(x+6,y+7,3,1,l);R(x+7,y+3,1,1,'#4a2f17');
 R(x+12,y+2,4,4,p);R(x+13,y+4,2,1,l);R(x+12,y+7,5,3,'#d8c79a');
 R(x+17,y+3,6,7,p);R(x+18,y+4,4,1,l);R(x+18,y+6,3,1,l);R(x+20,y+8,2,2,'#c03a3a');R(x+20,y+8,1,1,'#e8705c');
 R(x+24,y+3,3,5,p);R(x+25,y+5,1,1,l);R(x+24,y+9,3,1,'#d8c79a');
}
function well(x,y){
 R(x+2,y+15,13,1,ac_SH);
 // posts and windlass
 R(x+1,y-3,4,9,ac_O);R(x+2,y-3,2,9,'#8a5a2b');R(x+2,y-3,1,9,'#a8743c');R(x+11,y-3,4,9,ac_O);R(x+12,y-3,2,9,'#8a5a2b');R(x+12,y-3,1,9,'#a8743c');
 R(x+4,y-2,8,3,ac_O);R(x+4,y-1,8,1,'#8a5a2b');
 // stone ring with water
 R(x+1,y+5,14,10,ac_O);R(x+2,y+6,12,8,'#7d7a6e');R(x+2,y+6,12,3,'#9c998b');R(x+4,y+7,8,2,'#2d5f9a');R(x+5,y+8,4,1,'#5b8fd0');R(x+9,y+7,1,1,'#9cc4ee');
 R(x+2,y+11,12,1,'#6a675c');R(x+5,y+9,1,2,'#6a675c');R(x+10,y+9,1,2,'#6a675c');R(x+8,y+12,1,2,'#6a675c');R(x+2,y+9,1,5,'#8e8b7e');R(x+13,y+9,1,5,'#6a675c');
 // bucket on a rope
 R(x+8,y,1,2,'#d8c79a');R(x+5,y+1,6,5,ac_O);R(x+6,y+2,4,3,'#a8743c');R(x+6,y+3,4,1,'#aeb8d3');
 // tiled roof
 R(x,y-8,16,6,ac_O);R(x+1,y-7,14,4,'#9c3b2e');R(x+2,y-11,12,4,ac_O);R(x+3,y-10,10,3,'#b04a38');R(x+3,y-10,10,1,'#c96a52');R(x+1,y-4,14,1,'#7a2c22');
 R(x+4,y-7,1,3,'#7a2c22');R(x+8,y-7,1,3,'#7a2c22');R(x+12,y-7,1,3,'#7a2c22');
}
function stall(x,y){
 R(x-15,y+7,32,1,ac_SH);
 // posts
 R(x-15,y-23,3,30,ac_O);R(x+12,y-23,3,30,ac_O);R(x-14,y-22,1,28,'#a8743c');R(x+13,y-22,1,28,'#8a5a2b');
 // striped awning with a scalloped valance
 R(x-16,y-30,32,10,ac_O);R(x-15,y-29,30,7,'#f2e6d0');
 for(let i=0;i<6;i++){const sx=x-15+i*5;if(!(i&1))R(sx,y-29,5,7,'#c03a3a');R(sx+1,y-22,3,1,i&1?'#d8c9ae':'#9c2c2c')}
 R(x-15,y-29,30,1,'#ffffff55');R(x-15,y-23,30,1,ac_DK);
 // counter
 R(x-16,y-3,32,10,ac_O);R(x-15,y-2,30,3,'#c9a066');R(x-15,y+1,30,6,'#8a5a2b');R(x-15,y+1,30,1,'#6b4420');
 for(let i=0;i<4;i++)R(x-10+i*6,y+2,1,5,'#6b4420');
 // three crates along the counter: fish, cloth, ore
 R(x-13,y-5,26,5,ac_O);R(x-12,y-2,24,2,'#8a5a2b');R(x-12,y-2,24,1,'#a8743c');R(x-5,y-2,1,2,ac_O);R(x+4,y-2,1,2,ac_O);
 R(x-12,y-7,6,2,ac_O);R(x-12,y-4,7,2,'#5b8fd0');R(x-11,y-6,4,2,'#5b8fd0');R(x-11,y-6,2,1,'#9cc4ee');R(x-8,y-5,2,1,'#9cc4ee');R(x-12,y-4,3,1,'#9cc4ee');R(x-9,y-3,2,1,'#9cc4ee');
 R(x+5,y-7,6,2,ac_O);R(x+5,y-4,7,2,'#6a675c');R(x+6,y-6,4,2,'#7d7a6e');R(x+6,y-6,2,1,'#9c998b');R(x+10,y-4,1,1,'#9c998b');R(x+8,y-5,1,1,'#f5b942');R(x+6,y-3,1,1,'#f5b942');
 R(x-4,y-4,2,2,'#6b4a8a');R(x-2,y-4,2,2,'#f5b942');R(x,y-4,2,2,'#c03a3a');R(x+2,y-4,2,2,'#3b74b4');R(x-4,y-4,8,1,ac_HL);
}

// ---------- knight ----------
// knight drawing goes through ac_R. Hit flash: ac_W 1..4 tints every solid fill 12.5% per step towards #ffd9cf (the outline, shadows,
// overlays and the lit visor slit stay); ac_W -1 paints every solid part red, for the 1 px rim knight() lays round the silhouette
let ac_W=0;const ac_TC={};
function ac_tint(c,k){
 if(c.length!==7||c===ac_O||c==='#2a1a10')return c;
 const key=c+k;let v=ac_TC[key];if(v)return v;
 const n=parseInt(c.slice(1),16),f=k*.125;
 return ac_TC[key]='rgb('+Math.round((n>>16&255)*(1-f)+255*f)+','+Math.round((n>>8&255)*(1-f)+217*f)+','+Math.round((n&255)*(1-f)+207*f)+')';
}
function ac_R(x,y,w,h,c){if(!ac_W)R(x,y,w,h,c);else if(ac_W>0)R(x,y,w,h,ac_tint(c,ac_W));else if(c.length===7)R(x,y,w,h,'#e0402c')}
// mirrored rect: dx is measured towards the facing side
function ac_m(x,f,dx,y,w,h,c){ac_R(f>0?x+dx:x-dx-w,y,w,h,c)}
function ac_helm(x,y){
 ac_R(x-5,y-16,10,10,ac_O);ac_R(x-4,y-15,8,8,'#c9d1e6');ac_R(x-4,y-15,8,1,'#eef1f8');ac_R(x-4,y-14,1,6,'#eef1f8');ac_R(x+2,y-14,2,7,'#aeb8d3');ac_R(x-4,y-8,8,1,'#7f8bad');
}
// sword swing in three frames: wind-up, the cut (with a white smear along the arc it just travelled), follow-through
function ac_swing(x,y,face,a){
 const d=face==='left'?-1:1,up=face==='up',base=face==='right'?0:face==='down'?1.5708:up?-1.5708:3.1416;
 const fr=a<.34?0:a<.67?1:2,ang=base+d*(fr-1)*1.25,c=Math.cos(ang),s=Math.sin(ang),px=x+(face==='right'?2:face==='left'?-2:0),py=up?y-10:y-4;
 if(fr===1)for(let k=1;k<10;k++){const g=ang-d*k*.14,w=k<5?3:k<8?2:1,cg=Math.cos(g),sg=Math.sin(g);ac_R(Math.round(px+cg*14)-(w>>1),Math.round(py+sg*14)-(w>>1),w,w,'#eef1f8');if(k<4)ac_R(Math.round(px+cg*11)-1,Math.round(py+sg*11)-1,2,2,'#eef1f8')}
 for(let r=4;r<=14;r+=2)ac_R(Math.round(px+c*r)-2,Math.round(py+s*r)-2,4,4,ac_O);
 for(let r=6;r<=14;r+=2)ac_R(Math.round(px+c*r)-1,Math.round(py+s*r)-1,2,2,'#eef1f8');
 ac_R(Math.round(px+c*4)-1,Math.round(py+s*4)-1,2,2,'#f5b942');
}
function ac_leg(x,y,f,dx,lift,c){
 ac_m(x,f,dx-3,y,6,7-lift,ac_O);ac_m(x,f,dx+3,y+4-lift,1,3,ac_O);ac_m(x,f,dx-2,y,4,5-lift,c);ac_m(x,f,dx-2,y+5-lift,5,2,'#4a2f17');
}
// visor slit colour: the outline tone mixed towards lantern gold by glow 0..1
function ac_slit(g){return g>0?'rgb('+Math.round(26+229*g)+','+Math.round(20+197*g)+','+Math.round(32+90*g)+')':ac_O}
function ac_kside(x,y,f,s,tab,atk,cape,slit,br){
 const y1=y-(s&1)-br,n=s===1?2:s===3?-2:0,ax=-n>>1,L=1+(s&1),k=s>1?-1:0;
 // cape trailing behind in three steps; it streams further back on a stride and the tail flutters
 ac_m(x,f,-8,y1-7,4,7,ac_O);ac_m(x,f,-8-L,y1-2,4+L,5,ac_O);ac_m(x,f,-9-2*L,y1+1+k,5+L,5,ac_O);
 ac_m(x,f,-7,y1-6,2,5,cape);ac_m(x,f,-7-L,y1-1,2+L,3,cape);ac_m(x,f,-8-2*L,y1+2+k,3+L,3,cape);
 ac_m(x,f,-7,y1-6,2,1,ac_HL);ac_m(x,f,-6,y1-5,1,6,ac_DK);ac_m(x,f,-8-2*L,y1+4+k,3+L,1,ac_DK);ac_m(x,f,-8-2*L,y1+2+k,1,1,ac_HL);
 if(n)ac_leg(x,y,f,-n,n>0?1:0,'#5d6887');
 ac_leg(x,y,f,n,n<0?1:0,'#7f8bad');
 ac_m(x,f,-5,y1-7,10,9,ac_O);ac_m(x,f,-4,y1-6,8,8,tab);ac_R(x-4,y1-6,1,8,ac_HL);ac_R(x+3,y1-6,1,8,ac_DK);ac_R(x-4,y1+1,8,1,ac_DK);
 ac_m(x,f,3,y1-5,1,3,'#f5b942');ac_m(x,f,-4,y1-1,8,1,'#4a2f17');
 if(!atk){ // sword hanging from the near hip
  ac_m(x,f,0,y1+1,3,2,ac_O);ac_m(x,f,-1,y1+3,3,2,ac_O);ac_m(x,f,-2,y1+5,3,1,ac_O);
  ac_m(x,f,1,y1,2,1,'#f5b942');ac_m(x,f,1,y1+1,1,2,'#eef1f8');ac_m(x,f,0,y1+3,1,2,'#eef1f8');ac_m(x,f,-1,y1+5,1,1,'#eef1f8');
 }
 // shoulder plate and near arm, swinging against the near leg
 ac_m(x,f,-4,y1-7,6,5,ac_O);ac_m(x,f,ax-3,y1-3,4,5,ac_O);ac_m(x,f,ax-2,y1-3,2,3,'#aeb8d3');ac_m(x,f,ax-2,y1,2,1,'#7f8bad');
 ac_m(x,f,-3,y1-6,4,3,'#c9d1e6');ac_m(x,f,-3,y1-6,4,1,'#eef1f8');
 ac_helm(x,y1);
 ac_m(x,f,0,y1-13,4,1,'#7f8bad');ac_m(x,f,3,y1-15,1,2,'#f5b942');ac_m(x,f,3,y1-11,1,3,'#f5b942');ac_m(x,f,0,y1-12,4,1,slit);ac_m(x,f,1,y1-10,1,1,'#7f8bad');
 ac_crest(x,y1,f); // plume (or the chosen crest) swept back
}
function ac_kfront(x,y,up,s,tab,atk,cape,slit,br){
 const y1=y-(s&1)-br,lf=s===3?1:0,rf=s===1?1:0;
 // cape behind the body: its corners show beside the legs and sway with the stride
 if(!up){ac_R(x-8,y1-1,16,7+(s>0),ac_O);ac_R(x-7,y1,14,5,cape);ac_R(x-7+(s===3)*13,y1+5,1,s>0?1:0,cape);ac_R(x+5,y1,2,5,ac_DK)}
 // legs: the lifted foot rises one pixel
 ac_R(x-5,y,5,7-lf,ac_O);ac_R(x,y,5,7-rf,ac_O);ac_R(x-4,y,3,5-lf,'#7f8bad');ac_R(x+1,y,3,5-rf,'#6c7899');
 ac_R(x-4,y+5-lf,3,2,'#4a2f17');ac_R(x+1,y+5-rf,3,2,'#4a2f17');ac_R(x-4,y+5-lf,1,1,'#6b4420');ac_R(x+1,y+5-rf,1,1,'#6b4420');
 // arm outlines, then the hip sword, then the arms over it
 ac_R(x-7,y1-8,3,10+rf,ac_O);ac_R(x+4,y1-8,3,10+lf,ac_O);
 if(!atk){const sx=up?x+6:x-7;ac_R(sx-1,y1-3,3,10,ac_O);ac_R(sx,y1-2,1,2,'#f5b942');ac_R(sx,y1,1,6,'#eef1f8')}
 ac_R(x-6,y1-4,2,4+rf,'#aeb8d3');ac_R(x+4,y1-4,2,4+lf,'#aeb8d3');ac_R(x-6,y1+rf,2,1,'#7f8bad');ac_R(x+4,y1+lf,2,1,'#7f8bad');
 ac_R(x-6,y1-7,2,3,'#c9d1e6');ac_R(x+4,y1-7,2,3,'#c9d1e6');ac_R(x-6,y1-7,2,1,'#eef1f8');ac_R(x+4,y1-7,1,1,'#eef1f8');
 if(up){ // cape from behind: collar in the knight's own colour, hem swinging with the stride
  const e=s===1?-1:s===3?1:0;
  ac_R(x-5,y1-7,10,10,ac_O);ac_R(x-6+e,y1+1,12,5,ac_O);
  ac_R(x-4,y1-6,8,8,cape);ac_R(x-5+e,y1+2,10,3,cape);
  ac_R(x-4,y1-4,1,6,ac_HL);ac_R(x-5+e,y1+2,1,3,ac_HL);ac_R(x+2,y1-4,2,6,ac_DK);ac_R(x+3+e,y1+2,2,3,ac_DK);ac_R(x-2,y1-3,1,7,ac_DK);ac_R(x+e,y1-2,1,6,ac_DK);ac_R(x-5+e,y1+4,10,1,ac_DK);
  ac_R(x-4,y1-6,8,2,tab);ac_R(x-3,y1-6,6,1,'#f5b942');
 }else{ // tabard with the gold cross
  ac_R(x-5,y1-7,10,9,ac_O);ac_R(x-4,y1-6,8,8,tab);ac_R(x-4,y1-6,1,8,ac_HL);ac_R(x+2,y1-6,2,8,ac_DK);ac_R(x-4,y1+1,8,1,ac_DK);
  ac_R(x-1,y1-6,2,5,'#f5b942');ac_R(x-3,y1-5,6,2,'#f5b942');ac_R(x-1,y1-6,1,1,'#ffd97a');
  ac_R(x-4,y1-1,8,1,'#4a2f17');ac_R(x-1,y1-1,2,1,'#f5b942');
  ac_R(x-6,y1-8,2,1,cape);ac_R(x+4,y1-8,2,1,cape); // cape clasped over both shoulders
 }
 ac_helm(x,y1);
 if(up){ac_R(x-4,y1-11,8,1,'#aeb8d3');ac_R(x-3,y1-11,1,1,'#eef1f8');ac_R(x+2,y1-11,1,1,'#eef1f8')}
 else{ac_R(x-1,y1-15,2,2,'#f5b942');ac_R(x-3,y1-13,6,1,'#7f8bad');ac_R(x-3,y1-12,6,1,slit);ac_R(x-1,y1-11,2,3,'#f5b942');ac_R(x-3,y1-10,1,2,'#7f8bad');ac_R(x+2,y1-10,1,2,'#7f8bad')}
 ac_crest(x,y1,0);
}
// helmet crest from the knight's look (ac_CR, set by knight()): 'plume' (the red plume, the default), 'crest' (a steel comb with a gold
// rim), 'lantern' (a little watch lantern, flickering) or 'none'. f: -1/1 side view facing left/right, 0 front or back
let ac_CR='plume';
function ac_crest(x,y1,f){
 const c=ac_CR;if(c==='none')return;
 if(c==='crest'){
  if(f){ac_m(x,f,-4,y1-20,7,4,ac_O);ac_m(x,f,-5,y1-18,2,2,ac_O);ac_m(x,f,-3,y1-19,5,3,'#aeb8d3');ac_m(x,f,-4,y1-17,1,1,'#aeb8d3');ac_m(x,f,-3,y1-19,5,1,'#eef1f8');ac_m(x,f,-2,y1-17,4,1,'#f5b942')}
  else{ac_R(x-2,y1-21,4,6,ac_O);ac_R(x-1,y1-20,2,4,'#c9d1e6');ac_R(x-1,y1-20,1,4,'#eef1f8');ac_R(x-1,y1-17,2,1,'#f5b942')}
  return}
 if(c==='lantern'){
  const k=Math.floor(tl_t*7+x*.3)%3,G=k===2?'#fff1c2':k?'#ffd97a':'#ffc95a';
  ac_R(x-3,y1-22,6,7,ac_O);ac_R(x-1,y1-24,2,2,ac_O);ac_R(x-2,y1-21,4,1,'#f5b942');ac_R(x-2,y1-17,4,1,'#c08a2e');ac_R(x-2,y1-20,4,3,G);ac_R(x-2,y1-20,1,3,'#fff1c2');ac_R(x+1,y1-20,1,3,'#e8942c');
  if(f)ac_m(x,f,-3,y1-18,1,1,'#c08a2e');
  return}
 if(f){ac_m(x,f,-4,y1-19,6,3,ac_O);ac_m(x,f,-7,y1-18,4,5,ac_O);ac_m(x,f,-3,y1-18,4,2,'#d9533b');ac_m(x,f,-6,y1-17,3,3,'#d9533b');
  ac_m(x,f,-3,y1-18,3,1,'#f07a5c');ac_m(x,f,-6,y1-15,2,1,'#a83a2a')}
 else{ac_R(x-3,y1-19,6,3,ac_O);ac_R(x-2,y1-18,4,2,'#d9533b');ac_R(x-2,y1-18,2,1,'#f07a5c');ac_R(x-1,y1-16,2,1,'#a83a2a')}
}
// dodge roll: the knight tucked into a ball that turns a quarter per step; r runs 0..1 over the roll
const ac_RX=[0,0,-4,-4],ac_RY=[-4,0,0,-4]; // quadrant corners clockwise from top-right
function ac_kroll(x,y,face,tab,cape,r,slit){
 const f=face==='left'?-1:1,q=Math.floor(r*6)&3,cy=y-2-Math.round(Math.sin(r*3.1416)*2),v=face==='up'?1:face==='down'?-1:0;
 ac_R(x-5,y+6,10,1,ac_SH);ac_R(x-4,y+7,8,1,ac_SH);
 // speed lines behind him
 if(v){ac_R(x-3,cy+v*8,1,3,ac_STREAK[1]);ac_R(x+2,cy+v*9,1,3,ac_STREAK[2])}else{ac_m(x,f,-11,cy-3,4,1,ac_STREAK[1]);ac_m(x,f,-12,cy+2,3,1,ac_STREAK[2])}
 ac_R(x-3,cy-6,6,12,ac_O);ac_R(x-5,cy-5,10,10,ac_O);ac_R(x-6,cy-3,12,6,ac_O);
 ac_R(x-2,cy-5,4,10,'#aeb8d3');ac_R(x-4,cy-4,8,8,'#aeb8d3');ac_R(x-5,cy-2,10,4,'#aeb8d3');
 // four quadrants turning with the roll: helm (its red plume pokes out of the outline), tabard, boots, cape
 for(let i=0;i<4;i++){
  const j=q+i&3,qx=x+(f>0?ac_RX[j]:-4-ac_RX[j]),qy=cy+ac_RY[j],ox=qx<x?0:1,oy=qy<cy?0:1; // ox,oy: 1 when the quadrant's outer corner is right/bottom
  if(i===0){ac_R(qx,qy,4,4,'#c9d1e6');ac_R(qx+(ox?0:1),qy+(oy?0:1),3,3,'#eef1f8');ac_R(qx+1,qy+(oy?1:2),2,1,slit);if(ac_CR!=='none')ac_R(qx+(ox?3:-1),qy+(oy?3:-1),2,2,ac_CR==='crest'?'#c9d1e6':ac_CR==='lantern'?'#f5b942':'#d9533b')}
  else if(i===1)ac_R(qx,qy,4,4,tab);
  else if(i===2){ac_R(qx,qy,4,4,'#7f8bad');ac_R(qx+(ox?1:0),qy+(oy?1:0),3,3,'#4a2f17')}
  else ac_R(qx,qy,4,4,cape);
 }
 ac_R(x+1,cy+3,3,1,ac_DK);ac_R(x+3,cy+1,1,2,ac_DK);
}
// knight(x,y,face,step,tab,attack, roll, glow, cape, idle, hit, norim, look): the last seven are optional.
// look {cape:'#hex', crest:'none'|'plume'|'crest'|'lantern'} (v0.10, the player's chosen look): its cape colour overrides cape, its crest
// replaces the red plume (no look: the plume); a lantern crest also lights the night round the helmet
// roll 0..1 draws him tucked and spinning; glow 0..1 lights the visor slit towards #ffd97a; cape is the cape colour (default #2d5f9a)
// idle 0..1 is the breathing phase while he stands still (upper body rises 1 px for idle>=.5); hit 1..0 is the hit flash fading out:
// a red rim round him while hit>.3 and the body tinted half way to #ffd9cf at 1, less as it fades; norim leaves the rim to the caller
function knight(x,y,face,step,tab,attack,roll,glow,cape,idle,hit,norim,look){
 x=Math.round(x);y=Math.round(y);cape=look&&look.cape||cape||'#2d5f9a';ac_CR=look&&look.crest||'plume';
 const s=step&3,slit=ac_slit(glow>1?1:glow||0),br=!s&&!attack&&idle>=.5?1:0,h=hit>0?Math.min(1,hit):0;
 if(h>.3&&!norim)ac_krim(x,y,face,s,tab,attack,roll,glow,cape,slit,br);
 ac_W=Math.ceil(h*4);ac_kdraw(x,y,face,s,tab,attack,roll,glow,cape,slit,br);ac_W=0;
 if(ac_CR==='lantern'&&!(roll>0))lights.push([x,y-(s&1)-br-20]);
 ac_CR='plume';
}
function ac_krim(x,y,face,s,tab,attack,roll,glow,cape,slit,br){
 ac_W=-1;ac_kdraw(x-1,y,face,s,tab,attack,roll,glow,cape,slit,br);ac_kdraw(x+1,y,face,s,tab,attack,roll,glow,cape,slit,br);ac_kdraw(x,y-1,face,s,tab,attack,roll,glow,cape,slit,br);ac_kdraw(x,y+1,face,s,tab,attack,roll,glow,cape,slit,br);ac_W=0;
}
function ac_kdraw(x,y,face,s,tab,attack,roll,glow,cape,slit,br){
 const up=face==='up';
 if(roll>0)return ac_kroll(x,y,face,tab,cape,roll>1?1:roll,slit);
 ac_R(x-7,y+6,14,1,ac_SH);ac_R(x-6,y+7,12,1,ac_SH);
 if(attack&&up)ac_swing(x,y,face,attack); // swung away from us: behind the body
 if(face==='left'||face==='right')ac_kside(x,y,face==='left'?-1:1,s,tab,attack,cape,slit,br);else ac_kfront(x,y,up,s,tab,attack,cape,slit,br);
 if(glow>0&&!up){ // soft halo around the lit slit
  const y1=y-(s&1)-br-13,f=face==='left'?-1:face==='right'?1:0;
  const ga=ctx.globalAlpha;ctx.globalAlpha=ga*Math.min(1,glow)*.25;if(f)ac_m(x,f,0,y1,5,3,'#ffd97a');else ac_R(x-4,y1,8,3,'#ffd97a');ctx.globalAlpha=ga;
 }
 if(attack&&!up)ac_swing(x,y,face,attack);
}

// ---------- NPCs ----------
function elder(x,y){
 x=Math.round(x);y=Math.round(y);
 const T=fxT,p=Math.sin(T*2),g=p>.5?2:p>-.5?1:0,rb='#6b4a8a',rd='#4a3263',wh='#f0f0f0',q=Math.sin(T*1.3),bs=q>.6?1:q<-.6?-1:0,bl=T%4.3<.14;
 R(x-7,y+6,15,1,ac_SH);R(x-6,y+7,13,1,ac_SH);
 // staff with the crystal
 R(x+6,y-16,3,23,ac_O);R(x+7,y-15,1,21,'#8a5a2b');
 R(x+5,y-20,5,5,ac_O);R(x+6,y-21,3,1,ac_O);R(x+6,y-19,3,3,ac_GEM[g]);R(x+7,y-20,1,1,ac_GEM[g]);R(x+7,y-19,1,2,ac_CORE[g]);
 R(x+4,y-20,7,5,ac_GLOW[g]);R(x+5,y-22,5,9,ac_GLOW[g]);
 // robe
 R(x-6,y-7,12,14,ac_O);R(x-7,y+2,14,5,ac_O);R(x-5,y-6,10,13,rb);R(x-6,y+3,12,4,rb);
 R(x-5,y-6,1,9,'#8463a6');R(x+3,y-6,2,9,rd);R(x+4,y+3,2,4,rd);R(x-3,y+1,1,4,rd);R(x+1,y+1,1,4,rd);
 R(x-6,y+5,12,1,'#f5b942');R(x-6,y+6,12,1,rd);R(x-1,y-2,2,7,'#f5b942');R(x-5,y-2,10,1,'#c08a2e');
 // sleeves and hands
 R(x-7,y-6,3,8,ac_O);R(x-6,y-5,2,5,'#8463a6');R(x-6,y,2,1,'#e8c39e');R(x-6,y-1,2,1,'#f5b942');
 R(x+4,y-6,5,6,ac_O);R(x+4,y-5,2,4,rd);R(x+6,y-3,2,2,'#e8c39e');R(x+5,y-3,1,2,'#f5b942');
 // head, hair and beard
 R(x-4,y-16,8,8,ac_O);R(x-3,y-15,6,2,wh);R(x-3,y-13,6,4,'#e8c39e');R(x-3,y-13,1,3,'#d9d9d9');R(x+2,y-13,1,3,'#d9d9d9');
 R(x-2,y-12,1,1,bl?'#b08a6a':ac_O);R(x+1,y-12,1,1,bl?'#b08a6a':ac_O);
 R(x-4,y-10,8,3,ac_O);R(x-3,y-10,6,3,wh);R(x-2+(bs>0),y-7,4,3,wh);R(x-1+bs,y-4,2,2,'#d9d9d9');R(x+1,y-9,2,2,'#d9d9d9');R(x-1,y-10,2,1,'#e8c39e'); // the beard tip sways
}
// Brenna stands behind the counter stall() has already drawn, so only what shows above it is painted
function merchant(x,y){
 x=Math.round(x);y=Math.round(y)-2; // raised so nothing is painted over the crates in front of her
 const hr='#8a3a1c',gr='#2b7f5a';
 // arms and dress
 const T=fxT,ph=T%9,wv=ph<1.6,ct=ph>4&&ph<7,k=Math.floor(T*4)&1;
 R(x-7,y-10,14,7,ac_O);R(x-6,y-9,2,6,wv?gr:'#3a9a6e');R(x+4,y-9,2,6,'#1f6045');if(!wv&&!ct)R(x-6,y-4,2,1,'#d9a07a');if(!ct)R(x+4,y-4,2,1,'#d9a07a');
 R(x-4,y-9,8,6,gr);R(x-4,y-9,1,6,'#3a9a6e');R(x+3,y-9,1,6,'#1f6045');
 R(x-2,y-8,4,5,'#efe6cc');R(x+1,y-8,1,5,'#d8c79a');R(x-2,y-10,4,1,'#c98e68');
 if(wv){R(x-9-k,y-21,4,4,ac_O);R(x-8,y-18,4,9,ac_O);R(x-7,y-17,2,8,'#3a9a6e');R(x-8-k,y-20,2,2,'#d9a07a')} // raised arm, hand waving side to side
 if(ct){R(x-4,y-5,8,2,ac_O);R(x-3,y-5,3,1,'#d9a07a');R(x+1,y-5,2,1,'#d9a07a');R(k?x-2:x+1,y-6,1,1,'#ffd97a');R(k?x+2:x-3,y-6,1,1,'#f5b942')} // hands together, a coin passed from hand to hand
 // head and auburn hair
 R(x-5,y-18,10,9,ac_O);R(x-5,y-10,2,3,ac_O);R(x+3,y-10,2,3,ac_O);
 R(x-4,y-17,8,3,hr);R(x-4,y-17,5,1,'#b3542a');R(x-4,y-14,1,6,hr);R(x+3,y-14,1,6,'#6b2a12');
 R(x-3,y-14,6,4,'#d9a07a');R(x-3,y-14,2,1,hr);R(x-2,y-13,1,1,ac_O);R(x+1,y-13,1,1,ac_O);R(x-1,y-11,2,1,'#b3542a');
}

// ---------- Night Shift props: lamp, signpost, gravestone, Wick, loot sack, Watch Badges (origin top-left) ----------
// two-pass painter: o=1 paints the part 1 px fatter in the outline colour, o=0 paints the fill
function ac_p(o,x,y,w,h,c){if(o)R(x-1,y-1,w+2,h+2,ac_O);else R(x,y,w,h,c)}
// iron lamp post, 16x24; when lit the flame flickers with t and the lamp registers a light
function lamp(x,y,lit,t){
 const I1='#5a4e54',I2='#8a7c84',I3='#3a3238';
 R(x+3,y+22,11,1,ac_SH);R(x+4,y+23,9,1,ac_SH);
 if(lit){R(x+1,y+4,14,7,'#ffd36b22');R(x+2,y+3,12,9,'#ffd36b22');R(x+3,y+2,10,11,'#ffd36b22')}
 for(let o=1;o>=0;o--){
  ac_p(o,x+5,y+21,6,1,I1);ac_p(o,x+6,y+19,4,2,I1);          // foot
  ac_p(o,x+7,y+11,2,8,I1);ac_p(o,x+6,y+14,4,1,I2);           // pole with a collar
  ac_p(o,x+5,y+5,6,5,lit?'#ffb347':'#33414f');               // glass
  ac_p(o,x+4,y+10,8,1,I1);                                   // sill
  ac_p(o,x+4,y+3,8,2,I1);ac_p(o,x+6,y+2,4,1,I1);ac_p(o,x+7,y+1,2,1,I2); // roof and finial
 }
 R(x+7,y+11,1,8,I2);R(x+6,y+19,1,2,I2);R(x+5,y+21,6,1,I3);R(x+9,y+19,1,2,I3);
 R(x+4,y+3,8,1,I2);R(x+6,y+2,3,1,I2);R(x+4,y+4,8,1,I3);R(x+4,y+10,3,1,I2);R(x+10,y+10,2,1,I3);
 R(x+5,y+5,1,5,I1);R(x+10,y+5,1,5,I3); // side bars of the cage
 if(lit){
  const f=Math.floor(t*9)%3,g=Math.sin(t*23)>.2?1:0; // three flame shapes and a quick shimmer
  R(x+6,y+5,4,5,'#ffd36b');R(x+7,y+6-(f===1),2,4+(f===1),'#fff1c2');R(x+7+(f===2),y+5,1,1,'#fff1c2');
  R(x+6,y+9,4,1,'#ff7a2a');R(x+7,y+9,2,1,g?'#ffb347':'#ff7a2a');
  lights.push([x+8,y+7]);
 }else{R(x+6,y+5,4,5,'#3d4c5c');R(x+6,y+5,1,3,'#6f8296');R(x+7,y+8,2,2,'#2a2226');R(x+8,y+7,1,1,'#55524a')} // cold glass, a dead wick
}
// wooden signpost with a pointed board, 16x16
function signpost(x,y){
 R(x+3,y+14,10,1,ac_SH);R(x+4,y+15,8,1,ac_SH);
 for(let o=1;o>=0;o--){
  ac_p(o,x+7,y+1,2,14,'#6b4420');
  ac_p(o,x+2,y+3,11,5,'#a8743c');ac_p(o,x+13,y+4,1,3,'#a8743c');ac_p(o,x+14,y+5,1,1,'#a8743c');
 }
 R(x+7,y+1,1,2,'#8a5a2b');R(x+7,y+8,1,7,'#8a5a2b');R(x+7,y+8,2,1,'#4a2f17');
 R(x+2,y+3,11,1,'#c9a066');R(x+2,y+7,11,1,'#8a5a2b');R(x+13,y+6,1,1,'#8a5a2b');
 R(x+4,y+5,6,1,'#4a2f17');R(x+11,y+5,1,1,'#4a2f17');R(x+3,y+4,1,1,'#eef1f8');R(x+12,y+6,1,1,'#eef1f8'); // lettering and two nails
}
// memorial stone of the Watch, 16x16: a slab on a plinth with a small lantern cut into it
function gravestone(x,y){
 const S1='#9c998b',S2='#b5b2a3',S3='#7d7a6e',E='#55524a';
 R(x+1,y+14,15,1,ac_SH);R(x+3,y+15,12,1,ac_SH);
 for(let o=1;o>=0;o--){
  ac_p(o,x+2,y+12,12,2,S3);
  ac_p(o,x+4,y+4,8,8,S1);ac_p(o,x+5,y+2,6,2,S1);ac_p(o,x+6,y+1,4,1,S1);
 }
 R(x+6,y+1,3,1,S2);R(x+5,y+2,2,1,S2);R(x+4,y+4,1,8,S2);R(x+11,y+4,1,8,S3);R(x+10,y+2,1,2,S3);R(x+2,y+12,12,1,S1);R(x+2,y+12,1,1,S2);
 R(x+7,y+3,2,1,E);R(x+6,y+4,4,1,E);R(x+6,y+5,1,3,E);R(x+9,y+5,1,3,E);R(x+6,y+8,4,1,E);R(x+7,y+5,2,3,'#f5b942');R(x+7,y+5,1,1,'#ffd97a'); // lantern with a gold flame
 R(x+6,y+10,4,1,E);
 R(x+2,y+11,1,1,'#e86a8a');R(x+3,y+10,1,1,'#f5f5f5');R(x+2,y+12,2,1,'#3a7d33');R(x+12,y+11,2,1,'#4b7a44');R(x+13,y+10,1,1,'#5f9c47'); // flowers left, moss right
}
// Wick the lamplighter, about 12x14: tiny, under a hat far too big for him, carrying a lighting pole with an ember at its tip
function ac_wick(o,m,s,pb){ // m: 0 front, 1 side, 2 back; pb 0/1 lifts the pole; drawn at 0,0 looking right/down
 const H1='#e0a82e',C1='#3f4f7a',b=s&1,ll=s===1,rl=s===3;
 ac_p(o,10,2-pb,1,11,'#a8743c');ac_p(o,10,1-pb,1,1,'#ffb347');                // pole and ember
 ac_p(o,3,11,1,2-ll,'#4a2f17');ac_p(o,5,11,1,2-rl,'#4a2f17');                 // boots
 ac_p(o,3,9+b,3,2,C1);ac_p(o,6,9+b,4,1,C1);if(m!==1)ac_p(o,2,9+b,1,2,C1);     // coat, one arm out to the pole
 ac_p(o,2,7+b,5,2,m===2?'#6b4420':'#e8c39e');                                 // head
 ac_p(o,1,6+b,8,1,H1);ac_p(o,2,4+b,6,2,H1);ac_p(o,3,2+b,4,2,H1);ac_p(o,6,1+b,2,1,H1);ac_p(o,8,2+b,1,1,H1); // hat: wide brim, tall crown, floppy tip
 if(o)return;
 R(10,2-pb,1,2,'#3a3238');R(10,-pb,1,1,(fxT*1000>>7)%3?'#ffd97a':'#fff1c2');
 R(2,5+b,6,1,'#8a5a2b');R(3,2+b,2,1,'#f5cf5a');R(2,4+b,2,1,'#f5cf5a');R(1,6+b,3,1,'#f5cf5a');R(6,6+b,3,1,'#b07a1e');R(7,4+b,1,1,'#b07a1e');R(6,2+b,1,2,'#b07a1e');R(8,2+b,1,1,'#b07a1e');
 R(3,10+b,1,1,'#5b6fa3');R(5,10+b,1,1,'#2c3857');R(9,9+b,1,1,'#e8c39e');
 R(3,9+b,3,1,'#c03a3a'); // scarf
 if(m===0){R(3,7+b,1,1,ac_O);R(5,7+b,1,1,ac_O);R(2,8+b,1,1,'#d9a07a');R(6,8+b,1,1,'#d9a07a')}
 else if(m===1){R(2,7+b,2,2,'#6b4420');R(5,7+b,1,1,ac_O)}
}
function wick(x,y,face,step){
 x=Math.round(x);y=Math.round(y);
 const flip=face==='left'||face==='up',m=face==='down'?0:face==='up'?2:1,s=step&3;
 R(x+1,y+13,10,1,ac_SH);R(x+2,y+14,8,1,ac_SH);
 ctx.save();ctx.translate(flip?x+12:x,y);if(flip)ctx.scale(-1,1);
 const pb=Math.sin(fxT*2.6)>.3?1:0;ac_wick(1,m,s,pb);ac_wick(0,m,s,pb);
 ctx.restore();
}
// loot sack left where a knight fell, 12x10
function sack(x,y){
 const B1='#b89a6a',B2='#c9ad7c',B3='#8f744c';
 R(x,y+8,12,1,ac_SH);R(x+1,y+9,10,1,ac_SH);
 for(let o=1;o>=0;o--){ac_p(o,x+2,y+4,8,4,B1);ac_p(o,x+3,y+3,6,1,B1);ac_p(o,x+5,y+2,3,1,'#6b4420');ac_p(o,x+4,y+1,5,1,B2)}
 R(x+2,y+4,1,3,B2);R(x+3,y+3,3,1,B2);R(x+3,y+4,2,1,B2);R(x+9,y+4,1,4,B3);R(x+3,y+7,7,1,B3);R(x+7,y+3,2,1,B3);
 R(x+6,y+5,2,2,B3);R(x+6,y+5,1,1,'#6b4420');R(x+8,y+2,1,2,'#4a2f17'); // a patch and the loose end of the cord
}
// Watch Badge, 8x8 shield: 'grukk' gate, 'morg' stone, 'fallen' oath shield, 'dragon' flame
const ac_BADGE={grukk:'#3e7430',morg:'#6a675c',fallen:'#4a3860',dragon:'#7a1f10'};
function badge(x,y,kind){
 R(x,y+7,8,1,ac_SH);
 R(x,y,8,6,ac_O);R(x+1,y+5,6,2,ac_O);R(x+2,y+6,4,2,ac_O);
 R(x+1,y+1,6,4,ac_BADGE[kind]||'#7f8bad');R(x+2,y+5,4,1,ac_BADGE[kind]||'#7f8bad');R(x+3,y+6,2,1,ac_BADGE[kind]||'#7f8bad');
 R(x+1,y+1,6,1,ac_HL);R(x+6,y+2,1,3,ac_DK);
 if(kind==='grukk'){R(x+2,y+2,4,1,'#ffd97a');R(x+2,y+3,1,3,'#f5b942');R(x+5,y+3,1,3,'#f5b942');R(x+3,y+3,2,4,ac_O);R(x+3,y+4,2,1,'#c08a2e')}
 else if(kind==='morg'){R(x+3,y+2,2,1,'#c9d1e6');R(x+2,y+3,4,3,'#aeb8d3');R(x+2,y+3,2,1,'#eef1f8');R(x+4,y+5,2,1,'#55524a');R(x+3,y+4,1,1,'#ff7a2a')}
 else if(kind==='fallen'){R(x+2,y+2,4,3,'#c9d1e6');R(x+3,y+5,2,1,'#aeb8d3');R(x+2,y+2,4,1,'#eef1f8');R(x+3,y+2,2,3,'#f5b942');R(x+2,y+3,4,1,'#f5b942')}
 else if(kind==='dragon'){R(x+4,y+1,1,1,'#ff7a2a');R(x+3,y+2,2,1,'#ff7a2a');R(x+2,y+3,4,2,'#ff7a2a');R(x+3,y+5,2,1,'#ff7a2a');R(x+3,y+3,2,2,'#ffd97a');R(x+4,y+2,1,1,'#ffb347')}
}

// v0.10 trinkets, 8x8 icons (origin top-left): 'shard' Lantern Shard, 'page' Ledger Page, 'buckle' Warden's Buckle
const ac_TP={o:ac_O,L:'#fff1c2',W:'#ffd97a',G:'#f5b942',g:'#e8942c',D:'#a8541c',p:'#efe4c4',q:'#cdbb8c',k:'#5a4a3a',r:'#a8323a',s:'#c9d1e6',S:'#7f8bad',b:'#8a5a2b',B:'#5a3a1c',e:'#c08a2e'};
const ac_TK={shard:ac_pm(['....oo..','...oLWo.','..oWGGo.','.oWGGgo.','.oGGgDo.','..ogDo..','..oDo...','...o....']),
 page:ac_pm(['oooooo..','oppppqo.','okkkpqqo','oppppppo','okkkkqpo','oppppppo','okkrrppo','oo.ooo.o']),
 buckle:ac_pm(['.oooooo.','oWGGGGeo','oGooooeo','oGobbBeo','sSSSSSeo','oGobbBeo','oeeeeeeo','.oooooo.'])};
function trinket(x,y,kind){
 x=Math.round(x);y=Math.round(y);const r=ac_TK[kind];if(!r)return;
 R(x+1,y+8,7,1,ac_SH);ac_pd(x,y,r,ac_TP);
 if(kind==='shard'&&(tl_t*1.3+x*.1)%3<.25)R(x+4,y+1,1,1,'#ffffff');
}

// ---------- v0.7 contract sprites: waystone, fishing ripple, raid trophy (origin top-left) ----------
// waystone, 16x24: a tall leaning menhir on a cairn of footing stones with a carved compass rune; awake, the rune glows, pulses with t and lights the night
const ac_RUNE=[2,0,1,2, 1,2,3,1, 0,3,2,1, 3,3,2,1, 1,4,3,1, 2,5,1,2]; // x,y,w,h in a 5x7 glyph: a four-point star with a hollow heart
function waystone(x,y,awake,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const S1='#8e8b7e',S2='#a5a294',S3='#6a675c',S4='#55524a',on=awake&&Math.sin(t*3)>0;
 R(x+1,y+22,15,1,ac_SH);R(x+3,y+23,11,1,ac_SH);
 if(awake){R(x+3,y+6,10,13,on?'#7fe8f026':'#7fe8f014');R(x+5,y+4,6,17,on?'#7fe8f01c':'#7fe8f00e')} // halo
 for(let o=1;o>=0;o--){
  ac_p(o,x+5,y+10,7,10,S1);ac_p(o,x+5,y+5,6,5,S1);ac_p(o,x+6,y+2,4,3,S1);ac_p(o,x+8,y+1,2,1,S1); // the standing stone, tip leaning right
  ac_p(o,x+1,y+19,4,3,S3);ac_p(o,x+11,y+18,4,4,S3);ac_p(o,x+4,y+20,8,2,S4);                    // cairn round its foot
 }
 R(x+5,y+5,2,15,S2);R(x+6,y+2,2,3,S2);R(x+8,y+1,1,1,S2);                                      // lit left face
 R(x+10,y+10,2,10,S3);R(x+9,y+4,2,6,S3);R(x+11,y+14,1,6,S4);R(x+5,y+18,7,2,S3);               // shaded right face and foot
 R(x+7,y+3,1,2,S3);R(x+10,y+12,1,1,S4);R(x+6,y+16,2,1,S3);                                     // chips and cracks
 R(x+1,y+19,2,1,S1);R(x+11,y+18,2,1,S1);R(x+12,y+19,2,1,S2);R(x+4,y+20,3,1,S3);
 R(x+5,y+16,1,3,'#5f9c47');R(x+6,y+18,1,2,'#4b7a44');R(x+2,y+20,2,1,'#5f9c47');R(x+13,y+21,2,1,'#4b7a44');R(x+9,y+2,1,1,'#4b7a44'); // moss
 const rc=awake?(on?'#d8fcff':'#7fe8f0'):S4;
 for(let i=0;i<ac_RUNE.length;i+=4)R(x+6+ac_RUNE[i],y+8+ac_RUNE[i+1],ac_RUNE[i+2],ac_RUNE[i+3],rc);
 if(awake){
  R(x+8,y+11,1,1,on?'#ffffff':'#d8fcff');R(x+8,y+16,1,1,'#3fb8c8');                            // spark in the heart, glow dripping from the rune
  const m=(t*.6)%1,k=(t*.6+.5)%1;R(x+4+(Math.floor(t*.6)%3)*3,Math.round(y+16-m*16),1,1,m<.7?'#d8fcff':'#7fe8f0'); // motes rising off the stone
  R(x+12-(Math.floor(t*.6+.5)%3)*3,Math.round(y+18-k*18),1,1,k<.7?'#7fe8f0':'#3fb8c8');
  lights.push([x+8,y+12]);
 }else R(x+6,y+8,1,1,S2); // worn edge of the carving catches the light
}
// fishing spot, 12x6: a dark swirl where the fish gather, two rings spreading from it, a fish tail flicking and now and then a bubble
function ripple(x,y,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 R(x+3,y+2,6,2,'#24548a');R(x+4,y+1,4,4,'#24548a');
 for(let i=0;i<2;i++){
  const p=(t*.8+i*.5)%1,w=6+2*Math.floor(p*4),h=2+2*Math.floor(p*2.5),rx=x+6-(w>>1),ry=y+3-(h>>1),c=p<.45?'#eef1f8':p<.75?'#9cc4ee':'#5b8fd0';
  R(rx+1,ry,w-2,1,c);R(rx+1,ry+h-1,w-2,1,c);if(h>2){R(rx,ry+1,1,h-2,c);R(rx+w-1,ry+1,1,h-2,c)}else{R(rx,ry+1,1,1,c);R(rx+w-1,ry,1,1,c)}
 }
 const s=Math.sin(t*2.2)>0?1:0;R(x+4,y+2,3,2,'#163a66');R(x+7-s*4,y+2+s,1,1,'#163a66'); // fish with a flicking tail
 if((t*1.3)%3<.4)R(x+8,y,1,1,'#eef1f8');
}
// Raid Trophy, 8x10: a shard of the Hush Wyrm's lantern glass, leaded and still glowing, on a little wooden plinth
function raidTrophy(x,y){
 x=Math.round(x);y=Math.round(y);
 R(x+3,y,2,1,ac_O);R(x+2,y+1,4,1,ac_O);R(x+1,y+2,6,1,ac_O);R(x,y+3,8,3,ac_O);R(x+1,y+6,6,1,ac_O);R(x+2,y+7,4,1,ac_O);R(x,y+8,8,2,ac_O); // outline
 R(x+3,y+1,2,1,'#ffc95a');R(x+2,y+2,4,1,'#ffc95a');R(x+1,y+3,6,3,'#ffc95a');R(x+2,y+6,4,1,'#e8942c');   // glass
 R(x+4,y+3,3,3,'#e8942c');R(x+5,y+2,1,1,'#e8942c');
 R(x+5,y+2,1,1,'#1e1630');R(x+4,y+3,1,1,'#1e1630');R(x+3,y+4,1,1,'#1e1630');R(x+2,y+5,1,1,'#1e1630'); // lead came across the shard
 R(x+3,y+1,1,1,'#fff1c2');R(x+2,y+3,1,1,'#ffffff');R(x+5,y+4,1,1,'#fff1c2');
 R(x+1,y+8,6,1,'#a8743c');R(x+1,y+9,6,1,'#6b4420');R(x+3,y+8,2,1,'#f5b942');R(x+3,y+7,2,1,'#8a7cb8');   // plinth, gold plate, a wisp of smoke
}

// ---------- v0.8 ambient life: contract sprites (origin top-left, 1 px outline; the ground ones bring their own shadow) ----------
// tiny pixel maps: rows of characters ('.' is clear, any other character is a palette key), compiled once into horizontal runs x,y,w,key
function ac_pm(rows){const r=[];rows.forEach((row,y)=>{for(let x=0;x<row.length;){const c=row[x];let w=1;while(row[x+w]===c)w++;if(c!=='.')r.push(x,y,w,c);x+=w}});return r}
function ac_pd(x,y,r,P){for(let i=0;i<r.length;i+=4)R(x+r[i],y+r[i+1],r[i+2],1,P[r[i+3]])}
// bird, 8x6 seen from above, head up: wings up, level, down, level from t while flap is truthy, held level in a glide when it is falsy
const ac_BP={o:ac_O,b:'#8a5a2b',h:'#5a3a1c',w:'#a8743c',l:'#d8b880',k:'#f5b942',t:'#6b4420'};
const ac_BIRD=[
 ac_pm(['o......o','lo.kk.ol','wwohhoww','.wobbow.','..obbo..','...tt...']),
 ac_pm(['...kk...','.oohhoo.','owlbblwo','ow.bb.wo','o.obbo.o','...tt...']),
 ac_pm(['...kk...','..ohho..','.owbbwo.','owlbblwo','wo.bb.ow','o..tt..o'])];
function bird(x,y,t,flap){
 const f=flap?Math.floor((t||0)*12)&3:1;
 ac_pd(Math.round(x),Math.round(y),ac_BIRD[f===3?1:f],ac_BP);
}
// butterfly, 5x4: wings open, half and folded over the back from t; hue 0..3 is yellow, cream, orange, blue
const ac_BF=['#ffd97a','#c08a2e','#f7efdc','#b8a888','#ff9a3a','#a8501c','#9cc4ee','#3b74b4'];
function butterfly(x,y,t,hue){
 x=Math.round(x);y=Math.round(y);
 const f=[0,1,2,1][Math.floor((t||0)*10)&3],j=((hue|0)&3)*2,a=ac_BF[j],b=ac_BF[j+1];
 if(f===0){R(x,y,2,2,a);R(x+3,y,2,2,a);R(x,y+2,2,1,b);R(x+3,y+2,2,1,b);R(x,y,1,1,b);R(x+4,y,1,1,b)}
 else if(f===1){R(x+1,y,1,3,a);R(x+3,y,1,3,a);R(x,y+1,1,1,b);R(x+4,y+1,1,1,b);R(x+1,y+2,1,1,b);R(x+3,y+2,1,1,b)}
 else{R(x+1,y-1,1,2,b);R(x+3,y-1,1,2,b);R(x+2,y-1,1,1,a)}
 R(x+2,y,1,4,ac_O);
}
// hen, 8x8 side view facing right (mirrored for left/up): legs trade places on odd steps, and standing still she pecks now and then
function ac_hen(o,s,pk){
 const hy=pk?2:0,hx=pk?1:0,b=s&1;
 ac_p(o,1,2+b,2,2,'#e8dcc0');ac_p(o,2,3+b,4,3,'#f7efdc');ac_p(o,4+hx,1+hy+b,2,3,'#f7efdc');
 if(o)return;
 R(1,2+b,1,1,'#c9b9a0');R(2,5+b,4,1,'#d8c9ae');R(3,4+b,2,1,'#e0d2b4');R(2,3+b,1,1,'#ffffff');           // tail tip, belly shade, wing
 R(4+hx,hy+b,2,1,'#d9342b');R(5+hx,hy+b-1,1,1,'#d9342b');R(6+hx,2+hy+b,1,1,'#f5b942');R(5+hx,3+hy+b,1,1,'#d9342b'); // comb, beak, wattle
 R(5+hx,1+hy+b,1,1,ac_O);
 if(s===1){R(2,6,1,1,'#e0a030');R(5,6,1,1,'#e0a030')}else{R(3,6,1,1,'#e0a030');R(4+(s===3),6,1,1,'#e0a030')}
}
function chicken(x,y,face,step,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const flip=face==='left'||face==='up',s=step&3,pk=!s&&(t+x*.13)%2.6<.35;
 R(x+1,y+7,6,1,ac_SH);
 ctx.save();ctx.translate(flip?x+8:x,y);if(flip)ctx.scale(-1,1);ac_hen(1,s,pk);ac_hen(0,s,pk);ctx.restore();
}
// cat, 10x7 side view facing right (mirrored for left/up): a ginger tabby, tail flicking with t, legs striding on steps
function ac_cat(o,s,tl){
 const n=s===1?1:s===3?-1:0;
 ac_p(o,2,3,5,2,'#d9853a');ac_p(o,6,1,3,3,'#d9853a');ac_p(o,6,0,1,1,'#d9853a');ac_p(o,8,0,1,1,'#d9853a');
 ac_p(o,2+n,5,1,1,'#c06f2c');ac_p(o,6-n,5,1,1,'#c06f2c');
 if(o){R(0,2+tl,1,2-tl,ac_O);R(1,tl,1,4-tl,ac_O);return} // the tail gets a one-sided outline so it stays slim
 R(1,1+tl,1,2-tl,'#d9853a');R(tl?1:0,tl?0:1,1,1,'#a8582a');R(7,0,1,1,ac_O);R(6,0,1,1,'#f0a85a');R(8,0,1,1,'#e89a6a');                                            // ears with a notch
 R(2,3,4,1,'#f0a85a');R(6,1,2,1,'#f0a85a');R(3,3,1,2,'#a8582a');R(5,3,1,2,'#a8582a');R(2,4,5,1,'#c06f2c'); // stripes, ringed tail
 R(8,2,1,1,'#5f9c47');R(7,2,1,1,'#d9853a');R(8,3,1,1,'#e89a6a');R(7,3,1,1,'#f0c890');                // eye, nose, chin
}
function cat(x,y,face,step,t){
 x=Math.round(x);y=Math.round(y);
 const flip=face==='left'||face==='up',tl=Math.sin((t||0)*2.2+x)>.4?1:0;
 R(x+1,y+6,8,1,ac_SH);
 ctx.save();ctx.translate(flip?x+10:x,y);if(flip)ctx.scale(-1,1);ac_cat(1,step&3,tl);ac_cat(0,step&3,tl);ctx.restore();
}
// villager, 12x16: kind 0 farmer in a straw hat, 1 baker with cap, apron and a loaf, 2 child (smaller, hops when idle), 3 old woman
// in a headscarf with a basket of apples. m: 0 front (down), 1 side (left/right), 2 back (up); b lifts the upper body 1 px
const ac_VC=[ // skin, hair, top, top light, top dark, legs
 '#e8c39e','#6b4420','#6f8a3a','#8aa64a','#536a2a','#8a5a2b',
 '#f0c8a0','#4a2f17','#b0603a','#c97a4a','#8a4a2a','#6b4420',
 '#e8b48a','#b3542a','#3b74b4','#5b8fd0','#2d5f9a','#8a5a2b',
 '#e0b894','#d9d9d9','#9c3b2e','#b8503e','#7a2c22','#5a4a6a'];
function ac_vil(o,m,s,k,b){
 const c=k*6,SK=ac_VC[c],HR=ac_VC[c+1],TP=ac_VC[c+2],TL=ac_VC[c+3],TD=ac_VC[c+4],LG=ac_VC[c+5],ch=k===2,
  hy=(ch?4:1)-b,ty=(ch?9:6)-b,th=ch?3:5,ly=ch?12:11,lh=ch?2:3,tx=ch?4:3,tw=ch?5:7,ll=s===1?1:0,rl=s===3?1:0,n=s===1?1:s===3?-1:0;
 if(m===1){ // side, facing right
  if(k===3)ac_p(o,4,ly-2,6,5,'#6b4a3a');else{ac_p(o,5-n,ly,2,lh,TD);ac_p(o,5+n,ly,2,lh,LG)}
  ac_p(o,tx+1,ty,tw-2,th,TP);ac_p(o,(k===3?5:4),hy,5,5,SK);
  if(k===0){ac_p(o,2,hy+1,9,1,'#d4b455');ac_p(o,4,hy-1,5,2,'#d4b455')}
  else if(k===1)ac_p(o,3,hy-2,6,3,'#f7efdc');
  else if(k===3){ac_p(o,5,hy,4,2,'#efe6cc');ac_p(o,5,hy+2,2,2,'#efe6cc');ac_p(o,7,ty+3,3,3,'#a8743c')}
  if(o)return;
  if(k!==3){R(5-n,ly+lh-1,2,1,'#4a2f17');R(5+n,ly+lh-1,2,1,'#4a2f17')}else{R(4,ly+2,6,1,'#4f3a2c');R(6,ly+3,3,1,'#2a2026')}
  R(tx+1,ty,1,th,TL);R(6-n,ty+1,2,th-2,TD);R(6-n,ty+th-1,2,1,SK);
  const hx=k===3?1:0;
  if(k!==3){R(4,hy,3,2,HR);R(4,hy+2,1,2,HR)}
  R(7+hx,hy+2,1,1,ac_O);R(9+hx,hy+2,1,1,SK);R(8+hx,hy+3,1,1,'#e89a7a');
  if(k===0){R(2,hy+1,9,1,'#e0c060');R(4,hy-1,5,1,'#e8cc70');R(4,hy,5,1,'#9c3b2e');R(4,ty+3,5,1,'#4a2f17')}
  else if(k===1){R(3,hy-2,6,1,'#ffffff');R(3,hy,6,1,'#d8c9ae');R(tx+2,ty+1,4,th-1,'#f7efdc');R(8,ty+2,2,2,'#c98e48');R(8,ty+2,2,1,'#e0aa60')}
  else if(k===2){R(4,hy,5,1,HR);R(7,hy-1,1,1,HR)}
  else{R(5,hy,4,1,'#ffffff');R(5,hy+2,1,2,'#d8c79a');R(7,ty+3,3,1,'#c9a066');R(8,ty+4,1,1,'#6b4420');R(7,ty+2,1,1,'#c03a3a');R(9,ty+2,1,1,'#d9342b');R(8,ty+1,1,1,'#58a14a')}
  return;
 }
 // front and back
 if(k===3){ac_p(o,3,ly-2,7,5,'#6b4a3a')}else{ac_p(o,4,ly,2,lh-ll,LG);ac_p(o,7,ly,2,lh-rl,LG)}
 ac_p(o,tx-1,ty,1,th,TD);ac_p(o,tx+tw,ty,1,th,TD);ac_p(o,tx,ty,tw,th,TP);ac_p(o,4,hy,5,5,SK);
 if(k===0){ac_p(o,2,hy+1,9,1,'#d4b455');ac_p(o,4,hy-1,5,2,'#d4b455')}
 else if(k===1)ac_p(o,3,hy-2,7,3,'#f7efdc');
 else if(k===3){ac_p(o,3,hy,7,2,'#efe6cc');ac_p(o,3,hy+2,1,3,'#efe6cc');ac_p(o,9,hy+2,1,3,'#efe6cc');if(m===0)ac_p(o,9,ty+3,3,3,'#a8743c')}
 if(o)return;
 if(k!==3){R(4,ly+lh-1-ll,2,1,'#4a2f17');R(7,ly+lh-1-rl,2,1,'#4a2f17')}else{R(3,ly+2,7,1,'#4f3a2c');R(4,ly+3,2,1,'#2a2026');R(7,ly+3,2,1,'#2a2026')}
 R(tx,ty,1,th,TL);R(tx+tw-1,ty,1,th,TD);R(tx-1,ty+th-1,1,1,SK);R(tx+tw,ty+th-1,1,1,SK);
 if(m===2){R(4,hy,5,4,k===3?'#efe6cc':HR);R(5,hy+4,3,1,SK)}
 else{
  if(k!==3){R(4,hy,5,1,HR);R(4,hy+1,1,1,HR);R(8,hy+1,1,1,HR)}
  R(5,hy+2,1,1,ac_O);R(7,hy+2,1,1,ac_O);R(5,hy+3,1,1,'#e89a7a');R(7,hy+3,1,1,'#e89a7a');
 }
 if(k===0){R(2,hy+1,9,1,'#e0c060');R(4,hy-1,5,1,'#e8cc70');R(4,hy,5,1,'#9c3b2e');R(tx,ty+3,tw,1,'#4a2f17');R(5,ty,3,1,TL)}
 else if(k===1){R(3,hy-2,7,1,'#ffffff');R(3,hy,7,1,'#d8c9ae');if(m===0){R(4,ty+1,5,th-1,'#f7efdc');R(5,ty,3,1,'#f7efdc');R(1,ty+2,3,2,'#c98e48');R(1,ty+2,3,1,'#e0aa60')}}
 else if(k===2){R(4,hy,5,1,HR);R(6,hy-1,1,1,HR);R(tx,ty+th-1,tw,1,TD)}
 else{R(3,hy,7,1,'#ffffff');R(6,hy+5,1,1,'#d8c79a');if(m===0){R(9,ty+3,3,1,'#c9a066');R(10,ty+4,1,1,'#6b4420');R(9,ty+2,1,1,'#c03a3a');R(11,ty+2,1,1,'#d9342b');R(10,ty+2,1,1,'#58a14a')}}
}
function villager(x,y,face,step,kind,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const k=(kind|0)&3,s=step&3,flip=face==='left'||face==='up',m=face==='down'?0:face==='up'?2:1,
  idle=!s,hop=k===2&&idle&&(t+x*.07)%1.8<.3?1:0,b=(s&1)||(idle&&Math.sin(t*2.4+k)>.5)?1:0;
 R(x+2,y+14,8,1,ac_SH);R(x+3,y+15,6,1,ac_SH);
 ctx.save();ctx.translate(flip?x+12:x,y-hop);if(flip)ctx.scale(-1,1);ac_vil(1,m,s,k,b);ac_vil(0,m,s,k,b);ctx.restore();
}
// a fish leaping, 8x8, facing right: the engine carries it along the arc and draws the splashes; t 0..1 turns it nose-up as it
// leaves the water, level over the top and nose-down into the dive, flicking its tail, with drops shaking off it
const ac_FP={o:ac_O,b:'#7a6a3a',s:'#e0a070',w:'#f7efdc',f:'#d9803a',e:'#1a1420',d:'#dfeeff'}; // a warm trout so it stands off the water
const ac_FISH=[
 ac_pm(['.....oo.','....obbo','...obsso','..obsswo','.ffoswo.','.fooo...','f.......','.d......']),
 ac_pm(['........','....d...','f..oooo.','ffobbbeo','ffosswwo','f..oooo.','........','........']),
 ac_pm(['.d......','f.......','.fooo...','.ffobso.','..obssbo','...osswo','....owwo','.....oo.'])];
function fishJump(x,y,t){
 t=t>1?1:t>0?t:0;
 ac_pd(Math.round(x),Math.round(y),ac_FISH[t<.35?0:t<.65?1:2],ac_FP);
 if(Math.floor(t*12)&1)R(Math.round(x),Math.round(y)+(t<.35?6:t<.65?3:1),1,1,'#d9803a'); // tail flick
}
// ---------- v0.13 outpost folk and road travellers (agent B) ----------
// npcKind(x,y,face,kind,step,t): drawn like elder() and knight(): x is the centre, the feet stand on y+6, about 16x24 plus hat and prop.
// face 'down'|'up'|'left'|'right' (left and up are mirrored), step 0..3 walking (0 stands, breathing), t seconds for the idle touches.
const NK_KIND=['farmer','woodcutter','herbwife','digger','miner','warden','trader','fisher','smith','peddler','pilgrim','recruit','courier'];
const NK_C=[ // skin, hair, top, top light, top dark, legs
 '#e8c39e','#6b4420','#6f8a3a','#8aa64a','#536a2a','#7a5a36', '#e0b08a','#8a3a1c','#b03a32','#d0504a','#7a2c22','#3a3f5c',
 '#e8c39e','#d9d9d9','#8a5a7a','#a8749a','#6a3e5c','#6a3e5c', '#d9a07a','#4a2f17','#b8863a','#d0a050','#8a6428','#5a4a3a',
 '#d9a07a','#2a2226','#5a5e6a','#747886','#3e424c','#4a3e36', '#e8c39e','#c9c6b8','#3b4a6a','#4f6088','#2a3550','#3a3238',
 '#c98e68','#2a2226','#6b3a8a','#8a55a8','#4a2660','#4a3263', '#e8c39e','#a8743c','#3b5a8a','#5b7ab0','#2a4066','#5a6a4a',
 '#d9a07a','#2a2226','#4a4046','#5e5258','#3a3238','#3a3238', '#e0b894','#8a8a8a','#5a5a7a','#72729a','#42425a','#5a4a3a',
 '#c9a080','#5a5650','#9a968a','#b8b4a6','#74706a','#74706a', '#f0c8a0','#c9953a','#2d5f9a','#3b74b4','#1f4a7a','#7a6a5a',
 '#e8c39e','#4a2f17','#2b7f5a','#3a9a6e','#1f6045','#6b4420'];
// one pass of one NPC in a 16x24 box (feet on row 23), facing down (m 0), right (m 1) or away (m 2); o=1 outlines, o=0 fills; b lifts the upper body
function nk_draw(o,m,s,k,b,t){
 const c=k*6,SK=NK_C[c],HR=NK_C[c+1],TP=NK_C[c+2],TL=NK_C[c+3],TD=NK_C[c+4],LG=NK_C[c+5],P=ac_p,O=ac_O,BT='#3a2a1e',WD='#8a5a2b',ST='#aeb8d3',IR='#8e939e',
  hy=3-b,ty=11-b,ll=s===1?1:0,rl=s===3?1:0,n=s===1?1:s===3?-1:0,robe=k===2||k===10,sd=m===1,bk=m===2,big=k===8,
  px=13,hold=k!==12,hx=sd?5:4,w=sd?7:8; // px: the column of the hand that holds the prop
 // behind the body: the peddler's pack, the warden's fur cloak
 if(k===9&&!bk){if(sd){P(o,0,ty-9,7,15,WD);P(o,0,ty-12,7,3,'#c03a3a')}else{P(o,1,ty-9,14,13,WD);P(o,2,ty-12,12,3,'#c03a3a');P(o,-1,ty+1,3,3,IR)}}
 if(k===5&&!bk)P(o,sd?2:3,ty,sd?5:10,12,'#d8d0c0');
 // legs, or a long skirt or robe
 if(robe){if(sd){P(o,4,ty+6,8,17-ty,TP);P(o,7+n,22,4,2,BT)}else{P(o,3-(n<0),ty+6,10+(n!==0),17-ty,TP);P(o,5,22,2,2,BT);P(o,9,22,2,2,BT)}}
 else if(sd){P(o,6-n,18,3,6,TD);P(o,6+n,18,3,6,LG);P(o,6-n,22,4,2,BT);P(o,6+n,22,4,2,BT)}
 else{P(o,4,18,3,6-ll,LG);P(o,9,18,3,6-rl,LG);P(o,4,22-ll,3,2,BT);P(o,9,22-rl,3,2,BT)}
 // body, arms, head
 if(sd)P(o,5,ty,6,8,TP);else{P(o,4,ty,8,8,TP);P(o,big?1:2,ty+1,big?3:2,6,big?SK:TP);P(o,12,ty+1,big?3:2,6,big?SK:TP)}
 P(o,hx,hy,8,8,SK);
 if(!o){
  if(sd){R(5,ty,1,8,TL);R(10,ty,1,8,TD)}else{R(4,ty,1,8,TL);R(10,ty,2,8,TD);R(big?3:3,ty+1,1,5,TD);R(2,ty+6,2,1,SK);R(12,ty+6,2,1,SK)}
  if(!robe&&k!==8)R(sd?5:4,ty+5,w-(sd?1:0),1,'#4a2f17');
  if(bk){R(4,hy,8,6,HR);R(5,hy+6,6,1,HR)}
  else if(sd){R(5,hy,8,2,HR);R(5,hy+2,3,3,HR);R(10,hy+4,1,1,O);R(11,hy+5,1,1,'#e89a7a');R(12,hy+2,1,5,'#00000018')}
  else{R(4,hy,8,2,HR);R(4,hy+2,1,2,HR);R(11,hy+2,1,2,HR);R(6,hy+4,1,1,O);R(9,hy+4,1,1,O);R(5,hy+5,1,1,'#e89a7a');R(10,hy+5,1,1,'#e89a7a');R(11,hy+4,1,3,'#00000018')}
 }
 const fl=Math.floor(t*7+k)%3;
 if(k===0){ // farmer: a wide straw hat and a pitchfork
  P(o,sd?3:2,hy+1,sd?13:12,1,'#d4b455');P(o,hx,hy-2,w,3,'#d4b455');
  P(o,px,-3,1,26,WD);P(o,px-2,-4,5,1,ST);for(const d of [-2,0,2])P(o,px+d,-8,1,4,ST);
  if(!o){R(hx,hy,w,1,'#9c3b2e');R(hx,hy-2,w,1,'#e8cc70');R(sd?3:2,hy+1,sd?13:12,1,'#e0c060');R(px,-3,1,20,'#a8743c');if(!sd&&!bk){R(6,ty,1,5,'#4a2f17');R(9,ty,1,5,'#4a2f17')}}}
 else if(k===1){ // woodcutter: a beanie, a red beard, plaid, an axe on the shoulder
  P(o,hx,hy-2,8,3,'#2f4a3a');if(!bk)P(o,sd?9:5,hy+5,sd?4:6,4,HR);
  if(sd){P(o,px,ty+1,1,11,'#a8743c');P(o,px+1,ty+8,3,4,IR)}else{P(o,13,ty-6,1,12,'#a8743c');P(o,14,ty-8,3,5,IR)}
  if(!o){R(hx,hy,8,1,'#3f6a4a');R(hx+1,hy-2,3,1,'#4a7a5a');R(sd?5:4,ty+2,w,1,TD);R(sd?5:4,ty+6,w,1,TD);R(sd?7:6,ty,1,8,TD);if(!sd)R(9,ty,1,8,TD);
   if(sd)R(px+3,ty+8,1,4,'#eef1f8');else{R(16,ty-8,1,5,'#eef1f8');R(14,ty-8,2,1,'#c9d1e6')}if(!bk)R(sd?9:6,hy+5,sd?2:4,1,'#b3542a')}}
 else if(k===2){ // herbwife: a green headscarf, an apron, a basket of herbs on the arm
  if(bk)P(o,3,hy-1,10,9,'#3f8a4a');else if(sd){P(o,4,hy-1,9,4,'#3f8a4a');P(o,4,hy+2,4,6,'#3f8a4a')}else{P(o,3,hy-1,10,4,'#3f8a4a');P(o,3,hy+2,2,6,'#3f8a4a');P(o,11,hy+2,2,6,'#3f8a4a')}
  if(!bk&&!sd)P(o,5,ty+3,6,9,'#efe6cc');
  P(o,px-2,ty+5,6,4,'#a8743c');P(o,px-1,ty+2,4,1,'#8a5a2b');
  if(!o){R(sd?4:3,hy-1,sd?9:10,1,'#58a14a');if(bk)R(7,hy+8,2,3,'#2f6b3a');R(px-2,ty+6,6,1,'#c9a066');R(px-2,ty+8,6,1,'#6b4420');R(px-1,ty+3,1,2,'#58a14a');R(px+1,ty+2,1,3,'#3f8a4a');R(px+2,ty+3,1,1,'#b48ae0');R(px,ty+4,1,1,'#f5f5f5');if(!bk&&!sd)R(5,ty+3,6,1,'#ffffff')}}
 else if(k===3){ // digger: a flat cap and a shovel
  P(o,hx,hy-1,8,3,'#6a675c');P(o,sd?10:3,hy+1,sd?4:10,1,'#55524a');
  P(o,px,ty-3,1,21-ty,WD);P(o,px-1,ty-5,3,2,WD);P(o,px-2,18,5,5,IR);
  if(!o){R(hx,hy-1,8,1,'#8e8b7e');R(px-2,18,5,1,'#c9d1e6');R(px-2,19,1,3,'#aeb8d3');R(px,18,1,3,'#6a675c');R(px,ty-4,1,1,'#2a1a10');R(sd?6:5,ty+6,2,1,'#8a6428');if(!bk)R(sd?6:5,ty,sd?4:6,1,'#c03a3a')}}
 else if(k===4){ // miner: a leather cap with a brass lamp, a pick on the shoulder
  P(o,sd?4:3,hy-1,sd?9:10,4,'#6b5a3a');if(!bk)P(o,sd?11:6,sd?hy-1:hy-3,sd?3:4,3,'#c08a2e');
  if(sd){P(o,px,ty+1,1,11,WD);P(o,px-3,ty+10,7,2,IR)}else{P(o,13,ty-6,1,12,WD);P(o,10,ty-8,7,2,IR)}
  if(!o){R(sd?4:3,hy-1,sd?9:10,1,'#8a7450');const g=fl===2?'#fff1c2':'#ffd97a';if(!bk)R(sd?12:7,sd?hy:hy-2,sd?1:2,1,g);if(!bk&&!sd)R(5,hy+6,1,1,'#8a6a5a');if(sd)R(px-3,ty+10,1,1,'#c9d1e6');else R(10,ty-8,7,1,'#c9d1e6')}}
 else if(k===5){ // warden: a fur mantle, a steel cap, a grey beard, a tall spear
  if(bk)P(o,2,ty-1,12,13,'#d8d0c0');P(o,sd?3:2,ty-1,sd?8:12,4,'#e6e0d4');
  P(o,hx,hy-2,8,4,IR);P(o,hx-1,hy+1,10,1,ST);
  P(o,px,-9,1,32,WD);P(o,px-1,-12,3,3,'#c9d1e6');P(o,px,-14,1,2,'#eef1f8');
  if(!o){R(sd?3:2,ty-1,sd?8:12,1,'#f7f2e8');for(let i=0;i<(sd?3:5);i++)R((sd?4:3)+i*2,ty+2,1,1,'#b8b0a0');if(bk)for(let i=0;i<5;i++)R(3+i*2,ty+11,1,1,'#b8b0a0');R(hx,hy-2,8,1,ST);R(hx+1,hy-1,2,1,'#eef1f8');if(!bk)R(sd?10:5,hy+6,sd?3:6,2,HR);R(px,-14,1,1,'#ffffff')}}
 else if(k===6){ // trader: a tall red cap with a gold roll and a feather, gold trim, a purse, a hand scale
  P(o,hx,hy-4,w,5,'#9c2c2c');P(o,hx-1,hy,w+2,2,'#f5b942');P(o,sd?4:11,hy-7,1,4,'#f7efdc');
  if(!bk)P(o,4,ty+6,3,3,'#c08a2e');
  const e=sd?-1:0,tl=Math.sin(t*1.8+k)>.3?1:0;P(o,14+e,ty+1,1,6,'#c08a2e');P(o,11+e,ty+1,7,1,'#f5b942');P(o,10+e,ty+3+tl,3,1,'#f5b942');P(o,16+e,ty+4-tl,3,1,'#f5b942');
  if(!o){R(hx,hy-4,w,1,'#c0463a');R(hx-1,hy,w+2,1,'#ffd97a');if(!bk&&!sd){R(7,ty,2,8,'#f5b942');R(7,ty,1,8,'#ffd97a')}R(4,ty+6,1,1,'#ffd97a');R(11+e,ty+2,1,1+tl,'#c9c6b8');R(17+e,ty+2,1,2-tl,'#c9c6b8')}}
 else if(k===7){ // fisher: a yellow oilskin hat, a striped jumper, a rod with a bobbing float
  P(o,hx,hy-2,w+(sd?1:2)-2+2,4,'#e8c040');P(o,hx-1,hy+1,w+(sd?3:4)-2,2,'#e8c040');
  for(let i=0;i<6;i++)P(o,px+i,ty+2-3*i,1,3,WD);
  if(!o){R(hx,hy-2,w,1,'#f5d860');R(hx-1,hy+2,w+2,1,'#c0a030');R(sd?5:4,ty+2,w-(sd?1:0),1,'#efe6cc');R(sd?5:4,ty+5,w-(sd?1:0),1,'#efe6cc');
   const bb=Math.sin(t*2.4+k)>0?1:0;R(px+6,ty-12,1,1,'#d8d8d8');for(let j=ty-11;j<ty+8;j+=2)R(px+6+(j>ty?1:0),j,1,2,'#d8d8d888');R(px+7,ty+8+bb,1,2,'#c03a3a');R(px+7,ty+8+bb,1,1,'#ffffff')}}
 else if(k===8){ // smith: bare arms, a leather apron, a black beard and a red headband, a hammer
  P(o,sd?8:4,ty+2,sd?4:8,11,'#7a4a2a');if(!bk)P(o,sd?9:5,hy+5,sd?4:6,4,HR);
  P(o,px,ty+5,1,7,WD);P(o,px-2,ty+11,5,3,'#4a4046');
  if(!o){R(hx,hy+1,8,1,'#c03a3a');R(sd?8:4,ty+2,1,11,'#9a6242');R(sd?11:10,ty+3,sd?1:2,10,'#5a3418');if(!sd&&!bk){R(5,ty,1,2,'#5a3418');R(10,ty,1,2,'#5a3418');R(1,ty+2,1,3,'#f0d0b0');R(12,ty+2,1,3,'#f0d0b0')}R(px-2,ty+11,5,1,'#6e646a')}}
 else if(k===9){ // peddler: a pack piled higher than his head, a floppy hat, a walking stick
  if(bk){P(o,1,ty-8,14,16,WD);P(o,2,ty-11,12,3,'#c03a3a');P(o,13,ty+3,3,4,IR)}
  P(o,hx-1,hy-1,w+2,3,'#6b4a3a');P(o,px,ty+1,1,22-ty,'#a8743c');
  if(!o){R(hx-1,hy-1,w+2,1,'#8a6a52');if(bk){R(1,ty-8,14,4,'#a8743c');R(1,ty-4,14,1,'#5a3a1c');R(7,ty-3,2,2,'#f5b942');R(2,ty-11,12,1,'#e0604e')}
   else if(!sd){R(4,ty,1,8,'#5a3a1c');R(11,ty,1,8,'#5a3a1c');R(2,ty-12,12,1,'#e0604e');R(1,ty-9,3,1,'#a8743c');R(12,ty-9,3,1,'#a8743c')}else{R(0,ty-12,7,1,'#e0604e');R(0,ty-9,7,1,'#a8743c');R(5,ty,1,6,'#5a3a1c')}}}
 else if(k===10){ // pilgrim: a pointed grey hood, a rope belt, a tall crook staff with a little bell
  P(o,sd?4:3,hy-1,sd?9:10,10,TP);P(o,sd?5:7,hy-3,2,2,TP);
  P(o,px,-6,1,29,WD);P(o,px+1,-8,2,1,WD);P(o,px+3,-7,1,2,WD);P(o,px+3,-4,1,2,'#f5b942');
  if(!o){R(sd?4:3,hy-1,sd?9:10,1,TL);R(sd?4:3,hy,1,9,TL);
   if(sd){R(9,hy+2,4,6,'#3a3630');R(10,hy+3,3,4,SK);R(11,hy+4,1,1,O)}else if(!bk){R(5,hy+2,6,6,'#3a3630');R(5,hy+3,6,4,SK);R(6,hy+4,1,1,O);R(9,hy+4,1,1,O)}
   R(sd?5:4,ty+5,w-(sd?1:0),1,'#d8c79a');R(px-1+(Math.sin(t*3)>0?0:-1),-3,2,1,'#3b74b4');R(px,-6,1,24,'#a8743c')}}
 else if(k===11){ // recruit: a helmet far too big, the watch tabard, a wooden practice sword
  const q=Math.sin(t*2.7+1)>.8?1:0;P(o,(sd?2:1)+q,hy-3,sd?13:14,9,ST);
  P(o,px,ty+6,1,9,'#c9a066');P(o,px-1,ty+5,3,1,WD);
  if(!o){R((sd?2:1)+q,hy-3,sd?13:14,1,'#eef1f8');R((sd?3:2)+q,hy-2,4,2,'#eef1f8');R((sd?2:1)+q,hy+5,sd?13:14,1,'#7f8bad');R((sd?12:11)+q,hy-1,2,5,'#7f8bad');R(9+q,hy-2,2,1,'#7f8bad');
   if(!bk){R(sd?10:6,hy+6,sd?3:4,1,SK);R(sd?11:7,hy+7,2,1,'#c97a6a')}if(!sd&&!bk){R(7,ty+1,2,4,'#f5b942');R(6,ty+2,4,1,'#f5b942')}R(px,ty+6,1,9,'#e0c08a')}}
 else if(k===12){ // courier: a red cap with a white feather, a satchel stuffed with letters
  P(o,hx,hy-1,8,3,'#c03a3a');P(o,sd?10:4,hy+1,sd?4:8,1,'#9c2c2c');P(o,sd?4:3,hy-5,2,4,'#f7efdc');
  {const X=sd?4:10;P(o,X,ty+5,5,5,WD);P(o,X+1,ty+3,2,2,'#f7efdc');P(o,X+3,ty+4,1,1,'#efe6cc')}
  if(sd)P(o,8-n,ty+1,2,6,TP);
  if(!o){R(hx,hy-1,8,1,'#e0604e');R(sd?4:3,hy-5,1,4,'#ffffff');const X=sd?4:10;R(X,ty+5,5,2,'#a8743c');R(X+1,ty+3,1,1,'#c03a3a');
   if(!sd)for(let i=0;i<6;i++)R(4+i,ty+i,1,1,'#5a3a1c');if(sd)R(8-n,ty+6,2,1,SK)}}
 if(hold&&sd){P(o,7,ty+1,2,5,big?SK:TD);P(o,8,ty+5,4,2,big?SK:TD)}
 if(!o&&hold)R(px-1,ty+5,2,2,SK);
}
function npcKind(x,y,face,kind,step,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const k=Math.max(0,NK_KIND.indexOf(kind)),s=step&3,flip=face==='left'||face==='up',m=face==='down'?0:face==='up'?2:1,b=s?s&1:Math.sin(t*2.2+k*.9)>.55?1:0;
 R(x-6,y+6,13,1,ac_SH);R(x-5,y+7,11,1,ac_SH);
 ctx.save();ctx.translate(flip?x+8:x-8,y-17);if(flip)ctx.scale(-1,1);nk_draw(1,m,s,k,b,t);nk_draw(0,m,s,k,b,t);ctx.restore();
}
