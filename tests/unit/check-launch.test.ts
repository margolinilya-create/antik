import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SCRIPT = path.resolve(__dirname, "../../scripts/check-launch.mjs");

/** Запускает pnpm check:launch в отдельной папке с нашими lib/site.ts и .env.production. */
function checkLaunch(siteTs: string, env: Record<string, string> = {}, envProduction = "") {
  const dir = mkdtempSync(path.join(tmpdir(), "check-launch-"));
  try {
    mkdirSync(path.join(dir, "lib"));
    writeFileSync(path.join(dir, "lib/site.ts"), siteTs);
    writeFileSync(path.join(dir, ".env.production"), envProduction);
    const r = spawnSync(process.execPath, [SCRIPT], {
      cwd: dir,
      // Чистое окружение: NEXT_PUBLIC_SITE_URL и секреты из окружения CI не должны влиять.
      env: { PATH: process.env.PATH ?? "", NODE_ENV: "test", ...env },
      encoding: "utf8",
    });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const LEGAL = `{
    entity: "ИП Иванов Иван Иванович",
    inn: "771234567890",
    ogrn: "312774600000123",
    legalAddress: "101000, г. Москва, ул. Мясницкая, 1",
    dataController: "Антикварная галерея RELIQUA",
  }`;
const site = (email: string, emailHref = `"mailto:${email.replace(/"/g, "")}"`, legal = LEGAL) => `type Site = {
  email: string | null;
  emailHref: string | null;
};
export const site = {
  phone: null,
  email: ${email},
  emailHref: ${emailHref},
  legal: ${legal},
};
`;
const READY = site(`"info@reliqua.ru"`);
const PROD = { NEXT_PUBLIC_SITE_URL: "https://reliqua.ru", REVALIDATE_SECRET: "x" };

describe("pnpm check:launch", () => {
  it("настоящие почта и адрес сайта — готово", () => {
    const r = checkLaunch(READY, PROD);
    expect(r.out).toContain("Готово к запуску");
    expect(r.code).toBe(0);
  });

  it("адрес сайта берётся и из .env.production, слеш в конце не мешает", () => {
    const r = checkLaunch(READY, { REVALIDATE_SECRET: "x" }, "NEXT_PUBLIC_SITE_URL=https://reliqua.ru/\n");
    expect(r.code).toBe(0);
  });

  it("без почты не готово: в политике конфиденциальности контакт оператора был бы «—»", () => {
    const r = checkLaunch(site("null", "null"), PROD);
    expect(r.code).toBe(1);
    expect(r.out).toContain("site.email");
  });

  it("почта без mailto-ссылки не готова: в подвале и контактах её не будет", () => {
    const r = checkLaunch(site(`"info@reliqua.ru"`, "null"), PROD);
    expect(r.code).toBe(1);
    expect(r.out).toContain("site.emailHref");
  });

  it("заглушка в почте — не готово", () => {
    const r = checkLaunch(site(`"info@reliqua.gallery"`), PROD);
    expect(r.code).toBe(1);
    expect(r.out).toContain("reliqua.gallery");
  });

  it.each([
    ["ИНН не по формату", LEGAL.replace('"771234567890"', '"7712345"')],
    ["ОГРН из нулей", LEGAL.replace('"312774600000123"', '"000000000000000"')],
    ["нет ОГРН", LEGAL.replace('ogrn: "312774600000123",', "")],
  ])("реквизиты — заглушка (%s): не готово, тот же признак, что прячет строку в подвале", (_name, legal) => {
    const r = checkLaunch(site(`"info@reliqua.ru"`, undefined, legal), PROD);
    expect(r.code).toBe(1);
    expect(r.out).toContain("site.legal");
  });

  it.each([
    "https://reliqua.ru.example.com",
    "https://reliqua.rux",
    "https://www.reliqua.ru",
    "http://reliqua.ru",
    "reliqua.ru",
    "",
  ])("NEXT_PUBLIC_SITE_URL «%s» — не готово", (url) => {
    const r = checkLaunch(READY, { ...PROD, NEXT_PUBLIC_SITE_URL: url });
    expect(r.code).toBe(1);
    expect(r.out).toContain("NEXT_PUBLIC_SITE_URL");
  });
});
