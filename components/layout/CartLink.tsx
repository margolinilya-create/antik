"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/store";
import { useMounted } from "@/lib/hooks/useMounted";

export function CartLink({ onClick }: { onClick?: () => void }) {
  const count = useCart((s) => s.items.length);
  const mounted = useMounted();

  return (
    <Link
      href="/cart"
      onClick={onClick}
      aria-label="Выбранные предметы"
      title="Выбранные предметы"
      className="relative flex size-11 items-center justify-center text-ink transition-colors hover:text-accent"
    >
      <ShoppingBag className="size-5" aria-hidden />
      {mounted && count > 0 && (
        <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-onaccent">
          {count}
        </span>
      )}
    </Link>
  );
}

