(() => {
  'use strict';

  const panel = document.getElementById('habitComparison');
  const scoreComparison = document.getElementById('scenarioRiskComparison');
  const exerciseInput = document.getElementById('habit');
  const smokingInput = document.getElementById('smoking');
  if (!panel || !scoreComparison || !exerciseInput || !smokingInput) return;

  // Garcia et al. (2023), Table 1. Non-occupational activity vs 0 mMET-h/week.
  // Minutes express the three published doses at 3.5 mMET (e.g. brisk walking).
  const activityLevels = [
    { minutes: 75, index: 83, ci: '0.79–0.87' },
    { minutes: 150, index: 73, ci: '0.69–0.79' },
    { minutes: 300, index: 67, ci: '0.63–0.72' },
  ];
  const output = panel.querySelector('.habit-comparison-output');
  const buttons = [...panel.querySelectorAll('[data-habit-scenario]')];
  const scenarioInputs = {
    exercise: document.getElementById('impExercise'),
    smoking: document.getElementById('impQuitSmoke'),
  };
  const scenarioNote = document.getElementById('habitScenarioNote');
  const scenarioPreview = document.getElementById('habitScenarioPreview');
  const balance = document.getElementById('currentAsset80');
  let selected = '';

  function write(field, value) {
    output.querySelector(`[data-field="${field}"]`).textContent = value;
  }

  function renderExercise() {
    const currentMinutes = (HABIT_HOURS[exerciseInput.value] ?? 0) * 60;
    const nextLevel = activityLevels.find(level => level.minutes > currentMinutes);
    const studyLevel = nextLevel ?? activityLevels.at(-1);
    write('current', currentMinutes ? `運動が週${currentMinutes}分` : '運動はほぼない');
    write('scenario', `活動ゼロと速歩相当の活動が週${studyLevel.minutes}分`);
    write('study', '研究の比較｜心血管疾患の発症リスク');
    write('baseline-label', '仕事以外の身体活動ゼロ');
    write('change-label', `速歩相当の活動が週${studyLevel.minutes}分`);
    write('baseline', '100');
    write('change', studyLevel.index);
    write('unit', '活動ゼロを100とした相対値');
    write('context', `相対リスク ${(studyLevel.index / 100).toFixed(2)}（95%信頼区間 ${studyLevel.ci}）。移動なども含めた活動量の研究です。研究の基準は、入力した運動量にかかわらず活動ゼロです。`);
    setSource('Garcia ほか（2023）表1', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10423495/#T1');
  }

  function renderSmoking() {
    write('current', smokingInput.selectedOptions[0]?.textContent ?? '未入力');
    write('scenario', '喫煙継続と禁煙後5年未満');
    write('study', '研究の比較｜心血管疾患の発症率');
    // Duncan et al. (2019), pooled cohort, Table 3 (20 or more pack-years).
    write('baseline-label', '喫煙を継続');
    write('change-label', '禁煙後5年未満');
    write('baseline', '11.56');
    write('change', '6.94');
    write('unit', '1,000人年あたりの発症件数');
    write('context', '米国の観察研究で、1日20本を20年吸う量（20パック年）以上の喫煙歴がある集団を比較。調整後ハザード比 0.61（95%信頼区間 0.49–0.76）。');
    setSource('Duncan ほか（2019）表3', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6704757/#T3');
  }

  function setSource(label, url) {
    const link = output.querySelector('.habit-comparison-source');
    link.textContent = label;
    link.href = url;
  }

  function render() {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.habitScenario === selected)));
    output.hidden = !selected;
    scenarioNote.hidden = !scenarioInputs[selected]?.disabled;
    if (!scenarioNote.hidden) {
      scenarioNote.textContent = selected === 'exercise'
        ? '入力した運動量はすでに週90分以上のため、試算の運動条件は変わりません。'
        : '非喫煙または禁煙済みの入力なので、試算の喫煙条件は変わりません。';
    }
    if (selected === 'exercise') renderExercise();
    if (selected === 'smoking') renderSmoking();
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      selected = button.dataset.habitScenario;
      const input = scenarioInputs[selected];
      if (!input.disabled && !input.checked) input.click();
      render();
    });
  }
  for (const input of [exerciseInput, smokingInput]) input.addEventListener('change', render);
  window.addEventListener('bp:simulation-complete', render);
  document.getElementById('resetFormBtn')?.addEventListener('click', () => {
    selected = '';
    render();
  });

  const renderExperience = window.renderExperience;
  const scoreRows = scoreComparison.querySelector('tbody');
  const riskCards = document.getElementById('riskRows');
  document.getElementById('selectedChanges').before(scoreComparison);
  window.renderExperience = function (state, simulation, alternative, overrides) {
    renderExperience(state, simulation, alternative, overrides);
    const amount = simulation.red80;
    balance.textContent = (amount < 0 ? '−' : '') + fmt(Math.abs(amount));
    scenarioPreview.hidden = !alternative;
    scoreComparison.hidden = !alternative;
    scoreRows.replaceChildren();
    if (!alternative) return;

    scenarioPreview.querySelector('strong').textContent = `${state.medScore}点 → ${alternative.medScore}点`;
    scenarioPreview.querySelector('p').textContent = describeScenarioChanges(
      state, overrides, Number(document.getElementById('weight').value)
    ).join(' ／ ');

    RISK_LABELS.forEach(([label, key], index) => {
      const current = state.risks[key];
      const changed = alternative.risks[key];
      const row = scoreRows.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = label.replace(/リスク$/, '');
      row.append(heading);
      row.insertCell().textContent = current;
      row.insertCell().textContent = changed;

      const comparison = document.createElement('p');
      comparison.className = 'risk-scenario-note';
      comparison.textContent = `条件変更後の参考点 ${changed}/100`;
      riskCards.children[index].append(comparison);
    });
  };

  // Put the balance before the cost difference and keep the choices above the graph.
  document.querySelector('#p1 > .pb')?.prepend(document.getElementById('age80box'), panel);
  document.getElementById('chart').setAttribute(
    'aria-label', '現在の年齢から80歳までの資産推移を比較する参考グラフ。比較金額と計算条件は結果画面で確認できます。'
  );
  // The shared page calculated once before this display handler was installed.
  updateAll();
})();
