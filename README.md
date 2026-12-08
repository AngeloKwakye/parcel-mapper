# Parcel Mapper

Draw land boundaries on a map, measure their area and move them around as GeoJSON.

- Draw, edit, drag and delete parcels (MapLibre GL + Terra Draw, OpenFreeMap tiles, no API key)
- Tilted 3D view with buildings, or flat 2D
- UI built with Vue and vael-ui
- Lighter on low-end devices: starts in 2D at standard resolution
- Total area in acres (Turf.js)
- Import and export GeoJSON
- Save to the browser, or to a small FastAPI + SQLite service

## Run the web app

```bash
cd web
npm install
npm run dev
```

## Satellite imagery (optional)

Create a free key at [MapTiler](https://www.maptiler.com/) and put it in `web/.env.local`:

```bash
VITE_MAPTILER_KEY=your-key
```

A Map/Satellite switch then appears. For the deployed site, add a repository
variable named `MAPTILER_KEY`. The key is visible in the browser, so restrict it
to your site's address in MapTiler.

## Run with the API (optional)

```bash
cd api
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Then start the web app with `VITE_API_URL=http://localhost:8000 npm run dev`.

## Tests

```bash
cd web && npm test
cd api && pytest
```

## Limits

A demo: it stores one shared set of parcels and has no authentication.
Map tiles come from the free [OpenFreeMap](https://openfreemap.org/) service.
Parcels with holes can't be imported.
