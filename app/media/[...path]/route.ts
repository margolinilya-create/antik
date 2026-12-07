import { serveMedia } from "@/lib/images/media-proxy";

/**
 * Фото предметов и обложки журнала с домена сайта: /media/w<ширина>/<путь в bucket>.
 * Вся логика — в lib/images/media-proxy.ts; HEAD и OPTIONS Next реализует сам.
 */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return serveMedia(request, path);
}
