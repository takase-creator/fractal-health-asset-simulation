(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const roundManYen = value => Math.sign(value) * Math.round(Math.abs(value));
  const money = value => `${value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('ja-JP')}万円`;
  const operand = value => value < 0 ? `（${money(value)}）` : money(value);
  const assetDelta = (amount, baseline) => roundManYen(amount) - roundManYen(baseline);
  const signedMoney = value => (value > 0 ? '+' : '') + money(value);
  const writeMoney = (id, value) => { get(id).textContent = money(value); };

  const balance = get('currentAsset80').parentElement;
  const difference = get('a80diffBig').parentElement;
  const graph = get('chart').closest('.graph-wrap');
  graph.querySelector('.graph-title').textContent = '資産の推移（現在〜80歳）';
  balance.firstElementChild.textContent = '80歳時点の資産額（現在の家計条件）';
  const assetMetrics = document.createElement('div');
  assetMetrics.className = 'asset-result-metrics';
  balance.before(assetMetrics);
  assetMetrics.append(balance, difference);
  const assetNotes = document.createElement('div');
  assetNotes.className = 'asset-result-notes';
  const assumption = get('a80mainSub');
  const assetCheckup = document.createElement('p');
  assetCheckup.className = 'asset-checkup-callout';
  assetCheckup.hidden = true;
  const assetCheckupText = document.createElement('span');
  const scenarioLink = document.createElement('a');
  scenarioLink.href = '#illnessScenario';
  scenarioLink.textContent = '病気・休業時の家計を試算する';
  scenarioLink.addEventListener('click', () => { get('illnessScenario').open = true; });
  assetCheckup.append(assetCheckupText, scenarioLink);
  assetMetrics.after(graph, assetNotes);
  assetNotes.append(assetCheckup, get('assetDifferenceBasis'), assumption);
  const assetSource = document.querySelector('.number-source-link:has(a[href="#assetBasis"])');
  if (assetSource) assetNotes.append(assetSource);

  function renderAssetAmounts(state, simulation, changed) {
    const { red80, blue80 } = simulation;
    const current = roundManYen(red80);
    const baseline = roundManYen(blue80);
    const delta = current - baseline;
    writeMoney('currentAsset80', current);
    writeMoney('a80good', baseline);
    get('a80bad').textContent = operand(current);
    writeMoney('a80diffBig', delta);
    writeMoney('a80diffCalc', Math.abs(delta));
    writeMoney('lossTotal', delta);
    writeMoney('scHlNum', delta);
    get('chartTextSummary').textContent =
      `${state.age}歳から80歳まで、比較基準と現在の条件の資産推移を示します。80歳時点の差額：${money(delta)}。`;
    const comparison = get('comparisonValues').querySelectorAll('strong');
    [current, baseline].forEach((value, index) => {
      if (comparison[index]) comparison[index].textContent = money(value);
    });
    if (changed !== null) {
      const change = signedMoney(assetDelta(changed, red80));
      writeMoney('impGood', roundManYen(changed));
      get('impDiff').textContent = change;
      const outcome = get('selectedChanges').querySelector('.change-outcome-value');
      if (outcome) outcome.textContent = change;
    }
    const exercise = computeExerciseValue(state, simulation);
    get('roiProtect').textContent = signedMoney(assetDelta(red80 + exercise.diff, red80));
  }

  const renderReport = window.renderReportA4;
  window.renderReportA4 = function (state, simulation, life) {
    renderReport(state, simulation, life);
    if (document.body.dataset.mode === 'lifespan') return;
    get('raFmLL').textContent = '現在の条件';
    writeMoney('raFmLV', roundManYen(simulation.red80));
    get('raFmOp').textContent = '−';
    get('raFmRL').textContent = '比較基準（追加負担なし）';
    get('raFmRV').textContent = operand(roundManYen(simulation.blue80));
    get('raFmDL').textContent = '80歳時点の資産差額';
    writeMoney('raFmDV', assetDelta(simulation.red80, simulation.blue80));
  };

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
    '入力した健診値の確認事項と、主な3つの病気を発症せずに過ごす年数の研究結果を見ます。';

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
  const riskArea = get('riskTitle').parentElement;
  riskArea.querySelector('.reviewed-note').textContent =
    '入力した健診値を公的な判定値と照合します。受診の判断は、健診票の判定や受診案内を確認してください。';
  riskArea.querySelector('.risk-disclaimer')?.remove();
  riskArea.querySelector('.number-source-link:has(a[href="#scoreBasis"])')?.remove();
  const repeatedNote = riskRows.previousElementSibling;
  if (repeatedNote.matches('.risk-reference')) repeatedNote.remove();
  get('cigCountField').querySelector('.subnote').remove();
  get('raRisks').parentElement.remove();
  const reportBasis = document.querySelector('.ra-basis-grid');
  reportBasis.children[1].innerHTML = '<strong>健診値</strong>入力値と基準範囲を併記しています。';
  document.querySelector('.ra-basis-title').textContent = '健診値・研究データ・試算の見方';
  const publishedBasis = document.querySelector('.basis-guide dl > div:nth-child(2)');
  publishedBasis.querySelector('dt').textContent = '健診判定値';
  publishedBasis.querySelector('dd').textContent = '入力した健診値を公的な判定値と照合します。';

  const screening = document.createElement('section');
  screening.className = 'life-screening mode-life-only';
  screening.setAttribute('aria-labelledby', 'lifeScreeningTitle');
  screening.innerHTML = `
    <h3 id="lifeScreeningTitle">健診結果で確認する項目</h3>
    <p class="life-screening-stale" hidden>入力にエラーがあります。直前の有効な入力結果を表示しています。</p>
    <p class="life-screening-status"></p>
    <dl class="life-screening-findings" hidden></dl>
    <div class="life-screening-notices"></div>
    <a href="#riskTitle">6領域の健診値・確認事項を見る ↓</a>`;
  lifespan.before(screening);
  const preview = screening.cloneNode(true);
  preview.id = 'checkupPreview';
  preview.className = 'life-screening checkup-preview';
  preview.hidden = true;
  preview.setAttribute('aria-labelledby', 'checkupPreviewTitle');
  preview.querySelector('h3').id = 'checkupPreviewTitle';
  preview.querySelector('h3').textContent = '健診で確認したい数値';
  preview.querySelector('.life-screening-findings').after(Object.assign(document.createElement('a'), {
    href: 'https://www.mhlw.go.jp/content/10900000/001231392.pdf',
    target: '_blank',
    rel: 'noopener',
    textContent: '厚生労働省の健診判定値（別紙5）',
  }));
  preview.querySelector('a[href="#riskTitle"]').remove();
  get('precisionMeter').after(preview);

  const screeningStale = screening.querySelector('.life-screening-stale');
  const screeningStatus = screening.querySelector('.life-screening-status');
  const screeningFindings = screening.querySelector('.life-screening-findings');
  const screeningNotices = screening.querySelector('.life-screening-notices');

  const fieldLabels = {
    high: '受診の目安',
    mid: '保健指導の目安',
    unknown: '採血条件を確認',
  };
  const focusFields = new Map(Object.keys(BPClinical.rules).map(id => {
    const input = get(id);
    const badge = document.createElement('span');
    badge.className = 'checkup-field-badge';
    badge.hidden = true;
    input.labels[0].append(badge);
    return [id, {input, badge}];
  }));

  function finding(label, entries, level) {
    const row = document.createElement('div');
    if (level) row.dataset.level = level;
    const heading = document.createElement('dt');
    heading.textContent = label;
    const reading = document.createElement('dd');
    entries.forEach((entry, index) => {
      const value = typeof entry === 'string'
        ? Object.assign(document.createElement('span'), {textContent: entry})
        : entry;
      if (index) reading.append(' ／ ');
      reading.append(value);
    });
    row.append(heading, reading);
    return row;
  }

  function screeningReading(item) {
    const reading = document.createElement('a');
    reading.href = '#' + item.id;
    const label = item.id === 'hba1c' || item.id === 'glucose' ? '血糖・' + item.label : item.label;
    reading.textContent = label + ' ' + item.value + item.unit;
    if (item.level === 'high' || item.level === 'mid') {
      const threshold = item.level === 'high' ? item.refer : item.guide;
      reading.append('（目安 ' + threshold + item.unit + (item.lower ? '未満' : '以上') + '）');
    }
    return reading;
  }

  function renderScreening(state) {
    const values = Object.fromEntries(Object.keys(BPClinical.rules).map(id => [id, n(id)]));
    const checks = BPClinical.evaluate(values, get('fastingCondition').value);
    const items = Object.values(checks.items);
    const groups = [
      ['受診の目安（受診勧奨判定値）', 'high', items.filter(item => item.level === 'high')],
      ['保健指導の目安（保健指導判定値）', 'mid', items.filter(item => item.level === 'mid')],
      ['採血条件の確認が必要', 'unknown', items.filter(item => item.level === 'unknown' && item.conditionUnknown)],
    ];
    const readingText = item => `${item.label} ${item.value}${item.unit}`;
    const high = groups[0][2];
    const priority = Object.values(checks.areas)
      .map(area => area.items.find(item => item.level === 'high'))
      .filter(Boolean)
      .slice(0, 3);
    assetCheckup.hidden = !priority.length;
    assetCheckupText.textContent = priority.length
      ? '受診の目安に該当する健診値があります。' + priority.map(readingText).join('、') +
        (high.length > priority.length ? ' ほか' : '') + '。'
      : '';
    for (const item of items) {
      const {input, badge} = focusFields.get(item.id);
      const label = item.level === 'unknown' && !item.conditionUnknown ? '' : fieldLabels[item.level] || '';
      badge.hidden = !label;
      badge.textContent = label;
      input.closest('.field').dataset.checkupLevel = label ? item.level : '';
    }
    screeningFindings.replaceChildren();
    for (const [label, level, found] of groups) {
      if (found.length) screeningFindings.append(finding(label, found.map(screeningReading), level));
    }
    screeningFindings.hidden = !screeningFindings.childElementCount;
    if (items.every(item => item.value === null)) {
      screeningStatus.textContent = '判定値と照合できる健診値が未入力です。分かる項目だけ入力すると、確認事項を表示します。';
    } else if (screeningFindings.hidden) {
      screeningStatus.textContent = '入力した健診値の範囲では、受診勧奨・保健指導の判定値に該当した項目はありません。未入力の項目は評価できません。';
    } else {
      screeningStatus.textContent = '入力した値のうち、健診票や受診案内で確認したい項目です。未入力の項目は評価できません。';
    }
    screeningNotices.replaceChildren(...checks.notices.map(text =>
      Object.assign(document.createElement('p'), { textContent: text })
    ));

    preview.hidden = state.entered === 0;
    if (preview.hidden) return;
    preview.querySelector('.life-screening-status').textContent =
      `${state.entered}/13項目を反映しました。空欄があっても試算できます。`;
    const previewFindings = preview.querySelector('.life-screening-findings');
    previewFindings.replaceChildren(...[...screeningFindings.children].map(row => row.cloneNode(true)));
    const withinRange = items.filter(item => item.level === 'low');
    if (withinRange.length) previewFindings.append(finding('入力値は基準範囲内', withinRange.map(readingText)));
    const measurements = [
      ['身長', n('height'), 'cm'], ['体重', n('weight'), 'kg'],
      ['腹囲', n('waist'), 'cm'], ['BMI', state.bmi?.toFixed(1), ''],
    ].filter(([, value]) => value != null);
    if (measurements.length) {
      previewFindings.append(finding('体格', measurements.map(([label, value, unit]) => `${label} ${value}${unit}`)));
    }
    previewFindings.hidden = !previewFindings.childElementCount;
    preview.querySelector('.life-screening-notices').replaceChildren(
      ...[...screeningNotices.children].map(notice => notice.cloneNode(true))
    );
  }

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

  const graphNote = document.createElement('p');
  graphNote.className = 'tobacco-chart-note';
  graph.querySelector('.graph-sub').after(graphNote);

  const cost = get('tobaccoMonthlyCost');
  function yearlyCost() {
    const monthly = Number(cost.value);
    return Number.isSafeInteger(monthly) && monthly > 0 ? monthly * 12 / 10000 : 0;
  }
  OTHER_VALIDATED_FIELDS.push(cost.id);
  get('economicAssumptions').querySelector('p').textContent =
    '初期値は試算用の仮の数字です。ご自身の費用や収入減に合わせて変更できます。費用欄を空欄にすると0万円で試算します。たばこ代は「今の習慣を変えたら？」に入力した金額を反映します。';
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
  window.drawChart = function (ages, baseline, current, age, changed, illness) {
    const showSmokingComparison = smoking.value === 'past' && yearlyCost() > 0 && !changed;
    const comparison = showSmokingComparison ? projectContinuedSmoking(age).arr : changed;
    return drawChart(ages, baseline, current, age, comparison, illness);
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
    renderScreening(state);
    const past = smoking.value === 'past';
    const current = smoking.value === 'current';
    const yearly = yearlyCost();
    const inAssetMode = document.body.dataset.mode !== 'lifespan';
    const changed = inAssetMode && alternative ? projectImproved(alternative).val80 : null;
    if (inAssetMode) renderAssetAmounts(state, simulation, changed);
    const annualYen = (yearly * 10000).toLocaleString('ja-JP', { maximumFractionDigits: 0 });
    get('tobaccoCostHelp').textContent = past
      ? '禁煙前にひと月あたり使っていた金額を入力してください。'
      : 'ひと月分のたばこ代を入力し、「タバコをやめたら」を押すと資産を比べられます。';
    const result = get('tobaccoCostResult');
    result.textContent = '';
    graphNote.textContent = '';
    if (past && yearly > 0) {
      const continued = projectContinuedSmoking(state.age).arr.at(-1);
      result.textContent = `禁煙前と同じ支出を続けた場合に比べ、年間${annualYen}円の支出差。80歳時点の資産差は${money(assetDelta(simulation.red80, continued))}です。`;
      graphNote.textContent = alternative
        ? '喫煙を続けていた場合との差は、「今の習慣を変えたら？」のたばこ代の欄で確認できます。'
        : '現在の条件は禁煙継続、緑線は禁煙前と同じたばこ代が続いた場合です。';
      if (!alternative) {
        const legend = get('legendImproved');
        legend.style.display = '';
        legend.textContent = '喫煙を続けていた場合（緑）';
      }
    } else if (past) {
      graphNote.textContent = '現在の試算ではたばこ代は0円です。「今の習慣を変えたら？」に禁煙前のたばこ代を入力すると、喫煙を続けていた場合との差を確認できます。';
    } else if (current && yearly > 0) {
      graphNote.textContent = quit.checked
        ? `緑線は、年間${annualYen}円のたばこ代がかからなくなる条件です。`
        : `現在の条件にたばこ代を年間${annualYen}円含めています。「タバコをやめたら」で比較できます。`;
      if (quit.checked && changed !== null) {
        result.textContent = `たばこ代の支出が年間${annualYen}円減る仮定です。現在と変更後の費用条件による80歳時点の資産差は${money(assetDelta(changed, simulation.red80))}です。`;
      }
    } else if (current) {
      graphNote.textContent = '禁煙による支出差は、「今の習慣を変えたら？」で入力するたばこ代（月額）から計算します。';
    }
  };

  const update = window.updateAll;
  window.updateAll = function (...args) {
    tobacco.hidden = smoking.value === 'never';
    cost.disabled = tobacco.hidden || document.body.dataset.mode === 'lifespan';
    const valid = update.apply(this, args);
    screeningStale.hidden = valid !== false;
    preview.querySelector('.life-screening-stale').hidden = valid !== false;
    if (valid !== false) {
      get('assetDifferenceBasis').textContent = '差額は、万円単位に丸めた「現在の資産額 − 比較基準」です。';
    }
    return valid;
  };
  cost.addEventListener('input', () => updateAll());
  get('resetFormBtn').addEventListener('click', () => { cost.value = ''; }, { capture: true });
  updateAll();
})();
