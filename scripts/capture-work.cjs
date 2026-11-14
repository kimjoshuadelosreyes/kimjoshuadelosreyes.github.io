/**
 * Captures the project screens shown on the case study pages, one per device:
 *
 *   node scripts/capture-work.cjs            every project in the manifest
 *   node scripts/capture-work.cjs monno owwo only the ones named
 *   node scripts/capture-work.cjs tally=http://localhost:3005/dashboard
 *                                            one project, from another address
 *
 * Writes public/img/work/<id>/{desktop,tablet,mobile}.webp. Only budi is
 * captured from a local run on demo data, which is why its `url` is a
 * localhost one; every other project is captured from its live site. Look at
 * every image before committing it: nothing
 * here may show a real person's name, email or figures.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("@playwright/test");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");

const MANIFEST = {
  coremote: "https://coremote.io/",
  passivae: "https://www.passivae.com/",
  monno: "https://monno.io/",
  "construction-hub": "https://www.constructionhubph.com/",
  budi: "http://localhost:3106/",
  "funded-prop-traders": "https://fundedproptraders.com/",
  "ck-propfirm": "https://ckpropfirm.com/en",
  wchampfx: "https://30days.wchampfx.com/",
  trestle: "https://trestle.so/",
  tally: "https://tally.com.ph/",
  "funnel-foundry": "https://funnelfoundry.net/",
  owwo: "https://owwochicken.com.ph/",
};

/** Overlays to click away before the shot, tried in order and ignored if absent. */
const DISMISS = {
  // A promo toast queue (aria-label=Dismiss) floats above the cookie banner
  // and rotates, re-covering its buttons; dismiss and Reject are retried, and
  // the footer Cookie Settings link opens a preferences dialog as a fallback.
  "funded-prop-traders": [
    "button[aria-label='Dismiss']",
    "button:has-text('Reject All')",
    "button[aria-label='Dismiss']",
    "button:has-text('Reject All')",
    "button:has-text('Cookie Settings')",
    "[role=dialog] button:has-text('Reject All')",
  ],
  // A newsletter popup (aria-label="Close newsletter popup") covers the cookie
  // notice and swallows the Reject click, so close it first.
  "ck-propfirm": ["[aria-label*=lose i]", "button:has-text('Reject non-essential')"],
};

const DEVICES = [
  { name: "desktop", width: 1440, height: 900, scale: 1 },
  { name: "tablet", width: 820, height: 1180, scale: 1 },
  { name: "mobile", width: 390, height: 844, scale: 2, mobile: true },
];

(async () => {
  const jobs = {};
  const args = process.argv.slice(2);
  for (const a of args) {
    const [id, ...rest] = a.split("=");
    if (!(id in MANIFEST)) throw new Error(`Unknown project: ${id}`);
    jobs[id] = rest.length ? rest.join("=") : MANIFEST[id];
  }
  if (!args.length) Object.assign(jobs, MANIFEST);

  const browser = await chromium.launch();
  for (const [id, url] of Object.entries(jobs)) {
    const dir = path.join(root, "public/img/work", id);
    fs.mkdirSync(dir, { recursive: true });
    for (const d of DEVICES) {
      const ctx = await browser.newContext({
        viewport: { width: d.width, height: d.height },
        deviceScaleFactor: d.scale,
        isMobile: !!d.mobile,
        hasTouch: !!d.mobile,
        // owwochicken.com.ph serves a broken TLS handshake; ignore cert errors
        // so the capture can go through.
        ignoreHTTPSErrors: id === "owwo",
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
        await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
        await page.waitForTimeout(2500);
        for (const sel of DISMISS[id] || []) {
          await page.locator(sel).first().click({ timeout: 2500 }).catch(() => {});
        }
        await page.keyboard.press("Escape").catch(() => {});
        // Dismiss clicks can land on footer links that scroll the page;
        // return to the top and let scroll-triggered content settle again.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(1500);
        // A local run carries the framework's dev badge; it is not part of the site.
        await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {});
        await page.waitForTimeout(700);
        const png = await page.screenshot({ type: "png" });
        await sharp(png).webp({ quality: 82 }).toFile(path.join(dir, `${d.name}.webp`));
        console.log(`${id} ${d.name} ok`);
      } catch (e) {
        console.log(`${id} ${d.name} FAILED: ${e.message.split("\n")[0]}`);
      }
      await ctx.close();
    }
  }
  await browser.close();
})();
