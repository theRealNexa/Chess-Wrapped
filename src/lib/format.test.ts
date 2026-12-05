import { describe, expect, it } from "vitest";
import { fmt, fmtDate, fmtDuration, fmtGameLine, fmtHour, fmtWeekday, monthIndex, toMinutes } from "./format";

describe("format helpers", () => {
  it("formats numbers with thousands separators", () => {
    expect(fmt(1234567)).toBe("1,234,567");
  });

  it("formats dates and weekdays from ISO dates", () => {
    expect(fmtDate("2026-03-14")).toBe("Mar 14");
    expect(fmtWeekday("2026-03-14")).toBe("Saturday");
    expect(monthIndex("2026-03-14")).toBe(2);
  });

  it("formats hours on a 12-hour clock", () => {
    expect(fmtHour(0)).toBe("12am");
    expect(fmtHour(9)).toBe("9am");
    expect(fmtHour(12)).toBe("12pm");
    expect(fmtHour(15)).toBe("3pm");
    expect(fmtHour(23)).toBe("11pm");
  });

  it("formats durations in minutes under an hour and hours above", () => {
    expect(fmtDuration(59 * 60)).toBe("59 min");
    expect(fmtDuration(2 * 3600)).toBe("2 hrs");
    expect(toMinutes(90)).toBe(2);
  });

  it("describes a game in one line", () => {
    expect(fmtGameLine({ mode: "blitz", date: "2026-03-14", isWhite: true })).toBe("Blitz · Mar 14 · as White");
    expect(fmtGameLine({ mode: "daily", date: "2026-11-30", isWhite: false })).toBe("Daily · Nov 30 · as Black");
  });
});