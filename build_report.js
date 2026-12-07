const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak, ImageRun,
  ShadingType, BorderStyle,
} = require("docx");
const fs = require("fs");

const FONT = "Calibri";
const PROMPT_FILL = "F2F2F2";
const PROMPT_LABEL_COLOR = "C0392B";

const styles = {
  default: {
    document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { after: 200, line: 300 } } },
    title: { run: { font: FONT, size: 56, bold: true }, paragraph: { spacing: { before: 0, after: 240 }, alignment: AlignmentType.CENTER } },
    heading1: { run: { font: FONT, size: 30, bold: true }, paragraph: { spacing: { before: 360, after: 200 }, keepNext: true } },
  },
};

function p(text, opts = {}) {
  return new Paragraph({ children: [new TextRun({ text, ...opts })] });
}

function h1(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1 });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function writeLine() {
  return new Paragraph({
    spacing: { after: 260 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF", space: 1 } },
    children: [new TextRun({ text: " " })],
  });
}

// a shaded box: bold red "YOUR WORDS" label, italic prompt question(s), then blank ruled lines to write on
function promptBlock(questions, lines = 3) {
  const paras = [
    new Paragraph({
      shading: { type: ShadingType.CLEAR, color: "auto", fill: PROMPT_FILL },
      spacing: { before: 120, after: 80 },
      children: [new TextRun({ text: "YOUR WORDS — write this yourself", bold: true, color: PROMPT_LABEL_COLOR, size: 20 })],
    }),
  ];
  questions.forEach((q, i) => {
    paras.push(new Paragraph({
      shading: { type: ShadingType.CLEAR, color: "auto", fill: PROMPT_FILL },
      spacing: { after: i === questions.length - 1 ? 120 : 60 },
      children: [new TextRun({ text: q, italics: true, size: 22, color: "404040" })],
    }));
  });
  for (let i = 0; i < lines; i++) paras.push(writeLine());
  return paras;
}

function techLabel() {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    children: [new TextRun({ text: "TECHNICAL — reference, edit freely", bold: true, size: 18, color: "8C8C8C" })],
  });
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
  new Paragraph({
    children: [new TextRun({ text: "What the State Can See", bold: true, size: 56 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 160 },
  }),
  new Paragraph({
    children: [new TextRun({ text: "Mapping the Gaps in SF Robotaxi Oversight", size: 32 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
  }),
  new Paragraph({
    children: [new TextRun({ text: "Track 1: Critical Data and Storytelling Product", italics: true, size: 26 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 600 },
  }),
  new Paragraph({ children: [new TextRun({ text: "Henry Parker", size: 24 })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "URP 535 Urban Informatics, Prof. Xiaofan Liang", size: 24 })], alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ children: [new TextRun({ text: "University of Michigan, Fall 2026", size: 24 })], alignment: AlignmentType.CENTER }),
  new Paragraph({
    spacing: { before: 1200 },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: PROMPT_FILL },
    children: [new TextRun({
      text: "How to use this document: paragraphs labeled TECHNICAL are precise, data-grounded write-ups — "
        + "use them as-is or edit lightly. Shaded boxes labeled YOUR WORDS are blank on purpose. Those are "
        + "where this report needs to sound like you, not like a draft. Delete this note before submitting.",
      italics: true, size: 20, color: "404040",
    })],
  }),
  pageBreak(),
);

// ---------- motivations ----------
children.push(
  h1("Motivations"),
  ...promptBlock([
    "Why does this question matter to you, specifically? What made you want to spend a semester on it — "
    + "something you read, something you noticed in the news, something closer to home?",
  ], 4),
  techLabel(),
  p(
    "This project asks: when a robotaxi crashes in San Francisco, what actually becomes public data, who " +
    "writes it, and what never gets recorded at all? It fits Track 1 specifically because it isn't a map " +
    "overlaying existing data. It builds a created metric (a three-tier source-confirmation score, constructed " +
    "by matching DMV filings against NHTSA and DataSF records), maps missing data (which reports can't be " +
    "geocoded at all, and why, broken down by company), and documents how the data gets made (parsing fillable " +
    "government PDF forms, recovering a dead state webpage through the Wayback Machine, and finding that a " +
    "company's redaction habits shift depending on whether it's still the one operating in the city)."
  ),
  ...promptBlock([
    "What do you want a reader to walk away believing — in your own words, not a restatement of the finding?",
  ], 4),
  pageBreak(),
);

// ---------- the product ----------
children.push(
  h1("The Product"),
  techLabel(),
  p(
    "The product is a Streamlit and Leafmap web app built on top of 751 DMV OL 316 collision report PDFs, " +
    "pulled statewide for the four manufacturers that operate in SF (Waymo, Cruise, Zoox, and Transdev), of " +
    "which 257 are San Francisco reports from 2023 through early 2026. Each PDF is a fillable government form, " +
    "which meant structured fields like date, company, location text, and narrative could be read directly out " +
    "of the form rather than relying on OCR or scraping raw text. Each report's location text was geocoded " +
    "against San Francisco's own street and address-range data, not a generic geocoder, placing 151 of the 257 " +
    "reports (59%) on the map. The rest are left visibly uncounted rather than guessed at."
  ),
  p(
    "The map's main layer is colored by a metric built specifically for this project: a three-tier score for " +
    "how many independent sources back up each crash report. Gray means only the company's own DMV filing " +
    "exists. Amber means the same company also filed the same crash with NHTSA, which sounds like " +
    "corroboration but isn't, it's the same party telling a second agency the same story. Red means an outside " +
    "source, specifically a DataSF police-reported injury crash nearby in time and place, independently " +
    "confirms it. Matching across these three datasets runs on company, month, time of day, and crash partner, " +
    "with narrative text similarity as a tiebreaker, since NHTSA redacts location almost entirely and none of " +
    "the three forms share a common report ID. 96% of the 257 reports land in the gray or amber tier. Only 10 " +
    "are independently confirmed."
  ),
  p(
    "The interface is organized around six chapter buttons that walk through the SF robotaxi timeline: the " +
    "2023 driverless debut and Cruise's exit, a quieter 2024 followed by CPUC's richer January 2025 reporting " +
    "template, the June 2025 NHTSA rule change alongside Tesla's reporting blank zone, Zoox opening to the " +
    "public in late 2025, and two chapters set in mid-to-late 2026 that currently show zero mapped points, " +
    "because this project's data pull doesn't reach that far yet. Those empty chapters were kept in " +
    "deliberately: the emptiness is the finding, the public record lags real-world policy changes by months."
  ),
  p(
    "Beyond the crash points, the map has a toggleable 2024 High Injury Network overlay, a CPUC trip-volume " +
    "choropleth by census tract, filters by company and by whether a crash involved an injury, and a color-by " +
    "toggle that switches between the source-confirmation view and a plain company-identity view. Every point " +
    "has a popup showing its narrative, whether the vehicle was moving or stopped, what it hit, and plainly " +
    "stating what other records exist for it, or that none do."
  ),
  ...figure("fig_source_tier_map.png", 1440 / 1620, "Default map view: all placed reports, colored by source-confirmation tier."),
  ...figure("fig_chapter_view.png", 1440 / 1800, "Chapter 1 view: narrative panel plus the map filtered to that era's reports."),
  ...figure("fig_cpuc_choropleth.png", 1440 / 1620, "CPUC trip-volume choropleth by census tract."),
  p("Live product: [add your deployed Streamlit Cloud link here]"),
  p("Code and data: [add your GitHub link here]"),
  ...promptBlock([
    "Walk through the map the way you'd actually show a friend or the grader: what do you click first, in "
    + "what order, and what do you want them to notice at each step?",
  ], 5),
  pageBreak(),
);

// ---------- interpretation and storytelling ----------
children.push(
  h1("Interpretation and Storytelling"),
  techLabel(),
  p(
    "Facts to draw on while writing this section: 96% of the 257 SF reports have no outside confirmation at " +
    "all. Geocoding success varies sharply by company (10% of Cruise reports unplaced, 38% of Waymo's, 59% of " +
    "Zoox's), tracking narrative-writing habits, not where crashes happen. CPUC trip-data redaction tracks who " +
    "currently holds the operating permit, not a fixed privacy standard (Cruise's 2023 filings were 0% " +
    "redacted; Waymo's current ones are 89% redacted). Pedestrians are 2.5% of AV injury crashes vs. 21.8% of " +
    "all SF injury crashes; cyclists/scooters run the other way, 21.2% vs. 14.4%."
  ),
  ...promptBlock([
    "What do you want a reader to take away, in plain terms — not the statistic itself, but what it means?",
    "What did it actually feel like to watch the color-by toggle collapse almost every point into the same "
    + "two self-report colors? Was there a moment that surprised you, or changed your mind about something?",
    "What surprised you most while building this, and why does that surprise matter to the project's argument?",
  ], 6),
  pageBreak(),
);

// ---------- discussion ----------
children.push(
  h1("Discussion"),
  techLabel(),
  p(
    "Three themes this project sits inside, worth naming directly: how data infrastructure makes some things " +
    "visible and others invisible by design, not by accident; how governance decisions, which agency requires " +
    "what, which redaction rule applies to whom, quietly determine what even counts as \"the record\" before " +
    "anyone gets to interpret it; and the gap between what a regulation requires on paper and what actually " +
    "becomes legible in practice once a company is the one filling out the form. The DMV-to-NHTSA transition " +
    "in this project's own data collection is a concrete example of that last gap: a state reporting " +
    "requirement got replaced by a federal one, the page tracking the old requirement went dark without public " +
    "notice, and the only way to recover the historical record was an unofficial, third-party archive of the " +
    "internet."
  ),
  ...promptBlock([
    "Which specific readings from this course connect to these themes? Name the authors/arguments and tie "
    + "each one to a specific moment in this project, not just the theme in the abstract.",
  ], 6),
  pageBreak(),
);

// ---------- sharing ----------
children.push(
  h1("Sharing"),
  ...promptBlock([
    "Do you want this voted to share with the class? If yes, a one-line reason why it might be useful to "
    + "others is enough. If no, delete this section entirely.",
  ], 2),
);

const doc = new Document({
  styles,
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("/Users/henry/Desktop/URP535/report.docx", buf);
  console.log("written");
});
