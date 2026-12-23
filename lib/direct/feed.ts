import { directSelection } from "@/lib/direct/product-selection";
import { env } from "@/lib/env";
import { orderImages } from "@/lib/images/order";
import { publicImageUrl } from "@/lib/supabase/storage";

export type FeedItem = {
  id: string;
  slug: string;
  status: string;
  price: number | null;
  price_on_request: boolean;
  currency: string;
  images: { storage_path: string; is_primary: boolean | null; sort_order: number | null }[] | null;
};

const categories = ["Коллекционные предметы", "Фарфор", "Художественное стекло и хрусталь", "Бронза", "Серебро"];

function categoryId(material?: string) {
  if (/фарфор/i.test(material ?? "")) return 2;
  if (/^(хрусталь|стекло)/i.test(material ?? "")) return 3;
  if (/бронз/i.test(material ?? "") && !material?.includes("латунь")) return 4;
  if (/серебр/i.test(material ?? "")) return 5;
  return 1;
}

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function offer(item: FeedItem, base: string): string {
  if (!Object.hasOwn(directSelection, item.slug) ||
      item.status !== "in_stock" || item.price_on_request !== false ||
      item.currency !== "RUB" || !item.price || item.price <= 0 ||
      !Number.isSafeInteger(item.price)) return "";

  const { name, vendor, material } = directSelection[item.slug];
  const cover = orderImages(item.images ?? [])[0]?.storage_path;
  if (!cover?.startsWith(`items/${item.id}/`)) return "";
  const picture = publicImageUrl(cover, 1200);
  if (!picture) return "";

  return `<offer id="${xml(item.id)}" available="true">
<url>${xml(base)}/item/${xml(item.slug)}</url>
<price>${item.price}</price>
<currencyId>RUB</currencyId>
<categoryId>${categoryId(material)}</categoryId>
<picture>${xml(picture)}</picture>
<name>${xml(name)}</name>
<vendor>${xml(vendor)}</vendor>
${material ? `<param name="Материал">${xml(material)}</param>` : ""}
</offer>`;
}

export function renderDirectFeed(items: FeedItem[], now = new Date()): string {
  const base = env.siteUrl.replace(/\/+$/, "");
  const date = now.toLocaleString("sv-SE", { timeZone: "Europe/Moscow" }).slice(0, 16);
  const offers = items.map((item) => offer(item, base)).filter(Boolean);
  return `<?xml version="1.0" encoding="UTF-8"?>
<yml_catalog date="${date}">
<shop>
<name>RELIQUA</name>
<company>RELIQUA</company>
<url>${xml(base)}/</url>
<currencies><currency id="RUB" rate="1"/></currencies>
<categories>
${categories.map((name, i) => `<category id="${i + 1}">${xml(name)}</category>`).join("\n")}
</categories>
<offers>
${offers.join("\n")}
</offers>
</shop>
</yml_catalog>\n`;
}
