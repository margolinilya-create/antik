"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites/store";
import { useMounted } from "@/lib/hooks/useMounted";

export function FavoritesLink({ onClick }: { onClick?: () => void }) {
  const count = useFavorites((s) => s.items.length);
  const mounted = useMounted();

  return (
    <Link
      href="/favorites"
      onClick={onClick}
      aria-label="Избранное"
      className="relative flex size-11 items-center justify-center text-ink transition-colors hover:text-accent"
    >
      <Heart className="size-5" aria-hidden />
      {mounted && count > 0 && (
        <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-onaccent">
          {count}
        </span>
      )}
    </Link>
  );
}
