// Everything drawn over the 3D scene: necklace, hearts, route, math banner, question cards, pop-ups.
import { sound } from '../../audio/soundEngine.js';
import { getMascotSVG } from '../../map/regionEmblems.js';

export const ALBUM = [
  { id: 'bay', goal: 'реши го Заливот од прва', name: 'Бисер од Заливот', c: ['#fff3d8', '#d9b880'], how: 'Одговори точно од прва кај Заливот на коските' },
  { id: 'town', goal: 'реши го Охрид од прва', name: 'Бисер од Градот', c: ['#ffe3ea', '#ee8fa8'], how: 'Одговори точно од прва кај стариот град' },
  { id: 'kaneo', goal: 'реши го Канео од прва', name: 'Бисер од Канео', c: ['#ffe0c8', '#e8764a'], how: 'Одговори точно од прва кај Канео' },
  { id: 'silver', goal: 'скокни и фати ја рипката', name: 'Сребрена плашица', c: ['#ffffff', '#a9b9c9'], how: 'Скокни и фати ја рипката' },
  { id: 'gold', goal: 'најди го златниот ковчег', name: 'Златен бисер', c: ['#fff3b0', '#f0a818'], how: 'Отвори го златниот ковчег' },
  { id: 'smart', goal: 'погоди 5 точни порти', name: 'Паметен бисер', c: ['#ece0ff', '#9a74dd'], how: 'Погоди барем 5 порти со сметање' },
  { id: 'calm', goal: 'стигни без ниеден удар', name: 'Мирна вода', c: ['#dcfbff', '#39b5c9'], how: 'Стигни до Канео без удар' },
  { id: 'streak', goal: 'собери 40 бисери по ред', name: 'Долга низа', c: ['#e4ffd9', '#69b84a'], how: 'Собери 40 бисери по ред' },
  { id: 'hundred', goal: 'собери 500 бисери', name: 'Голем ѓердан', c: ['#ffd9f4', '#cf55a8'], how: 'Собери 500 бисери на едно патување' },
];
const pearlStyle = (p) => `background:radial-gradient(circle at 34% 28%,#fff 8%,${p.c[0]} 38%,${p.c[1]})`;

const finger = matchMedia?.('(pointer: coarse)').matches;
const HAND = '<svg viewBox="0 0 48 60"><path d="M19 4a5 5 0 0 1 10 0v21l12 4c4 1.5 6 4 5 9l-3 13c-1 4-3 6-7 6H23c-4 0-6-1-8-4L4 38c-3-5 3-9 7-5l8 7Z" fill="#fffdf5" stroke="#40301f" stroke-width="3" stroke-linejoin="round"/></svg>';
/** Shows the move with a sliding hand on touch screens and with keys on a computer. */
export const coachHTML = (k) => (k === 'side'
  ? `<div class="od-c side">${finger ? HAND : '<kbd>←</kbd><kbd>→</kbd>'}</div><b>Лево и десно</b>`
  : `<div class="od-c up">${finger ? HAND : '<kbd>↑</kbd>'}</div><b>Нагоре за скок!</b>`);

export function albumHTML(found, fresh = [], mission = null) {
  const m = ALBUM.find((p) => p.id === mission);
  return `${m ? `<p class="od-next-mission">Следна мисија: <b>${m.goal}</b></p>` : ''}<div class="od-album"><strong>Мојата колекција: ${found.length} од ${ALBUM.length}</strong><div class="od-album-row">${ALBUM.map((p) => {
    const has = found.includes(p.id);
    return `<div class="od-gem${has ? ' has' : ''}${fresh.includes(p.id) ? ' fresh' : ''}"><i style="${has ? pearlStyle(p) : ''}"></i><span>${has ? p.name : '?'}</span></div>`;
  }).join('')}</div></div>`;
}

const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
const HEART = '<svg viewBox="0 0 20 20"><path d="M10 17.6C9.6 17.3 2.2 12.2 2.2 6.8a4.3 4.3 0 0 1 7.8-2.5 4.3 4.3 0 0 1 7.8 2.5c0 5.4-7.4 10.5-7.8 10.8Z"/></svg>';
const POWER = { magnet: ['Магнет', '#e2503a'], trout: ['Пастрмка', '#2ba3bd'], bubble: ['Меур', '#7d8fe0'] };

function speakVoice() {
  const v = window.speechSynthesis?.getVoices?.() || [];
  return ['mk', 'sr', 'bs', 'hr'].map((l) => v.find((x) => x.lang.toLowerCase().startsWith(l))).find(Boolean);
}

export function createHud(host) {
  const el = document.createElement('div');
  el.className = 'od-hud';
  // the necklace is a hanging string with ten places
  const beads = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return `<circle class="bead" cx="${(12 + t * 156).toFixed(1)}" cy="${(14 + Math.sin(t * Math.PI) * 22).toFixed(1)}" r="7.4"/>`; }).join('');
  el.innerHTML = `
    <div class="od-top">
      <div class="od-neck"><svg viewBox="0 0 180 48" aria-hidden="true"><path d="M12 14 Q 90 58 168 14" fill="none" stroke="#c98f4a" stroke-width="2.4"/>${beads}</svg><b class="od-count">0</b></div>
      <div class="od-side"><div class="od-hearts"></div><div class="od-mult" hidden></div><div class="od-power" hidden><span></span><i></i></div></div>
    </div>
    <div class="od-route"><span class="od-stop s1"></span><span class="od-stop s2"></span><span class="od-stop s3"></span><i class="od-fill"></i><span class="od-boat"></span></div>
    <div class="od-math" hidden></div>
    <div class="od-explain" hidden></div>
    <div class="od-toast" hidden></div>
    <div class="od-pops" aria-hidden="true"></div>
    <div class="od-coach" hidden></div>
    <div class="od-mission" hidden></div>
    <div class="od-flash"></div><div class="od-hurt"></div>
    <button type="button" class="od-pause" aria-label="Пауза"><svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>
    <div class="od-card-wrap" hidden></div>
    <div class="od-paused" hidden><div><h2>Пауза</h2><button type="button" class="od-resume"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>Продолжи</button><button type="button" class="od-sound"></button></div></div>`;
  host.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const beadEls = [...el.querySelectorAll('.bead')];
  const timers = new Set();
  const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); };
  let toastId = 0, keyHandler = null, flying = 0;
  const soundLabel = () => { $('.od-sound').textContent = sound.muted ? 'Вклучи звук' : 'Исклучи звук'; };
  $('.od-sound').addEventListener('click', () => { document.getElementById('sound-toggle-btn')?.click(); soundLabel(); });
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.od-card-wrap')) e.stopPropagation(); });

  return {
    el,
    pearls(n, beads) {
      $('.od-count').textContent = n;
      const k = beads % 10;
      beadEls.forEach((b, i) => b.classList.toggle('on', i < k));
      const c = $('.od-neck'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    },
    necklace() { const c = $('.od-neck'); c.classList.add('done'); beadEls.forEach((b) => b.classList.add('on')); later(() => { c.classList.remove('done'); }, 900); },
    hearts(n, max) { $('.od-hearts').innerHTML = Array.from({ length: max }, (_, i) => `<span class="${i < n ? 'on' : ''}">${HEART}</span>`).join(''); $('.od-hearts').setAttribute('aria-label', `${n} од ${max} срца`); },
    mult(m) { const e = $('.od-mult'); e.hidden = m < 2; if (e.textContent !== `×${m}`) { e.textContent = `×${m}`; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } },
    power(kind, share) { const e = $('.od-power'); e.hidden = !kind; if (kind) { e.firstElementChild.textContent = POWER[kind][0]; e.style.setProperty('--c', POWER[kind][1]); e.lastElementChild.style.width = `${share * 100}%`; } },
    route(p) { $('.od-fill').style.width = `${p * 100}%`; $('.od-boat').style.left = `${p * 100}%`; },
    onPause(f) { $('.od-pause').addEventListener('click', f); $('.od-resume').addEventListener('click', f); },
    paused(on) { $('.od-paused').hidden = !on; soundLabel(); if (on) $('.od-resume').focus(); else document.activeElement?.blur?.(); },
    mission(text) { const e = $('.od-mission'); e.hidden = !text; if (text) e.innerHTML = `<small>Мисија</small> ${text}`; },
    missionDone() { const e = $('.od-mission'); e.classList.remove('won'); void e.offsetWidth; e.classList.add('won'); },
    coach(html, ms) { const e = $('.od-coach'); e.innerHTML = html; e.hidden = false; const id = (e._id = (e._id || 0) + 1); later(() => { if (e._id === id) e.hidden = true; }, ms); },
    /** A pearl flies from the boat into the necklace. */
    fly(x, y) {
      if (flying > 4 || !el.animate) return;
      flying++;
      const s = document.createElement('i'), r = $('.od-neck').getBoundingClientRect(), o = el.getBoundingClientRect();
      s.className = 'od-fly';
      $('.od-pops').append(s);
      const a = s.animate([{ transform: `translate(${x}px,${y}px) scale(1.2)` }, { transform: `translate(${r.left - o.left + r.width / 2}px,${r.top - o.top + r.height / 2}px) scale(.6)` }], { duration: 450, easing: 'cubic-bezier(.5,-.3,.7,1)' });
      a.onfinish = a.oncancel = () => { flying--; s.remove(); };
    },
    /** The lost heart breaks and the screen edge turns red. */
    hurt() { const h = $('.od-hearts'), lost = h.querySelector('span:not(.on)'); lost?.classList.add('lost'); h.classList.add('shake'); later(() => h.classList.remove('shake'), 700); const e = $('.od-hurt'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); },
    math(q) { const e = $('.od-math'); e.hidden = !q; el.classList.toggle('has-math', Boolean(q)); if (q) e.innerHTML = `<div><small>Влези во вистинската порта</small><b>${q.text.includes('?') ? q.text : `${q.text} = ?`}</b></div><div class="od-opts">${q.choices.map((c) => `<i>${c}</i>`).join('')}</div>`; },
    explain(html, ok) { const e = $('.od-explain'); e.hidden = false; e.className = `od-explain ${ok ? 'ok' : 'no'}`; e.innerHTML = html; const id = ++toastId; later(() => { if (id === toastId) e.hidden = true; }, ok ? 1300 : 3400); },
    toast(text, ms = 2200) { const e = $('.od-toast'); e.hidden = false; e.textContent = text; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); const id = (e._id = (e._id || 0) + 1); later(() => { if (e._id === id) e.hidden = true; }, ms); },
    pop(text, x, y, cls = '') { if (cls) $('.od-pops').querySelectorAll('.big').forEach((o) => o.remove()); const s = document.createElement('span'); s.className = cls; s.textContent = text; s.style.left = `${cls ? el.clientWidth < 760 ? el.clientWidth / 2 : Math.max(el.clientWidth * 0.36, Math.min(el.clientWidth * 0.64, x)) : x}px`; s.style.top = `${y}px`; $('.od-pops').append(s); later(() => s.remove(), 950); },
    flash(c) { const e = $('.od-flash'); e.style.background = c; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); },
    /** Question card. Wrong answers show a hint and stay on the card, so nobody gets stuck. Resolves true if right the first time. */
    ask({ kicker, title, fact, q, onAnswer }) {
      return new Promise((resolve) => {
        const w = $('.od-card-wrap');
        w.hidden = false;
        const voice = speakVoice();
        w.innerHTML = `<div class="od-holder"><div class="od-peek">${getMascotSVG('wave')}</div><div class="od-card" role="dialog" aria-label="${title}"><div class="od-card-head"><div><small>${kicker}</small><h2>${title}</h2></div>${voice ? '<button type="button" class="od-say" aria-label="Прочитај гласно">${PLAY}</button>' : ''}</div>
          ${fact ? `<p class="od-fact">${fact}</p>` : ''}<p class="od-q">${q.text}${/^[\d ×:+−?=]+$/.test(q.text) && !q.text.includes('?') ? ' = ?' : ''}</p>
          <div class="od-answers">${q.choices.map((c, i) => `<button type="button" data-i="${i}">${c}</button>`).join('')}</div><p class="od-hint" aria-live="polite"></p></div></div>`;
        const btns = [...w.querySelectorAll('.od-answers button')];
        // play, pause, play on
        const say = w.querySelector('.od-say');
        let voiceState = 'off', u = null;
        const setVoice = (s) => { voiceState = s; say.innerHTML = s === 'on' ? PAUSE : PLAY; say.setAttribute('aria-label', s === 'on' ? 'Пауза' : 'Прочитај гласно'); };
        const speak = () => { u = new SpeechSynthesisUtterance(`${fact || ''} ${q.text}`); const me = u; u.voice = voice; u.lang = voice.lang; u.rate = 0.92; u.onend = u.onerror = () => { if (u === me) setVoice('off'); }; speechSynthesis.cancel(); speechSynthesis.resume(); speechSynthesis.speak(u); setVoice('on'); };
        say?.addEventListener('click', () => {
          if (voiceState === 'on') { speechSynthesis.pause(); setVoice('paused'); }
          else if (voiceState === 'paused' && speechSynthesis.speaking) { speechSynthesis.resume(); setVoice('on'); }
          else speak();
        });
        let first = true, done = false;
        const choose = (i) => {
          const b = btns[i];
          if (!b || b.disabled || done) return;
          const ok = q.choices[i] === q.answer;
          onAnswer?.(ok);
          if (!ok) { first = false; b.disabled = true; b.classList.add('no'); w.querySelector('.od-peek').innerHTML = getMascotSVG('thinking'); w.querySelector('.od-hint').innerHTML = q.hint ? `Помош: ${q.hint}` : explainless(q); return; }
          done = true;
          window.speechSynthesis?.cancel?.();
          b.classList.add('yes');
          btns.forEach((x) => { x.disabled = true; });
          w.querySelector('.od-peek').innerHTML = getMascotSVG('cheer');
          // a blink of green, then straight on
          later(() => { window.removeEventListener('keydown', keyHandler); keyHandler = null; w.hidden = true; w.innerHTML = ''; resolve(first); }, 300);
        };
        btns.forEach((b, i) => b.addEventListener('click', () => choose(i)));
        keyHandler = (e) => { if ('123'.includes(e.key)) choose(+e.key - 1); };
        window.addEventListener('keydown', keyHandler);
      });
    },
    destroy() { timers.forEach(clearTimeout); if (keyHandler) window.removeEventListener('keydown', keyHandler); window.speechSynthesis?.cancel?.(); el.remove(); },
  };
}

function explainless(q) {
  if (!q.dots) return 'Пробај пак, полека.';
  const [a, b] = q.dots;
  if (q.op === '×') return `Помош: ${a} реда со по ${b} бисери.<span class="od-grid" style="grid-template-columns:repeat(${b},auto)">${'<i class="a"></i>'.repeat(a * b)}</span>`;
  if (q.op === '-') return `Помош: изброј ги бисерите што не се прецртани.<span class="od-grid ten">${'<i class="a"></i>'.repeat(a - b)}${'<i class="x"></i>'.repeat(b)}</span>`;
  return `Помош: изброј ги бисерите.<span class="od-grid ten">${'<i class="a"></i>'.repeat(a)}${'<i class="b"></i>'.repeat(b)}</span>`;
}
