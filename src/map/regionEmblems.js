// Светли, сончеви и анимирани SVG амблеми / налепници за 8-те краишта + Маскотата Рисче!

export function getMascotSVG(mood = 'happy') {
  const mouth =
    mood === 'cheer'
      ? '<path d="M36 53 Q44 63 52 53" fill="#e0523c" stroke="#5c2d1e" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M38 54 Q44 60 50 54" fill="none" stroke="#5c2d1e" stroke-width="2.2" stroke-linecap="round"/>';
  return `
    <svg class="mascot-svg" viewBox="0 0 88 88" role="img" aria-label="Рисче — твојот водич низ Македонија">
      <circle cx="44" cy="44" r="41" fill="#fff6de" stroke="#f0b429" stroke-width="3"/>
      <g class="svg-float">
        <!-- Уши на балкански рис со праменчиња -->
        <polygon points="20,34 17,12 35,24" fill="#d9873d" stroke="#78421b" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="22,29 21,17 31,24" fill="#f7c89c"/>
        <line x1="17" y1="12" x2="14" y2="7" stroke="#5c2d1e" stroke-width="2.5" stroke-linecap="round"/>
        <polygon points="68,34 71,12 53,24" fill="#d9873d" stroke="#78421b" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="66,29 67,17 57,24" fill="#f7c89c"/>
        <line x1="71" y1="12" x2="74" y2="7" stroke="#5c2d1e" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Глава и бушави образи -->
        <ellipse cx="44" cy="46" rx="25" ry="22" fill="#e59748" stroke="#78421b" stroke-width="2"/>
        <ellipse cx="44" cy="52" rx="15" ry="11" fill="#fff4e0"/>
        <!-- Очи со сјај -->
        <circle cx="34" cy="42" r="4.6" fill="#23323b"/>
        <circle cx="54" cy="42" r="4.6" fill="#23323b"/>
        <circle cx="32.7" cy="40.4" r="1.7" fill="#ffffff"/>
        <circle cx="52.7" cy="40.4" r="1.7" fill="#ffffff"/>
        <!-- Розови образи -->
        <ellipse cx="26" cy="49" rx="4.2" ry="2.5" fill="#f28d7d" opacity="0.7"/>
        <ellipse cx="62" cy="49" rx="4.2" ry="2.5" fill="#f28d7d" opacity="0.7"/>
        <!-- Носе и насмевка -->
        <polygon points="40,48 48,48 44,52" fill="#78421b"/>
        ${mouth}
        <!-- Истражувачко шалче -->
        <path d="M24 64 Q44 73 64 64 L60 72 Q44 79 28 72 Z" fill="#e0523c" stroke="#962b1b" stroke-width="1.5"/>
        <circle cx="44" cy="70" r="3.4" fill="#f7c948"/>
      </g>
    </svg>
  `;
}

export function getRegionEmblemSVG(regionId) {
  switch (regionId) {
    case 'skopski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Камен мост во Скопје">
          <defs>
            <linearGradient id="sk-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#7ec8f2"/>
              <stop offset="100%" stop-color="#daf0fc"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#sk-day)"/>
          <circle cx="94" cy="18" r="10" fill="#ffd24c" class="svg-pulse-slow"/>
          <path d="M0 44 Q32 22 68 44 Z" fill="#6ab066" opacity="0.65"/>
          <path d="M8 52 L8 38 L112 38 L112 52 L98 52 A10 10 0 0 0 78 52 L70 52 A10 10 0 0 0 50 52 L42 52 A10 10 0 0 0 22 52 Z"
                fill="#efe3cc" stroke="#9c7e54" stroke-width="1.6"/>
          <line x1="8" y1="36" x2="112" y2="36" stroke="#d99b38" stroke-width="2"/>
          <rect x="0" y="52" width="120" height="24" fill="#2aa3cc" opacity="0.88"/>
          <path d="M6 60 Q 22 55, 38 60 T 70 60 T 102 60 T 118 60" fill="none" stroke="#c8f2ff" stroke-width="2.2" class="svg-wave-flow"/>
          <path d="M2 67 Q 20 63, 36 67 T 68 67 T 100 67 T 116 67" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.8" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'jugozapaden':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Охридско Езеро и бисер">
          <defs>
            <linearGradient id="oh-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#76c8f5"/>
              <stop offset="68%" stop-color="#d2f1ff"/>
              <stop offset="68%" stop-color="#1ca2cc"/>
              <stop offset="100%" stop-color="#137ca3"/>
            </linearGradient>
            <radialGradient id="oh-pearl" cx="35%" cy="32%" r="62%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="55%" stop-color="#f7f2e8"/>
              <stop offset="100%" stop-color="#c9dae6"/>
            </radialGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#oh-day)"/>
          <path d="M8 52 Q 32 28, 54 52 Z" fill="#5da65e"/>
          <path d="M24 38 L24 27 L31 20 L38 27 L38 38 Z" fill="#f0d9b8" stroke="#966c44" stroke-width="1.2"/>
          <path d="M27 21 L31 15 L35 21 Z" fill="#d9523b"/>
          <circle cx="82" cy="36" r="15" fill="url(#oh-pearl)" stroke="#f0b429" stroke-width="2" class="svg-float"/>
          <circle cx="77" cy="30" r="3.4" fill="#ffffff"/>
          <path d="M6 61 Q 30 56, 54 61 T 102 61 T 118 61" fill="none" stroke="#c8f4ff" stroke-width="2.2" class="svg-wave-flow"/>
        </svg>`;

    case 'pelagoniski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Мозаик од Хераклеја">
          <rect width="120" height="76" rx="10" fill="#fff2d6"/>
          <g transform="translate(60,38)">
            <g class="svg-spin-slow">
              <circle r="28" fill="#fce4b3" stroke="#dfa02c" stroke-width="2" stroke-dasharray="5 3"/>
              <polygon points="0,-24 6,-7 24,0 6,7 0,24 -6,7 -24,0 -6,-7" fill="#e6a52e"/>
              <polygon points="0,-17 5,-5 17,0 5,5 0,17 -5,5 -17,0 -5,-5" fill="#d9523b" transform="rotate(45)"/>
            </g>
            <circle r="7.5" fill="#1e8eb3" stroke="#fff7e6" stroke-width="2"/>
          </g>
        </svg>`;

    case 'poloski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Шар Планина">
          <rect width="120" height="76" rx="10" fill="#9cd3f5"/>
          <circle cx="22" cy="18" r="8" fill="#ffe066"/>
          <polygon points="4,72 42,20 78,72" fill="#5e87a3"/>
          <polygon points="46,72 82,15 118,72" fill="#46708f"/>
          <polygon points="42,20 32,34 42,30 51,34" fill="#ffffff"/>
          <polygon points="82,15 70,32 82,27 93,33" fill="#ffffff"/>
          <circle cx="26" cy="18" r="2.2" fill="#ffffff" class="svg-snow-1"/>
          <circle cx="60" cy="12" r="2" fill="#ffffff" class="svg-snow-2"/>
          <circle cx="98" cy="20" r="2.4" fill="#ffffff" class="svg-snow-3"/>
        </svg>`;

    case 'vardarski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Слатки тиквешки гроздови">
          <rect width="120" height="76" rx="10" fill="#fff0c9"/>
          <circle cx="96" cy="18" r="10" fill="#ffc93c" class="svg-pulse-slow"/>
          <path d="M0 64 Q 60 48, 120 64 L120 76 L0 76 Z" fill="#85bf5b"/>
          <g class="svg-sway" transform-origin="58px 12px">
            <path d="M58 10 Q 66 15, 60 23" fill="none" stroke="#4f8a2e" stroke-width="2.5"/>
            <ellipse cx="45" cy="19" rx="10" ry="5.5" fill="#5da63a" transform="rotate(-18 45 19)"/>
            <circle cx="50" cy="31" r="6.2" fill="#9c2c5e"/>
            <circle cx="62" cy="31" r="6.2" fill="#b83b72"/>
            <circle cx="56" cy="40" r="6.2" fill="#85224e"/>
            <circle cx="67" cy="40" r="5.6" fill="#a83266"/>
            <circle cx="46" cy="40" r="5.6" fill="#85224e"/>
            <circle cx="56" cy="49" r="5.6" fill="#9c2c5e"/>
            <circle cx="63" cy="49" r="5.2" fill="#7d1f49"/>
            <circle cx="59" cy="57" r="4.8" fill="#b83b72"/>
          </g>
        </svg>`;

    case 'istocen':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Златни кочански оризишта">
          <rect width="120" height="76" rx="10" fill="#c7ecfa"/>
          <circle cx="24" cy="17" r="9" fill="#ffd24c"/>
          <path d="M6 34 Q 60 22, 114 34 L 114 45 Q 60 33, 6 45 Z" fill="#6bb84f"/>
          <path d="M6 46 Q 60 34, 114 46 L 114 57 Q 60 45, 6 57 Z" fill="#95c94f"/>
          <path d="M6 58 Q 60 46, 114 58 L 114 72 L 6 72 Z" fill="#e8be4a"/>
          <path d="M14 40 Q 60 29, 106 40" fill="none" stroke="#47c4eb" stroke-width="2.2" class="svg-wave-flow"/>
          <path d="M14 52 Q 60 41, 106 52" fill="none" stroke="#47c4eb" stroke-width="2.2" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'jugoistocen':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Дојранско Езеро и рипка">
          <rect width="120" height="76" rx="10" fill="#b3e8f5"/>
          <rect y="48" width="120" height="28" fill="#23a89d"/>
          <circle cx="94" cy="19" r="10" fill="#ffd24c" class="svg-pulse-slow"/>
          <g class="svg-sway" transform-origin="26px 64px">
            <path d="M22 68 Q 20 40, 26 18" stroke="#4a8c3f" stroke-width="2.4" fill="none"/>
            <ellipse cx="26" cy="22" rx="2.8" ry="6.5" fill="#8f5b2e"/>
            <path d="M32 68 Q 36 42, 34 22" stroke="#5ea84d" stroke-width="2" fill="none"/>
          </g>
          <g class="svg-float">
            <path d="M54 44 Q 70 33, 84 44 Q 70 55, 54 44 Z M84 44 L94 37 L94 51 Z" fill="#f5a631" stroke="#a66212" stroke-width="1.2"/>
            <circle cx="63" cy="42" r="2" fill="#1e2e3b"/>
          </g>
          <path d="M8 62 Q 36 57, 64 62 T 114 62" fill="none" stroke="#c8fff8" stroke-width="2.2" class="svg-wave-flow"/>
        </svg>`;

    case 'severoistocen':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Сончевиот календар Кокино">
          <defs>
            <linearGradient id="kk-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f7b768"/>
              <stop offset="100%" stop-color="#ffecc7"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#kk-day)"/>
          <g class="svg-pulse-slow">
            <circle cx="60" cy="26" r="11" fill="#ffbe2e"/>
            <line x1="60" y1="6" x2="60" y2="12" stroke="#ff9f1c" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="41" y1="14" x2="46" y2="18" stroke="#ff9f1c" stroke-width="2" stroke-linecap="round"/>
            <line x1="79" y1="14" x2="74" y2="18" stroke="#ff9f1c" stroke-width="2" stroke-linecap="round"/>
          </g>
          <polygon points="14,72 32,28 50,35 50,72" fill="#9c7e62" stroke="#634b36" stroke-width="1.4"/>
          <polygon points="70,72 70,35 88,28 106,72" fill="#876b51" stroke="#634b36" stroke-width="1.4"/>
          <line x1="60" y1="26" x2="60" y2="72" stroke="#ffda47" stroke-width="2.6" stroke-dasharray="4 3" class="svg-wave-flow"/>
        </svg>`;

    default:
      return '';
  }
}
