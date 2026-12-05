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

## 2026-12-05
- Added (BTM power): none
- Pending (colo/neocloud): none
- Suggested corrections (not applied): none
- Notes: Look-back covered 2026-12-01 to 2026-12-05. No new qualifying deal found; everything in the window was already listed (Williams Argo, ERock Bryant Ranch, Hut 8 $7.2B lease, Nebius reseller contracts on the pending list). Not added, for the owner to decide: (a) NextNRG / Lightwave Energy Holdings, three 5 MW containerised flex-fuel turbines (15 MW nominal, option for eight more) bought for $15M of preferred stock, announced 2026-12-03, intended as behind-the-meter power for NextNRG's own planned modular computing at the Lone Wolf Energy Center, South Bend, IN. Left out because no data center customer or developer is identified, NextNRG has not yet acquired the site, and the release says the units may go elsewhere. https://baytobaynews.com/stories/nextnrg-to-acquire-15-mw-of-modular-flex-fuel-turbine-capacity,368836 (b) SpaceX / Bloom Energy 4.3 GW at Starbase: still only the air permit application and press reports; no announcement by either company found. (c) Vistra / Diamondback / Helix JV at Bryant Ranch: still open with the owner, unchanged. (d) Meta / Google TPU capacity: still reported as talks, not signed. (e) Older deals seen in passing that are not on the colo page and fall outside this run's window: Hyperscale Data (GPUS) / unnamed California neocloud, about 20 MW at Dowagiac, MI, 10-year base term plus two 5-year options, about $1.2B if both options are exercised, ROFO on a further 32 MW, announced 2026-11-19 https://www.sec.gov/Archives/edgar/data/0000896493/000121465926014587/ex99_1.htm ; Bitzero (AIBZ) / OneQode, 110 MW at Namsskogan, Norway, 15 years, about $2.6B, binding letter agreement announced 2026-06-15 https://www.sec.gov/Archives/edgar/data/0002100457/000106299326003209/exhibit99-1.htm . Two pages could not be opened (a Zacks commentary on Bloom / SpaceX and an Invezz article of 2026-12-04 on neocloud share prices); neither is a primary source. The add_repo tool was not available in this session; the run used the copy of the repository already attached to it.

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
