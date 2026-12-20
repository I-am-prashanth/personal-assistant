

import { Dashboard, LearningEntry, NewLearningEntry } from "./types";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${url} failed (${res.status})`);
  return res.json() as Promise<T>;
}

// GET  /api/dashboard  ->  { habits, sports, food, learning }
export const fetchDashboard = () => api<Dashboard>("/api/dashboard");

// PUT  /api/habits/:id  body { value }
export const saveHabit = (id: string, value: string) =>
  api<{ ok: true }>(`/api/habits/${id}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });

// PUT  /api/counters/:key  body { value }
export const saveCounter = (key: string, value: number) =>
  api<{ ok: true }>(`/api/counters/${key}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });

// POST /api/learning  body { subject, minutes, note }  ->  saved entry with id
export const createLearning = (entry: NewLearningEntry) =>
  api<LearningEntry>("/api/learning", {
    method: "POST",
    body: JSON.stringify(entry),
  });
