/* Экраны и HUD — DOM поверх кадра. Тексты — в talk.js, переходы — в main.js (go). */

const SEG = (k, cur, L) => `<div class="seg">${L.map(([v, t]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-a="set:${k}=${v}">${t}</button>`).join('')}</div>`, LEAD = () => [[1, tr('Тропа ведёт', 'Trail steers')], [0, tr('Лечу сам', 'I steer')]];
const $ = (id) => document.getElementById(id), nm = (o) => (EN ? o.en : o.name), PIC = (k) => `<img src="assets/ui/p_${k}.webp" alt="" draggable="false">`, COIN = '<i class="coin"></i>';
const STARS = (n, of) => `<span class="stars">${Array.from({ length: of || 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const mmss = (t) => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const plural = (n, a, b, c) => { const d = n % 100, e = n % 10; return d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };
const SCARF = ['#2f62b8', '#c43a2c', '#3f8f4e', '#7c3fc0'];

const UI = { act: {}, cache: {}, sayAt: 0, tipEnd: 0, talkEnd: 0, val: {} };
const put = (el, html) => { if (UI.cache[el.id] !== html) { el.innerHTML = html; UI.cache[el.id] = html; } };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const i = b.dataset.a.indexOf(':'), k = i < 0 ? b.dataset.a : b.dataset.a.slice(0, i), v = i < 0 ? undefined : b.dataset.a.slice(i + 1); SND.init(); if (UI.act[k]) { log('input', 'button', b.dataset.a); UI.act[k](v, b); } });

/* ---------- Экраны ---------- */
const SIGN = `<div class="sign"><i class="chk"></i><b>${tr('Метлакси', 'Broomcab')}</b><i class="chk"></i></div>`;
const SCR = {
  title() {
    const s = G.save, first = !s.met && s.day === 1, all = s.day > 6;
    put($('title'), `<div class="veil-t"></div><div class="veil-b"></div><div class="head">${SIGN}<div class="sub">${tr('Такси на метле', 'A taxi on a broom')}</div></div><div class="sp"></div>
      <div class="foot"><button class="btn" data-a="${all ? 'day:0' : 'play'}">${first ? tr('Играть', 'Play') : all ? tr('Вольный полёт', 'Free flight') : tr('На смену', 'Start shift')}${first || all ? '' : `<small>${tr('Смена', 'Shift')} ${s.day} · ${dayName(s.day)}</small>`}</button>
      <div class="row">${first ? '' : `<button class="btn line" data-a="shop">${tr('Мастерская', 'Workshop')}</button><button class="btn line" data-a="days">${tr('Смены', 'Shifts')}</button>`}<button class="btn line" data-a="settings">${tr('Настройки', 'Settings')}</button></div>
      <button class="cheat" data-a="${s.unlockAll ? 'days' : 'unlock'}">${s.unlockAll ? tr('Все уровни открыты · выбрать смену', 'All levels open · pick a shift') : tr('Открыть все уровни', 'Unlock all levels')}</button></div>`);
  },
  intro() {
    const i = G.next, D = i ? DAYS[i - 1] : FREE; put($('intro'), `<div class="veil-t"></div><div class="veil-b"></div><div class="sp"></div><div class="num">${i ? tr('Смена', 'Shift') + ` ${i} ${tr('из', 'of')} 6 · ${LOOK_RU[D.look][EN ? 1 : 0]}` : LOOK_RU[D.look][EN ? 1 : 0]}</div><h2>${dayName(i)}</h2>
      <div class="news">${NEWS[i].map(([k, a, b]) => `<div>${PIC(k)}<div><b>${T_(a)}</b><span>${T_(b)}</span></div></div>`).join('')}</div>
      ${i ? `<div class="goal"><span>${mmss(D.time)}</span>${D.goal.map((g, n) => `<span>${STARS(n + 1, n + 1)}${g}</span>`).join('')}</div>` : ''}<button class="btn" data-a="start">${tr('Взлетаем', 'Take off')}</button>`);
  },
  pause() {
    const free = G.show && !G.show.g.day.id; put($('pause'), `<h2>${tr('Пауза', 'Paused')}</h2><button class="btn" data-a="resume">${tr('Продолжить', 'Resume')}</button>${free ? `<button class="btn line" data-a="done">${tr('Закрыть смену', 'End the shift')}</button>` : `<button class="btn line" data-a="restart">${tr('Начать смену заново', 'Restart the shift')}</button>`}<div class="opt"><span>${tr('Управление', 'Controls')}</span>${SEG('aid', G.save.aid, LEAD())}</div><button class="btn line" data-a="settings:pause">${tr('Настройки', 'Settings')}</button><button class="btn line" data-a="quit">${tr('Выйти в меню', 'Quit to menu')}</button>`); },
  settings() {
    const s = G.save, seg = SEG, on = [[1, tr('Вкл.', 'On')], [0, tr('Выкл.', 'Off')]];
    put($('settings'), `<h2>${tr('Настройки', 'Settings')}</h2><div class="row"><div class="opt" style="flex:1"><span>${tr('Звук', 'Sound')}</span>${seg('sound', s.sound, on)}</div><div class="opt" style="flex:1"><span>${tr('Музыка', 'Music')}</span>${seg('music', s.music, on)}</div></div>
      <div class="opt"><span>${tr('Управление', 'Controls')}</span>${seg('aid', s.aid, LEAD())}</div>
      <div class="row"><div class="opt" style="flex:1"><span>${tr('Кнопка турбо', 'Turbo button')}</span>${seg('side', s.side, [[0, tr('Слева', 'Left')], [1, tr('Справа', 'Right')]])}</div><div class="opt" style="flex:1"><span>${tr('Палец вверх — метла', 'Finger up: broom goes')}</span>${seg('flip', s.flip, [[0, tr('вверх', 'up')], [1, tr('вниз', 'down')]])}</div></div>
      <div class="opt"><span>${tr('Чуткость метлы', 'Broom sensitivity')}</span>${seg('sens', s.sens, [[0.8, tr('Мягкая', 'Soft')], [1, tr('Обычная', 'Normal')], [1.3, tr('Острая', 'Sharp')]])}</div>
      <div class="opt"><span>${tr('Графика', 'Graphics')}</span>${seg('gfx', s.gfx, [[-1, tr('Авто', 'Auto')], [0, tr('Низкая', 'Low')], [1, tr('Средняя', 'Medium')], [2, tr('Высокая', 'High')]])}</div>
      <button class="btn" data-a="back">${tr('Готово', 'Done')}</button>
      <div class="row" style="justify-content:center;flex-wrap:wrap"><button class="cheat" data-a="${s.unlockAll ? 'relock' : 'unlock'}">${s.unlockAll ? tr('Закрыть уровни обратно', 'Lock levels again') : tr('Открыть все уровни', 'Unlock all levels')}</button><button class="cheat" data-a="wipe">${UI.sure ? tr('Точно сбросить?', 'Really reset?') : tr('Сбросить прогресс', 'Reset progress')}</button><button class="cheat" data-a="dev">${tr('Панель разработчика', 'Developer panel')}</button></div>`);
  },
  days() {
    const s = G.save, L = [1, 2, 3, 4, 5, 6, 0]; put($('days'), `<h2>${tr('Смены', 'Shifts')}</h2><div id="daysList">${L.map((i) => { const ok = s.unlockAll || (i ? i <= s.day : s.day > 6), D = i ? DAYS[i - 1] : FREE; return `<button class="${ok ? '' : 'lock'}" data-a="day:${i}"><span class="n">${i || '∞'}</span><span><b>${dayName(i)}</b><em>${ok ? (i && s.best[i - 1] ? tr('Рекорд', 'Best') + ' ' + s.best[i - 1] : i ? LOOK_RU[D.look][EN ? 1 : 0] : tr('без часов', 'no clock')) : tr('Закрыта', 'Locked')}</em></span>${i ? STARS(s.stars[i - 1], 3) : ''}</button>`; }).join('')}</div><button class="btn line" data-a="home">${tr('Назад', 'Back')}</button>`);
  },
  results() {
    const r = G.res, g = G.resG, D = g.day, last = D.id === 6 && r.pass, need = D.goal[0] - r.cash;
    put($('results'), `<div class="veil-t"></div><div class="top"><div class="big">${r.pass ? (r.stars === 3 ? tr('Лучший таксист!', 'Best cabbie!') : tr('Смена закрыта', 'Shift complete')) : tr('Клиенты разбежались', 'The clients ran off')}</div>${D.id ? STARS(r.stars, 3) : ''}<div class="sum"><span>${COIN} ${r.cash}${r.record ? ` <small>${tr('рекорд', 'record')}</small>` : ''}</span><span>${r.rides} <small>${tr(plural(r.rides, 'заказ', 'заказа', 'заказов'), r.rides === 1 ? 'ride' : 'rides')}</small></span><span>×${r.best} <small>${tr('серия', 'combo')}</small></span></div></div><div class="sp"></div>
      <div class="sheet"><i class="chk"></i><div class="revs">${g.rides.length ? g.rides.map((q, i) => `<div>${PIC(q.who)}<b>${whoName(q.who)}${STARS(q.stars)}</b><span class="m">+${q.sum + q.tips}</span><p>${reviewOf(q, i)}</p></div>`).join('') : `<p>${tr('За смену никого не довезли. Летите к столбу света и подхватывайте клиента.', 'Nobody was delivered. Fly to a column of light and pick up a client.')}</p>`}</div>
      ${r.pass ? '' : `<div class="txt">${tr('До первой звезды не хватило', 'Short of the first star by')} ${need}. ${tr('Заработанное остаётся у вас.', 'You keep what you earned.')}</div>`}
      <button class="btn" data-a="${last ? 'final' : r.pass ? 'after' : 'again'}">${last ? tr('Получить лицензию', 'Get your licence') : r.pass ? tr('В мастерскую', 'To the workshop') : tr('Ещё раз', 'Try again')}</button><button class="btn line" data-a="${r.pass ? 'again' : 'after'}">${r.pass ? tr('Повторить смену', 'Repeat the shift') : tr('Сначала в мастерскую', 'Workshop first')}</button></div>`);
  },
  shop() {
    const s = G.save, d = Math.min(6, s.day), all = s.day > 6;
    put($('shop'), `<div class="veil-t"></div><div class="veil-b"></div><div class="top"><h2>${tr('Мастерская', 'Workshop')}</h2><div class="coins">${COIN}<span>${s.purse}</span></div></div><div class="sp"></div>
      <div style="display:flex;flex-direction:column;gap:.75rem"><div class="parts">${PARTS.map((p, k) => { const c = cost(s, k), l = s.up[k]; return `<button class="part ${G.part === k ? 'on' : ''} ${c && s.purse < c ? 'poor' : ''} ${c ? '' : 'max'}" data-a="buy:${k}"><b>${nm(p)}</b><em>${EN ? p.doesEn : p.does}</em><div class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < l ? 'on' : ''} ${G.fresh === k && i === l - 1 ? 'new' : ''}"></i>`).join('')}</div><div class="cost">${c ? COIN + ' ' + c : tr('Предел', 'Maxed')}</div></button>`; }).join('')}
      <div class="part ${G.part === 5 ? 'on' : ''}"><b>${tr('Водитель', 'Driver')}</b><em>${tr('шарф и причёска', 'scarf and hair')}</em><div class="dots">${SCARF.map((c, i) => `<button data-a="house:${i}" aria-label="${tr('Шарф', 'Scarf')} ${i + 1}"><i style="display:block;background:${c}" class="${i === s.house ? 'on' : ''}"></i></button>`).join('')}</div><button class="cost" data-a="body:${s.body === 'm' ? 'f' : 'm'}" style="text-decoration:underline;text-underline-offset:.2rem">${s.body === 'm' ? tr('Сменить на косу', 'Switch to a braid') : tr('Сменить на стрижку', 'Switch to short hair')}</button></div></div>
      <button class="btn" data-a="${all ? 'day:0' : 'play'}">${all ? tr('Вольный полёт', 'Free flight') : tr('На смену', 'Start shift')}<small>${all ? tr('без часов', 'no clock') : tr('Смена', 'Shift') + ' ' + d + ' · ' + dayName(d)}</small></button></div>`);
  },
  final() {
    const s = G.save, avg = s.rides ? s.sum / s.rides : 0; put($('final'), `<div class="lic"><i class="chk"></i><h2>${tr('Лицензия мастера метлакси', 'Master broomcab licence')}</h2><p>${tr('Выдана за шесть смен над долиной. Совы вернулись на работу и просят у вас автограф.', 'Awarded for six shifts above the valley. The owls are back at work and want your autograph.')}</p><dl><dt>${tr('Заказов выполнено', 'Rides done')}</dt><dd>${s.rides}</dd><dt>${tr('Посылок доставлено', 'Parcels delivered')}</dt><dd>${s.parcels}</dd><dt>${tr('Средняя оценка', 'Average rating')}</dt><dd>${avg.toFixed(1).replace('.', EN ? '.' : ',')}</dd><dt>${tr('Звёзд за смены', 'Shift stars')}</dt><dd>${s.stars.reduce((a, b) => a + b, 0)} ${tr('из', 'of')} 18</dd></dl></div>
      <button class="btn" data-a="day:0">${tr('Вольный полёт', 'Free flight')}<small>${tr('вся долина без часов', 'the whole valley, no clock')}</small></button><div style="height:.7rem"></div><div class="row"><button class="btn line" data-a="days">${tr('Добрать звёзды', 'Collect stars')}</button><button class="btn line" data-a="home">${tr('В меню', 'Menu')}</button></div>`);
  },
  ride() { UI.val = {}; turboFit(); $('say').innerHTML = ''; $('talk').className = ''; $('card').className = ''; $('mark').className = ''; $('pull').className = ''; $('edge').className = ''; $('clock').style.display = G.show && G.show.g.day.id ? '' : 'none'; $('meter').querySelector('.g').style.display = G.show && G.show.g.day.id ? '' : 'none'; tip(''); },
};
function show(name) { for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === name || (name === 'pause' && s.id === 'ride')); if (SCR[name]) SCR[name](); }

/* ---------- HUD ---------- */
const set1 = (k, v, f) => { if (UI.val[k] !== v) { UI.val[k] = v; f(v); } };
function hud(g, dt) {
  const j = g.job, b = g.b, D = g.day, now = performance.now(), cash = Math.round(g.cash);
  set1('cash', cash, (v) => { const m = $('meter'); m.querySelector('.n span').textContent = v; if (v - (UI.cashWas || 0) > 9) { m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); } UI.cashWas = v; });
  if (D.id) { const n = D.goal.filter((q) => cash >= q).length, lo = n ? D.goal[n - 1] : 0, hi = D.goal[Math.min(2, n)], k = n > 2 ? 1 : clamp((cash - lo) / (hi - lo), 0, 1); set1('star', n, (v) => { [...$('meter').querySelectorAll('.stars i')].forEach((e, i) => e.classList.toggle('on', i < v)); if (v) { SND.play('lap'); if (UI.val.star0) say(['', tr('Первая звезда', 'First star'), tr('Вторая звезда', 'Second star'), tr('Третья звезда!', 'Third star!')][v], '', 1300); } UI.val.star0 = 1; }); set1('goal', Math.round(k * 100), (v) => { $('meter').querySelector('u i').style.transform = `scaleX(${v / 100})`; });
    set1('clock', mmss(g.left), (v) => { $('clock').firstElementChild.textContent = v; }); set1('low', g.left < 15, (v) => $('clock').classList.toggle('low', v)); if (g.left < 10 && g.left > 0 && !g.over) set1('tick', Math.ceil(g.left), () => SND.play('tick')); }
  // карточка поездки
  set1('job', j ? j.who + j.to + j.from : now < UI.hold ? 'hold' : '', (v) => { const c = $('card'); if (v === 'hold') return; if (!j) { c.className = ''; return; } UI.val.stars = UI.val.dist = UI.val.mood = null; c.querySelector('img').src = `assets/ui/p_${j.who}.webp`; c.querySelector('b').textContent = nm(CITY.stops[j.to].s || STOPS.find((s) => s.id === j.to)); c.className = 'on'; });
  if (j) { const T = g.trail, left = T ? Math.max(0, (T.n - 1 - b.ti) * GAP) : 0, mail = j.who === 'mail', st = mail ? 0 : starsOf(j.mood), late = !mail && j.time > j.par, m = mail ? (j.drops.length ? j.sent / j.drops.length : 1) * 100 : j.mood;
    set1('mood', Math.round(m / 2), () => { const p = $('card').querySelector('.pic'); p.style.setProperty('--m', m + '%'); p.style.setProperty('--mc', m > 61 ? '#8fdc8b' : m > 41 ? '#f7b91d' : '#ff6f4e'); }); set1('stars', st, (v) => { const e = $('card').querySelector('.stars'); e.style.display = mail ? 'none' : ''; [...e.children].forEach((x, i) => x.classList.toggle('on', i < v)); });
    set1('dist', (mail ? j.sent + '/' + j.drops.length + ' ' : '') + Math.round(left / 10) * 10, () => { $('card').querySelector('.d').textContent = (mail ? tr('Посылки ', 'Parcels ') + j.sent + '/' + j.drops.length + ' · ' : late ? tr('Опаздываем · ', 'Late · ') : '') + Math.round(left / 10) * 10 + tr(' м', ' m'); }); set1('tardy', late, (v) => $('card').classList.toggle('late', v)); }
  mark(g); pull(b); const n = chargesOf(g.up); for (let i = 0; i < n; i++) set1('ch' + i, Math.round(clamp(b.ch - i, 0, 1) * 30), (v) => { const c = $('btnBoost').querySelectorAll('.fil')[i]; if (c) { c.style.strokeDashoffset = 1 - v / 30; c.classList.toggle('full', v === 30); } }); set1('dry', b.ch < 1, (v) => $('btnBoost').classList.toggle('low', v)); set1('dash', b.dash > 0, (v) => $('btnBoost').classList.toggle('on', v));
  if (UI.sayAt && now > UI.sayAt) { UI.sayAt = 0; for (const d of $('say').children) d.classList.add('out'); } if (UI.tipEnd && now > UI.tipEnd) tip(''); if (UI.talkEnd && now > UI.talkEnd) { UI.talkEnd = 0; $('talk').className = ''; }
}
/* Палец ушёл за край коридора: у метлы в ту сторону загорается стрелка; наполнилась — тропа отпустила, метла сворачивает */
function pull(b) {
  const e = $('pull'), k = b.touch && G.save.aid && Math.max(Math.abs(b.hx), Math.abs(b.hy)) > 1.02 && (b.led > 0.25 || b.mine > 0) ? b.push : 0, on = k > 0.04; set1('pl', !on ? '' : b.own > 0.45 ? 'on go' : 'on', (v) => { e.className = v; }); if (!on) return; const x = Math.max(0, Math.abs(b.hx) - 1) * Math.sign(b.hx), y = Math.max(0, Math.abs(b.hy) - 1) * Math.sign(b.hy), a = Math.atan2(-y, x || (y ? 0 : 0.01)), [px, py] = onScreen(G.show.v.p), R = FIT.w * (0.25 + 0.03 * k);
  e.style.transform = `translate(${clamp(px * FIT.w + Math.cos(a) * R, FIT.w * 0.07, FIT.w * 0.93).toFixed(1)}px,${(py * FIT.h + Math.sin(a) * R).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`; e.style.opacity = (0.35 + 0.65 * k).toFixed(2);
}
/* Кнопка турбо: дуга на каждый заряд. Стоит там, где не лежит палец: слева, а по настройке справа */
function turboFit() {
  const e = $('btnBoost'), n = G.show ? chargesOf(G.show.g.up) : CFG.turbo, at = (a) => (52 * Math.sin(a)).toFixed(2) + ' ' + (-52 * Math.cos(a)).toFixed(2), arc = (i, c) => { const s = 6.2832 / n, g = 0.13; return `<path class="${c}" pathLength="1" d="M${at(i * s + g)}A52 52 0 0 1 ${at((i + 1) * s - g)}"/>`; }, L = Array.from({ length: n }, (_, i) => i);
  e.className = G.save.side ? 'r' : ''; const h = L.map((i) => arc(i, 'trk')).join('') + L.map((i) => arc(i, 'fil')).join(''); if (UI.arcs !== h) { UI.arcs = h; e.querySelector('g').innerHTML = h; } for (let i = 0; i < 6; i++) delete UI.val['ch' + i]; delete UI.val.dry; delete UI.val.dash;
}
const again = (e, c) => { e.classList.remove('go', 'no', 'pop'); void e.getBoundingClientRect(); e.classList.add(c); }, turboKick = () => again($('btnBoost'), 'go'), turboNo = () => again($('btnBoost'), 'no'), turboPop = (n) => { const c = $('btnBoost').querySelectorAll('.fil')[n - 1]; if (c) again(c, 'pop'); };
/* Высадка: карточка на три секунды становится отзывом */
function reviewCard(r, n) { const c = $('card'), e = c.querySelector('.stars'); UI.hold = performance.now() + 3200; c.className = 'on'; c.querySelector('img').src = `assets/ui/p_${r.who}.webp`; c.querySelector('b').textContent = whoName(r.who); e.style.display = ''; [...e.children].forEach((x, i) => x.classList.toggle('on', i < r.stars)); c.querySelector('.d').textContent = r.cut < 0.8 ? tr('Скидка за нервы −', 'Discount for nerves −') + Math.round((1 - r.cut) * 100) + '%' : r.tip ? tr('Чаевые ', 'Tip ') + r.tip : tr('Без чаевых', 'No tip'); c.querySelector('.pic').style.setProperty('--m', '100%'); const t = $('talk'); t.textContent = reviewOf(r, n); t.className = ''; void t.offsetWidth; t.className = 'on'; UI.talkEnd = UI.hold; UI.chatAt = UI.hold; }
/* Метка цели: за краем кадра — кружок со стрелкой, в кадре — только расстояние под кольцом */
function mark(g) {
  const e = $('mark'), j = g.job; let p = null, who = null; if (j && j.st === 'ride') p = CITY.stops[j.to].ring; else if (!j) { const c = g.clients.find((q) => q.id === g.goal) || g.clients[0]; if (c) { p = CITY.stops[c.stop].ring; who = c.who; } } if (!p || g.over) { set1('mk', '', () => { e.className = ''; }); return; }
  const [x, y, front] = onScreen(p), W_ = FIT.w, H_ = FIT.h, r = FIT.w / 24.375, d = Math.hypot(p[0] - g.b.x, p[1] - g.b.y, p[2] - g.b.z), X = x * W_, Y = y * H_, x0 = 2.6 * r, x1 = W_ - 2.6 * r, y0 = 15.5 * r, y1 = H_ - 16.5 * r, ins = front && X > x0 && X < x1 && Y > 5 * r && Y < y1; set1('mk', (ins ? 'on in' : 'on') + (who || '!'), (v) => { e.className = ins ? 'on in' : 'on'; e.querySelector('.p').innerHTML = who ? PIC(who) : '<svg><use href="#pin"/></svg>'; });
  let px = X, py = Y, a = 0; if (!ins) { let dx = X - W_ / 2, dy = Y - H_ * 0.46; if (!front) dy = Math.abs(dy) + H_ * 0.2; const k = Math.min((dx > 0 ? x1 - W_ / 2 : W_ / 2 - x0) / Math.max(1, Math.abs(dx)), (dy > 0 ? y1 - H_ * 0.46 : H_ * 0.46 - y0) / Math.max(1, Math.abs(dy))); px = W_ / 2 + dx * k; py = H_ * 0.46 + dy * k; a = Math.atan2(dy, dx); const low = step01(0.50, 0.58, py / H_), side = 7.6 * r; if (low && Math.abs(px - W_ / 2) < side) px += ((dx >= 0 ? W_ / 2 + side : W_ / 2 - side) - px) * low; } else { py += clamp(2200 / Math.max(d, 1), 14, 90); if (j && py < 13.5 * r && px < 17 * r) py = 13.5 * r; }
  e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; if (!ins) e.firstElementChild.style.transform = `rotate(${a.toFixed(2)}rad)`; set1('md', Math.round(d / 10), (v) => { e.lastElementChild.textContent = v * 10 + tr(' м', ' m'); });
}
function say(text, cls, ms) { $('say').innerHTML = `<div class="in ${cls || ''}">${text}</div>`; UI.sayAt = performance.now() + (ms || 1000); }
function tip(text, ms) { const e = $('tip'); if (text) e.innerHTML = text; e.classList.toggle('out', !text); UI.tipEnd = text ? performance.now() + (ms || 4200) : 0; }
function plus(text) { const e = $('clock').lastElementChild; e.textContent = text; e.className = ''; void e.offsetWidth; e.className = 'in'; }
/* Реплика пассажира: кто, повод; force — перебить предыдущую */
function chat(who, key, force) { const L = LINES[who] && LINES[who][key], now = performance.now(); if (!L || !L.length || (!force && now < (UI.chatAt || 0))) return false; const n = UI.n = (UI.n || 0) + 1, t = T_(L[(n * 7 + 3) % L.length]); if (t === UI.lastLine && L.length > 1) return chat(who, key, force); UI.lastLine = t; const e = $('talk'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on'; UI.talkEnd = now + 1900 + t.length * 22; UI.chatAt = now + 3600; SND.voice(who, t.length); return true; }
let toastT = 0; function toast(m) { const e = $('toast'); e.textContent = m; e.classList.remove('hide'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.add('hide'), 1700); }
