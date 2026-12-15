import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";

const WINDOW = 60_000;
const LIMIT = 6;
const MAX_CLIENTS = 10_000;

// Один процесс Next.js на VPS. Общее состояние и для разных сборочных чанков форм.
export function createLeadLimiter(capacity = MAX_CLIENTS) {
  const secret = randomBytes(32);
  const clients = new Map<string, number[]>();
  let nextSweep = 0;
  return (ip: string, now: number): boolean => {
    const cutoff = now - WINDOW;
    if (now >= nextSweep) {
      for (const [id, times] of clients) {
        if (times[times.length - 1] <= cutoff) clients.delete(id);
      }
      nextSweep = now + WINDOW;
    }
    const id = createHmac("sha256", secret).update(ip).digest("hex");
    const recent = (clients.get(id) ?? []).filter((t) => t > cutoff);
    if (recent.length >= LIMIT) return true;
    // Ограничиваем память. Для новых посетителей остаётся лимит Nginx.
    if (!clients.has(id) && clients.size >= capacity) return false;
    recent.push(now);
    clients.set(id, recent);
    return false;
  };
}

const state = globalThis as typeof globalThis & { reliquaLeadLimit?: ReturnType<typeof createLeadLimiter> };

export async function leadRateLimited(): Promise<boolean> {
  if (process.env.RELIQUA_ENV !== "production") return false;
  // Nginx перезаписывает этот заголовок адресом соединения, Next слушает только loopback.
  const ip = (await headers()).get("x-real-ip")?.trim();
  if (!ip || !isIP(ip)) return false;
  state.reliquaLeadLimit ??= createLeadLimiter();
  return state.reliquaLeadLimit(ip, Date.now());
}
