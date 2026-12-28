import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.QA_BASE_URL || "http://localhost:4175";
const OUT_DIR = path.resolve("D:/Meme Coin/falqo-coin/qa-screenshots");
fs.mkdirSync(OUT_DIR, { recursive: true });

const ROUTES = [
  "/",
  "/radar",
  "/discover",
  "/compare",
  "/wallet",
  "/watchlists",
  "/alerts",
  "/status",
  "/token/solana/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "/methodology",
  "/sources",
  "/about",
  "/privacy",
  "/terms",
];

const LANGS = ["en", "ar", "zh", "es", "ru"];
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

const report = {
  baseUrl: BASE_URL,
  checkedAt: new Date().toISOString(),
  routeChecks: [],
  langChecks: [],
  viewportChecks: [],
  mobileMenuOk: false,
  screenshots: [],
  consoleErrors: [],
  pageErrors: [],
};

const browser = await chromium.launch();

try {
  // 1. All 14 routes smoke check
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") report.consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => report.pageErrors.push(String(err)));

  for (const route of ROUTES) {
    const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page.waitForTimeout(700);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    const status = res?.status() ?? 0;
    report.routeChecks.push({ route, status, overflow });
    console.log(`[route] ${route} -> HTTP ${status}, overflow=${overflow}`);
  }

  // 2. Five languages check + screenshots on /radar and /token
  for (const lang of LANGS) {
    await page.addInitScript((l) => {
      window.localStorage.setItem("falqo-lang", l);
    }, lang);
    await page.goto(`${BASE_URL}/radar`, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page.waitForTimeout(800);
    const dir = await page.evaluate(() => document.documentElement.dir);
    const htmlLang = await page.evaluate(() => document.documentElement.lang);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    const shotPath = path.join(OUT_DIR, `radar-${lang}.png`);
    await page.screenshot({ path: shotPath, fullPage: false });
    report.screenshots.push(shotPath);
    report.langChecks.push({ lang, htmlLang, dir, expectedDir: lang === "ar" ? "rtl" : "ltr", overflow });
    console.log(`[lang] ${lang} -> htmlLang=${htmlLang}, dir=${dir}, overflow=${overflow}`);
  }

  await ctx.close();

  // 3. 7-viewport responsiveness check on /radar (EN & AR) + mobile menu test
  for (const vp of VIEWPORTS) {
    const vCtx = await browser.newContext({ viewport: vp });
    const vPage = await vCtx.newPage();
    await vPage.addInitScript(() => window.localStorage.setItem("falqo-lang", "ar"));
    await vPage.goto(`${BASE_URL}/discover`, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await vPage.waitForTimeout(700);
    const overflow = await vPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    );
    report.viewportChecks.push({ ...vp, lang: "ar", route: "/discover", overflow });
    console.log(`[viewport] ${vp.width}x${vp.height} (ar /discover) -> overflow=${overflow}`);

    if (vp.width === 390) {
      const btn = vPage.locator('button[aria-label*="القائمة"], button[aria-label*="menu" i]').first();
      if (await btn.isVisible()) {
        await btn.click();
        await vPage.waitForTimeout(300);
        const mobileNav = vPage.locator('nav[aria-label="Mobile"]');
        report.mobileMenuOk = await mobileNav.isVisible();
        const shotPath = path.join(OUT_DIR, `discover-ar-mobile-390.png`);
        await vPage.screenshot({ path: shotPath, fullPage: false });
        report.screenshots.push(shotPath);
      }
    }
    await vCtx.close();
  }

  // 4. Desktop EN home screenshot
  const hCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const hPage = await hCtx.newPage();
  await hPage.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 25_000 });
  await hPage.waitForTimeout(900);
  const homeShot = path.join(OUT_DIR, "home-en-1440.png");
  await hPage.screenshot({ path: homeShot, fullPage: false });
  report.screenshots.push(homeShot);
  await hCtx.close();

  fs.writeFileSync(
    path.join(OUT_DIR, "qa-report.json"),
    JSON.stringify(report, null, 2)
  );
  console.log(`[done] Saved QA report and ${report.screenshots.length} screenshots to ${OUT_DIR}`);
} finally {
  await browser.close();
}
