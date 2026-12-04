(() => {
  const data = window.projectRecords;
  const main = document.getElementById("project-main");
  const skin = document.getElementById("project-skin");
  const params = new URLSearchParams(location.search);
  const requested = params.get("project");
  const theme = data.themeFromUrl();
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
    external: "M13 4h7v7m0-7-8 8m7 1v7H4V5h7"
  };

  let catalog;
  let searchText = "";
  let followingOnly = false;
  let coverage = "";
  let evidenceFilter = "";
  let timelineView = params.get("view") === "timeline";
  let refreshCatalog;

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
    if (concise) el.setAttribute("aria-label", name);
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
  function statusChip(status) {
    const el = node("span", "project-status", data.statuses[status]);
    el.dataset.status = status;
    return el;
  }
  function counts(project) {
    return project.links.length + (project.links.length === 1 ? " linked deal" : " linked deals");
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

  function projectCard(project) {
    const article = node("article", "project-card");
    const top = node("div", "project-card-top");
    top.append(node("span", "project-location", project.location), projectRibbon(project));
    const title = node("h3");
    title.append(link(project.name, data.projectUrl(project.id), "project-card-link", "arrow"));
    const preview = node("div", "project-card-preview");
    const watch = data.target(project);
    const latest = sortedMilestones(project).filter(item => item.status !== "target").at(-1);
    const item = watch || latest;
    if (item) {
      preview.dataset.track = item.track;
      const label = node("div", "project-card-marker");
      label.append(node("span", "", watch ? "Delivery target" : "Latest recorded event"), eventDate(item));
      preview.append(label, node("strong", "", item.title), statusChip(item.status));
    }
    const foot = node("div", "project-card-foot");
    foot.append(node("span", "", counts(project) + " · " + project.milestones.length + " milestones"));
    if (data.follows(project.id)) {
      const watched = node("span", "project-card-followed", "Following");
      watched.prepend(icon("bookmark"));
      foot.append(watched);
    }
    article.append(top, title, node("p", "project-card-summary", project.summary), preview, foot);
    return article;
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

  function portfolioTimeline(projects) {
    const eventsByProject = new Map(projects.map(project => [project.id,
      sortedMilestones(project).filter(item => !coverage || item.track === coverage)]));
    const years = [...new Set([...eventsByProject.values()].flatMap(events => events.map(item => item.date.slice(0, 4))))].sort();
    const frame = node("div", "project-portfolio");
    const yearHead = node("div", "project-portfolio-row project-portfolio-head");
    yearHead.setAttribute("aria-hidden", "true");
    yearHead.append(node("span", "", "Campus"), ...years.map(year => node("span", "", year)), node("span", "", "Path to operations"));
    frame.style.setProperty("--years", years.length);
    frame.append(yearHead);
    for (const project of projects) {
      const row = node("section", "project-portfolio-row");
      const projectCell = node("div", "project-portfolio-campus");
      const title = node("h3");
      title.append(link(project.name, data.projectUrl(project.id), "project-inline-link", "arrow"));
      projectCell.append(title, node("p", "project-location", project.location));
      row.append(projectCell);
      const events = eventsByProject.get(project.id);
      for (const year of years) {
        const column = node("div", "project-portfolio-year");
        const entries = events.filter(item => item.date.startsWith(year));
        if (!entries.length) column.classList.add("project-portfolio-year-empty");
        column.append(node("h4", "project-portfolio-mobile-label", year));
        const list = node("ul", "project-portfolio-events");
        for (const item of entries) {
          const marker = node("li", "project-portfolio-event");
          marker.dataset.track = item.track;
          marker.dataset.status = item.status;
          const top = node("div", "project-portfolio-event-top");
          const glyph = icon(item.track);
          glyph.removeAttribute("aria-hidden");
          glyph.setAttribute("role", "img");
          glyph.setAttribute("aria-label", data.tracks[item.track]);
          top.append(eventDate(item), glyph);
          marker.append(top, link(item.title, data.projectUrl(project.id, item.phase, item.id), "project-portfolio-event-link"),
            statusChip(item.status));
          list.append(marker);
        }
        column.append(list);
        row.append(column);
      }
      const outcome = node("div", "project-portfolio-outcome");
      outcome.append(node("h4", "project-portfolio-mobile-label", "Path to operations"), operationMarkers(project));
      row.append(outcome);
      frame.append(row);
    }
    return frame;
  }

  function renderDirectory() {
    document.title = "Projects | HLJ Capital Advisors";
    const hero = node("section", "project-hero project-directory-hero");
    const copy = node("div", "project-hero-copy");
    const lead = node("p", "project-lead");
    copy.append(node("p", "project-kicker", "AI infrastructure research"), node("h1", "", "Projects"), lead);
    const signals = node("div", "project-track-ribbon project-hero-tracks");
    for (const track of Object.keys(data.tracks)) signals.append(trackChip(track));
    copy.append(signals);
    const diagram = node("div", "project-topology");
    diagram.setAttribute("aria-hidden", "true");
    diagram.append(node("div", "project-topology-signal"));
    hero.append(copy, diagram);

    const roster = node("section", "project-roster");
    const controls = node("div", "project-roster-controls");
    const opener = node("div", "project-roster-heading");
    const search = node("label", "project-search");
    const input = node("input", "");
    input.type = "search";
    input.placeholder = "Search campus, company, or region";
    input.setAttribute("aria-label", "Search projects");
    input.value = searchText;
    search.append(icon("search"), input);

    const filters = node("div", "project-roster-filters");
    const follow = button("Following", () => {
      followingOnly = !followingOnly;
      refreshCatalog();
    }, "bookmark");
    follow.classList.add("project-follow-filter");
    const select = node("select", "project-coverage");
    select.setAttribute("aria-label", "Coverage");
    select.add(new Option("All tracks", ""));
    for (const [id, label] of Object.entries(data.tracks)) select.add(new Option("Has " + label.toLowerCase(), id));
    select.value = coverage;
    const evidence = node("select", "project-coverage");
    evidence.setAttribute("aria-label", "Site evidence");
    evidence.add(new Option("All evidence", ""));
    for (const [id, label] of Object.entries(data.coverage)) if (id !== "all") evidence.add(new Option(label, id));
    evidence.value = evidenceFilter;
    filters.append(select, evidence, follow);
    controls.append(search, filters);

    const count = node("span", "project-count");
    count.setAttribute("role", "status");
    const title = node("h2");
    opener.append(title, count);
    const views = node("div", "project-view-switch");
    views.setAttribute("role", "group");
    views.setAttribute("aria-label", "Project view");
    const directoryButton = button("Directory", () => setView(false));
    const timelineButton = button("Timeline", () => setView(true));
    views.append(directoryButton, timelineButton);
    filters.prepend(views);
    const list = node("div");
    refreshCatalog = () => {
      const projects = catalog.projects.filter(project => data.matches(project, searchText)
        && (!followingOnly || data.follows(project.id))
        && (!coverage || project.milestones.some(item => item.track === coverage))
        && data.hasCoverage(project, evidenceFilter));
      title.textContent = timelineView ? "Portfolio timeline" : "Campus directory";
      lead.textContent = timelineView ? "Follow each campus from announcement to operation."
        : "Track the leases, compute deployments, and power agreements behind each campus.";
      hero.classList.toggle("project-hero-compact", timelineView);
      list.className = timelineView ? "project-timeline-results" : "project-grid";
      list.replaceChildren(...(timelineView && projects.length ? [portfolioTimeline(projects)] : projects.map(projectCard)));
      if (!projects.length) list.append(node("p", "project-empty", followingOnly && !searchText && !coverage && !evidenceFilter
        ? "Follow a campus from its project record to see it here." : "No projects match your filters."));
      count.textContent = projects.length + " of " + catalog.projects.length + " campuses";
      follow.setAttribute("aria-pressed", String(followingOnly));
      directoryButton.setAttribute("aria-pressed", String(!timelineView));
      timelineButton.setAttribute("aria-pressed", String(timelineView));
    };
    function setView(timeline) {
      timelineView = timeline;
      const url = new URL(location.href);
      if (timeline) url.searchParams.set("view", "timeline");
      else url.searchParams.delete("view");
      history.replaceState(null, "", url);
      refreshCatalog();
    }
    input.addEventListener("input", () => {
      searchText = input.value;
      refreshCatalog();
    });
    select.addEventListener("change", () => {
      coverage = select.value;
      refreshCatalog();
    });
    evidence.addEventListener("change", () => {
      evidenceFilter = evidence.value;
      refreshCatalog();
    });
    roster.append(opener, controls, list);
    main.replaceChildren(hero, roster);
    refreshCatalog();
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
      if (deal) evidence.append(link("Open deal", data.dealUrl(deal.sector, deal.deal), "project-inline-link", "arrow"));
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
    const list = node("dl", "project-roles");
    for (const item of project.roles) {
      const row = node("div", "project-role");
      row.dataset.track = item.track;
      const role = node("dt", "", item.role);
      const value = node("dd", "", item.name);
      value.append(sourceLink(project, item.source, true));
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
      const title = link(item.deal, data.dealUrl(item.sector, item.deal), "project-deal-link", "arrow");
      const meta = node("div", "project-deal-meta");
      meta.append(node("span", "", data.sectors[item.sector]), node("span", "project-scope", item.scope + " link"));
      if (item.phase) meta.append(node("span", "", project.phases.find(phase => phase.id === item.phase).label));
      row.append(title, meta, node("p", "", item.note), sourceLink(project, item.source, true));
      list.append(row);
    }
    panel.append(list);
    return panel;
  }

  function renderProject(project) {
    document.title = project.name + " | HLJ Capital Advisors";
    const electedEvent = project.milestones.find(item => item.id === params.get("event"));
    const phase = project.phases.find(item => item.id === (electedEvent?.phase || params.get("phase")));
    const hero = node("section", "project-hero project-detail-hero");
    const copy = node("div", "project-hero-copy");
    copy.append(node("p", "project-kicker", project.location), node("h1", "", project.name),
      node("p", "project-lead", project.summary), projectRibbon(project));
    const actions = node("div", "project-actions");
    const feedback = node("div", "project-feedback");
    const status = node("span", "", "");
    status.setAttribute("role", "status");
    feedback.append(status);
    const follow = button("", () => {
      const saved = data.toggleFollow(project);
      syncFollow();
      status.textContent = !saved ? "This browser couldn’t save your follow."
        : data.follows(project.id) ? "Following in the Changes inbox." : "Project removed from your follows.";
    }, "bookmark");
    follow.classList.add("project-follow-button");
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
      const url = data.projectUrl(project.id, phase?.id, electedEvent?.id);
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = "Project link copied.";
      } catch {
        status.textContent = "Select and copy the project link.";
        const field = node("input", "project-share-link");
        field.readOnly = true;
        field.value = url;
        field.setAttribute("aria-label", "Project link");
        feedback.querySelector("input")?.remove();
        feedback.append(field);
        field.select();
      }
    }, "share");
    actions.append(follow, share);
    copy.append(actions, feedback);
    hero.append(copy);
    const summary = node("div", "project-summary");
    const latest = sortedMilestones(project, phase?.id).filter(item => item.status !== "target").at(-1);
    const watch = data.target(project, phase?.id);
    const callout = watch || latest;
    if (callout) {
      summary.dataset.track = callout.track;
      summary.append(node("p", "project-kicker", watch ? "Delivery to watch" : "Latest recorded event"));
      const date = node("div", "project-summary-date");
      date.append(eventDate(callout), statusChip(callout.status));
      summary.append(date, link(callout.title, data.projectUrl(project.id, callout.phase, callout.id), "project-summary-link", "arrow"));
    } else {
      summary.append(node("p", "project-kicker", "Delivery timing"), node("p", "", "A target has not been recorded for this phase."));
    }
    summary.append(node("p", "project-summary-note", "Evidence checked " + data.dateLabel({ date: catalog.asOf })));
    hero.append(summary);

    const body = node("div", "project-detail-body");
    const figures = node("div", "project-figures");
    figures.setAttribute("aria-label", "Capacity and commitments");
    for (const item of project.metrics) figures.append(figureRow(item.label, item.value, item.basis, item.track, sourceLink(project, item.source, true)));
    const workspace = node("div", "project-workspace");
    const sidebar = node("aside", "project-side");
    sidebar.setAttribute("aria-label", "Project evidence");
    const path = section("Path to operations", "Facility delivery and compute service may have separate dates.", "project-path");
    const markerList = operationMarkers(project, phase?.id);
    if (markerList.children.length) path.append(markerList);
    else path.append(node("p", "project-operation-unknown", "No operating milestone recorded for this phase."));
    sidebar.append(path, renderRoles(project));
    const campus = window.campusEvidence.render(project, phase?.id);
    if (campus) {
      const panel = section("Site intelligence", "", "project-campus-evidence");
      panel.id = "site-intelligence";
      panel.append(campus);
      sidebar.append(panel);
    }
    if (project.links.length) sidebar.append(renderDeals(project));
    workspace.append(renderTimeline(project, phase, electedEvent), sidebar);
    body.append(figures, workspace);
    const breadcrumb = node("nav", "project-breadcrumb");
    breadcrumb.setAttribute("aria-label", "Project hierarchy");
    const back = link("All projects", data.projectUrl(), "project-back");
    back.prepend(icon("back"));
    breadcrumb.append(back, node("span", "", project.name), link("Portfolio timeline", data.urlFor("projects", { view: "timeline" }), "project-back project-portfolio-jump"));
    main.replaceChildren(breadcrumb, hero, body);
    if (electedEvent) document.getElementById("event-" + electedEvent.id)?.focus();
  }

  function render() {
    refreshCatalog = null;
    const project = catalog.projects.find(item => item.id === requested);
    if (project) renderProject(project);
    else {
      renderDirectory();
      if (requested) main.prepend(node("p", "project-empty", "This project record couldn’t be found."));
    }
    main.setAttribute("aria-busy", "false");
  }

  function restampNavigation() {
    for (const anchor of document.querySelectorAll("[data-route]")) {
      const route = anchor.dataset.route;
      anchor.href = data.urlFor(route, {}, route ? theme.density : "standard");
    }
  }

  for (const [id, label] of Object.entries(data.skins)) skin.add(new Option(label, id));
  skin.value = theme.skin;
  document.body.dataset.density = theme.density;
  skin.addEventListener("change", () => {
    document.documentElement.dataset.skin = skin.value;
    data.storage.set("aiComps:skin", skin.value);
    history.replaceState(null, "", "#" + data.themeHash());
    restampNavigation();
    if (catalog) render();
  });
  window.addEventListener("storage", event => {
    if (catalog && event.key === data.watchKey) requested ? render() : refreshCatalog?.();
  });
  restampNavigation();

  function load() {
    data.load().then(result => {
      catalog = result;
      render();
    }).catch(() => {
      main.setAttribute("aria-busy", "false");
      const error = node("section", "project-empty");
      error.append(node("h1", "", "Project records are unavailable"),
        button("Retry", () => {
          main.setAttribute("aria-busy", "true");
          main.replaceChildren(node("p", "project-loading", "Loading project records…"));
          load();
        }));
      main.replaceChildren(error);
    });
  }
  load();
})();
