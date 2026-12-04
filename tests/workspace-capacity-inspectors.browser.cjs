const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const root = process.env.WORKSPACE_URL || "http://localhost:3000/";
const screenshots = process.env.SCREENSHOTS_DIR;
const skins = ["dark1", "dark2", "light1", "term1", "term2", "ember1", "ember2", "ember3", "terran1", "hookem1"];
const sectors = [
  ["colo", "GLXY Helios 2"],
  ["neocloud", "IREN MSFT"],
  ["btm-power", "El Paso Electric McCloud (ERock) / Meta"]
];
const modes = ["Contracted critical IT", "Utility / gross", "Energized", "Live IT"];

function url(route, params = {}, skin = "term2", base = root) {
  const address = new URL(route + "/", base);
  address.search = new URLSearchParams(params);
  address.hash = "v-" + skin + "-standard";
  return address.href;
}

async function newPage(browser, width, reducedMotion = "reduce") {
  return browser.newPage({
    viewport: { width, height: width < 681 ? 844 : 960 },
    isMobile: width < 681, hasTouch: width < 681, ignoreHTTPSErrors: true, reducedMotion
  });
}

async function verifyInspector(page, width, route, skin, deal) {
  const projects = route === "projects";
  const request = projects ? { project: "beacon-point", testSkin: skin } : { deal, testSkin: skin };
  await page.goto(url(route, request, skin), { waitUntil: "domcontentloaded" });
  const inspector = page.locator(projects ? "#project-inspector:not([hidden])" : "#uxInsp.open");
  const title = page.locator(projects ? "#project-inspector-title" : "#uxInspT");
  const hide = inspector.locator(projects ? "#project-inspector-hide" : "#uxInspH");
  const tab = page.locator(projects ? "#project-inspector-tab" : "#uxInspTab");
  const full = inspector.getByRole("button", { name: "Full screen", exact: true });
  await inspector.waitFor();
  assert.equal(await page.locator("html").getAttribute("data-skin"), skin);
  assert.equal(await title.textContent(), projects ? "Beacon Point" : deal);
  const before = await inspector.boundingBox();
  if (width > 750) {
    await inspector.getByRole("button", { name: "Expand", exact: true }).click();
    await page.waitForFunction(([id, previous]) => document.getElementById(id).getBoundingClientRect().width > previous,
      [projects ? "project-inspector" : "uxInsp", before.width]);
    assert(await inspector.getByRole("button", { name: "Narrow", exact: true }).count());
  } else assert.equal(await inspector.getByRole("button", { name: "Expand", exact: true }).count(), 0);
  const body = inspector.locator(projects ? ".inspector-body" : "#uxInspB");
  const widened = (await inspector.boundingBox()).width;
  const y = await body.evaluate(element => {
    element.scrollTop = 124;
    return element.scrollTop;
  });
  await full.click();
  await inspector.getByRole("button", { name: "Exit full screen", exact: true }).waitFor();
  assert.equal(await inspector.getAttribute("aria-modal"), "true");
  await page.waitForFunction(id => {
    const box = document.getElementById(id).getBoundingClientRect();
    return box.x === 0 && box.y === 0 && box.width === innerWidth && Math.abs(box.height - innerHeight) < 1;
  }, projects ? "project-inspector" : "uxInsp");
  assert(await page.locator(".top").evaluate(element => element.inert));
  assert((await body.evaluate(element => element.scrollTop)) <= y);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.keyboard.press("Escape");
  await full.waitFor();
  await page.waitForFunction(([id, previous]) => document.getElementById(id).getBoundingClientRect().width === previous,
    [projects ? "project-inspector" : "uxInsp", widened]);
  assert.equal(await body.evaluate(element => element.scrollTop), y);
  if (width > 750) await inspector.getByRole("button", { name: "Narrow", exact: true }).click();
  await hide.click();
  await tab.waitFor();
  const initialTab = await tab.textContent();
  const next = page.locator("#dealTable .deal-name").filter({ hasNotText: initialTab }).first();
  await next.click();
  await page.waitForFunction(id => {
    const trigger = document.getElementById(id);
    return trigger.classList.contains("pulse") && getComputedStyle(trigger).borderLeftColor === "rgb(34, 197, 94)";
  }, projects ? "project-inspector-tab" : "uxInspTab");
  assert.notEqual(await tab.textContent(), initialTab);
  const reopened = await tab.textContent();
  await tab.click();
  await full.waitFor();
  assert.equal(await title.textContent(), reopened);
}

async function verifyCapacity(page, skin, width) {
  await page.goto(url("projects", {}, skin), { waitUntil: "domcontentloaded" });
  const panel = page.locator("#portfolio-capacity");
  const groups = panel.locator(".portfolio-capacity-group");
  const counts = [8, 14, 2, 5];
  for (const [index, name] of modes.entries()) {
    const mode = panel.getByRole("button", { name, exact: true });
    await mode.click();
    assert.equal(await mode.getAttribute("aria-pressed"), "true");
    assert.match(await panel.locator(".portfolio-capacity-summary strong").innerText(), new RegExp("^" + counts[index] + " of 24"));
    assert.equal(await panel.locator(".portfolio-horizontal-row").count(), counts[index]);
    assert.equal(await panel.locator("button a").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    for (const group of await groups.all()) {
      const bounds = await group.boundingBox();
      assert(bounds.x + bounds.width <= width + 1, skin + " capacity group clipped");
    }
  }
  assert.equal(await panel.locator(".portfolio-hbar[data-zero]").count(), 2);
  assert.match(await panel.locator(".portfolio-horizontal-row").filter({ hasText: "Stargate Milam" }).innerText(), /0 MW/);
  assert.match(await panel.locator(".portfolio-capacity-evidence").filter({ hasText: "November 19" }).first().innerText(), /November 19/);
  await panel.locator("summary").click();
  assert.equal(await panel.locator(".portfolio-capacity-missing-list li:visible").count(), 19);
  await panel.getByRole("button", { name: "Utility / gross", exact: true }).click();
  assert.match(await panel.innerText(), /Up to 2,000 MW/);
  assert((await panel.locator(".portfolio-scale").allTextContents()).length > 1);
  await panel.getByRole("button", { name: "Expand Disclosed capacity", exact: true }).click();
  assert(await panel.evaluate(element => element.classList.contains("panel-max")));
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "Expand Disclosed capacity", exact: true }).waitFor();
  await panel.getByRole("button", { name: "Contracted critical IT", exact: true }).click();
  await panel.locator(".portfolio-horizontal-row[data-project-select=beacon-point]").press("Enter");
  assert.equal(await page.locator("#project-inspector-title").innerText(), "Beacon Point");
}

async function sweep(browser, width, routes) {
  const page = await newPage(browser, width);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    for (const skin of skins) {
      for (const [route, deal] of routes) {
        try {
          await verifyInspector(page, width, route, skin, deal);
          if (route === "projects") await verifyCapacity(page, skin, width);
        } catch (error) {
          throw new Error(route + " · " + skin + " · " + width + "px: " + error.message, { cause: error });
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(width + "px: " + routes.map(([route]) => route).join(", ") + " verified in all 10 skins.");
  } finally {
    await page.close();
  }
}

async function deepChecks(browser) {
  const page = await newPage(browser, 1440, "no-preference");
  const panel = page.locator("#portfolio-capacity");
  const inspector = page.locator("#project-inspector");
  const head = key => page.locator('#dealTable thead th[data-k="' + key + '"]');
  try {
    await page.goto(url("projects"));
    await panel.locator(".portfolio-capacity-summary").waitFor();
    const evidence = panel.locator('.portfolio-capacity-evidence a[target="_blank"]').first();
    const evidenceUrl = await evidence.getAttribute("href");
    await page.context().route(evidenceUrl, route => route.fulfill({ status: 200, body: "Source" }));
    const [source] = await Promise.all([page.waitForEvent("popup"), evidence.click()]);
    await source.waitForURL(/^https:\/\//);
    assert.equal(await inspector.isVisible(), false);
    await source.close();
    await page.getByRole("searchbox", { name: "Search" }).fill("Beacon Point");
    assert.match(await panel.locator(".portfolio-capacity-summary").innerText(), /1 of 1/);
    await panel.getByRole("button", { name: "Energized", exact: true }).click();
    assert.match(await panel.locator(".portfolio-capacity-summary").innerText(), /0 of 1/);
    await page.getByRole("searchbox", { name: "Search" }).clear();
    await page.getByRole("button", { name: "More columns", exact: true }).click();
    for (const col of ["utility", "energized", "live"]) await head(col).waitFor();
    await page.locator("#project-heat").click();
    const heat = page.locator('#dealTable tr[data-project="galaxy-helios"] td[data-k="energized"]');
    assert.match(await heat.getAttribute("style"), /--project-heat: 42%/);
    assert.equal(await page.locator('#dealTable tr[data-project="river-bend"] td[data-k="energized"]').getAttribute("style"), null);
    await head("live").locator("button").click();
    const known = await page.locator("#dealTable tbody tr[data-project] td[data-k=live]").allTextContents();
    const firstUnknown = known.findIndex(cell => cell === "—");
    assert(firstUnknown >= 5 && known.slice(firstUnknown).every(cell => cell === "—"));
    for (const id of ["beacon-point", "galaxy-helios", "polaris-forge-1"]) {
      await page.locator('#dealTable tr[data-project="' + id + '"] button[data-project-compare]').click();
    }
    await page.locator("#project-compare-open").click();
    const comparison = page.getByRole("dialog", { name: "Project comparison" });
    for (const name of modes) {
      const row = comparison.locator("tr").filter({ has: page.getByRole("rowheader", { name, exact: true }) });
      assert(await row.locator('a[target="_blank"]').count());
    }
    await comparison.getByRole("button", { name: "Close", exact: true }).click();
    await page.goto(url("projects", { project: "galaxy-helios" }));
    await inspector.getByRole("button", { name: "Follow project", exact: true }).click();
    await inspector.getByRole("button", { name: "Schedule", exact: true }).click();
    await page.locator("#profile-schedule .schedule-event[data-previous]").first().click();
    const milestone = page.getByRole("dialog", { name: "Milestone evidence" });
    assert.equal(await milestone.locator('a[href*="sec.gov"]').count(), 2);
    await milestone.getByRole("button", { name: "Close milestone evidence" }).click();
    await inspector.getByRole("button", { name: "Full screen", exact: true }).click();
    if (screenshots) await page.screenshot({ path: join(screenshots, "projects-full-screen-inspector.png") });
    await inspector.getByRole("button", { name: "Overview", exact: true }).click();
    await page.getByRole("button", { name: "Colocation · 3 linked deals", exact: true }).last().click();
    const menu = page.getByRole("dialog", { name: "Colocation links for Galaxy Helios" });
    await menu.getByRole("link", { name: "View all linked deals" }).click();
    const linked = page.getByRole("dialog", { name: "Galaxy Helios · Linked deals" });
    await linked.locator(".research-result").first().waitFor();
    assert.equal(await linked.locator(".research-result").count(), 3);
    await linked.getByRole("button", { name: /GLXY Helios 2/ }).click();
    await page.locator("#uxInsp").getByRole("link", { name: /Back to Projects/ }).click();
    await inspector.waitFor();
    assert.equal(await page.locator("#project-inspector-title").innerText(), "Galaxy Helios");
    await inspector.getByRole("button", { name: "Exit full screen", exact: true }).click();
    for (const [legacy, expected] of [["it", "Contracted critical IT"], ["power", "Utility / gross"]]) {
      await page.evaluate(mode => {
        sessionStorage.setItem("aiComps:projects:session:galaxy-helios", JSON.stringify({
          route: "?project=galaxy-helios",
          filters: { search: "Helios" }, capacityMode: mode, sorter: { key: mode, direction: -1 }, showAllColumns: true
        }));
      }, legacy);
      await page.goto(url("projects", { project: "galaxy-helios", resume: "1" }));
      await inspector.waitFor();
      assert.equal(await panel.getByRole("button", { name: expected, exact: true }).getAttribute("aria-pressed"), "true");
      assert.equal(await page.getByRole("searchbox", { name: "Search" }).inputValue(), "Helios");
      assert.equal(await head(legacy === "it" ? "contracted" : "utility").getAttribute("aria-sort"), "descending");
    }
    await page.goto(url("projects", { project: "colossus" }));
    await inspector.locator('#profile-overview a[data-sector="btm-power"]').click();
    const deal = page.locator("#uxInsp.open");
    await deal.waitFor();
    await deal.getByRole("link", { name: /Back to Projects/ }).click();
    await inspector.waitFor();
    assert.equal(await page.locator("#project-inspector-title").textContent(), "Colossus");
    await page.goBack();
    await deal.waitFor();
    await deal.locator("#uxInspX").click();
    await page.locator(".bottom-bar").getByRole("button", { name: "Changes", exact: true }).click();
    const changes = page.getByRole("dialog");
    await changes.getByRole("checkbox", { name: "Following", exact: true }).check();
    await changes.getByRole("checkbox", { name: "Field changes", exact: true }).check();
    const revision = changes.locator(".research-event").filter({ hasText: "Phase II data hall deliveries scheduled to begin" });
    await revision.waitFor();
    assert.equal(await revision.getByRole("link", { name: "Previous source" }).count(), 1);
    console.log("Capacity totals, bounded/zero/unknown figures, filters, grouped heat and sort, citations, timeline, comparison, following, and both kinds of round trip passed.");
  } finally {
    await page.close();
  }
}

async function financialParity(browser, baseline) {
  const page = await newPage(browser, 1440);
  try {
    for (const [route] of sectors) {
      const outputs = [];
      for (const base of [baseline, root]) {
        await page.goto(url(route, {}, "term2", base), { waitUntil: "domcontentloaded" });
        outputs.push(await page.evaluate(() => {
          const sector = window.UX_PAGE;
          return sector.deals().map(deal => ({ deal, sections: sector.sections(deal), sources: sector.sources(deal) }));
        }));
      }
      assert.deepEqual(outputs[0], outputs[1], route + " financial output has changed");
    }
    console.log("All three comp datasets, calculated inspector sections, and source lists match the pre-release site.");
  } finally {
    await page.close();
  }
}

(async () => {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"]
  });
  try {
    const baseline = process.env.FINANCIAL_BASE_URL;
    const jobs = [deepChecks(browser)];
    if (!process.env.SMOKE_ONLY) for (const width of [1440, 390]) {
      jobs.push(sweep(browser, width, [["projects"]]));
      jobs.push(sweep(browser, width, sectors));
    }
    if (baseline) jobs.push(financialParity(browser, baseline));
    const results = await Promise.allSettled(jobs);
    for (const result of results) if (result.status === "rejected") {
      console.error(result.reason);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
