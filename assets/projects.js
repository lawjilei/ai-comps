(() => {
  const data = window.projectRecords;
  const svgNamespace = "http://www.w3.org/2000/svg";
  const icons = {
    shell: "M3 21h18M5 21V7l7-4 7 4v14M9 11h6m-6 4h6m-6 4h6",
    compute: "M6 6h12v12H6zM9 9h6v6H9zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3",
    power: "m13 2-8 12h6l-1 8 9-12h-6z",
    search: "M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
    arrow: "M4 12h15m-6-6 6 6-6 6",
    back: "M20 12H5m6 6-6-6 6-6",
    bookmark: "M6 5h12v16l-6-4-6 4z",
    share: "M9 7h11v14H9zM15 7V3H4v14h5",
    external: "M13 4h7v7m0-7-8 8m7 1v7H4V5h7",
    expand: "M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4",
    chevron: "m9 5 7 7-7 7",
    calendar: "M4 5h16v15H4zM4 10h16M8 3v4m8-4v4M8 14h3",
    lanes: "M3 5h18M3 12h18M3 19h18M6 4v2m8 5v2m-5 5v2",
    close: "m6 6 12 12M18 6 6 18",
    hide: "m7 6 6 6-6 6M17 5v14",
    compare: "M4 19h16M7 15V8m5 7V4m5 11v-5",
    chain: "m10 14 4-4m-6 6-2 2a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4 0m6-2 2-2a3 3 0 0 0-4-4l-4 4a3 3 0 0 0 0 4",
    collapse: "M4 8h4V4m8 0v4h4M8 20v-4H4m16 0h-4v4",
    down: "m5 7 7 7 7-7M5 19h14",
    up: "m5 17 7-7 7 7M5 5h14"
  };

  function node(tag, className = "", content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content != null) element.textContent = content;
    return element;
  }
  function icon(name) {
    const svg = document.createElementNS(svgNamespace, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svgNamespace, "path");
    path.setAttribute("d", icons[name]);
    svg.append(path);
    return svg;
  }
  function link(text, href, className, glyph) {
    const el = node("a", className, text);
    el.href = href;
    if (glyph) el.append(icon(glyph));
    return el;
  }
  function button(text, action, glyph) {
    const el = node("button", "project-button", text);
    el.type = "button";
    if (glyph) el.prepend(icon(glyph));
    el.addEventListener("click", action);
    return el;
  }
  function sourceLink(project, key, concise = false) {
    const [name, url] = project.sources[key];
    const el = link(concise ? "Source" : name, url, "project-source-link", "external");
    if (concise) {
      el.setAttribute("aria-label", name);
      el.title = name;
    }
    el.target = "_blank";
    el.rel = "noopener noreferrer";
    return el;
  }
  function trackChip(track) {
    const el = node("span", "project-track");
    el.dataset.track = track;
    el.append(icon(track), data.tracks[track]);
    return el;
  }
  const sectorGlyphs = { colo: "shell", neocloud: "compute", "btm-power": "power" };

  function compLink(project, item, sector, label = "") {
    const name = data.sectors[sector];
    const el = item
      ? link(label, data.compUrl(project.id, sector, item.deal), "project-comp-link")
      : node("span", "project-comp-link");
    el.dataset.sector = sector;
    el.prepend(icon(sectorGlyphs[sector]));
    el.title = item ? name + " · " + item.deal : "No linked " + name + " deal";
    if (!item) el.setAttribute("role", "img");
    el.setAttribute("aria-label", el.title);
    if (item) {
      el.dataset.compDeal = item.deal;
      el.dataset.compProject = project.id;
    }
    return el;
  }

  function openCompChooser(project, sector, matches) {
    const dialog = node("dialog", "research-dialog project-comp-chooser");
    dialog.setAttribute("aria-label", data.sectors[sector] + " links for " + project.name);
    const head = node("div", "research-dialog-header");
    const close = button("Close", () => dialog.close(), "close");
    head.append(node("h2", "", data.sectors[sector] + " · " + project.name), close);
    const list = node("div", "research-body project-comp-chooser-list");
    for (const item of matches) list.append(compLink(project, item, sector, item.deal));
    const all = link("View all linked deals", data.compUrl(project.id, sector), "project-inline-link", "arrow");
    all.dataset.sector = sector;
    all.dataset.compProject = project.id;
    list.append(all);
    dialog.append(head, list);
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.showModal();
  }

  function compShortcuts(project, iconOnly = false) {
    const rail = node("span", "project-comp-shortcuts" + (iconOnly ? " project-comp-icons" : ""));
    rail.setAttribute("role", "group");
    rail.setAttribute("aria-label", "Linked comps");
    for (const [sector, label] of Object.entries(data.sectors)) {
      const matches = project.links.filter(item => item.sector === sector);
      if (matches.length > 1) {
        const trigger = button(iconOnly ? "" : label, () => openCompChooser(project, sector, matches), sectorGlyphs[sector]);
        trigger.className = "project-comp-link";
        trigger.dataset.sector = sector;
        trigger.title = label + " · " + matches.length + " linked deals";
        trigger.setAttribute("aria-label", trigger.title);
        trigger.setAttribute("aria-haspopup", "dialog");
        rail.append(trigger);
      } else if (matches.length || iconOnly) {
        rail.append(compLink(project, matches[0], sector, iconOnly ? "" : label));
      }
    }
    return rail;
  }

  function statusChip(status) {
    const el = node("span", "project-status", data.statuses[status]);
    el.dataset.status = status;
    return el;
  }
  function sortedMilestones(project, phase) {
    return project.milestones.filter(item => !phase || item.phase === phase).sort((a, b) => a.date.localeCompare(b.date));
  }
  function operations(project, phase) {
    return project.operations.filter(item => !phase || item.phase === phase);
  }
  function projectRibbon(project) {
    const ribbon = node("div", "project-track-ribbon");
    for (const track of Object.keys(data.tracks)) {
      const covered = project.milestones.some(item => item.track === track) || project.roles.some(item => item.track === track);
      if (covered) ribbon.append(trackChip(track));
    }
    return ribbon;
  }
  function figureRow(label, value, basis, track, evidence) {
    const block = node("div", "project-figure");
    if (track) block.dataset.track = track;
    block.append(node("span", "project-figure-label", label), node("strong", "", value));
    if (basis) block.append(node("span", "project-figure-basis", basis));
    if (evidence) block.append(evidence);
    return block;
  }
  function eventDate(item) {
    const date = node("time", "", data.dateLabel(item));
    if (!item.when) date.dateTime = item.date;
    return date;
  }
  function section(title, description, className = "") {
    const block = node("section", "project-panel " + className);
    const intro = node("div", "project-panel-head");
    intro.append(node("h2", "", title));
    if (description) intro.append(node("p", "", description));
    block.append(intro);
    return block;
  }

  function operationMarkers(project, phase) {
    const list = node("ul", "project-operation-markers");
    for (const item of operations(project, phase)) {
      const entry = node("li");
      const event = project.milestones.find(milestone => milestone.id === item.milestone);
      entry.append(node("strong", "", item.label));
      if (event) {
        const marker = link(data.dateLabel(event), data.projectUrl(project.id, event.phase, event.id), "project-inline-link");
        marker.setAttribute("aria-label", event.title + ", " + data.dateLabel(event));
        entry.append(marker, statusChip(event.status));
      } else {
        entry.append(node("span", "project-operation-unknown", "Date undisclosed"));
      }
      if (item.note) entry.append(node("p", "", item.note));
      list.append(entry);
    }
    return list;
  }

  function schedule(projects, extra) {
    return window.projectSchedule.create(projects, {
      data, node, link, button, sourceLink, eventDate, statusChip, ...extra
    });
  }

  function renderTimeline(project, selectedPhase, electedEvent) {
    const timeline = section("Milestones", "Dates are shown at the precision reported by the source.", "project-timeline");
    const phases = node("nav", "project-phases");
    phases.setAttribute("aria-label", "Milestone phases");
    const phaseOptions = [{ id: "", label: "All phases" }, ...project.phases];
    for (const { id, label } of phaseOptions) {
      const entry = link(label, data.projectUrl(project.id, id), "project-phase-link");
      if (id === (selectedPhase?.id || "")) entry.setAttribute("aria-current", "page");
      phases.append(entry);
    }
    const events = node("ol", "project-events");
    for (const item of sortedMilestones(project, selectedPhase?.id)) {
      const event = node("li", "project-event");
      event.dataset.track = item.track;
      event.dataset.status = item.status;
      event.id = "event-" + item.id;
      event.tabIndex = -1;
      if (item === electedEvent) event.classList.add("project-event-active");
      const stamp = node("div", "project-event-date");
      stamp.append(eventDate(item));
      const entry = node("article", "project-event-entry");
      const meta = node("div", "project-event-meta");
      meta.append(trackChip(item.track), node("span", "project-event-phase", project.phases.find(phase => phase.id === item.phase).label),
        statusChip(item.status));
      const title = node("h3", "", item.title);
      entry.append(meta, title, node("p", "project-event-detail", item.detail));
      if (item.requires) {
        const required = project.milestones.find(candidate => candidate.id === item.requires);
        const dependencies = node("div", "project-event-dependency");
        dependencies.append(node("span", "", "Depends on"), link(required.title, data.projectUrl(project.id, required.phase, required.id), "project-inline-link", "arrow"));
        entry.append(dependencies);
      }
      const evidence = node("div", "project-event-source");
      evidence.append(sourceLink(project, item.source));
      const deal = project.links.find(linked => linked.deal === item.deal);
      if (deal) evidence.append(compLink(project, deal, deal.sector, "Open in " + data.sectors[deal.sector]));
      if (item.reported) evidence.append(node("span", "project-event-reported", "Disclosed " + data.dateLabel({ date: item.reported })));
      entry.append(evidence);
      event.append(stamp, entry);
      events.append(event);
    }
    timeline.append(phases, events);
    return timeline;
  }

  function renderRoles(project) {
    const panel = section("Who does what", "");
    panel.id = "profile-companies";
    const list = node("dl", "project-roles");
    for (const item of project.roles) {
      const row = node("div", "project-role");
      row.dataset.track = item.track;
      const role = node("dt", "", item.role);
      const value = node("dd");
      const marks = window.companyLogos?.create(item.name, "party");
      if (marks) value.append(marks);
      value.append(node("span", "project-company-name", item.name), sourceLink(project, item.source, true));
      row.append(role, value);
      list.append(row);
    }
    panel.append(list);
    return panel;
  }

  function renderDeals(project) {
    const panel = section("Linked deals", "Scope shows whether the evidence ties the deal to a phase or the campus.");
    const list = node("ul", "project-deals");
    for (const item of project.links) {
      const row = node("li", "project-deal");
      const title = compLink(project, item, item.sector, item.deal);
      title.classList.add("project-deal-link");
      const meta = node("div", "project-deal-meta");
      meta.append(node("span", "", data.sectors[item.sector]), node("span", "project-scope", item.scope + " link"));
      if (item.phase) meta.append(node("span", "", project.phases.find(phase => phase.id === item.phase).label));
      row.append(title, meta, node("p", "", item.note), sourceLink(project, item.source, true));
      list.append(row);
    }
    panel.append(list);
    return panel;
  }

  function nextGates(project, phase, asOf) {
    const panel = node("section", "project-readiness");
    panel.id = "profile-gates";
    const head = node("div", "project-readiness-head");
    head.append(node("h3", "", "Delivery gates"),
      node("span", "", "Evidence through " + data.dateLabel({ date: asOf })));
    panel.append(head);
    const milestones = sortedMilestones(project, phase);
    const outcomeIds = new Set(operations(project, phase).map(item => item.milestone));
    const targets = milestones.filter(item => item.status === "target" && !item.endDate);
    const actual = milestones.filter(item => outcomeIds.has(item.id) && ["achieved", "reported"].includes(item.status));
    const now = window.projectSchedule.timing({ date: new Date().toISOString().slice(0, 10) }).from;
    const group = item => {
      if (item.status !== "target") return 2;
      return elapsed(item) ? 0 : 1;
    };
    const elapsed = item => item.status === "target"
      && (window.projectSchedule.timing(item).kind !== "approximate" || /^By\b/.test(item.when || ""))
      && window.projectSchedule.timing(item).to < now;
    const order = (left, right) => group(left) - group(right) || left.date.localeCompare(right.date);
    const gates = [...targets, ...actual].sort(order).slice(0, 4);
    const cards = node("div", "project-gate-grid");
    for (const [index, item] of gates.entries()) {
      const card = node("article", "project-gate");
      card.dataset.state = elapsed(item) ? "unconfirmed" : item.status;
      const phaseName = project.phases.find(entry => entry.id === item.phase)?.label;
      const eyebrow = index === 0 && item.status === "target" ? "Next gate" : phaseName;
      card.append(node("span", "project-gate-kicker", eyebrow), eventDate(item));
      card.append(link(item.title, data.projectUrl(project.id, item.phase, item.id), "project-gate-link", "arrow"));
      const badge = statusChip(item.status);
      if (elapsed(item)) {
        badge.textContent = "Awaiting confirmation";
        badge.title = "The published target window elapsed. No dated completion for this gate is recorded.";
      }
      card.append(badge);
      if (item.owner) {
        const owner = node("p", "project-gate-owner", item.owner.estimated ? "Likely lead · " : "Lead · ");
        const marks = window.companyLogos?.create(item.owner.name);
        if (marks) owner.append(marks);
        owner.append(item.owner.name, sourceLink(project, item.owner.source, true));
        card.append(owner);
      }
      const prerequisite = item.requires && project.milestones.find(event => event.id === item.requires);
      if (prerequisite) {
        const depends = node("p", "project-gate-owner", "Depends on ");
        depends.append(link(prerequisite.title, data.projectUrl(project.id, prerequisite.phase, prerequisite.id), "project-inline-link"));
        card.append(depends);
      }
      if (item.blocker) {
        const blocker = node("p", "project-gate-blocker", item.blocker.note);
        blocker.append(sourceLink(project, item.blocker.source, true));
        card.append(blocker);
      }
      const evidence = sourceLink(project, item.source);
      evidence.textContent = item.status === "target" ? "Target source" : "Milestone source";
      evidence.title = project.sources[item.source][0];
      card.append(evidence);
      cards.append(card);
    }
    if (!gates.length) {
      const outstanding = (project.permits || []).filter(item => (!phase || !item.phase || item.phase === phase)
        && ["pending", "conditional", "appealed"].includes(item.status));
      for (const permit of outstanding.slice(0, 3)) {
        const card = node("article", "project-gate");
        card.dataset.state = "unconfirmed";
        card.append(node("span", "project-gate-kicker", data.approvalStatuses[permit.status]),
          node("strong", "", permit.name), node("p", "project-gate-owner", permit.authority),
          sourceLink(project, permit.source, true));
        cards.append(card);
      }
    }
    if (!cards.childElementCount) cards.append(node("p", "project-gate-empty", "No dated delivery gate is recorded."));
    panel.append(cards);
    return panel;
  }

  const capacityStages = {
    contracted: "Contracted IT MW",
    utility: "Utility / gross MW",
    energized: "Energized MW",
    live: "Live IT MW"
  };

  function capacityByPhase(project, phase) {
    const panel = node("section", "project-phase-capacity");
    panel.id = "profile-capacity";
    panel.append(node("h3", "", "Capacity by phase"));
    const scoped = (project.capacityStages || []).filter(item => !phase || item.phase === phase);
    if (!scoped.length) {
      panel.append(node("p", "project-gate-empty", "No comparable phase-level MW figures are recorded for this view. See the published figures above."));
      return panel;
    }
    panel.append(node("p", "project-capacity-note", "Each column has its own measurement basis. A dash indicates no comparable disclosed figure."));
    const wrap = node("div", "project-capacity-scroll");
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", "Capacity by phase");
    const table = node("table", "project-capacity-table");
    const head = table.createTHead().insertRow();
    for (const label of ["Phase", ...Object.values(capacityStages)]) {
      const cell = node("th", "", label);
      cell.scope = "col";
      head.append(cell);
    }
    const body = table.createTBody();
    for (const item of project.phases.filter(item => !phase || item.id === phase)) {
      const row = body.insertRow();
      const title = node("th", "", item.label);
      title.scope = "row";
      row.append(title);
      for (const stage of Object.keys(capacityStages)) {
        const cell = row.insertCell();
        cell.dataset.stage = stage;
        const dataPoint = scoped.find(point => point.phase === item.id && point.stage === stage);
        if (dataPoint) {
          cell.append(node("strong", "", (dataPoint.qualifier ? dataPoint.qualifier + " " : dataPoint.estimated ? "≈" : "") + dataPoint.mw.toLocaleString("en-US")),
            node("small", "", dataPoint.basis), sourceLink(project, dataPoint.source, true));
        } else {
          cell.append(node("span", "project-capacity-unknown", "—"));
        }
      }
    }
    wrap.append(table);
    panel.append(wrap);
    return panel;
  }

  function render(project, { asOf, phaseId, eventId, onFollow }) {
    const selected = project.milestones.find(item => item.id === eventId);
    const phase = project.phases.find(item => item.id === (selected?.phase || phaseId));
    const summary = node("section", "profile-intro");
    summary.id = "profile-overview";
    const summaryText = node("div", "profile-summary-text");
    summaryText.append(node("p", "project-kicker", project.location), node("p", "project-lead", project.summary), projectRibbon(project));
    if (project.links.length) summaryText.append(compShortcuts(project));
    const actions = node("div", "project-actions");
    const feedback = node("span", "project-feedback");
    feedback.setAttribute("role", "status");
    const follow = button("", () => {
      const saved = data.toggleFollow(project);
      syncFollow();
      feedback.textContent = saved ? (data.follows(project.id) ? "Following in the Changes inbox." : "Project removed from your follows.")
        : "This browser couldn’t save your follow.";
      if (saved) onFollow();
    }, "bookmark");
    const followLabel = node("span");
    follow.append(followLabel);
    function syncFollow() {
      const pressed = data.follows(project.id);
      followLabel.textContent = pressed ? "Following" : "Follow project";
      follow.setAttribute("aria-pressed", String(pressed));
      follow.setAttribute("aria-label", pressed ? "Unfollow project" : "Follow project");
    }
    syncFollow();
    const share = button("Copy link", async () => {
      const url = data.projectUrl(project.id, phase?.id, selected?.id);
      try {
        await navigator.clipboard.writeText(url);
        feedback.textContent = "Project link copied.";
      } catch {
        const field = node("input", "project-share-link");
        field.value = url;
        field.readOnly = true;
        field.setAttribute("aria-label", "Project link");
        summaryText.querySelector(".project-share-link")?.remove();
        summaryText.append(field);
        field.select();
      }
    }, "share");
    actions.append(follow, share, feedback);
    summaryText.append(actions);
    summary.append(summaryText);

    const latest = sortedMilestones(project, phase?.id).filter(item => item.status !== "target").at(-1);
    const watch = data.target(project, phase?.id);
    const callout = watch || latest;
    if (callout) {
      const focus = node("div", "project-summary");
      focus.dataset.track = callout.track;
      const date = node("div", "project-summary-date");
      date.append(eventDate(callout), statusChip(callout.status));
      focus.append(node("p", "project-kicker", watch ? "Delivery to watch" : "Latest recorded event"), date,
        link(callout.title, data.projectUrl(project.id, callout.phase, callout.id), "project-summary-link", "arrow"));
      summary.append(focus);
    }
    const figures = node("div", "project-figures");
    figures.setAttribute("aria-label", "Capacity and commitments");
    for (const item of project.metrics) {
      const figure = figureRow(item.label, item.value, item.basis, item.track, sourceLink(project, item.source, true));
      const related = project.links.filter(deal => deal.source === item.source && sectorGlyphs[deal.sector] === item.track);
      if (related.length === 1) {
        const deal = related[0];
        figure.append(compLink(project, deal, deal.sector, data.sectors[deal.sector]));
      }
      figures.append(figure);
    }

    const schedulePanel = node("section", "project-record-schedule");
    schedulePanel.id = "profile-schedule";
    schedulePanel.append(node("h3", "", "Delivery schedule"),
      schedule([project], { single: true, asOf, phase: phase?.id, state: { expanded: new Set([project.id]) } }));

    const workspace = node("div", "project-workspace");
    const side = node("aside", "project-side");
    side.setAttribute("aria-label", "Project evidence");
    const path = section("Path to operations", "Facility delivery and compute service may have separate dates.", "project-path");
    const markerList = operationMarkers(project, phase?.id);
    if (markerList.children.length) path.append(markerList);
    else path.append(node("p", "project-operation-unknown", "No operating milestone recorded for this phase."));
    side.append(path, renderRoles(project));
    const campus = window.campusEvidence.render(project, phase?.id);
    if (campus) {
      const evidence = section("Site intelligence", "", "project-campus-evidence");
      evidence.id = "site-intelligence";
      evidence.append(campus);
      side.append(evidence);
    }
    if (project.links.length) side.append(renderDeals(project));
    const timeline = renderTimeline(project, phase, selected);
    timeline.id = "profile-milestones";
    workspace.append(timeline, side);

    const gates = nextGates(project, phase?.id, asOf);
    const capacity = capacityByPhase(project, phase?.id);
    const shortcuts = node("nav", "profile-shortcuts");
    shortcuts.setAttribute("aria-label", "Project inspector sections");
    for (const [title, id] of [["Overview", summary.id], ["Gates", gates.id], ["Schedule", schedulePanel.id], ["Capacity", capacity.id], ["Milestones", timeline.id],
      ["Companies", "profile-companies"], ["Site intel", "site-intelligence"]]) {
      if (id === "site-intelligence" && !campus) continue;
      shortcuts.append(button(title, () => document.getElementById(id)?.scrollIntoView({ block: "start" })));
    }
    const fragment = document.createDocumentFragment();
    fragment.append(shortcuts, gates, summary, figures, capacity, schedulePanel, workspace);
    return fragment;
  }

  window.projectProfile = { node, icon, button, link, sourceLink, eventDate, statusChip, schedule, render, compShortcuts };
})();
