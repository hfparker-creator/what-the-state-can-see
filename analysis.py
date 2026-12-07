import pandas as pd
import numpy as np
from scipy import stats
import statsmodels.api as sm
import statsmodels.formula.api as smf
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

arc = pd.read_csv("AVprojectdata/SGO-2021-01_Incident_Reports_ADS copy.csv", low_memory=False, encoding="latin-1").assign(period="before")
cur = pd.read_csv("AVprojectdata/SGO-2021-01_Incident_Reports_ADS.csv", low_memory=False, encoding="latin-1").assign(period="after")
cols = ["Report ID", "Report Version", "Reporting Entity", "Report Type", "Same Incident ID",
        "Incident Date", "Incident Time (24:00)", "City", "State", "Latitude", "Crash With",
        "Highest Injury Severity Alleged", "SV Pre-Crash Movement", "CP Pre-Crash Movement",
        "Narrative", "Narrative - CBI?", "period"]
av = pd.concat([arc[cols], cur[cols]], ignore_index=True)
av = av.sort_values("Report Version", kind="stable").drop_duplicates("Report ID", keep="last")
av["date"] = pd.to_datetime(av["Incident Date"], format="%b-%Y", errors="coerce")
av["month"] = av["date"].dt.to_period("M")
av["hour"] = pd.to_datetime(av["Incident Time (24:00)"], format="%H:%M", errors="coerce").dt.hour

sf = av[av["City"].astype(str).str.upper().str.contains("SAN FRANCISCO") & (av["State"].astype(str).str.strip() == "CA")].copy()
print("SF reports:", len(sf), " SF incidents:", sf["Same Incident ID"].nunique())
print("location redacted as PII:", sf["Latitude"].astype(str).str.contains("PERSONALLY").mean().round(3))

sev = sf["Highest Injury Severity Alleged"].str.lower()
sf["injury"] = sev.str.contains("minor|moderate|serious|fatal")
sf["stopped"] = sf["SV Pre-Crash Movement"].str.lower().str.contains("stopped|parked")
sf["redacted"] = sf["Narrative - CBI?"].astype(str).str.strip().eq("Y")
cw = sf["Crash With"].str.lower()
sf["partner"] = np.select([cw.str.contains("pedestrian"),
                           cw.str.contains("cyclist|scooter|non-motorist")],
                          ["pedestrian", "cyclist/scooter"], "vehicle/other")

inc = sf.sort_values("Report Version").drop_duplicates("Same Incident ID", keep="last")

print("\n=== TEST 1: Waymo SF incidents per month, before vs after June 16 2025 rule change ===")
w = inc[inc["Reporting Entity"].str.contains("Waymo")]
m = w.assign(noinj=~w["injury"]).groupby("month").agg(n=("Report ID", "size"), noinj=("noinj", "sum"), stopped=("stopped", "sum"))
m = m.reindex(pd.period_range("2024-01", "2026-09", freq="M"), fill_value=0)
m = m.drop(pd.Period("2025-06", "M"))
m["t"] = np.arange(len(m))
m["post"] = (m.index > pd.Period("2025-06", "M")).astype(int)
print("mean per month 2025-01..05:", m.loc["2025-01":"2025-05", "n"].mean().round(1),
      " 2025-07..2026-09:", m.loc["2025-07":"2026-09", "n"].mean().round(1))
for y in ["n", "noinj", "stopped"]:
    fit = smf.glm(f"{y} ~ t + post", data=m, family=sm.families.NegativeBinomial(alpha=0.05)).fit()
    lo, hi = np.exp(fit.conf_int().loc["post"])
    print(f"{y:8s} post ratio {np.exp(fit.params['post']):.2f}  95% CI [{lo:.2f}, {hi:.2f}]  p={fit.pvalues['post']:.4g}")
b12 = m.loc["2024-06":"2025-05", "n"].sum(); a12 = m.loc["2025-07":"2026-06", "n"].sum()
print("12 mo before:", b12, " 12 mo after:", a12, " ratio", round(a12/b12, 2), " exact p =", f"{stats.binomtest(int(a12), int(a12+b12), 0.5).pvalue:.3g}")
print(m["n"].to_string())
pre = m[m.post == 0]
fit_pre = smf.glm("n ~ t", data=pre, family=sm.families.NegativeBinomial(alpha=0.05)).fit()
post = m[m.post == 1].copy()
post["expected"] = fit_pre.predict(post)
print("pre-trend projection vs actual (post months):", post["expected"].sum().round(0), "expected vs", post["n"].sum(), "reported")

t = pd.crosstab(w["period"], w["stopped"])
print("\nWaymo stopped/parked share by period (%):\n", (t.div(t.sum(1), axis=0) * 100).round(1))
print("p =", round(stats.chi2_contingency(t)[1], 4))
t = pd.crosstab(w["period"], w["injury"])
print("Waymo injury share by period (%):\n", (t.div(t.sum(1), axis=0) * 100).round(1))
print("p =", round(stats.chi2_contingency(t)[1], 4))

print("\n=== TEST 2: companies ===")
sf["co"] = sf["Reporting Entity"].replace({"General Motors, LLC": "Cruise/GM", "Cruise LLC": "Cruise/GM"})
c = sf[sf["co"].isin(["Waymo LLC", "Cruise/GM", "Zoox, Inc.", "Transdev Alternative Services"])]
for v in ["redacted", "stopped", "injury"]:
    tab = pd.crosstab(c["co"], c[v])
    print(v, "(% True):", (tab[True] / tab.sum(1) * 100).round(1).to_dict() if True in tab else "none",
          " p =", f"{stats.chi2_contingency(tab)[1]:.3g}" if tab.shape[1] > 1 else "n/a")
wz = c[c["co"].isin(["Waymo LLC", "Zoox, Inc."]) & (c["period"] == "after")]
for v in ["stopped", "injury"]:
    tab = pd.crosstab(wz["co"], wz[v])
    print(f"Waymo vs Zoox after 2025, {v}:", (tab[True] / tab.sum(1) * 100).round(1).to_dict(), " fisher p =", round(stats.fisher_exact(tab)[1], 4))
print("Cruise/GM reports with Same Incident ID shared across both entities:",
      sf[sf["co"] == "Cruise/GM"].groupby("Same Incident ID")["Reporting Entity"].nunique().gt(1).sum())

print("\n=== TEST 3: AV injury crashes vs all SF injury crashes (2021-07 to 2025-12) ===")
sfd = pd.read_csv("AVprojectdata/Traffic_Crashes_Resulting_in_Injury.csv", low_memory=False)
sfd["dt"] = pd.to_datetime(sfd["collision_datetime"], format="%m/%d/%Y %I:%M:%S %p", errors="coerce")
sfd = sfd[(sfd["dt"] >= "2021-07-01") & (sfd["dt"] < "2026-01-01")].copy()
g = sfd["dph_col_grp_description"].astype(str).str.lower()
sfd["partner"] = np.select([g.str.contains("pedestrian"), g.str.contains("bicycl|bike|scooter")],
                           ["pedestrian", "cyclist/scooter"], "vehicle/other")
print("DataSF categories:", sfd["dph_col_grp_description"].value_counts().head(8).to_dict())
tod = lambda h: pd.cut(h, [-1, 5, 9, 15, 19, 23], labels=["0-5", "6-9", "10-15", "16-19", "20-23"])
sfd["tod"] = tod(sfd["dt"].dt.hour)
avi = inc[inc["injury"] & (inc["date"] < "2026-01-01")].copy()
avi["tod"] = tod(avi["hour"])
print("n AV injury incidents:", len(avi), " n SF injury crashes:", len(sfd))
for v in ["partner", "tod"]:
    both = pd.concat([avi[[v]].assign(src="AV"), sfd[[v]].assign(src="all SF")], ignore_index=True)
    tab = pd.crosstab(both["src"], both[v])
    print((tab.div(tab.sum(1), axis=0) * 100).round(1))
    print("p =", f"{stats.chi2_contingency(tab)[1]:.3g}")

all_m = inc.groupby(["month", inc["Reporting Entity"].replace({"General Motors, LLC": "Cruise", "Cruise LLC": "Cruise"})]).size().unstack(fill_value=0)
all_m = all_m.reindex(pd.period_range("2021-07", "2026-09", freq="M"), fill_value=0)
top = ["Waymo LLC", "Cruise", "Zoox, Inc."]
other = all_m.drop(columns=top, errors="ignore").sum(1)
x = all_m.index.to_timestamp()
fig, ax = plt.subplots(figsize=(11, 4.2))
ax.stackplot(x, [all_m[c] for c in top] + [other], labels=["Waymo", "Cruise", "Zoox", "Other"],
             colors=["#2a6f97", "#c44e52", "#8c8c8c", "#d9d9d9"])
ax.axvline(pd.Timestamp("2025-06-16"), color="k", ls="--", lw=1)
ax.text(pd.Timestamp("2025-06-25"), ax.get_ylim()[1] * 0.92, "NHTSA reporting rule\nloosened (Jun 16 2025)", fontsize=8)
ax.set_title("Robotaxi crash reports to NHTSA in San Francisco, by incident month (one per incident)")
ax.set_ylabel("incidents")
ax.legend(loc="upper left", frameon=False, fontsize=8)
for s in ["top", "right"]:
    ax.spines[s].set_visible(False)
plt.tight_layout()
plt.savefig("sf_nhtsa_monthly.png", dpi=160)
