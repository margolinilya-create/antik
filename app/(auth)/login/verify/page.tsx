import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/(admin)/admin/actions";
import { AdminWordmark } from "@/components/admin/AdminWordmark";
import { GateRetry } from "@/components/admin/GateRetry";
import { TotpCode } from "@/components/admin/TotpCode";
import { safeNextPath } from "@/lib/safe-next-path";
import { getAdminGate, loginHref } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Подтверждение входа",
  robots: { index: false, follow: false },
};

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const path = safeNextPath(typeof next === "string" ? next : null);
  const destination = /^\/admin(?:[/?#]|$)/.test(path) ? path : "/admin";
  const gate = await getAdminGate();
  if (gate.kind === "signed-out") redirect(loginHref(destination));
  if (gate.kind === "admin" || gate.kind === "forbidden") redirect(destination);

  return (
    <main className="ym-hide-content flex min-h-dvh items-center justify-center bg-[#faf8f6] px-5 py-10 text-[#2a1c20]">
      <div className="w-full max-w-sm">
        <p className="flex items-center gap-2 font-display text-xl tracking-widest text-[#602438]">
          <AdminWordmark />
        </p>
        <h1 className="mt-9 font-display text-3xl font-medium text-[#602438]">Подтвердите вход</h1>
        {gate.kind === "error" ? (
          <>
            <p className="mt-4" role="alert">Не удалось проверить сеанс. Повторите попытку.</p>
            <GateRetry />
          </>
        ) : gate.factors.length > 0 ? (
          <>
            <p className="mt-4 leading-relaxed">Откройте приложение-аутентификатор и введите текущий код для RELIQUA.</p>
            <TotpCode factors={gate.factors} destination={destination} />
          </>
        ) : (
          <p className="mt-4" role="alert">Для этой учётной записи недоступен вход по коду приложения. Обратитесь к администратору.</p>
        )}
        <form action={signOut} className="mt-4">
          <input type="hidden" name="next" value={destination} />
          <button type="submit" className="min-h-11 cursor-pointer text-sm font-medium underline underline-offset-4">Выйти</button>
        </form>
      </div>
    </main>
  );
}
