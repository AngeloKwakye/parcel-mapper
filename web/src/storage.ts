import type { Parcels } from "./geo";

// With VITE_API_URL set, parcels are stored by the FastAPI service.
// Without it (e.g. the static demo), they stay in the browser.
const API = import.meta.env.VITE_API_URL as string | undefined;
const KEY = "parcel-mapper";

export async function loadParcels(): Promise<Parcels | null> {
  if (!API) {
    const saved = localStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Parcels) : null;
  }
  const res = await fetch(`${API}/parcels`);
  if (!res.ok) throw new Error(`Load failed (${res.status})`);
  return res.json();
}

export async function saveParcels(parcels: Parcels): Promise<void> {
  if (!API) {
    localStorage.setItem(KEY, JSON.stringify(parcels));
    return;
  }
  const res = await fetch(`${API}/parcels`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parcels),
  });
  if (!res.ok) throw new Error(`Save failed (${res.status})`);
}
