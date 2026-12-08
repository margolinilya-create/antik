"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { imageUrl } from "@/lib/supabase/storage";
import { prepareImage, UploadError } from "@/lib/images/prepare";
import { browserCodec } from "@/lib/images/browser-codec";
import { registerUpload, uploadPrepared } from "@/lib/images/upload";
import { setJournalCover } from "@/app/(admin)/admin/journal/actions";

export function JournalCoverUploader({ postId, coverPath }: { postId: string; coverPath: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const img = await prepareImage(file, browserCodec);
      const supabase = createClient();
      const path = await uploadPrepared(supabase, `journal/${postId}`, img);
      const res = await registerUpload(supabase, path, (p) => setJournalCover(postId, p));
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof UploadError ? err.message : "Не удалось загрузить обложку");
    }
    setBusy(false);
    input.value = "";
    router.refresh();
  }

  async function remove() {
    if (!confirm("Убрать обложку? Файл будет удалён.")) return;
    const res = await setJournalCover(postId, null);
    if (res.error) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {coverPath ? (
        <div className="relative aspect-[16/9] w-full max-w-md overflow-hidden rounded-md border border-stone-200 bg-surface">
          {/* Обложку не обрезаем (CLAUDE.md §2.3). */}
          <Image src={imageUrl(coverPath, { width: 800 })} alt="" fill sizes="448px" className="object-contain" />
        </div>
      ) : (
        <p className="text-sm text-stone-600">
          Своей обложки нет — на сайте подобранная обложка темы или спокойная плашка.
        </p>
      )}
      <div className="flex items-center gap-3">
        {/* sr-only, а не display:none: поле доступно с клавиатуры, фокус виден на подписи (C-09). */}
        <label className="relative inline-block cursor-pointer rounded-md border border-dashed border-stone-400 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 focus-within:ring-2 focus-within:ring-stone-900 focus-within:ring-offset-2">
          {busy ? "Загрузка…" : coverPath ? "Заменить обложку" : "+ Загрузить обложку"}
          <input type="file" accept="image/*" disabled={busy} onChange={onFile} className="sr-only" />
        </label>
        {coverPath && (
          <button type="button" onClick={remove} className="text-sm text-red-700 hover:text-red-900">
            Убрать
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
