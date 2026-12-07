import pandas as pd
import geopandas as gpd
import streamlit as st
import folium
import leafmap.foliumap as leafmap
from shapely import wkt

st.set_page_config(page_title="Autonomous vehicle crash reporting: who says what?", layout="wide")

st.title("Autonomous vehicle crash reporting: who says what?")
st.caption("Mapping the Gaps in SF Robotaxi Oversight — when a robotaxi crashes in San Francisco, what actually becomes public data, who writes it, and what never gets recorded at all?")

points = pd.read_csv("data/dmv_sf_points_final.csv")
points["accident_date"] = pd.to_datetime(points["accident_date"])
placed = points[points["geocode_status"].isin(["matched_intersection", "matched_block"])].copy()
unplaced = points[~points["geocode_status"].isin(["matched_intersection", "matched_block"])].copy()

COMPANY_COLORS = {"Waymo LLC": "#1f77b4", "Zoox, Inc.": "#9b59b6", "Cruise/GM": "#e3342f"}
TIER_COLORS = {"gray": "#b0b0b0", "light": "#e8a33d", "dark": "#c0392b"}
TIER_MEANING = {
    "gray": "only the company's own report",
    "light": "also filed with NHTSA",
    "dark": "independently confirmed",
}

# date windows are deliberately a little loose, these are reporting-era boundaries, not hard cutoffs
CHAPTERS = {
    "1. Driverless debut, and Cruise's exit": {
        "start": "2023-01-01", "end": "2023-12-31",
        "text": (
            "In early 2023, Cruise and Waymo were both running driverless robotaxis "
            "around San Francisco, no safety driver behind the wheel. That ended for "
            "Cruise on October 2, 2023, when one of its AVs dragged a pedestrian who "
            "had already been thrown into its path by a hit-and-run driver. The DMV "
            "suspended Cruise's permit three weeks later."
        ),
    },
    "2. A quiet year, then a richer form": {
        "start": "2024-01-01", "end": "2025-03-31",
        "text": (
            "With Cruise gone, Waymo ran almost alone in SF through 2024. On January "
            "1, 2025, CPUC's quarterly reporting template got richer, trip counts and "
            "collisions broken out by census tract instead of just citywide totals. "
            "Richer didn't mean less redacted: Cruise's 2023 filings were never "
            "redacted; Waymo's current ones almost always are (toggle the trip layer "
            "below to see it)."
        ),
    },
    "3. The rule loosens, a blank zone opens": {
        "start": "2025-04-01", "end": "2025-09-30",
        "text": (
            "On June 16, 2025, NHTSA let AV companies skip filing for a narrow class "
            "of minor crash: the AV was hit, under $1,000 damage, nobody hospitalized, "
            "no tow. Reported Waymo SF incidents dropped by more than half within "
            "months. Weeks later, Tesla launched a robotaxi service staffed with a "
            "human safety monitor, which under California's rules makes it not an "
            "autonomous vehicle at all. NHTSA's database shows 65 Tesla crash reports "
            "nationwide (mostly Austin and Dallas) and zero in California. If that "
            "service ever ran in SF, this map would have no way to see it."
        ),
    },
    "4. Zoox opens up, Waymo keeps growing": {
        "start": "2025-10-01", "end": "2026-06-30",
        "text": (
            "Late in 2025, Zoox opened its SF service to the public for the first "
            "time, and Waymo kept expanding onto freeways and down the Peninsula. "
            "More vehicles on the road, and per this map's own geocoding, Zoox's "
            "narratives are the vaguest of the three companies: 59% of its reports "
            "can't be placed on a map at all, against 38% for Waymo and 10% for "
            "Cruise."
        ),
    },
    "5. Police can finally cite the car": {
        "start": "2026-07-01", "end": "2026-07-31",
        "text": (
            "Starting July 1, 2026, AB 1777 lets police issue a notice of "
            "noncompliance directly to a driverless car that breaks a traffic law, "
            "closing a gap where there was no driver to cite. No DMV collision "
            "reports from this window are in the data this project pulled (current "
            "through about March 2026), so whatever this changed isn't visible here "
            "yet. That gap is the point: the public record lags policy by months."
        ),
    },
    "6. Waymo approved across the whole Bay": {
        "start": "2026-08-01", "end": "2026-12-31",
        "text": (
            "In August 2026, Waymo's driverless permit was approved across the "
            "entire Bay Area, well past San Francisco's borders. Extending this "
            "project's map past SF city limits would be the natural next step. Same "
            "caveat as the last chapter: no DMV reports from this period exist in "
            "the current data pull."
        ),
    },
}

if "chapter" not in st.session_state:
    st.session_state.chapter = "All time"

st.write("")
icon_cols = st.columns(7)
icons = ["⌂"] + ["①", "②", "③", "④", "⑤", "⑥"]
keys = ["All time"] + list(CHAPTERS.keys())
for col, icon, key in zip(icon_cols, icons, keys):
    with col:
        if st.button(icon, use_container_width=True, help=key):
            st.session_state.chapter = key

active_chapter = CHAPTERS.get(st.session_state.chapter)
if active_chapter:
    st.markdown(f"**{st.session_state.chapter}**")
    st.write(active_chapter["text"])
    date_mask = placed["accident_date"].between(active_chapter["start"], active_chapter["end"])
else:
    date_mask = pd.Series(True, index=placed.index)

with st.sidebar:
    st.write(f"{len(points)} reports · {len(placed)} placed ({len(placed) / len(points):.0%}) · {len(unplaced)} unplaced")
    st.write(f"{(points['source_tier'] != 'dark').mean():.0%} have no outside confirmation")
    st.divider()

    color_by = st.radio("Color by", ["Source confirmation", "Company"], label_visibility="collapsed")
    if color_by == "Source confirmation":
        st.caption("  ·  ".join(TIER_MEANING.values()))

    companies = st.multiselect("Company", options=list(COMPANY_COLORS), default=list(COMPANY_COLORS), label_visibility="collapsed")
    injury_only = st.checkbox("Injury crashes only")
    show_hin = st.checkbox("High Injury Network", value=True)
    show_trips = st.checkbox("CPUC trips by tract")

    st.divider()
    with st.expander("What else never made it onto this map"):
        st.markdown(
            "- NHTSA's own federal filings redact location 97.9% of the time (1,380 SF reports, 1,179 incidents). "
            "This project's points come from DMV filings instead.\n"
            "- Pedestrians are 2.5% of AV injury crashes vs. 21.8% of all SF injury crashes (p = 0.0001). "
            "Cyclists/scooters run the other way: 21.2% vs. 14.4%.\n"
            "- Tesla's robotaxi reports zero AV crashes anywhere, including California — a human safety "
            "monitor keeps it outside the legal definition of autonomous (chapter 3)."
        )
        st.image("sf_nhtsa_monthly.png")

shown = placed[date_mask & placed["company"].isin(companies)]
if injury_only:
    shown = shown[shown["injury"]]

m = leafmap.Map(center=[37.7749, -122.4194], zoom=13, tiles="OpenStreetMap")

if show_hin:
    hin = pd.read_csv("AVprojectdata/2024_High_Injury_Network_20261202.csv")
    hin["geometry"] = hin["geom"].apply(wkt.loads)
    hin_gdf = gpd.GeoDataFrame(hin, geometry="geometry", crs="EPSG:4326")
    m.add_gdf(
        hin_gdf[["street_name", "geometry"]],
        layer_name="2024 High Injury Network",
        style={"color": "#9e9e9e", "weight": 1.5, "opacity": 0.5},
        info_mode=None,
        zoom_to_layer=False,
    )

if show_trips:
    tracts = gpd.read_file("AVprojectdata/sf_census_tracts.gpkg").to_crs("EPSG:4326")
    tracts = tracts[~tracts["GEOID"].isin(["06075980401", "06075990100"])]  # Farallones + open-water tract
    trips = pd.read_csv("data/cpuc_sf_trips_by_tract.csv", dtype={"tract": str})
    tract_trips = tracts.merge(trips, left_on="GEOID", right_on="tract", how="left")

    has_data = tract_trips.dropna(subset=["total_trips"]).copy()
    folium.Choropleth(
        geo_data=has_data[["GEOID", "geometry"]].to_json(),
        data=has_data,
        columns=["GEOID", "total_trips"],
        key_on="feature.properties.GEOID",
        fill_color="YlOrRd",
        fill_opacity=0.75,
        line_opacity=0.3,
        legend_name="CPUC trips by tract (mostly 2023, where not redacted)",
        nan_fill_color="white",
        name="CPUC trips by tract",
    ).add_to(m)

for _, row in shown.iterrows():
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
    color = TIER_COLORS[row["source_tier"]] if color_by == "Source confirmation" else COMPANY_COLORS.get(row["company"], "#333333")
    folium.CircleMarker(
        location=[row["lat"], row["lon"]],
        radius=8,
        color="#ffffff",
        weight=2,
        fill=True,
        fill_color=color,
        fill_opacity=0.95,
        popup=popup,
        tooltip=f"{row['company']} — {row['accident_date'].date()} — {row['source_tier']}",
    ).add_to(m)

if color_by == "Source confirmation":
    legend = {TIER_MEANING[tier]: color for tier, color in TIER_COLORS.items()}
    m.add_legend(title="How many sources back this up", legend_dict=legend)
else:
    m.add_legend(title="Reported by", legend_dict=COMPANY_COLORS)
m.to_streamlit(height=720)

st.caption(f"{len(shown)} placed reports shown · {len(unplaced)} more exist citywide but could not be mapped")
