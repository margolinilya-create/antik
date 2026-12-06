// Проверка готовности к запуску на reliqua.ru. Не входит в сборку:
//   pnpm check:launch
import { readFileSync, existsSync } from "node:fs";

const failures = [];
const warnings = [];

// 1. Заглушки в lib/site.ts
const siteSrc = readFileSync("lib/site.ts", "utf8");
const markers = [
  "Фамилия Имя Отчество",
  "000000000000",
  "reliqua.gallery",
  "120-00-00",
  "Кутузовский проспект, 12",
];
for (const m of markers) {
  if (siteSrc.includes(m)) {
    failures.push(`lib/site.ts: остался плейсхолдер «${m}» — замените реальными данными владельца`);
  }
}

// 2. NEXT_PUBLIC_SITE_URL: process.env, затем .env.production
function parseEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trimStart().startsWith("#")) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}
const prodEnv = parseEnvFile(".env.production");
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || prodEnv.NEXT_PUBLIC_SITE_URL || "";
if (!siteUrl.startsWith("https://reliqua.ru")) {
  failures.push(
    `NEXT_PUBLIC_SITE_URL = «${siteUrl || "не задан"}» — должен начинаться с https://reliqua.ru ` +
      "(задайте в Vercel → Settings → Environment Variables)",
  );
}

// 3. REVALIDATE_SECRET — секрет, живёт только в Vercel; ревалидация по вебхуку не обязательна для запуска
if (!process.env.REVALIDATE_SECRET) {
  warnings.push(
    "REVALIDATE_SECRET не задан в окружении — задайте его в Vercel → Settings → Environment Variables, " +
      "иначе ревалидация по вебхуку Supabase работать не будет",
  );
}

for (const w of warnings) console.warn(`Предупреждение: ${w}`);
if (failures.length > 0) {
  console.error("Не готово к запуску:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("Готово к запуску");
