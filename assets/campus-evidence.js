(() => {
  const atlas = window.projectRecords;
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  function source(project, id) {
    const [label, url] = project.sources[id];
    const link = node("a", "campus-evidence-source", label + " ↗");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function group(label, items, render) {
    if (!items.length) return null;
    const section = node("section", "campus-evidence-group");
    const list = node("ul", "campus-evidence-list");
    list.append(...items.map(render));
    section.append(node("h3", "", label), list);
    return section;
  }

  function item(project, title, detail, meta, evidence, status, label) {
    const row = node("li", "campus-evidence-row");
    const head = node("div", "campus-evidence-head");
    head.append(node("strong", "", title));
    if (label) {
      const pill = node("span", "campus-evidence-status", label);
      pill.dataset.state = status;
      head.append(pill);
    }
    row.append(head);
    if (meta) row.append(node("p", "campus-evidence-meta", meta));
    if (detail) row.append(node("p", "", detail));
    row.append(source(project, evidence));
    return row;
  }

  function render(project, phase) {
    const root = node("div", "campus-evidence");
    const phaseName = id => project.phases.find(phase => phase.id === id)?.label;
    const siting = project.siting ? group("Site and footprint", [project.siting], entry => {
      const row = item(project, entry.location || project.location, entry.note, atlas.sitePrecision[entry.precision], entry.source);
      if (entry.coordinates) {
        const [lat, lon] = entry.coordinates;
        const map = node("a", "campus-evidence-source campus-map-link", "View documented location ↗");
        map.href = "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lon + "#map=14/" + lat + "/" + lon;
        map.target = "_blank";
        map.rel = "noopener noreferrer";
        row.append(map);
      }
      return row;
    }) : null;
    const permits = group("Permits and approvals", atlas.approvals(project, phase), entry =>
      item(project, entry.name, entry.note, [
        entry.authority, entry.docket, entry.date && atlas.dateLabel(entry), phaseName(entry.phase),
        entry.next && entry.next.what + " · " + atlas.dateLabel(entry.next)
      ].filter(Boolean).join(" · "), entry.source, entry.status, atlas.approvalStatuses[entry.status]));
    const utilities = group("Power and utility", atlas.inScope(project.utilities, phase), entry =>
      item(project, [entry.name, entry.value].filter(Boolean).join(" · "), entry.basis, [
        entry.party, phaseName(entry.phase), entry.when
      ].filter(Boolean).join(" · "), entry.source, entry.status, atlas.utilityStatuses[entry.status]));
    const water = group("Water and cooling", atlas.inScope(project.water, phase), entry =>
      item(project, [entry.name, entry.value].filter(Boolean).join(" · "), entry.basis, phaseName(entry.phase), entry.source));
    root.append(...[siting, permits, utilities, water].filter(Boolean));
    return root.childElementCount ? root : null;
  }

  window.campusEvidence = { render };
})();
