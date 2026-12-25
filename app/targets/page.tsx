"use client";

import { useEffect, useState, type FormEvent } from "react";

type Target = {
  id: string;
  title: string;
  description: string | null;
  deadline: string; // "YYYY-MM-DD"
  is_completed: boolean;
};

type Draft = { title: string; description: string; deadline: string };
type Mode = "all" | "today" | "date";
type Sheet = { mode: "add" } | { mode: "edit"; id: string } | null;

const API = "/api/targets";
const EMPTY_DRAFT: Draft = { title: "", description: "", deadline: "" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function formatDeadline(s: string): string {
  const [y, m, d] = s.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

function listUrl(completed: boolean, day: string): string {
  const p = new URLSearchParams({ completed: String(completed) });
  if (day) p.set("date", day);
  return `${API}?${p.toString()}`;
}

/* ---------- API ---------- */

async function fetchList(completed: boolean, day: string): Promise<Target[]> {
  const res = await fetch(listUrl(completed, day), { cache: "no-store" });
  if (!res.ok) throw new Error(`GET failed (${res.status})`);
  return res.json();
}

async function loadTargets(day: string) {
  const [pending, done] = await Promise.all([fetchList(false, day), fetchList(true, day)]);
  return { pending, done };
}

async function createTarget(draft: Draft) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  });
  if (!res.ok) throw new Error(`POST failed (${res.status})`);
}

async function updateTarget(id: string, draft: Draft) {
  const res = await fetch(`${API}?id=${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  });
  if (!res.ok) throw new Error(`PUT failed (${res.status})`);
}

async function setCompleted(id: string, completed: boolean) {
  const res = await fetch(API, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, completed }),
  });
  if (!res.ok) throw new Error(`PATCH failed (${res.status})`);
}

async function deleteTarget(id: string) {
  const res = await fetch(`${API}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`DELETE failed (${res.status})`);
}

/* ---------- component ---------- */

export default function TargetsSection() {
  const [mode, setMode] = useState<Mode>("all");
  const [pickedDay, setPickedDay] = useState("");
  const [result, setResult] = useState<{ day: string; pending: Target[]; done: Target[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const day = mode === "all" ? "" : pickedDay;
  const loading = result === null || result.day !== day;

  useEffect(() => {
    let cancelled = false;
    loadTargets(day)
      .then((r) => {
        if (cancelled) return;
        setResult({ day, ...r });
        setError(null);
      })
      .catch((err) => {
        console.error(err);
        if (cancelled) return;
        setResult({ day, pending: [], done: [] });
        setError("Couldn't load targets. Check your connection.");
      });
    return () => {
      cancelled = true;
    };
  }, [day]);

  async function reload() {
    try {
      const r = await loadTargets(day);
      setResult({ day, ...r });
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Couldn't refresh targets.");
    }
  }

  async function toggle(t: Target) {
    setBusyId(t.id);
    setError(null);
    try {
      await setCompleted(t.id, !t.is_completed);
      await reload();
    } catch (err) {
      console.error(err);
      setError("Couldn't update that target. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  function openAdd() {
    setDraft({ ...EMPTY_DRAFT, deadline: day || todayIST() });
    setFormError(null);
    setSheet({ mode: "add" });
  }

  function openEdit(t: Target) {
    setDraft({ title: t.title, description: t.description ?? "", deadline: t.deadline });
    setFormError(null);
    setSheet({ mode: "edit", id: t.id });
  }

  function closeSheet() {
    if (!saving) setSheet(null);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const payload: Draft = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      deadline: draft.deadline,
    };

    if (!payload.title || !payload.deadline) {
      setFormError("Title and deadline are required.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (sheet?.mode === "edit") {
        await updateTarget(sheet.id, payload);
      } else {
        await createTarget(payload);
      }
      setSheet(null);
      await reload();
    } catch (err) {
      console.error(err);
      setFormError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(t: Target) {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    setBusyId(t.id);
    try {
      await deleteTarget(t.id);
      await reload();
    } catch (err) {
      console.error(err);
      setError("Couldn't delete. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  function chooseToday() {
    setPickedDay(todayIST());
    setMode("today");
  }

  const pending = result?.pending ?? [];
  const done = result?.done ?? [];
  const total = pending.length + done.length;
  const percent = total === 0 ? 0 : Math.round((done.length / total) * 100);

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition active:scale-95 ${
      active ? "bg-pink-500 text-white shadow-md shadow-pink-500/30" : "bg-slate-800 text-slate-300"
    }`;

  return (
    <section className="mx-auto w-full max-w-md px-4 pb-10 pt-2 text-slate-100">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold">Targets</h2>
          <p className="text-xs text-slate-400">
            {pending.length} pending · {done.length} completed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-pink-500/15 px-3 py-1 text-xs font-semibold text-pink-400">
            {percent}%
          </span>
          <button
            type="button"
            onClick={openAdd}
            className="h-10 rounded-full bg-pink-500 px-4 text-sm font-semibold text-white shadow-md shadow-pink-500/30 active:scale-95"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Day filter: scrolls sideways on small screens */}
      <div className="mb-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" className={pill(mode === "all")} onClick={() => setMode("all")}>
          All days
        </button>
        <button type="button" className={pill(mode === "today")} onClick={chooseToday}>
          Today
        </button>
        <label
          className={`relative shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${
            mode === "date" ? "bg-pink-500 text-white" : "bg-slate-800 text-slate-300"
          }`}
        >
          {mode === "date" && pickedDay ? formatDeadline(pickedDay) : "Pick date"}
          <input
            type="date"
            value={mode === "date" ? pickedDay : ""}
            onChange={(e) => {
              if (!e.target.value) return;
              setPickedDay(e.target.value);
              setMode("date");
            }}
            aria-label="Pick a day"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      </div>

      {error && (
        <p className="mb-3 rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</p>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-400">Loading targets…</p>
      ) : total === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
          {mode === "all" ? "No targets yet" : "No targets for this day"}
        </p>
      ) : (
        <>
          {pending.length > 0 && (
            <ul className="flex flex-col gap-3">
              {pending.map((t) => (
                <TargetCard
                  key={t.id}
                  target={t}
                  busy={busyId === t.id}
                  onToggle={() => toggle(t)}
                  onEdit={() => openEdit(t)}
                  onDelete={() => handleDelete(t)}
                />
              ))}
            </ul>
          )}

          {pending.length === 0 && done.length > 0 && (
            <p className="mb-3 rounded-2xl bg-emerald-500/10 p-3 text-center text-sm text-emerald-400">
              All targets done for this view
            </p>
          )}

          {done.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Completed ({done.length})
              </p>
              <ul className="flex flex-col gap-3">
                {done.map((t) => (
                  <TargetCard
                    key={t.id}
                    target={t}
                    busy={busyId === t.id}
                    onToggle={() => toggle(t)}
                    onEdit={() => openEdit(t)}
                    onDelete={() => handleDelete(t)}
                  />
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* Bottom sheet for add / edit */}
      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={closeSheet}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl border-t border-slate-700 bg-slate-900 p-5 pb-8"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-700" />
            <h3 className="text-lg font-bold">{sheet.mode === "edit" ? "Edit target" : "Add target"}</h3>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Title
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Communication preparation"
                className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Deadline
              <input
                type="date"
                value={draft.deadline}
                onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Description
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Optional details"
                className="resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            {formError && <p className="text-xs text-red-400">{formError}</p>}

            <div className="mt-1 flex gap-3">
              <button
                type="button"
                onClick={closeSheet}
                disabled={saving}
                className="h-12 flex-1 rounded-xl bg-slate-800 text-sm font-semibold text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-500 text-sm font-semibold text-white shadow-md shadow-pink-500/30 disabled:opacity-70"
              >
                {saving && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function TargetCard({
  target,
  busy,
  onToggle,
  onEdit,
  onDelete,
}: {
  target: Target;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = target.is_completed;

  return (
    <li
      className={`rounded-2xl border p-4 transition ${
        done ? "border-slate-800 bg-slate-950/50 opacity-70" : "border-slate-700 bg-slate-900"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          aria-label={done ? `Mark ${target.title} as not completed` : `Mark ${target.title} as completed`}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 disabled:opacity-60 ${
            done
              ? "border-pink-500 bg-pink-500 text-white shadow-md shadow-pink-500/30"
              : "border-slate-600 text-transparent"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12l5 5L20 7" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <h3 className={`text-base font-semibold ${done ? "text-slate-500 line-through" : "text-slate-100"}`}>
            {target.title}
          </h3>
          {target.description && (
            <p className={`mt-1 text-sm leading-relaxed ${done ? "text-slate-600 line-through" : "text-slate-400"}`}>
              {target.description}
            </p>
          )}
          <span className="mt-2 inline-block rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
            Due {formatDeadline(target.deadline)}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEdit}
          disabled={busy}
          className="h-10 rounded-xl bg-slate-800 text-sm font-semibold text-slate-200 active:scale-95 disabled:opacity-50"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="h-10 rounded-xl bg-red-500/15 text-sm font-semibold text-red-400 active:scale-95 disabled:opacity-50"
        >
          {busy ? "Working…" : "Delete"}
        </button>
      </div>
    </li>
  );
}