// Validate curated project links against the datasets used by the research tools.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { asOf, projects } = require("../projects/records.json");

global.window = {};
require("../assets/research-data.js");
require("../assets/project-schedule.js");
const { workstreams, timing } = window.projectSchedule;
const { sectors, readPage } = window.dealResearchData;
const dealNames = Object.fromEntries(Object.keys(sectors).map(sector => [
  sector,
  new Set(readPage(sector, readFileSync(resolve(__dirname, "../", sector, "index.html"), "utf8")).map(deal => deal.name))
]));
const tracks = new Set(["shell", "compute", "power"]);
const statuses = new Set(["achieved", "announced", "target", "cancelled", "conditional", "reported"]);
const approvalStatuses = new Set(["approved", "pending", "conditional", "appealed", "denied", "withdrawn"]);
const utilityStatuses = new Set(["contracted", "approved", "target", "operating", "reported", "proposed"]);
const sitePrecision = new Set(["permit", "campus", "area"]);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isDate = value => {
  const timestamp = Date.parse(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(value + "T");
};

function unique(items, label) {
  const ids = new Set(items.map(item => item.id));
  assert.equal(ids.size, items.length, label + " must be unique");
  assert([...ids].every(id => slug.test(id)), label + " require URL-safe IDs");
  return ids;
}

assert(isDate(asOf), "Invalid catalog evidence date");
unique(projects, "Projects");
for (const project of projects) {
  const phases = unique(project.phases, project.id + " phases");
  const milestones = unique(project.milestones, project.id + " milestones");
  const linked = new Set(project.links.map(link => link.deal));
  for (const [label, url] of Object.values(project.sources)) {
    assert(label && new URL(url).protocol === "https:", project.id + " needs labeled HTTPS evidence");
  }
  for (const item of [...project.roles, ...project.metrics, ...project.milestones, ...project.links]) {
    assert(Object.hasOwn(project.sources, item.source), project.id + " has an unknown evidence reference");
    if (item.track) assert(tracks.has(item.track), project.id + " has an unknown track");
    if (item.phase) assert(phases.has(item.phase), project.id + " has an unknown phase");
  }
  for (const item of [project.siting, ...(project.permits || []), ...(project.utilities || []), ...(project.water || [])].filter(Boolean)) {
    assert(Object.hasOwn(project.sources, item.source), project.id + " needs site evidence");
    if (item.phase) assert(phases.has(item.phase), project.id + " has an unknown site evidence phase");
  }
  if (project.siting) assert(sitePrecision.has(project.siting.precision), project.id + " needs location precision");
  if (project.siting?.coordinates) {
    const [lat, lon] = project.siting.coordinates;
    assert(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180,
      project.id + " has invalid site coordinates");
  }
  for (const permit of project.permits || []) {
    assert(permit.name && permit.authority && approvalStatuses.has(permit.status), project.id + " has an invalid permit");
    if (permit.date) assert(isDate(permit.date), project.id + " has an invalid permit date");
    if (permit.next) assert(isDate(permit.next.date) && permit.next.what, project.id + " has an invalid next permit milestone");
  }
  for (const utility of project.utilities || []) {
    assert(utility.name && utility.basis && utilityStatuses.has(utility.status), project.id + " has an invalid utility record");
  }
  for (const item of project.water || []) {
    assert(item.name && item.basis, project.id + " has an incomplete water disclosure");
  }
  for (const link of project.links) {
    assert(dealNames[link.sector]?.has(link.deal), project.id + " references unknown deal " + link.deal);
    assert(link.scope === "Phase" ? phases.has(link.phase) : link.scope === "Campus" && !link.phase,
      project.id + " needs a campus or phase scope");
  }
  const capacityKeys = new Set();
  for (const point of project.capacityStages || []) {
    const key = point.phase + ":" + point.stage;
    assert(!capacityKeys.has(key), "Duplicate phase capacity for " + project.id + " " + key);
    capacityKeys.add(key);
    assert(phases.has(point.phase) && ["contracted","utility","energized","live"].includes(point.stage),
      "Invalid phase capacity for " + project.id);
    assert(Number.isFinite(point.mw) && point.mw >= 0 && point.basis && Object.hasOwn(project.sources, point.source),
      "Uncited phase capacity for " + project.id);
  }
  for (const event of project.milestones) {
    assert(statuses.has(event.status) && isDate(event.date) && phases.has(event.phase), "Invalid milestone " + event.id);
    assert(Object.hasOwn(workstreams, event.workstream), project.id + " has an unknown workstream for " + event.id);
    if (event.endDate) assert(isDate(event.endDate) && event.endDate >= event.date, "Invalid work window for " + event.id);
    const { from, to } = timing(event);
    assert(Number.isFinite(from) && Number.isFinite(to) && to >= from, "Invalid Gantt position for " + event.id);
    if (event.reported) assert(isDate(event.reported) && event.reported >= event.date, "Invalid disclosure date " + event.id);
    for (const attribution of [event.owner, event.blocker].filter(Boolean)) {
      assert(Object.hasOwn(project.sources, attribution.source), "Uncited gate information for " + event.id);
    }
    if (event.scheduleHistory?.length) {
      assert(isDate(event.revisedOn) && event.revisedOn <= asOf, "Invalid schedule revision date for " + event.id);
      for (const prior of event.scheduleHistory) {
        assert(isDate(prior.date) && prior.note && Object.hasOwn(project.sources, prior.source),
          "Uncited prior schedule for " + event.id);
        assert(Number.isFinite(timing(prior).from), "Invalid prior Gantt position for " + event.id);
      }
    }
    if (event.deal) assert(linked.has(event.deal), event.id + " needs an explicit deal link");
    if (event.requires) {
      assert(milestones.has(event.requires) && event.requires !== event.id, "Invalid dependency for " + event.id);
      const visited = new Set([event.id]);
      let prerequisite = event.requires;
      while (prerequisite) {
        assert(!visited.has(prerequisite), "Circular dependency for " + event.id);
        visited.add(prerequisite);
        prerequisite = project.milestones.find(item => item.id === prerequisite)?.requires;
      }
    }
  }
  for (const { phase, milestone } of project.operations) {
    assert(phases.has(phase), project.id + " has an invalid operations phase");
    if (milestone) assert(project.milestones.some(event => event.id === milestone && event.phase === phase),
      project.id + " has an invalid operations link");
  }
  if (project.watch) assert(project.milestones.some(event => event.id === project.watch && event.status === "target"));
  for (const phase of project.phases) {
    if (phase.watch) assert(project.milestones.some(event => event.id === phase.watch && event.phase === phase.id && event.status === "target"));
  }
}
console.log(projects.length + " projects with valid deal links, phase references, dates, workstreams, capacity, and schedule evidence.");
