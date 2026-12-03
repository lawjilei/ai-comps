// Rebuild the inbox's historical seed from published first-parent revisions.
// Run from the repository root with a full Git checkout.
const { execFileSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");

global.window = {};
require("../assets/research-data.js");
const { sectors, readPage, revisions } = window.dealResearchData;
const ref = process.argv[2] || "origin/main";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const history = [];

for (const sector of Object.keys(sectors)) {
  const path = sector + "/index.html";
  const log = git("log", "--first-parent", "--reverse", "--format=%H %cI", ref, "--", path).trim();
  if (!log) continue;
  let previous = null;
  for (const line of log.split("\n")) {
    const [revision, date] = line.split(" ");
    const html = git("show", revision + ":" + path);
    let current;
    try {
      current = readPage(sector, html);
    } catch {
      // Old layouts may not carry a compatible snapshot. Start a fresh baseline.
      previous = null;
      continue;
    }
    if (previous) {
      const changes = revisions(previous, current, new Date(date).toISOString());
      history.push(...changes.map(change => ({ ...change, revision })));
    }
    previous = current;
  }
}

const latest = history.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 160);
if (!latest.length) throw new Error("No comparable Git revisions found");
writeFileSync("assets/research-history.json", "[\n" + latest.map(change => "  " + JSON.stringify(change)).join(",\n") + "\n]\n");
console.log("Exported " + latest.length + " recorded dataset changes.");
