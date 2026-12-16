"use client";

import Image from "next/image";
import { useState } from "react";
import { TotpCode } from "@/components/admin/TotpCode";
import { createClient } from "@/lib/supabase/client";

type Enrollment = { id: string; secret: string; qr: string };

export function EnrollTotp() {
  // Ключ и QR доступны только в текущем компоненте во время настройки.
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function begin() {
    setPending(true);
    setError("");
    try {
      const { data, error } = await createClient().auth.mfa.enroll({ factorType: "totp", issuer: "RELIQUA" });
      if (error) {
        setError(error.code === "mfa_totp_enroll_not_enabled"
          ? "Сервер пока не поддерживает подключение приложения. Обратитесь к администратору."
          : "Не удалось начать подключение. Обновите страницу и попробуйте снова.");
        return;
      }
      const prefix = "data:image/svg+xml;utf-8,";
      const svg = data.totp.qr_code;
      const qr = svg.startsWith(prefix) ? prefix + encodeURIComponent(svg.slice(prefix.length)) : "";
      setEnrollment({ id: data.id, secret: data.totp.secret, qr });
    } catch {
      setError("Не удалось подключиться к серверу. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  async function cancel() {
    if (!enrollment) return;
    setError("");
    try {
      const { mfa } = createClient().auth;
      const { data, error } = await mfa.listFactors();
      if (error) throw error;
      const factor = data.all.find(({ id }) => id === enrollment.id);
      if (factor?.status === "verified") {
        window.location.reload();
        return;
      }
      if (factor?.status === "unverified") {
        const result = await mfa.unenroll({ factorId: factor.id });
        if (result.error) throw result.error;
      }
      setRevealed(false);
      setEnrollment(null);
    } catch {
      setError("Не удалось отменить настройку. Обновите страницу и проверьте состояние подключения.");
    }
  }

  return (
    <div className="ym-hide-content mt-6">
      {!enrollment ? (
        <>
          <p className="font-semibold">Проверка по коду выключена</p>
          <p className="mt-3 leading-relaxed">После подключения при каждом входе понадобятся пароль и одноразовый код. Подготовьте приложение-аутентификатор с поддержкой TOTP и убедитесь, что сможете восстановить к нему доступ при потере телефона.</p>
          <button type="button" className="admin-primary mt-5" disabled={pending} onClick={begin}>
            {pending ? "Подготовка…" : "Подключить приложение"}
          </button>
        </>
      ) : (
        <>
          <p className="leading-relaxed">Добавьте учётную запись в приложении-аутентификаторе. Отсканируйте QR-код или введите ключ вручную. Никому не передавайте эти данные.</p>
          <div className="mt-4 grid items-center gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
            {enrollment.qr && (
              <Image src={enrollment.qr} alt="QR-код для подключения приложения" unoptimized
                width={200} height={200} className="justify-self-center" />
            )}
            <div className="min-w-0">
              <button type="button" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}
                className="min-h-11 text-[#602438] underline underline-offset-4">
                {revealed ? "Скрыть ключ" : "Показать ключ для ручного ввода"}
              </button>
              {revealed && <code className="block select-all break-all text-base">{enrollment.secret}</code>}
              <p className="mt-2 text-sm leading-relaxed text-[#65585b]">Защита включится после подтверждения первого кода.</p>
            </div>
          </div>
          <div className="max-w-sm">
            <TotpCode factors={[{ id: enrollment.id, label: "RELIQUA" }]} destination="/admin/security" onCancel={cancel} />
          </div>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
    </div>
  );
}
