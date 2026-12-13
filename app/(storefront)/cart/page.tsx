import type { Metadata } from "next";
import { CartView } from "./CartView";

export const metadata: Metadata = {
  title: "Выбранные предметы",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="catalog-page mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-medium tracking-tight">Выбранные предметы</h1>
      <CartView />
    </div>
  );
}

