import Link from "next/link";
import { Eye } from "lucide-react";
import { AdminBack } from "@/components/admin/AdminBack";
import { statusLabel } from "@/lib/format";
import { itemHasPublicPage } from "@/lib/admin/public-page";
import type { AdminItemEdit } from "@/lib/queries/admin";

export function ItemEditorTitle({ item }: { item?: AdminItemEdit }) {
  return (
    <div className="admin-heading editor-title">
      <AdminBack fallback="/admin/items" />
      <h1>{item?.title_ru ?? "Новый предмет"}</h1>
      <a href="#status" className="editor-status-link" aria-label="Перейти к публикации">
        {statusLabel[item?.status ?? "draft"]}
      </a>
      {item && itemHasPublicPage(item.status) && (
        <Link
          href={`/item/${item.slug}`}
          target="_blank"
          rel="noopener"
          prefetch={false}
          className="editor-link editor-preview"
          aria-label="Открыть на сайте ↗"
          title="Открыть сохранённую карточку на сайте"
        >
          Открыть на сайте ↗
          <Eye aria-hidden size={18} />
        </Link>
      )}
    </div>
  );
}
