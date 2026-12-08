import { newYorkDate } from "./flexible-booking.ts";

type ScheduledEntry = { id: string; status: string; booking_date: string; start_time: string };
type FinishedEntry = ScheduledEntry & { attempted_at?: string | null; activity_log?: { at: string }[] | null };

export function visibleScheduledBookings<T extends FinishedEntry>(items: T[], now = new Date()): T[] {
  const cutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(`${newYorkDate(now)}T12:00:00Z`);
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - 7);
  return items.filter((item) => {
    if (item.status === "pending") return true;
    const finishedAt = item.activity_log?.at(-1)?.at || item.attempted_at;
    const finishedMs = finishedAt ? Date.parse(finishedAt) : NaN;
    return Number.isFinite(finishedMs)
      ? finishedMs >= cutoff
      : item.booking_date >= cutoffDate.toISOString().slice(0, 10);
  });
}

// Upcoming work comes first; finished attempts follow with the most recent first.
export function sortScheduledBookings<T extends ScheduledEntry>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aPending = a.status === "pending";
    const bPending = b.status === "pending";
    if (aPending !== bPending) return aPending ? -1 : 1;
    const dateOrder = a.booking_date.localeCompare(b.booking_date);
    const timeOrder = (a.start_time.match(/(?:T|^)(\d{2}:\d{2})/)?.[1] || a.start_time)
      .localeCompare(b.start_time.match(/(?:T|^)(\d{2}:\d{2})/)?.[1] || b.start_time);
    return (aPending ? 1 : -1) * (dateOrder || timeOrder) || a.id.localeCompare(b.id);
  });
}
