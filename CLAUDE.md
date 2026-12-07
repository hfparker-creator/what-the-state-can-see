# What the State Can See: Mapping the Gaps in SF Robotaxi Oversight

Final project for URP 535 (Urban Informatics, Prof. Xiaofan Liang, University of Michigan). Solo project by Hank Parker. Track 1: Critical Data and Storytelling Product.

## Working with me
- Code without comments unless I ask.
- Writing should sound plain and human. No em dashes, no AI-sounding phrasing, no padding.
- Python, in the style of the class labs: pandas, geopandas, matplotlib, scipy, Jupyter notebooks.
- Start small, get a basic version working, then improve.

## Research question
When a robotaxi crashes in San Francisco, what actually becomes public data, who writes it, and what never gets recorded at all?

Goal: the reader leaves understanding that the public safety record for robotaxis is shaped as much by reporting rules as by what happens on the street.

## Deadlines and deliverables
- In-person presentation: Dec 7, 2026 (5 min, about 5 slides: research question, then product screenshots or one finding per slide with evidence).
- Final: PDF report + code/data (GitHub link is fine). No late submissions. Check Canvas for the due date.
- PDF sections: title + track, motivations, product showcase (screenshots, link, walk through interactions), interpretation and storytelling (what the audience learns, individual experience), discussion citing class readings, optional note asking to be voted to share.
- Rubric (30 + 2 bonus): data product 18 (functional, explained with images or video, title, legend, good aesthetics), motivation/discussion 5, readings 5, format 2.
- Track 1 does NOT count a map that just overlays existing data. It needs a created metric, mapped missing data, or a view into how the data gets made.

## Professor feedback on the proposal
- Fits Track 1. Wants real data wrangling and analysis, not only policy or document analysis.
- Avoid ArcGIS StoryMaps. Use Streamlit + Leafmap (her suggestion for Python users) or maplibre-gl-storymaps + scrollama.
- Past student Streamlit example: https://uofm-urp535-chicago-energy-efficiency.streamlit.app/ and the opengeos/streamlit-geospatial repo.
- Document the data struggles and turn them into a critical take on why this data is hard to get.
- Key challenge: balance objective data on what happens with honesty about what crash data does and doesn't represent.

## Product design (decided)
One Streamlit page built around a map of SF.

- Points: DMV collision reports, geocoded from the street/intersection text in each narrative (use DataSF street intersections, not a generic geocoder). Leave vague ones unplaced and count them.
- Point color = my own metric, "how many sources back this crash up":
  - gray: only the company's DMV report
  - light: company also reported it to NHTSA (still the company's words)
  - dark: an outside source confirms it (police/DataSF, news, 311, SFFD)
- Hover popup: the narrative labeled "written by Waymo/Zoox/Cruise", AV stopped or moving, what it hit, list of other records or "no other record".
- Toggle layers: CPUC Waymo trips by census tract (choropleth), 2024 High Injury Network, year slider or chapter buttons that switch service areas and points.
- Injury-only toggle so AV and human crashes are counted the same way.
- Side panel for what can't be mapped: NHTSA 1,179 SF incidents with 0 mappable, Tesla 0 California reports, the 2025 rule-change chart, the pedestrian comparison.
- Scope: SF only, 2023 to 2026. Expand to the Bay only if time allows.

Chapters (sidebar buttons):
1. Cruise and Waymo go driverless in SF; Cruise's Oct 2023 pedestrian crash and exit
2. Jan 2025: CPUC's richer reporting template
3. June 2025: NHTSA loosens its reporting rule; July 2025: Tesla launches a driver-staffed "robotaxi" that reports nothing as an AV (blank zone)
4. Late 2025: Zoox opens to the public, Waymo adds freeways and the Peninsula
5. July 1, 2026: police can issue notices of noncompliance to driverless cars (AB 1777)
6. Aug 2026: Waymo approved across the Bay Area

## Data sources
- DMV collision reports (OL 316 PDFs): https://www.dmv.ca.gov/portal/vehicle-industry-services/autonomous-vehicles/autonomous-vehicle-collision-reports/ . 966 reports as of March 27, 2026. Spring 2026 DMV deployment regs (AVIM 2026-001A, effective April 28, 2026) moved collision reporting to a CSV template aligned with NHTSA's SGO, with 5-day, update, and monthly reports. Need to check what the DMV posts publicly after that switch; may need a second parser or may not be public.
- NHTSA SGO ADS crash reports:
  - current (June 16, 2025 on): https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/SGO-2021-01_Incident_Reports_ADS.csv
  - archive (2021 to 2025): https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/Archive-2021-2025/SGO-2021-01_Incident_Reports_ADS.csv
  - I saved the archive locally as SGO-2021-01_Incident_Reports_ADS_copy.csv
- DataSF Traffic Crashes Resulting in Injury: https://data.sfgov.org/api/views/ubvf-ztfx/rows.csv?accessType=DOWNLOAD (already downloaded as Traffic_Crashes_Resulting_in_Injury.csv)
- 2024 High Injury Network: https://catalog.data.gov/dataset/2024-high-injury-network
- CPUC quarterly AV data (trips, collisions, complaints by census tract, plus redactions): https://www.cpuc.ca.gov/regulatory-services/licensing/transportation-licensing-and-analysis-branch/autonomous-vehicle-programs/quarterly-reporting
- News, SF 311, SFFD reports for outside accounts.

## NHTSA data quirks (learned the hard way)
- The two files have different columns (116 vs 137). Shared columns used: Report ID, Report Version, Reporting Entity, Report Type, Same Incident ID, Incident Date, Incident Time (24:00), City, State, Latitude, Crash With, Highest Injury Severity Alleged, SV Pre-Crash Movement, Narrative, Narrative - CBI?
- State has a trailing space in the archive ("CA "). Strip it.
- Incident Date is month-year only ("JUN-2025"), parse with format "%b-%Y". Incident Time is always present in SF.
- Keep the latest Report Version per Report ID for counts, but keep all versions for storytelling.
- Cruise and GM each filed on the same 109 crashes. Dedupe by Same Incident ID: 1,380 SF reports become 1,179 incidents.
- Severity labels changed between files ("No Injuries Reported" became "Property Damage. No Injured Reported"; "Minor" split into with/without hospitalization). Recode before comparing.
- SF locations: about 98% of latitude, longitude, and address are redacted as PII, the rest are blank. Zip code is redacted about 95% of the time. NHTSA cannot be mapped.
- Matching DMV to NHTSA can't use date + location. Match on company + month + incident time + crash partner, and use narrative text similarity as a backup (both are written by the same company).

## Findings so far (NHTSA + DataSF, see analysis.py)
About a dozen tests were run, so treat p < 0.004 (Bonferroni) as the bar.

- Cruise marked 112 of 118 SF narratives as confidential business information. Waymo, Zoox, and Transdev marked 0. Basically a company policy; present as a fact.
- Cruise Oct 2023 pedestrian crash: versions 1 (Oct 3) and 2 (Oct 12) end with the AV braking and hitting the pedestrian. Version 3 (Nov 2023) first adds that the AV tried to pull over, "pulling the individual forward", and mentions the Nov 2 recall. Strong opener for chapter 1.
- Pedestrians are 2.5% of AV injury crashes vs 21.8% of all SF injury crashes; cyclists/scooters 21% vs 14% (p = 0.0001, n = 80 AV injury incidents, only 2 pedestrian). Caveat: NHTSA "alleged" injury vs police-reported injury.
- Time of day: no difference from SF injury crashes (p = 0.48).
- NHTSA's Third Amended SGO took effect June 16, 2025. A minor crash where the AV is hit, under $1,000 damage, no hospitalization or tow, no longer has to be reported. Waymo SF reports: Mar to May 2025 = 111, Jul to Sep 2025 = 61 (p = 0.0002, but windows chosen after looking). 12 months each side: 365 vs 311 (ratio 0.85, p = 0.04, fails correction). Composition didn't change (stopped share 69% vs 68%, injury share 5.4% vs 7.6%, both n.s.). Can't attribute to the rule without Waymo SF miles from CPUC.
- Stopped/parked share by company: Waymo 68%, Transdev 55%, Zoox 48%, Cruise 32% (p < 0.001) but confounded by era. Waymo vs Zoox since mid-2025: no significant difference (Zoox n = 37).
- Tesla: 43 reports in the NHTSA ADS file, all Texas and Florida (30 Austin, 10 Dallas). Zero in California.
- Bay Area NHTSA reports exist for Waymo in Mountain View, Daly City, Palo Alto, South SF, Redwood City, etc. if the scope expands.

## Next steps
1. Write a notebook that scrapes the DMV collision report page, downloads the SF reports (2023 to 2026), and extracts text with pdfplumber.
2. Parse date, time, company, location text, narrative, and the OL 316 checkbox fields. Geocode intersections against DataSF street intersections.
3. Auto-tag narratives with keyword rules (stopped/moving, pedestrian/cyclist, other party left, who hit whom), then hand-check about 50 and report agreement.
4. Match DMV points to NHTSA (see quirks) and to DataSF injury crashes (date + nearby location), then news/311 where possible. Compute the source-count metric.
5. Pull CPUC Waymo trips by tract for the choropleth and to test the 2025 drop against miles.
6. Build the Streamlit app (map + layers + chapters + side panel). Deploy on Streamlit Cloud.
7. Keep a data_diary.md of every obstacle; it becomes a methods/critical chapter.
8. Presentation (Dec 7): research question slide, map screenshot with mostly gray dots, side panel stats.
9. PDF writeup with readings on data infrastructure, governance, and representation.
