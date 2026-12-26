// The only place that reads the real clock. Story dates come from the session instead.

/** Today in India, as YYYY-MM-DD. Vercel runs in UTC, so never use the server's own date. */
export const indianToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

/** When the current day began in India, as an ISO time. The voice cap resets then. */
export const indianMidnight = (now = new Date()) =>
  new Date(`${indianToday(now)}T00:00:00+05:30`).toISOString();

/** Enough time to allow the microphone and tap "Start call". After that, a booked voice call can't start. */
export const START_WITHIN_MINUTES = 10;

/** A voice call booked after this time can still start, so its minutes stay set aside. */
export const canStillStart = (now = new Date()) =>
  new Date(now.getTime() - START_WITHIN_MINUTES * 60_000).toISOString();

/** Real minutes since an ISO time. */
export const minutesSince = (isoTime: string, now = new Date()) =>
  (now.getTime() - new Date(isoTime).getTime()) / 60_000;

/** How long a board is kept, in seconds. */
export const TWO_DAYS = 2 * 24 * 60 * 60;
