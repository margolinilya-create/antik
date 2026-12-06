import "server-only";
import { cookies } from "next/headers";
import { ATTRIBUTION_COOKIE, parseAttributionCookie, type Attribution } from "@/lib/attribution";

export async function readAttribution(): Promise<Attribution | null> {
  return parseAttributionCookie((await cookies()).get(ATTRIBUTION_COOKIE)?.value);
}
