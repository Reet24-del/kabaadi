import { MODEL_ID, VISION_DTYPE } from "./model.ts";
import { normalize } from "./classify.ts";

let ready: Promise<(img: Blob | string) => Promise<number[]>> | null = null;

/** Loads CLIP's image encoder once (53 MB, cached by the browser) and returns an embed function. */
export function loadVision(onProgress?: (pct: number) => void) {
  if (!ready) {
    ready = (async () => {
      const { AutoProcessor, CLIPVisionModelWithProjection, RawImage } = await import("@huggingface/transformers");
      const seen: Record<string, [number, number]> = {};
      const cb = (p: any) => { if (p.file && p.total) { seen[p.file] = [p.loaded ?? 0, p.total]; const v = Object.values(seen); onProgress?.(Math.round(100 * v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0))); } };
      const proc = await AutoProcessor.from_pretrained(MODEL_ID, { progress_callback: cb });
      const model = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: VISION_DTYPE as any, progress_callback: cb });
      return async (img: Blob | string) => {
        const raw = typeof img === "string" ? await RawImage.fromURL(img) : await RawImage.fromBlob(img);
        const { image_embeds } = await model(await proc(raw));
        return normalize(image_embeds.data as Float32Array);
      };
    })();
    ready.catch(() => { ready = null; });
  }
  return ready;
}
