import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const read = (f) => fs.readFileSync("dist/" + f);
const site = String(read("index.html")).match(
  /rel="canonical" href="([^"]+)"/,
)[1];
const save = (f, s) => fs.writeFileSync("dist/" + f, s);
save(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + site + "sitemap.xml\n",
);
save(
  "sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    site +
    "</loc></url></urlset>",
);
const exercises = JSON.parse(read("library.json")).exercises;
const demos = new Set();
for (const { sourceDemo } of exercises) {
  if (!sourceDemo) continue;
  assert(
    process.env.ZVARZ_INCLUDE_GIFS === "1" &&
      sourceDemo.startsWith("/media/videos/"),
    "Exercise GIFs require an opt-in build",
  );
  const source = sourceDemo.slice("/media/".length);
  const output = "dist" + sourceDemo;
  fs.mkdirSync(output.slice(0, output.lastIndexOf("/")), { recursive: true });
  fs.copyFileSync(source, output);
  demos.add(sourceDemo.slice(1));
}
const all = fs
  .readdirSync("dist", { recursive: true })
  .map((x) => x.replaceAll("\\", "/"))
  .filter((x) => fs.statSync("dist/" + x).isFile());
for (const f of all)
  assert(
    demos.has(f) ||
      /^(assets\/[^/]+\.(js|css|woff2)|icons\/[^/]+\.(svg|png)|art\/(training.webp|garden.svg)|media\/(\.gitkeep|[^/]+\.(jpg|jpeg|png|gif|webp))|index.html|manifest.webmanifest|library.json|LICENSE.txt|NOTICE.md|Vazirmatn-LICENSE.txt|sitemap.xml|robots.txt)$/i.test(
        f,
      ),
    "Unexpected output " + f,
  );
for (const icon of JSON.parse(read("manifest.webmanifest")).icons)
  assert(all.includes(icon.src));
for (const ref of String(read("index.html")).matchAll(
  /(?:src|href)="(\/[^"]+)"/g,
))
  assert(all.includes(ref[1].slice(new URL(site).pathname.length)), ref[1]);
const hash = createHash("sha256");
for (const f of all.sort()) hash.update(f).update(read(f));
const sw = fs.readFileSync("scripts/sw.js", "utf8");
save(
  "sw.js",
  'const version="' +
    hash.update(sw).digest("hex").slice(0, 20) +
    '", core=' +
    JSON.stringify(all.filter((x) => !x.startsWith("media/"))) +
    ";\n" +
    sw,
);
console.log(site, all.length, "validated files");
