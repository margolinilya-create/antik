"use client";

import { freshVisit, type paidVisit } from "@/lib/attribution";
import { readConsent } from "@/lib/consent";

// Ровно одна вкладка и один документ. Никакого восстановления из cookie.
let current: ReturnType<typeof paidVisit> = null;

export function setCurrentVisit(visit: typeof current) {
  current = visit;
}

export function attachCurrentVisit(data: FormData) {
  if (!current || readConsent() !== "all" ||
      !freshVisit(current.visit_yclid, Date.parse(current.visit_at), Date.now())) return;
  data.set("visit_yclid", current.visit_yclid);
  data.set("visit_at", current.visit_at);
}
