import "server-only";
import { describeAttribution } from "@/lib/attribution";
import { csvDate, toCsv } from "@/lib/csv";
import type { AdminSubscriber } from "@/lib/queries/admin-subscribers";

export function subscribersCsv(rows: AdminSubscriber[]): string {
  return toCsv(
    ["Дата подписки", "Email", "Форма", "Источник визита"],
    rows.map((s) => [csvDate(s.created_at), s.email, s.source, describeAttribution(s.attribution)]),
  );
}
