import { ITEMS, RATES, itemById, type Bin } from "./items.ts";

export interface Entry { id: string; item: string; count: number; when: string; sold?: string }
export interface Sale { when: string; rupees: number; estimate: number; kg: number }

/** Estimated weight (kg) and value (₹) of entries, using editable ₹/kg rates. */
export function valueOf(entries: Entry[], rates: Record<string, number>) {
  let kg = 0, rupees = 0;
  for (const e of entries) {
    const it = itemById(e.item); const w = (it.grams * e.count) / 1000;
    if (it.rate) { kg += w; rupees += w * (rates[it.rate] ?? RATES[it.rate].perKg); }
  }
  return { kg, rupees };
}

/** Groups unsold sellable entries by scrap material for the kabadiwala list. */
export function sellList(entries: Entry[], rates: Record<string, number>) {
  const g: Record<string, { label: string; kg: number; rupees: number; items: Record<string, number> }> = {};
  for (const e of entries) {
    if (e.sold) continue; const it = itemById(e.item); if (!it.rate) continue;
    const r = (g[it.rate] ??= { label: RATES[it.rate].label, kg: 0, rupees: 0, items: {} });
    const w = (it.grams * e.count) / 1000; r.kg += w; r.rupees += w * (rates[it.rate] ?? RATES[it.rate].perKg);
    r.items[it.name] = (r.items[it.name] ?? 0) + e.count;
  }
  return Object.entries(g).map(([rate, v]) => ({ rate, ...v })).sort((a, b) => b.rupees - a.rupees);
}

export function sellText(list: ReturnType<typeof sellList>) {
  const total = list.reduce((a, x) => a + x.rupees, 0);
  return ["Kabaad ready for pickup:", ...list.map(x => "• " + x.label + ": ~" + x.kg.toFixed(1) + " kg (" + Object.entries(x.items).map(([n, c]) => c + " × " + n.toLowerCase()).join(", ") + ")"),
    "Estimated value at my rates: ~₹" + Math.round(total), "(sorted, clean and dry)"].join("\n");
}

/** Impact totals: kg by bin, landfill-bound kg, top landfill items. */
export function impact(entries: Entry[]) {
  const byBin: Record<Bin, number> = { wet: 0, dry: 0, reject: 0, sanitary: 0, hazardous: 0, ewaste: 0 };
  const rejectItems: Record<string, number> = {};
  let items = 0;
  for (const e of entries) {
    const it = itemById(e.item); const w = (it.grams * e.count) / 1000; byBin[it.bin] += w; items += e.count;
    if (it.bin === "reject") rejectItems[it.id] = (rejectItems[it.id] ?? 0) + e.count;
  }
  const total = Object.values(byBin).reduce((a, b) => a + b, 0);
  const diverted = byBin.wet + byBin.dry + byBin.ewaste;
  const safe = entries.filter(e => ["hazardous", "sanitary", "ewaste"].includes(itemById(e.item).bin)).reduce((a, e) => a + e.count, 0);
  const topReject = Object.entries(rejectItems).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ item: itemById(id), n }));
  return { byBin, total, diverted, divertedPct: total ? diverted / total : 0, items, safe, topReject };
}

export const ALL_IDS = ITEMS.map(i => i.id);
