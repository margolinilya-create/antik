import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { run, summarize } from "./report.mjs";

const header = "Date\tCampaignId\tAdNetworkType\tImpressions\tClicks\tCost\tConversions_456_AUTO";
const row = "2026-01-01\t123\tSEARCH\t100\t5\t25.25\t1";
const sample = [header, row, "2026-01-02\t123\tAD_NETWORK\t400\t15\t74.75\t3"].join("\r\n");
const args = ["direct", "123", "456", "2026-01-01", "2026-01-02"];
const env = { YANDEX_DIRECT_TOKEN: "fake-direct", YANDEX_METRIKA_TOKEN: "fake-metrika" };

test("TSV работает без токенов, итоги взвешены, поиск и сети разделены", () => {
  const command = fileURLToPath(new URL("./report.mjs", import.meta.url));
  const r = spawnSync(process.execPath, [command, "tsv", "-", "123", "456"],
    { input: "\ufeff" + sample + "\r\n", encoding: "utf8", env: {} });
  assert.equal(r.status, 0, r.stderr);
  const { total, byNetwork, byDate } = JSON.parse(r.stdout);
  assert.deepEqual(total, { impressions: 500, clicks: 20, cost: 100, conversions: 4, ctrPct: 4, cpc: 5, cpl: 25 });
  assert.equal(byNetwork.SEARCH.cpl, 25.25);
  assert.equal(byNetwork.AD_NETWORK.clicks, 15);
  assert.equal(byDate["2026-01-02"].cost, 74.75);
});

test("нет строки, неизвестное значение, ноль и деление на ноль различаются", () => {
  const half = summarize(header + "\n2026-01-01\t123\tSEARCH\t200\t2\t2.01\t2", "123", "456");
  assert.equal(half.total.cpl, 1.01);
  assert.equal(half.total.cpc, 1.01);
  assert.equal(summarize(header, "123", "456").total, null);
  const { total, byNetwork } = summarize(sample.replace(/3$/, "--"), "123", "456");
  assert.equal(total.conversions, null);
  assert.equal(total.cpl, null);
  assert.equal(total.ctrPct, 4);
  assert.equal(byNetwork.SEARCH.conversions, 1);
  const zero = summarize(header + "\n2026-01-01\t123\tSEARCH\t0\t0\t\t0", "123", "456");
  assert.deepEqual(zero.total, { impressions: 0, clicks: 0, conversions: 0, cost: null, ctrPct: null, cpc: null, cpl: null });
});

test("не суммирует дубли, чужие кампании, цели и повреждённые строки", () => {
  for (const data of [sample.replace("456", "777"), sample.replace("AUTO", "LC"),
    sample.replace("123", "777"), sample + "\n" + row, sample.replace("74.75", "7oops"),
    sample.replace("2026-01-01", "2026-02-31"), sample.slice(0, -2)]) {
    assert.throws(() => summarize(data, "123", "456"));
  }
});

test("Метрика сверяет идентификаторы активных целей по единственному точному условию", async () => {
  const cond = { type: "exact", url: "lead_sell" };
  const base = { type: "action", status: "Active", id: 456, conditions: [cond] };
  const goals = [base, { ...base, status: "Deleted" }, { ...base, type: "url" },
    { ...base, conditions: [cond, cond] }, { ...base, conditions: [{ ...cond, type: "contain" }] },
    ...[1, 2].map(id => ({ ...base, id, conditions: [{ type: "exact", url: "lead_cart" }] }))];
  const data = await run(["goals", "321"], env, async (url, opts) => {
    assert.equal(url, "https://api-metrika.yandex.net/management/v1/counter/321/goals");
    assert.equal(opts.headers.Authorization, "OAuth fake-metrika");
    assert.equal(opts.redirect, "error");
    assert.equal(opts.method, "GET");
    return Response.json({ goals });
  });
  assert.equal(data.lead_sell, "456");
  assert.equal(data.lead_sourcing, null);
  assert.equal(data.lead_cart, null);
  assert.equal(Object.keys(data).length, 7);
});

test("Директ запрашивает одну цель, повторяет тот же отчёт с retryIn и только на сервере Reports", async () => {
  const queue = [201, 202, 200];
  const waits = [];
  const bodies = new Set();
  const data = await run(args, env, async (url, opts) => {
    assert.equal(url, "https://api.direct.yandex.com/json/v501/reports");
    assert.equal(opts.method, "POST");
    assert.equal(opts.redirect, "error");
    assert.equal(opts.headers.Authorization, "Bearer fake-direct");
    assert.equal(opts.headers.returnMoneyInMicros, "false");
    assert.equal(opts.headers["Client-Login"], undefined);
    bodies.add(opts.body);
    const { params } = JSON.parse(opts.body);
    assert.deepEqual(params.SelectionCriteria.Filter, [{ Field: "CampaignId", Operator: "IN", Values: ["123"] }]);
    assert.equal(params.SelectionCriteria.DateFrom, "2026-01-01");
    assert.equal(params.SelectionCriteria.DateTo, "2026-01-02");
    assert.equal(params.ReportType, "CAMPAIGN_PERFORMANCE_REPORT");
    assert.equal(params.IncludeVAT, "YES");
    assert.deepEqual(params.Goals, ["456"]);
    assert.deepEqual(params.AttributionModels, ["AUTO"]);
    const status = queue.shift();
    return new Response(status === 200 ? sample : null, { status, headers: { retryIn: "3" } });
  }, ms => waits.push(ms));
  assert.equal(data.total.cpl, 25);
  assert.equal(bodies.size, 1);
  assert.deepEqual(waits, [3000, 3000]);
});

test("останавливается при ошибках доступа и долгой очереди, скрывает ответы сервера", async () => {
  let requests = 0;
  await assert.rejects(run(args, env, async () => {
    requests++;
    return new Response("sensitive", { status: 403 });
  }), err => err.message.includes("403") && !err.message.includes("sensitive"));
  assert.equal(requests, 1);
  await assert.rejects(run(args, env, async () => {
    requests++;
    return new Response(null, { status: 202 });
  }, () => {}), /позже/);
  assert.equal(requests, 5);
});

test("отклоняет неверные даты, ID и отсутствующие токены до сетевого запроса", async () => {
  let n = 0;
  const request = async () => { n++; throw Error(); };
  for (const a of [["goals", "../x"], ["direct", "123", "456", "2026-02-01", "2026-01-01"],
    ["direct", "123", "456", "2026-02-31", "2026-03-01"], ["direct", "123", "1,2", ...args.slice(3)]]) {
    await assert.rejects(run(a, env, request));
  }
  await assert.rejects(run(args, {}, request));
  assert.equal(n, 0);
});
