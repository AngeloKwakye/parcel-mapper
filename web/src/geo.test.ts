import { describe, expect, it } from "vitest";
import { areaInAcres, parseParcels } from "./geo";

const square = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [[[0, 0], [0.001, 0], [0.001, 0.001], [0, 0.001], [0, 0]]],
  },
};

describe("parseParcels", () => {
  it("wraps a single feature in a collection", () => {
    expect(parseParcels(JSON.stringify(square)).features).toHaveLength(1);
  });

  it("rejects non-polygon features", () => {
    const point = { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [0, 0] } };
    expect(() => parseParcels(JSON.stringify(point))).toThrow();
  });
});

describe("areaInAcres", () => {
  it("measures a square of about 111 m per side as about 3 acres", () => {
    expect(areaInAcres(parseParcels(JSON.stringify(square)))).toBeCloseTo(3.06, 1);
  });
});
