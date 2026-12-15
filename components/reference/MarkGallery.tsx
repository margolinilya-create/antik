"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ZoomIn } from "lucide-react";
import { Lightbox } from "@/components/item/Lightbox";
import { imageUrl } from "@/lib/supabase/storage";
import { mediaPath } from "@/lib/images/media";
import type { MarkImage } from "@/lib/reference/types";
import { markGuide } from "@/lib/reference/guide";

function Credit({ image }: { image: MarkImage }) {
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
        {image.source === "book" ? "Рисунок: " : "Фото: "}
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
export function MarkGallery({ images, title }: { images: MarkImage[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  return (
    <>
      {images.map((image, i) => (
        <figure key={image.storage_path}>
          <a
            href={mediaPath(image.storage_path, 1200) ?? imageUrl(image.storage_path)}
            aria-label={`Увеличить клеймо · ${image.alt_ru ?? title}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0 ||
                typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;
              event.preventDefault();
              trigger.current = event.currentTarget;
              setIndex(i);
            }}
            className="group block cursor-zoom-in bg-surface"
          >
            <span className="relative block aspect-square">
              <Image
                src={imageUrl(image.storage_path, { width: 900 })}
                alt={image.alt_ru ?? title}
                fill
                {...(i === 0 ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
                sizes="(max-width: 768px) 100vw, 540px"
                className="object-contain p-4"
              />
            </span>
            <span className="flex min-h-11 items-center justify-center gap-2 border-t border-line text-sm group-hover:text-accent">
              <ZoomIn size={17} aria-hidden /> Увеличить
            </span>
          </a>
          <figcaption className="mt-2 text-xs leading-5 text-faint"><Credit image={image} /></figcaption>
        </figure>
      ))}
      <Lightbox
        kind="Клеймо"
        title={title}
        images={images}
        captions={images.map(image => <Credit key={image.storage_path} image={image} />)}
        index={index}
        onIndexChange={setIndex}
        onClose={() => {
          setIndex(null);
          trigger.current?.focus({ preventScroll: true });
        }}
      />
    </>
  );
}
