const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),get=p=>fs.readFileSync(path.join(root,p),'utf8');
const common=get('health-asset-simulation.html');
const legacy=get('body-palette.html');
const isReviewedRelease=/<meta name="bp-reviewed-release" content="[^"<>]+">/.test(common);
if(!isReviewedRelease)assert.equal(legacy,common,'Legacy entry must use the same generated experience');
for(const file of ['health-asset-simulation.html','body-palette.html','BODY_PALETTE_offline.html','survey-preview.html']){
 const html=get(file);assert(!html.includes('株式会社ニップン'),'Reference company leaked into '+file);
 for(const [,ref]of html.matchAll(/(?:src|href)="(assets\/[^"?]+)(?:\?[^"]*)?"/g))assert(fs.existsSync(path.join(root,ref)),'Missing published dependency '+ref);
}
for(const f of ['simulator-core.js','min/simulator-core.js','health-ocr.js','min/health-ocr.js','mobile-experience.css','bp-brand.css','intent-experience.js'])assert.equal(get('assets/'+f),get('nippn/assets/'+f),'Approved calculation or presentation drift: '+f);
for(const name of ['projectAsset','simulate','computeLifespan','computeExerciseValue'])assert(get('assets/simulator-core.js').includes('function '+name+'('));
for(const file of ['health-asset-simulation.html','body-palette.html','BODY_PALETTE_offline.html'])assert(get(file).includes('id="chart"')&&get(file).includes('id="age80box"')&&get(file).includes('id="lifespanResult"'));
const offline=get('BODY_PALETTE_offline.html');
const reference = get('nippn/index.html');
for (const html of [common, legacy, offline]) assert.match(html, /<details [^>]*id="economicAssumptions">/);
for (const id of ['currentCostAssumption', 'changedCostAssumption', 'exerciseCostAssumption']) {
  for (const html of [common, legacy, offline, reference]) {
    assert.match(html, new RegExp(`<input id="${id}"[^>]*value="0"`), 'Example costs require explicit selection');
  }
}
for(const html of [common,legacy])assert.match(html, /id="financialExample">費用の仮例を入れて試す/);
assert.match(legacy, /src="assets\/retirement-breakdown\.js\?v=/);
if(isReviewedRelease){
 assert.match(common, /<link rel="canonical" href="https:\/\/takase-creator\.github\.io\/fractal-health-asset-simulation\/health-asset-simulation\.html">/);
 assert.match(common, /<meta name="robots" content="noindex,nofollow">/);
 for(const id of ['bp-ocr-worker','bp-ocr-language','ocrFile','ocrReview','checkupAssetScenario','inlineAssetResults'])assert(common.includes(`id="${id}"`)||common.includes(`.id = '${id}'`)||common.includes(`.id='${id}'`),'Missing reviewed release feature '+id);
}
for(const html of isReviewedRelease?[offline,common]:[offline]){
 assert(html.includes('data:image/webp;base64,'));
 assert(!/<script\s+[^>]*src="assets\//.test(html));
 assert.match(html, /id="retirementBreakdownTitle"/);
 for(const [i,m]of [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].entries()){
  if(/type="(?:application\/octet-stream|text\/plain)"/.test(m[1]))continue;
  new vm.Script(m[2],{filename:'standalone-'+i});
 }
}
console.log('PASS: shared entries keep approved calculations, layout assets, dependencies, company separation and standalone script syntax.');
