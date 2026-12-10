import { ITEMS } from "./items.ts";
import TEXT from "./text-embeds.json" with { type: "json" };

export interface Example { item: string; vec: number[] }
export interface Ranked { id: string; p: number }

const textVecs = ITEMS.map(i => (TEXT as Record<string, number[]>)[i.id]);
export const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const normalize = (v: ArrayLike<number>) => { const a = Array.from(v); const s = Math.hypot(...a) || 1; return a.map(x => x / s); };

/** Tip-Adapter-style personalisation (Zhang et al., 2022): items the user has confirmed before get an extra vote from
 * their nearest stored examples. No training, no upload: examples live in the browser. */
export const ADAPT = { alpha: 8, beta: 3, scale: 100 };

export function classify(img: number[], examples: Example[] = []): Ranked[] {
  const logits = textVecs.map(t => ADAPT.scale * dot(img, t));
  for (const ex of examples) {
    const k = ITEMS.findIndex(i => i.id === ex.item); if (k < 0) continue;
    logits[k] += ADAPT.alpha * Math.exp(-ADAPT.beta * (1 - dot(img, ex.vec)));
  }
  const m = Math.max(...logits); const e = logits.map(x => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0);
  return ITEMS.map((it, i) => ({ id: it.id, p: e[i] / s })).sort((a, b) => b.p - a.p);
}

/** Confident when the top guess clearly beats the runner-up; otherwise the app asks the user to pick. */
export const CONFIDENT = { minTop: 0.45, minMargin: 0.2 };
export const isConfident = (r: Ranked[]) => r[0].p >= CONFIDENT.minTop && r[0].p - r[1].p >= CONFIDENT.minMargin;
