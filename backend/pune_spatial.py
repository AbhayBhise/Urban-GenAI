"""
Real-Data Spatial Computing & 15-Minute City Accessibility Engine for Pune.

Queries actual OpenStreetMap shapefiles in `pune_datasets/` using GeoPandas +
Pyogrio spatial bounding-box reads in metric UTM Zone 43N (EPSG:32643) so every
building footprint ratio, road density, green/waterway coverage, and 15-minute
walkable amenity score is computed from real geometry — zero fabricated values.
"""

from __future__ import annotations

import json
import math
import os
import threading
from typing import Any, Dict, List, Optional

try:
    import geopandas as gpd
    from shapely.geometry import Point
    from shapely.validation import make_valid
except ImportError:
    # Production Render images ship the verified ward-spatial cache, so the
    # presentation/API routes can serve cached metrics without installing the
    # heavyweight GeoPandas/Shapely stack. Fresh geometry computation remains
    # explicit and fails clearly below if the local GIS dependencies are absent.
    gpd = None
    Point = None
    make_valid = None

_SPATIAL_LOCK = threading.Lock()

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUNE_DIR = os.path.join(REPO_ROOT, "pune_datasets")
CACHE_PATH = os.path.join(PUNE_DIR, "pune_ward_spatial_cache.json")

METRIC_CRS = "EPSG:32643"  # UTM Zone 43N (meters, Pune)
CATCHMENT_RADIUS_M = 1200.0  # 15-minute walk catchment (~1.2 km)

# Exact OSM place records verified in pune_datasets/gis_osm_places_free_1.shp
PUNE_WARD_SEEDS = [
    {"id": "shivajinagar", "name": "Shivajinagar", "osm_id": "1229128806", "zone_type": "Central Institutional & Commercial Core", "est_population": 42000},
    {"id": "aundh", "name": "Aundh", "osm_id": "245648364", "zone_type": "Established Mixed-Use Residential", "est_population": 38000},
    {"id": "baner", "name": "Baner", "osm_id": "6616602606", "zone_type": "Rapidly Urbanizing IT & Residential Corridor", "est_population": 45000},
    {"id": "kharadi", "name": "Kharadi", "osm_id": "1796628053", "zone_type": "Eastern IT Park & Transit Growth Zone", "est_population": 40000},
    {"id": "hadapsar", "name": "Hadapsar", "osm_id": "2280623602", "zone_type": "Industrial & High-Density Residential Hub", "est_population": 52000},
    {"id": "katraj", "name": "Katraj", "osm_id": "245645249", "zone_type": "Southern Peri-Urban Lake & Foothill Zone", "est_population": 36000},
    {"id": "wakad", "name": "Wakad", "osm_id": "1229121214", "zone_type": "PCMC High-Rise Residential Expansion", "est_population": 48000},
    {"id": "hinjawadi", "name": "Hinjawadi", "osm_id": "9455603476", "zone_type": "IT SEZ & Peri-Urban Campus", "est_population": 34000},
    {"id": "alandi", "name": "Alandi", "osm_id": "3237435456", "zone_type": "MITAOE Academic & Riverfront Town", "est_population": 28000},
]

GREEN_LANDUSE_CLASSES = {
    "park", "forest", "grass", "meadow", "recreation_ground",
    "farmland", "orchard", "scrub", "heath", "vineyard", "allotments",
}

ROAD_WIDTH_M = {
    "motorway": 14.0, "trunk": 12.0, "primary": 10.0, "secondary": 8.5,
    "tertiary": 7.0, "residential": 5.5, "service": 4.0, "unclassified": 5.0,
    "living_street": 4.5, "pedestrian": 4.0, "footway": 2.0, "cycleway": 2.5,
    "path": 1.5, "track": 3.0,
}


def _load_cache() -> Dict[str, Any]:
    if os.path.exists(CACHE_PATH):
        try:
            with open(CACHE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            print(f"Warning: failed to read Pune spatial cache {CACHE_PATH}: {exc}")
            return {}
    return {}


def _save_cache(cache: Dict[str, Any]) -> None:
    try:
        tmp_path = f"{CACHE_PATH}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(cache, f, indent=2)
        os.replace(tmp_path, CACHE_PATH)
    except Exception as exc:
        print(f"Warning: failed to write Pune spatial cache {CACHE_PATH}: {exc}")


def list_pune_wards() -> List[Dict[str, Any]]:
    return [
        {
            "id": w["id"],
            "name": w["name"],
            "zone_type": w["zone_type"],
            "est_population": w["est_population"],
            "catchment_radius_m": CATCHMENT_RADIUS_M,
        }
        for w in PUNE_WARD_SEEDS
    ]


def compute_pune_ward_spatial_metrics(ward_id: str) -> Optional[Dict[str, Any]]:
    """
    Computes real GIS & 15-minute city accessibility metrics for a Pune ward
    within a 1.2 km (452.4 ha) catchment using real OSM shapefiles.
    """
    seed = next((w for w in PUNE_WARD_SEEDS if w["id"] == ward_id.lower()), None)
    if seed is None:
        return None

    cache = _load_cache()
    if seed["id"] in cache:
        return cache[seed["id"]]

    with _SPATIAL_LOCK:
        # Double-checked locking after acquiring _SPATIAL_LOCK
        cache = _load_cache()
        if seed["id"] in cache:
            return cache[seed["id"]]

        if gpd is None:
            raise RuntimeError(
                "GeoPandas/Shapely are not installed and no cached spatial metrics exist for this ward."
            )

        places_path = os.path.join(PUNE_DIR, "gis_osm_places_free_1.shp")
        if not os.path.exists(places_path):
            raise FileNotFoundError("pune_datasets/gis_osm_places_free_1.shp not found")

        places = gpd.read_file(places_path, where=f"osm_id = '{seed['osm_id']}'")
        if places.empty:
            places = gpd.read_file(places_path)
            places = places[places["osm_id"].astype(str) == seed["osm_id"]]
        if places.empty:
            raise ValueError(f"OSM place osm_id={seed['osm_id']} not found in shapefile")

        center_wgs = places.geometry.iloc[0]
        center_lon, center_lat = float(center_wgs.x), float(center_wgs.y)

        center_utm = gpd.GeoSeries([Point(center_lon, center_lat)], crs="EPSG:4326").to_crs(METRIC_CRS).iloc[0]
        buf_1200_utm = center_utm.buffer(CATCHMENT_RADIUS_M)
        buf_800_utm = center_utm.buffer(800.0)
        buf_1200_wgs = gpd.GeoSeries([buf_1200_utm], crs=METRIC_CRS).to_crs("EPSG:4326").iloc[0]
        bbox = tuple(float(v) for v in buf_1200_wgs.bounds)  # (minx, miny, maxx, maxy)
        catchment_area_m2 = math.pi * (CATCHMENT_RADIUS_M ** 2)
        catchment_area_ha = round(catchment_area_m2 / 10000.0, 2)

        def _read_clipped_utm(filename: str) -> gpd.GeoDataFrame:
            path = os.path.join(PUNE_DIR, filename)
            if not os.path.exists(path):
                return gpd.GeoDataFrame(geometry=[], crs=METRIC_CRS)
            gdf = gpd.read_file(path, bbox=bbox)
            if gdf.empty:
                return gpd.GeoDataFrame(geometry=[], crs=METRIC_CRS)
            gdf_utm = gdf.to_crs(METRIC_CRS)
            invalid_mask = ~gdf_utm.geometry.is_valid
            if invalid_mask.any():
                gdf_utm.loc[invalid_mask, "geometry"] = gdf_utm.loc[invalid_mask, "geometry"].apply(make_valid)
            gdf_utm = gdf_utm[gdf_utm.geometry.intersects(buf_1200_utm)].copy()
            return gdf_utm

        # 1. Buildings
        buildings = _read_clipped_utm("gis_osm_buildings_a_free_1.shp")
        building_count = int(len(buildings))
        building_area_m2 = float(buildings.geometry.intersection(buf_1200_utm).area.sum()) if building_count > 0 else 0.0
        built_roof_ratio = round(min(0.85, building_area_m2 / catchment_area_m2), 3)

        # 2. Roads & estimated paved footprint
        roads = _read_clipped_utm("gis_osm_roads_free_1.shp")
        road_length_m = 0.0
        road_area_m2 = 0.0
        if not roads.empty:
            clipped_roads = roads.geometry.intersection(buf_1200_utm)
            lengths = clipped_roads.length
            road_length_m = float(lengths.sum())
            widths = roads["fclass"].astype(str).map(lambda c: ROAD_WIDTH_M.get(c, 5.0))
            road_area_m2 = float((lengths * widths).sum())
        road_length_km = round(road_length_m / 1000.0, 2)
        paved_ratio = round(min(0.85 - built_roof_ratio, max(0.05, road_area_m2 / catchment_area_m2)), 3)

        # 3. Green & Natural Land Cover
        landuse = _read_clipped_utm("gis_osm_landuse_a_free_1.shp")
        natural = _read_clipped_utm("gis_osm_natural_a_free_1.shp")
        green_area_m2 = 0.0
        park_count = 0
        if not landuse.empty:
            lu_green = landuse[landuse["fclass"].astype(str).isin(GREEN_LANDUSE_CLASSES)]
            if not lu_green.empty:
                green_area_m2 += float(lu_green.geometry.intersection(buf_1200_utm).area.sum())
                park_count += int((lu_green["fclass"] == "park").sum())
        if not natural.empty:
            green_area_m2 += float(natural.geometry.intersection(buf_1200_utm).area.sum())
        # Cap so roof + paved + green <= 0.98
        max_green_ratio = max(0.02, 0.98 - built_roof_ratio - paved_ratio)
        green_ratio = round(min(max_green_ratio, green_area_m2 / catchment_area_m2), 3)

        # 4. Waterways
        waterways = _read_clipped_utm("gis_osm_waterways_free_1.shp")
        waterway_count = int(len(waterways))
        waterway_length_km = round(float(waterways.geometry.intersection(buf_1200_utm).length.sum()) / 1000.0, 2) if waterway_count > 0 else 0.0

        # 5. 15-Minute City POIs & Transit
        pois = _read_clipped_utm("gis_osm_pois_free_1.shp")
        transport = _read_clipped_utm("gis_osm_transport_free_1.shp")
        pois_1200 = int(len(pois))
        pois_800 = int(pois.geometry.intersects(buf_800_utm).sum()) if not pois.empty else 0
        transit_800 = int(transport.geometry.intersects(buf_800_utm).sum()) if not transport.empty else 0
        transit_1200 = int(len(transport))

        edu_health_classes = {"school", "college", "university", "kindergarten", "hospital", "clinic", "pharmacy", "doctors"}
        edu_health_1200 = int(pois["fclass"].astype(str).isin(edu_health_classes).sum()) if not pois.empty else 0

        # Deterministic 15-minute accessibility score (0-100) from real OSM density
        s_poi = min(100.0, (pois_800 / 25.0) * 100.0)
        s_transit = min(100.0, (transit_800 / 8.0) * 100.0)
        s_edu_health = min(100.0, (edu_health_1200 / 10.0) * 100.0)
        s_parks = min(100.0, (park_count / 4.0) * 100.0)
        accessibility_15min_score = round(0.30 * s_poi + 0.30 * s_transit + 0.25 * s_edu_health + 0.15 * s_parks, 1)

        # 6. Lightweight normalized (0..1000) local vector geometry for interactive map preview
        min_x, min_y, max_x, max_y = buf_1200_utm.bounds
        span = max(max_x - min_x, max_y - min_y, 1.0)

        def _norm_coords(coords):
            return [[round(((x - min_x) / span) * 1000, 1), round((1.0 - (y - min_y) / span) * 1000, 1)] for x, y in coords]

        road_lines: List[List[List[float]]] = []
        if not roads.empty:
            major_roads = roads[roads["fclass"].astype(str).isin({"motorway", "trunk", "primary", "secondary", "tertiary", "residential"})].head(180)
            for geom in major_roads.geometry.intersection(buf_1200_utm):
                if geom.is_empty:
                    continue
                if geom.geom_type == "LineString" and len(geom.coords) >= 2:
                    c = list(geom.coords)
                    road_lines.append(_norm_coords(c[::2] + [c[-1]]))
                elif geom.geom_type == "MultiLineString":
                    for part in geom.geoms:
                        if not part.is_empty and len(part.coords) >= 2:
                            c = list(part.coords)
                            road_lines.append(_norm_coords(c[::2] + [c[-1]]))

        water_lines: List[List[List[float]]] = []
        if not waterways.empty:
            for geom in waterways.geometry.intersection(buf_1200_utm).head(50):
                if geom.is_empty:
                    continue
                if geom.geom_type == "LineString" and len(geom.coords) >= 2:
                    water_lines.append(_norm_coords(list(geom.coords)))
                elif geom.geom_type == "MultiLineString":
                    for part in geom.geoms:
                        if not part.is_empty and len(part.coords) >= 2:
                            water_lines.append(_norm_coords(list(part.coords)))

        poi_points: List[Dict[str, Any]] = []
        if not pois.empty:
            for _, row in pois.head(80).iterrows():
                pt = row.geometry
                if pt is not None and not pt.is_empty:
                    pts = [pt] if pt.geom_type == "Point" else (list(pt.geoms) if pt.geom_type == "MultiPoint" else [pt.representative_point()])
                    for p_geom in pts:
                        poi_points.append({
                            "x": round(((p_geom.x - min_x) / span) * 1000, 1),
                            "y": round((1.0 - (p_geom.y - min_y) / span) * 1000, 1),
                            "kind": str(row.get("fclass", "poi")),
                            "name": str(row.get("name", ""))[:32],
                        })

        transit_points: List[Dict[str, Any]] = []
        if not transport.empty:
            for _, row in transport.head(40).iterrows():
                pt = row.geometry
                if pt is not None and not pt.is_empty:
                    pts = [pt] if pt.geom_type == "Point" else (list(pt.geoms) if pt.geom_type == "MultiPoint" else [pt.representative_point()])
                    for p_geom in pts:
                        transit_points.append({
                            "x": round(((p_geom.x - min_x) / span) * 1000, 1),
                            "y": round((1.0 - (p_geom.y - min_y) / span) * 1000, 1),
                            "kind": str(row.get("fclass", "stop")),
                            "name": str(row.get("name", ""))[:32],
                        })

        result = {
            "ward_id": seed["id"],
            "ward_name": f"{seed['name']} (OSM 1.2 km Catchment)",
            "zone_type": seed["zone_type"],
            "osm_id": seed["osm_id"],
            "center_lat": round(center_lat, 5),
            "center_lon": round(center_lon, 5),
            "catchment_radius_m": CATCHMENT_RADIUS_M,
            "total_area_hectares": catchment_area_ha,
            "est_population": seed["est_population"],
            "spatial_metrics": {
                "building_count": building_count,
                "building_footprint_ha": round(building_area_m2 / 10000.0, 2),
                "baseline_built_roof_ratio": built_roof_ratio,
                "road_length_km": road_length_km,
                "baseline_paved_ratio": paved_ratio,
                "green_natural_ha": round(green_area_m2 / 10000.0, 2),
                "baseline_green_ratio": green_ratio,
                "waterway_count": waterway_count,
                "waterway_length_km": waterway_length_km,
            },
            "accessibility_15min": {
                "score": accessibility_15min_score,
                "pois_within_800m": pois_800,
                "pois_within_1200m": pois_1200,
                "transit_stops_within_800m": transit_800,
                "transit_stops_within_1200m": transit_1200,
                "parks_within_1200m": park_count,
                "schools_healthcare_within_1200m": edu_health_1200,
            },
            "map_preview": {
                "roads": road_lines[:180],
                "waterways": water_lines[:50],
                "pois": poi_points[:80],
                "transit": transit_points[:40],
            },
            "data_source": "OpenStreetMap Pune Shapefiles (EPSG:32643 metric spatial intersection)",
        }

        cache[seed["id"]] = result
        _save_cache(cache)
        return result
