(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const checkup = get('modeFlow');
  const income = get('income');
  const incomeField = income.closest('.field');
  const assets = get('assetInfoBox');
  const optionalAssets = get('optionalAssets');
  const finances = get('economicAssumptions');
  const profileFields = get('gender').closest('.fg2');
  const profileHeading = profileFields.previousElementSibling;
  const profile = document.createElement('details');
  profile.className = 'optional-assets';
  profile.innerHTML = '<summary>年齢・性別・生活習慣（任意）</summary>'
    + '<p class="optional-defaults">初期条件は40歳・男性・運動ほぼなし・非喫煙です。必要に応じて変更できます。</p>';

  const basicIncome = document.createElement('div');
  basicIncome.className = 'asset-box mode-asset-only';
  const incomeHint = document.createElement('p');
  incomeHint.id = 'basicIncomeHint';
  incomeHint.className = 'asset-hint';
  incomeHint.textContent = '年収だけで資産を試算できます。空欄の場合は説明用の仮定500万円で試算します。';
  income.setAttribute('aria-describedby', incomeHint.id);
  income.removeAttribute('aria-description');
  basicIncome.append(incomeField, incomeHint);
  checkup.after(basicIncome, profile);

  profileHeading.remove();
  profile.append(profileFields, get('cigCountField'));

  const financeSummary = finances.querySelector('summary');
  financeSummary.textContent = '総資産・費用の詳細（任意）';
  finances.classList.add('optional-assets');
  finances.open = false;
  finances.querySelectorAll('input[type="number"]').forEach(field => {
    field.placeholder = field.defaultValue;
  });
  assets.querySelector('.asset-hint').textContent = '総資産が空欄の場合は0万円で試算します。';
  financeSummary.after(assets);
  optionalAssets.remove();

  const checkupTitle = checkup.querySelector('.checkup-method h3');
  checkupTitle.textContent = '健診結果を入力する';
  const checkupHint = document.createElement('p');
  checkupHint.className = 'subnote';
  checkupHint.textContent = '分かる項目だけで試算できます。';
  checkupTitle.after(checkupHint);

  const reset = get('resetFormBtn');
  get('runBtn').after(reset.parentElement);

  reset.addEventListener('click', () => {
    finances.querySelectorAll('input[type="number"]').forEach(field => {
      field.value = field.defaultValue;
    });
    get('financialExampleNote').hidden = true;
    finances.open = false;
    profile.open = false;
    updateAll();
  });
})();
