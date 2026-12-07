"""Small API that validates and stores a GeoJSON FeatureCollection in SQLite."""

import json
import os
import sqlite3
from contextlib import closing
from typing import Any, Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Parcel Mapper API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("WEB_ORIGIN", "http://localhost:5173")],
    allow_methods=["GET", "PUT"],
    allow_headers=["Content-Type"],
)


class Geometry(BaseModel):
    type: Literal["Polygon", "MultiPolygon"]
    coordinates: list[Any]


class Feature(BaseModel):
    type: Literal["Feature"]
    properties: dict[str, Any] | None = None
    geometry: Geometry


class FeatureCollection(BaseModel):
    type: Literal["FeatureCollection"]
    features: list[Feature]


def connect() -> sqlite3.Connection:
    db = sqlite3.connect(os.getenv("DB_PATH", "parcels.db"))
    db.execute("CREATE TABLE IF NOT EXISTS parcels (id INTEGER PRIMARY KEY, data TEXT NOT NULL)")
    return db


@app.get("/parcels")
def read_parcels() -> FeatureCollection:
    with closing(connect()) as db:
        row = db.execute("SELECT data FROM parcels WHERE id = 1").fetchone()
    if row is None:
        return FeatureCollection(type="FeatureCollection", features=[])
    return FeatureCollection(**json.loads(row[0]))


@app.put("/parcels", status_code=204)
def write_parcels(collection: FeatureCollection) -> None:
    with closing(connect()) as db, db:
        db.execute("INSERT OR REPLACE INTO parcels (id, data) VALUES (1, ?)", (collection.model_dump_json(),))
