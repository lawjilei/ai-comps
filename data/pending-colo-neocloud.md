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
