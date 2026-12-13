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
      className="relative flex size-6 items-center justify-center text-muted transition-colors hover:text-ink"
    >
      <ShoppingBag className="size-5" aria-hidden />
      {mounted && count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-onaccent">
          {count}
        </span>
      )}
    </Link>
  );
}

