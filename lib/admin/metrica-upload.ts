import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { metricaToken } from "@/lib/admin/metrica-store";
import { isUuid } from "@/lib/admin/ids";

const GOAL = "lead_cart_qualified";
const PAGE_SIZE = 1000;
const singleRow = /^Yclid,Target,DateTime\r?\n\d{1,40},lead_cart_qualified,([1-9]\d{9})(?:\r?\n)?$/;

// https://yandex.ru/dev/metrika/ru/management/openapi/offline_conversions/upload_1
const upload = z.object({
  id: z.int().positive(),
  comment: z.string().nullable(),
  type: z.literal("BASIC"),
  client_id_type: z.enum(["YCLID", "USER_ID", "CLIENT_ID"]),
  source_quantity: z.int().nonnegative(),
  line_quantity: z.int().nonnegative(),
  status: z.enum(["PREPARED", "UPLOADED", "PROCESSED", "LINKAGE_FAILURE"]),
});
const list = z.object({ uploadings: z.array(upload).max(PAGE_SIZE) });

function accepted(item: z.infer<typeof upload>, comment: string): boolean {
  return item.comment === comment && item.client_id_type === "YCLID" &&
    item.source_quantity === 1 && item.line_quantity === 1 &&
    (item.status === "UPLOADED" || item.status === "PROCESSED");
}

function metricaConnection(token: string | undefined) {
  const counter = process.env.NEXT_PUBLIC_YANDEX_METRICA_ID;
  if (!token || !counter || !/^[1-9]\d*$/.test(counter)) return null;
  const base = `https://api-metrika.yandex.net/management/v1/counter/${counter}/offline_conversions`;
  const options: RequestInit = {
    headers: { Authorization: `OAuth ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  };
  return { base, options };
}

/** Проверяет чтение истории. Данные заявок и ответы Яндекса из функции не выходят. */
export async function checkMetricaHistory(): Promise<string> {
  return (await probeMetricaHistory(await metricaToken())).message;
}

export async function probeMetricaHistory(token: string | undefined) {
  const connection = metricaConnection(token);
  if (!connection) return { ok: false, message: "Не настроен токен или счётчик Метрики." };
  const { base, options } = connection;
  try {
    const response = await fetch(`${base}/uploadings?type=BASIC&limit=1&offset=0`, { ...options, method: "GET" });
    if (response.status === 401) return { ok: false, message: "Метрика отклонила токен. Проверьте срок его действия." };
    if (response.status === 403) return { ok: false, message: "Нет доступа к истории загрузок. Проверьте права на счётчик." };
    if (response.status === 200 && list.safeParse(await response.json()).success) {
      return { ok: true, message: "История загрузок доступна. Возможность отправки можно проверить при подтверждении реальной заявки." };
    }
  } catch {
    // Не выводим причину сетевого сбоя или тело ответа в журнал и в интерфейс.
  }
  return { ok: false, message: "Проверить историю загрузок не удалось. Попробуйте позже." };
}

/**
 * Вызывается после атомарной фиксации попытки для заявки в БД.
 * true — Метрика приняла файл. Привязка к визиту и зачёт в Директе проверяются отдельно.
 * false включает неизвестный результат запроса. Повторять POST автоматически нельзя.
 */
export async function uploadQualification(csv: string, inquiryId: string): Promise<boolean> {
  const connection = metricaConnection(await metricaToken());
  const row = singleRow.exec(csv);
  if (!connection || !isUuid(inquiryId) || !row || Number(row[1]) * 1000 > Date.now()) return false;
  const { base, options } = connection;
  const comment = "Reliqua" + createHash("sha256").update(`${inquiryId.toLowerCase()}:${GOAL}`).digest("hex");
  try {
    // Включая ранее подготовленные и отклонённые загрузки. На совпадении POST исключён.
    const seen = new Set<number>();
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const url = `${base}/uploadings?type=BASIC&limit=${PAGE_SIZE}&offset=${offset}`;
      const response = await fetch(url, { ...options, method: "GET" });
      if (response.status !== 200) return false;
      const { uploadings } = list.parse(await response.json());
      const previous = uploadings.find((item) => item.comment === comment);
      if (previous) return accepted(previous, comment);
      // Не продолжаем при повторившейся странице или смещении истории во время обхода.
      for (const item of uploadings) {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
      }
      if (uploadings.length < PAGE_SIZE) break;
    }

    const body = new FormData();
    body.append("file", new Blob([csv], { type: "text/csv;charset=utf-8" }), "qualification.csv");
    const response = await fetch(`${base}/upload?type=BASIC&comment=${comment}`, { ...options, method: "POST", body });
    if (response.status !== 200) return false;
    const { uploading } = z.object({ uploading: upload }).parse(await response.json());
    return accepted(uploading, comment);
  } catch {
    return false;
  }
}
