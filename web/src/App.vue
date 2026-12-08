<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { Button, Card, ConfigProvider, FileUpload, SelectButton, Toaster, toast } from "vael-ui";
import { areaInAcres, parseParcels } from "./geo";
import { hasSatellite, isLowEnd } from "./device";
import type { createParcelMap, Tool } from "./map";
import { loadParcels, saveParcels } from "./storage";

const container = useTemplateRef<HTMLElement>("container");
const acres = ref(0);
const files = ref<File[]>([]);
const ready = ref(false);
const tool = ref<Tool>("select");
const view = ref<"3d" | "2d">(isLowEnd ? "2d" : "3d");
const base = ref<"map" | "satellite">("map");
const selected = ref<string | number | null>(null);
let map: Awaited<ReturnType<typeof createParcelMap>> | undefined;

const bases = [
  { label: "Map", value: "map" },
  { label: "Satellite", value: "satellite" },
];
const tools = [
  { label: "Select", value: "select" },
  { label: "Polygon", value: "polygon" },
  { label: "Rectangle", value: "rectangle" },
];
const views = [
  { label: "3D", value: "3d" },
  { label: "2D", value: "2d" },
];
watch(base, (value) => map?.setSatellite(value === "satellite"));
watch(tool, (value) => map?.setTool(value));
watch(view, (value) => map?.setTilted(value === "3d"));

const showError = (error: unknown) => toast.error((error as Error).message);

onMounted(async () => {
  try {
    // Loaded on demand so the sidebar appears before the large map library arrives.
    const { createParcelMap } = await import("./map");
    map = await createParcelMap(container.value!, {
      onChange: (data) => (acres.value = areaInAcres(data)),
      onSelect: (id) => (selected.value = id),
    });
    const data = await loadParcels();
    if (data) map.render(data);
    // Stays false if loading failed, so Save can't overwrite what is stored.
    ready.value = true;
  } catch (error) {
    showError(error);
  }
});
onBeforeUnmount(() => map?.destroy());

async function save() {
  try {
    await saveParcels(map!.collection());
    toast.success("Saved.");
  } catch (error) {
    showError(error);
  }
}

function exportGeoJson() {
  const blob = new Blob([JSON.stringify(map!.collection(), null, 2)], { type: "application/geo+json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "parcels.geojson";
  link.click();
  URL.revokeObjectURL(link.href);
}

async function importFiles([file]: File[]) {
  if (!file) return;
  try {
    map!.render(parseParcels(await file.text()));
    toast.success(`Imported ${file.name}.`);
  } catch (error) {
    showError(error);
  }
  files.value = []; // so the same file can be picked again
}
</script>

<template>
  <ConfigProvider :theme="{ primary: '#15803d', radius: '8px' }">
    <aside>
      <header>
        <h1>Parcel Mapper</h1>
        <p>Draw a boundary with the polygon or rectangle tool. Right-drag the map to rotate and tilt.</p>
      </header>

      <SelectButton v-model="tool" :items="tools" :allow-empty="false" :disabled="!ready" size="sm" />
      <SelectButton v-model="view" :items="views" :allow-empty="false" :disabled="!ready" size="sm" />
      <SelectButton v-if="hasSatellite" v-model="base" :items="bases" :allow-empty="false" :disabled="!ready" size="sm" />
      <Button v-if="selected !== null" block variant="outline" @click="map!.remove(selected)">Delete selected</Button>

      <Card title="Total area">
        <output>{{ acres.toFixed(2) }} <small>acres</small></output>
      </Card>

      <Button block :loading="'auto'" :disabled="!ready" @click="save">Save</Button>
      <Button block variant="outline" :disabled="!ready" @click="exportGeoJson">Export GeoJSON</Button>

      <FileUpload v-model:files="files" accept=".geojson,.json" :multiple="false" :disabled="!ready" @add="importFiles"
        @reject="toast.error('Choose a .geojson or .json file.')">
        <template #default="{ browse }">
          <span>Drop a GeoJSON file here</span>
          <Button variant="ghost" size="sm" :disabled="!ready" @click.stop="browse">Import GeoJSON</Button>
        </template>
      </FileUpload>
    </aside>
    <main><div ref="container" class="map" /></main>
    <Toaster position="bottom-right" />
  </ConfigProvider>
</template>
