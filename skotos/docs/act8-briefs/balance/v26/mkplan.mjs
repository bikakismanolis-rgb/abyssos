// v26 measurement plans: W = the warden after her damage factor (cells of the Act VIII campaign);
// N = Nightmare, Ash and Skotos with a hero who has the Mastery such a player has (40 / 70 / 100 Mastery levels)
const W = [], N = [];
const job = (set, zone, boss, cls, diff, r, mlvl, tag = '') => { const lvl = diff ? 52 : 49; return { id: `${set}-${boss || zone}-${cls}-L${lvl}-d${diff}${tag}-r${r}`, set, act: 8, zone, boss, cls, lvl, diff, packs: 8, seed: 1000 + r * 7919, gearK: 4, mast: true, ...(diff ? { mlvl } : {}) }; };
const CELLS = [['A', 'tinder', null, 4], ['B', 'tinder', 'aithon', 6], ['A', 'vigil', null, 8], ['B', 'vigil', 'ragna', 10]];
for (const diff of [1, 2, 0]) for (let r = 0; r < 6; r++) for (const [set, zone, boss, mlvl] of CELLS) { if (!boss && (diff === 0 || r >= 3)) continue; W.push(job(set, zone, boss, 'warden', diff, r, mlvl)); }
// the warden on Nightmare at the campaign's own profile, to compare with its 900 s
for (let r = 0; r < 3; r++) for (const [set, zone, boss, mlvl] of CELLS) if (boss) W.push(job(set, zone, boss, 'warden', 3, r, mlvl));
const REAL = { 3: 40, 4: 70, 5: 100 };
for (const diff of [3, 4, 5]) for (let r = 0; r < 3; r++) for (const cls of ['warden', 'ranger', 'mage']) for (const [set, zone, boss] of CELLS) if (boss) N.push(job('N', zone, boss, cls, diff, r, REAL[diff], '-m' + REAL[diff]));
const fs = await import('node:fs');
fs.writeFileSync('planW.json', JSON.stringify(W)); fs.writeFileSync('planN.json', JSON.stringify(N));
console.log(W.length, N.length);
