const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the actual run handler with a failed renderer, then a successful retry.
const source = fs.readFileSync(__dirname + '/../assets/simulator-core.js', 'utf8');
const handler = source.slice(source.indexOf('function runSimulation()'), source.indexOf('// シミュレーションボタン：'));
const classes = new Set(['pre-run']);
const elements = Object.fromEntries(['runBtn', 'simulationInputError', 'simulationResults', 'p1'].map(id => [id, {
  hidden: true, textContent: '', disabled: false, scrollIntoView() {},
  classList: {add() {}, remove() {}}, offsetWidth: 100
}]));
let fail = true, completed = 0, valid = true, interrupted = false;
const context = {
  document: {body: {classList: {contains: key => classes.has(key), remove: key => classes.delete(key), add: key => classes.add(key)}}, getElementById: id => elements[id], querySelector: () => null},
  window: {dispatchEvent: event => {if (event.type === 'bp:simulation-complete') completed++;}},
  Event, setTimeout: fn => fn(), validateAll: () => valid,
  updateAll: () => {
    if (fail) throw new Error('Renderer unavailable');
    elements.simulationInputError.hidden = !interrupted;
    return !interrupted;
  },
  animateHero() {}, console: {error() {}}
};
vm.createContext(context); vm.runInContext(handler, context);
context.runSimulation();
assert.equal(elements.runBtn.disabled, false);
assert.equal(classes.has('pre-run'), true);
assert.equal(elements.simulationInputError.hidden, false);
assert.match(elements.simulationInputError.textContent, /もう一度/);
assert.equal(completed, 0);
fail = false;
context.runSimulation();
assert.equal(elements.runBtn.disabled, false);
assert.equal(classes.has('pre-run'), false);
assert.equal(completed, 1);
assert.equal(elements.simulationInputError.hidden, true);
valid = false;
context.runSimulation();
assert.equal(completed, 1);
assert.equal(elements.simulationInputError.hidden, false);
assert.match(elements.simulationInputError.textContent, /赤く表示/);
valid = true;
interrupted = true;
classes.add('pre-run');
context.runSimulation();
assert.equal(classes.has('pre-run'), true, 'A rejected recalculation must not reveal the initial results');
assert.equal(elements.runBtn.disabled, false);
assert.equal(completed, 1);
assert.equal(elements.simulationInputError.hidden, false);

const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
const form = section('const RULES=', 'function n(id)') + section('function validateAll()', '// Symptom selection');
const costField = {
  valid: false,
  checkValidity() { return this.valid; },
  closest: () => ({ open: true }),
  classList: { toggle() {} },
  setAttribute: (key, val) => { costField[key] = val; },
  reportValidity() {},
};
const scores = section('function exerciseHrByHours(', '// 運動投資ROI')
  + section('function smokingExcessFraction(', '// 4. リスク')
  + section('const MAX_SCENARIO_WEIGHT_LOSS_KG=', '// 5. 経年リスク');
const inputs = { gender: 'male', age: '40', habit: 'none', smoking: 'never', height: 170, weight: 70 };
const weightContext = {
  document: {
    getElementById: id => id === 'currentCostAssumption' ? costField : { value: inputs[id], checkValidity: () => true, classList: { toggle() {} }, setAttribute() {} },
  },
  n: id => typeof inputs[id] === 'number' ? inputs[id] : null,
  validateField: () => true,
  syms: () => [],
};
vm.createContext(weightContext);
vm.runInContext(form + scores, weightContext);
assert.equal(weightContext.validateAll(), false, 'An invalid yearly cost must block the initial run');
assert.equal(costField['aria-invalid'], 'true');
costField.valid = true;
assert.equal(weightContext.validateAll(), true);
assert.deepEqual(weightContext.computeRisk({weightLossKg: 1}).risks, weightContext.computeRisk().risks);
inputs.weight = 90;
assert.equal(weightContext.computeRisk().medScore, 28);
assert.equal(weightContext.computeRisk({weightLossKg: 5}).medScore, 25);
assert.equal(weightContext.scenarioWeight(20, 15), 14);
console.log('PASS: result error recovery, yearly cost validation, and weight comparison regressions.');
