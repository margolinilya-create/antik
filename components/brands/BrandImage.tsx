"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { X, ZoomIn } from "lucide-react";
import { BrandSource } from "./BrandSource";

export interface BrandImageData {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  credit?: string;
  sourceUrl: string;
  sourceTitle: string;
  licenseUrl?: string;
  needsDarkBackground?: boolean;
}

/** A sourced image with native modal focus management; no image is cropped. */
export function BrandImage({
  image,
  title,
  kindLabel,
  mediaClassName = "min-h-56",
}: {
  image: BrandImageData;
  title: string;
  kindLabel: string;
  mediaClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!open) {
      if (element.open) element.close();
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!element.open) element.showModal();
    closeButton.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  const close = () => setOpen(false);
  const onBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
  };
  const attribution = (
    <>
      <p>{image.caption}</p>
      {image.credit && <p className="mt-1">{image.credit}</p>}
      <div className="flex flex-wrap gap-x-5">
        <BrandSource href={image.sourceUrl} label={image.sourceTitle} />
        {image.licenseUrl && <BrandSource href={image.licenseUrl} label="Лицензия изображения" />}
      </div>
    </>
  );

  return (
    <>
      <figure className="min-w-0">
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={"Увеличить изображение: " + title}
          aria-haspopup="dialog"
          className={"relative flex w-full items-center justify-center p-5 text-ink " + (image.needsDarkBackground ? "bg-ink " : "bg-surface ") + mediaClassName}
        >
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 640px) 90vw, 560px"
            className="h-auto max-h-72 w-auto max-w-full object-contain"
          />
          <span aria-hidden className="absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-2 border border-line bg-bg px-3 text-sm">
            <ZoomIn size={17} /> <span>Увеличить</span>
          </span>
        </button>
        <figcaption className="mt-3 text-xs leading-5 text-muted">{attribution}</figcaption>
      </figure>
      <dialog
        ref={dialog}
        aria-labelledby={id + "-title"}
        aria-describedby={id + "-caption"}
        onClick={onBackdrop}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        className="fixed inset-0 m-auto max-h-[calc(100svh-1.5rem)] w-[calc(100%_-_1.5rem)] max-w-5xl overflow-y-auto overscroll-contain border border-line bg-bg p-0 text-ink backdrop:bg-black/70 sm:max-h-[calc(100svh-3rem)] sm:w-[calc(100%_-_3rem)]"
      >
        <div className="flex items-start justify-between gap-5 border-b border-line p-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs leading-5 text-muted">{kindLabel}</p>
            <h2 id={id + "-title"} className="mt-1 font-display text-xl font-medium leading-snug sm:text-2xl">{title}</h2>
          </div>
          <button ref={closeButton} type="button" aria-label="Закрыть изображение" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center border border-line bg-bg hover:bg-surface">
            <X size={20} />
          </button>
        </div>
        {open && (
          <div className={"flex min-h-52 items-center justify-center p-4 sm:p-6 " + (image.needsDarkBackground ? "bg-ink" : "bg-white")}>
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              sizes="(max-width: 1024px) 95vw, 960px"
              className="h-auto max-h-[65svh] w-auto max-w-full object-contain"
            />
          </div>
        )}
        <div id={id + "-caption"} className="border-t border-line p-4 text-sm leading-6 text-muted sm:px-6">
          {attribution}
        </div>
      </dialog>
    </>
  );
}
