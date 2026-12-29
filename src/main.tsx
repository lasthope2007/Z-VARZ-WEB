import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { openDB } from "idb";
import {
  BookOpen,
  Layers,
  ClipboardList,
  Plus,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  Check,
  X,
  Download,
  Copy,
  ArrowUp,
  ArrowDown,
  Trash2,
  Pencil,
  Share2,
  Upload,
  Dumbbell,
  ImageDown,
  CloudOff,
  Smartphone,
  CheckCircle2,
} from "lucide-react";
import { Art, Anatomy } from "./art";
import {
  digits,
  fa,
  normalize,
  matches,
  restore,
  unavailable,
  valid,
  type Plan,
  type Personal,
  type Data,
  type Exercise,
  type Row,
} from "./model";
import "@fontsource-variable/vazirmatn/index.css";
import "./style.css";

const base = import.meta.env.BASE_URL;
const root = createRoot(document.getElementById("root")!);
const db = openDB("z-varz:" + base, 1, {
  upgrade(db) {
    db.createObjectStore("local");
  },
});
const nav = [
  ["library", "کتابخانه حرکات", BookOpen],
  ["ready", "برنامه‌های آماده", Layers],
  ["mine", "برنامه‌های من", ClipboardList],
] as const;
const getRoute = () => location.hash.slice(1) || "library";
const uid = () => crypto.randomUUID();
const byName = (group: Data["muscles"]) =>
  Object.fromEntries(group.map((x) => [x.id, x.title]));
let install: (Event & { prompt?: () => Promise<void> }) | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
function Dialog({
  children,
  title,
  close,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!,
      previous = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label="بستن" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
function Preview({ p, index }: { p: Plan; index: Map<string, Exercise> }) {
  const [page, setPage] = useState(0),
    [result, set] = useState<{ url: string; file: File }>(),
    [error, fail] = useState(false);
  const pages = Math.ceil(p.items.length / 12);
  useEffect(() => {
    let alive = true,
      url = "";
    set(undefined);
    fail(false);
    import("./export")
      .then((m) => m.renderPage(p, index, page))
      .then((b) => {
        if (alive)
          set({
            url: (url = URL.createObjectURL(b)),
            file: new File(
              [b],
              "Z-VARZ-" +
                p.title.replace(/[^آ-یa-z0-9]+/gi, "-").slice(0, 40) +
                "-" +
                (page + 1) +
                ".png",
              { type: b.type },
            ),
          });
      })
      .catch(() => fail(true));
    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [page, p, index]);
  return (
    <>
      {result ? (
        <img
          className="preview"
          src={result.url}
          alt="پیش‌نمایش تصویر برنامه"
        />
      ) : (
        <p>
          {error
            ? "ساخت تصویر ممکن نشد. دوباره تلاش کنید."
            : "در حال ساخت تصویر…"}
        </p>
      )}
      <div className="actions sticky">
        {pages > 1 && (
          <>
            <button disabled={!page} onClick={() => setPage(page - 1)}>
              قبلی
            </button>
            {fa(page + 1)} / {fa(pages)}
            <button
              disabled={page + 1 === pages}
              onClick={() => setPage(page + 1)}
            >
              بعدی
            </button>
          </>
        )}
        {result && (
          <>
            <a
              className="primary"
              href={result.url}
              download={result.file.name}
            >
              <Download />
              دانلود تصویر {pages > 1 && fa(page + 1)}
            </a>
            {navigator.canShare?.({ files: [result.file] }) && (
              <button
                onClick={() =>
                  navigator.share({ files: [result.file] }).catch(() => {})
                }
              >
                <Share2 />
                اشتراک
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
function NumberBox({
  label,
  n,
  onChange,
}: {
  label: string;
  n: number;
  onChange: (v: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        inputMode="numeric"
        maxLength={3}
        value={n ? fa(n) : ""}
        aria-invalid={!valid(n)}
        onChange={(e) => {
          const s = digits(e.target.value);
          if (/^\d{0,3}$/.test(s)) onChange(Number(s));
        }}
      />
    </label>
  );
}
async function boot() {
  const r = await fetch(base + "library.json");
  if (!r.ok) throw Error();
  const data: Data = await r.json();
  const { exercises, workouts, muscles, categories, equipment, settings } =
    data;
  const index = new Map(exercises.map((x) => [x.id, x])),
    m = byName(muscles),
    g = byName(equipment),
    categoryNames = byName(categories);
  const texts = exercises.map((x) =>
    normalize(
      [
        x.title,
        x.name,
        x.id,
        m[x.muscle],
        categoryNames[x.category],
        g[x.gear],
        x.terms,
        ...x.others,
      ].join(" "),
    ),
  );
  const initial = await db
    .then((d) => d.get("local", "plans"))
    .catch(() => null);
  function App() {
    const [route, go] = useState(getRoute),
      [q, search] = useState(""),
      [muscle, filter] = useState(""),
      [gear, equip] = useState(""),
      [category, selectCategory] = useState(""),
      [limit, more] = useState(24);
    const [state, set] = useState<Personal>(initial || { plans: [] }),
      { plans, draft } = state;
    const [message, tell] = useState(""),
      [storageError, problem] = useState(initial === null),
      [offline, network] = useState(!navigator.onLine);
    const last = useRef(state),
      timer = useRef(0),
      scroll = useRef(0),
      drag = useRef(-1);
    function notify(s: string) {
      tell(s);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => tell(""), 2700);
    }
    function persist(next: Personal) {
      return db
        .then((d) => d.put("local", next, "plans"))
        .then(() => {
          problem(false);
          return true;
        })
        .catch(() => {
          problem(true);
          return false;
        });
    }
    function update(next: Personal) {
      set(next);
      last.current = next;
      return persist(next);
    }
    const [page, kind, id] = route.split("/");
    const library = page !== "ready" && page !== "mine" && page !== "build";
    const active = library ? "library" : page === "build" ? "mine" : page;
    useEffect(() => {
      history.scrollRestoration = "manual";
      const change = () => go(getRoute()),
        net = () => network(!navigator.onLine);
      addEventListener("hashchange", change);
      addEventListener("online", net);
      addEventListener("offline", net);
      return () => {
        removeEventListener("hashchange", change);
        removeEventListener("online", net);
        removeEventListener("offline", net);
      };
    }, []);
    useEffect(() => {
      document.title = "Z-VARZ | " + nav.find((x) => x[0] === active)?.[1];
      window.scrollTo(0, library ? scroll.current : 0);
    }, [page]);
    function navigate(path: string) {
      if (library) scroll.current = window.scrollY;
      location.hash = path;
    }
    function modal(k: string, i = "") {
      if (library) scroll.current = window.scrollY;
      const target = page + "/" + k + "/" + i;
      history.pushState({ dialog: true }, "", "#" + target);
      go(target);
    }
    function close() {
      if (history.state?.dialog) history.back();
      else {
        history.replaceState(null, "", "#" + page);
        go(page);
      }
    }
    useEffect(() => {
      if (!kind && library)
        document
          .querySelector(".strip [aria-pressed=true]")
          ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, [muscle]);
    const results = exercises.filter(
      (x, i) =>
        (!muscle || x.muscle === muscle) &&
        (!gear || x.gear === gear) &&
        (!category || x.category === category) &&
        matches(texts[i], q),
    );
    function clear() {
      search("");
      filter("");
      equip("");
      selectCategory("");
      more(24);
    }
    const plan = (i: string) =>
      workouts.find((w) => w.id === i) || plans.find((w) => w.id === i);
    const focus = index.get(id),
      selected = plan(id);
    function edit(p: Plan) {
      update({ ...state, draft: p });
    }
    function start(p?: Plan) {
      if (
        draft &&
        p &&
        draft.id !== p.id &&
        !confirm("پیش‌نویس فعلی با این برنامه جایگزین شود؟")
      )
        return;
      if ((p && p.id !== draft?.id) || !draft)
        edit(p || { id: uid(), title: "", items: [] });
      navigate("build");
    }
    function add(x: Exercise) {
      const d = draft || { id: uid(), title: "", items: [] };
      const has = d.items.some((r) => r.exercise === x.id);
      edit({
        ...d,
        items: has
          ? d.items.filter((r) => r.exercise !== x.id)
          : [...d.items, { exercise: x.id, sets: 3, reps: 10 }],
      });
      notify(has ? "از پیش‌نویس برداشته شد" : "به پیش‌نویس اضافه شد");
    }
    async function duplicate(p: Plan) {
      const copy = {
        id: uid(),
        items: p.items,
        title: ("کپی " + p.title).slice(0, 100),
      };
      if (!(await update({ ...state, plans: [copy, ...plans] })))
        return notify("نسخه فقط در حافظه موقت است.");
      navigate("mine");
      notify("نسخهٔ جدید ذخیره شد");
    }
    function rows(items: Row[]) {
      if (draft) edit({ ...draft, items });
    }
    function move(i: number, j: number) {
      if (!draft || j < 0 || j >= draft.items.length || i < 0) return;
      const items = draft.items.slice();
      items.splice(j, 0, ...items.splice(i, 1));
      rows(items);
    }
    async function save() {
      if (
        !draft ||
        !draft.title.trim() ||
        !draft.items.length ||
        draft.items.some((x) => !valid(x.sets) || !valid(x.reps))
      )
        return notify("نام، حرکت‌ها و تعداد ست و تکرار را بررسی کنید.");
      const next = {
        plans: [
          { ...draft, title: draft.title.trim() },
          ...plans.filter((p) => p.id !== draft.id),
        ],
      };
      const saved = await persist(next);
      if (last.current !== state) return;
      last.current = next;
      set(next);
      navigate("mine");
      notify(
        saved
          ? "برنامه ذخیره شد"
          : "برنامه فقط در حافظه موقت است. پشتیبان بگیرید.",
      );
    }
    function backup() {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ version: 1, plans })], {
          type: "application/json",
        }),
      );
      a.download = "Z-VARZ-backup.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
    async function load(file?: File) {
      if (!file) return;
      try {
        if (file.size > 5000000) throw Error();
        const imported = restore(await file.text());
        if (confirm(fa(imported.length) + " برنامه به فهرست شما افزوده شود؟")) {
          update({
            ...last.current,
            plans: [...imported, ...last.current.plans],
          });
          notify("بازیابی انجام شد");
        }
      } catch {
        notify("پروندهٔ پشتیبان معتبر نیست.");
      }
    }
    function exportButton(p: Plan) {
      return (
        <button className="soft" onClick={() => modal("export", p.id)}>
          <ImageDown />
          دانلود تصویر برنامه
        </button>
      );
    }
    function planCard(p: Plan, personal: boolean) {
      return (
        <article className="plan" key={p.id}>
          <button className="planTitle" onClick={() => modal("view", p.id)}>
            {p.cover ? (
              <img alt="" src={base + p.cover.slice(1)} />
            ) : index.has(p.items[0].exercise) ? (
              <Art x={index.get(p.items[0].exercise)!} />
            ) : (
              <Dumbbell />
            )}
            <span>
              <strong>{p.title}</strong>
              <small>{fa(p.items.length)} حرکت</small>
            </span>
            <ChevronLeft />
          </button>
          {p.description && <p>{p.description}</p>}
          <div className="actions">
            {personal && (
              <button onClick={() => start(p)}>
                <Pencil />
                ویرایش
              </button>
            )}
            <button onClick={() => duplicate(p)}>
              <Copy />
              {personal ? "کپی" : "کپی در برنامه‌های من"}
            </button>
            {personal && (
              <button
                className="danger"
                aria-label="حذف برنامه"
                onClick={() => {
                  if (confirm("برنامه حذف شود؟"))
                    update({
                      plans: plans.filter((a) => a.id !== p.id),
                      draft: draft?.id === p.id ? undefined : draft,
                    });
                }}
              >
                <Trash2 />
              </button>
            )}
            {exportButton(p)}
          </div>
        </article>
      );
    }
    const picked = focus && draft?.items.some((r) => r.exercise === focus.id);
    return (
      <>
        <header className="top">
          <div className="wrap">
            <a href="#library" aria-label="Z-VARZ">
              <img src={base + "icons/dark.svg"} alt="Z-VARZ" />
            </a>
            <nav>
              {nav.map(([dest, label, I]) => (
                <a
                  key={dest}
                  href={"#" + dest}
                  aria-current={active === dest ? "page" : undefined}
                  onClick={() => {
                    if (library) scroll.current = window.scrollY;
                  }}
                >
                  <I />
                  {label}
                </a>
              ))}
            </nav>
            <button className="primary" onClick={() => start()}>
              {draft ? <ClipboardList /> : <Plus />}
              {draft
                ? "پیش‌نویس (" + fa(draft.items.length) + ")"
                : "ساخت برنامه"}
            </button>
          </div>
        </header>
        <main className="wrap">
          {offline && (
            <div className="notice">
              <CloudOff /> حالت آفلاین
            </div>
          )}
          {storageError && (
            <p role="alert">
              ذخیره در مرورگر ممکن نشد. پیش از خروج نسخهٔ پشتیبان بگیرید.
            </p>
          )}
          {library ? (
            <>
              <section className="hero">
                <h1>{settings.heading}</h1>
                {settings.intro && <p>{settings.intro}</p>}
                <label className="search">
                  <Search />
                  <input
                    aria-label="جست‌وجو"
                    placeholder={settings.placeholder}
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      more(24);
                    }}
                  />
                  {q && (
                    <button
                      aria-label="پاک کردن جست‌وجو"
                      onClick={() => search("")}
                    >
                      <X />
                    </button>
                  )}
                </label>
              </section>
              <div className="categoryRow">
                <div className="strip" aria-label="عضله هدف">
                  {[{ id: "", title: "همه حرکات" }, ...muscles].map((c) => (
                    <button
                      key={c.id}
                      aria-pressed={muscle === c.id}
                      onClick={() => {
                        filter(c.id);
                        more(24);
                      }}
                    >
                      <Anatomy id={c.id} />
                      {c.title}
                    </button>
                  ))}
                </div>
                <button
                  className="moreCategories"
                  aria-label="همه گروه‌های عضلانی"
                  onClick={() => modal("filters")}
                >
                  <ChevronLeft />
                </button>
              </div>
              <div className="bar">
                <h2 aria-live="polite">{fa(results.length)} حرکت</h2>
                {(q || gear || muscle || category) && (
                  <button className="reset" onClick={clear}>
                    پاک کردن فیلترها
                    <X />
                  </button>
                )}
                <button className="filter" onClick={() => modal("filters")}>
                  <SlidersHorizontal />
                  {g[gear] || "همه تجهیزات"}
                  <ChevronDown />
                </button>
              </div>
              <div className="grid">
                {results.slice(0, limit).map((x) => {
                  const has = !!draft?.items.some((r) => r.exercise === x.id);
                  return (
                    <article className="card" key={x.id}>
                      <button
                        className="open"
                        onClick={() => modal("exercise", x.id)}
                      >
                        <Art x={x} />
                        <strong>{x.title}</strong>
                      </button>
                      <div className="meta">
                        <span>{m[x.muscle]}</span>
                        <i />
                        {g[x.gear]}
                      </div>
                      <button
                        className="add"
                        aria-label={(has ? "برداشتن " : "افزودن ") + x.title}
                        aria-pressed={has}
                        onClick={() => add(x)}
                      >
                        {has ? <Check /> : <Plus />}
                      </button>
                    </article>
                  );
                })}
              </div>
              {!results.length && (
                <div className="empty">
                  <Search />
                  <h2>حرکتی پیدا نشد</h2>
                  <button onClick={clear}>نمایش همه حرکات</button>
                </div>
              )}
              {limit < results.length && (
                <button className="more soft" onClick={() => more(limit + 24)}>
                  حرکت‌های بیشتر
                  <ChevronDown />
                </button>
              )}
              {draft && (
                <button className="primary floating" onClick={() => start()}>
                  ویرایش برنامه · {fa(draft.items.length)} حرکت
                  <ChevronLeft />
                </button>
              )}
            </>
          ) : page === "ready" ? (
            <>
              <h1>برنامه‌های آماده</h1>
              <div className="plans">
                {workouts.map((p) => planCard(p, false))}
              </div>
            </>
          ) : page === "build" && draft ? (
            <section className="editor">
              <h1>
                {plans.some((p) => p.id === draft.id)
                  ? "ویرایش برنامه"
                  : "ساخت برنامه"}
              </h1>
              <label>
                نام برنامه
                <input
                  className="name"
                  placeholder="مثلاً پا و سینه"
                  maxLength={100}
                  value={draft.title}
                  onChange={(e) => edit({ ...draft, title: e.target.value })}
                />
              </label>
              <div className="bar">
                <h2>{fa(draft.items.length)} حرکت</h2>
                <button className="soft" onClick={() => navigate("library")}>
                  <Plus />
                  افزودن حرکت
                </button>
              </div>
              {!draft.items.length && (
                <p>
                  با دکمهٔ مثبت روی کارت‌ها، حرکت‌ها را به برنامه اضافه کنید.
                </p>
              )}
              {draft.items.map((row, i) => (
                <div
                  className="editorRow"
                  key={i}
                  draggable
                  onDragStart={() => (drag.current = i)}
                  onDragEnd={() => (drag.current = -1)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => move(drag.current, i)}
                >
                  <strong>
                    {fa(i + 1)}. {index.get(row.exercise)?.title || unavailable}
                  </strong>
                  {(["sets", "reps"] as const).map((key) => (
                    <NumberBox
                      key={key}
                      label={key === "sets" ? "ست" : "تکرار"}
                      n={row[key]}
                      onChange={(n) =>
                        rows(
                          draft.items.map((item, k) =>
                            i === k ? { ...row, [key]: n } : item,
                          ),
                        )
                      }
                    />
                  ))}
                  <div className="actions">
                    <button
                      aria-label="بالا"
                      disabled={!i}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      aria-label="پایین"
                      disabled={i === draft.items.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      aria-label="حذف حرکت"
                      className="danger"
                      onClick={() =>
                        rows(draft.items.filter((_, k) => k !== i))
                      }
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
              <div className="actions sticky">
                <button className="primary" onClick={save}>
                  <Check />
                  ذخیره برنامه
                </button>
                <button
                  onClick={() => {
                    if (confirm("تغییرات ذخیره‌نشده کنار گذاشته شود؟")) {
                      update({ plans });
                      navigate("mine");
                    }
                  }}
                >
                  لغو پیش‌نویس
                </button>
              </div>
            </section>
          ) : (
            <>
              <h1>برنامه‌های من</h1>
              {draft && (
                <button className="soft" onClick={() => start()}>
                  ادامهٔ پیش‌نویس · {fa(draft.items.length)} حرکت
                </button>
              )}
              {plans.length ? (
                <div className="plans">
                  {plans.map((p) => planCard(p, true))}
                </div>
              ) : (
                <section className="empty">
                  <Dumbbell />
                  <h2>هنوز برنامه‌ای ذخیره نکرده‌اید</h2>
                  <button className="primary" onClick={() => start()}>
                    {draft ? "ادامهٔ ساخت برنامه" : "اولین برنامه را بسازید"}
                  </button>
                </section>
              )}
              <p>
                با پاک کردن داده‌های مرورگر، برنامه‌های این دستگاه از دست
                می‌روند.
              </p>
              <div className="actions">
                <button disabled={!plans.length} onClick={backup}>
                  <Download />
                  پشتیبان‌گیری
                </button>
                <label className="file">
                  <Upload />
                  بازیابی
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      load(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </>
          )}
        </main>
        <footer className="wrap">
          <bdi>Z-VARZ</bdi>
          <span>{settings.footer}</span>
          <button
            onClick={() => {
              if (install?.prompt) {
                install.prompt();
                install = undefined;
              } else modal("install");
            }}
          >
            <Smartphone />
            نصب برنامه
          </button>
          <a href={base + "LICENSE.txt"}>مجوز</a>
        </footer>
        {kind === "filters" && (
          <Dialog title="فیلتر حرکات" close={close}>
            <label>
              عضله هدف
              <select
                value={muscle}
                onChange={(e) => {
                  filter(e.target.value);
                  more(24);
                }}
              >
                <option value="">همه عضلات</option>
                {muscles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="category-filter">
              دستهٔ حرکت
              <select
                value={category}
                onChange={(e) => {
                  selectCategory(e.target.value);
                  more(24);
                }}
              >
                <option value="">همه دسته‌ها</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <h3>تجهیزات</h3>
            <div className="options">
              {[{ id: "", title: "همه تجهیزات" }, ...equipment].map((c) => (
                <button
                  key={c.id}
                  aria-pressed={gear === c.id}
                  onClick={() => {
                    equip(c.id);
                    more(24);
                  }}
                >
                  {c.title}
                </button>
              ))}
            </div>
            <div className="actions sticky">
              <button className="primary" onClick={close}>
                نمایش {fa(results.length)} حرکت
              </button>
              <button onClick={clear}>پاک کردن همه</button>
            </div>
          </Dialog>
        )}
        {kind === "exercise" && focus && (
          <Dialog title={focus.title} close={close}>
            <div className="detail">
              <Art key={focus.id} x={focus} detail />
              <p dir="ltr" lang="en">
                {focus.name}
              </p>
              <dl>
                <dt>عضله هدف</dt>
                <dd>{m[focus.muscle]}</dd>
                <dt>دستهٔ حرکت</dt>
                <dd>{categoryNames[focus.category]}</dd>
                <dt>عضلات درگیر</dt>
                <dd>{focus.others.join("، ") || "ثبت نشده"}</dd>
                <dt>تجهیزات مورد نیاز</dt>
                <dd>{g[focus.gear]}</dd>
              </dl>
              {focus.steps[0] && (
                <p
                  className="exercise-summary"
                  dir={focus.reviewed ? "rtl" : "ltr"}
                  lang={focus.reviewed ? "fa" : "en"}
                >
                  {focus.steps[0]}
                </p>
              )}
              <h3>نحوه اجرای حرکت</h3>
              {!focus.reviewed && (
                <p>
                  ترجمهٔ فارسی در حال بازبینی است. مراحل اصلی به انگلیسی
                  آمده‌اند.
                </p>
              )}
              <ol
                dir={focus.reviewed ? "rtl" : "ltr"}
                lang={focus.reviewed ? "fa" : "en"}
              >
                {focus.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <div className="sticky">
                <button
                  className="primary"
                  onClick={() => {
                    add(focus);
                    close();
                  }}
                >
                  {picked ? <CheckCircle2 /> : <Plus />}
                  {picked ? "برداشتن از پیش‌نویس" : "افزودن به برنامه"}
                </button>
              </div>
            </div>
          </Dialog>
        )}
        {kind === "view" && selected && (
          <Dialog title={selected.title} close={close}>
            {selected.items.map((row, i) => (
              <button
                className="line"
                key={i}
                disabled={!index.has(row.exercise)}
                onClick={() => modal("exercise", row.exercise)}
              >
                {fa(i + 1)}. {index.get(row.exercise)?.title || unavailable}
                <small>
                  {fa(row.sets)} ست × {fa(row.reps)} تکرار
                </small>
                <ChevronLeft />
              </button>
            ))}
            <div className="actions sticky">
              {exportButton(selected)}
              <button onClick={() => duplicate(selected)}>
                <Copy />
                کپی در برنامه‌های من
              </button>
            </div>
          </Dialog>
        )}
        {kind === "export" && selected && (
          <Dialog title="دانلود تصویر برنامه" close={close}>
            <Preview p={selected} index={index} />
          </Dialog>
        )}
        {kind === "install" && (
          <Dialog title="نصب Z-VARZ" close={close}>
            <p>
              در مرورگرهایی که نصب را پشتیبانی می‌کنند، از منوی مرورگر «نصب
              برنامه» را بزنید. در آیفون، در سافاری روی اشتراک‌گذاری و سپس
              «افزودن به صفحهٔ اصلی» بزنید.
            </p>
          </Dialog>
        )}
        <div role="status">{message}</div>
      </>
    );
  }
  root.render(<App />);
}
boot().catch(() =>
  root.render(
    <main>
      <p>بارگذاری انجام نشد. اتصال اینترنت را بررسی کنید.</p>
      <button onClick={() => location.reload()}>تلاش دوباره</button>
    </main>,
  ),
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register(base + "sw.js", { scope: base })
    .catch(() => console.warn("آماده‌سازی آفلاین انجام نشد."));
