import { revalidatePath } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { pingIndexNow } from "@/lib/indexnow";
import { layoutsForWebhook, pathsForWebhook, secretsEqual, webhookSchema } from "@/lib/revalidate/webhook";

/**
 * Supabase Database Webhook → ревалидация витрины. Секрет — в заголовке
 * `x-revalidate-secret` (не в URL: query попадает в логи).
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret") ?? "";
  if (!secretsEqual(secret, env.revalidateSecret)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = webhookSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad payload" }, { status: 400 });

  const paths = pathsForWebhook(parsed.data);
  for (const p of paths) {
    if (p.includes("[")) revalidatePath(p, "page");
    else revalidatePath(p);
  }
  for (const l of layoutsForWebhook(parsed.data)) revalidatePath(l, "layout");
  after(() => pingIndexNow(paths));
  return NextResponse.json({ revalidated: paths.length });
}
