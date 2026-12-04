(() => {
  const groups = [
    ["originate", "Origination", [
      ["site", "Site & land control"],
      ["power", "Power & interconnection"],
      ["permits", "Entitlements & permits"],
      ["commercial", "Leases & customers"]
    ]],
    ["prepare", "Design & procurement", [
      ["design", "Design & financing"],
      ["procurement", "Long-lead equipment"]
    ]],
    ["build", "Construction", [
      ["civil", "Civil & sitework"],
      ["shell", "Shell & core"],
      ["mep", "MEP fit-out"]
    ]],
    ["deliver", "Turnover & operation", [
      ["commissioning", "Commissioning L1–L5"],
      ["energization", "Energization"],
      ["it", "IT installation"],
      ["operations", "Live operations"]
    ]]
  ];
  const workstreams = Object.fromEntries(groups.flatMap(([, , rows]) => rows));
  const monthNames = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("en", {
    month: "short", timeZone: "UTC"
  }).format(Date.UTC(2026, i, 1)));
  const dateFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });
  const guide = "https://gr1d.us/insights/how-a-data-center-is-built";

  const monthOf = value => {
    const [year, month] = value.split("-").map(Number);
    return year * 12 + month - 1;
  };
  const monthDate = month => new Date(Date.UTC(Math.floor(month / 12), month % 12, 1));
  const monthLabel = month => dateFormat.format(monthDate(month));

  function coordinate(value, end = false) {
    const month = monthOf(value);
    const day = Number(value.slice(8));
    const days = new Date(Date.UTC(Math.floor(month / 12), month % 12 + 1, 0)).getUTCDate();
    return month + (day - 1 + (end ? 1 : 0.5)) / days;
  }

  function timing(event) {
    if (event.endDate) return { from: coordinate(event.date), to: coordinate(event.endDate, true), kind: "span" };
    const when = event.when || "";
    const quarter = /^Q([1-4]) (\d{4})$/.exec(when);
    const half = /^H([12]) (\d{4})$/.exec(when);
    const years = /^(\d{4})[–-](\d{2}|\d{4})$/.exec(when);
    const interval = /^([A-Z][a-z]{2}) (\d{4})\s*[–-]\s*([A-Z][a-z]{2}) (\d{4})$/.exec(when);
    const period = (from, to) => ({ from, to, kind: "window" });
    if (quarter) {
      const start = Number(quarter[2]) * 12 + (Number(quarter[1]) - 1) * 3;
      return period(start, start + 3);
    }
    if (half) {
      const start = Number(half[2]) * 12 + (Number(half[1]) - 1) * 6;
      return period(start, start + 6);
    }
    if (years) {
      const start = Number(years[1]);
      const end = Number(years[2]) + (years[2].length === 2 ? Math.floor(start / 100) * 100 : 0);
      return period(start * 12, (end + 1) * 12);
    }
    if (/^\d{4}$/.test(when)) return period(Number(when) * 12, (Number(when) + 1) * 12);
    if (interval) {
      const first = monthNames.indexOf(interval[1]), last = monthNames.indexOf(interval[3]);
      if (first >= 0 && last >= 0) return period(Number(interval[2]) * 12 + first, Number(interval[4]) * 12 + last + 1);
    }
    const month = monthOf(event.date);
    if (/^[A-Z][a-z]{2} \d{4}$/.test(when)) return period(month, month + 1);
    const point = when && !/^By\b/.test(when) ? month + 0.5 : coordinate(event.date);
    return { from: point, to: point, kind: when ? "approximate" : "point" };
  }

  function entries(project, coverage, phase) {
    const all = [...project.milestones];
    const { approvalStatuses } = window.projectRecords;
    for (const [i, permit] of (project.permits || []).entries()) {
      const track = permit.track || "shell";
      const duplicate = (date, when) => all.some(item => item.source === permit.source
        && (item.date === date || (when && item.when === when))
        && (!permit.phase || permit.phase === item.phase));
      if (permit.date && !duplicate(permit.date, permit.when)) {
        all.push({ id: "permit-record-" + i, permit: true, track, workstream: "permits",
          phase: permit.phase, date: permit.date, when: permit.when, source: permit.source,
          status: permit.status === "approved" ? "achieved" : "reported", label: approvalStatuses[permit.status],
          title: permit.name, detail: [permit.authority, permit.docket, permit.note].filter(Boolean).join(" · ") });
      }
      if (permit.next && !duplicate(permit.next.date, permit.next.when)) {
        all.push({ id: "permit-next-" + i, permit: true, track, workstream: "permits",
          phase: permit.phase, date: permit.next.date, when: permit.next.when, source: permit.source,
          status: "target", title: permit.next.what + " · " + permit.name,
          detail: [permit.authority, permit.docket, permit.note].filter(Boolean).join(" · ") });
      }
    }
    return all.filter(item => (!coverage || item.track === coverage) && (!phase || !item.phase || item.phase === phase))
      .flatMap(item => [
        { ...item, ...timing(item) },
        ...(item.scheduleHistory || []).map((prior, index) => ({
          id: item.id + "-previous-" + index, title: item.title, chartLabel: "Prior · " + (item.chartLabel || item.title),
          phase: item.phase, track: item.track, workstream: item.workstream, status: "target",
          date: prior.date, when: prior.when, source: prior.source, detail: prior.note,
          previous: true, currentId: item.id, label: "Previous guidance", ...timing(prior)
        }))
      ]).sort((a, b) => a.from - b.from || a.to - b.to);
  }

  function create(projects, options) {
    const { data, node, link, button, sourceLink, eventDate, statusChip, coverage, phase, asOf, state } = options;
    const records = projects.map(project => ({ project, events: entries(project, coverage, phase) }));
    const tracked = records.flatMap(record => record.events);
    if (!tracked.length) return node("p", "project-empty", "No dated evidence for this selection.");

    const min = Math.floor(Math.min(...tracked.map(item => item.from))) - 1;
    const max = Math.ceil(Math.max(...tracked.map(item => item.to))) + 3;
    const months = Math.max(max - min, 12);
    const sheet = node("div", "schedule-sheet");
    sheet.style.setProperty("--months", months);
    sheet.style.setProperty("--year-offset", (12 - min % 12) % 12);
    const root = node("section", "schedule");
    root.setAttribute("aria-label", "Monthly project schedule");
    const detail = projects.length === 1 && !!options.single;
    const selected = new Set(records.filter(({ project }) => state.expanded.has(project.id)).map(({ project }) => project.id));
    if (!selected.size && (!state.initialized || state.expanded.size)) selected.add(records[0].project.id);
    if (!state.initialized) state.expanded.add(records[0].project.id);
    state.initialized = true;

    const viewport = node("div", "schedule-viewport");
    viewport.tabIndex = 0;
    viewport.setAttribute("aria-label", "Scrollable monthly Gantt chart");
    viewport.setAttribute("role", "region");
    const baseline = monthOf(asOf);
    const calendar = node("div", "schedule-calendar");
    const staticHead = node("div", "schedule-calendar-label");
    staticHead.append(node("span", "", detail ? "Project schedule" : "Campus / workstream"));
    staticHead.append(node("small", "", "Monthly · UTC"));
    const dates = node("div", "schedule-dates");
    dates.setAttribute("aria-hidden", "true");
    const years = node("div", "schedule-years");
    const ticks = node("div", "schedule-months");
    for (let i = 0; i < months; i++) {
      const month = min + i;
      if (!i || month % 12 === 0) {
        const year = node("span");
        year.append(node("b", "", Math.floor(month / 12)));
        year.style.gridColumn = "span " + Math.min(12 - month % 12, months - i);
        years.append(year);
      }
      const tick = node("span", "", monthNames[month % 12]);
      if (month % 3 === 0) tick.dataset.quarter = "";
      if (month === baseline) tick.dataset.baseline = "";
      ticks.append(tick);
    }
    dates.append(years, ticks);
    calendar.append(staticHead, dates);
    sheet.append(calendar);
    viewport.append(sheet);

    const tools = node("div", "schedule-toolbar");
    const travel = node("div", "schedule-travel");
    const start = node("select", "project-coverage schedule-jump");
    start.setAttribute("aria-label", "Jump to month");
    for (let i = 0; i < months; i++) start.add(new Option(monthLabel(min + i), min + i));
    const scrollAmount = () => Math.max(monthWidth() * 2, Math.floor((viewport.clientWidth - fixedWidth()) / monthWidth() - 1) * monthWidth());
    const previous = button("", () => viewport.scrollBy({ left: -scrollAmount(), behavior: smooth() }), "back");
    const next = button("", () => viewport.scrollBy({ left: scrollAmount(), behavior: smooth() }), "arrow");
    previous.setAttribute("aria-label", "Earlier months");
    next.setAttribute("aria-label", "Later months");
    previous.title = "Earlier months";
    next.title = "Later months";
    const baselineButton = button("As of", () => jump(baseline), "calendar");
    baselineButton.title = "Jump to the evidence cutoff month";
    baselineButton.disabled = baseline < min || baseline >= min + months;
    travel.append(previous, start, next, baselineButton);
    start.addEventListener("change", () => jump(Number(start.value)));

    const optionsBar = node("div", "schedule-options");
    const allPhases = button("All phases", () => {
      state.allPhases = !state.allPhases;
      syncPhaseButton();
      paintProjects();
    }, "lanes");
    const syncPhaseButton = () => allPhases.setAttribute("aria-pressed", String(!!state.allPhases));
    const range = button("Expand months", () => {
      const month = firstMonth();
      state.zoom = !state.zoom;
      syncZoom();
      paintProjects();
      jump(month, "instant");
    }, "expand");
    function syncZoom() {
      root.dataset.zoom = state.zoom ? "expanded" : "normal";
      range.setAttribute("aria-pressed", String(!!state.zoom));
      range.lastChild.textContent = state.zoom ? "Compact months" : "Expand months";
    }
    syncZoom();
    syncPhaseButton();
    optionsBar.append(allPhases, range);
    const legend = node("div", "schedule-legend");
    for (const [kind, label] of [["point", "Milestone"], ["span", "Dated work"], ["window", "Target or date window"]]) {
      const key = node("span", "schedule-key", label);
      key.dataset.kind = kind;
      legend.append(key);
    }
    if (tracked.some(item => item.previous)) {
      const prior = node("span", "schedule-key", "Prior guidance");
      prior.dataset.kind = "previous";
      legend.append(prior);
    }
    const navLabel = node("span", "schedule-visible-months");
    const method = link("GR1D phase guide", guide, "project-source-link", "external");
    method.target = "_blank";
    method.rel = "noopener noreferrer";
    tools.append(travel, optionsBar);

    const inspector = node("dialog", "schedule-inspector");
    inspector.setAttribute("aria-label", "Milestone evidence");
    inspector.addEventListener("click", event => { if (event.target === inspector) inspector.close(); });
    function inspect(project, item) {
      const heading = node("div", "schedule-inspector-top");
      const close = button("", () => inspector.close(), "close");
      close.setAttribute("aria-label", "Close milestone evidence");
      heading.append(node("p", "project-kicker", project.name + " / " + workstreams[item.workstream]), close);
      const facts = node("div", "schedule-inspector-facts");
      const status = statusChip(item.status);
      if (item.label) status.textContent = item.label;
      facts.append(eventDate(item), status);
      const title = node("h3", "", item.title);
      const kind = item.kind === "window" ? "Reported date window"
        : item.kind === "approximate" ? "Approximate timing"
          : item.kind === "span" ? "Published start and finish" : "";
      const items = [heading, title, facts];
      if (kind) items.push(node("p", "schedule-inspector-kind", kind));
      if (item.phase) items.push(node("p", "schedule-inspector-phase", project.phases.find(p => p.id === item.phase).label));
      if (item.detail) items.push(node("p", "schedule-inspector-detail", item.detail));
      if (item.requires) {
        const required = project.milestones.find(candidate => candidate.id === item.requires);
        const dependency = node("p", "schedule-inspector-dependency", "Depends on ");
        dependency.append(link(required.title, data.projectUrl(project.id, required.phase, required.id), "project-inline-link", "arrow"));
        items.push(dependency);
      }
      const evidence = node("div", "schedule-inspector-source");
      evidence.append(sourceLink(project, item.source));
      if (item.reported || item.revisedOn) {
        evidence.append(node("small", "", "Disclosed " + data.dateLabel({ date: item.reported || item.revisedOn })));
      }
      if (item.previous) {
        const current = project.milestones.find(event => event.id === item.currentId);
        evidence.append(sourceLink(project, current.source));
      } else {
        for (const prior of item.scheduleHistory || []) {
          const previousSource = sourceLink(project, prior.source);
          previousSource.textContent = "Prior guidance · " + data.dateLabel(prior);
          evidence.append(previousSource);
        }
      }
      const recordLink = item.permit ? data.projectUrl(project.id, item.phase) : data.projectUrl(project.id, item.phase, item.currentId || item.id);
      if (item.permit) {
        const url = new URL(recordLink);
        url.searchParams.set("section", "site-intelligence");
        evidence.append(link("Project permit record", url.href, "project-inline-link", "arrow"));
      } else {
        evidence.append(link("Open milestone record", recordLink, "project-inline-link", "arrow"));
      }
      items.push(evidence);
      const card = node("div", "schedule-inspector-card");
      card.append(...items);
      inspector.replaceChildren(card);
      inspector.showModal();
      close.focus();
    }

    function smooth() {
      return matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    }
    function monthWidth() {
      return (dates.getBoundingClientRect().width / months) || (state.zoom ? 116 : 72);
    }
    function fixedWidth() {
      return staticHead.getBoundingClientRect().width;
    }
    function firstMonth() {
      return min + Math.floor(Math.round(viewport.scrollLeft / monthWidth() * 100) / 100);
    }
    function syncScroll() {
      const first = firstMonth();
      const visible = Math.min(min + months - 1, min + Math.floor((viewport.scrollLeft + viewport.clientWidth - fixedWidth() - 1) / monthWidth()));
      start.value = String(first);
      navLabel.textContent = monthLabel(first) + " – " + monthLabel(Math.max(first, visible));
      previous.disabled = viewport.scrollLeft < 1;
      next.disabled = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;
    }
    function jump(month, behavior = smooth()) {
      viewport.scrollTo({ left: Math.max(0, (month - min) * monthWidth()), behavior });
      syncScroll();
    }

    function campusDetails(project) {
      const aside = node("div", "schedule-campus-info");
      const fieldList = node("dl", "schedule-field-list");
      for (const role of project.roles) {
        const row = node("div", "schedule-field");
        const value = node("dd");
        value.append(node("span", "", role.name), sourceLink(project, role.source, true));
        row.append(node("dt", "", role.role), value);
        fieldList.append(row);
      }
      aside.append(node("p", "schedule-mobile-location", project.location), fieldList);
      const approvals = node("div", "schedule-approvals");
      approvals.append(node("strong", "", "Permitting"));
      const recorded = (project.permits || []).filter(item => !phase || item.phase === phase || !item.phase);
      const permitMilestones = project.milestones.filter(item => item.workstream === "permits" && (!phase || item.phase === phase));
      const permitRow = (label, text, source) => {
        const row = node("div", "schedule-permit");
        row.append(node("small", "", label), node("span", "", text), sourceLink(project, source, true));
        approvals.append(row);
      };
      for (const permit of recorded) permitRow(data.approvalStatuses[permit.status], permit.name, permit.source);
      if (!recorded.length) {
        for (const item of permitMilestones) permitRow(data.statuses[item.status], item.title, item.source);
      }
      if (!recorded.length && !permitMilestones.length) approvals.append(node("span", "schedule-no-permits", "No public record in catalog"));
      aside.append(approvals);
      const outcomes = (project.operations || []).filter(item => !phase || item.phase === phase);
      if (outcomes.length) {
        const gates = node("details", "schedule-outcomes");
        gates.append(node("summary", "", "Path to operations"));
        for (const outcome of outcomes) {
          const milestone = project.milestones.find(item => item.id === outcome.milestone);
          const row = node("div", "schedule-outcome");
          row.append(node("small", "", outcome.label));
          if (milestone) {
            const event = { ...milestone, ...timing(milestone) };
            row.append(button(data.dateLabel(event), () => inspect(project, event)));
          } else {
            row.append(node("span", "", "Date undisclosed"));
          }
          gates.append(row);
        }
        aside.append(gates);
      }
      return aside;
    }

    function eventWidth(item) {
      return Math.min(248, Math.max(91, (item.chartLabel || item.title).length * 6.7 + 24));
    }

    function plotEvent(project, item, top) {
      const event = button("", () => inspect(project, item));
      event.className = "schedule-event";
      event.dataset.kind = item.kind;
      event.dataset.status = item.status;
      if (item.previous) event.dataset.previous = "";
      event.style.setProperty("--offset", item.from - min);
      event.style.setProperty("--length", item.to - item.from);
      event.style.setProperty("--slot", top);
      event.style.setProperty("--label-width", eventWidth(item) + "px");
      event.setAttribute("aria-haspopup", "dialog");
      const label = data.dateLabel(item);
      const status = item.label || data.statuses[item.status];
      event.title = item.title + " · " + label + " · " + status;
      event.setAttribute("aria-label", event.title + " · View evidence");
      event.append(node("span", "schedule-event-glyph"), node("span", "schedule-event-label", item.chartLabel || item.title));
      if (item.kind === "span") event.append(node("small", "schedule-event-date", label));
      return event;
    }

    function plotLane(project, items, group, label, eventNodes) {
      const row = node("div", "schedule-lane");
      row.dataset.group = group;
      row.append(node("h4", "schedule-lane-label", label));
      const plot = node("div", "schedule-plot");
      const ends = [];
      const month = monthWidth();
      for (const item of items) {
        let slot = ends.findIndex(end => end <= item.from);
        if (slot < 0) slot = ends.length;
        ends[slot] = Math.max(item.to, item.from + eventWidth(item) / month) + 0.12;
        const marker = plotEvent(project, item, slot);
        eventNodes.set(item.id, marker);
        plot.append(marker);
      }
      plot.style.setProperty("--slots", Math.max(1, ends.length));
      if (baseline >= min && baseline < min + months) {
        const line = node("span", "schedule-asof-line");
        line.style.setProperty("--offset", coordinate(asOf) - min);
        plot.prepend(line);
      }
      if (!items.length) {
        row.dataset.undated = "";
        row.firstElementChild.title = "No dated public evidence recorded";
      }
      row.append(plot);
      return row;
    }

    function paintCampus(project, events) {
      const block = node("section", "schedule-campus");
      const header = node("header", "schedule-campus-header");
      const title = node("h3");
      title.append(detail ? project.name : link(project.name, data.projectUrl(project.id), "project-inline-link", "external"));
      const toggle = button("", () => {
        const opened = selected.has(project.id);
        if (opened) {
          selected.delete(project.id);
          state.expanded.delete(project.id);
        } else {
          selected.add(project.id);
          state.expanded.add(project.id);
        }
        syncBody();
        if (!opened && events.length) {
          const first = firstMonth();
          const last = first + (viewport.clientWidth - fixedWidth()) / monthWidth();
          if (!events.some(item => item.to >= first && item.from < last)) jump(Math.floor(events[0].from) - 1);
        }
      }, "chevron");
      toggle.classList.add("schedule-campus-toggle");
      const headline = node("div", "schedule-campus-headline");
      headline.append(title, node("p", "project-location", project.location));
      header.append(toggle, headline);
      const summary = node("div", "schedule-campus-summary");
      summary.setAttribute("aria-hidden", "true");
      for (const item of events) {
        const mark = node("span", "schedule-summary-mark");
        mark.dataset.group = groups.find(([, , rows]) => rows.some(([id]) => id === item.workstream))[0];
        mark.dataset.status = item.status;
        mark.dataset.kind = item.kind;
        if (item.previous) mark.dataset.previous = "";
        mark.style.setProperty("--offset", item.from - min);
        mark.style.setProperty("--length", item.to - item.from);
        summary.append(mark);
      }
      const aside = campusDetails(project);
      const lanes = node("div", "schedule-lanes");
      lanes.id = "schedule-lanes-" + project.id;
      toggle.setAttribute("aria-controls", lanes.id);
      const eventNodes = new Map();
      const available = new Set(events.map(item => item.workstream));
      for (const [group, label, rows] of groups) {
        const included = rows.filter(([id]) => available.has(id) || state.allPhases);
        if (!included.length) continue;
        const band = node("div", "schedule-group");
        band.dataset.group = group;
        band.append(node("h4", "schedule-group-label", label), node("div", "schedule-group-axis"));
        lanes.append(band);
        for (const [id, lane] of included) lanes.append(plotLane(project, events.filter(item => item.workstream === id), group, lane, eventNodes));
      }
      const relationships = events.filter(item => item.requires && eventNodes.has(item.requires));
      if (relationships.length) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "schedule-dependencies");
        svg.setAttribute("aria-hidden", "true");
        lanes.append(svg);
        drawDependencies.set(lanes, () => {
          if (lanes.hidden) return;
          const origin = svg.getBoundingClientRect();
          const paths = relationships.map(item => {
            const start = eventNodes.get(item.requires).getBoundingClientRect();
            const end = eventNodes.get(item.id).getBoundingClientRect();
            const [x1, y1] = [start.left - origin.left, start.top + start.height / 2 - origin.top];
            const [x2, y2] = [end.left - origin.left - 2, end.top + end.height / 2 - origin.top];
            const turn = x1 + Math.min(11, Math.max(4, (x2 - x1) / 2));
            const shelf = Math.abs(y1 - y2) < 1 ? y1 + 13 : y2;
            const path = document.createElementNS(svg.namespaceURI, "path");
            path.setAttribute("d", `M ${x1} ${y1} H ${turn} V ${shelf} H ${x2} V ${y2}`);
            return path;
          });
          svg.replaceChildren(...paths);
        });
      }
      function syncBody() {
        const expanded = selected.has(project.id);
        block.dataset.expanded = String(expanded);
        aside.hidden = lanes.hidden = !expanded;
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.setAttribute("aria-label", (expanded ? "Collapse " : "Expand ") + project.name + " workstreams");
        if (expanded) requestAnimationFrame(() => drawDependencies.get(lanes)?.());
      }
      syncBody();
      block.append(header, summary, aside, lanes);
      return block;
    }

    const campuses = node("div", "schedule-campuses");
    const drawDependencies = new Map();
    function paintProjects() {
      drawDependencies.clear();
      campuses.replaceChildren(...records.map(({ project, events }) => paintCampus(project, events)));
    }
    const foot = node("div", "schedule-foot");
    foot.append(legend, navLabel, method);
    sheet.append(campuses);
    root.append(tools, viewport, foot, inspector);
    viewport.addEventListener("scroll", syncScroll, { passive: true });
    requestAnimationFrame(() => {
      if (!root.isConnected) return;
      paintProjects();
      const expanded = records.find(record => selected.has(record.project.id)) || records[0];
      const visibleMonths = (viewport.clientWidth - fixedWidth()) / monthWidth();
      const staysVisible = expanded.events.some(item => item.to >= state.month && item.from < state.month + visibleMonths);
      const initial = staysVisible ? state.month : Math.floor(expanded.events[0]?.from ?? min + 1) - 1;
      jump(initial, "instant");
      const resize = new ResizeObserver(() => {
        if (!root.isConnected) {
          resize.disconnect();
          return;
        }
        syncScroll();
        for (const draw of drawDependencies.values()) draw();
      });
      resize.observe(viewport);
      viewport.addEventListener("scroll", () => { if (root.isConnected) state.month = firstMonth(); }, { passive: true });
    });
    return root;
  }

  window.projectSchedule = { create, workstreams, timing, entries };
})();
