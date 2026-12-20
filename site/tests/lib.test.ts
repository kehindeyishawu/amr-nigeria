import { describe, expect, it } from "vitest";
import { count, describeOdds, percent, percentRange } from "~/lib/format";
import { linearScale, logScale, oddsScale, percentScale } from "~/lib/scale";

describe("scales", () => {
  it("places percentages linearly", () => {
    expect(percentScale.position(0)).toBe(0);
    expect(percentScale.position(55)).toBeCloseTo(55);
    expect(linearScale(0, 50, []).position(25)).toBe(50);
  });
  it("puts halving and doubling the same distance from no change", () => {
    const middle = oddsScale.position(1);
    expect(middle).toBeCloseTo(50);
    expect(middle - oddsScale.position(0.5)).toBeCloseTo(oddsScale.position(2) - middle);
  });
  it("keeps values outside the axis on its edge", () => {
    expect(logScale(0.1, 10, []).position(50)).toBe(100);
    expect(percentScale.position(-3)).toBe(0);
  });
});

describe("formatting", () => {
  it("keeps small percentages visible", () => {
    expect(percent(0)).toBe("0%");
    expect(percent(0.07)).toBe("under 0.1%");
    expect(percent(7.44)).toBe("7.4%");
    expect(percent(55.12)).toBe("55%");
    expect(percent(null)).toBe("not shown");
    expect(percentRange(6.5, 18.9)).toBe("6.5% to 19%");
  });
  it("groups thousands", () => expect(count(60928)).toBe("60,928"));
});

describe("odds in words", () => {
  it("claims no change when 1 is inside the interval", () => {
    expect(describeOdds({ oddsRatio: 0.65, low: 0.26, high: 1.62 })).toMatch(/^No clear change/);
  });
  it("names a direction only when the interval excludes 1", () => {
    expect(describeOdds({ oddsRatio: 1.68, low: 1.03, high: 2.73 })).toMatch(/^Higher: 1.68/);
    expect(describeOdds({ oddsRatio: 0.39, low: 0.16, high: 0.95 })).toMatch(/^Lower/);
  });
});
