// Математика што се прилагодува на детето + прашања за местата покрај Охридското Езеро.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };

function withChoices(q, near) {
  const set = new Set([q.answer]);
  for (const n of shuffle(near)) { if (set.size === 3) break; if (n >= 0 && Number.isInteger(n)) set.add(n); }
  for (let d = 1; set.size < 3; d++) set.add(q.answer + d);
  return { ...q, choices: shuffle([...set]) };
}

const EASY = [
  () => { const a = int(1, 6), b = int(1, 10 - a); return withChoices({ text: `${a} + ${b}`, answer: a + b, dots: [a, b], op: '+' }, [a + b - 1, a + b + 1, a + b + 2]); },
  () => { const a = int(2, 9); return withChoices({ text: `${a} + ? = 10`, answer: 10 - a, dots: [a, 10 - a], op: '+' }, [11 - a, 9 - a, a]); },
  () => { const a = int(4, 10), b = int(2, 9); return withChoices({ text: `${a} + ${b}`, answer: a + b, dots: [a, b], op: '+' }, [a + b - 1, a + b + 1, a + b - 2]); },
  () => { const a = int(6, 18), b = int(2, Math.min(9, a - 1)); return withChoices({ text: `${a} − ${b}`, answer: a - b, dots: [a, b], op: '-' }, [a - b - 1, a - b + 1, a - b + 2]); },
  () => { const a = int(1, 7) * 10, b = int(1, 9 - a / 10) * 10; return withChoices({ text: `${a} + ${b}`, answer: a + b }, [a + b - 10, a + b + 10, a + b + 1]); },
  () => { const a = pick([2, 5, 10]), b = int(2, 6); return withChoices({ text: `${b} × ${a}`, answer: a * b, dots: [b, a], op: '×' }, [a * b - a, a * b + a, a + b]); },
];
const HARD = [
  () => { const a = int(14, 68), b = int(12, 98 - a > 12 ? 98 - a : 12); return withChoices({ text: `${a} + ${b}`, answer: a + b }, [a + b - 10, a + b + 10, a + b + 1, a + b - 1]); },
  () => { const a = int(35, 96), b = int(12, a - 8); return withChoices({ text: `${a} − ${b}`, answer: a - b }, [a - b + 10, a - b - 10, a - b + 2]); },
  () => { const a = int(3, 9), b = int(3, 9); return withChoices({ text: `${a} × ${b}`, answer: a * b, dots: [a, b], op: '×' }, [a * b + a, a * b - b, a * b + 1]); },
  () => { const a = int(3, 9), b = int(3, 9); return withChoices({ text: `${a * b} : ${a}`, answer: b, dots: [b, a], op: '×' }, [b + 1, b - 1, a === b ? b + 2 : a]); },
  () => { const a = int(3, 8), b = int(3, 8), c = int(2, 12); return withChoices({ text: `${a} × ${b} + ${c}`, answer: a * b + c }, [a * (b + c), a * b + c + a, a * b + c - 1, a * b]); },
  () => { const a = int(4, 9), b = int(4, 9); return withChoices({ text: `${a} × ? = ${a * b}`, answer: b, dots: [a, b], op: '×' }, [b + 1, b - 1, b + 2]); },
];

/** Raises the level after two right answers in a row, lowers it after a mistake. */
export function createMath(hard, saved = 0) {
  let level = Math.max(0, Math.min(5, saved)), run = 0, last = '';
  const set = hard ? HARD : EASY;
  return {
    next() {
      let q;
      do { q = set[Math.random() < 0.7 ? level : int(0, level)](); } while (q.text === last);
      last = q.text;
      return q;
    },
    result(ok) {
      run = ok ? run + 1 : 0;
      if (ok && run >= 2) { level = Math.min(5, level + 1); run = 0; }
      if (!ok) level = Math.max(0, level - 1);
    },
    get level() { return level; },
  };
}

/** A small picture that explains the answer with pearls. */
export function explainHTML(q) {
  const full = q.text.includes('?') ? q.text.replace('?', `<b>${q.answer}</b>`) : `${q.text} = <b>${q.answer}</b>`;
  let pic = '';
  if (q.dots) {
    const [a, b] = q.dots;
    const dot = (c, n) => `<i class="${c}"></i>`.repeat(n);
    if (q.op === '×' && a * b <= 81) pic = `<span class="od-grid" style="grid-template-columns:repeat(${b},auto)">${dot('a', a * b)}</span>`;
    if (q.op === '+' && a + b <= 20) pic = `<span class="od-grid ten">${dot('a', a)}${dot('b', b)}</span>`;
    if (q.op === '-') pic = `<span class="od-grid ten">${dot('a', a - b)}${dot('x', b)}</span>`;
  }
  return `<span class="od-sum">${full}</span>${pic}`;
}

const PLACES = {
  bay: {
    name: 'Заливот на коските',
    fact: 'Пред околу 3000 години тука луѓето живееле во куќи над водата. Денес можеш да ги посетиш!',
    quiz: [
      { text: 'На што стојат куќите во Заливот на коските?', choices: ['На дрвени столбови', 'На бродови', 'На камења'], hint: 'Погледни под куќите. Што гледаш во водата?' },
      { text: 'Со што биле покриени старите куќи?', choices: ['Со слама и трска', 'Со стакло', 'Со метал'], hint: 'Погледни ги покривите. Трската расте покрај езерото!' },
    ],
    math: {
      easy: [{ text: 'Има 2 тркалезни и 6 четвртести куќи. Колку куќи има вкупно?', answer: 8, near: [7, 9, 4], hint: 'Почни од 6 и изброј уште 2.' }],
      hard: [{ text: 'Селото имало околу 20 куќи. Денес се изградени 8. Колку недостигаат?', answer: 12, near: [11, 13, 28], hint: 'Од 20 одземи 8.' }, { text: 'Во секоја од 8 куќи живеат по 5 лица. Колку лица има?', answer: 40, near: [35, 45, 13], hint: '8 × 5 е исто како 5 × 8.' }],
    },
  },
  town: {
    name: 'Стариот град Охрид',
    fact: 'Над градот стои Самоиловата тврдина. Езерото е длабоко 288 метри и во него живеат видови што ги нема никаде на светот!',
    quiz: [
      { text: 'Која риба живее само во Охридското Езеро?', choices: ['Охридската пастрмка', 'Ајкулата', 'Златната рипка'], hint: 'Името на рибата го кажува и местото!' },
      { text: 'Чија тврдина стои над Охрид?', choices: ['На цар Самоил', 'На крал Артур', 'На Рисче'], hint: 'Се вика Самоилова тврдина.' },
      { text: 'Која река истекува од Охридското Езеро?', choices: ['Црн Дрим', 'Вардар', 'Брегалница'], hint: 'Истекува во Струга и има боја во името.' },
    ],
    math: {
      easy: [{ text: 'Во пристаништето има 9 кајчиња. Дојдоа уште 4. Колку се сега?', answer: 13, near: [12, 14, 5], hint: '9 и 1 се 10. Додади уште 3.' }, { text: 'Рибар фати 12 риби, а 5 ги пушти назад. Колку му останаа?', answer: 7, near: [6, 8, 17], hint: 'Од 12 врати се 5 чекори наназад.' }],
      hard: [{ text: 'Езерото е длабоко 288 метри. Нуркач робот е на 200 метри. Уште колку метри до дното?', answer: 88, near: [78, 98, 188], hint: '288 − 200' }, { text: '6 кајчиња носат по 7 патници. Колку патници има?', answer: 42, near: [36, 48, 13], hint: '6 × 7 е за 6 повеќе од 6 × 6.' }],
    },
  },
  kaneo: {
    name: 'Свети Јован Канео',
    fact: 'Црквата Свети Јован стои на карпа над езерото. Охридските бисери се прават со сјајни лушпи од рипката плашица!',
    quiz: [
      { text: 'Што им дава сјај на охридските бисери?', choices: ['Лушпите од плашица', 'Песокот', 'Снегот'], hint: 'Малата сребрена рипка што скока од водата!' },
      { text: 'Каде стои црквата Канео?', choices: ['На карпа над езерото', 'Во пустина', 'На остров со палми'], hint: 'Погледни ја! Што има под неа?' },
    ],
    math: {
      easy: [{ text: 'Едно ѓерданче има 10 бисери. Колку бисери имаат 2 ѓерданчиња?', answer: 20, near: [12, 10, 30], hint: '10 и уште 10.' }, { text: 'Кулата на Канео има 8 страни. Изброја 5. Уште колку?', answer: 3, near: [2, 4, 13], hint: 'Од 5 до 8: 6, 7, 8.' }],
      hard: [{ text: 'За ѓердан требаат 24 бисери. Колку бисери требаат за 3 ѓердани?', answer: 72, near: [62, 48, 27], hint: '3 × 20 и 3 × 4.' }, { text: '56 бисери делиме на 7 еднакви ѓердани. По колку бисери има секој?', answer: 8, near: [7, 9, 6], hint: 'Кој број по 7 дава 56?' }],
    },
  },
};

export function stationQuestions(id, hard) {
  const p = PLACES[id];
  const q = pick(p.quiz);
  const m = pick(p.math[hard ? 'hard' : 'easy']);
  return { name: p.name, fact: p.fact, list: [{ ...q, answer: q.choices[0], choices: shuffle(q.choices) }, withChoices({ ...m }, m.near)] };
}
