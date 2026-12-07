import { ensureOwner } from "@/lib/supabase/auth";
import { accessDeniedResponse } from "@/lib/admin/access";
import { listSubscribersForExport } from "@/lib/queries/admin-subscribers";
import { subscribersCsv } from "@/lib/admin/subscriber-csv";
import { csvFailedResponse, csvFilename, csvResponse } from "@/lib/csv";
import { QueryError } from "@/lib/queries/result";
import { logError } from "@/lib/logger";
import { errorCode } from "@/lib/log-code";

export async function GET(): Promise<Response> {
  try {
    await ensureOwner();
  } catch (e) {
    return accessDeniedResponse(e);
  }
  try {
    return csvResponse(subscribersCsv(await listSubscribersForExport()), csvFilename("reliqua-podpischiki"));
  } catch (e) {
    // QueryError уже записан в лог там, где возник; прочее (сборка CSV, сеть) — одна запись здесь.
    if (!(e instanceof QueryError)) logError("subscribersExport failed", { scope: "subscribersExport", code: errorCode(e) });
    return csvFailedResponse();
  }
}
