import { ImageResponse } from "next/og";
import { site } from "@/lib/site";
import { getItemBySlug } from "@/lib/queries/items";
import { imageUrl } from "@/lib/supabase/storage";
import { ogCoverSrc, ogStatusLine } from "@/lib/seo/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "RELIQUA — предмет";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  const title = item?.title_ru ?? "RELIQUA — антикварная галерея";
  const status = ogStatusLine(item?.status);
  const cover = item?.images?.[0]
    ? ogCoverSrc(imageUrl(item.images[0].storage_path, { width: 700 }))
    : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#fff",
          color: "#221f1b",
          fontFamily: "serif",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px",
          }}
        >
          <div
            style={{
              fontSize: 24,
              letterSpacing: 10,
              textTransform: "uppercase",
              color: "#8a6e49",
            }}
          >
            RELIQUA · Галерея
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ height: 1, width: 96, background: "#8a6e49", marginBottom: 28 }} />
            <div style={{ fontSize: 58, lineHeight: 1.1, maxWidth: 560 }}>{title}</div>
            {status ? <div style={{ marginTop: 28, fontSize: 34, color: "#8a6e49" }}>{status}</div> : null}
          </div>
          <div style={{ fontSize: 22, color: "#6b6358" }}>
            {site.tagline}
          </div>
        </div>
        {cover ? (
          // Белая галерея: фото целиком без декоративного паспарту (CLAUDE.md §2.3).
          <div
            style={{
              width: 500,
              height: 630,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#fff",
            }}
          >
            <img src={cover} alt="" width={500} height={630} style={{ width: 500, height: 630, objectFit: "contain" }} />
          </div>
        ) : null}
      </div>
    ),
    size,
  );
}
