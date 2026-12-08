import assert from "node:assert/strict";
import test from "node:test";
import { sortScheduledBookings, visibleScheduledBookings } from "../app/scheduled-bookings.ts";

test("queued bookings sort by date and time before recent history", () => {
  const items = [
    { id: "oct", status: "pending", booking_date: "2026-10-11", start_time: "14:00" },
    { id: "old-failure", status: "failed", booking_date: "2026-09-03", start_time: "07:00" },
    { id: "late", status: "pending", booking_date: "2026-09-14", start_time: "18:30:00" },
    { id: "early", status: "pending", booking_date: "2026-09-14", start_time: "2026-09-14T09:00:00-04:00" },
    { id: "recent-success", status: "success", booking_date: "2026-09-13", start_time: "12:00" },
  ];
  assert.deepEqual(sortScheduledBookings(items).map(x => x.id), ["early", "late", "oct", "recent-success", "old-failure"]);
  assert.equal(items[0].id, "oct");
});

test("history sorts newest time first and ties have a stable order", () => {
  const items = [
    { id: "b", status: "failed", booking_date: "2026-09-07", start_time: "08:00" },
    { id: "c", status: "success", booking_date: "2026-09-07", start_time: "10:00" },
    { id: "a", status: "failed", booking_date: "2026-09-07", start_time: "08:00" },
  ];
  assert.deepEqual(sortScheduledBookings(items).map(x => x.id), ["c", "a", "b"]);
});

test("finished auto-bookings disappear seven days after completion while pending work stays", () => {
  const now = new Date("2026-12-08T12:00:00Z");
  const base = { status: "success", booking_date: "2026-11-01", start_time: "12:00" };
  const items = [
    { ...base, id: "pending", status: "pending", attempted_at: "2026-11-01T12:00:00Z" },
    { ...base, id: "recent-fixed", attempted_at: "2026-12-07T12:00:00Z" },
    { ...base, id: "exactly-seven-days", attempted_at: "2026-12-01T12:00:00Z" },
    { ...base, id: "old-fixed", attempted_at: "2026-12-01T11:59:59Z" },
    { ...base, id: "recent-flexible", flexible_preferences: {}, activity_log: [{ at: "2026-11-01T12:00:00Z" }, { at: "2026-12-07T12:00:00Z" }] },
    { ...base, id: "flexible-without-log", flexible_preferences: {}, activity_log: [], attempted_at: "2026-12-07T12:00:00Z" },
    { ...base, id: "old-flexible", flexible_preferences: {}, activity_log: [{ at: "2026-11-01T12:00:00Z" }] },
  ];
  assert.deepEqual(visibleScheduledBookings(items, now).map(x => x.id), ["pending", "recent-fixed", "exactly-seven-days", "recent-flexible", "flexible-without-log"]);
});

test("undated history uses the New York booking day when the completion time is missing", () => {
  const now = new Date("2026-12-08T04:30:00Z"); // Dec 7, 11:30 p.m. in New York
  const base = { status: "failed", start_time: "12:00" };
  const items = [
    { ...base, id: "seven-days", booking_date: "2026-11-30" },
    { ...base, id: "eight-days", booking_date: "2026-11-29" },
  ];
  assert.deepEqual(visibleScheduledBookings(items, now).map(x => x.id), ["seven-days"]);
});
