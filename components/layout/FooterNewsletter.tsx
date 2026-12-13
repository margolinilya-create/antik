"use client";

import { usePathname } from "next/navigation";
import { Newsletter } from "@/components/marketing/Newsletter";

/** На главной уже есть полная форма; подвал ведёт к ней, не повторяя поля. */
export function FooterNewsletter() {
  const pathname = usePathname();
  if (pathname === "/") {
    return <a href="#newsletter" className="gallery-text-link">Перейти к подписке ↑</a>;
  }
  return <Newsletter source="footer" compact />;
}
