(() => {
  'use strict';

  // 八王子市国保の2022年度レセプト（医科のみ）、図表21。値は円/人/年。
  const sourceUrl = 'https://www.city.hachioji.tokyo.jp/kurashi/hoken/002/p033204_d/fil/zentai_dai2ki_txst.pdf#page=30';
  const insuranceUrl = 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryouhoken/juuyou/kougakuiryou/index.html';
  const diseases = {
    diabetes: ['糖尿病', 119061],
    hypertension: ['高血圧性疾患', 57343],
    dyslipidemia: ['脂質異常症', 51127],
    cerebrovascular: ['脳血管疾患', 377055],
    ischemic: ['虚血性心疾患', 253331],
    arterial: ['動脈疾患', 285907],
    renal: ['腎不全', 1785544],
    liver: ['肝疾患', 81429],
    copd: ['COPD（慢性閉塞性肺疾患）', 144888],
    gout: ['高尿酸血症・痛風', 33492],
  };
  window.BPTreatmentCosts = {sourceUrl, diseases};
  const formatYen = amount => amount.toLocaleString('ja-JP') + '円';
  const get = id => document.getElementById(id);
  const chart = get('chart');
  const graph = chart.closest('.graph-wrap');
  const details = document.createElement('details');
  details.id = 'illnessScenario';
  details.className = 'illness-scenario mode-asset-only';
  details.innerHTML = `
    <summary class="compact-input-button">病気・休業時の試算（任意）</summary>
    <div class="illness-fields">
      <div class="field">
        <label for="illnessDisease">想定する疾患</label>
        <select id="illnessDisease">
          <option value="">選択なし（費用を月額で手入力）</option>
          ${Object.entries(diseases).map(([key, [name]]) => `<option value="${key}">${name}</option>`).join('')}
          <option value="other">その他（年間の自己負担額を手入力）</option>
        </select>
      </div>
      <details class="illness-reference">
        <summary>疾患別の年間医療費と出典</summary>
        <table>
          <thead><tr><th scope="col">疾患</th><th scope="col">患者1人あたりの年間医療費</th></tr></thead>
          <tbody>${Object.values(diseases).map(([name, yen]) => `<tr><th scope="row">${name}</th><td>${formatYen(yen)}</td></tr>`).join('')}</tbody>
        </table>
        <p>保険給付分を含む、八王子市国保の2022年度の集計（医科）。発病からの年数や重症度を分けた金額は、この表からは分かりません。</p>
        <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">出典を確認する（八王子市・図表21）</a>
      </details>
      <div class="field">
        <label for="illnessAge">発病を想定する年齢（歳）</label>
        <input id="illnessAge" type="number" min="0" max="79" step="1" placeholder="例：55">
      </div>
      <div class="illness-field-pair" id="illnessMonthlyFields">
        <div class="field">
          <label for="illnessCost">治療などの追加費用（万円／月）</label>
          <input id="illnessCost" type="number" min="0.1" max="10000" step="0.1" placeholder="例：8">
        </div>
        <div class="field">
          <label for="illnessCostMonths">費用がかかる期間（か月）</label>
          <input id="illnessCostMonths" type="number" min="1" max="960" step="1" placeholder="例：6">
        </div>
      </div>
      <div class="illness-annual-fields" id="illnessAnnualFields" hidden>
        <p id="illnessSelectedReference" aria-live="polite" hidden>
          <strong id="illnessReferenceAmount"></strong>（保険給付分を含む年間医療費）
          <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">出典（八王子市・図表21）</a>
        </p>
        <div class="illness-field-pair">
          <div class="field">
            <label for="illnessFirstYearCost">初年度の自己負担額（万円／年）</label>
            <input id="illnessFirstYearCost" type="number" min="0" max="120000" step="0.01">
          </div>
          <div class="field">
            <label for="illnessLaterYearCost">翌年以降の自己負担額（万円／年）</label>
            <input id="illnessLaterYearCost" type="number" min="0" max="120000" step="0.01">
          </div>
        </div>
        <div class="field">
          <label for="illnessTreatmentMonths">治療費を反映する期間（合計月数）</label>
          <input id="illnessTreatmentMonths" type="number" min="1" max="960" step="1" placeholder="例：36">
        </div>
        <p>開始から12か月までは初年度、それ以降は翌年以降の金額を使います。年額を12で割り、入力した月数分を反映します。12か月以内は翌年以降を空欄にできます。</p>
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
      <p>給付などで補われる分を除いた、ご自身の負担額・手取りの減少額を入力します。<a href="${insuranceUrl}" target="_blank" rel="noopener noreferrer">高額療養費制度（厚生労働省）</a></p>
      <p id="illnessInputNote" role="status" hidden></p>
    </div>`;
  get('inlineAssetResults').after(details);
  const disease = get('illnessDisease');
  const start = get('illnessAge');
  const cost = get('illnessCost');
  const costMonths = get('illnessCostMonths');
  const first = get('illnessFirstYearCost');
  const later = get('illnessLaterYearCost');
  const treatmentMonths = get('illnessTreatmentMonths');
  const loss = get('illnessLoss');
  const lossMonths = get('illnessLossMonths');
  const annualFields = [first, later, treatmentMonths];
  const monthlyFields = [cost, costMonths];
  const fields = [start, ...monthlyFields, ...annualFields, loss, lossMonths];
  const note = get('illnessInputNote');
  fields.forEach(field => field.setAttribute('aria-describedby', note.id));

  const legend = document.createElement('div');
  legend.className = 'illness-legend';
  legend.innerHTML = '<span class="g-dot" aria-hidden="true"></span> <span></span>';
  const legendLabel = legend.lastElementChild;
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
    Math.abs(amount).toLocaleString('ja-JP', {maximumFractionDigits: 4}) + '万円';
  const rounded = amount => Math.sign(amount) * Math.round(Math.abs(amount));
  const showNote = message => {
    if (note.textContent !== message) note.textContent = message;
    note.hidden = !message;
  };

  function updateDiseaseFields() {
    const annual = Boolean(disease.value);
    const reference = diseases[disease.value];
    get('illnessAnnualFields').hidden = !annual;
    get('illnessMonthlyFields').hidden = annual;
    annualFields.forEach(field => { field.disabled = !annual; });
    monthlyFields.forEach(field => { field.disabled = annual; });
    get('illnessSelectedReference').hidden = !reference;
    get('illnessReferenceAmount').textContent = reference ? formatYen(reference[1]) + '／人・年' : '';
  }

  function readScenario() {
    const annual = Boolean(disease.value);
    const expenseFields = annual ? annualFields : monthlyFields;
    const hasCost = expenseFields.some(hasValue);
    const hasLoss = hasValue(loss) || hasValue(lossMonths);
    const required = new Set([
      ...(hasCost || hasLoss ? [start] : []),
      ...(hasCost ? expenseFields.filter(field => field !== later || value(treatmentMonths) > 12) : []),
      ...(hasLoss ? [loss, lossMonths] : []),
    ]);
    const invalid = fields.filter(field => !field.disabled &&
      (!field.validity.valid || (required.has(field) && !hasValue(field))));
    fields.forEach(field => field.setAttribute('aria-invalid', String(invalid.includes(field))));
    if (invalid.includes(start)) {
      showNote('発病を想定する年齢を、0歳から79歳までの整数で入力してください。');
      return null;
    }
    if (invalid.some(field => (field === first || field === later) && !field.validity.valid)) {
      showNote('自己負担額は0〜120,000万円の範囲で、小数第2位まで入力できます。');
      return null;
    }
    if (invalid.some(field => annualFields.includes(field))) {
      showNote('初年度の年額と期間（1〜960か月の整数）を入力してください。13か月以上の場合は、翌年以降の年額も入力してください。負担のない年は0と入力できます。');
      return null;
    }
    if (invalid.length) {
      showNote('月額（0.1〜10,000万円）と期間（1〜960か月の整数）をセットで入力してください。');
      return null;
    }
    if (!hasCost && !hasLoss) {
      showNote(annual ? '自己負担額と期間を入力すると、グラフに反映されます。' :
        hasValue(start) ? '追加費用または収入減の月額と期間を入力すると、グラフに反映されます。' : '');
      return null;
    }
    showNote('');
    return {
      age: value(start),
      costPerMonth: annual ? value(first) / 12 : value(cost),
      laterCostPerMonth: annual ? value(later) / 12 : undefined,
      costMonths: annual ? value(treatmentMonths) : value(costMonths),
      lossPerMonth: value(loss),
      lossMonths: value(lossMonths),
    };
  }

  window.getIllnessAssetSeries = (state, simulation) => {
    const scenario = readScenario();
    legend.hidden = result.hidden = true;
    if (!scenario) return null;

    const elapsed = Math.max(0, (state.age - scenario.age) * 12);
    const horizon = (80 - scenario.age) * 12;
    const costEnd = Math.min(scenario.costMonths, horizon);
    const costApplied = Math.max(0, costEnd - elapsed);
    const lossApplied = Math.max(0, Math.min(scenario.lossMonths, horizon) - elapsed);
    if (!costApplied && !lossApplied) {
      showNote('入力した期間は現在の年齢より前に終わっています。資産グラフは現在の年齢から試算します。');
      return null;
    }

    const projection = BPReviewed.project(economicInputs(), state.age, 'current', scenario);
    const asset = rounded(projection.arr.at(-1));
    const name = diseases[disease.value]?.[0] ?? (disease.value ? 'その他の疾患' : '病気・休業');
    legendLabel.textContent = disease.value ? name + 'を想定' : '病気・休業時の条件';
    result.querySelector('.illness-result-period').textContent = disease.value ?
      scenario.age + '歳からの試算（' + name + '）' : scenario.age + '歳からの病気・休業時の試算';
    get('illnessBalance80').textContent = format(asset);
    get('illnessDifference80').textContent = format(asset - rounded(simulation.red80));

    const impacts = [];
    if (disease.value && costApplied) {
      const firstApplied = Math.max(0, Math.min(costEnd, 12) - elapsed);
      const laterApplied = costApplied - firstApplied;
      if (firstApplied) impacts.push('初年度の自己負担 ' + format(scenario.costPerMonth * firstApplied) + '（' + firstApplied + 'か月分）');
      if (laterApplied) impacts.push('翌年以降の自己負担 ' + format(scenario.laterCostPerMonth * laterApplied) + '（' + laterApplied + 'か月分）');
    } else if (costApplied) {
      impacts.push('追加費用 ' + format(scenario.costPerMonth * costApplied) + '（' + costApplied + 'か月分）');
    }
    if (lossApplied) impacts.push('収入減 ' + format(scenario.lossPerMonth * lossApplied) + '（' + lossApplied + 'か月分）');
    const clipped = costApplied < scenario.costMonths || lossApplied < scenario.lossMonths;
    result.querySelector('.illness-result-cost').textContent =
      impacts.join(' ／ ') + (clipped ? '。現在の年齢から80歳までの分を反映しています。' : '');
    legend.hidden = result.hidden = false;
    return projection.arr;
  };

  details.addEventListener('input', event => {
    if (event.target !== disease) updateAll();
  });
  disease.addEventListener('change', () => {
    annualFields.forEach(field => { field.value = ''; });
    updateDiseaseFields();
    updateAll();
  });
  get('resetFormBtn').addEventListener('click', () => {
    fields.forEach(field => { field.value = ''; });
    disease.value = '';
    updateDiseaseFields();
    details.querySelector('.illness-reference').open = false;
    details.open = false;
  }, {capture: true});
  updateDiseaseFields();
})();
