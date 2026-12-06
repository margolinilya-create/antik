import { describe, expect, it } from "vitest";
import { sharedUrl, shareLinks } from "@/lib/share";

const URL_ITEM = "https://example.com/item/vaza";

describe("sharedUrl", () => {
  it("метка share и канал; прежние параметры сохраняются", () => {
    const u = new URL(sharedUrl(`${URL_ITEM}?x=1`, "copy"));
    expect(u.searchParams.get("utm_source")).toBe("share");
    expect(u.searchParams.get("utm_medium")).toBe("copy");
    expect(u.searchParams.get("x")).toBe("1");
    expect(u.pathname).toBe("/item/vaza");
  });
});

describe("shareLinks", () => {
  it("Telegram и ВКонтакте с адресом, названием и своей меткой", () => {
    const [tg, vk] = shareLinks(URL_ITEM, "Ваза «Ирис»");
    expect(tg.label).toBe("Поделиться в Telegram");
    const tgUrl = new URL(tg.href);
    expect(tgUrl.origin + tgUrl.pathname).toBe("https://t.me/share/url");
    expect(tgUrl.searchParams.get("url")).toBe(sharedUrl(URL_ITEM, "telegram"));
    expect(tgUrl.searchParams.get("text")).toBe("Ваза «Ирис»");

    expect(vk.label).toBe("Поделиться во ВКонтакте");
    const vkUrl = new URL(vk.href);
    expect(vkUrl.origin + vkUrl.pathname).toBe("https://vk.com/share.php");
    expect(vkUrl.searchParams.get("url")).toBe(sharedUrl(URL_ITEM, "vk"));
    expect(vkUrl.searchParams.get("title")).toBe("Ваза «Ирис»");
  });
});
