// Startup and the main loop.
import * as THREE from 'three';
import { G, later } from './state.js';
import { initGfx, R, frame as gfxFrame, render, updateCamera, adaptResolution, setAtmosphere, shake, warmZone } from '../gfx/gfx.js';
import { initFX, updateFX, glowBurst, ring, P, clearFX } from '../gfx/fx.js';
import { loadKits } from '../gfx/kits.js';
import { loadPeople } from '../gfx/people.js';
import { loadCreatures, hasCreature, creatureCount } from '../gfx/creatures.js';
import { loadEnv, loadPack } from '../gfx/env.js';
import { WIND } from '../world/build.js';
import { initInput, pollInput, takeEvents, IN } from '../core/input.js';
import { loadSave, writeSave, freshHero, saveHooks } from './save.js';
import { refreshStats } from './stats.js';
import { migrateHero } from './progression.js';
import { enterZone, updatePacks, updateAct, nearestInteract, updatePortalFx, ZONES, zoneReady, zoneParts, disposeZone, retryAt, zoneLight } from './world.js';
import { PAGE, wakeOf, wakeAt, wakeSpot, noteVisit, restoreVisit, wokeLately, noteCrash, clearCrash, crashFor, WAKE } from './wake.js';
import { diagLost, diagLoad, diagZone, diagFrame, diagStep, crumb } from '../gfx/diag.js';
import { reportBind, reportEvent, reportErr } from '../gfx/report.js';
import { updatePlayer } from './player.js';
import { damage } from './combat.js';
import { updateActors } from './ai.js';
import { updateProjs, updateAreas } from './projectiles.js';
import { updatePickups } from './pickups.js';
import { updateShadows, refreshHeroLook, spawnMonster, preloadModels, freshStatus } from './actors.js';
import { initOverlay, drawOverlay, clearOverlay } from '../ui/overlay.js';
import { buildHud, setupHeroHud, updateHud, showHud, dialogTick, advanceDialog, dialogOpen, comboTick } from '../ui/hud.js';
import { initPanels, open as openPanel, close as closePanel, panelOpen } from '../ui/panels.js';
import { buildTitleScene, removeTitleScene, titleCamera, showTitle, hideScreen } from '../ui/screens.js';
import { on, emit } from '../ui/bus.js';
import { setLang, t } from '../i18n/i18n.js';
import { DIFFS, BOONS, LEG_FROM, SAVE_FMT } from './data.js';
import { makeItem, itemName } from './items.js';
import Audio from '../audio/audio.js';
import { offerBoons } from './story.js';
import { clamp, rand } from '../core/util.js';
import { NET, MIRROR } from '../net/state.js';
import { initNet, netTick, leaveGame } from '../net/coop.js';
import { initCoopUi } from '../ui/coopui.js';
import { initCloud } from './cloud.js';
import { initCloudUi } from '../ui/cloudui.js';
import { restOnTakeUp } from './rested7.js';

function fatal(msg) {
  // (soon after a wake: what the visit laid on her zone may be what fails, so this page keeps no visit, game/wake.js)
  if (wokeLately(60000)) PAGE.off = true;
  let el = document.getElementById('fatal');
  if (!el) { el = document.createElement('div'); el.id = 'fatal'; document.body.appendChild(el); }
  el.textContent += (el.textContent ? '\n' : '') + String(msg).slice(0, 500);
  reportErr(msg);
}
window.addEventListener('error', (e) => fatal((e.message || e.error) + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')));
window.addEventListener('unhandledrejection', (e) => fatal('promise: ' + (e.reason && e.reason.message || e.reason)));

// the boot screen when the device gives no GL context: what it means, what to do, a button to try again, and what the
// browser said (small, for a report)
function noGL(B, err) {
  const el = (G.settings.lang || 'el') === 'en' ? 1 : 0, msg = document.getElementById('boot-msg');
  B?.fail('');
  if (!msg) return;
  msg.textContent = ['Η συσκευή δεν έδωσε στο παιχνίδι τρισδιάστατα γραφικά (WebGL).', 'This device gave the game no 3D graphics (WebGL).'][el];
  const how = document.createElement('div'), btn = document.createElement('button'), why = document.createElement('div');
  // (each line held to 80% of the screen and centred: an upright phone keeps a margin either side)
  msg.style.margin = '12px auto 0';
  how.style.cssText = 'margin:10px auto 0;max-width:80vw;color:#d8ccb4;font:400 14px/1.5 Alegreya,Georgia,serif;letter-spacing:0';
  how.textContent = ['Κλείσε τελείως την εφαρμογή (ή τον browser) και άνοιξέ την ξανά. Αν μένει, κάνε επανεκκίνηση στο κινητό.', 'Close the app (or the browser) completely and open it again. If it stays, restart the phone.'][el];
  btn.id = 'gl-retry';
  btn.style.cssText = 'margin-top:14px;padding:9px 18px;border-radius:9px;border:1px solid #d8b46a;background:#2a1e0e;color:#f0d89a;font:700 15px Alegreya SC,Georgia,serif;letter-spacing:1px;cursor:pointer';
  btn.textContent = ['Δοκίμασε ξανά', 'Try again'][el];
  btn.onclick = () => location.reload();
  why.style.cssText = 'margin:12px auto 0;color:#6a604c;font:400 11px/1.4 Georgia,serif;letter-spacing:0;max-width:80vw';
  why.textContent = (R.glWhy || String(err?.message || err)).slice(0, 200);
  msg.after(how, btn, why);
}

export async function boot(q) {
  // the loading screen is in index.html; each finished part moves its bar
  const B = window.__boot, step = (p, text) => B?.set(p, text);
  // (every save keeps where she is in a zone she may wake in, for Continue: game/wake.js)
  saveHooks.visit = noteVisit;
  step(0.12, B?.L?.world);
  loadSave();
  setLang(G.settings.lang || (navigator.language?.startsWith('el') ? 'el' : (G.save.heroes.length ? 'el' : 'el')));
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (G.settings.quality < 0) G.settings.quality = mobile ? 1 : 2;
  if (q.has('q')) G.settings.quality = +q.get('q');
  // (lost again at the lowest quality while she looks on (stuck): Continue starts in Whitecliff, not in the zone that does it)
  // (lost while she looks on in a zone, or on her way into one: Continue does not wake her there again on this device, wake.js)
  const gfxO = { mobile, lost: (hidden, stuck) => {
    diagLost();
    // (the zone it went down in: the one she is bound for, the one this page is waking her in or walking her into (PAGE.mark),
    // else the one she is in; recorded while she looks on, or hidden while that mark still stands: a backgrounded tab whose
    // context the phone took back is no fault of the zone)
    const m = PAGE.mark, zid = PAGE.bound || (m && m.hero === G.hero?.id ? m.zone : null) || G.zone?.id;
    if (!hidden) G.settings.quality = Math.max(0, G.settings.quality - 1);
    // (the zone it went down in is recorded: Continue there is the village next time, unless the lost screen's Continue
    // is taken now, which lets the record go)
    if (G.hero && zid && zid !== 'town' && (!hidden || m)) { noteCrash(G.hero, zid, 'lost'); PAGE.mark = null; }
    // (lost again soon at the lowest quality, too: the visit kept, the player chooses on the lost screen)
    void stuck;
    writeSave(); G.mode = 'lost';
  },
  // (the lost screen's Back to the village: the visit let go, so Continue starts in the village; its Continue: where she was)
  home: () => { PAGE.off = true; writeSave(); },
  cont: () => { if (G.hero) clearCrash(G.hero); } };
  // (no GL context at all: gfx.js asks three ways; it is asked again after a pause, the time a phone's GPU process takes to
  // start again, and once more; then the screen says what to do, with a button to try again)
  reportBind();
  let glErr = null;
  for (const wait of [0, 1200, 2500]) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    try { initGfx(G.settings.quality, gfxO); glErr = null; break; } catch (e) { glErr = e; console.error(e); }
  }
  if (glErr) { reportEvent('nogl', { why: (R.glWhy || String(glErr?.message || glErr)).slice(0, 200) }); noGL(B, glErr); return; }
  initFX(G.settings.quality);
  initInput(); G.input = IN;
  initOverlay(); buildHud(); initPanels(); initCoopUi(); initCloudUi();
  const fade = document.createElement('div'); fade.id = 'fade'; document.getElementById('app').appendChild(fade);
  const scr = document.createElement('div'); scr.id = 'screen'; scr.hidden = true; document.getElementById('app').appendChild(scr);
  const parts = 5 + creatureCount('act1');
  let done = 0;
  const part = (pr) => Promise.resolve(pr).then((v) => { done++; step(0.12 + 0.83 * done / parts); return v; });
  await Promise.all([
    part(loadKits(['dungeon', 'grave', 'town'])), part(loadPeople()), loadCreatures('act1', () => part()),
    part(loadEnv(G.settings.quality)).then(() => Promise.all([part(loadPack('village')), part(G.settings.quality >= 1 && loadPack('trees'))]))
  ]);
  // code-built fallbacks only for monsters without a realistic model
  preloadModels(['goblin', 'skeleton', 'warg', 'spider'].filter((m) => !hasCreature(m)));
  buildTitleScene();
  B?.done();
  // co-op: a room to play in, if this page has one (the artifact's, a test's, Supabase's); none: the game as ever
  initNet(q);
  // cloud saves: the artifact's db or the web build's Supabase, when this page has one (game/cloud.js)
  initCloud(q).catch(() => {});
  window.__ready = true; window.__G = G; window.__R = R;
  window.__D = { emit, enterZone, refreshStats, openPanel, closePanel, IN, spawnMonster, t, kill: (a) => damage(G.player, a, 1e9, { crit: false }) };
  if (q.has('auto')) { // test hook: jump straight into a zone
    const h = (await import('./state.js')).newHero(q.get('cls') || 'warden', +(q.get('diff') || 1));
    if (q.has('lvl')) { h.level = +q.get('lvl'); h.points = h.level - 1; }
    // &quest=N, &flags=a,b,c (e.g. auto=coast&flags=frozen: the coast after the Freeze; auto=farlight starts frozen)
    if (q.has('quest')) h.quest = +q.get('quest');
    for (const f of (q.get('flags') || '').split(',').filter(Boolean)) h.flags[f] = true;
    // (an act's flag reads as that act finished, on this difficulty, its first blessing taken: an Act V state is not
    // taken for an Act IV left open, nor stopped by the blessings owed)
    for (let n = 1; n <= 7; n++) if (h.flags['act' + n]) { h['act' + n] = h.diff; if (BOONS[n]) h.boons[n - 1] ||= BOONS[n][0].id; }
    if (q.get('auto') === 'farlight') h.flags.frozen = true;
    // &seed=N: the zone's layout seed (Act V's are kept per difficulty)
    if (q.has('seed')) { const z = q.get('auto'); h.seeds = { [z]: +q.get('seed'), [z + '@' + h.diff]: +q.get('seed') }; }
    if (q.has('mlvl')) h.mlvl = +q.get('mlvl');
    // &v22: the hero as the build before Act VII wrote her (format 1, no `act7` field), so the run crosses the migration
    // (tools/fixtures7.mjs fx7_new)
    if (q.has('v22')) { delete h.act7; h.fmt = 1; }
    await startHero(h, false, q.get('auto'));
  } else showTitle();
  requestAnimationFrame(loop);
}

// ---------- starting and travelling ----------
// a new hero's first gear; a hero who took off its weapon is given one again, and only the slots that are empty are
// filled (what it wears is never replaced)
async function starterGear(hero) {
  if (hero.equip.weapon) return;
  const { makeItem } = await import('./items.js');
  const C = (await import('./data.js')).CLASSES[hero.cls];
  hero.equip.weapon = makeItem(1, { base: C.weapon, rar: 0, cls: hero.cls });
  if (hero.cls === 'warden') hero.equip.offhand ||= makeItem(1, { base: 'shield', rar: 0, cls: hero.cls });
  hero.equip.chest ||= makeItem(1, { base: 'chest', rar: 0, cls: hero.cls });
}
// a zone she is woken in or walked into, marked until she has played 30 s there (this page's own mark, wake.js)
function markZone(hero, zone) { const c = noteCrash(hero, zone, 'wake'); PAGE.mark = c && { hero: hero.id, zone, t: c.t, secs: 0 }; }
function unmark() { const m = PAGE.mark; PAGE.mark = null; if (m) clearCrash({ id: m.hero }, m.t); }
function markTick(dt) {
  const m = PAGE.mark;
  if (!m || R.lost || G.mode !== 'play' || G.zone?.id !== m.zone || G.hero?.id !== m.hero) return;
  if ((m.secs += dt) >= 30) unmark();
}
async function startHero(hero, isNew, zone = 'town', force = false, home = false) {
  if (!isNew) {
    // (a hero a newer version of the game wrote: not taken up here, so that its record is never written back stripped,
    // unless the player chose to take it up anyway (force: its record kept in the backups first, save.js freshHero))
    const h = freshHero(hero, force);
    if (!h) { emit('toast', t('menu.newer'), 'big'); return; }
    hero = h;
    // (Act VII: the time away read before anything here stamps hero.played: Rested, game/rested7.js)
    restOnTakeUp(hero);
  }
  // (where the last save left her, read off the record as stored, before anything here changes it; none on a page whose
  // wake went wrong, game/wake.js PAGE.off)
  PAGE.woke = 0; PAGE.held = PAGE.bound = null; PAGE.mark = null;
  // (home: the title's Start in the village, which takes no visit)
  let wake = !isNew && !force && !home && zone === 'town' && !PAGE.off ? wakeOf(hero) : null;
  // (a phone wakes in Whitecliff, not straight in Act V's coast or Farthest Light: there the owner's phone stuck on the
  // loading bar at Continue, twice, while walking in from the waypoint loads. She walks in a moment later, and the visit
  // is laid on that zone as it is built: PAGE.held, travel)
  let walkIn = null;
  // (6 December: and she no longer walks in by herself. The owner's phone lost its graphics in the High Snow too, and every
  // Continue walked her straight back into it: the game could not be opened at all. She wakes in Whitecliff and goes
  // when the player takes her)
  if (wake && R.mobile && (wake.id === 'coast' || wake.id === 'farlight')) wake = null;
  await starterGear(hero);
  // saves from before the progression: a loadout, nothing learnt, the points kept spendable (progression.js)
  migrateHero(hero);
  G.hero = hero; G.zones = {}; G.player = null; G.portal = null; G.gate = null;
  hideScreen(); removeTitleScene(); clearFX();
  refreshStats();
  setupHeroHud();
  // saves from before Act II: finishing Act I opens the mountain road; from before Act III: finishing Act II opens the
  // west road to the Weeping Woods
  if (hero.act1 >= 0) hero.flags.act1 = true;
  hero.act2 ??= -1;
  if (hero.act2 >= 0) hero.flags.act2 = true;
  hero.act3 ??= -1;
  // and from before Act IV: an Act III hero reads as Act III's end (no fire taken, no lamps, no gifts)
  hero.act4 ??= -1;
  if (hero.act4 >= 0) hero.flags.act4 = true;
  // and from before Act V: an Act IV hero reads as Act IV's end (quest 23, the new fire burning)
  hero.act5 ??= -1;
  if (hero.act5 >= 0) hero.flags.act5 = true;
  // and from before Act VI: an Act V hero reads as Act V's end (quest 31, the sea lit if it was), none freed in the Gates;
  // every hero taken up is stamped with this build's save format (save.js heroFits refuses a newer one)
  hero.act6 ??= -1;
  if (hero.act6 >= 0) hero.flags.act6 = true;
  // and from before Act VII: an Act VI hero reads as Act VI's end (quest 39), no Name said, no fire held
  hero.act7 ??= -1;
  if (hero.act7 >= 0) hero.flags.act7 = true;
  hero.act8 ??= -1;
  if (hero.act8 >= 0) hero.flags.act8 = true;
  hero.act9 ??= -1;
  if (hero.act9 >= 0) hero.flags.act9 = true;
  hero.act10 ??= -1;
  if (hero.act10 >= 0) hero.flags.act10 = true;
  hero.act11 ??= -1;
  if (hero.act11 >= 0) hero.flags.act11 = true;
  hero.act12 ??= -1;
  if (hero.act12 >= 0) hero.flags.act12 = true;
  hero.gateFound ??= 0;
  hero.fmt = SAVE_FMT;
  legBack(hero);
  // (the game stopped in that zone last time: the village, said in one line; this hero's record let go after the save)
  const rec = !isNew ? crashFor(hero) : null, downed = rec && !wake && !home && rec.zone === hero.visit?.id ? rec : null;
  if (wake) { markZone(hero, wake.id); diagLoad(wake.id, zoneLight(wake.id)); }
  // (her zone loads under the fade with travel's bar, Whitecliff beside it as ever, so that falling back needs no wait)
  const fade = wake && document.getElementById('fade'), bar = wake && fadeLoad(wake.id, fade);
  if (fade) fade.classList.add('on');
  await Promise.all([zoneReady(zone), wake && zoneReady(wake.id, bar.part).catch((e) => {
    // (her zone would not load (the network, most often): Whitecliff for now, and the visit kept for the next Continue,
    // or laid on that zone if she walks in (game/wake.js PAGE.held))
    console.error(e); PAGE.held = wake; wake = null; unmark(); emit('toast', t('load.fail'), 'big');
  })]);
  G.mode = 'play';
  showHud(true);
  if (wake) {
    try { enterZone(wake.id, { at: (z) => wakeAt(z, wake) }); G.player.iframes = 1.5; PAGE.woke = performance.now(); }
    catch (e) {
      // (Continue never breaks: whatever went wrong in her zone, Whitecliff at its waypoint, and the visit let go)
      console.error(e); emit('toast', t('load.fail'), 'big');
      const bad = G.zones[wake.id]; wake = null; unmark();
      enterZone('town', { at: 'waypoint' });
      if (bad && G.zones[bad.id] === bad) { delete G.zones[bad.id]; try { disposeZone(bad); } catch (e2) { console.error(e2); } }
    }
  } else enterZone(zone, zone === 'town' ? { at: isNew ? { x: 31, z: 26 } : 'waypoint' } : {});
  if (fade) { bar.hide(); setTimeout(() => fade.classList.remove('on'), 120); }
  G.player.res = hero.cls === 'warden' ? 0 : 100;
  writeSave();
  if (rec) clearCrash(hero, rec.t);
  if (walkIn) later(1.5, () => { if (G.hero === hero && G.mode === 'play' && G.zone?.id === 'town' && PAGE.held === walkIn) travel(walkIn.id, { at: (z) => wakeSpot(z, walkIn) }); });
  if (downed) later(2.2, () => emit('toast', t('wake.stopped', t('zone.' + downed.zone)), 'hint'));
  if (isNew) later(1.2, () => emit('toast', t('q.new') + ': ' + t('q.0'), 'quest'));
  // the first game on this device: how to play, once
  if (isNew && !G.settings.helpSeen) later(2.4, () => { G.settings.helpSeen = true; writeSave(); if (G.mode === 'play' && !G.panel) openPanel('help'); });
  // a hero taken up again: any blessing still owed
  if (!isNew) later(1.5, offerBoons);
}
// Acts VI-VIII's bosses' legendaries, once each: a page of a build from before Act VI writes every stored hero back made
// whole for it, and cleanItem makes a legendary it does not know a rare; the first kill (flags.legFrom_<boss>) never drops
// it again. One the hero has nowhere (bag, stash, worn) is rolled again into the stash's first free slot (else the bag),
// at most once (flags.legBack_<boss>: one sold or salvaged comes back no more than that)
function legBack(hero) {
  const F = hero.flags, all = [...(hero.inv || []), ...(hero.stash || []), ...Object.values(hero.equip || {})];
  for (const k of ['ketos', 'shade', 'kallisto', 'kelados', 'aithon', 'ragna', 'kyra', 'drakos', 'mastoras', 'stoicheio', 'arkouda', 'cheimonas']) {
    const leg = LEG_FROM[k];
    if (!leg || !F['legFrom_' + k] || F['legBack_' + k] || all.some((it) => it?.leg === leg)) continue;
    const list = hero.stash.includes(null) ? hero.stash : hero.inv, i = list.indexOf(null);
    if (i < 0) continue;
    const it = makeItem(Math.max(1, hero.level | 0), { rar: 3, leg, cls: hero.cls });
    if (it.leg !== leg) continue;
    list[i] = it; F['legBack_' + k] = true;
    later(2.2, () => emit('toast', t('q.legBack', itemName(it)), 'quest'));
  }
}
on('startHero', (h, isNew, force, home) => { startHero(h, isNew, 'town', !!force, !!home).catch((e) => fatal(e.stack || e)); });
let travelling = false;
function travel(zone, o = {}) {
  if (travelling) return;
  travelling = true;
  // (the zone she is bound for, until she is there: a save meanwhile knows she is leaving for it, game/wake.js)
  PAGE.bound = zone;
  diagLoad(zone, zoneLight(zone));
  // (walked into a zone she could wake in: marked as a wake is)
  if (WAKE.has(zone) && G.hero && NET.mode !== 'guest') markZone(G.hero, zone);
  // (her zone would not load at Continue and she walks in now: what that visit had done there is laid on it as it is built)
  const H = PAGE.held;
  if (H && zone === H.id) { const at0 = o.at; o = { ...o, at: (z) => { if (z.seed === H.seed) restoreVisit(z, H); return typeof at0 === 'function' ? at0(z) : at0; } }; }
  const f = document.getElementById('fade'); f.classList.add('on');
  Audio.sfx('waypoint');
  // the fade covers any first-visit loading (Act II's stone and lava, Act III's wood); if that takes a while, a bar
  const bar = fadeLoad(zone, f);
  Promise.all([zoneReady(zone, bar.part), new Promise((r) => setTimeout(r, 450))]).then(async () => {
    bar.hide();
    try { enterZone(zone, o); } catch (e) { fatal(e.stack || e); }
    clearOverlay();
    // (and the Hanging Lake, the same picture of snow and water over the whole screen: ZONES.tarn.heavy)
    if (R.mobile && (ZONES[zone]?.act === 5 || ZONES[zone]?.heavy)) await warm();
    setTimeout(() => { f.classList.remove('on'); travelling = false; }, 120);
    // (there: a visit held in Whitecliff gives way to the zone she went to, whichever it is)
    PAGE.bound = null; if (zone !== 'town') PAGE.held = null;
    writeSave();
  }, (e) => {
    // nothing has been left yet: stay here and say why (the next try fetches again)
    bar.hide(); f.classList.remove('on'); travelling = false; PAGE.bound = null;
    console.error(e);
    emit('toast', t('load.fail') + (e?.message ? ': ' + e.message : ''), 'big');
  });
}
// (Act V on a phone: nothing drawn and nothing moving while its shaders and textures go to the GPU under the fade, at most
// 25 s: gfx.js warmZone)
async function warm() {
  const m = G.mode; G.mode = 'warm'; diagStep('warm');
  try { await Promise.race([warmZone((i, n) => diagStep('warm ' + i + '/' + n)), new Promise((ok) => setTimeout(ok, 25000))]); } catch (e) { console.error(e); }
  R.warm = false; if (G.mode === 'warm') G.mode = m; diagStep('warmed');
}
// (the fade's bar while a zone's first-visit assets load, shown if that takes a while: part() moves it, hide() takes it off)
function fadeLoad(zone, f) {
  const n = zoneParts(zone), bar = fadeBar(f);
  let k = 0, shown = false;
  const draw = () => { bar.firstChild.textContent = t('load.zone'); bar.lastChild.firstChild.style.transform = `scaleX(${n ? Math.min(1, k / n) : 0})`; };
  const show = setTimeout(() => { shown = true; draw(); bar.classList.add('on'); }, 600);
  return { part: () => { k++; if (shown) draw(); }, hide: () => { clearTimeout(show); bar.classList.remove('on'); } };
}
function fadeBar(f) {
  let b = f.querySelector('.load');
  if (!b) { b = document.createElement('div'); b.className = 'load'; b.innerHTML = '<div></div><div class="bar"><i></i></div>'; f.appendChild(b); }
  return b;
}
on('travel', travel);
on('townPortal', () => {
  const pl = G.player; if (!pl || pl.dead || G.zone.id === 'town') return;
  if (NET.mode === 'guest') { emit('toast', t('coop.hostLeads')); return; }
  pl.act = { name: 'portal', t: 0, dur: 1.4, ev: [], clip: 1.4, move: 0, update(dt) { for (let i = 0; i < 3; i++) P({ x: pl.x + rand.range(-0.7, 0.7), y: rand.range(0, 2.2), z: pl.z + rand.range(-0.7, 0.7), vy: 1.5, life: 0.6, size: 0.15, size1: 0.02, color: 0x8ab8ff }); }, end() { G.portal = G.zone.id === 'gate' ? null : { zone: G.zone.id, x: pl.x, z: pl.z }; if (G.zone.id === 'gate') G.gate = null; travel('town', { at: 'waypoint' }); } };
  pl.avatar.play('channel', 1);
  Audio.sfx('summon');
});
on('respawn', (town) => {
  const pl = G.player;
  pl.dead = false; pl.hp = pl.hpMax; pl.res = G.hero.cls === 'warden' ? 0 : G.stats.resMax; pl.status = freshStatus();
  refreshHeroLook();
  // (co-op: a guest gets up in the host's zone, net/coop.js puts it there)
  if (town === 'net') return;
  if (town || G.zone.id === 'gate') { G.gate = null; travel('town', { at: 'waypoint' }); }
  // the zone's retry spot: Act IV's last waylamp she lit or touched (by the Anvil: on the Great Stair), Act V's checkpoint;
  // else the nearer of the zone's two waypoints, once the second is known (the Field's Elati camp) (world.js retryAt, a
  // wake's too)
  else travel(G.zone.id, { at: retryAt(G.zone, pl.x, pl.z) });
});
on('heroDeath', () => {
  const pl = G.player; if (pl.dead) return;
  pl.dead = true; pl.act = null;
  pl.avatar.play(Math.random() < 0.5 ? 'die' : 'dieFwd', 1);
  Audio.sfx('playerDie'); Audio.sting('death');
  G.hero.stats.deaths++;
  // (co-op: the world goes on; downed, an ally can bring her back: net/coop.js)
  if (NET.mode && NET.n > 1) { NET.h.downed(); return; }
  G.slow = 0.35; G.slowT = 1.2;
  setTimeout(() => openPanel('dead'), 1800);
});
on('quit', () => {
  if (NET.mode) leaveGame();
  writeSave();
  location.reload();
});
on('heroLook', () => refreshHeroLook());
on('diffChanged', () => { for (const k of Object.keys(G.zones)) if (k !== 'town') { disposeZone(G.zones[k]); delete G.zones[k]; } G.portal = null; PAGE.held = null; writeSave(); emit('toast', t('pick.diff') + ': ' + t('diff.' + DIFFS[G.hero.diff].id), 'quest'); });
on('settings', () => { Audio.setVolumes({ music: G.settings.music, sfx: G.settings.sfx }); setLang(G.settings.lang); if (G.hero) setupHeroHud(); writeSave(); });
// (a channelled Ray of Dawn ends with the scene's start: its beam, an effect, runs out in the scene while the act stands)
on('cine', (c) => { const pl = G.player; if (pl?.act?.name === 'beam') { pl.act = null; pl.avatar?.anim.stop?.(0.18); } G.cine = Object.assign({ t: 0, done: new Set() }, c); G.mode = 'cine'; showHud(false); document.getElementById('letterbox').classList.add('on'); });
on('actClosed', () => { Audio.music('town'); });
on('raiseAlly', (a) => {
  const m = spawnMonster('skeleton', a.x, a.z, { level: G.hero.level, rising: true });
  m.team = 'hero'; m.pet = true; m.life = 12; m.dmgMult = 1; m.avatar.setRim(0x70ff90, 1.2); m.avatar.setTint(0x60ff80, 0.4);
  G.actors.push(m);
});
// shadow gates
on('startGate', (tier) => {
  G.gate = { tier, progress: 0, guardian: null, start: performance.now(), done: false };
  G.portal = null;
  travel('gate', { fresh: true, tier, level: G.hero.level + Math.floor(tier / 2), at: 'start' });
});
on('gateKill', (a) => {
  const g = G.gate; if (!g || g.done) return;
  if (a === g.guardian) {
    g.done = true;
    const secs = Math.round((performance.now() - g.start) / 1000);
    emit('toast', t('gate.clear', Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')), 'big');
    if (g.tier > G.hero.gateBest) { G.hero.gateBest = g.tier; later(1.5, () => emit('toast', t('gate.up'), 'quest')); }
    G.portal = null;
    const z = G.zone;
    z.interact.push({ kind: 'exit', to: 'town', x: a.x, z: a.z + 2, r: 2.4, prompt: 'exit.town', use: () => { G.gate = null; travel('town', { at: 'waypoint' }); } });
    ring(a.x, a.z + 2, 2, 0x8ab8ff, 1);
    writeSave();
    return;
  }
  if (g.guardian) return;
  g.progress += (a.elite ? 0.05 : 0.014) * (a.def.big ? 2 : 1);
  if (g.progress >= 1) {
    const pl = G.player, kind = rand.pick(['barrowLord', 'weaver', 'troll']);
    let x = pl.x + 6, z = pl.z; const p = G.zone.map.nearestFloor(x, z); x = p.x; z = p.z;
    const b = spawnMonster(kind, x, z, { level: G.zone.level + 2, gateMul: Math.pow(1.14, g.tier) * (kind === 'troll' ? 4 : 0.55), elite: kind === 'troll' ? 'rare' : null, affixes: kind === 'troll' ? ['thunder'] : [] });
    b.name = t('gate.guardianName'); b.boss = true; b.aggro = true;
    if (kind === 'troll') { emit('bossIntro', b); }
    G.actors.push(b); g.guardian = b;
    glowBurst(x, 1, z, 0xc080ff, 60, 6, 0.5, 1); ring(x, z, 4, 0xc080ff, 0.8); shake(0.5);
    emit('toast', t('gate.guardian'), 'big');
  }
});

// keyboard shortcuts and dialog advance
on('key', (k) => {
  if (dialogOpen()) { if (k === 'enter' || k === ' ' || k === 'e') advanceDialog(); return; }
  // death, the act's end and a blessing close only through their own buttons
  if (G.panel === 'dead' || G.panel === 'act' || G.panel === 'boon') return;
  if (k === 'escape') { if (panelOpen()) closePanel(); else if (G.mode === 'play') openPanel('pause'); }
  else if (k === 'i' || k === 'b') panelOpen() && G.panel === 'inventory' ? closePanel() : openPanel('inventory');
  else if (k === 'k' || k === 's' && false) panelOpen() && G.panel === 'skills' ? closePanel() : openPanel('skills');
  else if (k === 'm' || k === 'tab') panelOpen() && G.panel === 'map' ? closePanel() : openPanel('map');
  else if (k === 'e' || k === 'f') G.focus?.use();
  else if (k === 'h') panelOpen() && G.panel === 'help' ? closePanel() : openPanel('help');
});
window.addEventListener('keydown', (e) => { if (G.mode !== 'play') return; const k = e.key.toLowerCase(); if ((k === 'enter' || k === ' ') && dialogOpen()) { advanceDialog(); e.preventDefault(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Audio.suspend(); writeSave(); } else Audio.resume(); });
window.addEventListener('pagehide', () => writeSave());
on('zoneEnter', (id) => { diagZone(id); reportEvent('zone'); });
// (a page that goes away of itself lets its own mark go; a lost context's reload keeps it, and so does a page that died
// with its GPU, which says nothing)
window.addEventListener('pagehide', (e) => { if (e.isTrusted && !R.lost && PAGE.mark) unmark(); });

// ---------- the loop ----------
let last = performance.now(), saveT = 0;
const SIM = +(new URLSearchParams(location.search).get('sim') || 0); // test mode: N fixed steps per frame
const NORENDER = new URLSearchParams(location.search).has('norender');  // test mode: game logic only, no drawing
// a page whose frames have stopped while its script still runs says so on the device (the next start sends it: report.js)
let beat = 0;
setInterval(() => {
  if (!beat || document.hidden || (G.mode !== 'play' && G.mode !== 'cine')) { beat = 0; return; }
  const ms = performance.now() - beat; if (ms < 3000) return;
  try { localStorage.setItem('skotos.stall', JSON.stringify({ t: Date.now(), zone: G.zone?.id || '', ms: Math.round(ms), lost: !!R.renderer?.getContext().isContextLost() })); } catch (e) { /* no storage */ }
}, 1000);
function loop(now) {
  let dt = (now - last) / 1000; last = now; beat = performance.now();
  crumb('adapt');
  if (!SIM) adaptResolution(Math.min(100, dt * 1000));
  if (dt > 0.05) dt = 0.05;
  try {
    if (SIM) { for (let i = 0; i < SIM; i++) tick(1 / 30, i < SIM - 1); }
    else tick(dt);
  } catch (e) { fatal(e.stack || e); }
  if (G.mode === 'play' || G.mode === 'cine') { diagFrame(dt); markTick(dt); }
  crumb('idle');
  requestAnimationFrame(loop);
}
function tick(dt, noDraw) {
  gfxFrame(dt);
  WIND.uTime.value += dt;
  if (G.mode === 'title') {
    WIND.uHero.value.set(0, 0, -999);
    titleCamera(dt);
    updateFX(dt, 32, 14);
    render(); drawOverlay(dt);
    return;
  }
  if (G.mode !== 'play' && G.mode !== 'cine') { render(); return; }
  pollInput();
  const pl = G.player;
  // (co-op, with company: the world never waits for one player's panel; their own hero just stands)
  const party = NET.mode && NET.n > 1, paused = !party && (panelOpen() || dialogOpen());
  if (party && (panelOpen() || dialogOpen())) for (const ev of takeEvents()) if (ev.t === 'key') emit('key', ev.k);
  // keys still work over a panel or a dialog (Escape closes it); taps and skills aimed at the world are dropped
  if (paused) for (const ev of takeEvents()) if (ev.t === 'key') emit('key', ev.k);
  crumb('in');
  let gdt = dt;
  if (G.hitstop > 0) { G.hitstop -= dt; gdt = dt * 0.08; }
  if (G.slowT > 0) { G.slowT -= dt; gdt *= G.slow; }
  if (G.mode === 'cine') { crumb('cine'); cineTick(dt); }
  if (!paused) {
    // the game's clock in seconds (the Names' windows and the Call's 20 s and 90 s read it: names7.js). It stood at 0
    // from v23 to v24, so after one Call every Name's condition held and no second Call came (the player's pl.n7)
    G.time += gdt;
    // (co-op: what her hero does is told to the others, the timers it sets going included: net/coop.js)
    const t0 = G.timers.length;
    crumb('player');
    if (G.mode === 'play') { MIRROR.hero = true; try { updatePlayer(party && (panelOpen() || dialogOpen()) ? 0 : gdt); } finally { MIRROR.hero = false; } }
    else { pl.avatar.update(gdt, { speed: 0 }); }
    for (let i = t0; i < G.timers.length; i++) G.timers[i].h = true;
    crumb('actors'); updateActors(gdt);
    crumb('packs'); updatePacks(); crumb('act'); updateAct(gdt);
    crumb('projs'); updateProjs(gdt); updateAreas(gdt); updatePickups(gdt);
    crumb('timers');
    for (let i = G.timers.length - 1; i >= 0; i--) {
      const tm = G.timers[i]; tm.t -= gdt; if (tm.t <= 0) {
        G.timers.splice(i, 1);
        const n0 = G.timers.length;
        MIRROR.hero = !!tm.h;
        try { tm.fn(); } catch (e) { fatal(e.stack || e); } finally { MIRROR.hero = false; }
        if (tm.h) for (let k = n0; k < G.timers.length; k++) G.timers[k].h = true;
      }
    }
    comboTick(dt);
    G.hero.stats.time += dt;
  }
  crumb('net'); netTick(dt);
  crumb('dialog'); dialogTick(dt);
  crumb('world');
  G.focus = G.mode === 'play' && !pl.dead ? nearestInteract() : null;
  updateShadows();
  updatePortalFx(dt);
  if (G.zone.lvl.walls) G.zone.lvl.walls.update(dt, pl.x, pl.z);
  G.zone.lvl.village?.update(dt, pl.x, pl.z);
  if (G.mode === 'play') updateCamera(dt, pl.x, pl.z);
  // (what stands south of the hero dissolves so she stays in sight; a scene about something else may move that point:
  // c.occ, or { z: -999 } for nothing)
  const occ = G.cine?.occ;
  WIND.uHero.value.set(occ ? occ.x ?? 0 : pl.x, 0, occ ? occ.z : pl.z);
  crumb('fx'); updateFX(gdt, pl.x, pl.z);
  crumb('audio');
  // music follows the fight
  let n = 0; for (const a of G.actors) if (a.aggro && !a.dead && a.team === 'foe' && !a.prop && Math.abs(a.x - pl.x) + Math.abs(a.z - pl.z) < 22) n++;
  Audio.intensity(clamp(n / 7, 0, 1));
  Audio.listener(pl.x, pl.z);
  // the Heartwood's heartbeat quickens toward the Heart Chamber
  const H = G.zone.id === 'heart' && G.zone.L.spots.heart;
  if (H) Audio.mood({ near: clamp(1 - (Math.hypot(H.x - pl.x, H.z - pl.z) - 16) / 90, 0, 1) });
  // the Field's frame-drum heartbeat while the dead have seen her
  if (G.zone.id === 'ashfield') Audio.mood({ seen: (pl.buffs.seen || 0) > 0 });
  if (noDraw || (NORENDER && !window.__shoot)) return;
  crumb('render'); render();
  crumb('overlay'); drawOverlay(dt);
  crumb('hud'); updateHud(dt);
  saveT += dt; if (saveT > 20) { saveT = 0; crumb('save'); writeSave(); }
  crumb('end');
}
function cineTick(dt) {
  const c = G.cine; c.t += dt;
  // a scene that waits on something (an Amber Tear's memory, told in a dialog) holds its close-up until it is over
  if (c.until && !c.until() && c.t > c.dur - 1.2) c.t = c.dur - 1.2;
  for (let i = 0; i < (c.steps || []).length; i++) if (!c.done.has(i) && c.t >= c.steps[i][0]) { c.done.add(i); c.steps[i][1](); }
  const k = clamp(c.t / 1.6, 0, 1), back = clamp((c.dur - c.t) / 1.2, 0, 1);
  const pl = G.player, w = Math.min(k, back);
  R.cam.zoomT = 1 + (c.zoom - 1) * w;
  // (the aim's height: 5.9 m, or c.lookY for a scene about something tall)
  R.cam.lookY = 0.9 + ((c.lookY ?? 5.9) - 0.9) * w;
  // a scene may lower the camera toward the horizon (c.pitch, eased; set or changed at any step)
  const P0 = (c.p0 ??= R.cam.pitch);
  if (c.pitch != null) R.cam.pitch += (P0 + (c.pitch - P0) * w - R.cam.pitch) * Math.min(1, dt * 2.2);
  updateCamera(dt, pl.x + (c.x - pl.x) * w, pl.z + (c.z - pl.z) * w);
  if (c.t >= c.dur) {
    G.mode = 'play'; G.cine = null; R.cam.lookY = 0.9; R.cam.zoomT = 1.05; R.cam.pitch = c.p0;
    // the world kept moving under the scene: a blow wound up meanwhile does not land the instant she can move again
    pl.iframes = Math.max(pl.iframes || 0, 1);
    showHud(true); document.getElementById('letterbox').classList.remove('on');
    c.end?.();
  }
}
export { THREE };
