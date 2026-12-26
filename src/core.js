/* ЯДРО «Метлакси»: долина, дороги, полёт, клиенты, посылки, смена, экономика, боты. Без DOM и WebGL — тот же файл гоняют sim.mjs и test.mjs.
   Координаты в метрах: x — восток, z — юг, y — вверх, вода в y = 0. Курс yaw: 0 — север, растёт по часовой. */

const CFG = {
  step: 1 / 120,       // шаг физики, с
  // полёт
  cruise: 37,          // крейсерская скорость, м/с
  boostK: 1.55,        // во сколько раз быстрее с ускорением
  slowest: 23,         // сама медленнее не летит, м/с
  slope: 13,           // прибавка скорости в пике и потеря в подъёме, м/с
  accUp: 1.15,         // как быстро набирается скорость, 1/с
  accDn: 0.75,         // как быстро теряется лишняя скорость, 1/с
  // управление: палец двигает саму метлу, у края своего хода — поворачивает; на тропе остальное делает она
  side: 4.6,           // на сколько палец сдвигает метлу вбок, м
  lift: 3.4,           // то же вверх и вниз, м
  alone: 0.4,          // без помощи тропы сдвиг меньше: главное там — поворот, доля
  rim: 0.74,           // насколько дальше края коридора можно тянуть: в этой полосе метла поворачивает, доля полуширины
  free: 0.17,          // вдали от тропы поворот начинается уже с этого отклонения, доля полуширины
  quick: 30,           // как быстро метла догоняет палец, 1/с
  fling: 42,           // быстрее этого вбок не прыгает, м/с
  home: 1.3,           // палец убран: метла ещё полсекунды держит место, потом с этой быстротой сползает на середину тропы, 1/с
  turn: 2.7,           // поворот, когда палец у самого края, рад/с
  up: 0.78,            // крутизна подъёма у края, рад
  down: 0.86,          // крутизна пике у края, рад
  nose: 13,            // как быстро нос слушается руки, 1/с
  selfLag: 5.2,        // как плавно метла сама поднимает и опускает нос: тропа, склон, кроны, 1/с
  body: 0.95,          // радиус метлы с седоками, м
  guard: 2.3,          // ниже этой высоты метла выравнивается сама, м
  roof: 330,           // потолок над долиной, м
  edge: 1820,          // от центра долины; дальше метлу мягко разворачивает, м
  // тропа ведёт
  look: 0.13,          // на сколько секунд вперёд метла смотрит на изгиб тропы
  hug: 2.4,            // как быстро возвращается на тропу, если сдвинулась, 1/с
  keen: 6.0,           // как быстро доворачивает нос по тропе, 1/с
  lean: 0.80,          // на крутом изгибе сбрасывает ход так, чтобы хватило этой доли поворота
  aidR: 75,            // до этого расстояния метла сама возвращается к тропе, если рука не против, м
  letGo: 0.28,         // сколько держать палец у края, чтобы тропа отпустила, с
  soft: 2.5,           // ближе этого до стены или столба метлу мягко отжимает вбок, м
  softV: 17,           // и с какой скоростью, м/с
  doze: 0.36,          // рука замерла, а тропа ведёт: метла задрёмывает и сбавляет эту долю скорости
  dozeT: 4.0,          // через сколько секунд начинает; за следующие три сбавляет полностью
  mine: 1.4,           // свернул с тропы нарочно — она молчит столько секунд
  goalR: 85,           // ближе этого до кольца цели метла притормаживает, если смотрит мимо, м
  goalSlow: 0.46,      // какую долю скорости сбрасывает у кольца, если смотрит совсем мимо; на крутом изгибе тропы — две трети от этого
  goalTurn: 2.3,       // и с какой скоростью сама доворачивает к нему, пока рука отдыхает, рад/с
  back: 0.8,           // тропа осталась за спиной дольше этого — прокладываем новую с нынешнего курса, с
  stray: 12,           // свернул и отлетел дальше этого — тоже новая, м
  dodge: 3.6,          // как сильно метла сама уводит от стены по курсу, рад/с
  dodgeD: 4.2,         // с какого зазора начинает уводить, м
  dodgeH: 2.3,         // то же, когда метлу двигает рука: впритирку можно
  dodgeT: 0.44,        // на сколько секунд вперёд ищет стену
  dodgeFar: 0.9,       // насколько верит дальнему взгляду (в полтора раза дальше)
  brake: 0.28,         // какую долю скорости сбрасывает перед препятствием по курсу
  brakeLag: 2.4,       // как быстро притормаживает, 1/с
  // турбо: заряды. Одно нажатие — один заряд, рывок длится сам, держать не надо
  turbo: 3,            // сколько зарядов в запасе; третий и пятый уровень прутьев дают ещё по одному
  turboT: 2.0,         // сколько длится рывок, с
  turboKick: 9,        // толчок скорости в миг нажатия, м/с
  turboTwin: 0.35,     // второе нажатие раньше этого — случайное, заряд не тратит, с
  chIdle: 0.055,       // заряд копится сам, зарядов в секунду
  chCoin: 0.008,       // за монету
  chStunt: 0.10,       // за трюк
  chMail: 0.12,        // за посылку
  // удары
  hitV: 11.5,          // удар поперёк стены сильнее этой скорости (на крейсерской; быстрее — порог выше) — столкновение, иначе скользим, м/с
  hitKeep: 0.52,       // сколько скорости остаётся после удара
  safe: 1.8,           // после удара второй подряд не засчитывается, с
  // монеты тропы
  coinGap: 11,         // шаг монет, м
  coinR: 2.5,          // с какого расстояния монета тянется к метле, м
  coinUp: 0.3,         // прибавка к этому за уровень колец, м
  waveX: 3.7,          // как далеко змейка монет уходит вбок от тропы, м
  waveY: 2.3,          // и вверх-вниз, м
  coinGap0: 17,        // шаг серебристых монет на пути к клиенту, м
  // тучки на тропе: тропа ведёт сама, а увернуться — дело руки
  cloudR: 1.75,        // радиус тучки, м
  cloudHit: 0.85,      // насколько тучка обиднее для пассажира, чем удар о столб: доля
  cloudV: 0.80,        // сколько скорости остаётся
  cloudNear: 3.4,      // прошёл ближе этого от середины тучки и не задел — трюк, м
  cloudWide: 3.5,      // на сколько змейка монет обходит тучку, м
  // трюки
  nearD: 3.3,          // «впритирку»: ближе этого до стены, м
  combo: 3.4,          // сколько живёт серия без трюков и монет, с
  // остановки
  ringR: 14,           // радиус посадки и высадки, м
  ringY: 6.5,          // высота кольца над помостом, м
  boardT: 0.95,        // посадка: пассажир летит на метлу, с
  slow: 0.42,          // замедление времени на посадке и высадке
  nextR: 560,          // следующий клиент ждёт не дальше этого от места высадки (по дороге, с поправкой на разворот), м
  dropT: 0.36,         // сколько игрового времени длится замедление высадки, с
  over: 22,            // сколько секунд сверх смены даётся довезти последнего
  // деньги
  fare0: 16,           // посадка, монет
  fareM: 0.052,        // за метр пути
  mailPay: 13,         // за посылку
  mailR: 19,           // с какого расстояния посылка сама летит в трубу или окно, м
  mailAir: 13,         // то же для ящика на шаре, м
  spill: 1.9,          // резче этого поворота русалку расплёскивает, рад/с
};
const COST = [260, 440, 680, 960, 1300]; // цена уровней 1–5 в мастерской

/* ---------- Арифметика ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), step01 = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const dirOf = (yaw, p) => [Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)];
const pickW = (rng, list) => { let s = 0; for (const [, w] of list) s += w; let r = rng() * s; for (const [v, w] of list) if ((r -= w) <= 0) return v; return list[0][0]; };

/* ---------- Земля, стены, лес ---------- */
const LAND = { near: null, N: null, kits: [], cell: 2, dens: null, dn: 0, pages: [], head: null, next: null, trees: null, tn: 0 };
function decodeHeights(buf, n, k) { // плоскости младших и старших байтов, зигзаг-остатки от предсказания слева и сверху; k — шаг высоты
  const raw = new Uint8Array(buf), N2 = n * n, q = new Uint16Array(N2);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const z = raw[i] | raw[i + N2] << 8, d = (z >> 1) ^ -(z & 1); q[i] = d + (x ? q[i - 1] : 0) + (y ? q[i - n] : 0) - (x && y ? q[i - n - 1] : 0); }
  if (k > 1) for (let i = 0; i < N2; i++) q[i] *= k;
  return q;
}
function mapAt(q, w, x, z) {
  const u = Math.max(0, Math.min(w.n - 1.001, (x / w.size + 0.5) * w.n - 0.5)), v = Math.max(0, Math.min(w.n - 1.001, (z / w.size + 0.5) * w.n - 0.5));
  const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * w.n + i, a = q[k] + (q[k + 1] - q[k]) * f, b = q[k + w.n] + (q[k + w.n + 1] - q[k + w.n]) * f;
  return w.lo + (w.hi - w.lo) * (a + (b - a) * g) / 65535;
}
const landAt = (x, z) => mapAt(LAND.near, LAND.N, x, z), floorAt = (x, z) => Math.max(0, landAt(x, z));
function setWalls(J, buf) { // сетки расстояний до зданий: int8, приращения вдоль z
  const raw = new Int8Array(buf), out = new Int8Array(raw.length); LAND.cell = J.cell; LAND.kits = [];
  for (const [name, t] of Object.entries(J.kits)) { const n = t.n[0] * t.n[1] * t.n[2]; let a = 0; for (let i = t.at; i < t.at + n; i++) { a = (a + raw[i]) << 24 >> 24; out[i] = a; } LAND.kits.push({ name, x: t.lo[0], y: t.lo[1], z: t.lo[2], nx: t.n[0], ny: t.n[1], nz: t.n[2], at: t.at, k: 1 / J.step }); }
  LAND.sdf = out;
}
let wallName = '';
function wallAt(x, y, z) { // расстояние до ближайшего здания, внутри — минус; дальше 8 м не различает
  let best = 8; wallName = ''; const c = LAND.cell, g = LAND.sdf;
  for (const k of LAND.kits) {
    const u = (x - k.x) / c, v = (y - k.y) / c, w = (z - k.z) / c; if (u < 0 || v < 0 || w < 0 || u >= k.nx - 1 || v >= k.ny - 1 || w >= k.nz - 1) continue;
    const i = u | 0, j = v | 0, l = w | 0, a = u - i, b = v - j, d = w - l, X = k.ny * k.nz, Y = k.nz, o = k.at + i * X + j * Y + l;
    const p = (g[o] * (1 - d) + g[o + 1] * d) * (1 - b) + (g[o + Y] * (1 - d) + g[o + Y + 1] * d) * b, q = (g[o + X] * (1 - d) + g[o + X + 1] * d) * (1 - b) + (g[o + X + Y] * (1 - d) + g[o + X + Y + 1] * d) * b, r = (p * (1 - a) + q * a) * k.k;
    if (r < best) { best = r; wallName = k.name; }
  }
  return best;
}
/* Места, где лес вырублен: прямоугольники вокруг построек */
const BARE = [[290, 792, 480, 990], [-352, -325, -300, -262], [-700, -640, -610, -555], [70, -608, 170, -512], [690, -372, 790, -278], [-528, 966, -396, 1052], [-276, 66, -224, 120], [-1122, 246, -1070, 306], [1240, -640, 1350, -500], [108, -365, 160, -318]];
const TREE_CELL = 6.5;
function setForest(buf, n) { const raw = new Int8Array(buf), out = new Uint8Array(raw.length); for (let y = 0, i = 0; y < n; y++) { let a = 0; for (let x = 0; x < n; x++, i++) { a = (a + raw[i]) & 255; out[i] = a; } } LAND.dens = out; LAND.dn = n; }
function plantForest() { // те же деревья видит и физика, и картинка
  const n = Math.floor(4096 / TREE_CELL), rng = mulberry32(77), page = 8, np = Math.ceil(n / page), N = LAND.dn, D = LAND.dens, lists = Array.from({ length: np * np }, () => []), near = new Uint8Array(512 * 512); let count = 0;
  for (const r of CITY.roads) for (let i = 0; i < r.n; i++) { const x = r.p[i * 3], y = r.p[i * 3 + 1], z = r.p[i * 3 + 2]; if (y - landAt(x, z) < 34) { const a = (x + 2048) >> 3, b = (z + 2048) >> 3; for (let q = -2; q <= 2; q++) for (let w = -2; w <= 2; w++) { const k = (b + q) * 512 + a + w; if (k >= 0 && k < 262144) near[k] = 1; } } }
  const free = (x, z, y, s) => { for (const b of BARE) if (x > b[0] && z > b[1] && x < b[2] && z < b[3]) return false; if (near[((z + 2048) >> 3) * 512 + ((x + 2048) >> 3)]) { const q = roadNear(x, y + 5 * s, z, 12, true); if (q && q.lat < 7.2 + 1.2 * s) return false; } return true; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.15 + rng() * 0.7) * TREE_CELL - 2048, z = (j + 0.15 + rng() * 0.7) * TREE_CELL - 2048, r = rng(), k = rng(), sp = rng(), yaw = rng(), u = Math.min(N - 1, Math.max(0, ((x / 4096 + 0.5) * N) | 0)), v = Math.min(N - 1, Math.max(0, ((z / 4096 + 0.5) * N) | 0)), d = D[v * N + u] / 255;
    if (r > d * 1.05 || d < 0.08) continue; const y = landAt(x, z); if (y < 0.8) continue;
    const s = (0.95 + 1.15 * k * k + 0.35 * d) * (y > 330 ? 0.72 : 1), kind = sp < 0.4 ? 0 : sp < 0.7 ? 1 : 2; if (!free(x, z, y, s) || wallAt(x, y + 3, z) < 3) continue;
    lists[((j / page) | 0) * np + ((i / page) | 0)].push([x, y - 0.35, z, s, kind + 4 * ((yaw * 64) | 0)]); count++;
  }
  LAND.pages = lists.filter((l) => l.length); const T = new Float32Array(count * 4), head = new Int32Array(512 * 512).fill(-1), next = new Int32Array(count); let i = 0;
  for (const l of LAND.pages) for (const t of l) { T[i * 4] = t[0]; T[i * 4 + 1] = t[1]; T[i * 4 + 2] = t[2]; T[i * 4 + 3] = t[3]; const k = ((t[2] + 2048) >> 3) * 512 + ((t[0] + 2048) >> 3); next[i] = head[k]; head[k] = i; i++; }
  LAND.trees = T; LAND.tn = count; LAND.head = head; LAND.next = next;
}
/* Верх крон вокруг точки: ниже этой высоты тропа шла бы сквозь лес */
function crownTop(x, z) { const T = LAND.trees; if (!T) return -99; let top = -99; const a = (x + 2048) >> 3, b = (z + 2048) >> 3; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const k = (b + q) * 512 + a + w; if (k < 0 || k >= 262144) continue; for (let i = LAND.head[k]; i >= 0; i = LAND.next[i]) { const o = i * 4, s = T[o + 3]; if (Math.hypot(T[o] - x, T[o + 2] - z) < 2 * s + 2.4) top = Math.max(top, T[o + 1] + 9.6 * s); } } return top; }
const TR = { d: 9, x: 0, z: 0, stem: 9, y: 0, h: 0 };
function treeAt(x, y, z) { // ближайшая крона: d < 0 — внутри; stem — до ствола
  TR.d = 9; TR.stem = 9; const T = LAND.trees, a = (x + 2048) >> 3, b = (z + 2048) >> 3;
  for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const k = (b + q) * 512 + a + w; if (k < 0 || k >= 262144) continue;
    for (let i = LAND.head[k]; i >= 0; i = LAND.next[i]) { const o = i * 4, s = T[o + 3], h = 9.6 * s, f = (y - T[o + 1]) / h; if (f > 1.15 || f < -0.2) continue; const dx = x - T[o], dz = z - T[o + 2], l = Math.sqrt(dx * dx + dz * dz), R = f < 0.10 ? 0.25 * s : 2.0 * s * Math.pow(Math.max(0, 1 - f), 0.85), d = l - R; if (d < TR.d) { TR.d = d; TR.x = dx / (l || 1); TR.z = dz / (l || 1); TR.stem = f < 0.75 ? l - 0.28 * s : 9; TR.y = T[o + 1]; TR.h = h; } } }
  return TR;
}

/* ---------- Город: стоянки, воздушные дороги, лихие места, препятствия ----------
   Точки дорог: [x, z, h] — h метров над землёй или водой; [x, z, y, 1] — высота от уровня озера */
const STOPS = [
  { id: 'yard', at: [240, 70], name: 'Ворота школы', en: 'School gates' },
  { id: 'astro', at: [180, 101, 131], name: 'Башня звездочётов', en: 'Stargazer tower' },
  { id: 'bridge', at: [142, -342], name: 'Крытый мост', en: 'Covered bridge' },
  { id: 'square', at: [396.5, 940, 13.5], name: 'Рыночная площадь', en: 'Market square' },
  { id: 'pier', at: [384, 740, 2.45], name: 'Причал с маяком', en: 'Lighthouse pier' },
  { id: 'inn', at: [352, 437.5, 82.2], name: 'Трактир «Две с половиной метлы»', en: 'The Two and a Half Brooms' },
  { id: 'abbey', at: [-476, 592], name: 'Руины аббатства', en: 'Abbey ruins' },
  { id: 'farm', at: [-452, 968], name: 'Тыквенная ферма', en: 'Pumpkin farm' },
  { id: 'arena', at: [-770, 40], name: 'Арена', en: 'Arena' },
  { id: 'mill', at: [-300, -262], name: 'Мельница', en: 'Windmill' },
  { id: 'observ', at: [-622, -572], name: 'Обсерватория', en: 'Observatory' },
  { id: 'nursery', at: [120, -560], name: 'Драконий питомник', en: 'Dragon nursery' },
  { id: 'station', at: [744, -283.5, 104.6], name: 'Вокзал', en: 'Station' },
  { id: 'bank', at: [1297, -577], name: 'Гоблинский банк', en: 'Goblin bank' },
  { id: 'hut', at: [-1082, 288], name: 'Избушка', en: 'Witch hut' },
  { id: 'post', at: [-236, 128], name: 'Совиная почта', en: 'Owl post' },
  { id: 'meadow', at: [565, -95], name: 'Дальний луг', en: 'Far Meadow' },
  { id: 'via', at: [1140, -208], name: 'Старый виадук', en: 'Old viaduct' },
];
/* Дорога: от стоянки, к стоянке, точки между ними, чем занята: [что, сколько, с какой доли пути, до какой] */
const ROADS = [
  ['yard', 'inn', [[262, 108, 72, 1], [276, 160, 46, 1], [288, 232, 16], [300, 318, 9], [340, 368, 52, 1], [354, 408, 86, 1]], [['tentacle', 3, 0.42, 0.68]]],
  ['inn', 'pier', [[352, 462, 86, 1], [356, 510, 72, 1], [364, 570, 48, 1], [384, 640, 24, 1], [392, 700, 12, 1]], [['rock', 6, 0.16, 0.80]]],
  ['pier', 'square', [[388, 772, 9.5, 1], [388, 806, 10.5, 1], [388, 850, 13.2, 1], [388, 884, 19.4, 1], [394, 914, 24, 1]], []],
  ['square', 'farm', [[388, 955, 21, 1], [386, 985, 15], [340, 1018, 14], [240, 1036, 9], [120, 1022, 8], [0, 1010, 8], [-120, 1006, 8], [-240, 1012, 8], [-340, 1000, 9], [-410, 978, 9]], [['trunk', 7, 0.20, 0.86], ['log', 4, 0.26, 0.80]]],
  ['farm', 'abbey', [[-468, 920, 6], [-486, 840, 4], [-496, 750, 4], [-504, 670, 5], [-498, 622, 13, 1]], [['column', 6, 0.28, 0.78]]],
  ['abbey', 'pier', [[-456, 583, 15.8, 1], [-420, 577, 15.6, 1], [-368, 572, 15.6, 1], [-335, 568, 15, 1], [-270, 556, 6], [-140, 560, 4], [20, 588, 4], [170, 640, 4], [300, 700, 6], [356, 728, 8]], [['column', 5, 0.12, 0.34], ['tentacle', 4, 0.42, 0.86]]],
  ['abbey', 'post', [[-456, 583, 15.8, 1], [-420, 577, 15.6, 1], [-368, 572, 15.6, 1], [-330, 562, 14, 1], [-294, 520, 6], [-272, 420, 4], [-260, 310, 4], [-246, 200, 7]], [['column', 5, 0.30, 0.72]]],
  ['post', 'yard', [[-160, 128, 13], [-90, 126, 60, 1], [-20, 121, 76, 1], [60, 118, 77, 1], [130, 118, 78, 1], [200, 108, 78, 1]], [['spire', 3, 0.10, 0.30], ['lamp', 5, 0.46, 0.92]]],
  ['post', 'arena', [[-290, 104, 9], [-400, 70, 9], [-520, 56, 9], [-620, 46, 13], [-668, 41, 28, 1], [-712, 40, 22, 1]], [['column', 8, 0.16, 0.74]]],
  ['arena', 'observ', [[-830, 40, 22, 1], [-880, 39, 27, 1], [-930, 6, 14], [-930, -110, 11], [-880, -240, 11], [-810, -360, 11], [-736, -462, 13], [-672, -532, 13]], [['spire', 8, 0.24, 0.84]]],
  ['arena', 'hut', [[-830, 40, 22, 1], [-880, 42, 27, 1], [-940, 84, 12], [-1004, 160, 9], [-1056, 236, 9]], [['trunk', 5, 0.40, 0.88], ['log', 2, 0.50, 0.80]]],
  ['observ', 'mill', [[-600, -552, 72, 1], [-588, -520, 88, 1], [-556, -474, 74, 1], [-490, -410, 14], [-410, -346, 12], [-352, -296, 14]], [['rock', 4, 0.36, 0.74]]],
  ['mill', 'bridge', [[-250, -276, 10], [-150, -296, 10], [-40, -320, 12], [60, -346, 12]], [['trunk', 5, 0.16, 0.80], ['log', 2, 0.30, 0.70]]],
  ['mill', 'meadow', [[-250, -250, 10], [-150, -236, 11], [-40, -226, 44, 1], [60, -232, 36, 1], [123, -235, 34, 1], [200, -226, 38, 1], [300, -190, 14], [400, -160, 13], [490, -124, 10]], [['spire', 6, 0.10, 0.40], ['rock', 5, 0.66, 0.90]]],
  ['bridge', 'yard', [[146, -290, 109, 1], [150, -210, 107, 1], [170, -145, 104, 1], [210, -118, 100, 1], [250, -84, 96, 1], [270, -30, 91, 1], [264, 28, 84, 1]], [['lamp', 6, 0.10, 0.86]]],
  ['bridge', 'nursery', [[150, -400, 11], [140, -470, 10], [122, -520, 92, 1]], [['spire', 4, 0.16, 0.70]]],
  ['nursery', 'station', [[118, -600, 92, 1], [150, -652, 11], [250, -664, 11], [380, -610, 11], [500, -520, 11], [600, -430, 13], [670, -350, 112, 1]], [['jet', 3, 0.17, 0.36], ['spire', 7, 0.44, 0.88]]],
  ['nursery', 'mill', [[122, -520, 92, 1], [70, -494, 11], [-40, -470, 10], [-150, -410, 10], [-240, -326, 10]], [['jet', 3, 0.10, 0.32], ['trunk', 4, 0.44, 0.86]]],
  ['station', 'via', [[790, -262, 112, 1], [870, -246, 108, 1], [980, -232, 98, 1], [1070, -216, 80, 1]], [['rock', 3, 0.40, 0.78]]],
  ['meadow', 'yard', [[500, -116, 10], [440, -84, 7], [380, -110, 34, 1], [300, -130, 74, 1], [246, -128, 90, 1], [214, -100, 91.5, 1], [199, -66, 91, 1], [198, -40, 90, 1], [198, -14, 90, 1], [198, 24, 90, 1], [204, 46, 89, 1], [222, 62, 84, 1]], [['column', 3, 0.08, 0.24], ['rock', 3, 0.28, 0.46]]],
  ['via', 'inn', [[1124, -120, 15], [1126, -20, 15], [1080, 90, 15], [1010, 210, 12], [900, 320, 5], [740, 390, 4], [580, 420, 8], [450, 440, 60, 1], [376, 448, 88, 1]], [['rope', 3, 0.12, 0.34], ['tentacle', 4, 0.54, 0.78]]],
  ['hut', 'abbey', [[-1070, 370, 9], [-1000, 470, 6], [-880, 540, 4], [-740, 582, 4], [-600, 600, 5], [-530, 598, 11, 1]], [['spout', 4, 0.26, 0.76]]],
  ['yard', 'astro', [[256, 102, 86, 1], [240, 138, 102, 1], [206, 154, 118, 1], [178, 138, 131, 1]], [['lamp', 3, 0.26, 0.76]]],
  ['astro', 'inn', [[176, 122, 134, 1], [180, 180, 112, 1], [214, 260, 72, 1], [262, 340, 58, 1], [318, 380, 72, 1], [354, 408, 87, 1]], [['rock', 4, 0.34, 0.80]]],
  ['mill', 'post', [[-296, -200, 10], [-284, -120, 10], [-262, -20, 12], [-250, 50, 21, 1], [-248, 98, 21, 1]], [['trunk', 4, 0.20, 0.80]]],
  ['mill', 'arena', [[-352, -240, 11], [-450, -180, 10], [-560, -90, 10], [-640, -4, 14], [-680, 34, 29, 1], [-716, 40, 23, 1]], [['spire', 5, 0.20, 0.72]]],
  ['farm', 'pier', [[-400, 936, 8], [-300, 880, 5], [-160, 850, 4], [0, 836, 4], [160, 806, 4], [290, 770, 5], [350, 752, 8]], [['spout', 4, 0.24, 0.78]]],
  ['via', 'bank', [[1132, -262, 82, 1], [1132, -300, 85, 1], [1138, -350, 88, 1], [1172, -420, 98, 1], [1218, -482, 104, 1], [1262, -542, 110, 1]], [['rope', 2, 0.40, 0.68], ['fall', 5, 0.34, 0.90]]],
  ['station', 'meadow', [[700, -250, 112, 1], [640, -180, 20]], []],
];
/* Лихие места: пролёт насквозь — трюк. n — ось пролёта, r — радиус */
const GATES = [
  { id: 'clock', p: [388, 20.6, 955], n: [0, 0, 1], r: 8, name: 'Сквозь часовую башню', en: 'Through the clock tower' },
  { id: 'hall', p: [198, 90, -14], n: [0, 0, 1], r: 6, name: 'По Большому залу', en: 'Down the Great Hall' },
  { id: 'arch', p: [123, 34, -235], n: [1, 0, 0], r: 6.5, name: 'Под крытым мостом', en: 'Under the covered bridge' },
  { id: 'nave', p: [-400, 15, 575], n: [0.995, 0, 0.1], r: 9, name: 'По нефу аббатства', en: 'Along the abbey nave' },
  { id: 'viaduct', p: [1131, 88, -300], n: [0, 0, 1], r: 15, name: 'Под виадуком', en: 'Under the viaduct' },
  { id: 'shed', p: [735, 104.4, -350], n: [1, 0, 0], r: 9, name: 'Сквозь депо', en: 'Through the depot' },
  { id: 'orb', p: [-610, 95.3, -545], n: [0, 0, 0], r: 11.5, name: 'Сквозь золотые кольца', en: 'Through the golden rings' },
  { id: 'dome', p: [120, 94, -532], n: [0, 0, 1], r: 12, name: 'Под рёбрами питомника', en: 'Inside the dragon dome' },
  { id: 'legs', p: [-250, 21, 92], n: [0, 0, 1], r: 9, name: 'Под совиной почтой', en: 'Under the owl post' },
  { id: 'street', p: [388, 13.5, 846], n: [0, 0, 1], r: 9, name: 'По главной улице', en: 'Down the main street' },
  { id: 'isle', p: [330, 40, 430], n: [0, 0, 0], r: 17, name: 'Под летающим трактиром', en: 'Under the floating inn' },
  { id: 'sails', p: [-324.4, 62.3, -292.2], n: [0.581, 0, 0.814], r: 18, name: 'Между крыльями мельницы', en: 'Between the mill sails' },
];
/* Куда бросать посылки: трубы, окна, балконы у дорог */
const MAIL = [[371, 26, 814], [375.6, 27, 840], [371.7, 32, 860], [405.7, 27, 823], [404.5, 27, 842], [404.2, 28, 853], [360.4, 38, 914], [417.2, 34, 900], [388, 48, 949], [410, 26, 738], [332, 107.5, 423.5], [314, 99, 436.6], [340, 95.4, 439], [92, 120, -4], [116, 118, 40], [206, 122, 78], [166, 128, 88], [234, 128, -34], [-14, 122, 12], [185, 126, 17], [-250, 47, 92], [-471, 29, 1018], [-452, 14, 992], [-322, 56, -300], [-640, 78, -596], [1316, 118, -562], [760, 128, -316], [745, 118, -315.5], [90, 98.6, -545], [-1100, 46, 270], [-438, 36, 592], [-700, 42, 90], [-840, 42, -8], [-700, 42, -8], [131, 112, -87], [109, 112, -87], [176, 124, -66]];

const CITY = { roads: [], stops: {}, props: [], grid: new Map(), mail: [], ready: false };
const PCELL = 48, pkey = (x, z) => ((x + 4096) / PCELL | 0) * 1000 + ((z + 4096) / PCELL | 0);

/* Форма препятствия: список простых тел. c — столб [x, z, r, y0, y1], s — шар [x, y, z, r], b — балка [ax, ay, az, bx, by, bz, r] */
function bodyDist(q, x, y, z) {
  if (q.t === 's') return Math.hypot(x - q.a[0], y - q.a[1], z - q.a[2]) - q.a[3];
  if (q.t === 'c') { const [cx, cz, r, y0, y1] = q.a, d = Math.hypot(x - cx, z - cz) - r, h = y > y1 ? y - y1 : y < y0 ? y0 - y : 0; return h > 0 ? Math.hypot(Math.max(d, 0), h) : d; }
  const [ax, ay, az, bx, by, bz, r] = q.a, dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r;
}
const MOVING = { tentacle: 1, spout: 1, fall: 1, jet: 1, ghost: 1 };
let propHit = null;
function propsAt(x, y, z, gone) { // до ближайшего неподвижного препятствия
  let best = 30; propHit = null; const L = CITY.grid.get(pkey(x, z)); if (!L) return best;
  for (const p of L) { if (gone && gone.has(p.id)) continue; for (const q of p.body) { const d = bodyDist(q, x, y, z); if (d < best) { best = d; propHit = p; } } }
  return best;
}
function addProp(p) {
  p.id = CITY.props.length; CITY.props.push(p); if (MOVING[p.k]) { p.body = null; return p; } let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const q of p.body) { const a = q.a, L = q.t === 'c' ? [[a[0], a[1], a[2]]] : q.t === 's' ? [[a[0], a[2], a[3]]] : [[a[0], a[2], a[6]], [a[3], a[5], a[6]]]; for (const [x, z, r] of L) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); } }
  for (let i = (x0 - 14 + 4096) / PCELL | 0; i <= ((x1 + 14 + 4096) / PCELL | 0); i++) for (let j = (z0 - 14 + 4096) / PCELL | 0; j <= ((z1 + 14 + 4096) / PCELL | 0); j++) { const k = i * 1000 + j; let L = CITY.grid.get(k); if (!L) CITY.grid.set(k, L = []); L.push(p); }
  return p;
}
/* Где сейчас движущаяся опасность: тело и заметность */
function hazard(p, t) {
  if (p.k === 'tentacle') { const up = step01(-1.2, 0.1, Math.sin(t * 0.42 + p.seed * 6.28)), top = lerp(-6, p.top, up), a = t * 1.6 + p.seed * 9, at = (h) => [p.x + 2.4 * h * h * Math.sin(a + h * 3.2) * p.r, top - 40 * (1 - h) , p.z + 2.4 * h * h * Math.cos(a * 0.8 + h * 2.6) * p.r], m = at(0.72), e = at(1), l = at(0.4); return { up, top, body: up > 0.12 ? [{ t: 'b', a: [...l, ...m, p.r * 0.85] }, { t: 'b', a: [...m, ...e, p.r * 0.5] }] : [] }; }
  if (p.k === 'spout') { const s = Math.sin(t * 0.55 + p.seed * 6.28) * 7, x = p.x + p.rx * s, z = p.z + p.rz * s; return { x, z, body: [{ t: 'c', a: [x, z, p.r, -2, 70] }] }; }
  if (p.k === 'ghost') { const s = Math.sin(t * 0.7 + p.seed * 6.28) * 8, x = p.x + p.rx * s, z = p.z + p.rz * s, y = p.y + Math.sin(t * 1.7 + p.seed * 9) * 1.2; return { x, y, z, body: [{ t: 's', a: [x, y, z, 1.2] }] }; }
  if (p.k === 'fall') { const T = 4.6, u = ((t / T + p.seed) % 1) * T, f = u - 1.4, y = f < 0 ? p.y1 : p.y1 - 9 * f * f, on = f >= 0 && y > p.gy; return { x: p.x, y, z: p.z, warn: clamp(u / 1.4, 0, 1), on, body: on ? [{ t: 's', a: [p.x, y, p.z, p.r] }] : [] }; }
  if (p.k === 'jet') { const T = 3.8, u = ((t / T + p.seed) % 1) * T, on = u > 2.3; return { warn: clamp((u - 1.3) / 1.0, 0, 1), on, k: on ? Math.sin((u - 2.3) / 1.5 * Math.PI) : 0, body: on ? [{ t: 'c', a: [p.x, p.z, p.r, p.gy - 2, p.gy + 24] }] : [] }; }
  return { body: [] };
}
/* Механизмы долины: крылья мельницы, кольца обсерватории */
const SAIL = { p: [-324.42, 62.3, -292.19], yaw: 0.62, R: 19, w: 0.42 }, ORB = { p: [-610, 95.3, -545], R: 17.5, r: 13 }, HUT = { x: -1100, z: 270, h: 8.6 }, ISLE = { x: 330, y: 82, z: 430, r: 20.5 };
function sailsAt(t) { const a0 = t * SAIL.w, c = Math.cos(SAIL.yaw), s = Math.sin(SAIL.yaw), L = []; for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2, sx = Math.sin(a), sy = Math.cos(a), m = (r, w) => { const q = sx * r + sy * w; return [SAIL.p[0] + c * q, SAIL.p[1] + sy * r - sx * w, SAIL.p[2] - s * q]; }; L.push({ t: 'b', a: [...m(4, 0.6), ...m(18.4, 0.6), 0.9] }, { t: 'b', a: [...m(4, 2), ...m(18.4, 2), 0.9] }); } return L; }
function ringBasis(t, k) { // оси двух колец: первое — нормаль Y, повёрнутая временем
  const a = t * (k ? -0.31 : 0.22) + k * 1.3, b = 0.9 + 0.35 * Math.sin(t * 0.17 + k * 2), n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return n;
}
function orbDist(x, y, z, t) { const dx = x - ORB.p[0], dy = y - ORB.p[1], dz = z - ORB.p[2], L = Math.hypot(dx, dy, dz); let d = L - 3.2; if (L > 40) return d; for (let k = 0; k < 2; k++) { const n = ringBasis(t, k), h = dx * n[0] + dy * n[1] + dz * n[2], r = Math.sqrt(Math.max(0, L * L - h * h)); d = Math.min(d, Math.hypot(r - (k ? ORB.r : ORB.R), h) - 0.95); } return d; }

/* ---------- Дороги ---------- */
const GAP = 4; // шаг точек дороги, м
function curve(C) { // сплайн Катмулла — Рома через точки, шаг GAP
  const P = [], n = C.length, at = (i) => C[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), L = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), m = Math.max(2, Math.ceil(L / 2)); for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; P.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } }
  P.push(C[n - 1].slice(0, 3)); return even(P);
}
function even(P) { // равный шаг
  const out = [P[0]]; let left = GAP; for (let i = 1; i < P.length; i++) { let a = P[i - 1]; const b = P[i]; let L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (L >= left) { const t = left / L; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; out.push(a); L -= left; left = GAP; } left -= L; } return out;
}
const PR3 = [0, 0, 0];
function solidGrad(x, y, z, f) { const e = 0.7, a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; PR3[0] = a / l; PR3[1] = b / l; PR3[2] = c / l; return PR3; }
const solidAt = (x, y, z) => Math.min(wallAt(x, y, z), propsAt(x, y, z));
function relax(P, it, from, to, keep) { // отодвигает тропу от стен, препятствий и земли, сглаживает
  const n = P.length; from = from === undefined ? 1 : Math.max(1, from); to = to === undefined ? n - 2 : Math.min(n - 2, to);
  for (let k = 0; k < it; k++) {
    for (let i = from; i <= to; i++) { const p = P[i], a = P[i - 1], b = P[i + 1], s = keep || 0.34; for (let q = 0; q < 3; q++) p[q] += ((a[q] + b[q]) / 2 - p[q]) * s; }
    for (let i = from; i <= to; i++) { const p = P[i], d = solidAt(p[0], p[1], p[2]), need = 5.8; if (d < need) { const g = solidGrad(p[0], p[1], p[2], solidAt); for (let q = 0; q < 3; q++) p[q] += g[q] * (need - d) * 0.6; } const fl = landAt(p[0], p[2]), low = fl > 0.2 ? fl + 4.2 : 3.0; if (p[1] < low) p[1] = low; }
  }
  return P;
}
function soften(P, from, to) { // разгибает слишком крутые места: радиус не меньше 35 м
  const n = P.length; from = Math.max(3, from === undefined ? 3 : from); to = Math.min(n - 4, to === undefined ? n - 4 : to);
  for (let k = 0; k < 22; k++) { let bad = 0; for (let i = from; i <= to; i++) { const a = P[i - 3], p = P[i], b = P[i + 3], ux = p[0] - a[0], uy = p[1] - a[1], uz = p[2] - a[2], vx = b[0] - p[0], vy = b[1] - p[1], vz = b[2] - p[2], c = (ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) || 1); if (c < 0.94) { bad++; for (let q = 0; q < 3; q++) { const m = (a[q] + b[q]) / 2 - p[q]; p[q] += m * 0.34; P[i - 1][q] += m * 0.20; P[i + 1][q] += m * 0.20; } } } if (!bad) break; if (k % 4 === 3) relax(P, 1, from, to, 0.05); }
  return P;
}
/* Делает из дороги линию, по которой приятно лететь: гасит короткие изломы, а отступ от препятствия растягивает на десятки метров */
function flow(P, it, from, to) {
  const n = P.length, a = Math.max(2, from || 3), b = Math.min(n - 3, to || n - 4), add = P.map(() => [0, 0, 0]); for (let k = 0; k < it; k++) { const push = k % 3 === 0;
    for (let i = a; i <= b; i++) for (let q = 0; q < 3; q++) add[i][q] = ((4 * (P[i - 1][q] + P[i + 1][q]) - P[i - 2][q] - P[i + 2][q]) / 6 - P[i][q]) * 0.55 + ((P[i - 1][q] + P[i + 1][q]) / 2 - P[i][q]) * 0.06;
    if (push) for (let i = a; i <= b; i++) { const p = P[i], d = solidAt(p[0], p[1], p[2]), miss = 5.2 - d, g = miss > 0 ? solidGrad(p[0], p[1], p[2], solidAt).slice() : null, fl = landAt(p[0], p[2]), low = (fl > 0.2 ? fl + 4.2 : 3) - p[1]; if (miss <= 0 && low <= 0) continue; for (let w = -6; w <= 6; w++) { const j = i + w; if (j < a || j > b) continue; const e = (0.5 + 0.5 * Math.cos(w / 7 * Math.PI)) * 0.42; if (g) for (let q = 0; q < 3; q++) add[j][q] += g[q] * miss * e; if (low > 0) add[j][1] += low * e; } }
    for (let i = a; i <= b; i++) for (let q = 0; q < 3; q++) P[i][q] += clamp(add[i][q], -1.2, 1.2); } return P;
}
function roadNear(x, y, z, R, flat) { // ближайшая точка сети дорог
  let best = null, bd = R; const L = CITY.rgrid.get(pkey(x, z)) || []; for (const q of L) { const r = CITY.roads[q >> 12], i = (q & 4095) * 3, dx = r.p[i] - x, dy = r.p[i + 1] - y, dz = r.p[i + 2] - z, d = flat ? Math.hypot(dx, dz) : Math.hypot(dx, dy, dz); if (d < bd) { bd = d; best = { road: q >> 12, i: q & 4095, d, lat: Math.hypot(dx, dz), dy }; } } return best;
}
const PRKIND = { // размеры препятствий: радиус, запас высоты над тропой
  column: [1.15, 7], spire: [1.7, 9], trunk: [1.35, 16], rock: [2.7, 0], lamp: [1.6, 0], tentacle: [1.15, 6], log: [0.75, 0], rope: [0.9, 0], spout: [1.35, 0], fall: [1.7, 0], jet: [1.5, 0], ghost: [1.2, 0],
};
/* Препятствия, снятые по прогону ботов (tools/cuts.mjs): стояли на слишком крутом изгибе, и метла цепляла их раз за разом */
const CUT = new Set(['3l52-','3l189-','10t95-','16s108+','3t199-','15s18+','10l84-','15s18-','10t45-','15s38-','3t199+','17t60+','4c57+','10t57-','20r34-','3l95-','20r69-','3l143-','8c34+','3t96-','8c77+','10t82-','3t144+','10l49-']);
function buildCity() {
  if (CITY.ready) return CITY; const C = CITY; C.roads = []; C.props = []; C.grid = new Map(); C.rgrid = new Map(); C.stops = {};
  for (const s of STOPS) { const y = s.at.length > 2 ? s.at[2] : floorAt(s.at[0], s.at[1]) + 0.55; C.stops[s.id] = { ...s, p: [s.at[0], y, s.at[1]], ring: [s.at[0], y + CFG.ringY, s.at[1]], roads: [] }; }
  // крупные тела, которых нет в сетках: остров трактира, избушка
  addProp({ k: 'isle', x: ISLE.x, y: ISLE.y, z: ISLE.z, r: ISLE.r, body: [{ t: 's', a: [330, 71, 430, 17] }, { t: 's', a: [330, 60, 430, 10.5] }, { t: 'c', a: [330, 430, 19, 78, 81.8] }] });
  addProp({ k: 'hut', x: HUT.x, y: 0, z: HUT.z, r: 6, body: [{ t: 's', a: [HUT.x, floorAt(HUT.x, HUT.z) + HUT.h + 3.4, HUT.z, 6.2] }, { t: 'c', a: [HUT.x, HUT.z, 3, floorAt(HUT.x, HUT.z) - 1, floorAt(HUT.x, HUT.z) + HUT.h] }] });
  const base = ROADS.map(([a, b, pts]) => { const at = (q) => [q[0], q[3] ? q[2] : floorAt(q[0], q[1]) + q[2], q[1]], S = C.stops[a].ring, E = C.stops[b].ring; return relax(curve([S, ...pts.map(at), E]), 14); });
  base.forEach((P, ri) => { // препятствия стоят на оси дороги: тропа потом их огибает
    const rng = mulberry32(900 + ri * 31), n = P.length; let flip = rng() < 0.5 ? 1 : -1, solo = -99; const plan = [];
    for (const [kind, count, f0, f1] of ROADS[ri][3]) for (let q = 0; q < count; q++) plan.push([clamp(Math.round(lerp(f0, f1, count > 1 ? (q + (rng() - 0.5) * 0.36) / (count - 1) : 0.5) * (n - 1)), 6, n - 7), kind]);
    plan.sort((p, q) => p[0] - q[0]);
    const put = (kind, i, off) => {
      const p = P[i], a = P[i - 2], b = P[i + 2], tx = b[0] - a[0], tz = b[2] - a[2], tl = Math.hypot(tx, tz) || 1, rx = -tz / tl, rz = tx / tl, [r0, over] = PRKIND[kind], x = p[0] + rx * off, z = p[2] + rz * off, r = r0 * (0.85 + 0.4 * rng()), gy = landAt(x, z), seed = rng(), o = { k: kind, x, y: p[1], z, r, gy, seed, rx, rz, road: ri, top: p[1] + over + 5 * seed };
      if (kind === 'column' || kind === 'spire' || kind === 'trunk') { if (wallAt(x, p[1], z) < 5 || gy > p[1] - 1) return; o.body = [{ t: 'c', a: [x, z, r * (kind === 'spire' ? 1.1 : 1), Math.max(gy, -3) - 1, o.top + (kind === 'trunk' ? 8 : 0)] }]; }
      else if (kind === 'rock' || kind === 'lamp') { o.y = p[1] + (rng() - 0.5) * 3; if (wallAt(x, o.y, z) < r + 3 || o.y - Math.max(gy, 0) < r + 3) return; o.body = [{ t: 's', a: [x, o.y - (kind === 'rock' ? r * 0.3 : 0), z, r * (kind === 'rock' ? 1.08 : 1)] }]; }
      else if (kind === 'log' || kind === 'rope') { const w = kind === 'log' ? 11 : 29; if (kind === 'log') o.y = Math.max(gy, 0) + 8.2 + 3 * seed; o.w = w; if (wallAt(x, o.y, z) < 8) return; o.body = [{ t: 'b', a: [x - rx * w, o.y, z - rz * w, x + rx * w, o.y, z + rz * w, kind === 'log' ? r : 1.0] }]; if (kind === 'log') for (const s of [-1, 1]) o.body.push({ t: 'c', a: [x + rx * s * (w + 0.5), z + rz * s * (w + 0.5), 1.2, gy - 2, o.y + 14] }); }
      else if (kind === 'fall') o.y1 = p[1] + 46 + 14 * seed;
      else if ((kind === 'tentacle' || kind === 'spout') && gy > -3) return;
      o.key = ri + kind[0] + i + (off > 0 ? '+' : '-'); if (CUT.has(o.key)) return; addProp(o);
    };
    for (const [i, kind] of plan) {
      const wide = kind === 'log' || kind === 'rope', twin = PRKIND[kind][0] + 6.6, pair = !wide && !MOVING[kind] && (i - solo) * GAP < 60;
      if (pair) { put(kind, i, twin + 2.4 * rng()); put(kind, i, -twin - 2.4 * rng()); } else { flip = -flip; put(kind, i, wide ? 0 : flip * (0.6 + 2.2 * rng())); solo = i; }
    }
  });
  C.roads = base.map((P, ri) => { const Q_ = even(flow(soften(relax(P, 26, 3, P.length - 4)), 150)), n = Q_.length, p = new Float32Array(n * 3); Q_.forEach((q, i) => p.set(q, i * 3)); const r = { id: ri, a: ROADS[ri][0], b: ROADS[ri][1], n, p, len: (n - 1) * GAP }; C.stops[r.a].roads.push(ri); C.stops[r.b].roads.push(ri); return r; });
  C.roads.forEach((r, ri) => { for (let i = 0; i < r.n; i++) { const x = r.p[i * 3], z = r.p[i * 3 + 2]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = pkey(x + a * PCELL, z + b * PCELL); let L = C.rgrid.get(k); if (!L) C.rgrid.set(k, L = []); L.push(ri << 12 | i); } } });
  C.mail = MAIL.map(([x, y, z], i) => ({ id: i, p: [x, y, z] })); C.ready = true; plantForest(); hangBoxes(); return C;
}
/* Почтовые ящики на воздушных шарах: висят по обе стороны дорог, в стороне от стен и крон */
function hangBoxes() {
  CITY.roads.forEach((r, ri) => { const rng = mulberry32(5200 + ri * 17); let side = rng() < 0.5 ? 1 : -1;
    for (let s = 70 + rng() * 30; s < r.len - 66; s += 76 + rng() * 32) { const i = clamp(Math.round(s / GAP), 2, r.n - 3), o = i * 3, tx = r.p[o + 6] - r.p[o - 6], tz = r.p[o + 8] - r.p[o - 4], tl = Math.hypot(tx, tz) || 1, up = (rng() - 0.35) * 5, off = 10.5 + 3 * rng();
      for (const sd of [side, -side]) { const x = r.p[o] - tz / tl * off * sd, z = r.p[o + 2] + tx / tl * off * sd, y = r.p[o + 1] + up, mid = [(x + r.p[o]) / 2, (y + r.p[o + 1]) / 2, (z + r.p[o + 2]) / 2]; if (solidAt(x, y, z) < 4.5 || solidAt(x, y + 4, z) < 3.5 || solidAt(...mid) < 3 || y < floorAt(x, z) + 6 || treeAt(x, y - 1, z).d < 2.4 || treeAt(x, y + 4, z).d < 2 || CITY.mail.some((m) => Math.hypot(m.p[0] - x, m.p[1] - y, m.p[2] - z) < 52)) continue; CITY.mail.push({ id: CITY.mail.length, p: [x, y, z], air: 1, hue: (rng() * 4) | 0, ph: rng() * 6.28 }); side = -sd; break; } } });
}
/* Расстояния по дорогам от стоянки до всех остальных */
const distCache = {};
function distFrom(id) {
  if (distCache[id]) return distCache[id]; const D = {}, via = {}, done = new Set(); for (const s of STOPS) D[s.id] = 1e9; D[id] = 0;
  for (;;) { let u = null; for (const s of STOPS) if (!done.has(s.id) && D[s.id] < 1e8 && (u === null || D[s.id] < D[u])) u = s.id; if (u === null) break; done.add(u); for (const ri of CITY.stops[u].roads) { const r = CITY.roads[ri], v = r.a === u ? r.b : r.a, d = D[u] + r.len; if (d < D[v]) { D[v] = d; via[v] = ri; } } }
  return (distCache[id] = { D, via });
}
/* Мостики: путь из дуг радиуса не меньше BEND и прямых — такой, какой метла умеет пролететь. В плане это путь Дубинса, высота плавная, над стенами и кронами он поднимается */
const BEND = 28, TAU = Math.PI * 2, mod = (a) => ((a % TAU) + TAU) % TAU;
const WORDS = [[1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1], [-1, 1, -1], [1, -1, 1]]; // 1 — влево, −1 — вправо, 0 — прямо
function dubins(x, z, yaw, X, Z, YAW, R) { // длины отрезков каждого из шести видов пути, в радиусах; null — невозможен
  const dx = (X - x) / R, dy = (z - Z) / R, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), a = mod(Math.PI / 2 - yaw - th), b = mod(Math.PI / 2 - YAW - th), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), c = Math.cos(a - b), out = [null, null, null, null, null, null]; let q, t, k;
  q = 2 + d * d - 2 * c + 2 * d * (sa - sb); if (q >= 0) { k = Math.atan2(cb - ca, d + sa - sb); out[0] = [mod(k - a), Math.sqrt(q), mod(b - k)]; }
  q = 2 + d * d - 2 * c + 2 * d * (sb - sa); if (q >= 0) { k = Math.atan2(ca - cb, d - sa + sb); out[1] = [mod(a - k), Math.sqrt(q), mod(k - b)]; }
  q = -2 + d * d + 2 * c + 2 * d * (sa + sb); if (q >= 0) { t = Math.sqrt(q); k = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, t); out[2] = [mod(k - a), t, mod(k - b)]; }
  q = -2 + d * d + 2 * c - 2 * d * (sa + sb); if (q >= 0) { t = Math.sqrt(q); k = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, t); out[3] = [mod(a - k), t, mod(b - k)]; }
  q = (6 - d * d + 2 * c + 2 * d * (sa - sb)) / 8; if (Math.abs(q) <= 1) { k = mod(TAU - Math.acos(q)); t = mod(a - Math.atan2(ca - cb, d - sa + sb) + k / 2); out[4] = [t, k, mod(a - b - t + k)]; }
  q = (6 - d * d + 2 * c + 2 * d * (sb - sa)) / 8; if (Math.abs(q) <= 1) { k = mod(TAU - Math.acos(q)); t = mod(-a - Math.atan2(ca - cb, d + sa - sb) + k / 2); out[5] = [t, k, mod(b - a - t + k)]; }
  return out;
}
const wordLen = (L) => L[0] + L[1] + L[2], wordTurn = (L, w) => (w[0] ? L[0] : 0) + (w[1] ? L[1] : 0) + (w[2] ? L[2] : 0);
/* Точки мостика от a (курс da) до b (курс db) и его цена: столкновения, крутизна, нехватка места на подъём */
function bridge(a, da, b, db, w, L) {
  const len = wordLen(L) * BEND, n = Math.max(2, Math.ceil(len / GAP)), H = [], flat = (d) => clamp(d[1] / Math.max(0.3, Math.hypot(d[0], d[2])), -0.6, 0.6) * len, m0 = flat(da), m1 = flat(db); let x = a[0], z = a[2], yaw = Math.atan2(da[0], -da[2]), bad = 0;
  const W_ = WORDS[w]; let seg = 0, left = L[0] * BEND; const go = (s) => { while (s > 1e-6) { while (left < 1e-6 && seg < 2) left = L[++seg] * BEND; const q = Math.min(s, Math.max(left, seg === 2 ? s : 0), 2), k = -W_[seg] / BEND; x += Math.sin(yaw + k * q / 2) * q; z -= Math.cos(yaw + k * q / 2) * q; yaw += k * q; left -= q; s -= q; } };
  for (let i = 0; i < n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; H.push([x, (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1, z]); go(len / n); }
  const need = new Float32Array(n + 1), up = new Float32Array(n + 1), g = GAP * 0.34; for (let i = 1; i < n; i++) { const q = H[i], fl = landAt(q[0], q[2]); let y = Math.max(q[1], fl > 0.2 ? fl + 4.2 : 3, crownTop(q[0], q[2]) + 1.6), k = 0; while (k < 16 && solidAt(q[0], y, q[2]) < 4.6) { y += 3; k++; } if (k > 15) { bad += 60; y = q[1]; } need[i] = y - q[1]; }
  for (let i = 0; i <= n; i++) for (let k = -2; k <= 2; k++) up[i] = Math.max(up[i], need[clamp(i + k, 0, n)]); for (let i = 1; i <= n; i++) up[i] = Math.max(up[i], up[i - 1] - g); for (let i = n - 1; i >= 0; i--) up[i] = Math.max(up[i], up[i + 1] - g); bad += (up[0] + up[n]) * 5;
  for (let i = 0; i <= n; i++) { const e = Math.min(i, n - i) * GAP; up[i] = Math.min(up[i], e * 0.62 * step01(0, 26, e)); } for (let k = 0; k < 7; k++) for (let i = 1, was = up[0]; i < n; i++) { const c = up[i]; up[i] = (was + 2 * c + up[i + 1]) / 4; was = c; }
  for (let i = 1; i < n; i++) { const q = H[i]; q[1] += up[i]; const d = solidAt(q[0], q[1], q[2]); bad += d < 1.6 ? 70 : d < 3.4 ? 14 : 0; bad += Math.max(0, Math.abs(q[1] - H[i - 1][1]) / GAP - 0.62) * 60; } bad += Math.max(0, Math.abs(b[1] - H[n - 1][1]) / GAP - 0.62) * 60; return { H, bad };
}
/* Стык двух дорог на стоянке: угол срезается мостиком */
const joinCache = {};
function join(A, sa, B, sb) {
  const key = A.id * 2 + (sa > 0 ? 1 : 0) + '_' + (B.id * 2 + (sb > 0 ? 1 : 0)); if (joinCache[key]) return joinCache[key]; const at = (r, s, k) => { const i = s > 0 ? k : r.n - 1 - k, o = i * 3, j = clamp(i + s * 2, 0, r.n - 1) * 3, u = clamp(i - s * 2, 0, r.n - 1) * 3, d = [0, 1, 2].map((q) => r.p[j + q] - r.p[u + q]), l = Math.hypot(...d) || 1; return { p: [r.p[o], r.p[o + 1], r.p[o + 2]], d: d.map((q) => q / l) }; };
  const L = []; for (const ca of [6, 10, 15, 22, 30]) for (const cb of [6, 10, 15, 22, 30]) { if (ca > A.n * 0.45 || cb > B.n * 0.45 || Math.abs(ca - cb) > 12) continue; const a = at(A, sa, A.n - 1 - ca), b = at(B, sb, cb); dubins(a.p[0], a.p[2], Math.atan2(a.d[0], -a.d[2]), b.p[0], b.p[2], Math.atan2(b.d[0], -b.d[2]), BEND).forEach((q, w) => { if (q) L.push({ ca, cb, a, b, w, q, cost: wordLen(q) * BEND - (ca + cb) * GAP + wordTurn(q, WORDS[w]) * 9 }); }); }
  L.sort((p, q) => p.cost - q.cost); let best = null, bc = 1e9; for (const q of L.slice(0, 40)) { if (q.cost > bc) break; const h = bridge(q.a.p, q.a.d, q.b.p, q.b.d, q.w, q.q); if (q.cost + h.bad < bc) { bc = q.cost + h.bad; best = { ca: q.ca, cb: q.cb, H: h.H }; } } return (joinCache[key] = best || { ca: 0, cb: 0, H: [] });
}
/* Где и как метла может влиться в сеть дорог: лучшие въезды для каждой дороги, стороны и первого поворота. От цели не зависит — считается один раз на место */
const WAYIN = { key: '', L: null };
function waysIn(pos, dir) {
  const key = pos.concat(dir).map((q) => q.toFixed(3)).join(); if (WAYIN.key === key) return WAYIN.L; const yaw = Math.atan2(dir[0], -dir[2]), top = new Map();
  for (const r of CITY.roads) for (let i = 2; i < r.n - 2; i += 3) { const o = i * 3, dx = r.p[o] - pos[0], dz = r.p[o + 2] - pos[2], d = Math.hypot(dx, dz); if (d > 400 || d < 16) continue; const rise = Math.max(0, Math.abs(r.p[o + 1] - pos[1]) / d - 0.5) * 160;
    for (const s of [1, -1]) { const j = (i + s * 2) * 3, u = (i - s * 2) * 3, tx = r.p[j] - r.p[u], ty = r.p[j + 1] - r.p[u + 1], tz = r.p[j + 2] - r.p[u + 2], tl = Math.hypot(tx, ty, tz) || 1, rest = (s > 0 ? r.n - 1 - i : i) * GAP, band = d < 80 ? 0 : d < 160 ? 1 : d < 260 ? 2 : 3;
      dubins(pos[0], pos[2], yaw, r.p[o], r.p[o + 2], Math.atan2(tx, -tz), BEND).forEach((L, w) => { if (!L) return; const len = wordLen(L) * BEND, cost = len * 1.1 + wordTurn(L, WORDS[w]) * 12 + rise + rest, tail = rest < 31 * GAP ? 1 : 0, k = (((r.id * 2 + (s > 0 ? 1 : 0)) * 4 + band) * 2 + tail) * 2 + (WORDS[w][0] > 0 ? 1 : 0), old = top.get(k); if (!old || cost < old.cost) top.set(k, { r, i, s, w, L, cost, end: s > 0 ? r.b : r.a, b: [r.p[o], r.p[o + 1], r.p[o + 2]], tb: [tx / tl, ty / tl, tz / tl], h: null }); }); } }
  WAYIN.key = key; return (WAYIN.L = [...top.values()]);
}
/* Тропа от метлы до стоянки: выбирает, где влиться в сеть дорог, и дальше идёт по ней; к близкой цели — напрямую */
function route(pos, dir, dest, rough) {
  const { D, via } = distFrom(dest), E = CITY.stops[dest].ring, direct = Math.hypot(E[0] - pos[0], E[1] - pos[1], E[2] - pos[2]), yaw = Math.atan2(dir[0], -dir[2]), L = [], next = (r, u) => { if (u === dest) return null; const nr = CITY.roads[via[u]], ns = nr.a === u ? 1 : -1; return { nr, ns, end: nr.a === u ? nr.b : nr.a }; };
  for (const q of waysIn(pos, dir)) { if (q.end !== dest) { const t = next(q.r, q.end), left = q.s > 0 ? q.r.n - 1 - q.i : q.i; if (left < 31 && left < join(q.r, q.s, t.nr, t.ns).ca + 1) continue; } L.push({ q, cost: q.cost + D[q.end] }); }
  if (direct < 300 || !L.length) { const to = /* вдали от всех дорог — тоже напрямую */ Math.atan2(E[0] - pos[0], -(E[2] - pos[2])); for (let k = 0; k < 8; k++) { const a = to + k * Math.PI / 4, tb = [Math.sin(a), 0, -Math.cos(a)]; dubins(pos[0], pos[2], yaw, E[0], E[2], a, BEND).forEach((W_, w) => { if (W_) L.push({ q: { w, L: W_, b: E, tb, h: null, near: 1 }, cost: wordLen(W_) * BEND * 1.1 + wordTurn(W_, WORDS[w]) * 12 + Math.max(0, Math.abs(E[1] - pos[1]) / Math.max(20, wordLen(W_) * BEND) - 0.5) * 160 }); }); } }
  L.sort((p, q) => p.cost - q.cost); let best = null, bc = 1e9, n = 0; for (const { q, cost } of L) { if (cost >= bc || n > 60) break; if (!q.h) { q.h = bridge(pos, dir, q.b, q.tb, q.w, q.L); n++; } if (cost + q.h.bad < bc) { bc = cost + q.h.bad; best = q; } }
  const P = best.h.H.map((q) => q.slice()), m = P.length; if (best.near) P.push(E.slice()); else {
    let r = best.r, s = best.s, i = best.i, u = best.end; for (;;) { const t = next(r, u), J = t && join(r, s, t.nr, t.ns), cut = J ? J.ca : 0, last = s > 0 ? r.n - 1 - cut : cut; for (; s > 0 ? i <= last : i >= last; i += s) P.push([r.p[i * 3], r.p[i * 3 + 1], r.p[i * 3 + 2]]); if (!t) break; for (const h of J.H.slice(1)) P.push(h.slice()); r = t.nr; s = t.ns; u = t.end; i = s > 0 ? J.cb : r.n - 1 - J.cb; } }
  if (!rough) flow(P, 30, 3, m + 8); const R = even(P), k = R.length, p = new Float32Array(k * 3); R.forEach((q, i) => p.set(q, i * 3)); return { p, n: k, len: (k - 1) * GAP, dest, m, turn: wordTurn(best.L, WORDS[best.w]) };
}

/* ---------- Пассажиры ----------
   k — множитель платы, mood — с каким настроением садится, hit — во сколько раз больнее удар, par — запас времени, w — вес: поворот и скорость */
const GUESTS = {
  stud: { name: 'Студентка', en: 'Student', k: 1.0, mood: 72, hit: 1, w: 1, par: 1.25 },
  gran: { name: 'Бабушка Агафья', en: 'Granny Agatha', k: 1.1, mood: 60, hit: 0.35, w: 1, par: 1.3 },          // любит лихачить: без трюков скучает
  prof: { name: 'Профессор Бородун', en: 'Professor Beardwell', k: 1.25, mood: 74, hit: 1.1, w: 1, par: 1.3 }, // ветер срывает шляпу
  gob: { name: 'Гоблин Скрипуч', en: 'Creak the Goblin', k: 1.7, mood: 66, hit: 1.1, w: 1, par: 1.02 },        // спешит, платит щедро
  troll: { name: 'Тролль Гоша', en: 'Gosha the Troll', k: 1.35, mood: 78, hit: 0.3, w: 0.8, par: 1.5 },         // тяжёлый: метла крушит препятствия
  mer: { name: 'Русалка Мила', en: 'Mila the Mermaid', k: 1.5, mood: 78, hit: 1.2, w: 0.94, par: 1.4 },         // кадка расплёскивается, вода из озера доливает
  drag: { name: 'Дракончик Уголёк', en: 'Ember the Dragon', k: 1.4, mood: 74, hit: 0.7, w: 1, par: 1.25 },     // чихает огнём: метлу бросает вперёд
};
const DAYS = [
  { id: 1, look: 'r3', name: 'Первый день', time: 135, goal: [850, 1700, 2500], start: 'yard', yaw: 2.75, who: [['stud', 5], ['gran', 3]], mail: 0, script: [['stud', 'yard', 'inn'], ['gran', 'pier', 'square']], move: { tentacle: 0.5 } },
  { id: 2, look: 'r1', name: 'Совы бастуют', time: 150, goal: [1000, 2000, 3000], start: 'post', yaw: 0.2, who: [['stud', 3], ['gran', 3], ['prof', 4]], mail: 0.5, script: [['mail', 'post', 'bridge'], ['prof']], move: { tentacle: 1 } },
  { id: 3, look: 'r2', name: 'Туман и тролли', time: 160, goal: [1250, 2600, 3900], start: 'mill', yaw: 1.57, who: [['stud', 2], ['gran', 2], ['prof', 2], ['troll', 5]], mail: 0.3, script: [['troll', 'mill', 'yard']], move: { tentacle: 1, fall: 1 } },
  { id: 4, look: 'r4', name: 'Ночная смена', time: 165, goal: [1300, 3000, 4500], start: 'bank', yaw: 3.14, who: [['stud', 1], ['gran', 2], ['prof', 2], ['troll', 2], ['gob', 5]], mail: 0.3, script: [['gob', 'bank', 'station']], move: { tentacle: 1, fall: 1, ghost: 1 } },
  { id: 5, look: 'r5', name: 'Гроза', time: 170, goal: [1600, 3400, 5300], start: 'farm', yaw: 1.05, who: [['gran', 2], ['prof', 1], ['troll', 2], ['gob', 2], ['mer', 5]], mail: 0.3, script: [['mer', 'farm', 'pier']], move: { tentacle: 1, fall: 1, spout: 1 } },
  { id: 6, look: 'r6', name: 'Драконий рассвет', time: 180, goal: [2000, 3900, 5900], start: 'nursery', yaw: 0, who: [['gran', 2], ['prof', 1], ['troll', 2], ['gob', 2], ['mer', 2], ['drag', 5]], mail: 0.25, script: [['drag', 'nursery', 'station']], move: { tentacle: 1, fall: 1, jet: 1 } },
];
const FREE = { id: 0, look: 'r3', name: 'Вольный полёт', time: 1e9, goal: [0, 0, 0], start: 'yard', yaw: 2.75, who: Object.keys(GUESTS).map((k) => [k, 2]), mail: 0.3, script: [], move: { tentacle: 1, fall: 1, jet: 1 } };

/* ---------- Смена ---------- */
function newShift(day, o) {
  buildCity(); o = o || {}; const T = day === 0 ? FREE : DAYS[clamp(day, 1, DAYS.length) - 1], rng = mulberry32((o.seed || 1) * 7919 + T.id * 131), up = (o.up || [0, 0, 0, 0, 0]).slice(), s = CITY.stops[o.start || T.start], back = dirOf(T.yaw, 0);
  const x = s.ring[0] - back[0] * (o.back || 130), z = s.ring[2] - back[2] * (o.back || 130); let y = s.ring[1] + 16; for (let k = 0; k < 30 && (wallAt(x, y, z) < 7 || y < floorAt(x, z) + 14); k++) y += 5;
  const G = { day: T, rng, up, look: o.look || T.look, t: 0, left: T.time, cash: 0, rides: [], over: false, ev: [], ev2: null, slow: 1, job: null, clients: [], trail: null, hat: null, seq: 0, gone: new Map(), combo: 0, comboT: 0, best: 0, seen: {}, coins: 0, hits: 0, stunts: 0, acc: 0, freeT: 0, idle: 0,
    b: { x, y, z, yaw: T.yaw, p: -0.04, v: CFG.cruise, w: 0, pf: 0, pe: 0, da: 0, s: 0, led: 1, push: 0, own: 0, hw: 0, touch: false, hx: 0, hy: 0, ox: 0, oy: 0, vs: 0, vu: 0, away: 0, mine: 0, turned: 0, ch: CFG.turbo, dash: 0, dashT: 0, boost: false, safe: 0, near: 0, nearT: 0, skim: 0, scrape: 0, leaf: 0, wood: 0, dive: 0, dir: back, lost: 0, ti: 0 }, haz: CITY.props.filter((p) => MOVING[p.k] && (T.move[p.k] || 0) > ((p.seed * 17.3) % 1)) };
  G.script = (o.script || T.script).slice(); fillClients(G); aim(G); return G;
}
const emit = (G, t, o) => G.ev.push({ t, ...o });
/* Кто ждёт такси. Пока везём клиента, новые собираются у места высадки: следующий всегда в нескольких секундах полёта */
function fillClients(G) {
  const want = G.day.id === 1 ? 2 : 3, b = G.b, job = G.job, T = G.trail; let at = [b.x, b.y, b.z], dir = b.dir;
  if (job) { at = CITY.stops[job.to].ring; if (T && T.n > 14) { const e = (T.n - 1) * 3, o = (T.n - 13) * 3, v = [0, 1, 2].map((q) => T.p[e + q] - T.p[o + q]), l = Math.hypot(...v) || 1; dir = v.map((q) => q / l); } }
  const far = (id) => { const p = CITY.stops[id].ring, dx = p[0] - at[0], dy = p[1] - at[1], dz = p[2] - at[2], d = Math.hypot(dx, dy, dz), c = (dx * dir[0] + dz * dir[2]) / (d || 1); return (job ? Math.min(distFrom(job.to).D[id], d * 2.2) : d * 1.15) * (1.3 - 0.3 * c) + (d < 70 ? 1500 : 0); };
  // кто остался далеко позади, уезжает на другом такси
  G.clients.sort((p, q) => far(p.stop) - far(q.stop)); if (job) G.clients = G.clients.filter((c) => far(c.stop) < 1000).slice(0, want - 1); else if (G.clients.length >= want && far(G.clients[0].stop) > CFG.nextR) G.clients.pop();
  const busy = new Set(G.clients.map((c) => c.stop)); if (job) busy.add(job.to);
  while (G.clients.length < want) {
    let who, from, to; const S = G.script.length && (G.script[0][1] || job) ? G.script.shift() : null;
    const near = STOPS.filter((s) => !busy.has(s.id)).map((s) => ({ s, d: far(s.id) })).sort((p, q) => p.d - q.d), close = G.clients.some((c) => far(c.stop) < CFG.nextR), k = close ? 1 + (G.rng() * 4 | 0) : near[1].d < CFG.nextR && G.rng() < 0.35 ? 1 : 0;
    if (S) [who, from, to] = S; if (from && busy.has(from)) continue; if (!from) from = near[Math.min(near.length - 1, S ? 0 : k)].s.id; if (!who) who = G.rng() < G.day.mail && !G.clients.some((c) => c.who === 'mail') && !(job && job.who === 'mail') ? 'mail' : pickW(G.rng, G.day.who);
    if (!to) { const { D } = distFrom(from), L = STOPS.filter((s) => D[s.id] > 380 && D[s.id] < (who === 'mail' ? 1500 : 1250)).map((s) => [s.id, who === 'mail' ? 0.2 + mailOn(from, s.id).length ** 2 : 1]); if (!L.length) { busy.add(from); continue; } to = pickW(G.rng, L); }
    const len = distFrom(from).D[to], c = { id: ++G.seq, who, stop: from, to, len, fix: !!(S && S[2]), pay: Math.round(who === 'mail' ? CFG.mailPay * Math.min(5, mailOn(from, to).length) : (CFG.fare0 + CFG.fareM * len) * GUESTS[who].k) }; G.clients.push(c); busy.add(from); emit(G, 'client', { id: c.id });
  }
}
const mailCache = {};
function mailOn(a, b) { // куда по пути заносить посылки
  const key = a + b; if (mailCache[key]) return mailCache[key]; const { via } = distFrom(b), out = []; let u = a, s = 0; const used = new Set();
  while (u !== b) { const r = CITY.roads[via[u]], f = r.a === u; for (const m of CITY.mail) { if (used.has(m.id)) continue; let bd = 1e9, bi = 0; for (let i = 0; i < r.n; i += 2) { const d = Math.hypot(r.p[i * 3] - m.p[0], r.p[i * 3 + 1] - m.p[1], r.p[i * 3 + 2] - m.p[2]); if (d < bd) { bd = d; bi = i; } } if (bd < CFG.mailR - 2) { used.add(m.id); out.push({ m, s: s + (f ? bi : r.n - 1 - bi) * GAP }); } } s += r.len; u = f ? r.b : r.a; }
  out.sort((p, q) => p.s - q.s); const L = []; for (const q of out) if (!L.length || q.s - L[L.length - 1].s > 34) L.push(q); return (mailCache[key] = L);
}
/* Почтовая тропа: у каждого ящика подходит к нему на пять метров */
function weave(T, drops) {
  const P = []; for (let i = 0; i < T.n; i++) P.push([T.p[i * 3], T.p[i * 3 + 1], T.p[i * 3 + 2]]);
  for (const q of drops) { if (q.done || !q.m.air) continue; const m = q.m.p; let bi = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]); if (d < bd) { bd = d; bi = i; } }); if (bd > 28 || bi < 9) continue; const k = 1 - 4.8 / bd; if (k <= 0) continue; const v = [0, 1, 2].map((c) => (m[c] - P[bi][c]) * k); for (let w = -13; w <= 13; w++) { const p = P[bi + w]; if (!p || bi + w < 3 || bi + w > P.length - 4) continue; const e = 0.5 + 0.5 * Math.cos(w / 14 * Math.PI); for (let c = 0; c < 3; c++) p[c] += v[c] * e; } relax(P, 2, Math.max(3, bi - 14), Math.min(P.length - 4, bi + 14), 0.1); }
  const R = even(P), p = new Float32Array(R.length * 3); R.forEach((q, i) => p.set(q, i * 3)); return { ...T, p, n: R.length, len: (R.length - 1) * GAP };
}
/* Что разложено на тропе. Тучки стоят поперёк, монеты огибают их змейкой: палец тянется за монетами и заодно уворачивается. Между тучками монеты идут вдоль края, волной, горкой, штопором, а у столбов и скал прижимаются к ним — это «впритирку» */
const SKY = [0, 190, 150, 130, 115, 105, 95]; // через сколько метров тучка, по сменам; в вольном полёте — 170
const FORMS = [ // ряд тучек [вбок, вверх] и куда уходят монеты: 1 — туда же, куда отражён ряд
  { c: [[0, 0]], go: [1, 0] }, { c: [[0, 0], [-3.4, 0.5]], go: [1, 0] }, { c: [[-2.4, 0]], go: [0.8, 0] }, { c: [[0, 0], [-3.4, 0.3], [3.4, -0.3]], go: [0, 1] }, { c: [[0, 0.4], [-3.2, -1.2]], go: [1, 0.3] }, { c: [[-3.9, 0], [3.9, 0]], go: [0, 0] },
];
function strew(G, T, gold) {
  const R = G.rng, gap = gold ? CFG.coinGap : CFG.coinGap0, end = T.len - 14, first = !G.rides.length && G.day.id === 1, L = [], X = CFG.waveX * (first ? 0.75 : 1), Y = CFG.waveY * (first ? 0.75 : 1), wide = SKY[G.day.id] || 170; T.coins = []; T.clouds = [];
  for (let s = 0, was = -1; s < end;) { const len = 70 + 44 * R(); let k = (R() * 4) | 0; if (k === was) k = (k + 1) % 4; was = k; const sd = R() < 0.5 ? -1 : 1; L.push({ s, f: [() => [sd * X, 0], (t) => [sd * X * Math.cos(t / 96 * TAU), 0], (t) => [sd * X * 0.55, Y * Math.sin(Math.min(1, t / len) * Math.PI)], (t) => [sd * X * 0.9 * Math.cos(t / 104 * TAU), Y * Math.sin(t / 104 * TAU)]][k] }); s += len; }
  const close = [], turn = (i) => { const a = Math.max(0, i - 4) * 3, b = i * 3, c = Math.min(T.n - 1, i + 4) * 3; return Math.abs(wrap(Math.atan2(T.p[c] - T.p[b], -(T.p[c + 2] - T.p[b + 2])) - Math.atan2(T.p[b] - T.p[a], -(T.p[b + 2] - T.p[a + 2])))); };
  for (let i = 6; i < T.n - 6; i++) { const o = i * 3, d = propsAt(T.p[o], T.p[o + 1], T.p[o + 2]), q = propHit; if (d < 9 && d > 1.5 && q && 'column spire trunk rock lamp'.includes(q.k)) { const c = close[close.length - 1]; if (!c || c.id !== q.id) close.push({ id: q.id, i, d, x: q.x, z: q.z }); else if (d < c.d) { c.d = d; c.i = i; } } } // мимо каких столбов идёт тропа
  const at = (s, l, u) => { const p = along(T, s); return [p.x - p.tz * l, p.y + u, p.z + p.tx * l]; }, room = (q, r) => solidAt(q[0], q[1], q[2]) > r && treeAt(q[0], q[1], q[2]).d > 1.1 && q[1] > floorAt(q[0], q[2]) + 2.4, rows = [];
  for (let s = (first ? 210 : 95) + wide * 0.5 * R(); s < end - 55; s += wide * (0.8 + 0.4 * R())) { const i = Math.round(s / GAP), F = FORMS[(R() * (G.day.id === 1 ? 3 : FORMS.length)) | 0], side = R() < 0.5 ? -1 : 1; if (turn(i) > 0.34 || close.some((c) => Math.abs(c.i - i) < 11) || (gold && G.job && G.job.drops && G.job.drops.some((q) => Math.abs(q.ti - i) < 6))) continue; // на крутом повороте, у столба и у почтового ящика тучек нет
    const go = [F.go[0] * side * CFG.cloudWide, F.go[1] * CFG.cloudWide * 0.86], C_ = F.c.map(([l, u]) => at(s, l * side, u)); if (!room(at(s, go[0], go[1]), 2.8) || !C_.every((q) => solidAt(q[0], q[1], q[2]) > 2.2)) continue; rows.push({ s, go }); C_.forEach((q, k) => T.clouds.push({ x: q[0], y: q[1], z: q[2], s, r: CFG.cloudR, seed: R(), hit: 0, k })); }
  for (let s = gold ? 26 : 34, k = 0, n = 0, m = 0; s < end; s += gap, k++) {
    while (n < L.length - 1 && L[n + 1].s <= s) n++; let [l, u] = L[n].f(s - L[n].s); if (n) { const w = step01(0, 30, s - L[n].s), q = L[n - 1].f(s - L[n - 1].s); l = lerp(q[0], l, w); u = lerp(q[1], u, w); }
    for (const c of close) { const ds = Math.abs(s - c.i * GAP); if (ds > 20) continue; const p = along(T, s), sd = (c.x - p.x) * -p.tz + (c.z - p.z) * p.tx > 0 ? 1 : -1, w = 0.5 + 0.5 * Math.cos(ds / 20 * Math.PI); l = lerp(l, sd * clamp(c.d - 2.9, -4, 4), w); u *= 1 - w; }
    while (m < rows.length - 1 && rows[m + 1].s - s < s - rows[m].s) m++; if (rows.length) { const w = step01(44, 13, Math.abs(s - rows[m].s)); l = lerp(l, rows[m].go[0], w); u = lerp(u, rows[m].go[1], w); }
    const out = clamp(Math.min((end - s) / 60, (s - 10) / 30), 0, 1); l *= out; u *= out; let q = at(s, l, u); for (let i = 0; i < 5 && !room(q, 2.6); i++) { l *= i > 3 ? 0 : 0.62; u *= i > 3 ? 0 : 0.62; q = at(s, l, u); }
    T.coins.push({ x: q[0], y: q[1], z: q[2], s, l, u, got: 0, v: gold && k % 9 === 8 ? 5 : 1 });
  }
}
/* Куда ведёт тропа: пассажир — к его цели, иначе к ближайшему клиенту. there — только что свернул: важнее, куда смотрит метла */
function aim(G, id, there) {
  const b = G.b; let to = null, kind = 'gold'; if (G.job) to = G.job.to; else { let bd = 1e9; for (const c of G.clients) { const p = CITY.stops[c.stop].ring, dx = p[0] - b.x, dy = p[1] - b.y, dz = p[2] - b.z, d = Math.hypot(dx, dy, dz), q = (dx * b.dir[0] + dz * b.dir[2]) / (d || 1), k = d * (there ? 2.2 - 1.2 * q : 1.4 - 0.4 * q); if (id === c.id || (id === undefined && k < bd)) { bd = k; to = c.stop; G.goal = c.id; } } kind = 'silver'; }
  if (!to) { G.trail = null; return; } let T = route([b.x, b.y, b.z], b.dir, to); if (G.job) { const j = G.job; if (!j.drops) j.drops = mailFor(j, T); if (j.who === 'mail') T = weave(T, j.drops); for (const q of j.drops) if (!q.done) q.ti = nearest(T, q.m.p).i; } T.kind = kind; T.i = 0; T.ci = 0; strew(G, T, kind === 'gold');
  G.trail = T; b.ti = 0; b.s = 0; b.lost = 0; b.turned = 0; emit(G, 'trail', { kind });
}
/* Турбо: нажал — заряд ушёл, метлу толкнуло, рывок длится сам. Нажал ещё раз — рывок продлился вторым зарядом */
const chargesOf = (up) => CFG.turbo + (up[1] > 2 ? 1 : 0) + (up[1] > 4 ? 1 : 0), turboTime = (up) => CFG.turboT * (1 + 0.06 * up[1]);
function charge(G, k) { const b = G.b, was = b.ch | 0; b.ch = Math.min(chargesOf(G.up), b.ch + k); if ((b.ch | 0) > was) emit(G, 'charge', { n: b.ch | 0 }); }
function turbo(G) {
  const b = G.b; if (G.over || (b.dash > 0 && b.dashT < CFG.turboTwin)) return false; if (b.ch < 1) { emit(G, 'empty'); return false; }
  b.ch -= 1; b.dash = Math.min(b.dash, turboTime(G.up)) + turboTime(G.up); b.dashT = 0; b.v += CFG.turboKick; G.dashes = (G.dashes || 0) + 1; emit(G, 'turbo', { n: b.ch | 0 }); return true;
}
/* Трюк: чем длиннее серия, тем дороже */
function stunt(G, kind, base, o) {
  const j = G.job, g = j && GUESTS[j.who]; G.combo++; G.comboT = CFG.combo; G.best = Math.max(G.best, G.combo); G.stunts++; const v = Math.round(base * (1 + 0.12 * Math.min(G.combo - 1, 12)) * (j && j.who === 'gran' ? 1.5 : 1)); G.cash += v; if (j) { j.tips += v; j.stunts++; j.mood = clamp(j.mood + (j.who === 'gran' ? 15 : j.who === 'prof' ? 2 : 5), 0, 100); j.calm = 0; } charge(G, CFG.chStunt); emit(G, 'stunt', { kind, v, n: G.combo, ...o });
}
function hurt(G, by, k) { // удар: настроение, серия, скорость
  const j = G.job, b = G.b; if (b.safe > 0) return; b.safe = CFG.safe; G.hits++; G.combo = 0; if (j) { j.hits++; j.mood = clamp(j.mood - (j.who === 'mail' ? 0 : 17 * GUESTS[j.who].hit * (k || 1) * (1 - 0.09 * G.up[4])), 0, 100); } emit(G, 'hit', { by });
}

const narrow = (b) => { for (const q of GATES) if (Math.abs(q.p[0] - b.x) < 52 && Math.abs(q.p[2] - b.z) < 52 && Math.abs(q.p[1] - b.y) < 24 && Math.hypot(q.p[0] - b.x, q.p[2] - b.z) < 52) return true; return false; }; // у лихих мест помощь держит крепче

/* ---------- Рука ----------
   Место метлы поперёк тропы — hx, hy: 0 — середина, ±1 — край коридора. Палец двигает его напрямую: inp.dx, inp.dy — сдвиг за кадр; курсор мыши задаёт сразу: inp.x, inp.y.
   Дальше края, до 1 + rim, метла поворачивает: чуть нажал — чуть, до упора — круто. Палец убран (touch нет) — метла остаётся, где была, и не спеша сползает на середину.
   Считается раз в кадр, а не раз в шаг физики: на экране метла едет ровно вместе с пальцем */
const weightOf = (G) => { const g = G.job && G.job.who !== 'mail' ? GUESTS[G.job.who] : null; return g ? 1 - (1 - g.w) * (1 - 0.1 * G.up[0]) : 1; }, nimble = (G) => (1 + 0.07 * G.up[3]) * weightOf(G);
function swerve(G, inp, dt) {
  const b = G.b, M = 1 + CFG.rim, k = 1 - Math.exp(-dt * CFG.quick * nimble(G)), cap = CFG.fling * dt, was = [b.hx, b.hy]; b.touch = !!inp.touch; b.away = b.touch ? 0 : b.away + dt;
  b.hx = clamp(inp.x === undefined ? b.hx + (inp.dx || 0) : inp.x, -M, M); b.hy = clamp(inp.y === undefined ? b.hy + (inp.dy || 0) : inp.y, -M, M);
  b.room = inp.hold ? 1 : CFG.alone; b.still = Math.abs(b.hx - was[0]) + Math.abs(b.hy - was[1]) > 0.012 || inp.turbo ? 0 : (b.still || 0) + dt;
  if (!b.touch) { b.hx = clamp(b.hx, -1, 1); b.hy = clamp(b.hy, -1, 1); const q = Math.exp(-dt * CFG.home * step01(0.5, 1.2, b.away)), r = b.led < 0.5 ? Math.exp(-dt * 14) : 1; b.hx *= q * r; b.hy *= q * r; b.ox *= r; b.oy *= r; } // в чистом небе коридора нет: отпустил — летит прямо, и отсчёт начинается заново
  let dx = clamp((clamp(b.hx, -1, 1) * CFG.side * b.room - b.ox) * k, -cap, cap), dy = clamp((clamp(b.hy, -1, 1) * CFG.lift * b.room - b.oy) * k, -cap, cap); const [ex, ey] = cushion(G, dt); dx += ex; dy += ey;
  if (dx || dy) { const m = shove(G, dx, dy); b.ox += m[0]; b.oy += m[1]; dx = m[0]; dy = m[1]; } b.vs = dx / Math.max(dt, 0.004); b.vu = dy / Math.max(dt, 0.004);
}
/* Подушка: у стены или столба метлу мягко отжимает вбок, поэтому «впритирку» выходит само, а удар — только в лоб */
function cushion(G, dt) {
  const b = G.b, heavy = G.job && G.job.who === 'troll', f = (x, y, z) => Math.min(wallAt(x, y, z), heavy ? 9 : propsAt(x, y, z, G.gone)), c = Math.cos(b.yaw), s = Math.sin(b.yaw); let X = 0, Y = 0;
  for (const t of [0, 0.10, 0.20, 0.32]) { const L = b.v * t, x = b.x + b.dir[0] * L, y = b.y + b.dir[1] * L, z = b.z + b.dir[2] * L, d = f(x, y, z); if (d >= CFG.soft) continue; const n = solidGrad(x, y, z, f), q = Math.min(1, (CFG.soft - d) / (CFG.soft - CFG.body)) * (1 - t); let sd = n[0] * c + n[2] * s, up = n[1]; if (Math.abs(sd) < 0.3 && Math.abs(up) < 0.3) sd = sd < 0 ? -1 : 1; if (Math.abs(sd * q) > Math.abs(X)) X = sd * q; if (Math.abs(up * q) > Math.abs(Y)) Y = up * q; }
  const v = CFG.softV * Math.max(1, b.v / CFG.cruise) * dt; return [X * v, Y * v * 0.7];
}
/* Сдвинуть метлу рукой: в стену не вдавить, проскользит вдоль */
function shove(G, dx, dy) {
  const b = G.b, c = Math.cos(b.yaw), s = Math.sin(b.yaw), heavy = G.job && G.job.who === 'troll', f = (x, y, z) => Math.min(wallAt(x, y, z), heavy ? 9 : propsAt(x, y, z, G.gone)), keep = CFG.body + 0.35; let vx = c * dx, vy = dy, vz = s * dx;
  const d = f(b.x + vx, b.y + vy, b.z + vz); if (d < keep) { const n = solidGrad(b.x + vx, b.y + vy, b.z + vz, f), vn = vx * n[0] + vy * n[1] + vz * n[2]; if (vn < 0) { const q = vn * Math.min(1, (keep - d) / -vn); vx -= n[0] * q; vy -= n[1] * q; vz -= n[2] * q; } }
  const low = Math.max(floorAt(b.x + vx, b.z + vz), 0) + 1.7; if (vy < 0 && b.y + vy < low) vy = Math.min(0, Math.max(vy, low - b.y)); b.x += vx; b.y += vy; b.z += vz; return [vx * c + vz * s, vy];
}
/* Место на тропе в s метрах от её начала и куда она там идёт */
const AT = { x: 0, y: 0, z: 0, tx: 0, tz: -1 };
function along(T, s) { const q = clamp(s / GAP, 0, T.n - 1.001), i = q | 0, f = q - i, o = i * 3, p = T.p, a = Math.max(0, i - 1) * 3, c = Math.min(T.n - 1, i + 2) * 3, tx = p[c] - p[a], tz = p[c + 2] - p[a + 2], l = Math.hypot(tx, tz) || 1; AT.x = p[o] + (p[o + 3] - p[o]) * f; AT.y = p[o + 1] + (p[o + 4] - p[o + 1]) * f; AT.z = p[o + 2] + (p[o + 5] - p[o + 2]) * f; AT.tx = tx / l; AT.tz = tz / l; return AT; }

/* Один шаг физики */
function step(G, inp, dt) {
  const b = G.b, U = G.up, j = G.job, load = weightOf(G), T = G.trail, hold = inp.hold ? 1 : 0, rt = dt / Math.max(0.35, G.slow), agile = nimble(G), most = CFG.turn * agile; G.t += dt; // rt — настоящее время: в замедлении метла слушается руки так же быстро
  b.mine = Math.max(0, b.mine - rt); let aw = 0, ap = 0, led = 0, bend = 0;
  if (T) { // где мы на тропе и какой дугой лететь к точке впереди. Сдвиг рукой тропа уважает: ведёт рядом с собой, а не по оси
    let bi = b.ti, bd = 1e9; for (let i = Math.max(0, b.ti - 4); i < Math.min(T.n, b.ti + 14); i++) { const o = i * 3, d = (T.p[o] - b.x) ** 2 + (T.p[o + 1] - b.y) ** 2 + (T.p[o + 2] - b.z) ** 2; if (d < bd) { bd = d; bi = i; } } b.ti = bi; bd = Math.sqrt(bd); b.off = bd;
    const o = bi * 3, i0 = Math.max(0, bi - 1) * 3, i1 = Math.min(T.n - 1, bi + 1) * 3, tx = T.p[i1] - T.p[i0], ty = T.p[i1 + 1] - T.p[i0 + 1], tz = T.p[i1 + 2] - T.p[i0 + 2], ds = clamp(((b.x - T.p[o]) * tx + (b.y - T.p[o + 1]) * ty + (b.z - T.p[o + 2]) * tz) / (Math.hypot(tx, ty, tz) || 1), -GAP, GAP); b.s = bi * GAP + ds;
    // курс: вдоль тропы там, где метла окажется через look, плюс доворот к ней, если сдвинулась; кривизна тропы сразу идёт в поворот, поэтому углы не срезаются
    const v = Math.max(20, b.v), sf = b.s + v * CFG.look, ya = (s) => { const q = along(T, s); return Math.atan2(q.tx, -q.tz); }, y0 = ya(sf), y1 = ya(sf - 9), y2 = ya(sf + 9), q = along(T, b.s), ex = (b.x - q.x) * -q.tz + (b.z - q.z) * q.tx - b.ox, slope = Math.atan2(along(T, sf + v * 0.12 + 6).y - along(T, sf + v * 0.12 - 6).y, 12), ey = b.y - along(T, b.s).y - b.oy;
    const da = wrap(y0 - Math.atan(CFG.hug * ex / v) - b.yaw), k = wrap(y2 - y1) / 18; b.da = da; led = hold * step01(CFG.aidR, CFG.aidR * 0.6, bd) * step01(2.6, 1.6, Math.abs(da)) * (1 - step01(0, 0.4, b.mine));
    aw = clamp(v * k * step01(26, 7, Math.abs(ex)) + da * CFG.keen, -most, most); ap = slope - Math.atan(CFG.hug * ey / v); { let c = 0; for (let t = 0.12; t < 0.75; t += 0.13) c = Math.max(c, Math.abs(wrap(ya(b.s + v * t + 8) - ya(b.s + v * t - 8))) / 16); bend = clamp(1 - CFG.lean * most / Math.max(1e-4, c * v), 0, 0.6) * led; }
    const past = bd > 20 && Math.abs(da) > 1.25, busy = b.own > 0.5; b.lost = bd > 85 || past ? b.lost + dt * (past ? 2.2 / CFG.back : 1) * (busy ? 0.35 : 1) : Math.max(0, b.lost - dt * 2); if (busy && b.mine > 0) b.turned = 1;
    if (b.lost > 2.2) aim(G, undefined, true); else if (b.turned && !b.mine && !busy) { b.turned = 0; if (bd > CFG.stray || Math.abs(da) > 0.6) aim(G, undefined, true); } // свернул нарочно — тропа начинается заново, с нового курса
  }
  // у кольца цели: смотрим мимо — притормозить и довернуть, а не кружить вокруг
  let miss = 0; if (T && !(j && j.st === 'board')) { const q = CITY.stops[T.dest].ring, dx = q[0] - b.x, dy = q[1] - b.y, dz = q[2] - b.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy); if (d < CFG.goalR) { const da = wrap(Math.atan2(dx, -dz) - b.yaw), near = step01(CFG.goalR, 50, d) * step01(0.35, 1.1, Math.abs(da)); miss = near; if (hold && !b.mine) { aw = lerp(aw, clamp(da * 3, -CFG.goalTurn, CFG.goalTurn), near); ap = lerp(ap, Math.atan2(dy, dh || 1), near); led = Math.max(led, near); } } }
  b.led += (led - b.led) * Math.min(1, rt * 8);
  // рука: внутри коридора только сдвигает метлу, за его краем поворачивает и, если подержать, отбирает руль у тропы
  const M = 1 + CFG.rim, dead = lerp(CFG.free, 1, b.led), ax = b.touch ? Math.abs(b.hx) : 0, ay = b.touch ? Math.abs(b.hy) : 0, press = (a) => { const q = clamp((a - dead) / (M - dead), 0, 1); return q * (0.35 + 0.65 * q); }, hw = Math.sign(b.hx) * press(ax) * most * lerp(1, rt / dt, 0.6), hp = Math.sign(b.hy) * press(ay), ph = hp * (hp > 0 ? CFG.up : CFG.down);
  b.push = Math.max(ax, ay) > dead ? Math.min(1, b.push + rt / CFG.letGo) : Math.max(0, b.push - rt * 6); const loose = Math.max(1 - b.led, b.push * b.push), over = (a) => step01(dead, dead + 0.7 * (M - dead), a) * loose, kx = over(ax), ky = over(ay), tw = aw * led;
  b.own = Math.max(kx, ky); b.hw = hw; if (T && hold && ((kx > 0.5 && hw * b.da < 0 && Math.abs(b.da) > 0.4) || (b.own > 0.5 && b.off > CFG.stray))) { if (!b.mine) emit(G, 'loose'); b.mine = CFG.mine; }
  // увод от стены по курсу: чаще проскочишь впритирку, чем врежешься. Пока метлу двигает рука, он терпеливее
  const D = lerp(CFG.dodgeD, CFG.dodgeH, step01(0.08, 0.35, Math.max(Math.abs(b.hx), Math.abs(b.hy)))); let dw = 0, dp = 0, slow = 0; { const heavy = j && j.who === 'troll', L = b.v * CFG.dodgeT, f = (x, y, z) => Math.min(wallAt(x, y, z), heavy ? 9 : propsAt(x, y, z, G.gone)), R = [Math.cos(b.yaw), 0, Math.sin(b.yaw)];
    for (const k of [0.5, 1, 1.5]) { const F = dirOf(b.yaw + b.w * CFG.dodgeT * k * 0.5, b.p), x = b.x + F[0] * L * k, y = b.y + F[1] * L * k, z = b.z + F[2] * L * k, d = f(x, y, z); if (d < D) { const n = solidGrad(x, y, z, f), q = Math.min(1.3, (D - d) / D) * (k > 1 ? CFG.dodgeFar : 1); slow = Math.max(slow, Math.min(1, q)); let sd = n[0] * R[0] + n[2] * R[2], up = n[1]; if (Math.abs(sd) < 0.35 && Math.abs(up) < 0.45) { const a = f(x + R[0] * 7, y, z + R[2] * 7), c = f(x - R[0] * 7, y, z - R[2] * 7), u = f(x, y + 7, z); if (u > a && u > c) up = 1; else sd = a > c ? 1 : -1; } if (Math.abs(sd) * q > Math.abs(dw)) dw = sd * q; if (Math.abs(up) * q > Math.abs(dp)) dp = up * q; }
      const t = treeAt(x, y, z); if (t.d < 0.8 && t.stem < 3.4) { const sd = t.x * R[0] + t.z * R[2], q = 0.75 * (0.8 - t.d) / 2; if (Math.abs(q) > Math.abs(dw)) dw = (sd >= 0 ? 1 : -1) * Math.min(1, q); } } }
  if (hw * dw < 0) dw *= 1 - 0.6 * Math.min(1, Math.abs(hw) / 1.2);
  const w = hw * tw > 0 ? Math.sign(hw) * Math.max(Math.abs(hw), Math.abs(tw)) : hw + tw * (1 - kx); b.w += (clamp(w + dw * CFG.dodge, -most * 1.5, most * 1.5) - b.w) * Math.min(1, rt * 20); b.yaw = wrap(b.yaw + b.w * dt);
  // тангаж: pf — рука, быстро; pe — тропа, склон и кроны, плавно
  b.pf += (ph - b.pf) * Math.min(1, rt * CFG.nose * agile); let want = ph + clamp(ap, -0.75, 0.75) * led * (1 - ky) + dp * 0.8 + 0.55 * b.wood * (1 - clamp(-ph / 0.5, 0, 1)); if (b.y > CFG.roof) want = Math.min(want, -0.12 * (b.y - CFG.roof) / 20);
  for (const s of [0.35, 0.8]) { const L = b.v * s, cx = b.x + b.dir[0] * L, cz = b.z + b.dir[2] * L, c = b.y - floorAt(cx, cz) - CFG.guard, slope = -c / Math.max(L, 6); if (slope > Math.tan(want)) want = Math.max(want, Math.atan(slope)); } want = Math.min(want, 1.15); { const e = want - ph; b.pe += (e - b.pe) * Math.min(1, dt * CFG.selfLag * (e > b.pe ? 1.5 : 1)); b.p = clamp(b.pf + b.pe, -1.1, 1.15); }
  const far = Math.hypot(b.x, b.z); if (far > CFG.edge) { const da = wrap(Math.atan2(-b.x, b.z) - b.yaw); b.yaw = wrap(b.yaw + clamp(da, -1, 1) * dt * clamp((far - CFG.edge) / 60, 0, 2.2)); }
  // скорость
  b.dash = Math.max(0, b.dash - dt); b.dashT += rt; b.boost = b.dash > 0 || b.sneeze > 0; charge(G, CFG.chIdle * dt);
  const cr = CFG.cruise * (1 + 0.05 * U[0]) * (0.86 + 0.14 * load), va = cr * (1 - CFG.brake * slow) * (1 - CFG.goalSlow * miss) * (1 - bend) * (1 - CFG.doze * step01(CFG.dozeT, CFG.dozeT + 3, b.still || 0) * b.led * (1 - b.own)) * (b.boost ? CFG.boostK * (1 + 0.035 * U[1]) : 1) - Math.sin(b.p) * CFG.slope - Math.min(3, Math.abs(b.w)) * 1.3, vt = Math.max(CFG.slowest, va); b.v += (vt - b.v) * Math.min(1, dt * (vt > b.v ? CFG.accUp * (b.boost ? 2.6 : 1) : lerp(CFG.accDn, CFG.brakeLag, Math.max(slow, miss, step01(0, 0.12, bend))))); b.sneeze = Math.max(0, (b.sneeze || 0) - dt);
  b.dir = dirOf(b.yaw, b.p); b.x += b.dir[0] * b.v * dt; b.y += b.dir[1] * b.v * dt; b.z += b.dir[2] * b.v * dt; b.safe = Math.max(0, b.safe - dt);
  touch(G, dt); hazards(G, dt); world(G, dt); jobs(G, dt);
  // серия, время, дорожка опыта
  if (G.combo && (G.comboT -= dt) <= 0) { if (G.combo > 2) emit(G, 'chain', { n: G.combo }); G.combo = 0; }
  if (!(j && j.st === 'board')) G.left -= dt; if (G.left <= 0 && !G.over) { if (!G.job || G.left < -CFG.over) { G.over = true; if (G.job) { emit(G, 'fled', { who: G.job.who }); G.job = null; } emit(G, 'over'); } else if (!G.late) { G.late = true; emit(G, 'late'); } }
}
/* Стены, земля, кроны */
function touch(G, dt) {
  const b = G.b, R = CFG.body, gone = G.gone, heavy = G.job && G.job.who === 'troll', f = (x, y, z) => Math.min(wallAt(x, y, z), propsAt(x, y, z, gone));
  const dp = propsAt(b.x, b.y, b.z, gone), ph = propHit, dw = wallAt(b.x, b.y, b.z), wn = wallName; let d = Math.min(dp, dw);
  if (d < R) {
    if (dp < dw && heavy && ph && ph.k !== 'isle' && ph.k !== 'hut') { gone.set(ph.id, G.t); emit(G, 'smash', { id: ph.id, k: ph.k }); stunt(G, 'smash', 9); b.v *= 0.93; }
    else {
      const n = solidGrad(b.x, b.y, b.z, f).slice(), vx = b.dir[0] * b.v, vy = b.dir[1] * b.v, vz = b.dir[2] * b.v, vn = vx * n[0] + vy * n[1] + vz * n[2]; for (let k = 0; k < 1; k++) { b.x += n[0] * (R - d); b.y += n[1] * (R - d); b.z += n[2] * (R - d); }
      if (vn < 0) { const hard = -vn > CFG.hitV * Math.max(1, b.v / CFG.cruise), e = hard ? 1.35 : 1.04, x = vx - n[0] * vn * e, y = vy - n[1] * vn * e, z = vz - n[2] * vn * e, l = Math.hypot(x, y, z) || 1; b.yaw = Math.atan2(x, -z); b.p = clamp(Math.asin(clamp(y / l, -1, 1)), -0.9, 0.9); b.pe = b.p; b.pf = 0; b.dir = [x / l, y / l, z / l]; if (hard) { b.v = Math.max(15, l * CFG.hitKeep); hurt(G, dp < dw && ph ? ph.k : 'wall'); } else { b.v = Math.max(20, b.v * (1 - 0.45 * dt)); b.scrape += dt; if (b.scrape > 0.12) { b.scrape = 0; emit(G, 'scrape'); if (G.job && G.job.who !== 'mail') G.job.mood = clamp(G.job.mood - 0.9 * GUESTS[G.job.who].hit, 0, 100); } } }
    } b.near = 0; b.nearT = 0;
  } else if (d < CFG.nearD) { if (!b.nearT) b.near = d; b.near = Math.min(b.near, d); b.nearT += dt; }
  else if (d > CFG.nearD + 1.2 && b.nearT) { if (b.safe <= 0 && b.v > 26 && (b.nearCd || 0) < G.t) { stunt(G, 'near', b.near < 2 ? 7 : 5); b.nearCd = G.t + 0.7; } b.nearT = 0; }
  const fl = landAt(b.x, b.z), low = Math.max(fl, 0); if (b.y < low + 1.0) { b.y = low + 1.0; if (b.p < 0) { b.p = 0.02; b.pe = 0.02 - b.pf; } if (fl > 0.3) { b.scrape += dt; if (b.scrape > 0.15) { b.scrape = 0; emit(G, 'scrape', { ground: 1 }); } } }
  if (fl < -0.4 && b.y < 3.6) { b.skim += dt; if (b.skim > 0.55) { b.skim -= 0.55; G.skims = (G.skims || 0) + 1; if (G.skims % 3 === 1) stunt(G, 'skim', 2); emit(G, 'skim'); } } else b.skim = Math.max(0, b.skim - dt * 2);
  const tr = treeAt(b.x, b.y, b.z); b.wood += ((tr.d < 0.6 ? 1 : 0) - b.wood) * Math.min(1, dt * 3); if (tr.d < 0.4) { b.leaf += dt; b.v = Math.max(24, b.v * (1 - 0.55 * dt)); if (b.leaf > 0.07) { b.leaf = 0; emit(G, 'leaves'); } if (tr.stem < 0.6 && !(b.bark > G.t)) { b.bark = G.t + 0.5; b.x += tr.x * 0.7; b.z += tr.z * 0.7; b.v *= 0.80; b.yaw = wrap(b.yaw + (b.dir[0] * tr.z * -1 - b.dir[2] * -tr.x > 0 ? 1 : -1) * 0.12); emit(G, 'branch'); if (G.job && G.job.who !== 'mail') G.job.mood = clamp(G.job.mood - 5 * GUESTS[G.job.who].hit, 0, 100); } }
  if (b.p < -0.5) b.dive += b.v * -Math.sin(b.p) * dt; else { if (b.dive > 46) stunt(G, 'dive', 8); b.dive = 0; }
}
function clouds(G) { // тучка на тропе: влетел — вспышка, пассажир взвизгнул, метла сбавила ход; пролетел мимо — свистнуло
  const b = G.b, T = G.trail; if (!T || !T.clouds) return; for (const c of T.clouds) { if (c.hit || c.s > b.s + 12 || c.s < b.s - 12) continue; const d = Math.hypot(c.x - b.x, (c.y - b.y) * 1.1, c.z - b.z); if (d < c.r + 0.55 && b.safe <= 0) { c.hit = G.t; G.zaps = (G.zaps || 0) + 1; G.combo = 0; b.v = Math.max(CFG.slowest * 0.8, b.v * CFG.cloudV); const j = G.job; if (j && j.who !== 'mail') { j.zaps = (j.zaps || 0) + 1; j.mood = clamp(j.mood - 17 * CFG.cloudHit * GUESTS[j.who].hit * (1 - 0.09 * G.up[4]), 0, 100); } emit(G, 'zap', { x: c.x, y: c.y, z: c.z }); } else if (b.s > c.s) { c.hit = -1; if (d < CFG.cloudNear && b.safe <= 0 && (b.hazCd || 0) < G.t) { b.hazCd = G.t + 1.3; stunt(G, 'dodge', 4); } if (d < 6 && !c.k) emit(G, 'whiz', { d, side: (c.x - b.x) * Math.cos(b.yaw) + (c.z - b.z) * Math.sin(b.yaw) }); } }
}
function hazards(G) {
  clouds(G); const b = G.b, R = CFG.body; if (b.safe > 0) return; const near = (q) => Math.abs(q.x - b.x) < 26 && Math.abs(q.z - b.z) < 26; const hit = (d, by) => { if (d < R - 0.15) { hurt(G, by); b.v = Math.max(17, b.v * 0.62); return true; } if (d < 3 && (b.hazCd || 0) < G.t) { b.hazCd = G.t + 1.3; stunt(G, 'dodge', 6); } return false; };
  for (const p of G.haz) { if (!near(p)) continue; const h = hazard(p, G.t); let d = 99; for (const q of h.body) d = Math.min(d, bodyDist(q, b.x, b.y, b.z)); if (d < 6 && hit(d, p.k)) return; }
  if (Math.abs(b.x - SAIL.p[0]) < 26 && Math.abs(b.z - SAIL.p[2]) < 26) for (const q of sailsAt(G.t)) if (hit(bodyDist(q, b.x, b.y, b.z), 'sail')) return;
  if (Math.abs(b.x - ORB.p[0]) < 26 && Math.abs(b.z - ORB.p[2]) < 26 && hit(orbDist(b.x, b.y, b.z, G.t), 'orb')) return;
}
/* Монеты, лихие места */
function world(G, dt) {
  const b = G.b, T = G.trail, px = b.px === undefined ? b.x : b.px, py = b.py === undefined ? b.y : b.py, pz = b.pz === undefined ? b.z : b.pz, reach = CFG.coinR + CFG.coinUp * G.up[2];
  if (T) for (let i = Math.max(0, T.ci - 3); i < T.coins.length; i++) { const c = T.coins[i]; if (c.got) { if (i === T.ci) T.ci++; continue; } const s = b.ti * GAP; if (c.s > s + 40) break; const dx = b.x - c.x, dy = b.y - c.y, dz = b.z - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < reach * reach) { c.got = G.t; G.coins += c.v; G.cash += c.v; charge(G, CFG.chCoin * (1 + 0.12 * G.up[2]) * (c.v > 1 ? 4 : 1)); if (G.combo) G.comboT = Math.max(G.comboT, CFG.combo * 0.55); if (G.job) { G.job.coins += c.v; G.job.mood = clamp(G.job.mood + (G.job.who === 'gob' ? 0.5 : 0.22), 0, 100); } emit(G, 'coin', { x: c.x, y: c.y, z: c.z, v: c.v }); } else if (c.s < s - 14 && i === T.ci) T.ci++; }
  for (const q of GATES) { const dx = b.x - q.p[0], dy = b.y - q.p[1], dz = b.z - q.p[2]; if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue; const d = Math.hypot(dx, dy, dz); let ok = false; if (!q.n[0] && !q.n[2]) ok = d < q.r; else { const a = dx * q.n[0] + dz * q.n[2], a0 = (px - q.p[0]) * q.n[0] + (pz - q.p[2]) * q.n[2]; ok = a * a0 <= 0 && d < q.r; } if (ok && (G.seen[q.id] || -99) < G.t - 9) { G.seen[q.id] = G.t; stunt(G, 'gate', 16, { gate: q.id }); } }
  b.px = b.x; b.py = b.y; b.pz = b.z;
}
/* Клиенты: посадка, поездка, высадка, посылки, причуды */
function jobs(G, dt) {
  const b = G.b; let j = G.job;
  if (!j) { G.freeT += dt; if (G.freeT > CFG.dropT || !G.rides.length) G.slow = Math.min(1, G.slow + dt * 2.4);
    if (!(G.left <= 0)) for (const c of G.clients) { const r = CITY.stops[c.stop].ring; if ((b.x - r[0]) ** 2 + ((b.y - r[1]) * 0.8) ** 2 + (b.z - r[2]) ** 2 < CFG.ringR ** 2) { j = G.job = { who: c.who, from: c.stop, to: c.to, pay: c.pay, len: c.len, st: 'board', t: 0, time: 0, mood: c.who === 'mail' ? 80 : GUESTS[c.who].mood + 2 * G.up[4], tips: 0, coins: 0, stunts: 0, hits: 0, calm: 0, drops: null, water: 1, par: 0, sent: 0, close: 0 }; G.clients.splice(G.clients.indexOf(c), 1); pickWay(G, j, c.fix && c.who !== 'mail'); j.par = (G.trail.len / CFG.cruise) * (c.who === 'mail' ? 1.3 : GUESTS[c.who].par) + 1.5; emit(G, 'board', { who: c.who, from: c.stop, to: c.to }); break; } }
    return; }
  j.t += dt; if (j.st === 'board') { G.slow = CFG.slow; if (j.t > CFG.boardT * CFG.slow) { j.st = 'ride'; j.t = 0; emit(G, 'seat', { who: j.who }); fillClients(G); } return; }
  G.slow = Math.min(1, G.slow + dt * 2.4); j.time += dt; const g = j.who === 'mail' ? null : GUESTS[j.who]; j.calm += dt;
  if (g) quirks(G, j, g, dt);
  for (const q of j.drops) { if (q.done) continue; const m = q.m.p, dx = m[0] - b.x, dy = m[1] - b.y, dz = m[2] - b.z, d = Math.hypot(dx, dy, dz), ah = dx * b.dir[0] + dy * b.dir[1] + dz * b.dir[2]; q.min = Math.min(q.min, d); if (d < (q.m.air ? CFG.mailAir : CFG.mailR) && (ah < d * 0.72 || d < 7)) { q.done = G.t; const near = clamp(1 - (q.min - 5) / 12, 0, 1), v = Math.round((j.who === 'mail' ? CFG.mailPay * 0.55 : 4) * (1 + near)); G.cash += v; j.tips += v; j.sent++; if (near > 0.75) j.close++; G.combo++; G.comboT = CFG.combo; charge(G, CFG.chMail); emit(G, 'mail', { p: m, v, near, n: j.sent, of: j.drops.length, id: q.m.id }); } else if (b.ti > q.ti + 9) { q.done = -1; if (j.who === 'mail') { j.mood = Math.max(0, j.mood - 14); emit(G, 'missed', { p: m }); } } }
  const r = CITY.stops[j.to].ring; if ((b.x - r[0]) ** 2 + ((b.y - r[1]) * 0.8) ** 2 + (b.z - r[2]) ** 2 < CFG.ringR ** 2) finish1(G, j);
}
function nearest(T, m) { let i = 0, d = 1e9; for (let k = 0; k < T.n; k++) { const q = Math.hypot(T.p[k * 3] - m[0], T.p[k * 3 + 1] - m[1], T.p[k * 3 + 2] - m[2]); if (q < d) { d = q; i = k; } } return { i, d }; }
function mailFor(j, T) { // что разнести по пути: почтовый рейс — до шести ящиков, обычный — пару труб, если они рядом
  const mail = j.who === 'mail', L = []; for (const m of CITY.mail) { if (!mail && m.air) continue; const q = nearest(T, m.p); if (q.d < CFG.mailR - 2 && q.i > 10 && q.i < T.n - 8) L.push({ m, s: q.i }); } L.sort((a, b) => a.s - b.s); const A = []; for (const q of L) if (!A.length || (q.s - A[A.length - 1].s) * GAP > 34) A.push(q);
  const max = mail ? 6 : 2, P = A.length > max ? Array.from({ length: max }, (_, i) => A[Math.floor((i + 0.5) * A.length / max)]) : A; return P.map((q) => ({ m: q.m, done: 0, min: 1e9, ti: q.s }));
}
/* Конец пути уточняется в миг посадки: тропа должна начинаться впереди, а не за спиной; почте вдобавок нужно ящиков пять по дороге */
function pickWay(G, j, fix) {
  const b = G.b, { D } = distFrom(j.from), mail = j.who === 'mail', lo = mail ? 600 : 380, hi = mail ? 1500 : 1250; let L = STOPS.filter((s) => s.id !== j.to && D[s.id] > lo && D[s.id] < hi && !G.clients.some((c) => c.stop === s.id)).map((s) => s.id);
  if (mail) L = L.map((id) => [id, mailOn(j.from, id).length]).sort((p, q) => q[1] - p[1]).slice(0, 6).map((q) => q[0]); else { for (let i = L.length - 1; i > 0; i--) { const k = (G.rng() * (i + 1)) | 0, q = L[i]; L[i] = L[k]; L[k] = q; } L.length = Math.min(L.length, 8); }
  let best = j.to, bv = -9, n = 0; for (const to of [j.to, ...(fix ? [] : L)]) { const T = route([b.x, b.y, b.z], b.dir, to, true), o = Math.min(T.n - 1, 24) * 3, dx = T.p[o] - b.x, dy = T.p[o + 1] - b.y, dz = T.p[o + 2] - b.z, ahead = (dx * b.dir[0] + dy * b.dir[1] + dz * b.dir[2]) / (Math.hypot(dx, dy, dz) || 1), box = mail ? mailFor(j, T).length : 0, v = Math.min(ahead, 0.75) * (mail ? 1.3 : 2.4) + box + (to === j.to ? 0.5 : 0); if (v > bv) { bv = v; best = to; n = box; } }
  j.to = best; j.len = D[best]; j.pay = Math.round(mail ? CFG.mailPay * Math.min(5, n) : (CFG.fare0 + CFG.fareM * j.len) * GUESTS[j.who].k); aim(G);
}
function quirks(G, j, g, dt) {
  const b = G.b, m = (v) => { j.mood = clamp(j.mood + v, 0, 100); };
  if (j.time > j.par) m(-dt * (j.who === 'gob' ? 2.6 : 1.2));
  if (j.who === 'gran') { if (j.calm > 3) m(-dt * 3.2); if (b.boost) m(dt * 3); }
  else if (j.who === 'mer') { if (Math.abs(b.w) > CFG.spill || b.p < -0.6) m(-dt * 5); if (b.y < 5 && landAt(b.x, b.z) < 0) { if (j.mood < 98) j.wet = (j.wet || 0) + dt; m(dt * 14); if ((j.wet || 0) > 0.9) { j.wet = 0; emit(G, 'refill'); } } }
  else if (j.who === 'drag') { j.nose = (j.nose === undefined ? 3.4 : j.nose) - dt; if (j.nose < 0.9 && !j.ach) { j.ach = 1; emit(G, 'ach'); } if (j.nose <= 0) { j.nose = 4.6 + 2 * G.rng(); j.ach = 0; b.sneeze = 1.15; charge(G, 0.11); emit(G, 'sneeze'); for (const p of CITY.props) if (!p.moving && !G.gone.has(p.id) && p.k !== 'isle' && p.k !== 'hut' && p.body) { const dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z, d = Math.hypot(dx, dy, dz); if (d < 62 && (dx * b.dir[0] + dz * b.dir[2]) / (d || 1) > 0.93) { G.gone.set(p.id, G.t); emit(G, 'smash', { id: p.id, k: p.k, fire: 1 }); stunt(G, 'smash', 6); } } } }
  else if (j.who === 'prof') { if (!j.hat && j.time > 4.5 + (j.len % 5) && G.trail && G.trail.n - b.ti > 40) { j.hat = 1; G.hat = { s: b.ti * GAP + 34, x: 0, y: 0, z: 0, t: 0, ph: G.rng() * 6 }; emit(G, 'hat'); }
    if (G.hat && G.trail) { const h = G.hat, T = G.trail; h.t += dt; h.s += dt * lerp(b.v * 0.92, CFG.cruise * 0.70, step01(1.2, 4.5, h.t)); const i = Math.min(T.n - 2, h.s / GAP | 0), o = i * 3, tx = T.p[o + 3] - T.p[o], tz = T.p[o + 5] - T.p[o + 2], tl = Math.hypot(tx, tz) || 1, q = Math.sin(h.t * 1.9 + h.ph) * 4.2 * Math.min(1, h.t); h.x = T.p[o] - tz / tl * q; h.y = T.p[o + 1] + Math.sin(h.t * 2.7) * 1.6 + 0.6; h.z = T.p[o + 2] + tx / tl * q; const d = Math.hypot(h.x - b.x, h.y - b.y, h.z - b.z); if (h.t > 0.8 && d < 3.6 + 0.5 * G.up[2]) { G.hat = null; j.hat = 2; m(20); stunt(G, 'hat', 16); } else if (h.t > 11 || b.ti * GAP > h.s + 12 || i >= T.n - 3) { G.hat = null; j.hat = 3; m(-16); emit(G, 'nohat'); } } }
}
const FAIR = [0.40, 0.62, 0.84, 1, 1]; // какую долю цены платит пассажир за одну, две… пять звёзд
const starsOf = (m) => (m >= 82 ? 5 : m >= 62 ? 4 : m >= 42 ? 3 : m >= 22 ? 2 : 1);
function finish1(G, j) {
  const mail = j.who === 'mail', all = j.drops.length ? j.sent / j.drops.length : 1; if (mail) j.mood = clamp(40 + 60 * all - j.hits * 4, 0, 100); const stars = starsOf(j.mood), cut = mail ? 1 : FAIR[stars - 1], fast = j.time < j.par * 0.86, tip = Math.round(j.pay * [0, 0.05, 0.15, 0.35, 0.7][stars - 1]), quick = fast ? Math.round(j.pay * 0.2) + 3 : 0, bonus = G.day.id ? [0, 1, 3, 4, 5][stars - 1] + (fast ? 2 : 0) : 0, sum = (mail ? 0 : Math.round(j.pay * cut)) + tip + quick; G.cash += sum; G.left += bonus; G.hat = null;
  const ride = { who: j.who, from: j.from, to: j.to, stars, pay: j.pay, cut, tip, quick, sum, bonus, mood: j.mood, hits: j.hits, stunts: j.stunts, hat: j.hat || 0, time: j.time, par: j.par, coins: j.coins, tips: j.tips, sent: j.sent, of: j.drops.length, fast }; G.rides.push(ride); G.job = null; G.slow = CFG.slow; G.freeT = 0; emit(G, 'drop', ride); fillClients(G); aim(G);
}
/* Продвинуть игру на dt настоящих секунд; возвращает долю недосчитанного шага */
function advance(G, inp, dt) { if (inp.turbo) turbo(G); if (!G.over) swerve(G, inp, Math.min(dt, 0.1)); G.acc += Math.min(dt, 0.1) * G.slow; while (G.acc >= CFG.step && !G.over) { G.acc -= CFG.step; step(G, inp, CFG.step); } return G.acc; }

/* ---------- Итог смены и мастерская ---------- */
function result(G) { const n = G.rides.length, avg = n ? G.rides.reduce((a, r) => a + r.stars, 0) / n : 0, stars = G.day.goal.filter((q) => G.cash >= q && n > 0).length; return { cash: Math.round(G.cash), rides: n, avg, stars: G.day.id ? stars : 0, best: G.best, hits: G.hits, stunts: G.stunts, coins: G.coins }; }
const costOf = (lv) => COST[lv];
const PARTS = [
  { id: 'shaft', name: 'Древко', en: 'Shaft', does: 'летит быстрее', doesEn: 'flies faster' },
  { id: 'twigs', name: 'Прутья', en: 'Twigs', does: 'турбо дольше и чаще', doesEn: 'longer, more turbo' },
  { id: 'magnet', name: 'Кольца', en: 'Rings', does: 'тянут монеты издалека', doesEn: 'pull coins from afar' },
  { id: 'grip', name: 'Стремена', en: 'Stirrups', does: 'поворачивает резче', doesEn: 'turns sharper' },
  { id: 'seat', name: 'Седло', en: 'Saddle', does: 'пассажир добрее', doesEn: 'happier passengers' },
];
/* Сохранение: day — какая смена следующая (7 — все пройдены), up — уровни мастерской, stars и best — по сменам */
const newSave = () => ({ v: 1, day: 1, up: [0, 0, 0, 0, 0], purse: 0, stars: [0, 0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0, 0], rides: 0, parcels: 0, sum: 0, met: 0, unlockAll: false, body: 'm', house: 1 });
/* Закрыть смену: деньги всегда ваши, следующая смена открывается с первой звезды */
function settle(S, G) {
  const r = result(G), i = G.day.id - 1; S.purse += r.cash; S.rides += r.rides; S.sum += G.rides.reduce((a, q) => a + q.stars, 0); S.parcels += G.rides.reduce((a, q) => a + (q.sent || 0), 0); r.pass = i < 0 || r.stars > 0; r.record = false; r.next = false;
  if (i >= 0) { r.record = r.cash > S.best[i] && S.best[i] > 0; S.best[i] = Math.max(S.best[i], r.cash); S.stars[i] = Math.max(S.stars[i], r.stars); if (r.pass && S.day === G.day.id) { S.day++; r.next = true; } } if (r.rides) S.met = 1; return r;
}
const cost = (S, k) => (S.up[k] < 5 ? COST[S.up[k]] : 0);
function buy(S, k) { const c = cost(S, k); if (!c || S.purse < c) return false; S.purse -= c; S.up[k]++; return true; }

/* ---------- Боты: водят пальцем, как люди ----------
   Раз в every секунд смотрят вперёд и решают, где должна быть метла: у монеты, подальше от щупальца, поближе к ящику. До руки решение доходит через wait, палец едет не быстрее hand ходов в секунду и ошибается на err */
const BOTS = {
  zero: { none: true }, rest: { rest: true }, random: { rnd: true, every: 0.4, wait: 0, hand: 9 },
  novice: { wait: 0.38, every: 0.46, err: 0.42, hand: 4, greed: 0.65, turbo: 0 },
  casual: { wait: 0.25, every: 0.24, err: 0.20, hand: 7, greed: 0.92, turbo: 2 },
  pro: { wait: 0.13, every: 0.09, err: 0.06, hand: 12, greed: 1, turbo: 1 },
};
const fingerAt = (m, max) => clamp(m / max, -1, 1); // где должна быть метла поперёк тропы, доля полуширины коридора
const straight = (T, i, k) => { const a = i * 3, b = Math.min(T.n - 2, i + (k >> 1)) * 3, c = Math.min(T.n - 1, i + k) * 3, u = [0, 1, 2].map((q) => T.p[b + q] - T.p[a + q]), v = [0, 1, 2].map((q) => T.p[c + q] - T.p[b + q]); return Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1), -1, 1)); }; // насколько тропа изгибается впереди
function think(G, B, R) { // куда вести палец
  const b = G.b, T = G.trail, lag = B.wait + 0.3; if (!T) return [0, 0]; if (b.off > 10 + Math.hypot(b.ox, b.oy)) return b.off > CFG.aidR * 0.6 ? [clamp(b.da * 2, -1.7, 1.7), 0] : [0, 0]; // сбился — отпускает палец, метла вернётся сама
  const place = (sec, l, u) => { const p = along(T, b.s + b.v * sec); return [p.x - p.tz * l, p.y + u, p.z + p.tx * l]; };
  if (B.err < 0.4) for (const p of G.haz) { if (Math.abs(p.x - b.x) > 90 || Math.abs(p.z - b.z) > 90) continue; let danger = false, best = null, bv = -1e9; for (const [l, u] of [[b.ox, b.oy], [-4.5, 0], [4.5, 0], [-2.6, 0], [2.6, 0], [0, 3.3], [0, -2.6]]) { let d = 99; for (let q = lag; q < lag + 0.75; q += 0.12) { const [x, y, z] = place(q, l, u); for (const c of hazard(p, G.t + q).body) d = Math.min(d, bodyDist(c, x, y, z)); d = Math.min(d, solidAt(x, y, z) + 1); } if (!best && d < 2.4) danger = true; const v = Math.min(d, 3.4) * 4 - Math.abs(l - b.ox) - Math.abs(u - b.oy); if (v > bv) { bv = v; best = [l, u]; } if (!danger) break; } if (danger) return [fingerAt(best[0], CFG.side), fingerAt(best[1], CFG.lift)]; }
  if (R() > B.greed) return [0, 0]; const h = G.hat; if (h && h.t > 0.5 && h.s > b.s && h.s < b.s + 60) { const p = along(T, h.s); return [fingerAt((h.x - p.x) * -p.tz + (h.z - p.z) * p.tx, CFG.side), fingerAt(h.y - p.y, CFG.lift)]; }
  const j = G.job; if (j && j.who === 'mail') for (const q of j.drops) if (!q.done) { const s = q.ti * GAP - b.s; if (s < b.v * 0.25 || s > b.v * (lag + 0.45)) continue; const p = along(T, q.ti * GAP), m = q.m.p; return [fingerAt((m[0] - p.x) * -p.tz + (m[2] - p.z) * p.tx, CFG.side), fingerAt(m[1] - p.y, CFG.lift)]; }
  const s0 = b.s + b.v * (B.wait + 0.16); for (let i = T.ci; i < T.coins.length; i++) { const c = T.coins[i]; if (c.got || c.s < s0) continue; if (c.s > s0 + 34) break; return [fingerAt(c.l, CFG.side), fingerAt(c.u, CFG.lift)]; } return [0, 0];
}
function botInput(G, B, dt) {
  if (B.none) return { hold: true }; if (B.rest) return { hold: true, touch: true }; const S = G.bot || (G.bot = { rng: mulberry32(G.day.id * 97 + 5), t: 0.3, c: 0, x: 0, y: 0, tx: 0, ty: 0, q: [] }), b = G.b, T = G.trail, R = S.rng, v = B.hand * dt; S.c += dt; while (S.q.length && S.q[0].t <= S.c) { const q = S.q.shift(); S.tx = q.x; S.ty = q.y; }
  S.x += clamp(S.tx - S.x, -v, v); S.y += clamp(S.ty - S.y, -v, v); const out = { hold: true, touch: true, x: S.x, y: S.y, turbo: false }; if (T && B.turbo && !b.boost) out.turbo = b.ch >= B.turbo && Math.abs(b.da) < 0.35 && straight(T, b.ti, 20) < 0.42;
  if ((S.t -= dt) > 0) return out; S.t = B.every * (0.7 + 0.6 * R()); if (B.rnd) { S.q.push({ t: S.c, x: (R() * 2 - 1) * 1.7, y: (R() * 2 - 1) * 1.3 }); return out; }
  const [x, y] = think(G, B, R); S.q.push({ t: S.c + B.wait * (0.8 + 0.4 * R()), x: clamp(x * (1 + B.err * (R() * 2 - 1)) + B.err * 0.35 * (R() * 2 - 1), -1.6, 1.6), y: clamp(y * (1 + B.err * (R() * 2 - 1)) + B.err * 0.35 * (R() * 2 - 1), -1.6, 1.6) }); return out;
}
function playShift(day, bot, o) { const G = newShift(day, o), B = BOTS[bot], dt = 1 / 60, log = []; G.log = log; let guard = 0; while (!G.over && guard++ < 60 * 420) { advance(G, botInput(G, B, dt), dt); if (o && o.on) for (const e of G.ev) o.on(e, G); G.ev.length = 0; } return G; }
