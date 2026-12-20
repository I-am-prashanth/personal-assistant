
import type { Dashboard, LearningEntry } from "@/types/dashboard";

async function api<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!res.ok) {
    throw new Error(`${init?.method ?? "GET"} ${url} failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export const fetchDashboard = () =>
  api<Dashboard>("/api/dashboard");

export const saveCounter = (key: string, value: number) =>
  api<{ ok: true }>(`/api/counters/${key}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });

export const createLearning = (
  entry: Omit<LearningEntry, "id">
) =>
  api<LearningEntry>("/api/learning", {
    method: "POST",
    body: JSON.stringify(entry),
  });

export const FALLBACK: Dashboard = {
  habits: [
    { id: "wake", label: "Wake-up", value: "5:30 AM", href: "/daily/wake-up" },
    { id: "meditation", label: "Meditation", value: "4:20 min", href: "/daily/meditation" },
    { id: "bed", label: "Bedtime", value: "11:30 PM", href: "/daily/bedtime" },
    { id: "water", label: "Water", value: "1.25 L", href: "/daily/water" },
  ],

  sports: [
    { key: "pushups", label: "Push-ups", value: 0, step: 1 },
    { key: "pullups", label: "Pull-ups", value: 0, step: 1 },
    { key: "plank", label: "Plank", value: 0, unit: "sec", step: 10 },
    { key: "running", label: "Running", value: 0, unit: "km", step: 1 },
    { key: "squats", label: "Squats", value: 0, step: 5 },
  ],

  food: [
    { key: "calories", label: "Calories", value: 0, unit: "kcal", step: 50 },
    { key: "protein", label: "Protein", value: 0, unit: "g", step: 5 },
    { key: "carbs", label: "Carbs", value: 0, unit: "g", step: 10 },
  ],

  learning: [
    { id: "1", subject: "Software", minutes: 150, note: "Learned ML and did some simple project" },
    { id: "2", subject: "GATE", minutes: 210, note: "Solved PYQ on SS" },
  ],
};

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;

  return `${m}m`;
}
