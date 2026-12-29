export type Row = { exercise: string; sets: number; reps: number };
export type Plan = {
  id: string;
  title: string;
  items: Row[];
  description?: string;
  cover?: string;
};
export type Exercise = {
  id: string;
  title: string;
  name: string;
  terms: string;
  category: string;
  sourceDemo?: string;
  attribution?: string;
  steps: string[];
  reviewed: boolean;
  others: string[];
  gear: string;
  muscle: string;
  art: number;
  photo?: string;
  demo?: string;
  credit?: string;
};
export type Category = { id: string; title: string };
export type Data = {
  exercises: Exercise[];
  workouts: Plan[];
  muscles: Category[];
  categories: Category[];
  equipment: Category[];
  settings: {
    heading: string;
    placeholder: string;
    intro?: string;
    footer: string;
  };
};
export type Personal = { plans: Plan[]; draft?: Plan };
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const digits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
export const normalize = (s: string) =>
  digits(s)
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\u200c\u200dـ\u064b-\u065f.-]/g, "")
    .replaceAll("اسکوات", "اسکات");
export function matches(index: string, q: string) {
  return (
    normalize(q).length === 0 ||
    index.includes(normalize(q)) ||
    q
      .trim()
      .split(/\s+/)
      .every((word) => index.includes(normalize(word)))
  );
}
export const valid = (n: number) => Number.isInteger(n) && n >= 1 && n <= 999;
export function restore(raw: string): Plan[] {
  const pack = JSON.parse(raw);
  if (
    pack?.version !== 1 ||
    !Array.isArray(pack.plans) ||
    !pack.plans.length ||
    pack.plans.length > 1000
  )
    throw Error();
  return pack.plans.map((p: Plan) => {
    if (
      typeof p.title !== "string" ||
      !p.title.trim() ||
      p.title.length > 100 ||
      !Array.isArray(p.items) ||
      !p.items.length ||
      p.items.length > 2000
    )
      throw Error();
    return {
      id: crypto.randomUUID(),
      title: p.title,
      items: p.items.map(({ exercise, sets, reps }) => {
        if (
          typeof exercise !== "string" ||
          !/^\d{4}$/.test(exercise) ||
          !valid(sets) ||
          !valid(reps)
        )
          throw Error();
        return { exercise, sets, reps };
      }),
    };
  });
}
export const unavailable = "حرکت دیگر در دسترس نیست";
