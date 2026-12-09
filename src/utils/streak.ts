/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

/** What the streak becomes when the user shows up on `today`. */
export function nextStreak(lastDay: string | null, count: number, today: Date): number {
  if (lastDay === dayKey(today)) return Math.max(count, 1);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  return lastDay === dayKey(yesterday) ? count + 1 : 1;
}
