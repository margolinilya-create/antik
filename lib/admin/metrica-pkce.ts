import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

const scope = "metrika:offline_data";
const client = z.string().regex(/^[a-f0-9]{32}$/i);
const exchange = z.object({
  client_id: client,
  code_verifier: z.string().regex(/^[a-zA-Z0-9._~-]{43,128}$/),
  code: z.string().regex(/^[a-zA-Z0-9_-]{6,128}$/),
});
const tokenResponse = z.object({
  token_type: z.string().regex(/^bearer$/i),
  access_token: z.string().min(20).max(2048).regex(/^[a-zA-Z0-9._~+/-]+=*$/),
  expires_in: z.int().positive(),
  scope: z.literal(scope).optional(),
  error: z.never().optional(),
});

// https://yandex.ru/dev/id/doc/ru/codes/screen-code
// В браузер передаётся только url. Верификатор остаётся в сессии администратора на сервере.
export function createMetricaAuthorization(clientId: string): { url: string; verifier: string } {
  if (!client.safeParse(clientId).success) throw new Error("Неверный идентификатор приложения Метрики.");
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL("https://oauth.yandex.ru/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: "https://oauth.yandex.ru/verification_code",
    scope,
    force_confirm: "yes",
    state: randomBytes(32).toString("base64url"),
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  }).toString();
  return { url: url.href, verifier };
}

export async function exchangeMetricaCode(
  clientId: string, verifier: string, code: string,
): Promise<{ token: string; expiresAt: number } | null> {
  const fields = exchange.safeParse({ client_id: clientId, code_verifier: verifier, code });
  if (!fields.success) return null;

  try {
    const started = Date.now();
    const response = await fetch("https://oauth.yandex.ru/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", ...fields.data }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status !== 200) return null;
    const result = tokenResponse.safeParse(await response.json());
    if (!result.success) return null;
    const expiresAt = started + result.data.expires_in * 1000;
    if (!Number.isFinite(new Date(expiresAt).getTime()) || expiresAt <= Date.now()) return null;
    return { token: result.data.access_token, expiresAt };
  } catch {
    return null;
  }
}
