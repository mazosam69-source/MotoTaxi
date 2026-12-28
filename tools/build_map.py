#!/usr/bin/env python3
"""Genera los datos del mapa real de Puerto Boyacá para MotoTaxi.

Fuente: OpenStreetMap (© colaboradores de OpenStreetMap, ODbL 1.0).
Descarga un extracto del API de OSM, lo proyecta a metros con centro en el
casco urbano y escribe src/data/puerto-boyaca.js.

Uso:
    python tools/build_map.py                 # descarga y genera
    python tools/build_map.py --input osm.xml # usa un extracto local
"""
from __future__ import annotations

import argparse
import json
import math
import random
import sys
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

BBOX = (-74.595, 5.955, -74.555, 5.990)  # oeste, sur, este, norte
LAT0, LON0 = 5.9740, -74.5790
M_LAT = 110574.0
M_LON = 111320.0 * math.cos(math.radians(LAT0))
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "puerto-boyaca.js"

# Límites del casco urbano donde se generan casas y vegetación.
URBAN = dict(lat_min=5.9658, lat_max=5.9838, lon_min=-74.5965, lon_max=-74.5620)

ROAD_WIDTH = {
    "trunk": 10.5, "trunk_link": 6.8, "tertiary": 8.2, "residential": 6.0,
    "unclassified": 5.4, "service": 4.2, "pedestrian": 3.4, "track": 3.6,
}
KEEP_HIGHWAYS = {"trunk", "trunk_link", "tertiary", "residential", "unclassified", "service", "pedestrian"}
ROAD_COLORS = {"trunk": "main", "trunk_link": "main", "tertiary": "main", "residential": "local", "unclassified": "local", "service": "service", "pedestrian": "pedestrian"}
HOUSE_COLORS = ["#e6d7b8", "#d9c7a3", "#f0e6d2", "#cfe0d6", "#e8c9a8", "#d8b4a0", "#c9d6e3", "#f2d7a0", "#e4e0d8", "#c7d9b7", "#f1c8b0", "#bcd4d9"]
ROOF_COLORS = ["#9b5b4b", "#8a5a44", "#b56b55", "#7c7f82", "#a8947c", "#6f7c80", "#c48a62"]


def project(lat: float, lon: float) -> tuple[float, float]:
    return round((lon - LON0) * M_LON, 1), round(-(lat - LAT0) * M_LAT, 1)


def unproject(x: float, z: float) -> tuple[float, float]:
    return LAT0 - z / M_LAT, LON0 + x / M_LON


def geom_dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def point_seg_dist(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    l2 = dx * dx + dz * dz
    if l2 == 0:
        return math.hypot(px - ax, pz - az), 0.0
    t = max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / l2))
    return math.hypot(px - (ax + t * dx), pz - (az + t * dz)), t


def point_in_poly(px, pz, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, zi = poly[i]
        xj, zj = poly[j]
        if (zi > pz) != (zj > pz) and px < (xj - xi) * (pz - zi) / (zj - zi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_polyline(px, pz, pts):
    best = 1e9
    for i in range(len(pts) - 1):
        d, _ = point_seg_dist(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
        if d < best:
            best = d
    return best


class Grid:
    """Índice espacial sencillo para segmentos y puntos."""

    def __init__(self, cell=25.0):
        self.cell = cell
        self.cells = defaultdict(list)
        self._uid = 0

    def _range(self, minx, minz, maxx, maxz):
        c = self.cell
        for ix in range(math.floor(minx / c), math.floor(maxx / c) + 1):
            for iz in range(math.floor(minz / c), math.floor(maxz / c) + 1):
                yield ix, iz

    def add_segment(self, a, b, payload):
        self._uid += 1
        uid = self._uid
        minx, maxx = min(a[0], b[0]), max(a[0], b[0])
        minz, maxz = min(a[1], b[1]), max(a[1], b[1])
        for key in self._range(minx - 12, minz - 12, maxx + 12, maxz + 12):
            self.cells[key].append((uid, "s", a, b, payload))

    def add_point(self, p, payload):
        self._uid += 1
        uid = self._uid
        for key in self._range(p[0] - 12, p[1] - 12, p[0] + 12, p[1] + 12):
            self.cells[key].append((uid, "p", p, None, payload))

    def query(self, minx, minz, maxx, maxz):
        seen = set()
        for key in self._range(minx, minz, maxx, maxz):
            for item in self.cells.get(key, ()):
                if item[0] not in seen:
                    seen.add(item[0])
                    yield item[1:]


def load_osm(raw: bytes):
    root = ET.fromstring(raw)
    nodes = {}
    for n in root.findall("node"):
        tags = {t.get("k"): t.get("v") for t in n.findall("tag")}
        nodes[n.get("id")] = (float(n.get("lat")), float(n.get("lon")), tags)
    ways = []
    for w in root.findall("way"):
        tags = {t.get("k"): t.get("v") for t in w.findall("tag")}
        nds = [x.get("ref") for x in w.findall("nd")]
        ways.append((w.get("id"), nds, tags))
    return nodes, ways


def fetch_osm() -> bytes:
    west, south, east, north = BBOX
    url = f"https://api.openstreetmap.org/api/0.6/map?bbox={west},{south},{east},{north}"
    req = urllib.request.Request(url, headers={"User-Agent": "MotoTaxiPuertoBoyaca/1.0 (mapa local)"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        return resp.read()


def area_kind(t):
    if t.get("natural") == "water" or t.get("water") or t.get("leisure") == "swimming_pool" or t.get("waterway") == "riverbank":
        return "water"
    if t.get("landuse") == "cemetery" or t.get("amenity") == "grave_yard":
        return "cemetery"
    if t.get("natural") == "wood" or t.get("landuse") == "forest":
        return "wood"
    if t.get("leisure") in ("park", "garden", "playground"):
        return "park"
    if t.get("leisure") in ("pitch", "stadium", "track"):
        return "pitch"
    if t.get("leisure") == "sports_centre":
        return "sports"
    if t.get("landuse") == "recreation_ground":
        return "recreation"
    if t.get("amenity") in ("school", "college", "university", "hospital"):
        return "campus"
    if t.get("tourism") == "hotel" and t.get("building"):
        return "hotel"
    return None


def clean_name(name):
    if not name:
        return ""
    return (name.replace("\u00aa", "a").replace("\u00ba", "o").strip())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", type=Path)
    ap.add_argument("--seed", type=int, default=20261227)
    args = ap.parse_args()
    if args.input:
        raw = args.input.read_bytes()
    else:
        print("Descargando OpenStreetMap...", file=sys.stderr)
        raw = fetch_osm()
    nodes, ways = load_osm(raw)

    # --- Vías -------------------------------------------------------------
    roads = []
    road_segments = []  # (a, b, half_width) para colisiones de casas
    for wid, nds, t in ways:
        hw = t.get("highway")
        if hw not in KEEP_HIGHWAYS:
            continue
        pts = []
        for nid in nds:
            if nid not in nodes:
                continue
            lat, lon, _ = nodes[nid]
            pts.append(project(lat, lon))
        if len(pts) < 2:
            continue
        # Quitar puntos repetidos consecutivos.
        clean = [pts[0]]
        for p in pts[1:]:
            if geom_dist(p, clean[-1]) > 0.3:
                clean.append(p)
        if len(clean) < 2:
            continue
        width = ROAD_WIDTH.get(hw, 6.0)
        if t.get("lanes"):
            try:
                width = max(width, float(t["lanes"]) * 3.1)
            except ValueError:
                pass
        oneway = t.get("oneway", "")
        if t.get("junction") == "roundabout":
            oneway = "yes"
        road = {
            "id": int(wid), "name": clean_name(t.get("name", "")), "ref": t.get("ref", ""),
            "class": hw, "kind": ROAD_COLORS.get(hw, "local"), "width": round(width, 1),
            "oneway": oneway, "bridge": t.get("bridge", ""), "tunnel": t.get("tunnel", ""),
            "surface": t.get("surface", ""), "layer": t.get("layer", ""),
            "points": [[p[0], p[1]] for p in clean],
        }
        roads.append(road)
        for i in range(len(clean) - 1):
            road_segments.append((clean[i], clean[i + 1], width / 2, road))

    # --- Áreas (parques, agua, cementerio, campus...) ---------------------
    areas = []
    for wid, nds, t in ways:
        kind = area_kind(t)
        if not kind:
            continue
        pts = []
        for nid in nds:
            if nid in nodes:
                lat, lon, _ = nodes[nid]
                pts.append(project(lat, lon))
        if len(pts) < 3:
            continue
        if pts[0] == pts[-1]:
            pts = pts[:-1]
        if len(pts) < 3:
            continue
        cx = sum(p[0] for p in pts) / len(pts)
        cz = sum(p[1] for p in pts) / len(pts)
        areas.append({
            "id": int(wid), "kind": kind, "name": clean_name(t.get("name", "")),
            "leisure": t.get("leisure", ""), "amenity": t.get("amenity", ""), "sport": t.get("sport", ""),
            "surface": t.get("surface", ""), "building": t.get("building", ""),
            "center": [round(cx, 1), round(cz, 1)], "points": [[p[0], p[1]] for p in pts],
        })

    # --- Agua lineal (río, quebradas) ------------------------------------
    waters = []
    for wid, nds, t in ways:
        ww = t.get("waterway")
        if ww not in ("river", "stream", "ditch", "canal"):
            continue
        if t.get("tunnel") == "culvert":
            continue
        pts = []
        for nid in nds:
            if nid in nodes:
                lat, lon, _ = nodes[nid]
                pts.append(project(lat, lon))
        if len(pts) < 2:
            continue
        waters.append({
            "id": int(wid), "kind": ww, "name": clean_name(t.get("name", "")),
            "intermittent": t.get("intermittent", ""),
            "points": [[p[0], p[1]] for p in pts],
        })

    # --- Edificios OSM reales --------------------------------------------
    buildings = []
    building_points = []
    for wid, nds, t in ways:
        if "building" not in t and not (t.get("amenity") == "hospital" and "name" in t and len(nds) >= 4):
            continue
        pts = []
        for nid in nds:
            if nid in nodes:
                lat, lon, _ = nodes[nid]
                pts.append(project(lat, lon))
        if len(pts) < 4:
            continue
        if pts[0] == pts[-1]:
            pts = pts[:-1]
        if len(pts) < 3:
            continue
        name = clean_name(t.get("name", ""))
        amenity = t.get("amenity", "")
        kind = amenity or t.get("tourism") or t.get("leisure") or t.get("building") or "yes"
        h = 7.0
        if amenity == "townhall":
            h = 12.0
        elif amenity == "hospital":
            h = 13.0
        elif t.get("tourism") == "hotel":
            h = 10.5
        elif amenity in ("school", "college", "university"):
            h = 8.0
        elif t.get("leisure") == "sports_centre":
            h = 10.0
        elif t.get("building") == "house":
            h = 4.0
        b = {
            "id": int(wid), "name": name, "kind": kind, "amenity": amenity,
            "height": h, "points": [[p[0], p[1]] for p in pts],
        }
        buildings.append(b)
        cx = sum(p[0] for p in pts) / len(pts)
        cz = sum(p[1] for p in pts) / len(pts)
        building_points.append((cx, cz, max(geom_dist(a, b_) for a in pts for b_ in pts) / 2))

    # --- Barrios ----------------------------------------------------------
    neighborhoods = []
    for nid, (lat, lon, t) in nodes.items():
        if t.get("place") not in ("neighbourhood", "suburb", "quarter", "town"):
            continue
        x, z = project(lat, lon)
        if not (-2150 <= x <= 2600 and -1600 <= z <= 1300):
            continue
        neighborhoods.append({"name": clean_name(t.get("name", "")), "x": x, "z": z, "place": t.get("place", "")})

    # --- Puntos de interés -----------------------------------------------
    pois = []
    landmark_kinds = {"hospital", "clinic", "school", "college", "university", "townhall", "place_of_worship",
                      "fuel", "supermarket", "hotel", "restaurant", "fast_food", "marketplace", "police", "prison",
                      "stadium", "library", "bus_station", "bakery"}
    for nid, (lat, lon, t) in nodes.items():
        x, z = project(lat, lon)
        if not (-2100 <= x <= 2500 and -1500 <= z <= 1200):
            continue
        kind = t.get("amenity") or t.get("tourism") or t.get("shop") or t.get("leisure")
        name = clean_name(t.get("name", ""))
        if not name:
            continue
        if t.get("amenity") in landmark_kinds or t.get("tourism") in ("hotel", "guest_house", "attraction") or t.get("shop") in ("supermarket", "convenience", "bakery", "bicycle", "copyshop") or t.get("leisure") == "swimming_pool":
            pois.append({"name": name, "kind": kind or "poi", "x": x, "z": z})

    # --- Casas generadas (rejilla espacial) ------------------------------
    rng = random.Random(args.seed)
    seg_grid = Grid(28.0)
    for a, b, half, road in road_segments:
        if road["class"] == "track" or road["bridge"]:
            continue
        seg_grid.add_segment(a, b, (half, road))
    area_list = [a for a in areas if a["kind"] in ("park", "pitch", "sports", "cemetery", "wood", "campus", "recreation", "water", "hotel")]
    water_lines = [w["points"] for w in waters if w["kind"] == "river"]

    for b in building_points:
        seg_grid.add_point((b[0], b[1]), ("building", b[2]))
    landmark_pin = [(p["x"], p["z"]) for p in pois if p["kind"] in ("hospital", "clinic", "school", "college", "university", "townhall", "place_of_worship", "fuel", "supermarket", "hotel", "stadium", "prison")]
    for p in landmark_pin:
        seg_grid.add_point(p, ("landmark", 14.0))

    houses = []
    house_grid = defaultdict(list)

    def footprint_ok(cx, cz, tx, tz, hw, hd):
        # 4 esquinas + centro, con margen de seguridad.
        nx, nz = -tz, tx
        pts = [(cx, cz)]
        for sx in (-1, 1):
            for sz in (-1, 1):
                pts.append((cx + tx * hw * sx + nx * hd * sz, cz + tz * hw * sx + nz * hd * sz))
        lat_s = (LAT0 - (cz + hd + 1.5) / M_LAT)
        lat_n = (LAT0 - (cz - hd - 1.5) / M_LAT)
        lon_w = LON0 + (cx - hw - 1.5) / M_LON
        lon_e = LON0 + (cx + hw + 1.5) / M_LON
        if lat_s > URBAN["lat_min"] or lat_n < URBAN["lat_max"] and False:
            pass
        # Comprobar límites urbanos con centro y radio máximo.
        for qx, qz in pts:
            la, lo = unproject(qx, qz)
            if not (URBAN["lat_min"] <= la <= URBAN["lat_max"] and URBAN["lon_min"] <= lo <= URBAN["lon_max"]):
                return False
            for area in area_list:
                if point_in_poly(qx, qz, area["points"]):
                    return False
            if any(dist_to_polyline(qx, qz, wl) < 58 for wl in water_lines):
                return False
        # Cerca de otras casas.
        cxi, czi = math.floor(cx / 10), math.floor(cz / 10)
        for ix in range(cxi - 1, cxi +2):
            for iz in range(czi - 1, czi + 2):
                for ox, oz, ow, od in house_grid.get((ix, iz), ()):
                    # caja aproximada
                    if abs(cx - ox) < (hw + ow) * 0.78 + 0.6 and abs(cz - oz) < (hd + od) * 0.78 + 0.6:
                        return False
        # Vías, edificios y puntos destacados cercanos.
        for item in seg_grid.query(cx - hw - 3, cz - hd - 3, cx + hw + 3, cz + hd + 3):
            if item[0] == "s":
                a, b, (half, road) = item[1], item[2], item[3]
                margin = 0.9
                for qx, qz in pts:
                    d, _ = point_seg_dist(qx, qz, a[0], a[1], b[0], b[1])
                    if d < half + 1.0 + margin:
                        return False
            else:
                p, (kind, size) = item[1], item[3]
                r = size + (max(hw, hd) if kind == "building" else 4.0)
                if math.hypot(cx - p[0], cz - p[1]) < r:
                    return False
        return True

    # Recorrer cada vía residencial y sembrar casas a ambos lados.
    for road in roads:
        if road["class"] not in ("residential", "unclassified"):
            continue
        pts = road["points"]
        for i in range(len(pts) - 1):
            ax, az = pts[i]
            bx, bz = pts[i + 1]
            seg_len = geom_dist((ax, az), (bx, bz))
            if seg_len < 4:
                continue
            tx, tz = (bx - ax) / seg_len, (bz - az) / seg_len
            nx, nz = -tz, tx
            pos = rng.uniform(4.0, 9.0)
            while pos < seg_len - 3.0:
                px, pz = ax + tx * pos, az + tz * pos
                for side in (-1, 1):
                    if rng.random() < 0.24:
                        continue
                    hw = rng.uniform(3.6, 5.4)   # media anchura (a lo largo de la vía)
                    hd = rng.uniform(3.5, 4.8)   # media profundidad
                    setback = rng.uniform(0.9, 2.4)
                    off = road["width"] / 2 + 1.25 + hd + setback
                    cx = px + nx * side * off
                    cz = pz + nz * side * off
                    if footprint_ok(cx, cz, tx, tz, hw, hd):
                        ang = math.atan2(-tz, tx)
                        floors = 2 if rng.random() < 0.38 else 1
                        height = round(floors * rng.uniform(2.85, 3.15) + rng.uniform(0.1, 0.35), 2)
                        house = [round(cx, 1), round(cz, 1), round(ang, 3), round(hw * 2, 1), round(height, 2), round(hd * 2, 1),
                                 rng.randrange(len(HOUSE_COLORS)), rng.randrange(len(ROOF_COLORS))]
                        idx = len(houses)
                        houses.append(house)
                        key = (math.floor(cx / 10), math.floor(cz / 10))
                        house_grid[key].append((cx, cz, hw, hd))
                pos += rng.uniform(9.0, 13.5)

    # --- Árboles ----------------------------------------------------------
    trees = []
    for area in areas:
        if area["kind"] not in ("park", "wood", "cemetery", "recreation", "sports", "campus"):
            continue
        poly = area["points"]
        xs = [p[0] for p in poly]
        zs = [p[1] for p in poly]
        step = 7.5 if area["kind"] in ("park", "recreation", "sports", "campus") else 6.0
        if area["kind"] == "pitch":
            continue
        x = min(xs) + step
        while x < max(xs):
            z = min(zs) + step
            while z < max(zs):
                jx, jz = x + rng.uniform(-2.4, 2.4), z + rng.uniform(-2.4, 2.4)
                if point_in_poly(jx, jz, poly):
                    # no sembrar sobre edificios ni vías
                    blocked = False
                    for item in seg_grid.query(jx - 2, jz - 2, jx + 2, jz + 2):
                        if item[0] == "s":
                            d, _ = point_seg_dist(jx, jz, item[1][0], item[1][1], item[2][0], item[2][1])
                            if d < item[3][0] + 2.2:
                                blocked = True
                        else:
                            rr = item[3][1] + 1.5
                            if math.hypot(jx - item[1][0], jz - item[1][1]) < rr:
                                blocked = True
                    if not blocked and rng.random() < 0.72:
                        trees.append([round(jx, 1), round(jz, 1), round(rng.uniform(0.75, 1.35), 2), rng.randrange(3)])
                z += step
            x += step
    # Árboles de borde a lo largo de la vía de entrada y de las vías
    # principales (dan sombra al corredor del puente y a las avenidas).
    for road in roads:
        if road["class"] not in ("trunk", "trunk_link", "tertiary"):
            continue
        pts = road["points"]
        for i in range(len(pts) - 1):
            ax, az = pts[i]
            bx, bz = pts[i + 1]
            seg_len = geom_dist((ax, az), (bx, bz))
            if seg_len < 8:
                continue
            tx, tz = (bx - ax) / seg_len, (bz - az) / seg_len
            nx, nz = -tz, tx
            pos = rng.uniform(3.0, 8.0)
            k = 0
            while pos < seg_len - 3.0:
                side = 1 if k % 2 == 0 else -1
                k += 1
                off = road["width"] / 2 + rng.uniform(3.6, 6.2)
                x, z = ax + tx * pos + nx * side * off, az + tz * pos + nz * side * off
                pos += rng.uniform(11.0, 17.0)
                if x < -520 or x > 1800 or z < -730 or z > 900:
                    continue
                if any(point_in_poly(x, z, a["points"]) for a in area_list if a["kind"] in ("water", "pitch")):
                    continue
                ok = True
                for item in seg_grid.query(x - 4, z - 4, x + 4, z + 4):
                    if item[0] == "s":
                        d, _ = point_seg_dist(x, z, item[1][0], item[1][1], item[2][0], item[2][1])
                        if d < item[3][0] + 2.2:
                            ok = False
                            break
                    elif math.hypot(x - item[1][0], z - item[1][1]) < item[3][1] + 2.4:
                        ok = False
                        break
                if not ok:
                    continue
                hx, hz = math.floor(x / 10), math.floor(z / 10)
                for ix in range(hx - 1, hx + 2):
                    for iz in range(hz - 1, hz + 2):
                        for ox, oz, ow, od in house_grid.get((ix, iz), ()):
                            if abs(x - ox) < ow + 2.2 and abs(z - oz) < od + 2.2:
                                ok = False
                if ok:
                    trees.append([round(x, 1), round(z, 1), round(rng.uniform(0.8, 1.3), 2), rng.randrange(3)])
    # Árboles en algunos antejardines / calles (lejos de casas y vías).
    for _ in range(900):
        x = rng.uniform(-1500, 2050)
        z = rng.uniform(-1150, 800)
        la, lo = unproject(x, z)
        if not (URBAN["lat_min"] <= la <= URBAN["lat_max"] and URBAN["lon_min"] <= lo <= URBAN["lon_max"]):
            continue
        if any(point_in_poly(x, z, a["points"]) for a in area_list if a["kind"] in ("water", "pitch")):
            continue
        if any(dist_to_polyline(x, z, wl) < 70 for wl in water_lines):
            continue
        ok = True
        for item in seg_grid.query(x - 3, z - 3, x + 3, z + 3):
            if item[0] == "s":
                d, _ = point_seg_dist(x, z, item[1][0], item[1][1], item[2][0], item[2][1])
                if d < item[3][0] + 3.0:
                    ok = False
                    break
            else:
                if math.hypot(x - item[1][0], z - item[1][1]) < item[3][1] + 4.0:
                    ok = False
                    break
        if not ok:
            continue
        if any(abs(x - h[0]) < 7 and abs(z - h[1]) < 7 for h in houses[-60:]):
            continue
        trees.append([round(x, 1), round(z, 1), round(rng.uniform(0.8, 1.45), 2), rng.randrange(3)])

    # --- Escribir módulo JS ----------------------------------------------
    meta = {
        "source": "OpenStreetMap", "license": "ODbL 1.0", "url": "https://www.openstreetmap.org/copyright",
        "bbox": BBOX, "center": {"lat": LAT0, "lon": LON0}, "metersPerLat": M_LAT, "metersPerLon": round(M_LON, 2),
        "roads": len(roads), "buildings": len(buildings), "houses": len(houses), "areas": len(areas),
        "neighborhoods": len(neighborhoods), "trees": len(trees),
    }

    def js_json(obj):
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

    lines = [
        "// ARCHIVO GENERADO por tools/build_map.py. No editar a mano.",
        "// Datos: © colaboradores de OpenStreetMap, licencia ODbL 1.0 (https://www.openstreetmap.org/copyright).",
        "// Coordenadas en metros: x = este, z = sur (z negativo = norte).",
        f"export const MAP_INFO = {js_json(meta)};",
        f"export const HOUSE_COLORS = {js_json(HOUSE_COLORS)};",
        f"export const ROOF_COLORS = {js_json(ROOF_COLORS)};",
        "export const ROADS = [",
    ]
    for r in roads:
        lines.append(js_json(r) + ",")
    lines.append("];")
    lines.append("export const AREAS = [")
    for a in areas:
        a["points"] = [[p[0], p[1]] for p in a["points"]]
        lines.append(js_json(a) + ",")
    lines.append("];")
    lines.append("export const WATERS = [")
    for w in waters:
        lines.append(js_json(w) + ",")
    lines.append("];")
    lines.append("export const BUILDINGS = [")
    for b in buildings:
        lines.append(js_json(b) + ",")
    lines.append("];")
    lines.append("export const NEIGHBORHOODS = " + js_json(neighborhoods) + ";")
    lines.append("export const POIS = " + js_json(pois) + ";")
    lines.append("export const HOUSES = [")
    for h in houses:
        lines.append(js_json(h) + ",")
    lines.append("];")
    lines.append("export const TREES = " + js_json(trees) + ";")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Escrito {OUT} ({OUT.stat().st_size/1024:.1f} KB): {meta}", file=sys.stderr)


if __name__ == "__main__":
    main()
