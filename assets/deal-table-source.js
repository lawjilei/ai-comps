(() => {
  const icon = '<svg class="deal-source-icon" viewBox="0 0 20 20" aria-hidden="true">' +
    '<path d="M8 12l4-4m-5 1L5 11a2.8 2.8 0 0 0 4 4l2-2m-2-6 2-2a2.8 2.8 0 0 1 4 4l-2 2"/></svg>';
  const compareIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14M5 12V7m5 5V4m5 8V9"/></svg>';
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = value => String(value).replace(/[&<>"']/g, char => entities[char]);

  function cell(name, url, { color, label }) {
    const text = escape(name ?? "—");
    const href = typeof url === "string" ? url.trim() : "";
    const source = /^https?:\/\//i.test(href) ? escape(href) : "";
    return '<td class="deal"><div class="deal-table-entry">' +
      '<span class="dot" title="' + escape(label) + '" style="background:' + color + '"></span>' +
      (source ? '<a class="deal-source-link" href="' + source + '" title="' + source + '" target="_blank" rel="noopener noreferrer" aria-label="Open source for ' + text + '">' + icon + '</a>' : '<span class="deal-source-slot" aria-hidden="true"></span>') +
      '<button class="deal-name" type="button" title="' + text + '" aria-label="Inspect ' + text + '">' + text + '</button>' +
      '<button class="deal-rail-icon research-table-compare" type="button" data-deal="' + text +
      '" aria-label="Compare ' + text + '" aria-pressed="false" title="Add to comparison">' + compareIcon + '</button>' +
      '</div></td>';
  }

  function rowName(row) {
    return row.querySelector(".deal-name")?.textContent.trim() || "";
  }

  const heading = 'Deal <span class="deal-source-key">(link to source ' + icon + ')</span>';
  window.dealTableSource = { cell, heading, rowName };
})();
