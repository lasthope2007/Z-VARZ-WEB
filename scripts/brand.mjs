import sharp from "sharp";
import { writeFileSync } from "node:fs";
const mark =
  '<path fill="#f3bd63" d="M50 4 61 15 50 26 39 15Z"/><path fill="#fff" d="M17 23H83L69 38H10ZM69 38 39 62H17L47 38ZM17 62H90L76 77H4Z"/><path fill="#57d8be" d="M43 75 54 86 43 97 32 86Z"/>';
const square = (n, pad) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 100 100"><rect width="100" height="100" rx="${pad ? 0 : 20}" fill="#063f3c"/><g transform="translate(${pad} ${pad}) scale(${1 - pad / 50})">${mark}</g></svg>`;
const dir = "public/icons/";
writeFileSync(dir + "mark.svg", square(100, 5));
for (const [file, n, pad] of [
  ["192", 192, 5],
  ["512", 512, 5],
  ["apple", 180, 10],
  ["maskable", 512, 16],
])
  await sharp(Buffer.from(square(n, pad)))
    .png()
    .toFile(dir + file + ".png");
for (const light of [true, false]) {
  const ink = light ? "white" : "#063f3c";
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="270" height="80" viewBox="0 0 270 80"><title>Z-VARZ</title><g transform="scale(.8)">${mark.replaceAll("#fff", ink).replace("#57d8be", "#0dafa0")}</g><text x="85" y="58" font-family="Arial,sans-serif" font-weight="900" font-style="italic" font-size="43" fill="${ink}">Z-VARZ</text></svg>`;
  writeFileSync(dir + (light ? "light" : "dark") + ".svg", logo);
  if (light)
    await sharp({
      create: { width: 1200, height: 630, channels: 3, background: "#063f3c" },
    })
      .composite([
        {
          input: await sharp(Buffer.from(logo), { density: 216 })
            .png()
            .toBuffer(),
        },
      ])
      .png()
      .toFile(dir + "share.png");
}
