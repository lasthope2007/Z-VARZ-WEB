import fs from "node:fs";
import assert from "node:assert/strict";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import YAML from "yaml";
const read = (f) => fs.readFileSync(f, "utf8");
function json(f) {
  try {
    return JSON.parse(read(f));
  } catch (e) {
    throw Error(f + " " + e.message);
  }
}
const cms = YAML.parse(read(".pages.yml"));
const source = json("data/exercises.json"),
  secondary = json("scripts/secondary.json");
const ajv = new Ajv({ strict: false });
formats(ajv);
const valid = ajv.compile(json("data/exercises.schema.json"));
assert(valid(source), "data/exercises.json " + ajv.errorsText(valid.errors));
const categories = {
  waist: "میان‌تنه",
  "upper legs": "بالای پا",
  back: "پشت",
  "lower legs": "پایین پا",
  chest: "سینه",
  "upper arms": "بالای بازو",
  cardio: "هوازی",
  shoulders: "سرشانه",
  "lower arms": "ساعد",
  neck: "گردن",
};
const includeDemos = process.env.ZVARZ_INCLUDE_GIFS === "1";
const inventory = new Set(
  fs
    .readdirSync("videos", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.gif$/i.test(entry.name))
    .map((entry) =>
      (entry.parentPath + "/" + entry.name).replaceAll("\\", "/"),
    ),
);
const byId = new Map(),
  unmapped = [],
  warnings = [],
  drafts = [],
  missing = [],
  missingNames = [];
for (const x of source) {
  assert(!byId.has(x.id), "data/exercises.json duplicate " + x.id);
  byId.set(x.id, x);
  assert(Object.hasOwn(categories, x.category), "Unknown category for " + x.id);
  assert(
    /^videos\/(?:[\w.-]+\/)*[\w.-]+\.gif$/i.test(x.gif_url) &&
      !x.gif_url.split("/").some((part) => part === "." || part === ".."),
    "Unsafe GIF path " + x.gif_url,
  );
  assert(inventory.delete(x.gif_url), "Missing or duplicate GIF " + x.gif_url);
  const bytes = fs.readFileSync(x.gif_url);
  assert(
    /^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6)),
    "Invalid GIF " + x.gif_url,
  );
  assert(
    bytes.readUInt16LE(6) === 180 && bytes.readUInt16LE(8) === 180,
    "Unexpected GIF dimensions " + x.gif_url,
  );
  if (
    x.category !== x.body_part ||
    !fs.existsSync(x.image) ||
    !fs.existsSync(x.gif_url)
  )
    warnings.push(x.id);
}
assert(inventory.size === 0, "Unmapped GIFs: " + [...inventory].join(", "));
const str = (x) => typeof x === "string" && x.trim().length > 0;
const checkFields = (fields, entry, path) => {
  assert(entry && typeof entry === "object", path);
  for (const key of Object.keys(entry))
    assert(
      fields.some((f) => f.name === key),
      path + " unmapped CMS key " + key,
    );
  for (const f of fields) {
    const v = entry[f.name],
      where = path + "." + f.name;
    if (!f.required && (v == null || v === "")) continue;
    const list = f.list || f.options?.multiple;
    if (list) assert(Array.isArray(v) && (!f.required || v.length), where);
    for (const item of list ? v : [v]) {
      if (f.type === "object") checkFields(f.fields, item, where);
      else if (f.type === "number") assert(Number.isSafeInteger(item), where);
      else if (f.type === "boolean") assert(typeof item === "boolean", where);
      else if (f.type === "image") {
        assert(
          /^\/media\/[\p{L}\p{N} _.()-]+\.(jpg|jpeg|webp|png|gif)$/iu.test(
            item,
          ) && fs.existsSync("public" + item),
          where + " " + item,
        );
      } else assert(str(item), where);
    }
  }
};
assert(
  fs.statSync(cms.media.input).isDirectory() && cms.media.output === "/media",
);
const content = {};
for (const c of cms.content) {
  const entries =
    c.type === "collection"
      ? fs.readdirSync(c.path).map((file) => {
          const path = c.path + "/" + file,
            x = json(path);
          assert(file === x.id + ".json", path + " id must match filename");
          return x;
        })
      : c.list
        ? json(c.path)
        : [json(c.path)];
  const seen = new Set();
  for (const x of entries) {
    const path = c.path + " / " + x.id;
    checkFields(c.fields, x, path);
    if (x.id) {
      assert(/^[a-z0-9-]+$/.test(x.id) && !seen.has(x.id), path);
      seen.add(x.id);
    }
  }
  content[c.name] = entries.sort((a, b) => a.order - b.order);
}
const {
  muscles,
  equipment,
  settings: [settings],
  workouts,
  exercises: local,
} = content;
const indices = [muscles, equipment].map((group) => {
  const map = new Map();
  for (const g of group)
    for (const key of g.source) {
      assert(!map.has(key), "duplicate " + key);
      map.set(key, g.id);
    }
  return map;
});
const translations = new Map(local.map((x) => [x.id, x]));
for (const t of local)
  assert(
    byId.has(t.id),
    "content/exercises/" + t.id + ".json invalid reference",
  );
const art = "0025 0043 0294 0652 0662 0334 0027 0405 1460 0274 0032 3119".split(
  " ",
);
const exercises = source
  .map((x) => {
    const { id, name, target, body_part, equipment: tool, attribution } = x;
    const t = translations.get(id) || {},
      path = "content/exercises/" + id + ".json";
    const muscle = t.muscle || indices[0].get(target),
      gear = t.gear || indices[1].get(tool);
    if (
      !muscles.some((m) => m.id === muscle) ||
      !equipment.some((m) => m.id === gear)
    )
      unmapped.push([path, target, tool]);
    const others = x.secondary_muscles.map((k) => {
      if (!secondary[k]) unmapped.push([id, k]);
      return secondary[k];
    });
    if (!t.title) missingNames.push(id);
    else assert(/[آ-ی]/.test(t.title), path + " title");
    if (!t.steps?.length) missing.push(id);
    if (!t.reviewed) drafts.push(id);
    else
      assert(
        t.steps?.length && t.steps.every((s) => /[آ-ی]/.test(s)),
        path + " missing steps",
      );
    if (t.photo || t.demo) assert(str(t.credit), path + " credit");
    return {
      id,
      name,
      title: t.title || "ترجمه نام در دست تهیه است",
      muscle,
      category: x.category,
      sourceDemo: includeDemos ? "/media/" + x.gif_url : undefined,
      gear,
      others,
      terms: [body_part, target, tool, ...(t.synonyms || [])].join(" "),
      steps: t.reviewed ? t.steps : x.instruction_steps.en,
      reviewed: !!t.reviewed,
      art: art.indexOf(id),
      photo: t.photo,
      demo: t.demo,
      credit: t.credit,
      attribution,
    };
  })
  .sort(
    (a, b) =>
      (a.art + 1 || 99) - (b.art + 1 || 99) ||
      Number(b.reviewed) - Number(a.reviewed),
  );
for (const w of workouts) {
  const path = "content/workouts/" + w.id + ".json";
  assert(
    w.groups.every((g) => muscles.some((m) => m.id === g)),
    path + " groups",
  );
  for (const [i, row] of w.items.entries()) {
    assert(
      byId.has(row.exercise),
      path + " row " + i + " invalid ID " + row.exercise,
    );
    assert(
      [row.sets, row.reps].every((x) => x > 0 && x <= 999),
      path + " row " + i + " sets/reps",
    );
  }
}
const published = workouts.filter((w) => w.published);
const report = {
  total: source.length,
  names: source.length - missingNames.length,
  missingNames,
  reviewed: source.length - drafts.length,
  drafts,
  missing,
  unmapped,
  warnings,
  ambiguous: [
    "3119 source target abs, changed to quads based on squat description",
    "0313 grip instructions conflict with hammer curl title",
    "upper legs and waist are broad areas; primary target determines classification",
  ],
  muscles: muscles.length,
  equipment: equipment.length,
  workouts: published.length,
};
fs.writeFileSync("coverage.json", JSON.stringify(report, null, 2) + "\n");
assert(!unmapped.length, JSON.stringify(unmapped));
fs.writeFileSync(
  "public/library.json",
  JSON.stringify({
    settings,
    categories: Object.entries(categories).map(([id, title]) => ({
      id,
      title,
    })),
    exercises,
    muscles: muscles.filter((m) => exercises.some((e) => e.muscle === m.id)),
    equipment: equipment.filter((g) => exercises.some((e) => e.gear === g.id)),
    workouts: published,
  }),
);
console.log({ ...report, drafts: drafts.length });
