import { env } from "@/lib/env";
import { buildRobotsTxt } from "@/lib/seo/robots";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildRobotsTxt(env.siteUrl), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
