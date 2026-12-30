"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { BrandImageData } from "@/components/brands/BrandImage";
import { ZoomIn } from "lucide-react";
import { Lightbox } from "@/components/item/Lightbox";
import { imageUrl } from "@/lib/supabase/storage";
import { mediaPath } from "@/lib/images/media";
import type { MarkImage } from "@/lib/reference/types";
import { isDrawing, markGuide } from "@/lib/reference/guide";

type Slide = MarkImage & { localSrc?: string };

function Credit({ image }: { image: Slide }) {
  const guide = image.source === "own_upload" && markGuide(image.storage_path);
  if (guide) {
    return (
      <>
        <span className="font-medium text-muted">{guide.label} · RELIQUA</span>
        <span className="mt-1 block leading-relaxed">{guide.note}</span>
        {image.source_page_url?.startsWith("https://") && (
          <a href={image.source_page_url} target="_blank" rel="nofollow noopener noreferrer" className="underline">
            Источник для сверки
          </a>
        )}
      </>
    );
  }
  if (image.source === "commons" || image.source === "book" || image.source === "museum") {
    return (
      <>
        {isDrawing(image.source, image.alt_ru) ? "Рисунок · " : "Фото · "}
        {image.author ?? "автор не указан"}
        {image.license && (
          <>
            {", "}
            {image.license_url ? (
              <a href={image.license_url} target="_blank" rel="nofollow noopener noreferrer" className="underline">
                {image.license}
              </a>
            ) : (
              image.license
            )}
          </>
        )}
        {image.source_page_url && (
          <>
            {", "}
            <a href={image.source_page_url} target="_blank" rel="nofollow noopener noreferrer" className="underline">
              {image.source === "book" ? "скан книги" : image.source === "museum" ? "страница музея" : "Wikimedia Commons"}
            </a>
          </>
        )}
      </>
    );
  }
  return "Фото из собрания RELIQUA";
}

/** Полный файл доступен и без JS. Подпись и ссылки на источник остаются видны при увеличении. */
export function MarkGallery({ images, title, museum }: { images: MarkImage[]; title: string; museum?: BrandImageData }) {
  const slides: Slide[] = [...images];
  if (museum && slides.length) {
    slides.splice(1, 0, {
      source: "museum", storage_path: museum.src, localSrc: museum.src, alt_ru: museum.alt,
      width: museum.width, height: museum.height, source_page_url: museum.sourceUrl,
      author: museum.caption, license: museum.credit ?? null, license_url: museum.licenseUrl ?? null,
    });
  }
  const [selected, setSelected] = useState(0);
  const image = slides[selected];
  const full = (slide: Slide) => slide.localSrc ?? mediaPath(slide.storage_path, 1200) ?? imageUrl(slide.storage_path);
  const [index, setIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  return (
    <>
      <figure className="k-plate">
          <a href={full(image)}
            aria-label={`Увеличить клеймо · ${image.alt_ru ?? title}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0 ||
                typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;
              event.preventDefault();
              trigger.current = event.currentTarget;
              setIndex(selected);
            }}
            className="k-zoom"
          >
            <span className="absolute inset-3 sm:inset-5">
              <Image
                src={image.localSrc ?? imageUrl(image.storage_path, { width: 900 })}
                alt={image.alt_ru ?? title}
                fill
                {...(selected === 0 ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
                sizes="(max-width: 768px) 100vw, 540px"
                className="object-contain"
              />
            </span>
            <span className="k-magnify"><ZoomIn size={20} aria-hidden /></span>
          </a>
          <figcaption className="k-caption">
            {slides.length > 1 && (
              <span className="k-thumbs">
                {slides.map((slide, i) => (
                  <a key={slide.storage_path} href={full(slide)} aria-label={slide.alt_ru || "Изображение " + (i + 1)}
                    aria-current={selected === i ? "true" : undefined}
                    onClick={event => {
                      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
                      event.preventDefault();
                      setSelected(i);
                    }}>
                    <Image src={slide.localSrc ?? imageUrl(slide.storage_path, { width: 128 })} alt="" fill sizes="64px" className="object-contain p-1" />
                  </a>
                ))}
              </span>
            )}
            <span><Credit image={image} /></span>
          </figcaption>
      </figure>
      <Lightbox
        kind="Клеймо"
        title={title}
        images={slides}
        captions={slides.map(slide => <Credit key={slide.storage_path} image={slide} />)}
        index={index}
        onIndexChange={i => { setSelected(i); setIndex(i); }}
        onClose={() => {
          setIndex(null);
          trigger.current?.focus({ preventScroll: true });
        }}
      />
    </>
  );
}
