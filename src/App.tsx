import { useMemo, useRef, useState } from "react";
import { BINS, BINS_HI, HINDI, ITEMS, RATES, guide, itemById, type Item } from "./lib/items";
import { classify, isConfident, type Example, type Ranked } from "./lib/classify";
import { loadVision } from "./lib/vision";
import { impact, sellList, sellText, valueOf, type Entry, type Sale } from "./lib/ledger";

type Tab = "scan" | "bag" | "impact" | "guide" | "rates" | "about";
const SAMPLES = [
  ["bottle", "Plastic box"], ["banana", "Banana peel"], ["wrapper", "Snack wrapper"], ["can", "Drink can"], ["batteries", "Batteries"],
  ["cardboard", "Cardboard"], ["glass", "Glass bottle"], ["paper", "Paper"], ["cfl", "CFL bulb"],
] as const;
const ls = {
  get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or private mode */ } },
};
const rupee = (x: number) => "₹" + (x < 10 ? x.toFixed(1) : Math.round(x).toString());

export default function App() {
  const [tab, setTab] = useState<Tab>("scan");
  const [entries, setEntries] = useState<Entry[]>(() => ls.get("kb.entries", []));
  const [examples, setExamples] = useState<Example[]>(() => ls.get("kb.examples", []));
  const [rates, setRates] = useState<Record<string, number>>(() => ls.get("kb.rates", {}));
  const [sales, setSales] = useState<Sale[]>(() => ls.get("kb.sales", []));
  const [hi, setHiState] = useState<boolean>(() => ls.get("kb.hi", false));
  const setHi = (v: boolean) => { setHiState(v); ls.set("kb.hi", v); };
  const save = { entries(v: Entry[]) { setEntries(v); ls.set("kb.entries", v); }, examples(v: Example[]) { setExamples(v); ls.set("kb.examples", v); }, rates(v: Record<string, number>) { setRates(v); ls.set("kb.rates", v); }, sales(v: Sale[]) { setSales(v); ls.set("kb.sales", v); } };
  const bagValue = valueOf(entries.filter(e => !e.sold), rates);
  return (
    <div className="app">
      <header className="top">
        <button className="brand" onClick={() => setTab("scan")} aria-label="Kabaadi home"><span className="logo" aria-hidden="true">♻️</span> Kabaadi <small>sort it right, sell it smart</small></button>
        <nav aria-label="Main">
          {(["scan", "bag", "impact", "guide", "rates", "about"] as Tab[]).map(t => (
            <button key={t} className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {{ scan: "📷 Sort", bag: "👜 Sell bag " + (bagValue.rupees > 0 ? "· " + rupee(bagValue.rupees) : ""), impact: "📊 Impact", guide: "🗂️ Bin guide", rates: "₹ Rates", about: "How it works" }[t]}
            </button>))}
          <button className="lang" onClick={() => setHi(!hi)} aria-pressed={hi} title="Show item and bin names in Hindi">{hi ? "EN" : "हिं"}</button>
        </nav>
      </header>
      <main>
        {tab === "scan" && <Scan examples={examples} rates={rates} hi={hi}
          onLog={(item, count, ex) => { save.entries([...entries, { id: crypto.randomUUID(), item, count, when: new Date().toISOString() }]); if (ex) save.examples([...examples.slice(-199), ex]); }} />}
        {tab === "bag" && <Bag entries={entries} rates={rates} sales={sales} onSold={(rupees) => {
          const now = new Date().toISOString(); const unsold = entries.filter(e => !e.sold && itemById(e.item).rate); const v = valueOf(unsold, rates);
          save.sales([...sales, { when: now, rupees, estimate: v.rupees, kg: v.kg }]);
          save.entries(entries.map(e => !e.sold && itemById(e.item).rate ? { ...e, sold: now } : e));
        }} onRemove={id => save.entries(entries.filter(e => e.id !== id))} />}
        {tab === "impact" && <Impact entries={entries} sales={sales} examples={examples} />}
        {tab === "guide" && <Guide hi={hi} />}
        {tab === "rates" && <Rates rates={rates} onChange={save.rates} sales={sales} />}
        {tab === "about" && <About />}
      </main>
      <footer>Runs on your phone: photos never leave your device. Free, open source (MIT). <a href="https://github.com/Reet24-del/kabaadi">GitHub</a> · sample photo credits in <a href="https://github.com/Reet24-del/kabaadi/blob/main/public/samples/ATTRIBUTION.md">ATTRIBUTION.md</a></footer>
    </div>
  );
}

function Scan({ examples, rates, hi, onLog }: { examples: Example[]; rates: Record<string, number>; hi: boolean; onLog: (item: string, count: number, ex?: Example) => void }) {
  const [img, setImg] = useState<string | null>(null);
  const [vec, setVec] = useState<number[] | null>(null);
  const [ranked, setRanked] = useState<Ranked[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [pct, setPct] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [logged, setLogged] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [choose, setChoose] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  async function run(src: Blob | string, preview: string) {
    setImg(preview); setRanked(null); setChosen(null); setCount(1); setErr(""); setLogged(null); setPicking(false); setChoose(false); setBusy(true);
    try {
      const embed = await loadVision(p => setPct(p)); setPct(100);
      const v = await embed(src); setVec(v);
      const r = classify(v, examples); setRanked(r);
      if (isConfident(r)) setChosen(r[0].id);
    } catch (e) { setErr("Couldn't load the on-device model: " + (e as Error).message); }
    setBusy(false);
  }
  const confident = ranked ? isConfident(ranked) : false;
  const item = chosen ? itemById(chosen) : null;
  const personal = examples.length;

  function log() {
    if (!item) return;
    if (!vec || !ranked) { onLog(item.id, count); setLogged(item.name); return; }
    // Store the photo's embedding (never the photo) when the user corrected or confirmed an unsure guess: next time a
    // similar item is recognised faster. Confident, unchanged guesses add nothing new.
    const learn = !confident || chosen !== ranked[0].id;
    onLog(item.id, count, learn ? { item: item.id, vec } : undefined);
    setLogged(item.name);
  }

  return (
    <section>
      {!img && <div className="hero">
        <h1>Which bin? Can I sell it?</h1>
        <p>Point your camera at any piece of household waste. Kabaadi tells you the right bin under India's segregation rules, how to prepare it, and what a kabadiwala pays for it, then adds it to your sell bag. The AI runs on your phone, so photos never leave it.</p>
      </div>}
      <div className="scanrow">
        <button className="primary big" onClick={() => file.current?.click()}>📷 Take or choose a photo</button>
        <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={e => { const f = e.target.files?.[0]; if (f) run(f, URL.createObjectURL(f)); e.target.value = ""; }} />
        <button className="ghost" onClick={() => { setChoose(false); setPicking(p => !p); }}>🔎 Pick by name</button>
      </div>
      {pct !== null && pct < 100 && <div className="loadbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Model download"><div style={{ width: pct + "%" }} /><span>Downloading the sorting model to your phone (one time, 53 MB): {pct}%</span></div>}
      <div className="samples"><span className="muted small">No waste handy? Try a sample:</span>
        {SAMPLES.map(([f, label]) => <button key={f} className="sample" title={label} onClick={() => run("samples/" + f + ".jpg", "samples/" + f + ".jpg")}><img src={"samples/" + f + ".jpg"} alt={label} /></button>)}
      </div>
      {picking && <ItemPicker hi={hi} onPick={id => { setPicking(false); setLogged(null); setChosen(id); if (!choose) setCount(1); if (!choose) { setImg(null); setRanked(null); setVec(null); } }} />}
      {err && <p className="err">{err}</p>}
      {(img || chosen) && <div className="result" id="result">
        {img && <img className="photo" src={img} alt="Your item" />}
        <div className="verdict" aria-live="polite">
          {busy && <p className="muted">Looking at it on your device…</p>}
          {ranked && (!confident || choose) && !chosen && <div className="unsure">
            <h3>{choose ? "Which one is it, then?" : "Not sure. Which one is it?"}</h3>
            <p className="muted small">The model's top guesses. Your pick teaches Kabaadi for next time (stored on this phone only).</p>
            <div className="choices">{ranked.slice(0, 3).map(r => { const it = itemById(r.id); return <button key={r.id} className="choice" onClick={() => setChosen(r.id)}><span>{it.emoji}</span> {hi ? HINDI[it.id] : it.name} <small>{Math.round(r.p * 100)}%</small></button>; })}
              <button className="choice other" onClick={() => { setChoose(true); setPicking(true); }}>Something else…</button></div>
          </div>}
          {item && <ItemCard item={item} hi={hi} rates={rates} count={count} setCount={setCount} p={ranked?.find(r => r.id === item.id)?.p} auto={confident && chosen === ranked?.[0].id}
            onWrong={ranked ? () => { setChosen(null); setChoose(true); } : undefined} />}
          {item && !logged && <button className="primary" onClick={log}>✓ Add {count > 1 ? count + " " : ""}to my log</button>}
          {logged && <p className="ok">Logged: {count} × {logged}. {item?.rate ? "Added to your sell bag." : ""}</p>}
        </div>
      </div>}
      {personal > 0 && <p className="muted small">Personalised with {personal} of your corrections (stored on this device).</p>}
    </section>
  );
}

function ItemCard({ item, hi, rates, count, setCount, p, auto, onWrong }: { item: Item; hi?: boolean; rates: Record<string, number>; count: number; setCount: (n: number) => void; p?: number; auto?: boolean; onWrong?: () => void }) {
  const bin = BINS[item.bin];
  const perKg = item.rate ? (rates[item.rate] ?? RATES[item.rate].perKg) : 0;
  return (
    <div className="card">
      <div className="bin" style={{ background: bin.color }}>{hi ? BINS_HI[item.bin] : bin.label}{hi && <small lang="en"> · {bin.label}</small>}</div>
      <h2><span aria-hidden="true">{item.emoji}</span> {hi ? <span lang="hi">{HINDI[item.id]}</span> : item.name} {hi && <small className="muted" lang="en">{item.name} </small>}{p !== undefined && <small className="muted">{auto ? "recognised" : "you chose"} · {Math.round(p * 100)}%</small>}</h2>
      {onWrong && <button className="link" onClick={onWrong}>Not this?</button>}
      <p><b>Prepare:</b> {item.prep}</p>
      <p className="muted small">{bin.note}</p>
      {item.rate ? <p className="money">💰 Kabadiwala pays ~₹{perKg}/kg for {RATES[item.rate].label.toLowerCase()}: {count} × ~{item.grams} g ≈ <b>{rupee(perKg * item.grams * count / 1000)}</b></p>
        : <p className="money no">No resale value.</p>}
      <p><b>Make less:</b> {item.reduce}</p>
      <div className="qty" role="group" aria-label="How many">How many? <button aria-label="One fewer" onClick={() => setCount(Math.max(1, count - 1))}>−</button><b aria-live="polite">{count}</b><button aria-label="One more" onClick={() => setCount(count + 1)}>+</button></div>
    </div>
  );
}

function ItemPicker({ onPick, hi }: { onPick: (id: string) => void; hi?: boolean }) {
  const [q, setQ] = useState("");
  const list = ITEMS.filter(i => (i.name + " " + HINDI[i.id] + " " + i.prompts.join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="picker">
      <input autoFocus aria-label="Search items" placeholder="Search: bottle, pouch, battery, अख़बार…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="choices">{list.map(i => <button key={i.id} className="choice" onClick={() => onPick(i.id)}><span aria-hidden="true">{i.emoji}</span> {hi ? HINDI[i.id] : i.name} <small style={{ color: BINS[i.bin].color }}>{BINS[i.bin].short}</small></button>)}</div>
    </div>
  );
}

function Bag({ entries, rates, sales, onSold, onRemove }: { entries: Entry[]; rates: Record<string, number>; sales: Sale[]; onSold: (rupees: number) => void; onRemove: (id: string) => void }) {
  const list = sellList(entries, rates);
  const total = list.reduce((a, x) => a + x.rupees, 0);
  const [got, setGot] = useState("");
  const [copied, setCopied] = useState(false);
  const text = sellText(list);
  const recent = entries.filter(e => !e.sold).slice(-8).reverse();
  return (
    <section>
      <h1>Sell bag</h1>
      <p className="lead">Everything sellable you've sorted, grouped the way a kabadiwala weighs it. Estimates use typical item weights and your ₹/kg rates.</p>
      {list.length === 0 ? <p className="muted">Nothing yet. Sort a bottle, newspaper or can and it lands here.</p> : <>
        <table className="bag"><thead><tr><th>Material</th><th>Items</th><th>~kg</th><th>~₹</th></tr></thead>
          <tbody>{list.map(x => <tr key={x.rate}><td>{x.label}</td><td>{Object.entries(x.items).map(([n, c]) => c + " × " + n).join(", ")}</td><td>{x.kg.toFixed(2)}</td><td>{rupee(x.rupees)}</td></tr>)}</tbody>
          <tfoot><tr><td colSpan={2}>Total</td><td>{list.reduce((a, x) => a + x.kg, 0).toFixed(2)}</td><td><b>{rupee(total)}</b></td></tr></tfoot></table>
        <pre className="selltext">{text}</pre>
        <div className="row">
          <button className="ghost" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }}>{copied ? "Copied" : "Copy list"}</button>
          {"share" in navigator && <button className="ghost" onClick={() => navigator.share({ text }).catch(() => {})}>Share…</button>}
          <span className="spacer" />
          <label>Sold it? Got ₹ <input className="num" inputMode="numeric" value={got} onChange={e => setGot(e.target.value.replace(/[^0-9.]/g, ""))} placeholder={String(Math.round(total))} /></label>
          <button className="primary" onClick={() => { onSold(+(got || Math.round(total))); setGot(""); }}>Mark sold</button>
        </div>
      </>}
      {recent.length > 0 && <><h3>Recently logged</h3><ul className="recent">{recent.map(e => { const it = itemById(e.item); return <li key={e.id}><span>{it.emoji} {e.count} × {it.name}</span><span className="tag" style={{ background: BINS[it.bin].color }}>{BINS[it.bin].short}</span><button className="link" onClick={() => onRemove(e.id)}>undo</button></li>; })}</ul></>}
      {sales.length > 0 && <p className="muted small">Sold {sales.length} time(s) for {rupee(sales.reduce((a, s) => a + s.rupees, 0))} in total.</p>}
    </section>
  );
}

function Impact({ entries, sales, examples }: { entries: Entry[]; sales: Sale[]; examples: Example[] }) {
  const m = useMemo(() => impact(entries), [entries]);
  const earned = sales.reduce((a, s) => a + s.rupees, 0);
  const order = ["wet", "dry", "ewaste", "hazardous", "sanitary", "reject"] as const;
  return (
    <section>
      <h1>Your impact</h1>
      {m.items === 0 ? <p className="muted">Sort a few items to see your numbers.</p> : <>
        <div className="stats">
          <div><b>{m.items}</b><span>items sorted</span></div>
          <div><b>{m.diverted.toFixed(1)} kg</b><span>kept out of landfill ({Math.round(m.divertedPct * 100)}%)</span></div>
          <div><b>{rupee(earned)}</b><span>earned from kabaad</span></div>
          <div><b>{m.safe}</b><span>hazardous, sanitary or e-waste items handled safely</span></div>
        </div>
        <div className="binbar">{order.map(b => m.byBin[b] > 0 && <div key={b} style={{ flex: m.byBin[b], background: BINS[b].color }} title={BINS[b].label + ": " + m.byBin[b].toFixed(2) + " kg"}>{m.byBin[b] / m.total > 0.08 ? BINS[b].short : ""}</div>)}
        </div>
        <div className="legend">{order.map(b => m.byBin[b] > 0 && <span key={b}><i style={{ background: BINS[b].color }} />{BINS[b].short} {m.byBin[b].toFixed(2)} kg</span>)}</div>
        {m.topReject.length > 0 && <div className="callout"><h3>Your biggest landfill items, and how to cut them</h3><ul>{m.topReject.map(r => <li key={r.item.id}><b>{r.n} × {r.item.name}</b>: {r.item.reduce}</li>)}</ul></div>}
        <p className="muted small">Weights are estimates from typical item weights. "Kept out of landfill" counts wet waste (composted) and dry recyclables and e-waste (sold or collected); rejects and sanitary waste are counted as landfill-bound.</p>
      </>}
      {examples.length > 0 && <p className="muted small">Kabaadi has learned from {examples.length} of your corrections.</p>}
    </section>
  );
}

function Rates({ rates, onChange, sales }: { rates: Record<string, number>; onChange: (r: Record<string, number>) => void; sales: Sale[] }) {
  const last = sales[sales.length - 1];
  return (
    <section>
      <h1>Scrap rates</h1>
      <p className="lead">Kabadiwala rates vary by city and month. Set what yours pays and every estimate updates. Defaults are indicative 2026 rates.</p>
      {last && last.estimate > 0 && <p className="callout">Last sale: you got {rupee(last.rupees)} for an estimate of {rupee(last.estimate)} ({Math.round(100 * last.rupees / last.estimate)}%). {last.rupees < last.estimate * 0.8 ? "Your rates may be high for your area." : last.rupees > last.estimate * 1.2 ? "You're getting more than the defaults: raise your rates." : "Your rates look right."}</p>}
      <table className="bag"><tbody>{Object.entries(RATES).map(([k, r]) => <tr key={k}><td>{r.label}</td><td>₹ <input className="num" inputMode="decimal" value={rates[k] ?? r.perKg} onChange={e => onChange({ ...rates, [k]: +e.target.value.replace(/[^0-9.]/g, "") || 0 })} /> / kg</td></tr>)}</tbody></table>
      <button className="ghost" onClick={() => onChange({})}>Reset to defaults</button>
    </section>
  );
}

function Guide({ hi }: { hi: boolean }) {
  return (
    <section className="guide">
      <h1>Bin guide for your building</h1>
      <p className="lead noprint">All 24 items Kabaadi knows, grouped the way India's Solid Waste Management Rules (2016) ask households to segregate them. Print it and stick it above your bins, or share it in your society's WhatsApp group. Use the हिं button for Hindi names.</p>
      <div className="row noprint"><button className="primary" onClick={() => window.print()}>🖨️ Print or save as PDF</button></div>
      <div className="guidegrid">{guide().map(g => <div key={g.bin} className="gbin" style={{ borderColor: BINS[g.bin].color }}>
        <h2 style={{ background: BINS[g.bin].color }}>{BINS[g.bin].label}<small lang="hi">{BINS_HI[g.bin]}</small></h2>
        <p className="small">{BINS[g.bin].note}</p>
        <ul>{g.items.map(i => <li key={i.id}><b><span aria-hidden="true">{i.emoji}</span> {hi ? HINDI[i.id] : i.name}</b>{hi ? <small lang="en"> ({i.name})</small> : <small lang="hi"> ({HINDI[i.id]})</small>}{i.rate ? <span className="sells"> ₹ sells</span> : null}<br /><span className="small">{i.prep}</span></li>)}</ul>
      </div>)}</div>
      <p className="small muted">Scan any item at reet24-del.github.io/kabaadi · free, offline, no sign-up. "₹ sells" = a kabadiwala usually buys it.</p>
    </section>
  );
}

function About() {
  return (
    <section className="about">
      <h1>How Kabaadi works</h1>
      <h3>The problem</h3>
      <p>India's Solid Waste Management Rules (2016) require every household to segregate waste at source into wet, dry and domestic hazardous. In practice most households still hand over one mixed bag. Mixed waste can't be composted or recycled, so it goes to landfill. Two things stop people: not knowing which bin an item goes in (is a milk pouch recyclable? a chips packet?), and no reason to bother. Kabaadi answers the first in two seconds and the second in rupees: clean, sorted dry waste is worth money to the kabadiwala.</p>
      <h3>The AI</h3>
      <ol>
        <li>CLIP (ViT-B/32), an image-text model, runs <b>on your phone</b> through Transformers.js. Only the image encoder is downloaded (4-bit, 53 MB).</li>
        <li>Each of 24 household items is described by 2 to 4 text prompts. Their CLIP embeddings are computed once at build time and shipped with the app.</li>
        <li>Your photo is embedded and compared with every item. If the best match is clear, Kabaadi answers; if not, it shows its top 3 and asks you.</li>
        <li><b>It learns from you</b>: when you correct or confirm an unsure guess, it stores that photo's embedding (not the photo) and uses it as a nearest-neighbour vote next time (Tip-Adapter, Zhang et al. 2022). No training and no upload.</li>
      </ol>
      <h3>How well it works</h3>
      <p>On 240 TrashNet photos, choosing among all 24 items: right bin <b>77.5%</b> zero-shot and <b>82.5%</b> after one correction per item type; right material 59% → 70%. Details and limits: <a href="https://github.com/Reet24-del/kabaadi/blob/main/docs/EVAL.md">docs/EVAL.md</a>.</p>
      <h3>Privacy</h3>
      <p>No account, no server, no API key. Photos are processed in the browser and never uploaded. Your log, corrections and rates stay in this browser's storage.</p>
      <h3>Works offline</h3>
      <p>After the first photo, the app and the model are stored on your phone, so Kabaadi keeps working without internet. Use your browser's "Add to Home screen" to install it like an app.</p>
    </section>
  );
}
