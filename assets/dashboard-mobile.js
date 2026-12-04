(() => {
  const entity = document.body.dataset.dashboardEntity;
  const width = matchMedia("(max-width: 680px)");
  const filters = document.querySelector(".top .filters");
  const display = document.querySelector(".top .hdr-tools");
  const charts = document.querySelector(".scroll");
  const deals = document.getElementById("bottom");
  if (!filters || !display || !charts || !deals || !window.HTMLDialogElement?.prototype.showModal) return;

  const desktop = document.createElement("nav");
  desktop.className = "dashboard-desktop-controls";
  desktop.setAttribute("aria-label", "Dashboard controls");
  desktop.innerHTML = `
    <a class="dashboard-index-link" href="../">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3.5 11 8.5-7 8.5 7M6 10v9.5h12V10m-8 9.5v-5h4v5"/></svg>Index
    </a>
    <button type="button" aria-haspopup="dialog" aria-controls="forge2-mobile-sheet">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4M9 16v4"/></svg>Display settings
    </button>`;
  display.after(desktop);

  const toolbar = document.createElement("nav");
  toolbar.className = "forge2-mobile-toolbar";
  toolbar.setAttribute("aria-label", "Dashboard controls");
  toolbar.innerHTML = `
    <a class="dashboard-index-link" href="../">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3.5 11 8.5-7 8.5 7M6 10v9.5h12V10m-8 9.5v-5h4v5"/></svg>Index
    </a>
    <button type="button" data-action="charts">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16h16M8 15l4-5 4 2 4-6"/></svg>Charts
    </button>
    <button type="button" data-action="deals">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M4 14h16M10 10v9"/></svg>Deals
    </button>
    <button type="button" data-action="filters" aria-haspopup="dialog" aria-controls="forge2-mobile-sheet">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16l-6 7v5l-4 2v-7z"/></svg>Filters
    </button>
    <button type="button" data-action="display" aria-haspopup="dialog" aria-controls="forge2-mobile-sheet">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><path d="M9 4v4m6 2v4M9 16v4"/></svg>Display
    </button>`;

  if (entity) toolbar.querySelector('[data-action="deals"]').lastChild.textContent = entity;

  const indexLinks = [desktop.querySelector(".dashboard-index-link"), toolbar.querySelector(".dashboard-index-link")];
  function updateIndex() {
    const skin = document.documentElement.dataset.skin;
    const href = skin ? "../#v-" + skin + "-standard" : "../";
    for (const link of indexLinks) link.href = href;
  }

  const sheet = document.createElement("dialog");
  sheet.id = "forge2-mobile-sheet";
  sheet.className = "forge2-mobile-sheet";
  sheet.setAttribute("aria-labelledby", "forge2-sheet-title");
  sheet.innerHTML = `
    <div class="forge2-sheet-heading">
      <h2 id="forge2-sheet-title"></h2>
      <form method="dialog"><button type="submit" autofocus>Done</button></form>
    </div>
    <div class="forge2-sheet-controls"></div>`;

  const title = sheet.querySelector("h2");
  const slot = sheet.querySelector(".forge2-sheet-controls");
  let mounted;
  let placeholder;

  function restoreControls() {
    if (placeholder) placeholder.replaceWith(mounted);
    mounted = null;
    placeholder = null;
  }

  function sync() {
    const active = width.matches;
    document.body.toggleAttribute("data-forge2-mobile", active);
    if (sheet.open) {
      sheet.close();
      restoreControls();
    }
  }

  function openControls(action) {
    mounted = action === "filters" ? filters : display;
    placeholder = document.createComment("Dashboard control position");
    mounted.before(placeholder);
    slot.append(mounted);
    title.textContent = action === "filters" ? (entity ? entity.replace(/s$/, "") : "Deal") + " filters" : "Display settings";
    sheet.showModal();
  }

  desktop.querySelector("button").addEventListener("click", () => openControls("display"));
  toolbar.addEventListener("click", event => {
    const action = event.target.closest("button")?.dataset.action;
    switch (action) {
      case "charts":
        charts.scrollIntoView({ block: "start" });
        break;
      case "deals":
        if (deals.dataset.state === "collapsed") deals.querySelector('[data-state="expanded"]')?.click();
        deals.scrollIntoView({ block: "start" });
        break;
      case "filters":
      case "display":
        openControls(action);
        break;
    }
  });

  sheet.addEventListener("keydown", event => {
    if (event.key === "Escape") event.stopPropagation();
  });
  sheet.addEventListener("close", restoreControls);
  document.body.append(toolbar, sheet);
  document.body.setAttribute("data-dashboard-controls", "");
  width.addEventListener("change", sync);
  window.addEventListener("skinchange", updateIndex);
  updateIndex();
  sync();
})();
