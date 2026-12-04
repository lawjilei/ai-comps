#!/usr/bin/env python3
"""Generate a local migration in a checked-out copy. Default is dry run; no GitHub calls."""
import argparse, json, pathlib, hashlib, difflib, shutil
P=pathlib.Path(__file__).resolve().parents[1]
a=argparse.ArgumentParser();a.add_argument('repo',type=pathlib.Path);a.add_argument('--apply',action='store_true');a.add_argument('--patch',type=pathlib.Path);args=a.parse_args();root=args.repo.resolve()
manifest=json.loads((P/'projects/capacity-proposals.json').read_text())
changes={}
def read(path): return (root/path).read_text()
def replace(s,old,new):
    if s.count(old)!=1: raise ValueError('Expected exactly one match: '+old[:110])
    return s.replace(old,new,1)
def blob(s):
    b=s.encode();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
for path,sha in manifest['baseBlobs'].items():
    if blob(read(path))!=sha: raise SystemExit('Base mismatch for '+path+'; inspect changes and rebase manually (no files written).')
# New module must not overwrite an existing unrelated file.
for path in ['assets/project-capacity.js','tests/project-capacity.test.cjs','tests/project-capacity-catalog.test.cjs']:
    if (root/path).exists(): raise SystemExit('New file already exists: '+path)
    changes[path]=(P/path).read_text()
path='projects/records.json'; original=read(path); catalog=json.loads(original)
assert catalog['asOf']==manifest['asOf']; assert set(x['id'] for x in catalog['projects'])==set(manifest['projects'])
for project in catalog['projects']:
    proposed=manifest['projects'][project['id']]; phases={p['id'] for p in project['phases']}
    for k,v in proposed.get('sources',{}).items():
        assert k not in project['sources'] or project['sources'][k]==v;project['sources'][k]=v
    for ph in proposed.get('phases',[]):
        assert ph['id'] not in phases;project['phases'].append(ph);phases.add(ph['id'])
    if proposed.get('add'):
        project.setdefault('capacityStages',[]).extend(proposed['add'])
    points=project.get('capacityStages',[]); keys={p['phase']+':'+p['stage']:p for p in points}; assert len(keys)==len(points)
    for k,v in proposed.get('expectedExisting',{}).items():
        assert keys[k]==v, (project['id'],k,'existing point mismatch')
    review={}
    for stage,r in proposed.get('review',{}).items():
        refs=[]
        for k,scope in r['points'].items():
            p=keys[k];assert p['stage']==stage and p['phase'] in phases and p['source'] in project['sources']
            fp=json.dumps([p['phase'],p['stage'],p['mw'],p['source'],p['basis'],p.get('estimated',False),p.get('qualifier','')],ensure_ascii=False,separators=(',',':'))
            refs.append({'key':k,'scope':scope,'fingerprint':fp})
        assert set(r['points'])=={k for k,p in keys.items() if p['stage']==stage}
        review[stage]={**r,'points':refs,'reviewedAsOf':catalog['asOf']}
    project['capacityReview']=review;project['capacityNotes']=proposed['notes']
changes[path]=json.dumps(catalog,indent=2,ensure_ascii=False)+'\n'
# Keep all unrelated chart behavior byte-for-byte.
path='assets/project-portfolio-charts.js';s=read(path)
s=replace(s,'const { node, button, eventDate } = window.projectProfile;','const { node, button, eventDate, sourceLink } = window.projectProfile;\n  const engine = window.projectCapacity;')
start=s.index('  const capacityLabels =');end=s.index('  const yearFormat =',start);s=s[:start]+s[end:]
start=s.index('  function capacity(project, track)');end=s.index('  function buildFacts(',start);s=s[:start]+'  const capacityText = engine.capacityText;\n\n'+s[end:]
s=replace(s,'it: capacity(project, "it"), power: capacity(project, "power"),','...engine.facts(project, asOf),')
start=s.index('  function capacityChart(');end=s.index('  function breakdown(',start)
s=s[:start]+(P/'assets/capacity-chart-function.txt').read_text()+'\n'+s[end:];changes[path]=s
path='assets/project-workspace.js';s=read(path)
s=replace(s,'let capacityMode = "it";','let capacityMode = "contracted";')
s=replace(s,'["it","IT MW", x=>x.it?.mw, x=>visuals.capacityText(x.it)],\n    ["power","Power MW", x=>x.power?.mw, x=>visuals.capacityText(x.power)],','["contracted","Contracted IT MW", x=>x.contracted?.mw, x=>capEvidence(x,"contracted")],\n    ["utility","Utility / gross MW", x=>x.utility?.mw, x=>capEvidence(x,"utility")],\n    ["energized","Energized MW", x=>x.energized?.mw, x=>capEvidence(x,"energized")],\n    ["live","Live IT MW", x=>x.live?.mw, x=>capEvidence(x,"live")],')
s=replace(s,'new Set(["power","provider","approvals","evidence","links","latest"])','new Set(["utility","energized","live","provider","approvals","evidence","links","latest"])')
s=replace(s,'    const maxIT=Math.max(1,...visible.map(fact=>fact.it?.mw || 0));\n    const maxPower=Math.max(1,...visible.map(fact=>fact.power?.mw || 0));\n','    const groupMax = new Map();\n    for (const fact of visible) for (const key of Object.keys(window.projectCapacity.modes)) {\n      const v=fact[key]; if (v.mw == null) continue;\n      const k=key+"|"+v.group; groupMax.set(k,Math.max(1,groupMax.get(k)||0,v.mw));\n    }\n')
s=replace(s,'if (["it","power","links","approvals","evidence"].includes(key)) cell.classList.add("workspace-number");\n          if ((key==="it" || key==="power") && fact[key]) {\n            cell.title=fact[key].basis;\n            cell.style.setProperty("--project-heat", (8 + 34 * fact[key].mw / (key==="it" ? maxIT : maxPower)) + "%");\n          }','if (["contracted","utility","energized","live","links","approvals","evidence"].includes(key)) cell.classList.add("workspace-number");\n          if (Object.hasOwn(window.projectCapacity.modes,key)) {\n            const v=fact[key]; cell.title=v.basis;\n            if (v.mw != null) cell.style.setProperty("--project-heat",(8+34*v.mw/groupMax.get(key+"|"+v.group))+"%");\n          }')
s=replace(s,'["IT load",x=>capEvidence(x,"it")], ["Power capacity",x=>capEvidence(x,"power")],','...Object.entries(window.projectCapacity.modes).map(([key,label])=>[label,x=>capEvidence(x,key)]),')
s=replace(s,'if (!capacity) return "";','if (!capacity || capacity.mw == null) return node("span","project-capacity-unknown","— · "+(capacity?.basis || "Not disclosed"));')
s=replace(s,'if (columns.some(([key, , get]) => key === returnState.sorter?.key && get)) {\n      sorter = returnState.sorter;\n    }','const restoredSortKey = ({it:"contracted",power:"utility"})[returnState.sorter?.key] || returnState.sorter?.key;\n    if (columns.some(([key, , get]) => key === restoredSortKey && get)) {\n      sorter = {...returnState.sorter,key:restoredSortKey};\n    }')
s=replace(s,'if (["it","power"].includes(returnState.capacityMode)) capacityMode = returnState.capacityMode;','const restoredMode = ({it:"contracted",power:"utility"})[returnState.capacityMode] || returnState.capacityMode;\n    if (Object.hasOwn(window.projectCapacity.modes,restoredMode)) capacityMode = restoredMode;')
s=replace(s,'"Disclosed capacity","Project-level figures · shown by basis"','"Disclosed capacity","Reviewed figures · separated by basis and status"')
s=replace(s,'items:[["it","IT load"],["power","Power capacity"]]','items:Object.entries(window.projectCapacity.modes)')
# Avoid ranking incompatible utility/energized bases in a flat numeric table: sort group first.
s=replace(s,'const comparison=typeof left==="number"','if (["utility","energized","contracted","live"].includes(sorter.key)) {\n        const group=a[sorter.key].group.localeCompare(b[sorter.key].group);\n        if (group) return group;\n      }\n      const comparison=typeof left==="number"')
changes[path]=s
path='projects/index.html';s=read(path);s=replace(s,'<script src="../assets/project-portfolio-charts.js?v=1" defer></script>','<script src="../assets/project-capacity.js?v=1" defer></script>\n  <script src="../assets/project-portfolio-charts.js?v=capacity-2" defer></script>');s=replace(s,'project-workspace.js?v=switcher-1','project-workspace.js?v=capacity-2');changes[path]=s
# Use existing skin variables/classes; only layout addition.
path='assets/project-workspace.css';s=read(path);changes[path]=s+'\n/* Capacity evidence: layout only; retain active skin tokens. */\n.portfolio-capacity-evidence { display:flex; flex-wrap:wrap; gap:.35rem .65rem; padding-inline:.5rem; margin-bottom:.45rem; }\n.portfolio-capacity-group { margin-block:.65rem; }\n.portfolio-capacity-group h4 { margin:.35rem 0; font-size:.8rem; }\n.portfolio-capacity-missing { padding:.5rem; }\n.project-dashboard .portfolio-chart-tabs { flex-wrap:wrap; }\n.project-dashboard #dealTable[data-heatmap] td[data-k="utility"][style*="--project-heat"] { background:color-mix(in srgb,var(--project-series-3) var(--project-heat),transparent); }\n'
# Emit full unified patch with git-style path headers; no mutation until all checks pass.
parts=[]
for path,new in changes.items():
    old=read(path) if (root/path).exists() else ''
    if old==new: continue
    parts.append('diff --git a/'+path+' b/'+path+'\n'+('new file mode 100644\n' if not old else '')+''.join(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+path if old else '/dev/null',tofile='b/'+path)))
patch=''.join(parts)
if args.patch: args.patch.write_text(patch)
if args.apply:
    for path,new in changes.items():
        target=root/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(new)
print(('Applied' if args.apply else 'Dry run; no repository files changed:')+' '+str(len(changes))+' files. '+('Patch: '+str(args.patch) if args.patch else ''))
