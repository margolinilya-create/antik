import { AnalyticsGuard } from "@/components/admin/AnalyticsGuard";

/** Вход владельца: счётчики витрины сюда не переносим (см. AnalyticsGuard). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnalyticsGuard />
      {children}
    </>
  );
}
