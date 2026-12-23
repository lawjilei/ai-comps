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

## Crusoe / Epochal, four-year HGX B300 commitment (neocloud) - announced 2026-12-17
- Found: 2026-12-23
- Parties: Crusoe (private; Crusoe Cloud) -> Epochal, a private AI company building predictive-intelligence and web-search products.
- Disclosed terms: four-year commitment by Epochal for NVIDIA HGX B300 systems (Blackwell GPUs with NVIDIA InfiniBand networking) on Crusoe Cloud. It follows a dedicated NVIDIA HGX H200 cluster that Crusoe has provided to Epochal since July 2026. No financial figure of any kind is given.
- Not disclosed: contract value, annual revenue, GPU or server count, price per GPU-hour (not derivable), IT MW, site or region, start date of the B300 capacity, capex, any prepayment, take-or-pay and termination terms. With only a platform and a term stated there is nothing to model yet; the owner may prefer not to carry it.
- Sources: https://www.crusoe.ai/resources/newsroom/crusoe-epochal-ai-partnership (Crusoe release, 2026-12-17), https://www.unite.ai/epochal-commits-to-four-years-of-crusoe-blackwell-ai-infrastructure/ (trade summary of the same release). The Data Center Dynamics article of 2026-12-21 that surfaced it could not be opened.

## Nebius / State of Israel, national AI compute agreement (neocloud) - announced 2026-12-22
- Found: 2026-12-22
- Parties: Nebius Group N.V. (NBIS) -> State of Israel (the National AI Directorate at the Prime Minister's Office and the Finance Ministry's Accountant General's Division, per press accounts of their joint statement).
- Disclosed terms: signed six-year agreement for AI computing power worth about NIS 2.59 billion (i24NEWS converts this to about $877 million; other outlets use different exchange rates, so the shekel figure is the one to rely on); capacity built on advanced NVIDIA accelerators; the GPUs are expected to be online in November 2027; the infrastructure is to run outside Israel in an unnamed country, with an interim site inside Israel as the fallback if the overseas site cannot deliver on time; access is meant for academic researchers, public bodies and companies, under allocation rules still to be set. Described as the first step of a government programme for 2027 to 2032.
- Not disclosed: GPU count and model, IT MW, site, annual payment schedule, price per GPU-hour (not derivable), capex, any prepayment, take-or-pay and termination terms. The government's stated goal of capacity equal to 100,000 accelerators is a national target, not this contract's size, so no GPU count should be read from it. Dividing the total by the term gives about NIS 432 million a year on average, with no schedule given. Different from the 2025 national supercomputer award to Nebius and from the reseller-channel entry below.
- Sources: no primary source was found (no Nebius release or filing, and the government statement itself was not located), so this rests on two press reports of the government announcement: https://en.globes.co.il/en/article-israel-to-buy-nis-26b-of-ai-computing-power-from-nebius-1001568461 (Globes, 2026-12-22), https://www.i24news.tv/en/news/israel/technology-science/artc-israel-signs-nis-2-59b-877m-deal-with-nebius-for-access-to-advanced-nvidia-ai-computing-power (i24NEWS, 2026-12-22). To be checked against a Nebius release or 6-K when one appears.

## Digi Power X / unnamed AI compute platform, Vera Rubin NVL72 (neocloud) - announced 2026-12-18
- Found: 2026-12-19
- Parties: Digi Power X Inc. (DGXX) -> an unnamed customer the company calls a leading AI compute platform. The systems go into the ARMS VR modular data center product of the company's US Data Centers (USDC) unit.
- Disclosed terms: five-year AI compute contract for inference workloads; total contract value $171.6 million, which the company states as about $34.3 million a year on average; NVIDIA Vera Rubin NVL72 systems on NVIDIA's reference design; 1.6 MW of IT load, which the company states as about $107.2 million of contract value per MW; $45 million of customer deposits, expected to cover more than half of the GPU purchase cost, with the rest of the GPU and infrastructure cost to come from company resources or new financing; hosted at an existing company power site; service targeted to begin in June 2027. The company says revenue timing depends on the service start and on performance under the agreement.
- Not disclosed: customer name, GPU or rack count, price per GPU-hour (not derivable without a GPU count), total capex and the financing terms, when the deposits are paid, which site, renewal or extension terms, take-or-pay or termination terms (the risk language allows for the commitment being ended or changed). Dividing the stated figures gives about $21.5 million per MW-year; no annual schedule is given. Small contract; the owner may prefer not to model it. Different from the DigiPower SubQ AI row already on the neocloud page (B200, April 2026) and from the DGXX Columbiana / Cerebras hosting row on the colo page.
- Sources: https://www.financialcontent.com/article/accwirecq-2026-12-18-digi-power-x-announces-1716-million-five-year-ai-compute-contract-with-a-leading-ai-compute-platform (company release, ACCESS Newswire copy, 2026-12-18), https://finance.yahoo.com/markets/stocks/articles/digi-power-x-stock-rises-141829193.html (Investing.com summary of the same release). The StockTitan copy could not be opened and no SEC exhibit was found yet.

## Macquarie Technology Group / Anthropic, IC3 SuperWest, Sydney (colo) - announced 2026-12-15
- Found: 2026-12-15
- Parties: a wholly owned subsidiary within Macquarie Data Centres Group, part of Macquarie Technology Group (ASX: MAQ) -> a wholly owned subsidiary of Anthropic, PBC. Anthropic is the only tenant and takes the whole building.
- Disclosed terms: 15-year initial lease with renewal options at the tenant's discretion; 55 MW (figure as reported by Reuters; not stated to be IT load) delivered in three phases: phase 1 is the core and shell plus a first 7 MW fit-out, completed September 2026, billing expected June 2027; phase 2 billing targeted by September 2027 (size not given by the company; 12 MW if the 55 MW total and the 7 MW and 36 MW phases are right, and Reuters says the first 19 MW is being deployed now); phase 3 is the final 36 MW, billing targeted by the end of Macquarie's FY28 (June 2028). Cash base rent of about A$190 million in the first 12 months with all three phases billing; accounting EBITDA of about A$230 million a year once fully operating; pricing set as a target yield on cost with an annual escalator (rate not given); operating costs including power and water passed through to the tenant. Reuters puts the lease at more than A$3 billion (US$1.9 billion at 1.5504) over the term. Build cost about A$1.1 billion including the customer fit-out and excluding funding costs, funded by Macquarie, which signed A$950 million of enlarged corporate debt facilities alongside the lease (subject to customary conditions to financial close); FY27 capex on the building A$420 million to A$470 million. Site: IC3 SuperWest, Macquarie Park Data Centre Campus, Sydney, NSW; power energised and water secured; campus end-state capacity rises from 65 MW to 73 MW.
- Not disclosed: whether 55 MW is critical IT load, the phase 2 size from the company itself, number and length of renewal options, the escalator, an exact total contract value (only "more than A$3 billion" via Reuters), prepayments, PUE. Rent per MW is not recorded because the MW basis is unconfirmed (A$190M over 55 MW would be about A$3.5M per MW-year). The company's figures are in Australian dollars. Non-US lessor; the owner may prefer not to model it.
- Sources: ASX announcement "MAQ signs IC3 SuperWest customer contract and secures funding" (2026-12-15) https://announcements.asx.com.au/asxpdf/20261215/pdf/077vv6x55y66sy.pdf (could not be opened in this run; its content was read through two republished summaries: https://www.techpartner.news/news/macquarie-technology-group-signs-anthropic-to-15-year-ic3-superwest-data-centre-contract-631122 and https://kalkine.com.au/news/announcements/macquarie-technology-group-signs-15-year-anthropic-contract-for-ic3-superwest-and-secures-950m-debt-facilities ), Reuters via https://investing.com/news/stock-market-news/australias-macquarie-technology-signs-anthropic-lease-for-7095-million-data-centre-5086095

## Exascale Labs / Fluxion AI, two B300 agreements (neocloud) - announced 2026-12-14
- Found: 2026-12-15
- Parties: Exascale Labs Holdings (XLAB) -> Fluxion AI, Inc. (private AI inference company, Mountain View, CA).
- Disclosed terms: two compute service agreements, each with a 36-month initial term, covering 416 NVIDIA B300 GPUs in 52 HGX B300 servers plus CPU service nodes, storage and interconnect. Agreement 1: 96 GPUs, about $13 million, service expected to start around the end of 2026. Agreement 2: 320 GPUs, about $46 million, service expected to start by mid-March 2027. Combined aggregate fees of about $59 million over the initial terms, which the company states as about $19.7 million a year on average. The GPUs go into US data centers, inside the 1 MW of leased capacity across three US sites that Exascale announced on 2026-12-10 (online Q1 2027).
- Not disclosed: price per GPU-hour (the totals imply roughly $5.4 per GPU-hour at full utilisation, 59M / (416 x 26,280 h), but the fees also cover CPU nodes and storage and no utilisation or take-or-pay basis is given, so no rate is recorded), take-or-pay or minimum commitment, prepayment or deposit, capex and financing, the specific sites, IT MW used by these GPUs, renewal terms. The company says the figures are not a forecast of revenue for any period. Very small provider; the owner may prefer not to model it.
- Sources: https://www.sec.gov/Archives/edgar/data/0002109869/000118518526005997/exascaleex99-1.htm (company release as an 8-K exhibit, 2026-12-14), https://www.globenewswire.com/news-release/2026/12/14/3420698/0/en/exascale-announces-approximately-59-million-in-three-year-gpu-compute-agreements-with-fluxion-ai.html (same release, GlobeNewswire)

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
