const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5

const THEME = {
  name: "WhatTheStateCanSee",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "1A1A1A", lt1: "FFFFFF", dk2: "595959", lt2: "F2F2F2",
    accent1: "C0392B", accent2: "E8A33D", accent3: "B0B0B0",
    accent4: "404040", accent5: "1F77B4", accent6: "9B59B6",
    hlink: "C0392B", folHlink: "8C1F24",
  },
};
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

const PAGE_W = 13.33, PAGE_H = 7.5, MARGIN = 0.6;

// ---------- layout: title (white) ----------
pres.defineSlideMaster({
  title: "Title",
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: {
        options: { name: "title", type: "title", x: 0.8, y: 2.1, w: PAGE_W - 1.6, h: 1.1,
          fontFace: THEME.headFontFace, fontSize: 44, bold: true, color: THEME.colors.dk1, align: "center" },
        text: "",
    } },
    { placeholder: {
        options: { name: "subtitle", type: "body", x: 0.8, y: 3.15, w: PAGE_W - 1.6, h: 0.7,
          fontFace: THEME.bodyFontFace, fontSize: 24, color: THEME.colors.accent1, align: "center" },
        text: "",
    } },
    { placeholder: {
        options: { name: "question", type: "body", x: 1.6, y: 4.1, w: PAGE_W - 3.2, h: 1.1,
          fontFace: THEME.bodyFontFace, fontSize: 16, italic: true, color: THEME.colors.dk2, align: "center",
          valign: "top" },
        text: "",
    } },
    { text: { text: "", options: { name: "footer", x: 0.8, y: PAGE_H - 0.6, w: PAGE_W - 1.6, h: 0.4,
        fontFace: THEME.bodyFontFace, fontSize: 11, color: THEME.colors.accent3, align: "center", isTextBox: true } } },
  ],
});

// ---------- layout: content (white) ----------
pres.defineSlideMaster({
  title: "Content",
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: {
        options: { name: "title", type: "title", x: MARGIN, y: 0.45, w: PAGE_W - 2 * MARGIN, h: 0.9,
          fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: THEME.colors.dk1, align: "left" },
        text: "",
    } },
    { placeholder: {
        options: { name: "body", type: "body", x: MARGIN, y: 1.55, w: 5.5, h: 5.3,
          fontFace: THEME.bodyFontFace, fontSize: 16, color: THEME.colors.dk2, align: "left", valign: "top" },
        text: "",
    } },
  ],
});

// ---------- layout: stat callout (white) ----------
pres.defineSlideMaster({
  title: "StatCallout",
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: {
        options: { name: "title", type: "title", x: MARGIN, y: 0.45, w: PAGE_W - 2 * MARGIN, h: 0.9,
          fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: THEME.colors.dk1, align: "left" },
        text: "",
    } },
    { placeholder: {
        options: { name: "stat", type: "body", x: MARGIN, y: 1.5, w: 5.0, h: 1.8,
          fontFace: THEME.headFontFace, fontSize: 92, bold: true, color: THEME.colors.accent1, align: "left", valign: "top" },
        text: "",
    } },
    { placeholder: {
        options: { name: "body", type: "body", x: 6.3, y: 1.7, w: PAGE_W - 6.3 - MARGIN, h: 2.6,
          fontFace: THEME.bodyFontFace, fontSize: 16, color: THEME.colors.dk2, align: "left", valign: "top" },
        text: "",
    } },
  ],
});

// ---------- layout: conclusion (white) ----------
pres.defineSlideMaster({
  title: "Conclusion",
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: {
        options: { name: "title", type: "title", x: MARGIN, y: 0.45, w: PAGE_W - 2 * MARGIN, h: 0.9,
          fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: THEME.colors.dk1, align: "left" },
        text: "",
    } },
    { placeholder: {
        options: { name: "body", type: "body", x: MARGIN, y: 1.55, w: 5.5, h: 3.6,
          fontFace: THEME.bodyFontFace, fontSize: 16, color: THEME.colors.dk2, align: "left", valign: "top" },
        text: "",
    } },
    { placeholder: {
        options: { name: "closing", type: "body", x: MARGIN, y: 5.5, w: 5.5, h: 1.3,
          fontFace: THEME.bodyFontFace, fontSize: 18, italic: true, color: THEME.colors.accent1, align: "left",
          valign: "top" },
        text: "",
    } },
  ],
});

function fitImage(path, w, h, boxW, boxH) {
  const ar = w / h;
  let outW = boxW, outH = boxW / ar;
  if (outH > boxH) { outH = boxH; outW = boxH * ar; }
  return { w: outW, h: outH };
}

function rightImage(slide, path, w, h, boxTop, boxH) {
  const dim = fitImage(path, w, h, 6.4, boxH);
  const x = PAGE_W - MARGIN - dim.w;
  const y = boxTop + (boxH - dim.h) / 2;
  slide.addImage({ path, x, y, w: dim.w, h: dim.h });
}

// ===================== SLIDE 1 =====================
let s = pres.addSlide({ masterName: "Title" });
s.addText("Autonomous vehicle crash reporting: who says what?", { placeholder: "title" });
s.addText("Mapping the Gaps in SF Robotaxi Oversight", { placeholder: "subtitle" });
s.addText(
  "When a robotaxi crashes in San Francisco, what actually becomes public data, " +
  "who writes it, and what never gets recorded at all?",
  { placeholder: "question" }
);
s.addText("Henry Parker  ·  URP 535 Urban Informatics  ·  Prof. Xiaofan Liang  ·  Fall 2026",
  { name: "footer", x: 0.8, y: PAGE_H - 0.6, w: PAGE_W - 1.6, h: 0.4,
    fontFace: THEME.bodyFontFace, fontSize: 11, color: THEME.colors.accent3, align: "center", isTextBox: true });
s.addNotes(
  "This project asks what becomes public record when a robotaxi crashes in SF, who writes that record, " +
  "and what structurally never gets recorded regardless of whether a crash happened. The public safety " +
  "record is shaped as much by reporting rules as by what actually happens on the street."
);

// ===================== SLIDE 2 =====================
s = pres.addSlide({ masterName: "Content" });
s.addText("A map built from 751 DMV collision reports", { placeholder: "title" });
s.addText([
  { text: "Parsed every DMV OL 316 PDF filed by Waymo, Cruise, and Zoox for SF, 2023–2026 (257 reports)", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Geocoded each one against San Francisco's own street data, not a generic geocoder", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Matched each report against NHTSA and DataSF to score how many independent sources confirm it", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Built an interactive Streamlit + Leafmap map with the result", options: { bullet: true } },
], { placeholder: "body" });
rightImage(s, "fig_source_tier_map.png", 1440, 1620, 1.0, 6.3);
s.addNotes(
  "Walk through the map: this is the actual product, a live Streamlit app. Point color is the project's own " +
  "metric. Gray means only the company's own DMV filing exists. Amber means the company also filed the same " +
  "crash with NHTSA, still their own words, just twice. Red means an outside source, a DataSF police-reported " +
  "injury crash nearby in time and place, independently confirms it. Mention the live demo if presenting with a laptop."
);

// ===================== SLIDE 3 =====================
s = pres.addSlide({ masterName: "StatCallout" });
s.addText("96% of these reports have no outside confirmation at all", { placeholder: "title" });
s.addText("96%", { placeholder: "stat" });
s.addText("no independent confirmation", {
  name: "statLabel", x: MARGIN, y: 3.25, w: 5.0, h: 0.4,
  fontFace: THEME.bodyFontFace, fontSize: 14, color: THEME.colors.dk2, align: "left", isTextBox: true,
});
s.addText([
  { text: "Of 257 SF reports, only 10 could be matched to an independent, police-reported DataSF injury crash", options: { bullet: true, breakLine: true, paraSpaceAfter: 16 } },
  { text: "Everything else is the company's own account, whether or not it was also filed a second time with NHTSA", options: { bullet: true } },
], { placeholder: "body" });

const chartData = [{ name: "Reports", labels: ["No outside confirmation", "Independently confirmed"], values: [96, 4] }];
s.addChart(pres.ChartType.doughnut, chartData, {
  x: 1.2, y: 3.9, w: 5.0, h: 3.2,
  chartColors: [THEME.colors.accent3, THEME.colors.accent1],
  showLegend: true, legendPos: "b", legendFontFace: THEME.bodyFontFace, legendFontSize: 11, legendColor: THEME.colors.dk2,
  showValue: true, dataLabelColor: THEME.colors.lt1, dataLabelFontSize: 12, dataLabelFontFace: THEME.bodyFontFace,
  showTitle: false, holeSize: 55,
  dataLabelFormatCode: "0\"%\"",
});
s.addNotes(
  "This is the central finding. The public safety record for robotaxi crashes in SF is overwhelmingly built from " +
  "company self-report. The donut makes the proportion concrete: 96 to 4. Only the independently confirmed " +
  "slice, matched against outside police data, is genuinely outside the company's own account."
);

// ===================== SLIDE 4 =====================
s = pres.addSlide({ masterName: "Content" });
s.addText("Mapping success depends on the company", { placeholder: "title" });
s.addText([
  { text: "Cruise narratives name a clean cross-street 90% of the time", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Zoox narratives are vague enough that 59% of its reports can't be placed on a map at all", options: { bullet: true } },
], { placeholder: "body" });
rightImage(s, "fig_geocodability_by_company.png", 1260, 720, 1.55, 5.3);
s.addNotes(
  "This was unexpected. I built one geocoder and ran it against all three companies' narratives, and the gap is " +
  "not random variation, it is consistent and large. The quality of the public record depends on each company's " +
  "own narrative-writing habits, not on where crashes actually happen."
);

// ===================== SLIDE 5 =====================
s = pres.addSlide({ masterName: "Content" });
s.addText("Trip data is redacted for today's operator, not yesterday's", { placeholder: "title" });
s.addText([
  { text: "Cruise's 2023 filings were never redacted", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Waymo, the company actually operating today, redacts 89% of its SF trip data", options: { bullet: true, breakLine: true, paraSpaceAfter: 14 } },
  { text: "Separately: Tesla's SF-relevant robotaxi reports zero AV crashes anywhere, including California, because a human safety monitor keeps it outside the legal definition of autonomous", options: { bullet: true } },
], { placeholder: "body" });
rightImage(s, "fig_cpuc_redaction.png", 1080, 720, 1.55, 5.3);
s.addNotes(
  "Two more structural gaps. First, the trip-volume denominator needed to put crash counts in context barely " +
  "exists anymore for the company that matters right now. Second, Tesla is a blank zone by legal design, " +
  "not oversight failure, staffing a human monitor in the vehicle exempts it from AV reporting entirely."
);

// ===================== SLIDE 6 =====================
s = pres.addSlide({ masterName: "Conclusion" });
s.addText("The record is shaped by reporting rules, not just the street", { placeholder: "title" });
s.addText([
  { text: "What becomes public depends on which agency requires what, who's still operating, and how precisely a company chooses to write", options: { bullet: true, breakLine: true, paraSpaceAfter: 16 } },
  { text: "Full product: [live Streamlit app — add your deployed link here]", options: { bullet: true, breakLine: true, paraSpaceAfter: 10 } },
  { text: "Code and data: [add your GitHub link here]", options: { bullet: true } },
], { placeholder: "body" });
s.addText("The public safety record for robotaxis is shaped as much by reporting rules as by what happens on the street.",
  { placeholder: "closing" });
rightImage(s, "fig_chapter_view.png", 1440, 1800, 1.0, 6.3);
s.addNotes(
  "Close by returning to the research question and stating the thesis plainly: the public safety record for " +
  "robotaxis is shaped as much by reporting rules as by what happens on the street. The chapter view on the " +
  "right is the map's own timeline feature, it is how a reader actually walks through this argument themselves. " +
  "Thank the audience, invite questions."
);

pres.writeFile({ fileName: "/Users/henry/Desktop/URP535/presentation.pptx" }).then(() => {
  console.log("written");
});
