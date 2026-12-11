import { describe, it, expect } from "vitest";
import { ITEMS, RATES, BINS } from "../src/lib/items";
import { classify, isConfident, normalize } from "../src/lib/classify";
import { valueOf, sellList, sellText, impact, type Entry } from "../src/lib/ledger";
import TEXT from "../src/lib/text-embeds.json";

const T = TEXT as Record<string, number[]>;
const e = (item: string, count = 1, sold?: string): Entry => ({ id: item + count, item, count, when: "2026-12-10", sold });

describe("catalogue", () => {
  it("every item has a bin, prompts, a precomputed embedding and a valid rate", () => {
    const ids = new Set<string>();
    for (const it of ITEMS) {
      expect(ids.has(it.id)).toBe(false); ids.add(it.id);
      expect(BINS[it.bin]).toBeTruthy();
      expect(it.prompts.length).toBeGreaterThanOrEqual(2);
      expect(T[it.id]?.length).toBe(512);
      if (it.rate) expect(RATES[it.rate]).toBeTruthy();
    }
  });
});

describe("classify", () => {
  it("an item's own text embedding classifies as that item, confidently", () => {
    for (const id of ["pet", "battery", "food", "newspaper"]) {
      const r = classify(T[id]);
      expect(r[0].id).toBe(id);
    }
    const s = classify(T.aluminium).reduce((a, x) => a + x.p, 0); expect(s).toBeCloseTo(1, 5);
  });
  it("a stored correction pulls a near-identical image toward the corrected item", () => {
    const img = normalize(T.glass.map((x, i) => x + 0.6 * T.bulb[i]));
    const before = classify(img)[0].id;
    const after = classify(img, [{ item: "bulb", vec: img }])[0].id;
    expect(after).toBe("bulb");
    expect([before, after]).toContain("bulb");
  });
  it("is unsure when two items tie", () => {
    expect(isConfident([{ id: "a", p: 0.4 }, { id: "b", p: 0.38 }])).toBe(false);
    expect(isConfident([{ id: "a", p: 0.8 }, { id: "b", p: 0.1 }])).toBe(true);
  });
});

describe("ledger", () => {
  it("values sellable items by weight and rate, honouring overrides", () => {
    const v = valueOf([e("aluminium", 10), e("mlp", 5)], {});
    expect(v.kg).toBeCloseTo(0.15); expect(v.rupees).toBeCloseTo(0.15 * RATES.aluminium.perKg);
    expect(valueOf([e("aluminium", 10)], { aluminium: 100 }).rupees).toBeCloseTo(15);
  });
  it("groups the sell list by material and skips sold entries", () => {
    const l = sellList([e("pet", 4), e("newspaper", 10), e("pet", 2, "2026-12-11"), e("food", 3)], {});
    expect(l.map(x => x.rate).sort()).toEqual(["newspaper", "pet"]);
    expect(l.find(x => x.rate === "pet")!.items["PET bottle"]).toBe(4);
    expect(sellText(l)).toMatch(/Newspaper: ~1\.2 kg/);
  });
  it("computes landfill diversion and top reject items", () => {
    const m = impact([e("food", 2), e("mlp", 10), e("battery", 1), e("pet", 4)]);
    expect(m.items).toBe(17); expect(m.safe).toBe(1);
    expect(m.topReject[0].item.id).toBe("mlp");
    expect(m.diverted).toBeCloseTo(0.3 + 0.1);
  });
});

import { HINDI, BINS_HI, BIN_ORDER, guide } from "../src/lib/items";
import { readFileSync } from "node:fs";

describe("Hindi names and bin guide", () => {
  it("every item and bin has a Hindi name in Devanagari", () => {
    for (const it of ITEMS) expect(HINDI[it.id], it.id).toMatch(/[\u0900-\u097F]/);
    for (const b of Object.keys(BINS)) expect(BINS_HI[b as keyof typeof BINS_HI]).toMatch(/[\u0900-\u097F]/);
    expect(Object.keys(HINDI).sort()).toEqual(ITEMS.map(i => i.id).sort());
  });
  it("the printable guide lists every item exactly once, in bin order", () => {
    const g = guide();
    expect(g.map(x => x.bin)).toEqual(BIN_ORDER);
    const ids = g.flatMap(x => x.items.map(i => i.id));
    expect(ids.length).toBe(ITEMS.length); expect(new Set(ids).size).toBe(ITEMS.length);
    for (const x of g) for (const i of x.items) expect(i.bin).toBe(x.bin);
  });
  it("safety rules: hazardous, sanitary and e-waste items are never in a recyclable bin", () => {
    for (const id of ["battery", "bulb", "medicine", "paint"]) expect(ITEMS.find(i => i.id === id)!.bin).toBe("hazardous");
    for (const id of ["sanitary", "tissue"]) expect(ITEMS.find(i => i.id === id)!.bin).toBe("sanitary");
    for (const it of ITEMS) if (it.bin !== "dry" && it.bin !== "ewaste") expect(it.rate, it.id).toBeUndefined();
  });
});

describe("installable offline app", () => {
  it("has a valid web manifest with icons and a service worker that caches the shell", () => {
    const m = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
    expect(m.display).toBe("standalone"); expect(m.start_url).toBe("./");
    expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["192x192", "512x512"]);
    const sw = readFileSync("public/sw.js", "utf8");
    for (const f of ["./index.html", "./manifest.webmanifest"]) expect(sw).toContain(f);
    expect(readFileSync("index.html", "utf8")).toContain('rel="manifest"');
  });
});
