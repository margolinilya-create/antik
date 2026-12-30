import Image from "next/image";
import { imageUrl } from "@/lib/supabase/storage";
import { illustrationLabel } from "@/lib/reference/guide";
import type { FactorySummary } from "@/lib/reference/types";
import { Landmark } from "lucide-react";

export function FactorySample({ factory, small = false }: { factory: FactorySummary; small?: boolean }) {
  const example = factory.identity_mark ?? factory.sample_mark;
  return (
    <span className={small ? "k-sample k-small" : "k-sample"}>
      {example?.image_path ? <>
        <Image src={imageUrl(example.image_path, { width: small ? 150 : 600 })} alt={example.name_ru}
          fill sizes={small ? "64px" : "(max-width: 820px) 104px, 390px"} className="object-contain" />
        {!small && <small>{illustrationLabel(example)}</small>}
      </> : <Landmark aria-hidden size={small ? 31 : 48} strokeWidth={1.2} />}
    </span>
  );
}
