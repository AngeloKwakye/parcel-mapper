import type { Position } from "geojson";
import type { GeoJSONStoreFeatures } from "terra-draw";
import type { Parcels } from "./geo";

const round = ([lng, lat]: Position) => [Number(lng.toFixed(9)), Number(lat.toFixed(9))];

/** GeoJSON parcels to Terra Draw features: single-ring polygons only. */
export function toDrawFeatures(parcels: Parcels): GeoJSONStoreFeatures[] {
  return parcels.features.flatMap(({ geometry, properties }) => {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    return polygons.map((rings) => {
      if (rings.length > 1) throw new Error("Parcels with holes aren't supported.");
      return {
        type: "Feature" as const,
        properties: { ...properties, mode: "polygon" },
        geometry: { type: "Polygon" as const, coordinates: [rings[0].map(round)] },
      };
    });
  });
}

/** The finished parcels in a Terra Draw snapshot, without its editing helpers. */
export function fromDrawFeatures(snapshot: GeoJSONStoreFeatures[]): Parcels {
  return {
    type: "FeatureCollection",
    features: snapshot.flatMap(({ geometry, properties }) => {
      const { mode, selected, currentlyDrawing, ...rest } = properties;
      const isParcel = (mode === "polygon" || mode === "rectangle") && !currentlyDrawing;
      return isParcel && geometry.type === "Polygon"
        ? [{ type: "Feature" as const, properties: rest, geometry }]
        : [];
    }),
  };
}
