import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { adminPageGuard } from "@/lib/supabase/auth";
import { EnrollTotp } from "./EnrollTotp";

export const metadata: Metadata = { title: "Безопасность" };

export default async function SecurityPage() {
  const admin = await adminPageGuard();
  if (!admin) return null;

  return (
    <div className="max-w-2xl">
      <div className="admin-heading"><h1>Безопасность</h1></div>
      <section aria-labelledby="two-factor-title" className="border-t border-[#ded5d2] pt-6">
        <h2 id="two-factor-title" className="font-display text-2xl">Двухфакторная аутентификация</h2>
        {admin.email && <p className="mt-2 break-all text-[#65585b]">{admin.email}</p>}
        {admin.totpEnabled ? (
          <>
            <p className="mt-6 flex items-center gap-2 font-semibold text-[#194c3c]">
              <ShieldCheck size={21} aria-hidden />Проверка по коду включена
            </p>
            <p className="mt-3 leading-relaxed">После ввода пароля понадобится код из приложения. Перед сменой телефона перенесите в него запись RELIQUA.</p>
          </>
        ) : <EnrollTotp />}
      </section>
    </div>
  );
}
