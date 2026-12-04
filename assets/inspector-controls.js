(() => {
  const icons = {
    widen: '<path d="M10 3L5 8l5 5M2.5 3v10"/>',
    narrow: '<path d="m6 3 5 5-5 5m7.5-10v10"/>',
    full: '<path d="M6 2H2v4m8-4h4v4M2 10v4h4m8-4v4h-4"/>',
    restore: '<path d="M2 6h4V2m8 4h-4V2M6 14v-4H2m8 4v-4h4"/>'
  };

  function buttonContent(button, glyph, label, tooltip) {
    const text = document.createElement("span");
    text.className = "inspector-control-label";
    text.textContent = label;
    button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + icons[glyph] + '</svg>';
    button.append(text);
    button.title = tooltip;
    button.setAttribute("aria-label", label);
  }

  window.mountInspectorControls = (inspector, { widthButton, fullButton, scroller, wide, onWidth, background, onFullscreen }) => {
    const originalRole = inspector.getAttribute("role");
    const inertStates = new Map();
    let dockedScroll = 0;
    const isFullscreen = () => inspector.hasAttribute("data-inspector-fullscreen");
    widthButton.classList.add("inspector-width-control");
    fullButton.classList.add("inspector-fullscreen-control");

    function renderWidth() {
      const widened = wide();
      buttonContent(widthButton, widened ? "narrow" : "widen", widened ? "Narrow" : "Expand",
        widened ? "Narrow the inspector" : "Widen the inspector");
      widthButton.setAttribute("aria-pressed", String(widened));
    }

    function renderFullscreen(active) {
      const label = active ? "Exit full screen" : "Full screen";
      buttonContent(fullButton, active ? "restore" : "full", label);
      fullButton.setAttribute("aria-pressed", String(active));
    }

    function setFullscreen(active) {
      if (isFullscreen() === active) return;
      if (active) dockedScroll = scroller.scrollTop;
      inspector.toggleAttribute("data-inspector-fullscreen", active);
      if (active) {
        inspector.setAttribute("role", "dialog");
        inspector.setAttribute("aria-modal", "true");
        for (const region of background?.() || []) {
          inertStates.set(region, region.inert);
          region.inert = true;
        }
      } else {
        if (originalRole) inspector.setAttribute("role", originalRole);
        else inspector.removeAttribute("role");
        inspector.removeAttribute("aria-modal");
        for (const [region, previous] of inertStates) region.inert = previous;
        inertStates.clear();
      }
      renderFullscreen(active);
      onFullscreen?.();
      scroller.scrollTop = dockedScroll;
    }

    widthButton.addEventListener("click", () => {
      onWidth(!wide());
      renderWidth();
    });
    fullButton.addEventListener("click", () => setFullscreen(!isFullscreen()));
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || event.defaultPrevented || !isFullscreen() || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      event.stopPropagation();
      setFullscreen(false);
      fullButton.focus({ preventScroll: true });
    }, true);
    renderWidth();
    renderFullscreen(false);
    return { isFullscreen, setFullscreen };
  };

  window.pulseInspectorTab = tab => {
    tab.classList.remove("pulse");
    void tab.offsetWidth;
    tab.classList.add("pulse");
  };
})();
