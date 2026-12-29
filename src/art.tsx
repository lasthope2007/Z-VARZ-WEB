import { Activity, LayoutGrid } from "lucide-react";
import { useState } from "react";
import type { Exercise } from "./model";
const shapes: Record<string, string> = {
  pectorals: "M49 32Q35 26 26 35L29 46Q40 51 49 45Z",
  delts: "M36 23Q17 23 16 43L27 40Q29 28 36 23Z",
  biceps: "M25 42Q28 52 17 61L13 57 16 45Z",
  triceps: "M23 41 22 54 14 62 12 55 15 42Z",
  lats: "M28 34 47 42 46 69 35 59Z",
  "upper-back": "M48 18 26 30 47 53Z",
  traps: "M49 14 28 26 49 39Z",
  forearms: "M12 61 19 64 9 86 3 84Z",
  abs: "M48 49 38 50 39 73 48 78Z",
  "serratus-anterior": "M30 46 38 49 35 60Z",
  spine: "M48 43 41 62 42 75 48 76Z",
  "levator-scapulae": "M39 10H49V27L34 23Z",
  glutes: "M33 10Q50 3 49 28Q42 35 29 28Z",
  quads: "M30 18Q44 21 47 32L41 58Q27 50 30 18Z",
  hamstrings: "M30 32 47 35 41 58 34 54Z",
  calves: "M33 62 41 63Q45 74 35 90Q28 77 33 62Z",
  adductors: "M48 24 40 32 42 53 49 36Z",
  abductors: "M33 10 39 12 32 44 28 29Z",
};
export function Anatomy({ id }: { id: string }) {
  const leg = [
    "glutes",
    "quads",
    "calves",
    "hamstrings",
    "adductors",
    "abductors",
  ].includes(id);
  if (!id) return <LayoutGrid />;
  if (!shapes[id]) return <Activity />;
  const rear = ["lats", "triceps", "traps", "upper-back", "spine"].includes(id);
  return (
    <svg viewBox={leg ? "12 0 76 100" : "0 0 100 92"} aria-hidden="true">
      {[false, true].map((f) => (
        <g
          key={String(f)}
          transform={f ? "translate(100 0) scale(-1 1)" : ""}
          stroke="#244d49"
          strokeWidth="2"
          strokeLinejoin="round"
          fill="#e1eae5"
        >
          <path
            d={
              leg
                ? "M50 6H34Q22 26 33 55L31 64Q26 73 34 90L31 97H39L42 83Q46 73 43 61L48 35 50 29"
                : "M50 9H40L39 18 22 25Q15 29 14 43L10 58Q4 64 2 85L9 88 20 65 28 49 33 64 30 79 50 86"
            }
          />
          <path
            fill="none"
            strokeWidth="1.5"
            d={
              leg
                ? "M34 59 40 61M32 29 42 50 40 37M33 15 46 24"
                : "M16 43 25 40 34 26M12 59 18 63M34 59 39 67 37 74M38 26 49 29" +
                  (rear
                    ? "M27 33 47 48 45 63"
                    : "M29 45Q39 50 48 45M41 54H49M41 61H49")
            }
          />
          <path
            d={shapes[id]}
            fill="#13ab94"
            stroke="#08665b"
            strokeWidth="1.5"
          />
        </g>
      ))}
    </svg>
  );
}
export function Art({ x, detail = false }: { x: Exercise; detail?: boolean }) {
  const [failed, set] = useState(false);
  const [play, setPlay] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const demo = detail ? x.sourceDemo || x.demo : undefined;
  const path = (play && demo) || x.photo;
  const source = path && path === x.sourceDemo;
  const visible = path && !failed;
  return (
    <>
      <div className="art" aria-hidden={detail ? undefined : true}>
        {visible ? (
          <img
            className={source ? "exercise-gif" : undefined}
            src={import.meta.env.BASE_URL + path.slice(1)}
            onError={() => set(true)}
            loading="lazy"
            decoding="async"
            width={source ? 180 : undefined}
            height={source ? 180 : undefined}
            alt={
              detail
                ? (demo === path ? "نمایش حرکت " : "تصویر حرکت ") + x.title
                : ""
            }
          />
        ) : x.art >= 0 ? (
          <div
            className="pose"
            style={{
              backgroundPosition:
                (x.art % 3) * 50 +
                "% " +
                (Math.floor(x.art / 3) * 100) / 3 +
                "%",
            }}
          />
        ) : (
          <Anatomy id={x.muscle} />
        )}
      </div>
      {detail && (
        <div className="demo-controls">
          {visible && (
            <small>
              <bdi>{source ? x.attribution : x.credit}</bdi>
            </small>
          )}
          {demo && (
            <button
              className="soft"
              onClick={() => {
                if (failed) {
                  set(false);
                  setPlay(true);
                } else setPlay(!play);
              }}
            >
              {failed
                ? "تلاش دوباره برای نمایش حرکت"
                : play
                  ? "توقف نمایش حرکت"
                  : "پخش نمایش حرکت"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
