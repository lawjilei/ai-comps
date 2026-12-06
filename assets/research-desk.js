(() => {
  const data = window.dealResearchData;
  const atlas = window.projectRecords;
  const profile = window.UX_PAGE;
  const table = document.getElementById("dealTable");
  const pane = document.getElementById("bottom");
  const tableWrap = pane?.querySelector(".table-wrap");
  const inspector = document.getElementById("uxInspB");
  if (!data || !profile?.selectDeal || !table || !tableWrap || !inspector || !window.HTMLDialogElement?.prototype.showModal) return;

  const sector = PAGE_ID;
  const queryParams = new URLSearchParams(location.search);
  const fromProject = queryParams.get("fromProject");
  let projectContext;
  const access = document.querySelector('meta[name="hlj-grants"]');
  const viewer = document.querySelector('meta[name="hlj-viewer"]')?.content;
  const storage = viewer ? "aiComps:access:" + viewer + ":research:" : "aiComps:research:";
  const persistent = key => !access || (key !== "changes" && !key.startsWith("snapshot:"));
  const names = new Map(profile.deals().map(deal => [deal.n || deal.deal, deal]));
  const records = { [sector]: data.snapshot(sector, profile.deals()) };
  const options = [
    ["find", "Find"], ["compare", "Compare"], ["site", "Site intel"], ["changes", "Changes"], ["columns", "Columns"]
  ];
  const quality = { D: "Disclosed", E: "Estimated", C: "Calculated", O: "Other" };
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (text, action, className = "research-button") => {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  };
  const read = (key, fallback) => {
    if (!persistent(key)) return fallback;
    try { return JSON.parse(localStorage.getItem(storage + key)) ?? fallback; } catch { return fallback; }
  };
  const save = (key, value) => {
    if (!persistent(key)) return;
    try { localStorage.setItem(storage + key, JSON.stringify(value)); } catch {}
  };
  const storageArray = key => {
    const value = read(key, []);
    return Array.isArray(value) ? value : [];
  };

  let compared = storageArray("compare:" + sector).filter(name => names.has(name)).slice(0, 5);
  let watches = storageArray("watch").filter(item => item && typeof item.name === "string");
  let visitChanges = storageArray("changes");
  const lastVisit = read("visit", "");
  const visit = new Date().toISOString();
  save("visit", visit);
  let history = [];
  let inboxReady = false;
  let indexReady = false;
  let partialIndex = false;
  let mode = "";
  let opener;
  let revealInProgress = false;
  let refreshFind;
  let refreshInbox;
  let refreshSite;
  let inspected;
  let returnToRow;
  let query = "";
  let searchScope = "all";
  let followOnly = false;
  let updatesOnly = false;
  let recentOnly = false;
  let projects = [];
  const permittedProjects = !access || access.content.split(",").includes("projects");
  let projectIndexReady = !atlas || !permittedProjects;
  let siteQuery = "";
  let siteCoverage = "all";

  const loadSector = async id => {
    if (id === sector) return;
    const response = await fetch(new URL("../" + id + "/", location.href), { cache: "no-cache" });
    if (!response.ok) throw new Error("Could not load " + data.sectors[id]);
    records[id] = data.readPage(id, await response.text());
  };
  function recordChanges() {
    for (const [id, current] of Object.entries(records)) {
      const previous = read("snapshot:" + id, null);
      if (Array.isArray(previous)) visitChanges.push(...data.revisions(previous, current, visit));
      save("snapshot:" + id, current);
    }
    visitChanges = visitChanges.slice(-240);
    save("changes", visitChanges);
  }

  const dialog = element("dialog", "research-dialog");
  dialog.setAttribute("aria-labelledby", "research-title");
  const header = element("div", "research-dialog-header");
  const heading = element("h2", "", "Deal research");
  heading.id = "research-title";
  const close = button("Close", () => dialog.close());
  header.append(heading, close);
  const nav = element("nav", "research-nav");
  nav.setAttribute("aria-label", "Research tools");
  const section = element("div", "research-body");
  dialog.append(header, nav, section);
  document.body.append(dialog);
  dialog.addEventListener("keydown", event => { if (event.key === "Escape") event.stopPropagation(); });
  dialog.addEventListener("close", () => {
    mode = "";
    if (!revealInProgress) (opener?.isConnected ? opener : tools.querySelector("button"))?.focus({ preventScroll: true });
    revealInProgress = false;
  });

  const tools = element("div", "research-tools");
  tools.setAttribute("aria-label", "Deal research tools");
  const navButtons = new Map();
  const toolButtons = new Map();
  for (const [key, text] of options) {
    const entry = button(text, event => open(key, event.currentTarget));
    entry.setAttribute("aria-haspopup", "dialog");
    toolButtons.set(key, entry);
    tools.append(entry);
    const tab = button(text, () => open(key));
    navButtons.set(key, tab);
    nav.append(tab);
  }
  pane.querySelector(".bottom-bar").append(tools);
  const message = element("output", "research-notice");
  message.setAttribute("aria-live", "polite");
  tools.append(message);
  toolButtons.get("find").title = "Find a deal or project across dashboards (/)";

  function open(key, from) {
    if (!dialog.open && document.querySelector("dialog[open]")) return;
    if (mode !== key) section.scrollTop = 0;
    mode = key;
    heading.textContent = key === "projectDeals" ? projectContext.name + " · Linked deals" : "Deal research";
    if (from) opener = from;
    else if (!dialog.open) opener = document.activeElement;
    for (const [id, tab] of navButtons) tab.setAttribute("aria-pressed", String(id === key));
    render();
    if (!dialog.open) dialog.showModal();
    if (key === "find" || key === "site") section.querySelector("input")?.focus({ preventScroll: true });
  }

  function render() {
    refreshFind = refreshInbox = refreshSite = null;
    const scroll = section.scrollTop;
    section.replaceChildren();
    ({ find: renderFind, compare: renderCompare, site: renderSite, changes: renderInbox, columns: renderColumns, projectDeals: renderProjectDeals })[mode]?.();
    section.scrollTop = scroll;
  }

  function sourceLink(url, label = "Source") {
    if (!data.safeUrl(url)) return null;
    const link = element("a", "research-link", label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function renderSite() {
    const form = element("div", "research-form");
    const search = element("input", "research-input");
    search.type = "search";
    search.placeholder = "Campus, utility or docket";
    search.setAttribute("aria-label", "Search linked campuses");
    search.value = siteQuery;
    const coverage = element("select", "research-input");
    coverage.setAttribute("aria-label", "Site evidence");
    for (const [id, label] of Object.entries(atlas.coverage)) coverage.add(new Option(label, id));
    coverage.value = siteCoverage;
    form.append(search, coverage);
    const status = element("p", "research-caption");
    status.setAttribute("role", "status");
    const list = element("div", "research-site-results");
    section.append(form, status, list);

    refreshSite = () => {
      const matches = projects.filter(project => atlas.matches(project, siteQuery))
        .map(project => ({ project, links: project.links.filter(link =>
          link.sector === sector && atlas.hasCoverage(project, siteCoverage, link.phase)) }))
        .filter(item => item.links.length > 0);
      list.replaceChildren(...matches.map(({ project, links }) => {
        const card = element("section", "research-site-entry");
        const title = element("h3");
        const anchor = element("a", "", project.name + " ↗");
        anchor.href = atlas.projectUrl(project.id);
        title.append(anchor);
        card.append(title, element("p", "research-campus-summary", project.location));
        const deals = element("div", "research-inline");
        for (const link of links) deals.append(button(link.deal, () => reveal(link.deal), "research-pill"));
        card.append(deals);
        const phase = links.every(link => link.phase === links[0].phase) ? links[0].phase : undefined;
        const evidence = window.campusEvidence.render(project, phase);
        if (evidence) {
          const details = element("details", "research-campus-evidence");
          details.append(element("summary", "", "Show site evidence"), evidence);
          card.append(details);
        }
        return card;
      }));
      status.textContent = !projectIndexReady ? "Loading site evidence…" : matches.length
        ? matches.length + (matches.length === 1 ? " linked campus" : " linked campuses") : "No linked campuses match these filters.";
    };
    search.addEventListener("input", () => { siteQuery = search.value; refreshSite(); });
    coverage.addEventListener("change", () => { siteCoverage = coverage.value; refreshSite(); });
    refreshSite();
  }

  function projectReturnLink() {
    const link = element("a", "research-button research-project-return", "← Back to Projects");
    link.href = atlas.returnUrl(projectContext.id);
    link.title = "Return to " + projectContext.name + " and restore the Projects workspace";
    link.addEventListener("click", () => { link.href = atlas.returnUrl(projectContext.id); });
    return link;
  }

  function renderProjectDeals() {
    const matches = projectContext.links.filter(item => item.sector === sector && names.has(item.deal));
    const list = element("ul", "research-results");
    for (const item of matches) {
      const row = element("li");
      const entry = button(item.deal, () => reveal(item.deal), "research-result");
      const phase = projectContext.phases.find(phase => phase.id === item.phase)?.label;
      entry.append(element("small", "", [phase || "Campus", item.note].filter(Boolean).join(" · ")));
      row.append(entry);
      list.append(row);
    }
    section.append(element("p", "research-caption", data.sectors[sector] + " · " + matches.length + " linked deals"), list, projectReturnLink());
  }

  function installProjectContext() {
    projectContext = projects.find(project => project.id === fromProject
      && project.links.some(item => item.sector === sector && names.has(item.deal)));
    if (!projectContext) return;
    const context = element("nav", "research-project-context");
    context.setAttribute("aria-label", "Project navigation");
    context.append(projectReturnLink());
    const list = button("Linked deals", event => open("projectDeals", event.currentTarget));
    list.setAttribute("aria-haspopup", "dialog");
    context.append(list);
    document.querySelector(".top header")?.append(context);
    if (!queryParams.get("deal")) open("projectDeals", list);
  }

  function reveal(name, id = sector) {
    if (id !== sector) {
      const path = new URL("../" + id + "/", location.href);
      path.searchParams.set("deal", name);
      path.hash = "v-" + document.documentElement.dataset.skin + "-" + (document.body.dataset.density || "standard");
      location.assign(path);
      return;
    }
    if (!names.has(name)) return;
    if (dialog.open) {
      revealInProgress = true;
      dialog.close();
    }
    const row = tableButton(name);
    returnToRow = null;
    profile.selectDeal(name);
    const inspectorTab = document.getElementById("uxInspTab");
    if (inspectorTab && !inspectorTab.hidden) inspectorTab.click();
    if (row) captureRow(row);
    document.getElementById("uxInspX")?.focus({ preventScroll: true });
  }

  function renderFind() {
    const find = element("input", "research-input");
    find.type = "search";
    find.value = query;
    find.placeholder = "Deal, project, company, ticker or site";
    find.setAttribute("aria-label", "Search all infrastructure deals and projects");
    const scope = element("select", "research-input");
    scope.setAttribute("aria-label", "Search sector");
    const scopes = [["all","All sectors"], ...Object.entries(data.sectors)];
    if (atlas) scopes.push(["projects", "Projects"]);
    for (const [value, text] of scopes) scope.add(new Option(text, value));
    scope.value = searchScope;
    const controls = element("div", "research-form");
    controls.append(find, scope);
    const status = element("p", "research-caption");
    status.setAttribute("aria-live", "polite");
    const results = element("ul", "research-results");
    section.append(controls, status, results);

    let resultButtons = [];
    let active = -1;
    function choice(index, focus) {
      if (!resultButtons.length) return;
      active = Math.max(0, Math.min(index, resultButtons.length - 1));
      resultButtons.forEach((item, i) => { item.tabIndex = i === active ? 0 : -1; });
      if (focus) resultButtons[active].focus();
    }
    function populate() {
      active = -1;
      const available = searchScope === "all" ? Object.values(records).flat() : records[searchScope] || [];
      const matched = data.matching(available, query);
      const visible = matched.slice(0, 24);
      const projectMatches = atlas && (searchScope === "projects" || (searchScope === "all" && query.trim()))
        ? projects.filter(project => atlas.matches(project, query)) : [];
      const projectButtons = projectMatches.map(project => {
        const item = button(project.name, () => location.assign(atlas.projectUrl(project.id)), "research-result research-project-result");
        item.append(element("small", "", "Project · " + project.location + " · " + project.links.length + " linked deals"));
        return item;
      });
      const dealButtons = visible.map(record => {
        const item = button(record.name, () => reveal(record.name, record.sector), "research-result");
        item.append(element("small", "", [data.sectors[record.sector], record.location, record.date].filter(Boolean).join(" · ")));
        return item;
      });
      resultButtons = [...projectButtons, ...dealButtons];
      results.replaceChildren(...resultButtons.map(item => {
        const row = element("li"); row.append(item); return row;
      }));
      choice(0, false);
      const total = matched.length + projectMatches.length;
      status.textContent = !indexReady || !projectIndexReady ? "Loading cross-sector results…" : partialIndex ? "Some dashboards could not be loaded." :
        total ? total + (total === 1 ? " match" : " matches") + (total > resultButtons.length ? " · showing first " + resultButtons.length : "") : "No matching results.";
    }
    find.addEventListener("input", () => { query = find.value; populate(); });
    scope.addEventListener("change", () => { searchScope = scope.value; populate(); });
    const navigate = event => {
      if (!resultButtons.length) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        choice(event.target === find ? (event.key === "ArrowDown" ? 0 : resultButtons.length - 1) : active + (event.key === "ArrowDown" ? 1 : -1), true);
      } else if (event.key === "Enter" && event.target === find) {
        event.preventDefault(); resultButtons[active]?.click();
      }
    };
    find.addEventListener("keydown", navigate);
    results.addEventListener("keydown", navigate);
    results.addEventListener("focusin", event => choice(resultButtons.indexOf(event.target), false));
    refreshFind = populate;
    populate();
  }

  function syncCompare() {
    toolButtons.get("compare").textContent = compared.length ? "Compare (" + (compared.length === 5 ? "5/5" : compared.length) + ")" : "Compare";
    for (const item of document.querySelectorAll(".research-pin-compare, .research-inspector-compare, .research-table-compare")) {
      const selected = compared.includes(item.dataset.deal);
      item.setAttribute("aria-pressed", String(selected));
      if (item.classList.contains("research-inspector-compare")) item.textContent = selected ? "Remove from comparison" : "Add to comparison";
      else {
        item.title = selected ? "Remove from comparison" : "Add to comparison";
        item.setAttribute("aria-label", (selected ? "Remove from comparison " : "Compare ") + item.dataset.deal);
      }
    }
  }

  function toggleCompare(name) {
    if (!names.has(name)) return;
    if (compared.includes(name)) compared = compared.filter(item => item !== name);
    else if (compared.length < 5) compared = [...compared, name];
    else {
      message.textContent = "Remove a deal to add another. The comparison fits five deals.";
      return;
    }
    message.textContent = compared.length + (compared.length === 1 ? " deal" : " deals") + " in comparison";
    save("compare:" + sector, compared);
    syncCompare();
    if (mode === "compare") render();
  }
  window.researchDesk = { toggleCompare, inCompare: name => compared.includes(name) };

  function renderCompare() {
    section.append(element("p", "research-caption", data.sectors[sector] + " · Choose up to five deals. Values follow the dashboard’s pricing basis and model assumptions."));
    const add = element("select", "research-input");
    add.setAttribute("aria-label", "Deal to compare");
    add.add(new Option("Select a deal", ""));
    for (const name of [...names.keys()].sort()) if (!compared.includes(name)) add.add(new Option(name, name));
    const submit = button("Add deal", () => toggleCompare(add.value));
    add.disabled = compared.length >= 5;
    submit.disabled = true;
    add.addEventListener("change", () => { submit.disabled = !add.value; });
    const controls = element("div", "research-form");
    controls.append(add, submit);
    section.append(controls);
    if (!compared.length) {
      section.append(element("p", "research-empty", "Add deals here, from the inspector, or from the pinned sidebar."));
      return;
    }
    const dealColumns = compared.map(name => {
      const deal = names.get(name);
      return { name, deal, rows: data.comparison(sector, profile, deal) };
    });
    const comparisonWrap = element("div", "research-comparison-wrap");
    const comparison = element("table", "research-comparison");
    const head = comparison.createTHead().insertRow();
    const metric = element("th", "", "Metric");
    metric.scope = "col";
    head.append(metric);
    for (const {name, deal} of dealColumns) {
      const th = element("th");
      th.scope = "col";
      th.append(button(name, () => reveal(name), "research-event-name"));
      const actions = element("div", "research-inline");
      const link = sourceLink(deal.url);
      if (link) actions.append(link);
      const remove = button("Remove", () => toggleCompare(name), "research-text-button");
      remove.setAttribute("aria-label", "Remove " + name + " from comparison");
      actions.append(remove);
      th.append(actions);
      head.append(th);
    }
    const body = comparison.createTBody();
    dealColumns[0].rows.forEach(([label], i) => {
      const tr = body.insertRow();
      const th = element("th", "", label);
      th.scope = "row";
      tr.append(th);
      for (const {rows} of dealColumns) {
        const [, value, detail] = rows[i];
        const td = tr.insertCell();
        td.textContent = value;
        if (detail && value !== "—") td.append(element("small", "", detail));
      }
    });
    comparisonWrap.append(comparison);
    section.append(comparisonWrap);
  }

  function watchKey(watch) {
    if (watch.type === "project") return "project:" + watch.id;
    return [watch.type, watch.sector || "", data.normalize(watch.name)].join(":");
  }
  function hasWatch(watch) { return watches.some(item => watchKey(item) === watchKey(watch)); }
  function toggleWatch(watch) {
    if (!watch.name.trim()) return;
    watches = storageArray("watch").filter(item => item && typeof item.name === "string");
    if (hasWatch(watch)) watches = watches.filter(item => watchKey(item) !== watchKey(watch));
    else watches = [...watches, watch].slice(-100);
    save("watch", watches);
    syncInspectorButtons();
  }
  function isFollowed(item) {
    const deal = records[item.sector]?.find(row => row.name === item.name);
    return watches.some(watch => {
      if (watch.type === "deal") return watch.sector === item.sector && watch.name === item.name;
      const query = data.normalize(watch.name);
      if (watch.type === "project") return watch.id === item.projectId ||
        projects.some(project => project.id === watch.id && project.links.some(link => link.sector === item.sector && link.deal === item.name));
      if (item.projectId) {
        const project = projects.find(entry => entry.id === item.projectId);
        if (!project || !query) return false;
        return watch.type === "company"
          ? project.roles.some(role => data.normalize(role.name).includes(query))
          : data.normalize(project.name + " " + project.location).includes(query);
      }
      if (!query || !deal) return false;
      if (watch.type === "company") return deal.companies.some(company => data.normalize(company).includes(query));
      return data.normalize(deal.site).includes(query);
    });
  }

  function events() {
    const seen = new Set();
    return [...history, ...visitChanges, ...(atlas?.changes(projects) || [])].sort((a, b) => b.time.localeCompare(a.time)).filter(item => {
      const key = JSON.stringify([item.sector, item.name, item.kind, item.changes]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  function renderInbox() {
    section.append(element("p", "research-caption", "Dataset changes, project milestones, and announcements. Visits and follows are saved in this browser."));
    const filters = element("div", "research-inline");
    for (const [text, checked, change] of [
      ["Following", followOnly, value => { followOnly = value; }],
      ["Field changes", updatesOnly, value => { updatesOnly = value; }],
      ["Since last visit", recentOnly, value => { recentOnly = value; }]
    ]) {
      const label = element("label", "research-checkbox");
      const check = element("input");
      check.type = "checkbox";
      check.checked = checked;
      check.addEventListener("change", () => { change(check.checked); populate(); });
      label.append(check, text);
      filters.append(label);
    }
    const follow = element("form", "research-form");
    const kind = element("select", "research-input");
    kind.setAttribute("aria-label", "Follow by");
    kind.add(new Option("Company", "company")); kind.add(new Option("Site", "site"));
    const target = element("input", "research-input");
    target.placeholder = "Company or site name";
    target.required = true;
    target.maxLength = 120;
    target.setAttribute("aria-label", "Company or site to follow");
    const submit = element("button", "research-button", "Follow");
    follow.append(kind, target, submit);
    const followed = element("div", "research-inline research-follows");
    const list = element("ol", "research-events");
    section.append(filters, follow, followed, list);

    function populate() {
      followed.replaceChildren(...watches.map(watch => {
        const item = button(watch.name + " ×", () => { toggleWatch(watch); populate(); }, "research-pill");
        item.setAttribute("aria-label", "Unfollow " + watch.name);
        return item;
      }));
      const changes = events();
      const recorded = new Set(changes.filter(item => item.kind === "Added").map(item => item.sector + "/" + item.name));
      const announcements = Object.values(records).flat().filter(r => r.date && !recorded.has(r.sector + "/" + r.name))
        .map(r => ({ ...r, kind: "Announced", time: r.date, changes: [] }));
      const visible = [...changes, ...announcements].sort((a,b) => b.time.localeCompare(a.time))
        .filter(item => (!followOnly || isFollowed(item)) && (!updatesOnly || item.kind === "Updated") && (!recentOnly || !lastVisit || item.time > lastVisit))
        .slice(0, 50);
      list.replaceChildren(...visible.map(item => {
        const entry = element("li", "research-event");
        const meta = element("div", "research-event-meta", [item.projectId ? "Projects" : data.sectors[item.sector], item.kind, item.time.slice(0, 10)].join(" · "));
        const name = button(item.name, () => item.projectId ? location.assign(atlas.projectUrl(item.projectId, item.phase, item.milestone)) :
          reveal(item.name, item.sector), "research-event-name");
        entry.append(meta, name);
        if (item.summary) entry.append(element("div", "research-project-event-summary", item.summary));
        if (item.changes.length) {
          const details = element("ul", "research-revisions");
          for (const change of item.changes) {
            const row = element("li");
            row.append(element("strong", "", change.label), element("del", "", change.from ?? "Undisclosed"),
              element("span", "research-revision-arrow", "→"), element("ins", "", change.to ?? "Undisclosed"));
            details.append(row);
          }
          entry.append(details);
        }
        const links = element("div", "research-inline");
        const link = sourceLink(item.url, item.priorUrl ? "Updated source" : "Source");
        if (item.priorUrl) {
          const prior = sourceLink(item.priorUrl, "Previous source");
          if (prior) links.append(prior);
        }
        if (link) links.append(link);
        if (/^[a-f0-9]{40}$/.test(item.revision || "")) {
          links.append(sourceLink("https://github.com/lawjilei/ai-comps/commit/" + item.revision, "Published revision"));
        }
        if (links.children.length) entry.append(links);
        return entry;
      }));
      if (!visible.length) list.append(element("li", "research-empty", inboxReady && indexReady && projectIndexReady ? "No changes match these filters." : "Loading changes…"));
    }
    follow.addEventListener("submit", event => {
      event.preventDefault();
      const watch = { type: kind.value, name: target.value.trim() };
      if (!hasWatch(watch)) toggleWatch(watch);
      target.value = "";
      populate();
    });
    refreshInbox = populate;
    populate();
  }

  const columnKey = "columns:" + sector;
  const preference = read(columnKey, {});
  let layouts = Array.isArray(preference.layouts) ? preference.layouts.filter(layout =>
    typeof layout.name === "string" && Array.isArray(layout.columns)) : [];
  let activeLayout = layouts.find(item => item.name === preference.active) || null;
  const columnStyle = element("style");
  document.head.append(columnStyle);
  const columnHead = () => Array.from(table.tHead?.rows[0]?.cells || []);
  const applyLayout = () => {
    const hidden = activeLayout ? columnHead().map((th, i) => ({ key: th.dataset.k, i })).filter(item =>
      item.i > 0 && !activeLayout.columns.includes(item.key)) : [];
    columnStyle.textContent = hidden.length ? hidden.map(item => "#dealTable tr > :nth-child(" + (item.i + 1) + ")").join(",") + "{display:none}" : "";
    table.dataset.columnLayout = activeLayout?.name || "";
    window.dispatchEvent(new Event("dealcolumnlayout"));
    toolButtons.get("columns").title = activeLayout ? "Active layout: " + activeLayout.name : "Default column layout";
  };
  function saveLayouts() {
    save(columnKey, { layouts, active: activeLayout?.name || "" });
    applyLayout();
  }
  function renderColumns() {
    const form = element("form", "research-layout");
    const current = element("select", "research-input");
    current.setAttribute("aria-label", "Saved column layout");
    current.add(new Option("Default columns", ""));
    for (const layout of layouts) current.add(new Option(layout.name, layout.name));
    current.value = activeLayout?.name || "";
    current.addEventListener("change", () => {
      activeLayout = layouts.find(item => item.name === current.value) || null;
      saveLayouts();
      render();
    });
    const setup = element("div", "research-form");
    const remove = button("Delete layout", () => {
      if (!activeLayout) return;
      layouts = layouts.filter(item => item !== activeLayout);
      activeLayout = null;
      saveLayouts();
      render();
    });
    remove.disabled = !activeLayout;
    setup.append(current, remove);

    const name = element("input", "research-input");
    name.required = true;
    name.maxLength = 50;
    name.placeholder = "Layout name";
    name.setAttribute("aria-label", "Column layout name");
    name.value = activeLayout?.name || "";
    const submit = element("button", "research-button", "Save & apply");
    const footer = element("div", "research-form");
    footer.append(name, submit);

    const checks = element("fieldset", "research-column-checks");
    checks.append(element("legend", "", "Visible columns"));
    const chosen = activeLayout?.columns;
    columnHead().forEach((th, index) => {
      const label = element("label", "research-checkbox");
      const check = element("input");
      check.type = "checkbox";
      check.value = th.dataset.k;
      check.checked = index === 0 || !chosen || chosen.includes(check.value);
      check.disabled = index === 0;
      const text = th.childNodes[0]?.textContent.trim() || th.textContent.trim();
      label.append(check, text.replace(/\s+[▲▼↑↓]$/, ""));
      checks.append(label);
    });
    form.append(setup, checks, footer);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const title = name.value.trim();
      if (!title) return;
      const columns = Array.from(checks.querySelectorAll("input:checked"), check => check.value);
      activeLayout = { name: title, columns };
      layouts = [...layouts.filter(item => item.name !== title), activeLayout];
      saveLayouts();
      message.textContent = "Applied " + title + " column layout";
      render();
    });
    section.append(element("p", "research-caption", "Save a set of visible columns for this dashboard. The Deal column stays available."), form);
  }

  function syncInspectorButtons() {
    if (!inspected) return;
    const follow = inspector.querySelector(".research-inspector-follow");
    if (follow) {
      const enabled = hasWatch({type: "deal", sector, name: inspected.n || inspected.deal});
      follow.textContent = enabled ? "Unfollow deal" : "Follow deal";
      follow.setAttribute("aria-pressed", String(enabled));
    }
    syncCompare();
  }

  function addEvidence(container, deal, row) {
    const details = element("details", "research-evidence");
    const summary = element("summary", "", "Evidence");
    summary.setAttribute("aria-label", "Evidence for " + row[0]);
    details.append(summary);
    details.addEventListener("toggle", () => {
      if (!details.open || details.children.length > 1) return;
      const proof = data.evidence(sector, profile, deal, row);
      const body = element("div", "research-evidence-body");
      body.append(element("strong", "", row[0] + " · " + proof.shown));
      if (quality[proof.quality]) body.append(element("p", "research-caption", quality[proof.quality]));
      if (proof.basis) body.append(element("p", "", proof.basis));
      if (proof.formula) {
        body.append(element("h5", "", "Formula"), element("p", "research-formula", proof.formula));
      }
      if (proof.inputs.length) {
        const inputs = element("dl", "research-inputs");
        for (const [name, value] of proof.inputs) inputs.append(element("dt", "", name), element("dd", "", value));
        body.append(inputs);
      }
      if (proof.note) body.append(element("p", "", proof.note));
      const quote = data.excerpt(deal, row[0]);
      if (quote) body.append(element("h5", "", "Source excerpt"), element("blockquote", "", quote.text), sourceLink(quote.url, quote.label));
      const notes = (profile.notes(deal) || []).filter(Boolean);
      if (notes.length) body.append(element("h5", "", "Research notes"), ...notes.map(note => element("p", "", note)));
      const sources = (profile.sources(deal) || []).flatMap(item => sourceLink(item.url, item.label) || []);
      if (sources.length) body.append(element("h5", "", "Source documents"), ...sources);
      details.append(body);
    });
    container.append(details);
  }

  function enhanceInspector(deal) {
    inspected = deal;
    const name = deal.n || deal.deal;
    if (returnToRow && returnToRow.name !== name) returnToRow = null;
    const actions = element("div", "research-inline research-inspector-tools");
    const compare = button("Add to comparison", () => toggleCompare(name));
    compare.classList.add("research-inspector-compare");
    compare.dataset.deal = name;
    const follow = button("Follow deal", () => toggleWatch({ type: "deal", sector, name }));
    follow.classList.add("research-inspector-follow");
    actions.append(compare, follow);
    inspector.prepend(actions);
    syncInspectorProjects();
    const lead = profile.lead?.(deal);
    window.companyLogos?.replaceMonogram(document.querySelector("#uxInspL > .mono"), lead?.name, "lead");
    const rows = new Map(profile.sections(deal).flatMap(section => section.rows).map(row => [row[0], row]));
    for (const title of inspector.querySelectorAll(".secs section > dl > dt")) {
      const row = rows.get(title.textContent);
      if (row?.[4] === "org") {
        const monogram = title.nextElementSibling?.querySelector(".orgv > .mono");
        window.companyLogos?.replaceMonogram(monogram, row[1]);
      }
      if (!row || !data.usable(row[1]) || (!row[2] && !row[3] && !data.excerpt(deal, row[0]))) continue;
      addEvidence(title.nextElementSibling, deal, row);
    }
    syncInspectorButtons();
  }

  function syncInspectorProjects() {
    if (!atlas || !inspected) return;
    const actions = inspector.querySelector(".research-inspector-tools");
    if (projectContext && actions && !actions.querySelector(".research-project-return")) actions.prepend(projectReturnLink());
    inspector.querySelector(".research-project-links")?.remove();
    const related = atlas.related(projects, sector, inspected.n || inspected.deal);
    if (!related.length) return;
    const block = element("nav", "research-project-links");
    block.setAttribute("aria-label", "Related projects");
    for (const { project, link } of related) {
      const anchor = element("a", "research-project-chip");
      anchor.href = atlas.projectUrl(project.id, link.phase);
      anchor.append(element("span", "", "View project"), element("strong", "", project.name + " ↗"));
      const watch = atlas.target(project, link.phase);
      const next = watch ? atlas.dateLabel(watch) + " target · " + watch.title : link.scope + " link";
      anchor.append(element("small", "", next));
      block.append(anchor);
      const evidence = window.campusEvidence.render(project, link.phase);
      if (evidence) {
        const details = element("details", "research-campus-evidence");
        details.append(element("summary", "", "Site intelligence"), evidence);
        block.append(details);
      }
    }
    inspector.querySelector(".research-inspector-tools")?.after(block);
  }

  function tableButton(name) {
    return Array.from(table.querySelectorAll(".deal-name")).find(entry => entry.textContent.trim() === name);
  }
  function captureRow(node) {
    if (!node) return;
    returnToRow = { name: node.textContent.trim(), top: tableWrap.scrollTop, left: tableWrap.scrollLeft };
  }
  table.addEventListener("click", event => {
    const compare = event.target.closest(".research-table-compare");
    if (compare) {
      event.stopPropagation();
      toggleCompare(compare.dataset.deal);
      return;
    }
    if (event.target.closest("a")) return;
    captureRow(event.target.closest("tbody tr")?.querySelector(".deal-name"));
  }, true);
  new MutationObserver(syncCompare).observe(table.tBodies[0], { childList: true });
  table.addEventListener("keydown", event => {
    const current = event.target.closest(".deal-name");
    if (!current || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    const row = current.closest("tr");
    const next = (event.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling)?.querySelector(".deal-name");
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    const bounds = tableWrap.getBoundingClientRect();
    const target = next.getBoundingClientRect();
    const visibleTop = bounds.top + table.tHead.getBoundingClientRect().height;
    if (target.top < visibleTop) tableWrap.scrollTop -= visibleTop - target.top + 2;
    if (target.bottom > bounds.bottom) tableWrap.scrollTop += target.bottom - bounds.bottom + 2;
  });
  document.addEventListener("deal-inspected", event => enhanceInspector(event.detail));
  for (const event of ["skinchange", "densityhandover"]) window.addEventListener(event, syncInspectorProjects);
  window.addEventListener("storage", event => {
    if (event.key !== atlas?.watchKey) return;
    watches = storageArray("watch").filter(item => item && typeof item.name === "string");
    syncInspectorButtons();
    refreshInbox?.();
  });
  document.addEventListener("deal-inspector-closed", () => {
    if (!returnToRow) return;
    const { name, top, left } = returnToRow;
    returnToRow = null;
    tableButton(name)?.focus({ preventScroll: true });
    tableWrap.scrollTop = top;
    tableWrap.scrollLeft = left;
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest("input, select, textarea, [contenteditable], dialog") ||
      document.querySelector("dialog[open], .panel-max")) return;
    event.preventDefault();
    open("find", document.activeElement);
  });

  applyLayout();
  syncCompare();
  const initial = queryParams.get("deal");
  if (initial && names.has(initial)) profile.selectDeal(initial);
  else {
    const current = names.get(document.getElementById("uxInspT")?.textContent);
    if (current) enhanceInspector(current);
  }

  const allowedSectors = access ? access.content.split(",").filter(id => Object.hasOwn(data.sectors, id)) : Object.keys(data.sectors);
  Promise.allSettled(allowedSectors.map(loadSector)).then(result => {
    partialIndex = result.some(item => item.status === "rejected");
    indexReady = true;
    recordChanges();
    refreshFind?.();
    refreshInbox?.();
  });
  fetch(new URL("../assets/research-history.json", location.href), { cache: "no-cache" }).then(response =>
    response.ok ? response.json() : []).then(result => { if (Array.isArray(result)) history = result; }).catch(() => {}).finally(() => {
    inboxReady = true;
    refreshInbox?.();
  });
  if (permittedProjects) atlas?.load().then(result => { projects = result.projects; }).catch(() => {}).finally(() => {
    projectIndexReady = true;
    installProjectContext();
    syncInspectorProjects();
    refreshFind?.();
    refreshInbox?.();
    refreshSite?.();
  });
})();
