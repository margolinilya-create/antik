"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { imageUrl } from "@/lib/supabase/storage";

// Название всегда есть в той же ссылке, повторять его в alt не нужно.
export function ItemThumbnail({ file, sizes }: { file?: string | null; sizes: string }) {
  const [unavailable, setUnavailable] = useState<string>();
  return (
    <span className="admin-thumb">
      {file && unavailable !== file ? (
        <Image src={imageUrl(file)} onError={() => setUnavailable(file)} alt="" fill sizes={sizes} className="object-contain" />
      ) : (
        <ImageOff size={20} aria-label="Без фото" strokeWidth={1.5} />
      )}
    </span>
  );
}
