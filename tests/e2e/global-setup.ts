import path from "node:path";
import { assertSafeE2eTarget, findRemoteSupabaseInBuild, resolveNextEnv } from "./env-guard";

/** Перед любым e2e: убедиться, что приложение не пишет в боевую БД (CLAUDE.md §12). */
export default function globalSetup() {
  // Картинки можно читать из публичного bucket прода — это не запись (см. Задачу 2).
  const storage = resolveNextEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL");
  assertSafeE2eTarget({
    url: resolveNextEnv("NEXT_PUBLIC_SUPABASE_URL"),
    buildHit: findRemoteSupabaseInBuild(
      path.join(process.cwd(), ".next"),
      storage ? [new URL(storage).origin] : [],
    ),
    allowRemote: process.env.E2E_ALLOW_REMOTE === "1",
  });
}
