import { describe, expect, it } from "vitest";
import { comparePath, VALID_USERNAME } from "./username";

describe("VALID_USERNAME", () => {
  it("accepts 3 to 25 letters, digits, underscores and hyphens", () => {
    for (const name of ["abc", "Magnus_C", "a-b-c", "x".repeat(25), "123"]) {
      expect(VALID_USERNAME.test(name), name).toBe(true);
    }
  });

  it("rejects anything else", () => {
    for (const name of ["", "ab", "x".repeat(26), "has space", "dot.name", "slash/name", "../etc", "née"]) {
      expect(VALID_USERNAME.test(name), name).toBe(false);
    }
  });
});

describe("comparePath", () => {
  it("lower-cases both names and carries the time zone", () => {
    const path = comparePath("Hikaru", "MagnusCarlsen");
    expect(path).toMatch(/^\/compare\/hikaru\/magnuscarlsen\?tz=/);
  });
});