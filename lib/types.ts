export type Habit = {
  id: string; // "wake-up" | "meditation" | "bedtime" | "water"
  label: string;
  hint: string; // small text under the label, e.g. "HH:mm"
  value: string;
  href: string; // page opened by the ••• button
};

export type Counter = {
  key: string;
  label: string;
  value: number;
  unit?: string;
  step: number;
};

export type LearningEntry = {
  id: string;
  subject: string;
  minutes: number;
  note: string;
};

export type NewLearningEntry = Omit<LearningEntry, "id">;

export type CounterGroup = "sports" | "food";

export type Dashboard = {
  habits: Habit[];
  sports: Counter[];
  food: Counter[];
  learning: LearningEntry[];
};
