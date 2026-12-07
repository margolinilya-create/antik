// Иконки сайта из app/icon.svg — по конвенции файлов Next (app/favicon.ico, app/icon.png,
// app/apple-icon.png) и PNG 192 для манифеста. Не входит в сборку; после правки icon.svg:
//   node scripts/generate-icons.mjs
// Буква «R» в SVG набрана системным serif-шрифтом (Georgia → Times → serif): растр зависит от
// шрифтов машины, где запущен скрипт. Закоммиченные PNG/ICO — эталон, перегенерировать осознанно.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// sharp — зависимость next (оптимизация картинок), отдельно не ставится.
const require = createRequire(createRequire(import.meta.url).resolve("next/package.json"));
const sharp = require("sharp");

const BACKGROUND = "#f4f1ea"; // как фон иконки и theme_color манифеста
const svg = readFileSync(path.join(root, "app/icon.svg"));

/**
 * PNG size×size на непрозрачном фоне: iOS заливает прозрачное чёрным. `rgba` — с альфа-каналом
 * (полностью непрозрачным): PNG внутри ICO должен быть RGBA, иначе сборка Next его не читает.
 */
function render(size, { rgba = false } = {}) {
  // viewBox 512 при плотности 72 — растр 512 px, дальше уменьшение.
  const img = sharp(svg).resize(size, size).flatten({ background: BACKGROUND });
  return (rgba ? img.ensureAlpha() : img).png({ compressionLevel: 9 }).toBuffer();
}

/** ICO с PNG внутри (так умеют все современные браузеры): заголовок, каталог, данные. */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = header.length + dir.length;
  images.forEach(({ size, data }, i) => {
    const e = i * 16;
    dir[e] = size >= 256 ? 0 : size;
    dir[e + 1] = size >= 256 ? 0 : size;
    dir.writeUInt16LE(1, e + 4); // плоскости
    dir.writeUInt16LE(32, e + 6); // бит на пиксель
    dir.writeUInt32LE(data.length, e + 8);
    dir.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

const out = {
  "app/icon.png": await render(512),
  "app/apple-icon.png": await render(180),
  "public/icon-192.png": await render(192),
  "app/favicon.ico": ico(
    await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await render(size, { rgba: true }) }))),
  ),
};
for (const [file, data] of Object.entries(out)) {
  writeFileSync(path.join(root, file), data);
  console.log(`${file}: ${data.length} Б`);
}
