"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Row = {
  wake_up_time: string | null;
  meditation_seconds: number | null;
  sleep_time: string | null;
  water_ml: number | null;
  reading_books: number | null;
};

type HabitId = "wake-up" | "meditation" | "bedtime" | "water" | "reading";

type Habit = {
  id: HabitId;
  label: string;
  hint: string;
  href: string;
  value: string; // what the input box shows
};

const DEFAULT_ROW: Row = {
  wake_up_time: "00:00",
  meditation_seconds: 0,
  sleep_time: "00:00",
  water_ml: 0,
  reading_books: 0,
};

const HABIT_META: { id: HabitId; label: string; hint: string; href: string }[] = [
  { id: "wake-up", label: "Wake-up", hint: "HH:mm", href: "/daily/wake-up" },
  { id: "meditation", label: "Meditation", hint: "min:sec", href: "/daily/meditation" },
  { id: "bedtime", label: "Bedtime", hint: "HH:mm", href: "/daily/bedtime" },
  { id: "water", label: "Water", hint: "litres", href: "/daily/water" },
  { id: "reading", label: "Reading", hint: "books", href: "/daily/reading" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/* ---------- database row <-> display value ---------- */
// Accepts "5:35", "05:35:00" or "05:35:00.000" and returns "05:35", or null if invalid
function normalizeTime(v: string | null | undefined): string | null {
  if (typeof v !== "string" || !v.trim()) return null;

  const m = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(v.trim());

  if (!m) return null;

  return `${pad(Number(m[1]))}:${m[2]}`;
}

function rowToDisplay(row: Row, id: HabitId): string {
  switch (id) {
    case "wake-up":
      return normalizeTime(row.wake_up_time) ?? "00:00";

    case "bedtime":
      return normalizeTime(row.sleep_time) ?? "00:00";

    case "meditation": {
      const seconds = row.meditation_seconds ?? 0;
      return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
    }

    case "water":
      return ((row.water_ml ?? 0) / 1000).toFixed(2);

    case "reading":
      return String(row.reading_books ?? 0);
  }
}

// Returns the column and value to send, or null if the text is not valid yet
function displayToDb(id: HabitId, value: string): { column: keyof Row; value: string | number } | null {
  const v = value.trim();
  switch (id) {
    case "wake-up":
      return /^\d{1,2}:\d{2}$/.test(v) ? { column: "wake_up_time", value: v } : null;
    case "bedtime":
      return /^\d{1,2}:\d{2}$/.test(v) ? { column: "sleep_time", value: v } : null;
    case "meditation": {
      const m = /^(\d+):(\d{2})$/.exec(v);
      return m ? { column: "meditation_seconds", value: Number(m[1]) * 60 + Number(m[2]) } : null;
    }
    case "water":
      return /^\d+(\.\d+)?$/.test(v)
        ? { column: "water_ml", value: Math.round(Number(v) * 1000) }
        : null;
    case "reading":
      return /^\d+$/.test(v) ? { column: "reading_books", value: Number(v) } : null;
  }
}

/* ---------- +/- logic ---------- */

function stepValue(id: HabitId, value: string, direction: number): string {
  if (id === "wake-up" || id === "bedtime") {
    const m = /^(\d{1,2}):(\d{2})$/.exec(value);
    if (!m) return value;
    const total = Number(m[1]) * 60 + Number(m[2]) + direction * 5;
    const n = ((total % 1440) + 1440) % 1440;
    return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
  }
  if (id === "meditation") {
    const m = /^(\d+):(\d{2})$/.exec(value);
    if (!m) return value;
    const total = Math.max(0, Number(m[1]) * 60 + Number(m[2]) + direction * 10);
    return `${Math.floor(total / 60)}:${pad(total % 60)}`;
  }
  if (id === "water") {
    const n = Number(value);
    if (Number.isNaN(n)) return value;
    return Math.max(0, n + direction * 0.1).toFixed(2);
  }
  const n = Number(value);
  if (Number.isNaN(n)) return value;
  return String(Math.max(0, Math.round(n) + direction));
}

/* ---------- API ---------- */

// GET /api/dashboard -> today's row, or null. Handles an empty body safely.
async function getToday(): Promise<Partial<Row> | null> {
  const res = await fetch("/api/dashboard", { cache: "no-store" });
  if (!res.ok) throw new Error(`GET failed (${res.status})`);
  const text = await res.text();
  return text ? (JSON.parse(text) as Partial<Row> | null) : null;
}

// PUT /api/dashboard with only the columns to set
async function putDashboard(body: Partial<Row>) {
  const res = await fetch("/api/dashboard", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PUT failed (${res.status})`);
}

/* ---------- component ---------- */

const buildHabits = (row: Row): Habit[] =>
  HABIT_META.map((m) => ({ ...m, value: rowToDisplay(row, m.id) }));

export default function HabitsSection() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [habits, setHabits] = useState<Habit[]>(() => buildHabits(DEFAULT_ROW));
  const [savedValues, setSavedValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(buildHabits(DEFAULT_ROW).map((h) => [h.id, h.value]))
  );
  const [savingId, setSavingId] = useState<HabitId | null>(null);
  const [saveErrorId, setSaveErrorId] = useState<HabitId | null>(null);

  // On open: GET today's row. If it is null, create it with the defaults.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      let row: Row = DEFAULT_ROW;
      let loadMessage: string | null = null;

      try {
        const data = await getToday();
        if (data === null) {
          await putDashboard(DEFAULT_ROW);
        } else {
          row = { ...DEFAULT_ROW, ...data };
        }
      } catch (err) {
        console.error(err);
        loadMessage = "Couldn't load today's data. Showing defaults.";
      }

      if (cancelled) return;
      const loaded = buildHabits(row);
      setHabits(loaded);
      setSavedValues(Object.fromEntries(loaded.map((h) => [h.id, h.value])));
      setLoadError(loadMessage);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateValue(id: HabitId, value: string) {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, value } : h)));
    setSaveErrorId(null);
  }

  async function handleSave(habit: Habit) {
    const payload = displayToDb(habit.id, habit.value);
    if (!payload) {
      setSaveErrorId(habit.id);
      return;
    }

    setSavingId(habit.id);
    setSaveErrorId(null);
    try {
      await putDashboard({ [payload.column]: payload.value } as Partial<Row>);
      setSavedValues((prev) => ({ ...prev, [habit.id]: habit.value }));
    } catch (err) {
      console.error(err);
      setSaveErrorId(habit.id);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-400">Loading today&apos;s goals…</p>;
  }

  return (
    <>
      {loadError && <p className="mb-2 text-xs text-amber-400">{loadError}</p>}

      {saveErrorId && (
        <p className="mb-2 text-xs text-red-400 pt-20">
          Couldn&apos;t save {habits.find((h) => h.id === saveErrorId)?.label}. Check the value and try again.
        </p>
      )}

      <ul className="flex flex-col gap-2.5 my-20">
        {habits.map((habit) => {
          const changed = habit.value !== savedValues[habit.id];
          const saving = savingId === habit.id;

          return (
            <li
              key={habit.id}
              className="flex items-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-800/60 p-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[15px] font-semibold text-slate-100">{habit.label}</span>
                <span className="text-[11px] text-slate-400">{habit.hint}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateValue(habit.id, stepValue(habit.id, habit.value, -1))}
                  aria-label={`Decrease ${habit.label}`}
                  className="h-8 w-8 rounded-full border border-slate-600 bg-slate-700 text-lg leading-none text-slate-100 active:scale-95"
                >
                  −
                </button>

                <input
                  value={habit.value}
                  onChange={(e) => updateValue(habit.id, e.target.value)}
                  aria-label={`Edit ${habit.label}`}
                  className="h-8 w-16 rounded-full border border-slate-600 bg-slate-900 text-center text-sm font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
                />

                <button
                  type="button"
                  onClick={() => updateValue(habit.id, stepValue(habit.id, habit.value, 1))}
                  aria-label={`Increase ${habit.label}`}
                  className="h-8 w-8 rounded-full border border-slate-600 bg-slate-700 text-lg leading-none text-slate-100 active:scale-95"
                >
                  +
                </button>
              </div>

              {changed ? (
                <button
                  type="button"
                  onClick={() => handleSave(habit)}
                  disabled={saving}
                  aria-label={`Save ${habit.label}`}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pink-500 text-white shadow-md shadow-pink-500/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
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
              ) : (
                <Link
                  href={habit.href}
                  aria-label={`Open ${habit.label} details`}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-700 text-slate-300"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                    <circle cx="3.5" cy="9" r="1.6" />
                    <circle cx="9" cy="9" r="1.6" />
                    <circle cx="14.5" cy="9" r="1.6" />
                  </svg>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}