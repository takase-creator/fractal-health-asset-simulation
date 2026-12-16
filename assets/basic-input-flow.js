(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const checkup = get('modeFlow');
  const finances = get('economicAssumptions');
  const assets = get('assetInfoBox');
  const age = get('age').closest('.field');
  age.classList.add('checkup-age');
  checkup.before(age);

  const profileFields = get('gender').closest('.fg2');
  profileFields.previousElementSibling.remove();
  const profile = document.createElement('details');
  profile.className = 'optional-assets';
  profile.innerHTML = '<summary>性別・生活習慣（任意）</summary>';
  profile.append(profileFields, get('cigCountField'));
  checkup.after(assets, finances, profile);
  get('optionalAssets').remove();

  const financeButton = document.createElement('button');
  financeButton.type = 'button';
  financeButton.className = 'compact-input-button';
  financeButton.textContent = '費用の詳細';
  financeButton.setAttribute('aria-controls', finances.id);
  financeButton.setAttribute('aria-expanded', 'false');
  assets.classList.add('compact-assets');
  const financeRow = assets.querySelector('.fg2');
  financeRow.className = 'compact-finance-row';
  financeRow.append(financeButton);
  financeRow.querySelector('label[for="income"]').textContent = '年収（万円）';
  financeRow.querySelector('label[for="assets"]').textContent = '総資産（万円）';
  const assetResults = document.createElement('section');
  assetResults.id = 'inlineAssetResults';
  assetResults.setAttribute('aria-label', '健康資産の試算結果');
  assetResults.append(get('age80box'));
  financeRow.after(assetResults);

  const assetHint = assets.querySelector('.asset-hint');
  assetHint.id = 'basicIncomeHint';
  assetHint.textContent = '年収を入力すると、この欄の下に試算結果が表示されます。費用や収入減は「費用の詳細」から追加できます。年収・総資産が空欄の場合は、それぞれ500万円・0万円で試算します。総資産には貯蓄と投資の合計を入力します。';
  const income = get('income');
  income.setAttribute('aria-controls', assetResults.id);
  income.setAttribute('aria-describedby', assetHint.id);
  get('assets').setAttribute('aria-describedby', assetHint.id);
  income.removeAttribute('aria-description');

  const financeSummary = finances.querySelector('summary');
  financeSummary.textContent = '費用の詳細（任意）';
  financeSummary.hidden = true;
  finances.classList.add('compact-finances');
  finances.open = false;
  finances.querySelectorAll('input[type="number"]').forEach(field => {
    if (!field.placeholder) field.placeholder = field.defaultValue;
  });
  financeButton.addEventListener('click', () => { finances.open = !finances.open; });
  finances.addEventListener('toggle', () => {
    financeButton.setAttribute('aria-expanded', String(finances.open));
  });

  const photo = checkup.querySelector('.ocr-box');
  photo.querySelector('h3').textContent = '写真の撮影・選択';
  const checkupHeading = document.createElement('div');
  checkupHeading.className = 'checkup-method';
  checkupHeading.innerHTML = '<h3>健診結果を入力する</h3><p class="subnote">分かる項目だけで試算できます。</p>';
  photo.before(checkupHeading);

  const photoDetails = document.createElement('details');
  photoDetails.className = 'compact-photo';
  photoDetails.innerHTML = '<summary class="compact-input-button">写真から読み取る</summary>';
  photo.before(photoDetails);
  photoDetails.append(photo);

  const manual = get('advancedInputs');
  const legacy = get('advToggle');
  legacy.hidden = true;
  legacy.disabled = true;
  manual.style.display = '';
  manual.querySelector(':scope > .subnote').hidden = true;
  manual.after(get('precisionMeter'));

  const bloodSugar = get('hba1c').closest('.field').parentElement;
  bloodSugar.previousElementSibling.lastChild.replaceWith('血糖（糖尿病に関連）・採血条件');
  const fastingField = get('fastingCondition').closest('.field');
  fastingField.classList.add('checkup-fasting');
  bloodSugar.append(fastingField);

  const bloodPressure = get('sbp').closest('.field').parentElement;
  get('metsBanner').before(bloodPressure.previousElementSibling, bloodPressure);

  for (const row of manual.querySelectorAll(':scope > :is(.fg2, .fg3)')) {
    row.classList.remove('fg2', 'fg3');
    row.classList.add('checkup-grid');
  }

  const run = get('runBtn');
  const warning = get('simulationInputError');
  const runHome = document.createComment('Initial and healthy-years calculation controls');
  warning.before(runHome);
  const graph = get('chart').closest('.graph-wrap');
  const reset = get('resetFormBtn');
  run.after(reset.parentElement);
  reset.addEventListener('click', () => {
    finances.querySelectorAll('input[type="number"]').forEach(field => {
      field.value = field.defaultValue;
    });
    get('financialExampleNote').hidden = true;
    finances.open = false;
    photoDetails.open = false;
    profile.open = false;
    updateAll();
  });

  const body = document.body;
  function placeRunControls() {
    const showAboveGraph = body.dataset.mode === 'asset' && !body.classList.contains('pre-run');
    if (showAboveGraph === (run.parentElement === graph)) return;
    const hadFocus = document.activeElement === run;
    if (showAboveGraph) {
      graph.prepend(warning, run);
    } else {
      runHome.after(warning, run);
    }
    if (hadFocus) run.focus({preventScroll: true});
  }

  const update = window.updateAll;
  window.updateAll = function (...args) {
    const isFirstAssetPreview = body.dataset.mode === 'asset' && body.classList.contains('pre-run') &&
      income.value !== '' && income.validity.valid;

    // Reveal the canvas before drawing so the first update uses its displayed size.
    if (isFirstAssetPreview) body.classList.remove('pre-run');
    let result;
    try {
      result = update.apply(this, args);
      if (isFirstAssetPreview && result === true) run.textContent = 'この条件で再計算する';
      return result;
    } finally {
      if (isFirstAssetPreview && result !== true) body.classList.add('pre-run');
      placeRunControls();
    }
  };
})();
