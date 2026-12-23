import { renderDirectFeed, type FeedItem } from "@/lib/direct/feed";
import { directSelection } from "@/lib/direct/product-selection";
import { isSupabaseConfigured } from "@/lib/env";
import { must } from "@/lib/queries/result";
import { createStaticClient } from "@/lib/supabase/static";

// Не отдаём сохранённые цены и остатки после изменения карточки в админке.
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
function unavailable() {
  return new Response(null, { status: 503, headers: { ...headers, "Retry-After": "120" } });
}

export async function GET() {
  if (!isSupabaseConfigured) return unavailable();
  try {
    const result = await createStaticClient()
      .from("items")
      .select("id,slug,status,price,currency,price_on_request,images:item_images(storage_path,sort_order,is_primary)")
      .in("slug", Object.keys(directSelection))
      .eq("status", "in_stock")
      .eq("price_on_request", false)
      .eq("currency", "RUB")
      .gt("price", 0)
      .order("slug");
    const items = must<FeedItem[]>("items.direct", result);
    return new Response(renderDirectFeed(items), {
      headers: { ...headers, "Content-Type": "application/xml; charset=utf-8" },
    });
  } catch {
    // Сбой чтения не должен выглядеть как распроданный каталог.
    return unavailable();
  }
}
