// Modal panels: inventory, skills, shops, stash, waypoints, gates, pause, settings, credits, death, act end, map.
import { G } from '../game/state.js';
import { CLASSES, SKILLS, DIFFS, SLOTS, SKILL_MAX_RANK, BASES, DODGE, BOONS, GIFTS } from '../game/data.js';
import { computeStats, skillRank, skillUnlocked, refreshStats } from '../game/stats.js';
import { itemName, statLines, sellValue, equipSlots, usable, withItem, bestSlotFor, itemClass } from '../game/items.js';
import { equip, unequip, sell, sellJunk, sellMany, toStash, fromStash, gamble, gambleCost, reforge, reforgeCost } from '../game/inventory.js';
import { stock, buy, buyPrice } from '../game/shop.js';
import { dropItem } from '../game/pickups.js';
import { writeSave } from '../game/save.js';
import { on, emit } from './bus.js';
import { armGhost } from '../core/input.js';
import { ICON, SLOT_ICON } from './icons.js';
import { t, has, setLang, lang } from '../i18n/i18n.js';
import { npcName } from '../game/story.js';
import { fmt, fmtK } from '../core/util.js';
import { drawBigMap } from './hud.js';
import Audio from '../audio/audio.js';
import { CREDITS, MIT_ROCKETBOX } from './credits.js';
import { renderSkills, skillsClick } from './progpanel.js';

const $ = (id) => document.getElementById(id);
// panels other modules add: { name: { render(P), click(a, x, y, el, P) -> true when done } } (the co-op lobby, ui/coopui.js)
export const EXTRA = {};
const P = { name: null, sel: null, tab: 0, ctx: null, delSure: null };
const ICON_OF = { sword: 'sword', axe: 'sword', mace: 'sword', crossbow: 'bolt', staff: 'flame', shield: 'shield', quiver: 'bolt', orb: 'orb', helm: 'skull', chest: 'shield', gloves: 'hand', boots: 'roll', amulet: 'star', ring: 'orb' };
// the Act IV blessing reads as it counts: half again for a hero the crown never held (Unbound)
const unboundBoon = (id) => !!G.hero?.flags?.unbound && BOONS[4].some((b) => b.id === id);
// (and Act V's, for a hero who lit all four Name-stones: Memory of the Lost)
const rememberedBoon = (id) => !!G.hero?.flags?.remembered && !!BOONS[5]?.some((b) => b.id === id);
// (and Act VI's, for a hero who freed all seven of the Lost)
const lostBoon = (id) => !!G.hero?.flags?.lostAll && !!BOONS[6]?.some((b) => b.id === id);
// (and Act VII's, for a hero who has held all six lookouts)
const firesBoon = (id) => { const f = (G.hero?.__real || G.hero)?.fires; return Array.isArray(f) && [0, 1, 2, 3, 4, 5].every((i) => f[i] > 0) && !!BOONS[7]?.some((b) => b.id === id); };
// (Act VIII's: the Seven Good Nights, flags.gnAll)
const nightsBoon = (id) => !!G.hero?.flags?.gnAll && !!BOONS[8]?.some((b) => b.id === id);
// (Act IX's: every sieve of the Ridge hung, flags.sieves9All)
const sievesBoon = (id) => !!G.hero?.flags?.sieves9All && !!BOONS[9]?.some((b) => b.id === id);
// (Act XI's: the Nine Waters called by their names, flags.waters11, stats.js x1.25; docs/act11-contract.md §12)
const bowlsBoon = (id) => !!G.hero?.flags?.bowls10 && !!BOONS[10]?.some((b) => b.id === id);
const watersBoon = (id) => !!G.hero?.flags?.waters11 && !!BOONS[11]?.some((b) => b.id === id);
// (Act XII's: the Nine Sleepyheads woken, flags.naps12, stats.js x1.25; docs/act12-contract.md §12)
const napsBoon = (id) => !!G.hero?.flags?.naps12 && !!BOONS[12]?.some((b) => b.id === id);
const boonDesc = (id) => t('boon.' + id + (unboundBoon(id) || ((rememberedBoon(id) || lostBoon(id) || firesBoon(id) || nightsBoon(id) || sievesBoon(id) || bowlsBoon(id) || watersBoon(id) || napsBoon(id)) && has('boon.' + id + '.du')) ? '.du' : '.d'));
// a difficulty's colour as text: a dark one (Skotos's night blue) is lifted toward white so it reads on the panels
function diffText(d) {
  const c = parseInt(d.color.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  if (0.2126 * r + 0.7152 * g + 0.0722 * b > 110) return d.color;
  const m = (x) => Math.round(x + (255 - x) * 0.45);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
// the Crown's Offers: each altar's gift and the keeper whose shard offers it
const ALTAR_ICON = { throne: 'shield', forge: 'flame', unfading: 'potion' };

export function initPanels() {
  const p = document.createElement('div'); p.id = 'panel'; p.hidden = true; document.getElementById('app').appendChild(p);
  p.addEventListener('pointerdown', (e) => { if (e.target === p && P.name !== 'dead' && P.name !== 'act' && P.name !== 'boon') { armGhost(e); close(); } });
  p.addEventListener('click', onClick);
  p.addEventListener('input', onInput);
}
on('openPanel', (name, ctx) => open(name, ctx));
export function open(name, ctx) {
  P.name = name; P.sel = null; P.tab = 0; P.ctx = ctx || null; P.sure = false; P.msel = null; P.pick = new Set(); P.last = null;
  if (name === 'skills' && ctx?.tab) P.tab = ctx.tab;
  G.panel = name; render.key = null;
  $('panel').hidden = false;
  render();
}
export function close() {
  if (!P.name) return;
  // a blessing has to be chosen
  if (P.name === 'boon' && !G.hero?.boons?.[(P.ctx?.act || 1) - 1]) return;
  if (P.name === 'act') emit('actClosed');
  P.name = null; G.panel = null; $('panel').hidden = true;
  for (const it of G.hero?.inv || []) if (it) it.isNew = false;
  Audio.sfx('close');
  writeSave();
}
export const panelOpen = () => !!P.name;

function head(title, gold = true) {
  return `<div class="pn-h"><h2>${title}</h2>${gold ? `<div class="gold">${ICON.coin}${fmt(G.hero.gold)}</div>` : ''}<button class="x" data-a="close" aria-label="${t('panel.close')}">${ICON.close}</button></div>`;
}
function cell(item, a, extra = '', sel = false, label = '') {
  if (!item) { const sl = a.startsWith('eq:') ? a.slice(3) : null; return `<button class="cell empty ${extra}" data-a="${a}">${sl ? ICON[SLOT_ICON[sl]] : ''}${label ? `<span class="lbl">${label}</span>` : ''}</button>`; }
  const up = isUpgrade(item);
  return `<button class="cell r${item.rar} ${sel ? 'sel' : ''} ${extra}" data-a="${a}">${ICON[ICON_OF[item.base]]}${item.isNew ? '<i class="new"></i>' : ''}${up ? `<span class="up${label ? ' tl' : ''}">▲</span>` : ''}${extra.includes('tosell') ? '<i class="ck">✓</i>' : ''}${label ? `<span class="lbl pr">${label}</span>` : ''}</button>`;
}
function isUpgrade(item) {
  const h = G.hero;
  if (!usable(item, h.cls) || Object.values(h.equip).includes(item)) return false;
  const c = compare(item);
  return c && (c.dps > 0.5 || (c.dps >= 0 && c.tough > 0.5));
}
function compare(item) {
  const h = G.hero;
  // (a comparison that cannot be made shows none: a bad item never takes the bag, the shops or the stash with it)
  try {
    if (!usable(item, h.cls)) return null;
    const slot = bestSlotFor(h, item);
    const cur = G.stats, nxt = computeStats(h, withItem(h.equip, item, slot));
    return { dps: ((nxt.dps - cur.dps) / cur.dps) * 100, tough: ((nxt.toughness - cur.toughness) / cur.toughness) * 100, life: nxt.lifeMax - cur.lifeMax };
  } catch (e) { console.error(e); return null; }
}
function tip(item, actions) {
  if (!item) return '';
  const h = G.hero, C = CLASSES[h.cls];
  const ic = itemClass(item);
  let main = '';
  if (item.dmg) { const s = computeStats(h, withItem(h.equip, item, 'weapon')); main = `<div class="main">${fmt(item.dmg[0])}–${fmt(item.dmg[1])}</div><div class="sub">${t('st.aps', item.spd.toFixed(2))} · ${t('item.dps', fmtK((item.dmg[0] + item.dmg[1]) / 2 * item.spd))}</div>`; void s; }
  else if (item.armor) main = `<div class="main">${fmt(item.armor)}</div><div class="sub">${t('stat.armor')}${item.block ? ' · ' + t('st.block', item.block) : ''}</div>`;
  const lines = statLines(item, h.cls).map((l) => `<li>${l}</li>`).join('');
  const leg = item.leg ? `<li class="leg">${t('leg.' + item.leg + '.d')}</li>` : '';
  const eq = Object.values(h.equip).includes(item);
  let cmp = '';
  if (!eq) {
    const c = compare(item);
    if (c) {
      const f = (v, k) => `<span class="${v >= 0 ? 'g' : 'b'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1)}% ${t(k)}</span>`;
      cmp = `<div class="cmp">${f(c.dps, 'stat.damage')}${f(c.tough, 'stat.toughness')}</div>`;
    } else if (ic) cmp = `<div class="sub r-2">${t('item.forOther', t('class.' + ic))}</div>`;
  }
  return `<div class="tip"><h3 class="r-${item.rar}">${itemName(item)}</h3><div class="sub">${t('rar.' + ['common', 'magic', 'rare', 'legendary'][item.rar])} · ${t('base.' + item.base)}${eq ? ' · ' + t('item.equipped') : ''} · ${t('item.ilvl', item.ilvl)}</div>${main}<ul>${lines}${leg}</ul>${cmp}${actions ? `<div class="acts">${actions}</div>` : ''}</div>`;
}

// The item panels in two panes: the grids on the left; on the right what the tapped item is and does, with its buttons at the
// top, so a phone shows both at once and nothing has to be scrolled down to (on a narrow upright screen the right pane sits
// under the grids, its buttons still on top). o.top: a row over both (the vendor's tabs)
function ibPanel(title, left, right, o = {}) {
  return `<div class="pn ib-pn">${head(title)}<div class="pn-b ib-b">${o.top || ''}<div class="ib"><div class="ib-l">${left}</div><div class="ib-r">${right}</div></div></div></div>`;
}
const acts = (html) => html ? `<div class="ib-acts">${html}</div>` : '';
const none = (text) => `<div class="ib-none">${text}</div>`;
const RAR_PICK = ['shop.pick0', 'shop.pick1', 'shop.pick2'];
function heroStats() {
  const h = G.hero, s = G.stats, C = CLASSES[h.cls];
  const red = (s.red * 100).toFixed(1);
  return `<div class="stats">
      <div><span>${t('stat.damage')}</span><b>${fmtK(s.dps)}</b></div><div><span>${t('stat.toughness')}</span><b>${fmtK(s.toughness)}</b></div>
      <div><span>${t('stat.life')}</span><b>${fmt(s.lifeMax)}</b></div><div><span>${t('stat.armor')}</span><b>${fmt(s.armor)}</b></div>
      <div><span>${t('main.' + C.main)}</span><b>${fmt(s.main)}</b></div><div><span>${t('stat.reduction')}</span><b>${red}%</b></div>
      <div><span>${t('stat.crit')}</span><b>${s.critC.toFixed(1)}% · ${fmt(s.critD)}%</b></div><div><span>${t('stat.speed')}</span><b>${s.aps.toFixed(2)}</b></div>
      <div><span>${t('stat.kills')}</span><b>${fmt(h.stats.kills)}</b></div><div><span>${t('diff.' + DIFFS[h.diff].id)}</span><b style="color:${diffText(DIFFS[h.diff])}">●</b></div>
      ${(h.boons || []).filter(Boolean).map((id) => `<div style="grid-column:1/-1"><span>${ICON.flame} ${t('boon.' + id)}</span><b style="font-size:12px;color:var(--gold2)">${boonDesc(id)}</b></div>`).join('')}</div>`;
}
// the doll and the bag side by side (one above the other on a narrow upright screen)
function dollBag(selOf) {
  const h = G.hero;
  const doll = SLOTS.map((sl) => cell(h.equip[sl], 'eq:' + sl, '', P.sel === 'eq:' + sl, '')).join('');
  const bag = h.inv.map((it, i) => cell(it, 'inv:' + i, '', P.sel === 'inv:' + i)).join('');
  void selOf;
  return `<div class="inv2"><div class="doll">${doll}</div><div class="bag">${bag}</div></div>`;
}

// ---------- renderers ----------
const R = {
  inventory() {
    const h = G.hero;
    let right = '';
    if (P.sel) {
      const [w, k] = P.sel.split(':');
      if (w === 'inv') { const it = h.inv[+k]; if (it) right = acts(`${usable(it, h.cls) ? `<button class="btn" data-a="equip:${k}">${t('item.equip')}</button>` : ''}${P.ctx === 'vendor' ? `<button class="btn ghost" data-a="sell:${k}">${t('item.sell')} · ${fmt(sellValue(it))}</button>` : ''}<button class="btn red" data-a="drop:${k}">${t('item.drop')}</button>`) + tip(it, ''); }
      else { const it = h.equip[k]; if (it) right = acts(`<button class="btn ghost" data-a="unequip:${k}">${t('item.unequip')}</button>`) + tip(it, ''); }
    }
    // (nothing tapped: the hero's numbers, and how to see an item's)
    if (!right) right = none(t('item.hint')) + heroStats();
    return ibPanel(t('hud.inventory'), dollBag(), right);
  },
  // ranks, variants, the loadout and the Mastery (progpanel.js)
  skills() { return renderSkills(P, head); },
  // Sell (several at once), Buy (shop.js's wares), Mystery (gamble)
  vendor() {
    const h = G.hero, tab = P.tab || 'sell', npc = P.ctx?.npc || 'healer';
    const tabs = `<div class="tabs">${['sell', 'buy', 'gamble'].map((k) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="tab:${k}">${t('shop.t.' + k)}</button>`).join('')}</div>`;
    let left, right;
    if (tab === 'sell') {
      const pick = P.pick;
      for (const i of pick) if (!h.inv[i]) pick.delete(i);
      left = `<div class="bag">${h.inv.map((it, i) => cell(it, 'pk:' + i, pick.has(i) ? 'tosell' : '', P.sel === 'inv:' + i)).join('')}</div>`;
      let total = 0, leg = false;
      for (const i of pick) { total += sellValue(h.inv[i]); if (h.inv[i].rar === 3) leg = true; }
      const sellB = `<button class="btn ${leg ? 'red' : ''}" data-a="sellpick" ${pick.size ? '' : 'disabled'}>${P.sure ? t('shop.sure') : t('shop.sellN', pick.size)} · ${ICON.coin}${fmt(total)}</button>`;
      const chips = `<div class="chips">${RAR_PICK.map((k, r) => `<button class="chip" data-a="pkr:${r}">+ ${t(k)}</button>`).join('')}<button class="chip" data-a="pkr:x">${t('shop.none')}</button></div>`;
      const k = P.sel ? +P.sel.split(':')[1] : -1, it = h.inv[k];
      const eqB = it && usable(it, h.cls) ? `<button class="btn ghost" data-a="equip:${k}">${t('item.equip')}</button>` : '';
      right = acts(sellB + eqB + chips) + (it ? tip(it, '') : none(t('shop.sell.d')));
    } else if (tab === 'buy') {
      const S = stock(npc);
      left = `<div class="bag">${S.map((it, i) => it ? cell(it, 'by:' + i, '', P.sel === 'by:' + i, fmtK(buyPrice(it))) : '<button class="cell empty" disabled></button>').join('')}</div>`;
      const k = P.sel?.startsWith('by:') ? +P.sel.slice(3) : -1, it = S[k];
      if (it) {
        const p = buyPrice(it), poor = h.gold < p;
        right = acts(`<button class="btn" data-a="buy:${k}" ${poor ? 'disabled' : ''}>${t('shop.buy')} · ${ICON.coin}${fmt(p)}</button>${poor ? `<span class="muted">${t('shop.noGold')}</span>` : ''}`) + tip(it, '');
      } else right = none(t('shop.buy.d'));
    } else {
      const cost = gambleCost(h.level);
      const types = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring'];
      const baseFor = (ty) => ty === 'weapon' ? CLASSES[h.cls].weapon : ty === 'offhand' ? CLASSES[h.cls].off : ty;
      left = `<div class="doll gam">${types.map((ty) => `<button class="cell" data-a="gamble:${baseFor(ty)}">${ICON[ICON_OF[baseFor(ty)]]}<span class="lbl">${t('base.' + baseFor(ty))}</span></button>`).join('')}</div>`;
      right = acts(`<b class="r-2 ib-cost">${t('shop.cost', fmt(cost))}</b>`) + (P.last ? tip(P.last, '') : none(t('shop.gamble.d')));
    }
    return ibPanel(npcName(npc) + ' · ' + t('shop.vendor'), left, right, { top: tabs });
  },
  smith() {
    const h = G.hero;
    let right = none(t('shop.reforge.d'));
    if (P.sel) {
      const [w, k] = P.sel.split(':'); const it = w === 'inv' ? h.inv[+k] : h.equip[k];
      if (it) right = acts(it.rar > 0 ? `<button class="btn" data-a="reforge:${w}:${k}">${t('shop.reforge')} · ${ICON.coin}${fmt(reforgeCost(it))}</button>` : `<span class="muted">${t('shop.common')}</span>`) + tip(it, '');
    }
    return ibPanel(t('npc.smith') + ' · ' + t('shop.reforge'), dollBag(), right);
  },
  // a tap shows what it is; a second tap on it (or the button) moves it across
  stash() {
    const h = G.hero;
    const st = h.stash.map((it, i) => cell(it, 'ss:' + i, '', P.sel === 'st:' + i)).join('');
    const bag = h.inv.map((it, i) => cell(it, 'sb:' + i, '', P.sel === 'inv:' + i)).join('');
    let right = none(t('stash.hint'));
    if (P.sel) {
      const [w, k] = P.sel.split(':'), it = w === 'st' ? h.stash[+k] : h.inv[+k];
      if (it) right = acts(w === 'st' ? `<button class="btn" data-a="st:${k}">${t('item.take')}</button>` : `<button class="btn" data-a="tostash:${k}">${t('item.stash')}</button>`) + tip(it, '');
    }
    return ibPanel(t('stash.title'), `<h4 class="ib-h">${t('stash.title')}</h4><div class="bag">${st}</div><h4 class="ib-h">${t('hud.inventory')}</h4><div class="bag">${bag}</div>`, right);
  },
  waypoints() {
    const h = G.hero, inTown = G.zone?.id === 'town';
    // Act IV's Field has a second waypoint, at Elati's camp at the mouth of the Lantern Graves ('ashfield@2'); Act V's and
    // Act VI's are named for their place (the Landing, the Icebound Ship; the Rope, the Well's Foot)
    const named = new Set(['coast', 'farlight', 'drained', 'bottom', 'thaw', 'tarn', 'tinder', 'vigil', 'ridge', 'hollow', 'floors', 'gully', 'reeds', 'bridge', 'almonds', 'winterfold']);
    // (the Frozen Coast from the start of Act V, before its own waypoint is lit: she arrives where the Anvil's Neck brings
    // her, so no one has to find the Neck in the Field of Ash first; and then first in the list, marked as the way on)
    const neck = !h.wps.includes('coast') && h.quest >= 25;
    const all = ['town', 'forest', 'crypt', 'pass', 'halls', 'weep', 'heart', 'ashfield', 'ashfield@2', 'forge', 'coast', 'farlight', 'drained', 'bottom', 'thaw', 'tarn', 'tinder', 'vigil', 'ridge', 'hollow', 'floors', 'gully', 'reeds', 'bridge', 'almonds', 'winterfold'];
    const order = neck ? ['coast', ...all.filter((z) => z !== 'coast')] : all;
    const list = order.filter((z) => h.wps.includes(z) || (z === 'coast' && neck)).map((w) => {
      const z = w.split('@')[0], sub = w.endsWith('@2') ? t('wp.graves') : named.has(z) ? t('wp.' + z) : t('zone.' + z + '.s');
      const next = z === 'coast' && neck;
      return `<button class="wp ${G.zone?.id === z ? 'here' : ''}" data-a="${next ? 'wpn:coast' : 'wp:' + w}"${next ? ' style="border-color:var(--gold2);box-shadow:0 0 0 1px var(--gold2)"' : ''}>${ICON.portal}<b>${t('zone.' + z)}${next ? ' ★' : ''}</b><span class="muted">${next ? t('wp.next') : sub}</span></button>`;
    });
    const portal = inTown && G.portal && G.zone.interact.find((i) => i.kind === 'portal');
    if (portal) list.splice(neck ? 1 : 0, 0, `<button class="wp" data-a="wpp">${ICON.portal}<b>${t('wp.back')}</b><span class="muted">${t('zone.' + G.portal.zone)}</span></button>`);
    const gates = h.quest >= 5 ? `<button class="wp" data-a="gates">${ICON.gate}<b>${t('gate.title')}</b><span class="muted">${t('gate.best', h.gateBest)}</span></button>` : '';
    const diffs = DIFFS.map((d, i) => { const lock = !diffUnlocked(i); return `<button class="chip ${h.diff === i ? 'on' : ''} ${lock ? 'lock' : ''}" data-a="diff:${i}" style="${h.diff === i ? 'color:' + diffText(d) : ''}">${t('diff.' + d.id)}</button>`; }).join('');
    return `<div class="pn narrow">${head(t('wp.title'), false)}<div class="pn-b"><div style="display:grid;gap:6px">${list.join('')}${gates}</div><div class="logo-rule"></div><b style="font-family:var(--display);color:var(--gold)">${t('pick.diff')}</b><div class="chips" style="justify-content:flex-start;margin-top:6px">${diffs}</div><p class="muted">${inTown ? t('diff.' + DIFFS[h.diff].id + '.d') : t('wp.diffNote')}</p></div></div>`;
  },
  gates() {
    const h = G.hero, max = h.gateBest + 1;
    const tiers = Array.from({ length: Math.min(max, 60) }, (_, i) => `<button class="chip ${P.tier === i + 1 ? 'on' : ''}" data-a="tier:${i + 1}">${i + 1}</button>`).join('');
    if (!P.tier) P.tier = max;
    // (after Act VI: the Gates have a bottom, and it burns; each tier's depth beneath the ice, 8 + 6 a tier fathoms)
    const deep = (h.act6 ?? -1) >= 0 ? `<p style="font-style:italic;color:var(--ink2)">${t('gate.bottom')}</p><p class="muted">${t('gate.depth', P.tier || max, 8 + 6 * (P.tier || max))}</p>` : '';
    return `<div class="pn narrow">${head(t('gate.title'), false)}<div class="pn-b"><p>${t('gate.d')}</p>${deep}<p class="muted">${t('gate.best', h.gateBest)}</p><div class="gate-tiers">${tiers}</div><button class="btn" data-a="gateGo" style="width:100%">${t('gate.open')} · ${t('gate.tier', P.tier)}</button></div></div>`;
  },
  pause() {
    const inTown = G.zone?.id === 'town';
    return `<div class="pn narrow">${head(t('pause.title'), false)}<div class="pn-b"><div class="menu" style="margin:0 auto">
      <button class="btn" data-a="close">${t('pause.resume')}</button>
      ${inTown ? '' : `<button class="btn ghost" data-a="portal">${t('pause.town')}</button>`}
      <button class="btn ghost" data-a="map">${t('hud.map')}</button>
      ${EXTRA.coop?.avail?.() ? `<button class="btn ghost" data-a="coop">${t('coop.title')}</button>` : ''}
      <button class="btn ghost" data-a="settings">${t('menu.settings')}</button>
      <button class="btn ghost" data-a="help">${t('help.title')}</button>
      <button class="btn ghost" data-a="quit">${t('pause.quit')}</button></div></div></div>`;
  },
  // how to play: touch, keyboard and a few tips
  help() {
    const list = (pre, n) => `<ul class="help">${Array.from({ length: n }, (_, i) => `<li>${t(pre + (i + 1))}</li>`).join('')}</ul>`;
    return `<div class="pn narrow">${head(t('help.title'), false)}<div class="pn-b">
      <h4>${t('help.touch')}</h4>${list('help.t', 7)}<h4>${t('help.keys')}</h4>${list('help.k', 6)}<h4>${t('help.tips')}</h4>${list('help.p', 6)}
      <button class="btn" data-a="close" style="width:100%">${t('panel.close')}</button></div></div>`;
  },
  settings() {
    const s = G.settings, q = s.quality;
    const chip = (a, on, label) => `<button class="chip ${on ? 'on' : ''}" data-a="${a}">${label}</button>`;
    return `<div class="pn narrow">${head(t('set.title'), false)}<div class="pn-b">
      <div class="set-row"><span>${t('set.music')}</span><input id="set-music" type="range" min="0" max="1" step="0.05" value="${s.music}"></div>
      <div class="set-row"><span>${t('set.sfx')}</span><input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div>
      <div class="set-row"><span>${t('set.quality')}</span><div class="chips" style="justify-content:flex-start">${[0, 1, 2].map((i) => chip('q:' + i, q === i, t('set.q' + i))).join('')}</div></div>
      <div class="set-row"><span>${t('set.lang')}</span><div class="chips" style="justify-content:flex-start">${chip('lang:el', lang() === 'el', 'Ελληνικά')}${chip('lang:en', lang() === 'en', 'English')}</div></div>
      <div class="set-row"><span>${t('set.vibrate')}</span><div class="chips" style="justify-content:flex-start">${chip('vib:1', s.vibrate, t('set.on'))}${chip('vib:0', !s.vibrate, t('set.off'))}</div></div>
      <div class="set-row"><span>${t('set.numbers')}</span><div class="chips" style="justify-content:flex-start">${chip('num:1', s.numbers, t('set.on'))}${chip('num:0', !s.numbers, t('set.off'))}</div></div>
      <div class="set-row"><span>${t('set.flicker')}</span><div class="chips" style="justify-content:flex-start">${chip('flk:1', !!s.flicker, t('set.on'))}${chip('flk:0', !s.flicker, t('set.off'))}</div></div>
      ${EXTRA.cloudRow?.() || ''}
      <p class="muted">${t('set.qnote')}</p><p class="muted">${t('menu.credits')}</p>
      <button class="btn ghost" data-a="credits" style="width:100%">${t('cr.title')}</button></div></div>`;
  },
  credits() {
    const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const sec = CREDITS.map((c) => `<h4 class="cr-h">${t(c.h)}</h4>${c.items.map(([what, by, lic, url]) => `<div class="cr-i"><b>${esc(what)}</b><span>${esc(by)} · ${esc(lic)}</span><a href="${url}" target="_blank" rel="noopener">${esc(url.replace(/^https?:\/\//, ''))}</a></div>`).join('')}${c.note ? `<p class="muted">${t(c.note)}</p>` : ''}`).join('');
    return `<div class="pn">${head(t('cr.title'), false)}<div class="pn-b cr">${sec}
      <h4 class="cr-h">${t('cr.made')}</h4><p class="muted">${t('cr.madeD')}</p>
      <h4 class="cr-h">Microsoft Rocketbox</h4><pre class="cr-lic">${esc(MIT_ROCKETBOX)}</pre></div></div>`;
  },
  dead() {
    return `<div class="pn narrow" style="text-align:center"><div class="pn-b" style="padding:24px"><div class="act-h" style="color:#ff8a70">${t('dead.title')}</div><p>${t('dead.sub')}</p><div class="menu" style="margin:16px auto 0">
      <button class="btn" data-a="respawn">${t('dead.respawn')}</button><button class="btn ghost" data-a="respawnTown">${t('dead.town')}</button></div></div></div>`;
  },
  act() {
    const h = G.hero;
    const mins = Math.round((Date.now() - h.created) / 60000);
    // (the next difficulty only once this act has opened it: Skotos asks for Act V on Ash, not Act I)
    const next = DIFFS[h.diff + 1] && diffUnlocked(h.diff + 1) ? DIFFS[h.diff + 1] : null;
    // act 1 shows what it unlocked; later acts their own title, line and what comes next
    const n = G.flags.actDone || 1, a2 = n > 1, k = n > 1 ? 'act' + n : 'act';
    // (a later act: the difficulty it leaves open, as act 1 shows it; the Frozen Coast also the names said into the dark)
    const later = a2 ? `${n === 5 ? `<p class="names5">${t('q.names', (h.flags.names || []).length)}</p>` : ''}${next ? `<p style="color:${diffText(next)}">${t('act.unlocks')} · ${t('pick.diff')}: ${t('diff.' + next.id)}</p>` : ''}` : '';
    return `<div class="pn narrow" style="text-align:center"><div class="pn-b" style="padding:22px"><div class="act-h">${t(k + '.done')}</div><p style="font-style:italic;color:var(--ink2)">${t(k + '.sub')}</p><div class="logo-rule"></div>
      <div class="stats" style="text-align:left"><div><span>${t('hud.level', '')}</span><b>${h.level}</b></div><div><span>${t('stat.kills')}</span><b>${fmt(h.stats.kills)}</b></div><div><span>${t('stat.time')}</span><b>${mins}′</b></div><div><span>${t('rar.legendary')}</span><b class="r-3">${h.stats.legs}</b></div></div>
      ${a2 ? later : `<div class="logo-rule"></div><b style="font-family:var(--display);color:var(--gold)">${t('act.unlocks')}</b><p>${t('act.gates')}</p>${next ? `<p style="color:${diffText(next)}">${t('pick.diff')}: ${t('diff.' + next.id)}</p>` : ''}`}
      <p class="muted">${t(k + '.next')}</p><button class="btn" data-a="close">${t('act.cont')}</button></div></div>`;
  },
  boon() {
    const act = P.ctx?.act || 1, ub = act === 4 && !!G.hero.flags.unbound;
    const cards = BOONS[act].map((b) => `<button class="pcard boon" data-a="boon:${b.id}"><div class="bi">${ICON[b.icon]}</div><h3>${t('boon.' + b.id)}</h3><p>${boonDesc(b.id)}</p><p class="bq">${t('boon.' + b.id + '.q')}</p></button>`).join('');
    // Unbound: Isarn's words, and what they are worth
    const note = ub ? `<p class="unbound">${t('d.isarn.unbound')}</p><p class="unbound-k">${t(G.hero.cls === 'ranger' ? 'boon.unbound.f' : 'boon.unbound')}</p>`
      : act === 5 && G.hero.flags.remembered && has('boon.remembered') ? `<p class="unbound-k ice">${t('boon.remembered')}</p>` : '';
    return `<div class="pn" style="text-align:center"><div class="pn-b" style="padding:20px"><div class="act-h">${t('boon.h' + act)}</div><p style="font-style:italic;color:var(--ink2)">${t('boon.sub')}</p>${note}<div class="logo-rule"></div><div class="boons">${cards}</div></div></div>`;
  },
  // an Altar of the Wish: a shard offers its gift, with the cage that comes with it; or let it sleep
  altar() {
    const id = GIFTS[P.ctx?.id] ? P.ctx.id : 'throne';
    const take = `<button class="pcard boon altar-take" data-a="gift:taken"><div class="bi">${ICON[ALTAR_ICON[id]] || ICON.star}</div><h3>${t('altar.accept')}: ${t('gift.' + id)}</h3><p><b class="r-2">${t('altar.gift')}</b> ${t('gift.' + id + '.d')}</p><p><b class="cage">${t('altar.cage')}</b> ${t('gift.' + id + '.c')}</p></button>`;
    const refuse = `<button class="pcard boon altar-refuse" data-a="gift:refused"><div class="bi">${ICON.close}</div><h3>${t('altar.refuse')}</h3><p class="bq">${t('altar.refuse.d')}</p></button>`;
    return `<div class="pn narrow" style="text-align:center"><div class="pn-b" style="padding:20px"><div class="act-h">${t('altar.title')}</div><p style="font-style:italic;color:var(--ink2)">${t('altar.sub')}</p><div class="logo-rule"></div><div class="boons">${take}${refuse}</div></div></div>`;
  },
  map() { return `<div class="pn" style="height:100%">${head(t('zone.' + G.zone.id), false)}<div class="pn-b" style="display:flex;align-items:center;justify-content:center"><canvas id="bigmap" width="800" height="800" style="max-width:100%;max-height:100%;aspect-ratio:1"></canvas></div></div>`; }
};
// a difficulty opens with an act finished on the one before it: 'any:<diff>' any act, 'actN:<diff>' that act
export function diffUnlocked(i) {
  const d = DIFFS[i]; if (!d.unlock) return true;
  const [a, id] = d.unlock.split(':'), need = DIFFS.findIndex((x) => x.id === id), h = G.hero;
  const best = a === 'any' ? Math.max(...[1, 2, 3, 4, 5, 6].map((n) => h?.['act' + n] ?? -1)) : h?.[a] ?? -1;
  return best >= need;
}
const SCROLLERS = ['.pn-b', '.ib-l', '.ib-r'];
function render() {
  if (!P.name) return;
  // the same panel and tab drawn again (a tap in it): it stays scrolled where it was, the item panels' grid pane too, and
  // their item pane while it shows the same item (another item's, a new gamble's too, starts at its top)
  const key = P.name + ':' + P.tab, pn = $('panel'), same = key === render.key, shown = P.sel === render.sel && P.last === render.last;
  const keep = same ? SCROLLERS.map((s, i) => (i === 2 && !shown ? 0 : pn.querySelector(s)?.scrollTop || 0)) : null;
  // (a panel that cannot be drawn still shows its close button: it never stays open and empty)
  try { $('panel').innerHTML = R[P.name] ? R[P.name]() : EXTRA[P.name]?.render(P) || ''; } catch (e) { console.error(e); $('panel').innerHTML = `<div class="pn narrow"><div class="pn-h"><h2></h2><button class="x" data-a="close" aria-label="${t('panel.close')}">${ICON.close}</button></div></div>`; }
  render.key = key; render.sel = P.sel; render.last = P.last;
  if (keep) SCROLLERS.forEach((s, i) => { const e = keep[i] && pn.querySelector(s); if (e) e.scrollTop = keep[i]; });
  if (P.name === 'map') drawBigMap($('bigmap'));
}

// ---------- actions ----------
function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const [a, x, y] = b.dataset.a.split(':');
  const h = G.hero;
  Audio.sfx('click', { vol: 0.5 });
  if (P.name === 'skills' && skillsClick(a, x, y, P)) { render(); return; }
  switch (a) {
    case 'close': close(); return;
    case 'inv': case 'eq': P.sel = P.sel === a + ':' + x ? null : a + ':' + x; if (a === 'inv' && h.inv[+x]) h.inv[+x].isNew = false; break;
    case 'equip': if (equip(+x)) { P.sel = null; P.pick?.delete(+x); emit('heroLook'); } break;
    case 'unequip': if (unequip(x)) { P.sel = null; emit('heroLook'); } break;
    case 'sell': { const v = sell(+x); if (v) emit('toast', t('shop.sold', fmt(v))); P.sel = null; break; }
    // (dropped, it lies at her feet until she takes it up again: pickups.js)
    case 'drop': { const it = h.inv[+x], pl = G.player; h.inv[+x] = null; P.sel = null; if (it && pl) { dropItem(pl.x, pl.z, it, { own: true }); emit('toast', t('item.dropped')); } break; }
    case 'selljunk': { const v = sellJunk(); if (v) emit('toast', t('shop.sold', fmt(v))); break; }
    // the vendor's Sell tab: a tap picks or unpicks an item (and shows it); the chips pick a rarity, never an upgrade or a
    // legendary; a pick with a legendary in it asks once more before it sells
    case 'pk': { const i = +x; if (!h.inv[i]) break; if (P.pick.has(i)) P.pick.delete(i); else P.pick.add(i); P.sel = 'inv:' + i; h.inv[i].isNew = false; P.sure = false; break; }
    case 'pkr': { if (x === 'x') P.pick.clear(); else h.inv.forEach((it, i) => { if (it && it.rar === +x && !isUpgrade(it)) P.pick.add(i); }); P.sure = false; break; }
    case 'sellpick': {
      if (!P.pick.size) break;
      if (!P.sure && [...P.pick].some((i) => h.inv[i]?.rar === 3)) { P.sure = true; break; }
      const v = sellMany([...P.pick]); if (v) emit('toast', t('shop.sold', fmt(v)));
      P.pick.clear(); P.sel = null; P.sure = false; break;
    }
    case 'by': P.sel = P.sel === 'by:' + x ? null : 'by:' + x; break;
    case 'buy': {
      const r = buy(P.ctx?.npc || 'healer', +x);
      if (r === 'gold') emit('toast', t('shop.noGold')); else if (r === 'full') emit('toast', t('hud.full'));
      else if (r) { emit('toast', t('shop.bought', itemName(r))); P.sel = null; }
      break;
    }
    // the stash: a tap shows it, a second tap moves it
    case 'ss': if (P.sel === 'st:' + x) { fromStash(+x); P.sel = null; } else P.sel = h.stash[+x] ? 'st:' + x : null; break;
    case 'sb': if (P.sel === 'inv:' + x) { toStash(+x); P.sel = null; } else P.sel = h.inv[+x] ? 'inv:' + x : null; break;
    case 'tab': P.tab = P.name === 'vendor' ? x : +x; P.sel = null; P.sure = false; break;
    case 'gamble': { const it = gamble(x); if (it) P.last = it; else if (h.gold < gambleCost(h.level)) emit('toast', t('shop.noGold')); break; }
    case 'reforge': { const it = reforge(x, x === 'inv' ? +y : y); if (!it && h.gold < 1e9) emit('toast', t('shop.noGold')); if (x === 'eq') emit('heroLook'); break; }
    case 'st': fromStash(+x); P.sel = null; break;
    case 'tostash': toStash(+x); P.sel = null; break;
    // (in a zone with two waypoints, either one can be the way across it)
    case 'wp': { close(); const [zid, n] = x.split('@'); if (zid !== G.zone.id || n || G.zone.L.spots.camp2) emit('travel', zid, { at: n ? 'waypoint' + n : 'waypoint' }); return; }
    case 'wpp': close(); G.zone.interact.find((i) => i.kind === 'portal')?.back(); return;
    case 'wpn': close(); if (G.zone.id !== x) emit('travel', x, { at: 'ashfield' }); return;
    case 'gates': open('gates'); return;
    case 'tier': P.tier = +x; break;
    case 'gateGo': close(); emit('startGate', P.tier); return;
    case 'diff': {
      const i = +x;
      if (G.zone.id !== 'town') { emit('toast', t('wp.diffNote')); break; }
      if (G.hero.__real) { emit('toast', t('coop.hostLeads')); break; }
      if (!diffUnlocked(i)) { const [a, id] = DIFFS[i].unlock.split(':'); emit('toast', t(a === 'any' ? 'pick.locked' : 'pick.locked' + a.slice(3), t('diff.' + id))); break; }
      if (h.diff !== i) { h.diff = i; emit('diffChanged'); }
      break;
    }
    case 'portal': close(); emit('townPortal'); return;
    case 'map': open('map'); return;
    case 'coop': open('coop'); return;
    case 'settings': open('settings'); return;
    case 'cloud': EXTRA.cloud?.reset?.(); open('cloud'); return;
    case 'help': open('help'); return;
    case 'credits': open('credits'); return;
    case 'quit': close(); emit('quit'); return;
    case 'q': G.settings.quality = +x; emit('settings'); break;
    case 'lang': setLang(x); G.settings.lang = x; emit('settings'); break;
    case 'vib': G.settings.vibrate = x === '1'; break;
    case 'num': G.settings.numbers = x === '1'; break;
    case 'flk': G.settings.flicker = x === '1'; break;
    case 'boon': { const act = P.ctx?.act || 1; h.boons ||= []; h.boons[act - 1] = x; refreshStats(); writeSave(); close(); emit('boonTaken', x); return; }
    case 'gift': { const id = P.ctx?.id; close(); if (id) emit('altarChoice', id, x); return; }
    case 'respawn': close(); emit('respawn', false); return;
    case 'respawnTown': close(); emit('respawn', true); return;
    default: if (EXTRA[P.name]?.click?.(a, x, y, b, P)) return;
  }
  render();
}
function onInput(e) {
  if (e.target.id === 'set-music') { G.settings.music = +e.target.value; emit('settings'); }
  if (e.target.id === 'set-sfx') { G.settings.sfx = +e.target.value; emit('settings'); }
}
on('equipChanged', () => { if (P.name) render(); });
on('gold', () => { if (P.name === 'inventory' || P.name === 'vendor' || P.name === 'smith' || P.name === 'stash') { const g = document.querySelector('.pn-h .gold'); if (g) g.innerHTML = ICON.coin + fmt(G.hero.gold); } });
on('itemPicked', () => { if (P.name === 'inventory') render(); });
export { render as renderPanel };
