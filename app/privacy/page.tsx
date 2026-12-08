import type { Metadata } from "next";
import { appPath } from "../app-path";

export const metadata: Metadata = { title: "Privacy · TFC Amenities" };

export default function Privacy() {
  return <main className="privacy-page">
    <h1>TFC Amenities privacy</h1>
    <p>Updated December 8, 2026. TFC Amenities helps residents book amenities through the TFC resident portal and optionally receive booking notifications.</p>
    <h2>Information we use</h2>
    <p>When you sign in, we use your TFC portal credentials to access your account and bookings. The service stores session tokens and, when needed for automatic bookings, an encrypted copy of your password. It stores your booking requests, reservation details, and notification preferences.</p>
    <h2>Email notifications</h2>
    <p>If you opt in, we use your TFC login email address to send booking confirmations, day-of reminders, and cancellation details through Resend. You can turn these emails off in Notifications.</p>
    <h2>Google Calendar</h2>
    <p>If you connect Google Calendar, you choose a calendar where TFC Amenities creates events for your confirmed reservations and removes those events after cancellations. We request access to your calendar list so you can choose a calendar, and event access to manage those reservation events. We store an encrypted Google authorization token to keep events current. We do not use your Google Calendar data for advertising or sell it. Our use of Google user data follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
    <p>You can disconnect Google Calendar in Notifications. This deletes the stored authorization token. Events already added to your calendar remain there.</p>
    <h2>Sharing and retention</h2>
    <p>We share the information needed to complete bookings with the TFC portal, booking email details with Resend when you opt in, and reservation event details with Google when you connect a calendar. We keep booking and notification records to operate the service and prevent duplicate messages. You can request deletion of your stored data by emailing <a href="mailto:cwong51799@gmail.com">cwong51799@gmail.com</a>.</p>
    <p><a href={appPath("/")}>Back to TFC Amenities</a></p>
  </main>;
}
