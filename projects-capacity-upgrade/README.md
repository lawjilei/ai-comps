# Projects capacity intelligence — Codex handoff

**Read-only review. No GitHub writes, commits, branches or PRs performed.**
Catalog cutoff: 2026-12-03. PR #29 merge `da23ecb59ba500c456d382c0fdda1a78c537c950`.
The reviewed main file blob IDs are pinned in `projects/capacity-proposals.json`. The proposal is deliberately a narrowly scoped migration, rather than a replacement of financial data, the dashboard framework, skins, or project navigation.

## Contents

- `assets/project-capacity.js`: actual dependency-free browser/CommonJS aggregation engine.
- `assets/capacity-chart-function.txt`: actual replacement renderer for the existing capacity panel, using native project chart/profile APIs; injected by the migration script.
- `projects/capacity-proposals.json`: all 24 project classifications, proposed phase additions, source references, evidence limitations, approved aggregation rules and missing reasons.
- `projects/catalog-audit.csv`: human-readable before/after catalog coverage, raw numeric observations, basis/status and exclusions. Blank/UNKNOWN is not zero. Review the qualifiers in the JSON; the CSV numeric values alone are not rankable.
- `scripts/apply-capacity-upgrade.py`: hash-pinned local patch generator and optional local installer. It edits only named Projects files. It does not perform GitHub operations. The actual unified patch is generated against the matching local checkout; no fabricated diff against an unavailable local copy is supplied.
- `tests/project-capacity.test.cjs`: executable engine regressions.
- `tests/project-capacity-catalog.test.cjs`: catalog assertions to run after local migration.
- `TEST-RESULTS.txt`: standalone engine results.
- `CODEX-HANDOFF.md`: integration and acceptance checklist.

## Local use

Extract this archive outside the repository. In a clean, disposable checkout of the reviewed main snapshot:

```sh
# From the extracted bundle; standalone tests (no repo needed):
node --test tests/project-capacity.test.cjs

# Review a proposed patch without touching the checkout:
python3 scripts/apply-capacity-upgrade.py /path/to/ai-comps --patch /tmp/projects-capacity.patch
cd /path/to/ai-comps
git apply --check /tmp/projects-capacity.patch
git diff --stat
# Only after reviewing, apply in the LOCAL checkout, not the live repo:
git apply /tmp/projects-capacity.patch
node scripts/verify-project-records.cjs
node --test tests/project-capacity.test.cjs tests/project-capacity-catalog.test.cjs
```

Alternative: run the generator with `--apply` instead of `git apply`, not both. It refuses mismatched source blobs or pre-existing new-file paths. Use a clean local worktree and inspect `git diff` and `git status` before and after. If main has advanced, Codex should rebase the anchors and re-audit the data rather than bypassing the hash guard. No deployment or push is authorized by this package.

## Semantics and policy

Contracted = executed customer commitments on a critical IT MW basis (not design, LOIs, GPUs, land or power purchase agreements). Utility/gross = typed electrical figures, separately grouped into facility gross demand/allocation, utility delivery and generator nameplate, and by status (contracted, conditional, allocated, planned, proposed, approved). Energized = explicit achieved capacity with a quantified electrical basis; gross and energized critical IT rating remain separate. Live = explicitly operational critical IT MW (facility service availability, not actual instantaneous utilization). Delivery/acceptance alone is not promoted to live unless source confirms operational capacity; no assumption that live implies a gross energized MW quantity.

Every compared stage has a `capacityReview` rule: basis, status, completeness of reviewed scope, descriptive note, cutoff, and explicit point references. Points retain the existing `capacityStages` schema. References bind the exact evidence point fingerprint and carry non-overlapping scope tokens. Distinct phase IDs alone are not sufficient for additivity: reviewer must attest that scope tokens denote disjoint physical capacity. New or changed points fail closed until reviewed. One approved comparison per project/stage is a deliberate conservative policy: if competing utility measurements exist, select one clearly scoped measure and retain alternatives in original metrics/utilities (never sum them). To support multiple utility measurements per campus later, extend the schema and tests rather than squeezing them into one total.

`complete` = full scope of the reviewed claim, not necessarily the ultimate master plan; `partial` = only the identified portion is quantified. Scope notes explain whether a claim is campus-wide, phased, or initial. Groups separate basis, status, bounds, approximations, and completeness. Scales are independent and labeled; no aggregate portfolio total or cross-stage stack is emitted. Missing records stay accessible in each filtered view. A zero requires affirmative sourced evidence and is visually distinct from unknown. Upper/lower bounds are not exact; opposite bounds fail closed. Review cutoff is not the observation date. Historical zero is not a current guarantee. No financial ratios or implied PUE conversions are computed.

## Audit results

24 catalog entries, 10 currently have capacityStages; 18 proposed (75%). Existing point sums were independently reconciled against the GitHub connector snapshot. Proposed comparison coverage: contracted 8/24, utility/gross 14/24, energized 2/24, live 5/24 (two explicit historical zero observations included). 6 entries intentionally remain without structured figures. Some entries are programs, not single campuses; no portfolio-wide MW sum is produced.

Most consequential evidence additions:

- [SB Energy S-1/A, November 19, 2026](https://www.sec.gov/Archives/edgar/data/2133037/000162828026075026/sbenergy-sx1a3.htm), Data Center Contracted Portfolio table and Data Center Executory Contracts: Milam 308 + 445 = approximately 753 MW-IT; PORTS-Pike 4,248 + 3,776 = approximately 8,024 MW-IT. Related-party executed leases remain subject to ready-for-service conditions. PORTS requires approximately 10 GW gross load; supporting 9.2 GW gas generation must not be added. Filing reports no operating data center capacity at its disclosure date. Earlier September table inconsistencies for Milam 2 are superseded by the November table and lease text. Do not interpret these as unconditional revenue or independently guaranteed power delivery.
- [Nscale November 12 SEC registration](https://www.sec.gov/Archives/edgar/data/2110365/000119312526458722/ck0002110365-20261112.htm): Monarch up to 2 GW initial gross generation target by H1 2028, not 2 GW energized or contracted IT. 8+ GW potential is not additive. GPU service contracts do not establish a comparable executed critical IT lease amount.
- [Crusoe March 18, 2025](https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts), eight-building 1.2 GW power plan; [March 27, 2026 announcement](https://www.crusoe.ai/resources/newsroom/crusoe-announces-new-900-mw-ai-factory-campus-in-abilene-texas-to-support-microsoft-ai-infrastructure) confirms two original 100 MW buildings energized and adjacent 900 MW development is separate. Original buildings' 100 MW rating not expressly classified as critical IT or gross, so exclude from quantified energized/live ranks pending explicit basis.
- [PAX campus](https://www.padatacenters.com/campus): 1.35 GW planned utility capacity over three campuses; no addition of 450 MW substations or cumulative delivery schedule. [Homer City](https://www.homercityredevelopment.com/post/former-homer-city-pa-coal-plant-officially-reopens-as-state-of-the-art-natural-gas-facility): up to 4.5 GW planned generation.
- Catalog-only proposed points (not independently reopened): Shackelford 2,582 MW generation design, Meta El Paso 366 MW bridge generation and Polaris Forge 1 150 MW energized critical IT rating. Source IDs resolve to existing project sources; verify the exact documents before merging. Existing 10 structured records retain original citations; this is a classification audit, not a full re-underwriting of every source.
- [Anthropic Colossus agreement](https://www.anthropic.com/news/higher-limits-spacex) says more than 300 MW of compute capacity, without explicit critical IT basis; [Fluidstack Cameron](https://fluidstack.io/community/building-compute-in-cameron-county) states up to 1.5 GW capacity but not the required measurement basis. Neither is promoted to a typed comparison. Matador's LOI, Rainier's multi-site chip count, Lighthouse's untyped campus rating and Poolside's untyped plan likewise remain unknown.

## Validation limitations

GitHub connector read the exact source files, but the execution container could not obtain a full checkout. The complete migration has not been executed against the real repository, existing financial dataset verification, or Chromium. The standalone pure-engine tests ran successfully, and original 24-record sums and reused source IDs were checked in the connector. The post-migration catalog test and browser checks are pending in Codex. Proposed data not independently reopened is explicitly flagged. No claim of successful integration or visual parity is made.
