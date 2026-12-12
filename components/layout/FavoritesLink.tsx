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
      className="relative flex size-6 items-center justify-center text-muted transition-colors hover:text-ink"
    >
      <Heart className="size-5" aria-hidden />
      {mounted && count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-onaccent">
          {count}
        </span>
      )}
    </Link>
  );
}
