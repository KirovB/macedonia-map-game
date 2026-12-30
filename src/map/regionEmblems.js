// Светли, сончеви и анимирани SVG амблеми / налепници за 8-те краишта,
// целосна фигура на маскотата Балканско Рисче (4 пози) и сет од сопствени SVG икони!

let _svgUid = 0;
function nextUid(prefix) {
  _svgUid += 1;
  return `${prefix}-${_svgUid}`;
}

/**
 * Кохезивен сет од 20 остри, заоблени SVG UI икони (замена за OS емоџи).
 */
export function getIconSVG(name) {
  const base =
    'class="ui-icon ui-icon-' +
    name +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';

  switch (name) {
    case 'map3d':
      return `<svg ${base}>
        <path d="M12 3L20.5 7.5V16.5L12 21L3.5 16.5V7.5L12 3Z"/>
        <path d="M12 12L20.5 7.5"/>
        <path d="M12 12L3.5 7.5"/>
        <path d="M12 12V21"/>
        <path d="M7.5 14.5L10 10.5L12.5 13.5L15 9.8L17 13" stroke-width="1.8"/>
      </svg>`;

    case 'map2d':
      return `<svg ${base}>
        <polygon points="3 6 9 3.5 15 6.5 21 4 21 18 15 20.5 9 17.5 3 20 3 6"/>
        <line x1="9" y1="3.5" x2="9" y2="17.5"/>
        <line x1="15" y1="6.5" x2="15" y2="20.5"/>
      </svg>`;

    case 'settings':
      return `<svg ${base}>
        <circle cx="12" cy="12" r="3.2"/>
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.08-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1.04H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.08 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08A1.7 1.7 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.04 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.55 1.04H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.04Z"/>
      </svg>`;

    case 'soundOn':
      return `<svg ${base}>
        <polygon points="4 9.5 8.5 9.5 13.5 5 13.5 19 8.5 14.5 4 14.5" fill="currentColor" fill-opacity="0.18"/>
        <path d="M16.8 8.8a4.6 4.6 0 0 1 0 6.4"/>
        <path d="M19.5 6a8.4 8.4 0 0 1 0 12"/>
      </svg>`;

    case 'soundOff':
      return `<svg ${base}>
        <polygon points="4 9.5 8.5 9.5 13.5 5 13.5 19 8.5 14.5 4 14.5" fill="currentColor" fill-opacity="0.14"/>
        <line x1="17" y1="9" x2="22" y2="15"/>
        <line x1="22" y1="9" x2="17" y2="15"/>
      </svg>`;

    case 'sun':
      return `<svg ${base}>
        <circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity="0.22"/>
        <line x1="12" y1="2.5" x2="12" y2="5"/>
        <line x1="12" y1="19" x2="12" y2="21.5"/>
        <line x1="2.5" y1="12" x2="5" y2="12"/>
        <line x1="19" y1="12" x2="21.5" y2="12"/>
        <line x1="5.3" y1="5.3" x2="7.1" y2="7.1"/>
        <line x1="16.9" y1="16.9" x2="18.7" y2="18.7"/>
        <line x1="18.7" y1="5.3" x2="16.9" y2="7.1"/>
        <line x1="7.1" y1="16.9" x2="5.3" y2="18.7"/>
      </svg>`;

    case 'morning':
      return `<svg ${base}>
        <path d="M12 4v3"/>
        <path d="M5.6 8.2l2.1 2.1"/>
        <path d="M18.4 8.2l-2.1 2.1"/>
        <path d="M7 16a5 5 0 0 1 10 0" fill="currentColor" fill-opacity="0.22"/>
        <line x1="3" y1="16" x2="21" y2="16"/>
        <line x1="6" y1="19.5" x2="18" y2="19.5"/>
      </svg>`;

    case 'sunset':
      return `<svg ${base}>
        <path d="M7 14.5a5 5 0 0 1 10 0" fill="currentColor" fill-opacity="0.22"/>
        <line x1="3" y1="14.5" x2="21" y2="14.5"/>
        <path d="M5 18h14"/>
        <path d="M8.5 21h7"/>
        <path d="M12 3.5v4"/>
        <path d="M9.5 5.8L12 8.2l2.5-2.4"/>
      </svg>`;

    case 'passport':
      return `<svg ${base}>
        <rect x="4.5" y="3" width="15" height="18" rx="2.8" fill="currentColor" fill-opacity="0.14"/>
        <line x1="8" y1="3" x2="8" y2="21"/>
        <path d="M14 8.6l1.1 2.2 2.4.35-1.75 1.7.42 2.4L14 14.1l-2.17 1.15.42-2.4-1.75-1.7 2.4-.35Z" fill="currentColor" stroke="none"/>
      </svg>`;

    case 'play':
      return `<svg ${base}>
        <path d="M7 5.2c0-1.1 1.2-1.75 2.15-1.18l10.2 6.8c.82.55.82 1.81 0 2.36l-10.2 6.8C8.2 20.55 7 19.9 7 18.8V5.2Z" fill="currentColor"/>
      </svg>`;

    case 'replay':
      return `<svg ${base}>
        <path d="M4.5 11.5A7.5 7.5 0 1 1 7 17.6"/>
        <polyline points="4.5 6.5 4.5 11.8 9.8 11.8"/>
      </svg>`;

    case 'home':
      return `<svg ${base}>
        <path d="M3.5 11.5L12 4l8.5 7.5"/>
        <path d="M6 10v9a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19v-9"/>
        <path d="M10 20.5v-5.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5.5"/>
      </svg>`;

    case 'plus':
      return `<svg ${base}>
        <line x1="12" y1="5" x2="12" y2="19" stroke-width="2.6"/>
        <line x1="5" y1="12" x2="19" y2="12" stroke-width="2.6"/>
      </svg>`;

    case 'minus':
      return `<svg ${base}>
        <line x1="5" y1="12" x2="19" y2="12" stroke-width="2.6"/>
      </svg>`;

    case 'speaker':
      return `<svg ${base}>
        <polygon points="3.5 9.5 8 9.5 12.8 5.2 12.8 18.8 8 14.5 3.5 14.5" fill="currentColor" fill-opacity="0.2"/>
        <path d="M16 9a4.4 4.4 0 0 1 0 6"/>
        <path d="M18.8 6.4a8 8 0 0 1 0 11.2"/>
      </svg>`;

    case 'star':
      return `<svg ${base}>
        <path d="M12 3.2l2.65 5.36 5.92.86-4.28 4.17 1.01 5.9L12 16.7l-5.3 2.79 1.01-5.9-4.28-4.17 5.92-.86Z" fill="currentColor"/>
      </svg>`;

    case 'lock':
      return `<svg ${base}>
        <rect x="5" y="11" width="14" height="9.5" rx="2.5" fill="currentColor" fill-opacity="0.14"/>
        <path d="M8 11V7.8a4 4 0 0 1 8 0V11"/>
        <circle cx="12" cy="15.6" r="1.2" fill="currentColor" stroke="none"/>
      </svg>`;

    case 'print':
      return `<svg ${base}>
        <path d="M7 8V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V8"/>
        <rect x="3.5" y="8" width="17" height="8" rx="2.2" fill="currentColor" fill-opacity="0.12"/>
        <rect x="7" y="13.5" width="10" height="7" rx="1.2" fill="#ffffff"/>
        <line x1="9.5" y1="16.5" x2="14.5" y2="16.5"/>
        <circle cx="17.2" cy="11.2" r="0.9" fill="currentColor" stroke="none"/>
      </svg>`;

    case 'close':
      return `<svg ${base}>
        <line x1="6" y1="6" x2="18" y2="18" stroke-width="2.5"/>
        <line x1="18" y1="6" x2="6" y2="18" stroke-width="2.5"/>
      </svg>`;

    case 'sparkle':
      return `<svg ${base}>
        <path d="M12 2.5l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9Z" fill="currentColor" fill-opacity="0.22"/>
        <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" fill="currentColor" stroke="none"/>
      </svg>`;

    case 'heart':
      return `<svg ${base}>
        <path d="M12 20.4c-.3 0-.6-.1-.85-.32C6.4 16.05 3.5 13.2 3.5 9.45A4.75 4.75 0 0 1 8.25 4.7c1.6 0 3.05.78 3.75 2.05.7-1.27 2.15-2.05 3.75-2.05a4.75 4.75 0 0 1 4.75 4.75c0 3.75-2.9 6.6-7.65 10.63-.25.22-.55.32-.85.32Z" fill="#e0523c" stroke="#ad3421" stroke-width="1.8"/>
        <path d="M7.8 8.3c.4-.9 1.2-1.4 2.1-1.5" stroke="#ffffff" stroke-width="1.6" opacity="0.72"/>
      </svg>`;

    case 'heartEmpty':
      return `<svg ${base}>
        <path d="M12 20.4c-.3 0-.6-.1-.85-.32C6.4 16.05 3.5 13.2 3.5 9.45A4.75 4.75 0 0 1 8.25 4.7c1.6 0 3.05.78 3.75 2.05.7-1.27 2.15-2.05 3.75-2.05a4.75 4.75 0 0 1 4.75 4.75c0 3.75-2.9 6.6-7.65 10.63-.25.22-.55.32-.85.32Z" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.9" opacity="0.48"/>
      </svg>`;

    case 'target':
      return `<svg ${base}>
        <circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.12"/>
        <circle cx="12" cy="12" r="4.8"/>
        <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>
      </svg>`;

    default:
      return '';
  }
}

/**
 * Целосна, изразена фигура на маскотата Балканско Рисче!
 * Поддржува 4 пози: 'happy', 'cheer', 'thinking', 'wave'.
 */
export function getMascotSVG(pose = 'happy') {
  const safePose = ['happy', 'cheer', 'thinking', 'wave'].includes(pose) ? pose : 'happy';

  // Израз на очи и веѓи
  let eyes = `
    <circle cx="49" cy="48" r="4.6" fill="#1e2d38"/>
    <circle cx="71" cy="48" r="4.6" fill="#1e2d38"/>
    <circle cx="47.5" cy="46.3" r="1.7" fill="#ffffff"/>
    <circle cx="69.5" cy="46.3" r="1.7" fill="#ffffff"/>
    <circle cx="50.8" cy="49.7" r="0.9" fill="#ffffff" opacity="0.8"/>
    <circle cx="72.8" cy="49.7" r="0.9" fill="#ffffff" opacity="0.8"/>
  `;

  let brows = '';
  let mouth =
    '<path d="M53 58 Q60 65 67 58" fill="none" stroke="#5c2d1e" stroke-width="2.3" stroke-linecap="round"/>';
  let leftArm = `
    <path d="M40 79 C30 84, 28 94, 34 99 C38 102, 43 99, 44 93" fill="#e59748" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="35.5" cy="98" rx="4.2" ry="3.2" fill="#fff4e0" stroke="#6b3816" stroke-width="1.6"/>
  `;
  let rightArm = `
    <path d="M80 79 C90 84, 92 94, 86 99 C82 102, 77 99, 76 93" fill="#e59748" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="84.5" cy="98" rx="4.2" ry="3.2" fill="#fff4e0" stroke="#6b3816" stroke-width="1.6"/>
  `;
  let extras = '';
  let headTilt = '';

  if (safePose === 'cheer') {
    eyes = `
      <path d="M44 48 Q49 42 54 48" fill="none" stroke="#1e2d38" stroke-width="3" stroke-linecap="round"/>
      <path d="M66 48 Q71 42 76 48" fill="none" stroke="#1e2d38" stroke-width="3" stroke-linecap="round"/>
    `;
    mouth = `
      <path d="M52 57 Q60 68 68 57 Z" fill="#d94f3a" stroke="#5c2d1e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M56 62 Q60 65 64 62" fill="#f7a08f"/>
    `;
    leftArm = `
      <path d="M42 78 C29 70, 22 57, 25 46 C27 41, 33 42, 35 48 L43 68" fill="#e59748" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="28" cy="45" r="5" fill="#fff4e0" stroke="#6b3816" stroke-width="1.8"/>
    `;
    rightArm = `
      <path d="M78 78 C91 70, 98 57, 95 46 C93 41, 87 42, 85 48 L77 68" fill="#e59748" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="92" cy="45" r="5" fill="#fff4e0" stroke="#6b3816" stroke-width="1.8"/>
    `;
    extras = `
      <g class="svg-pulse-slow">
        <path d="M16 26 L18 20 L20 26 L26 28 L20 30 L18 36 L16 30 L10 28 Z" fill="#f4b429"/>
        <path d="M101 20 L103 15 L105 20 L110 22 L105 24 L103 29 L101 24 L96 22 Z" fill="#ffd24c"/>
        <circle cx="106" cy="40" r="3" fill="#e0523c"/>
        <circle cx="14" cy="44" r="2.6" fill="#1c9cc2"/>
      </g>
    `;
  } else if (safePose === 'wave') {
    rightArm = `
      <g class="mascot-wave-arm" transform-origin="82px 78px">
        <path d="M80 78 C92 70, 100 58, 98 46 C96 41, 90 42, 88 48 L80 68" fill="#e59748" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="95" cy="45" r="5.2" fill="#fff4e0" stroke="#6b3816" stroke-width="1.8"/>
        <path d="M104 38 Q109 42 106 49" fill="none" stroke="#f0b429" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M108 42 Q112 46 109 52" fill="none" stroke="#f0b429" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>
      </g>
    `;
    mouth =
      '<path d="M52 57 Q60 66 68 57" fill="#e0523c" fill-opacity="0.2" stroke="#5c2d1e" stroke-width="2.3" stroke-linecap="round"/>';
  } else if (safePose === 'thinking') {
    headTilt = 'transform="rotate(-5 60 50)"';
    brows = `
      <path d="M43 41 Q49 38 54 41" fill="none" stroke="#6b3816" stroke-width="2" stroke-linecap="round"/>
      <path d="M66 39 Q71 37 76 41" fill="none" stroke="#6b3816" stroke-width="2" stroke-linecap="round"/>
    `;
    eyes = `
      <circle cx="50" cy="47.5" r="4.4" fill="#1e2d38"/>
      <circle cx="72" cy="47.5" r="4.4" fill="#1e2d38"/>
      <circle cx="48.8" cy="45.8" r="1.6" fill="#ffffff"/>
      <circle cx="70.8" cy="45.8" r="1.6" fill="#ffffff"/>
    `;
    mouth =
      '<path d="M55 59 Q61 61 66 57.5" fill="none" stroke="#5c2d1e" stroke-width="2.2" stroke-linecap="round"/>';
    rightArm = `
      <path d="M79 80 C87 77, 89 67, 79 62 L71 60" fill="none" stroke="#e59748" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M79 80 C87 77, 89 67, 79 62 L71 60" fill="none" stroke="#6b3816" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="69" cy="60" r="4.6" fill="#fff4e0" stroke="#6b3816" stroke-width="1.8"/>
    `;
    extras = `
      <g class="svg-pulse-slow">
        <circle cx="96" cy="24" r="3.2" fill="#fffdf7" stroke="#f0b429" stroke-width="1.8"/>
        <circle cx="104" cy="15" r="5" fill="#fffdf7" stroke="#f0b429" stroke-width="1.8"/>
      </g>
    `;
  }

  const bodyAnimClass = safePose === 'cheer' ? 'mascot-cheer-bounce' : 'svg-float';

  return `
    <svg class="mascot-svg mascot-pose-${safePose}" viewBox="0 0 120 128" role="img" aria-label="Рисче — твојот водич низ Македонија">
      <!-- Мека сенка под шепичките -->
      <ellipse cx="60" cy="121" rx="31" ry="5.5" fill="#1e3c52" opacity="0.16"/>
      ${extras}
      <g class="${bodyAnimClass}">
        <!-- Кратко рисово опавче со темен врв -->
        <g class="mascot-tail-wag" transform-origin="82px 98px">
          <path d="M80 99 C92 97, 99 90, 97 82 C95 78, 89 79, 86 85 C84 90, 81 94, 77 95 Z" fill="#e59748" stroke="#6b3816" stroke-width="2" stroke-linejoin="round"/>
          <path d="M93 80 C97 80, 98.5 84, 96 88 L90 84 Z" fill="#4a2512"/>
        </g>

        <!-- Ножиња и шепички -->
        <rect x="43" y="99" width="12" height="17" rx="6" fill="#e59748" stroke="#6b3816" stroke-width="2.1"/>
        <rect x="65" y="99" width="12" height="17" rx="6" fill="#e59748" stroke="#6b3816" stroke-width="2.1"/>
        <ellipse cx="48" cy="116" rx="8.5" ry="4.8" fill="#fff4e0" stroke="#6b3816" stroke-width="2"/>
        <ellipse cx="72" cy="116" rx="8.5" ry="4.8" fill="#fff4e0" stroke="#6b3816" stroke-width="2"/>
        <line x1="45" y1="115" x2="45" y2="119" stroke="#6b3816" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="49.5" y1="115" x2="49.5" y2="119" stroke="#6b3816" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="70.5" y1="115" x2="70.5" y2="119" stroke="#6b3816" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="75" y1="115" x2="75" y2="119" stroke="#6b3816" stroke-width="1.3" stroke-linecap="round"/>

        <!-- Тело на рисчето со точки и меко кремасто стомаче -->
        <ellipse cx="60" cy="89" rx="22" ry="20" fill="#e89a4a" stroke="#6b3816" stroke-width="2.2"/>
        <ellipse cx="60" cy="92" rx="13" ry="13.5" fill="#fff5e2"/>
        <!-- Типични рисови дамки -->
        <circle cx="44" cy="87" r="2.2" fill="#b36222" opacity="0.72"/>
        <circle cx="46" cy="95" r="1.8" fill="#b36222" opacity="0.72"/>
        <circle cx="76" cy="87" r="2.2" fill="#b36222" opacity="0.72"/>
        <circle cx="74" cy="95" r="1.8" fill="#b36222" opacity="0.72"/>

        <!-- Рачиња -->
        ${leftArm}
        ${rightArm}

        <!-- Црвено истражувачко шалче со златно медалјонче -->
        <path d="M38 69 Q60 79 82 69 L79 78 Q60 87 41 78 Z" fill="#e0523c" stroke="#8f2617" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M68 75 L76 89 L66 91 L62 77 Z" fill="#d94732" stroke="#8f2617" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="60" cy="76" r="4.2" fill="#f7c948" stroke="#996409" stroke-width="1.4"/>

        <!-- Глава со препознатливи праменчиња на ушите и бушави обравчиња -->
        <g ${headTilt}>
          <!-- Лево уво со темно праменче -->
          <polygon points="34,40 29,14 51,28" fill="#de8b3c" stroke="#6b3816" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="36,34 34,20 46,29" fill="#fad2a8"/>
          <path d="M29 14 L24 6 M29 14 L28 5" stroke="#3f1e0e" stroke-width="2.6" stroke-linecap="round"/>

          <!-- Десно уво со темно праменче -->
          <polygon points="86,40 91,14 69,28" fill="#de8b3c" stroke="#6b3816" stroke-width="2.2" stroke-linejoin="round"/>
          <polygon points="84,34 86,20 74,29" fill="#fad2a8"/>
          <path d="M91 14 L96 6 M91 14 L92 5" stroke="#3f1e0e" stroke-width="2.6" stroke-linecap="round"/>

          <!-- Бушави рисови образи + форма на глава -->
          <path d="M33 48 C30 55, 34 62, 41 63 C46 68, 74 68, 79 63 C86 62, 90 55, 87 48 C87 34, 75 26, 60 26 C45 26, 33 34, 33 48 Z"
                fill="#ec9f4f" stroke="#6b3816" stroke-width="2.2" stroke-linejoin="round"/>
          <!-- Челни шари на рис -->
          <path d="M55 31 L56 36 M60 29 L60 36 M65 31 L64 36" stroke="#b36222" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
          <!-- Светла муцка -->
          <ellipse cx="60" cy="56.5" rx="15.5" ry="10.5" fill="#fff5e2"/>

          ${brows}
          ${eyes}

          <!-- Розови образи -->
          <ellipse cx="40" cy="55" rx="4.5" ry="2.6" fill="#f28575" opacity="0.65"/>
          <ellipse cx="80" cy="55" rx="4.5" ry="2.6" fill="#f28575" opacity="0.65"/>

          <!-- Носе и насмевка -->
          <polygon points="55.5,52.5 64.5,52.5 60,57" fill="#6b3816" stroke="#6b3816" stroke-width="1" stroke-linejoin="round"/>
          ${mouth}
        </g>
      </g>
    </svg>
  `;
}

/**
 * Остри, живописни и анимирани SVG налепници за сите 8 краишта на Македонија.
 * Користи уникатни ID-ја за градиенти за да нема конфликти при повеќекратен приказ.
 */
export function getRegionEmblemSVG(regionId) {
  switch (regionId) {
    case 'skopski': {
      const skyId = nextUid('sk-sky');
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Камен мост во Скопје">
          <defs>
            <linearGradient id="${skyId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#6fc5f2"/>
              <stop offset="100%" stop-color="#def3ff"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#${skyId})"/>
          <circle cx="96" cy="18" r="10.5" fill="#ffd24c" stroke="#f0a818" stroke-width="1.4" class="svg-pulse-slow"/>
          <!-- Водно и тврдина Кале -->
          <path d="M-2 45 Q30 20 68 45 Z" fill="#68b365"/>
          <path d="M18 35 V24 H23 V27 H27 V24 H32 V27 H36 V24 H41 V35 Z" fill="#e5d3b3" stroke="#8c6d46" stroke-width="1.3"/>
          <!-- Камен мост -->
          <path d="M6 53 L6 38 L114 38 L114 53 L100 53 A10 10 0 0 0 80 53 L70 53 A10 10 0 0 0 50 53 L40 53 A10 10 0 0 0 20 53 Z"
                fill="#f5e7cf" stroke="#8c6c42" stroke-width="1.7" stroke-linejoin="round"/>
          <line x1="6" y1="36" x2="114" y2="36" stroke="#e09a2b" stroke-width="2.2" stroke-linecap="round"/>
          <!-- Река Вардар -->
          <rect x="0" y="53" width="120" height="23" fill="#21a0cc"/>
          <path d="M6 61 Q 22 56, 38 61 T 70 61 T 102 61 T 118 61" fill="none" stroke="#cef4ff" stroke-width="2.2" stroke-linecap="round" class="svg-wave-flow"/>
          <path d="M2 68 Q 20 64, 36 68 T 68 68 T 100 68 T 116 68" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.85" stroke-linecap="round" class="svg-wave-flow-slow"/>
        </svg>`;
    }

    case 'jugozapaden': {
      const skyId = nextUid('oh-sky');
      const pearlId = nextUid('oh-pearl');
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Охридско Езеро и бисер">
          <defs>
            <linearGradient id="${skyId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#6cc4f5"/>
              <stop offset="66%" stop-color="#d4f3ff"/>
              <stop offset="66%" stop-color="#1ca4cf"/>
              <stop offset="100%" stop-color="#117aa3"/>
            </linearGradient>
            <radialGradient id="${pearlId}" cx="34%" cy="30%" r="64%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="56%" stop-color="#faf3e6"/>
              <stop offset="100%" stop-color="#c2d9e8"/>
            </radialGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#${skyId})"/>
          <!-- Галичица и црквичката Канео -->
          <path d="M4 51 Q 30 24, 58 51 Z" fill="#52a35a"/>
          <path d="M22 39 L22 27 L30 20 L38 27 L38 39 Z" fill="#f5dfc0" stroke="#8c6038" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M25 22 L30 14 L35 22 Z" fill="#df533b" stroke="#8f2918" stroke-width="1.2" stroke-linejoin="round"/>
          <rect x="28.3" y="30" width="3.4" height="6" rx="1.7" fill="#6b4423"/>
          <!-- Сјаен охридски бисер -->
          <circle cx="83" cy="35" r="15.5" fill="url(#${pearlId})" stroke="#f0b429" stroke-width="2.2" class="svg-float"/>
          <circle cx="77.5" cy="29" r="3.6" fill="#ffffff"/>
          <path d="M6 61 Q 30 56, 54 61 T 102 61 T 118 61" fill="none" stroke="#cef6ff" stroke-width="2.2" stroke-linecap="round" class="svg-wave-flow"/>
        </svg>`;
    }

    case 'pelagoniski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Мозаик од Хераклеја">
          <rect width="120" height="76" rx="10" fill="#fff1d1"/>
          <rect x="6" y="6" width="108" height="64" rx="7" fill="none" stroke="#e3a634" stroke-width="2" stroke-dasharray="6 4"/>
          <g transform="translate(60,38)">
            <g class="svg-spin-slow">
              <circle r="28" fill="#fde3ad" stroke="#d9941f" stroke-width="2.2" stroke-dasharray="5 3"/>
              <polygon points="0,-24 6.5,-7 24,0 6.5,7 0,24 -6.5,7 -24,0 -6.5,-7" fill="#e8a427" stroke="#996108" stroke-width="1.1"/>
              <polygon points="0,-17.5 5,-5 17.5,0 5,5 0,17.5 -5,5 -17.5,0 -5,-5" fill="#df513a" transform="rotate(45)"/>
            </g>
            <circle r="8" fill="#1c93ba" stroke="#fff9eb" stroke-width="2.2"/>
            <circle r="3" fill="#ffd866"/>
          </g>
        </svg>`;

    case 'poloski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Шар Планина">
          <rect width="120" height="76" rx="10" fill="#8ecefa"/>
          <circle cx="21" cy="17" r="8.5" fill="#ffe066" stroke="#f0b429" stroke-width="1.3"/>
          <polygon points="2,72 41,20 79,72" fill="#5b89a8" stroke="#3c627d" stroke-width="1.4" stroke-linejoin="round"/>
          <polygon points="44,72 82,14 119,72" fill="#426f8f" stroke="#2c4f69" stroke-width="1.4" stroke-linejoin="round"/>
          <polygon points="41,20 31,34 41,30 51,34" fill="#ffffff"/>
          <polygon points="82,14 70,32 82,27 94,33" fill="#ffffff"/>
          <!-- Мали елкички во подножјето -->
          <polygon points="15,72 21,57 27,72" fill="#3b9452"/>
          <polygon points="94,72 100,58 106,72" fill="#2f8044"/>
          <circle cx="26" cy="18" r="2.3" fill="#ffffff" class="svg-snow-1"/>
          <circle cx="60" cy="12" r="2.1" fill="#ffffff" class="svg-snow-2"/>
          <circle cx="99" cy="20" r="2.5" fill="#ffffff" class="svg-snow-3"/>
        </svg>`;

    case 'vardarski':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Слатки тиквешки гроздови">
          <rect width="120" height="76" rx="10" fill="#ffefc7"/>
          <circle cx="96" cy="18" r="10.5" fill="#ffc93c" stroke="#eb9c15" stroke-width="1.3" class="svg-pulse-slow"/>
          <path d="M0 63 Q 60 47, 120 63 L120 76 L0 76 Z" fill="#7dc253"/>
          <g class="svg-sway" transform-origin="58px 12px">
            <path d="M58 9 Q 66 14, 60 23" fill="none" stroke="#478028" stroke-width="2.8" stroke-linecap="round"/>
            <ellipse cx="45" cy="19" rx="10.5" ry="5.6" fill="#56a635" stroke="#3c7a22" stroke-width="1.2" transform="rotate(-18 45 19)"/>
            <circle cx="50" cy="31" r="6.4" fill="#a32c61" stroke="#6b183d" stroke-width="1.1"/>
            <circle cx="62" cy="31" r="6.4" fill="#c23c77" stroke="#6b183d" stroke-width="1.1"/>
            <circle cx="56" cy="40" r="6.4" fill="#8c2352" stroke="#5c1434" stroke-width="1.1"/>
            <circle cx="67" cy="40" r="5.8" fill="#b3346c" stroke="#6b183d" stroke-width="1.1"/>
            <circle cx="46" cy="40" r="5.8" fill="#8c2352" stroke="#5c1434" stroke-width="1.1"/>
            <circle cx="56" cy="49" r="5.8" fill="#a32c61" stroke="#6b183d" stroke-width="1.1"/>
            <circle cx="63" cy="49" r="5.3" fill="#82204b" stroke="#5c1434" stroke-width="1.1"/>
            <circle cx="59" cy="57" r="4.9" fill="#c23c77" stroke="#6b183d" stroke-width="1.1"/>
            <circle cx="48.5" cy="29.5" r="1.5" fill="#f7b2d1" opacity="0.8"/>
            <circle cx="60.5" cy="29.5" r="1.5" fill="#f7b2d1" opacity="0.8"/>
          </g>
        </svg>`;

    case 'istocen':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Златни кочански оризишта">
          <rect width="120" height="76" rx="10" fill="#c2ebfc"/>
          <circle cx="24" cy="17" r="9.5" fill="#ffd24c" stroke="#eba417" stroke-width="1.3"/>
          <path d="M4 34 Q 60 21, 116 34 L 116 45 Q 60 32, 4 45 Z" fill="#61b548"/>
          <path d="M4 46 Q 60 33, 116 46 L 116 57 Q 60 44, 4 57 Z" fill="#92cc49"/>
          <path d="M4 58 Q 60 45, 116 58 L 116 74 L 4 74 Z" fill="#ecc044"/>
          <path d="M12 40 Q 60 28, 108 40" fill="none" stroke="#36c2ed" stroke-width="2.5" stroke-linecap="round" class="svg-wave-flow"/>
          <path d="M12 52 Q 60 40, 108 52" fill="none" stroke="#36c2ed" stroke-width="2.5" stroke-linecap="round" class="svg-wave-flow-slow"/>
        </svg>`;

    case 'jugoistocen':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Струмичка градина">
          <rect width="120" height="76" rx="10" fill="#bfe9f5"/>
          <circle cx="98" cy="17" r="9" fill="#ffd24c"/>
          <path d="M0 48 Q 60 36, 120 48 V66 a10 10 0 0 1-10 10 H10 A10 10 0 0 1 0 66Z" fill="#8a5a38"/>
          <path d="M6 60 Q 60 50, 114 60 M8 70 Q 60 61, 112 70" stroke="#6d4327" stroke-width="2.5" fill="none"/>
          <ellipse cx="29" cy="46" rx="20" ry="16" fill="#3f9a4c"/><path d="M20 33q-5 13 0 26M29 30v32M38 33q5 13 0 26" stroke="#8fd06a" stroke-width="3.5" fill="none"/>
          <circle cx="64" cy="47" r="14" fill="#e23b2e"/><path d="M64 36l-8-4 6-1 2-6 2 6 6 1z" fill="#4f9a38"/>
          <path d="M84 40c0-8 22-8 22 0 0 13-6 23-11 23s-11-10-11-23Z" fill="#f0a51e"/><path d="M95 35v-8" stroke="#4f9a38" stroke-width="4" stroke-linecap="round"/>
        </svg>`;

    case 'dojran':
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Дојранско Езеро и рипка">
          <rect width="120" height="76" rx="10" fill="#aee8f7"/>
          <rect y="48" width="120" height="28" fill="#1fa89c"/>
          <circle cx="94" cy="19" r="10" fill="#ffd24c" stroke="#eb9f17" stroke-width="1.3" class="svg-pulse-slow"/>
          <g class="svg-sway" transform-origin="26px 64px">
            <path d="M22 68 Q 20 40, 26 18" stroke="#428c38" stroke-width="2.6" fill="none" stroke-linecap="round"/>
            <ellipse cx="26" cy="22" rx="3" ry="6.8" fill="#8f5829"/>
            <path d="M33 68 Q 37 42, 35 22" stroke="#57a846" stroke-width="2.2" fill="none" stroke-linecap="round"/>
          </g>
          <g class="svg-float">
            <path d="M53 44 Q 70 32, 85 44 Q 70 56, 53 44 Z M85 44 L96 36 L96 52 Z" fill="#f7a82e" stroke="#9e5a0c" stroke-width="1.5" stroke-linejoin="round"/>
            <circle cx="63" cy="42" r="2.2" fill="#1e2e3b"/>
            <circle cx="62.4" cy="41.3" r="0.8" fill="#ffffff"/>
          </g>
          <path d="M8 62 Q 36 57, 64 62 T 114 62" fill="none" stroke="#c8fff8" stroke-width="2.2" stroke-linecap="round" class="svg-wave-flow"/>
        </svg>`;

    case 'severoistocen': {
      const skyId = nextUid('kk-sky');
      return `
        <svg class="emblem-svg" viewBox="0 0 120 76" role="img" aria-label="Налепница — Сончевиот календар Кокино">
          <defs>
            <linearGradient id="${skyId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f7b25e"/>
              <stop offset="100%" stop-color="#ffefc9"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#${skyId})"/>
          <g class="svg-pulse-slow">
            <circle cx="60" cy="25" r="11.5" fill="#ffbe26" stroke="#e0890b" stroke-width="1.3"/>
            <line x1="60" y1="5" x2="60" y2="11" stroke="#f28f16" stroke-width="2.3" stroke-linecap="round"/>
            <line x1="41" y1="13" x2="46" y2="17" stroke="#f28f16" stroke-width="2.1" stroke-linecap="round"/>
            <line x1="79" y1="13" x2="74" y2="17" stroke="#f28f16" stroke-width="2.1" stroke-linecap="round"/>
          </g>
          <polygon points="12,73 31,27 50,35 50,73" fill="#9c7c5e" stroke="#5e4631" stroke-width="1.6" stroke-linejoin="round"/>
          <polygon points="70,73 70,35 89,27 108,73" fill="#87694e" stroke="#5e4631" stroke-width="1.6" stroke-linejoin="round"/>
          <line x1="60" y1="26" x2="60" y2="73" stroke="#ffdf4d" stroke-width="3" stroke-dasharray="4 3" stroke-linecap="round" class="svg-wave-flow"/>
        </svg>`;
    }

    default:
      return '';
  }
}
