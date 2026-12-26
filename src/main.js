/* Метлакси — главный цикл: экраны, ввод, шаг игры, качество, отладочный хук. */
'use strict';

const cv = $('cv'), T0 = performance.now(), KEY = 'metlaksi.v1';
function log(kind, name, info) { console.log('[game] ' + JSON.stringify({ t: +((performance.now() - T0) / 1000).toFixed(3), kind, name, info: info === undefined ? '' : String(info) })); }

/* ---------- Сохранение ---------- */
const EXTRA = { sound: 1, music: 1, sens: 1, flip: 0, side: 0, aid: 1, gfx: -1, hand: 3, told: 0 }; // hand — версия управления, told — какие уроки уже показаны (биты)
const readSave = () => { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* хранилище закрыто */ } if (!s || s.v !== 1) s = {}; else if (s.hand !== 3) { delete s.aid; delete s.sens; delete s.told; } return Object.assign(newSave(), EXTRA, s, { hand: 3 }); }; // управление сменилось: прежние настройки руки к нему не подходят, уроки показываем заново
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { /* играем без сохранения */ } };

const G = { screen: 'load', back: 'title', save: null, show: null, stand: null, attract: false, next: 1, res: null, resG: null, part: 0, fresh: -1, devScale: 1, paused: false, ready: false, bot: null, god: false, flyT: 0, cine: 0, black: 0, endAt: 0, tries: 0, party: 0 };
G.save = readSave();

/* ---------- Качество ---------- */
const TIERS = [
  { tier: 0, tex: 512, treeNear: 45, treeFar: 1500, lod: 0.62, reflect: 0.28, shadow: 1024, msaa: 1, dpr: 1, grass: null },
  { tier: 1, tex: 512, treeNear: 72, treeFar: 2300, lod: 0.80, reflect: 0.36, shadow: 1024, msaa: 4, dpr: 1.5, grass: [84, 36, 11] },
  { tier: 2, tex: 1024, treeNear: 105, treeFar: 3200, lod: 1, reflect: 0.5, shadow: 2048, msaa: 4, dpr: 2, grass: [150, 54, 14] },
];
const PHONE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent), GFX = { scale: 1, avg: 16, n: 0, tier: 2, soft: 0, probe: null, lock: false };
function pickTier() { const s = G.save.gfx; GFX.tier = s >= 0 ? s : PHONE ? 1 : 2; Object.assign(Q, TIERS[GFX.tier]); }
/* Кадр не успевает — сначала убавляем разрешение, потом дальность и отражения */
function adapt(ms) {
  if (G.save.gfx === 2 && !PHONE || GFX.lock) return; GFX.avg += (Math.min(ms, 80) - GFX.avg) * 0.04; if (++GFX.n < 70) return; const a = GFX.avg, was = GFX.probe; GFX.probe = null;
  if (was && Math.abs(a - 33) < 2.6 && a > was.ms * 0.92) { GFX.scale = was.scale; GFX.lock = true; fit(true); log('event', 'gfx', 'экран держит 30 кадров, разрешение возвращено'); return; } // энергосбережение: дело не в видеокарте
  if (a > 19.6 && GFX.scale > 0.56) { GFX.probe = { ms: a, scale: GFX.scale }; GFX.scale = Math.max(0.55, GFX.scale * 0.86); GFX.n = 0; GFX.avg = 18; fit(true); log('event', 'gfx', 'scale=' + GFX.scale.toFixed(2)); }
  else if (a > 27 && GFX.soft < 2) { GFX.soft++; Q.grass = null; Q.treeNear *= 0.6; Q.treeFar *= 0.7; Q.lod *= 0.8; if (GFX.soft === 2) { Q.msaa = 1; Q.reflect = 0.22; } POST.w = 0; GFX.n = 0; GFX.avg = 18; fit(true); log('event', 'gfx', 'soft=' + GFX.soft); }
  else if (a < 14 && GFX.scale < 1 && !GFX.soft) { GFX.scale = Math.min(1, GFX.scale * 1.08); GFX.n = 0; GFX.avg = 17; fit(true); }
}

/* ---------- Кадр в окне: портрет, на широком экране — «телефон» ---------- */
const FIT = { w: 0, h: 0, s: 0 };
function fit(force) {
  const vw = window.innerWidth, vh = window.innerHeight, desk = vw > 520 && vw > vh * 0.62; let w = desk ? clamp(vh * 0.94 * 0.485, 300, 470) : Math.min(vw, 470), h = desk ? Math.min(vh * 0.94, w * 2.12) : vh; w = Math.round(w); h = Math.round(h);
  const d = Math.min(window.devicePixelRatio || 1, Q.dpr) * GFX.scale; if (!force && FIT.w === w && FIT.h === h && FIT.s === d) return; FIT.w = w; FIT.h = h; FIT.s = d;
  const f = $('frame'); f.style.width = w + 'px'; f.style.height = h + 'px'; f.classList.toggle('desk', desk); document.documentElement.style.fontSize = w / 24.375 + 'px'; SC.aspect = w / h;
  if (!G.ready) return; const pw = Math.max(2, Math.round(w * d)), ph = Math.max(2, Math.round(h * d)); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } resizePost(pw, ph); G.dirty = true;
}
window.addEventListener('resize', () => fit()); window.addEventListener('orientationchange', () => setTimeout(fit, 200)); setInterval(() => fit(), 800);

/* ---------- Ввод ----------
   Рука задаёт место метлы поперёк тропы: 0 — середина, 1 — край коридора, дальше — поворот (см. swerve в ядре).
   Палец двигает метлу относительно себя: где коснулся — неважно, поднял — метла осталась на месте. Мышь ведёт без нажатия: метла летит под курсором. Клавиши двигают ходом.
   Турбо — одно нажатие: кнопка, двойной тап где угодно, щелчок мыши, пробел. Касание кнопки, поехавшее в сторону, рулит и заряда не тратит */
const IN = { p: new Map(), mx: 0, my: 0, keys: {}, turbo: false, tap: { t: -9999, x: 0, y: 0 }, dev: PHONE ? 'touch' : 'mouse', m: { on: false, x: 0, y: 0, ox: 0, oy: 0, t: -9, new: true, far: 0, down: 0 } };
const HAND = {
  finger: 0.145,       // палец прошёл столько ширин кадра — метла ушла от середины коридора к его краю
  up: 1.12,            // вверх-вниз палец чуть спокойнее: большой палец ходит дугой
  fast: 0.55, v0: 1.3, v1: 4.2, // быстрый мах двигает метлу дальше медленного: прибавка и между какими скоростями растёт, ширин кадра в секунду
  mouse: 0.200,        // то же для курсора: столько ширин кадра от середины до края — метла точно под курсором
  rise: 0.735,         // по высоте коридор ниже: доля от этого
  gap: 0.40,           // за краем коридора курсор ещё столько полуширин ничего не меняет: запас на неточность; дальше метла сворачивает
  rest: 0.688,         // где метла стоит на экране в покое, доля высоты
  ease: 170,           // курсор был в стороне в начале: за столько точек пути поправка тает
  park: 2.6,           // курсор забыт за краем — через столько секунд руль возвращается тропе
  key: 6.5,            // клавиша: полуширин коридора в секунду
};
const TAP = { move: 0.022, hold: 160, len: 230, gap: 300, near: 0.18 }; // тап: сдвиг меньше доли ширины; кнопка срабатывает и без отпускания через hold мс; двойной тап: длина касания, пауза, расстояние
const flyMark = () => { const on = !!flying(); if (IN.fly !== on) { IN.fly = on; $('frame').classList.toggle('fly', on); } }; // свой курсор — только в полёте
const flying = () => G.screen === 'ride' && G.show && !G.paused, EDGE = 1 + CFG.rim, bend = (v, gap) => { const a = Math.abs(v); return Math.sign(v) * (a < 1 ? a : a < 1 + gap ? 1 : Math.min(EDGE, a - gap)); }; // место курсора → место метлы: у края коридора — ступенька
const spend = (how) => { if (!flying()) return; IN.turbo = true; log('input', 'turbo', how); };
const device = (d) => { if (IN.dev === d) return; IN.dev = d; if (d === 'mouse') IN.m.new = true; document.body.classList.toggle('mouse', d === 'mouse'); };
document.body.classList.toggle('mouse', IN.dev === 'mouse');
function letGo() { IN.p.clear(); IN.mx = IN.my = 0; IN.turbo = false; IN.tap.t = -9999; IN.m.new = true; $('btnBoost').classList.remove('dn'); }
function press(e, btn, el) { SND.init(); device('touch'); IN.p.set(e.pointerId, { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, far: 0, btn, t: e.timeStamp }); try { el.setPointerCapture(e.pointerId); } catch (err) { /* указатель уже отпущен */ } if (btn) $('btnBoost').classList.add('dn'); }
const steers = (q) => { q.btn = false; $('btnBoost').classList.remove('dn'); }; // касание кнопки стало рулём
document.addEventListener('pointerdown', (e) => { if (!flying()) device(e.pointerType === 'mouse' ? 'mouse' : 'touch'); }, true);
$('frame').addEventListener('pointerdown', (e) => {
  SND.init(); if (e.target.closest('button,.revs')) return; if (e.pointerType !== 'mouse' || !flying()) { if (!e.button) press(e, false, cv); return; }
  if (e.button === 2) spend('правая кнопка'); else if (!e.button) { IN.m.down = e.timeStamp; IN.m.far = 0; }
});
$('btnBoost').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!flying() || e.button) return; if (e.pointerType === 'mouse') spend('кнопка'); else press(e, true, $('btnBoost')); });
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && flying() && !IN.p.size) { // курсор
    const M = IN.m, r = $('frame').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, d = Math.hypot(x - M.x, y - M.y); if (!M.new) { if (IN.dev !== 'mouse' && (M.far += d) < 8) { M.x = x; M.y = y; return; } M.far += d; const k = Math.max(0, 1 - Math.min(0.5, d / HAND.ease)); M.ox *= k; M.oy *= k; } device('mouse');
    M.x = x; M.y = y; M.t = SC.time; M.on = true; if (M.new) { const b = G.show.g.b; M.new = false; M.ox = x - mouseX(clamp(b.hx, -1, 1)); M.oy = y - mouseY(clamp(b.hy, -1, 1)); } return;
  }
  const q = IN.p.get(e.pointerId); if (!q) return; let px = e.clientX - q.x, py = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; q.far = Math.max(q.far, Math.hypot(q.x - q.sx, q.y - q.sy)); if (G.stand && (G.screen === 'shop' || G.screen === 'results')) { G.stand.user += px / FIT.w * 3; return; } if (!flying()) return;
  if (q.btn) { if (q.far < FIT.w * TAP.move) return; steers(q); px = q.x - q.sx; py = q.y - q.sy; } IN.mx += px; IN.my += py;
});
const lift = (e) => {
  const up = e.type === 'pointerup', T = IN.tap; if (e.pointerType === 'mouse' && IN.m.down && !e.button) { if (up && e.timeStamp - IN.m.down < TAP.len * 1.3 && IN.m.far < FIT.w * TAP.move * 1.5) spend('щелчок'); IN.m.down = 0; } // нажал и повёл — это руль, а не турбо
  const q = IN.p.get(e.pointerId); if (!q) return; IN.p.delete(e.pointerId);
  if (q.btn) { steers(q); if (up) spend('кнопка'); }
  else if (up && q.far < FIT.w * TAP.move && e.timeStamp - q.t < TAP.len) { if (q.t - T.t < TAP.gap && Math.hypot(q.x - T.x, q.y - T.y) < FIT.w * TAP.near) { T.t = -9999; spend('двойной тап'); } else { T.t = e.timeStamp; T.x = q.x; T.y = q.y; } }
};
window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift); $('btnBoost').addEventListener('lostpointercapture', lift); document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { IN.m.on = false; IN.m.new = true; } });
$('btnPause').addEventListener('click', () => { if (flying()) go('pause'); });
document.addEventListener('keydown', (e) => {
  if (e.repeat) return; SND.init(); IN.keys[e.code] = true; const k = e.code; if (flying()) { if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault(); if (k === 'Space' || k.startsWith('Shift')) spend('клавиша'); if (k === 'Escape' || k === 'KeyP') go('pause'); return; }
  if (G.screen === 'pause' && (k === 'Escape' || k === 'KeyP')) UI.act.resume(); else if (k === 'Enter' || k === 'Space') { const b = document.querySelector('.scr.on .btn'); if (b && !(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a)) { b.click(); e.preventDefault(); IN.keys = {}; } }
});
document.addEventListener('keyup', (e) => { IN.keys[e.code] = false; }); window.addEventListener('blur', () => { IN.keys = {}; IN.m.on = false; }); document.addEventListener('contextmenu', (e) => e.preventDefault());
/* Место метлы ↔ место курсора в кадре */
const mouseZ = () => FIT.w * HAND.mouse / G.save.sens, wide = (v, gap) => (Math.abs(v) <= 1 ? v : v + Math.sign(v) * gap), gapNow = () => HAND.gap * (G.show ? G.show.g.b.led : 1);
const mouseX = (hx) => FIT.w / 2 + wide(hx, gapNow()) * mouseZ(), mouseY = (hy) => FIT.h * HAND.rest - wide(hy, gapNow()) * mouseZ() * HAND.rise * (G.save.flip ? -1 : 1);
/* Рука → для ядра: сдвиг за кадр (dx, dy) или место (x, y) в долях полуширины коридора; turbo — нажали; touch — рука на руле; hold — тропа ведёт */
function steer(dt) {
  const K = IN.keys, kx = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0), ky = (K.ArrowUp || K.KeyW ? 1 : 0) - (K.ArrowDown || K.KeyS ? 1 : 0), s = G.save.flip ? -1 : 1, M = IN.m, b = G.show.g.b;
  for (const q of IN.p.values()) if (q.btn && performance.now() - q.t > TAP.hold) { steers(q); spend('кнопка'); } // палец лёг на кнопку и стоит — ждать отпускания незачем
  const out = { dx: 0, dy: 0, turbo: IN.turbo, touch: false, hold: G.save.aid > 0 }, mx = IN.mx, my = IN.my; IN.turbo = false; IN.mx = IN.my = 0;
  if (kx || ky) { device('key'); const v = HAND.key * G.save.sens * dt, to = (h, k) => (k && h * k < 0 ? -h * Math.min(1, dt * 16) : 0) + k * v; out.dx = to(b.hx, kx); out.dy = to(b.hy, ky * s); out.touch = true; return out; }
  if (IN.p.size || mx || my) { const Z = FIT.w * HAND.finger / G.save.sens, k = 1 + HAND.fast * step01(HAND.v0, HAND.v1, Math.hypot(mx, my) / FIT.w / Math.max(dt, 0.008)); out.dx = mx / Z * k; out.dy = -s * my / (Z * HAND.up) * k; out.touch = IN.p.size > 0; return out; }
  if (IN.dev === 'mouse' && M.on && !M.new) { const Z = mouseZ(), g = gapNow(), x = (M.x - M.ox - FIT.w / 2) / Z, y = s * (FIT.h * HAND.rest - M.y + M.oy) / (Z * HAND.rise), out_ = Math.max(Math.abs(x), Math.abs(y)) > 1 + g; if (out_ && SC.time - M.t > HAND.park && G.show.g.trail && out.hold) { M.new = true; return out; } out.x = bend(x, g); out.y = bend(y, g); out.touch = true; }
  return out;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (flying() && !G.bot) go('pause'); SND.sleep(true); } else SND.sleep(false); log('event', document.hidden ? 'pause' : 'resume'); });
const buzz = (v) => { try { if (navigator.vibrate && G.save.sound) navigator.vibrate(v); } catch (e) { /* не везде есть */ } };

/* ---------- Переходы между экранами ---------- */
const dropShow = () => { if (G.show) { G.show.free(); G.show = null; } G.attract = false; }, dropStand = () => { if (G.stand) { G.stand.free(); G.stand = null; } }, dayOf = (i) => (i ? DAYS[i - 1] : FREE);
const guestsOf = (D) => Promise.all([...new Set([...D.who.map((q) => q[0]), ...D.script.map((q) => q[0])])].map((k) => (k === 'stud' ? loadBody('rider_f') : loadGuest(k))));
let goN = 0;
async function go(name, arg) {
  const from = G.screen, n = ++goN; log('screen', name, arg === undefined ? '' : arg); if (from !== 'load') late();
  if (name === 'pause') { G.paused = true; letGo(); G.screen = 'pause'; show('pause'); SND.quiet(); return; }
  if (name === 'settings' || name === 'days') { UI.sure = false; if (from !== 'settings' && from !== 'days') G.back = from; G.screen = name; show(name); return; }
  const look = name === 'ride' || name === 'intro' ? dayOf(G.next).look : name === 'results' ? W.id : name === 'final' ? 'r4' : 'r1', people = name === 'ride' ? guestsOf(dayOf(G.next)) : null, slow = W.id !== look;
  if (slow || people) { let shown = false; const veil = () => { shown = true; G.black = 1; $('black').style.opacity = 1; $('black').className = 'load'; G.wait = true; }; const t = slow ? veil() : setTimeout(veil, 60); try { await Promise.all([slow ? setLook(look) : 0, people]); } catch (e) { clearTimeout(t); if (n === goN) { G.wait = false; $('black').className = ''; toast(tr('Не загрузилось. Проверьте сеть и попробуйте снова', 'Loading failed. Check the network and retry')); } return; } clearTimeout(t); if (n !== goN) return; if (shown) { G.wait = false; $('black').className = ''; } }
  const s = G.save; letGo(); G.paused = false;
  if (name === 'title') { dropStand(); if (!G.show || !G.attract) { dropShow(); G.attract = true; const g = newShift(0, { seed: 11, up: [2, 3, 1, 2, 3], look: 'r1', start: 'yard', script: [['gran', 'yard', 'astro']] }); for (let i = 0; i < 3600 && !(g.job && g.job.st === 'ride' && g.job.time > 1.2); i++) { advance(g, botInput(g, BOTS.pro, 1 / 60), 1 / 60); g.ev.length = 0; } G.show = new TaxiShow(g, { house: s.house, body: s.body, bare: true }); G.cine = 0; } SND.mode('menu'); }
  if (name === 'shop') { dropShow(); dropStand(); G.stand = new Stand(s.house, s.body, s.up); G.fresh = -1; SND.mode('menu'); }
  if (name === 'intro') { dropShow(); dropStand(); G.flyT = 0; SND.mode('menu'); guestsOf(dayOf(G.next)).catch(() => {}); if (G.next === 6) loadDragon().catch(() => {}); }
  if (name === 'ride') { dropShow(); dropStand(); const g = newShift(G.next, { seed: 1 + G.next + G.tries * 7, up: s.up }); G.show = new TaxiShow(g, { house: s.house, body: s.body }); G.show.onPop = () => SND.play('hat'); G.show.onRoar = (d) => { if (d < 700) SND.play('roar', clamp(1.15 - d / 620, 0.12, 1)); }; G.endAt = 0; UI.hold = 0; G.lesson = s.told | 0; G.lessonT = 0; G.talk = {}; SND.mode('ride'); }
  if (name === 'results') { const g = G.resG, best = g.rides.slice().sort((a, b) => b.stars - a.stars).find((q) => q.who !== 'mail'); dropShow(); dropStand(); G.stand = new Stand(s.house, s.body, s.up); if (best) G.stand.take(best.who, best.stars); G.party = G.res.stars === 3 || !g.day.id ? 0.4 : 1e9; SND.mode('menu'); }
  if (name === 'final') { dropShow(); dropStand(); G.stand = new Stand(s.house, s.body, s.up); G.stand.take('gran', 5); G.party = 0.4; SND.mode('win'); }
  POST.eyeSet = false; G.screen = name; show(name); G.black = Math.max(G.black, from === 'load' ? 1 : 0.85); if (name === 'ride' && G.next === 6) loadDragon().catch(() => {}); if (name === 'ride' && G.next && G.next < 6) { const sky = LOOK[DAYS[G.next].look].sky; setTimeout(() => skyImage(sky).catch(() => {}), 5000); }
}
const openDay = (i) => G.save.unlockAll || (i ? i <= G.save.day : G.save.day > 6);
Object.assign(UI.act, {
  play() { SND.play('tap'); G.next = Math.min(6, G.save.day); G.tries = 0; go('intro'); }, shop() { SND.play('tap'); go('shop'); }, settings(v) { SND.play('tap'); go('settings'); if (v) G.back = v; }, days() { SND.play('tap'); go('days'); },
  day(v) { const i = +v; if (!openDay(i)) { SND.play('no'); toast(i ? tr('Сначала закройте смену ', 'Finish shift ') + G.save.day : tr('Откроется после шестой смены', 'Opens after shift six')); return; } SND.play('tap'); G.next = i; G.tries = 0; go('intro'); },
  start() { if (G.screen !== 'intro') return; SND.play('tap'); go('ride'); }, resume() { SND.play('tap'); G.paused = false; G.screen = 'ride'; show('pause'); $('pause').classList.remove('on'); POST.eyeSet = false; SND.mode('ride'); }, restart() { SND.play('tap'); G.tries++; go('ride'); }, quit() { SND.play('tap'); go('title'); },
  done() { SND.play('tap'); G.paused = false; if (G.show) finishShift(G.show.g); },
  back() { SND.play('tap'); store(); const b = G.back; if (b === 'pause') { G.screen = 'pause'; show('pause'); } else go(b === 'load' ? 'title' : b); }, home() { SND.play('tap'); go('title'); },
  set(v) { const [k, x] = v.split('='); G.save[k] = +x; store(); SND.mute(!G.save.sound); SND.setMusic(!!G.save.music); if (k === 'gfx') { GFX.scale = 1; GFX.soft = 0; GFX.probe = null; GFX.lock = false; pickTier(); late(); W.shadow && (Q.shadow = W.shadowSize || Q.shadow); POST.w = 0; fit(true); } SND.play('tap'); (SCR[G.screen] || SCR.settings)(); },
  unlock() { G.save.unlockAll = true; store(); log('event', 'cheat', 'unlockAll=true'); toast(tr('Все уровни открыты', 'All levels unlocked')); show(G.screen); }, relock() { G.save.unlockAll = false; store(); log('event', 'cheat', 'unlockAll=false'); show(G.screen); },
  wipe() { if (!UI.sure) { UI.sure = true; SCR.settings(); return; } UI.sure = false; const s = G.save; G.save = Object.assign(newSave(), EXTRA, { sound: s.sound, music: s.music, gfx: s.gfx, sens: s.sens, flip: s.flip, side: s.side, aid: s.aid }); store(); toast(tr('Прогресс сброшен', 'Progress reset')); dropShow(); go('title'); },
  after() { SND.play('tap'); go('shop'); }, again() { SND.play('tap'); G.next = G.resG.day.id; G.tries++; go('ride'); }, final() { SND.play('tap'); go('final'); },
  house(v) { G.save.house = +v; G.part = 5; store(); G.stand.set(G.save.house, G.save.body, G.save.up); G.stand.spark = 1; SND.play('gate', +v); SCR.shop(); }, body(v) { G.save.body = v; G.part = 5; store(); SND.play('tap'); loadBody('rider_' + v).then(() => { if (G.stand && G.screen === 'shop') G.stand.set(G.save.house, v, G.save.up); }, () => {}); SCR.shop(); },
  buy(v) { const k = +v, s = G.save, same = G.part === k; G.part = k; if (buy(s, k)) { store(); G.fresh = k; G.stand.f.up = s.up.slice(); G.stand.forge(k); SND.play('buy'); buzz(18); log('event', 'upgrade', PARTS[k].id + '=' + s.up[k]); } else { G.fresh = -1; if (cost(s, k) && same) { SND.play('no'); toast(tr('Не хватает ', 'You need ') + (cost(s, k) - s.purse) + tr(' монет', ' more coins')); } else SND.play('tap'); } SCR.shop(); if (G.fresh < 0 && cost(s, k) && same) $('shop').querySelectorAll('.part')[k].classList.add('no'); },
  dev() { $('dev').classList.toggle('on'); drawDev(); }, devSpeed(v) { G.devScale = +v; drawDev(); }, devGod() { G.god = !G.god; drawDev(); }, devBot() { G.bot = G.bot ? null : 'pro'; drawDev(); }, devCoins() { G.save.purse += 500; store(); if (SCR[G.screen]) SCR[G.screen](); }, devTime() { const g = flying() && G.show.g; if (g) g.left += 60; }, devEnd() { const g = flying() && G.show.g; if (g) { g.left = Math.min(g.left, 2); } },
  devNear() { const g = flying() && G.show.g, T = g && g.trail; if (!T) return; const i = Math.max(0, T.n - 46), o = i * 3; g.b.x = T.p[o]; g.b.y = T.p[o + 1]; g.b.z = T.p[o + 2]; g.b.yaw = Math.atan2(T.p[o + 3] - T.p[o], -(T.p[o + 5] - T.p[o + 2])); g.b.ti = i; G.show.v.trail.length = 0; G.show.cam.yaw = g.b.yaw; },
});
function drawDev() { const b = (a, t, on) => `<button data-a="${a}">${on ? '● ' : ''}${t}</button>`; $('dev').innerHTML = [0.5, 1, 2, 4].map((s) => b('devSpeed:' + s, '×' + s, G.devScale === s)).join('') + b('devGod', 'бессмертие', G.god) + b('devBot', 'автобот', !!G.bot) + b('devCoins', '+500 монет') + b('devNear', 'к цели') + b('devTime', '+60 с') + b('devEnd', 'конец смены') + '<pre id="devStat"></pre>'; }

/* ---------- Уроки первой смены ---------- */
const LESSONS = [
  [(g) => g.t > 0.4, () => (IN.dev === 'touch' ? tr('Ведите пальцем: метла идёт за ним', 'Drag: the broom moves with your finger') : tr('Двигайте мышью: метла летит за курсором, кнопку держать не надо', 'Move the mouse: the broom follows, no need to hold a button')), 4400],
  [(g) => !g.job && g.t > 4.8, () => tr('Тропа везёт сама. Столб света — это клиент', 'The trail carries you. A column of light is a client'), 4600],
  [(g) => g.job && g.job.st === 'ride' && g.job.time > 1.4, () => tr('Собирайте монеты и облетайте тучки', 'Collect coins and dodge the storm clouds'), 4800],
  [(g) => g.job && g.job.time > 6 && g.b.ch >= 1, () => (IN.dev === 'touch' ? tr('Турбо: нажмите кнопку или дважды коснитесь экрана', 'Turbo: press the button or double-tap anywhere') : tr('Турбо: щёлкните мышью или нажмите пробел', 'Turbo: click or press Space')), 5200, () => $('btnBoost').classList.add('hint')],
  [(g) => g.rides.length > 0 && g.t > 40 && G.save.aid, () => (IN.dev === 'touch' ? tr('Хотите свернуть с тропы? Уведите палец ещё дальше и держите', 'Want to leave the trail? Push further and hold') : tr('Хотите свернуть с тропы? Уведите курсор к краю кадра', 'Want to leave the trail? Move the cursor to the edge')), 5000],
  [(g) => g.job && g.job.who === 'gran' && g.job.time > 2, () => tr('Летайте впритирку к стенам: за риск платят чаевые', 'Fly close to walls: daring earns tips'), 5000],
];
function lessons(g) { if (g.dashes) $('btnBoost').classList.remove('hint'); if (g.t < G.lessonT) return; for (let i = 0; i < LESSONS.length; i++) if (!(G.lesson >> i & 1)) { const [ok, txt, ms, also] = LESSONS[i]; if (ok(g)) { tip(txt(), ms); if (also) also(); G.lesson |= 1 << i; G.save.told = G.lesson; store(); G.lessonT = g.t + ms / 1000 + 0.8; return; } if (!i) return; } } // первый урок — про руку, остальные — когда пригодятся

/* ---------- События смены → надписи, звук, показ ---------- */
let coinRow = 0, coinAt = 0;
function onEvent(g, e) {
  const S = G.show, T = e.t, b = g.b, n = performance.now(); S.event(e); if (G.attract) return; const who = g.job && g.job.who;
  if (T === 'coin') { coinRow = n - coinAt < 900 ? Math.min(12, coinRow + 1) : 0; coinAt = n; SND.play('coin', coinRow, e.v); if (e.v > 1) buzz(8); }
  else if (T === 'stunt') {
    const name = e.kind === 'gate' ? nm(GATES.find((q) => q.id === e.gate)) : T_(STUNT[e.kind]), big = e.kind === 'gate' || e.kind === 'hat'; say(`${name}${e.n > 2 ? ' ×' + e.n : ''}<small>+${e.v}</small>`, big ? '' : 'sm', big ? 1300 : 850); SND.play(e.kind === 'gate' ? 'gate' : e.kind === 'near' || e.kind === 'dodge' ? 'near' : 'stunt', Math.min(9, e.n - 1), clamp(-b.w, -0.6, 0.6)); buzz(big ? 25 : 10);
    if (e.kind === 'hat') chat('prof', 'got', true); else if (who) chat(who, 'stunt', big);
  }
  else if (T === 'board') SND.play('bell', e.who === 'mail' ? 3 : 0); else if (T === 'seat') { SND.play('horn'); chat(e.who, 'board', true); buzz(20); G.talk = {}; G.save.met || log('event', 'first', e.who); }
  else if (T === 'drop') { SND.play('cash', e.stars); buzz([20, 40, 30]); say(`+${e.sum}`, 'big', 1500); if (e.bonus) plus('+' + e.bonus + tr(' с', ' s')); if (e.fast && e.who !== 'mail') tip(tr('Раньше срока: доплата ', 'Ahead of time: bonus ') + e.quick, 1700); reviewCard(e, g.rides.length); log('event', 'reward', `${e.who} ${e.from}→${e.to} ★${e.stars} +${e.sum}`); }
  else if (T === 'hit') { SND.play('hit', 1, clamp(b.w, -0.5, 0.5)); buzz(60); $('edge').className = 'on'; clearTimeout(G.edgeT); G.edgeT = setTimeout(() => { $('edge').className = ''; }, 160); if (who) { const c = $('card'); c.classList.remove('hurt'); void c.offsetWidth; c.classList.add('hurt'); chat(who, 'hit', true); } }
  else if (T === 'zap') { SND.play('zap'); buzz([25, 30, 25]); $('edge').className = 'on zap'; clearTimeout(G.edgeT); G.edgeT = setTimeout(() => { $('edge').className = 'zap'; }, 110); if (who && who !== 'mail') { const c = $('card'); c.classList.remove('hurt'); void c.offsetWidth; c.classList.add('hurt'); chat(who, 'zap', true); } }
  else if (T === 'whiz') SND.play('whiz', 0, clamp(e.side * 0.2, -0.8, 0.8)); else if (T === 'loose') { SND.play('loose'); buzz(14); }
  else if (T === 'turbo') { SND.play('turbo'); buzz(18); turboKick(); } else if (T === 'charge') { SND.play('charge', e.n); turboPop(e.n); } else if (T === 'empty') { SND.play('empty'); turboNo(); }
  else if (T === 'chain') { if (e.n > 4) SND.play('up', Math.min(4, e.n >> 2)); } else if (T === 'scrape') SND.play(e.ground ? 'leaves' : 'scrape'); else if (T === 'leaves') SND.play('leaves'); else if (T === 'branch') { SND.play('leaves'); SND.play('scrape'); buzz(15); } else if (T === 'skim') SND.play('skim');
  else if (T === 'mail') { SND.play('toss'); setTimeout(() => SND.play('thud'), 540); buzz(12); if (who === 'mail') { say(`${T_(LINES.mail.good[e.near > 0.75 ? 0 : 1 + (e.n % 2)])}<small>+${e.v}</small>`, 'sm', 1000); } else say(`${tr('Посылка по пути', 'Parcel on the way')}<small>+${e.v}</small>`, 'sm', 1000); }
  else if (T === 'missed') { SND.play('down'); say(T_(LINES.mail.miss[0]), 'sm bad', 1100); } else if (T === 'refill') { SND.play('refill'); chat('mer', 'refill', true); } else if (T === 'ach') chat('drag', 'ach', true); else if (T === 'sneeze') { SND.play('sneeze'); chat('drag', 'sneeze', true); buzz(40); }
  else if (T === 'smash') SND.play('smash', e.fire ? 0.5 : 1); else if (T === 'hat') { SND.play('hat'); chat('prof', 'hat', true); if (!UI.hatTold) { UI.hatTold = true; tip(tr('Шляпу сдуло! Догоните её', 'His hat blew off! Chase it'), 3200); } } else if (T === 'nohat') { SND.play('down'); chat('prof', 'lost', true); }
  else if (T === 'late') { SND.play('late'); say(tr('Смена кончилась', 'Shift over'), '', 1500); tip(tr('Довезите последнего клиента', 'Deliver your last client'), 3000); } else if (T === 'fled') { SND.play('down'); say(tr('Клиент сбежал', 'The client ran off'), 'bad', 1500); }
  else if (T === 'over') { SND.play('finish', g.rides.length ? 1 : 0); tip(''); $('talk').className = ''; if (g.rides.length) say(tr('Смена закрыта', 'Shift complete'), 'big', 1600); G.endAt = SC.time + 1.5; letGo(); }
}
function finishShift(g) { G.resG = g; G.res = settle(G.save, g); store(); log('event', 'reward', `смена ${g.day.id}: ${G.res.cash}, звёзд ${G.res.stars}`); go('results'); }
/* Болтовня в пути: скучает, торопит, радуется турбо */
function banter(g, dt) {
  const j = g.job, q = G.talk; if (!j || j.st !== 'ride' || j.who === 'mail') return; const b = g.b, left = g.trail ? (g.trail.n - 1 - b.ti) * GAP : 999; q.t = (q.t || 0) + dt;
  if (b.boost && !q.gas) { q.gas = 9; chat(j.who, 'boost'); } q.gas = Math.max(0, (q.gas || 0) - dt); if (j.time > j.par && !q.late) { q.late = 1; chat(j.who, 'late', true); } if (left < 190 && !q.end && j.time > 5) { q.end = 1; chat(j.who, 'end'); }
  if (j.who === 'mer' && Math.abs(b.w) > CFG.spill && !(q.turn > 0)) { q.turn = 8; chat('mer', 'turn'); } q.turn = Math.max(0, (q.turn || 0) - dt); if (performance.now() > (UI.chatAt || 0) + 4200 && left > 260) chat(j.who, 'idle');
}

/* ---------- Один тик игры ---------- */
function tick(dt) { // dt — настоящие секунды
  const S = G.show; if (!S) return; const g = S.g, inp = G.attract ? botInput(g, BOTS.pro, dt) : G.bot ? botInput(g, BOTS[G.bot], dt) : steer(dt); if (g.over) inp.turbo = false; if (G.god) g.b.safe = Math.max(g.b.safe, 0.05);
  const rem = advance(g, inp, dt); if (g.ev.length) { const L = g.ev.splice(0); for (const e of L) onEvent(g, e); } S.update(dt, SC.time, rem);
}
const clearAt = (e, gone) => wallAt(e[0], e[1], e[2]) > 1.3 && propsAt(e[0], e[1], e[2], gone) > 1.2 && e[1] > floorAt(e[0], e[2]) + 1.4;
/* Титул: такси везёт бабушку само, камера снимает его с разных сторон */
function cineCam(dt) {
  const S = G.show, g = S.g, v = S.v, p = v.p, LEN = 7; G.cine += dt; const P = (a, s, h) => V3.add(V3.add(V3.add(p, v.f, a), v.r, s), [0, 1, 0], h);
  for (let tr_ = 0; tr_ < 3; tr_++) {
    const k = Math.floor(G.cine / LEN) % 3, u = (G.cine % LEN) / LEN; let eye, look, tan = 0.62; if (k === 0) { eye = P(-6.6 + u * 1.2, 3.4 - u * 1.4, 1.6 - u * 0.3); look = P(0.4, 0, -0.75); } else if (k === 1) { eye = P(7.2 - u * 1.4, -3.4 + u * 1.2, 0.7 + u * 0.3); look = P(-1.6, 0, -0.75); } else { eye = P(-1.4 - u * 1.6, 6.4 - u * 0.6, 0.5 + u * 0.5); look = P(-0.5, 0, -0.75); }
    if (clearAt(eye, g.gone) && clearAt(V3.mix(eye, p, 0.5), g.gone)) return { eye, f: V3.norm(V3.sub(look, eye)), u: [0, 1, 0], tan, black: Math.min(1, u * 9, (1 - u) * 9) }; G.cine = (Math.floor(G.cine / LEN) + 1) * LEN;
  }
  const c = S.chase(dt); return { eye: c.eye, f: c.f, u: c.u, tan: c.tan, black: 1 };
}
const PART_CAM = [ // ракурсы мастерской: древко, прутья, кольца, стремена, седло, водитель
  { yaw: -0.85, h: 0.10, dist: 3.0, a: 0.50, b: -0.05, tan: 0.62, dy: 0.20, dx: 0 }, { yaw: -2.20, h: 0.16, dist: 3.0, a: -0.95, b: -0.15, tan: 0.62, dy: 0.20, dx: 0 }, { yaw: -1.85, h: 0.18, dist: 2.6, a: -0.62, b: -0.12, tan: 0.62, dy: 0.20, dx: 0 },
  { yaw: -1.35, h: -0.02, dist: 2.8, a: -0.35, b: -0.32, tan: 0.62, dy: 0.20, dx: 0 }, { yaw: -2.35, h: 0.34, dist: 2.7, a: -0.80, b: 0.05, tan: 0.62, dy: 0.20, dx: 0 }, { yaw: 0.62, h: 0.05, dist: 3.4, a: 0.05, b: 0.18, tan: 0.62, dy: 0.17, dx: 0 },
];
const END_CAM = { yaw: 0.9, h: 0.06, dist: 5.0, a: -0.35, b: 0.15, tan: 0.62, dy: 0.17, dx: 0 }, FINAL_CAM = { yaw: 0.75, h: 0.04, dist: 5.2, a: -0.35, b: 0.15, tan: 0.62, dy: 0.12, dx: 0 };
function salute(dt) { G.party -= dt; if (G.party > 0) return; G.party = 0.7 + P_.rng() * 0.6; const p = G.stand.p, F = dirOf(STAND_AT.yaw, 0), at = [p[0] - F[0] * (60 + P_.rng() * 50) + jit(34), p[1] + 10 + P_.rng() * 26, p[2] - F[2] * (60 + P_.rng() * 50) + jit(34)]; TaxiShow.prototype.burst(at, 0); if (P_.rng() < 0.5) TaxiShow.prototype.burst(V3.add(at, jit3(14)), 0.25); SND.play('firework'); }

function render(dt) {
  SC.time += dt; let v = null; const scr = G.screen === 'settings' || G.screen === 'days' ? G.back : G.screen;
  if (scr === 'intro') { G.flyT += dt; v = flyover(G.next, G.flyT, dt); G.black = Math.max(G.black, 1 - v.fade); }
  else if (G.stand && (scr === 'shop' || scr === 'results' || scr === 'final')) { const C = scr === 'shop' ? PART_CAM[G.part] : scr === 'final' ? FINAL_CAM : END_CAM; if (!IN.p.size) G.stand.user *= Math.exp(-dt * 1.2); if (scr !== 'shop') salute(dt); const face = G.stand.guest && G.stand.guest.puppet ? 1.45 : 0; v = G.stand.view(dt, SC.time, scr === 'shop' ? C : { ...C, yaw: C.yaw + face + Math.sin(SC.time * 0.3) * 0.3 }); }
  else if (G.show) { tick(dt); if (!G.show) return; if (G.attract) { const c = cineCam(dt); G.show.cam.eye = c.eye; v = G.show.view(dt, c); v.me = G.show.me; G.black = Math.max(G.black, 1 - c.black); } else v = G.show.view(dt); }
  if (!v) return; renderFrame(v); const g = G.show && !G.attract && G.show.g;
  if (g && (scr === 'ride' || scr === 'pause')) { const b = g.b, sq = Math.hypot(b.x - 388, b.z - 921), j = g.job; SND.tick(b.v / 48, b.boost ? 1 : 0, b.nearT > 0 ? 1 : 0, clamp(1 - sq / 260, 0, 1), clamp(0.25 + g.combo * 0.07 + (b.boost ? 0.25 : 0) + (g.day.id && g.left < 20 ? 0.4 : 0), 0, 1), j && j.st === 'ride' ? 1 : 0); } else SND.tick(0.22, 0, 0, 0, 0, 1);
  if (scr === 'ride' && g && G.screen === 'ride') { hud(g, dt); lessons(g); banter(g, dt); if (G.endAt && SC.time > G.endAt) { G.endAt = 0; finishShift(g); } }
}

/* ---------- Цикл: rAF и сторож; скрытая вкладка не копит время ---------- */
let lastT = 0, lastDraw = 0;
function frameLoop(now) {
  const real = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now; if (!G.ready) return; flyMark(); const ms = now - lastDraw; lastDraw = now; if (G.black > 0 && !G.wait) { G.black = Math.max(0, G.black - real * 2.6); $('black').style.opacity = clamp(G.black, 0, 1); }
  if (G.manual || (G.paused && !G.dirty)) return; G.dirty = false; if (!document.hidden && ms > 3) adapt(ms); STAT.ms = ms; const t0 = performance.now(); try { render(G.paused ? 0 : real * G.devScale); } catch (e) { fail(e); throw e; } STAT.js = performance.now() - t0; const D = $('devStat'); if (D && $('dev').classList.contains('on')) D.textContent = `${GFX.avg.toFixed(1)} мс · js ${STAT.js.toFixed(1)}\nвызовов ${STAT.calls} · ${(STAT.tris / 1000) | 0}k\nмасштаб ${GFX.scale.toFixed(2)} · ступень ${Q.tier}`;
}
const raf = (now) => { requestAnimationFrame(raf); frameLoop(now); };
setInterval(() => { const n = performance.now(); if (n - lastT > 140 && !document.hidden) frameLoop(n); }, 40);

function fail(e) { if (G.dead) return; G.dead = true; G.ready = false; console.error(e); show('load'); $('loadTxt').textContent = tr('Не получилось запустить: ', 'Could not start: ') + (e && e.message ? e.message : e) + tr('. Коснитесь, чтобы попробовать снова', '. Tap to retry'); setTimeout(() => document.addEventListener('pointerdown', () => location.reload(), true), 500); }

/* ---------- Отладочный хук ---------- */
window.METLAKSI = {
  G, SC, W, Q, GFX, STAT, IN, UI,
  state() { const g = G.show && G.show.g, j = g && g.job; return { screen: G.screen, ready: G.ready, attract: G.attract, day: g ? g.day.id : null, t: g ? +g.t.toFixed(2) : 0, left: g ? +g.left.toFixed(1) : 0, cash: g ? Math.round(g.cash) : 0, rides: g ? g.rides.length : 0, job: j ? { who: j.who, from: j.from, to: j.to, st: j.st, mood: Math.round(j.mood), time: +j.time.toFixed(1), par: +j.par.toFixed(1), sent: j.sent, of: j.drops ? j.drops.length : 0 } : null, clients: g ? g.clients.map((c) => c.who + '@' + c.stop) : [], pos: g ? [g.b.x, g.b.y, g.b.z].map((q) => +q.toFixed(1)) : null, v: g ? +g.b.v.toFixed(1) : 0, turbo: g ? +g.b.ch.toFixed(2) : 0, dash: g ? +g.b.dash.toFixed(2) : 0, hits: g ? g.hits : 0, stunts: g ? g.stunts : 0, combo: g ? g.combo : 0, over: g ? g.over : false, save: JSON.parse(JSON.stringify(G.save)), ms: +GFX.avg.toFixed(1), js: +(STAT.js || 0).toFixed(1), scale: GFX.scale, calls: STAT.calls, tris: STAT.tris | 0, look: W.id }; },
  async play(n) { G.next = clamp(n === undefined ? 1 : n, 0, 6); await go('ride'); return this.state(); },
  async goto(s) { if (s === 'results' && !G.resG) { await this.play(1); this.bot('pro'); this.drive(330); } else await go(s); return G.screen; },
  bot(kind) { G.bot = kind === false ? null : kind || 'pro'; return G.bot; },
  drive(sec, dt) { const h = dt || 1 / 30, was = G.manual; G.manual = true; for (let t = 0; t < sec && !G.dead; t += h) { if (t + h * 2 >= sec) { POST.eyeSet = false; render(h); } else { SC.time += h; if (G.show && G.screen !== 'intro') { tick(h); if (G.show) G.show.chase(h); } if (G.endAt && G.show && SC.time > G.endAt) { G.endAt = 0; finishShift(G.show.g); } } if (G.screen === 'results') break; } G.manual = was; return this.state(); },
  put(x, y, z, yaw) { const b = G.show.g.b; b.x = x; b.y = y; b.z = z; if (yaw !== undefined) b.yaw = G.show.cam.yaw = yaw; b.p = 0; G.show.v.trail.length = 0; aim(G.show.g, G.show.g.job ? undefined : G.show.g.goal); return this.state().pos; },
  hold(on) { G.manual = on !== false; }, step(dt) { render(dt === undefined ? 1 / 60 : dt); return this.state(); },
  god(on) { G.god = on !== false; }, speed(x) { G.devScale = x || 1; }, unlockAll(on) { G.save.unlockAll = on !== false; store(); show(G.screen); return G.save.unlockAll; }, reset() { try { localStorage.removeItem(KEY); } catch (e) { /* нет хранилища */ } location.reload(); },
};

/* Всё, без чего титул обошёлся: второй водитель, остальные пассажиры, плотные текстуры. Повторный вызов докачивает то, что сорвалось */
const late = async () => { UI.pics = UI.pics || [...Object.keys(GUESTS), 'mail'].map((k) => { const i = new Image(); i.src = `assets/ui/p_${k}.webp`; i.decode().catch(() => {}); return i; }); // портреты наготове: в маркере не мелькнёт пустой кружок
  for (const k of ['rider_f', 'rider_m']) await loadBody(k).catch(() => {}); for (const k of Object.keys(GUEST)) await loadGuest(k).catch(() => {}); await sharpen(); };

/* ---------- Старт ---------- */
(async () => {
  pickTier(); fit(); $('loadTxt').textContent = tr('Прогреваем метлу…', 'Warming up the broom…'); let k0 = 0, k1 = 0; const bar = () => { $('loadBar').style.transform = `scaleX(${0.9 * k0 + 0.1 * k1})`; };
  if (location.hash === '#unlock') { G.save.unlockAll = true; store(); } if (location.hash === '#dev') { $('dev').classList.add('on'); drawDev(); }
  initGL(cv); worldPrograms(); postPrograms(); riderPrograms(); fxPrograms(); (GOT.on = () => { k0 = Math.min(1, GOT.now / GOT.all); bar(); })();
  cv.addEventListener('webglcontextlost', (e) => { // видеокарта отобрала кадр: прогресс сохранён, один раз в минуту перезагружаемся сами
    e.preventDefault(); let ago = 1e9; try { ago = Date.now() - (+sessionStorage.getItem('metlaksi.lost') || 0); sessionStorage.setItem('metlaksi.lost', Date.now()); } catch (x) { ago = 0; }
    if (ago > 60000) { G.ready = false; location.reload(); } else fail(new Error(tr('видеокарта сбросила кадр', 'graphics context lost')));
  });
  await Promise.all([loadWorld(), loadRiders(G.save.body), loadFx(), skyImage('r1')]); GOT.on = null; k0 = 1; await compileAll((k) => { k1 = k; bar(); }); bakeNormals(); G.ready = true; fit(true); SND.mute(!G.save.sound); SND.setMusic(!!G.save.music); await setLook('r1');
  setTimeout(late, 700); const h = location.hash.slice(1), m = h.match(/^d([0-6])$/); await (m ? METLAKSI.play(+m[1]) : go(['shop', 'days', 'settings', 'intro', 'final'].includes(h) ? h : 'title')); lastT = performance.now(); requestAnimationFrame(raf); log('event', 'boot', `${((performance.now() - T0) / 1000).toFixed(1)} с, ${CAPS.name}`);
})().catch(fail);
