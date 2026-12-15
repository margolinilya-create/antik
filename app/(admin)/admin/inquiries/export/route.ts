import type { NextRequest } from "next/server";
import { ensureOwner } from "@/lib/supabase/auth";
import { accessDeniedResponse } from "@/lib/admin/access";
import { inquiryParams } from "@/lib/admin/inquiry-filters";
import { inquiryQuery } from "@/lib/admin/inquiry-search";
import { listInquiriesForExport } from "@/lib/queries/admin";
import { inquiriesCsv } from "@/lib/admin/inquiry-csv";
import { csvFailedResponse, csvFilename, csvResponse } from "@/lib/csv";
import { QueryError } from "@/lib/queries/result";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";

/**
 * Выгрузка заявок с текущими фильтрами. ПДн — только владельцу: proxy.ts пускает в
 * /admin с сессией, а роль проверяем здесь (route handler — отдельная точка входа).
 */
export async function GET(req: NextRequest): Promise<Response> {
  let owner;
  try {
    owner = await ensureOwner();
  } catch (e) {
    return accessDeniedResponse(e);
  }
  const sp = req.nextUrl.searchParams;
  try {
    const filters = await inquiryQuery(owner.id, inquiryParams(Object.fromEntries(sp)));
    if (!filters) return new Response("Поиск устарел. Повторите поиск перед выгрузкой.", {
      status: 409, headers: { "Cache-Control": "no-store" },
    });
    const rows = await listInquiriesForExport(filters);
    return csvResponse(inquiriesCsv(rows), csvFilename("reliqua-zayavki"));
  } catch (e) {
    // QueryError уже записан в лог там, где возник; прочее (сборка CSV, сеть) — одна запись здесь.
    if (!(e instanceof QueryError)) logError("inquiriesExport failed", { scope: "inquiriesExport", code: errorCode(e) });
    return csvFailedResponse();
  }
}
