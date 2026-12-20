"use client";

import { useEffect, useState } from "react";

type Row = {
  push_ups: number;
  pull_ups: number;
  plank_seconds: number;
  running_meters: number;
  squats: number;
};

type ExerciseId = "push-ups" | "pull-ups" | "plank" | "running" | "squats";

type Exercise = {
  id: ExerciseId;
  label: string;
  target: number; // fixed daily goal
  unit?: string;
  step: number; // how far one tap moves
  column: keyof Row; // database column
};

const DEFAULT_ROW: Row = {
  push_ups: 0,
  pull_ups: 0,
  plank_seconds: 0,
  running_meters: 0,
  squats: 0,
};

const EXERCISES: Exercise[] = [
  { id: "push-ups", label: "Push Ups", target: 50, step: 1, column: "push_ups" },
  { id: "pull-ups", label: "Pull Ups", target: 20, step: 1, column: "pull_ups" },
  { id: "plank", label: "Plank", target: 100, unit: "sec", step: 10, column: "plank_seconds" },
  { id: "running", label: "Running", target: 2000, unit: "m", step: 100, column: "running_meters" },
  { id: "squats", label: "Squats", target: 100, step: 5, column: "squats" }, // confirm column name
];

/* ---------- API ---------- */

// GET /api/exercises -> today's row, or null
async function getExercises(): Promise<Partial<Row> | null> {
  const res = await fetch("/api/exercises", { cache: "no-store" });
  if (!res.ok) throw new Error(`GET failed (${res.status})`);
  const text = await res.text();
  return text ? (JSON.parse(text) as Partial<Row> | null) : null;
}

// PUT /api/exercises with only the columns to set
async function putExercises(body: Partial<Row>) {
  const res = await fetch("/api/exercises", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PUT failed (${res.status})`);
}

/* ---------- component ---------- */

type Props = {
  title?: string;
};

export default function CounterSection({ title = "Sports" }: Props) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [row, setRow] = useState<Row>(DEFAULT_ROW);
  const [values, setValues] = useState<Record<ExerciseId, number>>(() => toValues(DEFAULT_ROW));
  const [saved, setSaved] = useState<Record<ExerciseId, number>>(() => toValues(DEFAULT_ROW));
  const [savingId, setSavingId] = useState<ExerciseId | null>(null);
  const [saveErrorId, setSaveErrorId] = useState<ExerciseId | null>(null);

  // On open: GET today's row. If it is null, create it with all zeros.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      let loaded: Row = DEFAULT_ROW;
      let message: string | null = null;

      try {
        const data = await getExercises();
        if (data === null) {
          await putExercises(DEFAULT_ROW);
        } else {
          loaded = { ...DEFAULT_ROW, ...data };
        }
      } catch (err) {
        console.error(err);
        message = "Couldn't load today's exercises. Showing zeros.";
      }

      if (cancelled) return;
      setRow(loaded);
      setValues(toValues(loaded));
      setSaved(toValues(loaded));
      setLoadError(message);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function change(id: ExerciseId, direction: 1 | -1) {
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) return;
    setValues((prev) => ({ ...prev, [id]: Math.max(0, prev[id] + direction * ex.step) }));
    setSaveErrorId(null);
  }

  async function handleSave(ex: Exercise) {
    setSavingId(ex.id);
    setSaveErrorId(null);
    try {
      await putExercises({ [ex.column]: values[ex.id] } as Partial<Row>);
      setSaved((prev) => ({ ...prev, [ex.id]: values[ex.id] }));
    } catch (err) {
      console.error(err);
      setSaveErrorId(ex.id);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-400">Loading today&apos;s exercises…</p>;
  }

  const done = EXERCISES.filter((e) => values[e.id] >= e.target).length;

  return (
    <section className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-800/80 to-slate-900 p-5 shadow-xl shadow-black/30">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">{title}</h2>
          <p className="text-xs text-slate-400">
            {done} of {EXERCISES.length} goals reached
          </p>
        </div>
        <span className="rounded-full bg-pink-500/15 px-3 py-1 text-xs font-semibold text-pink-400">
          {Math.round((done / EXERCISES.length) * 100)}%
        </span>
      </div>

      {loadError && <p className="mb-3 text-xs text-amber-400">{loadError}</p>}

      {saveErrorId && (
        <p className="mb-3 text-xs text-red-400">
          Couldn&apos;t save {EXERCISES.find((e) => e.id === saveErrorId)?.label}. Try again.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        {EXERCISES.map((ex, i) => {
          const value = values[ex.id];
          const percent = Math.min(100, Math.round((value / ex.target) * 100));
          const reached = value >= ex.target;
          const changed = value !== saved[ex.id];
          const saving = savingId === ex.id;
          const lonely = EXERCISES.length % 2 === 1 && i === EXERCISES.length - 1;

          return (
            <div
              key={ex.id}
              className={`rounded-2xl border bg-slate-950/70 p-3 transition-colors ${
                reached ? "border-pink-500/50" : "border-slate-700/70"
              } ${lonely ? "col-span-2" : ""}`}
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {ex.label}
                </span>
                {reached && <span className="text-xs text-pink-400">✓</span>}
              </div>

              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-bold tabular-nums text-slate-100">{value}</span>
                {ex.unit && <span className="text-xs text-slate-400">{ex.unit}</span>}
                <span className="ml-auto text-[11px] text-slate-500">
                  / {ex.target}
                  {ex.unit}
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => change(ex.id, -1)}
                  disabled={value === 0 || saving}
                  aria-label={`Decrease ${ex.label}`}
                  className="h-9 flex-1 rounded-xl bg-slate-800 text-lg font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95 disabled:opacity-30"
                >
                  −
                </button>

                <button
                  type="button"
                  onClick={() => change(ex.id, 1)}
                  disabled={saving}
                  aria-label={`Increase ${ex.label}`}
                  className="h-9 flex-1 rounded-xl bg-pink-500 text-lg font-semibold text-white shadow-md shadow-pink-500/30 transition hover:bg-pink-400 active:scale-95 disabled:opacity-30"
                >
                  +
                </button>

                {changed && (
                  <button
                    type="button"
                    onClick={() => handleSave(ex)}
                    disabled={saving}
                    aria-label={`Save ${ex.label}`}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white shadow-md shadow-emerald-500/30 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {saving ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// Converts a database row into the per-exercise values shown in the UI
function toValues(row: Row): Record<ExerciseId, number> {
  return {
    "push-ups": row.push_ups,
    "pull-ups": row.pull_ups,
    plank: row.plank_seconds,
    running: row.running_meters,
    squats: row.squats,
  };
}