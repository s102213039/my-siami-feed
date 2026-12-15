const LUNAR_NEW_YEAR = [
  "2024-02-10",
  "2025-01-29",
  "2026-02-17",
  "2027-02-06",
  "2028-01-26",
  "2029-02-13",
  "2030-02-03",
] as const;

export type HolidaySuggestion = {
  id: string;
  theme: "christmas" | "lunar";
  label: string;
};

export function taipeiDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dayDistance(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function holidaySuggestion(date = new Date()): HolidaySuggestion | null {
  const today = taipeiDateKey(date);
  const [year, month] = today.split("-");
  if (month === "12") {
    return { id: `${year}-christmas`, theme: "christmas", label: "聖誕午夜" };
  }

  for (const newYear of LUNAR_NEW_YEAR) {
    const distance = dayDistance(newYear, today);
    if (distance >= -7 && distance <= 7) {
      return { id: `${newYear.slice(0, 4)}-lunar`, theme: "lunar", label: "農曆新年" };
    }
  }
  return null;
}
