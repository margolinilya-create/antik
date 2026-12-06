import { env } from "@/lib/env";

const ENDPOINT = "https://yandex.com/indexnow";
const KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

export function indexNowEnabled(siteUrl: string, key: string | undefined, vercelEnv: string | undefined): boolean {
  if (!key || !KEY_RE.test(key) || vercelEnv !== "production") return false;
  const url = new URL(siteUrl);
  return url.protocol === "https:" && !url.hostname.endsWith(".vercel.app") && url.hostname !== "localhost";
}

export function indexNowPayload(siteUrl: string, key: string, paths: string[]) {
  const origin = new URL(siteUrl).origin;
  const urlList = [...new Set(paths.filter((p) => !p.includes("[") && p !== "/sitemap.xml"))].map(
    (p) => origin + p,
  );
  return { host: new URL(siteUrl).host, key, keyLocation: `${origin}/indexnow-key.txt`, urlList };
}

/** Сообщить Яндексу об изменённых страницах. Вызывать через after(); ошибки только в лог. */
export async function pingIndexNow(paths: string[]): Promise<void> {
  const key = process.env.INDEXNOW_KEY;
  if (!indexNowEnabled(env.siteUrl, key, process.env.VERCEL_ENV)) return;
  const payload = indexNowPayload(env.siteUrl, key as string, paths);
  if (payload.urlList.length === 0) return;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn("[indexnow]", res.status);
  } catch (e) {
    console.warn("[indexnow]", e instanceof Error ? e.message : e);
  }
}
