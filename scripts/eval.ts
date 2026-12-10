// Accuracy on TrashNet photos (embedded by scripts/embed-images.ts with the browser's q4f16 model).
// The classifier picks among all 24 items; we score whether the chosen item's TrashNet material and bin are right.
// Personalisation is simulated with k photos per class from a separate split, labelled as a user would.
import { readFileSync, writeFileSync } from "node:fs";
import { ITEMS } from "../src/lib/items.ts";
import { classify, isConfident } from "../src/lib/classify.ts";
const data: { cls: string; vec: number[] }[] = JSON.parse(readFileSync("eval-data/embeds.json", "utf8"));
const canon: Record<string, string> = { cardboard: "cardboard", glass: "glass", metal: "aluminium", paper: "paper", plastic: "pet", trash: "mlp" };
const by: Record<string, number[][]> = {}; for (const d of data) (by[d.cls] ??= []).push(d.vec);
const it = (id: string) => ITEMS.find(i => i.id === id)!;
const lines: string[] = [];
for (const k of [0, 1, 3]) {
  const ex = Object.entries(by).flatMap(([c, v]) => v.slice(0, k).map(vec => ({ item: canon[c], vec })));
  let n = 0, mat = 0, bin = 0, conf = 0, confBin = 0; const per: Record<string, [number, number]> = {};
  for (const [c, vs] of Object.entries(by)) for (const v of vs.slice(5)) {
    const r = classify(v, ex); const top = it(r[0].id); n++;
    const okM = top.trashnet === c; if (okM) mat++;
    const okB = c === "trash" ? ["reject", "sanitary"].includes(top.bin) : top.bin === "dry"; if (okB) bin++;
    if (isConfident(r)) { conf++; if (okB) confBin++; }
    per[c] = [(per[c]?.[0] ?? 0) + (okM ? 1 : 0), (per[c]?.[1] ?? 0) + 1];
  }
  const pct = (a: number, b: number) => (100 * a / b).toFixed(1) + "%";
  const line = (k === 0 ? "zero-shot" : k + " correction(s) per item type") + ": bin " + pct(bin, n) + ", material " + pct(mat, n) + " (n=" + n + "); answered without asking " + pct(conf, n) + ", and those were in the right bin " + pct(confBin, conf) +
    " | per class material: " + Object.entries(per).map(([c, [a, b]]) => c + " " + Math.round(100 * a / b) + "%").join(", ");
  console.log(line); lines.push(line);
}
if (process.env.WRITE) writeFileSync("docs/eval-results.txt", lines.join("\n") + "\n");
