// Precomputes one CLIP text embedding per item (average of its prompts) so the browser only downloads the vision model.
// Run: node scripts/embed-text.ts   (writes src/lib/text-embeds.json)
import { AutoTokenizer, CLIPTextModelWithProjection } from "@huggingface/transformers";
import { writeFileSync } from "node:fs";
import { ITEMS } from "../src/lib/items.ts";
import { MODEL_ID } from "../src/lib/model.ts";
const tok = await AutoTokenizer.from_pretrained(MODEL_ID);
const tm = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { dtype: "fp32" });
const norm = (v: number[]) => { const s = Math.hypot(...v); return v.map(x => x / s); };
const out: Record<string, number[]> = {};
for (const it of ITEMS) {
  const t = await tok(it.prompts, { padding: true, truncation: true });
  const { text_embeds } = await tm(t); const d = text_embeds.dims[1];
  const avg = new Array(d).fill(0);
  for (let k = 0; k < it.prompts.length; k++) norm(Array.from(text_embeds.data.slice(k * d, (k + 1) * d) as Float32Array)).forEach((x, i) => avg[i] += x);
  out[it.id] = norm(avg).map(x => Math.round(x * 1e5) / 1e5);
}
writeFileSync("src/lib/text-embeds.json", JSON.stringify(out));
console.log("embedded", Object.keys(out).length, "items");
