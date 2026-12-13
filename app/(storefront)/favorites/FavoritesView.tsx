"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useFavorites } from "@/lib/favorites/store";
import { refreshFavorites } from "@/lib/favorites/refresh";
import { useMounted } from "@/lib/hooks/useMounted";
import { ItemCard } from "@/components/catalog/ItemCard";

const REFRESH_TIMEOUT_MS = 15_000;

export function FavoritesView() {
  const items = useFavorites((s) => s.items);
  const missingSlugs = useFavorites((s) => s.missingSlugs);
  const remove = useFavorites((s) => s.remove);
  const applyRefresh = useFavorites((s) => s.applyRefresh);
  const mounted = useMounted();
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [outcome, setOutcome] = useState<{ key: string; error: boolean } | null>(null);
  // Prices/status updates must not start another refresh of the same selection.
  const slugKey = JSON.stringify(items.map((item) => item.slug).sort());
  const requestKey = `${slugKey}:${refreshVersion}`;

  useEffect(() => {
    if (!mounted) return;
    const onFocus = () => setRefreshVersion((version) => version + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const slugs = JSON.parse(slugKey) as string[];
    if (slugs.length === 0) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      if (controller.signal.aborted) return;
      controller.abort();
      setOutcome({ key: requestKey, error: true });
    }, REFRESH_TIMEOUT_MS);
    void refreshFavorites(slugs, controller.signal).then(
      (result) => {
        window.clearTimeout(timeout);
        if (controller.signal.aborted) return;
        applyRefresh(slugs, result);
        setOutcome({ key: requestKey, error: false });
      },
      () => {
        window.clearTimeout(timeout);
        if (!controller.signal.aborted) setOutcome({ key: requestKey, error: true });
      },
    );
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [mounted, slugKey, requestKey, applyRefresh]);

  if (!mounted) return null;

  if (items.length === 0) {
    return (
      <p className="border border-dashed border-line px-4 py-16 text-center text-sm text-muted">
        В избранном пока пусто. Отмечайте понравившиеся предметы значком ♡.{" "}
        <Link href="/catalog" className="text-accent link-underline pb-0.5">
          Перейти в каталог
        </Link>
      </p>
    );
  }

  const refreshing = outcome?.key !== requestKey;
  const failed = !refreshing && outcome?.error;
  const missing = new Set(missingSlugs);

  return (
    <div className="space-y-5">
      {refreshing && <p role="status" className="text-sm text-muted">Обновляем сведения…</p>}
      {failed && (
        <div role="status" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <p>Не удалось обновить сведения. Показаны сохранённые данные.</p>
          <button type="button" onClick={() => setRefreshVersion((version) => version + 1)} className="gallery-text-link">
            Повторить
          </button>
        </div>
      )}
      <h2 className="sr-only">Сохранённые предметы</h2>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
        {items.map((item) => missing.has(item.slug) ? (
          <div key={item.slug} className="flex min-h-52 flex-col justify-end gap-3 py-4">
            <h3 className="[overflow-wrap:anywhere] font-display text-base text-ink sm:text-xl">{item.title_ru}</h3>
            <p className="text-sm text-muted">Предмет больше не опубликован</p>
            <button
              type="button"
              onClick={() => remove(item.slug)}
              aria-label={`Удалить из избранного: ${item.title_ru}`}
              className="gallery-text-link self-start text-left text-xs"
            >
              Удалить из избранного
            </button>
          </div>
        ) : (
          <ItemCard key={item.slug} item={item} />
        ))}
      </div>
    </div>
  );
}

