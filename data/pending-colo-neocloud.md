# Pending colo and neocloud deals

New deals found by the daily scan that are waiting for the owner's spreadsheet model before they can be published.
Newest first. Do not remove entries; the owner clears them.

Entry format:

```
## <Deal name> (<colo|neocloud>) - announced YYYY-MM-DD
- Found: YYYY-MM-DD
- Parties: <lessor/provider and ticker> -> <tenant/customer>
- Disclosed terms: <every disclosed number with its unit>
- Not disclosed: <what a model row would still need>
- Sources: <primary link>, <supporting link>
```

<!-- entries below -->

> 2026-12-10: the owner asked for everything on this list to be published. All four entries below now appear on the
> colo or neocloud page as rows with their disclosed terms and blank model outputs (MEEZA Qatar; CHRN Together AI;
> AZIO enterprise customer; NBIS reseller-channel contracts (Dec-26)). They stay listed here until the owner clears
> them, because the spreadsheet model outputs are still missing.

> 2026-12-11: the owner asked for the two entries found today to be published. They now appear as "ResetData South
> Korean multinational" on the neocloud page and "Scala Tamboré (Cerebras)" on the colo page (private tier), with
> their disclosed terms and blank model outputs. They stay listed here until the owner clears them.

## Soluna + Applied Digital JV / ChronoScale, Project Dorothy 3 (colo) - announced 2026-12-11
- Found: 2026-12-12
- Parties: a subsidiary of the Dorothy 3 joint venture, owned 51% by Applied Digital (APLD) and 49% by Soluna Holdings (SLNH) -> a subsidiary of ChronoScale Holdings (CHRN). ChronoScale is majority-owned by Applied Digital, so landlord and tenant are related parties. ChronoScale is expected to use the capacity to serve an unnamed US hyperscaler running NVIDIA systems; that end-customer contract is not described.
- Disclosed terms: 52.8 MW of critical IT capacity; 10-year triple-net lease; two 5-year extension options; about $1.053 billion of base rent over the initial term; site near Silverton, Briscoe County, TX (397 acres), drawing power from Soluna's Briscoe wind farm and the grid; ground broken in October 2026 and the first building shell reported as nearly complete. The lease replaces a letter of intent announced in October 2026. At closing Soluna issued Applied Digital a warrant for 7,644,444 Soluna shares at $0.74. Campus planned for up to 300 MW; a second phase of 50 MW critical IT is under study, with no tenant expansion right described.
- Not disclosed: annual rent and rent per MW (only the 10-year total is given; a straight average would be about $105M a year, or about $2.0M per MW-year, but no escalator or rent schedule is stated, so no annual figure is recorded), rent start / delivery date, capex and who funds it, financing, prepayments, guarantees, PUE, the name of the end customer.
- Sources: https://www.sec.gov/Archives/edgar/data/0000064463/000149315226056297/ex99-1.htm (Soluna release as an 8-K exhibit, 2026-12-11), https://prnewswire.com/news-releases/soluna-and-applied-digital-close-dorothy-3-joint-venture-chronoscale-signs-1-billion-lease-for-52-mw-ai-data-center-302964303.html (same release, PR Newswire)

## ResetData (Centuria) / unnamed South Korean multinational, B300 at AIF6 (neocloud) - announced 2026-12-09
- Found: 2026-12-11
- Parties: ResetData (private Australian AI cloud; Centuria Capital Group, ASX: CNI, is lifting its holding from 50% to about 65%) -> unnamed investment-grade, listed South Korean multinational.
- Disclosed terms: GPU capacity contract worth more than A$200 million, which Centuria says is US$135 million converted at AUD/USD 0.66 on 2026-12-08; term of about three years with minimum take-or-pay commitments; NVIDIA B300 GPUs; initial deployment of about 2 MW at ResetData's AIF6 facility in Australia; first deployment scheduled for February 2027. Centuria is putting in a further A$80 million (from its June 2026 equity raise) to fund the deployment.
- Not disclosed: GPU count, whether the 2 MW is IT load, exact term and start date, annual revenue, price per GPU-hour, total capex, prepayment, city of AIF6. Dividing US$135M by three years would give about US$45M a year, but the term is only stated as "about" three years, so no annual figure is recorded. Non-US provider and small size; the owner may prefer not to model it.
- Sources: https://centuria.com.au/news/centuria-advances-sovereign-ai-and-property-platforms-as-resetdata-secures-customer-contract-worth-more-than-a200-million/ (Centuria release, 2026-12-09), https://www.datacenterdynamics.com/en/news/resetdata-secures-au200m-lease-agreement-with-south-korea-multinational/

## Scala Data Centers / Cerebras, Tamboré campus, Brazil (colo) - announced 2026-12-07
- Found: 2026-12-11
- Parties: Scala Data Centers (private) -> Cerebras Systems. Cerebras's first inference deployment in Brazil.
- Disclosed terms: agreement for Scala to host an initial 32.5 MW of "critical capacity" for Cerebras at Scala's Tamboré campus in Barueri, Greater São Paulo; supplied with 100% certified renewable energy. The release does not say whether critical capacity means IT load, and does not call the agreement a lease.
- Not disclosed: term and extension options, contract value, annual rent, rent per MW, start date, capex and who funds it, prepayments, PUE, any contractual expansion right (the release only says the campus has room to grow). Private lessor outside the US; the owner may prefer not to model it.
- Sources: https://www.cerebras.ai/press-release/scala-data-centers-to-host-cerebras-first-ai-inference-deployment-in-brazil (joint release, 2026-12-07), https://www.datacenterdynamics.com/en/news/scala-data-centers-to-host-cerebras-infrastructure-in-brazil/

## ChronoScale / Together AI, 18-month H100 extension (neocloud) - announced 2026-12-07
- Found: 2026-12-10
- Parties: ChronoScale Holdings (CHRN) -> Together AI (Together Computer, Inc.). ChronoScale's own release names only "an AI-native customer"; the customer name comes from the company's 8-K as summarised by filing trackers and trade press. This is a renewal of capacity the customer already uses, not new GPUs.
- Disclosed terms: from the company release: 18-month extension of an existing compute agreement, with pricing 72% above the prior contract. From the 8-K (opened later on 2026-12-10): Addendum 7 covering 3,072 NVIDIA H100 GPUs (trade press adds two clusters of 1,024 and 2,048), fixed hourly rate per GPU (rate redacted), 18-month term starting 2027-03-01, no termination for convenience; ChronoScale must finish network upgrades by 2027-03-01 or the customer may terminate or take a price cut for the affected site; the earlier addenda run to 2027-02-28.
- Not disclosed: contract value, annual revenue, price per GPU-hour (old or new), capex, prepayment, site, IT MW. Without a rate or value no revenue figure can be derived.
- Sources: https://ir.chronoscale.com/press-releases/detail/797/chronoscale-secures-72-price-increase-on-existing-gpu (company press release, 2026-12-07), https://www.sec.gov/Archives/edgar/data/1549084/000149315226055766/ex99-1.htm (same release as an 8-K exhibit), https://www.sec.gov/Archives/edgar/data/0001549084/000149315226055766/form8-k.htm (8-K), https://secwatch.observer/filing/0001493152-26-055766 and https://theinference.org/article/together-ai-re-locks-3-072-h100s-from-chronoscale-for-18-months-at-a-72-higher-rate (summaries of the 8-K body)

## MEEZA / unnamed global hyperscaler, Qatar (colo) - announced 2026-12-02
- Found: 2026-12-07
- Parties: MEEZA QSTP (listed on the Qatar Stock Exchange) -> unnamed global hyperscaler, described by MEEZA as one of the fastest-growing cloud service providers. MEEZA calls it a continued partnership, so the tenant is probably an existing customer; the release does not say whether this is new space or an extension.
- Disclosed terms: leasing agreement for 3.6 MW of operational (already built) data centre capacity in Qatar; contract value QAR 444 million (about $122M at the pegged rate, as converted by the trade press, not by MEEZA).
- Not disclosed: term in years and extension options, annual rent, rent per MW per year, start date, capex and who funds it, prepayments, which MEEZA facility, PUE. Without the term, annual rent cannot be derived. Non-US lessor and small size; the owner may prefer not to model it.
- Sources: https://www.meeza.net/meeza-signs-qar-444-million-agreement-to-power-global-hyperscalers-cloud-and-ai-growth-in-qatar/ (company press release, 2026-12-02), https://www.saudigulfprojects.com/2026/12/meeza-qar-444-million-122-million-data-centre-lease-global-hyperscaler-qatar/

## AZIO AI / unnamed enterprise customer (neocloud) - announced 2026-12-01
- Found: 2026-12-06
- Parties: AZIO AI Holdings (AZIO) -> unnamed enterprise AI compute customer. AZIO does not own the hardware: capacity comes from a matching supply agreement with Konsttech LTD (KONST), Taipei.
- Disclosed terms: 576 NVIDIA B300 (Blackwell Ultra) GPUs on 72 nodes (8 per node); contracted minimum 1.296 exaFLOPS FP16; agreement signed 2026-11-19; scheduled customer service fees of about $90.1M in aggregate through July 2031; $10M customer deposit, of which about $2.27M received as a first installment (a 2026-12-03 headline reports a further $4.4M, not opened); AZIO's spread between customer fees and supplier fees is about $473,000 over the whole term before other expenses, with substantially all fees passing through to KONST.
- Not disclosed: service start date (so term in years is not known), annual revenue, price per GPU-hour, capex (AZIO buys no GPUs), site, IT MW, customer name. AZIO says the $90.1M is not expected recognised revenue and that gross or net accounting is still under review, so this is a pass-through resale rather than an owned-cluster contract; the owner may prefer not to model it.
- Sources: https://www.webdisclosure.com/press-release/azio-ai-holdings-nasdaq-azio-executes-first-enterprise-gpu-cloud-compute-services-agreement-yUjvA8yXVZA (company press release text, 2026-12-01), https://finviz.com/news/428701/azio-ai-901-million-enterprise-gpu-cloud-agreement-covers-576-nvidia-b300-blackwell-ultra-gpus-through-july-2031 (follow-up company release, GlobeNewswire, 2026-12-01)

## Nebius reseller-channel GPU contracts (neocloud) - announced 2026-12-01
- Found: 2026-12-04
- Parties: Nebius Group (NBIS) -> (1) unnamed global investment firm, via CDW with TD SYNNEX as distributor; (2) unnamed stealth-mode AI computing company, via CDW; (3) unnamed developer of AI models for robotics, via World Wide Technology; (4) TD SYNNEX itself, for its robotics development and testing
- Disclosed terms: (1) NVIDIA HGX B300 capacity, "multiyear" term; (2) NVIDIA GB300 NVL72 capacity, arrangement tied to the customer's annual budgeting; (3) NVIDIA HGX B300 compute plus object storage; (4) platform not stated. No GPU counts, contract values, term lengths, sites or MW disclosed for any of the four.
- Not disclosed: GPU count, term in years, contract value, annual revenue, price per GPU-hour, capex, prepayment, site, IT MW. Probably too thin for a model row until Nebius gives numbers.
- Sources: https://6ix.com/news/nebius-expands-enterprise-access-to-its-ai-cloud-through-global-partner-ecosystem (Nebius press release text, Business Wire, 2026-12-01), https://www.tradingview.com/news/gurufocus:f9b0ac432094b:0-nebius-stocks-jump-12-54-on-multiyear-gpu-deal-and-partner-expansion/
