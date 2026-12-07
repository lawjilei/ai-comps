(() => {
  const data = window.projectRecords;
  const visuals = window.projectPortfolio;
  const profile = window.projectProfile;
  const { node, icon, button, link, eventDate } = profile;
  const byId = id => document.getElementById(id);
  const main = byId("project-main");
  const charts = byId("project-charts");
  const table = byId("dealTable");
  const [tableHead, tableBody] = [table.tHead, table.tBodies[0]];
  const rail = byId("project-rail");
  const bottom = byId("bottom");
  const inspector = byId("project-inspector");
  const inspectorTitle = byId("project-inspector-title");
  const inspectorBody = inspector.querySelector(".inspector-body");
  const compareKey = "aiComps:compare:projects";
  const maxCompare = 5;
  const filters = Object.fromEntries(["search","state","stage","track","evidence","year","following","color"].map(key=>[key,byId("project-"+key)]));
  const panelStates = ["collapsed","partial","expanded"];
  const theme = data.themeFromUrl();
  const savedSize = data.storage.get("aiComps:tablePane:projects");
  const skin = byId("project-skin");
  const density = byId("project-density");
  const columnButton = byId("project-columns");
  const heatButton=byId("project-heat");
  const statePalette = ["#f7a749","#579ee8","#55c298","#d46f74","#9caddf","#69c6d6","#50a376","#ba895a",
    "#c7b562","#8c9b99","#de926c","#79aee6","#79b59f"];
  const stateColors = new Map(Object.keys(visuals.stateCodes).map((key,i)=>[key,statePalette[i]]));
  const trackColors = { shell: "var(--project-series-2)", compute: "var(--project-series-1)", power: "var(--project-series-3)" };
  const initialQuery = new URLSearchParams(location.search);
  const timelineState = { expanded: new Set() };
  const viewer = document.querySelector('meta[name="hlj-viewer"]')?.content;
  const prefix = viewer ? "aiComps:access:" + viewer + ":" : "aiComps:";
  const returnKey = id => prefix + "projects:session:" + id;
  const returnId = initialQuery.get("resume") === "1" ? initialQuery.get("project") : null;
  let returnState;
  if (returnId) {
    try { returnState = JSON.parse(sessionStorage.getItem(returnKey(returnId))); } catch {}
  }
  let catalog, records, visible, names;
  const mobileInspector = matchMedia("(max-width: 750px)");
  let current = null;
  let restoreFocus;
  let sorter = { key:"first", direction:-1 };
  let showAllColumns = false;
  let capacityMode = "contracted";
  let breakdownMode = "stage";
  let maximized = null;
  let compared = [];
  let colorLegend = [];

  const columns = [
    ["project","Project", x=>x.project.name],
    ["comps","Comps", null, x=>profile.compShortcuts(x.project, true)],
    ["first","First recorded", x=>x.first?.date, x=>x.first && eventDate(x.first)],
    ["location","Location", x=>x.project.location],
    ["stage","Project stage", x=>visuals.stages[x.stage]],
    ["developer","Developer / lessor", x=>x.developer],
    ["tenant","Tenant / customer", x=>x.tenant],
    ["track","Coverage", x=>x.tracks.map(track=>data.tracks[track]).join(" · ")],
    ["watch","Delivery to watch", x=>x.watch?.date, x=>x.watch && eventDate(x.watch)],
    ["contracted","Contracted IT MW", x=>x.contracted?.mw, x=>capEvidence(x,"contracted",true)],
    ["utility","Utility / gross MW", x=>x.utility?.mw, x=>capEvidence(x,"utility",true)],
    ["energized","Energized MW", x=>x.energized?.mw, x=>capEvidence(x,"energized",true)],
    ["live","Live IT MW", x=>x.live?.mw, x=>capEvidence(x,"live",true)],
    ["provider","Power provider", x=>x.provider],
    ["approvals","Open approvals", x=>x.approvals.length],
    ["evidence","Site disclosures", x=>x.evidence],
    ["links","Linked deals", x=>x.project.links.length],
    ["latest","Latest milestone", x=>x.latest?.date, x=>x.latest?.title]
  ];
  const optional = new Set(["utility","energized","live","provider","approvals","evidence","links","latest"]);

  function tool(text, action, glyph) {
    const el = button(text, action, glyph);
    el.className = "research-button";
    return el;
  }

  function notice(message) {
    byId("project-notice").textContent = message;
  }

  const nav = byId("nav");
  const navButton = nav.querySelector("button");
  const navMenu = byId("project-nav-menu");
  populateDashboardSwitcher(navMenu, "projects");

  function refreshLinks() {
    for (const anchor of document.querySelectorAll("[data-route]")) {
      const route = anchor.dataset.route;
      anchor.href = data.urlFor(route, {}, route ? density.value : "standard");
    }
    for (const anchor of document.querySelectorAll("a[data-comp-project]")) {
      anchor.href = data.compUrl(anchor.dataset.compProject, anchor.dataset.sector, anchor.dataset.compDeal);
    }
  }

  for (const [id,label] of Object.entries(data.skins)) skin.add(new Option(label, id));
  skin.value = theme.skin;
  density.value = [...density.options].some(option=>option.value===theme.density) ? theme.density : "standard";
  document.body.dataset.density = density.value;
  refreshLinks();
  function applyDisplay(event) {
    document.documentElement.dataset.skin = skin.value;
    document.body.dataset.density = density.value;
    data.storage.set("aiComps:skin", skin.value);
    data.storage.set("aiComps:density", density.value);
    history.replaceState(history.state, "", "#" + data.themeHash());
    refreshLinks();
    window.dispatchEvent(new Event(event));
  }
  skin.addEventListener("change", ()=>applyDisplay("skinchange"));
  density.addEventListener("change", ()=>applyDisplay("densityhandover"));

  function navOpen(open) {
    navButton.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
    navMenu.hidden = !open;
  }
  navButton.addEventListener("click", ()=>navOpen(navMenu.hidden));
  document.addEventListener("pointerdown", event=>{
    if (!event.target.closest("#nav") && !navMenu.hidden) navOpen(false);
  });

  for (const tab of bottom.querySelectorAll(".seg button")) {
    tab.prepend(icon({ collapsed:"down", partial:"lanes", expanded:"up" }[tab.dataset.state]));
    tab.addEventListener("click", ()=>setPane(tab.dataset.state));
  }
  function setPane(state, remember = true) {
    bottom.dataset.state = state;
    for (const tab of bottom.querySelectorAll(".seg button")) {
      const active = tab.dataset.state===state;
      tab.classList.toggle("on", active);
      tab.setAttribute("aria-pressed", String(active));
    }
    if (remember) data.storage.set("aiComps:tablePane:projects", state);
  }
  setPane(panelStates.includes(savedSize) ? savedSize : "partial", false);

  function color(fact) {
    if (filters.color.value === "state") {
      const key = fact.states[0] || "Undisclosed";
      return { label:key, color:stateColors.get(key) || "var(--muted)" };
    }
    if (filters.color.value === "track") {
      return { label:data.tracks[fact.lead] || "Undisclosed", color:trackColors[fact.lead] || "var(--muted)" };
    }
    return { label:visuals.stages[fact.stage], color:visuals.stageColors[fact.stage] };
  }

  function swatch(fact) {
    const value = color(fact);
    const swatch = node("span", "deal-category-swatch");
    swatch.style.setProperty("--deal-category", value.color);
    swatch.title = value.label;
    swatch.setAttribute("aria-label", value.label);
    return swatch;
  }

  function sourceIcon(fact) {
    const item = fact.first || fact.project.milestones[0];
    if (!item) return node("span","deal-source-slot");
    const [label,url] = fact.project.sources[item.source];
    const el = link("", url,"deal-source-link","chain");
    el.target="_blank";
    el.rel="noopener noreferrer";
    el.setAttribute("aria-label", label);
    el.title=url;
    return el;
  }

  function drawHead() {
    const header = node("tr");
    for (const [key,label] of columns) {
      const cell=node("th");
      cell.scope="col";
      cell.dataset.k=key;
      cell.hidden=optional.has(key) && !showAllColumns;
      if (key === "comps") {
        cell.textContent = label;
        cell.title = "Linked Colocation, Neocloud and BTM Power comps";
      } else {
        const sort = button(label, ()=>{
          sorter = { key, direction:sorter.key===key ? -sorter.direction : ["first","watch","it","power","links","evidence","latest","approvals"].includes(key) ? -1 : 1 };
          syncHead();
          drawRows();
        });
        sort.className="workspace-sort";
        cell.append(sort);
      }
      if (key==="project") {
        const guide=node("span","workspace-source-key");
        guide.append(icon("chain"));
        guide.title="Source link for the first recorded milestone";
        guide.setAttribute("aria-label",guide.title);
        cell.append(guide);
      }
      header.append(cell);
    }
    tableHead.replaceChildren(header);
    syncHead();
  }

  function syncHead() {
    for (const cell of tableHead.rows[0].cells) {
      const active=cell.dataset.k===sorter.key;
      cell.classList.toggle("sorted",active);
      if (active) cell.setAttribute("aria-sort",sorter.direction===1?"ascending":"descending");
      else cell.removeAttribute("aria-sort");
    }
  }

  function compareIcon(fact, className) {
    const el = tool("", ()=>toggleCompare(fact.project.name), "compare");
    el.classList.add(className);
    el.dataset.projectCompare=fact.project.id;
    return el;
  }

  function drawRows() {
    const get=columns.find(([key])=>key===sorter.key)[2];
    const ordered=[...visible].sort((a,b)=>{
      const [left,right]=[get(a),get(b)];
      if (left==null || left==="") return right==null || right==="" ? a.project.name.localeCompare(b.project.name) : 1;
      if (right==null || right==="") return -1;
      if (["utility","energized","contracted","live"].includes(sorter.key)) {
        const group=a[sorter.key].group.localeCompare(b[sorter.key].group);
        if (group) return group;
      }
      const comparison=typeof left==="number" && typeof right==="number" ? left-right : String(left).localeCompare(String(right),undefined,{numeric:true});
      return sorter.direction*comparison || a.project.name.localeCompare(b.project.name);
    });
    const groupMax = new Map();
    for (const fact of visible) for (const key of Object.keys(window.projectCapacity.modes)) {
      const v=fact[key]; if (v.mw == null) continue;
      const k=key+"|"+v.group; groupMax.set(k,Math.max(1,groupMax.get(k)||0,v.mw));
    }
    const rows = ordered.map(fact=>{

      const tr=node("tr");
      tr.dataset.project=fact.project.id;
      tr.dataset.name=fact.project.name;
      for (const [key,,value,display] of columns) {
        const cell=node("td");
        cell.dataset.k=key;
        cell.hidden=optional.has(key) && !showAllColumns;
        if (key==="project") {
          const box=node("div","deal-table-entry");
          const name=link(fact.project.name, data.projectUrl(fact.project.id),"deal-name");
          name.dataset.projectSelect=fact.project.id;
          name.title=fact.project.name;
          box.append(sourceIcon(fact),swatch(fact),name,compareIcon(fact,"research-table-compare"));
          cell.append(box);
        } else {
          const shown=display ? display(fact) : value(fact);
          cell.append(shown ?? "—");
          if (shown==="") cell.textContent="—";
          if (["contracted","utility","energized","live","links","approvals","evidence"].includes(key)) cell.classList.add("workspace-number");
          if (Object.hasOwn(window.projectCapacity.modes,key)) {
            const v=fact[key]; cell.title=v.basis;
            if (v.mw != null) cell.style.setProperty("--project-heat",(8+34*v.mw/groupMax.get(key+"|"+v.group))+"%");
          }
          if (key==="stage") cell.dataset.stage=fact.stage;
          if (key==="watch" && fact.watch) cell.title=fact.watch.title + " · " + data.statuses[fact.watch.status];
        }
        tr.append(cell);
      }
      return tr;
    });
    if (!rows.length) {
      const row=node("tr");
      const cell=node("td","portfolio-chart-empty","No projects match these filters.");
      cell.colSpan=showAllColumns ? columns.length : columns.length-optional.size;
      row.append(cell);
      rows.push(row);
    }
    tableBody.replaceChildren(...rows);
    syncCompared();
    syncSelection();
  }

  function setHeat(active, save = true) {
    table.toggleAttribute("data-heatmap",active);
    heatButton.setAttribute("aria-pressed",String(active));
    heatButton.textContent="Heatmap: "+(active?"on":"off");
    if (save) data.storage.set("aiComps:heatmap:projects",active?"on":"off");
  }
  setHeat(data.storage.get("aiComps:heatmap:projects")==="on",false);
  heatButton.addEventListener("click",()=>setHeat(!table.hasAttribute("data-heatmap")));

  columnButton.addEventListener("click", ()=>{
    showAllColumns=!showAllColumns;
    columnButton.setAttribute("aria-pressed",String(showAllColumns));
    columnButton.textContent=showAllColumns?"Fewer columns":"More columns";
    for (const cell of table.querySelectorAll("[data-k]")) {
      if (optional.has(cell.dataset.k)) cell.hidden=!showAllColumns;
    }
    if (!visible?.length && visible) drawRows();
  });

  function renderKpis() {
    const regionCount=new Set(visible.flatMap(fact=>fact.states)).size;
    const signals=[
      ["Projects in view",visible.length], ["States",regionCount], ["Service / turnover",visible.filter(x=>x.stage==="live").length],
      ["Build activity",visible.filter(x=>x.stage==="build").length], ["Future targets",visible.filter(x=>x.future).length],
      ["Open approvals",visible.reduce((sum,x)=>sum+x.approvals.length,0)],
      ["Linked deals",new Set(visible.flatMap(x=>x.project.links.map(deal=>deal.sector+"|"+deal.deal))).size]
    ];
    byId("project-kpis").replaceChildren(...signals.map(([label,value])=>{
      const tile=node("div","kpi");
      tile.append(node("div","lbl",label),node("div","val",value));
      return tile;
    }));
  }

  const panels = new Map();
  function chartPanel(id,title,hint,{ full=false,choices }={}) {
    const panel=node("section","panel"+(full?" span2":""));
    panel.id=id;
    const heading=node("h2","",title);
    heading.append(node("span","hint",hint));
    const maxButton=tool("",()=>{
      if (maximized===panel) closePanel();
      else {
        closePanel();
        maximized=panel;
        panel.classList.add("panel-max");
        maxButton.replaceChildren(icon("collapse"));
        maxButton.setAttribute("aria-label","Restore "+title);
        maxButton.setAttribute("aria-pressed","true");
      }
    },"expand");
    maxButton.classList.add("pmax");
    maxButton.setAttribute("aria-label","Expand "+title);
    maxButton.setAttribute("aria-pressed","false");
    panel.resetMax=()=>{
      maxButton.replaceChildren(icon("expand"));
      maxButton.setAttribute("aria-label","Expand "+title);
      maxButton.setAttribute("aria-pressed","false");
    };
    heading.append(maxButton);
    panel.append(heading);
    if (choices) {
      const selector=node("div","portfolio-chart-tabs");
      selector.setAttribute("role", "group");
      selector.setAttribute("aria-label",title+" mode");
      for (const [key,label] of choices.items) {
        const tab=tool(label,()=>{
          choices.set(key);
          for (const entry of selector.children) entry.setAttribute("aria-pressed",String(entry.value===key));
          renderPanel(id);
        });
        tab.value=key;
        tab.setAttribute("aria-pressed",String(key===choices.value));
        selector.append(tab);
      }
      panel.append(selector);
    }
    const chart=node("div",id==="portfolio-timeline"?"project-timeline-surface":"chart-box portfolio-chart");
    panel.append(chart);
    panels.set(id,chart);
    charts.append(panel);
  }

  function closePanel() {
    if (!maximized) return;
    maximized.classList.remove("panel-max");
    maximized.resetMax();
    maximized=null;
  }

  function filterBy(key,value) {
    const selector=filters[key];
    selector.value=selector.value===value?"":value;
    refresh();
  }

  function renderPanel(id) {
    const frame=panels.get(id);
    const renderers = {
      "portfolio-activity":()=>visuals.activity(visible,records,filterBy),
      "portfolio-capacity":()=>visuals.capacityChart(visible,capacityMode,color,openInspector),
      "portfolio-exposure":()=>visuals.breakdown(visible,breakdownMode,filterBy,stateColors),
      "portfolio-delivery":()=>visuals.delivery(visible,color,openInspector),
      "portfolio-timeline":()=>visible.length ? profile.schedule(visible.map(x=>x.project),{
        asOf:catalog.asOf, coverage:filters.track.value, state:timelineState
      }) : node("p","portfolio-chart-empty","No projects match these filters.")
    };
    frame.replaceChildren(renderers[id]());
  }

  function refresh() {
    const { search,state,stage,track,evidence,year,following }=filters;
    visible=records.filter(fact=>{
      const { project,first }=fact;
      return data.matches(project,search.value)
        && (!state.value || fact.states.includes(state.value))
        && (!stage.value || fact.stage===stage.value)
        && (!track.value || fact.tracks.includes(track.value))
        && data.hasCoverage(project,evidence.value)
        && (!year.value || (first && (first.date.startsWith(year.value) || visuals.quarter(first.date)===year.value)))
        && (!following.value || data.follows(project.id));
    });
    colorLegend=[...new Map(records.map(fact=>{const category=color(fact);return [category.label,category];})).values()];
    byId("tableCount").textContent="("+visible.length+" of "+records.length+")";
    renderKpis();
    drawRows();
    for (const id of panels.keys()) renderPanel(id);
    syncSelection();
  }

  function readCompared() {
    try {
      const saved=JSON.parse(data.storage.get(compareKey));
      return Array.isArray(saved) ? [...new Set(saved)].filter(id=>records.some(fact=>fact.project.id===id)).slice(0,maxCompare) : [];
    } catch { return []; }
  }

  function syncCompared() {
    const label = compared.length ? "Compare ("+compared.length+")" : "Compare";
    byId("project-compare-open").textContent=label;
    if (railCompare) railCompare.textContent=label;
    for (const el of document.querySelectorAll("[data-project-compare], .research-pin-compare")) {
      const fact=el.dataset.projectCompare ? records.find(item=>item.project.id===el.dataset.projectCompare) : names.get(el.dataset.deal);
      if (!fact) continue;
      const pressed=compared.includes(fact.project.id);
      const description=(pressed?"Remove from comparison ":"Compare ")+fact.project.name;
      el.setAttribute("aria-pressed",String(pressed));
      el.setAttribute("aria-label",description);
      el.title=description;
      if (el.id==="project-inspector-compare") el.textContent=pressed?"In compare":"Compare";
    }
  }

  function toggleCompare(name, rerender=true) {
    const fact=names.get(name);
    if (!fact) return;
    const id=fact.project.id;
    if (compared.includes(id)) compared=compared.filter(item=>item!==id);
    else if (compared.length<maxCompare) compared.push(id);
    else {
      notice("Compare up to "+maxCompare+" projects. Remove one to add another.");
      if (!comparison.open) openComparison();
      return;
    }
    data.storage.set(compareKey,JSON.stringify(compared));
    syncCompared();
    if (comparison.open && rerender) renderComparison();
  }

  const comparison=node("dialog","research-dialog workspace-comparison");
  comparison.setAttribute("aria-labelledby","project-compare-title");
  const compareBody=node("div","research-body");
  const compareHeader=node("div","research-dialog-header");
  const compareTitle=node("h2","","Project comparison");
  compareTitle.id="project-compare-title";
  compareHeader.append(compareTitle,tool("Close",()=>comparison.close(),"close"));
  comparison.append(compareHeader,compareBody);
  document.body.append(comparison);
  byId("project-compare-open").addEventListener("click",openComparison);

  function openComparison() {
    if (!catalog || comparison.open) return;
    renderComparison();
    comparison.showModal();
  }

  function renderComparison() {
    const selected=compared.map(id=>records.find(fact=>fact.project.id===id));
    const available=records.filter(fact=>!compared.includes(fact.project.id));
    comparison.style.setProperty("--compare-cols",Math.max(2,selected.length));
    const controls=node("div","research-inline");
    const add=node("select","research-input");
    add.setAttribute("aria-label","Add project to comparison");
    add.add(new Option("Select project…",""));
    for (const fact of available.toSorted((a,b)=>a.project.name.localeCompare(b.project.name))) add.add(new Option(fact.project.name,fact.project.name));
    const submit=tool("Add",()=>{ if(add.value) toggleCompare(add.value); });
    submit.disabled=selected.length>=maxCompare;
    add.disabled=submit.disabled;
    const count=node("span","research-caption",selected.length+" / "+maxCompare+(selected.length===maxCompare?" · Remove a project to add another.":""));
    const clear=tool("Clear all",()=>{
      compared=[];
      data.storage.set(compareKey,"[]");
      syncCompared();
      renderComparison();
    });
    clear.disabled=!selected.length;
    controls.append(add,submit,clear,count);
    compareBody.replaceChildren(controls);

    if (!selected.length) {
      compareBody.append(node("p","research-empty","Add projects to compare capacity, counterparties, permits, and milestones side by side."));
      return;
    }
    const wrap=node("div","research-comparison-wrap");
    wrap.tabIndex=0;
    wrap.setAttribute("role","region");
    wrap.setAttribute("aria-label","Compare selected projects");
    const matrix=node("table","research-comparison");
    const thead=node("thead");
    const head=node("tr");
    head.append(node("th","","Project"));
    for (const fact of selected) {
      const cell=node("th");
      cell.scope="col";
      const jump=link(fact.project.name,data.projectUrl(fact.project.id),"research-event-name");
      cell.append(jump,tool("Remove",()=>toggleCompare(fact.project.name)));
      head.append(cell);
    }
    thead.append(head);
    matrix.append(thead);
    const tbody=node("tbody");
    const specs=[
      ["Location",x=>x.project.location], ["Stage evidence",x=>visuals.stages[x.stage]], ["Developer / lessor",x=>x.developer],
      ["Tenant / customer",x=>x.tenant], ["Power provider",x=>x.provider], ["Coverage",x=>x.tracks.map(track=>data.tracks[track]).join(" · ")],
      ...Object.entries(window.projectCapacity.modes).map(([key,label])=>[label,x=>capEvidence(x,key)]), ["Open approvals",x=>x.approvals.map(p=>p.name+" · "+data.approvalStatuses[p.status]).join("; ")],
      ["Delivery to watch",x=>milestoneLink(x,x.watch)], ["Latest recorded milestone",x=>milestoneLink(x,x.latest)],
      ["Linked sectors",x=>[...new Set(x.project.links.map(item=>data.sectors[item.sector]))].join(" · ")]
    ];
    for(const [label,definition] of specs) {
      const row=node("tr");
      const key=node("th","",label);
      key.scope="row";
      row.append(key);
      for (const fact of selected) {
        const cell=node("td");
        cell.append(definition(fact) || "—");
        row.append(cell);
      }
      tbody.append(row);
    }
    matrix.append(tbody);
    wrap.append(matrix);
    compareBody.append(wrap);
  }

  function capEvidence(fact,key,compact=false) {
    const capacity=fact[key];
    if (capacity.mw == null) {
      const missing=node("span","project-capacity-unknown",compact ? "—" : "— · " + capacity.basis);
      if (compact) missing.setAttribute("aria-label",capacity.basis);
      return missing;
    }
    const cell=node("span",compact ? "workspace-capacity-inline" : "",visuals.capacityText(capacity));
    if (!compact) cell.append(node("small","",capacity.basis));
    const citations=node("span","comparison-citations");
    for (const [index,source] of capacity.sources.entries()) {
      const citation=profile.sourceLink(fact.project,source,true);
      if (compact) citation.firstChild.remove();
      else if (capacity.sources.length>1) citation.firstChild.textContent="Source "+(index+1);
      citations.append(citation);
    }
    cell.append(citations);
    return cell;
  }

  function milestoneLink(fact,event) {
    if (!event) return "";
    const value=link(event.title,data.projectUrl(fact.project.id,event.phase,event.id),"research-link");
    value.append(node("small","",data.dateLabel(event)+" · "+data.statuses[event.status]));
    return value;
  }

  const inspectorTab = byId("project-inspector-tab");
  const hideButton = byId("project-inspector-hide");
  const sizeButton=byId("project-inspector-size");
  const fullButton=byId("project-inspector-full");
  const closeButton=byId("project-inspector-close");
  const inspectorCompare=byId("project-inspector-compare");
  const inspectorControls=mountInspectorControls(inspector, {
    widthButton:sizeButton,
    fullButton,
    scroller:inspectorBody,
    wide:()=>inspector.hasAttribute("data-expanded"),
    onWidth:wide=>inspector.toggleAttribute("data-expanded",wide),
    onFullscreen:syncInspectorContext
  });
  inspectorTab.prepend(icon("back"));
  hideButton.prepend(icon("hide"));
  hideButton.addEventListener("click", () => {
    setInspectorCollapsed(true);
    inspectorTab.focus({ preventScroll: true });
  });
  inspectorTab.addEventListener("click", () => {
    setInspectorCollapsed(false);
    inspectorTitle.focus({ preventScroll: true });
  });
  closeButton.append(icon("close"));
  closeButton.addEventListener("click", closeInspector);
  inspectorCompare.addEventListener("click",()=>{if(current) toggleCompare(current.name);});

  function syncSelection() {
    for (const row of tableBody.querySelectorAll("[data-project]")) row.classList.toggle("ux-sel",row.dataset.project===current?.id);
    for (const el of charts.querySelectorAll("[data-project-select]")) el.classList.toggle("chart-selected",el.dataset.projectSelect===current?.id);
    for (const row of rail.querySelectorAll(".deal-rail-row")) row.classList.toggle("rail-selected",row.dataset.name===current?.name);
  }

  function projectFromQuery(query) {
    return records?.find(fact=>fact.project.id===query.get("project"))?.project;
  }

  function syncInspectorContext() {
    const isolated=(mobileInspector.matches || inspectorControls.isFullscreen()) && !inspector.hidden && inspectorTab.hidden;
    for (const region of document.querySelectorAll(".project-dashboard > :is(.project-skip,.top,.dashboard-workspace,.bottom,.forge2-mobile-toolbar)")) {
      region.inert=isolated;
    }
  }
  mobileInspector.addEventListener("change",syncInspectorContext);

  function setInspectorCollapsed(collapsed) {
    if (collapsed) inspectorControls.setFullscreen(false);
    inspector.toggleAttribute("data-collapsed", collapsed);
    inspector.inert = collapsed;
    inspectorTab.hidden = !collapsed;
    if (collapsed) {
      inspectorTab.querySelector("span").textContent = current.name;
      inspectorTab.setAttribute("aria-label", "Reopen project inspector for " + current.name);
    } else inspectorTab.classList.remove("pulse");
    syncInspectorContext();
  }

  function showInspector(project, { phaseId, eventId, targetSection } = {}) {
    const collapsed = !inspectorTab.hidden;
    const changed = current?.id !== project.id;
    current=project;
    inspectorTitle.textContent=project.name;
    inspectorCompare.dataset.projectCompare=project.id;
    inspectorBody.replaceChildren(profile.render(project,{ asOf:catalog.asOf, phaseId, eventId, onFollow:refresh }));
    inspector.hidden=false;
    setInspectorCollapsed(collapsed);
    if (collapsed && changed) pulseInspectorTab(inspectorTab);
    inspectorBody.scrollTop=0;
    syncSelection();
    syncCompared();
    if (!collapsed) inspectorTitle.focus({preventScroll:true});
    const target=targetSection || (eventId ? "event-"+eventId : "");
    if (target) requestAnimationFrame(()=>{
      const el=document.getElementById(target);
      if (el && inspectorBody.contains(el)) {
        el.scrollIntoView({block:"start",inline:"nearest"});
        if (inspectorTab.hidden && el.tabIndex===-1 && target.startsWith("event-")) el.focus({preventScroll:true});
      }
    });
  }

  function openInspector(id, trigger, { phaseId, eventId, targetSection } = {}) {
    const project=records?.find(fact=>fact.project.id===id)?.project;
    if (!project) return;
    if (!current && trigger) restoreFocus=trigger;
    const url=new URL(location.href);
    url.searchParams.set("project",id);
    for (const [key,value] of [["phase",phaseId],["event",eventId],["section",targetSection==="site-intelligence"?targetSection:undefined]]) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    if (!current) history.pushState({ ...history.state,projectInspector:true },"",url);
    else history.replaceState(history.state,"",url);
    showInspector(project,{ phaseId,eventId,targetSection });
  }

  function hideInspector() {
    if (!current) return;
    current=null;
    inspector.hidden=true;
    inspectorControls.setFullscreen(false);
    setInspectorCollapsed(false);
    inspectorBody.replaceChildren();
    syncSelection();
    if (restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    else main.focus({preventScroll:true});
    restoreFocus=undefined;
  }

  function closeInspector() {
    if (!current) return;
    if (history.state?.projectInspector) {
      history.back();
      return;
    }
    const url=new URL(location.href);
    for (const key of ["project","phase","event","section"]) url.searchParams.delete(key);
    history.replaceState(history.state,"",url);
    hideInspector();
  }

  function syncRoute() {
    const query=new URLSearchParams(location.search);
    const project=projectFromQuery(query);
    if (project) showInspector(project,{phaseId:query.get("phase"),eventId:query.get("event"),targetSection:query.get("section")});
    else hideInspector();
  }

  function captureRoundTrip(event) {
    const target = event.target.closest("a[data-comp-project]");
    if (!target) return;
    const scroll = table.closest(".table-wrap");
    const snapshot = {
      filters: Object.fromEntries(Object.entries(filters).map(([key, control]) => [key, control.value])),
      route: location.search, sorter, showAllColumns, tableMode: bottom.dataset.state,
      top: scroll.scrollTop, left: scroll.scrollLeft, charts: main.scrollTop, page: window.scrollY,
      inspector: inspectorBody.scrollTop, collapsed: !inspectorTab.hidden, wide: inspector.hasAttribute("data-expanded"),
      fullscreen: inspectorControls.isFullscreen(),
      capacityMode, breakdownMode, timelineMonth: timelineState.month, timelineZoom: timelineState.zoom,
      timelineExpanded: [...timelineState.expanded]
    };
    try { sessionStorage.setItem(returnKey(target.dataset.compProject), JSON.stringify(snapshot)); } catch {}
  }
  document.addEventListener("click", captureRoundTrip, true);
  document.addEventListener("auxclick", captureRoundTrip, true);

  function restoreWorkspace() {
    if (!returnState) return;
    for (const [key, control] of Object.entries(filters)) {
      const value = returnState.filters?.[key];
      if (typeof value !== "string") continue;
      if (control.tagName === "INPUT" || Array.from(control.options).some(option => option.value === value)) control.value = value;
    }
    const restoredSortKey = ({it:"contracted",power:"utility"})[returnState.sorter?.key] || returnState.sorter?.key;
    if (columns.some(([key, , get]) => key === restoredSortKey && get)) {
      sorter = {...returnState.sorter,key:restoredSortKey};
    }
    showAllColumns = !!returnState.showAllColumns;
    columnButton.setAttribute("aria-pressed", String(showAllColumns));
    columnButton.textContent = showAllColumns ? "Fewer columns" : "More columns";
    if (panelStates.includes(returnState.tableMode)) setPane(returnState.tableMode, false);
    const restoredMode = ({it:"contracted",power:"utility"})[returnState.capacityMode] || returnState.capacityMode;
    if (Object.hasOwn(window.projectCapacity.modes,restoredMode)) capacityMode = restoredMode;
    if (["stage","state"].includes(returnState.breakdownMode)) breakdownMode = returnState.breakdownMode;
    timelineState.month = returnState.timelineMonth;
    timelineState.zoom = returnState.timelineZoom;
    timelineState.expanded = new Set(returnState.timelineExpanded || []);
    const prior = new URLSearchParams(returnState.route);
    const url = new URL(location.href);
    for (const key of ["project","phase","event","section","view"]) {
      const value = prior.get(key);
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    url.searchParams.delete("resume");
    history.replaceState(history.state, "", url);
  }

  function restoreWorkspaceScroll() {
    if (!returnState) return;
    if (current && returnState.wide) sizeButton.click();
    if (current && returnState.collapsed) setInspectorCollapsed(true);
    if (current && returnState.fullscreen && !returnState.collapsed) inspectorControls.setFullscreen(true);
    const scroll = table.closest(".table-wrap");
    requestAnimationFrame(() => {
      scroll.scrollTo(returnState.left || 0, returnState.top || 0);
      main.scrollTop = returnState.charts || 0;
      inspectorBody.scrollTop = returnState.inspector || 0;
      if (matchMedia("(max-width: 680px)").matches) window.scrollTo(0, returnState.page || 0);
    });
  }

  window.addEventListener("popstate",syncRoute);
  document.addEventListener("click", event=>{
    const anchor=event.target.closest("a[href]");
    if (!anchor || anchor.target || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !catalog) return;
    const target=new URL(anchor.href);
    if (target.origin!==location.origin || target.pathname!==new URL(data.projectUrl()).pathname) return;
    const project=projectFromQuery(target.searchParams);
    if (!project) return;
    event.preventDefault();
    anchor.closest("dialog[open]")?.close();
    if (comparison.open) comparison.close();
    openInspector(project.id,anchor,{ phaseId:target.searchParams.get("phase"),eventId:target.searchParams.get("event"),targetSection:target.searchParams.get("section") });
  });
  tableBody.addEventListener("click", event=>{
    if (event.target.closest("a,button,input,.project-comp-shortcuts")) return;
    const row=event.target.closest("[data-project]");
    if (row) openInspector(row.dataset.project,row.querySelector(".deal-name"));
  });
  document.addEventListener("keydown", event=>{
    if (event.key!=="Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (!navMenu.hidden) { navOpen(false); navButton.focus(); }
    else if (current && inspectorTab.hidden) closeInspector();
    else closePanel();
  });

  function railHeading(label) { rail.append(node("div","dashboard-rail-heading",label)); }
  function railJump(label,action) {
    const jump=button(label,action);
    jump.className="dashboard-rail-jump";
    rail.append(jump);
    return jump;
  }
  function jumpTo(id) {
    const panel=byId(id);
    if (!panel) return;
    panel.scrollIntoView({block:"start"});
    const title=panel.querySelector("h2");
    if (title) {
      title.tabIndex=-1;
      title.focus({preventScroll:true});
    }
  }
  railHeading("Workspace");
  railJump("Portfolio timeline",()=>jumpTo("portfolio-timeline"));
  railJump("Projects table",()=>{
    if(bottom.dataset.state==="collapsed") setPane("expanded");
    bottom.scrollIntoView({block:"end"});
    const tableTitle=bottom.querySelector("h2");
    tableTitle.tabIndex=-1;
    tableTitle.focus({preventScroll:true});
  });
  const railCompare=railJump("Compare",openComparison);
  railHeading("Chart panels");

  function setupCharts() {
    chartPanel("portfolio-activity","Campus activity","First recorded milestone by quarter");
    chartPanel("portfolio-capacity","Disclosed capacity","Reviewed figures · separated by basis and status",{
      choices:{ items:Object.entries(window.projectCapacity.modes),value:capacityMode,set:mode=>{capacityMode=mode;} }
    });
    chartPanel("portfolio-exposure","Portfolio breakdown","Click a segment to filter the workspace",{
      choices:{ items:[["stage","Project stage"],["state","State"]],value:breakdownMode,set:mode=>{breakdownMode=mode;} }
    });
    chartPanel("portfolio-delivery","Delivery outlook","Next published target for each campus");
    chartPanel("portfolio-timeline","Portfolio timeline","Cited workstreams and delivery milestones",{full:true});
    for (const [id,frame] of panels) {
      if (id==="portfolio-timeline") continue;
      railJump(frame.parentElement.querySelector("h2").firstChild.textContent,()=>jumpTo(id));
    }
  }

  function prepareFilters() {
    const states=[...new Set(records.flatMap(fact=>fact.states))].sort();
    for (const state of states) filters.state.add(new Option(state,state));
    for (const [key,label] of Object.entries(visuals.stages)) filters.stage.add(new Option(label,key));
    for (const [key,label] of Object.entries(data.tracks)) filters.track.add(new Option("Has "+label.toLowerCase(),key));
    for (const [key,label] of Object.entries(data.coverage)) if (key!=="all") filters.evidence.add(new Option(label,key));
    const quarters=[...new Set(records.flatMap(fact=>fact.first?[visuals.quarter(fact.first.date)]:[]))].sort().reverse();
    for(const year of [...new Set(quarters.map(q=>q.slice(0,4)))]) {
      filters.year.add(new Option(year,year));
      for(const q of quarters.filter(value=>value.startsWith(year))) filters.year.add(new Option("↳ "+visuals.quarterLabel(q),q));
    }
    for (const field of Object.values(filters)) field.addEventListener(field.type==="search"?"input":"change",refresh);
    document.querySelector(".filters").addEventListener("submit",event=>event.preventDefault());
  }

  function setupRail() {
    const categorySelect = { select:filters.color, legend:()=>colorLegend, dealColumn:"project" };
    window.mountDealRail(rail, tableBody, {
      id:"projects", noun:"projects", allowMobile:true, rowName:row=>row.dataset.name,
      comparison:()=>({ inCompare:name=>compared.includes(names.get(name)?.project.id), toggleCompare }),
      profile:{
        deals:()=>records.map(fact=>({deal:fact.project.name,fact})),
        selectDeal:name=>openInspector(names.get(name)?.project.id,document.activeElement)
      },
      config:{
        announced:item=>item.fact.first?.date, category:item=>color(item.fact),
        groups:{ State:item=>item.fact.states.join(" / "), "Project stage":item=>visuals.stages[item.fact.stage],
          "Lead track":item=>data.tracks[item.fact.lead] },
        colorBy:categorySelect
      }
    });
    new MutationObserver(syncSelection).observe(rail.querySelector(".deal-rail-items"),{childList:true});
    window.mountDealColorControls(categorySelect,["project table","pinned projects"]);
  }

  window.addEventListener("storage",event=>{
    if (!catalog) return;
    if (event.key===data.watchKey) refresh();
    if (event.key===compareKey) {
      compared=readCompared();
      syncCompared();
      if (comparison.open) renderComparison();
    }
  });

  async function load() {
    try {
      catalog=await data.load();
      records=catalog.projects.map(project=>visuals.buildFacts(project,catalog.asOf));
      names=new Map(records.map(fact=>[fact.project.name,fact]));
      compared=readCompared();
      const milestoneCount=records.reduce((total,fact)=>total+fact.project.milestones.length,0);
      byId("meta").replaceChildren(node("span","",records.length+" campuses · "+milestoneCount+" milestones"),
        node("span","meta-divider"," · "),node("span","meta-as-of","Evidence as of "+catalog.asOf));
      prepareFilters();
      restoreWorkspace();
      setupCharts();
      drawHead();
      refresh();
      setupRail();
      syncCompared();
      main.setAttribute("aria-busy","false");
      if (!returnState && initialQuery.get("view")==="timeline" && !initialQuery.has("project")) requestAnimationFrame(()=>jumpTo("portfolio-timeline"));
      syncRoute();
      restoreWorkspaceScroll();
    } catch (error) {
      console.error(error);
      main.setAttribute("aria-busy","false");
      const notice=byId("project-error");
      notice.replaceChildren("Project workspace unavailable. ",tool("Reload",()=>location.reload()));
      notice.hidden=false;
    }
  }
  load();
})();
