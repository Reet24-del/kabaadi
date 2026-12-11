# ♻️ Kabaadi: sort it right, sell it smart

**Live demo: https://reet24-del.github.io/kabaadi/** · Works on a phone, no sign-up, no API key. Photos never leave your device.

India's Solid Waste Management Rules (2016) require every household to segregate waste into **wet**, **dry** and **domestic hazardous** at source. Most homes still hand over one mixed bag. Mixed waste can't be composted or recycled, so it goes to landfill, and hazardous items like batteries and CFLs end up in it too. Two things stop people:

1. **Not knowing.** Is a milk pouch recyclable? A chips packet? A juice carton? Where does a dead battery go?
2. **No reason to bother.** But clean, sorted dry waste is worth money: the neighbourhood **kabadiwala** buys newspaper, PET bottles, cans and cardboard by the kilo.

Kabaadi answers both in two seconds. Point your phone at an item and it tells you:

* the **right bin** (wet, dry recyclable, dry reject, sanitary, hazardous, e-waste) under India's rules;
* how to **prepare** it (cut milk pouches at one corner and rinse; tape battery terminals; wrap sanitary waste and mark it red);
* what a kabadiwala **pays** for it (editable ₹/kg rates), and adds it to your **sell bag**;
* one way to **make less** of it.

![Kabaadi sorting a sample photo](docs/demo.gif)

| Sort | Unsure? It asks | Sell bag | Hindi, offline | Printable bin guide |
|---|---|---|---|---|
| ![](screenshots/02-plastic-box.png) | ![](screenshots/03a-banana-unsure.png) | ![](screenshots/09-sell-bag.png) | ![](screenshots/15-mobile-hindi-offline.png) | ![](screenshots/16-mobile-bin-guide.png) |

## Features
* **On-device AI**: CLIP (ViT-B/32) image encoder, 4-bit, 53 MB, via Transformers.js. It picks among 24 common Indian household items.
* **Asks when unsure**: if the top guess isn't clearly ahead, it shows its top three guesses and asks.
* **Learns from you**: your correction is stored as an embedding (not a photo) and votes on future photos (Tip-Adapter-style nearest neighbours). On TrashNet, one correction per item type lifts material accuracy from 59% to 70%.
* **Sell bag**: sellable items grouped the way a kabadiwala weighs them, with estimated kg and ₹, and a copy-or-share pickup list. "Mark sold" records what you actually got, and the Rates screen tells you whether your rates are too high or too low.
* **Impact**: items sorted, kg kept out of landfill, ₹ earned, hazardous items handled safely, and your biggest landfill items with a specific tip to cut each.
* **Pick by name** for when you'd rather not take a photo (search works in English or Hindi).
* **Hindi** (हिं button): item and bin names in Hindi, for the person who actually takes out the bins.
* **Bin guide** for housing societies: all 24 items grouped by bin, bilingual, one tap to print as an A4 poster for the bin area ([sample PDF](screenshots/bin-guide-print.pdf)).
* **Works offline and installs like an app**: a service worker keeps the app on the phone after the first visit, and Transformers.js caches the model. `node scripts/offline-check.mjs` proves it: it sorts a photo, cuts the network, reloads and sorts another (Cardboard, 94%, offline).
* **Accessible**: keyboard focus rings, labelled controls, live-region results, progress-bar semantics, and a phone-first layout.

## Rolling it out in a housing society
1. The RWA prints the bin guide and sticks it above the bins; the poster carries the app link.
2. Residents scan the odd items (milk pouches, chips packets, CFLs) as they come up; no account, and nothing to run (static hosting).
3. Households log what they sell; the Sell bag turns that into a pickup list for the kabadiwala.
4. Measure dry-bin contamination by weekly bag audits, and kg sold, against a 2-week baseline (pilot design in the Devpost write-up).

## Accuracy (details in [docs/EVAL.md](docs/EVAL.md))
240 TrashNet test photos, choosing among all 24 items:

| | Right bin | Right material |
|---|---|---|
| Zero-shot | 77.5% | 58.8% |
| After 1 correction per item type | 82.5% | 69.6% |

When it answers without asking, the bin is right 84 to 86% of the time.

## Run it
```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (11)
npm run embed-text   # recompute item text embeddings after editing src/lib/items.ts
npm run eval         # uses eval-data/embeds.json (re-create with npm run embed-images after unzipping TrashNet into eval-data/)
npm run build
```

Stack: React 19, TypeScript, Vite, Transformers.js (ONNX Runtime Web, WebAssembly), GitHub Pages.

## Files
* `src/lib/items.ts`: 24 items with bin, prompts, prep, rate, typical weight and a reduce tip; the 6 bins; default ₹/kg rates
* `src/lib/classify.ts`: zero-shot scoring plus personal nearest-neighbour votes, and the confidence rule
* `src/lib/vision.ts`: loads the image encoder in the browser
* `src/lib/ledger.ts`: sell bag, value estimates, impact totals
* `scripts/`: text embeddings, evaluation, screenshots

## Credits
Sample photos: TrashNet (MIT) and Wikimedia Commons (CC BY-SA); see [public/samples/ATTRIBUTION.md](public/samples/ATTRIBUTION.md). CLIP by OpenAI (MIT), ONNX export by Xenova. Built with help from an AI coding assistant; item rules, prep steps and rates were reviewed by hand.

MIT licence. © 2026 Reet Singh.
