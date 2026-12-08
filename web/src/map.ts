import "maplibre-gl/dist/maplibre-gl.css";
import { LngLatBounds, Map, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { TerraDraw, TerraDrawPolygonMode, TerraDrawRectangleMode, TerraDrawSelectMode } from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import { isLowEnd } from "./device";
import { fromDrawFeatures, toDrawFeatures } from "./features";
import type { Parcels } from "./geo";

setWorkerUrl(workerUrl);

export type Tool = "select" | "polygon" | "rectangle";

const DIAGONAL = { pitch: 60, bearing: -30 };
const FLAT = { pitch: 0, bearing: 0 };

// Satellite imagery needs a MapTiler key; without one the option is hidden.
const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY as string | undefined;

interface Handlers {
  onChange: (parcels: Parcels) => void;
  onSelect: (id: string | number | null) => void;
}

/** Set up the tilted drawing map. Resolves once it is ready to draw on. */
export async function createParcelMap(container: HTMLElement, { onChange, onSelect }: Handlers) {
  const map = new Map({
    container,
    style: "https://tiles.openfreemap.org/styles/liberty", // includes 3D buildings; no API key
    center: [0.0105, 5.6320], // Tema Port
    zoom: 15,
    ...(isLowEnd ? FLAT : DIAGONAL),
    // Fewer pixels and no label fades: much less work for a weak GPU.
    pixelRatio: Math.min(window.devicePixelRatio, isLowEnd ? 1 : 2),
    fadeDuration: isLowEnd ? 0 : 300,
  });
  map.addControl(new NavigationControl({ visualizePitch: true }));
  await map.once("load");

  // Added under the labels, and before the drawing layers, so both stay on top.
  if (MAPTILER_KEY) {
    map.addSource("satellite", {
      type: "raster",
      url: `https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=${MAPTILER_KEY}`,
    });
    // "waterway_line_label" starts the style's text labels; roads and bridges are all below it.
    map.addLayer(
      { id: "satellite", type: "raster", source: "satellite", layout: { visibility: "none" } },
      "waterway_line_label",
    );
  }

  // Lets a parcel be reshaped and moved once selected.
  const editable = {
    feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } },
  };
  // 3D blocks are costly, so draw them only when tilted over the plain map.
  let tilted = !isLowEnd;
  let satellite = false;
  const showBuildings = () =>
    map.setLayoutProperty("building-3d", "visibility", tilted && !satellite ? "visible" : "none");
  map.setLayerZoomRange("building", 13, 24); // flat footprints stand in when 3D is off
  showBuildings();

  // Street names are styled for a pale map, so they get a solid outline over imagery.
  const streetLabels = ["highway-name-path", "highway-name-minor", "highway-name-major"].map((id) => ({
    id,
    color: map.getPaintProperty(id, "text-halo-color"),
    width: map.getPaintProperty(id, "text-halo-width"),
  }));

  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawSelectMode({ flags: { polygon: editable, rectangle: editable } }),
      new TerraDrawPolygonMode(),
      new TerraDrawRectangleMode(),
    ],
  });
  draw.start();
  draw.setMode("select");

  const collection = () => fromDrawFeatures(draw.getSnapshot());
  const changed = () => onChange(collection());
  draw.on("change", changed);
  draw.on("select", (id) => onSelect(id));
  draw.on("deselect", () => onSelect(null));

  return {
    collection,
    setTool(tool: Tool) {
      draw.setMode(tool);
      onSelect(null);
    },
    remove(id: string | number) {
      draw.removeFeatures([id]);
      onSelect(null);
    },
    setSatellite(on: boolean) {
      if (!MAPTILER_KEY) return;
      map.setLayoutProperty("satellite", "visibility", on ? "visible" : "none");
      map.setLayoutProperty("building", "visibility", on ? "none" : "visible"); // hides real roofs
      streetLabels.forEach(({ id, color, width }) => {
        map.setPaintProperty(id, "text-halo-color", on ? "#ffffff" : color);
        map.setPaintProperty(id, "text-halo-width", on ? 2 : width);
      });
      satellite = on;
      showBuildings();
    },
    setTilted(on: boolean) {
      tilted = on;
      showBuildings();
      map.easeTo(on ? DIAGONAL : FLAT);
    },
    render(data: Parcels) {
      const features = toDrawFeatures(data); // throws before anything is cleared
      draw.clear();
      onSelect(null);
      const rejected = draw.addFeatures(features).filter((result) => !result.valid);
      changed();

      const bounds = new LngLatBounds();
      collection().features.forEach(({ geometry }) =>
        (geometry.coordinates as number[][][])[0].forEach(([lng, lat]) => bounds.extend([lng, lat])),
      );
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 60, pitch: map.getPitch(), bearing: map.getBearing() });
      }
      if (rejected.length) throw new Error(`${rejected.length} invalid parcel(s) were skipped.`);
    },
    destroy() {
      draw.stop();
      map.remove();
    },
  };
}
