(() => {
  const limit = 50;
  const defaultLimit = 10;
  const icons = {
    pin: '<path d="M6 2h8l-2 3v3l3 3v1H5v-1l3-3V5L6 2Zm4 10v5"/>',
    unpin: '<path d="M9 2h5l-2 3v3l3 3v1h-2m-3 0H5v-1l3-3V6m2 6v5M3 3l14 14"/>',
    group: '<path d="M3 3h4v4H3zM3 11h4v4H3zM10 5h7m-7 8h7"/>',
    move: '<path d="M7 4h.01m6 0h.01M7 9h.01m6 0h.01M7 14h.01m6 0h.01" stroke-width="2.6"/>',
    close: '<path d="m5 5 10 10M15 5 5 15"/>'
  };

  function iconButton(action, label, tip = label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "deal-rail-icon";
    button.dataset.action = action;
    button.setAttribute("aria-label", label);
    button.title = tip;
    button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + icons[action] + '</svg>';
    return button;
  }

  function openDialog(title, content) {
    const dialog = document.createElement("dialog");
    dialog.className = "deal-rail-dialog";
    dialog.setAttribute("aria-label", title);
    dialog.innerHTML = '<header><h2>' + title + '</h2><form method="dialog"></form></header>' + content;
    const close = iconButton("close", "Close " + title.toLowerCase());
    close.type = "submit";
    dialog.querySelector("form").append(close);
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") event.stopPropagation();
    });
    document.body.append(dialog);
    return dialog;
  }

  window.mountTerminalDealRail = (rail, rows) => {
    const profile = window.UX_PAGE;
    const config = window.DEAL_RAIL;
    if (!profile?.selectDeal || !config || !window.HTMLDialogElement?.prototype.showModal) return false;
    const deals = new Map(profile.deals().map(deal => [deal.deal || deal.n, deal]));
    const lastTen = Array.from(deals, ([name, deal]) => ({ name, date: config.announced?.(deal) }))
      .filter(({ date }) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, defaultLimit).map(({ name }) => name);
    const storageKey = "aiComps:dealRail:" + PAGE_ID;
    const desktop = matchMedia("(min-width: 1120px) and (hover: hover)");
    const active = () => document.documentElement.dataset.skin === "term1";
    const groupOptions = Object.keys(config.groups);

    function readPreferences() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        return {
          pins: Array.isArray(saved?.pins) ? [...new Set(saved.pins)].filter(name => deals.has(name)).slice(0, limit) : null,
          group: groupOptions.includes(saved?.group) ? saved.group : ""
        };
      } catch {
        return { pins: null, group: "" };
      }
    }

    let { pins, group } = readPreferences();
    const pinnedNames = () => pins ?? lastTen;
    let dragged = null;
    let dropMarker = null;
    const section = document.createElement("section");
    section.className = "terminal-deal-rail";
    section.innerHTML = '<div class="dashboard-rail-heading deal-rail-head"><span></span></div>' +
      '<div class="deal-rail-lists"></div>';
    const head = section.querySelector(".deal-rail-head");
    const heading = head.querySelector("span");
    const lists = section.querySelector(".deal-rail-lists");
    const grouping = iconButton("group", "Group by category");
    const pin = iconButton("pin", "Pin deals");
    pin.append("Pin deals");
    grouping.setAttribute("aria-haspopup", "dialog");
    pin.setAttribute("aria-haspopup", "dialog");
    head.append(grouping);
    head.after(pin);
    rail.append(section);

    const tablePin = pin.cloneNode(true);
    tablePin.classList.add("deal-table-pin");
    rows.closest("#bottom")?.querySelector(".bottom-bar .seg")?.after(tablePin);

    const picker = openDialog("Pin deals", '<div class="deal-picker-controls">' +
      '<label>Search deals in the table<input type="search" placeholder="Deal or category…" autofocus></label>' +
      '<output class="deal-pin-count" aria-live="polite"></output></div>' +
      '<div class="deal-picker-list" aria-label="Deals in the table"></div>' +
      '<footer><button class="deal-unpin-all" type="button">Unpin all</button>' +
      '<button class="deal-use-last-ten" type="button" title="Replace your current pins with the ten latest announced deals">Use Last 10</button>' +
      '<form method="dialog"><button class="deal-dialog-done">Done</button></form></footer>');
    const search = picker.querySelector("input");
    const checkboxList = picker.querySelector(".deal-picker-list");
    const counter = picker.querySelector("output");
    const unpinAll = picker.querySelector(".deal-unpin-all");
    const useLastTen = picker.querySelector(".deal-use-last-ten");
    const menu = openDialog("Group by category", '<div class="deal-group-options" role="group" aria-label="Grouping dimensions"></div>');
    const groupButtons = new Map();
    for (const option of ["", ...groupOptions]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option || "Ungrouped";
      button.addEventListener("click", () => {
        group = option;
        save();
        menu.close();
      });
      groupButtons.set(option, button);
      menu.querySelector(".deal-group-options").append(button);
    }

    function tableNames() {
      return Array.from(rows.rows, row => row.cells[0]?.querySelector(".deal-link")?.textContent.trim() ||
        row.cells[0]?.textContent.trim()).filter(name => deals.has(name));
    }

    function categoryFor(name) {
      return config.category(deals.get(name)) || { label: "Other", color: "var(--muted)" };
    }

    function groupFor(name) {
      return group ? config.groups[group](deals.get(name)) || "Undisclosed" : "";
    }

    function swatch(category) {
      const square = document.createElement("span");
      square.className = "deal-category-swatch";
      square.style.setProperty("--deal-category", category.color);
      square.title = category.label;
      square.setAttribute("aria-hidden", "true");
      return square;
    }

    function save() {
      try { localStorage.setItem(storageKey, JSON.stringify({ pins, group })); } catch {}
      render();
      if (picker.open) syncPicker();
    }

    function setPinned(name, selected) {
      const current = pinnedNames();
      if (selected ? current.includes(name) || current.length >= limit : !current.includes(name)) return;
      pins = selected ? [...current, name] : current.filter(pin => pin !== name);
      save();
    }

    function move(name, target, before) {
      if (!name || name === target || groupFor(name) !== groupFor(target)) return;
      const reordered = pinnedNames().filter(pin => pin !== name);
      reordered.splice(reordered.indexOf(target) + (before ? 0 : 1), 0, name);
      pins = reordered;
      save();
    }

    function clearDropMarker() {
      if (dropMarker) delete dropMarker.dataset.drop;
      dropMarker = null;
    }

    function makeRow(name) {
      const category = categoryFor(name);
      const row = document.createElement("div");
      row.className = "deal-rail-row is-pinned";
      row.dataset.name = name;
      const open = document.createElement("button");
      open.type = "button";
      open.className = "dashboard-rail-jump dashboard-rail-deal";
      open.title = name + " · " + category.label;
      const label = document.createElement("span");
      label.textContent = name;
      open.append(swatch(category), label);
      open.addEventListener("click", () => profile.selectDeal(name));

      const handle = iconButton("move", "Reorder " + name, "Drag to reorder or use ↑ and ↓");
      handle.draggable = true;
      const remove = iconButton("unpin", "Unpin " + name);
      remove.addEventListener("click", () => {
        setPinned(name, false);
        pin.focus();
      });
      handle.addEventListener("keydown", event => {
        if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
        const nearby = pinnedNames().filter(item => groupFor(item) === groupFor(name));
        const up = event.key === "ArrowUp";
        const target = nearby[nearby.indexOf(name) + (up ? -1 : 1)];
        event.preventDefault();
        if (!target) return;
        move(name, target, up);
        Array.from(lists.querySelectorAll(".is-pinned")).find(item => item.dataset.name === name)
          ?.querySelector('[data-action="move"]').focus();
      });
      handle.addEventListener("dragstart", event => {
        dragged = name;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", name);
      });
      handle.addEventListener("dragend", () => {
        dragged = null;
        clearDropMarker();
      });
      row.addEventListener("dragover", event => {
        if (!dragged || dragged === name || groupFor(dragged) !== groupFor(name)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        clearDropMarker();
        dropMarker = row;
        const bounds = row.getBoundingClientRect();
        row.dataset.drop = event.clientY < bounds.top + bounds.height / 2 ? "before" : "after";
      });
      row.addEventListener("dragleave", event => {
        if (dropMarker === row && !row.contains(event.relatedTarget)) clearDropMarker();
      });
      row.addEventListener("drop", event => {
        event.preventDefault();
        if (dropMarker === row) move(dragged, name, row.dataset.drop === "before");
        dragged = null;
        clearDropMarker();
      });
      row.append(handle, open, remove);
      return row;
    }

    function buildList(names) {
      const items = document.createElement("div");
      items.className = "deal-rail-items";
      if (!names.length) {
        items.textContent = "No pinned deals";
        return items;
      }
      const groups = new Map();
      for (const name of names) {
        const key = groupFor(name);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(name);
      }
      for (const [key, members] of groups) {
        if (key) {
          const heading = document.createElement("h4");
          heading.textContent = key;
          items.append(heading);
        }
        items.append(...members.map(makeRow));
      }
      return items;
    }

    function render() {
      if (!active()) return;
      const title = pins === null ? "Last 10 Deals" : "Pinned Deals";
      heading.textContent = title;
      section.setAttribute("aria-label", title);
      const scrollTop = lists.firstElementChild?.scrollTop || 0;
      const items = buildList(pinnedNames());
      lists.replaceChildren(items);
      items.scrollTop = scrollTop;
      grouping.dataset.active = String(Boolean(group));
      for (const [option, button] of groupButtons) button.setAttribute("aria-pressed", String(option === group));
    }

    function syncPicker() {
      const current = pinnedNames();
      counter.textContent = current.length + " / " + limit + " pinned";
      unpinAll.disabled = !current.length;
      useLastTen.disabled = pins === null;
      for (const checkbox of checkboxList.querySelectorAll("input")) {
        checkbox.checked = current.includes(checkbox.value);
        checkbox.disabled = current.length >= limit && !checkbox.checked;
      }
    }

    function renderPicker() {
      const query = search.value.trim().toLowerCase();
      const names = tableNames().filter(name => (name + " " + categoryFor(name).label).toLowerCase().includes(query));
      checkboxList.replaceChildren(...names.map(name => {
        const category = categoryFor(name);
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = name;
        checkbox.setAttribute("aria-label", name);
        checkbox.addEventListener("change", () => setPinned(name, checkbox.checked));
        const text = document.createElement("span");
        text.textContent = name;
        text.title = name;
        label.append(checkbox, swatch(category), text);
        return label;
      }));
      if (!names.length) checkboxList.textContent = "No matching deals in the table.";
      syncPicker();
    }

    function show(dialog) {
      if (active() && desktop.matches && !document.querySelector("dialog[open]")) dialog.showModal();
    }

    function openPicker() {
      search.value = "";
      renderPicker();
      show(picker);
    }
    pin.addEventListener("click", openPicker);
    tablePin.addEventListener("click", openPicker);
    grouping.addEventListener("click", () => show(menu));
    search.addEventListener("input", renderPicker);
    unpinAll.addEventListener("click", () => { pins = []; save(); search.focus(); });
    useLastTen.addEventListener("click", () => { pins = null; save(); search.focus(); });
    new MutationObserver(() => {
      if (picker.open) renderPicker();
    }).observe(rows, { childList: true });
    function syncAvailability() {
      if (!active() || !desktop.matches) {
        if (picker.open) picker.close();
        if (menu.open) menu.close();
      }
      render();
    }
    desktop.addEventListener("change", syncAvailability);
    window.addEventListener("skinchange", syncAvailability);
    const colorSelect = config.colorBy?.select;
    if (colorSelect) {
      let colorMode = colorSelect.value;
      function syncColors() {
        if (colorMode === colorSelect.value) return;
        colorMode = colorSelect.value;
        render();
      }
      colorSelect.addEventListener("input", syncColors);
      colorSelect.addEventListener("change", syncColors);
    }
    window.addEventListener("storage", event => {
      if (event.key !== storageKey) return;
      ({ pins, group } = readPreferences());
      render();
      if (picker.open) syncPicker();
    });
    render();
    return true;
  };
})();
