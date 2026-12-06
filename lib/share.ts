export type ShareChannel = "telegram" | "vk" | "native" | "copy";

/** Адрес, которым делятся: utm_source=share, канал — в utm_medium (видно в Метрике и атрибуции). */
export function sharedUrl(url: string, channel: ShareChannel): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "share");
  u.searchParams.set("utm_medium", channel);
  return u.href;
}

export function shareLinks(url: string, title: string): { network: "telegram" | "vk"; label: string; href: string }[] {
  const tg = new URL("https://t.me/share/url");
  tg.searchParams.set("url", sharedUrl(url, "telegram"));
  tg.searchParams.set("text", title);
  const vk = new URL("https://vk.com/share.php");
  vk.searchParams.set("url", sharedUrl(url, "vk"));
  vk.searchParams.set("title", title);
  return [
    { network: "telegram", label: "Поделиться в Telegram", href: tg.href },
    { network: "vk", label: "Поделиться во ВКонтакте", href: vk.href },
  ];
}
