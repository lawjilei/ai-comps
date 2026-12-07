(() => {
  const dashboards = [
    ["colo", "Colo Comps KPI Visualizer", "Data center lease comps", "https://claude.ai/artifact/Sy4iPyj96gX82BnbjvZ4ym"],
    ["neocloud", "Neocloud Comps KPI Visualizer", "GPU cloud contract comps", "https://claude.ai/artifact/HPRhLH2XgraqEPLCQprVP3"],
    ["btm-power", "BTM Power Comps KPI Visualizer", "Behind-the-meter power deal comps", "https://claude.ai/artifact/WtpVZCMBnhqcUyRmytaQ4i"],
    ["projects", "Projects", "Campus timelines across shell, compute and power"]
  ];
  const access = document.querySelector('meta[name="hlj-grants"]');
  const grants = access ? access.content.split(',') : null;
  const isLocal = grants || /(?:^|\.)(?:github\.io|preview\.chatgpt\.site)$/.test(location.hostname)
    || ["localhost", "127.0.0.1"].includes(location.hostname);

  window.populateDashboardSwitcher = (menu, active) => {
    const label = document.createElement("div");
    label.className = "lbl";
    label.textContent = "Switch dashboard";
    const links = dashboards.filter(([id]) => !grants || grants.includes(id)).map(([id, title, description, artifact]) => {
      const link = document.createElement("a");
      link.dataset.route = id;
      link.dataset.local = "../" + id + "/";
      link.dataset.default = !isLocal && artifact ? artifact : link.dataset.local;
      link.href = link.dataset.default;
      if (id === active) {
        link.className = "current";
        link.setAttribute("aria-current", "page");
      }
      const subtitle = document.createElement("small");
      subtitle.textContent = description;
      link.append(title, subtitle);
      return link;
    });
    menu.replaceChildren(label, ...links);
  };
})();
