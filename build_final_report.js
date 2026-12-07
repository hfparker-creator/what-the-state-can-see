const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak, ImageRun,
} = require("docx");
const fs = require("fs");

const FONT = "Calibri";

const styles = {
  default: {
    document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { after: 200, line: 300 } } },
    title: { run: { font: FONT, size: 56, bold: true }, paragraph: { spacing: { before: 0, after: 240 }, alignment: AlignmentType.CENTER } },
    heading1: { run: { font: FONT, size: 30, bold: true }, paragraph: { spacing: { before: 360, after: 200 }, keepNext: true } },
  },
};

function p(text) {
  return new Paragraph({ children: [new TextRun({ text })] });
}
function h1(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1 });
}
function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}
function figure(path, aspect, caption) {
  const h = 500;
  const w = Math.round(h * aspect);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(path), transformation: { width: w, height: h } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: caption, italics: true, size: 20, color: "595959" })],
    }),
  ];
}

const children = [];

// ---------- title page ----------
children.push(
  new Paragraph({ text: "", spacing: { before: 2000 } }),
  new Paragraph({ children: [new TextRun({ text: "What the State Can See", bold: true, size: 56 })], alignment: AlignmentType.CENTER, spacing: { after: 160 } }),
  new Paragraph({ children: [new TextRun({ text: "Mapping the Gaps in SF Robotaxi Oversight", size: 32 })], alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
  new Paragraph({ children: [new TextRun({ text: "Track 1: Critical Data and Storytelling Product", italics: true, size: 26 })], alignment: AlignmentType.CENTER, spacing: { after: 600 } }),
  new Paragraph({ children: [new TextRun({ text: "Henry Parker", size: 24 })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "URP 535 Urban Informatics, Prof. Xiaofan Liang", size: 24 })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "University of Michigan, Fall 2026", size: 24 })], alignment: AlignmentType.CENTER }),
  pageBreak(),
);

// ---------- motivations ----------
children.push(
  h1("Motivations"),
  p(
    "I wanted to research this topic because of my experience with Waymos and other autonomous vehicles in " +
    "the Bay Area. I remember when they were first implemented in my community, and it was mostly a novelty " +
    "that people would take for the experience. As the years have gone on, the autonomous vehicles have " +
    "become a staple, to the point where you can't drive anywhere in San Francisco without seeing a couple. " +
    "My personal experience driving near them has not been positive, as I find they are hesitant and do not " +
    "behave like normal drivers, which frustrates and annoys me. This led me to wonder how often they cause, " +
    "or get into, accidents. The problem with an accident involving a car with no driver is that there isn't " +
    "one person to hold accountable. This led me down the rabbit hole to the eventual discovery of my topic: " +
    "how these accidents are reported, and by what organizations."
  ),
  p(
    "This project asks: when a robotaxi crashes in San Francisco, how is the crash documented, who writes it, " +
    "and what never gets recorded at all? It fits Track 1 specifically because it isn't just a map overlaying " +
    "existing data. It builds a metric consisting of a three-tier source-confirmation score (constructed by " +
    "matching DMV filings against NHTSA and DataSF records), maps missing data (which reports can't be " +
    "geocoded at all, and why, broken down by company), and documents how the data gets made (parsing " +
    "fillable government PDF forms, recovering archived webpages through the Wayback Machine), resulting in " +
    "the finding that a company's redaction habits shift depending on whether it's still the one operating in " +
    "the city."
  ),
  p(
    "I want a reader to walk away more skeptical of the reporting and data that gets published about " +
    "autonomous vehicles. In this day and age, companies have an answer for everything, and they will always " +
    "paint themselves in the best light possible. When examining AV crash statistics, you may see that the " +
    "crashes are reported completely and that there is “very good documentation,” but the reality is that " +
    "this documentation isn't policed and doesn't have frameworks to corroborate it."
  ),
  pageBreak(),
);

// ---------- the product ----------
children.push(
  h1("The Product"),
  p(
    "The product is a Streamlit and Leafmap web app built on top of 751 DMV OL 316 collision report PDFs, " +
    "pulled statewide for the four manufacturers that operate in SF (Waymo, Cruise, Zoox, and Transdev), of " +
    "which 257 are San Francisco reports from 2023 through early 2026. Each PDF is a fillable government " +
    "form, which meant structured fields like date, company, location text, and narrative could be read " +
    "directly out of the form. Each report's location text was geocoded against San Francisco's own street " +
    "and address-range data, placing 151 of the 257 reports (59%) on the map. The rest are left visibly " +
    "uncounted."
  ),
  p(
    "The map's main layer is colored by a metric built specifically for this project: a three-tier score for " +
    "how many independent sources back up each crash report. Gray means only the company's own DMV filing " +
    "exists. Amber means the same company also filed the same crash with NHTSA, which sounds like " +
    "corroboration but isn't, it's the same party telling a second agency the same story. Red means an " +
    "outside source, specifically a DataSF police-reported injury crash nearby in time and place, " +
    "independently confirms it. 96% of the 257 reports land in the gray or amber tier. Only 10 are " +
    "independently confirmed."
  ),
  p(
    "The interface is organized around six chapter buttons that walk through the SF robotaxi timeline: the " +
    "2023 driverless debut and Cruise's exit, a quieter 2024 followed by CPUC's richer January 2025 reporting " +
    "template, the June 2025 NHTSA rule change alongside Tesla's reporting blank zone, Zoox opening to the " +
    "public in late 2025, and two chapters set in mid-to-late 2026 that currently show zero mapped points, " +
    "because the project's data pull doesn't reach that far yet. Those empty chapters were kept in " +
    "deliberately: the emptiness is the finding, the public record is behind real-world policy changes by " +
    "months."
  ),
  p(
    "Beyond the crash points, the map has a toggleable 2024 High Injury Network overlay, a CPUC trip-volume " +
    "choropleth by census tract, filters by company and by whether a crash involved an injury, and a " +
    "color-by toggle that switches between the source-confirmation view and a plain company-identity view. " +
    "Every point has a popup showing its narrative, whether the vehicle was moving or stopped, what it hit, " +
    "and plainly stating what other records exist for it, or that none do."
  ),
  ...figure("fig_source_tier_map.png", 1440 / 1620, "Default map view: all placed reports, colored by source-confirmation tier."),
  ...figure("fig_chapter_view.png", 1440 / 1800, "Chapter 1 view: narrative panel plus the map filtered to that era's reports."),
  ...figure("fig_cpuc_choropleth.png", 1440 / 1620, "CPUC trip-volume choropleth by census tract."),
  p("Live product: https://what-the-state-can-see-anyhc5vgjtsxim5hsqktsb.streamlit.app/"),
  p("Code and data: https://github.com/hfparker-creator/what-the-state-can-see"),
  p(
    "The viewer should navigate the map as they see fit, first going through each chapter and noticing how " +
    "the different eras of vehicle rollout and policy introduction change what gets reported and what " +
    "doesn't, and what sources try to comment on the accidents."
  ),
  pageBreak(),
);

// ---------- interpretation and storytelling ----------
children.push(
  h1("Interpretation and Storytelling"),
  p(
    "The takeaway here is that 96% of the reported incidents have no outside confirmation. They are solely " +
    "documented by the companies themselves, with no governing body to corroborate. CPUC trip-data redaction " +
    "tracks who currently holds the operating permit, not a fixed privacy standard (Cruise's 2023 filings " +
    "were 0% redacted; Waymo's current ones are 89% redacted). Other interesting data found is that " +
    "pedestrians are 2.5% of AV injury crashes vs. 21.8% of all SF injury crashes; cyclists and scooters run " +
    "the other way, 21.2% vs. 14.4%."
  ),
  pageBreak(),
);

// ---------- discussion ----------
children.push(
  h1("Discussion"),
  p(
    "This project sits inside a few themes from this course worth naming directly: how data infrastructure " +
    "makes some things visible and others invisible by design, not by accident; how governance decisions, " +
    "which agency requires what, which redaction rule applies to whom, quietly determine what even counts as " +
    "“the record” before anyone gets to interpret it; and the gap between what a regulation requires on " +
    "paper and what actually becomes legible in practice once a company is the one filling out the form. The " +
    "DMV-to-NHTSA transition in this project's own data collection is a concrete example of that last gap: a " +
    "state reporting requirement got replaced by a federal one, the page tracking the old requirement went " +
    "dark without public notice, and the only way to recover the historical record was an unofficial, " +
    "third-party archive of the internet."
  ),
  pageBreak(),
);

// ---------- sharing ----------
children.push(
  h1("Sharing"),
  p(
    "I'd be glad to have this shared with the class if it's useful to others working on data transparency or " +
    "urban AV oversight topics."
  ),
  h1("AI Use Disclosure"),
  p(
    "I used Claude (Anthropic) throughout this project as a coding and data-wrangling assistant: parsing the " +
    "DMV PDF forms, building the geocoding and cross-dataset matching pipeline, generating the figures, and " +
    "assembling the Streamlit app, slide deck, and this report's technical sections. The research question, " +
    "the project's framing and design decisions, the Motivations and Interpretation sections, and the final " +
    "editorial judgment throughout are my own."
  ),
);

const doc = new Document({
  styles,
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("/Users/henry/Desktop/URP535/report_FINAL.docx", buf);
  console.log("written");
});
