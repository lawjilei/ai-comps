(() => {
  const sectors = { colo: "Colocation", neocloud: "Neocloud", "btm-power": "BTM Power" };
  const aliases = {
    "CORZ": "Core Scientific", "IREN": "Iris Energy", "APLD": "Applied Digital",
    "WULF": "TeraWulf", "CIFR": "Cipher Digital Mining", "RIOT": "Riot Platforms",
    "HUT": "Hut 8", "BTDR": "Bitdeer", "NBIS": "Nebius", "NVDA": "NVIDIA",
    "MSFT": "Microsoft", "ORCL": "Oracle", "AMZN": "Amazon AWS",
    "GOOG": "Google Alphabet", "GOOGL": "Google Alphabet", "CRWV": "CoreWeave"
  };
  const fields = {
    colo: { itMw: "IT MW", siteMw: "Site MW", siteMwBasis: "Site capacity basis", baseTermYrs: "Base term (years)", baseTcvMm: "Base TCV ($mm)", y1RentPerMwYr: "First-year rent ($mm/MW/yr)", capexMm: "Capex ($mm)" },
    neocloud: { itMw: "IT MW", gpuCount: "GPUs", platform: "GPU platform", termYrs: "Term (years)", tcvMm: "TCV ($mm)", gpuHr: "Headline $/GPU-hr", gpuHrAdj: "Adjusted $/GPU-hr", capexMm: "Capex ($mm)" },
    "btm-power": { mw: "Capacity (MW)", firm: "Firmness", cat: "Deal type", term: "Term (years)", kwmo: "Implied $/kW-month", kwmoLbl: "$/kW-month basis", capexKw: "Equipment or capex ($/kW)", cod: "First power" }
  };
  const btmTypes = { LT: "Long-term", Bridge: "Bridge", Comm: "Commissioning / temp", Equip: "Equipment supply", Grid: "Grid reference" };
  const observations = { start: "Start date", permitting: "Permitting", construction: "Construction", url: "Source URL" };
  const value = (v, digits = 2) => typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—";
  const measure = (v, prefix = "", unit = "", digits = 2) => typeof v === "number" && Number.isFinite(v) ? prefix + value(v, digits) + unit : "—";
  const normalize = text => String(text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const safeUrl = text => /^https?:\/\//i.test(String(text ?? "")) ? text : "";
  const sourceExcerpts = {
    "CORZ 200": {
      metrics: ["Base TCV", "1st Yr $/MW/Yr"],
      text: "the project is estimated to generate total cumulative revenue for Core Scientific of over $3.5 billion during the initial 12-year terms of the contracts.",
      url: "https://www.businesswire.com/news/home/20240603752657/en/Core-Scientific-to-Provide-Approximately-200-MW-of-Infrastructure-to-Host-CoreWeaves-High-Performance-Computing-Services-Capturing-Significant-AI-Compute-Opportunity",
      label: "Core Scientific release · disclosed initial-term revenue"
    },
    "IREN MSFT": {
      metrics: ["TCV", "Prepay % of TCV", "$/GPU-hr (headline)", "$/GPU-hr (adjusted)"],
      text: "with a total contract value of approximately $9.7 billion, including a 20% prepayment.",
      url: "https://iren.gcs-web.com/news-releases/news-release-details/iren-secures-97bn-ai-cloud-contract-microsoft",
      label: "IREN release · disclosed contract terms"
    },
    "Bloom / Nebius": {
      metrics: ["MW", "Implied $/kW-month", "All-in $/MWh (est.)"],
      text: "328 MW of installed capacity planned to be operational this year",
      url: "https://nebius.com/newsroom/nebius-and-bloom-energy-partner-to-power-ai-infrastructure-build-out",
      label: "Nebius release · installed capacity"
    }
  };
  const excerpt = (deal, title) => {
    const entry = sourceExcerpts[deal.n || deal.deal];
    return entry?.metrics?.includes(title) ? entry : null;
  };
  const rowsOf = (profile, deal) => profile.sections(deal).flatMap(section => section.rows);
  const usable = v => v !== null && v !== undefined && v !== "" && v !== "—";
  const asString = v => usable(v) ? String(v) : null;

  function snapshot(sector, deals) {
    return deals.filter(d => d.n || d.deal).map(d => {
      const name = d.n || d.deal;
      const named = [d.ticker, d.tenant, d.provider, d.prov, d.cust].filter(Boolean);
      const names = [name, ...named].join(" ");
      const tokens = [...new Set(names.toUpperCase().match(/\b[A-Z0-9]+\b/g) || [])];
      const companies = [...new Set([...named, ...tokens.filter(token => aliases[token]), ...tokens.map(token => aliases[token]).filter(Boolean)])];
      const site = [d.site, d.place, d.geoAddr, d.county, d.state || d.st].filter(Boolean).join(" · ");
      const values = {};
      for (const key of Object.keys({ ...fields[sector], ...observations })) {
        values[key] = asString(key === "cat" ? btmTypes[d.cat] || d.cat : d[key]);
      }
      return {
        sector, name, companies, site, location: d.site || d.place || d.county || d.state || d.st || "", values,
        date: d.ann || d.announced || "",
        url: safeUrl(d.url),
        index: normalize([names, companies.join(" "), site, d.platform, d.ctype, d.tech].filter(Boolean).join(" "))
      };
    });
  }

  // The dashboards embed the same public dataset in their HTML. Read only literal data.
  function readPage(sector, html) {
    const data = html.match(/^const DATA = (.+);$/m);
    if (!data) throw new Error("Missing deal data");
    function literal(key, fallback) {
      const block = html.match(new RegExp("^const " + key + " = ([\\s\\S]*?)\\n(?:}|\\]);", "m"));
      if (!block) return fallback;
      const raw = block[0].slice(block[0].indexOf(" = ") + 3, -1);
      return JSON.parse(raw.replace(/"(?:[^"\\]|\\.)*"|\b([A-Za-z_$][\w$]*)\s*:|,\s*([}\]])/g,
        (match, property, end) => property ? JSON.stringify(property) + ":" : end || match));
    }
    const deals = JSON.parse(data[1]).deals;
    if (sector === "btm-power") return snapshot(sector, deals);
    const extra = sector === "colo" ? literal("PRIVATE_DEALS", []) : [];
    const sites = literal("SITE_META", {});
    const status = literal("STATUS", {});
    const counties = literal("COUNTY", {});
    return snapshot(sector, deals.concat(extra).map(d => ({
      ...d, ...sites[d.deal], county: counties[d.deal],
      geoAddr: sites[d.deal]?.addr,
      permitting: status[d.deal]?.permitting || "Undisclosed",
      construction: status[d.deal]?.construction || "Undisclosed"
    })));
  }

  function revisions(previous, current, time) {
    const existing = new Map(previous.map(r => [r.name, r]));
    return current.flatMap(record => {
      const old = existing.get(record.name);
      if (!old) return [{
        sector: record.sector, name: record.name, time, url: record.url, changes: [], kind: "Added"
      }];
      const labels = { ...fields[record.sector], ...observations };
      const changes = Object.entries(record.values).filter(([key, next]) => (old.values[key] ?? null) !== next).map(([key, next]) => ({
        label: labels[key], from: old.values[key] ?? null, to: next
      }));
      return changes.length ? [{ sector: record.sector, name: record.name, time, url: record.url, changes, kind: "Updated" }] : [];
    });
  }

  function matching(records, query) {
    const needle = normalize(query);
    if (!needle) return records.slice().sort((a, b) => b.date.localeCompare(a.date));
    const tokens = needle.split(" ");
    return records.filter(deal => tokens.every(token => deal.index.includes(token)))
      .sort((a, b) => Number(normalize(b.name).startsWith(needle)) - Number(normalize(a.name).startsWith(needle)) || b.date.localeCompare(a.date));
  }

  function comparison(sector, profile, deal) {
    const rows = new Map(rowsOf(profile, deal).map(row => [row[0], row]));
    const byName = title => [title, rows.get(title)?.[1] || "—", rows.get(title)?.[3]];
    if (sector === "btm-power") {
      const estimate = profile.powerEconomics(deal);
      return [
        ["Deal type / firmness", [btmTypes[deal.cat], deal.firm].filter(Boolean).join(" · ")],
        byName("MW"), byName("Initial term"),
        ["Recorded $/kW-month", measure(deal.kwmo, "$"), deal.kwmoLbl || "Capacity charge / pricing basis unavailable"],
        ["Equipment / capex $/kW", measure(deal.capexKw, "$", "", 0), deal.capexLbl],
        ["Recorded energy price $/MWh", measure(deal.mwhP, "$"), deal.mwhLbl],
        ["Comparable all-in $/MWh", measure(estimate.result?.total, "$", "", 1), estimate.result && deal.cat !== "Grid" ?
          "Capacity " + measure(estimate.result.cap, "$", "", 1) + " + estimated fuel " + measure(estimate.result.fuel, "$", "", 1)
          + " · " + value(estimate.loadFactor * 100) + "% load factor · " + measure(estimate.gas, "$", "/MMBtu")
          + " gas · " + measure(estimate.heatRate, "", " MMBtu/MWh") : deal.cat === "Grid" ? "Grid reference on its recorded basis" : "A comparable capacity charge is unavailable"],
        byName("First power"), byName("Technology")
      ];
    }
    if (sector === "neocloud") return [
      byName("Platform"), byName("GPUs"), byName("IT MW"), byName("Term"),
      byName("$/GPU-hr (headline)"),
      ["$/GPU-hr (adjusted)", rows.get("$/GPU-hr (adjusted)")?.[1] || "—", "Stored adjusted price · utilization assumptions unavailable"],
      byName("ARR / MW / yr"), byName("NOI $/MW/yr"), byName("NPV / MW"), byName("XIRR"), byName("Prepayment"), byName("TCV")
    ];
    return [byName("Tenant"), byName("IT MW"), byName("Site MW"), byName("Base term"), byName("Base TCV"), byName("ARR"),
      byName("1st Yr $/MW/Yr"), byName("1st Yr NOI $/MW/Yr"), byName("Capex / MW"), byName("NPV / MW"), byName("XIRR"), byName("Prepayment")];
  }

  function evidence(sector, profile, deal, row) {
    const [title, shown, quality, basis] = row;
    const proof = { shown, basis, quality, inputs: [], formula: "", note: "" };
    if (sector === "btm-power" && title === "All-in $/MWh (est.)") {
      const e = profile.powerEconomics(deal);
      if (deal.cat === "Grid") {
        proof.note = "Grid reference price carried through on its recorded basis.";
        proof.basis = deal.mwhLbl;
        return proof;
      }
      proof.formula = "Capacity $/kW-month × 12,000 ÷ (8,760 × load factor) + heat rate × gas price";
      proof.inputs = [
        ["Capacity charge", measure(deal.kwmo, "$", "/kW-month")], ["Load factor", measure(e.loadFactor * 100, "", "%")],
        ["Heat rate", measure(e.heatRate, "", " MMBtu/MWh")], ["Gas price", measure(e.gas, "$", "/MMBtu")],
        ["Capacity component", measure(e.result?.cap, "$", "/MWh")], ["Fuel component", measure(e.result?.fuel, "$", "/MWh")]
      ];
      proof.basis = deal.kwmoLbl;
      return proof;
    }
    if (sector === "btm-power" && title === "Implied $/kW-month") {
      proof.inputs = [["Announced MW", value(deal.mw)], ["Term (years)", value(deal.term)], ["Disclosed amount", measure(deal.val, "$", "mm")]];
      proof.note = "When derived from contract revenue, divide the relevant revenue by contracted kW and contract months. The recorded pricing basis identifies which terms were used.";
      return proof;
    }
    if (title === "NPV / MW" && deal.itMw > 0 && typeof deal.npv10 === "number" && typeof deal.npvPerMw === "number") {
      const ratio = deal.npv10 / deal.itMw;
      if (Math.abs(ratio - deal.npvPerMw) <= Math.max(.015, Math.abs(deal.npvPerMw) * .005)) {
        proof.formula = "NPV at 10% ÷ IT MW";
        proof.inputs = [["NPV at 10%", measure(deal.npv10, "$", "mm")], ["IT MW", value(deal.itMw)]];
        return proof;
      }
    }
    if (title === "$/GPU-hr (adjusted)") {
      proof.inputs = [["Headline price", measure(deal.gpuHr, "$", "/GPU-hr")], ["Platform", deal.platform || "—"],
        ["GPU count", value(deal.gpuCount)], ["Utilization assumption", "Unavailable"]];
    }
    if (quality === "C") proof.note = "Stored model output. The published data does not include enough model inputs to reproduce this figure.";
    return proof;
  }

  window.dealResearchData = { sectors, normalize, safeUrl, snapshot, readPage, revisions, matching, comparison, evidence, excerpt, usable };
})();
