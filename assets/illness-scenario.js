(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const chart = get('chart');
  const graph = chart.closest('.graph-wrap');
  const details = document.createElement('details');
  details.id = 'illnessScenario';
  details.className = 'illness-scenario mode-asset-only';
  details.innerHTML = `
    <summary class="compact-input-button">病気・休業時の試算（任意）</summary>
    <div class="illness-fields">
      <p>発病を想定する年齢から、指定した月数分を年ごとの収支に反映します。1回の支出は1か月と入力できます。</p>
      <div class="field">
        <label for="illnessAge">発病を想定する年齢（歳）</label>
        <input id="illnessAge" type="number" min="0" max="79" step="1" placeholder="例：55">
      </div>
      <div class="illness-field-pair">
        <div class="field">
          <label for="illnessCost">治療などの追加費用（万円／月）</label>
          <input id="illnessCost" type="number" min="0.1" max="10000" step="0.1" placeholder="例：8">
        </div>
        <div class="field">
          <label for="illnessCostMonths">費用がかかる期間（か月）</label>
          <input id="illnessCostMonths" type="number" min="1" max="960" step="1" placeholder="例：6">
        </div>
      </div>
      <div class="illness-field-pair">
        <div class="field">
          <label for="illnessLoss">休業などによる手取り収入減（万円／月）</label>
          <input id="illnessLoss" type="number" min="0.1" max="10000" step="0.1" placeholder="例：12">
        </div>
        <div class="field">
          <label for="illnessLossMonths">収入が減る期間（か月）</label>
          <input id="illnessLossMonths" type="number" min="1" max="960" step="1" placeholder="例：3">
        </div>
      </div>
      <p>費用は自己負担額、収入減は給付などで補われる分を除いた額を入力します。変化のない欄は空欄で使えます。</p>
      <p id="illnessInputNote" role="status" hidden></p>
    </div>`;
  get('inlineAssetResults').after(details);
  const start = get('illnessAge');
  const cost = get('illnessCost');
  const costMonths = get('illnessCostMonths');
  const loss = get('illnessLoss');
  const lossMonths = get('illnessLossMonths');
  const fields = [start, cost, costMonths, loss, lossMonths];
  const note = get('illnessInputNote');
  fields.forEach(field => field.setAttribute('aria-describedby', note.id));

  const legend = document.createElement('div');
  legend.className = 'illness-legend';
  legend.innerHTML = '<span class="g-dot" aria-hidden="true"></span> 病気・休業時の条件';
  legend.hidden = true;
  get('legendImproved').after(legend);
  const result = document.createElement('div');
  result.id = 'illnessScenarioResult';
  result.hidden = true;
  result.setAttribute('aria-live', 'polite');
  result.innerHTML = `
    <p class="illness-result-period"></p>
    <dl>
      <div><dt>80歳時点の資産額</dt><dd id="illnessBalance80"></dd></div>
      <div><dt>現在の家計条件との差額</dt><dd id="illnessDifference80"></dd></div>
    </dl>
    <p class="illness-result-cost"></p>`;
  graph.querySelector('.g-legend').after(result);
  chart.setAttribute('aria-describedby', [chart.getAttribute('aria-describedby'), result.id].filter(Boolean).join(' '));

  const value = field => Number(field.value);
  const hasValue = field => field.value !== '' || field.validity.badInput;
  const format = amount => (amount < 0 ? '−' : '') +
    Math.abs(amount).toLocaleString('ja-JP', {maximumFractionDigits: 2}) + '万円';
  const rounded = amount => Math.sign(amount) * Math.round(Math.abs(amount));
  const showNote = message => {
    if (note.textContent !== message) note.textContent = message;
    note.hidden = !message;
  };

  function readScenario() {
    const hasCost = hasValue(cost) || hasValue(costMonths);
    const hasLoss = hasValue(loss) || hasValue(lossMonths);
    const required = new Set([
      ...(hasCost || hasLoss ? [start] : []),
      ...(hasCost ? [cost, costMonths] : []),
      ...(hasLoss ? [loss, lossMonths] : []),
    ]);
    const invalid = fields.filter(field => !field.validity.valid || (required.has(field) && !hasValue(field)));
    fields.forEach(field => field.setAttribute('aria-invalid', String(invalid.includes(field))));
    if (invalid.includes(start)) {
      showNote('発病を想定する年齢を、0歳から79歳までの整数で入力してください。');
      return null;
    }
    if (invalid.length) {
      showNote('月額（0.1〜10,000万円）と期間（1〜960か月の整数）をセットで入力してください。');
      return null;
    }
    if (!hasCost && !hasLoss) {
      showNote(hasValue(start) ? '追加費用または収入減の月額と期間を入力すると、グラフに反映されます。' : '');
      return null;
    }
    showNote('');
    return {age: value(start), costPerMonth: value(cost), costMonths: value(costMonths),
      lossPerMonth: value(loss), lossMonths: value(lossMonths)};
  }

  window.getIllnessAssetSeries = (state, simulation) => {
    const scenario = readScenario();
    legend.hidden = result.hidden = true;
    if (!scenario) return null;

    const elapsedMonths = Math.max(0, (state.age - scenario.age) * 12);
    const maxMonths = (80 - scenario.age) * 12;
    const appliedCostMonths = Math.max(0, Math.min(scenario.costMonths, maxMonths) - elapsedMonths);
    const appliedLossMonths = Math.max(0, Math.min(scenario.lossMonths, maxMonths) - elapsedMonths);
    if (!appliedCostMonths && !appliedLossMonths) {
      showNote('入力した期間は現在の年齢より前に終わっています。資産グラフは現在の年齢から試算します。');
      return null;
    }
    const assumptions = economicInputs();
    const projection = BPReviewed.project(assumptions, state.age, 'current', scenario);
    const asset = rounded(projection.arr.at(-1));
    const costTotal = scenario.costPerMonth * appliedCostMonths;
    const lossTotal = scenario.lossPerMonth * appliedLossMonths;
    result.querySelector('.illness-result-period').textContent = scenario.age + '歳からの病気・休業時の試算';
    get('illnessBalance80').textContent = format(asset);
    const difference = asset - rounded(simulation.red80);
    get('illnessDifference80').textContent = format(difference);
    const impacts = [];
    if (appliedCostMonths) impacts.push('追加費用 ' + format(costTotal) + '（' + appliedCostMonths + 'か月分）');
    if (appliedLossMonths) impacts.push('収入減 ' + format(lossTotal) + '（' + appliedLossMonths + 'か月分）');
    const clipped = appliedCostMonths < scenario.costMonths || appliedLossMonths < scenario.lossMonths;
    result.querySelector('.illness-result-cost').textContent =
      impacts.join(' ／ ') + (clipped ? '。現在の年齢から80歳までの分を反映しています。' : '');
    legend.hidden = result.hidden = false;
    return projection.arr;
  };

  details.addEventListener('input', () => updateAll());
  get('resetFormBtn').addEventListener('click', () => {
    fields.forEach(field => { field.value = ''; });
    details.open = false;
  }, {capture: true});
})();
