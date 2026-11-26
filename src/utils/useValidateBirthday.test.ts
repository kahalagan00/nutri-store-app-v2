import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getBirthdayBounds, useValidateBirthday } from "./useValidateBirthday";

beforeEach(() => {
  vi.useFakeTimers();
  // 11:30 PM local time: a UTC-based "today" would be a day off west of UTC
  vi.setSystemTime(new Date(2026, 10, 26, 23, 30));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useValidateBirthday", () => {
  it("accepts a past date", () => {
    expect(useValidateBirthday("1990-05-01")).toBe(true);
  });

  it("accepts today in local time", () => {
    expect(useValidateBirthday("2026-11-26")).toBe(true);
  });

  it("rejects tomorrow", () => {
    expect(useValidateBirthday("2026-11-27")).toBe(
      "Date of birth can't be in the future.",
    );
  });

  it("rejects a far-future date", () => {
    expect(useValidateBirthday("2099-01-01")).toBe(
      "Date of birth can't be in the future.",
    );
  });

  it("accepts exactly 120 years ago", () => {
    expect(useValidateBirthday("1906-11-26")).toBe(true);
  });

  it("rejects more than 120 years ago", () => {
    expect(useValidateBirthday("1906-11-25")).toBe(
      "Please enter a date within the last 120 years.",
    );
    expect(useValidateBirthday("0001-01-01")).toBe(
      "Please enter a date within the last 120 years.",
    );
  });

  it("rejects malformed values such as 5-digit years", () => {
    expect(useValidateBirthday("10000-01-01")).toBe(
      "Please enter a valid date.",
    );
    expect(useValidateBirthday("05/01/1990")).toBe(
      "Please enter a valid date.",
    );
  });
});

describe("getBirthdayBounds", () => {
  it("returns local-date min and max for the date input", () => {
    expect(getBirthdayBounds()).toEqual({
      min: "1906-11-26",
      max: "2026-11-26",
    });
  });
});
