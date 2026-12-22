(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const checkup = get('modeFlow');
  const finances = get('economicAssumptions');
  const assets = get('assetInfoBox');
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
  assetHint.textContent = '年齢・健診値・年収・総資産のうち、分かる項目から入力すると、この欄の下に試算結果が表示されます。費用や収入減は「費用の詳細」から追加できます。年収・総資産が空欄の場合は、それぞれ500万円・0万円で試算します。総資産には貯蓄と投資の合計を入力します。';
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
  checkupHeading.innerHTML = '<h3>健診結果を入力する</h3><p class="subnote">年齢・採血条件を含む15項目。分かるところから入力できます。</p>';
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

  const fields = [
    'age', 'height', 'weight',
    'waist', 'sbp', 'dbp',
    'glucose', 'hba1c', 'fastingCondition',
    'ldl', 'hdl', 'tg',
    'ast', 'alt', 'ggt',
  ];
  const grid = document.createElement('div');
  grid.className = 'checkup-grid';
  fields.forEach(id => grid.append(get(id).closest('.field')));
  grid.querySelector('#dbp').closest('.field').after(get('bloodPressurePairWarning'));
  for (const item of manual.querySelectorAll(':scope > :is(.fg2, .fg3, .hd-group-label, .sec-title)')) item.remove();
  get('metsBanner').before(grid);
  const age = get('age');
  const initialAge = age.value;
  const previewFields = [income, get('assets'), ...grid.querySelectorAll('input[type="number"]')];
  const shortLabels = {
    age: '年齢（歳）', waist: '腹囲（cm）', sbp: '上の血圧（mmHg）', dbp: '下の血圧（mmHg）',
    hba1c: 'HbA1c（%）', fastingCondition: 'TGの採血条件', ldl: 'LDL（mg/dL）', hdl: 'HDL（mg/dL）',
    ast: 'AST（U/L）', alt: 'ALT（U/L）', ggt: 'γ-GTP（U/L）',
  };
  Object.entries(shortLabels).forEach(([id, text]) => { get(id).labels[0].textContent = text; });

  const run = get('runBtn');
  const warning = get('simulationInputError');
  const runHome = document.createComment('Initial and healthy-years calculation controls');
  warning.before(runHome);
  const assetRun = document.createElement('div');
  assetRun.className = 'asset-run-controls';
  financeRow.after(assetRun);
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
    const assetMode = body.dataset.mode === 'asset';
    if (assetMode && !body.classList.contains('pre-run')) run.textContent = 'この条件で再計算する';
    if (assetMode === (run.parentElement === assetRun)) return;
    const hadFocus = document.activeElement === run;
    if (assetMode) {
      assetRun.append(warning, run);
    } else {
      runHome.after(warning, run);
    }
    if (hadFocus) run.focus({preventScroll: true});
  }

  placeRunControls();
  const update = window.updateAll;
  window.updateAll = function (...args) {
    const isFirstAssetPreview = body.dataset.mode === 'asset' && body.classList.contains('pre-run') &&
      (age.value !== initialAge || previewFields.some(field => field.value !== '' && field.validity.valid));

    // Reveal the canvas before drawing so the first update uses its displayed size.
    if (isFirstAssetPreview) body.classList.remove('pre-run');
    let result;
    try {
      result = update.apply(this, args);
      return result;
    } finally {
      if (isFirstAssetPreview && result !== true) body.classList.add('pre-run');
      placeRunControls();
    }
  };
})();
