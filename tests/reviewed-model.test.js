const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {project,studyYears}=require('../nippn/assets/reviewed-model.js');
const base={income:100,assets:100,saving:.5,retire:80,pension:0,living:0,rate:0,cost:10,changedCost:5,exerciseCost:2,loss:.1,changedLoss:0};
let p=project(base,79,'current');assert.deepEqual(p.arr,[100,130]);assert.equal(p.cumulativeMed,10);assert.equal(p.cumulativePT,10);
assert.deepEqual(project(base,79,'baseline').arr,[100,150]);assert.deepEqual(project(base,79,'changed').arr,[100,143]);
assert.deepEqual(project({...base,assets:-100,rate:.1},79,'current').arr,[-100,-70]);
assert.deepEqual(project({...base,retire:79,pension:20,living:30},79,'current').arr,[100,80]);
for(const age of [20,40,79]){
 const a=project(base,age,'baseline'),b=project(base,age,'current');assert.equal(a.arr.length,81-age);const delta=a.arr.at(-1)-b.arr.at(-1);assert.equal(delta,b.cumulativeMed+b.cumulativePT);
}
const compound=project({...base,assets:100,rate:.03},79,'current');assert.equal(compound.arr[1],133);
assert.deepEqual(compound.retirementYears, []);
const retired = project({...base,retire:78,pension:20,living:30,rate:.05},77,'current');
assert.deepEqual(retired.retirementYears, [
  {age:78,income:20,living:30,cost:10,investment:6.75},
  {age:79,income:20,living:30,cost:10,investment:6.0875},
]);
for (const [index,year] of retired.retirementYears.entries()) {
  assert.ok(Math.abs(retired.arr[index+2]-retired.arr[index+1]-(year.income-year.living-year.cost+year.investment)) < 1e-10);
}
assert.deepEqual(project({...base,assets:-100,retire:79,pension:20,living:30,rate:.05},79,'current').retirementYears,
  [{age:79,income:20,living:30,cost:10,investment:0}]);
const temporary = {age: 76, costPerMonth: 2, costMonths: 15, lossPerMonth: 3, lossMonths: 2};
const temporaryProjection = project(base, 75, 'current', temporary);
assert.deepEqual(temporaryProjection.arr, [100, 130, 130, 154, 184, 214]);
assert.equal(temporaryProjection.cumulativeMed, 50 + 30);
assert.equal(temporaryProjection.cumulativePT, 50 + 6);
assert.deepEqual(project(base, 79, 'current', {...temporary, age: 80}), project(base, 79, 'current'));
assert.deepEqual(project(base, 79, 'current', {...temporary, age: 79, costMonths: 24}).arr, [100, 100]);
assert.deepEqual(project(base, 79, 'current', {...temporary, age: 78}).arr, [100, 124]);
const crossesRetirement = project({...base, retire: 78, pension: 30, living: 30}, 77, 'current',
  {age: 77, costPerMonth: 10, costMonths: 1, lossPerMonth: 5, lossMonths: 14});
assert.deepEqual(crossesRetirement.arr, [100, 60, 40, 30]);
// Selected disease costs use the onset-year rate for 12 months, then the ongoing rate.
const disease = {age: 76, costPerMonth: 2, laterCostPerMonth: 1, costMonths: 27, lossPerMonth: 0, lossMonths: 0};
const diseaseBase = {...base, cost: 0, loss: 0, retire: 77, pension: 40, living: 30};
const diseaseProjection = project(diseaseBase, 75, 'current', disease);
assert.deepEqual(diseaseProjection.arr, [100, 150, 176, 174, 181, 191]);
assert.equal(diseaseProjection.cumulativeMed, 39);
assert.deepEqual(diseaseProjection.retirementYears.map(year => year.cost), [12, 3, 0]);
assert.deepEqual(project(diseaseBase, 78, 'current', disease).arr, [100, 107, 117]);
assert.equal(project(diseaseBase, 78, 'current', disease).cumulativeMed, 3);
assert.equal(project(diseaseBase, 79, 'current', {...disease, age: 79}).cumulativeMed, 24);
assert.equal(project(diseaseBase, 79, 'current', {...disease, age: 79, costMonths: 6}).cumulativeMed, 12);
assert.equal(project(diseaseBase, 79, 'current', {...disease, age: 78, laterCostPerMonth: 0}).cumulativeMed, 0);
// Public assumptions charge ordinary medical expenses in every comparison.
const usual = {...base, cost: 0, loss: 0, retire: 79, pension: 40, living: 30,
  medicalAtAge: age => age < 79 ? 3.8235 : 7.0513};
const ordinary = project(usual, 78, 'current');
assert.deepEqual(ordinary.retirementYears.map(year => year.regularMedical), [7.0513]);
assert.deepEqual(ordinary.arr, project(usual, 78, 'baseline').arr);
assert.ok(Math.abs(ordinary.arr.at(-1) - 149.1252) < 1e-8);
const visitScenario = project(usual, 78, 'current',
  {age: 78, costPerMonth: 4 / 12, costMonths: 24, lossPerMonth: 0, lossMonths: 0});
assert.ok(Math.abs(ordinary.arr.at(-1) - visitScenario.arr.at(-1) - 8) < 1e-8);
// Clinical readings and custom points cannot influence financial projection.
assert.deepEqual(project({...base,hba1c:5.1,risks:{glucose:0}},40,'current'),project({...base,hba1c:10,risks:{glucose:100}},40,'current'));
assert.equal(studyYears('male').loss,7.6);assert.equal(studyYears('female').loss,10.6);assert.equal(studyYears('female').maintainRemain,34.4);assert.equal(studyYears('male').ci,'6.8〜8.4');
const core=fs.readFileSync(__dirname+'/../nippn/assets/simulator-core.js','utf8');
assert(!core.includes('PHASE_COST'));assert(!core.includes('ls_saturate'));assert(!core.includes('getAnnualRisk'));assert(!core.includes('LIFETIME_BASE'));
const fun=name=>core.match(new RegExp('function '+name+'\\([^]*?\\n}'))[0];
const c={n:()=>null,projectAsset:()=>({arr:[0,90]})};vm.createContext(c);vm.runInContext(fun('computeExerciseValue'),c);
let r=c.computeExerciseValue({age:40},{red80:100});assert.equal(r.diff,-10);assert.equal(r.totalSessions,6240);assert.equal(r.perSessionYen,-100000/6240);
console.log('PASS reviewed model: annual cashflow, full income loss, no extra year, zero/negative scenarios, pension switch, debt handling, biomarker independence, published study values, signed exercise allocation.');
