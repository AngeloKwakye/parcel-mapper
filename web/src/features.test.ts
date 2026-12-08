import { describe, expect, it } from "vitest";
import { fromDrawFeatures, toDrawFeatures } from "./features";
import type { Parcels } from "./geo";

const ring = [[0, 0], [1, 0], [1, 1], [0, 0]];
const collection = (geometry: Parcels["features"][number]["geometry"]): Parcels => ({
  type: "FeatureCollection",
  features: [{ type: "Feature", properties: { name: "Plot" }, geometry }],
});

describe("draw features", () => {
  it("splits multipolygons and keeps properties on the way back", () => {
    const drawn = toDrawFeatures(collection({ type: "MultiPolygon", coordinates: [[ring], [ring]] }));
    const { features } = fromDrawFeatures(drawn);
    expect(features).toHaveLength(2);
    expect(features[0].properties).toEqual({ name: "Plot" });
  });

  it("rounds coordinates to the precision the editor accepts", () => {
    const long = ring.map(([x, y]) => [x + 0.123456789123, y]);
    const [feature] = toDrawFeatures(collection({ type: "Polygon", coordinates: [long] }));
    expect(feature.geometry.coordinates).toEqual([[[0.123456789, 0], [1.123456789, 0], [1.123456789, 1], [0.123456789, 0]]]);
  });

  it("rejects holes instead of dropping them", () => {
    expect(() => toDrawFeatures(collection({ type: "Polygon", coordinates: [ring, ring] }))).toThrow("holes");
  });

  it("ignores unfinished shapes and editing handles", () => {
    const [feature] = toDrawFeatures(collection({ type: "Polygon", coordinates: [ring] }));
    const unfinished = { ...feature, properties: { mode: "polygon", currentlyDrawing: true } };
    const handle = { ...feature, properties: { mode: "select", midPoint: true } };
    expect(fromDrawFeatures([unfinished, handle]).features).toHaveLength(0);
  });
});
