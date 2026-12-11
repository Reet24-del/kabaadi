// Checks the production build works offline: load once online, sort a sample, then go offline, reload and sort again.
// usage: npm run build && (npm run preview &) && node scripts/offline-check.mjs
import puppeteer from "puppeteer-core";
const url = process.env.URL ?? "http://localhost:4174/";
const out = process.env.OUT ?? "screenshots";
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sortSample = async title => {
  await page.evaluate(t => document.querySelector('.sample[title="' + t + '"]').click(), title);
  await page.waitForFunction(() => document.querySelector(".card") || document.querySelector(".unsure") || document.querySelector(".err"), { timeout: 240000 });
  return page.evaluate(() => document.querySelector(".err")?.textContent || document.querySelector(".card h2")?.textContent || "unsure: " + [...document.querySelectorAll(".unsure .choice")].map(b => b.textContent).join(" | "));
};
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(url, { waitUntil: "networkidle0" });
console.log("online:", await sortSample("Drink can"));
await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, { timeout: 30000 });
await sleep(2000);
await page.reload({ waitUntil: "networkidle0" }); // let the SW control the page and cache runtime files
console.log("online again:", await sortSample("Batteries"));
await sleep(1500);
await page.setOfflineMode(true);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".sample", { timeout: 20000 });
console.log("OFFLINE:", await sortSample("Cardboard"));
await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "हिं").click());
await sleep(400);
await page.screenshot({ path: out + "/15-mobile-hindi-offline.png" });
await page.evaluate(() => [...document.querySelectorAll("nav button")].find(b => b.textContent.includes("Bin guide")).click());
await sleep(500);
await page.screenshot({ path: out + "/16-mobile-bin-guide.png" });
await page.setViewport({ width: 1240, height: 1754, deviceScaleFactor: 1 });
await page.emulateMediaType("print");
await sleep(400);
await page.pdf({ path: out + "/bin-guide-print.pdf", format: "A4", printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" } });
console.log("guide items:", await page.evaluate(() => document.querySelectorAll(".gbin li").length));
await browser.close();
