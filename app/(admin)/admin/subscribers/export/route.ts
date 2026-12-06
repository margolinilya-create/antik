import { ensureOwner } from "@/lib/supabase/auth";
import { accessDeniedResponse } from "@/lib/admin/access";
import { listSubscribersForExport } from "@/lib/queries/admin-subscribers";
import { subscribersCsv } from "@/lib/admin/subscriber-csv";
import { csvFailedResponse, csvFilename, csvResponse } from "@/lib/csv";

export async function GET(): Promise<Response> {
  try {
    await ensureOwner();
  } catch (e) {
    return accessDeniedResponse(e);
  }
  try {
    return csvResponse(subscribersCsv(await listSubscribersForExport()), csvFilename("reliqua-podpischiki"));
  } catch {
    return csvFailedResponse();
  }
}
