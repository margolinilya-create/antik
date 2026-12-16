"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function verificationError(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Слишком много попыток. Подождите минуту и попробуйте снова.";
  if (error.code === "mfa_verification_failed" || error.code === "mfa_verification_rejected"
      || error.code === "mfa_challenge_expired") {
    return "Код не подошёл. Дождитесь нового кода в приложении и введите его.";
  }
  if (error.code === "mfa_factor_not_found" || error.code === "session_not_found") {
    return "Сеанс или настройка устарели. Обновите страницу.";
  }
  return "Не удалось проверить код. Попробуйте ещё раз.";
}

export function TotpCode({ factors, destination, onCancel }: {
  factors: { id: string; label: string }[];
  destination: string;
  onCancel?: () => Promise<void>;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [factorId, setFactorId] = useState(factors[0].id);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !field.current) return;
    const code = field.current.value.trim();
    if (!/^[0-9]{6}$/.test(code)) {
      setError("Введите шесть цифр из приложения.");
      return;
    }
    field.current.value = "";
    setPending(true);
    setError("");
    try {
      const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code });
      if (!error) {
        // Supabase уже сохранил обновлённый сеанс. Сервер заново проверит его уровень и роль.
        window.location.replace(destination);
        return;
      }
      setError(verificationError(error));
    } catch {
      setError("Сервер недоступен. Проверьте соединение и повторите попытку.");
    }
    setPending(false);
    field.current?.focus();
  }

  return (
    <form onSubmit={submit} className="ym-hide-content mt-6 grid gap-4">
      {factors.length > 1 && (
        <label className="grid gap-2 text-sm font-medium">
          Приложение
          <select value={factorId} onChange={(e) => setFactorId(e.target.value)} disabled={pending}
            className="min-h-12 w-full min-w-0 rounded-md border border-[#89787d] bg-white px-3 text-base">
            {factors.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      )}
      <label className="grid gap-2 text-sm font-semibold">
        Код из приложения
        <input ref={field} type="text" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6}" maxLength={6} required readOnly={pending}
          aria-invalid={Boolean(error)} aria-describedby={error ? "totp-error" : undefined}
          className="ym-disable-keys min-h-12 w-full min-w-0 rounded-md border border-[#89787d] bg-white px-4 text-xl tracking-[.25em] tabular-nums" />
      </label>
      {error && <p id="totp-error" role="alert" className="text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={pending}
        className="min-h-12 cursor-pointer rounded-md bg-[#602438] px-4 text-base font-semibold text-white hover:bg-[#431526] disabled:opacity-70">
        {pending ? "Проверка…" : onCancel ? "Подтвердить подключение" : "Подтвердить вход"}
      </button>
      {onCancel && (
        <button type="button" disabled={pending} className="min-h-11 text-sm underline underline-offset-4"
          onClick={async () => {
            setPending(true);
            await onCancel();
            setPending(false);
          }}>
          Отменить настройку
        </button>
      )}
    </form>
  );
}
