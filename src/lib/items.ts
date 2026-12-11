// Household waste items an Indian home throws out, with the bin each goes in under the Solid Waste Management Rules, 2016
// (segregate at source into biodegradable/wet, non-biodegradable/dry, and domestic hazardous; sanitary waste wrapped
// separately; e-waste to an authorised collector), how to prepare it, and whether a kabadiwala buys it.
export type Bin = "wet" | "dry" | "reject" | "sanitary" | "hazardous" | "ewaste";
export interface Item {
  id: string; name: string; emoji: string; bin: Bin;
  /** CLIP prompts, averaged into one text embedding at build time (scripts/embed-text.ts). */
  prompts: string[];
  prep: string;
  /** Scrap-rate key in RATES; absent if a kabadiwala won't buy it. */
  rate?: string;
  /** Typical weight of one item, grams, used to estimate the sell bag. */
  grams: number;
  /** One way to make less of it. */
  reduce: string;
  /** TrashNet class this item belongs to, for the evaluation only. */
  trashnet?: "cardboard" | "glass" | "metal" | "paper" | "plastic" | "trash";
}

export const BINS: Record<Bin, { label: string; color: string; short: string; note: string }> = {
  wet: { label: "Wet waste (green bin)", short: "Wet", color: "#16a34a", note: "Biodegradable. Compost at home or give to the municipal wet-waste collection." },
  dry: { label: "Dry recyclable (blue bin)", short: "Dry", color: "#2563eb", note: "Keep clean and dry. Sell to a kabadiwala or give to the dry-waste collection." },
  reject: { label: "Dry, not recyclable (blue bin, reject)", short: "Reject", color: "#64748b", note: "Goes in dry waste but isn't recycled in most cities; it ends up in landfill or cement kilns. Best avoided." },
  sanitary: { label: "Sanitary waste (wrap, mark red)", short: "Sanitary", color: "#dc2626", note: "Wrap in newspaper, mark with a red cross, and hand over separately. Never mix with wet or dry waste." },
  hazardous: { label: "Domestic hazardous (separate)", short: "Hazardous", color: "#ea580c", note: "Keep separate and give to the hazardous-waste collection or a take-back point. Never in the bin." },
  ewaste: { label: "E-waste (authorised collector)", short: "E-waste", color: "#7c3aed", note: "Give to an authorised e-waste collector or brand take-back. Many kabadiwalas also buy it." },
};

/** Indicative kabadiwala rates in ₹/kg (2026, varies a lot by city: edit them in the app). */
export const RATES: Record<string, { label: string; perKg: number }> = {
  newspaper: { label: "Newspaper", perKg: 14 },
  cardboard: { label: "Cardboard", perKg: 9 },
  paper: { label: "Office paper, notebooks, books", perKg: 12 },
  pet: { label: "PET bottles", perKg: 14 },
  hardplastic: { label: "Hard plastic", perKg: 10 },
  softplastic: { label: "Milk pouches (clean LDPE)", perKg: 6 },
  aluminium: { label: "Aluminium cans and foil trays", perKg: 90 },
  iron: { label: "Iron and steel", perKg: 28 },
  glass: { label: "Glass bottles", perKg: 2 },
  ewaste: { label: "Small e-waste (chargers, cables, phones)", perKg: 40 },
  clothes: { label: "Old clothes (or donate)", perKg: 5 },
};

export const ITEMS: Item[] = [
  { id: "food", name: "Food scraps and peels", emoji: "🍌", bin: "wet", grams: 150, prompts: ["a photo of vegetable peels and food scraps", "a photo of banana and fruit peels", "a photo of leftover cooked food", "a photo of used tea leaves and eggshells"], prep: "Drain liquids. Compost at home, or put it in the green bin without a plastic bag.", reduce: "Plan portions; store cut vegetables in airtight boxes. Peels make good compost in a matka or a bucket composter." },
  { id: "garden", name: "Flowers, leaves, coconut shells", emoji: "🌼", bin: "wet", grams: 200, prompts: ["a photo of dried flowers and garlands", "a photo of fallen leaves and garden waste", "a photo of a coconut shell"], prep: "Remove any plastic, thread or foil. Compost; coconut shells take longer, so break them up.", reduce: "Puja flowers can be composted or dried into incense; many temples collect them separately." },
  { id: "pet", name: "PET bottle", emoji: "🧴", bin: "dry", rate: "pet", grams: 25, trashnet: "plastic", prompts: ["a photo of a plastic water bottle", "a photo of an empty PET soft drink bottle", "a photo of a crushed plastic bottle"], prep: "Empty, rinse, crush, cap on. Sells well.", reduce: "Carry a steel bottle; refill at water ATMs." },
  { id: "hardplastic", name: "Hard plastic container", emoji: "🪣", bin: "dry", rate: "hardplastic", grams: 80, trashnet: "plastic", prompts: ["a photo of a plastic food container", "a photo of a plastic detergent or shampoo bottle", "a photo of a broken plastic bucket or toy"], prep: "Empty and rinse. Remove food residue: dirty plastic is often rejected.", reduce: "Buy refills in bigger packs; reuse containers for storage." },
  { id: "milkpouch", name: "Milk pouch", emoji: "🥛", bin: "dry", rate: "softplastic", grams: 5, trashnet: "plastic", prompts: ["a photo of an empty milk pouch", "a photo of a cut plastic milk packet", "a photo of soft plastic film packaging"], prep: "Cut one corner only (keep it one piece), rinse, dry, stack. Clean pouches are recyclable.", reduce: "Some dairies take pouches back; collect a month's worth and sell." },
  { id: "plasticbag", name: "Thin plastic bag", emoji: "🛍️", bin: "reject", grams: 3, trashnet: "plastic", prompts: ["a photo of a thin plastic carry bag", "a photo of a crumpled polythene bag"], prep: "Bags under 120 microns are banned in India and rarely recycled. Reuse for bin liners, then dry waste.", reduce: "Keep a cloth bag in your backpack and scooter." },
  { id: "mlp", name: "Chips or biscuit wrapper", emoji: "🍟", bin: "reject", grams: 3, trashnet: "trash", prompts: ["a photo of an empty chips packet", "a photo of a shiny biscuit or chocolate wrapper", "a photo of a multilayer snack food wrapper"], prep: "Multi-layer plastic: not recyclable in most cities. Dry waste; some brands run take-back (EPR) collections.", reduce: "Buy snacks loose or in bigger packs; the wrapper is the same size for less food." },
  { id: "thermocol", name: "Thermocol", emoji: "📦", bin: "reject", grams: 30, trashnet: "trash", prompts: ["a photo of white thermocol packaging", "a photo of a styrofoam plate or cup"], prep: "Bulky and rarely collected. Dry waste; some cities have thermocol drop points.", reduce: "Use steel or leaf plates for functions." },
  { id: "newspaper", name: "Newspaper", emoji: "📰", bin: "dry", rate: "newspaper", grams: 120, trashnet: "paper", prompts: ["a photo of a folded newspaper", "a photo of a stack of old newspapers", "a photo of crumpled newspaper"], prep: "Keep dry and stacked. Best-paying paper.", reduce: "Switch to the e-paper if you only skim it." },
  { id: "paper", name: "Paper, notebooks, books", emoji: "📓", bin: "dry", rate: "paper", grams: 150, trashnet: "paper", prompts: ["a photo of white office paper sheets", "a photo of an old notebook", "a photo of crumpled printer paper"], prep: "Remove spiral binding and plastic covers. Keep dry.", reduce: "Use both sides; pass on textbooks to juniors." },
  { id: "cardboard", name: "Cardboard box", emoji: "📦", bin: "dry", rate: "cardboard", grams: 300, trashnet: "cardboard", prompts: ["a photo of a cardboard box", "a photo of flattened corrugated cardboard", "a photo of a brown shipping carton"], prep: "Flatten, remove tape and plastic. Keep dry.", reduce: "Reuse delivery boxes for storage or return them." },
  { id: "tetrapak", name: "Juice or milk carton (Tetra Pak)", emoji: "🧃", bin: "dry", grams: 30, trashnet: "paper", prompts: ["a photo of an empty juice carton", "a photo of a tetra pak milk carton"], prep: "Rinse, flatten. Recyclable at special facilities; many kabadiwalas won't buy it.", reduce: "Choose bottles you can return or bigger packs." },
  { id: "glass", name: "Glass bottle or jar", emoji: "🍾", bin: "dry", rate: "glass", grams: 350, trashnet: "glass", prompts: ["a photo of a glass bottle", "a photo of an empty glass jar", "a photo of a green glass beer bottle"], prep: "Rinse, remove caps. Wrap broken glass in newspaper and label it.", reduce: "Reuse jars for storage; some bottles can be returned to shops." },
  { id: "aluminium", name: "Aluminium can or foil tray", emoji: "🥫", bin: "dry", rate: "aluminium", grams: 15, trashnet: "metal", prompts: ["a photo of an aluminium soda can", "a photo of a crushed drink can", "a photo of an aluminium foil food tray"], prep: "Rinse and crush. Aluminium pays the most per kg.", reduce: "Collect cans separately: a bag of them is worth more than a month of newspaper." },
  { id: "steel", name: "Steel or iron scrap", emoji: "🔩", bin: "dry", rate: "iron", grams: 250, trashnet: "metal", prompts: ["a photo of an old steel utensil", "a photo of a metal tin can", "a photo of rusty iron scrap"], prep: "Sell by weight. Remove plastic handles if you can.", reduce: "Repair before replacing; steel utensils last decades." },
  { id: "clothes", name: "Old clothes", emoji: "👕", bin: "dry", rate: "clothes", grams: 250, prompts: ["a photo of old folded clothes", "a photo of a pile of used t-shirts and fabric"], prep: "Donate wearable clothes; rags can be sold or used as cleaning cloths.", reduce: "Buy fewer, better clothes; repair and swap." },
  { id: "sanitary", name: "Sanitary pad or diaper", emoji: "🩹", bin: "sanitary", grams: 30, prompts: ["a photo of a used diaper", "a photo of a wrapped sanitary pad"], prep: "Wrap in newspaper, mark a red cross, hand over separately so waste workers don't handle it bare.", reduce: "Menstrual cups and cloth pads cut this to almost zero." },
  { id: "tissue", name: "Used tissue, mask or wipes", emoji: "🧻", bin: "sanitary", grams: 5, trashnet: "trash", prompts: ["a photo of used tissue paper", "a photo of a used face mask", "a photo of wet wipes"], prep: "Soiled tissue isn't recyclable. Wrap with sanitary waste.", reduce: "Use a cloth napkin or handkerchief." },
  { id: "battery", name: "Battery", emoji: "🔋", bin: "hazardous", grams: 25, prompts: ["a photo of used AA batteries", "a photo of a button cell battery", "a photo of an old mobile phone battery"], prep: "Never in the bin: batteries cause fires in garbage trucks. Tape the terminals and drop at an e-waste or battery take-back point.", reduce: "Use rechargeable batteries." },
  { id: "bulb", name: "CFL or tube light", emoji: "💡", bin: "hazardous", grams: 100, prompts: ["a photo of a CFL bulb", "a photo of a fluorescent tube light", "a photo of a broken light bulb"], prep: "CFLs contain mercury. Don't break them; hand over intact to the hazardous collection.", reduce: "Switch to LED: it lasts 10 times longer." },
  { id: "medicine", name: "Expired medicines", emoji: "💊", bin: "hazardous", grams: 20, prompts: ["a photo of medicine tablet strips", "a photo of expired medicine bottles and pills"], prep: "Don't flush. Many pharmacies and hospitals run drug take-back bins.", reduce: "Buy only the course you need." },
  { id: "paint", name: "Paint or chemical container", emoji: "🎨", bin: "hazardous", grams: 300, prompts: ["a photo of an old paint can", "a photo of a pesticide or chemical bottle"], prep: "Keep the lid on, never pour down the drain. Hazardous collection.", reduce: "Buy the quantity you need; donate leftovers." },
  { id: "ewaste", name: "Charger, cable or phone", emoji: "🔌", bin: "ewaste", rate: "ewaste", grams: 120, prompts: ["a photo of an old mobile phone", "a photo of tangled chargers and cables", "a photo of old earphones and electronics"], prep: "Wipe personal data from phones. Sell or give to an authorised e-waste collector.", reduce: "Repair, and use one charger for many devices." },
  { id: "ceramic", name: "Broken ceramic or mirror", emoji: "🏺", bin: "reject", grams: 300, prompts: ["a photo of a broken ceramic cup", "a photo of broken mirror pieces"], prep: "Wrap in newspaper, label 'sharp'. Small amounts go with dry reject; large amounts are construction debris.", reduce: "Kintsugi, or reuse shards as plant drainage." },
];

export const itemById = (id: string) => ITEMS.find(i => i.id === id)!;

/** Hindi names, so the app (and the printed bin guide) works for households who read Hindi first. */
export const HINDI: Record<string, string> = {
  food: "खाने का बचा हुआ, छिलके", garden: "फूल, पत्ते, नारियल का खोल", pet: "प्लास्टिक की बोतल (PET)",
  hardplastic: "सख़्त प्लास्टिक का डिब्बा", milkpouch: "दूध की थैली", plasticbag: "पतली पॉलीथीन",
  mlp: "चिप्स या बिस्कुट का रैपर", thermocol: "थर्माकोल", newspaper: "अख़बार", paper: "कागज़, कॉपी, किताबें",
  cardboard: "गत्ते का डिब्बा", tetrapak: "जूस या दूध का डिब्बा (टेट्रा पैक)", glass: "काँच की बोतल या जार",
  aluminium: "एल्युमिनियम कैन या फ़ॉइल ट्रे", steel: "लोहा या स्टील का कबाड़", clothes: "पुराने कपड़े",
  sanitary: "सैनिटरी पैड या डायपर", tissue: "इस्तेमाल किया टिशू, मास्क, वाइप्स", battery: "बैटरी",
  bulb: "CFL या ट्यूबलाइट", medicine: "एक्सपायरी दवाइयाँ", paint: "पेंट या केमिकल का डिब्बा",
  ewaste: "चार्जर, तार या फ़ोन", ceramic: "टूटा चीनी-मिट्टी का बर्तन या शीशा",
};
export const BINS_HI: Record<Bin, string> = {
  wet: "गीला कचरा (हरा डिब्बा)", dry: "सूखा, रीसायकल होने वाला (नीला डिब्बा)", reject: "सूखा, रीसायकल नहीं होता",
  sanitary: "सैनिटरी कचरा (लपेटें, लाल निशान)", hazardous: "घरेलू ख़तरनाक कचरा (अलग रखें)", ewaste: "ई-कचरा (अधिकृत कलेक्टर)",
};
export const BIN_ORDER: Bin[] = ["wet", "dry", "reject", "sanitary", "hazardous", "ewaste"];

/** Items grouped by bin, in the order a printed bin guide shows them. */
export function guide(): { bin: Bin; items: Item[] }[] {
  return BIN_ORDER.map(bin => ({ bin, items: ITEMS.filter(i => i.bin === bin) }));
}
