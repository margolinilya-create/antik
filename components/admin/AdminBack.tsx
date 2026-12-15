"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { adminReturnPath } from "@/lib/admin/catalog";

export function AdminBack({ fallback }: { fallback: string }) {
  const from = useSearchParams()?.get("from") ?? null;
  return (
    <Link href={adminReturnPath(from) ?? fallback} className="admin-back" aria-label="Назад" prefetch={false}>
      <ArrowLeft size={21} strokeWidth={1.6} aria-hidden />
    </Link>
  );
}
