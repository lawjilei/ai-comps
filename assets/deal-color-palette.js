(() => {
  const neutral = "#9AA3B2";
  const accents = ["#5B8CFF", "#F2C14E", "#3DD6C6", "#F08A3E", "#B9A2F0", "#E5484D", "#5CCBF2", "#E0508F", "#7FD17F", "#E58FB1"];
  const status = {
    Permitted: "#3DD6C6", "Not Required": "#5CCBF2", Pending: "#F2C14E", Contested: "#E5484D",
    Operating: "#3DD6C6", "Under Construction": "#F2C14E", "Pre-Construction": "#F08A3E", Planned: "#5B8CFF"
  };
  const compare = new Intl.Collator(undefined, { numeric: true }).compare;

  function extendedColor(index) {
    const hue = (index * 137.508) % 360;
    const light = [0.49, 0.60, 0.70][index % 3];
    const amplitude = 0.62 * Math.min(light, 1 - light);
    return "#" + [0, 8, 4].map(offset => {
      const channel = (offset + hue / 30) % 12;
      const value = light - amplitude * Math.max(-1, Math.min(channel - 3, 9 - channel, 1));
      return Math.round(value * 255).toString(16).padStart(2, "0");
    }).join("");
  }

  function catalog(deals, classify, palette = {}) {
    const id = deal => String(classify(deal) ?? "").trim() || "Undisclosed";
    const labels = [...new Set(deals.map(id))].sort(compare);
    let index = 0;
    const groups = labels.map(label => {
      let color = Object.hasOwn(palette, label) ? palette[label] : null;
      if (label === "Undisclosed") color = neutral;
      if (!color) {
        color = accents[index] || extendedColor(index - accents.length);
        index++;
      }
      return { id: label, label, color };
    });
    return { groups, id };
  }

  window.dealColors = { catalog, status };
})();
