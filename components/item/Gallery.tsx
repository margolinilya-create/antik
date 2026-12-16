"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import Image from "next/image";
import { imageUrl } from "@/lib/supabase/storage";
import { reachGoal } from "@/lib/analytics";
import { blurPlaceholder } from "@/lib/images/blur";
import { motionSafeBehavior } from "@/lib/gallery";
import { Lightbox } from "./Lightbox";
import type { ItemImage } from "@/types/database";

const SIZES = "(max-width: 768px) 100vw, 600px";

/**
 * Фото предмета: лента со scroll-snap (свайп на телефоне), миниатюры, лайтбокс.
 * Фото целиком — object-contain на белом фоне, без рамки и паспарту.
 */
export function Gallery({ images, title, feature = false }: { images: ItemImage[]; title: string; feature?: boolean }) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  // Целевой слайд программной прокрутки: пока он задан, onScroll не трогает active.
  const target = useRef<number | null>(null);
  const n = images.length;

  const slide = (i: number) => track.current?.querySelector<HTMLElement>(`[data-slide="${i}"]`) ?? null;

  const show = (i: number, behavior: ScrollBehavior = "smooth") => {
    setActive(i);
    const el = track.current;
    if (!el) return;
    const here = el.clientWidth > 0 ? Math.round(el.scrollLeft / el.clientWidth) : i;
    // Если лента уже на нужном слайде, прокрутки не будет — цель не ставим.
    target.current = here === i ? null : i;
    el.scrollTo?.({ left: i * el.clientWidth, behavior: motionSafeBehavior(behavior) });
  };

  // Текущий слайд — тот, что ближе к началу ленты после свайпа или прокрутки.
  const onScroll = () => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (target.current !== null) {
      // Программная прокрутка: промежуточные индексы не озвучиваем и не подсвечиваем.
      if (i === target.current) target.current = null;
      return;
    }
    if (i !== active && i >= 0 && i < n) setActive(i);
  };

  const onSlideKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null || next < 0 || next >= n) return;
    e.preventDefault();
    show(next);
    slide(next)?.focus({ preventScroll: true });
  };

  const openAt = (i: number) => {
    setActive(i);
    setLightbox(i);
    reachGoal("lightbox_open");
  };

  if (n === 0) {
    return (
      <div className="relative aspect-square bg-white">
        <Image src="/placeholder.svg" alt="" fill preload sizes={SIZES} className="object-contain" />
      </div>
    );
  }

  return (
    <div className={feature ? "feature-gallery min-w-0" : "item-gallery min-w-0"}>
      <div className="gallery-frame relative min-w-0 bg-white">
        <div
          ref={track}
          onScroll={onScroll}
          onScrollEnd={() => {
            target.current = null;
          }}
          onTouchStart={() => {
            target.current = null;
          }}
          onWheel={() => {
            target.current = null;
          }}
          role="region"
          aria-roledescription="карусель"
          aria-label={`Фото: ${title}`}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div
              key={img.storage_path}
              role="group"
              aria-roledescription="слайд"
              aria-label={`${i + 1} из ${n}`}
              className="w-full shrink-0 snap-center"
            >
              <button
                type="button"
                data-slide={i}
                tabIndex={i === active ? 0 : -1}
                onClick={() => openAt(i)}
                onKeyDown={(e) => onSlideKey(e, i)}
                className="gallery-slide relative block w-full cursor-zoom-in bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span className="sr-only">Открыть во весь экран: </span>
                <Image
                  src={imageUrl(img.storage_path)}
                  alt={img.alt_ru ?? `${title} — фото ${i + 1}`}
                  fill
                  // Первое фото — LCP карточки: eager + fetchPriority="high" вместо устаревшего priority
                  // (Next 16); preload-ссылку с fetchPriority="high" React 19 поднимает в <head> сам.
                  {...(i === 0 ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
                  sizes={SIZES}
                  className="object-contain"
                  {...blurPlaceholder(img.blur_data_url)}
                />
              </button>
            </div>
          ))}
        </div>
        {!feature && <Maximize2 size={20} aria-hidden className="pointer-events-none absolute right-1 bottom-2 bg-white/80 text-ink" />}
        {/* Смена фото свайпом, миниатюрой или стрелками озвучивается; пока открыт лайтбокс, говорит его счётчик. */}
        {n > 1 && (
          <p role="status" className="sr-only">
            {lightbox === null ? `Фото ${active + 1} из ${n}` : ""}
          </p>
        )}
      </div>

      {n > 1 && feature && (
        <div className="flex items-center justify-center gap-3 text-xs tabular-nums">
          <button type="button" className="grid size-11 place-items-center" aria-label="Предыдущее фото" onClick={() => show((active + n - 1) % n)}>
            <ChevronLeft size={19} strokeWidth={1.4} aria-hidden />
          </button>
          <span aria-hidden>{active + 1}  /  {n}</span>
          <button type="button" className="grid size-11 place-items-center" aria-label="Следующее фото" onClick={() => show((active + 1) % n)}>
            <ChevronRight size={19} strokeWidth={1.4} aria-hidden />
          </button>
        </div>
      )}
      {n > 1 && !feature && (
        <div className="gallery-thumbs">
          {images.map((img, i) => (
            <button
              key={img.storage_path}
              type="button"
              onClick={() => show(i)}
              aria-label={`Показать фото ${i + 1} из ${n}`}
              aria-current={i === active ? "true" : undefined}
              className={`relative shrink-0 overflow-hidden bg-white transition-colors after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-10 after:h-0.5 ${
                i === active ? "after:bg-accent" : "after:bg-transparent hover:after:bg-muted"
              }`}
            >
              <Image src={imageUrl(img.storage_path)} alt="" fill sizes="80px" className="object-contain" />
            </button>
          ))}
        </div>
      )}

      <Lightbox
        images={images}
        title={title}
        index={lightbox}
        onIndexChange={(i) => {
          setLightbox(i);
          show(i, "instant");
        }}
        onClose={() => {
          setLightbox(null);
          slide(active)?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}
