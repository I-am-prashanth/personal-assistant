import type { Dashboard } from "./types";

// Shown until your backend responds (or if it is unreachable)
export const FALLBACK: Dashboard = {
  habits: [
    { id: "wake-up", label: "Wake-up", hint: "HH:mm", value: "05:30", href: "/daily/wake-up" },
    { id: "meditation", label: "Meditation", hint: "min:sec", value: "4:20", href: "/daily/meditation" },
    { id: "bedtime", label: "Bedtime", hint: "HH:mm", value: "23:30", href: "/daily/bedtime" },
    { id: "water", label: "Water", hint: "litres", value: "1.25", href: "/daily/water" },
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
