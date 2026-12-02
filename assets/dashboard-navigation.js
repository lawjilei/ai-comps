(() => {
  const header = document.querySelector(".top header");
  const titles = header?.querySelectorAll(".nav-menu a");
  const workspace = document.querySelector(".scroll");
  const charts = workspace?.querySelector(".charts");
  const deals = document.getElementById("bottom");
  if (!header || !titles?.length || !charts || !deals) return;

  const sectors = { colo: "Colocation", neocloud: "Neocloud", "btm-power": "BTM Power" };
  const brand = document.createElement("div");
  brand.className = "terminal-brand";
  brand.innerHTML = '<img src="../assets/terminal-mark.svg" alt="" width="31" height="31">' +
    '<strong>HLJ Capital Advisors</strong>';

  const modules = document.createElement("nav");
  modules.className = "terminal-sectors";
  modules.setAttribute("aria-label", "Infrastructure sectors");

  const links = Array.from(titles, source => {
    const link = document.createElement("a");
    const sector = source.dataset.local?.split("/").filter(Boolean).pop();
    link.textContent = sectors[sector] || source.firstChild.textContent;
    if (source.hasAttribute("aria-current")) link.setAttribute("aria-current", "page");
    modules.append(link);
    return [link, source];
  });
  function syncLinks() {
    for (const [link, source] of links) link.href = source.href;
  }
  syncLinks();
  window.addEventListener("skinchange", syncLinks);
  window.addEventListener("densityhandover", syncLinks);
  header.prepend(brand);
  header.querySelector(".nav").after(modules);

  const rail = document.createElement("nav");
  rail.className = "dashboard-rail";
  rail.setAttribute("aria-label", "Dashboard sections");

  function addHeading(label) {
    const heading = document.createElement("div");
    heading.className = "dashboard-rail-heading";
    heading.textContent = label;
    rail.append(heading);
    return heading;
  }

  function addJump(label, target, pane = target, prepare) {
    if (!target) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dashboard-rail-jump";
    button.textContent = label;
    button.addEventListener("click", () => {
      if (prepare) prepare();
      target.setAttribute("tabindex", "-1");
      pane.scrollIntoView({ block: "start" });
      target.focus({ preventScroll: true });
    });
    rail.append(button);
  }

  addHeading("Workspace");
  addJump("Deal map", document.getElementById("mapBox")?.closest(".panel")?.querySelector("h2"));
  addJump("Deals table", deals.querySelector(".bottom-bar h2"), deals, () => {
    if (deals.dataset.state === "collapsed") deals.querySelector('[data-state="expanded"]')?.click();
  });
  addHeading("Chart panels");
  charts.querySelectorAll(".panel:has(canvas) > h2").forEach(title => {
    const label = Array.from(title.childNodes, node => node.nodeType === Node.TEXT_NODE ? node.textContent : "").join("").trim();
    if (label) addJump(label, title);
  });
  const dealRows = deals.querySelector("tbody");
  if (dealRows) {
    const heading = addHeading("Deals in view");
    const shortcuts = document.createElement("div");
    shortcuts.className = "dashboard-deal-shortcuts";
    rail.append(shortcuts);

    function updateDeals() {
      const buttons = Array.from(dealRows.rows).slice(0, 3).flatMap(row => {
        const name = row.querySelector(".deal-link")?.textContent.trim() || row.cells[0]?.textContent.trim();
        if (!name || row.classList.contains("empty") || row.cells.length < 2) return [];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dashboard-rail-jump dashboard-rail-deal";
        button.textContent = name;
        button.title = name;
        button.addEventListener("click", () => row.click());
        return [button];
      });
      if (buttons.length) shortcuts.replaceChildren(...buttons);
      else shortcuts.textContent = "No matching deals";
    }
    new MutationObserver(updateDeals).observe(dealRows, { childList: true });
    updateDeals();
    if (window.mountTerminalDealRail?.(rail, dealRows)) {
      heading.classList.add("deal-rail-fallback");
      shortcuts.classList.add("deal-rail-fallback");
    }
  }
  const frame = document.createElement("div");
  frame.className = "dashboard-workspace";
  workspace.before(frame);
  frame.append(rail, workspace);

  document.addEventListener("keydown", event => {
    if (document.documentElement.dataset.skin !== "term1" || event.key !== "/" ||
        event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest("input, select, textarea, [contenteditable], dialog") ||
        document.querySelector("dialog[open], .panel-max, #uxInsp.open")) return;
    const search = document.getElementById("q");
    if (!search?.getClientRects().length) return;
    event.preventDefault();
    search.focus();
  });
})();
