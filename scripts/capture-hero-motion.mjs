import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:8799";
const art = "/opt/cursor/artifacts";

async function shot(page, name) {
  await page.locator(".hero").screenshot({ path: `${art}/${name}.png` });
}

async function sampleCanvas(page) {
  return page.evaluate(() => {
    const c = document.getElementById("hero-gen-canvas");
    if (!c) return { ok: false, reason: "no canvas" };
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;
    const x = Math.floor(w * 0.62);
    const y = Math.floor(h * 0.45);
    const d = ctx.getImageData(x, y, 48, 48).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
    const videos = [...document.querySelectorAll(".hero-video-pool video")];
    return {
      ok: true,
      avgRgb: sum / (d.length / 4) / 3,
      videoCount: videos.length,
      playing: videos.filter((v) => !v.paused && v.readyState >= 2).length,
      currentTime: videos.map((v) => v.currentTime),
    };
  });
}

for (const [w, h, tag] of [
  [390, 844, "mobile"],
  [1440, 900, "desktop"],
]) {
  const browser = await chromium.launch({
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await context.newPage();
  await page.goto(`${base}/studio/`, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForSelector("#hero-gen-canvas", { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    document.querySelectorAll(".hero-video-pool video").forEach((v) => v.play().catch(() => {}));
  });
  await page.waitForTimeout(400);
  const a = await sampleCanvas(page);
  await shot(page, `hero-ref-${tag}-t0`);
  await page.waitForTimeout(2200);
  const b = await sampleCanvas(page);
  await shot(page, `hero-ref-${tag}-t1`);
  console.log(tag, JSON.stringify({ a, b, motion: Math.abs((b.avgRgb || 0) - (a.avgRgb || 0)) }, null, 2));
  await browser.close();
}