"use client";

import { useEffect, useState } from "react";

type Learning = {
  id: string;
  type: string;
  title: string;
  hours: string; // "HH:mm"
  description: string;
};

type Draft = Omit<Learning, "id">;

const EMPTY_DRAFT: Draft = { type: "", title: "", hours: "01:00", description: "" };
const API = "/api/learning";

/* ---------- helpers ---------- */

function parseMinutes(hours: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(hours);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

/* ---------- API ---------- */

// GET /api/learning -> list of entries. Empty body or null means no entries.
async function getLearning(): Promise<Learning[]> {
  const res = await fetch(API, { cache: "no-store" });
  if (!res.ok) throw new Error(`GET failed (${res.status})`);
  const text = await res.text();
  if (!text) return [];
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

// POST /api/learning  body: { type, title, hours, description }
async function createLearning(draft: Draft) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  });
  if (!res.ok) throw new Error(`POST failed (${res.status})`);
}

// PUT /api/learning?id=...  body: { type, title, hours, description }

async function updateLearning(id: string, draft: Draft) {
  const res = await fetch("http://localhost:3000/api/learning", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: id,
      ...draft,
    }),
  });

  const result = await res.json();

  if (!res.ok) {
    console.error("Learning PUT error:", result);
    throw new Error(
      result.error || `PUT failed (${res.status})`
    );
  }

  return result;
}


// DELETE /api/learning?id=...
async function deleteLearning(id: string) {
  const res = await fetch(`${API}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`DELETE failed (${res.status})`);
}

/* ---------- component ---------- */

type SheetState = { mode: "add" } | { mode: "edit"; id: string } | null;

export default function LearningSection() {
  const [items, setItems] = useState<Learning[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sheet, setSheet] = useState<SheetState>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    try {
      setItems(await getLearning());
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Couldn't load your learning entries.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    getLearning()
      .then((list) => {
        if (cancelled) return;
        setItems(list);
        setError(null);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setError("Couldn't load your learning entries.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function openAdd() {
    setDraft(EMPTY_DRAFT);
    setFormError(null);
    setSheet({ mode: "add" });
  }

  function openEdit(item: Learning) {
    setDraft({ type: item.type, title: item.title, hours: item.hours, description: item.description });
    setFormError(null);
    setSheet({ mode: "edit", id: item.id });
  }

  function closeSheet() {
    if (!saving) setSheet(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Draft = {
      type: draft.type.trim(),
      title: draft.title.trim(),
      hours: draft.hours,
      description: draft.description.trim(),
    };

    if (!payload.title || !payload.type) {
      setFormError("Type and title are required.");
      return;
    }
    if (parseMinutes(payload.hours) === 0) {
      setFormError("Pick a time greater than 0.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (sheet?.mode === "edit") {
        await updateLearning(sheet.id, payload);
      } else {
        await createLearning(payload);
      }
      setSheet(null);
      await refresh();
    } catch (err) {
      console.error(err);
      setFormError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this entry?")) return;
    setBusyId(id);
    try {
      await deleteLearning(id);
      await refresh();
    } catch (err) {
      console.error(err);
      setError("Couldn't delete. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const total = items.reduce((sum, i) => sum + parseMinutes(i.hours), 0);

  return (
    <section className=" my-20 rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-800/80 to-slate-900 p-5 shadow-xl shadow-black/30">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Learning</h2>
          <p className="text-xs text-slate-400">Total today: {formatMinutes(total)}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="rounded-full bg-pink-500 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-pink-500/30 active:scale-95"
        >
          + Add
        </button>
      </div>

      {error && <p className="mb-3 text-xs text-red-400">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-400">Loading your learning…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
          No work added
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-2xl border border-slate-700/70 bg-slate-950/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-pink-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-pink-400">
                    {item.type}
                  </span>
                  <h3 className="mt-1.5 truncate text-sm font-semibold text-slate-100">{item.title}</h3>
                </div>
                <span className="shrink-0 text-sm font-bold tabular-nums text-slate-100">
                  {formatMinutes(parseMinutes(item.hours))}
                </span>
              </div>

              {item.description && (
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.description}</p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  disabled={busyId === item.id}
                  className="flex-1 rounded-xl bg-slate-800 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 active:scale-95 disabled:opacity-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  disabled={busyId === item.id}
                  className="flex-1 rounded-xl bg-red-500/15 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/25 active:scale-95 disabled:opacity-50"
                >
                  {busyId === item.id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={closeSheet}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-t-3xl border-t border-slate-700 bg-slate-900 p-5 pb-8"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-700" />
            <h3 className="text-base font-bold text-slate-100">
              {sheet.mode === "edit" ? "Edit learning" : "Add learning"}
            </h3>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Type
              <input
                value={draft.type}
                onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                placeholder="e.g. gate, software"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Title
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. communication"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Time spent
              <input
                type="time"
                value={draft.hours}
                onChange={(e) => setDraft({ ...draft, hours: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Description
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="What did you do?"
                className="resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            {formError && <p className="text-xs text-red-400">{formError}</p>}

            <div className="mt-1 flex gap-3">
              <button
                type="button"
                onClick={closeSheet}
                disabled={saving}
                className="flex-1 rounded-xl bg-slate-800 py-3 text-sm font-semibold text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-pink-500 py-3 text-sm font-semibold text-white shadow-md shadow-pink-500/30 disabled:opacity-70"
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