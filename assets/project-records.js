(() => {
  const base = new URL("../", document.currentScript.src);
  const skins = {
    dark1: "Dark 1", dark2: "Dark 2", light1: "Light", term1: "Terminal Dark 1",
    term2: "Terminal Dark 2", ember1: "Ember Forge 1", ember2: "Ember Forge 2",
    ember3: "Ember Forge 3", terran1: "SC Terran 1", hookem1: "Hookem Horns 1"
  };
  const sectors = { colo: "Colocation", neocloud: "Neocloud", "btm-power": "BTM Power" };
  const tracks = { shell: "Shell", compute: "Compute", power: "Power" };
  const statuses = {
    achieved: "Achieved", announced: "Announced", target: "Target", cancelled: "Cancelled", conditional: "Conditional", reported: "Reported"
  };
  const sitePrecision = { permit: "Documented site", campus: "Campus location", area: "Approximate area" };
  const approvalStatuses = { approved: "Approved", pending: "Pending", conditional: "Conditional", appealed: "Under appeal", denied: "Denied", withdrawn: "Withdrawn" };
  const utilityStatuses = { contracted: "Contracted", approved: "Approved", target: "Target", operating: "Operating", reported: "Reported", proposed: "Proposed" };
  const coverage = {
    all: "All linked projects", approvals: "Open approvals", targets: "Published targets",
    utilities: "Power disclosures", water: "Water disclosures"
  };
  const viewer = document.querySelector('meta[name="hlj-viewer"]')?.content;
  const watchKey = viewer ? "aiComps:access:" + viewer + ":research:watch" : "aiComps:research:watch";
  const clean = value => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const tokens = value => clean(value).split(" ").filter(Boolean);
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
  };
  const currentSkin = () => document.documentElement.dataset.skin || "dark1";
  const currentDensity = () => document.body.dataset.density || "standard";
  const themeHash = (skin = currentSkin(), density = currentDensity()) => "v-" + skin + "-" + density;
  const themeFromUrl = () => {
    const carried = /^#v-([a-z0-9]+)-(compact|standard|expanded)$/.exec(location.hash);
    const stored = storage.get("aiComps:skin");
    return {
      skin: Object.hasOwn(skins, carried?.[1]) ? carried[1] : Object.hasOwn(skins, stored) ? stored : "dark1",
      density: carried?.[2] || storage.get("aiComps:density") || "standard"
    };
  };
  const urlFor = (page, params = {}, density = currentDensity()) => {
    const url = new URL(page ? page + "/" : "./", base);
    for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
    url.hash = themeHash(currentSkin(), density);
    return url.href;
  };
  const projectUrl = (id, phase, milestone) => urlFor("projects", { project: id, phase, event: milestone });
  const dealUrl = (sector, deal) => urlFor(sector, { deal });
  const compUrl = (project, sector, deal) => urlFor(sector, { fromProject: project, deal });
  const returnUrl = project => urlFor("projects", { project, resume: "1" });
  const matches = (project, query) => {
    const search = clean([
      project.name, project.location, ...project.aliases,
      ...project.roles.map(role => role.name),
      ...project.links.map(link => link.deal),
      ...(project.permits || []).flatMap(permit => [permit.name, permit.authority, permit.docket]),
      ...(project.utilities || []).flatMap(utility => [utility.name, utility.party])
    ].join(" "));
    return tokens(query).every(word => search.includes(word));
  };

  let catalogRequest;
  function load() {
    if (!catalogRequest) {
      catalogRequest = fetch(new URL("projects/records.json", base), { cache: "no-cache" })
        .then(response => {
          if (!response.ok) throw new Error("Project records unavailable");
          return response.json();
        }).catch(error => { catalogRequest = null; throw error; });
    }
    return catalogRequest;
  }
  function readWatches() {
    try {
      const list = JSON.parse(storage.get(watchKey));
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }
  const follows = id => readWatches().some(item => item?.type === "project" && item.id === id);
  function toggleFollow(project) {
    const watches = readWatches().filter(Boolean);
    const next = follows(project.id)
      ? watches.filter(item => item.type !== "project" || item.id !== project.id)
      : [...watches, { type: "project", id: project.id, name: project.name }].slice(-100);
    return storage.set(watchKey, JSON.stringify(next));
  }
  function related(projects, sector, deal) {
    return projects.flatMap(project => project.links.filter(link => link.sector === sector && link.deal === deal)
      .map(link => ({ project, link })));
  }
  const target = (project, phase) => project.milestones.find(item => item.id === (phase ? project.phases.find(p => p.id === phase)?.watch : project.watch));
  const dateLabel = ({ date, when }) => when || new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "short", day: "numeric", timeZone: "UTC"
  }).format(new Date(date + "T00:00:00Z"));
  const inScope = (items = [], phase) => items.filter(item => !phase || !item.phase || item.phase === phase);
  const approvals = (project, phase) => inScope(project.permits, phase);
  function hasCoverage(project, filter, phase) {
    if (filter === "approvals") return approvals(project, phase).some(permit => ["pending", "conditional", "appealed"].includes(permit.status));
    if (filter === "utilities") return inScope(project.utilities, phase).length > 0;
    if (filter === "water") return inScope(project.water, phase).length > 0;
    if (filter === "targets") return project.milestones.some(event => event.status === "target" && (!phase || event.phase === phase));
    return true;
  }

  function changes(projects) {
    return projects.flatMap(project => project.milestones.flatMap(item => {
      const base = {
        sector: "projects", projectId: project.id, phase: item.phase, milestone: item.id,
        name: project.name, kind: "Updated", summary: item.title,
        url: project.sources[item.source][1]
      };
      const changes = [];
      if (item.revision) changes.push({
        ...base, time: item.reported || item.date,
        changes: [{ label: item.revision[0], from: item.revision[1], to: item.revision[2] }]
      });
      const prior = item.scheduleHistory?.at(-1);
      if (prior) changes.push({
        ...base, time: item.revisedOn,
        priorUrl: project.sources[prior.source][1],
        changes: [{ label: "Delivery schedule", from: dateLabel(prior), to: dateLabel(item) }]
      });
      return changes;
    }));
  }

  window.projectRecords = {
    skins, sectors, tracks, statuses, watchKey, storage, themeHash, themeFromUrl, urlFor,
    projectUrl, dealUrl, compUrl, returnUrl, load, matches, follows, toggleFollow, related, target, dateLabel, changes,
    sitePrecision, approvalStatuses, utilityStatuses, coverage, approvals, hasCoverage, inScope
  };
})();
