import turfArea from "@turf/area";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

export type Parcels = FeatureCollection<Polygon | MultiPolygon>;

const SQ_METRES_PER_ACRE = 4046.8564224;

export const areaInAcres = (parcels: Parcels): number => turfArea(parcels) / SQ_METRES_PER_ACRE;

/** Parse an uploaded file, accepting only polygon features. */
export function parseParcels(text: string): Parcels {
  const data = JSON.parse(text);
  const features: Feature[] = data?.type === "FeatureCollection" ? data.features : [data];
  const valid =
    Array.isArray(features) &&
    features.length > 0 &&
    features.every(
      (f) =>
        f?.type === "Feature" &&
        (f.geometry?.type === "Polygon" || f.geometry?.type === "MultiPolygon"),
    );
  if (!valid) throw new Error("File must contain GeoJSON polygon features.");
  return { type: "FeatureCollection", features: features as Parcels["features"] };
}
