import pandas as pd
import geopandas as gpd
from shapely import wkt
import matplotlib.pyplot as plt
from matplotlib_scalebar.scalebar import ScaleBar

CRS_M = 3857

points = pd.read_csv("data/dmv_sf_points_final.csv")
placed = points[points["geocode_status"].isin(["matched_intersection", "matched_block"])].copy()
gdf = gpd.GeoDataFrame(placed, geometry=gpd.points_from_xy(placed["lon"], placed["lat"]), crs="EPSG:4326").to_crs(CRS_M)

tracts = gpd.read_file("AVprojectdata/sf_census_tracts.gpkg").to_crs(CRS_M)
tracts = tracts[~tracts["GEOID"].isin(["06075980401", "06075990100"])]

hin = pd.read_csv("AVprojectdata/2024_High_Injury_Network_20261202.csv")
hin["geometry"] = hin["geom"].apply(wkt.loads)
hin_gdf = gpd.GeoDataFrame(hin, geometry="geometry", crs="EPSG:4326").to_crs(CRS_M)

TIER_COLORS = {"gray": "#b0b0b0", "light": "#e8a33d", "dark": "#c0392b"}

# figure 1: the map, points colored by source confirmation tier, SF's own street/tract
# data as context instead of a web basemap (no tile server dependency)
fig, ax = plt.subplots(figsize=(8, 9))
tracts.boundary.plot(ax=ax, color="#dddddd", linewidth=0.5, zorder=1)
hin_gdf.plot(ax=ax, color="#f2cf80", linewidth=0.8, alpha=0.6, zorder=2)
for tier, color in TIER_COLORS.items():
    sub = gdf[gdf["source_tier"] == tier]
    ax.scatter(sub.geometry.x, sub.geometry.y, s=55, color=color, edgecolor="white",
               linewidth=0.8, label=f"{tier} (n={len(sub)})", zorder=3)
ax.set_xlim(*tracts.total_bounds[[0, 2]])
ax.set_ylim(*tracts.total_bounds[[1, 3]])
ax.set_aspect("equal")
ax.set_axis_off()
ax.set_title("How many sources back up each SF robotaxi crash report?", fontsize=13, weight="bold")
leg = ax.legend(loc="lower left", frameon=True, fontsize=9, title="DMV + NHTSA + DataSF match")
ax.add_artist(leg)
ax.add_artist(ScaleBar(1, location="lower right", box_alpha=0.7))
plt.tight_layout()
plt.savefig("fig_source_tier_map.png", dpi=180)
plt.close()

# figure 2: geocodability by company
geocode_rate = (
    points.assign(placed=points["geocode_status"].isin(["matched_intersection", "matched_block"]))
    .groupby("company")["placed"].mean().sort_values()
)
fig, ax = plt.subplots(figsize=(7, 4))
bars = ax.barh(geocode_rate.index, (1 - geocode_rate) * 100, color="#c44e52")
ax.bar_label(bars, fmt="%.0f%% unplaced", padding=4)
ax.set_xlabel("share of reports that could not be geocoded")
ax.set_title("Narrative precision varies sharply by company", fontsize=12, weight="bold")
for s in ["top", "right"]:
    ax.spines[s].set_visible(False)
plt.tight_layout()
plt.savefig("fig_geocodability_by_company.png", dpi=180)
plt.close()

# figure 3: cpuc redaction by company
redaction = pd.read_csv("data/cpuc_sf_tract_rows.csv")
rr = redaction.groupby("company")["redacted"].mean() * 100
rr = rr[rr.index.isin(["Cruise", "Waymo"])].reindex(["Cruise", "Waymo"])
fig, ax = plt.subplots(figsize=(6, 4))
bars = ax.bar(rr.index, rr.values, color=["#4c72b0", "#c44e52"])
ax.bar_label(bars, fmt="%.0f%%", padding=4)
ax.set_ylabel("% of SF tract-months redacted")
ax.set_ylim(0, 100)
ax.set_title("CPUC trip-data redaction, by company and era", fontsize=12, weight="bold")
for s in ["top", "right"]:
    ax.spines[s].set_visible(False)
plt.tight_layout()
plt.savefig("fig_cpuc_redaction.png", dpi=180)
plt.close()

print("saved fig_source_tier_map.png, fig_geocodability_by_company.png, fig_cpuc_redaction.png")
