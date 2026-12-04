# Data changelog

One entry per run, newest first.

Entry format:

```
## YYYY-MM-DD
- Added (BTM power): <deal>, <MW> MW, <category>, <source link>   (or "none")
- Pending (colo/neocloud): <deal>, <source link>                  (or "none")
- Suggested corrections (not applied): <row>: <what a source now shows>, <link>   (or "none")
- Notes: <anything that blocked or limited the run>
```

## 2026-12-04
- Added (BTM power): Williams Argo, 2500 MW, LT, https://investor.williams.com/news-releases/news-release-details/williams-expands-power-platform-25-gigawatt-project
- Pending (colo/neocloud): Nebius reseller-channel GPU contracts (four customers, no sizes or values disclosed), https://6ix.com/news/nebius-expands-enterprise-access-to-its-ai-cloud-through-global-partner-ecosystem
- Suggested corrections (not applied): none
- Notes: Look-back covered 2026-11-30 to 2026-12-04. Not added, for the owner to decide: (a) SpaceX / Bloom Energy, 4.3 GW of fuel cells at Starbase, Cameron County, TX. This is a TCEQ air permit application filed 2026-11-13 and reported by Bloomberg and Reuters on 2026-11-30; neither company has announced a signed supply deal, so it was left out rather than add 4,300 MW to the totals as "Reported". https://finance.yahoo.com/markets/stocks/article/bloom-energy-stock-jumps-on-report-that-spacex-plans-fuel-cells-for-texas-ai-data-center-154726987.html (b) Vistra / Diamondback / Helix JV at Bryant Ranch (2026-12-02) still not added as its own row, as in the previous entry; press coverage gives a 15-year PPA with an unnamed frontier AI lab, about $2.3B phase-one capex and COD from Q4 2027, which I did not verify against the release. https://globenewswire.com/news-release/2026/12/02/3413797/22886/en/vistra-diamondback-energy-and-helix-digital-infrastructure-announce-partnership-and-multi-technology-power-agreement-for-a-data-center-campus-in-west-texas.html (c) Older deal seen in passing that is not on the BTM page and is outside this run's window: New Era Energy & Digital / Luminant (Vistra), 20-year PPA for at least 207 MW from the adjacent Odessa gas plant to the TCDC campus, Ector County, TX, announced 2026-09-21. https://www.sec.gov/Archives/edgar/data/2028336/000121390026101642/ea030571601ex99-1.htm (d) Meta is reported to be close to leasing Google TPU capacity (2026-12-03); not signed, so not recorded. Hut 8's $7.2B lease of 2026-12-01 is already on the colo page. Williams Argo was added with no coordinates because only "Texas" is disclosed, and with tech "Gas (type undisclosed)" because the release does not say turbines or engines. The add_repo tool was not available in this session; the run used the copy of the repository already attached to it.

## 2026-12-03
- Added (BTM power): ERock / Vistra-Diamondback-Helix JV (Bryant Ranch), 486 MW, Equip, https://ir.erock.com/news-events/press-releases/detail/140/erock-announces-486-mw-agreement-to-supply-onsite-power-for-west-texas-ai-data-center-campus
- Pending (colo/neocloud): none
- Suggested corrections (not applied): none
- Notes: Added by hand at the owner's request before the daily scan started. The Vistra / Diamondback / Helix joint venture announced on 2026-12-02 for the same campus was not added as its own row, to avoid counting the same MW twice; the owner has been asked.
