// the warden at every boss of Acts I-VII on Ash (Mastery 70) and Skotos (Mastery 100); the mage once on Skotos to compare
const B = ['weaver','barrowLord','stonewarden','moltenKing','silverhorn','amaranthe','ivar','karthax','tower','skotos','ketos','shade','kallisto','kelados'];
const Z = { weaver:'forest',barrowLord:'crypt',stonewarden:'pass',moltenKing:'halls',silverhorn:'weep',amaranthe:'heart',ivar:'ashfield',karthax:'forge',tower:'coast',skotos:'farlight',ketos:'drained',shade:'bottom',kallisto:'thaw',kelados:'tarn' };
const M = { 4: 70, 5: 100 }, out = [];
const job = (boss, cls, diff, r) => ({ id: `A-${boss}-${cls}-L52-d${diff}-m${M[diff]}-r${r}`, set: 'A', zone: Z[boss], boss, cls, lvl: 52, diff, packs: 8, seed: 1000 + r * 7919, gearK: 4, mast: true, mlvl: M[diff] });
for (const r of [0, 1]) for (const b of B) for (const d of [5, 4]) out.push(job(b, 'warden', d, r));
for (const b of B) out.push(job(b, 'mage', 5, 0));
(await import('node:fs')).writeFileSync('planA.json', JSON.stringify(out)); console.log(out.length);
