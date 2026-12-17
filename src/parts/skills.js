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
 fish:{n:'Fishing',g:'Gathering',live:1,old:'fish',title:'Master Angler',d:'Rivers, lakes and the sea.',un:[[1,'A fish heals 8 health, +1 for every 2 levels'],[1,'Each level lands the catch a little faster']]},
 farm:{n:'Farming',g:'Gathering',title:'Master Farmer',d:'Crops, herbs and animals.'},
 mine:{n:'Mining',g:'Gathering',live:1,old:'mine',title:'Master Miner',d:'Stone and ore from the hills.',un:[[1,'Each level mines a little faster']],dbl:[[10,.25],[20,.5]]},
 wood:{n:'Woodcutting',g:'Gathering',live:1,old:'wood',title:'Master Woodcutter',d:'Timber from the forests.',un:[[1,'Each level chops a little faster']],dbl:[[10,.25],[20,.5]]},
 smith:{n:'Smithing',g:'Production',title:'Master Smith',d:'Bars, blades, armour and tools.'},
 cook:{n:'Cooking',g:'Production',title:'Master Cook',d:'Meals that heal and strengthen.'},
 craft:{n:'Crafting',g:'Production',live:1,old:'build',title:'Master Builder',d:'Houses today; furniture and tools to come.'},
 alch:{n:'Alchemy',g:'Production',title:'Master Alchemist',d:'Potions and elixirs.'},
 hunt:{n:'Hunting',g:'Exploration',title:'Master Hunter',d:'Tracking the wildlife.'},
 arch:{n:'Archaeology',g:'Exploration',title:'Master Archaeologist',d:'Ruins, relics and lost lore.'},
 surv:{n:'Survival',g:'Exploration',title:'Master Survivor',d:'Fire, shelter and hard country.'},
 expl:{n:'Exploration',g:'Exploration',title:'Master Explorer',d:'Finding what nobody has found.'},
 magic:{n:'Magic',g:'Exploration',title:'Archmage',d:'Fire, Ice, Light and Dark.'}};
// an item: n name, p Brenna's price, kind, d one line; gathered ones add skill, lv (the level its source needs) and xp for each one gathered
const ITEMS={
 wood:{n:'Wood',p:2,kind:'raw',skill:'wood',lv:1,xp:8,d:'Plain timber from any tree.'},
 oak:{n:'Oak',p:6,kind:'raw',skill:'wood',lv:5,xp:20,d:'Hard timber from the old oaks.'},
 stone:{n:'Stone',p:2,kind:'raw',skill:'mine',lv:1,xp:10,d:'Cut from any rock.'},
 iron:{n:'Iron Ore',p:8,kind:'raw',skill:'mine',lv:5,xp:22,d:'Dark ore from the mountains.'},
 fish:{n:'Fish',p:3,kind:'food',skill:'fish',lv:1,xp:12,d:'Eat one to heal.'},
 pelt:{n:'Hide',p:5,kind:'raw',d:'Taken from beasts.'},
 bone:{n:'Bone',p:4,kind:'raw',d:'Taken from the restless dead.'},
 gem:{n:'Gem',p:40,kind:'rare',d:'Rare, and wanted by every smith.'}};
// a recipe: what goes in (items and gold), the skill and level it needs, the XP it pays. kind 'house': the five house levels, in order.
const RECIPES=[
 {id:'hut',kind:'house',n:'Hut',skill:'craft',lv:0,xp:40,in:{wood:5,stone:3},gold:0},
 {id:'house',kind:'house',n:'House',skill:'craft',lv:3,xp:90,in:{wood:15,stone:10,iron:3},gold:40},
 {id:'manor',kind:'house',n:'Manor',skill:'craft',lv:6,xp:200,in:{oak:10,stone:20,iron:8},gold:150},
 {id:'hall',kind:'house',n:'Hall',skill:'craft',lv:9,xp:350,in:{wood:30,oak:20,stone:40,iron:16},gold:400}, // v0.14: two storeys and a balcony
 {id:'great_manor',kind:'house',n:'Great Manor',skill:'craft',lv:12,xp:600,in:{wood:50,oak:40,stone:80,iron:30},gold:1000}]; // a tower and a banner
const HOUSE=RECIPES.filter(r=>r.kind==='house'),LEVELS=[null,...HOUSE.map(r=>({...r.in,gold:r.gold,n:r.n}))];
// everything a skill unlocks, by level: its own lines, the items and recipes it gates and its double drops
const unlocksOf=k=>[...(SKILL[k].un||[]),...Object.values(ITEMS).filter(i=>i.skill===k&&i.lv>1).map(i=>[i.lv,i.n]),...RECIPES.filter(r=>r.skill===k&&r.lv>1).map(r=>[r.lv,'Build a '+r.n.toLowerCase()]),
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
