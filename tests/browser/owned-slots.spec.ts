import { test, expect } from "@playwright/test";

for (const width of [1280, 390]) {
  test(`confirmed slots are yours immediately and reconcile with reservations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.install({ time: new Date("2026-12-07T12:00:00-05:00") });
    const reservation = (id: number, start: string, end: string, identity: object) => ({ id, start_time: `2026-12-08T${start}:00Z`, end_time: `2026-12-08T${end}:00Z`, ...identity });
    let upcoming = [
      reservation(1, "19:00", "20:00", { amenity_id: "1", amenity: { label: "Tennis Court 2" } }),
      reservation(2, "20:00", "20:30", { amenity: { id: 2, label: "Tennis Court 1" } }),
      reservation(3, "21:00", "21:30", { amenity: { label: "Tennis Court 1" } }),
      reservation(4, "22:00", "22:30", { amenity_id: 99, amenity: { label: "Tennis Court 1" } }),
      reservation(5, "23:00", "23:30", { amenity_id: 1, is_cancelled: true }),
    ];
    let bookedBody: Record<string, unknown> | undefined;
    let releaseUpcoming: (() => void) | undefined;
    let holdUpcoming = false;
    await page.route("**/api/**", async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = { results: [] };
      if (path.endsWith("/session")) body = { authenticated: true, displayName: "Resident", serviceAvailable: true };
      else if (path.endsWith("/amenity-types")) body = { results: [{ id: 1, name: "Tennis", max_reservation_length: "01:00", open_time: "14:00", close_time: "19:00" }] };
      else if (path.endsWith("/club-amenities")) body = [{ id: 1, label: "Tennis Court 1", is_active: true }, { id: 2, label: "Tennis Court 2", is_active: true }];
      else if (path.endsWith("/schedule")) body = { results: Object.fromEntries(["Tennis Court 1", "Tennis Court 2"].map(label => [label, { "2026-12-08": Object.fromEntries(["14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "18:00"].map(time => [time, { has_reservation: label === "Tennis Court 1" }])) }])) };
      else if (path.endsWith("/reservations/upcoming")) {
        if (holdUpcoming) await new Promise<void>(resolve => { releaseUpcoming = resolve; });
        body = { results: upcoming };
      } else if (path.endsWith("/reservations/scheduled")) body = { results: [{ id: "queued", booking_date: "2026-12-08", start_time: "14:30", end_time: "15:00", amenity_type_id: 1, amenity_id: 1, amenity_label: "Tennis Court 1", status: "pending" }] };
      else if (path.endsWith("/book")) {
        bookedBody = route.request().postDataJSON();
        holdUpcoming = true;
      }
      await route.fulfill({ json: body });
    });
    const cell = (court: number, time: string, state: string) => page.getByRole("button", { name: `Tennis Court ${court}, Tuesday, December 8 at ${time}, ${state}`, exact: true });
    await page.goto(process.env.TFC_BROWSER_BASE_PATH || "/");
    await page.getByRole("button", { name: /Tennis View availability/ }).click();
    await expect(page.locator(".calendar-legend")).toContainText("Yours");
    await expect(cell(1, "2:00 PM", "yours")).toHaveText("Court 1Yours");
    await expect(cell(1, "2:00 PM", "yours")).toHaveCSS("background-color", "rgb(223, 243, 230)");
    await expect(cell(1, "2:00 PM", "yours")).toBeDisabled();
    await expect(cell(1, "2:30 PM", "queued for auto-booking")).toHaveText("Court 1Queued");
    await expect(cell(2, "3:00 PM", "yours")).toBeDisabled();
    await expect(cell(1, "4:00 PM", "yours")).toBeDisabled();
    await expect(cell(1, "4:30 PM", "booked")).toBeDisabled();
    await expect(cell(1, "5:00 PM", "booked")).toHaveText("Court 1Booked");
    await expect(cell(1, "6:00 PM", "booked")).toHaveText("Court 1Booked");
    await page.screenshot({ path: `outputs/owned-slots-${width}.png`, fullPage: true });

    await page.evaluate(() => { document.documentElement.dataset.ownedSlotsTest = "same-document"; });
    await cell(2, "2:00 PM", "available").click();
    await cell(2, "2:30 PM", "available").click();
    await page.getByRole("button", { name: "Reserve now", exact: true }).click();
    await expect.poll(() => bookedBody).toMatchObject({ amenity_id: 2, start_time: "2026-12-08T14:00:00-05:00", end_time: "2026-12-08T15:00:00-05:00" });
    await expect(cell(2, "2:00 PM", "yours")).toBeDisabled();
    await expect(cell(2, "2:30 PM", "yours")).toBeDisabled();
    await expect(cell(2, "3:30 PM", "available")).toBeEnabled();
    await expect.poll(() => Boolean(releaseUpcoming)).toBe(true);
    holdUpcoming = false;
    releaseUpcoming?.();
    await expect(page.getByRole("button", { name: "Reserve now", exact: true })).toBeDisabled();
    await expect(cell(2, "2:00 PM", "yours")).toBeDisabled();

    // The regular refresh picks up auto-bookings and acknowledges direct bookings.
    upcoming = [...upcoming, reservation(6, "19:00", "20:00", { amenity_id: 2 }), reservation(7, "22:00", "22:30", { amenity_id: 2 })];
    await page.clock.fastForward(30_000);
    await expect(cell(2, "5:00 PM", "yours")).toBeDisabled();
    // Once acknowledged, cancellation must remove the local confirmation too.
    upcoming = upcoming.filter(item => item.id !== 6);
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(cell(2, "2:00 PM", "available")).toBeEnabled();
    await expect(cell(2, "2:30 PM", "available")).toBeEnabled();
    await cell(2, "2:00 PM", "available").click();
    await page.getByRole("button", { name: "Reserve now", exact: true }).click();
    await expect(cell(2, "2:00 PM", "yours")).toBeDisabled();
    await expect.poll(() => holdUpcoming).toBe(true);
    holdUpcoming = false;
    releaseUpcoming?.();
    await expect(page.getByRole("button", { name: "Reserve now", exact: true })).toBeDisabled();
    await page.clock.fastForward(60_001);
    await expect(cell(2, "2:00 PM", "available")).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.dataset.ownedSlotsTest)).toBe("same-document");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
