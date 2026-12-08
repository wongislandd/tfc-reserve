import { test, expect } from "@playwright/test";

test("residents can opt into email and choose a writable calendar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let emailEnabled = false;
  let calendarId: string | null = null;
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown = { results: [] };
    if (path.endsWith("/session")) body = { authenticated: true, displayName: "Resident" };
    else if (path.endsWith("/notifications/settings")) {
      if (route.request().method() === "PATCH") emailEnabled = route.request().postDataJSON().email_enabled;
      body = { email_enabled: emailEnabled, email_address: "resident@example.com", email_available: true, google_connected: true, google_calendar_id: calendarId };
    } else if (path.endsWith("/notifications/google/calendars")) body = { calendars: [{ id: "shared", summary: "Chris & Izan Calendar" }] };
    else if (path.endsWith("/notifications/google/calendar")) {
      calendarId = route.request().postDataJSON().calendar_id;
      body = { google_calendar_id: calendarId };
    }
    await route.fulfill({ json: body });
  });
  await page.goto(process.env.TFC_BROWSER_BASE_PATH || "/");
  await page.getByRole("button", { name: /Notifications/ }).click();
  await page.getByRole("checkbox", { name: /Send booking, day-of reminder, and cancellation emails/ }).check();
  await expect(page.getByText("Email notifications enabled.")).toBeVisible();
  await page.getByRole("combobox", { name: "Google calendar" }).selectOption("shared");
  await expect(page.getByText("Connected to Chris & Izan Calendar.")).toBeVisible();
  expect(emailEnabled).toBe(true);
  expect(calendarId).toBe("shared");
});
