/* Structured capacity only. No metric-label or milestone inference. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.projectCapacity = api;
})(typeof window !== 'undefined' ? window : globalThis, function() {
  'use strict';
  const modes = Object.freeze({contracted:'Contracted critical IT',utility:'Utility / gross',energized:'Energized',live:'Live IT'});
  const bases = Object.freeze({
    critical_it:'Critical IT', gross_load:'Gross facility load / allocation',
    utility_service:'Utility delivery capacity', generation:'Generation nameplate',
    energized_gross:'Energized gross power', energized_it:'Energized critical IT rating'
  });
  const allowed = {contracted:['critical_it'],utility:['gross_load','utility_service','generation'],energized:['energized_gross','energized_it'],live:['critical_it']};
  const statuses = {contracted:['executed'],utility:['contracted','conditional','allocated','planned','proposed','approved'],energized:['achieved'],live:['operational']};
  const format = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
  const key=p=>p.phase+':'+p.stage;
  const fingerprint=p=>JSON.stringify([p.phase,p.stage,p.mw,p.source,p.basis,p.estimated??false,p.qualifier??'']);
  function sourceOK(p,s){ const a=p.sources?.[s]; return Array.isArray(a)&&typeof a[0]==='string'&&typeof a[1]==='string'&&/^https:\/\//i.test(a[1]); }
  function summarize(project,stage,asOf){
    const missing=(reason,issues=[])=>({stage,mw:null,basis:reason,sources:[],status:'missing',issues});
    if(!own(modes,stage)) return missing('Unknown comparison mode');
    if(project.capacityStages != null && (!Array.isArray(project.capacityStages)||project.capacityStages.some(p=>!p||typeof p!=='object'))) return missing('Invalid capacity records');
    const points=(project.capacityStages||[]).filter(p=>p.stage===stage);
    const rule=project.capacityReview?.[stage];
    if(!rule) return missing(project.capacityNotes?.[stage]||'No reviewed comparable MW figure');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(asOf||'')||!/^\d{4}-\d{2}-\d{2}$/.test(rule.reviewedAsOf||'')||rule.reviewedAsOf>asOf) return missing('Review unavailable at catalog cutoff');
    if(!allowed[stage].includes(rule.basis)||!statuses[stage].includes(rule.status)||!['complete','partial'].includes(rule.coverage)||!Array.isArray(rule.points)||!rule.points.length||!rule.note) return missing('Invalid capacity review');
    const contextSources = rule.contextSources ?? [];
    if (!Array.isArray(contextSources) || contextSources.some(id => !sourceOK(project, id))) return missing('Invalid contextual capacity evidence');
    const byKey=new Map(); const errors=[];
    for(const p of points){if(byKey.has(key(p))) errors.push('Duplicate '+key(p)); byKey.set(key(p),p);}
    const used=new Set(), scopes=new Set(), selected=[];
    for(const ref of rule.points){
      if(!ref||typeof ref!=='object'){errors.push('Invalid reviewed reference');continue;}
      const p=byKey.get(ref.key);
      if(used.has(ref.key)||!Array.isArray(ref.scope)||!ref.scope.length||ref.scope.some(s=>typeof s!=='string'||!s||scopes.has(s))||new Set(ref.scope).size!==ref.scope.length){errors.push('Overlapping or invalid scope: '+ref.key);continue;}
      used.add(ref.key);ref.scope.forEach(s=>scopes.add(s));
      if(!p||fingerprint(p)!==ref.fingerprint||!Array.isArray(project.phases)||!project.phases.some(ph=>ph?.id===p.phase)||!Number.isFinite(p.mw)||p.mw<0||!sourceOK(project,p.source)||!['','~','Up to','At least','+','>'].includes(p.qualifier||'')||!p.basis){errors.push('Unreviewed or invalid evidence: '+ref.key);continue;}
      selected.push(p);
    }
    // Refuse an unexpected new phase, rather than silently dropping or adding it.
    if(points.some(p=>!used.has(key(p)))) errors.push('Unreviewed additional capacity point');
    if(errors.length||!selected.length) return missing('Capacity review requires reconciliation',errors);
    const upper=selected.some(p=>p.qualifier==='Up to'), lower=selected.some(p=>['At least','+','>'].includes(p.qualifier));
    if(upper&&lower) return missing('Mixed bounds cannot be aggregated');
    // A partial upper-bound observation is not a campus-wide upper bound.
    const estimated=selected.some(p=>p.estimated||p.qualifier==='~');
    const prefix=upper?'Up to':lower?'At least':estimated?'~':'';
    const mw=selected.reduce((sum,p)=>sum+p.mw,0);
    if(!Number.isFinite(mw)) return missing('Invalid aggregate');
    const sources = [...new Set([...selected.map(point => point.source), ...contextSources])];
    const qualifier = upper ? 'upper bound' : lower ? 'lower bound' : estimated ? 'approximate' : 'reported';
    return {stage,mw,prefix,suffix:'',estimated,coverage:rule.coverage,status:rule.status,
      group:[bases[rule.basis],rule.status,qualifier,rule.coverage].join(' / '),
      basis:bases[rule.basis]+' · '+rule.status+' · '+rule.note,note:rule.note,
      sources,points:selected,issues:[],reviewedAsOf:rule.reviewedAsOf};
  }
  function facts(project,asOf){return Object.fromEntries(Object.keys(modes).map(m=>[m,summarize(project,m,asOf)]));}
  function capacityText(v){if(!v||v.mw==null)return '—';return (v.prefix?(v.prefix==='~'?'~':v.prefix+' '):'')+format.format(v.mw)+' MW'+(v.coverage==='partial'?' · partial':'');}
  function groups(items,mode){
    const map=new Map();const missing=[];
    for(const item of items){const v=item[mode];if(!v||v.mw==null){missing.push(item);continue;}if(!map.has(v.group))map.set(v.group,[]);map.get(v.group).push(item);}
    return {groups:[...map].sort(([a],[b])=>a.localeCompare(b)).map(([label,items])=>({label,items:items.sort((a,b)=>b[mode].mw-a[mode].mw||a.project.name.localeCompare(b.project.name))})),missing:missing.sort((a,b)=>a.project.name.localeCompare(b.project.name))};
  }
  return {modes,bases,fingerprint,summarize,facts,capacityText,groups};
});
