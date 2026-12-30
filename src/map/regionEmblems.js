// Уникатни анимирани SVG амблеми за секој од 8-те региони на Македонија

export function getRegionEmblemSVG(regionId) {
  switch (regionId) {
    case 'skopski':
      // Камен мост над анимираните бранови на Вардар
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Скопски регион — Камен мост">
          <defs>
            <linearGradient id="sk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#c97a40" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#1b262c" stop-opacity="0.1"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="8" fill="url(#sk-sky)"/>
          <circle cx="92" cy="20" r="9" fill="#e5b85c" class="svg-pulse-slow"/>
          <path d="M8 52 L8 38 L112 38 L112 52 L98 52 A10 10 0 0 0 78 52 L70 52 A10 10 0 0 0 50 52 L42 52 A10 10 0 0 0 22 52 Z"
                fill="#d9cbb8" stroke="#8a7256" stroke-width="1.4"/>
          <line x1="8" y1="36" x2="112" y2="36" stroke="#c89b3c" stroke-width="1.6"/>
          <path d="M6 59 Q 22 54, 38 59 T 70 59 T 102 59 T 118 59" fill="none" stroke="#4ba3c3" stroke-width="2" class="svg-wave-flow"/>
          <path d="M2 65 Q 20 61, 36 65 T 68 65 T 100 65 T 116 65" fill="none" stroke="#7fd1e8" stroke-width="1.4" opacity="0.7" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'jugozapaden':
      // Охридски бисер и силуета на Св. Јован Канео
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Југозападен регион — Охридско Езеро и бисер">
          <defs>
            <radialGradient id="oh-pearl" cx="38%" cy="35%" r="60%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="55%" stop-color="#e8e2d5"/>
              <stop offset="100%" stop-color="#a8b8c4"/>
            </radialGradient>
          </defs>
          <rect width="120" height="76" rx="8" fill="#123040" fill-opacity="0.45"/>
          <path d="M12 52 Q 35 30, 56 50 L 12 56 Z" fill="#3a4c42"/>
          <path d="M28 38 L28 28 L34 22 L40 28 L40 38 Z" fill="#c97b54" stroke="#f0dcc4" stroke-width="1"/>
          <path d="M31 22 L34 17 L37 22 Z" fill="#9c3f2e"/>
          <circle cx="80" cy="36" r="14" fill="url(#oh-pearl)" stroke="#c89b3c" stroke-width="1.3" class="svg-float"/>
          <circle cx="75" cy="31" r="3" fill="#fff" opacity="0.85" class="svg-twinkle"/>
          <path d="M6 60 Q 30 55, 54 60 T 102 60 T 118 60" fill="none" stroke="#4ea8c8" stroke-width="2" class="svg-wave-flow"/>
          <path d="M14 67 Q 38 63, 62 67 T 110 67" fill="none" stroke="#8ad5ec" stroke-width="1.3" opacity="0.7" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'pelagoniski':
      // Мозаик розета од Хераклеја и Пелистер
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Пелагониски регион — Хераклеја">
          <rect width="120" height="76" rx="8" fill="#2b2116" fill-opacity="0.45"/>
          <g transform="translate(60,38)">
            <g class="svg-spin-slow">
              <circle r="26" fill="none" stroke="#c89b3c" stroke-width="1.4" stroke-dasharray="4 3"/>
              <polygon points="0,-22 5,-6 22,0 5,6 0,22 -5,6 -22,0 -5,-6" fill="#d4a44a" opacity="0.85"/>
              <polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4" fill="#a83228" transform="rotate(45)"/>
            </g>
            <circle r="6" fill="#f2e6cf" stroke="#8b6523" stroke-width="1.2"/>
          </g>
        </svg>`;

    case 'poloski':
      // Шар Планина со снежни врвови и паѓање снег
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Полошки регион — Шар Планина">
          <rect width="120" height="76" rx="8" fill="#182734" fill-opacity="0.5"/>
          <polygon points="6,68 42,20 76,68" fill="#4f6473"/>
          <polygon points="48,68 82,16 116,68" fill="#3a4f5e"/>
          <polygon points="42,20 33,33 42,30 50,33" fill="#f4f7fa"/>
          <polygon points="82,16 71,32 82,28 92,33" fill="#ffffff"/>
          <circle cx="24" cy="18" r="2" fill="#e8f3fa" class="svg-snow-1"/>
          <circle cx="58" cy="12" r="1.8" fill="#e8f3fa" class="svg-snow-2"/>
          <circle cx="98" cy="20" r="2.2" fill="#e8f3fa" class="svg-snow-3"/>
          <circle cx="72" cy="10" r="1.5" fill="#e8f3fa" class="svg-snow-1"/>
        </svg>`;

    case 'vardarski':
      // Грозд Вранец и сончеви лозја на Тиквешија
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Вардарски регион — Тиквешки лозја">
          <rect width="120" height="76" rx="8" fill="#2c171b" fill-opacity="0.45"/>
          <path d="M8 62 Q 60 44, 112 62" fill="none" stroke="#6f8746" stroke-width="2" opacity="0.6"/>
          <g class="svg-sway" transform-origin="60px 14px">
            <path d="M60 12 Q 68 16, 62 24" fill="none" stroke="#7d9c4d" stroke-width="2.2"/>
            <ellipse cx="48" cy="20" rx="9" ry="5" fill="#5c823b" transform="rotate(-18 48 20)"/>
            <circle cx="52" cy="32" r="6" fill="#7a1f36"/>
            <circle cx="64" cy="32" r="6" fill="#8f2640"/>
            <circle cx="58" cy="41" r="6" fill="#6b1a2e"/>
            <circle cx="69" cy="41" r="5.5" fill="#802239"/>
            <circle cx="48" cy="41" r="5.5" fill="#66172a"/>
            <circle cx="58" cy="50" r="5.5" fill="#7a1f36"/>
            <circle cx="65" cy="50" r="5" fill="#5c1324"/>
            <circle cx="61" cy="58" r="4.8" fill="#7a1f36"/>
          </g>
        </svg>`;

    case 'istocen':
      // Кочански оризови тераси и водени канали
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Источен регион — Кочански оризишта">
          <rect width="120" height="76" rx="8" fill="#1b2919" fill-opacity="0.45"/>
          <path d="M10 34 Q 60 22, 110 34 L 110 44 Q 60 32, 10 44 Z" fill="#6e9947" opacity="0.8"/>
          <path d="M10 46 Q 60 34, 110 46 L 110 56 Q 60 44, 10 56 Z" fill="#89ad4c" opacity="0.85"/>
          <path d="M10 58 Q 60 46, 110 58 L 110 68 L 10 68 Z" fill="#c7a94e" opacity="0.85"/>
          <path d="M16 39 Q 60 28, 104 39" fill="none" stroke="#6ec7df" stroke-width="1.8" class="svg-wave-flow"/>
          <path d="M16 51 Q 60 40, 104 51" fill="none" stroke="#6ec7df" stroke-width="1.8" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'jugoistocen':
      // Дојранско Езеро со трски и риба
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Југоисточен регион — Дојранско Езеро">
          <rect width="120" height="76" rx="8" fill="#142b29" fill-opacity="0.5"/>
          <circle cx="92" cy="22" r="10" fill="#e8b85a" opacity="0.85" class="svg-pulse-slow"/>
          <g class="svg-sway" transform-origin="26px 64px">
            <path d="M22 66 Q 20 40, 26 18" stroke="#6b8f4e" stroke-width="2" fill="none"/>
            <ellipse cx="26" cy="22" rx="2.5" ry="6" fill="#6e4b2b"/>
            <path d="M32 66 Q 36 42, 34 22" stroke="#7ea35b" stroke-width="1.8" fill="none"/>
          </g>
          <path d="M56 44 Q 70 34, 84 44 Q 70 54, 56 44 Z M84 44 L92 38 L92 50 Z" fill="#d8a24a" class="svg-float"/>
          <path d="M8 61 Q 36 56, 64 61 T 114 61" fill="none" stroke="#53b3a8" stroke-width="2" class="svg-wave-flow"/>
        </svg>`;

    case 'severoistocen':
      // Мегалитска опсерваторија Кокино со сончеви зраци
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Амблем на Североисточен регион — Кокино">
          <rect width="120" height="76" rx="8" fill="#231b16" fill-opacity="0.5"/>
          <g class="svg-pulse-slow">
            <circle cx="60" cy="26" r="10" fill="#ebb44b"/>
            <line x1="60" y1="6" x2="60" y2="12" stroke="#ebb44b" stroke-width="1.8"/>
            <line x1="42" y1="14" x2="47" y2="18" stroke="#ebb44b" stroke-width="1.6"/>
            <line x1="78" y1="14" x2="73" y2="18" stroke="#ebb44b" stroke-width="1.6"/>
          </g>
          <polygon points="18,68 34,30 50,36 50,68" fill="#7d6754" stroke="#3c2e24" stroke-width="1"/>
          <polygon points="70,68 70,34 86,28 102,68" fill="#6b5645" stroke="#3c2e24" stroke-width="1"/>
          <line x1="60" y1="26" x2="60" y2="68" stroke="#f5d27a" stroke-width="1.5" stroke-dasharray="3 3" class="svg-wave-flow"/>
        </svg>`;

    default:
      return '';
  }
}
