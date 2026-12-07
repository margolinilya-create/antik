import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { site } from "@/lib/site";
import { MessengerButtons } from "@/components/item/MessengerButtons";

const empty = { ...site.channels };
afterEach(() => {
  site.channels = { ...empty };
});

const html = () => renderToStaticMarkup(createElement(MessengerButtons, { title: "Ваза", path: "/item/vaza" }));

describe("MessengerButtons", () => {
  it("без каналов блока нет (каналы заполняет владелец)", () => {
    expect(html()).toBe("");
  });

  it("с каналами — ссылки с готовым текстом про предмет", () => {
    site.channels = { telegram: "test_channel", whatsapp: "70000000000", max: null };
    const out = html();
    expect(out).toContain("Спросить о предмете");
    const message = encodeURIComponent(`Здравствуйте! Интересует предмет: Ваза — ${new URL("/item/vaza", site.url).href}`);
    expect(out).toContain(`href="https://t.me/test_channel?text=${message}"`);
    expect(out).toContain(`href="https://wa.me/70000000000?text=${message}"`);
    expect(out).toContain('target="_blank"');
  });
});
