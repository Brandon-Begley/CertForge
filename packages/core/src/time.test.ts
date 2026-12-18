import { describe, expect, it } from "vitest";
import { addDays, dayOfWeek, daysBetween, isValidTimeZone, localDateKey } from "./time";
import { compareSemver } from "./version";

describe("time helpers", () => {
  it("computes local calendar dates per timezone", () => {
    const instant = new Date("2026-03-08T04:30:00Z");
    expect(localDateKey(instant, "UTC")).toBe("2026-03-08");
    expect(localDateKey(instant, "America/New_York")).toBe("2026-03-07");
    expect(localDateKey(instant, "Asia/Tokyo")).toBe("2026-03-08");
  });

  it("does calendar arithmetic across DST changes", () => {
    // US DST starts 2026-03-08; calendar math must not be affected by 23h days.
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
    expect(daysBetween("2026-11-01", "2026-10-31")).toBe(-1);
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("validates IANA timezones", () => {
    expect(isValidTimeZone("America/Chicago")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });

  it("knows the day of week", () => {
    expect(dayOfWeek("2026-12-17")).toBe(4); // Thursday
  });
});

describe("semver", () => {
  it("orders versions", () => {
    expect(compareSemver("0.1.0", "0.1.0")).toBe(0);
    expect(compareSemver("0.2.0", "0.10.0")).toBe(-1);
    expect(compareSemver("1.0.0-rc.1", "1.0.0")).toBe(-1);
    expect(compareSemver("2.0.0", "1.9.9")).toBe(1);
  });
});
