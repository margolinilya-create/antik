"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Link2, Share2 } from "lucide-react";
import { reachGoal } from "@/lib/analytics";
import { sharedUrl, shareLinks } from "@/lib/share";
import { touchArea } from "./styles";

const LINK = `${touchArea} inline-flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink`;

const noSubscribe = () => () => {};
const hasNativeShare = () => typeof navigator.share === "function";

/** «Поделиться»: системное меню, где оно есть, иначе Telegram и ВКонтакте; всегда — копирование. */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  // На сервере меню нет; после гидратации — как в браузере, без setState в эффекте.
  const native = useSyncExternalStore(noSubscribe, hasNativeShare, () => false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Скопируйте ссылку", link);
    }
  };

  const copy = async () => {
    reachGoal("share_click", { network: "copy" });
    await copyLink(sharedUrl(url, "copy"));
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url: sharedUrl(url, "native") });
      reachGoal("share_click", { network: "native" });
    } catch (e) {
      // Закрытое меню — не ошибка и не поделились. Остальное (NotAllowedError во фрейме,
      // вызов без жеста) — запасной путь: копируем ссылку.
      if (e instanceof DOMException && e.name === "AbortError") return;
      reachGoal("share_click", { network: "copy" });
      await copyLink(sharedUrl(url, "copy"));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <span className="eyebrow">Поделиться</span>
      {native ? (
        <button type="button" onClick={nativeShare} className={LINK}>
          <Share2 className="size-3.5" strokeWidth={1.5} aria-hidden />
          Отправить ссылку
        </button>
      ) : (
        shareLinks(url, title).map((l) => (
          <a
            key={l.network}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={l.label}
            onClick={() => reachGoal("share_click", { network: l.network })}
            className={LINK}
          >
            {l.network === "telegram" ? "Telegram" : "ВКонтакте"}
          </a>
        ))
      )}
      <button type="button" onClick={copy} className={LINK}>
        <Link2 className="size-3.5" strokeWidth={1.5} aria-hidden />
        Скопировать ссылку
      </button>
      <span role="status" className={copied ? "text-xs text-accent" : "sr-only"}>
        {copied ? "Ссылка скопирована" : ""}
      </span>
    </div>
  );
}
