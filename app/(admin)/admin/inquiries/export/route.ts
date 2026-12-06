import type { NextRequest } from "next/server";
import { ensureOwner } from "@/lib/supabase/auth";
import { accessDeniedResponse } from "@/lib/admin/access";
import { parseInquiryStatus, parseInquiryType } from "@/lib/admin/labels";
import { listInquiriesForExport } from "@/lib/queries/admin";
import { inquiriesCsv } from "@/lib/admin/inquiry-csv";
import { csvFailedResponse, csvFilename, csvResponse } from "@/lib/csv";

/**
 * Выгрузка заявок с текущими фильтрами. ПДн — только владельцу: proxy.ts пускает в
 * /admin с сессией, а роль проверяем здесь (route handler — отдельная точка входа).
 */
export async function GET(req: NextRequest): Promise<Response> {
  try {
    await ensureOwner();
  } catch (e) {
    return accessDeniedResponse(e);
  }
  const sp = req.nextUrl.searchParams;
  try {
    const rows = await listInquiriesForExport({
      status: parseInquiryStatus(sp.get("status")),
      type: parseInquiryType(sp.get("type")),
    });
    return csvResponse(inquiriesCsv(rows), csvFilename("reliqua-zayavki"));
  } catch {
    return csvFailedResponse();
  }
}
