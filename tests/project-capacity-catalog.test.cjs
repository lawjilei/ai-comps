/* Run against migrated repository, not the standalone bundle. */
const test=require('node:test');const assert=require('node:assert/strict');
const C=require('../assets/project-capacity.js');
const {asOf,projects}=require('../projects/records.json');
const map=new Map(projects.map(p=>[p.id,C.facts(p,asOf)]));
const mw=(id,mode)=>map.get(id)[mode].mw;
test('24 records, every reviewed mode validates and has a citation',()=>{assert.equal(projects.length,24);for(const p of projects){for(const mode of Object.keys(C.modes)){const v=map.get(p.id)[mode];if(p.capacityReview[mode]){assert.notEqual(v.mw,null,p.id+' '+mode+' '+v.basis);assert.ok(v.sources.length);assert.equal(v.issues.length,0);}else assert.equal(v.mw,null);}}});
test('coverage counts after proposed data additions',()=>{assert.equal(projects.filter(p=>p.capacityStages?.length).length,18);const expected={contracted:8,utility:14,energized:2,live:5};for(const [mode,n] of Object.entries(expected))assert.equal([...map.values()].filter(p=>p[mode].mw!==null).length,n,mode);});
test('known disjoint campus amounts; not legacy aggregate or cumulative milestone sums',()=>{for(const [id,mode,value] of [['beacon-point','contracted',704],['beacon-point','utility',1000],['iren-horizon','contracted',200],['whitefiber-nc1','live',40],['river-bend','contracted',245],['galaxy-helios','contracted',526],['galaxy-helios','utility',800],['galaxy-helios','energized',200],['galaxy-helios','live',133],['polaris-forge-1','contracted',400],['polaris-forge-1','live',250],['polaris-forge-1','energized',250],['stargate-milam','contracted',753],['ports-technology-campus','contracted',8024],['ports-technology-campus','utility',10000],['pennsylvania-digital-i','utility',1350]])assert.equal(mw(id,mode),value,id+' '+mode);});
test('unknowns, targets, handover and explicit zero cases',()=>{for(const [id,mode] of [['iren-horizon','live'],['river-bend','energized'],['stargate-abilene','live'],['colossus','contracted'],['fluidstack-cameron','utility'],['project-matador','contracted'],['project-rainier','live']])assert.equal(mw(id,mode),null,id);assert.equal(mw('ports-technology-campus','live'),0);assert.equal(mw('stargate-milam','live'),0);});

test('reviewed generation keeps the design and regulatory context independently cited', () => {
  const shackelford = map.get('stargate-shackelford').utility;
  assert.equal(shackelford.mw, 2582);
  assert.equal(shackelford.status, 'approved');
  assert.deepEqual(shackelford.sources, ['abi1-design-review', 'abi1-air-permit']);
  const mcCloud = map.get('meta-el-paso').utility;
  assert.equal(mcCloud.mw, 366);
  assert.equal(mcCloud.status, 'planned');
  assert.deepEqual(mcCloud.sources, ['erock-nov26-construction', 'bridge']);
});
