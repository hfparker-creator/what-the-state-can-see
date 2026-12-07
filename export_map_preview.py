import pandas as pd
import geopandas as gpd
import folium
import leafmap.foliumap as leafmap
from shapely import wkt

points = pd.read_csv("data/dmv_sf_points_final.csv")
points["accident_date"] = pd.to_datetime(points["accident_date"])
placed = points[points["geocode_status"].isin(["matched_intersection", "matched_block"])].copy()

TIER_COLORS = {"gray": "#b0b0b0", "light": "#e8a33d", "dark": "#c0392b"}

m = leafmap.Map(center=[37.7749, -122.4194], zoom=13, tiles="OpenStreetMap")

hin = pd.read_csv("AVprojectdata/2024_High_Injury_Network_20261202.csv")
hin["geometry"] = hin["geom"].apply(wkt.loads)
hin_gdf = gpd.GeoDataFrame(hin, geometry="geometry", crs="EPSG:4326")
m.add_gdf(
    hin_gdf[["street_name", "geometry"]],
    layer_name="2024 High Injury Network",
    style={"color": "#f2a900", "weight": 3, "opacity": 0.6},
    info_mode=None,
    zoom_to_layer=False,
)

for _, row in placed.iterrows():
    writer = row["company"].split(",")[0].split(" LLC")[0]
    other_record = "no other record" if row["source_tier"] == "gray" else (
        "confirmed by a nearby DataSF police-reported injury crash" if row["source_tier"] == "dark"
        else "also reported to NHTSA (same company, second filing)"
    )
    popup = folium.Popup(
        f"<b>written by {writer}</b><br>"
        f"{row['accident_date'].date()} &mdash; {row['company']}<br>"
        f"AV was: {row['av_movement']}<br>"
        f"hit: {row['crash_with']}<br>"
        f"injury: {'yes' if row['injury'] else 'no'}<br>"
        f"location: {row['location_text']}<br>"
        f"other records: {other_record}<br>"
        f"<i>{str(row['narrative'])[:280]}...</i>",
        max_width=320,
    )
    folium.CircleMarker(
        location=[row["lat"], row["lon"]],
        radius=8,
        color="#ffffff",
        weight=2,
        fill=True,
        fill_color=TIER_COLORS[row["source_tier"]],
        fill_opacity=0.95,
        popup=popup,
        tooltip=f"{row['company']} — {row['accident_date'].date()} — {row['source_tier']}",
    ).add_to(m)

m.add_legend(title="How many sources back this up", legend_dict=TIER_COLORS)
m.save("map_preview.html")
print("saved map_preview.html")
