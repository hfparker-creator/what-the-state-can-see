import textwrap
import pandas as pd
import geopandas as gpd
from shapely import wkt
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

CRS_M = 3857
TIER_COLORS = {"gray": "#b0b0b0", "light": "#e8a33d", "dark": "#c0392b"}

points = pd.read_csv("data/dmv_sf_points_final.csv")
points["accident_date"] = pd.to_datetime(points["accident_date"])
placed = points[points["geocode_status"].isin(["matched_intersection", "matched_block"])].copy()
gdf_all = gpd.GeoDataFrame(placed, geometry=gpd.points_from_xy(placed["lon"], placed["lat"]), crs="EPSG:4326").to_crs(CRS_M)

tracts = gpd.read_file("AVprojectdata/sf_census_tracts.gpkg").to_crs(CRS_M)
tracts = tracts[~tracts["GEOID"].isin(["06075980401", "06075990100"])]

# ---------------------------------------------------------------------------
# figure: chapter view mockup (SF screenshot stands in for the app's own
# chapter panel, since this script can't capture the live Streamlit UI chrome)
# ---------------------------------------------------------------------------
chapter_text = (
    "In early 2023, Cruise and Waymo were both running driverless robotaxis around "
    "San Francisco, no safety driver behind the wheel. That ended for Cruise on "
    "October 2, 2023, when one of its AVs dragged a pedestrian who had already been "
    "thrown into its path by a hit-and-run driver. The DMV suspended Cruise's permit "
    "three weeks later."
)
ch1 = gdf_all[(gdf_all["accident_date"] >= "2023-01-01") & (gdf_all["accident_date"] <= "2023-12-31")]

BANNER_FRAC = 0.20
fig = plt.figure(figsize=(8, 10))
ax = fig.add_axes([0.03, 0.02, 0.94, 1 - BANNER_FRAC - 0.03])
tracts.boundary.plot(ax=ax, color="#dddddd", linewidth=0.5, zorder=1)
for tier, color in TIER_COLORS.items():
    sub = ch1[ch1["source_tier"] == tier]
    ax.scatter(sub.geometry.x, sub.geometry.y, s=60, color=color, edgecolor="white",
               linewidth=0.8, label=f"{tier} (n={len(sub)})", zorder=3)
ax.set_xlim(*tracts.total_bounds[[0, 2]])
ax.set_ylim(*tracts.total_bounds[[1, 3]])
ax.set_aspect("equal")
ax.set_axis_off()
ax.legend(loc="lower left", frameon=True, fontsize=9, title="Chapter 1 reports")

box = FancyBboxPatch((0.02, 1 - BANNER_FRAC), 0.96, BANNER_FRAC - 0.01, transform=fig.transFigure,
                      boxstyle="round,pad=0.01", linewidth=0,
                      facecolor="#eef2f7", zorder=10)
fig.patches.append(box)
fig.text(0.06, 1 - 0.04, "Chapter 1 — Driverless debut, and Cruise's exit",
          fontsize=13, weight="bold", va="top", zorder=11)
wrapped = "\n".join(textwrap.wrap(chapter_text, width=78))
fig.text(0.06, 1 - 0.075, wrapped, fontsize=9.5, va="top", linespacing=1.6, zorder=11)
plt.savefig("fig_chapter_view.png", dpi=180)
plt.close()

# ---------------------------------------------------------------------------
# figure: cpuc choropleth
# ---------------------------------------------------------------------------
trips = pd.read_csv("data/cpuc_sf_trips_by_tract.csv", dtype={"tract": str})
tract_trips = tracts.merge(trips, left_on="GEOID", right_on="tract", how="left")

fig, ax = plt.subplots(figsize=(8, 9))
tract_trips.plot(ax=ax, column="total_trips", cmap="YlOrRd", linewidth=0.3,
                  edgecolor="#888888", missing_kwds={"color": "white", "edgecolor": "#cccccc"},
                  legend=True, legend_kwds={"label": "CPUC-reported trips (mostly 2023, where not redacted)",
                                             "shrink": 0.6})
ax.set_xlim(*tracts.total_bounds[[0, 2]])
ax.set_ylim(*tracts.total_bounds[[1, 3]])
ax.set_aspect("equal")
ax.set_axis_off()
ax.set_title("CPUC trip volume by census tract", fontsize=13, weight="bold")
plt.tight_layout()
plt.savefig("fig_cpuc_choropleth.png", dpi=180)
plt.close()

print("saved fig_chapter_view.png, fig_cpuc_choropleth.png")
