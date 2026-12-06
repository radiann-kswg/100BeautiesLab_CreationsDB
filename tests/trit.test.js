import { expect, test } from "vitest";
import { and, not, or } from "@radiann-kswg/trit-logic";

test.each([
  [true, false],
  [null, null],
  [false, true],
])("not(%s) → %s", (value, expected) => {
  expect(not(value)).toBe(expected);
});

test.each([
  [true, true, true, true],
  [true, null, null, true],
  [true, false, false, true],
  [null, true, null, true],
  [null, null, null, null],
  [null, false, false, null],
  [false, true, false, true],
  [false, null, false, null],
  [false, false, false, false],
])("(%s, %s): and → %s / or → %s", (left, right, expectedAnd, expectedOr) => {
  expect(and(left, right)).toBe(expectedAnd);
  expect(or(left, right)).toBe(expectedOr);
});

test.each([undefined, 0, 1, "", "false", NaN, 0n, Symbol("trit"), {}, new Boolean(false)])(
  "3値以外の入力 %s を拒否する",
  (value) => {
    expect(() => not(value)).toThrow(TypeError);
    expect(() => and(value, false)).toThrow(TypeError);
    expect(() => and(false, value)).toThrow(TypeError);
    expect(() => or(value, true)).toThrow(TypeError);
    expect(() => or(true, value)).toThrow(TypeError);
  },
);
