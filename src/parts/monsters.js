const MON_H={goblin:16,wolf:14,spider:12,skeleton:16,ogre:20,knight:20,dragon:28,wisp:18,mimic:17,boneguard:21,ledgerkeeper:31};
// outline is the warm dark #2a1a10; drawMon(m,t,aggro): pass aggro=true while the monster chases the player for a red ring under it
const MO_O='#2a1a10',MO_AG='#c8421c',MO_SW={goblin:6,wolf:10,spider:8,skeleton:6,ogre:11,dragon:17,wisp:4,mimic:6,boneguard:7,ledgerkeeper:12};
const MO_OG=['#7a8a4a','#93a35c','#5e6c36'],MO_TR=['#7d7a6e','#9c998b','#5a574e'];
// every sprite is drawn twice: o=1 paints each part 1px fatter in the outline colour, o=0 paints the fills on top;
// while hit, o=2 first paints each part 2px fatter in red (a rim outside the outline) and MO_T 1..4 tints the fills like the knight's flash
// MO_OUT: the outline of the monster being drawn, MO_O unless MO_OC has a darker one (v0.12: the pale Ledger Keeper)
let MO_T=0,MO_OUT=MO_O;const MO_OC={ledgerkeeper:'#0c0608'};
function mo_R(x,y,w,h,c){R(x,y,w,h,MO_T?ac_tint(c,MO_T):c)}
function mo_p(o,x,y,w,h,c){if(o)R(x-o,y-o,w+2*o,h+2*o,o>1?'#e0402c':MO_OUT);else mo_R(x,y,w,h,c)}
function mo_goblin(o,m,f,a,b){
 const la=f==1?1:f==3?-1:0,hy=(a?-8:-2)+b,G1='#86b83c',G2='#a9d455',G3='#5c8a2a',W='#8a5a2b';
 if(m.boss){mo_p(o,-7,-5+b,3,10,'#b8322a');mo_p(o,-8,0+b,1,4,'#b8322a')}
 mo_p(o,-3-la,3,2,3-(f==3),G3);mo_p(o,-3-la,6-(f==3),3,1,G1);
 mo_p(o,1+la,3,2,3-(f==1),G3);mo_p(o,1+la,6-(f==1),3,1,G1);
 if(!m.boss)mo_p(o,-6,-3+b,2,5,G3);
 mo_p(o,-4,-4+b,8,7,W);
 mo_p(o,-2,-11+b,8,6,G1);mo_p(o,-1,-12+b,6,8,G1);
 mo_p(o,-5,-10+b,3,2,G1);mo_p(o,-7,-12+b,3,2,G1);mo_p(o,6,-13+b,2,2,G3);
 if(a){mo_p(o,4,-4+b,4,2,G3);mo_p(o,6,-6+b,2,2,G3)}else mo_p(o,4,-3+b,2,3,G3);
 mo_p(o,8,hy-2,2,6,W);mo_p(o,7,hy-7,4,4,W);mo_p(o,8,hy-8,2,1,W);mo_p(o,6,hy,3,2,G1);
 if(m.boss){
  mo_p(o,-1,-14+b,6,2,'#f5b942');mo_p(o,-1,-16+b,1,2,'#f5b942');mo_p(o,1,-16+b,2,2,'#f5b942');mo_p(o,4,-16+b,1,2,'#f5b942');
  mo_p(o,11,hy-7,1,1,'#c9d1e6');mo_p(o,11,hy-4,1,1,'#c9d1e6');mo_p(o,9,hy-10,1,1,'#c9d1e6');
 }
 if(o)return;
 mo_R(-4,-4+b,1,6,'#a8743c');mo_R(3,-4+b,1,7,'#6b4420');mo_R(-1,-4+b,3,4,G1);mo_R(-4,0+b,8,1,'#4a2f17');
 mo_R(-3,2+b,1,1,MO_O);mo_R(0,2+b,1,1,MO_O);mo_R(2,2+b,1,1,MO_O);
 mo_R(-1,-12+b,5,1,G2);mo_R(-2,-11+b,1,3,G2);mo_R(-1,-5+b,6,1,G3);mo_R(0,-10+b,6,1,G3);
 mo_R(1,-9+b,2,2,'#ffd23a');mo_R(4,-9+b,2,2,'#ffd23a');mo_R(2,-8+b,1,1,MO_O);mo_R(5,-8+b,1,1,MO_O);
 mo_R(1,-6+b,4,1,MO_O);mo_R(2,-6+b,1,1,'#eef1f8');
 mo_R(-7,-12+b,2,1,G2);mo_R(-4,-9+b,2,1,G3);
 mo_R(7,hy-7,1,4,'#a8743c');mo_R(8,hy-8,2,1,'#c9a066');mo_R(8,hy-7,3,1,'#c9a066');mo_R(10,hy-6,1,3,'#6b4420');mo_R(-3,-4+b,6,1,'#a8743c');
 if(m.boss){mo_R(-7,-5+b,1,9,'#d9533b');mo_R(-5,-4+b,1,9,'#7a1f10');mo_R(-6,4+b,1,1,MO_O);mo_R(-1,-14+b,6,1,'#ffd97a');mo_R(1,-13+b,2,1,'#d9533b')}
}
function mo_wolf(o,m,f,a,b){
 const s=f==1?2:f==3?-2:0,W1='#8a8f9e',W2='#b4b9c6',W3='#5f6372',BL='#d3d6de',FL='#4a4d5a',tw=b+(f&1),sy=(a?-9:-8)+b,l1=f==1,l3=f==3;
 mo_p(o,-5+s,2,1,4-l1,FL);mo_p(o,-5+s,6-l1,2,1,FL);mo_p(o,2-s,2,1,4-l1,FL);mo_p(o,2-s,6-l1,2,1,FL);
 mo_p(o,-12,-4+tw,4,3,W1);mo_p(o,-14,-2+tw,4,4,W1);
 mo_p(o,-7-s,2,1,4-l3,W3);mo_p(o,-7-s,6-l3,2,1,W1);mo_p(o,4+s,2,1,4-l3,W3);mo_p(o,4+s,6-l3,2,1,W1);
 mo_p(o,-9,-5+b,13,6,W1);mo_p(o,-9,-4+b,4,6,W1);mo_p(o,1,-6+b,6,8,W1);
 mo_p(o,5,-8+b,4,5,W1);
 mo_p(o,6,-12+b,1,2,W3);mo_p(o,8,-12+b,2,2,W1);mo_p(o,8,-13+b,1,1,W1);
 mo_p(o,7,-10+b,5,5,W1);
 if(a){mo_p(o,12,-9+b,4,2,W1);mo_p(o,12,-5+b,3,1,W3)}else mo_p(o,12,-8+b,4,3,W1);
 if(o)return;
 mo_R(-8,-5+b,11,1,W2);mo_R(7,-10+b,4,1,W2);mo_R(12,sy,3,1,W2);mo_R(15,sy,1,1,MO_O);
 mo_R(-9,-1+b,3,3,W3);mo_R(-5,-1+b,6,1,W3);mo_R(-5,0+b,6,1,BL);mo_R(2,-1+b,5,3,BL);mo_R(9,-6+b,3,1,BL);
 mo_R(-14,0+tw,3,2,BL);mo_R(-12,-4+tw,3,1,W2);
 mo_R(10,-9+b,1,1,'#ffd23a');
 if(a){mo_R(13,-7+b,1,1,'#eef1f8');mo_R(15,-7+b,1,1,'#eef1f8');mo_R(14,-6+b,1,1,'#eef1f8')}else mo_R(12,-6+b,4,1,W3);
}
function mo_spider(o,m,f,a,b){
 const S1='#3a2a4c',S2='#5a4474',S3='#261b33',P='#e8e4d4',TH='#4a3860',J='#8a6ab0';
 if(o){ // legs are outline-coloured, so they are painted once; e/g lift alternate feet
  const e=f<2?0:1,g=f==0||f==3?0:1;
  mo_R(-3,1,1,2,MO_O);mo_R(-5,2,2,1,MO_O);mo_R(-6,2,1,4-e,MO_O);mo_R(-6,2,1,1,J);
  mo_R(0,-1,1,2,MO_O);mo_R(-1,1,1,2,MO_O);mo_R(-2,3,1,3-g,MO_O);
  mo_R(2,-1,1,2,MO_O);mo_R(3,1,1,2,MO_O);mo_R(4,3,1,2+e,MO_O);
  mo_R(3,-1,2,1,MO_O);mo_R(5,0,2,1,MO_O);mo_R(7,1,1,4+g,MO_O);mo_R(7,1,1,1,J);
  mo_R(-3,-10,1,2,MO_O);mo_R(-5,-10,2,1,MO_O);mo_R(-6,-11-e,1,2+e,MO_O);mo_R(-6,-10,1,1,J);
  mo_R(0,-8,1,2,MO_O);mo_R(-1,-10,1,2,MO_O);mo_R(-2,-11-g,1,1+g,MO_O);
  mo_R(2,-8,1,2,MO_O);mo_R(3,-10,1,2,MO_O);mo_R(4,-12+e,1,2-e,MO_O);
  mo_R(3,-7,2,1,MO_O);mo_R(5,-8,2,1,MO_O);mo_R(7,-12+g,1,4-g,MO_O);mo_R(7,-9,1,1,J);
 }
 mo_p(o,-9,-6+b,8,5,S1);mo_p(o,-8,-7+b,6,7,S1);mo_p(o,-7,-8+b,4,9,S1);
 mo_p(o,-1,-6+b,4,5,TH);mo_p(o,3,-5+b,2,3,TH);
 mo_p(o,5,-5+b,a?3:1,1,P);mo_p(o,5,-3+b,a?3:1,1,P);
 if(o)return;
 mo_R(-7,-8+b,3,1,S2);mo_R(-8,-7+b,2,1,S2);mo_R(-6,-7+b,2,1,'#b0a0d0');mo_R(-7,0+b,4,1,S3);mo_R(-2,-5+b,1,3,S3);
 mo_R(-8,-5+b,5,3,P);mo_R(-7,-4+b,1,1,S3);mo_R(-5,-4+b,1,1,S3);mo_R(-7,-2+b,3,1,P);mo_R(-6,-2+b,1,1,S1);
 mo_R(-1,-6+b,3,1,S2);mo_R(-1,-2+b,4,1,S1);
 mo_R(2,-5+b,1,1,'#ff3b30');mo_R(4,-5+b,1,1,'#ff3b30');mo_R(3,-4+b,1,1,'#ff8a6a');mo_R(2,-3+b,1,1,'#ff3b30');mo_R(4,-3+b,1,1,'#ff3b30');
}
function mo_skeleton(o,m,f,a,b){
 const la=f==1?1:f==3?-1:0,hy=(a?-8:-2)+b,B1='#e8e4d4',B2='#f7f4e8',B3='#b9b39e',ST='#aeb8d3',RU='#b06a3a';
 mo_p(o,-2-la,2,1,4-(f==3),B3);mo_p(o,-2-la,6-(f==3),3,1,B1);
 mo_p(o,1+la,2,1,4-(f==1),B1);mo_p(o,1+la,6-(f==1),3,1,B1);
 mo_p(o,-2,0,4,2,B1);
 mo_p(o,-3,-6+b,6,6,'#2a2430');
 mo_p(o,-3,-14+b,7,5,B1);mo_p(o,-2,-15+b,5,1,B1);mo_p(o,-2,-9+b,5,2,B1);
 mo_p(o,3,-6+b,2,1,B1);mo_p(o,4,(a?-8:-5)+b,1,a?2:3,B3);
 mo_p(o,6,hy-9,2,8,RU);mo_p(o,6,hy-10,1,1,ST);mo_p(o,5,hy-1,4,1,'#4a2f17');mo_p(o,6,hy,1,2,'#6b4420');mo_p(o,5,hy,2,1,B1);
 mo_p(o,-9,-5+b,6,5,ST);mo_p(o,-8,-6+b,4,7,ST);
 if(o)return;
 mo_R(-3,-6+b,6,1,B1);mo_R(-3,-4+b,6,1,B1);mo_R(-3,-2+b,5,1,B3);mo_R(-1,-5+b,1,5,B3);
 mo_R(-2,-12+b,2,2,MO_O);mo_R(1,-12+b,2,2,MO_O);mo_R(0,-10+b,1,1,MO_O);
 mo_R(-1,-9+b,1,1,MO_O);mo_R(1,-9+b,1,1,MO_O);mo_R(-2,-8+b,5,1,B3);
 mo_R(-2,-15+b,3,1,B2);mo_R(-3,-14+b,1,2,B2);mo_R(3,-13+b,1,4,B3);
 mo_R(6,hy-9,1,8,ST);mo_R(6,hy-6,1,2,RU);mo_R(7,hy-4,1,2,'#7a4426');
 mo_R(-8,-6+b,4,1,'#eef1f8');mo_R(-8,-4+b,4,3,'#8a5a2b');mo_R(-7,-5+b,2,5,'#8a5a2b');mo_R(-7,-5+b,2,1,'#a8743c');mo_R(-7,-3+b,2,2,'#eef1f8');mo_R(-6,-2+b,1,1,'#7f8bad');mo_R(-8,0+b,4,1,'#7f8bad');
}
function mo_ogre(o,m,f,a,b){
 const c=m.boss?MO_TR:MO_OG,la=f==1?1:f==3?-1:0,cy=(a?-5:0)+b,ay=(a?-13:-9)+b,W='#6b4420',E=m.boss?'#ffb347':'#ffd23a';
 mo_p(o,-12,-9+b,4,10,c[0]);mo_p(o,-13,0+b,5,3,c[0]);
 mo_p(o,-6-la,2,4,4-(f==3),c[2]);mo_p(o,-7-la,6-(f==3),6,1,c[0]);
 mo_p(o,2+la,2,4,4-(f==1),c[2]);mo_p(o,2+la,6-(f==1),6,1,c[0]);
 mo_p(o,-9,-10+b,18,11,c[0]);mo_p(o,-8,-11+b,16,13,c[0]);
 mo_p(o,-3,2+b,6,4,'#8a5a2b');
 mo_p(o,-4,-18+b,9,7,c[0]);mo_p(o,-5,-15+b,11,5,c[0]);
 mo_p(o,12,cy-6,3,9,W);mo_p(o,11,cy-19,5,13,W);mo_p(o,16,cy-15,2,2,W);
 mo_p(o,9,ay,4,a?6:7,c[0]);mo_p(o,10,cy-4,6,3,c[0]);
 if(o)return;
 mo_R(-6,-7+b,10,6,c[1]);mo_R(-5,-8+b,8,8,c[1]);mo_R(-9,0+b,18,1,c[2]);mo_R(6,-9+b,3,9,c[2]);mo_R(-1,-3+b,1,1,c[2]);mo_R(-8,1+b,16,1,'#4a2f17');
 mo_R(-12,-9+b,1,9,c[1]);mo_R(-12,-9+b,3,1,c[1]);mo_R(-8,-11+b,4,1,c[1]);mo_R(5,-11+b,3,1,c[1]);mo_R(-9,-8+b,1,8,c[2]);mo_R(9,ay,1,6,c[2]);mo_R(10,cy-2,6,1,c[2]);
 mo_R(-3,2+b,1,4,'#a8743c');mo_R(2,2+b,1,4,W);mo_R(-1,5+b,1,1,MO_O);mo_R(1,5+b,1,1,MO_O);
 mo_R(-4,-18+b,6,1,c[1]);mo_R(-4,-17+b,1,3,c[1]);mo_R(-3,-16+b,8,1,c[2]);mo_R(-1,-15+b,1,1,E);mo_R(3,-15+b,1,1,E);
 mo_R(1,-14+b,1,1,c[2]);mo_R(-2,-12+b,6,1,MO_O);mo_R(-3,-13+b,1,2,'#eef1f8');mo_R(4,-13+b,1,2,'#eef1f8');mo_R(-5,-11+b,11,1,c[2]);
 mo_R(11,cy-19,1,13,'#a8743c');mo_R(12,cy-19,4,1,'#c9ad7c');mo_R(13,cy-16,1,4,'#4a2f17');mo_R(14,cy-11,1,3,'#4a2f17');
 if(m.boss){
  mo_R(-8,-11+b,6,2,'#3e7430');mo_R(-7,-11+b,3,1,'#5f9c47');mo_R(-3,-18+b,4,1,'#3e7430');mo_R(-12,-9+b,3,2,'#3e7430');
  mo_R(-3,-7+b,1,3,'#ff7a2a');mo_R(-2,-5+b,3,1,'#ff7a2a');mo_R(0,-4+b,1,3,'#ffb347');mo_R(4,-9+b,1,3,'#ff7a2a');mo_R(-11,-5+b,1,3,'#ff7a2a');
 }
}
// overlay for the Fallen Knight; yk follows the 1px step bob knight() applies on odd frames
function mo_knight(m,f,a,t,hk){
 const id=t/1.6%1,br=!(f&3)&&!a&&id>=.5?1:0,yk=-(f&1)-br,at=a?(1.1-m.cd)/0.3:0,s=Math.floor(t*3)&1,C='#2e2238';
 if(hk>.3){R(-10,yk-9,20,8,'#e0402c');R(-11,yk-4,22,11,'#e0402c');R(-11,yk+4,5,4+s,'#e0402c');R(6,yk+4,5,5-s,'#e0402c');ac_krim(0,0,'down',f&3,'#1a1a22',at,0,0,C,ac_O,br)} // hit rim round cape and knight, under both
 mo_R(-9,yk-8,18,6,MO_O);mo_R(-10,yk-3,20,9,MO_O);mo_R(-10,yk+5,3,2+s,MO_O);mo_R(7,yk+5,3,3-s,MO_O);
 mo_R(-8,yk-7,16,5,C);mo_R(-9,yk-2,18,7,C);mo_R(-9,yk-2,1,7,'#4a3860');mo_R(-8,yk-7,1,5,'#4a3860');mo_R(-9,yk+5,1,1+s,C);mo_R(8,yk+5,1,2-s,C);
 knight(0,0,'down',f,'#1a1a22',at,0,0,C,id,hk,1);
 mo_R(-3,yk-12,6,1,'#b44dff');mo_R(-2,yk-12,1,1,'#f0d6ff');mo_R(1,yk-12,1,1,'#f0d6ff');
 ctx.globalAlpha=.3;mo_R(-4,yk-13,8,3,'#b44dff');ctx.globalAlpha=.6;
 mo_R(-5-(Math.floor(t*4)&1),yk-17-Math.floor(t*4%4),1,2,'#c36bff');mo_R(4+(Math.floor(t*3)&1),yk-17-Math.floor((t*4+2)%4),1,2,'#9a4bd0');
 ctx.globalAlpha=1;
}
function mo_dragon(o,m,f,a,b,t){
 const la=f==1?1:f==3?-1:0,u=3+Math.round(Math.sin(t*6)*3)-b,v=3+Math.round(Math.sin(t*6-1)*3)-b,jy=(a?-15:-17)+b,
  D1='#8e1f2a',D2='#b8323e',D3='#5c1220',Y1='#ffd97a',Y2='#f5b942',BN='#efe6cc',M1='#6e1830',M2='#4a1024';
 mo_p(o,-9,-14-v,10,6+v,M2);mo_p(o,-14,-17-v,9,4,M2);mo_p(o,-18,-19-v,7,3,M2);
 mo_p(o,-18,-5,7,4,D1);mo_p(o,-22,-3,5,4,D1);mo_p(o,-26,-1,5,3,D1);mo_p(o,-28,-4,2,5,D1);mo_p(o,-29,-6,4,2,BN);mo_p(o,-28,-8,2,2,BN);
 mo_p(o,-16,-7,1,2,BN);
 mo_p(o,-5-la,3,3,4,D3);mo_p(o,7+la,2,3,5,D3);
 mo_p(o,-13,-8+b,22,10,D1);mo_p(o,-11,-9+b,17,13,D1);
 mo_p(o,5,-13+b,7,8,D1);mo_p(o,8,-18+b,5,7,D1);
 mo_p(o,9,-23+b,9,6,D1);mo_p(o,17,-21+b,6,4,D1);mo_p(o,12,jy,9,2,D3);
 mo_p(o,8,-25+b,3,2,BN);mo_p(o,6,-27+b,3,2,BN);mo_p(o,13,-25+b,2,2,BN);
 mo_p(o,-11,-2+b,6,6,D1);mo_p(o,-10+la,5-(f==1),6,2,D1);mo_p(o,-4+la,6-(f==1),2,1,BN);
 mo_p(o,3-la,1,4,4,D1);mo_p(o,3-la,5-(f==3),6,2,D1);mo_p(o,9-la,6-(f==3),2,1,BN);
 mo_p(o,-6,-11-u,10,6+u,M1);mo_p(o,-11,-14-u,9,4,M1);mo_p(o,-15,-16-u,7,3,M1);mo_p(o,-16,-18-u,1,2,BN);
 if(o)return;
 mo_R(-18,-5,7,1,D2);
 mo_R(-12,-8+b,6,1,D2);mo_R(-13,-1+b,3,3,D3);mo_R(-10,-2+b,4,1,D2);mo_R(3-la,1,1,4,D2);
 mo_R(-5,-1+b,8,5,Y1);mo_R(-4,-2+b,6,1,Y1);mo_R(-5,1+b,8,1,Y2);mo_R(-5,3+b,8,1,Y2);mo_R(-5,-1+b,1,5,Y2);
 mo_R(6,-6+b,3,7,Y1);mo_R(6,-4+b,3,1,Y2);mo_R(6,-1+b,3,1,Y2);
 mo_R(9,-12+b,3,7,Y1);mo_R(9,-10+b,3,1,Y2);mo_R(9,-7+b,3,1,Y2);mo_R(11,-17+b,2,5,Y1);mo_R(11,-15+b,2,1,Y2);
 mo_R(10,-23+b,7,1,D2);mo_R(17,-21+b,5,1,D2);mo_R(14,-21+b,2,2,'#ffd23a');mo_R(15,-21+b,1,2,MO_O);mo_R(13,-22+b,4,1,D3);mo_R(21,-20+b,1,1,D3);
 mo_R(18,jy-1,1,1,BN);mo_R(20,jy-1,1,1,BN);if(a)mo_R(19,-17+b,1,1,BN);
 mo_R(-15,-16-u,7,1,D2);mo_R(-8,-14-u,6,1,D2);mo_R(-2,-11-u,6,1,D2);
 mo_R(-12,-15-u,1,4,D3);mo_R(-7,-13-u,1,3,D3);mo_R(-2,-10-u,1,4+u,D3);
 if(a){
  const fl=Math.floor(t*16)&1,y=-17+b;
  mo_R(23,y-1,3,4,'#c8421c');mo_R(26,y-2,4,6,'#c8421c');mo_R(30,y-3,4-fl,8,'#c8421c');mo_R(34-fl,y-2+fl,2,5,'#7a1f10');
  mo_R(21,y,6,2,'#ff7a2a');mo_R(27,y-1,4,4,'#ff7a2a');mo_R(31,y-2+fl,2,5,'#ff7a2a');
  mo_R(21,y,7,1+fl,'#ffb347');mo_R(28,y,3,2,'#ffb347');
 }
}
// ---------- v0.10 the Undercroft: drawMon keys wisp, mimic, boneguard, ledgerkeeper (facing right, feet at y 6, like the others) ----------
// Hush wisp: a teardrop of pale dusk smoke round a heart of lantern glass, floating a hand above the floor, its tip flickering and a
// smoke tail curling down behind it; it stretches forward and its heart burns white to strike
function mo_wisp(o,m,f,a,b,t){
 const W=MO_W,y=-11-Math.round(Math.sin(t*2.6+(m.hx||0)*.1)*1.5),w=Math.floor(t*7+(m.hy||0))&3,e=a?1:0,tw=w&1,tv=w>>1,fl=tw?1:-1;
 mo_p(o,-7,y+2,4,3,W.L);mo_p(o,-10+tw,y+5+tv,3,2,W.L);mo_p(o,-11+tw,y+8,1,1,W.L); // smoke tail puffing down behind
 mo_p(o,-3,y-3,7+e,7,W.L);mo_p(o,-4,y-2,9+e,5,W.L);mo_p(o,-2,y-4,5+e,9,W.L); // round body
 mo_p(o,-1,y-6,3,2,W.L);mo_p(o,(fl>0?0:-1),y-8,2,2,W.L); // flickering tip
 if(o)return;
 mo_R(-2,y-4,3,1,W.RM);mo_R(-3,y-3,2,2,W.RM);mo_R(-4,y-2,1,3,W.RM);mo_R(-1,y-6,1,2,W.RM);mo_R(-2,y-3,1,1,'#c9bff0');mo_R(-7,y+2,2,1,W.RM);mo_R(-10+tw,y+5+tv,1,1,W.RM);
 mo_R(3+e,y-1,1,4,W.B);mo_R(-1,y+4,5,1,W.B);mo_R(2,y+3,2+e,1,W.B);mo_R(-6,y+4,3,1,W.B);mo_R(-9+tw,y+6+tv,2,1,W.B);
 const g=ctx.globalAlpha;ctx.globalAlpha=g*.45;mo_R(-1,y-2,5,5,W.G2);mo_R(-2,y-1,7,3,W.G1);ctx.globalAlpha=g;
 mo_R(0,y,3,1,W.G1);mo_R(1,y-1,1,3,W.G1);mo_R(1,y,1,1,a?W.HOT:W.G3); // the glass heart
 if(a){const k=Math.floor(t*12)&1;mo_R(7,y,2+k,1,W.G3);mo_R(5,y-5+k,1,1,W.G2);mo_R(5,y+4-k,1,1,W.G3);mo_R(-3,y-7,1,1,W.G2)}
 lights.push([m.x,m.y+y*m.k]);
}
// Lantern mimic: an iron floor lantern with amber panes, until it wakes: then it stands on four iron legs, the panes become a grin and
// a flame eye, and to strike it flips its cap open on a row of teeth and lashes out a tongue of flame
function mo_mimic(o,m,f,a,b,t){
 const W=MO_W,aw=a||m.ch||m.aggro>0,I='#4a4552',IL='#7a7484',ID='#2e2a33',hop=aw?b:0,y=-hop,cap=a?-4:0;
 if(aw){const l1=f===1?1:0,l3=f===3?1:0;mo_p(o,-5,0+y,1,4+hop-l1,ID);mo_p(o,-6,3+hop-l1,2,1,ID);mo_p(o,-2,1+y,1,4+hop-l3,ID);mo_p(o,3,1+y,1,4+hop-l1,ID);mo_p(o,4,0+y,1,4+hop-l3,ID);mo_p(o,5,3+hop-l3,2,1,ID)}
 mo_p(o,-5,-1+y,11,2,I); // base
 mo_p(o,-4,-11+y,9,10,I); // cage
 mo_p(o,-3,-13+y+cap,7,2,I);mo_p(o,-2,-14+y+cap,5,1,I);mo_p(o,0,-16+y+cap,1,2,I);mo_p(o,-1,-17+y+cap,3,1,I); // cap and ring
 if(a){mo_p(o,5,-9+y,4,2,'#c8421c');mo_p(o,9,-10+y,3,2,'#ff7a2a');mo_p(o,12,-11+y,2,1,'#ffb347')} // flame tongue
 if(o)return;
 mo_R(-5,-1+y,11,1,IL);mo_R(-4,-11+y,9,1,IL);mo_R(-4,-11+y,1,10,IL);mo_R(4,-10+y,1,9,ID);mo_R(-3,-13+y+cap,5,1,IL);mo_R(-1,-17+y+cap,2,1,IL);
 const L=aw?W.G2:W.G1;
 mo_R(-3,-10+y,3,8,L);mo_R(1,-10+y,3,8,L);mo_R(0,-10+y,1,8,ID);mo_R(-3,-10+y,1,3,W.G3);mo_R(1,-10+y,1,2,W.G3);mo_R(-3,-3+y,7,1,W.G0);
 if(aw){mo_R(2,-9+y,2,2,MO_O);mo_R(2,-9+y,1,1,Math.floor(t*6)&1?W.HOT:W.G3); // flame eye in the near pane
  mo_R(-3,-6+y,7,2,MO_O);for(let i=-3;i<4;i+=2)mo_R(i,-6+y,1,1,'#efe6cc');mo_R(-2,-5+y,1,1,'#efe6cc');mo_R(2,-5+y,1,1,'#efe6cc')} // grin across the panes
 if(a){mo_R(-3,-12+y,7,1,MO_O);for(let i=-3;i<4;i+=2)mo_R(i,-12+y,1,1,'#efe6cc');mo_R(9,-10+y,2,1,W.G2)}
 const g=ctx.globalAlpha;ctx.globalAlpha=g*.22;mo_R(-6,-12+y,13,12,W.G2);ctx.globalAlpha=g;
 lights.push([m.x,m.y+(-7+y)*m.k]);
}
// Boneguard: a skeleton of the fifth watch still at its post: kettle helm, faded watch tabard with the gold lantern, a tower shield on its back
// arm and a halberd with the watch lantern hanging from its hook; lantern light burns in its eye sockets. It chops the halberd down to strike.
function mo_boneguard(o,m,f,a,b,t){
 const la=f==1?1:f==3?-1:0,B1='#e8e4d4',B3='#b9b39e',I='#5a5560',IL='#7f7a88',ID='#36323c',TB='#3b4a6b',TL='#52638a',TD='#2a3550',W=MO_W;
 mo_p(o,-11,-13+b,6,13,'#6b4420'); // tower shield on the far arm
 mo_p(o,-3-la,1,2,5-(f==3),B3);mo_p(o,-4-la,5-(f==3),4,2,ID); // far leg, iron boot
 mo_p(o,1+la,1,2,5-(f==1),B1);mo_p(o,1+la,5-(f==1),4,2,I); // near leg
 mo_p(o,-4,-9+b,9,10,TB);mo_p(o,-5,-9+b,11,3,I); // tabard, pauldrons
 mo_p(o,-2,-15+b,6,6,B1);mo_p(o,-1,-10+b,4,2,B1); // skull, jaw
 mo_p(o,-4,-15+b,10,1,ID);mo_p(o,-2,-18+b,6,3,I); // kettle helm
 if(a){mo_p(o,-2,-7+b,19,2,'#6b4420');mo_p(o,13,-12+b,4,5,'#aeb8d3');mo_p(o,12,-5+b,3,3,'#aeb8d3');mo_p(o,4,-8+b,3,3,B1)} // halberd chopped level
 else{mo_p(o,7,-19+b,2,26,'#6b4420');mo_p(o,9,-17+b,4,6,'#aeb8d3');mo_p(o,7,-22+b,1,3,'#c9d1e6');mo_p(o,3,-12+b,3,3,ID);mo_p(o,5,-8+b,3,3,B1)} // halberd upright, lantern on the hook, hand
 if(o)return;
 mo_R(-10,-12+b,4,11,'#8a5a2b');mo_R(-10,-12+b,4,1,'#a8743c');mo_R(-11,-13+b,6,1,IL);mo_R(-11,-1+b,6,1,ID);mo_R(-9,-9+b,2,4,'#f5b942');mo_R(-9,-9+b,2,1,'#ffd97a'); // shield face, its lantern
 mo_R(-4,-9+b,9,10,TB);mo_R(-4,-6+b,1,7,TL);mo_R(3,-6+b,2,7,TD);mo_R(-4,0+b,2,1,TD);mo_R(1,0+b,2,1,TD);mo_R(-1,1+b,2,1,TD); // tabard, ragged hem
 mo_R(0,-6+b,2,3,'#f5b942');mo_R(0,-6+b,1,1,'#ffd97a');mo_R(0,-3+b,2,1,'#c08a2e');mo_R(-4,-2+b,9,1,'#4a2f17');mo_R(0,-2+b,1,1,'#f5b942');
 mo_R(-5,-9+b,11,1,IL);mo_R(-5,-7+b,11,1,ID);
 mo_R(-2,-15+b,6,1,ID);mo_R(-1,-14+b,2,2,MO_O);mo_R(2,-14+b,2,2,MO_O);mo_R(-1,-14+b,1,1,W.G2);mo_R(2,-14+b,1,1,W.G2); // sockets, lantern light inside
 mo_R(0,-12+b,1,1,MO_O);mo_R(-1,-10+b,4,1,B3);mo_R(0,-9+b,1,1,MO_O);mo_R(2,-9+b,1,1,MO_O);mo_R(4,-14+b,1,4,B3);
 mo_R(-4,-15+b,10,1,I);mo_R(-2,-18+b,6,1,IL);mo_R(-2,-17+b,1,2,IL);mo_R(3,-17+b,1,2,ID);mo_R(1,-17+b,1,1,ID); // helm with a dent
 if(a){mo_R(-2,-7+b,19,1,'#8a5a2b');mo_R(13,-12+b,4,1,'#eef1f8');mo_R(13,-11+b,1,4,'#eef1f8');mo_R(16,-11+b,1,4,'#7f8bad')}
 else{mo_R(7,-19+b,1,26,'#8a5a2b');mo_R(9,-17+b,4,1,'#eef1f8');mo_R(9,-16+b,1,5,'#eef1f8');mo_R(12,-16+b,1,5,'#7f8bad');
  mo_R(3,-12+b,3,3,W.G1);mo_R(4,-11+b,1,1,W.G3);mo_R(4,-13+b,1,1,ID);lights.push([m.x+(m.dir<0?-5:5)*m.k,m.y+(-11+b)*m.k])}
}
// The Ledger Keeper (mini-boss, 32x32): the old clerk of the fifth watch, stooped in a hooded robe of shingled ledger pages lit from within
// by lamplight; a long paper nose, brass spectacles over two lamp-flame eyes, the great ledger open in one hand and a quill raised in the
// other, loose pages circling. Phase 2 (m.phase 2, or under half health): the pages scorch and tear, lamplight breaks through the seams,
// the eyes burn white, embers lift off the hood and the pages fly faster.
const MO_LP=['#f6e4b8','#d3ae72','#9c713c','#63401f','#22163a']; // v0.12: richer parchment (lit, base, shade, seam) and an indigo ink, so he no longer washes out
function mo_lk_pages(o,t,sp,n,h,front){ // circling pages: behind the body when the orbit is on its far side
 for(let i=0;i<n;i++){const ph=t*sp+i*6.283/n,z=Math.sin(ph);if(front!==z>=0)continue;const px=Math.round(Math.cos(ph)*16)-1,py=Math.round(z*5)-12+h;
  mo_p(o,px,py,3,2,front?MO_LP[0]:MO_LP[2]);if(!o)mo_R(px,py+1,2,1,MO_LP[4])}
}
function mo_ledgerkeeper(o,m,f,a,b,t){
 const W=MO_W,P=MO_LP,p2=m.phase===2||m.hp<m.t.hp*.5,h=Math.round(Math.sin(t*1.8)*1.5)-(p2?2:0),sp=p2?2.6:1.2,n=p2?5:3,q=a?2:0,Q='#2e2a33';
 mo_lk_pages(o,t,sp,n,h,false);
 mo_p(o,-11,-14+h,3,7,P[2]);mo_p(o,-11,-25+h-q*2,2,11,Q);mo_p(o,-12,-27+h-q*2,1,3,Q); // far sleeve, quill (raised higher to strike)
 mo_p(o,-6,-15+h,13,6,P[1]);mo_p(o,-8,-9+h,17,6,P[1]);mo_p(o,-10,-3+h,21,5,P[1]);mo_p(o,-11,2+h,23,2,P[1]); // robe, widening in tiers
 mo_p(o,-2,-25+h,6,1,P[1]);mo_p(o,-4,-24+h,9,1,P[1]);mo_p(o,-5,-23+h,11,8,P[1]);mo_p(o,-8,-22+h,3,2,P[1]);mo_p(o,6,-18+h,2,1,P[1]); // hood, tip, nose
 mo_p(o,5,-13+h,4,5,P[1]);mo_p(o,7,-14+h-q,11+q,8+q,'#6b2a24'); // near sleeve, the great ledger (snapped wide to strike)
 if(o){mo_lk_pages(o,t,sp,n,h,true);return}
 mo_R(-11,-14+h,1,7,P[0]);mo_R(-11,-25+h-q*2,1,11,'#5a5560');mo_R(-11,-14+h-q*2,2,1,'#c08a2e');
 // shingled pages: each tier lit on the left, shaded on the right, its lower edge in shadow, page seams and ruled ink lines
 mo_R(-6,-15+h,2,6,P[0]);mo_R(-8,-9+h,2,6,P[0]);mo_R(-10,-3+h,2,5,P[0]);mo_R(4,-15+h,3,6,P[2]);mo_R(5,-9+h,4,6,P[2]);mo_R(7,-3+h,4,5,P[2]);
 mo_R(-6,-10+h,13,1,P[3]);mo_R(-8,-4+h,17,1,P[3]);mo_R(-10,1+h,21,1,P[3]);
 mo_R(-2,-15+h,1,5,P[3]);mo_R(2,-9+h,1,5,P[3]);mo_R(-4,-9+h,1,5,P[3]);mo_R(-6,-3+h,1,4,P[3]);mo_R(0,-3+h,1,4,P[3]);mo_R(5,-3+h,1,4,P[3]);
 mo_R(-4,-13+h,3,1,P[4]);mo_R(0,-12+h,3,1,P[4]);mo_R(-6,-7+h,3,1,P[4]);mo_R(3,-6+h,2,1,P[4]);mo_R(-8,-1+h,4,1,P[4]);mo_R(2,0+h,3,1,P[4]);
 for(let i=-11;i<12;i+=4)mo_R(i+(i&4?1:0),4+h,2,1,p2?'#5a3a22':P[3]);mo_R(-11,3+h,23,1,p2?'#8a5a2b':P[2]); // hem with page tips (scorched in phase 2)
 const g=ctx.globalAlpha;ctx.globalAlpha=g*(p2?.22:.14);mo_R(-4,-14+h,9,14,W.G2);mo_R(-7,-7+h,15,7,W.G1);ctx.globalAlpha=g; // lamplight through the paper
 if(p2){const k=Math.floor(t*10)&1;mo_R(-1,-14+h,1,5,W.G3);mo_R(0,-10+h,1,3,W.G2);mo_R(3,-8+h,1,4,W.G3);mo_R(4,-4+h,2,1,W.HOT);mo_R(-5,-6+h,1,4,W.G2);mo_R(-3,-1+h,2,1,k?W.HOT:W.G3);
  mo_R(-6+k,-27+h,1,2,'#ff7a2a');mo_R(-3-k,-28+h,1,2,'#ffb347');mo_R(0,-27+h+k,1,1,'#ff7a2a')}
 // hood: lit crown and back, the face in shadow, a long paper nose, brass spectacles over two lamp-flame eyes
 mo_R(-2,-25+h,5,1,P[0]);mo_R(-4,-24+h,5,1,P[0]);mo_R(-5,-23+h,2,7,P[0]);mo_R(-8,-22+h,2,1,P[0]);mo_R(-5,-16+h,11,1,P[3]);mo_R(-3,-22+h,1,6,P[2]);
 mo_R(0,-22+h,6,6,W.LD);mo_R(0,-22+h,6,1,'#2a1a10');mo_R(6,-18+h,2,1,P[2]);mo_R(5,-17+h,1,1,P[3]);
 const E=p2||a?W.HOT:W.G2;mo_R(0,-20+h,2,2,'#c08a2e');mo_R(3,-20+h,2,2,'#c08a2e');mo_R(2,-20+h,1,1,'#c08a2e');mo_R(1,-20+h,1,1,E);mo_R(4,-20+h,1,1,E);mo_R(0,-19+h,1,1,W.G0);mo_R(3,-19+h,1,1,W.G0);
 // the ledger: oxblood covers, gold corners, ruled pages glowing
 mo_R(5,-13+h,1,5,P[0]);mo_R(8,-13+h-q,9+q,6+q,P[0]);mo_R(12+(q>>1),-13+h-q,1,6+q,P[3]);mo_R(9,-12+h-q,2,1,P[4]);mo_R(9,-10+h-q,3,1,P[4]);mo_R(14+q,-12+h-q,2,1,P[4]);mo_R(14+q,-10+h-q,2,1,P[4]);
 mo_R(7,-14+h-q,1,1,'#f5b942');mo_R(17+q,-14+h-q,1,1,'#f5b942');mo_R(7,-7+h,1,1,'#f5b942');mo_R(17+q,-7+h,1,1,'#f5b942');mo_R(8,-7+h,9+q,1,'#4a1c18');
 if(a)for(let i=0;i<3;i++){const ph=(t*3+i/3)%1,X=19+Math.round(ph*12);mo_R(X,-15+i*3+h,3,2,MO_O);mo_R(X,-15+i*3+h,2,1,P[0])} // pages flung out
 mo_lk_pages(0,t,sp,n,h,true);
 lights.push([m.x+(m.dir<0?-12:12)*m.k,m.y+(-10+h)*m.k]);if(p2)lights.push([m.x,m.y+(-4+h)*m.k]); // v0.12: the glow sits on the open ledger, not over his whole robe
}
const MO_FN={goblin:mo_goblin,wolf:mo_wolf,spider:mo_spider,skeleton:mo_skeleton,ogre:mo_ogre,dragon:mo_dragon,wisp:mo_wisp,mimic:mo_mimic,boneguard:mo_boneguard,ledgerkeeper:mo_ledgerkeeper};
function drawMon(m,t,aggro){
 // bob: the 2-frame idle breath, its phase set by the home spot so a pack does not breathe in step; hk 1..0 is the hit flash fading
 const b=m.base,f=Math.floor(m.wt)%4,a=m.cd>0.8,bob=Math.floor(t*2.5+(m.hx||0)*.05+(m.hy||0)*.09)&1,fn=MO_FN[b],sw=MO_SW[b],hk=m.fl>0?Math.min(1,m.fl/.2):0;
 ctx.save();ctx.translate(Math.round(m.x),Math.round(m.y));ctx.scale(m.k*(m.dir<0?-1:1),m.k);
 if(aggro){const e=(sw||8)+3+(Math.floor(t*4)&1),sy=b==='spider'?4:6;R(3-e,sy-2,e*2-6,1,MO_AG);R(1-e,sy-1,e*2-2,1,MO_AG);R(-e,sy,e*2,2,MO_AG);R(1-e,sy+2,e*2-2,1,MO_AG);R(3-e,sy+3,e*2-6,1,MO_AG)}
 if(sw){const sy=b==='spider'?4:6,g=b==='goblin',c=g?'#00000080':'#00000055';if(g)R(-sw-1,sy-1,sw*2+2,1,'#00000044');R(-sw-g,sy,sw*2+2*g,1,c);R(1-sw,sy+1,sw*2-2,1,c)} // goblins get a darker, wider shadow to stand off the grass
 if(a)ctx.translate(2,0);
 MO_T=Math.ceil(hk*4);MO_OUT=MO_OC[b]||MO_O;
 if(fn){if(hk>.3)fn(2,m,f,a,bob,t);fn(1,m,f,a,bob,t);fn(0,m,f,a,bob,t)}
 else if(b==='knight')mo_knight(m,f,a,t,hk);
 MO_T=0;MO_OUT=MO_O;
 ctx.restore();
 if(m.hp<m.t.hp||m.boss){
  const w=12*m.k,bx=Math.round(m.x-w/2),by=Math.round(m.y)-(MON_H[b]||15)*m.k-(m.boss?7:5),fw=Math.max(0,Math.min(w,Math.ceil(w*m.hp/m.t.hp)));
  if(m.boss){R(bx-2,by-2,w+4,7,MO_O);R(bx-1,by-1,w+2,5,'#f5b942');R(bx-1,by+3,w+2,1,'#c08a2e');R(bx,by,w,3,'#3a1418');R(bx,by,fw,3,'#d9342b');R(bx,by,fw,1,'#ff7a6a')}
  else{R(bx-1,by-1,w+2,4,MO_O);R(bx,by,w,2,'#3a1418');R(bx,by,fw,2,'#d9342b');R(bx,by,fw,1,'#ff7a6a')}
 }
}

// ---------- v0.7 Raid Night: the Hush Wyrm and its Hush Moths (origin top-left, like the other contract sprites) ----------
// The Hush Wyrm is a lantern that grew a body of dusk smoke: a coil of smoke lying on the ground, a neck rearing out of it, a ridge of
// amber lantern-glass panes down its spine and a glass-capped head with a flame for an eye. Drawn facing right in a 64x40 box, mirrored for left.
const MO_W={S:'#241c3a',B:'#41355f',L:'#5e5088',RM:'#8a7cb8',BE:'#7a5878',LD:'#1e1630',G0:'#9a5a1c',G1:'#e8942c',G2:'#ffc95a',G3:'#fff1c2',HOT:'#ffffff'};
// spine from the tail tip (behind the coil) round the coil and up the neck: x, y, radius, sway weight
const MO_WK=[37,21,2,0, 28,20,3,0, 17,21,4,0, 9,25,5,0, 8,31,5,0, 14,36,6,0, 25,37,6,0, 36,36,6,0, 43,31,5,.3, 46,23,5,.7, 48,15,4,1.1, 50,9,4,1.5];
const MO_WS=new Float32Array(48*4); // samples: x, y, r, side (+1 spine up/back)
function mo_disc(cx,cy,r,c){if(r<2)R(cx-1,cy-1,2,2,c);else{R(cx-r,cy-r+1,2*r,2*r-2,c);R(cx-r+1,cy-r,2*r-2,2*r,c)}}
function hushWyrm(x,y,t,phase,face){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const left=face==='left'||face<0,p2=phase===2,W=MO_W,K=MO_WK,nk=K.length>>2,G=p2?W.G2:W.G1;
 const LX=lx=>left?x+64-lx:x+lx; // local x -> world x for lights
 ctx.save();ctx.translate(left?x+64:x,y);if(left)ctx.scale(-1,1);
 R(2,35,54,2,'#00000044');R(5,37,48,2,'#00000044');R(9,39,40,1,'#00000033'); // ground shadow under the coil
 // Catmull-Rom through the spine points (the neck sways, the tail tip flicks), 3 samples per span
 let n=0;const px=i=>{const j=Math.max(0,Math.min(nk-1,i));return K[j*4]+Math.sin(t*1.6-j*.7)*K[j*4+3]},py=i=>{const j=Math.max(0,Math.min(nk-1,i));return K[j*4+1]+(j===0?Math.round(Math.sin(t*2.4)):j>nk-4?Math.round(Math.sin(t*1.6-1)*(j-nk+4)*.5):0)};
 for(let i=0;i<nk-1;i++)for(let k=0;k<3;k++){const u=k/3,u2=u*u,u3=u2*u,
   cr=(a,b,c,d)=>.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u2+(3*b-a-3*c+d)*u3);
  MO_WS[n*4]=Math.round(cr(px(i-1),px(i),px(i+1),px(i+2)));MO_WS[n*4+1]=Math.round(cr(py(i-1),py(i),py(i+1),py(i+2)));
  MO_WS[n*4+2]=Math.round(K[i*4+2]+(K[i*4+6]-K[i*4+2])*u);n++}
 MO_WS[n*4]=Math.round(px(nk-1));MO_WS[n*4+1]=Math.round(py(nk-1));MO_WS[n*4+2]=K[nk*4-2];n++;
 // tube: outline, shadow, body, lit top-left
 for(let i=0;i<n;i++)mo_disc(MO_WS[i*4],MO_WS[i*4+1],MO_WS[i*4+2]+1,MO_O);
 for(let i=0;i<n;i++)mo_disc(MO_WS[i*4],MO_WS[i*4+1],MO_WS[i*4+2],W.S);
 for(let i=0;i<n;i++)mo_disc(MO_WS[i*4]-1,MO_WS[i*4+1]-1,MO_WS[i*4+2]-1,W.B);
 for(let i=0;i<n;i++){const r=MO_WS[i*4+2]-3;if(r>0)mo_disc(MO_WS[i*4]-2,MO_WS[i*4+1]-2,r,W.L)}
 // ground smoke pooling round the coil, drifting slowly
 for(let i=0;i<5;i++){const ph=(t*.25+i*.2)%1,sx=(4+i*11+ph*6)|0;R(sx,37-(i&1),4,2,W.RM+(ph<.5?'66':'33'))}
 // lantern-glass ridge down the spine (the top of the coil, the back of the neck), dusk-rose belly on the far side, smoke tufts lifting off
 for(let i=1;i<n-1;i++){
  let tx=MO_WS[i*4+4]-MO_WS[i*4-4],ty=MO_WS[i*4+5]-MO_WS[i*4-3];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
  let nx=-ty,ny=tx;if(ny>.3||(ny>=-.3&&nx>0)){nx=-nx;ny=-ny}
  const r=MO_WS[i*4+2],cx=MO_WS[i*4],cy=MO_WS[i*4+1];if(r<3)continue;
  if(r>=5)R(Math.round(cx-nx*(r-2))-1,Math.round(cy-ny*(r-2))-1,2,2,W.BE);
  const gx=Math.round(cx+nx*(r-2))-1,gy=Math.round(cy+ny*(r-2))-1;
  R(gx-1,gy-1,4,4,W.LD);R(gx,gy,2,2,i&1?W.G0:G);if(i%3===0)R(gx,gy,1,1,p2||(i*5+Math.floor(t*4))%13===0?W.HOT:W.G3);
  if(i%4===1){const ph=(t*.7+i*.37)%1;R(Math.round(cx+nx*(r+2)),Math.round(cy+ny*(r+2)-ph*5),2,1,W.RM+(ph<.5?'99':'44'))}
 }
 // phase 2: the glass has cracked and light leaks through seams in the smoke
 if(p2)for(let i=6;i<n-3;i+=5){const cx=MO_WS[i*4],cy=MO_WS[i*4+1],f=(i+Math.floor(t*8))&1;
  R(cx-3,cy-1,2,1,W.G1);R(cx-1,cy,2,1,W.G2);R(cx,cy+1,1,2,W.G3);R(cx+1,cy+3,2,1,W.G2);R(cx+1+f,cy+2,1,1,W.HOT)}
 if(p2)for(let i=0;i<4;i++){const ph=(t*.8+i*.25)%1,j=(6+i*9)*4;R(MO_WS[j]+((i*3+Math.floor(t*3))%5)-2,Math.round(MO_WS[j+1]-MO_WS[j+2]-2-ph*12),1,1,ph<.5?W.G3:W.G1)} // embers rising
 // head: a smoke skull with an iron lantern ring on its crown, glass panes down its brow and a flame for an eye; the jaw breathes embers
 const hx=MO_WS[n*4-4]-5,hy=MO_WS[n*4-3]-7,jaw=Math.sin(t*1.6-.5)>.2?1:0,fl=Math.floor(t*6)&1,I='#8a7c84';
 for(let o=1;o>=0;o--){
  mo_p(o,hx+1,hy-4,6,1,I);mo_p(o,hx+1,hy-3,1,3,I);mo_p(o,hx+6,hy-3,1,3,I);           // crown ring
  mo_p(o,hx-4,hy+4,4,2,W.S);mo_p(o,hx-6,hy+7,4,2,W.S);                                 // smoke frills
  mo_p(o,hx+1,hy+12+jaw,12,2,W.S);mo_p(o,hx+12,hy+11+jaw,3,1,W.S);                    // lower jaw
  mo_p(o,hx,hy+4,13,7,W.B);mo_p(o,hx+1,hy+2,11,10,W.B);mo_p(o,hx+3,hy+1,7,1,W.B);mo_p(o,hx+11,hy+5,5,6,W.B);mo_p(o,hx+16,hy+6,2,4,W.B); // skull, snout
 }
 R(hx+1,hy-4,6,1,'#b5a9b0');R(hx+3,hy+1,7,1,W.L);R(hx+1,hy+2,2,1,W.L);R(hx,hy+4,1,4,W.L);R(hx+11,hy+5,5,1,W.L);R(hx+16,hy+6,1,1,W.L);
 R(hx+1,hy+9,12,3,W.S);R(hx+11,hy+9,7,1,W.S);R(hx+17,hy+7,1,1,MO_O);
 R(hx+2,hy+2,10,3,W.LD);R(hx+3,hy+2,2,2,G);R(hx+6,hy+2,2,2,W.G0);R(hx+9,hy+2,2,2,G);R(hx+3,hy+2,1,1,W.G3);R(hx+9,hy+2,1,1,p2?W.HOT:W.G3); // brow glass
 R(hx+8,hy+5,5,4,MO_O);R(hx+9,hy+6,3,2,p2?W.G3:W.G2);R(hx+9,hy+6,1,1,p2||fl?W.HOT:W.G3);R(hx+11,hy+6,1,2,p2?W.G2:W.G1); // flame eye
 R(hx+2,hy+12,12,1,jaw?W.G1:W.LD);if(jaw)R(hx+6,hy+12,4,1,fl?W.G2:W.G3);R(hx+13,hy+11,2,1,'#efe6cc');
 // smoke streaming off the frills and the mouth, drifting up and fading
 for(let i=0;i<4;i++){const ph=(t*.5+i/4)%1,sx=(i<2?hx-7-ph*7:hx+14+ph*4)|0,sy=(i<2?hy+4+i*3-ph*5:hy+11-ph*8)|0,sz=ph<.5?2:1;
  R(sx,sy,sz+1,sz,ph<.6?W.RM+'aa':W.RM+'55')}
 ctx.restore();
 lights.push([LX(hx+9),y+hy+6]);lights.push([LX(20),y+24]);lights.push([LX(38),y+34]);if(p2)lights.push([LX(8),y+30]);
}
// Hush Moth, 10x8: smoke wings with a lantern eye-spot, flapping in four frames around a glowing body; left wing rects per frame, mirrored
const MO_MW=[2,0,2,3, 2,3,2,2, 0,1,4,2, 1,3,3,2, 0,3,4,2, 2,5,2,1],MO_MF=[0,1,2,1];
function hushMoth(x,y,t){
 x=Math.round(x);y=Math.round(y);t=t||0;
 const f=MO_MF[Math.floor(t*14)&3],b=Math.sin(t*5)>0?1:0,W=MO_W,q=f*8;
 R(x+3,y+7,4,1,'#00000044');
 ctx.save();ctx.translate(x,y-b);
 for(let o=1;o>=0;o--){
  for(let m=0;m<2;m++){const fx=MO_MW[q],hx=MO_MW[q+4];
   mo_p(o,m?10-hx-MO_MW[q+6]:hx,MO_MW[q+5],MO_MW[q+6],MO_MW[q+7],'#6e6098');
   mo_p(o,m?10-fx-MO_MW[q+2]:fx,MO_MW[q+1],MO_MW[q+2],MO_MW[q+3],W.RM)}
  mo_p(o,4,0,2,6,W.LD);
 }
 for(let m=0;m<2;m++){const fx=MO_MW[q],w=MO_MW[q+2],px=m?10-fx-w:fx;R(m?px+w-1:px,MO_MW[q+1],1,1,'#d8d0f0');R(px+(w>>1)-(m?0:1)+(m?0:1)*0,MO_MW[q+1]+(MO_MW[q+3]>2?1:0),1,1,W.G2)}
 R(4,2,2,3,W.G1);R(4,3,1,1,W.G3);
 ctx.restore();
 lights.push([x+5,y+3]);
}
