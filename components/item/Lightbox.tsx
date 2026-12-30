"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { imageUrl } from "@/lib/supabase/storage";
import { swipeDirection, wrapIndex } from "@/lib/gallery";
import type { ItemImage } from "@/types/database";

const ICON_BUTTON =
  "inline-flex size-11 items-center justify-center border border-line bg-bg text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const ZOOM = 2.5;

/**
 * Просмотр фото во весь экран на нативном <dialog>: фокус заперт браузером, Esc
 * закрывает. Фото целиком (object-contain на белом фоне, без паспарту), полное
 * разрешение подбирает загрузчик (lib/images/loader.ts) по sizes.
 */
export function Lightbox({
  images,
  title,
  index,
  onIndexChange,
  onClose,
  captions,
  kind = "Фото",
}: {
  images: (Pick<ItemImage, "storage_path" | "alt_ru"> & { localSrc?: string })[];
  title: string;
  index: number | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  captions?: ReactNode[];
  kind?: "Фото" | "Клеймо";
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [zoom, setZoom] = useState(false);
  const open = index !== null;
  const i = index ?? 0;
  const n = images.length;
  const current = open ? images[i] : undefined;
  const noun = kind === "Фото" ? "фото" : "изображение";

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      closeButton.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  const go = (delta: number) => {
    if (!open || n < 2) return;
    setZoom(false);
    onIndexChange(wrapIndex(i + delta, n));
  };

  /** Зум в точку нажатия: fx, fy — доли ширины и высоты сцены (0…1). */
  const toggleZoom = (fx = 0.5, fy = 0.5) => {
    if (zoom) {
      setZoom(false);
      return;
    }
    flushSync(() => setZoom(true));
    const el = stage.current;
    if (!el) return;
    el.scrollTo?.({
      left: (el.scrollWidth - el.clientWidth) * fx,
      top: (el.scrollHeight - el.clientHeight) * fy,
    });
    el.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (!zoom && e.key === "ArrowRight") go(1);
    else if (!zoom && e.key === "ArrowLeft") go(-1);
    else if (!zoom && (e.key === "+" || e.key === "=")) toggleZoom();
    else if (zoom && e.key === "-") toggleZoom();
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    start.current = zoom || e.isPrimary === false ? null : { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    start.current = null;
    if (!s || e.isPrimary === false) return;
    const dir = swipeDirection(e.clientX - s.x, e.clientY - s.y);
    if (dir !== 0) {
      swiped.current = true;
      go(dir);
    }
  };

  const onStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const fx = r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0.5;
    const fy = r.height ? Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) : 0.5;
    toggleZoom(fx, fy);
  };

  return (
    <dialog
      ref={dialog}
      data-lightbox
      aria-label={`${kind}: ${title}`}
      onKeyDown={onKeyDown}
      onClose={() => {
        setZoom(false);
        start.current = null;
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 bg-white p-0 text-ink"
    >
      {current && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
            <p aria-live="polite" className="text-xs uppercase tracking-[0.16em] text-muted">
              {kind} {i + 1} из {n}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={zoom ? `Уменьшить ${noun}` : `Увеличить ${noun}`}
                onClick={() => toggleZoom()}
                className={ICON_BUTTON}
              >
                {zoom ? (
                  <ZoomOut className="size-5" strokeWidth={1.5} aria-hidden />
                ) : (
                  <ZoomIn className="size-5" strokeWidth={1.5} aria-hidden />
                )}
              </button>
              <button
                ref={closeButton}
                type="button"
                aria-label="Закрыть просмотр"
                onClick={() => dialog.current?.close()}
                className={ICON_BUTTON}
              >
                <X className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          </div>

          <div
            ref={stage}
            data-stage
            role="group"
            aria-label={zoom ? `Увеличенное ${noun}. Прокрутите, чтобы рассмотреть` : kind === "Фото" ? "Фото предмета" : title}
            tabIndex={zoom ? 0 : -1}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              start.current = null;
            }}
            onClick={onStageClick}
            className={`relative min-h-0 flex-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
              zoom ? "cursor-zoom-out overflow-auto" : "cursor-zoom-in touch-pan-y touch-pinch-zoom overflow-hidden"
            }`}
          >
            <div className={zoom ? "relative h-[250%] w-[250%]" : "relative h-full w-full"}>
              <Image
                key={current.storage_path}
                src={current.localSrc ?? imageUrl(current.storage_path)}
                alt={current.alt_ru ?? `${title} — ${noun} ${i + 1}`}
                fill
                loading="eager"
                sizes={zoom ? `${ZOOM * 100}vw` : "100vw"}
                className="object-contain"
              />
            </div>
          </div>

          {captions?.[i] && (
            <div className="max-h-[22svh] overflow-y-auto border-t border-line px-4 py-3 text-center text-xs leading-5 text-muted">
              {captions[i]}
            </div>
          )}
          {n > 1 && (
            <div className="flex items-center justify-center gap-6 border-t border-line px-4 py-3">
              <button type="button" aria-label={`Предыдущее ${noun}`} onClick={() => go(-1)} className={ICON_BUTTON}>
                <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
              <button type="button" aria-label={`Следующее ${noun}`} onClick={() => go(1)} className={ICON_BUTTON}>
                <ChevronRight className="size-5" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
