// Knight Shift v0.13 places (agent B): outposts, places to discover and landmarks, codes 41-74, drawn from the engine's object pass.
// Contract: KNIGHT-SHIFT-WORLD-PROMPT.md 3a/3b. placeObj(v,x,y,t,s) draws with the anchor tile's top-left at x,y; s={lit,open,done,night,reg}.
// House style: R() rects, dark outline, 3-4 tones lit from the top left, soft shadow to the lower right. Uses tl_* (sprites.js), ac_* (actors.js).
const PLACE_FP={41:[3,2],42:[3,2],43:[2,2],44:[3,2],45:[3,2],46:[2,2],47:[2,1],48:[1,2],49:[1,1],51:[1,1],52:[2,1],53:[1,1],54:[1,1],55:[1,1],56:[2,2],57:[1,1],58:[3,3],59:[4,2],60:[3,3],61:[4,2],62:[1,2],63:[2,2],64:[1,2],65:[2,1],66:[1,1],67:[1,1],68:[2,2],69:[1,1],70:[6,6],71:[5,5],72:[3,5],73:[3,4],74:[2,4],75:[4,3]}; // footprint w,h in tiles
const PLACE_WALK=new Set([51,65,68,69]);
const pa_O='#1a1420',pa_S='#0000002e',pa_FC=['#c8421c','#ff7a2a','#ffb347','#fff1c2'];
const pa_BS=['#5e555b','#766c72','#8f8489','#433b40','#4e464b','#2c2529','#c0703a']; // basalt for the Ashlands, in tl_RK order
const pa_AW={meadow:'#c03a3a',village:'#c03a3a',goblin:'#3f8a4a',forest:'#3f8a4a',dark:'#6b4a8a',swamp:'#2f7466',ruins:'#c08a2e',mount:'#3b74b4',snow:'#3b74b4',desert:'#e2632a',ash:'#8c2b3a',dragon:'#8c2b3a',lake:'#3b74b4',sea:'#3b74b4'}; // stall awnings
// stone by region (tl_RK order: base, lit, rim light, shade, mid shade, dark): grey, sandstone in the desert, basalt in the ash
function pa_st(g){return g===2?tl_RK[1]:g===3?pa_BS:tl_RK[0]}
// two-pass parts: every rect [dx,dy,w,h,c] 1 px fatter in the outline colour first, then the fills, so a cluster reads as one shape
function pa_2(x,y,A){for(let i=0;i<A.length;i+=5)R(x+A[i]-1,y+A[i+1]-1,A[i+2]+2,A[i+3]+2,pa_O);for(let i=0;i<A.length;i+=5)R(x+A[i],y+A[i+1],A[i+2],A[i+3],A[i+4])}
function pa_sh(x,y,w,h){R(x+2,y,w,h,pa_S);R(x+4,y-1,w-4,h+2,pa_S)} // soft shadow cast to the lower right
// a rounded blob from three rects; o grows it by o px (1 = its outline)
function pa_ov(x,y,w,h,c,o){o=o||0;const a=w>>2,b=h>>2,e=w>>3,f=h>>3;R(x+a-o,y-o,w-2*a+2*o,h+2*o,c);R(x+e-o,y+f-o,w-2*e+2*o,h-2*f+2*o,c);R(x-o,y+b-o,w+2*o,h-2*b+2*o,c)}
// flame of width w and height h standing on x,y: four nested tongues that breathe and lean on their own beat (ph)
function pa_fire(x,y,t,w,h,ph){for(let l=0;l<4;l++){const W=Math.max(1,Math.round(w*(1-.24*l))),H=Math.max(1,Math.round(h*(1-.2*l)*(.82+.18*Math.sin(t*11+l*1.7+ph)))),X=Math.round(x-W/2+Math.sin(t*7+l+ph)*w*.12);
 R(X,y-H,W,H,pa_FC[l]);R(X+(W>>2)+(Math.sin(t*15+ph+l)>0?1:0),y-H-(H>>2),Math.max(1,W>>1),H>>2,pa_FC[l])}}
function pa_spk(x,y,t,n,h,sp,ph){for(let i=0;i<n;i++){const p=(t*1.1+i/n+ph)%1;if(p<.8)R(Math.round(x+Math.sin(i*2.4+ph)*sp*p),Math.round(y-p*h),1,1,p<.4?'#ffd97a':'#ff7a2a')}}
// chimney smoke, as on the village houses; c picks a sooty (1) or witchy green (2) tint
function pa_smk(x,y,t,c){const wd=window.KSWIND||0,P=c===2?['#b8e8a0ee','#9ad08abb','#7ab87077']:c?['#a9adb8ee','#8a8e98bb','#6e727c77']:['#eef0f4ee','#d6dae2bb','#b9bdc877'];
 for(let i=0;i<3;i++){const ph=(t*.45+i/3)%1,z=ph<.3?2:ph<.7?3:4;R(Math.round(x-(z>>1)+ph*(2+wd*5)+Math.sin(t*2+i*2)*.6),Math.round(y-ph*14),z,z-1,P[ph<.3?0:ph<.7?1:2])}}
function pa_cap(x,y,w){R(x,y-1,w,2,'#f6f9fc');R(x+1,y+1,w-2,1,'#dfe8f2');for(let i=2+(x&3);i<w-2;i+=6)R(x+i,y+1,2,1+(i&1),'#f6f9fc')} // snow on a top edge
function pa_ash(x,y,w,h,k){for(let i=0;i<7;i++){const a=k>>>(i*3)&31,b=k>>>(i*2+5)&15;R(x+(a*w>>5),y+(b*h>>4),2,1,i&1?'#8a8086':'#a39aa0')}} // ash flakes
function pa_mnd(x,y,w,h,g,k){const C=GC[[0,4,5,2][g]];for(let i=0;i<w;i+=2){const d=(k>>>(i%28)&1)+(i<4||i>w-5?1:0);R(x+i,y+d,2,h-d,C[0]);R(x+i,y+d,2,1,C[1])}R(x+1,y+h-1,w-2,1,C[2])} // ground heaped round a buried thing
function pa_icl(x,y,w){for(let i=1;i<w-1;i+=3)R(x+i,y,1,1+((x+i)*7&3),'#cfe6f7')} // icicles under an eave

// ---------- outpost buildings ----------
function pa_cabin(x,y,t,g,n){ // 41 timber cabin 3x2: log walls, cedar shingles, a stone chimney (its top at x+41,y-12: the engine puffs the smoke)
 const L=g===3?['#5e5258','#786a70','#3e3438','#8f8489']:['#8a5a2b','#a8743c','#5a3a1c','#c9a066'],F=g===3?'#3e3438':'#7a4a32',FL=g===3?'#544a50':'#9a6242';
 pa_sh(x+4,y+31,44,2);
 R(x+3,y+11,42,21,pa_O);R(x+4,y+12,40,20,L[0]);
 for(let j=0;j<5;j++){R(x+4,y+12+j*4,40,1,L[1]);R(x+4,y+15+j*4,40,1,L[2])}
 for(let j=1;j<5;j++)for(const c of [x+1,x+44]){R(c-1,y+11+j*4,5,4,pa_O);R(c,y+12+j*4,3,2,L[3]);R(c+1,y+12+j*4,1,1,L[2])} // log ends
 ac_roof(x+1,y+6,46,8,F);ac_roof(x+6,y+1,36,6,F);ac_roof(x+12,y-4,24,6,F);
 ac_shingle(x+1,y+6,46,8,4,6,0);ac_shingle(x+6,y+1,36,6,3,6,1);ac_shingle(x+12,y-4,24,6,3,6,0);
 R(x+1,y+6,46,1,FL);R(x+6,y+1,36,1,FL);R(x+12,y-4,24,2,FL);R(x+4,y+14,40,2,'#00000044');
 pa_2(x+38,y-9,[0,0,7,11,'#7d7a6e',-1,-2,9,2,'#8e8b7e']);R(x+38,y-9,1,11,'#9c998b');R(x+43,y-9,2,11,'#6a675c');R(x+39,y-11,5,1,'#3a3238');
 if(g===1){pa_cap(x+1,y+6,46);pa_cap(x+6,y+1,36);pa_cap(x+12,y-4,24);pa_cap(x+37,y-11,9);pa_icl(x+1,y+14,46)}else if(g===3)pa_ash(x+2,y-3,44,16,tl_h(x,y));
 ac_door(x+20,y+20,8,12);ac_win(x+8,y+19,n);ac_win(x+33,y+19,n);
 R(x+27,y+29,3,3,pa_O);R(x+28,y+30,1,1,'#c9a066'); // a chopping block by the door
}
function pa_stilt(x,y,t,g,n){ // 42 stilt hut 3x2: reed roof, plank walls on four stilts over a mud pool, a ladder, fish drying
 const P=['#6a5a3e','#8a7a52','#4a3e2a'],H=g===1?['#e6edf5','#f6f9fc','#c9d6e6']:g===3?['#5e5654','#746a68','#3e3836']:['#7f7f42','#9c9c52','#5a5a2c'];
 R(x+3,y+25,42,7,'#3a3226');R(x+1,y+27,46,4,'#3a3226');R(x+6,y+26,14,1,'#4f4f32');R(x+28,y+29,10,1,'#4f4f32');R(x+9,y+29,4,1,'#4a4030');
 const r=(t*.7+(x>>4&7)*.3)%1;R(x+34-Math.round(r*4),y+27,2+Math.round(r*8),1,'#5e5a44');
 for(const a of [5,17,30,41]){pa_2(x+a,y+18,[0,0,3,11,P[2]]);R(x+a,y+18,1,11,P[0]);R(x+a,y+28,3,1,'#2a2420')}
 pa_2(x+20,y+20,[0,0,1,10,'#6b4420',6,0,1,10,'#6b4420']);for(let i=0;i<3;i++)R(x+21,y+22+i*3,5,1,'#8a5a2b');
 R(x+4,y+4,40,15,pa_O);R(x+5,y+5,38,13,P[0]);for(let i=4;i<38;i+=4)R(x+5+i,y+5,1,13,P[2]);R(x+5,y+5,1,13,P[1]);
 pa_2(x+1,y+17,[0,0,46,3,'#7a6a4a']);R(x+1,y+17,46,1,'#9a8a62');for(let i=3;i<46;i+=6)R(x+1+i,y+18,1,2,'#4a3e2a');
 R(x+20,y+7,8,10,pa_O);R(x+21,y+8,6,9,'#2a1a10');R(x+21,y+8,6,5,'#a3704a');R(x+21,y+12,6,1,'#6e4429');R(x+21,y+8,1,5,'#c08a5e');
 ac_win(x+9,y+8,n);
 R(x+33,y+7,9,1,'#d8c79a');for(const a of [34,39]){R(x+a,y+8,1,1,'#d8c79a');pa_2(x+a-1,y+9,[0,0,3,4,'#9aa6b0']);R(x+a-1,y+9,1,4,'#c9d1da');R(x+a-1,y+13,1,1,'#6a7680');R(x+a+1,y+13,1,1,'#6a7680')}
 ac_roof(x,y-1,48,7,H[0]);ac_roof(x+6,y-7,36,7,H[0]);ac_roof(x+13,y-12,22,6,H[0]);R(x+13,y-12,22,2,H[1]);R(x+6,y-7,36,1,H[1]);R(x,y-1,48,1,H[1]);
 for(let i=0;i<8;i++)R(x+3+i*6,y+1+(i&1),1,3,H[2]);for(let i=0;i<5;i++)R(x+9+i*7,y-5+(i&1),1,3,H[2]);for(let i=0;i<3;i++)R(x+16+i*7,y-10,1,2,H[2]);
 for(let i=0;i<48;i+=3)R(x+i,y+5,2,1+((i*7>>1)&1),H[2]); // ragged reed fringe
 R(x+44,y+5,1,3,'#3a3238');pa_2(x+43,y+8,[0,0,3,4,n?'#ffd36b':'#55524a']);R(x+43,y+7,3,1,'#3a3238');if(n)lights.push([x+44,y+10]); // a lantern hung at the eave
}
function pa_yurt(x,y,t,g,n){ // 43 big hide yurt 2x2: felt wall with a painted band, a cone roof bound with ropes, smoke from the crown
 const F=g===1?['#e6edf5','#f6f9fc','#bccbdd','#9fb0c6']:g===3?['#6e6266','#867a7e','#52484c','#3e3438']:['#b08a5a','#caa474','#8a6a44','#6e5232'],Wl=g===3?['#a39aa0','#bdb4ba','#7a7076']:['#e8dcc0','#f7efdc','#c9b98a'];
 pa_sh(x+2,y+31,30,2);
 pa_2(x+1,y+16,[0,0,30,15,Wl[0]]);R(x+1,y+16,2,15,Wl[1]);R(x+27,y+16,4,15,Wl[2]);
 for(let i=5;i<28;i+=5)R(x+1+i,y+24,1,7,Wl[2]);
 R(x+1,y+19,30,3,'#9c3b2e');for(let i=0;i<30;i+=4)R(x+2+i,y+20,2,1,'#f5b942');R(x+1,y+21,30,1,'#7a2c22');
 pa_2(x+12,y+22,[0,0,8,9,'#c03a3a']);R(x+12,y+22,8,1,'#e0604e');R(x+15,y+23,1,8,'#7a2c22');R(x+18,y+27,1,1,'#f5b942');
 const T=[[0,12],[3,8],[6,5],[9,2],[12,0]];
 for(const [l,p] of T)R(x+l-1,y+p-1,34-2*l,19-p,pa_O);
 for(const [l,p] of T){R(x+l,y+p,16-l,17-p,F[1]);R(x+16,y+p,16-l,17-p,F[0])}
 for(const [l,p] of T)R(x+l,y+p,1,2,F[1]);R(x+22,y+3,8,13,F[2]);R(x+27,y+12,5,4,F[2]);
 R(x,y+15,32,2,F[3]);R(x+5,y+9,22,1,F[3]);R(x+9,y+5,14,1,F[2]); // rope bands
 for(const a of [4,10,16,22,28])R(x+a,y+Math.max(1,12-Math.abs(a-16)),1,3,F[3]);
 pa_2(x+12,y-2,[0,0,8,2,'#6b4420']);R(x+12,y-2,8,1,'#8a5a2b');R(x+11,y-5,1,3,'#6b4420');R(x+20,y-5,1,3,'#6b4420');
 if(g===1)pa_cap(x+3,y+8,26);pa_smk(x+16,y-4,t);
}
function pa_adobe(x,y,t,g,n){ // 44 adobe house 3x2: flat roof with beam ends, a small upper room, a striped awning over the door, a clay pot
 const A=g===1?['#cbbfb0','#e2d8ca','#a89a88','#8a7c6a']:['#d9b27a','#ecc995','#b88f58','#9a7444'],aw=pa_AW.desert,f=tl_wind(x,y);
 pa_sh(x+4,y+31,44,2);
 pa_2(x+4,y-9,[0,0,19,12,A[0]]);R(x+4,y-9,19,2,A[1]);R(x+4,y-7,1,10,A[1]);R(x+20,y-7,3,10,A[2]);R(x+9,y-4,6,5,pa_O);R(x+10,y-3,4,4,n?'#ffd36b':'#3a2a1e');
 pa_2(x+1,y+1,[0,0,46,31,A[0]]);R(x+1,y+1,46,3,A[1]);R(x+1,y+4,1,28,A[1]);R(x+44,y+4,3,28,A[2]);R(x+1,y+4,46,1,A[2]);
 for(let i=0;i<6;i++){R(x+4+i*8,y+6,4,3,pa_O);R(x+5+i*8,y+6,2,1,'#a8743c');R(x+5+i*8,y+7,2,1,'#6b4420')} // beam ends
 R(x+8,y+24,5,1,A[1]);R(x+30,y+14,6,1,A[2]);R(x+40,y+22,1,4,A[3]);R(x+5,y+12,1,3,A[3]);
 for(const a of [5,35]){R(x+a,y+12,9,9,pa_O);R(x+a+1,y+13,7,7,n?'#ffd36b':'#3a2a1e');R(x+a+3,y+13,1,7,'#8a5a2b');R(x+a+5,y+13,1,7,'#8a5a2b');R(x+a,y+21,9,1,A[3]);if(n)lights.push([x+a+4,y+16])}
 R(x+18,y+15,12,17,pa_O);R(x+19,y+17,10,15,'#6b4420');R(x+20,y+16,8,1,'#6b4420');R(x+19,y+17,1,15,'#8a5a2b');R(x+23,y+17,1,15,'#4a2f17');R(x+26,y+23,1,2,'#f5b942');
 pa_2(x+15,y+13,[0,0,1,19,'#6b4420',17,0,1,19,'#6b4420']);
 R(x+13,y+8,22,7,pa_O);for(let i=0;i<5;i++)R(x+14+i*4,y+9,4,5,i&1?'#f2e6d0':aw);R(x+14,y+9,20,1,'#ffffff55');
 for(let i=0;i<5;i++)R(x+14+i*4+(i&1)*f,y+14,4,2,i&1?'#d8c9ae':'#b04a1c');
 pa_2(x+38,y+24,[1,0,5,1,'#c0703a',0,1,7,6,'#c0703a']);R(x+38,y+25,2,5,'#e08a4a');R(x+43,y+26,2,5,'#93421f');R(x+39,y+27,5,1,'#93421f');
 if(g===1){pa_cap(x+1,y+1,46);pa_cap(x+4,y-9,19)}else if(g===3)pa_ash(x+3,y-8,40,10,tl_h(x,y));
}
function pa_lodge(x,y,t,g,n){ // 45 stone lodge 3x2: masonry walls, a timber band, a steep slate roof, a big stone chimney (top at x+41,y-12: the engine's smoke); heavy snow in the Frostlands
 const S=pa_st(g),SL=g===3?['#3a3238','#4a4046']:['#4a505e','#5f6676'],sn=g===1;
 pa_sh(x+4,y+31,44,2);
 pa_2(x+2,y+12,[0,0,44,20,S[0]]);
 for(let j=0;j<5;j++){const yy=y+13+j*4;R(x+2,yy-1,44,1,S[3]);for(let i=(j&1)*5;i<44;i+=10)R(x+2+i,yy,1,3,S[3]);R(x+3+(j&1)*5,yy,4,1,S[1])}
 R(x+2,y+12,1,20,S[1]);R(x+43,y+12,3,20,S[3]);
 R(x+2,y+12,44,2,'#5a3a1c');R(x+2,y+14,44,1,'#00000044');
  ac_roof(x,y+5,48,8,SL[0]);ac_roof(x+5,y-1,38,7,SL[0]);ac_roof(x+11,y-6,26,6,SL[0]);ac_roof(x+17,y-10,14,5,SL[0]);
 ac_shingle(x,y+5,48,8,4,7,0);ac_shingle(x+5,y-1,38,7,4,7,1);ac_shingle(x+11,y-6,26,6,3,7,0);
 R(x,y+5,48,1,SL[1]);R(x+5,y-1,38,1,SL[1]);R(x+11,y-6,26,1,SL[1]);R(x+17,y-10,14,2,SL[1]);
 pa_2(x+37,y-10,[0,0,9,13,S[0],-1,-2,11,2,S[1]]);R(x+37,y-10,1,13,S[1]);R(x+43,y-10,3,13,S[3]);for(let j=0;j<3;j++)R(x+37,y-6+j*4,9,1,S[3]);R(x+38,y-12,7,1,'#2a2226');
 if(sn){pa_cap(x,y+4,48);pa_cap(x+5,y-2,38);pa_cap(x+11,y-7,26);pa_cap(x+17,y-11,14);R(x+17,y-10,14,3,'#f6f9fc');pa_cap(x+36,y-12,11);pa_icl(x,y+13,48);
  R(x,y+29,10,3,'#f6f9fc');R(x+1,y+28,6,1,'#f6f9fc');R(x+38,y+29,10,3,'#f6f9fc');R(x+41,y+28,6,1,'#f6f9fc');R(x+2,y+31,8,1,'#c9d6e6')}
 else if(g===3)pa_ash(x+2,y-8,44,18,tl_h(x,y));
 R(x+17,y+16,14,16,pa_O);R(x+18,y+17,12,15,S[1]);R(x+18,y+17,12,1,S[2]);ac_door(x+20,y+19,8,13);R(x+20,y+23,8,1,'#3a3238');R(x+20,y+28,8,1,'#3a3238');
 for(const a of [6,35]){ac_win(x+a,y+19,n);R(x+a-3,y+18,2,9,pa_O);R(x+a-2,y+19,1,7,'#3b74b4');R(x+a+8,y+18,2,9,pa_O);R(x+a+8,y+19,1,7,'#2d5f9a')}
}
function pa_forge(x,y,t,g,n){ // 46 forge 2x2: a stone hearth with glowing coals under a hood, an anvil on a stump with a hot bar, a quench barrel; sparks fly on each blow
 const S=pa_st(g),k=Math.sin(t*3.1),hot=k>.3?'#ffb347':'#ff7a2a',b=(t*.9)%1;
 pa_sh(x+2,y+31,30,2);
 R(x+2,y+28,18,3,'#ff7a2a22');
 pa_2(x+5,y-15,[-3,-2,16,3,S[3],0,0,10,12,S[0],-2,11,14,4,S[0]]);R(x+5,y-15,1,12,S[1]);R(x+12,y-15,3,12,S[3]);R(x+3,y-4,14,1,S[1]);R(x+5,y-17,10,1,'#2a2226');
 pa_2(x+1,y+3,[0,0,20,22,S[0]]);R(x+1,y+3,20,1,S[1]);R(x+1,y+4,1,21,S[1]);R(x+18,y+4,3,21,S[3]);for(let j=0;j<4;j++){R(x+1,y+8+j*5,20,1,S[3]);R(x+4+(j&1)*7,y+9+j*5,1,4,S[3])}
 R(x+4,y+11,14,11,pa_O);R(x+5,y+12,12,10,'#2a1a10');R(x+6,y+11,10,1,pa_O);R(x+5,y+18,12,4,'#7a1f10');R(x+6,y+19,10,2,'#c8421c');R(x+7,y+19,3,1,hot);R(x+12,y+20,3,1,hot);
 pa_fire(x+11,y+19,t,7,6,1);
 pa_2(x+22,y+7,[0,0,9,11,'#8a5a2b']);R(x+22,y+7,9,2,'#3b74b4');R(x+23,y+7,4,1,'#5b8fd0');R(x+22,y+11,9,1,'#4a4046');R(x+22,y+15,9,1,'#4a4046');R(x+22,y+9,1,9,'#a8743c');R(x+29,y+9,2,9,'#6b4420');
 pa_2(x+18,y+25,[0,0,10,6,'#8a5a2b']);R(x+18,y+25,10,1,'#c9a066');R(x+26,y+26,2,5,'#6b4420');
 pa_2(x+14,y+18,[0,1,3,2,'#5a4e54',3,0,13,3,'#5a4e54',7,3,5,2,'#3a3238',5,5,9,2,'#4a4046']);R(x+14,y+18,16,1,'#8a7c84');R(x+17,y+18,13,1,'#8a7c84');
 R(x+20,y+17,7,1,b<.5?'#ffb347':'#ff7a2a');R(x+20,y+17,2,1,'#fff1c2');
 pa_2(x+27,y+13,[0,0,2,5,'#6b4420',-1,-2,4,2,'#3a3238']); // the hammer, head up on the anvil
 if(b<.35){const q=b/.35;for(let i=0;i<6;i++){const a=i*1.05+.3,d=2+q*9;R(Math.round(x+23+Math.cos(a)*d),Math.round(y+16-Math.abs(Math.sin(a))*d*.8+q*q*5),1,1,q<.5?'#fff1c2':'#ffb347')}}
 pa_smk(x+10,y-18,t,1);if(g===1)pa_cap(x+2,y-17,16);
}
function pa_stall(x,y,t,g,n,s){ // 47 market stall 2x1: posts, a striped awning in the region's colour, a counter of apples, cloth and jars
 const c=pa_AW[s.reg]||'#c03a3a',f=tl_wind(x,y);
 pa_sh(x+1,y+14,31,2);
 pa_2(x+2,y-8,[0,0,2,22,'#8a5a2b',26,0,2,22,'#6b4420']);R(x+2,y-8,1,22,'#a8743c');
 pa_2(x+1,y+3,[0,0,30,11,'#8a5a2b']);R(x+1,y+3,30,3,'#c9a066');R(x+1,y+3,30,1,'#e0c08a');R(x+1,y+6,30,1,'#6b4420');for(let i=0;i<5;i++)R(x+5+i*6,y+7,1,7,'#6b4420');
 pa_2(x+4,y,[0,0,9,3,'#a8743c']);R(x+4,y+1,9,1,'#8a5a2b');for(const [a,b,k] of [[5,-1,0],[7,-2,1],[9,-1,0],[11,-2,1]]){R(x+a,y+b,2,2,k?'#d9342b':'#c03a3a');R(x+a,y+b,1,1,'#e8705c')}R(x+8,y-3,1,1,'#58a14a');
 pa_2(x+15,y,[0,0,7,3,c,1,-2,5,2,'#f2e6d0']);R(x+15,y,7,1,'#ffffff44');R(x+16,y-2,5,1,'#ffffff');
 pa_2(x+24,y-2,[0,0,3,5,'#5b8fd0',3,1,3,4,'#c0703a']);R(x+24,y-2,1,4,'#9cc4ee');R(x+27,y+1,1,3,'#e08a4a');
 R(x-1,y-15,34,10,pa_O);for(let i=0;i<8;i++)R(x+i*4,y-14,4,7,i&1?'#f2e6d0':c);R(x,y-14,32,1,'#ffffff55');R(x,y-9,32,1,'#00000033');
 for(let i=0;i<8;i++){const d=(i&1)*f;R(x+i*4+d,y-7,4,2,pa_O);R(x+i*4+d,y-7,4,1,i&1?'#d8c9ae':c)}
 if(g===1)pa_cap(x,y-15,32);else if(g===3)pa_ash(x,y-14,32,6,tl_h(x,y));
}
function pa_beacon(x,y,t,g,n,s){ // 48 beacon tower 1x2: a slim stone tower with a door and a slit, two merlons, an iron brazier; s.lit: a roaring flame, cold ash otherwise
 const S=pa_st(g),lit=s.lit;
 pa_sh(x+2,y+30,14,2);
 pa_2(x+2,y-12,[0,0,12,42,S[0],-1,37,14,6,S[0]]);
 for(let j=0;j<8;j++){R(x+2,y-8+j*5,12,1,S[3]);R(x+5+(j&1)*4,y-7+j*5,1,4,S[3])}
 R(x+2,y-12,1,42,S[1]);R(x+11,y-12,3,42,S[3]);R(x+1,y+25,14,1,S[1]);R(x+13,y+26,2,5,S[3]);
 R(x+5,y+21,6,10,pa_O);R(x+6,y+22,4,9,'#6b4420');R(x+7,y+21,2,1,'#6b4420');R(x+6,y+22,1,9,'#8a5a2b');R(x+9,y+26,1,1,'#f5b942');
 R(x+6,y+1,4,8,pa_O);R(x+7,y+2,2,6,lit?'#ffb347':'#2a2226');if(lit)R(x+7,y+2,1,3,'#fff1c2');
 pa_2(x,y-21,[0,3,16,6,S[0],0,0,4,3,S[0],12,0,4,3,S[0]]);R(x,y-18,16,1,S[1]);R(x,y-21,3,1,S[1]);R(x+12,y-21,3,1,S[1]);R(x+13,y-17,3,5,S[3]);R(x,y-13,16,1,'#00000044');
 pa_2(x+4,y-24,[0,0,8,3,'#3a3238',1,3,6,1,'#3a3238']);R(x+4,y-24,8,1,'#5a4e54');R(x+5,y-22,1,1,'#8a7c84');
 if(lit){pa_fire(x+8,y-24,t,10,16,x*.1);pa_spk(x+8,y-32,t,5,18,6,(x>>4&7)*.13);R(x+3,y-26,10,2,'#ffd97a33')}
 else{R(x+5,y-25,6,1,'#8a8a88');R(x+5,y-26,3,1,'#2a2226');R(x+8,y-27,3,2,'#3a3238');R(x+9,y-27,1,1,'#55524a')}
 if(g===1){pa_cap(x,y-21,4);pa_cap(x+12,y-21,4);pa_cap(x+4,y-18,8)}
}
function pa_sign(x,y,t,g){ // 49 signpost: a post with two pointed arms, one each way
 const W=g===3?['#5e5258','#786a70','#3e3438']:['#a8743c','#c9a066','#8a5a2b'];
 pa_sh(x+3,y+14,10,2);
 pa_2(x+7,y,[0,0,2,15,'#6b4420',-5,2,11,4,W[0],6,3,1,2,W[0],-4,7,11,4,W[0],-5,8,1,2,W[0]]);
 R(x+7,y,1,15,'#8a5a2b');R(x+2,y+2,11,1,W[1]);R(x+3,y+7,11,1,W[1]);R(x+2,y+5,11,1,W[2]);R(x+3,y+10,11,1,W[2]);
 R(x+4,y+3,6,1,'#4a2f17');R(x+11,y+3,1,1,'#4a2f17');R(x+5,y+8,2,1,'#4a2f17');R(x+8,y+8,4,1,'#4a2f17');R(x+7,y+12,2,1,'#4a2f17');
 R(x+5,y+13,6,3,pa_O);R(x+6,y+13,4,2,'#8e8b7e');R(x+6,y+13,2,1,'#b5b2a3');
 if(g===1){R(x+7,y-1,2,1,'#f6f9fc');R(x+2,y+1,11,1,'#f6f9fc');R(x+3,y+6,11,1,'#f6f9fc')}
}
function pa_camp(x,y,t,g,n){ // 51 campfire: a ring of stones, crossed logs, a kettle on a spit over the flames
 R(x+1,y+12,15,3,pa_S);
 pa_2(x+1,y+2,[0,0,1,11,'#6b4420',13,0,1,11,'#6b4420',0,-1,14,1,'#8a5a2b']);
 R(x+8,y+1,1,2,'#3a3238');pa_2(x+6,y+3,[0,0,5,4,'#3a3238',1,-1,3,1,'#3a3238']);R(x+6,y+3,2,1,'#5a4e54');R(x+10,y+4,1,3,'#2a2226');
 if(Math.sin(t*1.7)>.2){const p=(t*1.5)%1;R(x+8+Math.round(p*2),y-Math.round(p*5),1,1,'#eef0f4aa')}
 R(x+3,y+9,10,3,pa_O);R(x+4,y+10,8,1,'#6b4420');R(x+2,y+11,12,3,pa_O);R(x+3,y+12,10,1,'#4a2f17');R(x+5,y+12,2,1,'#ff7a2a');
 pa_fire(x+8,y+11,t,7,6,x*.1);pa_spk(x+8,y+4,t,2,7,3,0);
 for(const [a,b] of [[0,10],[3,13],[8,13],[12,11],[13,8],[0,7]]){R(x+a,y+b,4,3,pa_O);R(x+a+1,y+b,2,2,'#8e8b7e');R(x+a+1,y+b,1,1,'#b5b2a3')}
}
function pa_cart(x,y,t,g){ // 52 cart 2x1: a plank bed on one big spoked wheel, a tarp lashed over the load, shafts resting on the ground
 const W=g===3?['#5e5258','#786a70','#3e3438']:['#8a5a2b','#a8743c','#6b4420'],C=g===1?'#e6edf5':'#c9b98a';
 pa_sh(x+3,y+14,29,2);
 pa_2(x,y+9,[1,0,8,2,W[2],0,2,2,4,W[2]]);
 pa_2(x+8,y-5,[2,0,15,3,C,0,2,20,6,C]);R(x+10,y-5,6,1,'#ffffff55');R(x+8,y-3,1,6,'#e0d4b0');R(x+24,y-2,4,5,'#a8987a');R(x+13,y-5,1,9,'#6b4420');R(x+20,y-4,1,8,'#6b4420');
 pa_2(x+23,y-3,[0,0,6,6,'#a8743c']);R(x+23,y-3,6,1,'#c9a066');R(x+25,y-2,1,5,'#6b4420');
 pa_2(x+6,y+2,[0,0,24,6,W[0]]);R(x+6,y+2,24,1,W[1]);R(x+6,y+5,24,1,W[2]);R(x+12,y+3,1,4,W[2]);R(x+22,y+3,1,4,W[2]);
 pa_ov(x+11,y+5,11,11,pa_O,1);pa_ov(x+11,y+5,11,11,'#8a5a2b');pa_ov(x+13,y+7,7,7,'#3a2a1e');
 R(x+16,y+7,1,7,'#8a5a2b');R(x+13,y+10,7,1,'#8a5a2b');
 R(x+15,y+9,3,3,'#4a2f17');R(x+15,y+9,1,1,'#a8743c');R(x+13,y+5,5,1,'#a8743c');R(x+11,y+8,1,4,'#a8743c');
 if(g===1)pa_cap(x+10,y-6,13);
}
function pa_hive(x,y,t,g,n){ // 53 beehive: a coiled straw skep on a little stand; bees about it by day
 pa_sh(x+2,y+14,13,2);
 pa_2(x+2,y+11,[0,0,12,2,'#8a5a2b',1,2,2,3,'#6b4420',9,2,2,3,'#6b4420']);R(x+2,y+11,12,1,'#a8743c');
 pa_2(x,y,[5,0,6,2,'#d4b455',4,2,8,2,'#b8963e',3,4,10,3,'#d4b455',3,7,10,4,'#b8963e']);
 R(x+5,y,3,1,'#f0d880');R(x+4,y+2,2,1,'#e0c060');R(x+3,y+4,3,1,'#f0d880');R(x+3,y+7,2,1,'#d4b455');
 R(x+4,y+3,8,1,'#8f6f2c');R(x+3,y+6,10,1,'#8f6f2c');R(x+11,y+4,2,7,'#8f6f2c');R(x+7,y+9,2,2,'#2a1a10');
 if(g===1)pa_cap(x+4,y,8);
 if(!n)for(let i=0;i<3;i++){const a=t*(2.2+i*.7)+i*2.1,bx=Math.round(x+8+Math.cos(a)*(5+i*1.5)),by=Math.round(y+5+Math.sin(a*1.3)*(3+i));R(bx,by,2,1,'#f5cf5a');R(bx+(Math.cos(a)>0?0:1),by,1,1,pa_O)}
}
function pa_fence(x,y,t,g){ // 54 fence piece: two rails that join the neighbours, two posts
 const W=g===3?['#4a4046','#5e5258','#2a2226']:g===2?['#b8a07a','#d0bc96','#8f7a56']:['#8a5a2b','#a8743c','#6b4420'];
 R(x,y+15,16,1,pa_S);
 for(const a of [5,10]){R(x,y+a,16,4,pa_O);R(x,y+a+1,16,2,W[0]);R(x,y+a+1,16,1,W[1])}
 pa_2(x+2,y+3,[0,0,3,12,W[0],9,0,3,12,W[0]]);R(x+2,y+3,1,12,W[1]);R(x+11,y+3,1,12,W[1]);R(x+4,y+4,1,11,W[2]);R(x+13,y+4,1,11,W[2]);
 if(g===1){R(x+2,y+2,3,2,'#f6f9fc');R(x+11,y+2,3,2,'#f6f9fc');R(x,y+5,16,1,'#f6f9fc');R(x,y+10,16,1,'#f6f9fc')}
}
function pa_crates(x,y,t,g){ // 55 crates and barrels: a hooped barrel, a crate with a sack on it
 pa_sh(x+1,y+14,15,2);
 pa_2(x+1,y+3,[1,0,7,12,'#8a5a2b',0,2,9,8,'#8a5a2b']);R(x+2,y+3,7,2,'#a8743c');R(x+3,y+3,4,1,'#c9a066');R(x+1,y+5,1,8,'#a8743c');R(x+7,y+5,2,9,'#6b4420');
 R(x+1,y+6,9,1,'#4a4046');R(x+1,y+11,9,1,'#4a4046');R(x+4,y+5,1,10,'#6b4420');
 pa_2(x+8,y+8,[0,0,7,7,'#a8743c']);R(x+8,y+8,7,1,'#c9a066');R(x+8,y+8,1,7,'#c9a066');R(x+14,y+9,1,6,'#6b4420');R(x+9,y+11,5,1,'#6b4420');R(x+11,y+9,1,5,'#8a5a2b');
 pa_2(x+9,y+3,[1,0,4,1,'#c9ad7c',0,1,6,4,'#b89a6a']);R(x+9,y+4,2,2,'#c9ad7c');R(x+14,y+5,1,3,'#8f744c');R(x+11,y+3,1,1,'#6b4420');
 if(g===1){R(x+2,y+2,7,2,'#f6f9fc');R(x+8,y+7,7,1,'#f6f9fc');R(x+10,y+2,4,1,'#f6f9fc')}
}
function pa_shrine(x,y,t,g,n,s){ // 56 wayside shrine 2x2: a stepped plinth, a niche with the Watch lantern, a candle and offerings; s.done: a blessed glow
 const S=pa_st(g),d=s.done,k=Math.sin(t*2)*.5+.5;
 pa_sh(x+3,y+30,28,2);
 if(d){for(let i=0;i<4;i++){const q=Math.sin(t*2.2+i*1.6)>0?1:0;R(x+[3,27,6,25][i],y+[2,4,-6,-8][i]+q,1,3,'#fff1c2');R(x+[2,26,5,24][i],y+[3,5,-5,-7][i]+q,3,1,'#fff1c2')}}
 pa_2(x+3,y+24,[0,0,26,7,S[0],3,-3,20,3,S[0]]);R(x+3,y+24,26,1,S[1]);R(x+6,y+21,20,1,S[1]);R(x+3,y+28,26,1,S[3]);R(x+26,y+25,3,6,S[3]);
 pa_2(x+8,y+2,[0,0,16,19,S[0]]);R(x+8,y+2,1,19,S[1]);R(x+22,y+2,2,19,S[3]);R(x+8,y+9,16,1,S[3]);R(x+8,y+15,16,1,S[3]);
 R(x+11,y+5,10,13,pa_O);R(x+12,y+6,8,12,d?'#8a7a6a':'#2c2530');R(x+12,y+6,8,1,'#1a1420');
 const E=d?'#ffd97a':'#c08a2e';R(x+15,y+7,2,1,E);R(x+14,y+8,4,1,E);R(x+14,y+9,1,4,E);R(x+17,y+9,1,4,E);R(x+14,y+13,4,1,E);R(x+15,y+10,2,2,d||k>.5?'#fff1c2':'#ffb347');
 for(const a of [9,21]){pa_2(x+a,y+18,[0,0,2,3,'#efe6cc']);R(x+a,y+18,1,3,'#fff8e8');const f=Math.sin(t*10+x+a)>0?1:0;R(x+a,y+15-f,2,2+f,'#ffd97a');R(x+a,y+17,1,1,'#ff7a2a')}R(x+14,y+15,4,1,'#c9b98a');
 const Rf=g===3?'#4a4046':'#9c3b2e';pa_2(x+5,y-4,[0,4,22,3,Rf,3,1,16,3,Rf,7,-2,8,3,Rf]);R(x+5,y,22,1,'#c96a52');R(x+8,y-3,16,1,'#c96a52');R(x+12,y-6,8,1,'#c96a52');R(x+5,y+2,22,1,'#00000044');
 if(g===1){pa_cap(x+5,y,22);pa_cap(x+12,y-6,8)}
 R(x+5,y+20,1,1,'#58a14a');R(x+4,y+19,3,1,'#e86a8a');R(x+25,y+20,2,1,'#f5b942');R(x+26,y+19,1,1,'#ffd97a');R(x+15,y+20,2,1,'#c03a3a');
 if(d)for(let i=0;i<5;i++){const p=(t*.4+i/5)%1;R(x+9+(i*7)%15,Math.round(y+20-p*30),1,1,p<.6?'#fff1c2':'#ffd97a')}
 pa_rv(x,y,t,s,[5,1,22,12,-5,8,3,24,26],[2,31,28]);
}
function pa_cairn(x,y,t,g,n,s){ // 57 cairn: five stones stacked, smaller to the top
 const c=pa_st(g),sn=g===1,h=tl_h(x>>4,y>>4);
 R(x+2,y+13,14,3,pa_S);
 tl_lump(x+1,y+10,7,5,c,0,sn,h);tl_lump(x+8,y+10,7,5,c,0,sn,h>>3);tl_lump(x+3,y+5,9,5,c,0,sn,h>>5);tl_lump(x+5,y+1,6,4,c,0,sn,h>>7);tl_lump(x+6,y-3,4,4,c,0,sn,h>>9);
 if(!g){R(x+1,y+14,2,1,'#3e7430');R(x+13,y+14,2,1,'#3e7430');R(x+4,y+9,2,1,'#5f9c47')}
 pa_rv(x,y,t,s,[6,-3,4,3,5,9,1,10,14],[0,15,16]);
}
function pa_ring(x,y,t,g,n,s){ // 58 standing stones 3x3: a ring with a trilithon at the back, low stones in front, a flat altar in the walkable middle
 const c=pa_st(g),sn=g===1,h=tl_h(x>>4,y>>4);
  const st=(a,b,w,e,k)=>{R(x+a+1,y+b+e-1,w+3,3,pa_S);tl_lump(x+a,y+b,w,e,c,0,sn,h>>>k);if(!g&&w>5)R(x+a+1,y+b+1,2,1,'#5f9c47')};
 st(4,-2,7,16,1);st(37,-2,7,16,3);st(15,-6,6,18,5);st(27,-6,6,18,7);tl_lump(x+13,y-11,22,5,c,0,sn,h>>>9);R(x+14,y-6,20,1,'#00000044');
 st(0,12,6,15,11);st(42,12,6,15,13);
 tl_lump(x+17,y+22,14,5,c,0,0,h>>>15);
 if(n){const q=Math.sin(t*1.6)>0?'#9cc4ee':'#5b8fd0';R(x+20,y+24,2,1,q);R(x+24,y+24,1,1,q);R(x+27,y+24,1,1,q)}
 st(9,33,7,8,17);st(21,37,6,6,19);st(33,33,7,8,21);
 pa_rv(x,y,t,s,[13,-11,22,4,-2,7,37,-2,7,0,12,6,42,12,6,9,33,7],[6,44,36]);
}
function pa_wreck(x,y,t,g){ // 59 shipwreck 4x2: a hull on its side in the sand, ribs bare at the broken stern, a snapped mast with a torn sail
 const P=['#5a4030','#7a5a40','#3e2a1e','#9a7656'],f=tl_wind(x,y);
 R(x+4,y+28,58,4,pa_S);R(x+8,y+26,50,2,pa_S);
 const top=c=>2+Math.round(c*.22),bot=c=>28-Math.max(0,Math.round((10-c)*1.4));
 for(let c=0;c<46;c+=2)R(x+4+c-1,y+top(c)-1,4,bot(c)-top(c)+2,pa_O);
 for(let c=0;c<46;c+=2){const a=top(c),b=bot(c),hh=b-a;R(x+4+c,y+a,2,hh,P[0]);R(x+4+c,y+a,2,2,P[3]);R(x+4+c,y+a+2,2,Math.round(hh*.35),P[1]);
  for(let k=1;k<4;k++)R(x+4+c,y+a+Math.round(hh*k/4),2,1,P[2]);R(x+4+c,y+b-2,2,2,P[2])}
 R(x+31,y+15,6,7,pa_O);R(x+32,y+16,4,5,'#1a1008');R(x+31,y+17,1,2,P[3]);
 for(let i=0;i<3;i++){const a=x+51+i*5,b=y+27,e=15-i*3;pa_2(a,b,[0,-6,2,6,P[1],1,2-e,2,e-8,P[1],-1,-e,3,2,P[1]]);R(a,b-6,1,6,P[3]);R(a+1,b+2-e,1,e-8,P[3]);R(a-1,b-e,3,1,P[3])}
 R(x+50,y+27,14,2,P[2]);
 const sw=f+(Math.sin(t*1.3)>.6?1:0);pa_2(x+4,y-22,[0,0,22,2,P[0]]);R(x+4,y-22,22,1,P[3]);
 for(let o=1;o>=0;o--)for(let c=0;c<18;c+=2){const L=10+(c*5%7)-(c>12?4:0)-(c<2?3:0),X=x+6+c+(c>8?sw:0);if(o)R(X-1,y-21,4,L+2,pa_O);else R(X,y-20,2,L,c<4?'#ece6d6':c>12?'#b8ae98':'#d8d0bc')}
 R(x+17+sw,y-16,3,3,'#c9b98a');R(x+17+sw,y-16,3,1,'#a8987a');
 for(let o=1;o>=0;o--)for(let i=0;i<19;i++){const a=x+30-i,b=y+9-2*i;if(o)R(a-1,b-1,5,4,pa_O);else{R(a,b,3,2,P[1]);R(a,b,1,2,P[3])}}
 R(x+6,y+26,3,2,'#3f6a3a');R(x+22,y+27,4,1,'#3f6a3a');R(x+40,y+26,3,2,'#4b7a44');R(x+12,y+22,1,1,'#e8dcc0');R(x+26,y+24,1,1,'#e8dcc0');R(x+16,y+25,1,1,'#e8dcc0');
 if(g===1){pa_cap(x+4,y+2,22);pa_cap(x+8,y-23,20)}
}
function pa_ftower(x,y,t,g){ // 60 fallen tower 3x3: the round stump with a dark doorway and ivy, its upper drums toppled to the right, rubble
 const S=pa_st(g),T=[-10,-15,-12,-16,-6,-9,-2];
 pa_sh(x+4,y+44,42,3);
 for(let i=0;i<7;i++)R(x+4+i*3-1,y+T[i]-1,5,46-T[i]+2,pa_O);
 for(let i=0;i<7;i++){const a=x+4+i*3,b=y+T[i];R(a,b,3,46-T[i],i<2?S[1]:i<5?S[0]:S[3]);R(a,b,3,1,S[2])}
 for(let j=0;j<10;j++){const yy=y-4+j*5;R(x+4,yy,21,1,S[5]);R(x+7+(j&1)*7,yy+1,1,4,S[4]);if(j&1)R(x+20,yy+1,1,4,S[5])}
 R(x+10,y+30,9,16,pa_O);R(x+11,y+32,7,14,'#1a1420');R(x+12,y+31,5,1,'#1a1420');R(x+13,y+8,3,7,pa_O);R(x+14,y+9,1,5,'#1a1420');
 if(!g)for(const [a,b,w,e] of [[3,6,4,10],[4,18,3,8],[6,2,3,5],[3,30,3,6],[20,-1,3,6]]){R(x+a,y+b,w,e,'#3e7430');R(x+a,y+b,1,e-1,'#5f9c47');R(x+a+w-1,y+b+2,1,e-3,'#2f6b2a')}
 for(const [a,b,w] of [[24,30,16],[30,38,15]]){pa_2(x+a,y+b,[0,0,w,9,S[0]]);R(x+a,y+b,w,2,S[1]);R(x+a,y+b+7,w,2,S[3]);R(x+a+5,y+b,1,9,S[5]);R(x+a+10,y+b,1,9,S[5]);pa_ov(x+a+w-2,y+b-1,6,11,pa_O,1);pa_ov(x+a+w-2,y+b-1,6,11,S[4]);R(x+a+w,y+b+2,2,5,S[3])}
 for(const [a,b] of [[40,26],[20,44],[44,42],[2,44],[36,48]]){R(x+a-1,y+b-1,5,4,pa_O);R(x+a,y+b,3,2,S[0]);R(x+a,y+b,2,1,S[1])}
 if(g===1){for(let i=0;i<7;i++)R(x+4+i*3,y+T[i],3,2,'#f6f9fc');pa_cap(x+24,y+30,16);pa_cap(x+30,y+38,15)}
}
function pa_ribs(x,y,t,g){ // 61 giant ribcage 4x2: a great beast's spine and ribs arching out of the ground, its horned skull half buried
 const B=g===3?['#c8bfae','#e0d8c8','#9a9080','#6e6658']:['#e8dcc0','#fff8e8','#c9b98a','#a8987a'];
 R(x+8,y+28,54,4,pa_S);
 pa_2(x+12,y+23,[0,0,50,3,B[0]]);R(x+12,y+23,50,1,B[1]);for(let i=0;i<12;i++)R(x+15+i*4,y+23,1,3,B[2]);
 const A=[[16,13,30],[27,12,28],[37,11,24],[46,10,19],[54,9,14]];
 for(let i=A.length-1;i>=0;i--){const [a,w,e]=A[i],X=x+a,Y=y+25-e;
  pa_2(X,Y,[0,3,3,e-3,B[0],1,1,w-2,3,B[0],w-3,3,3,e-5,B[2],3,0,w-6,1,B[0]]);
  R(X,Y+3,1,e-3,B[1]);R(X+2,Y+1,w-4,1,B[1]);R(X+3,Y,w-6,1,B[1]);R(X+2,Y+4,1,e-5,B[2]);R(X+1,Y+3,w-2,1,B[2]);R(X+w-1,Y+4,1,e-6,B[3])}
 pa_mnd(x+10,y+26,52,6,g,tl_h(x,y));
 pa_2(x,y+10,[4,0,12,4,B[0],1,3,17,9,B[0],14,9,8,4,B[0]]);R(x+5,y+10,10,1,B[1]);R(x+2,y+13,6,2,B[1]);R(x+4,y+15,4,3,pa_O);R(x+5,y+16,2,1,'#c8421c');R(x+15,y+12,3,8,B[2]);
 for(let i=0;i<4;i++)R(x+15+i*2,y+21,1,2,B[1]);R(x+14,y+20,8,1,B[3]);
 pa_2(x+6,y+2,[0,6,3,3,B[2],2,3,3,3,B[2],4,0,3,3,B[2]]);R(x+7,y+2,2,1,B[1]); // a horn sweeping back
 pa_mnd(x,y+26,26,6,g,tl_h(x,y)>>>3);
 if(g===1){pa_cap(x+5,y+9,10);for(const [a,w,e] of A)R(x+a+2,y+25-e,w-4,1,'#f6f9fc')}
}
function pa_iceknight(x,y,t,g){ // 62 knight frozen in ice 1x2: one of the old watch, mid-stride, inside a block of blue ice
 pa_sh(x+1,y+30,17,2);
 R(x-1,y-9,18,39,pa_O);R(x+1,y-10,14,1,pa_O);R(x,y-8,16,37,'#4f7fbf');
 knight(x+8,y+20,'down',0,'#3a5a8a',0,0,0,'#2d5f9a',0,0,1);
 R(x,y-8,16,37,'#9cc4ee70');R(x,y-8,16,2,'#eef1f8');R(x+2,y-10,12,2,'#cfe6f7');R(x,y-6,2,33,'#d6e9fbaa');R(x+13,y-6,3,35,'#3b74b455');
 const k=(t*.35+(x>>4&7)*.11)%1,gy=Math.round(y+28-k*36);if(gy>y-7)R(x+1,gy,14,1,'#ffffff66'),R(x+3,gy-1,6,1,'#ffffff44');
 R(x+4,y+3,1,6,'#eef1f8aa');R(x+5,y+9,1,4,'#eef1f8aa');R(x+11,y-4,1,4,'#eef1f8aa');R(x+10,y,1,3,'#eef1f8aa');
 R(x-2,y+25,20,5,'#f6f9fc');R(x-1,y+24,7,1,'#f6f9fc');R(x+11,y+24,6,1,'#f6f9fc');R(x+2,y+29,15,1,'#c9d6e6');R(x-2,y+25,1,4,pa_O);R(x+17,y+25,1,4,pa_O);
}
function pa_witch(x,y,t,g,n){ // 63 crooked witch hut 2x2: leaning plank walls, a bent witch-hat roof, a round window glowing green, a bubbling cauldron
 const P=['#4a3a30','#5e4a3c','#33261f'],Rf=['#4e4a5e','#646078','#36324a'],gl=n?'#b8ff7a':'#7ab84a';
 pa_sh(x+2,y+30,30,2);
 for(let j=0;j<20;j+=2){const d=(20-j)/7|0;R(x+3+d-1,y+10+j-1,25,4,pa_O)}
 for(let j=0;j<20;j+=2){const d=(20-j)/7|0;R(x+3+d,y+10+j,23,2,P[0]);R(x+3+d,y+10+j,1,2,P[1]);for(let i=5;i<23;i+=5)R(x+3+d+i,y+10+j,1,2,P[2])}
 R(x+3,y+10,26,2,'#00000044');
 pa_ov(x+6,y+14,7,7,pa_O,1);pa_ov(x+6,y+14,7,7,gl);R(x+9,y+14,1,7,'#33261f');R(x+6,y+17,7,1,'#33261f');R(x+7,y+15,1,1,'#eaffd0');if(n)lights.push([x+9,y+17]);
 R(x+15,y+18,8,12,pa_O);R(x+16,y+19,6,11,'#3a2a4a');R(x+16,y+19,1,11,'#4e3a62');R(x+18,y+21,2,2,'#c8b04a');R(x+19,y+21,1,1,'#3a2a4a');R(x+20,y+25,1,1,'#f5b942');
 const L=[[0,4,32,7],[3,-2,25,7],[7,-8,18,7],[11,-13,12,6],[15,-17,7,5],[18,-20,6,4],[22,-21,4,2]];
 for(const [a,b,w,e] of L)R(x+a-1,y+b-1,w+2,e+1,pa_O);
 for(const [a,b,w,e] of L){R(x+a,y+b,w,e,Rf[0]);R(x+a,y+b,w,1,Rf[1]);R(x+a+w-3,y+b+1,3,e-1,Rf[2])}
 R(x+5,y+6,5,3,'#6e5a3a');R(x+5,y+6,5,1,'#8a7450');R(x+20,y-6,4,3,'#5e3a5e');R(x+2,y+10,28,1,Rf[2]);
 pa_2(x+22,y-4,[0,0,4,5,'#5a4e54',1,-3,4,4,'#5a4e54']);R(x+22,y-4,1,5,'#7a6e74');pa_smk(x+24,y-8,t,2);
 R(x+1,y+11,1,4,'#d8c79a');R(x,y+15,3,3,'#e8dcc0');R(x,y+16,1,1,pa_O);R(x+2,y+16,1,1,pa_O);
 pa_2(x+25,y+24,[0,0,7,6,'#2a2226',-1,0,9,1,'#3a3238']);R(x+26,y+24,5,1,gl);const bb=(t*1.4)%1;R(x+27+(bb>.5?2:0),Math.round(y+23-bb*3),1,1,gl);
 if(g===1)for(const [a,b,w] of L)pa_cap(x+a,y+b,w);
}
function pa_totem(x,y,t,g){ // 64 goblin totem 1x2: a pole of two carved goblin faces under a horned skull, feathers in the wind, bones at its foot
 const f=tl_wind(x,y)+(Math.sin(t*2.1+x)>.7?1:0);
 pa_sh(x+3,y+30,13,2);
 pa_2(x+6,y-16,[0,0,4,46,'#6b4420']);R(x+6,y-16,1,46,'#8a5a2b');
 pa_2(x+2,y+4,[0,0,12,10,'#7a8a4a']);R(x+2,y+4,12,1,'#93a35c');R(x+2,y+4,1,10,'#93a35c');R(x+12,y+5,2,9,'#5e6c36');
 R(x+4,y+6,3,2,pa_O);R(x+9,y+6,3,2,pa_O);R(x+5,y+6,1,1,'#ffd97a');R(x+10,y+6,1,1,'#ffd97a');R(x+4,y+10,8,3,pa_O);R(x+5,y+11,1,1,'#e8dcc0');R(x+7,y+11,1,1,'#e8dcc0');R(x+9,y+11,1,1,'#e8dcc0');R(x,y+6,2,3,'#7a8a4a');R(x+14,y+6,2,3,'#7a8a4a');
 pa_2(x+3,y-9,[0,0,10,9,'#9c3b2e']);R(x+3,y-9,10,1,'#c0563f');R(x+3,y-9,1,9,'#c0563f');R(x+11,y-8,2,8,'#7a2c22');
 R(x+5,y-7,2,2,pa_O);R(x+9,y-7,2,2,pa_O);R(x+5,y-3,6,2,pa_O);R(x+6,y-3,4,1,'#f5b942');
 pa_2(x+4,y-21,[0,0,8,6,'#e8dcc0',1,6,6,2,'#d8c79a',-3,-2,2,4,'#d8c79a',-2,-5,2,3,'#d8c79a',9,-2,2,4,'#d8c79a',10,-5,2,3,'#d8c79a']);
 R(x+4,y-21,8,1,'#fff8e8');R(x+5,y-19,2,2,pa_O);R(x+9,y-19,2,2,pa_O);R(x+6,y-15,1,1,pa_O);R(x+8,y-15,1,1,pa_O);
 for(const [a,b,c] of [[1,-12,'#c03a3a'],[13,-11,'#3b74b4'],[0,1,'#f5b942']]){R(x+a+f,y+b,2,5,pa_O);R(x+a+f,y+b+1,1,3,c);R(x+a,y+b-1,1,2,'#d8c79a')}
 R(x+3,y+27,4,3,pa_O);R(x+4,y+28,2,1,'#8e8b7e');R(x+10,y+27,4,3,pa_O);R(x+11,y+28,2,1,'#8e8b7e');R(x+6,y+28,5,2,pa_O);R(x+7,y+28,3,1,'#e8dcc0');
 if(g===1){R(x+4,y-22,8,1,'#f6f9fc');R(x+2,y+3,12,1,'#f6f9fc');R(x+3,y-10,10,1,'#f6f9fc')}
}
function pa_oldcamp(x,y,t,g,n,s){ // 65 abandoned camp 2x1 (walk): a rolled bedroll, a cold fire ring of black logs and grey ash, a tipped pot
 R(x+2,y+12,28,3,pa_S);
 pa_2(x+1,y+6,[0,0,13,6,'#8c2b3a']);R(x+1,y+6,13,1,'#b0444f');R(x+11,y+6,3,6,'#5e1c27');R(x+4,y+6,1,6,'#d8c79a');R(x+9,y+6,1,6,'#d8c79a');pa_ov(x+11,y+6,5,6,pa_O,1);pa_ov(x+11,y+6,5,6,'#a8394a');R(x+12,y+8,2,2,'#5e1c27');
 R(x+20,y+7,8,5,'#8a8a88');R(x+21,y+8,6,3,'#a8a8a4');R(x+21,y+8,4,1,'#2a2226');R(x+23,y+10,4,1,'#3a3238');
 for(const [a,b] of [[18,6],[21,4],[26,4],[29,7],[27,11],[19,11]]){R(x+a-1,y+b-1,4,3,pa_O);R(x+a,y+b,2,1,'#8e8b7e')}
 pa_2(x+27,y+1,[0,0,4,3,'#3a3238']);R(x+27,y+1,1,3,'#2a2226');R(x+28,y+1,2,1,'#5a4e54');
 if(g===1){R(x+1,y+5,10,1,'#f6f9fc');R(x+20,y+7,6,1,'#f6f9fc')}
 if(g===3)for(let i=0;i<3;i++)R(x+21+i*2,y+9,1,1,Math.sin(t*4+i*2)>0?'#ff7a2a':'#7a1f10'); // the ashes still smoulder
 pa_rv(x,y,t,s,[1,6,13,20,7,8],[0,13,32]);
}
function pa_box(x,y,t,g,n,s){ // 66 strongbox: iron-banded, a gold lock that glints now and then; s.open: lid thrown back, empty
 R(x+2,y+14,13,2,pa_S);
 if(s.open){pa_2(x+2,y,[0,0,12,7,'#5a3a1c']);R(x+3,y+1,10,5,'#3e2614');R(x+2,y,12,1,'#8a5a2b');R(x+4,y,1,7,'#3a3238');R(x+11,y,1,7,'#3a3238');
  pa_2(x+2,y+8,[0,0,12,6,'#6b4420']);R(x+2,y+8,12,1,'#a8743c');R(x+3,y+9,10,2,'#140c06');R(x+3,y+11,10,1,'#4a2f17')}
 else{pa_2(x+2,y+4,[1,-1,10,1,'#8a5a2b',0,0,12,10,'#6b4420']);R(x+3,y+3,10,1,'#a8743c');R(x+2,y+4,12,3,'#8a5a2b');R(x+2,y+4,12,1,'#a8743c');R(x+2,y+7,12,1,pa_O);
  R(x+7,y+6,3,4,pa_O);R(x+7,y+7,2,2,'#f5b942');R(x+7,y+7,1,1,'#ffd97a');R(x+8,y+8,1,1,pa_O);
  const k=(t*.6+(x>>4&3)*.2)%2;if(k<.25){R(x+7,y+5,1,3,'#fff6d8');R(x+6,y+6,3,1,'#fff6d8')}}
 R(x+4,y+8,1,6,'#3a3238');R(x+11,y+8,1,6,'#3a3238');R(x+2,y+12,12,1,'#4a2f17');R(x+4,y+13,1,1,'#8a7c84');R(x+11,y+13,1,1,'#8a7c84');R(x+13,y+8,1,6,'#4a2f17');
 if(g===1&&!s.open)R(x+3,y+2,10,2,'#f6f9fc');
}
function pa_tablet(x,y,t,g,n){ // 67 lore tablet: a wide leaning slab of carved lines under the Watch lantern, moss at its foot
 const S=pa_st(g);
 pa_sh(x+2,y+14,14,2);
 pa_2(x+1,y+12,[0,0,14,3,S[3]]);R(x+1,y+12,14,1,S[0]);
 pa_2(x+2,y,[2,0,9,1,S[0],1,1,11,2,S[0],0,3,13,9,S[0]]);R(x+2,y+3,1,9,S[1]);R(x+3,y+1,9,1,S[2]);R(x+4,y,6,1,S[1]);R(x+13,y+4,2,8,S[3]);R(x+2,y+11,13,1,S[3]);
 R(x+7,y+2,3,1,S[5]);R(x+7,y+3,1,2,S[5]);R(x+9,y+3,1,2,S[5]);R(x+8,y+3,1,2,n?'#ffd97a':'#c08a2e');
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){const w=1+((i+j*3)*5&1)+(i===3?0:1);R(x+4+i*2+(i>1?1:0),y+6+j*2,w,1,S[5])}
 R(x+10,y+6,1,3,S[3]);R(x+11,y+8,1,2,S[3]);
 if(!g){R(x+1,y+13,3,2,'#3e7430');R(x+13,y+13,2,1,'#4b7a44');R(x+2,y+12,1,1,'#5f9c47')}else if(g===1)R(x+4,y-1,7,1,'#f6f9fc'),R(x+2,y+2,12,1,'#f6f9fc');
}
function pa_shrooms(x,y,t,g,n){ // 68 mushroom ring 2x2 (walk): red caps with white dots in a circle; at night they glow sea-green and spores drift up
 const h=tl_h(x>>4,y>>4),M=[];
 for(let i=0;i<24;i++){const a=i*.2618;R(Math.round(x+15+Math.cos(a)*13),Math.round(y+16+Math.sin(a)*10),2,1,'#0000001e')}
 for(let i=0;i<8;i++){const a=i*.785+(h&7)*.1+(h>>>(i+3)&1)*.2;M.push([Math.round(x+15+Math.cos(a)*13),Math.round(y+15+Math.sin(a)*10),2+(h>>>i&1)])}
 M.sort((a,b)=>a[1]-b[1]);
 for(const [a,b,z] of M){R(a-z,b+2,z*2+2,1,pa_S);R(a-1,b-1,3,4,pa_O);R(a,b,1,3,'#efe6cc');R(a-z-1,b-z,z*2+3,z+1,pa_O);R(a-z,b-z,z*2+1,z,n?'#5ad8a8':'#c03a3a');R(a-z+1,b-z-1,z*2-1,1,pa_O);R(a-z+1,b-z,z*2-1,1,n?'#b8ffe0':'#e0604e');R(a-z+1,b-z+1,1,1,'#f7efdc');if(z>2)R(a+1,b-z,1,1,'#f7efdc')}
 if(n)for(let i=0;i<5;i++){const p=(t*.3+i/5)%1;R(Math.round(x+6+(i*9)%20+Math.sin(t+i)*2),Math.round(y+22-p*24),1,1,p<.5?'#c8ffe8':'#7ef0c0')}
}
function pa_bones(x,y,t,g){ // 69 fallen adventurer (walk): a skull and ribs, scattered bones, a dented helm and a rusted sword stuck in the ground
 R(x+1,y+13,14,2,pa_S);
 pa_2(x+10,y-2,[0,0,1,13,'#a8643a',-2,9,5,1,'#8a4a2a',0,10,1,2,'#6b4420']);R(x+10,y-2,1,4,'#c9a080');R(x+10,y+4,1,2,'#8a4a2a');
 pa_2(x+2,y+9,[0,0,9,3,'#e8dcc0']);for(let i=0;i<4;i++)R(x+3+i*2,y+9,1,3,'#c9b98a');R(x+2,y+9,9,1,'#fff8e8');
 pa_2(x+1,y+4,[0,0,6,5,'#efe6cc']);R(x+1,y+4,6,1,'#fff8e8');R(x+2,y+6,1,1,pa_O);R(x+4,y+6,1,1,pa_O);R(x+2,y+8,4,1,'#c9b98a');
 pa_2(x+11,y+11,[0,0,5,3,'#7f8598']);R(x+11,y+11,5,1,'#9aa1b4');R(x+13,y+12,1,1,'#5a6075');R(x+12,y+13,3,1,'#a8643a');
 pa_2(x+4,y+13,[0,0,6,1,'#d8c79a']);R(x+4,y+13,1,1,'#fff8e8');
 if(g===1)R(x+1,y+3,6,1,'#f6f9fc');
}

// ---------- landmarks ----------
function pa_oak(x,y,t,g,n){ // 70 THE ELDER OAK 6x6: a vast old oak, roots like walls, a hollow in the trunk (an owl looks out at night), hanging moss, fireflies
 const P=tl_LV[3],f=tl_wind(x,y),B=['#6b4420','#8a5a2b','#4a2f17','#3a2414','#a8743c'];
 R(x+6,y+86,88,8,pa_S);R(x+14,y+84,76,12,pa_S);
 const RT=[[14,80,10,6],[8,84,10,5],[2,88,10,4],[64,79,10,6],[72,83,10,5],[80,87,12,4],[32,85,9,7],[56,85,9,7],[22,86,8,5]];
 pa_2(x,y,[30,26,8,8,B[0],24,20,8,8,B[0],18,14,8,8,B[0],58,24,8,8,B[0],64,18,8,8,B[0],70,12,8,8,B[0]]);R(x+18,y+14,8,1,B[1]);R(x+24,y+20,8,1,B[1]);R(x+64,y+18,8,1,B[1]);R(x+70,y+12,8,1,B[1]);
 pa_2(x,y,[].concat(...RT.map(r=>[...r,B[0]]),[30,28,36,50,B[0],26,62,44,18,B[0],21,72,54,14,B[0]]));
 for(const [a,b,w,e] of RT){R(x+a,y+b,w,1,B[1]);R(x+a,y+b+e-1,w,1,B[2])}
 R(x+30,y+28,7,50,B[1]);R(x+26,y+62,5,18,B[1]);R(x+21,y+72,6,14,B[1]);R(x+59,y+28,7,50,B[2]);R(x+65,y+62,5,18,B[2]);R(x+69,y+72,6,14,B[2]);R(x+30,y+28,36,4,'#00000040');
 for(const [a,b,e] of [[33,34,40],[39,40,20],[56,36,38],[62,46,30],[46,30,18],[30,60,24],[50,60,10]])R(x+a,y+b,1,e,B[3]);
 for(const [a,b,e] of [[31,38,20],[37,64,14],[58,50,16]])R(x+a,y+b,1,e,B[4]);
 R(x+41,y+58,15,22,pa_O);R(x+43,y+56,11,2,pa_O);R(x+42,y+59,13,21,'#1a1008');R(x+44,y+57,9,2,'#1a1008');R(x+41,y+58,1,22,B[4]);R(x+43,y+56,2,1,B[4]);
 if(n){const bl=(t*.5)%3<.12;if(!bl){R(x+45,y+64,2,2,'#ffd97a');R(x+50,y+64,2,2,'#ffd97a');R(x+45,y+64,1,1,'#fff1c2');R(x+50,y+64,1,1,'#fff1c2')}R(x+47,y+67,2,1,'#c08a2e')}
  const LB=[[24,-58,28,22],[46,-61,28,24],[8,-44,30,26],[32,-46,34,28],[60,-42,30,26],[0,-24,30,28],[22,-28,32,30],[46,-26,32,30],[68,-20,28,28],[4,0,30,24],[30,2,34,26],[62,2,30,24]];
 const o=i=>i<2?f:0;
 for(let i=0;i<LB.length;i++){const [a,b,w,e]=LB[i];pa_ov(x+a+o(i),y+b,w,e,pa_O,1)}
 for(let i=0;i<LB.length;i++){const [a,b,w,e]=LB[i],X=x+a+o(i),Y=y+b;
  pa_ov(X,Y,w,e,P[0]);pa_ov(X+w-(w*.45|0)-1,Y+(e*.4|0),w*.45|0,e*.55|0,P[1]);pa_ov(X+2,Y+1,w*.6|0,e*.5|0,P[3]);
  R(X+(w>>3)+1,Y+e-3,w-(w>>2)-2,2,P[2]);R(X+(w*.22|0),Y+(e*.12|0)+1,3,1,P[4]);R(X+(w*.45|0),Y+(e*.25|0)+1,2,1,P[4]);
  tl_cl(X+(w*.55|0),Y+(e*.5|0),w*.3|0,P[0],P[2]);tl_cl(X+(w*.15|0),Y+(e*.55|0),w*.3|0,P[3],P[1])}
 if(g===1)for(let i=0;i<6;i++){const [a,b,w]=LB[i];R(x+a+(w>>2)+o(i),y+b,w>>1,2,'#f6f9fc');R(x+a+(w>>3)+o(i),y+b+2,w-(w>>2),1,'#e6edf5')}
 for(const [a,b,e] of [[10,26,8],[16,28,12],[40,26,7],[72,26,10],[86,10,9],[4,8,6],[58,26,5]]){R(x+a,y+b,1,e,'#7a8a4a');R(x+a,y+b+e,1,2,'#5e6c36')}
 for(const [a,b] of [[20,-30],[60,-20],[38,12],[80,-30]])R(x+a,y+b,2,2,'#c9954a');
 if(n)for(let i=0;i<8;i++){const p=t*.6+i*1.7;if(Math.sin(p*2.3)>-.2)R(Math.round(x+8+(i*37)%80+Math.sin(p)*5),Math.round(y+30+(i*23)%46+Math.cos(p*1.3)*4),1,1,'#e6ff9a')}
}
function pa_colossus(x,y,t,g,n){ // 71 THE BROKEN COLOSSUS 5x5: a giant stone knight toppled off its plinth: the boots still stand on it, the great helm lies on its side, a pauldroned shoulder, a huge gauntlet open on the grass, the sword driven into the earth
 const S=g?pa_st(g):['#a89a86','#bdae98','#d6c9b0','#7e7262','#8f8270','#5a5044'],sn=g===1,M=g===2?'#a08a4a':g===3?'#5a5048':'#6f9a48',M2=g===2?'#8a7440':g===3?'#463e38':'#4f7a34',k=tl_h(x,y);
 R(x+2,y+72,78,6,pa_S);R(x+30,y+64,44,4,pa_S);
 // plinth with the two boots, broken off at the ankles
 pa_2(x+4,y+20,[2,0,30,6,S[0],0,6,34,10,S[0]]);R(x+6,y+20,30,1,S[2]);R(x+4,y+26,34,1,S[1]);R(x+4,y+29,34,1,S[3]);R(x+35,y+27,3,9,S[3]);for(let i=x+9;i<x+36;i+=9)R(i,y+30,1,5,S[3]);
 for(const b of [8,23]){const X=x+b;pa_2(X,y+6,[1,0,8,10,S[0],0,10,12,5,S[0]]);R(X+1,y+6,8,1,S[2]);R(X+1,y+7,2,13,S[1]);R(X+7,y+7,2,9,S[3]);R(X,y+16,12,1,S[2]);R(X+10,y+17,2,3,S[3]);
  R(X+2,y+5,2,1,S[0]);R(X+5,y+5,2,1,S[0]);R(X+4,y+6,1,2,S[5]);R(X+1,y+11,8,1,S[4]);R(X,y+16,1,4,S[1])}
 // the sword, driven into the ground behind the fallen arm
 pa_2(x+62,y-12,[0,0,5,52,S[0],-8,-4,21,4,S[0],1,-14,3,10,S[3],-1,-19,7,5,S[0]]);
 R(x+62,y-12,2,52,S[2]);R(x+64,y-12,1,52,S[1]);R(x+66,y-12,1,52,S[3]);R(x+54,y-16,21,1,S[2]);R(x+54,y-13,21,1,S[3]);R(x+63,y-26,1,10,S[4]);R(x+62,y-19,7,1,S[2]);R(x+67,y-18,1,4,S[3]);R(x+64,y-1,1,5,S[5]);
 R(x+59,y+38,12,3,'#5a3a1c');R(x+58,y+39,14,1,M2);
 // shoulder: a rounded pauldron of three lames
 pa_2(x+30,y+36,[4,0,16,4,S[0],1,3,22,8,S[0],0,10,24,12,S[0]]);
 for(let i=0;i<3;i++){const yy=y+38+i*7;R(x+31+i,yy,22-i,1,S[2]);R(x+31+i,yy+1,22-i,2,S[1]);R(x+31,yy+5,24,1,S[5])}R(x+52,y+40,2,18,S[3]);R(x+48,y+39,3,3,S[3]);R(x+49,y+40,1,1,S[2]);
 // forearm and the great gauntlet lying open, fingers on the grass
 pa_2(x+48,y+54,[0,0,14,10,S[0],10,2,12,14,S[0],22,3,8,3,S[0],22,7,9,3,S[0],22,11,8,3,S[0],21,15,6,3,S[0],12,16,6,5,S[0]]);
 R(x+48,y+54,14,1,S[2]);R(x+48,y+58,14,1,S[4]);R(x+61,y+55,1,9,S[5]);R(x+58,y+56,12,1,S[2]);R(x+58,y+57,1,12,S[1]);R(x+68,y+57,2,12,S[3]);
 for(const [a,b2] of [[70,57],[70,61],[70,65],[69,69]]){R(x+a,y+b2,1,3,S[5]);R(x+a+1,y+b2,6,1,S[2]);R(x+a+4,y+b2,1,3,S[4])}R(x+60,y+70,6,1,S[2]);R(x+64,y+70,1,5,S[4]);
 // the great helm on its side: crown to the left, the eye slit and breathing holes upright, its crest a fin along the ground
 const hx=x+4,hy=y+40;pa_2(hx,hy,[4,0,22,28,S[0],1,3,28,22,S[0],-3,8,4,12,S[3]]);
 R(hx+4,hy,22,1,S[2]);R(hx+1,hy+3,3,1,S[2]);R(hx+1,hy+4,3,18,S[1]);R(hx+5,hy+1,4,26,S[1]);R(hx+26,hy+4,3,18,S[3]);R(hx+4,hy+27,22,1,S[5]);R(hx+5,hy+25,21,1,S[4]);
 R(hx+2,hy+13,26,2,S[2]);R(hx+2,hy+15,26,1,S[4]); // the brow ridge, lying sideways
 const e=n?(Math.sin(t*1.1)>0?'#7ab8ff':'#4f7fbf'):'#1a1420';R(hx+15,hy+4,4,20,pa_O);R(hx+16,hy+5,2,18,e);R(hx+16,hy+13,2,2,pa_O);
 for(let j=0;j<4;j++)for(let i=0;i<2;i++)R(hx+21+i*3,hy+6+j*4,1,2,'#1a1420');
 R(hx-3,hy+9,1,10,S[1]);R(hx-2,hy+8,2,1,S[2]);
 // moss and rubble, then snow or the region's grime
 if(!sn){R(hx+5,hy-1,10,2,M);R(hx+7,hy-2,4,1,M);R(hx+6,hy+1,3,1,M2);R(x+35,y+35,8,2,M);R(x+37,y+37,3,1,M2);R(x+6,y+19,8,2,M);R(x+27,y+19,6,1,M);R(x+72,y+56,4,1,M);R(x+62,y+28,2,6,M);R(x+66,y+20,1,5,M2);R(x+11,y+5,4,1,M)}
 for(const [a,b2] of [[38,70],[44,74],[2,74],[76,40],[28,32]]){R(x+a-1,y+b2-1,6,5,pa_O);R(x+a,y+b2,4,3,S[0]);R(x+a,y+b2,3,1,S[1])}
 pa_mnd(x+2,y+64,30,8,g,k);
 if(sn){pa_cap(x+8,y+40,22);pa_cap(x+31,y+36,20);pa_cap(x+6,y+20,30);pa_cap(x+54,y-16,21);pa_cap(x+9,y+6,8);pa_cap(x+24,y+6,8);pa_icl(x+54,y-12,21)}
 else if(g===3){pa_ash(x+4,y+30,70,40,k);for(let i=0;i<3;i++)R(x+[20,44,66][i],y+[60,50,64][i],1,1,Math.sin(t*3+i*2)>0?'#ff7a2a':'#c8421c')}
}
function pa_crys(cx,top,base,hw,lean,C){ // one tapered crystal prism with a point, lit left face, dark right face, a ridge; outline pass then fill
 const L=base-top;
 for(let o=1;o>=0;o--)for(let yy=top;yy<base;yy+=2){const p=(yy-top)/L,w=Math.max(1,Math.round(hw*Math.min(1,p*3.2))),X=Math.round(cx+lean*(base-yy));
  if(o)R(X-w-1,yy-1,2*w+2,4,pa_O);else{R(X-w,yy,w,2,C[1]);R(X,yy,w,2,C[2]);R(X-1,yy,1,2,C[3]);if(w>3)R(X+w-1,yy,1,2,C[4])}}
}
function pa_spire(x,y,t,g,n){ // 72 THE ICE SPIRE 3x5: a towering spire of blue ice with a ring of smaller shards, a glint climbing it, a snow mound at its foot
 const C=['#9cc4ee','#cfe6f7','#5b8fd0','#ffffff','#3b74b4'];
 R(x+2,y+72,46,8,pa_S);
  pa_crys(x+8,y+26,y+74,4,.2,C);pa_crys(x+40,y+30,y+74,4,-.2,C);
 pa_crys(x+24,y-62,y+72,9,0,C);
 for(const [a,b,e] of [[20,-20,30],[27,10,24],[22,30,20]])R(x+a,y+b,1,e,'#eef1f8aa');R(x+29,y-30,1,20,'#3b74b4');
 const k=(t*.25)%1,gy=Math.round(y+70-k*130);if(gy>y-52){const w=Math.round(9*Math.min(1,(gy-y+62)/134*3.2));R(x+24-w,gy,2*w,2,'#ffffffaa');R(x+24-w+2,gy-2,w,2,'#ffffff55')}
 pa_crys(x+14,y+38,y+76,5,.12,C);pa_crys(x+35,y+44,y+76,5,-.12,C);pa_crys(x+4,y+56,y+77,3,.25,C);pa_crys(x+45,y+58,y+77,3,-.25,C);
 pa_ov(x+1,y+68,46,12,pa_O,1);pa_ov(x+1,y+68,46,12,'#f6f9fc');R(x+28,y+73,18,5,'#dfe8f2');R(x+4,y+76,40,2,'#c9d6e6');R(x+6,y+70,8,1,'#ffffff');
 for(let i=0;i<4;i++){if(Math.sin(t*3+i*2.7)>.6){const a=x+8+(i*11)%34,b=y+71+(i*3)%5;R(a-1,b,3,1,'#ffffff');R(a,b-1,1,3,'#ffffff')}}
}
function pa_lighthouse(x,y,t,g,n,s){ // 73 THE OLD LIGHTHOUSE 3x4: a white tower with red bands on a rocky base, a railed gallery, a lantern room and a red dome; s.lit: the lamp and a sweeping beam
 const lit=s.lit,top=y-12,bot=y+54;
 R(x+4,y+60,44,4,pa_S);
 const hw=yy=>Math.round(14-(bot-yy)*5/(bot-top));
 for(let yy=top;yy<bot;yy+=2){const w=hw(yy);R(x+24-w-1,yy-1,2*w+2,4,pa_O)}
 for(let yy=top;yy<bot;yy+=2){const w=hw(yy),red=((yy-top)/11|0)%2===1,C=red?['#b03a32','#d0504a','#7a2c22']:['#e8e2d4','#ffffff','#b8b0a0'];
  R(x+24-w,yy,2*w,2,C[0]);R(x+24-w,yy,3,2,C[1]);R(x+24+w-4,yy,4,2,C[2]);R(x+24+w-6,yy,2,2,red?'#93342c':'#d0c8b8')}
 R(x+22,y+8,4,5,pa_O);R(x+23,y+9,2,3,lit?'#ffd36b':'#33414f');R(x+22,y+28,4,5,pa_O);R(x+23,y+29,2,3,lit?'#ffd36b':'#33414f');
 R(x+19,y+41,10,13,pa_O);R(x+20,y+43,8,11,'#6b4420');R(x+21,y+42,6,1,'#6b4420');R(x+20,y+43,1,11,'#8a5a2b');R(x+26,y+48,1,1,'#f5b942');
 pa_2(x+8,y-17,[0,0,32,4,'#3a3238']);R(x+8,y-17,32,1,'#5a4e54');
 for(let i=0;i<8;i++)R(x+9+i*4,y-23,1,6,'#3a3238');R(x+8,y-24,32,1,'#3a3238');R(x+8,y-24,32,1,'#5a4e54');
 pa_2(x+15,y-31,[0,0,18,14,'#3a3238']);R(x+16,y-30,16,12,lit?'#ffd36b':'#33414f');
 if(lit){R(x+18,y-29,12,10,'#fff1c2');R(x+21,y-28,6,8,'#ffffff')}else{R(x+16,y-30,4,12,'#4a5e74');R(x+17,y-29,1,4,'#9cc4ee')}
 for(const a of [15,20,27,32])R(x+a,y-31,1,14,'#3a3238');
 pa_2(x+14,y-35,[0,0,20,4,'#b03a32',3,-3,14,3,'#b03a32',6,-5,8,2,'#b03a32',9,-8,2,3,'#3a3238']);R(x+14,y-35,20,1,'#d0504a');R(x+17,y-38,14,1,'#d0504a');R(x+28,y-37,3,5,'#7a2c22');R(x+23,y-43,2,1,'#f5b942');
 if(lit){const a=t*1.1,c=Math.cos(a),L=Math.round(Math.abs(c)*34),cx=x+24,cy=y-25;
  if(Math.abs(c)<.35){R(cx-12,cy-6,24,12,'#fff1c230');R(cx-8,cy-9,16,18,'#fff1c230')}
  else{const d=c>0?1:-1,q=Math.max(2,L/6|0);for(let j=0;j<6;j++){const hh=3+j*2,X=d>0?cx+9+j*q:cx-9-(j+1)*q;R(X,cy-(hh>>1),q,hh,j<2?'#fff1c255':j<4?'#fff1c238':'#fff1c222');R(X,cy,q,1,'#ffffff66')}}}
 if(!n)for(let i=0;i<2;i++){const a=t*.5+i*3,bx=Math.round(x+24+Math.cos(a)*30),by=Math.round(y-40+Math.sin(a*1.7)*6+i*8),w=Math.sin(t*6+i)>0;R(bx-2,by+(w?0:1),2,1,'#f7f7f7');R(bx+1,by+(w?0:1),2,1,'#f7f7f7');R(bx,by+1,1,1,'#f7f7f7')}
 for(const [a,b,w,e,k] of [[0,52,14,11,1],[34,50,14,13,3],[10,56,12,8,5],[26,57,12,7,7],[40,58,8,6,9]])tl_lump(x+a,y+b,w,e,pa_st(g===2?0:g),0,g===1,tl_h(x,y)>>>k);
}
const pa_GL=[[1,0,3,1,0,1,5,1,4,1,1,3,1,4,3,1,2,2,1,1],[0,1,5,1,1,0,3,1,1,2,3,1,2,1,1,1],[0,0,1,2,1,2,1,1,2,0,1,2,3,2,1,1,4,0,1,2],[2,0,1,5,0,1,5,1,1,3,3,1],[2,0,1,1,1,1,3,1,0,2,5,1,1,3,3,1,2,4,1,1],[1,0,3,1,0,1,1,3,4,1,1,3,1,4,3,1,2,2,1,1]];
function pa_obelisk(x,y,t,g,n){ // 74 THE SUN OBELISK 2x4: a sandstone needle on a stepped plinth, carved with sun glyphs, a gold cap that catches the light
 const S=tl_RK[1],top=y-24,bot=y+52;
 R(x+2,y+60,30,4,pa_S);
 const hw=yy=>Math.round(9-(bot-yy)*3/(bot-top));
 for(let yy=top;yy<bot;yy+=2){const w=hw(yy);R(x+16-w-1,yy-1,2*w+2,4,pa_O)}
 for(let yy=top;yy<bot;yy+=2){const w=hw(yy);R(x+16-w,yy,w,2,S[1]);R(x+16,yy,w,2,S[4]);R(x+16+w-2,yy,2,2,S[3]);R(x+16-w,yy,1,2,S[2])}
 const G=n?'#ffd97a':S[5];
 for(let i=0;i<6;i++){const gx=x+13,gy=y-16+i*11,A=pa_GL[i];for(let j=0;j<A.length;j+=4){R(gx+A[j],gy+A[j+1],A[j+2],A[j+3],G);if(!n)R(gx+A[j],gy+A[j+1]+A[j+3],A[j+2],1,S[2])}}
 for(let i=0;i<6;i++){const w=6-i;R(x+16-w-1,top-2-i*2-1,2*w+2,3,pa_O)}
 for(let i=0;i<6;i++){const w=6-i,yy=top-2-i*2;R(x+16-w,yy,w,2,'#ffd97a');R(x+16,yy,w,2,'#f5b942');R(x+16+w-1,yy,1,2,'#c08a2e')}
 const k=(t*.5)%3;if(k<1){const yy=Math.round(top-10+k*8);R(x+14,yy,2,1,'#ffffff');R(x+15,yy-1,1,3,'#fff1c2')}
 pa_2(x+1,y+52,[4,0,22,4,S[0],0,4,30,8,S[0]]);R(x+5,y+52,22,1,S[2]);R(x+1,y+56,30,1,S[2]);R(x+1,y+56,1,8,S[1]);R(x+27,y+57,4,7,S[3]);R(x+1,y+59,30,1,S[3]);R(x+22,y+53,5,3,S[3]);
 R(x,y+62,8,2,'#e8d59a');R(x+24,y+62,10,2,'#c2a760');
 if(g===1){R(x+5,y+51,22,1,'#f6f9fc');R(x+1,y+55,30,1,'#f6f9fc')}
}

// v0.14 regional dressing for the shrine, cairn, ring and old camp: moss and vines (forest, goblin), moss and glowing toadstools (dark),
// mud and reeds (swamp), cloth strips and a pennant (desert), embers and ash (ash, dragon), icicles (snow); T: top edges [dx,dy,w..], B: the foot [dx,dy,w]
function pa_rv(x,y,t,s,T,B){
 const r=s&&s.reg,v=r==='forest'||r==='goblin'?1:r==='dark'?2:r==='swamp'?3:r==='desert'?4:r==='ash'||r==='dragon'?5:r==='snow'?6:0,h=tl_h(x,y);if(!v)return;
 for(let i=0;i<T.length;i+=3){const X=x+T[i],Y=y+T[i+1],w=T[i+2];
  if(v<3){for(let j=0;j<w;j+=2)R(X+j,Y-1+(h>>>(j%13)&1),2,2-(h>>>(j%11)&1),j&2?'#4f7a34':'#6f9a48');R(X+1+(h>>>i&3),Y+1,1,3+(h>>>(i+2)&3),'#4f7a34')}
  else if(v===6)pa_icl(X,Y+2,w);
  else if(v===4&&w>5){const c=['#c03a3a','#3b74b4','#e2a32a'][(h>>>i)%3],f=Math.sin(t*3+X)>0?1:0;R(X+2+(h>>>i)%(w-4),Y,2,4+f,c);R(X+2+(h>>>i)%(w-4),Y+4+f,1,1,c)}
  else if(v===5&&w>4){if(Math.sin(t*3+X)>-.2)R(X+(h>>>i)%w,Y+3,1,1,'#ff7a2a');R(X+((h>>>(i+4))%w),Y+5,2,1,'#c8421c')}}
 const X=x+B[0],Y=y+B[1],w=B[2];
 if(v===2)for(let i=0;i<3;i++){const g=Math.sin(t*2+i*2)>0,a=X+(h>>>(i*5))%w;R(a-1,Y-3,4,4,pa_O);R(a,Y-2,2,1,g?'#c89aff':'#8a5ab8');R(a,Y-1,2,1,'#e8dcc0')}
 else if(v===3){R(X+2,Y-1,w-4,3,'#3a3226');R(X+5,Y,w-12,1,'#4f4f32');for(let i=1;i<w-1;i+=Math.max(3,w>>3)){const q=tl_wind(X+i,Y);R(X+i+q,Y-8,1,8,'#6f8a3a');R(X+i+1,Y-5,1,5,'#5a7a30');R(X+i+q,Y-10,1,3,'#6b4420')}}
 else if(v===4){const f=Math.sin(t*4+X)>0?1:0,c=['#c03a3a','#3b74b4','#e2a32a'][h%3];R(X+w-4,Y-16,3,17,pa_O);R(X+w-3,Y-15,1,15,'#8a5a2b');R(X+w-2,Y-16+f,6,4,pa_O);R(X+w-2,Y-15+f,5,2,c);R(X+w-2,Y-15+f,5,1,'#ffffff40')}
 else if(v===5)pa_ash(X,Y-12,w,12,h);
}
// ---------- v0.14 the stable ----------
function pa_stable(x,y,t,g,n){ // 75 STABLE 4x3: timber stalls under a shingled roof, a hay loft in the gable with a hoist, two half-doors (a horse looks out of one), a horse-head sign, a lantern, a water trough and hay bales in front
 const F=g===3?'#4a4046':'#7a4a32',FL=g===3?'#5e5258':'#9a6242',W=['#8a5a2b','#a8743c','#6b4420','#5a3a1c'],S=pa_st(g),lt=n?'#ffc95a':'#2a1a10',k=Math.sin(t*1.7);
 pa_sh(x+3,y+36,60,3);
 // walls: vertical boards in a dark frame on a stone footing
 pa_2(x+2,y+9,[0,0,60,28,W[0]]);for(let i=x+5;i<x+62;i+=4)R(i,y+10,1,22,W[2]);R(x+2,y+9,60,2,'#00000044');
 R(x+2,y+11,2,21,W[3]);R(x+60,y+11,2,21,W[3]);R(x+23,y+11,2,21,W[3]);R(x+40,y+11,2,21,W[3]);R(x+2,y+15,60,1,W[3]);R(x+2,y+11,1,21,W[1]);
 R(x+2,y+32,60,5,S[0]);R(x+2,y+32,60,1,S[1]);R(x+2,y+36,60,1,S[3]);for(let i=x+6;i<x+60;i+=9)R(i+(i&2),y+33,1,3,S[3]);
 // roof in three tiers, then the loft gable over the middle
 ac_roof(x-1,y+2,66,8,F);ac_roof(x+4,y-3,56,6,F);ac_roof(x+10,y-8,44,6,F);ac_shingle(x-1,y+2,66,8,4,6,0);ac_shingle(x+4,y-3,56,6,3,6,1);ac_shingle(x+10,y-8,44,6,3,6,0);
 R(x-1,y+2,66,1,FL);R(x+4,y-3,56,1,FL);R(x+10,y-8,44,2,FL);
 pa_2(x+22,y-13,[2,0,16,24,W[1],-2,4,24,20,W[1]]);for(let i=x+22;i<x+44;i+=3)R(i,y-9,1,20,W[0]);R(x+20,y-9,1,20,'#c9a066');
 pa_2(x+18,y-17,[6,0,12,3,F,2,3,20,3,F,-2,6,28,3,F]);R(x+24,y-17,12,1,FL);R(x+20,y-14,20,1,FL);R(x+16,y-11,28,1,FL);R(x+16,y-9,28,1,'#00000044');
 R(x+26,y-6,12,14,pa_O);R(x+27,y-5,10,13,n?'#5a3a1c':'#2a1a10');R(x+27,y+2,10,6,'#d4b455');R(x+27,y+2,10,1,'#f0d880');R(x+28,y,2,2,'#d4b455');R(x+33,y+1,3,1,'#e0c060');R(x+30,y+5,1,2,'#b8963e');R(x+35,y+4,1,3,'#b8963e');
 if(n)R(x+27,y-5,10,7,'#c8822a55');
 R(x+30,y-12,5,3,pa_O);R(x+31,y-11,3,1,W[1]);R(x+32,y-9,1,9,'#d8c79a');R(x+31,y-9,3,1,'#4a4046'); // hoist beam, pulley, rope
 // two stalls: half-doors with a cross brace; the top halves stand open
 for(const d of [8,44]){const X=x+d;R(X-1,y+16,15,17,pa_O);R(X,y+17,13,8,lt);if(n){R(X,y+17,13,2,'#ffe9a8');R(X+1,y+19,3,6,'#e8a040')}else{R(X,y+17,13,1,'#14100c');R(X+9,y+19,3,6,'#3a2a1c')}
  R(X,y+25,13,7,W[1]);R(X,y+25,13,1,'#c9a066');R(X,y+31,13,1,W[2]);for(let i=0;i<5;i++){R(X+1+i*2,y+26+i,2,1,W[2]);R(X+10-i*2,y+26+i,2,1,W[2])}R(X+11,y+28,1,2,'#3a3238')}
 // a bay horse looks out over the left half-door, blinking and flicking an ear
 {const P=hs_pal(0,0,(t*.8+.3)%4.7<.15),q=k>.85?1:0;ctx.save();ctx.translate(x+14,y+41+q);hs_pd(HS_FH,P,0);if((t*.6)%3.1<.3)R(-3,-25,1,1,pa_O);ctx.restore()}
 // horse-head sign on a bracket, lantern by the door
 R(x+25,y+11,15,1,pa_O);R(x+26,y+11,13,1,'#3a3238');R(x+27,y+12,1,2,'#3a3238');R(x+37,y+12,1,2,'#3a3238');
 pa_2(x+26,y+14,[0,0,13,9,'#a8743c']);R(x+26,y+14,13,1,'#c9a066');R(x+26,y+22,13,1,W[2]);
 pa_2(x+29,y+15,[2,0,2,1,pa_O,1,1,5,2,pa_O,0,3,4,2,pa_O,3,5,2,2,pa_O]);R(x+31,y+16,1,1,'#c9a066');R(x+35,y+16,1,1,'#3a3238');
 R(x+30,y+25,5,8,pa_O);R(x+31,y+26,3,1,'#3a3238');R(x+31,y+27,3,4,n?'#ffd36b':'#c9ad7c');if(n){R(x+31,y+27,1,4,'#fff1c2');R(x+28,y+24,9,10,'#ffb34722');lights.push([x+32,y+29])}
 // water trough on stone feet
 pa_2(x+24,y+37,[0,0,18,5,W[0],1,5,3,2,S[0],14,5,3,2,S[0]]);R(x+24,y+37,18,1,W[1]);R(x+25,y+38,16,2,'#2d5f9a');R(x+25,y+38,16,1,'#5b8fd0');R(x+28+Math.round(k*3),y+38,3,1,'#9cc4ee');R(x+24,y+41,18,1,W[2]);
 // hay bales and a pitchfork
 pa_2(x+2,y+36,[0,4,13,6,'#d4b455',3,0,9,4,'#d4b455']);R(x+2,y+40,13,1,'#f0d880');R(x+5,y+36,9,1,'#f0d880');R(x+2,y+45,13,1,'#b8963e');R(x+6,y+40,1,6,'#8f6f2c');R(x+11,y+40,1,6,'#8f6f2c');R(x+8,y+36,1,4,'#8f6f2c');
 {const X=x+59,Y=y+31;R(X-1,Y-1,3,15,pa_O);R(X-3,Y-7,7,3,pa_O);R(X-3,Y-9,1,3,pa_O);R(X+1,Y-9,1,3,pa_O);R(X-3,Y-7,7,1,pa_O);R(X,Y,1,13,W[1]);R(X-2,Y-3,5,1,'#aeb8d3');R(X-2,Y-6,1,3,'#c9d1e6');R(X,Y-6,1,3,'#c9d1e6');R(X+2,Y-6,1,3,'#c9d1e6');R(X,Y-3,1,3,W[1])} // pitchfork against the corner
 R(x+47,y+43,8,2,'#c9a84a');R(x+56,y+44,4,1,'#c9a84a');R(x+18,y+45,5,1,'#c9a84a'); // loose straw
 if(g===1){pa_cap(x-1,y+2,66);pa_cap(x+4,y-3,56);pa_cap(x+10,y-8,44);pa_cap(x+16,y-11,28);pa_cap(x+24,y-17,12);pa_icl(x-1,y+10,66);R(x+25,y+37,16,1,'#dfe8f2')}
 else if(g===3)pa_ash(x+1,y-14,62,22,tl_h(x,y));
}
const PA={41:pa_cabin,42:pa_stilt,43:pa_yurt,44:pa_adobe,45:pa_lodge,46:pa_forge,47:pa_stall,48:pa_beacon,49:pa_sign,51:pa_camp,52:pa_cart,53:pa_hive,54:pa_fence,55:pa_crates,56:pa_shrine,
 57:pa_cairn,58:pa_ring,59:pa_wreck,60:pa_ftower,61:pa_ribs,62:pa_iceknight,63:pa_witch,64:pa_totem,65:pa_oldcamp,66:pa_box,67:pa_tablet,68:pa_shrooms,69:pa_bones,70:pa_oak,71:pa_colossus,72:pa_spire,73:pa_lighthouse,74:pa_obelisk,75:pa_stable};
function placeObj(v,x,y,t,s){
 const f=PA[v];if(!f)return;s=s||{};
 const r=s.reg,g=r==='snow'?1:r==='desert'?2:r==='ash'||r==='dragon'?3:0;
 tl_t=t;f(Math.round(x),Math.round(y),t,g,(s.night||0)>.3,s);
}
// a light the engine adds at night: offset from the anchor's top-left, radius, colour
function placeLight(v,s){s=s||{};
 return v===48?(s.lit?{dx:8,dy:-28,r:92,c:'#ffb050'}:null):v===51?{dx:8,dy:7,r:58,c:'#ffb050'}:v===46?{dx:11,dy:17,r:52,c:'#ff8a3a'}
  :v===56?(s.done?{dx:16,dy:12,r:62,c:'#ffe9a8'}:{dx:16,dy:16,r:36,c:'#ffc070'}):v===68?{dx:16,dy:16,r:44,c:'#7ef0c0'}:v===63?{dx:9,dy:17,r:36,c:'#b8ff7a'}
  :v===73?(s.lit?{dx:24,dy:-24,r:112,c:'#fff1c2'}:null):v===72?{dx:24,dy:20,r:76,c:'#9cc4ee'}:v===74?{dx:16,dy:-30,r:40,c:'#ffd97a'}:v===75?{dx:32,dy:24,r:72,c:'#ffc070'}:null}
// depth-sort offset: the footprint's bottom; the ring sorts at its middle so a knight inside stands in front of the back stones,
// flat walk-over things sort near the ground
function placeH(v){return v===58?24:v===68?4:v===65||v===69?8:(PLACE_FP[v]||[1,1])[1]*16}
