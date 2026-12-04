(() => {
  const { node, button, eventDate } = window.projectProfile;
  const data = window.projectRecords;
  const schedule = window.projectSchedule;
  const stages = {
    live: "Service / turnover recorded",
    build: "Build activity recorded",
    approvals: "Power / approval evidence",
    plans: "Announced or planned"
  };
  const stateCodes = {
    Texas: "TX", Louisiana: "LA", "North Carolina": "NC", "West Virginia": "WV", "New Mexico": "NM",
    Tennessee: "TN", Mississippi: "MS", "North Dakota": "ND", Indiana: "IN", Michigan: "MI",
    Wisconsin: "WI", Pennsylvania: "PA", Ohio: "OH"
  };
  const stageColors = Object.fromEntries(Object.keys(stages).map((value, index) => [value, "var(--project-series-" + (index + 1) + ")"]));
  const capacityLabels = {
    it: {
      "Design capacity": "Design",
      "Initial lease": "Contracted",
      "Anchor lease": "Contracted",
      "CoreWeave commitment": "Contracted",
      "Total contracted": "Contracted"
    },
    power: {
      "Phase 2 power basis": "Utility, Phase 2",
      "Utility capacity": "Utility",
      "Initial generator order": "Equipment ordered",
      "Fuel cells": "Generation target",
      "Campus power plan": "Power plan",
      "ABI-1 design": "Generation design",
      "Initial substation": "Substation",
      "Additional generation proposed": "Proposed generation",
      "Generation design": "Generation design"
    }
  };
  const utilityLabels = {
    "Campus interconnection": "Contracted utility",
    "Electric service": "Contracted utility",
    "Firm PJM power delivery plan": "Grid delivery target",
    "McCloud bridge generation": "Proposed bridge generation",
    "Proposed natural gas generation": "Proposed generation"
  };
  const yearFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  const formatMW = mw => yearFormat.format(mw) + " MW";
  const quarter = value => value.slice(0, 4) + "-Q" + Math.ceil(Number(value.slice(5, 7)) / 3);
  const quarterLabel = value => value.slice(5) + " " + value.slice(0, 4);

  function capacity(project, track) {
    const labels = capacityLabels[track];
    if (project.id === "beacon-point" && track === "it") {
      const leases = project.metrics.filter(item => ["Phase 1 lease", "Phase 2 lease"].includes(item.label));
      if (leases.length === 2 && leases.every(item => /^\d+ MW$/.test(item.value))) {
        return { mw: leases.reduce((sum, item) => sum + Number.parseInt(item.value, 10), 0),
          basis: "Contracted across two phases", sources: leases.map(item => item.source), prefix: "", suffix: "" };
      }
    }
    const utility = track === "power" && project.utilities?.find(item => item.value && Object.hasOwn(utilityLabels, item.name));
    const value = utility || project.metrics.find(item => Object.hasOwn(labels, item.label));
    if (!value) return null;
    const matched = /^(?:(Up to |~))?([\d,.]+)(?: × ([\d,.]+))?(\+)? (GW|MW)$/.exec(value.value);
    if (!matched) return null;
    const [, prefix, raw, factor, suffix, units] = matched;
    const mw = Number(raw.replaceAll(",", "")) * Number((factor || "1").replaceAll(",", "")) * (units === "GW" ? 1000 : 1);
    return { mw, basis: utility ? utilityLabels[utility.name] : labels[value.label], sources: [value.source], prefix: prefix?.trim() || "", suffix: suffix || "" };
  }

  function capacityText(value) {
    if (!value) return "—";
    return [value.prefix === "~" ? "~" : value.prefix && value.prefix + " ", formatMW(value.mw).replace(" MW", value.suffix + " MW")].filter(Boolean).join("");
  }

  function buildFacts(project, asOf) {
    const listed = project.milestones.filter(item => item.status !== "target" && (item.reported || item.date) <= asOf)
      .sort((a,b) => a.date.localeCompare(b.date));
    const validDone = listed.filter(item => ["achieved", "reported"].includes(item.status));
    const live = validDone.some(item => item.workstream === "operations");
    const build = validDone.some(item => ["civil","shell","mep","commissioning","it","energization"].includes(item.workstream));
    const approvals = (project.permits || []).filter(item => ["pending", "conditional", "appealed"].includes(item.status));
    const states = project.location.split(" / ").map(location => location.split(", ").at(-1)).filter(state => Object.hasOwn(stateCodes, state));
    const stage = live ? "live" : build ? "build" : approvals.length || listed.some(item => ["power", "permits"].includes(item.workstream)) ? "approvals" : "plans";
    const tracks = Object.keys(data.tracks).filter(track => project.milestones.some(item => item.track === track) || project.roles.some(item => item.track === track));
    const lead = tracks.toSorted((a,b) => project.milestones.filter(item=>item.track===b).length - project.milestones.filter(item=>item.track===a).length)[0];
    const cutoff = schedule.timing({ date: asOf }).from;
    const targets = project.milestones.filter(item => item.status === "target").map(item => ({ ...item, position: schedule.timing(item) }))
      .sort((a,b)=>a.position.from-b.position.from);
    const future = targets.find(item => !item.endDate && item.position.to >= cutoff);
    const party = labels => project.roles.find(item => labels.test(item.role))?.name || "";
    return {
      project, first: listed[0], latest: listed.at(-1), stage, states, tracks, lead, approvals, future,
      watch: data.target(project) || targets[0],
      it: capacity(project, "it"), power: capacity(project, "power"),
      developer: party(/developer|development partner|campus partner|campus owner|colocation provider|campus.*operator/i),
      tenant: party(/tenant|customer/i),
      provider: party(/(?:electric utility|utility$|utility partner|power infrastructure|generation developer|transmission partner|fuel-cell supplier)/i)
        || project.utilities?.find(item => item.party && !/IT load|IT capacity|handover|campus development/i.test(item.name))?.party || "",
      evidence: (project.permits?.length || 0) + (project.utilities?.length || 0) + (project.water?.length || 0) + (+!!project.siting)
    };
  }

  function empty() {
    return node("p", "portfolio-chart-empty", "No matching records for this chart.");
  }

  function legend(entries) {
    const key = node("div", "portfolio-chart-key");
    for (const [name, color] of entries) {
      const item = node("span", "", name);
      item.style.setProperty("--series", color);
      key.append(item);
    }
    return key;
  }

  function activity(items, models, filter) {
    const keys = models.flatMap(fact => fact.first ? [quarter(fact.first.date)] : []).sort();
    if (!keys.length) return empty();
    const quarterIndex = key => Number(key.slice(0,4)) * 4 + Number(key.at(-1)) - 1;
    const start = quarterIndex(keys[0]);
    const end = quarterIndex(keys.at(-1));
    const quarters = Array.from({length: end - start + 1}, (_, index) => {
      const position = start + index;
      return Math.floor(position / 4) + "-Q" + (position % 4 + 1);
    });
    const groups = quarters.map(key => ({
      key, records: items.filter(fact => fact.first && quarter(fact.first.date) === key)
    }));
    if (!groups.some(({ records }) => records.length)) return empty();
    const step = Math.max(1, Math.ceil(Math.max(...groups.map(({ records }) => records.length)) / 4));
    const scale = step * 4;
    const frame = node("div", "portfolio-activity");
    const ticks = node("div", "portfolio-axis-ticks");
    for (let i = scale; i >= 0; i -= step) ticks.append(node("span", "", i));
    const entries = node("div", "portfolio-bars");
    entries.style.setProperty("--bars", groups.length);
    for (const { key, records } of groups) {
      const group = node("div", "portfolio-activity-group");
      const bar = button("", () => filter("year", key));
      bar.className = "portfolio-activity-bar";
      bar.setAttribute("aria-label", quarterLabel(key) + " · " + records.length + " campuses. Filter to quarter.");
      bar.disabled = !records.length;
      bar.style.setProperty("--bar-size", 100 * records.length / scale + "%");
      const total = node("span", "portfolio-activity-total", records.length || "");
      for (const [stage, color] of Object.entries(stageColors)) {
        const size = records.filter(record => record.stage === stage).length;
        if (!size) continue;
        const segment = node("span", "portfolio-segment");
        segment.style.setProperty("--series", color);
        segment.style.flexGrow = size;
        segment.title = stages[stage] + " · " + size;
        bar.append(segment);
      }
      bar.append(total);
      const [year, q] = key.split("-");
      const stamp = node("span", "portfolio-quarter", q);
      stamp.append(node("small", "", "’" + year.slice(2)));
      group.append(bar, stamp);
      entries.append(group);
    }
    frame.append(ticks, entries, legend(Object.entries(stages).map(([key, value]) => [value, stageColors[key]])));
    return frame;
  }

  function horizontal(items, { max, emptyText, unit, quantity, label, color, note, action }) {
    if (!items.length) return node("p","portfolio-chart-empty", emptyText || "No matching records for this chart.");
    const chart = node("div", "portfolio-horizontal");
    const grid = node("div", "portfolio-scale");
    for (let i = 0; i <= 4; i++) grid.append(node("span", "", yearFormat.format(i * max / 4) + (i === 4 && unit ? " " + unit : "")));
    chart.append(grid);
    for (const item of items) {
      const row = button("", event => action(item, event));
      row.className = "portfolio-horizontal-row chart-action";
      if (item.project) row.dataset.projectSelect = item.project.id;
      const name = node("span","portfolio-hlabel", label(item));
      name.title = label(item);
      const track = node("span","portfolio-htrack");
      const value = quantity(item);
      const bar = node("span","portfolio-hbar");
      bar.style.setProperty("--size", Math.min(100, value / max * 100) + "%");
      bar.style.setProperty("--series", color(item));
      track.append(bar);
      const text = node("span","portfolio-hvalue", yearFormat.format(value));
      const basis = note?.(item);
      if (basis) text.append(node("small","",basis));
      row.append(name, track, text);
      row.title = label(item) + " · " + yearFormat.format(value) + (unit ? " " + unit : "") + (basis ? " · " + basis : "");
      chart.append(row);
    }
    return chart;
  }

  function capacityChart(items, mode, tint, open) {
    const ranked = items.filter(item=>item[mode]).sort((a,b)=>b[mode].mw-a[mode].mw);
    const capMax = Math.max(100, Math.ceil((ranked[0]?.[mode].mw || 0) / 200) * 200);
    const chart = horizontal(ranked, {
      max: capMax, unit: "MW", label: item=>item.project.name, quantity: item=>item[mode].mw,
      color: item=>tint(item).color, note: item=>[item[mode].prefix || (item[mode].suffix && "At least"), item[mode].basis].filter(Boolean).join(" · "),
      action: (item, event)=>open(item.project.id, event.currentTarget),
      emptyText: "No comparable " + (mode==="it" ? "IT load" : "power") + " figures for these projects."
    });
    return chart;
  }

  function breakdown(items, mode, filter, stateColors) {
    const groups = mode === "stage" ? Object.entries(stages).map(([key, label]) => ({
      key, label, amount: items.filter(item=>item.stage===key).length, color:stageColors[key]
    })) : Object.keys(stateCodes).map(key=>({
      key, label:key, amount:items.filter(item=>item.states.includes(key)).length, color:stateColors.get(key)
    })).filter(item=>item.amount).sort((a,b)=>b.amount-a.amount || a.label.localeCompare(b.label));
    const active = groups.filter(item=>item.amount);
    const max = Math.max(4, Math.ceil(Math.max(0,...active.map(item=>item.amount)) / 4)*4);
    return horizontal(active, { max, label:item=>item.label, quantity:item=>item.amount, color:item=>item.color,
      action:item=>filter(mode,item.key) });
  }

  function delivery(items, tint, open) {
    const upcoming = items.filter(item=>item.future).sort((a,b)=>a.future.position.from - b.future.position.from);
    if (!upcoming.length) return node("p", "portfolio-chart-empty", "No published future targets for the current selection.");
    const list = node("div", "portfolio-deliveries");
    for (const item of upcoming) {
      const event = item.future;
      const row=button("", click=>open(item.project.id, click.currentTarget, { eventId: event.id, targetSection: "profile-schedule" }));
      row.className="portfolio-delivery-row chart-action";
      row.dataset.projectSelect=item.project.id;
      const stamp=eventDate(event);
      stamp.style.setProperty("--series",tint(item).color);
      const info=node("span","portfolio-delivery-info",item.project.name);
      info.append(node("small","",event.title));
      row.append(stamp,info);
      row.title = item.project.name + " · " + event.title;
      list.append(row);
    }
    return list;
  }

  window.projectPortfolio = { buildFacts, stateCodes, stages, stageColors, capacityText, quarter, quarterLabel, activity, capacityChart, breakdown, delivery };
})();
