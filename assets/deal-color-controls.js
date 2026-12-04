window.mountDealColorControls = function (config, contexts = ["deal table", "pinned deals"]) {
  const tableHead = document.querySelector("#dealTable thead");
  if (!config || !tableHead) return;
  const { select, legend, dealColumn } = config;

  const options = document.createElement("div");
  options.id = "deal-color-options";
  options.className = "deal-color-popover";
  options.setAttribute("role", "dialog");
  options.setAttribute("aria-label", "Color By");
  options.hidden = true;
  const title = document.createElement("strong");
  title.textContent = "Color By";
  options.append(title);

  const key = document.createElement("div");
  key.id = "deal-color-legend";
  key.className = "deal-color-popover deal-color-legend";
  key.setAttribute("role", "tooltip");
  key.hidden = true;
  const touchLegend = document.createElement("details");
  touchLegend.className = "deal-color-touch-legend";
  const touchSummary = document.createElement("summary");
  const touchList = document.createElement("ul");
  touchSummary.textContent = "Current legend";
  touchLegend.append(touchSummary, touchList);
  document.body.append(options, key);

  let menuTrigger = null;
  let legendTrigger = null;
  let closeTimer;

  function place(panel, trigger) {
    const anchor = trigger.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    if (!anchor.width || anchor.bottom < 0 || anchor.top > clientHeight) return false;
    const gap = 6;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const below = clientHeight - anchor.bottom;
    const besideRail = trigger.closest(".deal-rail-head") && anchor.right + width + 2 * gap <= clientWidth;
    const left = besideRail ? anchor.right + gap : anchor.left;
    const verticalStart = below >= height + gap || below >= anchor.top ? anchor.bottom + gap : anchor.top - height - gap;
    const top = besideRail ? anchor.bottom - height : verticalStart;
    panel.style.left = Math.max(gap, Math.min(left, clientWidth - width - gap)) + "px";
    panel.style.top = Math.max(gap, Math.min(top, clientHeight - height - gap)) + "px";
    return true;
  }

  function hideLegend() {
    clearTimeout(closeTimer);
    legendTrigger?.removeAttribute("aria-describedby");
    legendTrigger = null;
    key.hidden = true;
  }

  function legendItems() {
    const entries = document.createDocumentFragment();
    for (const { color, label } of legend()) {
      const item = document.createElement("li");
      const square = document.createElement("span");
      square.className = "deal-category-swatch";
      square.style.setProperty("--deal-category", color);
      square.setAttribute("aria-hidden", "true");
      item.append(square, label);
      entries.append(item);
    }
    return entries;
  }

  function showLegend(trigger) {
    if (menuTrigger) return;
    hideLegend();
    const label = document.createElement("strong");
    label.textContent = "Color By · " + select.selectedOptions[0].textContent.trim();
    const entries = document.createElement("ul");
    entries.append(legendItems());
    key.replaceChildren(label, entries);
    key.hidden = false;
    legendTrigger = trigger;
    trigger.setAttribute("aria-describedby", key.id);
    if (!place(key, trigger)) hideLegend();
  }

  function attachTableTrigger() {
    const cell = tableHead.querySelector(`th[data-k="${dealColumn}"]`);
    if (cell && tableTrigger.parentElement !== cell) cell.append(tableTrigger);
  }

  function closeMenu(restoreFocus = false) {
    const trigger = menuTrigger;
    if (!trigger) return;
    menuTrigger = null;
    trigger.setAttribute("aria-expanded", "false");
    options.hidden = true;
    touchLegend.open = false;
    if (restoreFocus) {
      attachTableTrigger();
      trigger.focus({ preventScroll: true });
      hideLegend();
    }
  }

  function syncSelection() {
    for (const button of options.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.value === select.value));
    }
    if (touchLegend.open) touchList.replaceChildren(legendItems());
    if (legendTrigger) showLegend(legendTrigger);
  }

  for (const option of select.options) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = option.value;
    const check = document.createElement("span");
    check.setAttribute("aria-hidden", "true");
    button.append(check, option.textContent.trim());
    button.disabled = option.disabled;
    button.addEventListener("click", () => {
      if (select.value !== button.value) {
        select.value = button.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      closeMenu(true);
    });
    options.append(button);
  }
  options.append(touchLegend);
  touchLegend.addEventListener("toggle", () => {
    if (!touchLegend.open) return;
    touchList.replaceChildren(legendItems());
    reposition();
  });

  function dismissLegendSoon() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(hideLegend, 160);
  }

  function makeTrigger(context) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "deal-color-trigger";
    button.setAttribute("aria-label", "Color By for " + context);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", options.id);
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="5" height="5" rx="1"/><rect x="9" y="1" width="5" height="5" rx="1"/><rect x="1" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg><span>Color By</span>';
    button.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") showLegend(button);
    });
    button.addEventListener("pointerleave", dismissLegendSoon);
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) showLegend(button);
    });
    button.addEventListener("blur", hideLegend);
    button.addEventListener("click", event => {
      event.stopPropagation();
      const wasOpen = menuTrigger === button;
      closeMenu();
      hideLegend();
      if (wasOpen) return;
      menuTrigger = button;
      button.setAttribute("aria-expanded", "true");
      syncSelection();
      options.hidden = false;
      place(options, button);
      options.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    return button;
  }

  const tableTrigger = makeTrigger(contexts[0]);
  attachTableTrigger();
  new MutationObserver(() => {
    attachTableTrigger();
    reposition();
  }).observe(tableHead, { childList: true });

  const railHeading = document.querySelector(".deal-rail-head");
  if (railHeading) railHeading.firstElementChild.after(makeTrigger(contexts[1]));

  key.addEventListener("pointerenter", () => clearTimeout(closeTimer));
  key.addEventListener("pointerleave", dismissLegendSoon);
  select.addEventListener("input", syncSelection);
  select.addEventListener("change", syncSelection);
  window.addEventListener("skinchange", () => { closeMenu(); hideLegend(); });

  function reposition() {
    if (menuTrigger && !place(options, menuTrigger)) closeMenu();
    if (legendTrigger && !place(key, legendTrigger)) hideLegend();
  }

  window.addEventListener("resize", reposition);
  document.addEventListener("scroll", reposition, { capture: true, passive: true });
  document.addEventListener("pointerdown", event => {
    if (menuTrigger && !event.target.closest(".deal-color-trigger, #deal-color-options")) closeMenu();
  });
  document.addEventListener("focusin", event => {
    if (menuTrigger && event.target !== menuTrigger && !options.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || (!menuTrigger && !legendTrigger)) return;
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
    hideLegend();
  }, true);
};
window.mountDealColorControls(window.DEAL_RAIL?.colorBy);
