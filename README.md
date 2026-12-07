# Parcel Mapper

Draw land boundaries on a map, measure their area and move them around as GeoJSON.

- Draw, edit, drag and delete polygons (Leaflet + Geoman, OpenStreetMap tiles, no API key)
- Total area in acres (Turf.js)
- Import and export GeoJSON
- Save to the browser, or to a small FastAPI + SQLite service

## Run the web app

```bash
cd web
npm install
npm run dev
```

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
OpenStreetMap's public tiles are for light use; see their
[tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
