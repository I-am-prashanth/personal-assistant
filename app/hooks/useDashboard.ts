"use client";

import { saveHabit } from "@/lib/api";
import { createLearning, FALLBACK, fetchDashboard, saveCounter } from "@/lib/dashboard";
import { isValidHabitValue } from "@/lib/habits";
import { CounterGroup, NewLearningEntry } from "@/lib/types";
import { Dashboard } from "@/types/dashboard";
import { useCallback, useEffect, useRef, useState } from "react";


const SAVE_DELAY = 600; // ms after the last tap
const SAVE_ERROR = "Couldn't save. Check your connection.";

export function useDashboard() {
  const [data, setData] = useState<Dashboard>(FALLBACK);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    let cancelled = false;
    fetchDashboard()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) setError("Can't reach the server. Showing local data.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Debounced save: only the last change within SAVE_DELAY is sent. */
  const scheduleSave = useCallback((key: string, task: () => Promise<unknown>) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(() => {
      task().catch(() => setError(SAVE_ERROR));
    }, SAVE_DELAY);
  }, []);

  const changeHabit = useCallback(
    (id: string, value: string) => {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, value } : h)),
      }));
      // don't save half-typed values like "0:"
      if (isValidHabitValue(id, value)) {
        scheduleSave(`habit-${id}`, () => saveHabit(id, value));
      }
    },
    [scheduleSave]
  );

  const changeCounter = useCallback(
    (group: CounterGroup, key: string, delta: number) => {
      const current = data[group].find((c) => c.key === key);
      if (!current) return;
      const next = Math.max(0, current.value + delta);

      setData((prev) => ({
        ...prev,
        [group]: prev[group].map((c) => (c.key === key ? { ...c, value: next } : c)),
      }));
      scheduleSave(`counter-${key}`, () => saveCounter(key, next));
    },
    [data, scheduleSave]
  );

  const addLearning = useCallback(async (entry: NewLearningEntry) => {
    try {
      const created = await createLearning(entry);
      setData((prev) => ({ ...prev, learning: [...prev.learning, created] }));
    } catch {
      // keep it visible locally even if the save failed
      setData((prev) => ({
        ...prev,
        learning: [...prev.learning, { ...entry, id: `local-${Date.now()}` }],
      }));
      setError("Couldn't save the entry. Check your connection.");
    }
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  return { data, error, dismissError, changeHabit, changeCounter, addLearning };
}
