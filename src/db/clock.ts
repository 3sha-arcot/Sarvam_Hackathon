// The only place that reads the real clock. Story dates come from the session instead.

/** Today in India, as YYYY-MM-DD. Vercel runs in UTC, so never use the server's own date. */
export const indianToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

/** When the current day began in India, as an ISO time. The voice cap resets then. */
export const indianMidnight = (now = new Date()) =>
  new Date(`${indianToday(now)}T00:00:00+05:30`).toISOString();

/** Real minutes since an ISO time. */
export const minutesSince = (isoTime: string, now = new Date()) =>
  (now.getTime() - new Date(isoTime).getTime()) / 60_000;
