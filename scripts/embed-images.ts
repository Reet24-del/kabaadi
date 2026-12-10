// Embeds a deterministic sample of TrashNet images with the same vision model the browser uses, for scripts/eval.ts.
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage } from "@huggingface/transformers";
import { readdirSync, writeFileSync } from "node:fs";
import { MODEL_ID, VISION_DTYPE } from "../src/lib/model.ts";
const proc = await AutoProcessor.from_pretrained(MODEL_ID);
const vm = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: (process.env.VD ?? VISION_DTYPE) as any });
const root = "eval-data/dataset-resized/"; const out: { cls: string; file: string; vec: number[] }[] = [];
for (const cls of ["cardboard", "glass", "metal", "paper", "plastic", "trash"]) {
  const files = readdirSync(root + cls).filter(f => f.endsWith(".jpg")).sort().filter((_, i) => i % 3 === 0).slice(0, 45);
  for (const f of files) {
    const { image_embeds } = await vm(await proc(await RawImage.read(root + cls + "/" + f)));
    const v = Array.from(image_embeds.data as Float32Array); const s = Math.hypot(...v);
    out.push({ cls, file: f, vec: v.map(x => Math.round(x / s * 1e5) / 1e5) });
  }
}
writeFileSync(process.env.OUT ?? "eval-data/embeds.json", JSON.stringify(out));
console.log("embedded", out.length);
