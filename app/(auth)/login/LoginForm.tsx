"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next-path";
import styles from "./login.module.css";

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
  const [visible, setVisible] = useState(false);
  const VisibilityIcon = visible ? EyeOff : Eye;
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError(null);
    if (!isSupabaseConfigured) {
      setError("Сервер не настроен. Подключите Supabase.");
      return;
    }
    setVisible(false);
    setPending(true);
    const form = new FormData(e.currentTarget);
    let failure: { status?: number; code?: string } | null;
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")),
        password: String(form.get("password")),
      });
      if (!error && data.user?.factors?.some((factor) => factor.status === "verified")) {
        // Отдельный документ перечитает сеанс с сервера до показа какой-либо страницы админки.
        window.location.replace(`/login/verify?next=${encodeURIComponent(next)}`);
        return;
      }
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

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-5">
      <div>
        <label htmlFor="login-email" className="mb-2 block text-sm font-semibold">
          Электронная почта
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          className={styles.input}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
        />
      </div>
      <div>
        <label htmlFor="login-password" className="mb-2 block text-sm font-semibold">
          Пароль
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={visible ? "text" : "password"}
            required
            className={styles.input}
            autoComplete="current-password"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <button
            type="button"
            className={styles.reveal}
            aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
            aria-controls="login-password"
            disabled={pending}
            onClick={() => setVisible(!visible)}
          >
            <VisibilityIcon size={20} strokeWidth={1.6} aria-hidden />
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-pretty text-sm font-medium text-red-800">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={styles.submit}>
        {pending ? "Вход…" : "Войти"}
      </button>
    </form>
  );
}
