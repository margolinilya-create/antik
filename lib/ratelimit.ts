import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";

const WINDOW = 60_000;
const LIMIT = 6;
const MAX_CLIENTS = 10_000;

function consume(times: number[], now: number): boolean {
  while (times.length && times[0] <= now - WINDOW) times.shift();
  if (times.length >= LIMIT) return true;
  times.push(now);
  return false;
}

// Один процесс Next.js на VPS. Общее состояние и для разных сборочных чанков форм.
export function createLeadLimiter(capacity = MAX_CLIENTS) {
  const secret = randomBytes(32);
  const clients = new Map<string, number[]>();
  // Отдельные общие квоты для запросов без доверенного адреса и новых адресов сверх ёмкости.
  const unknown: number[] = [];
  const overflow: number[] = [];
  let nextSweep = 0;
  return (ip: string | null, now: number): boolean => {
    const cutoff = now - WINDOW;
    if (now >= nextSweep) {
      for (const [id, times] of clients) {
        if (times[times.length - 1] <= cutoff) clients.delete(id);
      }
      nextSweep = now + WINDOW;
    }
    if (!ip) return consume(unknown, now);
    const id = createHmac("sha256", secret).update(ip).digest("hex");
    const recent = clients.get(id);
    if (recent) return consume(recent, now);
    if (clients.size >= capacity) return consume(overflow, now);
    clients.set(id, [now]);
    return false;
  };
}

const state = globalThis as typeof globalThis & { reliquaLeadLimit?: ReturnType<typeof createLeadLimiter> };

export async function leadRateLimited(): Promise<boolean> {
  if (process.env.RELIQUA_ENV !== "production") return false;
  // Nginx перезаписывает этот заголовок адресом соединения, Next слушает только loopback.
  const ip = (await headers()).get("x-real-ip")?.trim();
  state.reliquaLeadLimit ??= createLeadLimiter();
  return state.reliquaLeadLimit(ip && isIP(ip) ? ip : null, Date.now());
}
