// Kept apart from map.ts so the sidebar can use these without loading the map library.
const { hardwareConcurrency, deviceMemory } = navigator as Navigator & { deviceMemory?: number };

/** A rough guess: few CPU cores or little memory. These devices start in 2D. */
export const isLowEnd = (hardwareConcurrency ?? 8) <= 4 || (deviceMemory ?? 8) <= 4;

export const hasSatellite = Boolean(import.meta.env.VITE_MAPTILER_KEY);
