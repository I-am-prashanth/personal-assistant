const pad = (n: number) => String(n).padStart(2, "0");

/** True if the text is a complete, valid value for this habit. */
export function isValidHabitValue(id: string, value: string): boolean {
  switch (id) {
    case "wake-up":
    case "bedtime": {
      const m = /^(\d{1,2}):(\d{2})$/.exec(value);
      return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
    }
    case "meditation": {
      const m = /^(\d+):(\d{2})$/.exec(value);
      return !!m && Number(m[2]) < 60;
    }
    case "water":
      return /^\d+(\.\d+)?$/.test(value);
    default:
      return true;
  }
}

/** Used by the − / + buttons. direction is -1 or 1. */
export function changeHabitValue(id: string, value: string, direction: number): string {
  if (!isValidHabitValue(id, value)) return value; // half-typed text: leave it alone

  if (id === "wake-up" || id === "bedtime") {
    const [hours, minutes] = value.split(":").map(Number);
    const total = hours * 60 + minutes + direction * 5;
    const normalized = ((total % 1440) + 1440) % 1440;
    return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
  }

  if (id === "meditation") {
    const [minutes, seconds] = value.split(":").map(Number);
    const total = Math.max(0, minutes * 60 + seconds + direction * 10);
    return `${Math.floor(total / 60)}:${pad(total % 60)}`;
  }

  if (id === "water") {
    return Math.max(0, Number(value) + direction * 0.1).toFixed(2);
  }

  return value;
}
