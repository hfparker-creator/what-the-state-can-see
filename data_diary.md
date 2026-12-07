# Data Diary

Every real obstacle hit while building this project, in roughly the order I hit them. Most of these turned into findings in their own right, not just footnotes.

## DMV collision reports

The DMV's collision report page, where every OL 316 PDF used to be listed, is gone. It returns a plain 404 now. It turns out the state switched manufacturers over to filing through NHTSA's federal reporting system on April 28, 2026, and the old page just wasn't kept up. The individual PDF files are still live on dmv.ca.gov, it's only the index page linking to them that disappeared. I recovered the full list of links from a Wayback Machine snapshot taken April 19, 2026, nine days before the switch. If I hadn't thought to check archive.org, this entire map doesn't exist.

Of 851 PDFs listed on that archived page, I kept 750 from the manufacturers that actually operate in SF (Waymo, Cruise, Zoox, Transdev), including two with typos in their own filenames (`waym0`, `zoo_`). One file failed to parse entirely: a Zoox report whose redaction software had corrupted the PDF's internal structure.

The bigger surprise was that these are fillable PDF forms, not scans or plain text. `pypdf` reads the filled-in values straight out of the form fields, which means no OCR and no regex-against-raw-text was needed for things like date, company, or the narrative. Two form revisions exist across this date range (2017 and 2020), but every field name I actually needed is identical between them.

## Filtering to San Francisco

These companies file statewide, not just for SF. Out of 741 successfully parsed PDFs, only 257 were SF reports from 2023 onward. I used the form's own City field for this rather than scanning the narrative for "San Francisco," since a narrative can mention a different city in passing (one Waymo report's narrative described an LA crash, with Venice and Los Angeles filled into the City/County fields correctly).

## Geocoding

The project's own street-intersection file I'd pulled first (`export.csv`, DataSF's "List of Streets and Intersections") turned out to be street segments with address ranges, not points, no lat/long at all. The dataset that actually has coordinates is a different one, "Map of Street Intersections," structured as one row per street name per intersection node. I needed both in the end: narratives describe a location two ways, a cross street ("Hyde St. and Sutter St.") or a block address ("1699 13th St"), and each needs a different dataset to resolve.

Adding the block-address path using the segment file's address ranges nearly doubled the placement rate, from 39.7% to 58.8% of SF reports geocoded. The remaining 41% are either genuinely vague ("approaching," "between 7th and 8th"), reference a highway ramp or parking lot, or name a street that isn't in San Francisco's own municipal street file at all. Bayshore Boulevard is the clearest example: it's a state highway, and the city's street dataset simply doesn't carry it. That's not a data error, it's a real seam between two levels of government's infrastructure records.

The placement rate itself turned into a finding. It isn't evenly distributed: Cruise reports go unplaced 10% of the time, Waymo 38%, Zoox 59%. The companies write narratives with very different amounts of locational precision, and that difference is itself something the public record quietly inherits.

## Crash-partner checkboxes undercount

The OL 316 form has checkboxes for whether a pedestrian or bicyclist was involved. Across all 257 SF reports, zero had the Pedestrian box checked, despite several narratives describing yielding to pedestrians right before the actual point of contact. One Zoox report records a skateboarder under a generic "Other" checkbox instead of anything specific. Reading the narrative text directly for keywords (pedestrian, cyclist, scooter, skateboard) and overriding the checkbox fixed this: 0 became 8 for pedestrians, 8 became 19 for cyclist/scooter. The company's own structured fields undercount the thing they exist to classify.

## Matching DMV to NHTSA and DataSF

Date and location can't be used to match a DMV report to its NHTSA counterpart, since NHTSA redacts location almost entirely and the two forms don't share a report ID. I matched on company, month, time of day, and crash partner, using narrative text similarity as a tiebreaker when more than one candidate fit (both reports are written by the same company about the same event, so the wording overlaps even when the forms don't match on any ID). 219 of 257 matched.

Matching geocoded points against DataSF's police-reported injury crashes (within 120 meters and one day) only works for the 151 placed reports, and only 10 of those matched. That's expected, not a bug: DataSF only records injury crashes, and most AV collisions in this dataset are low-speed, no-injury events.

Putting the tiers together: 96% of these 257 reports have no confirmation beyond the company's own account, gray or light, it's still the company telling the state what happened. Only 10 reports (4%) have an outside, police-sourced record backing them up.

## CPUC trip data

The CPUC's quarterly filings are supposed to show trip volume by census tract, which I needed for a choropleth layer. Across the 20 quarterly files that actually contained tract-level data, 75% of SF tract-month trip counts are redacted. But that number hides something sharper: Cruise's 2023 filings were 0% redacted, every single value is a real number, while Waymo's current filings are 89% redacted. The company that's actually still operating in SF is the one whose trip data the public can no longer see. The choropleth this project can build is mostly a snapshot of 2023 Cruise-era trips, not a current picture of anything.

Also: San Francisco County's 244 census tracts include two that aren't really the city at all, the Farallon Islands (30 miles offshore) and a zero-land open-water tract. Both had to be dropped from the choropleth or they'd distort it.

## Tooling problems that ate real time

- The project's Jupyter kernel (`urp535_venv`) was silently pointing at a stale Python path, left over from when the project folder lived somewhere else. It ran on system Python with none of the installed packages, no error, it would have just silently had a different environment than intended. Re-registering it fixed every notebook in the project, not just the one I was working on.
- `pip` and `jupyter`'s own command-line entry points in that same venv had the identical stale-path problem; running them as `python3 -m pip` / `python3 -m jupyter` instead worked around it.
- Streamlit's default CartoDB basemap tile came back as a "key required" watermark image in this environment, even though the actual HTTP request succeeded with a 200. Switched to plain OpenStreetMap tiles.
- `leafmap`'s `add_data()` choropleth helper rendered the census tract polygons as a corrupted vertical stripe instead of the actual tract shapes, for reasons I didn't chase down. Plain `folium.Choropleth` with the same data worked correctly on the first try.
- `analysis.py`, the original NHTSA/DataSF analysis script, had been pointing at a `data/` folder that never existed in this project (the real files live in `AVprojectdata/`, under slightly different filenames). It had been broken since early in the project and only surfaced once the map's side panel needed the chart it produces.
