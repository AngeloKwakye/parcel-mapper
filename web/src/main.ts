import L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import "leaflet/dist/leaflet.css";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import "./style.css";
import { areaInAcres, parseParcels, type Parcels } from "./geo";
import { loadParcels, saveParcels } from "./storage";

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const map = L.map("map").setView([5.6368, -0.1609], 15); // East Legon, Accra
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

const parcels = L.featureGroup().addTo(map);

map.pm.addControls({
  drawMarker: false,
  drawCircle: false,
  drawCircleMarker: false,
  drawPolyline: false,
  drawText: false,
  cutPolygon: false,
  rotateMode: false,
});
map.pm.setGlobalOptions({ layerGroup: parcels });

const collection = () => parcels.toGeoJSON() as Parcels;
const showArea = () => (el("area").textContent = `${areaInAcres(collection()).toFixed(2)} acres`);
const showStatus = (message: string) => (el("status").textContent = message);

function watch(layer: L.Layer) {
  layer.on("pm:edit pm:dragend", showArea);
}

function render(data: Parcels) {
  parcels.clearLayers();
  L.geoJSON(data).eachLayer((layer) => {
    parcels.addLayer(layer);
    watch(layer);
  });
  showArea();
  const bounds = parcels.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40] });
}

map.on("pm:create", ({ layer }) => {
  watch(layer);
  showArea();
});
map.on("pm:remove", ({ layer }) => {
  parcels.removeLayer(layer);
  showArea();
});

el("save").addEventListener("click", async () => {
  try {
    await saveParcels(collection());
    showStatus("Saved.");
  } catch (error) {
    showStatus((error as Error).message);
  }
});

el("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(collection(), null, 2)], { type: "application/geo+json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "parcels.geojson";
  link.click();
  URL.revokeObjectURL(link.href);
});

el<HTMLInputElement>("import").addEventListener("change", async (event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    render(parseParcels(await file.text()));
    showStatus(`Imported ${file.name}.`);
  } catch (error) {
    showStatus((error as Error).message);
  }
  input.value = "";
});

loadParcels()
  .then((data) => data && render(data))
  .catch((error: Error) => showStatus(error.message));
