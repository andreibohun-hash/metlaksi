/* Сцена: кадр целиком, показ смены (события ядра → эффекты), камеры погони, витрины и пролётов. */

const SC = { time: 0, flash: 0, shake: 0, kick: 0, tan: 0.76, vp: M4.make(), vpm: M4.make(), p: M4.make(), v: M4.make(), mir: M4.ident(M4.make()), aspect: 390 / 844 }; SC.mir[5] = -1;
function aimFrame(vp, e, time) { const f = frame.data; f.set(vp, FO.vp); M4.inv(f.subarray(16, 32), vp); f[32] = e[0]; f[33] = e[1]; f[34] = e[2]; f[35] = time; setPlanes(vp); }
/* Кадр. v: { eye, f, u, tan, time, dt, fly: [Flyer], me: Flyer|null, show, blur, ca, vig, van, rain, ev } */
function renderFrame(v) {
  const f = frame.data, L = W.look, F = v.f, Rt = V3.norm(V3.cross(F, v.u)), U = V3.cross(Rt, F), eye = v.eye, asp = SC.aspect, t = v.tan; M4.persp(SC.p, t, asp, 0.3, 16000); M4.view(SC.v, eye, Rt, U, F); M4.mul(SC.vp, SC.p, SC.v);
  STAT.calls = STAT.tris = 0; pickShadows(eye); f[FO.sunc + 3] = SC.flash; const fly = v.fly || [];
  for (let i = 0; i < 8; i++) { const q = fly[i]; if (q && !q.hidden) f.set([q.c[0], q.c[1], q.c[2], q.blob || 0.55], FO.blob + i * 4); else f.set([0, 0, 0, 0], FO.blob + i * 4); }
  { const q = v.show && v.show.v, k = q ? clamp(L.night * 2 - 1, 0, 1) * (Q.lamp === undefined ? 1 : Q.lamp) : 0; if (k > 0) { f.set([q.p[0] + q.f[0] * 1.2, q.p[1] + q.f[1] * 1.2 + 0.2, q.p[2] + q.f[2] * 1.2, k], FO.lamp); const d = V3.norm([q.f[0], q.f[1] - 0.16, q.f[2]]); f.set([d[0], d[1], d[2], 0], FO.lampd); } else f[FO.lamp + 3] = 0; }
  if (v.me && Q.tier > 0) { f.set(SC.vp, 0); bindWorld(); bindTex(UNITS.tSelf, gl.TEXTURE_2D, null); selfShadow(v.me); } else f.set([0, 0, 0, 0], FO.selfi); if (RID.sh) bindTex(UNITS.tSelf, gl.TEXTURE_2D, RID.sh.depth);
  // отражение в воде — тот же мир, перевёрнутый
  let refl = null; aimFrame(SC.vp, eye, v.time);
  if (eye[1] > 0 && Q.reflect > 0 && waterSeen(eye)) {
    M4.mul(SC.vpm, SC.vp, SC.mir); const e = [eye[0], -eye[1], eye[2]]; aimFrame(SC.vpm, e, v.time); f.set([1, 0.02, 1, L.swell], FO.clip); f.set([POST.refl.w, POST.refl.h, t * asp, t], FO.view); bindWorld(); pushFrame(); into(POST.refl); state(true, true, '', 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    drawFlyers(fly, e, true); if (v.show) v.show.props(e, true); drawLand(e, true); drawKits(e, true); drawTrees(e, true); drawSky(true); refl = POST.refl.tex;
  }
  aimFrame(SC.vp, eye, v.time); f.set([0, -1e4, 0, L.swell], FO.clip); f.set([POST.w, POST.h, t * asp, t], FO.view); bindWorld(); pushFrame(); into(POST.main); state(true, true, '', 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
  drawFlyers(fly, eye); if (v.show) { v.show.props(eye, false); drawDragon(v.show.dragon, eye); } else if (v.dragon) drawDragon(v.dragon, eye); drawKits(eye); drawLand(eye); drawTrees(eye); drawGrass(eye, F, t, asp, v.show ? 1 : 1.6); drawWater(eye, refl); drawSky();
  if (POST.main.out) resolve(POST.main); if (L.clouds) drawClouds(L.clouds);
  overlay(); bindTex(UNITS.tD, gl.TEXTURE_2D, POST.color.depth); if (v.show) v.show.glow(eye); flushRibbons(); drawPuffs(eye); if (v.show) v.show.glass(eye); drawAir(W.id, v.vel || [0, 0, 0], v.streak || 1);
  const s = W.sun, m = SC.vp, q = [0, 1, 2, 3].map((k) => m[k] * (eye[0] + s[0] * 1e4) + m[k + 4] * (eye[1] + s[1] * 1e4) + m[k + 8] * (eye[2] + s[2] * 1e4) + m[k + 12]), vis = q[3] > 0 ? clamp(V3.dot(s, F) * 2.2 - 0.4, 0, 1) : 0;
  finish({ sun: [q[0] / q[3] * 0.5 + 0.5, q[1] / q[3] * 0.5 + 0.5, vis], time: v.time, dt: v.dt, blur: v.blur || 0, ca: v.ca || 0, vig: v.vig, van: v.van, rain: v.rain || 0, ev: v.ev || 1, flash: [0.8, 0.9, 1, SC.flash * 0.06] }, cv.width, cv.height);
}
/* Точка мира → доля кадра: [x, y, перед камерой?] */
function onScreen(p) { const m = SC.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [x / Math.abs(w || 1) * 0.5 + 0.5, 0.5 - y / Math.abs(w || 1) * 0.5, w > 0]; }

/* ---------- Подвижные постройки: крылья, кольца, избушка, поезд, помосты ---------- */
const MV = { ready: false, train: 0 };
function mat(p, x, y, z, s) { return M4.frame(M4.make(), p, x, y, z, s); }
function movers(t, eye) {
  const K = W.kits; if (!MV.ready) { MV.ready = true; K.stop.mats = STOPS.map((s) => { const p = CITY.stops[s.id].p, a = s.turn || 0; return mat(p, [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]); }); K.sails.mats = [M4.make()]; K.ring1.mats = [M4.make()]; K.ring2.mats = [M4.make()]; K.hut.mats = [M4.make()]; K.train.mats = null; }
  { const a = t * SAIL.w, c = Math.cos(SAIL.yaw), s = Math.sin(SAIL.yaw), X = [c, 0, -s], Z = [s, 0, c], x = V3.add(V3.add([0, 0, 0], X, Math.cos(a)), [0, 1, 0], Math.sin(a)), y = V3.add(V3.add([0, 0, 0], X, -Math.sin(a)), [0, 1, 0], Math.cos(a)); M4.frame(K.sails.mats[0], SAIL.p, x, y, Z); }
  for (let k = 0; k < 2; k++) { const y = ringBasis(t, k), x = V3.norm(V3.cross(Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], y)); M4.frame(K[k ? 'ring2' : 'ring1'].mats[0], ORB.p, x, y, V3.cross(x, y)); }
  { const g = floorAt(HUT.x, HUT.z), want = Math.atan2(eye[0] - HUT.x, eye[2] - HUT.z), d = Math.hypot(eye[0] - HUT.x, eye[2] - HUT.z); MV.hut = MV.hut === undefined ? want : MV.hut + clamp(wrap((d < 500 ? want : MV.hut) - MV.hut), -1, 1) * 0.012; const a = MV.hut, st = Math.sin(t * 2.1), y = V3.norm([Math.cos(a) * st * 0.035, 1, -Math.sin(a) * st * 0.035]), z = V3.norm(V3.cross([Math.cos(a), 0, -Math.sin(a)], y)); M4.frame(K.hut.mats[0], [HUT.x, g + HUT.h + Math.abs(st) * 0.35, HUT.z], V3.cross(y, z), y, z); }
  const u = (t % 74) / 74, x = lerp(1420, 640, u); K.train.mats = x < 1265 && x > 700 ? [mat([x, lerp(95, 104, clamp((x - 800) / 378, 0, 1)), -300], [1, 0, 0], [0, 1, 0], [0, 0, 1])] : null; MV.train = K.train.mats ? x : 0;
}

/* ---------- Показ смены ---------- */
const GOLD_ = [2.2, 1.15, 0.35], SILVER = [0.75, 1.35, 2.2];
class TaxiShow {
  constructor(g, opt) {
    this.g = g; this.opt = opt || {}; const o = this.opt; this.me = new Flyer(o.house || 0, o.body || 'f', g.up.slice(), true, true); this.v = { bank: 0, pit: 0, trail: [], wake: 0, p: [0, 0, 0], f: [0, 0, -1], s: null }; this.cam = { yaw: g.b.yaw, p: g.b.p, eye: null, bk: 0, bank: 0, back: 6 };
    this.guest = null; this.left = []; this.gone = new Map(); this.zaps = []; this.dragon = null; this.fed = new Map(); this.mist = 0; this.wait = new Map(); this.parcels = []; this.t = 0; this.bolt = 4; this.fly = [this.me]; this.seen = 0; this.smoke = 0;
    if (g.job) { this.guest = makeGuest(g.job.who, g.seq); this.guest.k = 1; }
  }
  free() { for (const f of this.fly) if (f.cape) f.cape.free(); this.me.cape.free(); for (const q of P_.a) q.life = 0; }
  /* Фигуры, шлейф, постоянные эффекты. dt — настоящие секунды, rem — недосчитанный физикой хвост */
  update(dt, t, rem) {
    const g = this.g, b = g.b, v = this.v, slow = g.slow, ds = dt * slow; this.t = t; stepPuffs(ds); SC.flash *= Math.exp(-dt * 7); SC.shake *= Math.exp(-dt * 5.5); SC.kick *= Math.exp(-dt * 3.2);
    const p = V3.add([b.x, b.y, b.z], b.dir, b.v * rem); p[1] += Math.sin(t * 1.9) * 0.06; const jit_ = b.safe > 0 ? Math.sin(t * 38) * b.safe * 0.35 : 0;
    v.pit += (b.p - v.pit) * Math.min(1, dt * 9); v.bank += (clamp(b.w * 0.60, -1.05, 1.05) - v.bank) * Math.min(1, dt * 8); const yaw = b.yaw + jit_ * 0.3, F = dirOf(yaw, v.pit), R = [Math.cos(yaw), 0, Math.sin(yaw)], U = V3.cross(R, F), a = v.bank + jit_, up = V3.norm(V3.add(V3.add([0, 0, 0], U, Math.cos(a)), R, Math.sin(a))); v.f = F; v.r = R; v.u = U; v.p = p;
    const bk = clamp((b.v / (CFG.cruise * 1.05) - 1) / 0.45, 0, 1.2); this.me.boostK = b.boost ? 1 : 0;
    this.me.place(p, F, up, { dt: Math.max(ds, 0.0001), t, speed: b.v, side: clamp(-b.w * 0.6, -1, 1), lift: clamp(b.p * 1.2, -1, 1), boost: b.boost ? 1 : bk * 0.25, look: clamp(-b.w * 0.42, -0.7, 0.7), lean: 0.05 + (b.boost ? 0.22 : 0), tilt: v.bank * 0.35, near: true }); this.me.flash[3] *= Math.exp(-dt * 5);
    this.guests(dt, ds, t);
    // шлейф от хвоста метлы
    const tail = V3.add(V3.add(p, F, -2.35), up, -0.18), L = v.trail, h = L[0]; v.tail = tail; if (!h || Math.hypot(h[0] - tail[0], h[1] - tail[1], h[2] - tail[2]) > 0.9) { L.unshift([tail[0], tail[1], tail[2], b.boost ? 1 : bk * 0.3]); if (L.length > 30) L.length = 30; }
    if (b.boost && P_.rng() < ds * 90) puff(2, V3.add(tail, jit3(0.12)), V3.add(V3.add([0, 0, 0], F, b.v * 0.55), jit3(4)), { life: 0.35 + P_.rng() * 0.3, size: 0.022, rgb: [6, 3.2, 0.9], len: 0.03, drag: 1.5 });
    if (p[1] < 5.5 && landAt(p[0], p[2]) < -0.4) { v.wake += ds * b.v; while (v.wake > 1.1) { v.wake -= 1.1; const k = 1 - p[1] / 5.5, q = [p[0] - F[0] * 1.5, 0.1, p[2] - F[2] * 1.5]; for (const sd of [1, -1]) puff(7, V3.add(q, R, sd * 0.3), V3.add(V3.add([0, 2.2 + 3.4 * k * P_.rng(), 0], R, sd * (1.5 + 2 * P_.rng())), F, b.v * 0.25), { life: 0.55, size: 0.05 + 0.07 * k, rgb: [1, 1, 1], a: 0.85 * k, up: -9, len: 0.035 }); if (P_.rng() < 0.6) puff(0, q, [0, 0.8, 0], { life: 0.9, size: 0.4, grow: 1.6, rgb: [0.9, 0.95, 1], a: 0.22 * k }); } }
    if (W.id === 'r6' && RID.m.dragon) { if (!this.wyrm) this.wyrm = new Wyrm(1.36); this.dragon = this.wyrm.fly(ds, (at) => { if (this.onRoar) this.onRoar(V3.len(V3.sub(at, p))); }); }
    movers(t, p); this.weather(ds); for (const z of this.zaps) z.t -= dt; this.zaps = this.zaps.filter((z) => z.t > 0); for (const q of this.parcels) q.t += ds; this.parcels = this.parcels.filter((q) => { if (q.t < q.T) return true; this.land(q); return false; });
  }
  /* Пассажиры: ждут на стоянках, прыгают на метлу, едут, спрыгивают */
  guests(dt, ds, t) {
    const g = this.g, b = g.b, j = g.job, A = this.me.A, live = new Set(); this.fly.length = 1;
    for (const c of g.clients) { live.add(c.id); let q = this.wait.get(c.id); if (!q) this.wait.set(c.id, q = { f: makeGuest(c.who, c.id), c, up: 0 }); const s = CITY.stops[c.stop], d = Math.hypot(s.p[0] - b.x, s.p[2] - b.z); q.up = Math.min(1, q.up + dt * 1.5); q.f.hidden = q.f.none || d > 420; q.d = d; if (q.f.hidden) continue; const face = Math.atan2(b.x - s.p[0], b.z - s.p[2]), hop = Math.abs(Math.sin(t * 3.4 + c.id)) * (d < 160 ? 0.35 : 0.12), k = 1.5; q.f.pose(dt, t, { mode: 'hail', joy: 1 }); q.f.stand([s.p[0], s.p[1] + 0.25 + hop, s.p[2]], face, k * q.up); this.fly.push(q.f); }
    for (const [id, q] of this.wait) if (!live.has(id)) { if (j && j.st === 'board' && !this.guest) { this.guest = q.f; this.guest.k = 0; this.guest.from = CITY.stops[j.from].p; } else q.f.free(); this.wait.delete(id); }
    if (j && !this.guest) { this.guest = makeGuest(j.who, g.seq); this.guest.k = j.st === 'board' ? 0 : 1; this.guest.from = CITY.stops[j.from].p; }
    const G_ = this.guest; if (G_) {
      if (j && j.st === 'board') G_.k = clamp(j.t / (CFG.boardT * CFG.slow), 0, 1); else if (j) G_.k = 1; const m = j ? j.mood : 60; G_.pose(dt, t, { mode: G_.k < 1 ? 'jump' : 'ride', joy: clamp((m - 35) / 50, 0, 1), side: b.w, lift: b.p, boost: b.boost, hurt: b.safe, v: b.v }); G_.hat += ((j && j.who === 'prof' && (j.hat === 1 || j.hat === 3) ? 1 : 0) - G_.hat) * Math.min(1, dt * 14); G_.seat(this.me, G_.k); G_.mine = true; this.me.guest = G_; this.me.pose[4] = G_.k > 0.9 ? 1 : 0; this.fly.push(G_); if (!j) { const sd = this.left.n = this.left.n > 0 ? -1 : 1; this.left.push({ f: G_, t: 0, at: this.dropAt || [b.x, b.y, b.z], p: G_.at.slice(), v: V3.add(V3.add(V3.add([0, 0, 0], b.dir, b.v + 17), [0, 1, 0], 5.2), this.v.r, sd * 8), umb: 0, spin: 0, sd, wings: G_.who === 'drag' }); G_.mine = false; this.me.guest = null; this.me.pose[4] = 0; this.guest = null; }
    }
    // высаженный перелетает через водителя, делает сальто, раскрывает зонт и спускается к помосту; дракончик машет крыльями
    for (const q of this.left) { q.t += ds; const P = q.at, open = q.t > 0.27, f = q.f; q.umb += ((open && !q.wings && !q.land ? 1 : 0) - q.umb) * Math.min(1, ds * 11); let hop = 0; const joy = f.joyEnd === undefined ? 1 : f.joyEnd; if (open && !q.pop) { q.pop = 1; if (!q.wings) { this.spray(10, 2, q.p, 6, () => ({ life: 0.4, size: 0.035, rgb: [6, 3.3, 0.8], len: 0.03 }), 0.9); if (this.onPop) this.onPop(); } }
      if (!q.land) { q.v[1] -= (open ? 0 : 12) * ds; if (open) { const w = [clamp((P[0] - q.p[0]) * 0.9, -9, 9), -3.2, clamp((P[2] - q.p[2]) * 0.9, -9, 9)], kk = Math.min(1, ds * 2.4); for (let c = 0; c < 3; c++) q.v[c] += (w[c] - q.v[c]) * kk; } for (let c = 0; c < 3; c++) q.p[c] += q.v[c] * ds; const fl = Math.hypot(q.p[0] - P[0], q.p[2] - P[2]) < 3.4 ? P[1] + 0.25 : floorAt(q.p[0], q.p[2]); if (q.p[1] <= fl) { q.p[1] = fl; q.land = q.t; this.spray(8, 0, q.p, 2, () => ({ life: 0.7, size: 0.4, grow: 1.6, rgb: [0.7, 0.66, 0.58], a: 0.35 }), 0); } } else hop = joy > 0.4 ? Math.abs(Math.sin((q.t - q.land) * 6)) * 0.5 : 0;
      f.hang = !q.land; f.flip = q.land ? 0 : (1 - ease(clamp(q.t / 0.30, 0, 1))) * -6.2832; f.pose(dt, t, { mode: q.land ? 'hail' : q.wings ? 'ride' : open ? 'hang' : 'jump', joy, side: 0, lift: 0, boost: q.wings && !q.land ? 1 : 0 }); const face = Math.atan2(b.x - q.p[0], b.z - q.p[2]), tr_ = clamp(q.t / 0.2, 0, 1); q.face = q.face === undefined ? Math.atan2(b.dir[0], b.dir[2]) : q.face + wrap(face - q.face) * Math.min(1, ds * 9) * tr_; f.stand([q.p[0], q.p[1] + hop, q.p[2]], q.face, lerp(RIDER_SCALE, 1.28, tr_)); this.fly.push(f); }
    this.left = this.left.filter((q) => { if (q.t < 7) return true; q.f.free(); return false; });
  }
  weather(dt) { // клочья тумана, листья, дым труб, пар поезда, брызги, молнии
    const g = this.g, b = g.b, id = W.id, R = P_.rng, F = b.dir, ahead = (d, s, u) => [b.x + F[0] * d + jit(s), b.y + F[1] * d + jit(u), b.z + F[2] * d + jit(s)]; this.mist += Math.max(b.v, 6) * dt; const M = { r2: [15, 0.20, 9], r4: [34, 0.09, 8], r5: [26, 0.13, 10] }[id];
    if (M) while (this.mist > M[0]) { this.mist -= M[0]; const p = ahead(60 + R() * 90, 42, 2), y = floorAt(p[0], p[2]) + 2 + R() * 9; puff(0, [p[0], Math.min(y, b.y + 6), p[2]], [jit(0.6), 0.1, jit(0.6)], { life: 6, size: M[2] * (0.6 + R() * 0.7), grow: 0.4, rgb: [1, 1, 1], a: M[1], spin: 0.15 }); }
    if ((id === 'r2' || id === 'r1' || id === 'r3') && R() < dt * (id === 'r2' ? 16 : 6)) { const p = ahead(14 + R() * 46, 16, 7), l = landAt(p[0], p[2]); if (l > 1 && p[1] - l < 22) puff(5, p, [jit(1.4), -0.9, jit(1.4)], { life: 5, size: 0.10 + R() * 0.07, rgb: [[0.42, 0.20, 0.03], [0.50, 0.30, 0.04], [0.30, 0.10, 0.03]][(R() * 3) | 0], sway: 5, spin: 7 }); }
    if (MV.train && R() < dt * 34) puff(0, [MV.train + 1.5, 109, -300], [6 + jit(1), 5, jit(1.2)], { life: 4.5, size: 0.9, grow: 1.5, rgb: [0.95, 0.95, 0.97], a: 0.55, drag: 0.5, up: 0.6 });
    // дым труб и огонь жаровен рядом с игроком
    this.smoke += dt; if (this.smoke > 0.11) { this.smoke = 0; if (!this.marks) { this.marks = []; for (const k of Object.keys(W.marks)) { for (const p of W.marks[k].smoke || []) if (k !== 'hut') this.marks.push([p, 0]); for (const p of W.marks[k].fire || []) this.marks.push([p, 1]); } } const L = this.marks; for (let k = 0; k < 7; k++) { const q = L[this.seen = (this.seen + 1) % L.length], p = q[0], d = Math.hypot(p[0] - b.x, p[2] - b.z); if (d > (q[1] ? 160 : 260)) continue; if (q[1]) puff(4, V3.add(p, jit3(0.3)), [jit(0.4), 2.2, jit(0.4)], { life: 0.9, size: 0.8, grow: 0.5, a: 0.9, spin: 2 }); else puff(0, p, [0.8 + jit(0.3), 1.6, 0.4 + jit(0.3)], { life: 5.5, size: 0.55, grow: 0.75, rgb: [0.82, 0.82, 0.86], a: 0.32, spin: 0.4, drag: 0.1 }); } }
    for (const p of g.haz) { if ((p.k !== 'spout' && p.k !== 'tentacle') || Math.hypot(p.x - b.x, p.z - b.z) > 170 || R() > dt * 26) continue; const h = hazard(p, g.t); if (!h.body.length) continue; const x = h.x === undefined ? p.x : h.x, z = h.z === undefined ? p.z : h.z, a = R() * 6.28, q = p.r * 1.1; puff(7, [x + Math.cos(a) * q, 0.3, z + Math.sin(a) * q], [Math.cos(a) * 5, 5 + R() * 7, Math.sin(a) * 5], { life: 1, size: 0.12, rgb: [1, 1, 1], a: 0.8, up: -11, len: 0.04 }); if (R() < 0.35) puff(0, [x, 1.5, z], [Math.cos(a) * 3, 1.5, Math.sin(a) * 3], { life: 1.6, size: 1.6, grow: 2, rgb: [0.9, 0.95, 1], a: 0.35 }); }
    for (const p of g.haz) if (p.k === 'jet' && Math.hypot(p.x - b.x, p.z - b.z) < 200) { const h = hazard(p, g.t); if (h.on) for (let i = 0; i < Math.min(5, dt * 120); i++) puff(4, [p.x + jit(p.r * 0.5), p.gy + 0.5, p.z + jit(p.r * 0.5)], [jit(2), 26 + R() * 12, jit(2)], { life: 0.75, size: 0.9, grow: 3.2, a: 0.8, spin: 3 }); else if (h.warn > 0 && R() < dt * 40) puff(2, [p.x + jit(p.r), p.gy + 0.3, p.z + jit(p.r)], [jit(2), 6 + R() * 8, jit(2)], { life: 0.8, size: 0.05, rgb: [6, 2.4, 0.5], len: 0.05, up: -6 }); }
    if (id === 'r5') { this.bolt -= dt; if (this.bolt < 0) { this.bolt = 3 + R() * 5; const a = b.yaw + jit(0.6), d = 120 + R() * 260, x = b.x + Math.sin(a) * d, z = b.z - Math.cos(a) * d, y = floorAt(x, z); this.zaps.push({ a: [x + jit(50), y + 280, z + jit(50)], b: [x, y, z], w: 0.9 + d / 260, rgb: [1.7, 2.1, 3.6], t: 0.42, full: 0.42, seed: (d * 9 | 0) + 3, forks: 5 }); SC.flash = 0.8; this.thunder = d; } }
  }
  /* Камера погони: сзади и сверху, смотрит туда, куда поворачивает метла; в тесноте подходит ближе */
  chase(dt) {
    const g = this.g, b = g.b, c = this.cam, v = this.v, k = Math.min(1, dt * 5.2), bk = b.boost ? 1 : 0; c.yaw = wrap(c.yaw + wrap(b.yaw - c.yaw) * k); c.p += (b.p * 0.62 - c.p) * Math.min(1, dt * 4.2); c.bk += (bk - c.bk) * Math.min(1, dt * 4); c.bank += (v.bank - c.bank) * Math.min(1, dt * 5);
    const board = g.job && g.job.st === 'board' ? 1 : 0; c.bd = (c.bd || 0) + (board - (c.bd || 0)) * Math.min(1, dt * 7); const big = g.job && g.job.who === 'troll' ? 1 : 0; c.big = (c.big || 0) + (big - (c.big || 0)) * Math.min(1, dt * 2);
    const F = dirOf(c.yaw + c.bd * 0.5, c.p), R = [Math.cos(c.yaw), 0, Math.sin(c.yaw)], want = 6.7 + c.bk * 1.0 + c.big * 1.3 - c.bd * 0.8, h = 2.35 + c.big * 0.55; let back = want; const at = v.p;
    for (; back > 2.6; back -= 0.6) { const q = back / want, e = [at[0] - F[0] * back, at[1] - F[1] * back + h * (0.45 + 0.55 * q), at[2] - F[2] * back]; if (wallAt(e[0], e[1], e[2]) > 0.75 && propsAt(e[0], e[1], e[2], g.gone) > 0.5 && e[1] > floorAt(e[0], e[2]) + 0.9 && treeAt(e[0], e[1], e[2]).d > 0.35) break; }
    c.back += (back - c.back) * Math.min(1, dt * (back < c.back ? 14 : 3)); const q = c.back / want; let eye = [at[0] - F[0] * c.back, at[1] - F[1] * c.back + h * (0.45 + 0.55 * q), at[2] - F[2] * c.back]; eye[1] = Math.max(eye[1], floorAt(eye[0], eye[2]) + 0.9);
    const lead = wrap(b.yaw - c.yaw); let look = [at[0] + F[0] * 16 + R[0] * lead * 5, at[1] + F[1] * 16 + 1.0, at[2] + F[2] * 16 + R[2] * lead * 5]; const up = V3.norm(V3.add([0, 1, 0], R, Math.sin(c.bank * 0.20))), sh = SC.shake * 0.5; if (sh > 0.002) { const t = this.t * 60; eye = V3.add(eye, [Math.sin(t * 1.1) * sh, Math.sin(t * 1.37 + 2) * sh, Math.sin(t * 0.93 + 4) * sh], 0.5); look = V3.add(look, [Math.sin(t * 0.9) * sh, Math.cos(t * 1.2) * sh, 0], 1.4); }
    c.eye = eye; c.f = V3.norm(V3.sub(look, eye)); c.u = up; c.tan = lerp(0.76, 0.92, clamp(c.bk, 0, 1.1)) * (1 - 0.08 * c.bd); return c;
  }
  view(dt, cam) { const g = this.g, b = g.b, c = cam || this.chase(dt), sp = clamp((b.v - 30) / 34, 0, 1); return { eye: c.eye, f: c.f, u: c.u, tan: c.tan, time: this.t, dt, fly: this.fly, me: this.me, show: this, blur: cam ? 0 : 0.010 + 0.024 * sp + 0.075 * clamp(this.cam.bk, 0, 1) + SC.kick * 0.05, ca: cam ? 0 : 0.0010 + 0.002 * clamp(this.cam.bk, 0, 1) + SC.kick * 0.003, van: [0.5, 0.54], vig: 0.46, rain: W.id === 'r5' && !cam ? 0.28 : 0, vel: V3.add([0, 0, 0], this.v.f, b.v), streak: 1 + this.cam.bk * 1.4 }; }

  /* ---------- Предметы в основном проходе ---------- */
  props(cam, mirror) {
    const g = this.g, t = this.t, gt = g.t, b = g.b, far = mirror ? 190 : 640, M = FX.m, m4 = this.m4 || (this.m4 = M4.make()), eyeY = Math.abs(cam[1]), PRP = PR.prop, up = [0, 1, 0]; state(true, true, '', 0); use(PRP, { uHouse: HOUSES4, uBend: [0, 0, 1, 0], uTone: [1, 1, 1, 1], uMagic: [1, 0.6, 0.2, 1] });
    const put = (mesh, p, x, y, z, sx, sy, sz, tone, magic, bend) => { const m = m4; m[0] = x[0] * sx; m[1] = x[1] * sx; m[2] = x[2] * sx; m[3] = 0; m[4] = y[0] * sy; m[5] = y[1] * sy; m[6] = y[2] * sy; m[7] = 0; m[8] = z[0] * sz; m[9] = z[1] * sz; m[10] = z[2] * sz; m[11] = 0; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; m[15] = 1; set(PRP, { uM: m, uTone: tone || [1, 1, 1, 1], uMagic: magic || [1, 0.6, 0.2, 1], uBend: bend || [0, 0, 1, 0] }); draw(mesh); };
    const T = g.trail; bind2D('tB', W.boughC); bind2D('tC', W.boughD);
    // монеты тропы
    if (!mirror && T && !this.opt.bare) { const s0 = b.ti * GAP - 12, white = T.kind === 'silver' ? [0.62, 0.92, 1.45, 1] : [1, 1, 1, 1]; for (let i = Math.max(0, T.ci - 3); i < T.coins.length; i++) { const c = T.coins[i]; if (c.s > s0 + 240) break; if (c.got || c.s < s0 || !ballSeen(c.x, c.y, c.z, 1.6)) continue; const a = t * 2.6 + c.s * 0.05, k = (c.v > 1 ? 1.75 : 0.95) * clamp((240 - c.s + s0) / 40, 0, 1); put(M.coin, [c.x, c.y + Math.sin(t * 2 + c.s * 0.1) * 0.12, c.z], [Math.cos(a), 0, Math.sin(a)], up, [-Math.sin(a), 0, Math.cos(a)], k, k, k, white); } }
    // препятствия
    for (const p of CITY.props) {
      const dx = p.x - cam[0], dz = p.z - cam[2], dh = Math.hypot(dx, dz); if (dh > far + 60 || g.gone.has(p.id) || p.k === 'hut') continue; if (MOVING[p.k] && !g.haz.includes(p)) continue; const f = clamp((far - dh) / 60, 0, 1); if (f <= 0) continue;
      const tone = [1, 1, 1, f], ya = p.seed * 40, X = [Math.cos(ya), 0, Math.sin(ya)], Z = [-Math.sin(ya), 0, Math.cos(ya)], R = [p.rx, 0, p.rz], D = Math.hypot(dh, p.y - eyeY), n = (p.seed * 97) | 0, seen = (r, y0, y1) => boxSeen(p.x - r, y0, p.z - r, p.x + r, y1, p.z + r);
      if (p.k === 'isle') { if (ballSeen(p.x, p.y - 14, p.z, 34)) put(M.isle, [p.x, p.y - 10.2, p.z], [1, 0, 0], up, [0, 0, 1], 22.5, 27, 22.5, tone); }
      else if (p.k === 'column') { const k = p.r / 0.98, gy = Math.max(p.gy, -0.2); if (seen(p.r * 4, gy - 2, p.top + 2 * k)) { put(M.column[n % 4][mirror || D > (Q.tier > 1 ? 200 : 120) ? 1 : 0], [p.x, p.top, p.z], X, up, Z, k, Math.max(k, (p.top - p.gy + 1) / COL_H), k, tone); if (D < 320) put(M.plinth, [p.x, gy, p.z], X, up, Z, k, k, k, tone); } }
      else if (p.k === 'spire') { const k = p.r / 1.04, gy = Math.max(p.gy, -0.25 * k); if (seen(p.r * 2.6, gy - 2, p.top + 2 * k)) { put(M.spire[n % 2][mirror || D > (Q.tier > 1 ? 190 : 110) ? 1 : 0], [p.x, p.top, p.z], X, up, Z, k, Math.max(k, (p.top - p.gy + 2) / SPIRE_H), k, tone); if (D < 260) put(M.scree, [p.x, gy, p.z], X, up, Z, k, k, k, tone); } }
      else if (p.k === 'trunk') { const lo = Math.min(p.gy, 0) > -0.5 ? p.gy - 0.6 : -0.6, tp = p.top + 8, need = tp - lo; if (seen(p.r * 3 + 11, lo, tp + 18)) put(M.trunk, [p.x, need > 60 ? lo : tp - 60, p.z], X, up, Z, p.r, need > 60 ? need / 60 : 1, p.r, tone); }
      else if (p.k === 'rock') { if (ballSeen(p.x, p.y, p.z, p.r * 1.6)) { const a = t * 0.08 + p.seed * 30; put(M.rock[n % 3], [p.x, p.y + Math.sin(t * 0.7 + p.seed * 20) * 0.35, p.z], [Math.cos(a), 0, Math.sin(a)], up, [-Math.sin(a), 0, Math.cos(a)], p.r, p.r, p.r, tone, [0.16, 0.62, 1, 1]); } }
      else if (p.k === 'lamp') { if (ballSeen(p.x, p.y, p.z, 4)) put(M.lamp, [p.x, p.y + Math.sin(t * 0.9 + p.seed * 20) * 0.2 - 0.4, p.z], X, up, Z, p.r / 1.6, p.r / 1.6, p.r / 1.6, tone); }
      else if (p.k === 'log') { const tilt = (p.seed - 0.5) * 0.1, x = V3.norm(V3.add(R, up, tilt)), z = V3.norm(V3.cross(x, up)); if (ballSeen(p.x, p.y, p.z, 34)) { put(M.log, [p.x, p.y, p.z], x, V3.norm(V3.add(up, R, -tilt)), z, 1, p.r, p.r, tone); for (const s of [-1, 1]) { const q = [p.x + p.rx * s * (p.w + 0.5), 0, p.z + p.rz * s * (p.w + 0.5)], gy = landAt(q[0], q[2]) - 0.6, tp = Math.max(p.y + 13, gy + 30); put(M.trunk, [q[0], Math.min(gy, tp - 60), q[2]], X, up, Z, 1.15, 1, 1.15, tone); } } }
      else if (p.k === 'rope') { if (ballSeen(p.x, p.y, p.z, 32)) put(M.rope, [p.x, p.y - 0.15, p.z], R, up, V3.cross(R, up), 1, 1, 1, tone); }
      else if (p.k === 'tentacle') { const h = hazard(p, gt); if (h.up > 0.02 && seen(6, -4, h.top + 6)) put(M.tentacle, [p.x, h.top - 40, p.z], R, up, V3.cross(R, up), p.r, 1, p.r, tone, [0.4, 1, 0.7, 0.25], [2.4, gt * 1.6 + p.seed * 9, 40, 0]); }
      else if (p.k === 'fall') { const h = hazard(p, gt); if (h.on && ballSeen(h.x, h.y, h.z, p.r * 1.6)) { const a = gt * 3 + p.seed * 9; put(M.rock[3], [h.x, h.y, h.z], V3.norm([Math.cos(a), Math.sin(a) * 0.6, 0.2]), V3.norm([-Math.sin(a) * 0.6, Math.cos(a), 0.3]), V3.norm([0.1, -0.3, 1]), p.r, p.r, p.r, tone); } }
      else if (p.k === 'jet' && D < 300) put(M.scree, [p.x, p.gy, p.z], X, up, Z, p.r * 0.8, p.r * 0.8, p.r * 0.8, [0.45, 0.35, 0.32, f]);
    }
    // почтовые ящики на шарах; ящик, получивший посылку, подпрыгивает
    for (const q of CITY.mail) { if (!q.air) continue; const p = q.p, dh = Math.hypot(p[0] - cam[0], p[2] - cam[2]); if (dh > far || !ballSeen(p[0], p[1] + 2.5, p[2], 4.5)) continue; const got = this.fed.get(q.id), j_ = got === undefined ? 0 : Math.exp(-(t - got) * 2.2) * Math.sin((t - got) * 13), a = q.ph + 0.5 * Math.sin(t * 0.35 + q.ph), sw = 0.05 * Math.sin(t * 0.9 + q.ph), k = 1.22 * (1 + 0.10 * j_), Y = V3.norm([sw, 1, 0.04 * Math.cos(t * 0.8 + q.ph)]), X = V3.norm(V3.cross(Y, [Math.sin(a), 0, Math.cos(a)])); put(M.air[q.hue], [p[0], p[1] + 0.45 * Math.sin(t * 0.8 + q.ph) + j_ * 0.8, p[2]], X, Y, V3.cross(X, Y), k, k * (1 - 0.06 * j_), k, [1, 1, 1, clamp((far - dh) / 60, 0, 1)]); }
    // багаж ждущих и посылки на почтовой стоянке
    if (!this.opt.bare) for (const q of this.wait.values()) { const s = CITY.stops[q.c.stop].p, d = q.d === undefined ? 999 : q.d; if (d > 260) continue; if (q.f.none) { for (let i = 0; i < 6; i++) { const a = i * 2.1 + 0.4, lay = i < 3 ? 0 : i < 5 ? 1 : 2, r = [0.62, 0.36, 0][lay], w = 0.44 - lay * 0.05; put(M.parcel, [s[0] + Math.cos(a) * r, s[1] + 0.24 + lay * 0.40 + (lay === 2 ? Math.abs(Math.sin(t * 3)) * 0.12 : 0), s[2] + Math.sin(a) * r], [Math.cos(a * 1.7), 0, Math.sin(a * 1.7)], up, [-Math.sin(a * 1.7), 0, Math.cos(a * 1.7)], w, w, w); } } else if (GUEST[q.c.who] && GUEST[q.c.who].luggage) { const h = GUEST[q.c.who].seat * GUEST[q.c.who].h * 1.5, a = Math.atan2(b.x - s[0], b.z - s[2]), w = 0.40 + 0.04 * (q.c.who === 'troll' ? 5 : 0); put(M.box[q.c.id % 2], [s[0], s[1] + 0.04 + h, s[2]], [Math.cos(a), 0, -Math.sin(a)], up, [Math.sin(a), 0, Math.cos(a)], w, h / 1.24, w); } }
    for (const q of this.left) if (q.umb > 0.02) { const Y = q.f.up3 || up, X = V3.norm(V3.cross(Y, [0, 0, 1])), k = 1.25 * q.umb, h = q.f.G.h * 1.18; put(M.umbrella, q.f.P ? q.f.hand || q.p : V3.add(q.p, Y, h), X, Y, V3.cross(X, Y), k, 1.25 * (0.6 + 0.4 * q.umb), k); }
    if (mirror) return;
    // кольцо у цели: в него надо влететь
    const j = g.job, dest = j && j.st === 'ride' ? CITY.stops[j.to] : null; if (dest) { const r = dest.ring, d = Math.hypot(r[0] - cam[0], r[2] - cam[2]); if (d < 700 && ballSeen(r[0], r[1], r[2], 13)) { const z = V3.norm([cam[0] - r[0], 0, cam[2] - r[2]]), x = [z[2], 0, -z[0]], a = t * 0.4, X = V3.add(V3.add([0, 0, 0], x, Math.cos(a)), up, Math.sin(a)), Y = V3.add(V3.add([0, 0, 0], x, -Math.sin(a)), up, Math.cos(a)), k = 2.7 + 0.1 * Math.sin(t * 4); put(M.ring, r, X, Y, z, k, k, k, [1, 1, 1, 1], [1, 0.52, 0.14, 2.6 + Math.sin(t * 5)]); } }
    const h = g.hat; if (h) { const a = h.t * 7; put(M.hat, [h.x, h.y, h.z], V3.norm([Math.cos(a), 0.4 * Math.sin(a * 0.7), Math.sin(a)]), V3.norm([0.3 * Math.sin(a), 1, 0.3 * Math.cos(a)]), V3.norm([-Math.sin(a), 0.3, Math.cos(a)]), 1.5, 1.5, 1.5); }
    for (const q of this.parcels) { const k = clamp(q.t / q.T, 0, 1), a = q.t * 9, p = V3.mix(q.a, q.b, k); p[1] += Math.sin(k * Math.PI) * q.h; put(M.parcel, p, [Math.cos(a), 0, Math.sin(a)], V3.norm([0.4 * Math.sin(a), 1, 0]), [-Math.sin(a), 0, Math.cos(a)], 0.55, 0.55, 0.55); }
    if (j && j.who === 'mail' && j.st === 'ride') this.stack(put); // стопка посылок за спиной
  }
  stack(put) { const j = this.g.job, A = this.me.A, n = j.drops.filter((q) => !q.done).length, base = this.me.pos, S_ = RIDER_SCALE; for (let i = 0; i < n; i++) { const w = 0.24 - i * 0.012, a = 0.25 * Math.sin(i * 2.3), sw = Math.sin(this.t * 6 + i) * 0.012 * i, X = V3.add(V3.add([0, 0, 0], A[0], Math.cos(a)), A[2], Math.sin(a)), Z = V3.add(V3.add([0, 0, 0], A[0], -Math.sin(a)), A[2], Math.cos(a)), p = V3.add(V3.add(V3.add(base, A[2], -0.82 * S_), A[1], (0.40 + i * 0.21) * S_), A[0], sw * S_); put(FX.m.parcel, p, X, A[1], Z, w * S_, w * S_, w * S_); } }
  /* ---------- Свечение ---------- */
  glow(cam) {
    const g = this.g, t = this.t, b = g.b, v = this.v, V = PR.veil, M = FX.m, m4 = this.m4 || (this.m4 = M4.make()), j = g.job, T = g.trail; state(false, false, 'a', 0); use(V, { uBend: [0, 0, 1, 0], uK: [0, 0, 0, 0] });
    for (const p of CITY.props) { if (p.k !== 'lamp' && p.k !== 'rock' || g.gone.has(p.id) || Math.abs(p.x - cam[0]) > 330 || Math.abs(p.z - cam[2]) > 330) continue; if (p.k === 'lamp') glow([p.x, p.y, p.z], 2.9, [2.6, 1.15, 0.32], 0.34); else glow([p.x, p.y + Math.sin(t * 0.7 + p.seed * 20) * 0.35 - p.r * 1.12, p.z], 2.4, [0.35, 1.3, 2.4], 0.42); }
    if (this.dragon && this.dragon.heat > 0.05) glow(this.dragon.mouth, 4 + 7 * this.dragon.heat, [4, 1.3, 0.25], this.dragon.heat * 0.7);
    for (const p of g.haz) { if (Math.hypot(p.x - cam[0], p.z - cam[2]) > 380) continue; const h = hazard(p, g.t); if (p.k === 'spout') { M4.frame(m4, [h.x, -0.5, h.z], [p.r, 0, 0], [0, 1, 0], [0, 0, p.r]); set(V, { uType: 3, uM: m4, uMagic: [1, 1, 1, 0.92], uBend: [5, 0, 90, 0] }); draw(M.spout); } else if (p.k === 'ghost') { const z = V3.norm(V3.sub([cam[0], h.y, cam[2]], [h.x, h.y, h.z])), x = V3.norm(V3.cross([0, 1, 0], z)); M4.frame(m4, [h.x, h.y + 0.5, h.z], x, [0, 1, 0], z, p.r * 1.2); set(V, { uType: 2, uM: m4, uMagic: [0.55, 1.5, 1.7, 0.85] }); draw(M.ghost); glow([h.x, h.y, h.z], 4, [0.25, 0.9, 1.1], 0.3); } else if (p.k === 'fall' && h.warn > 0 && !h.on) { const k = h.warn; ribbon(cam, [[p.x, p.y1, p.z, 0.2 + 0.5 * k, 0.15 + 0.5 * k], [p.x, p.y, p.z, 0.25 + 0.5 * k, 0.4 * k], [p.x, p.gy, p.z, 0.2, 0.1]], [2.6, 0.7, 0.3], 2, 0); } else if (p.k === 'jet' && (h.on || h.warn > 0)) glow([p.x, p.gy + (h.on ? 9 : 1), p.z], h.on ? 9 : 2 + 2 * h.warn, [4, 1.3, 0.25], h.on ? 0.5 : 0.4 * h.warn); }
    if (!this.opt.bare) {
      // золотая тропа
      if (T) { const L = [], c = T.kind === 'gold' ? GOLD_ : SILVER, n = Math.min(T.n - 1, b.ti + 52); for (let i = Math.min(b.ti + 4, n - 2), k = 0; i <= n; i++, k++) { const o = i * 3; L.push([T.p[o], T.p[o + 1], T.p[o + 2], 0.26 + k * 0.009, 0.85 * Math.min(1, k / 4) * Math.min(1, (52 - k) / 14)]); } ribbon(cam, L, c, 2, 0); }
      // столбы света у клиентов и у цели
      const beam = (s, c, a, w) => { const p = s.p, d = Math.hypot(p[0] - cam[0], p[2] - cam[2]), k = w * (1 + d / 260), top = p[1] + 90 + d * 0.12; ribbon(cam, [[p[0], p[1] + 0.3, p[2], k, a], [p[0], lerp(p[1], top, 0.4), p[2], k * 0.9, a * 0.6], [p[0], top, p[2], k * 0.7, 0]], c, 2, 0); glow([p[0], p[1] + 0.6, p[2]], 4.5, c, 0.4); };
      if (j && j.st === 'ride') beam(CITY.stops[j.to], [2.8, 1.35, 0.35], 1.1, 1.5); else if (!j) for (const c of g.clients) beam(CITY.stops[c.stop], c.who === 'mail' ? [2.6, 1.6, 0.8] : [0.7, 1.7, 2.6], c.id === g.goal ? 1.1 : 0.6, 1.2);
      if (j && j.st === 'ride') for (const q of j.drops) if (!q.done) { const p = q.m.p, d = Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]); if (d < 420) { glow(p, 2.4 + Math.sin(t * 5) * 0.4, [2.6, 1.5, 0.4], 0.8); ribbon(cam, [[p[0], p[1], p[2], 0.5, 0.8], [p[0], p[1] + 14, p[2], 0.3, 0]], [2.6, 1.5, 0.4], 2, 0); } }
    }
    // фонари метлы и шлейф
    for (const s of [1, -1]) { const q = this.me.at3(s * 0.17, 0.19, -1.16); glow(q, 0.24, [3.2, 1.4, 0.33], 0.42); }
    if (v.trail.length > 2) { const n = v.trail.length, L = [[...v.tail, 0.05, 0]]; v.trail.forEach((p, k) => { const e = 1 - k / n; L.push([p[0], p[1], p[2], (0.07 + 0.26 * (k / n) + 0.16 * p[3]) * 0.9, (0.07 + 1.0 * p[3]) * e * e * 0.6]); }); ribbon(cam, L, [2.6, 1.25, 0.3], 0, 0.13); if (b.boost) glow(v.tail, 0.55, [2.8, 1.3, 0.3], 0.45); }
    for (const z of this.zaps) { const al = clamp(z.t / z.full * 1.6, 0, 1) * (0.6 + 0.4 * Math.sin(z.t * 90)); zap(cam, z.a, z.b, z.w, z.rgb, 1.8 * al, z.seed + ((t * 18) | 0), z.forks); glow(z.b, z.w * 9, z.rgb, al); }
    if (g.hat) glow([g.hat.x, g.hat.y, g.hat.z], 3.4, [2.6, 1.4, 0.4], 0.5);
  }
  glass(cam) { // портреты над стоянками и конверты над трубами
    if (this.opt.bare) return; const g = this.g, t = this.t, V = PR.veil, m4 = this.m4, j = g.job; state(false, false, 'a', 0); use(V, { uBend: [0, 0, 1, 0], uK: [1.6, 0, 0, 0], uType: 0 });
    const orb = (tex, p, R, a) => { if (!tex || !ballSeen(p[0], p[1], p[2], R)) return; const z = V3.norm(V3.sub(cam, p)), x = V3.norm(V3.cross([0, 1, 0], z)), y = V3.cross(z, x); M4.frame(m4, p, V3.add([0, 0, 0], x, R), V3.add([0, 0, 0], y, -R), z); bind2D('tA', tex); set(V, { uM: m4, uMagic: [1, 1, 1, a] }); draw(FX.m.curtain); };
    if (!j) for (const c of g.clients) { const s = CITY.stops[c.stop].p, d = Math.hypot(s[0] - cam[0], s[1] - cam[1], s[2] - cam[2]), R = clamp(d * 0.021, 1.0, 24); orb(FX.icon[c.who], [s[0], s[1] + 6.2 + R * 1.25 + Math.sin(t * 1.8 + c.id) * 0.3, s[2]], R, clamp((d - 10) / 14, 0, 1)); }
    else if (j.st === 'ride') for (const q of j.drops) if (!q.done) { const p = q.m.p, d = Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]); if (d < 420) orb(FX.icon.mail, [p[0], p[1] + 2.6 + d * 0.012, p[2]], clamp(d * 0.018, 0.8, 6), clamp((420 - d) / 60, 0, 1) * clamp((d - 6) / 10, 0, 1)); }
  }

  /* ---------- События ядра → зрелище ---------- */
  spray(n, kind, at, sp, o, keep) { const b = this.g.b, vel = V3.add([0, 0, 0], b.dir, b.v); for (let k = 0; k < n; k++) { const q = jit3(1), s = sp * (0.4 + 0.6 * P_.rng()); puff(kind, V3.add(at, q, 0.15), V3.add(V3.add([0, 0, 0], vel, keep === undefined ? 0.85 : keep), q, s), typeof o === 'function' ? o(k) : o); } }
  wave(at, n, size, grow, rgb, a, life, still) { const b = this.g.b, q = puff(3, at, still ? [0, 0, 0] : V3.add([0, 0, 0], b.dir, b.v), { life: life || 0.4, size, grow, rgb, a }); q.ax = n[0]; q.ay = n[1]; q.az = n[2]; }
  event(e) {
    const g = this.g, b = g.b, v = this.v, p = v.p, F = v.f, T = e.t, R = P_.rng, gold = () => ({ life: 0.35 + R() * 0.3, size: 0.03, rgb: [6, 3.3, 0.8], len: 0.03, drag: 1.2 });
    if (T === 'coin') { this.spray(e.v > 1 ? 16 : 7, 2, V3.mix([e.x, e.y, e.z], p, 0.55), 5, gold, 0.95); puff(1, p, V3.add([0, 0, 0], b.dir, b.v), { life: 0.18, size: 1.1, rgb: [2.2, 1.3, 0.4], a: 0.35 }); }
    else if (T === 'stunt') { this.spray(e.kind === 'gate' ? 34 : 12, 2, p, 11, gold, 0.9); if (e.kind === 'gate') { this.wave(V3.add(p, F, 2), F, 1.5, 22, [2.6, 1.4, 0.4], 0.55, 0.5); SC.kick = 0.7; } if (this.guest) this.guest.cheer(e.kind === 'gate' ? 1.6 : 1); }
    else if (T === 'board') { const q = CITY.stops[e.from].p; this.wave([q[0], q[1] + 0.6, q[2]], [0, 1, 0], 1, 16, [0.8, 1.7, 2.6], 0.8, 0.6, true); SC.kick = 0.35; }
    else if (T === 'seat') { this.spray(18, 0, V3.add(p, F, -1), 3, () => ({ life: 0.7, size: 0.35, grow: 1.8, rgb: [1, 0.97, 0.9], a: 0.3 }), 0.8); this.spray(20, 2, V3.add(p, F, -1), 8, gold); SC.shake = Math.max(SC.shake, 0.22); this.me.flash = [2, 1.4, 0.6, 0.5]; }
    else if (T === 'drop') { const s = CITY.stops[e.to]; this.dropAt = s.p; this.wave(s.ring, F, 3, 34, [2.8, 1.5, 0.4], 0.7, 0.6, true); for (let k = 0; k < 46; k++) puff(6, V3.add(s.ring, jit3(2)), V3.add(jit3(9), [0, 5, 0]), { life: 2.6 + R(), size: 0.09 + R() * 0.06, rgb: [[0.9, 0.55, 0.05], [0.02, 0.02, 0.02], [0.85, 0.7, 0.3], [0.7, 0.12, 0.08]][(R() * 4) | 0], drag: 1.1, up: -3, sway: 6, spin: 14 }); for (let k = 0; k < 6 + e.stars * 5; k++) puff(2, s.ring, jit3(12), { life: 0.7 + R() * 0.4, size: 0.05, rgb: [6, 3.4, 0.9], len: 0.05, drag: 1.4, up: -3 }); if (e.stars >= 5) this.burst(V3.add(s.ring, [0, 22, 0]), 0.35); SC.kick = 0.6; if (this.guest) this.guest.joyEnd = (e.stars - 1) / 4; }
    else if (T === 'hit') this.smash(e.by, p); else if (T === 'scrape') this.spray(6, e.ground ? 5 : 2, p, 7, () => (e.ground ? { life: 0.9, size: 0.07, rgb: [0.2, 0.22, 0.06], up: -6, spin: 9 } : { life: 0.35, size: 0.022, rgb: [6, 3, 1], len: 0.035, up: -6 }), 0.6);
    else if (T === 'leaves') this.spray(4, 5, p, 5, () => ({ life: 1.3, size: 0.08 + R() * 0.05, rgb: R() < 0.7 ? [0.07, 0.14, 0.03] : [0.24, 0.16, 0.03], a: 0.95, spin: 9, up: -2.5, sway: 4 }), 0.45);
    else if (T === 'branch') { this.spray(26, 5, p, 8, () => ({ life: 1.6, size: 0.09 + R() * 0.08, rgb: R() < 0.7 ? [0.08, 0.16, 0.03] : [0.20, 0.13, 0.06], a: 1, spin: 11, up: -4, sway: 4 }), 0.4); SC.shake = Math.max(SC.shake, 0.28); if (this.guest) this.guest.shock = Math.max(this.guest.shock || 0, 0.5); }
    else if (T === 'smash') { const q = CITY.props[e.id], at = [q.x, clamp(b.y, q.y - 4, q.y + 6), q.z], wood = e.k === 'trunk' || e.k === 'log' || e.k === 'rope'; for (let k = 0; k < 36; k++) puff(5, V3.add(at, jit3(1.4)), V3.add(V3.add([0, 3, 0], b.dir, b.v * 0.5 * R()), jit3(12)), { life: 1.8, size: 0.14 + R() * 0.24, rgb: wood ? [0.20, 0.13, 0.07] : [0.24, 0.23, 0.21], up: -11, spin: 12 }); for (let k = 0; k < 12; k++) puff(0, V3.add(at, jit3(2)), jit3(5), { life: 1.5, size: 1, grow: 3, rgb: wood ? [0.4, 0.32, 0.22] : [0.6, 0.57, 0.52], a: 0.6, drag: 1.2 }); if (e.fire) for (let k = 0; k < 14; k++) puff(4, V3.add(at, jit3(1.4)), jit3(6), { life: 0.7, size: 1, grow: 4, a: 0.8 }); SC.shake = Math.max(SC.shake, 0.5); SC.kick = 0.7; }
    else if (T === 'skim') { for (let k = 0; k < 16; k++) puff(7, [p[0], 0.2, p[2]], V3.add([jit(6), 4 + R() * 5, jit(6)], b.dir, b.v * 0.5), { life: 0.8, size: 0.1, rgb: [1, 1, 1], a: 0.8, up: -11, len: 0.035 }); }
    else if (T === 'refill') this.spray(24, 7, V3.add(p, F, -1), 7, () => ({ life: 0.8, size: 0.11, rgb: [0.8, 1, 1.1], up: -10, len: 0.03 }), 0.7);
    else if (T === 'sneeze') { const at = V3.add(p, F, 2), vel = V3.add([0, 0, 0], F, b.v); for (let k = 0; k < 46; k++) puff(4, V3.add(at, F, k * 0.5), V3.add(V3.add(vel, F, 22 + R() * 26), jit3(5)), { life: 0.6 + R() * 0.3, size: 0.6, grow: 6, a: 0.8, spin: 3, delay: k * 0.006 }); SC.kick = 1; SC.shake = Math.max(SC.shake, 0.3); if (this.guest) this.guest.cheer(1.4); }
    else if (T === 'mail') { this.parcels.push({ a: V3.add(p, F, -1), b: e.p, t: 0, T: 0.55, h: 3, near: e.near, id: e.id }); }
    else if (T === 'hat') this.spray(10, 2, V3.add(p, F, -1), 6, gold);
  }
  land(q) { const R = P_.rng, p = q.b; if (q.id !== undefined) this.fed.set(q.id, this.t); for (let k = 0; k < 12; k++) puff(0, V3.add(p, jit3(0.6)), [jit(2), 2 + R() * 3, jit(2)], { life: 1.6, size: 0.7, grow: 1.6, rgb: [0.35, 0.33, 0.32], a: 0.5 }); for (let k = 0; k < 26; k++) puff(6, p, V3.add(jit3(7), [0, 7, 0]), { life: 2, size: 0.09, rgb: [[0.9, 0.55, 0.05], [0.7, 0.12, 0.08], [0.1, 0.3, 0.6]][(R() * 3) | 0], drag: 1, up: -6, sway: 5, spin: 12 }); for (let k = 0; k < 14; k++) puff(2, p, jit3(9), { life: 0.6, size: 0.05, rgb: [6, 3.4, 0.9], len: 0.05, drag: 1.4 }); }
  smash(by, p) {
    SC.shake = 0.7; SC.kick = 0.8; if (this.guest) this.guest.shock = 1; const R = P_.rng, stone = by === 'wall' || by === 'column' || by === 'spire' || by === 'rock' || by === 'fall' || by === 'isle', wood = by === 'trunk' || by === 'log' || by === 'rope' || by === 'tree' || by === 'sail' || by === 'hut', me = this.me;
    if (stone || wood) { this.spray(12, 0, p, 5, () => ({ life: 1.1, size: 0.5, grow: 2.6, rgb: stone ? [0.55, 0.52, 0.47] : [0.36, 0.28, 0.18], a: 0.5, drag: 1.5 }), 0.35); this.spray(20, 5, p, 9, () => ({ life: 1.4, size: 0.07 + R() * 0.09, rgb: stone ? [0.22, 0.21, 0.19] : R() < 0.5 ? [0.20, 0.13, 0.07] : [0.10, 0.17, 0.05], up: -9, spin: 12 }), 0.45); me.flash = [1.6, 1.5, 1.3, 0.8]; }
    else if (by === 'spout' || by === 'tentacle') { this.spray(30, 7, p, 12, () => ({ life: 0.9, size: 0.12, rgb: [1, 1, 1], up: -10, len: 0.04 }), 0.4); this.spray(6, 0, p, 4, () => ({ life: 0.9, size: 0.8, grow: 3, rgb: [0.9, 0.95, 1], a: 0.45 }), 0.4); }
    else if (by === 'jet') { this.spray(16, 4, p, 6, () => ({ life: 0.55, size: 0.5, grow: 2.6, a: 0.75 }), 0.8); me.flash = [5, 1.6, 0.3, 1]; }
    else if (by === 'ghost') { this.spray(14, 0, p, 6, () => ({ life: 1, size: 0.5, grow: 2.4, rgb: [0.5, 1.2, 1.4], a: 0.5 }), 0.6); this.wave(p, [0, 1, 0], 1, 12, [0.5, 1.6, 1.8], 0.4); me.flash = [0.6, 2, 2.4, 1]; }
    else { this.spray(26, 2, p, 14, () => ({ life: 0.5, size: 0.035, rgb: [6, 2.8, 0.8], len: 0.045 })); me.flash = [2.4, 1.5, 0.6, 1]; }
  }
  burst(at, dl) { const R = P_.rng, c = [[5, 1.2, 0.6], [5, 3.2, 0.8], [0.9, 2.2, 5], [3.4, 1.2, 5], [1, 4.4, 1.6]][(R() * 5) | 0]; for (let k = 0; k < 64; k++) puff(2, at, jit3(17 + R() * 6), { life: 1.2 + R() * 0.8, size: 0.17, rgb: c.map((q) => q * 0.8), len: 0.11, drag: 1.5, up: -5, delay: dl }); puff(1, at, [0, 0, 0], { life: 0.22, size: 7, rgb: c, a: 0.22, delay: dl }); }
}

/* ---------- Старший дракон: в последнюю смену кружит над долиной, машет, парит и дышит огнём ---------- */
const WYRM = { v: 30, size: 2.05, way: [[-90, 150, -730], [140, 116, -690], [400, 98, -640], [570, 104, -545], [735, 172, -425], [690, 176, -60], [430, 166, 300], [60, 186, 430], [-310, 172, 260], [-650, 168, -60], [-570, 186, -420], [-320, 176, -650]] };
class Wyrm {
  constructor(u) { this.u = u || 0; this.t = 0; this.bank = 0; this.yaw = null; this.amp = 1; this.ph = 0; this.D = { M: M4.make(), c: [0, 0, 0], r: 24 * WYRM.size, flap: [0, 1, 0, 0], heat: 0, mouth: [0, 0, 0] }; }
  at(u) { const W_ = WYRM.way, n = W_.length, i = Math.floor(u), f = u - i, g = (k) => W_[((i + k) % n + n) % n], [a, b, c, d] = [g(-1), g(0), g(1), g(2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); }
  /* p, f — если заданы, дракон летит не по маршруту, а здесь (заставка) */
  fly(dt, roar, p, f) {
    this.t += dt; if (!p) { const q = this.at(this.u), e = this.at(this.u + 0.01), l = Math.max(1, V3.len(V3.sub(e, q))) / 0.01; this.u += WYRM.v * dt / l; p = q; f = V3.norm(V3.sub(e, q)); }
    const D = this.D, yaw = Math.atan2(f[0], f[2]), rate = this.yaw === null || dt <= 0 ? 0 : wrap(yaw - this.yaw) / dt; this.yaw = yaw; this.bank += (clamp(rate * 2.4, -0.6, 0.6) - this.bank) * Math.min(1, dt * 1.6); const soar = Math.sin(this.t * 0.62) > 0.55 ? 1 : 0; this.amp += ((soar ? 0.16 : 1) - this.amp) * Math.min(1, dt * 1.8); this.ph += dt * (soar ? 1.5 : 3.3);
    const x0 = V3.norm(V3.cross([0, 1, 0], f)), y0 = V3.cross(f, x0), c = Math.cos(this.bank), q = Math.sin(this.bank), X = V3.add(V3.add([0, 0, 0], x0, c), y0, -q), Y = V3.add(V3.add([0, 0, 0], y0, c), x0, q), at = V3.add(p, Y, -Math.sin(this.ph) * 1.1 * this.amp); D.c = at; M4.frame(D.M, at, X, Y, f, WYRM.size); D.flap[0] = this.ph; D.flap[1] = this.amp; D.flap[2] = clamp(-this.bank * 0.5, -0.4, 0.4);
    const k = this.t % 10.5, hot = k > 6.4 && k < 8.6 ? 1 : 0; if (hot && !this.hot && roar) roar(at); this.hot = hot; D.heat += ((k > 5.4 && k < 8.6 ? 1 : 0) - D.heat) * Math.min(1, dt * 3); D.flap[3] = D.heat; D.mouth = V3.add(V3.add(at, f, 16.6 * WYRM.size), Y, 0.3); D.f = f;
    if (hot) for (let i = 0; i < Math.min(6, 1 + dt * 170); i++) puff(4, V3.add(D.mouth, f, P_.rng() * 2), V3.add(V3.add(jit3(5), f, WYRM.v + 34 + P_.rng() * 22), [0, 1, 0], -4), { life: 0.8 + P_.rng() * 0.5, size: 1.1, grow: 7.5, a: 0.85, spin: 3 }); return D;
  }
}

/* ---------- Витрина: такси парит на месте, камера ходит вокруг (мастерская) ---------- */
const STAND_AT = { p: [40, 26, 300], yaw: 2.9 };
class Stand {
  constructor(house, body, up) { this.f = null; this.set(house, body, up); this.cam = null; this.t = 0; this.user = 0; this.spark = 0; this.p = STAND_AT.p; }
  set(house, body, up) { if (this.f) this.f.cape.free(); this.f = new Flyer(house, body, up.slice(), true, true); }
  free() { this.f.cape.free(); for (const q of P_.a) q.life = 0; }
  take(who, stars) { this.guest = makeGuest(who, 3); this.joy = (stars - 1) / 4; } // довольный пассажир за спиной: итоги смены и финал
  /* C: { yaw, h, dist, at:[вдоль, вверх], tan, dy } — ракурс; переходы сглажены */
  view(dt, t, C) {
    this.t = t; stepPuffs(dt); movers(t, this.p); SC.flash = SC.shake = 0; const c = this.cam || (this.cam = { ...C }); for (const k of ['yaw', 'h', 'dist', 'tan', 'a', 'b', 'dy', 'dx']) c[k] += (C[k] - c[k]) * Math.min(1, dt * 4.5); const T = dirOf(STAND_AT.yaw, 0), Rr = [Math.cos(STAND_AT.yaw), 0, Math.sin(STAND_AT.yaw)];
    const bob = Math.sin(t * 1.3) * 0.07, p = V3.add(STAND_AT.p, [0, 1, 0], bob), sw = Math.sin(t * 0.8) * 0.07, up = V3.norm(V3.add([0, 1, 0], Rr, sw)), F = V3.norm([T[0], 0.05, T[2]]); this.f.place(p, F, up, { dt, t, speed: 26, side: sw * 3, lift: 0, boost: this.spark, look: Math.sin(t * 0.5) * 0.25, lean: 0, tilt: sw, near: true }); this.spark *= Math.exp(-dt * 2.2); this.f.flash[3] *= Math.exp(-dt * 3);
    const a = c.yaw + this.user, r = [T[2], 0, -T[0]], at = V3.add(V3.add(p, F, c.a), [0, 1, 0], c.b), dir = V3.norm(V3.add(V3.add([0, c.h, 0], F, Math.cos(a)), r, Math.sin(a))), eye = V3.add(at, dir, c.dist); eye[1] = Math.max(eye[1], floorAt(eye[0], eye[2]) + 0.8); const look = V3.add(V3.add(at, [0, 1, 0], -c.dy * c.dist), V3.norm(V3.cross(dir, [0, 1, 0])), c.dx * c.dist);
    const G_ = this.guest, fly = [this.f]; if (G_) { if (P_.rng() < dt * 0.5) G_.cheer(1); G_.pose(dt, t, { mode: 'ride', joy: this.joy, side: sw, lift: 0, boost: 0 }); G_.seat(this.f, 1); G_.mine = true; this.f.guest = G_; this.f.pose[4] = 1; fly.push(G_); }
    return { eye, f: V3.norm(V3.sub(look, eye)), u: [0, 1, 0], tan: c.tan, time: t, dt, fly, me: this.f, show: null, vig: 0.55, vel: [0, 0, 0] };
  }
  forge(k) { // вспышка улучшения у нужной детали
    const at = this.f.at3(0, [0.30, 0.30, 0.30, 0.14, 0.36][k], [0.75, -1.65, -1.25, -0.30, -0.80][k]), F = this.f.A[2]; for (let i = 0; i < 46; i++) puff(2, V3.add(at, jit3(0.12)), jit3(1.2 + P_.rng() * 2.6), { life: 0.5 + P_.rng() * 0.7, size: 0.012, rgb: [6, 3.4, 1], len: 0.05, drag: 2.4, up: -1.5 }); for (let i = 0; i < 2; i++) { const q = puff(3, at, [0, 0, 0], { life: 0.5, size: 0.12, grow: 1.9 + i, rgb: [3, 1.7, 0.5], a: 1.1, delay: i * 0.1 }); q.ax = F[0]; q.ay = F[1]; q.az = F[2]; } puff(1, at, [0, 0, 0], { life: 0.5, size: 0.7, rgb: [4, 2.2, 0.7], a: 1 }); this.spark = 1; this.f.flash = [3, 1.8, 0.6, 0.35];
  }
}
/* Пролёт над местами смены: три плана по нескольку секунд. План: [откуда смотрим, куда, сколько метров едем] */
const FLYOVER = {
  1: [[[300, 40, 330], [170, 120, 0], 60], [[420, 100, 520], [330, 84, 430], 40], [[388, 20, 760], [388, 22, 900], 70]],
  2: [[[-170, 40, 210], [-250, 34, 92], 50], [[470, 60, 1010], [388, 24, 890], 50], [[-300, 12, 560], [-400, 20, 576], 40]],
  3: [[[-240, 62, -190], [-326, 54, -298], 40], [[900, 130, -190], [760, 104, -330], 60], [[-520, 80, -470], [-630, 80, -580], 40]],
  4: [[[388, 40, 760], [388, 24, 930], 60], [[1180, 118, -440], [1320, 108, -560], 40], [[60, 150, 200], [120, 120, 30], 60]],
  5: [[[-1010, 44, 350], [-1100, 40, 270], 40], [[-300, 10, 640], [-400, 16, 576], 40], [[330, 26, 640], [410, 20, 738], 40]],
  6: [[[60, 120, -440], [120, 96, -560], 40], [[160, 130, -420], [130, 100, -200], 60], [[-560, 120, -470], [-610, 95, -545], 40]],
};
function flyover(day, t, dt) {
  const shots = FLYOVER[day] || FLYOVER[1], k = Math.floor(t / 4.4) % shots.length, u = (t % 4.4) / 4.4, [a, b, L] = shots[k], d = V3.norm(V3.sub(b, a)), side = V3.norm(V3.cross(d, [0, 1, 0])), eye = V3.add(V3.add(a, d, u * L * 0.5), side, (u - 0.5) * L * 0.5); eye[1] = Math.max(eye[1], floorAt(eye[0], eye[2]) + 3); movers(SC.time, eye);
  let dragon = null; if (day === 6 && RID.m.dragon) { const w = flyover.wyrm || (flyover.wyrm = new Wyrm(0)), f0 = V3.norm(V3.sub(b, eye)), r = V3.norm(V3.cross(f0, [0, 1, 0])), P = V3.add(V3.add(V3.add(eye, f0, 92), r, lerp(-52, 58, u)), [0, 1, 0], [13, 16, 12][k]); stepPuffs(dt); dragon = w.fly(dt, null, P, V3.norm(V3.add(V3.add([0, 0.05, 0], r, 1), f0, 0.35))); }
  return { eye, f: V3.norm(V3.sub(b, eye)), u: [0, 1, 0], tan: 0.72, time: SC.time, dt, dragon, fly: [], me: null, show: null, vig: 0.6, vel: V3.add([0, 0, 0], d, 12), fade: Math.min(1, u * 6, (1 - u) * 6) };
}
