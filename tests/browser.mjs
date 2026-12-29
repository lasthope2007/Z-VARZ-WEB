import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
const server = process.env.SITE
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4219, strictPort: true },
    });
const url = process.env.SITE || "http://127.0.0.1:4219/Z-VARZ-WEB/";
const b = await chromium.launch({ executablePath: process.env.CHROME });
const ctx = await b.newContext();
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
p.setDefaultTimeout(15000);
const el = (s) => p.locator(s),
  click = (s) => el(s).first().click(),
  button = (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
const shot = (s) => p.screenshot({ path: ".test-output/" + s + ".png" });
const has = async (s) => el(s).first().waitFor();
fs.mkdirSync(".test-output", { recursive: true });
async function download() {
  await has("a[download]");
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    click("a[download]"),
  ]);
  assert(file.suggestedFilename().startsWith("Z-VARZ"));
  assert.equal(await el(".preview").evaluate((x) => x.naturalWidth), 1080);
  return file;
}
try {
  assert.equal(
    (
      await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 })
    ).status(),
    200,
  );
  await has(".card");
  const manifestURL = await el("link[rel=manifest]").getAttribute("href");
  const manifest = await (
    await ctx.request.get(new URL(manifestURL, url).href)
  ).json();
  assert.equal(manifest.name, "Z-VARZ");
  assert.equal(
    new URL(manifest.start_url, new URL(manifestURL, url)).href,
    url,
  );
  for (const icon of manifest.icons)
    assert.equal(
      (await ctx.request.get(new URL(icon.src, url).href)).status(),
      200,
    );
  await p.evaluate(() => document.fonts.ready);
  if (process.env.ZVARZ_INCLUDE_GIFS === "1") {
    const { exercises } = await (
      await ctx.request.get(new URL("library.json", url).href)
    ).json();
    const paths = exercises.map((x) => x.sourceDemo);
    assert(paths.every((path) => path?.startsWith("/media/videos/")));
    assert.equal(new Set(paths).size, exercises.length);
    for (let start = 0; start < paths.length; start += 24) {
      await Promise.all(
        paths.slice(start, start + 24).map(async (path) => {
          const response = await ctx.request.head(
            new URL(path.slice(1), url).href,
          );
          assert.equal(response.status(), 200, path);
          assert.match(response.headers()["content-type"], /^image\/gif/);
          await response.dispose();
        }),
      );
    }
    assert.equal(await el(".grid img[src$='.gif']").count(), 0);
    for (const width of [1440, 390]) {
      await p.setViewportSize({ width, height: 844 });
      await click(".open");
      await has(".exercise-gif");
      await p.waitForFunction(
        () => document.querySelector(".exercise-gif")?.naturalWidth === 180,
      );
      assert.match(await el(".demo-controls").innerText(), /© Gym visual/);
      await button("توقف نمایش حرکت");
      assert.equal(await el(".exercise-gif").count(), 0);
      await button("بستن");
      await el("dialog").waitFor({ state: "detached" });
    }
  }
  console.log(
    "Navigation ms",
    await p.evaluate(
      () =>
        performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd,
    ),
  );
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 844]) {
    await p.setViewportSize({ width, height: width === 844 ? 390 : 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
    if ([320, 390, 1440].includes(width)) await shot(width);
  }
  await p.setViewportSize({ width: 1440, height: 950 });
  const query = el(".search input");
  for (const s of ["پرس سينه", "BENCH press", "اسکات", "جلو‌بازو", "۰۰۲۵"]) {
    await query.fill(s);
    await has(".card");
  }
  await query.fill("");
  await button("سینه");
  await click(".filter");
  await button("هالتر");
  await click("dialog .primary");
  await el("dialog").waitFor({ state: "detached" });
  assert(
    (await el(".meta").allTextContents()).every(
      (t) => t.includes("سینه") && t.includes("هالتر"),
    ),
  );
  await click(".reset");
  await query.fill("BENCH press");
  await click(".filter");
  await el("dialog select").nth(1).selectOption("chest");
  await button("هالتر");
  await click("dialog .primary");
  await el("dialog").waitFor({ state: "detached" });
  await has(".card");
  assert(
    (await el(".meta").allTextContents()).every((t) => t.includes("هالتر")),
  );
  await click(".open");
  assert((await el(".detail dd").allTextContents()).includes("سینه"));
  await button("بستن");
  await click(".reset");
  await p.evaluate(() => scrollTo(0, 420));
  await el(".open").nth(5).click();
  await has("dialog ol");
  await shot("detail");
  await p.goBack();
  await el("dialog").waitFor({ state: "detached" });
  assert(Math.abs((await p.evaluate(() => scrollY)) - 420) < 5);
  for (let i = 0; i < 3; i++) await el(".add").nth(i).click();
  await click(".floating");
  await el(".name").fill("سینه و بازو");
  await el(".editorRow input").first().fill("۴");
  await el(".editorRow input").nth(1).fill("12");
  await button("پایین");
  await el(".editorRow .danger").last().click();
  assert.equal(await el(".editorRow input").nth(2).inputValue(), "۴");
  await shot("builder");
  await button("ذخیره برنامه");
  await p.waitForURL("**/#mine");
  await has(".plan");
  await p.reload();
  await has(".plan");
  await button("کپی");
  assert.equal(await el(".plan").count(), 2);
  const [backup] = await Promise.all([
    p.waitForEvent("download"),
    button("پشتیبان‌گیری"),
  ]);
  p.on("dialog", (d) => d.accept());
  await el("input[type=file]").setInputFiles(await backup.path());
  await has(".plan:nth-child(4)");
  await button("حذف برنامه");
  await el(".plan:nth-child(4)").waitFor({ state: "detached" });
  await click('a[href="#ready"]');
  await has('a[href="#ready"][aria-current]');
  const title = await el(".planTitle").first().innerText();
  await click(".planTitle");
  await click(".line");
  await has("ol");
  await button("بستن");
  await has(".line");
  await button("بستن");
  await button("کپی در برنامه‌های من");
  await has('a[href="#mine"][aria-current]');
  await click('a[href="#ready"]');
  await has('a[href="#ready"][aria-current]');
  assert.equal(await el(".planTitle").first().innerText(), title);
  await button("دانلود تصویر برنامه");
  await (await download()).saveAs(".test-output/plan.png");
  await button("بستن");
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, {
    timeout: 60000,
  });
  console.log(
    "Online flows passed, cache ready",
    await p.evaluate(async () => [
      await caches.keys(),
      (await navigator.serviceWorker.ready).scope,
    ]),
  );
  if (process.env.ZVARZ_INCLUDE_GIFS === "1") {
    await click('a[href="#library"]');
    await query.fill("اسکوات");
    await click(".open");
    await p.waitForFunction(async () => {
      const gif = document.querySelector(".exercise-gif");
      return gif?.naturalWidth === 180 && !!(await caches.match(gif.src));
    });
    await button("بستن");
    await el("dialog").waitFor({ state: "detached" });
    await click('a[href="#ready"]');
    await has('a[href="#ready"][aria-current]');
  }
  await ctx.setOffline(true);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload();
  await has(".plan");
  await click('a[href="#library"]');
  await query.fill("اسکوات");
  await click(".open");
  await has("ol");
  if (process.env.ZVARZ_INCLUDE_GIFS === "1") {
    await p.waitForFunction(
      () => document.querySelector(".exercise-gif")?.naturalWidth === 180,
    );
  }
  await button("بستن");
  await click('a[href="#mine"]');
  await button("ویرایش");
  await el(".name").fill("برنامه آفلاین");
  await button("ذخیره برنامه");
  await button("دانلود تصویر برنامه");
  await download();
  await button("بستن");
  const long = JSON.stringify({
    version: 1,
    plans: [
      {
        title: "تمرین قدرتی ".repeat(7),
        items: Array.from({ length: 26 }, () => ({
          exercise: "0025",
          sets: 4,
          reps: 10,
        })),
      },
    ],
  });
  await el("input[type=file]").setInputFiles({
    name: "long.json",
    mimeType: "application/json",
    buffer: Buffer.from(long),
  });
  await has(".plan:nth-child(5)");
  await button("دانلود تصویر برنامه");
  for (let i = 0; i < 3; i++) {
    await download();
    if (i !== 2) await button("بعدی");
  }
  assert.deepEqual(errors, []);
  console.log("Offline and multipage PNG checks passed");
} finally {
  console.log(
    "Final route",
    p.url(),
    errors,
    (await el("body").innerText()).slice(0, 320),
  );
  await shot("last").catch(() => {});
  await b.close();
  await server?.close();
}
