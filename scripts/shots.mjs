// Drives the built app in headless Chrome: sorts sample photos, fills the sell bag, screenshots every view.
// usage: npm run build && (npm run preview &) && npm run shots
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const url = process.env.URL ?? "http://localhost:4174/";
const out = process.env.OUT ?? "screenshots";
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1366, height: 900, deviceScaleFactor: 1 });
page.on("console", m => { if (m.type() === "error") console.log("console:", m.text().slice(0, 200)); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = async (name, full = false) => { await sleep(500); await page.screenshot({ path: out + "/" + name + ".png", fullPage: full }); console.log("saved", name); };
const click = async text => { const ok = await page.evaluate(t => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim().startsWith(t) || x.textContent.includes(t)); if (b) b.click(); return !!b; }, text); if (!ok) throw new Error("no button " + text); };
const sample = async (title) => {
  await page.evaluate(t => document.querySelector('.sample[title="' + t + '"]').click(), title);
  await page.waitForFunction(() => document.querySelector(".card") || document.querySelector(".unsure"), { timeout: 240000 });
  await sleep(300);
  const state = await page.evaluate(() => ({ unsure: !!document.querySelector(".unsure"), guesses: [...document.querySelectorAll(".unsure .choice")].map(b => b.textContent.trim()), card: document.querySelector(".card h2")?.textContent, bin: document.querySelector(".card .bin")?.textContent }));
  console.log(title, "=>", JSON.stringify(state));
  return state;
};
const plus = async n => { for (let i = 0; i < n; i++) await page.evaluate(() => [...document.querySelectorAll(".qty button")][1].click()); };
await page.goto(url, { waitUntil: "networkidle0" });
await shot("01-home");
const t0 = Date.now();
let s = await sample("Plastic box");
console.log("first sort ms (incl. model download)", Date.now() - t0);
if (s.unsure) await click("Hard plastic");
await plus(1); await page.evaluate(() => scrollTo(0, 0)); await shot("02-plastic-box"); await click("✓ Add");
s = await sample("Banana peel"); await page.evaluate(() => scrollTo(0, 0)); await shot("03a-banana-unsure");
if (s.unsure) await click("Food scraps"); else if (!s.card?.includes("Food")) { await click("Not this?"); await click("Food scraps"); }
await shot("03b-banana-picked"); await click("✓ Add");
s = await sample("Banana peel"); await page.evaluate(() => scrollTo(0, 0)); await shot("03c-banana-after-learning");
if (s.unsure) await click("Food scraps"); await click("✓ Add");
s = await sample("Snack wrapper"); await page.evaluate(() => scrollTo(0, 0)); await shot("04-wrapper-first");
if (s.unsure) await click("Chips or biscuit"); else if (!s.card?.includes("Chips")) { await click("Not this?"); await click("Chips or biscuit"); }
await plus(5); await shot("05-wrapper"); await click("✓ Add");
s = await sample("Batteries"); if (s.unsure) await click("Battery"); await shot("06-batteries"); await click("✓ Add");
s = await sample("Drink can"); if (s.unsure) await click("Aluminium"); await plus(11); await shot("07-cans"); await click("✓ Add");
await click("Pick by name"); await page.type(".picker input", "news"); await shot("08-pick-by-name"); await click("Newspaper"); await plus(29); await click("✓ Add");
s = await sample("Cardboard"); if (s.unsure) await click("Cardboard"); await plus(1); await click("✓ Add");
await click("Sell bag"); await page.evaluate(() => scrollTo(0, 0)); await shot("09-sell-bag");
await page.type("input.num", "60"); await click("Mark sold"); await shot("09b-sold");
await click("Impact"); await shot("10-impact");
await click("Rates"); await shot("11-rates");
await click("How it works"); await shot("12-how-it-works");
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await click("Sort"); await page.evaluate(() => scrollTo(0, 0)); await shot("13-mobile-home");
s = await sample("CFL bulb"); if (s.unsure) await click("CFL"); await page.evaluate(() => document.getElementById("result").scrollIntoView()); await shot("14-mobile-cfl");
await browser.close();
