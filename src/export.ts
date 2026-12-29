import { fa, unavailable, type Exercise, type Plan } from "./model";
export async function renderPage(
  p: Plan,
  index: Map<string, Exercise>,
  page: number,
) {
  await Promise.all(
    [500, 800].map((w) =>
      document.fonts.load(
        w +
          " 40px Vazirmatn Variable".replace(
            "Vazirmatn Variable",
            '"Vazirmatn Variable"',
          ),
        "آزمون",
      ),
    ),
  );
  await document.fonts.ready;
  const logo = new Image();
  logo.src = import.meta.env.BASE_URL + "icons/light.svg";
  await logo.decode();
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d")!;
  function font(size: number, w = 500) {
    c.font = w + " " + size + 'px "Vazirmatn Variable",sans-serif';
    c.direction = "rtl";
    c.textAlign = "right";
  }
  function wrap(text: string, width: number) {
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const i = lines.length - 1,
        whole = lines[i] + " " + word;
      if (c.measureText(whole).width < width) lines[i] = whole.trim();
      else {
        if (lines[i]) lines.push("");
        for (const ch of word) {
          if (c.measureText(lines.at(-1) + ch).width > width) lines.push("");
          lines[lines.length - 1] += ch;
        }
      }
    }
    return lines;
  }
  font(52, 800);
  const title = wrap(p.title, 955);
  font(33);
  const rows = p.items
    .slice(page * 12, page * 12 + 12)
    .map((row) => ({
      ...row,
      lines: wrap(index.get(row.exercise)?.title || unavailable, 575),
    }));
  canvas.width = 1080;
  canvas.height = Math.max(
    1120,
    420 +
      title.length * 76 +
      rows.reduce((n, x) => n + 59 + x.lines.length * 52, 0),
  );
  const teal = "#063f3c",
    gold = "#e7b65f";
  function box(color: string, y: number, h: number) {
    c.fillStyle = color;
    c.fillRect(0, y, 1080, h);
  }
  function label(s: string, x: number, y: number, color = teal) {
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  box("#faf7ed", 0, canvas.height);
  box(teal, 0, 180);
  box(gold, 180, 7);
  c.drawImage(logo, 690, 36, 320, 96);
  c.strokeStyle = gold;
  c.lineWidth = 2;
  for (let x = 28; x < 550; x += 92) {
    c.save();
    c.translate(x, 90);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 8);
      c.strokeRect(-33, -33, 66, 66);
    }
    c.restore();
  }
  font(52, 800);
  let y = 270;
  for (const line of title) {
    label(line, 1000, y);
    y += 76;
  }
  font(30, 800);
  label("نام حرکت", 902, y);
  label("ست", 305, y);
  label("تکرار", 167, y);
  y += 28;
  rows.forEach((row, i) => {
    const height = 59 + row.lines.length * 52;
    if (i % 2 === 0) box("#e7eee6", y, height);
    font(33, 800);
    label(fa(page * 12 + i + 1), 1005, y + 67, "#08756c");
    label(fa(row.sets), 300, y + 67);
    label(fa(row.reps), 148, y + 67);
    font(33);
    row.lines.forEach((line, j) => label(line, 902, y + 67 + j * 52));
    y += height;
  });
  y = canvas.height - 98;
  box(teal, y, 98);
  font(26);
  label(
    "صفحه " + fa(page + 1) + " از " + fa(Math.ceil(p.items.length / 12)),
    993,
    y + 60,
    "white",
  );
  c.direction = "ltr";
  c.textAlign = "left";
  label(
    new URL(import.meta.env.BASE_URL, location.href).href.replace(
      /^https?:\/\//,
      "",
    ),
    70,
    y + 60,
    gold,
  );
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/png"),
  );
}
