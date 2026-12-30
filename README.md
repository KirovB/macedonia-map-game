# Авантура низ Македонија! (Macedonia Interactive 3D & SVG Kids Map)

An interactive, kid-friendly (ages 6–12) **3D Three.js Toy Diorama + animated SVG** map of North Macedonia in **Macedonian Cyrillic**, where each of the 8 regions has its own playable mini-game, animated SVG emblem, cultural fun facts, voice read-aloud (`Слушни`), and collectible Sticker Passport.

## Features

- **3D Toy Diorama Map (`src/map/Map3D.js`, `src/map/terrainHeight.js`)**: High-resolution smoothed 3D relief terrain (`200 × 150` grid), accurate 187-vertex planar shared-edge polygons for all 8 regions, thick raised puzzle borders, 3-layer earth skirts, sunken animated lakes (Ohrid, Prespa, Dojran), 3D landmarks with completion flags, hopping 3D Balkan lynx mascot (`Рисче`), and progress-board color bloom.
- **2D Animated SVG Atlas (`src/map/MapSVGOverlay.js`)**: Toggleable 2D vector map with saturated kingdom fills, colored pill pins, golden laurels, and smooth animated Bezier rivers.
- **Kid-First UI & Accessibility (`index.html`, `src/style.css`, `src/main.js`)**: Inlined Cyrillic `Nunito` typography, single-row header with an 8-slot visual Sticker Passport, `⚙️` Parent Settings popover (age difficulty **6–8 / 9–12**, lighting, sound, motion pause), `speechSynthesis` Macedonian read-aloud, native accessible `<dialog>` modals, and a printable Cyrillic Explorer Certificate when all 8 regions are completed.
- **8 Regional Mini-Games (`src/games/`)**:
  1. **Скопски крај** — *Градител на Камениот Мост* (`skopjeBridgeGame.js`): 3/4-angle 3D horizontal Stone Bridge arch builder over the Vardar River.
  2. **Охридски крај** — *Ловец на Охридски Бисери* (`ohridPearlGame.js`): 3D wooden boat pearl collection on Lake Ohrid.
  3. **Пелагониски крај** — *Мозаикот на Хераклеја* (`pelagonijaMosaicGame.js`): Animated SVG ancient mosaic restoration puzzle with hints.
  4. **Полошки крај** — *Спуст од Шар Планина* (`pologSkiGame.js`): 3D alpine ski slalom on Popova Šapka.
  5. **Вардарски крај** — *Берба во Тиквешија* (`vardarHarvestGame.js`): 3D sunny grape harvest in Tikveš.
  6. **Источен крај** — *Воден лавиринт во Кочани* (`eastRiceGame.js`): Animated SVG hydraulic canal puzzle watering Kočani's rice terraces.
  7. **Југоисточен крај** — *Рибар на Дојранско Езеро* (`southeastDojranGame.js`): 3D traditional reed-enclosure (*мандра*) fishing on Lake Dojran.
  8. **Североисточен крај** — *Сончевиот календар Кокино* (`northeastKokinoGame.js`): 3D astronomical sun-alignment puzzle at the ancient Kokino observatory.

## Local Development

```bash
npm install
npm run dev
```

## Production Single-File Build

```bash
npm run build
```

Builds a self-contained `dist/index.html` with Three.js, CSS, SVG, and Cyrillic `Nunito` fonts inlined (`vite-plugin-singlefile`).
