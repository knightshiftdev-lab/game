// ---------- Knight Shift audio (WebAudio, all synthesized, no files). Owner: audio agent. Contract: KNIGHT-SHIFT-NIGHT-PROMPT.md 2b ----------
// KSAUDIO.sfx(name,{vol}) · mood(name) · setMuted(b) · muted() · setVolume(music,sfx)
// KSAUDIO.renderMood(name,s) / renderSfx(name,s) → Promise<Float32Array> (44.1 kHz mono, unit level: not scaled by setVolume)
// Music is written bar by bar from seeded motifs in medieval modes. Each mood keeps one theme (X) and draws fresh answering
// phrases every 32 bars, so it stays recognisable without looping the same half minute. Nothing here copies an existing tune.
window.KSAUDIO=(()=>{
const AC=window.AudioContext||window.webkitAudioContext,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,
 cl=(x,d)=>(x=parseFloat(x),isFinite(x)?Math.min(1,Math.max(0,x)):d),V={m:.25,s:.5,mu:false},
 save=()=>{try{localStorage.setItem('ks_audio',JSON.stringify(V))}catch(e){}},
 quiet=q=>{q&&q.catch&&q.catch(()=>{})}; // resume()/suspend() promises must never surface as console errors
try{const o=JSON.parse(localStorage.getItem('ks_audio'))||{};V.m=cl(o.m,V.m);V.s=cl(o.s,V.s);V.mu=o.mu===true}catch(e){}
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},
 mh=m=>440*2**((m-69)/12),r=Math.random,j=(x,a=.08)=>x*(1+(r()-.5)*a),NB=new WeakMap(),IR=new WeakMap();

// ---- building blocks: every sound is oscillators or looped noise through a filter and an envelope ----
function nb(c){let b=NB.get(c);if(!b){b=c.createBuffer(1,c.sampleRate*1.2|0,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=r()*2-1;NB.set(c,b)}return b}
function ir(c){let b=IR.get(c);if(!b){const sr=c.sampleRate,n=sr*2.6|0,k=c.destination.channelCount>1?2:1;b=c.createBuffer(k,n,sr); // warm decaying noise = a small stone hall; seeded, so a held drone gets the same reverb level every session
 for(let ch=0;ch<k;ch++){const d=b.getChannelData(ch),R=rng(7+ch);let l=0;for(let i=sr*.012|0;i<n;i++){l+=(R()*2-1-l)*.3;d[i]=l*(1-i/n)**3}}IR.set(c,b)}return b}
// O: oscillator. o.a attack, then exp decay over d, or with o.s: hold for d and release over o.s. f2/lp2 glide over the whole sound.
function O(c,out,t,f,d,o={}){const s=c.createOscillator(),g=c.createGain(),a=o.a||.005,v=o.v||.2;let n=s;
 s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+a+d);
 if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*o.vib,t+Math.min(d,.6)+.01);l.connect(lg).connect(s.frequency);l.start(t);l.stop(t+a+d+(o.s||0)+.05)}
 if(o.lp){n=c.createBiquadFilter();n.frequency.setValueAtTime(o.lp,t);if(o.lp2)n.frequency.exponentialRampToValueAtTime(o.lp2,t+a+d);n.type=o.ft||'lowpass';n.Q.value=o.q||.7;s.connect(n)}
 g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);let e;
 if(o.s){const h=t+Math.max(a,d);g.gain.setValueAtTime(v,h);g.gain.setTargetAtTime(0,h,o.s/4);e=h+o.s}else{g.gain.exponentialRampToValueAtTime(1e-4,t+a+d);e=t+a+d}
 n.connect(g).connect(out);s.start(t);s.stop(e+.02)}
// N: filtered noise burst
function N(c,out,t,d,o={}){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),a=o.a||.003;
 s.buffer=nb(c);s.loop=true;f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1e3,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+a+d);f.Q.value=o.q||1;
 g.gain.value=0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.1,t+a);g.gain.exponentialRampToValueAtTime(1e-4,t+a+d);
 s.connect(f).connect(g).connect(out);s.start(t,r());s.stop(t+a+d+.02)}
// am: a gain that flutters at f Hz (moth wings, the wyrm's growl)
function am(c,out,t,d,f){const g=c.createGain(),l=c.createOscillator(),lg=c.createGain();g.gain.value=lg.gain.value=.5;l.frequency.value=f;l.connect(lg).connect(g.gain);g.connect(out);l.start(t);l.stop(t+d);return g}

// ---- instruments (f in Hz, d = note length in s, v = peak) ----
const INS={
 harp:(c,o,t,f,d,v)=>{O(c,o,t,f,1.5,{type:'triangle',v,a:.004});O(c,o,t,f*2,.7,{v:v*.3,a:.004});O(c,o,t,f*3,.3,{v:v*.1,a:.003})},
 lute:(c,o,t,f,d,v)=>{O(c,o,t,f,.75,{type:'sawtooth',v:v*.7,a:.004,lp:f*6,lp2:f*1.2,q:1.5});O(c,o,t,f,.45,{v:v*.5,a:.004})},
 rec:(c,o,t,f,d,v)=>{O(c,o,t,f,d,{a:.045,s:.14,v,vib:.005});O(c,o,t,f,d,{type:'triangle',a:.06,s:.12,v:v*.3,vib:.005});N(c,o,t,.04,{f:f*3,q:2,v:v*.25,a:.008})}, // recorder: soft chiff, late vibrato
 shawm:(c,o,t,f,d,v)=>{O(c,o,t,f,d,{type:'sawtooth',a:.03,s:.1,v,vib:.004,lp:f*3.5});O(c,o,t,f,d,{a:.03,s:.1,v:v*.5})}, // reedy, filtered so it never buzzes
 bass:(c,o,t,f,d,v)=>{O(c,o,t,f,d,{type:'triangle',a:.012,s:.1,v});O(c,o,t,f*2,d,{a:.012,s:.08,v:v*.2})},
 drone:(c,o,t,f,d,v)=>{O(c,o,t,f,d,{a:.9,s:1.4,v});O(c,o,t,f*2,d,{type:'triangle',a:1.1,s:1.4,v:v*.3});O(c,o,t,f*3,d,{a:1.2,s:1.4,v:v*.12})}, // open fifth, like a hurdy-gurdy far off
 x:(c,o,t,v)=>{O(c,o,t,115,.3,{f2:50,v});N(c,o,t,.05,{ft:'lowpass',f:700,v:v*.35})}, // frame drum
 o:(c,o,t,v)=>O(c,o,t,210,.16,{f2:120,v:v*.6}), // small tom
 t:(c,o,t,v)=>N(c,o,t,.025,{ft:'highpass',f:7000,v:v*.4}) // tick
};
const notes=(c,o,t,ms,dt,v,ins='harp',d=.4)=>ms.forEach((m,k)=>INS[ins](c,o,t+k*dt,mh(m),d,v));

// ---- sound effects ----
const SFX={
 step_grass:(c,o,t)=>N(c,o,t,.06,{f:j(2400,.4),q:.7,v:j(.05,.3),a:.012}),
 step_stone:(c,o,t)=>{N(c,o,t,.03,{ft:'highpass',f:j(2800,.3),v:j(.035,.3)});O(c,o,t,j(170,.2),.045,{f2:90,v:.05})},
 step_sand:(c,o,t)=>N(c,o,t,.08,{ft:'lowpass',f:j(1300,.3),v:j(.09,.3),a:.02}),
 step_snow:(c,o,t)=>{N(c,o,t,.09,{f:j(1000,.3),q:1.2,v:j(.09,.3),a:.025});N(c,o,t+.02,.05,{ft:'highpass',f:5000,v:.012})},
 chop:(c,o,t)=>{const f=j(200);O(c,o,t,f,.13,{type:'triangle',f2:f/2,v:.3});N(c,o,t,.06,{f:j(1000),q:1.3,v:.2})},
 mine:(c,o,t)=>{const f=j(1150,.05);N(c,o,t,.025,{ft:'highpass',f:3000,v:.15});O(c,o,t,f,.3,{v:.09});O(c,o,t,f*1.47,.2,{v:.05});O(c,o,t,f*2.09,.12,{v:.03})},
 mine_ore:(c,o,t)=>{SFX.mine(c,o,t);notes(c,o,t+.09,[88,93],.08,.06)},
 fish_cast:(c,o,t)=>{N(c,o,t,.28,{f:450,f2:2600,q:1.5,v:.14,a:.08});N(c,o,t+.42,.1,{ft:'lowpass',f:800,v:.1});O(c,o,t+.42,300,.08,{f2:600,v:.05})},
 fish_catch:(c,o,t)=>{SFX.splash(c,o,t);notes(c,o,t+.12,[74,79,83],.08,.08)},
 hit:(c,o,t)=>{O(c,o,t,j(210),.12,{f2:70,v:.32});N(c,o,t,.05,{f:j(1700),q:.9,v:.16})},
 crit:(c,o,t)=>{SFX.hit(c,o,t);O(c,o,t+.01,1320,.35,{type:'triangle',v:.07});O(c,o,t+.01,1985,.25,{v:.05})},
 hurt:(c,o,t)=>{O(c,o,t,j(320),.17,{type:'triangle',f2:130,v:.28});N(c,o,t,.09,{ft:'lowpass',f:900,v:.18})},
 die:(c,o,t)=>{O(c,o,t,110,.7,{f2:40,v:.35});N(c,o,t,.25,{ft:'lowpass',f:500,v:.18});notes(c,o,t+.15,[69,65,62,57],.22,.09)},
 roll:(c,o,t)=>{N(c,o,t,.22,{f:300,f2:1300,q:.8,v:.1,a:.05});O(c,o,t+.26,95,.07,{v:.1})},
 eat:(c,o,t)=>{for(let k=0;k<3;k++)N(c,o,t+k*.11,.045,{f:j(1900,.3),q:1.5,v:.14});O(c,o,t+.36,260,.1,{f2:170,v:.08})},
 coin:(c,o,t)=>{O(c,o,t,1976,.12,{v:.1});O(c,o,t+.06,2637,.3,{v:.09})},
 sell:(c,o,t)=>{SFX.coin(c,o,t);O(c,o,t+.12,2349,.12,{v:.07});O(c,o,t+.17,3136,.3,{v:.06})},
 build:(c,o,t)=>{for(const k of[0,.17]){O(c,o,t+k,j(250),.08,{type:'triangle',f2:120,v:.25});N(c,o,t+k,.04,{f:1300,q:1.2,v:.14})}},
 level_up:(c,o,t)=>{notes(c,o,t,[62,66,69,74,78],.075,.1);INS.rec(c,o,t+.38,mh(81),.5,.11);notes(c,o,t+.38,[62,69,74],0,.06)},
 quest:(c,o,t)=>{notes(c,o,t,[67,74,71,79],.11,.1,'lute');INS.rec(c,o,t+.44,mh(83),.45,.1);notes(c,o,t+.44,[55,62,71],0,.06)},
 lamp_light:(c,o,t)=>{N(c,o,t,.3,{ft:'lowpass',f:250,f2:2200,v:.12,a:.08});notes(c,o,t+.12,[81,88],.08,.05)},
 door:(c,o,t)=>{O(c,o,t,70,.35,{type:'sawtooth',f2:108,v:.06,a:.05,lp:900});O(c,o,t+.38,120,.16,{f2:55,v:.28});N(c,o,t+.38,.08,{ft:'lowpass',f:600,v:.14})},
 chest:(c,o,t)=>{O(c,o,t,90,.22,{type:'sawtooth',f2:130,v:.05,a:.04,lp:1000});O(c,o,t+.24,140,.1,{f2:70,v:.2});notes(c,o,t+.32,[84,91],.07,.06)},
 slam_warn:(c,o,t)=>{O(c,o,t,42,.12,{type:'triangle',f2:120,a:.82,v:.35});N(c,o,t,.12,{ft:'lowpass',f:120,f2:900,a:.82,v:.22});O(c,o,t,84,.12,{type:'sawtooth',f2:240,a:.82,v:.05,lp:400})}, // 0.9 s crescendo = the slam wind-up
 slam:(c,o,t)=>{O(c,o,t,95,.55,{f2:32,v:.5});O(c,o,t,60,.3,{type:'triangle',v:.2});N(c,o,t,.45,{ft:'lowpass',f:800,f2:150,v:.35})},
 wyrm_roar:(c,o,t)=>{const g=am(c,o,t,2.6,21);O(c,g,t,74,1.8,{type:'sawtooth',f2:47,a:.35,v:.3,lp:420});O(c,g,t,111,1.6,{type:'sawtooth',f2:70,a:.4,v:.14,lp:420});N(c,o,t,1.7,{ft:'lowpass',f:520,f2:160,a:.3,v:.16});O(c,o,t,55,2,{f2:38,a:.3,v:.25})},
 moth:(c,o,t)=>N(c,am(c,o,t,.5,27),t,.35,{f:j(2600,.2),q:2.5,v:.08,a:.05}),
 splash:(c,o,t)=>{N(c,o,t,.4,{ft:'lowpass',f:4000,f2:350,v:.22});O(c,o,t+.1,500,.06,{f2:900,v:.05});O(c,o,t+.19,650,.05,{f2:1100,v:.04})},
 waystone:(c,o,t)=>{notes(c,o,t,[69,72,74,76,79,81,84],.06,.07);INS.rec(c,o,t+.45,mh(88),.6,.07);N(c,o,t,.9,{f:5000,q:4,v:.03,a:.3})},
 travel:(c,o,t)=>{N(c,o,t,.6,{f:300,f2:3200,q:1.2,v:.12,a:.45});notes(c,o,t+.35,[76,79,83,86,91],.09,.06)},
 ui_click:(c,o,t)=>O(c,o,t,1250,.035,{type:'triangle',v:.07}),
 ui_open:(c,o,t)=>{N(c,o,t,.07,{f:1400,f2:3200,q:.8,v:.05,a:.02});O(c,o,t,660,.09,{v:.06});O(c,o,t+.06,880,.14,{v:.06})},
 ui_close:(c,o,t)=>{N(c,o,t,.06,{f:3200,f2:1400,q:.8,v:.05,a:.02});O(c,o,t,880,.08,{v:.05});O(c,o,t+.05,587,.14,{v:.06})},
 // v0.14: horse, stable, upgrades, parchment map
 discover:(c,o,t)=>{notes(c,o,t,[76,83,88],.1,.09);N(c,o,t+.2,.6,{f:6e3,q:3,v:.02,a:.2})},
 beacon:(c,o,t)=>{N(c,o,t,.45,{ft:'lowpass',f:160,f2:2400,a:.08,v:.1});O(c,o,t,50,.4,{f2:100,a:.05,v:.1});[50,57,62].forEach(m=>O(c,o,t+.3,mh(m),.8,{type:'triangle',a:.5,s:.8,v:.03}));for(let k=0;k<6;k++)N(c,o,t+.3+r()*.9,.02,{ft:'highpass',f:3e3,v:.02})},
 hoof_road:(c,o,t)=>{const f=j(420,.15);O(c,o,t,f,.06,{type:'triangle',f2:f*.6,v:.22});N(c,o,t,.03,{f:j(2200,.2),q:2,v:.14})}, // hollow clop, a new pitch every call
 hoof_grass:(c,o,t)=>{O(c,o,t,j(130,.15),.08,{f2:70,v:.16});N(c,o,t,.06,{ft:'lowpass',f:j(800,.2),v:.08,a:.01})},
 whinny:(c,o,t)=>{const g=am(c,o,t,.8,j(15,.1)),f=j(880,.06); // saw through two formant bandpasses, fluttered: a neigh, small and cute
  for(const[b,q]of[[1200,3],[2600,4]])O(c,g,t,f,.55,{type:'sawtooth',f2:f*.5,a:.05,v:.5,vib:.03,lp:b,ft:'bandpass',q});N(c,o,t+.5,.2,{ft:'lowpass',f:900,v:.04,a:.04})},
 mount:(c,o,t)=>{L2(c,o,t,110,160);O(c,o,t+.26,95,.14,{f2:55,v:.15});N(c,o,t+.26,.06,{ft:'lowpass',f:500,v:.08})},
 dismount:(c,o,t)=>{L2(c,o,t,160,110);O(c,o,t+.24,140,.1,{f2:70,v:.17});N(c,o,t+.24,.05,{ft:'lowpass',f:900,v:.09})},
 buy_horse:(c,o,t)=>{SFX.sell(c,o,t);SFX.whinny(c,o,t+.45)},
 upgrade:(c,o,t)=>{N(c,o,t,.02,{ft:'highpass',f:4e3,v:.12});[1,2.76,5.4].forEach((k,i)=>O(c,o,t,1180*k,.8/(i+1),{v:.09/(i+1)}));notes(c,o,t+.2,[72,76,79,84],.08,.07)}, // anvil partials, then a rising chime
 map_open:(c,o,t)=>RU(c,o,t,1500,3500),
 map_close:(c,o,t)=>RU(c,o,t,3500,1500),
 pin:(c,o,t)=>{O(c,o,t,j(1500,.05),.05,{type:'triangle',v:.21});O(c,o,t,620,.04,{v:.1})},
 home_custom:(c,o,t)=>{N(c,o,t,.18,{f:1800,f2:3600,q:1.2,v:.3,a:.07});N(c,o,t+.2,.24,{f:3400,f2:1500,q:1.2,v:.27,a:.09})}
};
// leather creak (a stick-slip flutter) and parchment rustle (a swish plus random crinkles)
function L2(c,o,t,f,f2){O(c,am(c,o,t,.3,38),t,f,.22,{type:'sawtooth',f2,a:.06,v:.06,lp:1200})}
function RU(c,o,t,f,f2){N(c,o,t,.3,{f,f2,q:.6,v:.22,a:.08});for(let k=0;k<6;k++)N(c,o,t+r()*.3,.03,{f:j(3e3,.6),q:2,v:.16})}

// ---- music ----
// A/B: chord per bar as a scale degree (B is used in the third phrase of every 32 bars). lead/arp: instruments. rh: note lengths
// in eighths for motifs, rr: rest chance, ld: chance a 2-bar slot has melody. ap: arp pattern over chord tones, ast: arp step
// (eighths), ad: arp density, ao: arp octave. dr: 16ths, x drum o tom t tick. v*: peaks; g: mood level.
const DOR=[0,2,3,5,7,9,10],MIX=[0,2,4,5,7,9,10],AEO=[0,2,3,5,7,8,10],PHR=[0,1,3,5,7,8,10],MO={
 title:{s:11,bpm:66,root:50,mode:DOR,A:[0,0,6,6,3,3,0,0],B:[2,2,6,6,3,3,4,4],lead:'rec',ld:.85,rh:[2,2,2,4,3,1,6],rr:.1,arp:'harp',ap:[0,1,2,3,4,3,2,1],ast:1,ad:.9,ao:0,bass:'drone',vl:0.066,va:0.075,vb:0.103,wet:.5,g:1},
 village_day:{s:23,bpm:100,root:55,mode:MIX,A:[0,0,3,3,6,6,0,0],B:[3,3,0,0,6,6,4,4],lead:'rec',ld:1,rh:[1,1,2,2,2,3,4],rr:.08,arp:'lute',ap:[0,2,1,2,0,2,1,2],ast:1,ad:.95,ao:0,bass:'pulse',dr:'x.......x...t.t.',vl:0.077,va:0.075,vb:0.103,vd:.12,wet:.3,g:1},
 night_shift:{s:37,bpm:60,root:57,mode:DOR,A:[0,0,3,3,0,0,6,6],B:[2,2,6,6,3,3,4,4],lead:'rec',ld:.5,rh:[2,3,4,4,6],rr:.2,arp:'harp',ap:[0,2,1,3],ast:2,ad:.75,ao:0,bass:'drone',vl:0.07,va:0.088,vb:0.103,wet:.55,g:1},
 combat:{s:41,bpm:132,root:52,mode:DOR,A:[0,0,6,6,0,0,3,3],B:[2,2,6,6,3,3,4,4],lead:'shawm',ld:.9,rh:[1,1,1,2,2,3],rr:.1,arp:'lute',ap:[0,1,2,1,0,1,2,3],ast:1,ad:.7,ao:0,bass:'ost',dr:'x..x..x.x...o.o.',vl:0.063,va:0.062,vb:0.115,vd:.18,wet:.2,g:1},
 raid:{s:53,bpm:116,root:50,mode:PHR,A:[0,0,1,1,0,0,6,6],B:[5,5,6,6,1,1,0,0],lead:'shawm',ld:.85,rh:[1,1,2,2,3,4],rr:.12,arp:'harp',ap:[0,1,2,3,2,1],ast:1,ad:.6,ao:1,bass:'ost',drone:1,dr:'x.x...x.x.x.o.oo',vl:0.063,va:0.062,vb:0.115,vd:.2,wet:.3,g:1},
 undercroft:{s:67,bpm:52,root:54,mode:AEO,A:[0,0,5,5,3,3,4,4],B:[5,5,6,6,0,0,0,0],lead:'rec',ld:.35,rh:[3,4,4,6,8],rr:.25,arp:'harp',ap:[4,2,5,1],ast:2,ad:.6,ao:1,bass:'drone',vl:0.05,va:0.088,vb:0.115,wet:.65,g:1},
 stable:{s:79,bpm:64,root:53,mode:MIX,A:[0,0,3,3,5,5,0,0],B:[3,3,6,6,0,0,4,4],lead:'lute',ld:.6,rh:[2,2,3,4,4,6],rr:.15,arp:'harp',ap:[0,2,3,4,3,2,1,2],ast:1,ad:.85,ao:0,bass:'drone',vl:0.24,va:0.15,vb:0.07,wet:.5,g:1} // v0.14: plucked lute and harp over a soft drone
};
// a 2-bar motif: [{s start, l length (eighths), o degree above the bar's chord root}]; strong beats and long notes land on chord tones
function motif(R,M){const n=[],snap=x=>x+[0,-1,0,-1,0,-1,1][(x%7+7)%7];let s=0,x=snap(R()*5|0);
 while(s<16){let l=M.rh[R()*M.rh.length|0];if(s<8&&s+l>8)l=8-s;l=Math.min(l,16-s);if(s%8===0||l>=3)x=snap(x);
  if(!n.length||R()>M.rr)n.push({s,l,o:x});s+=l;x=Math.max(-2,Math.min(9,x+[-2,-1,-1,0,1,1,2,3,-3][R()*9|0]))}
 n[n.length-1].o=snap(n[n.length-1].o);return n}
// schedule bar p.b of a mood player at p.t (the caller advances p.t and p.b)
function bar(c,p){const M=p.M,b=p.b,cy=b>>5,ph=b>>3&3,i=b&7,E=30/M.bpm,t=p.t,o=p.g,ch=(ph===2?M.B:M.A)[i],
  hz=(d,oc)=>mh(M.root+12*(oc+Math.floor(d/7))+M.mode[(d%7+7)%7]),H=k=>rng(M.s*7919+k)();
 if((M.bass==='drone'||M.drone)&&!(i&1))INS.drone(c,o,t,hz(ch,-1),16*E,M.vb);
 if(M.bass==='pulse')for(let k=0;k<8;k+=2)INS.bass(c,o,t+k*E,hz(ch+(k&2?4:0),-1),1.7*E,M.vb);
 if(M.bass==='ost')[0,0,4,0,7,0,4,2].forEach((d,k)=>INS.bass(c,o,t+k*E,hz(ch+d,-1),.8*E,M.vb*(k?.8:1)));
 if(M.dr)for(let k=0;k<16;k++)if(M.dr[k]!=='.')INS[M.dr[k]](c,o,t+k*E/2,M.vd*(k%8?.65:1));
 if(p.cy!==cy){p.cy=cy;const R=rng(M.s+cy*977);p.X=motif(rng(M.s),M);p.Y=motif(R,M);p.Z=motif(R,M);p.W=motif(R,M)}
 const s=['X Xv Y Xe','- Yv - Xe','Z Zv W Ze','X Xv Yv Xe'][ph].split(' ')[i>>1],m=p[s[0]],h=(i&1)*8,on=m&&H(9e5+(b>>1))<M.ld, // 4 phrases of 8 bars, 2-bar slots
  ap=cy&1?[...M.ap].reverse():M.ap;
 for(let k=0;k<8;k+=M.ast)if(H(b*8+k)<M.ad)INS[M.arp](c,o,t+k*E,hz(ch+[0,2,4,7,9,11][ap[k/M.ast%ap.length]],M.ao),M.ast*E,M.va*(on?1:1.7)); // the arp steps up where the lead rests (keeps bar-to-bar level within ~3 dB)
 if(on)m.forEach((n,k)=>{if(n.s<h||n.s>=h+8)return;let x=n.o,l=n.l;
  if(k===m.length-1){if(s[1]==='v')x+=x>3?-2:2;if(s[1]==='e'){x=x>3?7:0;l=16-n.s}}
  let d=ch+x;while(d>10)d-=7;while(d<0)d+=7;INS[M.lead](c,o,t+(n.s-h)*E,hz(d,1),l*E*.9,M.vl)})}

// ---- mixer: music dry+wet and sfx dry+wet, all into a mute gain ----
function graph(c,m,s,on){const n=()=>c.createGain(),x=n(),rv=c.createConvolver(),md=n(),mw=n(),sd=n(),sw=n(),sfx=n();
 x.gain.value=on;x.connect(c.destination);rv.buffer=ir(c);rv.connect(x);md.gain.value=mw.gain.value=m;sd.gain.value=s;sw.gain.value=s*.12;
 // highpass the reverb send: a held low note sampled a random peak of the noise IR (undercroft's B2 drone came out 10 dB hot)
 const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=380;hp.connect(rv);
 md.connect(x);mw.connect(hp);sd.connect(x);sw.connect(hp);sfx.connect(sd);sfx.connect(sw);return{x,md,mw,sd,sw,sfx}}
function player(c,G,n,t,b){const p={n,M:MO[n],t,b,cy:-1,g:c.createGain(),w:c.createGain()};p.w.gain.value=p.M.wet;p.g.connect(G.md);p.g.connect(p.w).connect(G.mw);return p}

let C=null,G=null,cur=null,want=null,P=[];const last={},L={},EV=['pointerdown','keydown','touchstart','touchend'];
const ramp=(a,v,d=.08)=>{const t=C.currentTime;a.cancelScheduledValues(t);a.setValueAtTime(a.value,t);a.linearRampToValueAtTime(v,t+d)};
function tick(){try{const now=C.currentTime;P=P.filter(p=>{if(p.end&&now>p.end+6){p.g.disconnect();return 0}return 1});
 for(const p of P){if(p.end&&p.t>p.end)continue;if(p.t<now)p.t=now+.03;while(p.t<now+.3){if(!V.mu)bar(C,p);p.t+=240/p.M.bpm;p.b++}}}catch(e){}}
function wake(){try{if(!C){if(!AC)return;C=new AC();G=graph(C,V.m,V.s,V.mu?0:1);setInterval(tick,120);
  document.addEventListener('visibilitychange',()=>{try{quiet(document.hidden?C.suspend():C.resume())}catch(e){}});if(want)mood(want)}
 if(C.state==='running')EV.forEach(e=>removeEventListener(e,wake,true));else quiet(C.resume())}catch(e){}}
EV.forEach(e=>addEventListener(e,wake,true)); // autoplay rules: the context is made on the first gesture, never before

function mood(n){try{if(n!=='silence'&&!MO[n])return;want=n;if(!C||n===cur)return;cur=n;const t=C.currentTime;
 for(const p of P)if(!p.end){p.end=t+2;last[p.n]=p.b;ramp(p.g.gain,0,2)}
 const q=P.find(p=>p.n===n);if(q){q.end=0;ramp(q.g.gain,q.M.g,2)} // still fading out (a monster that keeps re-aggroing): bring it back, at most one player per mood
 else if(MO[n]){const p=player(C,G,n,t+.05,last[n]+7&~7);p.g.gain.setValueAtTime(0,t);p.g.gain.linearRampToValueAtTime(p.M.g,t+2);P.push(p)}}catch(e){}} // resume at the next phrase
function sfx(n,o){try{if(!C||V.mu||!SFX[n])return;const t=C.currentTime;if(t-(L[n]??-1)<.035)return;L[n]=t; // no machine-gun stacking
 const g=C.createGain();g.gain.value=cl(o&&o.vol,1);g.connect(G.sfx);SFX[n](C,g,t+.01)}catch(e){}}
function render(s,f){return new Promise(res=>{try{const c=new OAC(1,Math.max(1,Math.round(44100*s)),44100);f(c,graph(c,1,1,1));
 c.startRendering().then(b=>res(b.getChannelData(0)),()=>res(new Float32Array(0)))}catch(e){res(new Float32Array(0))}})}
return{sfx,mood,
 setMuted(b){V.mu=!!b;save();try{if(G)ramp(G.x.gain,V.mu?0:1)}catch(e){}},
 muted:()=>V.mu,
 setVolume(m,s){V.m=cl(m,V.m);V.s=cl(s,V.s);save();try{if(G){ramp(G.md.gain,V.m);ramp(G.mw.gain,V.m);ramp(G.sd.gain,V.s);ramp(G.sw.gain,V.s*.12)}}catch(e){}},
 // offline: schedule in 2 s chunks via suspend(), because nodes queued but not yet started still cost render time (long renders went quadratic)
 renderMood:(n,s=10)=>render(s,(c,G2)=>{if(!MO[n])return;const p=player(c,G2,n,0,0);p.g.gain.value=p.M.g;
  const go=k=>{try{while(p.t<Math.min(s,2*k+4)){bar(c,p);p.t+=240/p.M.bpm;p.b++}if(c.suspend&&2*k+2<s)c.suspend(2*k+2).then(()=>{go(k+1);quiet(c.resume())});else while(p.t<s){bar(c,p);p.t+=240/p.M.bpm;p.b++}}catch(e){}};go(0)}),
 renderSfx:(n,s=3)=>render(s,(c,G2)=>SFX[n]&&SFX[n](c,G2.sfx,.01))};
})();
