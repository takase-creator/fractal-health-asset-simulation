(() => {
  'use strict';

  const get = id => document.getElementById(id);

  // Explain the study's comparison before showing the difference in years.
  const lifespan = get('lifespanResult');
  const lifeMain = lifespan.querySelector('.life-main');
  lifeMain.before(lifespan.querySelector('.life-vision'));
  lifespan.querySelector('.life-vision-kicker').hidden = true;
  lifespan.querySelector('.life-main-label').textContent = '5項目中4〜5項目に当てはまった人と、0項目だった人の差';
  const lifeLabels = lifespan.querySelectorAll('.life-mini-lbl');
  lifeLabels[0].textContent = '4〜5項目に当てはまった人';
  lifeLabels[1].textContent = '0項目だった人';
  get('modeLife').querySelector('.mode-d').textContent =
    '50歳から、主な3つの病気を発症せずに過ごす年数を、米国の研究結果で見ます。';

  const renderLifespan = window.renderLifespan;
  window.renderLifespan = function (state, alternative) {
    renderLifespan(state, alternative);
    get('lifeVisionTitle').textContent = 'この画面でいう「健康年数」とは？';
    get('lifeVisionSub').textContent =
      '50歳から、2型糖尿病・心血管疾患・がんのいずれも発症せずに過ごすと推計された年数です。米国の研究は、食事・体重・身体活動・喫煙・飲酒の5項目で、基準に当てはまった数ごとに参加者を比べました。';
    get('lifeActions').textContent =
      `表示は${state.gender === 'female' ? '女性' : '男性'}の研究結果です。入力した健診値や生活習慣から、ご自身の健康年数を予測する項目ではありません。`;
  };

  const riskRows = get('riskRows');
  const scoreLink = document.querySelector('.number-source-link:has(a[href="#scoreBasis"])');
  const scoreNote = get('riskTitle').parentElement.querySelector('.reviewed-note');
  scoreNote.textContent = '参考点は独自の目安です。発症確率を示す数値ではありません。';
  const repeatedNote = riskRows.previousElementSibling;
  if (repeatedNote.matches('.risk-reference')) repeatedNote.remove();
  riskRows.after(scoreNote, scoreLink);
  scoreLink.querySelector('a').textContent = '参考スコアの根拠 →';

  const smoking = get('smoking');
  const quit = get('impQuitSmoke');
  const tobacco = document.createElement('div');
  tobacco.className = 'habit-tobacco-cost mode-asset-only';
  tobacco.innerHTML = `
    <div class="field">
      <label for="tobaccoMonthlyCost">たばこ代（月額・円、任意）</label>
      <input id="tobaccoMonthlyCost" type="number" min="0" step="1" inputmode="numeric" placeholder="例：10000" aria-describedby="tobaccoCostHelp">
    </div>
    <p id="tobaccoCostHelp" class="habit-comparison-context">ご自身が支払う、ひと月分のたばこ代を入力してください。</p>
    <p id="tobaccoCostResult" class="tobacco-chart-note" role="status"></p>`;
  get('habitScenarioNote').after(tobacco);

  const graph = document.querySelector('.graph-wrap');
  const graphNote = document.createElement('p');
  graphNote.className = 'tobacco-chart-note';
  graph.querySelector('.graph-sub').after(graphNote);

  const cost = get('tobaccoMonthlyCost');
  const money = value => (value < 0 ? '−' : '') + fmt(Math.abs(value));
  function yearlyCost() {
    const monthly = Number(cost.value);
    return Number.isSafeInteger(monthly) && monthly > 0 ? monthly * 12 / 10000 : 0;
  }
  OTHER_VALIDATED_FIELDS.push(cost.id);
  get('economicAssumptions').querySelector('p').textContent =
    '健診値から医療費は推計しません。比べたい追加費用や収入減を入力してください。たばこ代は、結果の「今の習慣を変えたら？」に入力した金額を別途反映します。';
  for (const id of ['currentCostAssumption', 'changedCostAssumption']) {
    const label = document.querySelector(`label[for="${id}"]`);
    label.textContent = label.textContent.replace('（万円）', '（万円、たばこ代を除く）');
  }

  // Use the entered purchase cost as a household expense in the existing asset model.
  const baseInputs = window.economicInputs;
  let exerciseOnly = false;
  window.economicInputs = function () {
    const assumptions = baseInputs();
    if (smoking.value === 'current') {
      const tobaccoExpense = yearlyCost();
      assumptions.cost += tobaccoExpense;
      if (!quit.checked || exerciseOnly) assumptions.changedCost += tobaccoExpense;
    }
    return assumptions;
  };

  function projectContinuedSmoking(age) {
    const assumptions = baseInputs();
    assumptions.cost += yearlyCost();
    return BPReviewed.project(assumptions, age, 'current');
  }

  const drawChart = window.drawChart;
  window.drawChart = function (ages, baseline, current, age, changed) {
    const showSmokingComparison = smoking.value === 'past' && yearlyCost() > 0 && !changed;
    const comparison = showSmokingComparison ? projectContinuedSmoking(age).arr : changed;
    return drawChart(ages, baseline, current, age, comparison);
  };

  const exerciseValue = window.computeExerciseValue;
  window.computeExerciseValue = function (state, simulation) {
    exerciseOnly = true;
    try {
      return exerciseValue(state, simulation);
    } finally {
      exerciseOnly = false;
    }
  };

  const renderReviewed = window.renderReviewedModel;
  window.renderReviewedModel = function (state, simulation, alternative) {
    renderReviewed(state, simulation, alternative);
    const past = smoking.value === 'past';
    const current = smoking.value === 'current';
    const yearly = yearlyCost();
    const annualYen = (yearly * 10000).toLocaleString('ja-JP', { maximumFractionDigits: 0 });
    get('tobaccoCostHelp').textContent = past
      ? '禁煙前にひと月あたり使っていた金額を入力してください。'
      : 'ひと月分のたばこ代を入力し、「タバコをやめたら」を押すと資産を比べられます。';
    const result = get('tobaccoCostResult');
    result.textContent = '';
    graphNote.textContent = '';
    if (past && yearly > 0) {
      const continued = projectContinuedSmoking(state.age).arr.at(-1);
      result.textContent = `禁煙前と同じ支出を続けた場合に比べ、年間${annualYen}円の支出差。80歳時点の資産差は${money(simulation.red80 - continued)}です。`;
      graphNote.textContent = alternative
        ? '喫煙を続けていた場合との差は、上の「たばこ代」の欄で確認できます。'
        : '現在の条件は禁煙継続、緑線は禁煙前と同じたばこ代が続いた場合です。';
      if (!alternative) {
        const legend = get('legendImproved');
        legend.style.display = '';
        legend.textContent = '喫煙を続けていた場合（緑）';
      }
    } else if (past) {
      graphNote.textContent = '現在の試算ではたばこ代は0円です。上の欄に禁煙前のたばこ代を入力すると、喫煙を続けていた場合との差を確認できます。';
    } else if (current && yearly > 0) {
      graphNote.textContent = quit.checked
        ? `緑線は、年間${annualYen}円のたばこ代がかからなくなる条件です。`
        : `現在の条件にたばこ代を年間${annualYen}円含めています。「タバコをやめたら」で比較できます。`;
      if (quit.checked && alternative) {
        const changed = projectImproved(alternative).val80;
        result.textContent = `たばこ代の支出が年間${annualYen}円減る仮定です。現在と変更後の費用条件による80歳時点の資産差は${money(changed - simulation.red80)}です。`;
      }
    } else if (current) {
      graphNote.textContent = '禁煙による支出差を反映するには、上の「たばこ代（月額）」を入力してください。';
    }
  };

  const update = window.updateAll;
  window.updateAll = function (...args) {
    tobacco.hidden = smoking.value === 'never';
    cost.disabled = tobacco.hidden || document.body.dataset.mode === 'lifespan';
    return update.apply(this, args);
  };
  cost.addEventListener('input', () => updateAll());
  get('resetFormBtn').addEventListener('click', () => { cost.value = ''; }, { capture: true });
  updateAll();
})();
