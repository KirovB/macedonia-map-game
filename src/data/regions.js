// Географски податоци и детски содржини за 8-те краишта на Македонија
// Координатите се во [должина (lon), ширина (lat)] за точна картографска проекција.
// Вистинските граници, езера и реки доаѓаат од geo.js (tools/bake_map.py).

import { REGION_POLYGONS, LAKE_POLYGONS, RIVER_LINES } from './geo.js';

export const MAP_BOUNDS = {
  minLon: 20.42,
  maxLon: 23.08,
  minLat: 40.82,
  maxLat: 42.40,
  centerLon: 21.74,
  centerLat: 41.61,
  cosLat: Math.cos((41.61 * Math.PI) / 180),
};

export function lonLatToWorld(lon, lat) {
  const scale = 6.2;
  const x = (lon - MAP_BOUNDS.centerLon) * MAP_BOUNDS.cosLat * scale;
  const z = -(lat - MAP_BOUNDS.centerLat) * scale;
  return { x, z };
}

export function lonLatToSvg(lon, lat) {
  const w = 1000;
  const h = 760;
  const padX = 72;
  const padY = 58;
  const spanX = (MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon) * MAP_BOUNDS.cosLat;
  const spanY = MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat;
  const scale = Math.min((w - padX * 2) / spanX, (h - padY * 2) / spanY);
  const offsetX = (w - spanX * scale) / 2;
  const offsetY = (h - spanY * scale) / 2;
  const x = offsetX + (lon - MAP_BOUNDS.minLon) * MAP_BOUNDS.cosLat * scale;
  const y = offsetY + (MAP_BOUNDS.maxLat - lat) * scale;
  return { x, y };
}

export const REGIONS = [
  {
    id: 'skopski',
    play: 'Мост',
    paint: '#f2a08c',
    name: 'Скопски крај',
    shortName: 'Скопје',
    capital: 'Скопје',
    cities: ['Скопје', 'Водно', 'Матка'],
    center: [21.43, 41.99],
    elevationLabel: 'Планина Водно (1.066 м)',
    landmark: 'Камениот мост и Калето',
    accent: '#d9523b',
    tint: [0.85, 0.56, 0.44],
    dioramaColor: [0.95, 0.49, 0.41],
    shortFact: 'Камениот мост во Скопје има 12 сводови и ја чува реката Вардар повеќе од 500 години!',
    stickerName: 'Златен Камен мост',
    mascotLine: 'Во Скопје, стариот Камен мост ја чува реката Вардар веќе повеќе од 500 години!',
    funFact:
      'Камениот мост во Скопје има 12 камени сводови и е стар повеќе од пет векови — ги поврзува стариот и новиот дел на градот!',
    description:
      'Главниот град покрај реката Вардар, со познатиот Камен мост, тврдината Кале и зелената планина Водно.',
    game: {
      id: 'skopje-bridge',
      title: 'Градител на Камениот Мост',
      subtitle: 'Изгради го мостот над реката Вардар',
      badge: 'Градење',
      timed: false,
      instructions:
        'Спуштај ги камените коцки една врз друга кога светлечката линија ќе стане зелена! Постави 8 коцки за да го завршиш мостот.',
      controls: 'Допри го екранот, кликни или притисни Space',
    },
    polygon: null,
  },
  {
    id: 'jugozapaden',
    play: 'Кајче',
    paint: '#8fd0ea',
    name: 'Охридски крај',
    shortName: 'Охрид',
    capital: 'Охрид',
    cities: ['Охрид', 'Струга', 'Кичево', 'Дебар'],
    center: [20.80, 41.15],
    elevationLabel: 'Галичица (2.254 м)',
    landmark: 'Охридско Езеро и Канео',
    accent: '#1a94b8',
    tint: [0.36, 0.72, 0.78],
    dioramaColor: [0.30, 0.79, 0.89],
    shortFact: 'Охридското Езеро е едно од најстарите езера на светот, а луѓето покрај него ги прават сјајните охридски бисери!',
    stickerName: 'Сјаен Охридски бисер',
    mascotLine: 'Охридското Езеро е старо повеќе од 3 милиони години и во него живеат уникатни рипчиња!',
    funFact:
      'Охридското Езеро е едно од најстарите и најдлабоките езера во Европа, а прочуените охридски бисери се прават со тајна рецепта од сјајот на рипката плашица!',
    description:
      'Синото бистро Охридско Езеро, црквичката Канео на карпата, планината Галичица и светкавите бисери.',
    game: {
      id: 'ohrid-pearl',
      title: 'Фати ја пастрмката!',
      subtitle: 'Пловидба со дрвено кајче по езерото',
      badge: 'Пловидба',
      timed: true,
      immersive: true,
      ownHud: true,
      instant: true,
      instructions:
        'Плови од Заливот на коските до Канео! Повлечи лево или десно за да свртиш, а нагоре за да скокнеш. Сметај, одговарај и собирај бисери!',
      controls: 'Повлечи лево, десно или нагоре. На тастатура: стрелки',
    },
    polygon: null,
  },
  {
    id: 'pelagoniski',
    play: 'Мозаик',
    paint: '#f5cf74',
    name: 'Пелагониски крај',
    shortName: 'Битола',
    capital: 'Битола',
    cities: ['Битола', 'Прилеп', 'Крушево', 'Ресен'],
    center: [21.34, 41.05],
    elevationLabel: 'Пелистер (2.601 м)',
    landmark: 'Хераклеја и Пелистер',
    accent: '#dfa02c',
    tint: [0.84, 0.72, 0.42],
    dioramaColor: [0.97, 0.82, 0.34],
    shortFact: 'Во древната Хераклеја кај Битола блескаат шарени мозаици, а над неа се издига Пелистер!',
    stickerName: 'Мозаик од Хераклеја',
    mascotLine: 'Во Битола се наоѓа древниот град Хераклеја, полн со шарени камени мозаици од пауни и цвеќиња!',
    funFact:
      'На планината Пелистер над Битола расте реткиот бор молика и се кријат две бистри планински езера наречени „Пелистерски очи“!',
    description:
      'Широкото сончево поле Пелагонија, убавата Битола, високиот Пелистер и шарените мозаици на Хераклеја.',
    game: {
      id: 'pelagonija-mosaic',
      title: 'Мозаикот на Хераклеја',
      subtitle: 'Спој ја тајната шарена слика',
      badge: 'Загатка',
      timed: false,
      instructions:
        'Допри ги надворешните плочки за да ги завртиш и да ги споиш златните линии околу пауновиот мозаик. Ако заглавиш, кликни „Помош 💡“!',
      controls: 'Кликни или допри плочка за вртење',
    },
    polygon: null,
  },
  {
    id: 'poloski',
    play: 'Скии',
    paint: '#dfe9f3',
    name: 'Полошки крај',
    shortName: 'Тетово',
    capital: 'Тетово',
    cities: ['Тетово', 'Гостивар', 'Маврово'],
    center: [20.95, 41.97],
    elevationLabel: 'Кораб (2.764 м) · Шара',
    landmark: 'Шар Планина и Попова Шапка',
    accent: '#3e84b8',
    tint: [0.66, 0.78, 0.86],
    dioramaColor: [0.54, 0.73, 0.96],
    shortFact: 'На Шар Планина и Кораб се највисоките снежни врвови и домот на реткиот балкански рис!',
    stickerName: 'Снегулка од Шара',
    mascotLine: 'На Шар Планина живее храброто куче шарпланинец и има најубави снежни патеки за скијање!',
    funFact:
      'Врвот Кораб (2.764 м) е највисокиот врв во Македонија, а во шумите на Шар Планина и Маврово живее реткиот балкански рис — токму како мене!',
    description:
      'Највисоките снежни планини Шар Планина и Кораб, зеленото Маврово и шарените улици на Тетово.',
    game: {
      id: 'polog-ski',
      title: 'Спуст од Шар Планина',
      subtitle: 'Весело скијање на Попова Шапка',
      badge: 'Скијање',
      timed: true,
      instructions:
        'Спушти се по белата снежна патека и помини низ 10 светлечки ски-порти на Попова Шапка!',
      controls: 'Влечи лево-десно или стрелки Лево / Десно',
    },
    polygon: null,
  },
  {
    id: 'vardarski',
    play: 'Грозје',
    paint: '#c9a5dd',
    name: 'Вардарски крај',
    shortName: 'Велес и Кавадарци',
    capital: 'Велес / Кавадарци',
    cities: ['Велес', 'Кавадарци', 'Неготино', 'Стоби'],
    center: [21.92, 41.52],
    elevationLabel: 'Кожуф (2.166 м)',
    landmark: 'Тиквешките лозја и Стоби',
    accent: '#a93b62',
    tint: [0.76, 0.50, 0.56],
    dioramaColor: [0.78, 0.46, 0.80],
    shortFact: 'Во сончевата Тиквешија растат најслатките гроздови покрај древниот театар Стоби!',
    stickerName: 'Сладок Тиквешки грозд',
    mascotLine: 'Во сончевата Тиквешија растат најслатките гроздови и се крие древниот театар Стоби!',
    funFact:
      'Тиквешијата е еден од најсончевите делови на Македонија — токму затоа грозјето таму е толку слатко и сочно!',
    description:
      'Сончевата долина на реката Вардар, полна со слатки гроздови, овоштарници и древниот град Стоби.',
    game: {
      id: 'vardar-harvest',
      title: 'Берба во Тиквешија',
      subtitle: 'Собери слатки гроздови во кошницата',
      badge: 'Берба',
      timed: true,
      instructions:
        'Движи ја плетената кошница под виновата лоза, фати барем 10 сочни гроздови и пази се од ладните ледени топчиња!',
      controls: 'Движи со прст/глувче или стрелки Лево / Десно',
    },
    polygon: null,
  },
  {
    id: 'istocen',
    play: 'Ориз',
    paint: '#b9dc7a',
    name: 'Источен крај',
    shortName: 'Штип и Кочани',
    capital: 'Штип / Кочани',
    cities: ['Штип', 'Кочани', 'Берово', 'Делчево'],
    center: [22.42, 41.85],
    elevationLabel: 'Осогово (2.085 м)',
    landmark: 'Кочански оризишта и Берово',
    accent: '#489942',
    tint: [0.54, 0.74, 0.44],
    dioramaColor: [0.52, 0.85, 0.40],
    shortFact: 'Кочанското Поле е познато по своето „бело злато“ — вкусниот ориз наводнуван од Брегалница!',
    stickerName: 'Златен кочански ориз',
    mascotLine: 'Во Кочани оризот расте во полиња полни со чиста вода од реката Брегалница!',
    funFact:
      'Кочанското Поле е познато по своето „бело злато“ — вкусниот кочански ориз, а близу Берово има мирисливи борови шуми со најчист воздух!',
    description:
      'Зеленото Кочанско Поле со реката Брегалница, тврдината Исар во Штип и боровите шуми на Берово.',
    game: {
      id: 'east-rice',
      title: 'Воден лавиринт во Кочани',
      subtitle: 'Наводни ги сите 3 оризови полиња',
      badge: 'Воден лавиринт',
      timed: false,
      instructions:
        'Допри ги водните канали за да ги завртиш и да ја доведеш сината вода од изворот 🌊 до сите 3 оризови полиња 🌾!',
      controls: 'Кликни канал за вртење (има и копче Помош 💡)',
    },
    polygon: null,
  },
  {
    id: 'jugoistocen',
    play: 'Градина',
    paint: '#8fd3a0',
    name: 'Струмички крај',
    shortName: 'Струмица',
    capital: 'Струмица',
    cities: ['Струмица', 'Радовиш'],
    center: [22.6, 41.52],
    elevationLabel: 'Беласица (2.029 м)',
    landmark: 'Струмичко Поле',
    accent: '#3f9a4c',
    tint: [0.40, 0.74, 0.62],
    dioramaColor: [0.27, 0.82, 0.68],
    shortFact: 'Струмичкото Поле е полно со градини. Тука растат домати, пиперки и лубеници!',
    stickerName: 'Златна пиперка',
    mascotLine: 'Струмичкото Поле е полно со градини. Тука растат домати, пиперки и лубеници!',
    funFact:
      'Во близина на Струмица се наоѓа Смоларскиот водопад — висок дури 39,5 метри, опкружен со 100-годишни букови дрвја!',
    description:
      'Топлиот сончев југоисток со планината Беласица, високиот Смоларски водопад и плодното Струмичко Поле.',
    game: {
      id: 'strumica-farm',
      title: 'Струмичка градина',
      subtitle: 'Сади, полевај и бери',
      badge: 'Градина',
      timed: true,
      immersive: true,
      ownHud: true,
      instant: true,
      instructions: 'Посади, полеј и набери што сака купувачот!',
      controls: 'Допри или влечи преку земјата. Семе: 1, 2, 3',
    },
    polygon: null,
  },
  {
    id: 'dojran',
    play: 'Риби',
    paint: '#7fd0cc',
    name: 'Дојран',
    shortName: 'Дојран',
    capital: 'Дојран',
    cities: ['Дојран', 'Гевгелија'],
    center: [22.6, 41.23],
    elevationLabel: 'Беласица (2.029 м)',
    landmark: 'Дојранско Езеро и Смоларски водопад',
    accent: '#239980',
    tint: [0.40, 0.74, 0.62],
    dioramaColor: [0.27, 0.82, 0.68],
    shortFact: 'На Дојранско Езеро рибарите со векови ловат риба заедно со пријателски водни птици!',
    stickerName: 'Златна дојранска рипка',
    mascotLine: 'На Дојранско Езеро рибарите со векови ловат риба заедно со пријателски водни птици!',
    funFact:
      'Дојранските рибари ловат со мандри: огради од трска што ја собираат рибата. Им помагаат и водните птици!',
    description:
      'Малото топло Дојранско Езеро со трска, птици и рибарски куќички.',
    game: {
      id: 'southeast-dojran',
      title: 'Рибар на Дојранско Езеро',
      subtitle: 'Улови рипчиња во оградата од трски',
      badge: 'Риболов',
      timed: false,
      instructions:
        'Кога рипчињата ќе впловат во кругот од трски и кругот ќе светне ЗЕЛЕНО, притисни го копчето за да ја затвориш вратичката! Улови барем 6 рипчиња.',
      controls: 'Копче „Затвори мандра!“, клик или Space',
    },
    polygon: null,
  },
  {
    id: 'severoistocen',
    play: 'Сонце',
    paint: '#f7b777',
    name: 'Североисточен крај',
    shortName: 'Куманово и Кратово',
    capital: 'Куманово / Кратово',
    cities: ['Куманово', 'Кратово', 'Крива Паланка', 'Кокино'],
    center: [21.96, 42.15],
    elevationLabel: 'Осогово — Руен (2.252 м)',
    landmark: 'Сончевите карпи Кокино и Кратово',
    accent: '#c97b32',
    tint: [0.80, 0.64, 0.44],
    dioramaColor: [0.96, 0.68, 0.34],
    shortFact: 'Карпите на Кокино пред 4.000 години служеле како џиновски сончев календар под отворено небо!',
    stickerName: 'Сонцето од Кокино',
    mascotLine: 'Пред речиси 4.000 години луѓето на Кокино ги користеле карпите како џиновски сончев календар!',
    funFact:
      'НАСА ја вброи Кокино меѓу четирите најстари камени опсерватории во целиот свет — таму има и камени тронови за гледање на изгрејсонцето!',
    description:
      'Магичните камени тронови на древната опсерваторија Кокино и бајковитите камени кули и мостови на Кратово.',
    game: {
      id: 'northeast-kokino',
      title: 'Сончевиот календар Кокино',
      subtitle: 'Насочи го сончевиот зрак низ карпите',
      badge: 'Сончева загатка',
      timed: false,
      instructions:
        'Помести го Сонцето лево или десно додека златниот зрак не заблеска силно низ означениот камен процеп за Лето, Пролет и Зима!',
      controls: 'Влечи го Сонцето на небото, лизгач или стрелки + Потврди',
    },
    polygon: null,
  },
];

// Езера поставени удобно и длабоко во нивните котлини (никогаш надвор од рабовите!)
// Dojran and Strumica share one statistical region; the map cuts it in two at this latitude
const CUT = 41.35;
function clip(poly, south) {
  const out = [], inside = (p) => (p[1] < CUT) === south;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push([a[0] + ((b[0] - a[0]) * (CUT - a[1])) / (b[1] - a[1]), CUT]);
  });
  return out;
}
for (const r of REGIONS) r.polygon = REGION_POLYGONS[r.id];
REGIONS.find((r) => r.id === 'dojran').polygon = clip(REGION_POLYGONS.jugoistocen, true);
REGIONS.find((r) => r.id === 'jugoistocen').polygon = clip(REGION_POLYGONS.jugoistocen, false);

export const LAKES = [
  {
    id: 'ohrid',
    name: 'Охридско Езеро',
    center: [20.73, 41.04],
    polygon: null,
  },
  {
    id: 'prespa',
    name: 'Преспанско Езеро',
    center: [21.02, 40.95],
    polygon: null,
  },
  {
    id: 'dojran',
    name: 'Дојранско Езеро',
    center: [22.72, 41.21],
    polygon: null,
  },
];

for (const l of LAKES) l.polygon = LAKE_POLYGONS[l.id];

export const RIVERS = RIVER_LINES.map((r, i) => ({
  id: `river-${i}`,
  width: Math.min(3.4, 0.9 + Math.log2(r.km2 / 400) * 0.45),
  points: r.points,
}));

export const PEAKS = [
  { name: 'Кораб', elev: 2764, pos: [20.55, 41.79] },
  { name: 'Титов Врв', elev: 2747, pos: [20.80, 41.99] },
  { name: 'Пелистер', elev: 2601, pos: [21.18, 41.00] },
  { name: 'Солунска Глава', elev: 2540, pos: [21.40, 41.70] },
  { name: 'Галичица', elev: 2254, pos: [20.86, 40.99] },
  { name: 'Руен (Осогово)', elev: 2252, pos: [22.51, 42.15] },
  { name: 'Кожуф', elev: 2166, pos: [22.19, 41.17] },
  { name: 'Беласица', elev: 2029, pos: [22.84, 41.34] },
];

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
