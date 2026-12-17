// ---------- v0.15 Foundations: the skill, item and recipe tables. Data first; the game reads levels, gates, perks and costs from here ----------
// XPT[L]: the XP where level L starts (level 1 = 0, the top is 99). Up to level 40 it is the pre-v0.15 curve, 12·(L-1)², so nobody's pace changes;
// from 40 on each level costs 2^(1/7) times the one before, as in RuneScape (level 99 is about 7 million XP; the old curve had it at 115,248).
const MAXLV=99,XP_MAX=1e9,MILES=[5,10,20,30,50,75,99],XPT=[0,0];
for(let l=1;l<MAXLV;l++)XPT.push(XPT[l]+Math.round(12*(2*l-1)*Math.max(1,2**((l-40)/7))));
const lvlOf=xp=>{let L=1;while(L<MAXLV&&xp>=XPT[L+1])L++;return L};
// a skill: n name, g group, live 1 once it does something in the game (only those show in the Skills panel), old: the pre-v0.15 save key it converts
// from, title: the name a level-99 knight earns, d: one line for the panel, un: [level, what it gives] beyond the item and recipe gates below,
// dbl: [level, chance] of a double drop when gathering. The order is the panel's order.
const SKILL={
 att:{n:'Attack',g:'Combat',live:1,old:'combat',title:'Blade Master',d:'Sword mastery. Rises with every monster you fell.',un:[[1,'Sword damage: +1 for every 4 levels of Attack and Strength together']]},
 str:{n:'Strength',g:'Combat',live:1,old:'combat',title:'Giant of the Watch',d:'The weight behind the blade.',un:[[1,'Sword damage: +1 for every 4 levels of Attack and Strength together']]},
 def:{n:'Defence',g:'Combat',live:1,old:'combat',title:'Shield of the Realm',d:'How much you can take.',un:[[1,'+2 health for every level']]},
 fish:{n:'Fishing',g:'Gathering',live:1,old:'fish',title:'Master Angler',d:'Rivers, lakes and the sea.',un:[[1,'A fish heals 8 health, +1 for every 2 levels; the finer kinds heal more'],[1,'Each level lands the catch a little faster'],[1,'Every kind you land goes into the Fish Book']]},
 farm:{n:'Farming',g:'Gathering',title:'Master Farmer',d:'Crops, herbs and animals.'},
 mine:{n:'Mining',g:'Gathering',live:1,old:'mine',title:'Master Miner',d:'Stone and ore from the hills.',un:[[1,'Each level mines a little faster'],[25,'A vein of ore now and then hides a gem (1 in 40)']],dbl:[[10,.25],[20,.5]]},
 wood:{n:'Woodcutting',g:'Gathering',live:1,old:'wood',title:'Master Woodcutter',d:'Timber from the forests.',un:[[1,'Each level chops a little faster']],dbl:[[10,.25],[20,.5]]},
 smith:{n:'Smithing',g:'Production',live:1,title:'Master Smith',d:'Bars, blades, armour and tools.',un:[[1,"Smelt and forge at Brenna's stall or an outpost smith: your own work costs no gold"]],dbl:[[10,.1],[30,.2],[50,.3]]},
 cook:{n:'Cooking',g:'Production',live:1,title:'Master Cook',d:'Meals that heal far more than raw fish.',un:[[1,'Cook at the village fire, a campfire or the hearth of a house: a cooked fish heals 10 more than raw, the finer kinds more still'],[1,'A dish burns 4 times in 10 at the level it opens, never 10 levels later']],dbl:[[10,.1],[30,.2],[50,.3]]},
 craft:{n:'Crafting',g:'Production',live:1,old:'build',title:'Master Builder',d:'Houses today; furniture and tools to come.'},
 alch:{n:'Alchemy',g:'Production',title:'Master Alchemist',d:'Potions and elixirs.'},
 hunt:{n:'Hunting',g:'Exploration',title:'Master Hunter',d:'Tracking the wildlife.'},
 arch:{n:'Archaeology',g:'Exploration',title:'Master Archaeologist',d:'Ruins, relics and lost lore.'},
 surv:{n:'Survival',g:'Exploration',title:'Master Survivor',d:'Fire, shelter and hard country.'},
 expl:{n:'Exploration',g:'Exploration',title:'Master Explorer',d:'Finding what nobody has found.'},
 magic:{n:'Magic',g:'Exploration',title:'Archmage',d:'Fire, Ice, Light and Dark.'}};
// an item: n name, p Brenna's price, kind, d one line; gathered ones add skill, lv (the level its source needs), xp for each one gathered and
// at (where it is found, for the unlock list). The first 8 are the pre-v0.16 items: every shop row shows them; the later ones show once you hold one.
// v0.16 Gather: woods, ores and fish. A tree or rock's kind comes from its tile and region (treeKind, rockKind), never from a new random draw.
// ore: its vein colours on the rock [vein, glint]. A fish adds heal (extra health when eaten), r rarity, wt its weight in the draw, cm [smallest,
// biggest], c its colours [back, flank, fin], w the waters it lives in (sea, lake, swamp, river), s the shores (regions) and night 1 for the Night Shift only.
const ITEMS={
 wood:{n:'Wood',p:2,kind:'raw',skill:'wood',lv:1,xp:8,d:'Plain timber from any tree.'},
 oak:{n:'Oak',p:6,kind:'raw',skill:'wood',lv:5,xp:20,d:'Hard timber from the old oaks.'},
 stone:{n:'Stone',p:2,kind:'raw',skill:'mine',lv:1,xp:10,d:'Cut from any rock.'},
 iron:{n:'Iron Ore',p:8,kind:'raw',skill:'mine',lv:5,xp:22,d:'Dark ore from the mountains.'},
 fish:{n:'Fish',p:3,kind:'food',skill:'fish',lv:1,xp:12,d:'Eat one to heal.',r:'Common',wt:10,cm:[10,30],c:['#7a6a3a','#e0a070','#d9803a'],at:'any water'},
 pelt:{n:'Hide',p:5,kind:'raw',d:'Taken from beasts.'},
 bone:{n:'Bone',p:4,kind:'raw',d:'Taken from the restless dead.'},
 gem:{n:'Gem',p:40,kind:'rare',d:'Rare, and wanted by every smith.'},
 pine:{n:'Pine',p:8,kind:'raw',skill:'wood',lv:10,xp:30,d:'Straight, resinous timber.',at:'pines of the Frostlands and the deep woods'},
 willow:{n:'Willow',p:10,kind:'raw',skill:'wood',lv:15,xp:40,d:'Supple wood from the wet country.',at:'willows of the Swamp'},
 palm:{n:'Palm Wood',p:14,kind:'raw',skill:'wood',lv:25,xp:60,d:'Light, tough wood from the far south.',at:'palms of the Desert'},
 copper:{n:'Copper Ore',p:5,kind:'raw',skill:'mine',lv:3,xp:16,d:'Soft red ore, green where the rain got at it.',at:'green-veined rocks in the Troll Mountains',ore:['#4fae8c','#d98a4a']},
 coal:{n:'Coal',p:12,kind:'raw',skill:'mine',lv:10,xp:34,d:'Burns hotter than any wood.',at:'black-veined rocks in the Ashlands',ore:['#17121d','#c4bde0']},
 silver:{n:'Silver Ore',p:25,kind:'raw',skill:'mine',lv:20,xp:55,d:'Pale ore from under the frost.',at:'pale-veined rocks in the Frostlands',ore:['#bfe3ff','#ffffff']},
 gold_ore:{n:'Gold Ore',p:40,kind:'raw',skill:'mine',lv:30,xp:80,d:'Heavy and yellow. Not yet coin.',at:'gold-veined rocks in the Desert',ore:['#f5b942','#ffe58a']},
 perch:{n:'Perch',p:5,kind:'food',skill:'fish',lv:3,xp:16,heal:1,r:'Common',wt:6,cm:[15,40],c:['#5f7a3a','#c9c26a','#d9533b'],w:['lake','river'],at:'lakes and rivers',d:'Striped and greedy.'},
 herring:{n:'Herring',p:6,kind:'food',skill:'fish',lv:5,xp:20,heal:1,r:'Common',wt:6,cm:[20,40],c:['#4a6a8a','#dfe6f2','#7f8bad'],w:['sea'],at:'the Sea',d:'Silver, and never alone.'},
 trout:{n:'Trout',p:9,kind:'food',skill:'fish',lv:8,xp:28,heal:2,r:'Uncommon',wt:4,cm:[25,70],c:['#6b5a3a','#e8b07a','#d9803a'],w:['lake','river'],s:['village','meadow','goblin','forest','dark','ruins','mount'],at:'lakes and rivers of the green lands',d:'Speckled, quick and good eating.'},
 eel:{n:'Mud Eel',p:11,kind:'food',skill:'fish',lv:12,xp:36,heal:3,r:'Uncommon',wt:4,cm:[40,110],c:['#3a3a2a','#6a6a3a','#4a4a2a'],w:['swamp'],at:'the pools of the Swamp',d:'Long, dark and hard to hold.'},
 pike:{n:'Pike',p:14,kind:'food',skill:'fish',lv:15,xp:44,heal:3,r:'Uncommon',wt:3,cm:[50,130],c:['#3f6a3a','#a8c27a','#58803a'],w:['lake'],at:'the lakes',d:'The wolf of the lake.'},
 cod:{n:'Cod',p:16,kind:'food',skill:'fish',lv:20,xp:55,heal:4,r:'Uncommon',wt:4,cm:[40,140],c:['#6a6a4a','#d9d2b0','#8a8a5a'],w:['sea'],at:'the Sea',d:'A meal for a whole watch.'},
 char:{n:'Frost Char',p:28,kind:'food',skill:'fish',lv:25,xp:75,heal:6,r:'Rare',wt:2,cm:[30,90],c:['#5a8ab0','#dff2ff','#f07a5c'],s:['snow'],at:'the shores of the Frostlands',d:'Cold as the water it came from.'},
 ember:{n:'Ember Carp',p:36,kind:'food',skill:'fish',lv:30,xp:95,heal:8,r:'Rare',wt:2,cm:[30,80],c:['#a83a2a','#f5b942','#ffd97a'],s:['ash','desert'],at:'the shores of the Ashlands and the Desert',d:'Warm to the touch, even now.'},
 moon:{n:'Moon Salmon',p:120,kind:'food',skill:'fish',lv:40,xp:200,heal:12,r:'Legendary',wt:.4,cm:[60,150],c:['#8a7ad0','#f0f0ff','#ffe9a8'],night:1,at:'any water, on the Night Shift only',d:'It rises only while the lamps are lit.'}};
// v0.16 Make: bars (smelted) and meals (a cooked fish: 'c_' + the fish, heal on top of the raw fish's own). Appended, so the order above never changes.
Object.assign(ITEMS,{copper_bar:{n:'Copper Bar',p:16,kind:'bar',d:'Soft metal for a first blade.'},iron_bar:{n:'Iron Bar',p:30,kind:'bar',d:'The backbone of the Watch.'},
 silver_bar:{n:'Silver Bar',p:70,kind:'bar',d:'Bright, and it keeps an edge.'},gold_bar:{n:'Gold Bar',p:115,kind:'bar',d:'For the finest work only.'}});
for(const k of Object.keys(ITEMS))if(ITEMS[k].kind==='food'){const f=ITEMS[k];ITEMS['c_'+k]={n:'Cooked '+f.n,p:Math.round(f.p*1.25)+1,kind:'meal',of:k,heal:10+2*(f.heal||0),d:'Hot off the fire. Eat one to heal.'}}
const BASE_ITEMS=8,isItem=k=>typeof k==='string'&&Object.hasOwn(ITEMS,k), // isItem: an id from outside (another player, the market, a save) names a real item
 FOODS=Object.keys(ITEMS).filter(k=>ITEMS[k].kind==='food'),GEM_LV=25,
 EATS=[...FOODS.map(k=>'c_'+k),...FOODS]; // what Eat reaches for, in order: meals first, the plainest first
// the fish a spot can give: water = the spot's own region (sea, lake, swamp, anything else is a river), shore = the land beside it
const fishOk=(k,water,shore,lvl,dark)=>{const f=ITEMS[k];return f.skill==='fish'&&f.lv<=lvl&&(!f.w||f.w.includes(water))&&(!f.s||f.s.includes(shore))&&(!f.night||dark)};
// r 0..1 picks one of them by weight; size 0..1 becomes its length in cm (small ones are common: size squared)
function fishPick(water,shore,lvl,dark,r){const ks=FOODS.filter(k=>fishOk(k,water,shore,lvl,dark));let t=r*ks.reduce((n,k)=>n+ITEMS[k].wt,0);for(const k of ks)if((t-=ITEMS[k].wt)<0)return k;return 'fish'}
const fishCm=(k,size)=>{const [a,b]=ITEMS[k].cm;return Math.round(a+(b-a)*size*size)};
// the Fish Book in a save: {id:[count, biggest cm]}, only known fish, whole numbers in range (biggest 0: caught before fish were measured)
function bookOf(b){const o={};if(b&&typeof b==='object')for(const k of FOODS){const e=Object.hasOwn(b,k)&&b[k];if(Array.isArray(e)&&e[0]>=1){const n=Math.min(1e6,Math.floor(e[0])),c=Math.floor(e[1]),[a,z]=ITEMS[k].cm;if(Number.isFinite(n))o[k]=[n,c>=a?Math.min(z,c):0]}}return o}
// a recipe: what goes in (items and gold), the skill and level it needs, the XP it pays. kind 'house': the five house levels, in order.
const RECIPES=[
 {id:'hut',kind:'house',n:'Hut',skill:'craft',lv:0,xp:40,in:{wood:5,stone:3},gold:0},
 {id:'house',kind:'house',n:'House',skill:'craft',lv:3,xp:90,in:{wood:15,stone:10,iron:3},gold:40},
 {id:'manor',kind:'house',n:'Manor',skill:'craft',lv:6,xp:200,in:{oak:10,stone:20,iron:8},gold:150},
 {id:'hall',kind:'house',n:'Hall',skill:'craft',lv:9,xp:350,in:{wood:30,oak:20,stone:40,iron:16},gold:400}, // v0.14: two storeys and a balcony
 {id:'great_manor',kind:'house',n:'Great Manor',skill:'craft',lv:12,xp:600,in:{wood:50,oak:40,stone:80,iron:30},gold:1000}]; // a tower and a banner
const HOUSE=RECIPES.filter(r=>r.kind==='house'),LEVELS=[null,...HOUSE.map(r=>({...r.in,gold:r.gold,n:r.n}))];
// v0.16 Make: Smithing and Cooking. out: the item made; up: [what, which, level] for gear and tools (the same levels Brenna sells: forged equals bought);
// t: seconds of work. Smelting takes ore and fuel, forging takes bars (and handles of the better woods); your own work costs no gold.
const GEAR_LV=[1,3,5,8,10,13,16,20],GEAR_IN=[{copper_bar:2},{copper_bar:4},{iron_bar:3},{iron_bar:4},{iron_bar:6},{iron_bar:5,silver_bar:2},{iron_bar:6,silver_bar:4},{iron_bar:8,gold_bar:3,gem:1}],
 TOOL_LV=[2,8,16],TOOL_IN={axe:[{copper_bar:2,wood:2},{iron_bar:3,pine:3},{iron_bar:5,silver_bar:2,palm:2}],pick:[{copper_bar:2,wood:2},{iron_bar:3,pine:3},{iron_bar:5,silver_bar:2,palm:2}],
  rod:[{copper_bar:1,wood:6},{iron_bar:1,willow:5},{silver_bar:1,willow:8,palm:3}],lantern:[{copper_bar:3},{iron_bar:3,copper_bar:2},{silver_bar:3,iron_bar:3}]},TOOL_N={axe:'Axe',pick:'Pick',rod:'Fishing rod',lantern:'Lantern'};
RECIPES.push({id:'copper_bar',kind:'smelt',out:'copper_bar',skill:'smith',lv:1,xp:12,t:1.2,in:{copper:2,wood:2}},
 {id:'charcoal',kind:'smelt',n:'Charcoal (coal from pine)',out:'coal',skill:'smith',lv:5,xp:8,t:1.2,in:{pine:3}},
 {id:'iron_bar',kind:'smelt',out:'iron_bar',skill:'smith',lv:5,xp:25,t:1.2,in:{iron:2,coal:1}},
 {id:'silver_bar',kind:'smelt',out:'silver_bar',skill:'smith',lv:12,xp:50,t:1.2,in:{silver:2,coal:1}},
 {id:'gold_bar',kind:'smelt',out:'gold_bar',skill:'smith',lv:20,xp:80,t:1.2,in:{gold_ore:2,coal:2}});
for(let n=1;n<=8;n++)for(const k of ['sword','armor'])RECIPES.push({id:k+n,kind:'forge',n:(k==='sword'?'Sword':'Armor')+' level '+n,up:['gear',k,n],skill:'smith',lv:GEAR_LV[n-1],xp:(k==='sword'?40:60)*n,t:2,
 in:Object.fromEntries(Object.entries(GEAR_IN[n-1]).map(([i,q])=>[i,k==='sword'||i==='gem'?q:Math.ceil(q*1.5)]))});
for(const k in TOOL_IN)TOOL_IN[k].forEach((c,i)=>RECIPES.push({id:k+(i+1),kind:'forge',n:TOOL_N[k]+' level '+(i+1),up:['tools',k,i+1],skill:'smith',lv:TOOL_LV[i],xp:60*(i+1),t:2,in:c}));
// the gold sink: your biggest catch on a gilded plaque over the hearth (S.mount). It can be made again when you land a bigger one.
RECIPES.push({id:'mount',kind:'mount',n:'Trophy fish over your hearth',skill:'smith',lv:20,xp:300,t:2,in:{gold_bar:2,silver_bar:2,palm:4,willow:4},gold:1500});
for(const k of FOODS)RECIPES.push({id:'c_'+k,kind:'cook',out:'c_'+k,skill:'cook',lv:ITEMS[k].lv,xp:ITEMS[k].xp,t:1.2,in:{[k]:1}});
const MAKES=RECIPES.filter(r=>r.kind!=='house'),rName=r=>r.n||ITEMS[r.out].n,burnP=(r,L)=>r.kind==='cook'?Math.min(.4,Math.max(0,.4-(L-r.lv)*.04)):0;
// the biggest fish in a Fish Book [kind, cm] (null: none measured yet), and a mount from a save or another knight: a real fish at a length that fish can have
const bestFish=b=>{let o=null;for(const k of FOODS)if(b[k]&&b[k][1]>(o?o[1]:0))o=[k,b[k][1]];return o},
 mountOf=m=>Array.isArray(m)&&FOODS.includes(m[0])&&Number.isInteger(m[1])&&m[1]>=ITEMS[m[0]].cm[0]&&m[1]<=ITEMS[m[0]].cm[1]?[m[0],m[1]]:null;
// everything a skill unlocks, by level: its own lines, the items and recipes it gates and its double drops
const unlocksOf=k=>[...(SKILL[k].un||[]),...Object.values(ITEMS).filter(i=>i.skill===k&&i.lv>1).map(i=>[i.lv,i.at?`${i.n}: ${i.at}`:i.n]),...RECIPES.filter(r=>r.skill===k&&(r.lv>1||r.kind!=='house')).map(r=>[r.lv,r.kind==='house'?'Build a '+r.n.toLowerCase():(r.kind==='cook'?'':r.kind==='smelt'?'Smelt: ':'Forge: ')+rName(r)]),
 ...(SKILL[k].dbl||[]).map(([l,c])=>[l,c*100+'% chance of a double drop'])].sort((a,b)=>a[0]-b[0]);
// ---- saves. The save keeps `xp` as every version before v0.15 wrote it (5 skills on the old curve), so an older page still open reads the right
// levels, and adds `sk`: the 16 skills on the new curve. A save without `sk` is an old one and converts by LEVEL: the same level and the same share
// of the way to the next one, and Attack, Strength and Defence each start at the old Combat level. ----
const oldLvl=x=>Math.floor(Math.sqrt(x/12))+1,xpNum=v=>Number.isFinite(v)?Math.min(XP_MAX,Math.max(0,v)):0;
function oldToNew(x){if(x<XPT[40])return x;const L=oldLvl(x);if(L>=MAXLV)return XPT[MAXLV];const a=12*(L-1)**2,b=12*L*L;return XPT[L]+(x-a)/(b-a)*(XPT[L+1]-XPT[L])}
function newToOld(x){if(x<XPT[40])return x;const L=lvlOf(x),a=12*(L-1)**2;return L>=MAXLV?a:a+(x-XPT[L])/(XPT[L+1]-XPT[L])*(12*L*L-a)}
function skillsOf(s){const o=s&&typeof s.xp==='object'&&s.xp||{},q=s&&typeof s.sk==='object'&&s.sk&&!Array.isArray(s.sk)?s.sk:null,X={};
 for(const k in SKILL)X[k]=q?xpNum(q[k]):SKILL[k].old?oldToNew(xpNum(o[SKILL[k].old])):0;return X}
function legacyXp(X){const o={};for(const k in SKILL){const f=SKILL[k].old;if(f)o[f]=Math.max(o[f]||0,newToOld(X[k]))}return o}
const combatLvl=X=>Math.floor((lvlOf(X.att)+lvlOf(X.str)+lvlOf(X.def))/3); // the one number on the knight's card
