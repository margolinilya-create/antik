// Проверка готовности к запуску на reliqua.ru. Не входит в сборку:
//   pnpm check:launch
import { readFileSync, existsSync } from "node:fs";
import { PLACEHOLDER_MARKERS, isLegalStub } from "./launch-markers.mjs";

const failures = [];
const warnings = [];

// 1. Заглушки в lib/site.ts
const siteSrc = readFileSync("lib/site.ts", "utf8");
for (const m of PLACEHOLDER_MARKERS) {
  if (siteSrc.includes(m)) {
    failures.push(`lib/site.ts: остался плейсхолдер «${m}» — замените реальными данными владельца`);
  }
}

// 1а. Юридические реквизиты: тот же признак, что прячет строку реквизитов в подвале.
const legalField = (key) => siteSrc.match(new RegExp(`\\b${key}:\\s*(["'])(.*?)\\1`))?.[2];
const legal = {
  entity: legalField("entity"),
  inn: legalField("inn"),
  ogrn: legalField("ogrn"),
  legalAddress: legalField("legalAddress"),
};
if (isLegalStub(legal)) {
  failures.push(
    "lib/site.ts: юридические реквизиты (site.legal) — заглушка или ИНН/ОГРН не по формату; " +
      "пока так, подвал их не показывает",
  );
}

// 2. Почта обязательна: политика конфиденциальности выводит её как контакт
// оператора (без неё — «—»), а подвал и контакты показывают её только со ссылкой mailto.
const literal = (key) =>
  siteSrc.match(new RegExp(`^\\s*${key}:\\s*(["'])(.*?)\\1\\s*,`, "m"))?.[2] ?? null;
const email = literal("email");
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  failures.push(
    "lib/site.ts: не задана почта (site.email) — без неё в политике конфиденциальности " +
      "нет контакта оператора персональных данных",
  );
} else if (literal("emailHref") !== `mailto:${email}`) {
  failures.push(`lib/site.ts: site.emailHref должен быть «mailto:${email}» — иначе почты нет в подвале и контактах`);
}

// 3. NEXT_PUBLIC_SITE_URL: process.env, затем .env.production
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
// Сравниваем хост, а не начало строки: https://reliqua.ru.example.com — не наш сайт.
let parsed = null;
try {
  parsed = new URL(siteUrl);
} catch {
  // Не URL — ниже упадёт проверка.
}
if (parsed?.protocol !== "https:" || parsed.host !== "reliqua.ru") {
  failures.push(
    `NEXT_PUBLIC_SITE_URL = «${siteUrl || "не задан"}» — должен быть https://reliqua.ru ` +
      "(задайте в Vercel → Settings → Environment Variables)",
  );
}

// 4. REVALIDATE_SECRET — секрет, живёт только в Vercel; ревалидация по вебхуку не обязательна для запуска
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
