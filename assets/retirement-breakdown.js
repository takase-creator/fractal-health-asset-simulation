(() => {
  'use strict';

  const panel = document.createElement('section');
  panel.id = 'retirementBreakdown';
  panel.className = 'retirement-breakdown';
  panel.setAttribute('aria-labelledby', 'retirementBreakdownTitle');
  panel.innerHTML = `
    <div class="retirement-heading">
      <h4 id="retirementBreakdownTitle">退職後の収支（赤線）</h4>
      <label for="retirementBreakdownAge">見る年齢 <select id="retirementBreakdownAge"></select></label>
    </div>
    <dl aria-live="polite">
      <div><dt>年間手取り</dt><dd data-retirement="income"></dd></div>
      <div><dt>年間生活費（医療費を除く）</dt><dd data-retirement="living"></dd></div>
      <div><dt>普段の医療費</dt><dd data-retirement="medical"></dd></div>
      <div><dt>年間追加費用</dt><dd data-retirement="cost"></dd></div>
      <div><dt>運用益</dt><dd data-retirement="investment"></dd></div>
      <div class="retirement-total"><dt>その年の資産増減</dt><dd data-retirement="change"></dd></div>
    </dl>
    <p class="retirement-note"></p>`;
  const illnessResult = document.getElementById('illnessScenarioResult');
  (illnessResult ?? document.querySelector('#age80box .g-legend')).after(panel);

  const ages = panel.querySelector('select');
  const breakdown = panel.querySelector('dl');
  const note = panel.querySelector('.retirement-note');
  const amounts = Object.fromEntries(
    [...breakdown.querySelectorAll('[data-retirement]')].map(element => [element.dataset.retirement, element])
  );
  let years = [];
  let selectedAge = null;
  let rate = 0;
  const roundTenths = amount => Math.sign(amount) * Math.round(Math.abs(amount) * 10);
  const money = tenths => {
    const sign = tenths < 0 ? '−' : tenths > 0 ? '＋' : '';
    return sign + (Math.abs(tenths) / 10).toLocaleString('ja-JP') + '万円';
  };

  function renderYear() {
    const year = years.find(entry => entry.age === Number(ages.value));
    if (!year) return;
    const income = roundTenths(year.income);
    const living = roundTenths(year.living);
    const cost = roundTenths(year.cost);
    const medical = roundTenths(year.regularMedical ?? 0);
    const investment = roundTenths(year.investment);
    amounts.income.textContent = money(income);
    amounts.living.textContent = money(-living);
    amounts.medical.textContent = money(-medical);
    amounts.cost.textContent = money(-cost);
    amounts.investment.textContent = money(investment);
    amounts.change.textContent = money(income - living - cost - medical + investment);
  }

  function updateBreakdown(nextYears) {
    const hasYears = nextYears.length > 0;
    const rangeChanged = nextYears[0]?.age !== years[0]?.age || nextYears.length !== years.length;
    years = nextYears;
    ages.parentElement.hidden = breakdown.hidden = !hasYears;
    if (!hasYears) {
      note.textContent = '退職・年金への収入切替が80歳のため、グラフの範囲は退職前までです。';
      return;
    }

    if (rangeChanged) {
      ages.replaceChildren(...years.map(({age}) => {
        const option = document.createElement('option');
        option.value = String(age);
        option.textContent = age + '歳 → ' + (age + 1) + '歳';
        return option;
      }));
    }
    if (!years.some(year => year.age === selectedAge)) selectedAge = null;
    ages.value = String(selectedAge ?? years[0].age);
    const percent = rate.toLocaleString('ja-JP', {maximumFractionDigits: 1});
    note.textContent = '運用益は年初のプラスの資産残高に年' + percent + '％を適用。内訳は千円単位の概算です。';
    renderYear();
  }

  ages.addEventListener('change', () => {
    selectedAge = Number(ages.value);
    renderYear();
  });
  document.getElementById('resetFormBtn').addEventListener('click', () => {
    selectedAge = null;
  }, {capture: true});

  const renderReviewed = window.renderReviewedModel;
  window.renderReviewedModel = function (state, simulation, alternative) {
    renderReviewed(state, simulation, alternative);
    if (document.body.dataset.mode !== 'lifespan') {
      rate = economicInputs().rate * 100;
      updateBreakdown(simulation.retirementYears);
    }
  };
  updateAll();
})();
