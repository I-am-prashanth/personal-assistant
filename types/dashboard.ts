
export type Habit = {
  id: string;
  label: string;
  value: string;
  href: string;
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

export type Dashboard = {
  habits: Habit[];
  sports: Counter[];
  food: Counter[];
  learning: LearningEntry[];
};
