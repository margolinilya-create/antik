import type { ImageCodec } from "@/lib/images/prepare";

function draw(src: ImageBitmap, width: number, height: number, type: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d недоступен");
  // У JPEG нет прозрачности: без подложки прозрачный PNG стал бы чёрным.
  if (type === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  // Весь кадр в холст тех же пропорций (fitWithin): без обрезки.
  ctx.drawImage(src, 0, 0, width, height);
  return canvas;
}

export const browserCodec: ImageCodec<ImageBitmap> = {
  // from-image: поворот по EXIF применяется до перекодирования (сам EXIF не сохраняется).
  decode: (file) => createImageBitmap(file, { imageOrientation: "from-image" }),
  encode: (src, width, height, type, quality) =>
    new Promise((resolve, reject) =>
      draw(src, width, height, type).toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("toBlob вернул null"))),
        type,
        quality,
      ),
    ),
  dataUrl: async (src, width, height, type, quality) => draw(src, width, height, type).toDataURL(type, quality),
  release: (src) => src.close(),
};
