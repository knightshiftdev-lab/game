// v0.14 the map (map agent M). drawMaps() draws the minimap every frame and the world map while showMap is on.
// The world is painted once (lazily, chart()) into an offscreen parchment chart at 2 px per tile, plus a 1 px copy for zoomed-out views;
// a frame only blits it, lays the fog over it and draws icons and labels. Fog of war (16×16-tile chunks) and up to 8 pins live in
// localStorage per player (ks-fog-<id>, ks-pins-<id>), never in the db. window.KSMAP holds read-outs for tools/map_test.py.
let mapPtr=null; // the pointer over the open world map, canvas px: its tooltip
const drawMaps=(()=>{
const K=2,FW=W>>4,FH=H>>4,INK='#2b1d10',HALO='rgba(244,234,206,.92)',TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,now=()=>performance.now();
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const font=(px,w,f)=>`${w||'bold'} ${Math.round(px)}px ${f||'"Alegreya Sans",sans-serif'}`;

// ---------- the chart, painted once ----------
let CH=null,chartMs=0,gen=null;
const step=()=>{const t=now();gen=gen||build();const d=gen.next().done;chartMs+=now()-t;return d};
function chart(){while(!CH)step();return CH} // the whole chart now; at load it is painted a stage per idle moment instead (prebuild)
const RC=[[228,210,158],[220,216,164],[196,202,142],[204,208,150],[172,176,130],[188,194,152],[210,198,170],[208,196,166],[190,166,142],[196,150,122],[243,240,230],[238,216,160]]; // land per region id
function* build(){const N=W*H,D=new Uint16Array(N),wet=new Uint8Array(N),R=new Uint16Array(N),HB=new Uint16Array(N);
 // one read of the tiles: water, land per fog chunk, trees per 5×5 patch, and road runs (rows directly, columns through a start kept per column)
 const LC=new Uint8Array(FW*FH),TC=new Uint8Array((W/5)*(H/5)),seg=[],vr=new Int32Array(W).fill(-1);
 for(let y=0;y<=H;y++){const r=map[y],o=y*W,lo=(y>>4)*FW,to=((y/5)|0)*(W/5);let a=-1;
  for(let x=0;x<=W;x++){const v=r&&x<W?r[x]:0,rd=v===4||v===5;
   if(rd&&a<0)a=x;else if(!rd&&a>=0){if(x-a>=3)seg.push(a,y+.5,x,y+.5);a=-1}
   if(x===W||!r)continue;if(rd){if(vr[x]<0)vr[x]=y}else if(vr[x]>=0){if(y-vr[x]>=3)seg.push(x+.5,vr[x],x+.5,y);vr[x]=-1}
   if(v===3||v===5||y<3||x<3||y>=H-3||x>=W-3)wet[o+x]=1;else LC[lo+(x>>4)]=1; /* the outermost tiles are open sea on the chart: world gen leaves odd one-tile land on row 1 */if(v===1||v===11)TC[to+((x/5)|0)]++}
  if(!r)for(let x=0;x<W;x++)if(vr[x]>=0){if(y-vr[x]>=3)seg.push(x+.5,vr[x],x+.5,y);vr[x]=-1}}
 // D: chamfer distance (3 per tile) to the shore, on both sides of it
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const w=wet[i];D[i]=x&&wet[i-1]!==w||x<W-1&&wet[i+1]!==w||y&&wet[i-W]!==w||y<H-1&&wet[i+W]!==w?0:999}
 for(let y=1;y<H;y++)for(let x=1,i=y*W+1;x<W-1;x++,i++){let d=D[i];if(!d)continue;const a=D[i-1]+3,b=D[i-W]+3,c=D[i-W-1]+4,e=D[i-W+1]+4;if(a<d)d=a;if(b<d)d=b;if(c<d)d=c;if(e<d)d=e;D[i]=d}
 for(let y=H-2;y>=0;y--)for(let x=W-2,i=y*W+W-2;x>0;x--,i--){let d=D[i];if(!d)continue;const a=D[i+1]+3,b=D[i+W]+3,c=D[i+W+1]+4,e=D[i+W-1]+4;if(a<d)d=a;if(b<d)d=b;if(c<d)d=c;if(e<d)d=e;D[i]=d}
 yield;
 // HB: the mountain terraces blurred over 7×7 tiles (0..147), for the hillshade
 for(let y=0;y<H;y++){const o=y*W;let s=0;for(let x=-3;x<W+3;x++){if(x+3<W)s+=MH[o+x+3]&3;if(x>=4)s-=MH[o+x-4]&3;if(x>=0&&x<W)R[o+x]=s}}
 for(let x=0;x<W;x++){let s=0;for(let y=-3;y<H+3;y++){if(y+3<H)s+=R[(y+3)*W+x];if(y>=4)s-=R[(y-4)*W+x];if(y>=0&&y<H)HB[y*W+x]=s}}
 yield;
 const L=mk(W,H),lx=L.getContext('2d'),im=lx.createImageData(W,H),P=im.data;
 for(let y=0,i=0;y<H;y++){const row=map[y];for(let x=0;x<W;x++,i++){const v=row[x],d=D[i];let r,g,b,k=1;
  if(wet[i]){const q=Math.min(1,d/48);r=186-46*q;g=209-35*q;b=203-21*q; // pale by the shore, deeper out at sea, with ripple lines along the coast
   const rp=d>=6&&d<=8?.5:d>=15&&d<=17?.34:d>=27&&d<=29?.2:0;if(rp){r+=(104-r)*rp;g+=(140-g)*rp;b+=(150-b)*rp}
   if(x<28||y<28||x>W-29||y>H-29){const eg=Math.min(x,y,W-1-x,H-1-y);const f=(1-eg/28)**1.6;r+=(226-r)*f;g+=(212-g)*f;b+=(172-b)*f}} // the open sea fades into the bare paper at the chart's edge
  else{const rg=REGM[i],c=RC[rg<12?rg:1],m=MH[i];r=c[0];g=c[1];b=c[2];
   const h=HB[i];if(h&&x&&y&&x<W-1&&y<H-1)k*=1+(HB[i-W-1]-HB[i+W+1])/49*.4-h/49*.06; // light from the north-west
   if(m&16){r+=(250-r)*.75;g+=(248-g)*.75;b+=(242-b)*.75}if(m&8)k*=.66;else if(m&4)k*=.93;
   if(!v){}else if(v===1||v===11){k*=.88;g+=5}else if(v===20||v===2||v===28)k*=.85;else if(v===6){r=206;g=172;b=110}else if(v===4){r+=(246-r)*.55;g+=(236-g)*.55;b+=(206-b)*.55}
   else if(v===22){r=206;g=92;b=48}else if(v===7||v===13||v===15||v>=18&&v<=27&&v!==20&&v!==22||v>=30){r=104;g=80;b=56}
   if(!d){r=84;g=62;b=42}else if(d<=4)k*=.9; // the coast in ink, a darker rim inside it
   if(x<W-1&&REGM[i+1]!==rg&&REGM[i+1]<12||y<H-1&&REGM[i+W]!==rg&&REGM[i+W]<12)k*=.9} // faint region borders
  const n=(Math.imul(i^i>>>7,2654435761)>>>24)/21-6,o=i*4; /* paper grain */P[o]=r*k+n;P[o+1]=g*k+n;P[o+2]=b*k+n;P[o+3]=255}}
 yield;lx.putImageData(im,0,0);
 const C=mk(W*K,H*K),c=C.getContext('2d');c.imageSmoothingEnabled=true;c.drawImage(L,0,0,W*K,H*K);L.width=0;
 {const M=mk(100,75),mc=M.getContext('2d'),mi=mc.createImageData(100,75); // mottled old paper, multiplied over
  for(let j=0,q=0;j<75;j++)for(let i=0;i<100;i++,q+=4){const n=vn(i/7,j/7,71)*.7+vn(i/2,j/2,72)*.3,v=255-Math.max(0,n-.3)*64;mi.data[q]=v;mi.data[q+1]=v-n*6;mi.data[q+2]=v-n*16;mi.data[q+3]=255}
  mc.putImageData(mi,0,0);c.globalCompositeOperation='multiply';c.drawImage(M,0,0,W*K,H*K);c.globalCompositeOperation='source-over'}
 c.setTransform(K,0,0,K,0,0);c.lineCap='round';c.lineJoin='round';c.strokeStyle=INK; // from here on, tile units
 // forests: a crown for each thick 5×5 patch of trees, a stipple dot for a thin one; conifers in the Darkwood and the Frostlands
 const TF=['#9fac68','#6f8058','#c5cfbb'];
 for(let gy=0;gy<H/5;gy++){const cr=[[],[],[]],dots=[];
  for(let gx=0;gx<W/5;gx++){const n=TC[gy*(W/5)+gx];
   if(n<3)continue;const x=gx*5+.5+whash(gx,gy,201)*4,y=gy*5+.5+whash(gx,gy,202)*4,rg=REGM[(y|0)*W+(x|0)];
   if(n<7)dots.push(x,y);else cr[rg===4?1:rg===10?2:0].push(x,y,1.1+whash(gx,gy,203)*.6)}
  cr.forEach((a,s)=>{if(!a.length)return;c.beginPath();for(let k=0;k<a.length;k+=3){const x=a[k],y=a[k+1],r=a[k+2];
    if(s){c.moveTo(x,y-r*1.7);c.lineTo(x+r*.85,y+r*.5);c.lineTo(x-r*.85,y+r*.5);c.closePath()}else{c.moveTo(x+r,y);c.arc(x,y,r,0,TAU);c.moveTo(x,y+r);c.lineTo(x,y+r+.7)}}
   c.fillStyle=TF[s];c.fill();c.lineWidth=.24;c.stroke()});
  if(dots.length){c.beginPath();for(let k=0;k<dots.length;k+=2){c.moveTo(dots[k]+.42,dots[k+1]);c.arc(dots[k],dots[k+1],.42,0,TAU)}c.fillStyle='rgba(70,80,44,.6)';c.fill()}}
 yield;
 // marsh tufts in the Swamp, dune strokes in the Desert
 c.beginPath();for(let gy=0;gy<H/7;gy++)for(let gx=0;gx<W/7;gx++){const x=gx*7+1+whash(gx,gy,221)*5,y=gy*7+1+whash(gx,gy,222)*5,i=(y|0)*W+(x|0);if(REGM[i]!==5||wet[i]||D[i]<4||map[y|0][x|0]===1)continue;
  c.moveTo(x-1.5,y);c.lineTo(x+1.5,y);c.moveTo(x-.9,y+.8);c.lineTo(x+.9,y+.8);c.moveTo(x-.6,y);c.lineTo(x-.9,y-1.2);c.moveTo(x,y);c.lineTo(x,y-1.6);c.moveTo(x+.6,y);c.lineTo(x+.9,y-1.2)}
 c.lineWidth=.24;c.strokeStyle='#4a5634';c.stroke();
 c.beginPath();for(let gy=0;gy<H/11;gy++)for(let gx=0;gx<W/11;gx++){const x=gx*11+2+whash(gx,gy,231)*7,y=gy*11+2+whash(gx,gy,232)*7,i=(y|0)*W+(x|0);if(REGM[i]!==11||wet[i]||D[i]<6)continue;
  c.moveTo(x-2.6,y+.3);c.quadraticCurveTo(x-.4,y-1.7,x+2.6,y+.3);c.moveTo(x-1,y+1.4);c.quadraticCurveTo(x+.4,y+.4,x+2,y+1.5)}
 c.lineWidth=.3;c.strokeStyle='#a5824a';c.stroke();
 // mountains: little inked peaks, shaded on the east flank, snow on the caps; darker cones in the Ashlands. Row by row, so the nearer one overlaps
 c.strokeStyle=INK;
 for(let gy=0;gy<H/8;gy++)for(let gx=0;gx<W/8;gx++){const x=gx*8+1.5+whash(gx,gy,211)*5,y=gy*8+1.5+whash(gx,gy,212)*5,i=(y|0)*W+(x|0),rg=REGM[i],h=HB[i]/49;let s,ash=0;
  if(wet[i])continue;if(rg===7&&h>.6)s=2.2+h*1.15;else if((rg===8||rg===9)&&D[i]>15&&whash(gx,gy,213)<.3){s=2.5;ash=1}else continue;
  const snow=MH[i]&16;c.beginPath();c.moveTo(x-s*1.2,y);c.lineTo(x-s*.15,y-s*1.5);c.lineTo(x+s*.25,y-s*1.25);c.lineTo(x+s*1.2,y);c.closePath();c.fillStyle=ash?'#a08a74':'#ddd1b4';c.fill();
  c.beginPath();c.moveTo(x-s*.15,y-s*1.5);c.lineTo(x+s*.25,y-s*1.25);c.lineTo(x+s*1.2,y);c.lineTo(x+s*.15,y);c.closePath();c.fillStyle=ash?'#6e5a4a':'#ab9a7a';c.fill();
  if(snow){c.beginPath();c.moveTo(x-s*.15,y-s*1.5);c.lineTo(x-s*.55,y-s*1.02);c.lineTo(x-s*.15,y-s*1.12);c.lineTo(x+s*.08,y-s*.95);c.lineTo(x+s*.25,y-s*1.25);c.closePath();c.fillStyle='#f7f4ec';c.fill()}
  c.beginPath();c.moveTo(x-s*1.2,y);c.lineTo(x-s*.15,y-s*1.5);c.lineTo(x+s*.25,y-s*1.25);c.lineTo(x+s*1.2,y);c.lineWidth=.32;c.stroke()}
 // roads: every straight run of road or bridge 3+ tiles long, dashed ink on a pale verge
 c.beginPath();for(let k=0;k<seg.length;k+=4){c.moveTo(seg[k],seg[k+1]);c.lineTo(seg[k+2],seg[k+3])}
 c.lineCap='butt';c.strokeStyle='rgba(246,236,206,.85)';c.lineWidth=1.6;c.stroke();c.setLineDash([1.8,1.2]);c.strokeStyle='#5a381c';c.lineWidth=.75;c.stroke();c.setLineDash([]);
 yield;
 // region names: each region's largest patch, at its point furthest from the border (on a 4-tile grid)
 const GW=W>>2,GH=H>>2,G=new Uint8Array(GW*GH),Dg=new Uint16Array(GW*GH),CI=new Int32Array(GW*GH).fill(-1),comps=[];
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)G[j*GW+i]=REGM[(j*4+2)*W+i*4+2];
 for(let j=0,k=0;j<GH;j++)for(let i=0;i<GW;i++,k++){const v=G[k];Dg[k]=!i||!j||i===GW-1||j===GH-1||G[k-1]!==v||G[k+1]!==v||G[k-GW]!==v||G[k+GW]!==v?0:999}
 for(let k=GW+1;k<GW*GH-GW-1;k++)if(Dg[k])Dg[k]=Math.min(Dg[k],Dg[k-1]+3,Dg[k-GW]+3,Dg[k-GW-1]+4,Dg[k-GW+1]+4);
 for(let k=GW*GH-GW-2;k>GW;k--)if(Dg[k])Dg[k]=Math.min(Dg[k],Dg[k+1]+3,Dg[k+GW]+3,Dg[k+GW+1]+4,Dg[k+GW-1]+4);
 const Q=new Int32Array(GW*GH);
 for(let s=0;s<GW*GH;s++){if(CI[s]>=0)continue;const id=comps.length,v=G[s];let best=s,n=0,e=0;CI[s]=id;Q[e++]=s;
  while(n<e){const k=Q[n++],i=k%GW;if(Dg[k]>Dg[best])best=k;
   if(i&&CI[k-1]<0&&G[k-1]===v){CI[k-1]=id;Q[e++]=k-1}if(i<GW-1&&CI[k+1]<0&&G[k+1]===v){CI[k+1]=id;Q[e++]=k+1}
   if(k>=GW&&CI[k-GW]<0&&G[k-GW]===v){CI[k-GW]=id;Q[e++]=k-GW}if(k<GW*GH-GW&&CI[k+GW]<0&&G[k+GW]===v){CI[k+GW]=id;Q[e++]=k+GW}}
  comps.push([v,e,best])}
 const labs=[];for(let r=1;r<RK.length;r++){let b=null;for(const p of comps)if(p[0]===r&&(!b||p[1]>b[1]))b=p;if(b)labs.push({r,x:(b[2]%GW)*4+2,y:((b[2]/GW)|0)*4+2,rad:Dg[b[2]]/3*4})}
 CH={c:C,c1:null,labs,LC}}
function mip(){if(!CH.c1){const C1=mk(W,H),c1=C1.getContext('2d');c1.imageSmoothingEnabled=true;c1.drawImage(CH.c,0,0,W,H);CH.c1=C1}return CH.c1} // the 1 px copy, made on the first zoomed-out look (exactly half: plain bilinear is a 2×2 average)

// ---------- fog of war ----------
const FOG=new Uint8Array(FW*FH),FI=mk(FW*4,FH*4),FC=mk(FW*4,FH*4);let fogVer=0,fogK=null,fogDirty=1,fogSig='',lastCk=-1,fogN=0;
const fogAt=(tx,ty)=>tx<0||ty<0||tx>=W||ty>=H?1:FOG[(ty>>4)*FW+(tx>>4)];
function reveal(tx,ty){const cx=tx>>4,cy=ty>>4;let ch=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=cx+dx,y=cy+dy;if(dx*dx+dy*dy>5||x<0||y<0||x>=FW||y>=FH||FOG[y*FW+x])continue;FOG[y*FW+x]=1;fogN++;ch=1}return ch}
function fogSave(){let s='';for(let i=0;i<FOG.length;i+=4)s+=(FOG[i]|FOG[i+1]<<1|FOG[i+2]<<2|FOG[i+3]<<3).toString(16);lsSet(fogK,s)}
const pc=(o)=>[o.x+o.w/2,o.y+o.h/2];
function fogLoad(){const k='ks-fog-'+(me||'local');if(k===fogK)return;fogK=k;FOG.fill(0);const s=lsGet(k); // a new player (signed in): their own fog only
 if(s&&/^[0-9a-f]+$/.test(s))for(let i=0;i<FOG.length;i++){if(!FOG[i]&&parseInt(s[i>>2]||'0',16)>>(i&3)&1)FOG[i]=1}
 else{reveal(HOME.x/T|0,HOME.y/T|0); // a first look (or an old save): the village and every place this knight already knows
  POI_AT.forEach((e,i)=>{if(e&&hexGet(S.disc,i))reveal(...pc(e).map(Math.floor))});OUT_AT.forEach((o,i)=>{if(o&&outKnown(i))reveal(...pc(o).map(Math.floor))});STONES.forEach((w,i)=>{if(S.stones>>i&1)reveal(w.x,w.y)})}
 fogN=FOG.reduce((a,b)=>a+b,0);lastCk=-1;fogDirty=1;fogSave()}
function holes(){const h=[];STONES.forEach((w,i)=>{if(S.stones>>i&1)h.push([w.x+.5,w.y+.5])});OUT_AT.forEach((o,i)=>{if(o&&outKnown(i))h.push(pc(o))});POI_AT.forEach((e,i)=>{if(e&&POIS[i].v>=70)h.push(pc(e))});return h}
function fogPaint(){fogDirty=0;fogVer++;const w=FI.width,h=FI.height,c=FI.getContext('2d'),im=c.createImageData(w,h),d=im.data,H2=holes();
 for(let y=0,o=0;y<h;y++){const fy=clamp((y+.5)/4-.5,0,FH-1),y0=Math.min(FH-2,fy|0),v=fy-y0;
  for(let x=0;x<w;x++,o+=4){const fx=clamp((x+.5)/4-.5,0,FW-1),x0=Math.min(FW-2,fx|0),u=fx-x0,a0=y0*FW+x0;
   let f=(FOG[a0]*(1-u)+FOG[a0+1]*u)*(1-v)+(FOG[a0+FW]*(1-u)+FOG[a0+FW+1]*u)*v;const tx=x*4+2,ty=y*4+2;
   for(const p of H2){const q=1.5-Math.hypot(tx-p[0],ty-p[1])/14;if(q>f)f=q} // woken stones, known outposts and landmarks pierce it
   const e=f+(vn(x/5,y/5,907)-.5)*.5+(whash(x,y,908)-.5)*.12,a=clamp((.62-e)/.24,0,1),rim=(1-Math.abs(2*a-1))*.5,g=(whash(x,y,909)-.5)*10;
   d[o]=226+(150-226)*rim+g;d[o+1]=212+(118-212)*rim+g;d[o+2]=172+(76-172)*rim+g;d[o+3]=a*255}}
 c.putImageData(im,0,0);const g=FC.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(FI,0,0)} // drawn on through a canvas that was only ever drawn into: putImageData canvases blit slowly every frame on some GPUs
function fogTick(){fogLoad();const tx=S.x/T|0,ty=S.y/T|0,ck=(ty>>4)*FW+(tx>>4);if(ck!==lastCk){lastCk=ck;if(reveal(tx,ty)){fogDirty=1;fogSave()}}
 const sig=S.stones+'/'+OUT_AT.map((o,i)=>o&&outKnown(i)?1:0).join('');if(sig!==fogSig){fogSig=sig;fogDirty=1}}

// the chart and its fog for a window of the world (tiles x0,y0 at s px per tile) painted into a cache canvas, only when its key changes:
// a frame then blits it 1:1, so neither big image is filtered every frame
function compose(cc,key,x0,y0,s,src){if(cc.key===key)return;cc.key=key;const g=cc.getContext('2d'),w=cc.width,h=cc.height,tx0=Math.max(0,x0),ty0=Math.max(0,y0),tx1=Math.min(W,x0+w/s),ty1=Math.min(H,y0+h/s),k=src.width/W;
 g.fillStyle='#e2d4ac';g.fillRect(0,0,w,h);if(tx1<=tx0||ty1<=ty0)return;const dx=(tx0-x0)*s,dy=(ty0-y0)*s,dw=(tx1-tx0)*s,dh=(ty1-ty0)*s,r=s/k;
 g.imageSmoothingEnabled=Math.abs(r-Math.round(r))>.02||r<1;g.drawImage(src,tx0*k,ty0*k,(tx1-tx0)*k,(ty1-ty0)*k,dx,dy,dw,dh);g.imageSmoothingEnabled=true;g.drawImage(FC,tx0/4,ty0/4,(tx1-tx0)/4,(ty1-ty0)/4,dx,dy,dw,dh)}
const WC=mk(1,1),MC=mk(1,1);
// ---------- pins ----------
let PINS=[],pinK=null;
function pinLoad(){const k='ks-pins-'+(me||'local');if(k===pinK)return;pinK=k;let a=[];try{a=JSON.parse(lsGet(k)||'[]')}catch(e){}
 PINS=(Array.isArray(a)?a:[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=0&&p[1]>=0&&p[0]<W&&p[1]<H).slice(0,8).map(p=>[+p[0],+p[1]])}
const pinSave=()=>lsSet(pinK,JSON.stringify(PINS));
function addPin(tx,ty){if(tx<0||ty<0||tx>=W||ty>=H)return;if(PINS.length>=8)return toast(`Your map holds eight pins. ${TOUCH?'Tap':'Click'} one to lift it.`);PINS.push([Math.round(tx*10)/10,Math.round(ty*10)/10]);pinSave();sfx('pin')}

// ---------- icons: (X,Y) canvas px, q their size (1 on the world map) ----------
const sh=(fill,lw,f)=>{ctx.beginPath();f();if(fill){ctx.fillStyle=fill;ctx.fill()}if(lw){ctx.lineWidth=lw;ctx.strokeStyle=INK;ctx.stroke()}};
function icHouse(X,Y,q,roof,mark){const w=8*q;
 sh('#f1e5c6',1.5*q,()=>ctx.rect(X-w*.72,Y-w*.25,w*1.44,w*.95));sh(roof,1.5*q,()=>{ctx.moveTo(X-w,Y-w*.15);ctx.lineTo(X,Y-w*1.1);ctx.lineTo(X+w,Y-w*.15);ctx.closePath()});
 if(mark==='?'){ctx.font=font(10*q);ctx.textAlign='center';ctx.fillStyle=INK;ctx.fillText('?',X,Y+w*.62)}else{ctx.fillStyle=INK;ctx.fillRect(X-1.4*q,Y+w*.2,2.8*q,w*.5)}
 if(mark==='fire')sh('#ff8a2a',q,()=>{ctx.moveTo(X,Y-w*2.1);ctx.quadraticCurveTo(X+w*.6,Y-w*1.4,X,Y-w*1.15);ctx.quadraticCurveTo(X-w*.6,Y-w*1.4,X,Y-w*2.1)});
 if(mark==='flag'){sh(null,1.3*q,()=>{ctx.moveTo(X,Y-w*1.1);ctx.lineTo(X,Y-w*1.9)});sh('#c0392b',q,()=>{ctx.moveTo(X,Y-w*1.9);ctx.lineTo(X+w*.7,Y-w*1.68);ctx.lineTo(X,Y-w*1.46);ctx.closePath()})}}
function icVillage(X,Y,q){const u=q,lw=1.6*q,wall='#ecdcb4';
 sh(wall,lw,()=>ctx.rect(X-11*u,Y-2*u,22*u,9*u));
 for(const s of [-1,1]){sh(wall,lw,()=>ctx.rect(X+s*13*u-3*u,Y-7*u,6*u,14*u));sh('#b4492e',lw,()=>{ctx.moveTo(X+s*13*u-4*u,Y-7*u);ctx.lineTo(X+s*13*u,Y-12*u);ctx.lineTo(X+s*13*u+4*u,Y-7*u);ctx.closePath()})}
 sh(wall,lw,()=>ctx.rect(X-5*u,Y-10*u,10*u,10*u));sh('#b4492e',lw,()=>{ctx.moveTo(X-6.5*u,Y-10*u);ctx.lineTo(X,Y-17*u);ctx.lineTo(X+6.5*u,Y-10*u);ctx.closePath()});
 sh(INK,0,()=>{ctx.arc(X,Y+4*u,2.6*u,Math.PI,0);ctx.lineTo(X+2.6*u,Y+7*u);ctx.lineTo(X-2.6*u,Y+7*u);ctx.closePath()});
 sh(null,1.2*q,()=>{ctx.moveTo(X,Y-17*u);ctx.lineTo(X,Y-22*u)});sh('#f5b942',q,()=>{ctx.moveTo(X,Y-22*u);ctx.lineTo(X+5*u,Y-20.5*u);ctx.lineTo(X,Y-19*u);ctx.closePath()})}
function icLand(X,Y,q,v,found){ctx.globalAlpha=found?1:.7;const a=q,lw=1.5*q;
 if(v===70){sh('#6b4a2a',1.2*q,()=>ctx.rect(X-1.6*a,Y-3*a,3.2*a,10*a));sh('#86a050',lw,()=>{ctx.moveTo(X-1*a,Y-5*a);ctx.arc(X-5*a,Y-5*a,4.5*a,0,TAU);ctx.moveTo(X+9.5*a,Y-5*a);ctx.arc(X+5*a,Y-5*a,4.5*a,0,TAU);ctx.moveTo(X+6*a,Y-10*a);ctx.arc(X,Y-10*a,6*a,0,TAU)})}
 else if(v===71){sh('#c9c0ae',lw,()=>{ctx.rect(X-4.5*a,Y-5*a,9*a,12*a);ctx.moveTo(X+3.4*a,Y-9.5*a);ctx.arc(X,Y-9.5*a,3.4*a,0,TAU);ctx.rect(X-8*a,Y-4*a,3.5*a,7*a)});sh(null,q,()=>{ctx.moveTo(X+1*a,Y-5*a);ctx.lineTo(X-1*a,Y);ctx.lineTo(X+1.5*a,Y+4*a)})}
 else if(v===72){sh('#cfe8f4',lw,()=>{ctx.moveTo(X,Y-17*a);ctx.lineTo(X+5.5*a,Y+7*a);ctx.lineTo(X-5.5*a,Y+7*a);ctx.closePath()});sh(null,q,()=>{ctx.moveTo(X,Y-12*a);ctx.lineTo(X+1.5*a,Y+6*a)})}
 else if(v===73){ctx.strokeStyle='#f0b429';ctx.lineWidth=1.4*q;ctx.beginPath();for(const s of [-1,1]){ctx.moveTo(X+s*4*a,Y-12*a);ctx.lineTo(X+s*10*a,Y-14.5*a);ctx.moveTo(X+s*4*a,Y-10*a);ctx.lineTo(X+s*10*a,Y-8.5*a)}ctx.stroke();
  sh('#f1e5c6',lw,()=>{ctx.moveTo(X-4.5*a,Y+7*a);ctx.lineTo(X-2.8*a,Y-8*a);ctx.lineTo(X+2.8*a,Y-8*a);ctx.lineTo(X+4.5*a,Y+7*a);ctx.closePath()});
  sh('#b4492e',0,()=>{ctx.moveTo(X-3.7*a,Y);ctx.lineTo(X-3.3*a,Y-3.5*a);ctx.lineTo(X+3.3*a,Y-3.5*a);ctx.lineTo(X+3.7*a,Y);ctx.closePath()});sh('#ffd35a',lw,()=>ctx.rect(X-2.8*a,Y-13*a,5.6*a,5*a))}
 else{sh('#e3c98c',lw,()=>{ctx.moveTo(X-3.4*a,Y+7*a);ctx.lineTo(X-2.2*a,Y-9*a);ctx.lineTo(X,Y-13.5*a);ctx.lineTo(X+2.2*a,Y-9*a);ctx.lineTo(X+3.4*a,Y+7*a);ctx.closePath()})}
 sh(null,lw,()=>{ctx.moveTo(X-8*a,Y+7*a);ctx.lineTo(X+8*a,Y+7*a)});ctx.globalAlpha=1}
function icPoi(X,Y,q,v){const a=q;sh('#f4e9cc',1.2*q,()=>ctx.arc(X,Y,6.6*q,0,TAU));ctx.lineWidth=1.3*q;ctx.strokeStyle=ctx.fillStyle=INK;ctx.beginPath();
 if(v===58||v===68){for(let k=0;k<6;k++){const x=X+Math.cos(k*1.047)*3.6*a,y=Y+Math.sin(k*1.047)*3.6*a;ctx.moveTo(x+a,y);ctx.arc(x,y,a,0,TAU)}ctx.fill();return}
 if(v===56){ctx.moveTo(X-4*a,Y+3.5*a);ctx.lineTo(X+4*a,Y+3.5*a);ctx.moveTo(X-2.5*a,Y+3.5*a);ctx.lineTo(X-2.5*a,Y-.5*a);ctx.moveTo(X+2.5*a,Y+3.5*a);ctx.lineTo(X+2.5*a,Y-.5*a);ctx.moveTo(X-4*a,Y-.8*a);ctx.lineTo(X,Y-4*a);ctx.lineTo(X+4*a,Y-.8*a);ctx.closePath()}
 else if(v===57){ctx.ellipse(X,Y+2.6*a,3.6*a,1.4*a,0,0,TAU);ctx.moveTo(X+2.6*a,Y);ctx.ellipse(X,Y,2.6*a,1.2*a,0,0,TAU);ctx.moveTo(X+1.6*a,Y-2.4*a);ctx.ellipse(X,Y-2.4*a,1.6*a,1*a,0,0,TAU)}
 else if(v===59||v===52){ctx.moveTo(X-4.6*a,Y+.5*a);ctx.quadraticCurveTo(X,Y+5.5*a,X+4.6*a,Y+.5*a);ctx.closePath();ctx.moveTo(X,Y+.5*a);ctx.lineTo(X,Y-4.5*a);ctx.lineTo(X+3*a,Y-1*a)}
 else if(v===60){ctx.rect(X-2.2*a,Y-2.5*a,4.4*a,6.5*a);ctx.moveTo(X-2.2*a,Y-2.5*a);ctx.lineTo(X-2.2*a,Y-4.5*a);ctx.moveTo(X,Y-2.5*a);ctx.lineTo(X,Y-4.5*a);ctx.moveTo(X+2.2*a,Y-2.5*a);ctx.lineTo(X+2.2*a,Y-4.5*a)}
 else if(v===61||v===69){ctx.moveTo(X-3.5*a,Y-3.5*a);ctx.lineTo(X+3.5*a,Y+3.5*a);ctx.moveTo(X+3.5*a,Y-3.5*a);ctx.lineTo(X-3.5*a,Y+3.5*a)}
 else if(v===62){ctx.moveTo(X,Y-4.6*a);ctx.lineTo(X,Y+4.6*a);ctx.moveTo(X-2.6*a,Y+1.6*a);ctx.lineTo(X+2.6*a,Y+1.6*a)}
 else if(v===63){ctx.moveTo(X-4*a,Y);ctx.lineTo(X,Y-4*a);ctx.lineTo(X+4*a,Y);ctx.rect(X-3*a,Y,6*a,3.6*a)}
 else if(v===64){ctx.moveTo(X,Y-4.6*a);ctx.lineTo(X,Y+4.6*a);ctx.moveTo(X-3*a,Y-2*a);ctx.lineTo(X+3*a,Y-2*a);ctx.moveTo(X-2*a,Y+1*a);ctx.lineTo(X+2*a,Y+1*a)}
 else if(v===65||v===51){ctx.moveTo(X-4.6*a,Y+3.5*a);ctx.lineTo(X,Y-4*a);ctx.lineTo(X+4.6*a,Y+3.5*a);ctx.closePath();ctx.moveTo(X,Y-4*a);ctx.lineTo(X,Y+3.5*a)}
 else if(v===66){ctx.rect(X-4*a,Y-2.6*a,8*a,6*a);ctx.moveTo(X-4*a,Y-.4*a);ctx.lineTo(X+4*a,Y-.4*a)}
 else{ctx.rect(X-3*a,Y-4*a,6*a,8*a);ctx.moveTo(X-1.6*a,Y-1.6*a);ctx.lineTo(X+1.6*a,Y-1.6*a);ctx.moveTo(X-1.6*a,Y+1*a);ctx.lineTo(X+1.6*a,Y+1*a)}
 ctx.stroke()}
function icStone(X,Y,q,on){if(on){ctx.fillStyle='rgba(90,190,255,.4)';ctx.beginPath();ctx.arc(X,Y,9*q,0,TAU);ctx.fill()}
 sh(on?'#6cc8ff':'#8f8c82',1.5*q,()=>{ctx.moveTo(X-3.6*q,Y+5*q);ctx.lineTo(X-3*q,Y-2.6*q);ctx.quadraticCurveTo(X,Y-8*q,X+3*q,Y-2.6*q);ctx.lineTo(X+3.6*q,Y+5*q);ctx.closePath()});
 ctx.lineWidth=1.3*q;ctx.strokeStyle=on?'#ffffff':'#5a574f';ctx.beginPath();if(on){ctx.moveTo(X,Y-3.5*q);ctx.lineTo(X,Y+2.6*q);ctx.moveTo(X-1.7*q,Y-.6*q);ctx.lineTo(X+1.7*q,Y-.6*q)}else{ctx.moveTo(X-1.6*q,Y);ctx.lineTo(X+1.6*q,Y)}ctx.stroke()}
function icBoss(X,Y,q,beaten,warden){const u=Math.max(1,Math.round(2*q));skull(X,Y,u,beaten?'#a5a8b3':'#fff1dc');
 if(warden){const y=Y-3.5*u-2,w=3.5*u;sh(beaten?'#a5a8b3':'#f5b942',Math.max(1,q),()=>{ctx.moveTo(X-w,y);ctx.lineTo(X-w,y-3*u);ctx.lineTo(X-w/2,y-1.5*u);ctx.lineTo(X,y-3.4*u);ctx.lineTo(X+w/2,y-1.5*u);ctx.lineTo(X+w,y-3*u);ctx.lineTo(X+w,y);ctx.closePath()})}}
function icStable(X,Y,q){sh('#f4e9cc',1.2*q,()=>ctx.arc(X,Y,7*q,0,TAU));ctx.lineCap='round';ctx.lineWidth=2.4*q;ctx.strokeStyle='#5a3a1e';ctx.beginPath();ctx.arc(X,Y-.4*q,3.6*q,Math.PI*.7,Math.PI*2.3);ctx.stroke();ctx.lineCap='butt';
 ctx.fillStyle='#f4e9cc';for(const k of [.95,1.3,1.7,2.05]){ctx.fillRect(X+Math.cos(k*Math.PI)*3.6*q-.6*q,Y-.4*q+Math.sin(k*Math.PI)*3.6*q-.6*q,1.2*q,1.2*q)}}
function icSack(X,Y,q){sh('#c9a066',1.4*q,()=>{ctx.moveTo(X-2*q,Y-3.6*q);ctx.quadraticCurveTo(X-6.5*q,Y+5*q,X,Y+5*q);ctx.quadraticCurveTo(X+6.5*q,Y+5*q,X+2*q,Y-3.6*q);ctx.closePath()});
 sh(null,1.4*q,()=>{ctx.moveTo(X-2.8*q,Y-4.2*q);ctx.lineTo(X+2.8*q,Y-4.2*q);ctx.moveTo(X-1.5*q,Y-4.2*q);ctx.lineTo(X-2.6*q,Y-6.4*q);ctx.moveTo(X+1.5*q,Y-4.2*q);ctx.lineTo(X+2.6*q,Y-6.4*q)})}
function icPlot(X,Y,q){ctx.setLineDash([2*q,1.6*q]);sh('rgba(206,172,110,.75)',1.4*q,()=>ctx.rect(X-6*q,Y-4*q,12*q,8*q));ctx.setLineDash([]);sh('#f5b942',q,()=>{ctx.rect(X-.8*q,Y-9*q,1.6*q,9*q);ctx.rect(X-3.5*q,Y-9*q,7*q,3.6*q)})}
const icPeer=(X,Y,q,c)=>{sh(c,1.6*q,()=>ctx.arc(X,Y,5*q,0,TAU));ctx.strokeStyle='#fff';ctx.lineWidth=1.2*q;ctx.beginPath();ctx.arc(X,Y,2.6*q,0,TAU);ctx.stroke()};
function icYou(X,Y,q){q=Math.max(q,.8);const p=now()/1400%1;ctx.strokeStyle=`rgba(200,40,30,${(.9*(1-p)).toFixed(2)})`;ctx.lineWidth=2.2*q;ctx.beginPath();ctx.arc(X,Y,(5+p*11)*q,0,TAU);ctx.stroke();
 ctx.save();ctx.translate(X,Y);ctx.rotate({up:-1.5708,down:1.5708,left:3.1416,right:0}[S.face]||1.5708);ctx.lineJoin='round';
 sh('#e0402a',2*q,()=>{ctx.moveTo(8*q,0);ctx.lineTo(-5.5*q,-6*q);ctx.lineTo(-2.5*q,0);ctx.lineTo(-5.5*q,6*q);ctx.closePath()});ctx.restore()}
function icPin(X,Y,q,n){sh('#c0392b',1.4*q,()=>{ctx.moveTo(X,Y);ctx.bezierCurveTo(X-1.5*q,Y-4*q,X-6*q,Y-7*q,X-6*q,Y-11*q);ctx.arc(X,Y-11*q,6*q,Math.PI,0);ctx.bezierCurveTo(X+6*q,Y-7*q,X+1.5*q,Y-4*q,X,Y)});
 if(n){ctx.fillStyle='#fff';ctx.font=font(9*q);ctx.textAlign='center';ctx.fillText(n,X,Y-7.8*q)}}
function icRaid(X,Y,q){const p=.5+.5*Math.sin(now()/180);sh(`rgba(232,148,44,${(.5+p*.5).toFixed(2)})`,1.8*q,()=>ctx.arc(X,Y,(6+p*3)*q,0,TAU))}

// ---------- what goes on both maps ----------
// each mark: [X,Y,draw,label,tier,colour,tip,r]; tier 0 always labelled, 1 from medium zoom, 2 close up, 9 never (tip only)
function marks(toXY,inView,full){const out=[],add=(wx,wy,d,lab,tier,col,tip,r)=>{const [X,Y]=toXY(wx,wy);if(inView(X,Y))out.push([X,Y,d,lab,tier,col||INK,tip||lab,r||10])},q=full?1:.62,fogged=(wx,wy)=>!fogAt(wx|0,wy|0);
 POI_AT.forEach((e,i)=>{if(!e||POIS[i].v>=70||!hexGet(S.disc,i))return;const [x,y]=pc(e);add(x,y,(X,Y,k)=>icPoi(X,Y,k,e.v),POIS[i].name,2,INK,POIS[i].name,8)});
 STONES.forEach((w,i)=>{const on=S.stones>>i&1;if(!on&&fogged(w.x,w.y))return;add(w.x+.5,w.y+.5,(X,Y,k)=>icStone(X,Y,k,on),w.n,on?2:9,'#1f4f7a',`${w.n} · ${on?'woken: travel here from any woken stone':'asleep: touch it to wake it'}`,9)});
 OUT_AT.forEach((o,i)=>{if(!o)return;const [x,y]=pc(o),kn=outKnown(i),lit=S.beacons>>i&1;add(x,y,(X,Y,k)=>icHouse(X,Y,k,kn?'#9a4a2a':'#b8a888',kn?lit?'fire':0:'?'),kn?OUTPOSTS[i].name:null,1,INK,kn?OUTPOSTS[i].name+(lit?' · beacon lit':''):'An outpost you have not found yet',11)});
 POI_AT.forEach((e,i)=>{if(!e||POIS[i].v<70)return;const [x,y]=pc(e),f=hexGet(S.disc,i);add(x,y+2,(X,Y,k)=>icLand(X,Y,k,e.v,f),POIS[i].name,0,f?INK:'#5a4a36',f?POIS[i].name:POIS[i].name+' (not yet found)',13)});
 for(const m of BOSSES){if(fogged(m.hx/T,m.hy/T))continue;const bt=m.dead||S.boss[m.key],wd=!!GEAR[m.key];add(m.hx/T,m.hy/T,(X,Y,k)=>icBoss(X,Y,k,bt,wd),m.t.n,wd?1:2,bt?'#6a6a70':'#7a2012',m.t.n+(bt?' · relieved':''),9)}
 if(typeof STABLE!=='undefined'&&STABLE&&Number.isFinite(STABLE.x))add(STABLE.x+2,STABLE.y+1.5,icStable,'Stable',1,INK,'The stable · horses and their upgrades',9);
 add(HOME.x/T,HOME.y/T,icVillage,'The Village',0,INK,'The Village',16);
 {const id=myPlot(),p=id&&PLOTS.find(p=>p.id===id);if(p){const lv=plots[id].level,sg=S.home&&typeof S.home.sign==='string'&&S.home.sign.trim();add(p.x+1.5,p.y+1,(X,Y,k)=>lv>=1?icHouse(X,Y,k,'#f5b942','flag'):icPlot(X,Y,k),lv>=1?sg||'Your house':'Your plot',1,'#6a4300',null,10)}}
 if(S.sack){const left=Math.max(0,300-(Date.now()-S.sack.at)/1000|0);add(S.sack.x/T,S.sack.y/T,icSack,'Your sack',0,'#6a4300',`Your sack · ${left/60|0}:${String(left%60).padStart(2,'0')} left`,8)}
 PINS.forEach((p,i)=>add(p[0],p[1],(X,Y,k)=>icPin(X,Y,k,i+1),null,9,INK,`Pin ${i+1} · ${full?(TOUCH?'tap':'click'):'open the map'} to lift it`,9));
 for(const k in peers)add(peers[k].x/T,peers[k].y/T,(X,Y,q)=>icPeer(X,Y,q,peers[k].color),nameOf(peers[k].id),0,INK,nameOf(peers[k].id),7);
 if(qTarget)add(qTarget.x/T,qTarget.y/T,(X,Y,k)=>pin(X,Y,8*k),'Quest',0,'#7a4b00','Your quest leads here',9);
 if(raid)add(raid.m.x/T,raid.m.y/T,icRaid,'The Wyrm',0,'#8a3a00','The Wyrm is up: Raid Night',9);
 add(S.x/T,S.y/T,icYou,'You',0,'#123c6e','You are here',9);
 return out}

// ---------- the world map ----------
const V={z:2,cx:W/2,cy:H/2},TV={z:2,cx:W/2,cy:H/2};let MB=null,HITS=[],wasOpen=0,lastT=0,legOpen=!PHONE,jouOpen=!PHONE,tchOn=null;
const vs=()=>MB.s0*V.z;
function clampV(v){v.z=clamp(v.z,1,4);const s=MB.s0*v.z,hw=MB.bw/2/s,hh=MB.bh/2/s;v.cx=hw>=W/2?W/2:clamp(v.cx,hw,W-hw);v.cy=hh>=H/2?H/2:clamp(v.cy,hh,H-hh)}
const setV=(z,cx,cy)=>{V.z=TV.z=z;V.cx=TV.cx=cx;V.cy=TV.cy=cy;clampV(V);clampV(TV);Object.assign(TV,V)};
function zoomAt(f,X,Y){const s=vs(),tx=V.cx+(X-MB.bx-MB.bw/2)/s,ty=V.cy+(Y-MB.by-MB.bh/2)/s,z=clamp(V.z*f,1,4),s2=MB.s0*z;setV(z,tx-(X-MB.bx-MB.bw/2)/s2,ty-(Y-MB.by-MB.bh/2)/s2)}
const goZoom=f=>{TV.z=clamp(TV.z*f,1,4);clampV(TV)},home=()=>{TV.cx=S.x/T;TV.cy=S.y/T;if(TV.z<2)TV.z=2;clampV(TV)};
function mbox(){const ph=LAY==='ph',U=clamp((ph?.9:.76)/kc,1,2.2),r=cv.getBoundingClientRect(),b=$('mapx').getBoundingClientRect(),cb=b.height?(b.bottom-r.top)*cv.height/r.height:0;
 const top=Math.round(Math.max(ph?110:84,cb+(ph?14:10))),bot=Math.round((ph?40:34)*U),side=Math.round((ph?10:22)*U),bw=cv.width-2*side,bh=cv.height-top-bot,t=$('tabs').getBoundingClientRect(),fx=cv.width/r.width;
 const tabs=!ph&&t.width&&t.height?[(t.left-r.left)*fx,(t.top-r.top)*fx,t.width*fx,t.height*fx]:null; // full screen keeps its tab column over the map's right edge
 return{bx:side,by:top,bw,bh,s0:Math.min(bw/W,bh/H),U,ph,tabs}}
function parch(x,y,w,h){ctx.fillStyle='rgba(242,230,198,.95)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#5a4026';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);ctx.lineWidth=1;ctx.strokeRect(x+4.5,y+4.5,w-9,h-9)}
function btn(x,y,w,h,txt,fn,on){ctx.fillStyle=on===false?'rgba(242,230,198,.6)':'rgba(242,230,198,.96)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#5a4026';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);
 ctx.fillStyle=on===false?'#9a8a70':INK;ctx.textAlign='center';ctx.fillText(txt,x+w/2,y+h/2+h*.17);HITS.push([x,y,w,h,fn])}
const LEG=[['The Village',(X,Y,q)=>icVillage(X,Y,q*.7)],['Outpost',(X,Y,q)=>icHouse(X,Y,q,'#9a4a2a')],['Outpost, not found yet',(X,Y,q)=>icHouse(X,Y,q,'#b8a888','?')],['Outpost, beacon lit',(X,Y,q)=>icHouse(X,Y+3*q,q,'#9a4a2a','fire')],
 ['Landmark',(X,Y,q)=>icLand(X,Y+2*q,q*.65,73,1)],['Place you found',(X,Y,q)=>icPoi(X,Y,q,56)],['Waystone, woken',(X,Y,q)=>icStone(X,Y,q,1)],['Waystone, asleep',(X,Y,q)=>icStone(X,Y,q,0)],
 ['Warden',(X,Y,q)=>icBoss(X,Y+2*q,q*.8,0,1)],['Boss',(X,Y,q)=>icBoss(X,Y,q*.8,0,0)],['Relieved boss',(X,Y,q)=>icBoss(X,Y,q*.8,1,0)],['Your house',(X,Y,q)=>icHouse(X,Y+3*q,q,'#f5b942','flag')],
 ['Stable',icStable],['Quest',(X,Y,q)=>pin(X,Y,7*q)],['Your death sack',icSack],['Another knight',(X,Y,q)=>icPeer(X,Y,q,'#2b8c5a')],['Your pin',(X,Y,q)=>icPin(X,Y+6*q,q*.9)],['You',icYou]];
function compass(X,Y,R,U){ctx.save();ctx.translate(X,Y);ctx.strokeStyle=INK;ctx.lineWidth=1.2;ctx.fillStyle='rgba(242,230,198,.75)';ctx.beginPath();ctx.arc(0,0,R*.62,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(0,0,R*.55,0,TAU);ctx.stroke();
 for(let k=0;k<8;k++){const a=k*Math.PI/4-Math.PI/2,l=k%2?R*.55:R,w=k%2?R*.1:R*.16;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*l,Math.sin(a)*l);ctx.lineTo(Math.cos(a+s*1.5708)*w,Math.sin(a+s*1.5708)*w);ctx.closePath();ctx.fillStyle=s<0?INK:k===0?'#b4492e':'#f2e6c6';ctx.fill();ctx.stroke()}}
 ctx.font=font(R*.42,'700','Cinzel,serif');ctx.textAlign='center';ctx.fillStyle=INK;ctx.fillText('N',0,-R-4*U);ctx.restore()}
function drawWorld(){const t=now(),dt=Math.min(.1,(t-lastT)/1000||0);lastT=t;MB=mbox();const {bx,by,bw,bh,U,ph}=MB;HITS=[];
 if(!wasOpen){wasOpen=1;setV(V.z,S.x/T,S.y/T)}
 {const kx=(keys.right?1:0)-(keys.left?1:0),ky=(keys.down?1:0)-(keys.up?1:0);if(kx||ky){TV.cx+=kx*dt*700/vs();TV.cy+=ky*dt*700/vs();clampV(TV);V.cx=TV.cx;V.cy=TV.cy}} // the arrows pan
 const e=Math.min(1,dt*12);V.z+=(TV.z-V.z)*e;V.cx+=(TV.cx-V.cx)*e;V.cy+=(TV.cy-V.cy)*e;if(Math.abs(TV.z-V.z)<.002)V.z=TV.z;clampV(V);
 const c=chart(),s=vs(),ox=bx+bw/2-V.cx*s,oy=by+bh/2-V.cy*s;if(fogDirty)fogPaint();
 ctx.save();ctx.fillStyle='rgba(8,6,4,.9)';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.fillStyle='#3a2a18';ctx.fillRect(bx-8,by-8,bw+16,bh+16);ctx.strokeStyle='#8a6a3a';ctx.lineWidth=2;ctx.strokeRect(bx-4,by-4,bw+8,bh+8);
 ctx.textAlign='left';ctx.fillStyle='#f5b942';ctx.font=font(30*U,'700','Cinzel,serif');ctx.fillText('World Map',bx,by-(ph?22:16)*U);const tw=ctx.measureText('World Map').width;
 ctx.font=font(15*U,'600');ctx.fillStyle='#d9c59a';let lc=0,ln=0;for(let i=0;i<FW*FH;i++)if(c.LC[i]){ln++;lc+=FOG[i]}ctx.fillText(`${lc?Math.max(1,Math.round(lc/ln*100)):0}% charted`,bx+tw+14*U,by-(ph?22:16)*U);
 {const ht=ph?'Drag · pinch to zoom · hold to pin · double-tap: you':'Drag to pan · wheel or + − to zoom · right-click to pin (8) · double-click: back to you · M or Esc: close';ctx.textAlign='center';ctx.font=font(14*U,'600');const hw=ctx.measureText(ht).width;if(hw>bw)ctx.font=font(14*U*bw/hw,'600');ctx.fillText(ht,bx+bw/2,by+bh+24*U)}
 ctx.beginPath();ctx.rect(bx,by,bw,bh);ctx.clip();ctx.fillStyle='#e2d4ac';ctx.fillRect(bx,by,bw,bh);
 if(WC.width!==bw||WC.height!==bh){WC.width=bw;WC.height=bh;WC.key=''}compose(WC,[V.z,V.cx,V.cy,fogVer].join(),(bx-ox)/s,(by-oy)/s,s,s>=1.2?c.c:mip());ctx.drawImage(WC,bx,by);
 {const g=ctx.createRadialGradient(bx+bw/2,by+bh/2,Math.min(bw,bh)*.45,bx+bw/2,by+bh/2,Math.hypot(bw,bh)*.55);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(120,80,30,.28)');ctx.fillStyle=g;ctx.fillRect(bx,by,bw,bh)} // aged edges
 ctx.strokeStyle='#5a4026';ctx.lineWidth=2;ctx.strokeRect(bx+7*U,by+7*U,bw-14*U,bh-14*U);ctx.lineWidth=1;ctx.strokeRect(bx+11*U,by+11*U,bw-22*U,bh-22*U); // neat line
 const lt=s<.95?0:s<1.7?1:2,q=clamp(s*.9,.9,1.3)*U,M=marks((wx,wy)=>[ox+wx*s,oy+wy*s],(X,Y)=>X>bx-20&&X<bx+bw+20&&Y>by-20&&Y<by+bh+20,1);
 // panels claim their room first, then markers, then each label takes the first free spot round its marker
 const placed=[],fz=15*U,pad=12*U;ctx.font=font(fz);let jou;
 {const rows=RK.filter(r=>POIS.some(p=>p.reg===r)).map(r=>{let f=0,n=0;POI_AT.forEach((e,i)=>{if(e&&POIS[i].reg===r){n++;f+=hexGet(S.disc,i)}});return[REG[r],f,n]}).filter(r=>r[2]),F=rows.reduce((a,r)=>a+r[1],0),N=rows.reduce((a,r)=>a+r[2],0),lh=fz+6*U;
  const hd=`Journal ${F}/${N} ${jouOpen?'▴':'▾'}`,jw=Math.round(Math.max(ctx.measureText(hd).width,...rows.map(r=>ctx.measureText(r[0]+' 00/00').width))+30*U),jh=jouOpen?rows.length*lh+fz+26*U:fz+18*U,jx=bx+pad+8*U,jy=by+pad+8*U;
  placed.push([jx,jy,jw,jh]);HITS.push([jx,jy,jw,fz+18*U,()=>{jouOpen=!jouOpen}]);jou=()=>{parch(jx,jy,jw,jh);ctx.font=font(fz);ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(hd,jx+12*U,jy+fz+7*U);
   if(jouOpen)rows.forEach(([n,f,t],j)=>{const y=jy+fz+14*U+(j+1)*lh-2*U;ctx.fillStyle=f>=t?'#2f6b2a':INK;ctx.textAlign='left';ctx.fillText(n,jx+12*U,y);ctx.textAlign='right';ctx.fillText(`${f}/${t}`,jx+jw-12*U,y)})}}
 const lf=14*U,lr=lf+9*U,cols=ph?1:2,per=Math.ceil(LEG.length/cols);ctx.font=font(lf,'600');const cw=Math.max(...LEG.map(l=>ctx.measureText(l[0]).width))+40*U,lw=legOpen?cw*cols+16*U:ctx.measureText('Legend ▴').width+28*U,lh2=legOpen?per*lr+lf+30*U:lf+18*U,lx=bx+pad+8*U,ly=by+bh-pad-8*U-lh2;
 placed.push([lx,ly,lw,lh2]);HITS.push([lx,ly,lw,lf+18*U,()=>{legOpen=!legOpen}]);
 if(MB.tabs)placed.push(MB.tabs);const R=(ph?34:40)*U,cx=Math.min(bx+bw-pad-R-14*U,MB.tabs?MB.tabs[0]-R-24*U:1e9),cy=by+bh-pad-R-18*U;placed.push([cx-R,cy-R-20*U,2*R,2*R+20*U]);
 let sl=25;for(const n of [25,50,100,200,400])if(n*s<=170*U)sl=n;const sw=sl*s,sx=cx-R-30*U-sw,sy=by+bh-pad-26*U;placed.push([sx-8*U,sy-24*U,sw+16*U,40*U]);
 const bs=Math.round(44*U),bxx=bx+bw-pad-bs-6*U,byy=by+pad+8*U;placed.push([bxx,byy,bs,bs*3+12*U]);
 for(const m of M)placed.push([m[0]-m[7]*q*.8,m[1]-m[7]*q*.8,m[7]*q*1.6,m[7]*q*1.6]);
 const hit=(x,y,w,h)=>x<bx+4||y<by+4||x+w>bx+bw-4||y+h>by+bh-4||placed.some(r=>x<r[0]+r[2]&&x+w>r[0]&&y<r[1]+r[3]&&y+h>r[1]);
 ctx.font=font(fz);const L2=[];
 for(const [X,Y,,txt,tier,col,,r] of M){if(!txt||tier>lt)continue;const w=ctx.measureText(txt).width+8*U,h=fz+4*U,d0=r*q+4*U;
  place:for(const dist of [d0,d0+14*U,d0+30*U])for(const a of [0,3.1416,-1.5708,1.5708,-.7,.7,-2.44,2.44]){const lx=X+Math.cos(a)*(dist+w/2*Math.abs(Math.cos(a))),ly=Y+Math.sin(a)*(dist+h/2*Math.abs(Math.sin(a)));
   if(hit(lx-w/2,ly-h/2,w,h))continue;placed.push([lx-w/2,ly-h/2,w,h]);L2.push([txt,lx,ly,col,dist>d0?[X+Math.cos(a)*r*q,Y+Math.sin(a)*r*q,lx-Math.cos(a)*w/2,ly-Math.sin(a)*h/2]:null]);break place}}
 // region names in Cinzel, biggest first, where they fit on screen and clear of the panels and labels; fainter over uncharted land
 const LS='letterSpacing' in ctx,RL=[];
 for(const l of c.labs.slice().sort((a,b)=>b.rad-a.rad)){const fz2=clamp(12+Math.sqrt(l.rad*s)*2.3,15,44)*U,X=ox+l.x*s,Y=oy+l.y*s,nm=REG[RK[l.r]];if(l.rad*s<fz2*.8||X<bx-300||X>bx+bw+300||Y<by-60||Y>by+bh+60)continue;
  ctx.font=font(fz2,'700','Cinzel,serif');if(LS)ctx.letterSpacing=Math.round(3*U)+'px';const w=ctx.measureText(nm).width,h=fz2*.8;
  for(const dy of [0,-1.1,1.1,-2.2,2.2]){const y=Y+dy*fz2;if(hit(X-w/2,y-h,w,h*1.2))continue;placed.push([X-w/2,y-h,w,h*1.2]);RL.push([nm,X,y,fz2,l.r>=12,!fogAt(l.x,l.y)]);break}}
 ctx.textAlign='center';ctx.lineJoin='round';
 for(const [nm,X,Y,f,wat,fg] of RL){ctx.font=font(f,'700','Cinzel,serif');if(LS)ctx.letterSpacing=Math.round(3*U)+'px';ctx.strokeStyle='rgba(240,228,196,.55)';ctx.lineWidth=f*.16;ctx.strokeText(nm,X,Y);
  ctx.fillStyle=wat?`rgba(32,62,82,${fg?.5:.72})`:`rgba(60,38,20,${fg?.42:.7})`;ctx.fillText(nm,X,Y)}
 if(LS)ctx.letterSpacing='0px';
 const tips=[];for(const m of M){m[2](m[0],m[1],q);tips.push([m[0],m[1],m[6]])}
 ctx.font=font(fz);ctx.textAlign='center';
 for(const [txt,lx,ly,col,ln] of L2){if(ln){ctx.strokeStyle='rgba(43,29,16,.6)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(ln[0],ln[1]);ctx.lineTo(ln[2],ln[3]);ctx.stroke()}
  ctx.strokeStyle=HALO;ctx.lineWidth=4*U;ctx.strokeText(txt,lx,ly+fz*.35);ctx.fillStyle=col;ctx.fillText(txt,lx,ly+fz*.35)}
 // panels and controls on top
 jou();
 if(legOpen){parch(lx,ly,lw,lh2);ctx.font=font(lf,'600');ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText('Legend ▾',lx+12*U,ly+lf+8*U);
  LEG.forEach(([n,f],i)=>{const col=i/per|0,X=lx+10*U+col*cw,Y=ly+lf+22*U+(i%per)*lr+lr/2;f(X+12*U,Y,.8*U);ctx.font=font(lf,'600');ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(n,X+28*U,Y+lf*.36)})}
 else{parch(lx,ly,lw,lh2);ctx.font=font(lf,'600');ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText('Legend ▴',lx+12*U,ly+lf+6*U)}
 compass(cx,cy,R,U);
 ctx.fillStyle=INK;ctx.strokeStyle=INK;ctx.lineWidth=1.2;for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#f2e6c6':INK;ctx.fillRect(sx+sw*i/4,sy,sw/4,6*U);ctx.strokeRect(sx+sw*i/4,sy,sw/4,6*U)}
 ctx.font=font(13*U,'700','Cinzel,serif');ctx.textAlign='center';for(const [v,x] of [[0,sx],[sl/2,sx+sw/2],[sl,sx+sw]]){ctx.strokeStyle=HALO;ctx.lineWidth=3*U;ctx.strokeText(v,x,sy-5*U);ctx.fillStyle=INK;ctx.fillText(v,x,sy-5*U)}
 ctx.strokeStyle=HALO;ctx.strokeText('paces',sx+sw/2,sy+22*U);ctx.fillText('paces',sx+sw/2,sy+22*U);
 ctx.font=font(26*U,'700');btn(bxx,byy,bs,bs,'+',()=>goZoom(1.5),V.z<4);btn(bxx,byy+bs+6*U,bs,bs,'−',()=>goZoom(1/1.5),V.z>1);ctx.font=font(22*U,'700');btn(bxx,byy+2*bs+12*U,bs,bs,'⌖',home);
 ctx.restore();
 if(mapPtr){let b=null,bd=24*U;for(const q2 of tips){const d=Math.hypot(q2[0]-mapPtr.x,q2[1]-mapPtr.y);if(d<bd){bd=d;b=q2}} // the name under the pointer or the last tap
  if(b){const tf=17*U;ctx.font=font(tf);ctx.textAlign='center';const w=ctx.measureText(b[2]).width+20*U,x=clamp(b[0],bx+w/2,bx+bw-w/2),y=b[1]-tf-16*U;
   ctx.fillStyle='#120c06e6';ctx.fillRect(x-w/2,y-tf,w,tf+12*U);ctx.strokeStyle='#f5b942';ctx.lineWidth=2;ctx.strokeRect(x-w/2,y-tf,w,tf+12*U);ctx.fillStyle='#ffe9a8';ctx.fillText(b[2],x,y+2*U)}}}

// ---------- the minimap: north up, two zoom steps, the same icons smaller; click it to open the world map ----------
let MZ=lsGet('ks-mmz')==='1'?1:0,MM=null;
function drawMini(){const fsm=LAY==='fs',ph=LAY==='ph',rnd=fsm||ph;let mw,mh,mx,my,tw,B;
 if(fsm){mw=mh=Math.round(152*hz/kc);mx=Math.round(cv.width-168*hz/kc);my=Math.round(16*hz/kc);tw=MZ?60:120;B=Math.round(30*hz/kc)}
 else if(ph){const qc=$('qcard');mw=mh=216;mx=cv.width-mw-24;my=Math.round((qc.offsetTop+qc.offsetHeight+12)/kc)+(raid?100:0);tw=MZ?56:112;B=64}
 else{mw=320;mh=240;mx=cv.width-mw-16;my=16;tw=MZ?80:160;B=36}
 const c=chart(),s=mw/tw,th=mh/s,cx=S.x/T,cy=S.y/T,r=mw/2,u=hz/kc;
 if(fogDirty)fogPaint();ctx.save();
 if(rnd){ctx.beginPath();ctx.arc(mx+r,my+r,r+3*(fsm?u:1.6),0,TAU);ctx.fillStyle='#8a5a2b';ctx.fill();ctx.beginPath();ctx.arc(mx+r,my+r,r,0,TAU);ctx.fillStyle='#8eb0b5';ctx.fill();ctx.clip()}
 else{ctx.fillStyle='#120c06';ctx.fillRect(mx-5,my-5,mw+10,mh+10);ctx.fillStyle='#8eb0b5';ctx.fillRect(mx,my,mw,mh);ctx.beginPath();ctx.rect(mx,my,mw,mh);ctx.clip()}
 // the cache holds 1.5× the view round you and is repainted when you near its edge, the zoom changes or the fog moves
 const cw=Math.round(mw*1.5),chh=Math.round(mh*1.5);if(MC.width!==cw||MC.height!==chh){MC.width=cw;MC.height=chh;MC.o=null}
 if(!MC.o||MC.s!==s||Math.abs(cx-MC.o[0]-tw*.75)>tw*.2||Math.abs(cy-MC.o[1]-th*.75)>th*.2){MC.o=[Math.round(cx-tw*.75),Math.round(cy-th*.75)];MC.s=s}
 compose(MC,[MC.o,s,fogVer].join(),MC.o[0],MC.o[1],s,c.c);const sx=Math.round((cx-tw/2-MC.o[0])*s),sy=Math.round((cy-th/2-MC.o[1])*s),ox=mx-MC.o[0]*s-sx,oy=my-MC.o[1]*s-sy;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(MC,sx,sy,mw,mh,mx,my,mw,mh);
 const q=clamp(mw/330,.5,1)*(MZ?1.1:.9),M=marks((wx,wy)=>[ox+wx*s,oy+wy*s],(X,Y)=>X>mx-12&&X<mx+mw+12&&Y>my-12&&Y<my+mh+12,0);
 for(const m of M)if(m[3]!=='Quest'&&!(MZ&&m[3]==='The Village'))m[2](m[0],m[1],q*(m[3]==='The Village'?.8:1)); // the quest pin goes on last, held inside the rim
 ctx.restore();
 if(qTarget){let X=ox+qTarget.x/T*s,Y=oy+qTarget.y/T*s;if(rnd){const dx=X-mx-r,dy=Y-my-r,d=Math.hypot(dx,dy),f=Math.min(1,(r-8)/(d||1));X=mx+r+dx*f;Y=my+r+dy*f}else{X=clamp(X,mx+8,mx+mw-8);Y=clamp(Y,my+8,my+mh-8)}pin(X,Y,rnd&&ph?8:6)}
 // the north mark, then the zoom buttons down the left side
 {const nx=mx+mw/2,ny=rnd?my+2:my-1,nz=Math.round((ph?20:fsm?13*u:15));ctx.fillStyle='#120c06';ctx.beginPath();ctx.arc(nx,ny,nz*.85,0,TAU);ctx.fill();ctx.strokeStyle='#f5b942';ctx.lineWidth=2;ctx.stroke();
  ctx.font=font(nz,'700','Cinzel,serif');ctx.textAlign='center';ctx.fillStyle='#f5b942';ctx.fillText('N',nx,ny+nz*.36)}
 const bx=rnd?mx-B-6:mx-5-B-6,b1=rnd?my+mh/2-B+4:my+mh-2*B-8,bt=[[bx,b1,'+',MZ===0],[bx,b1+B+6,'−',MZ===1]];
 for(const [x,y,g,on] of bt){ctx.fillStyle='rgba(23,17,11,.88)';ctx.fillRect(x,y,B,B);ctx.strokeStyle=on?'#f5b942':'#6a5a3a';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,B-2,B-2);
  ctx.strokeStyle=on?'#f5b942':'#6a5a3a';ctx.lineWidth=Math.max(2,B/10);ctx.beginPath();ctx.moveTo(x+B*.28,y+B/2);ctx.lineTo(x+B*.72,y+B/2);if(g==='+'){ctx.moveTo(x+B/2,y+B*.28);ctx.lineTo(x+B/2,y+B*.72)}ctx.stroke()}
 MM={x:mx,y:my,w:mw,h:mh,rnd,btn:bt.map(([x,y,g])=>[x,y,B,B,g]),z:MZ};
 if(LAY==='a'){ctx.font='bold 24px "Alegreya Sans",sans-serif';ctx.textAlign='center';ctx.lineJoin='round';outlined(REG[curReg],mx+mw/2,my+mh+32,'#f5b942')}}

// ---------- input: on the canvas and the window, so src.html needs no hook ----------
const cvXY=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}};
const P=new Map();let drag=null,pinch=null,lpT=0,lastTap={t:0,x:0,y:0},lpAt=0;
const inBox=p=>MB&&p.x>=MB.bx&&p.y>=MB.by&&p.x<=MB.bx+MB.bw&&p.y<=MB.by+MB.bh;
const tileAt=p=>{const s=vs();return[V.cx+(p.x-MB.bx-MB.bw/2)/s,V.cy+(p.y-MB.by-MB.bh/2)/s]};
function pinUnder(p){const s=vs(),q=clamp(s*.9,.9,1.3)*MB.U;let b=-1,bd=16*MB.U;PINS.forEach((pp,i)=>{const X=MB.bx+MB.bw/2+(pp[0]-V.cx)*s,Y=MB.by+MB.bh/2+(pp[1]-V.cy)*s-11*q,d=Math.hypot(X-p.x,Y-p.y);if(d<bd){bd=d;b=i}});return b}
function tap(p){for(const h of HITS)if(p.x>=h[0]&&p.y>=h[1]&&p.x<=h[0]+h[2]&&p.y<=h[1]+h[3]){h[4]();return}
 if(!inBox(p))return;const i=pinUnder(p);if(i>=0){PINS.splice(i,1);pinSave();sfx('pin');mapPtr=null;return}
 const t=now();if(t-lastTap.t<350&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<40*MB.U){home();lastTap.t=0;return}lastTap={t,x:p.x,y:p.y};mapPtr=p}
function miniTap(p){if(!MM||uc||dlg||panel||title)return false;for(const [x,y,w,h,g] of MM.btn)if(p.x>=x-8&&p.y>=y-4&&p.x<=x+w+8&&p.y<=y+h+4){MZ=g==='+'?1:0;lsSet('ks-mmz',MZ);return true}
 const inside=MM.rnd?Math.hypot(p.x-MM.x-MM.w/2,p.y-MM.y-MM.h/2)<=MM.w/2:p.x>=MM.x&&p.y>=MM.y&&p.x<=MM.x+MM.w&&p.y<=MM.y+MM.h;if(inside){showMap=true;return true}return false}
cv.addEventListener('pointerdown',e=>{const p=cvXY(e);if(!showMap){if(!window.KSNOMINI&&miniTap(p))e.preventDefault();return}
 if(e.button===2||!MB)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,p);clearTimeout(lpT);
 if(P.size===1){drag={x:p.x,y:p.y,cx:V.cx,cy:V.cy,moved:0,used:0};if(e.pointerType!=='mouse'&&inBox(p))lpT=setTimeout(()=>{if(drag&&!drag.moved){drag.used=1;lpAt=now();const [tx,ty]=tileAt(p);addPin(tx,ty);try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}}},520)}
 else if(P.size===2){const [a,b]=[...P.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:V.z};if(drag)drag.used=1}});
cv.addEventListener('pointermove',e=>{if(!showMap)return;const p=cvXY(e);
 if(!P.has(e.pointerId)){if(e.pointerType==='mouse')mapPtr=p;return}P.set(e.pointerId,p);
 if(pinch&&P.size>=2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt(pinch.z*d/pinch.d/V.z,(a.x+b.x)/2,(a.y+b.y)/2);return}
 if(drag){if(!drag.moved&&Math.hypot(p.x-drag.x,p.y-drag.y)>8*(MB?MB.U:1)){drag.moved=1;clearTimeout(lpT);mapPtr=null}
  if(drag.moved&&!drag.used){const s=vs();setV(V.z,drag.cx-(p.x-drag.x)/s,drag.cy-(p.y-drag.y)/s)}}});
const up=e=>{if(!P.has(e.pointerId))return;const p=P.get(e.pointerId);P.delete(e.pointerId);clearTimeout(lpT);
 if(P.size<2)pinch=null;if(!P.size){if(drag&&!drag.moved&&!drag.used&&e.type==='pointerup'&&showMap)tap(p);drag=null}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!P.size)mapPtr=null});cv.addEventListener('pointercancel',up);
cv.addEventListener('contextmenu',e=>{if(!showMap||!MB)return;e.preventDefault();clearTimeout(lpT);if(drag)drag.used=1;if(now()-lpAt<1200)return;const p=cvXY(e);if(inBox(p)){const [tx,ty]=tileAt(p);addPin(tx,ty)}});
cv.addEventListener('wheel',e=>{if(!showMap||!MB)return;e.preventDefault();const p=cvXY(e);zoomAt(Math.exp(-e.deltaY*(e.deltaMode?.06:.0016)),p.x,p.y)},{passive:false});
addEventListener('keydown',e=>{if(!showMap||typing()||!MB)return;if(e.code==='Equal'||e.code==='NumpadAdd')goZoom(1.5);else if(e.code==='Minus'||e.code==='NumpadSubtract')goZoom(1/1.5);else if(e.code==='KeyC')home()});

{const idle=window.requestIdleCallback||setTimeout,pre=()=>{try{if(!CH&&!step())idle(pre)}catch(e){}};if(!window.KSNOMINI)idle(pre)} // paint the chart while the title is up, a stage at a time
window.KSMAP={chart:()=>(chart(),Math.round(chartMs)),get view(){return{z:V.z,cx:V.cx,cy:V.cy,tz:TV.z}},get box(){return MB},get mini(){return MM},get hits(){return HITS.map(h=>h.slice(0,4))},
 fogAt,get fogCount(){return fogN},pinXY:i=>{const s=vs(),q=clamp(s*.9,.9,1.3)*MB.U,p=PINS[i];return p&&{x:MB.bx+MB.bw/2+(p[0]-V.cx)*s,y:MB.by+MB.bh/2+(p[1]-V.cy)*s-11*q}},get fogKey(){return fogK},get pins(){return PINS.map(p=>p.slice())},toCanvas:(tx,ty)=>{const s=vs();return{x:MB.bx+MB.bw/2+(tx-V.cx)*s,y:MB.by+MB.bh/2+(ty-V.cy)*s}}};
return function(){fogTick();pinLoad();
 const ta=showMap?'none':'';if(ta!==tchOn){tchOn=ta;cv.style.touchAction=ta} // pinch and drag on the open map are ours, not the page's
 if(!window.KSNOMINI)drawMini();else MM=null;
 if(!showMap){wasOpen=0;mapPtr=null;P.clear();drag=pinch=null;return}
 drawWorld()}})();
