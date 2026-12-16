// Node 22. Только отчёты. Не читать окружение сайта и не печатать ответы API при ошибках.
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const events = ["lead_cart", "lead_sell", "lead_sourcing", "lead_offer", "lead_media", "lead_waitlist", "subscribe"];
const fields = ["Date", "CampaignId", "AdNetworkType", "Impressions", "Clicks", "Cost", "Conversions"];
const usage = "report.mjs goals COUNTER_ID | direct CAMPAIGN_ID GOAL_ID YYYY-MM-DD YYYY-MM-DD | tsv FILE_OR_- CAMPAIGN_ID GOAL_ID";

class ReportError extends Error {}
function ensure(ok, message) {
  if (!ok) throw new ReportError(message);
}

function isId(value) {
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

function isDate(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
}

function metric(value) {
  if (value === "--" || value === "") return null;
  ensure(/^\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value)), "Неверное число в TSV.");
  return Number(value);
}

function totals(rows) {
  if (!rows.length) return null;
  const sum = key => rows.some(r => r[key] === null) ? null : rows.reduce((n, r) => n + r[key], 0);
  const ratio = (a, b, scale = 1) => a === null || !b ? null : Math.round(scale * a / b) / 100;
  const impressions = sum("impressions"), clicks = sum("clicks"), conversions = sum("conversions");
  const cents = sum("cents");
  const cost = cents === null ? null : cents / 100;
  return { impressions, clicks, cost, conversions, ctrPct: ratio(clicks, impressions, 10000),
    cpc: ratio(cents, clicks), cpl: ratio(cents, conversions) };
}

// Этот профиль TSV требует returnMoneyInMicros=false и IncludeVAT=YES.
export function summarize(tsv, campaign, goal, from, to) {
  ensure(isId(campaign) && isId(goal), "Укажите числовой ID кампании и цели.");
  const [header, ...lines] = tsv.replace(/^\uFEFF/, "").replace(/[\r\n]+$/, "").split(/\r?\n/);
  const columns = header.split("\t");
  const expected = [...fields.slice(0, -1), "Conversions_" + goal + "_AUTO"];
  ensure(columns.length === expected.length && expected.every(c => columns.includes(c)),
    "Проверьте заголовок TSV, ID цели и модель AUTO.");
  const seen = new Set();
  const rows = lines.map(line => {
    const cells = line.split("\t");
    ensure(cells.length === columns.length, "Неполная строка TSV.");
    const [date, id, network, views, clicks, spend, leads] = expected.map(c => cells[columns.indexOf(c)]);
    ensure(isDate(date) && (!from || (date >= from && date <= to)), "Проверьте даты отчёта.");
    ensure(id === campaign && ["SEARCH", "AD_NETWORK"].includes(network), "Другая кампания или неизвестная площадка.");
    ensure(!seen.has(date + network), "Дубли по дате и площадке.");
    seen.add(date + network);
    const cost = metric(spend);
    ensure(cost === null || /^\d+(\.\d{1,2})?$/.test(spend), "Ожидается сумма в валюте счёта.");
    return { date, network, impressions: metric(views), clicks: metric(clicks), conversions: metric(leads),
      cents: cost === null ? null : Math.round(cost * 100) };
  });
  const group = key => Object.fromEntries(Object.entries(Object.groupBy(rows, r => r[key])).map(([k, rs]) => [k, totals(rs)]));
  return { campaign, goal, attribution: "AUTO", total: totals(rows), byDate: group("date"), byNetwork: group("network") };
}

async function goals(counter, token, request) {
  ensure(isId(counter), "Укажите числовой ID счётчика.");
  ensure(token, "Нужен YANDEX_METRIKA_TOKEN.");
  const response = await request("https://api-metrika.yandex.net/management/v1/counter/" + counter + "/goals", {
    method: "GET", headers: { Authorization: "OAuth " + token }, redirect: "error", signal: AbortSignal.timeout(20000),
  });
  ensure(response.status === 200, "Метрика HTTP " + response.status);
  const data = await response.json();
  ensure(Array.isArray(data.goals), "Нет списка целей.");
  return Object.fromEntries(events.map(event => {
    const matches = data.goals.filter(g => g.type === "action" && g.status === "Active" &&
      g.conditions?.length === 1 && g.conditions[0]?.type === "exact" && g.conditions[0].url === event);
    return [event, matches.length === 1 && isId(matches[0].id) ? String(matches[0].id) : null];
  }));
}

async function direct([campaign, goal, from, to], env, request, wait) {
  ensure(isId(campaign) && isId(goal), "Укажите числовой ID кампании и цели.");
  ensure(isDate(from) && isDate(to) && from <= to, "Укажите период в формате YYYY-MM-DD.");
  ensure(env.YANDEX_DIRECT_TOKEN, "Нужен YANDEX_DIRECT_TOKEN.");
  const headers = {
    Authorization: "Bearer " + env.YANDEX_DIRECT_TOKEN, "Content-Type": "application/json", "Accept-Language": "en",
    returnMoneyInMicros: "false", skipReportHeader: "true", skipReportSummary: "true",
  };
  if (env.YANDEX_DIRECT_CLIENT_LOGIN) headers["Client-Login"] = env.YANDEX_DIRECT_CLIENT_LOGIN;
  const body = JSON.stringify({ params: {
    SelectionCriteria: { DateFrom: from, DateTo: to, Filter: [{ Field: "CampaignId", Operator: "IN", Values: [campaign] }] },
    Goals: [goal], AttributionModels: ["AUTO"], FieldNames: fields, OrderBy: [{ Field: "Date" }],
    ReportName: ["reliqua", campaign, goal, from, to].join("-"), ReportType: "CAMPAIGN_PERFORMANCE_REPORT",
    DateRangeType: "CUSTOM_DATE", Format: "TSV", IncludeVAT: "YES",
  } });
  for (let attempt = 1; attempt <= 4; attempt++) {
    const response = await request("https://api.direct.yandex.com/json/v501/reports", {
      method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(30000),
    });
    if (response.status === 200) {
      return { from, to, includeVAT: true, money: "account currency",
        ...summarize(await response.text(), campaign, goal, from, to) };
    }
    await response.body?.cancel();
    ensure([201, 202].includes(response.status), "Директ HTTP " + response.status);
    const seconds = Number(response.headers.get("retryIn") ?? 5);
    if (attempt === 4 || !(seconds >= 0 && seconds <= 30)) break;
    await wait(Math.max(1, seconds) * 1000);
  }
  throw new ReportError("Отчёт ещё готовится. Повторите тот же запрос позже.");
}

export async function run([cmd, ...args], env = process.env, request = fetch, wait = sleep) {
  if (cmd === "goals" && args.length === 1) return goals(args[0], env.YANDEX_METRIKA_TOKEN, request);
  if (cmd === "direct" && args.length === 4) return direct(args, env, request, wait);
  if (cmd === "tsv" && args.length === 3) {
    const [file, campaign, goal] = args;
    return { source: "tsv", assumed: "account currency, VAT included",
      ...summarize(readFileSync(file === "-" ? 0 : file, "utf8"), campaign, goal) };
  }
  throw new ReportError(usage);
}

if (process.argv[1] === import.meta.filename) {
  try {
    console.log(JSON.stringify(await run(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error instanceof ReportError ? error.message : "Проверьте файл, соединение и формат ответа.");
    process.exitCode = 1;
  }
}
