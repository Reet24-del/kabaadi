# How accurate is Kabaadi?

## Setup
* **Model**: CLIP ViT-B/32 (Xenova/clip-vit-base-patch32), image encoder only, 4-bit weights with fp16 activations (q4f16, 53 MB), exactly as the browser runs it. Text prompts are embedded once at build time (`scripts/embed-text.ts`).
* **Task**: pick one of all **24** household items (not just the 6 TrashNet classes, which would be easier). The chosen item decides the bin.
* **Data**: 270 photos from TrashNet (Thung & Yang 2017, MIT licence), every third photo of each class, up to 45 per class. Per class, the first 5 photos are reserved to simulate user corrections and the other 40 (240 total) are the test set. `scripts/embed-images.ts` then `npm run eval`.
* **Scoring**: *material* = the chosen item belongs to the photo's TrashNet class; *bin* = the chosen item's bin is right (cardboard, glass, metal, paper and plastic photos belong in dry recyclables; TrashNet's "trash" class, mostly wrappers and soiled packaging, belongs in dry reject or sanitary).

## Results (240 test photos)

| | Right bin | Right material | Answered without asking | Right bin when it didn't ask |
|---|---|---|---|---|
| Zero-shot | 77.5% | 58.8% | 57.9% | 84.2% |
| After 1 correction per item type | 82.5% | 69.6% | 80.4% | 86.0% |
| After 3 corrections per item type | 82.9% | 71.7% | 90.4% | 84.8% |

Per-class material accuracy, zero-shot → 1 correction: cardboard 65 → 70%, glass 55 → 60%, metal 68 → 75%, paper 53 → 73%, plastic 70 → 73%, trash 43 → 68%.

What this means in the app: when Kabaadi is unsure (about 4 photos in 10 at first) it shows its top three and asks; that one tap both fixes the answer and teaches it. Personalisation (Tip-Adapter-style nearest-neighbour votes from stored embeddings, α = 8, β = 3) is worth about 5 points on bins and 11 on materials after a single correction per item type, with no training and no upload.

## Model choices
| Vision weights | Size | Material accuracy (60-photo check) |
|---|---|---|
| fp16 | 176 MB | 81.7% (6-way prompts) |
| **q4f16 (shipped)** | **53 MB** | **76.7%** |
| q4 | 64 MB | 76.7% |
| uint8 / q8 | 89 MB | 51.7% / 16.6% (8-bit quantisation breaks this CLIP export) |

ViT-B/16 was no better than B/32 on the same check and is slower.

## Limits, honestly
* TrashNet photos are single objects on a white board, not a cluttered Indian kitchen. Real accuracy will be lower on messy photos and higher after a few corrections.
* TrashNet has no food, sanitary, hazardous or e-waste photos, so those bins aren't measured here. The sample photos (banana peel, batteries, CFL) work, but three photos are a demo, not an evaluation.
* "Right bin" is easy for clean recyclables, since most items in TrashNet go in dry waste. The material score is the harder, more honest number.
* Kabadiwala rates and item weights are indicative defaults; the app makes both editable and compares estimates with what you actually got.

## Next evaluation
Photograph 300 real items from 10 households in Bokaro (30 per household, all 6 bins), label them, and report bin accuracy per bin, with and without each household's own corrections.
