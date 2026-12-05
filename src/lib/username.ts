export const VALID_USERNAME = /^[A-Za-z0-9_-]{3,25}$/;

/** The viewer's time zone: days and times are read in it. */
export const viewerTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export const comparePath = (a: string, b: string) =>
  `/compare/${encodeURIComponent(a.toLowerCase())}/${encodeURIComponent(b.toLowerCase())}?tz=${encodeURIComponent(viewerTimeZone())}`;
