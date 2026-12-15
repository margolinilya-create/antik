import Image from "next/image";
import { imageUrl } from "@/lib/supabase/storage";
import type { MarkImage } from "@/lib/reference/types";
import { markGuide } from "@/lib/reference/guide";

/**
 * Фото марки целиком (object-contain на паспарту, §2.3) с подписью: у Commons — автор и
 * лицензия (CC BY / BY-SA требуют атрибуции), у рисунка из книги — книга, страница и ссылка
 * на скан. Редакционные схемы подписаны отдельно от фотографий.
 */
export function MarkFigure({
  image,
  alt,
  eager = false,
}: {
  image: MarkImage;
  alt: string;
  eager?: boolean;
}) {
  const guide = image.source === "own_upload" && markGuide(image.storage_path);
  return (
    <figure>
      <div className="relative aspect-square overflow-hidden bg-surface">
        <Image
          src={imageUrl(image.storage_path, { width: 900 })}
          alt={image.alt_ru ?? alt}
          fill
          {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
          sizes="(max-width: 768px) 100vw, 480px"
          className="object-contain p-4"
        />
      </div>
      <figcaption className="mt-2 text-xs text-faint">
        {guide ? (
          <>
            <span className="font-medium text-muted">{guide.label} · RELIQUA</span>
            <span className="mt-1 block leading-relaxed">{guide.note}</span>
            {image.source_page_url?.startsWith("https://") && (
              <a href={image.source_page_url} target="_blank" rel="nofollow noopener noreferrer" className="underline">
                Источник для сверки
              </a>
            )}
          </>
        ) : image.source === "commons" || image.source === "book" || image.source === "museum" ? (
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
        ) : (
          "Фото из собрания RELIQUA"
        )}
      </figcaption>
    </figure>
  );
}
