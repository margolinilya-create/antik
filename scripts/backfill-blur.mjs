#!/usr/bin/env node
// Заполняет item_images.blur_data_url у фото без плейсхолдера (загружены до фазы 4).
// Превью 24 px берётся у render endpoint Supabase, пишется через REST с service-role ключом.
// Не для CI. Запуск:
//   локально:  node --env-file=.env.local scripts/backfill-blur.mjs --dry-run
//   боевая БД: NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
//              node scripts/backfill-blur.mjs --confirm-host=<хост проекта>
import { blurRenderUrl, isLocalHost, parseArgs, toBlurDataUrl } from "./blur-lib.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const { dryRun, limit, confirmHost } = parseArgs(process.argv.slice(2));
const host = new URL(url).host;
if (!isLocalHost(url) && !dryRun && confirmHost !== host) {
  console.error(`База не локальная (${host}). Чтобы писать в неё, добавьте --confirm-host=${host}`);
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}` };
console.log(`База: ${host}${dryRun ? " — пробный прогон, без записи" : ""}`);

let last = "00000000-0000-0000-0000-000000000000";
let done = 0;
let skipped = 0;
let failed = 0;
const seen = () => done + skipped + failed;

while (seen() < limit) {
  const res = await fetch(
    `${url}/rest/v1/item_images?select=id,storage_path&blur_data_url=is.null&id=gt.${last}&order=id&limit=100`,
    { headers },
  );
  if (!res.ok) throw new Error(`item_images: ${res.status} ${await res.text()}`);
  const rows = await res.json();
  if (rows.length === 0) break;
  for (const row of rows) {
    if (seen() >= limit) break;
    last = row.id;
    try {
      const img = await fetch(blurRenderUrl(url, row.storage_path), { headers: { Accept: "image/webp" } });
      if (!img.ok) {
        failed++;
        console.warn(`  ${row.id}: render ${img.status}`);
        continue;
      }
      const blur = toBlurDataUrl(new Uint8Array(await img.arrayBuffer()), img.headers.get("content-type"));
      if (!blur) {
        skipped++;
        continue;
      }
      if (!dryRun) {
        const up = await fetch(`${url}/rest/v1/item_images?id=eq.${row.id}&blur_data_url=is.null`, {
          method: "PATCH",
          headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({ blur_data_url: blur }),
        });
        if (!up.ok) {
          failed++;
          console.warn(`  ${row.id}: запись ${up.status}`);
          continue;
        }
      }
      done++;
    } catch (e) {
      failed++;
      console.warn(`  ${row.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
}

console.log(`Готово: ${done}, пропущено: ${skipped}, ошибок: ${failed}`);
process.exitCode = failed > 0 ? 1 : 0;
