"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next-path";

const WRONG_CREDENTIALS = "Неверный email или пароль.";
const RATE_LIMITED = "Слишком много попыток входа. Подождите минуту и попробуйте снова.";
const SERVER_DOWN = "Не удалось войти: сервер недоступен. Попробуйте ещё раз чуть позже.";

/**
 * Причина отказа по ошибке @supabase/auth-js: неверная пара — AuthApiError с кодом
 * `invalid_credentials` (400), лимит — статус 429; сеть (AuthRetryableFetchError, status 0), 5xx
 * и всё прочее — «сервер недоступен», а не «неверный пароль».
 */
function loginErrorMessage(error: { status?: number; code?: string }): string {
  if (error.code === "invalid_credentials") return WRONG_CREDENTIALS;
  if (error.status === 429) return RATE_LIMITED;
  return SERVER_DOWN;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Сервер не настроен. Подключите Supabase.");
      return;
    }
    setPending(true);
    const form = new FormData(e.currentTarget);
    let failure: { status?: number; code?: string } | null;
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")),
        password: String(form.get("password")),
      });
      failure = error;
    } catch {
      setPending(false);
      setError(SERVER_DOWN);
      return;
    }
    setPending(false);
    if (failure) {
      setError(loginErrorMessage(failure));
      return;
    }
    router.push(next);
    router.refresh();
  }

  const input =
    "w-full rounded-md border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-500";

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-3">
      <div>
        <label htmlFor="login-email" className="mb-1 block text-sm text-stone-600">
          Email
        </label>
        <input id="login-email" name="email" type="email" required className={input} autoComplete="username" />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-1 block text-sm text-stone-600">
          Пароль
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          className={input}
          autoComplete="current-password"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
      >
        {pending ? "Вход…" : "Войти"}
      </button>
    </form>
  );
}
