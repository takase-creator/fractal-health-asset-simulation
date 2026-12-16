(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const usualSource = 'https://www.mhlw.go.jp/content/kiso_r05.pdf#page=55';
  const bmiSource = 'https://kyushu-u.elsevierpure.com/ja/publications/medical-costs-attributable-to-obesity-and-obesity-related-health-/';
  const thresholdSource = 'https://www.mhlw.go.jp/content/10900000/001231392.pdf';
  const {sourceUrl, diseases} = window.BPTreatmentCosts;
  // 医療保険計、年齢階級別の年間患者負担額。20～24歳から75～79歳（円）。
  const medicalYen = [22496, 26958, 32199, 35268, 38235, 43731, 52757, 64637, 79268, 90091, 72775, 70513];
  const readingGroups = {
    glucose: {name: '血糖', treatment: 'diabetes'},
    bp: {name: '血圧', treatment: 'hypertension'},
    lipid: {name: '脂質', treatment: 'dyslipidemia'},
    liver: {name: '肝機能', treatment: 'liver'},
    bmi: {name: '体格（BMI）'},
  };
  const inputGroups = new Map(Object.entries(BPClinical.groups)
    .filter(([group]) => readingGroups[group])
    .flatMap(([group, ids]) => ids.map(id => [id, group])));
  inputGroups.set('height', 'bmi').set('weight', 'bmi').set('fastingCondition', 'lipid');
  let activeGroup = null;

  const financeDetails = get('economicAssumptions');
  const medicalField = document.createElement('div');
  medicalField.className = 'field regular-medical-input';
  medicalField.innerHTML = `
    <label for="regularMedicalCost">普段の医療費（自己負担・万円／年、任意）</label>
    <input id="regularMedicalCost" type="number" min="0" max="10000" step="0.01" placeholder="空欄は年齢別の統計値">
    <p class="subnote">生活費や貯蓄の見積もりに医療費を含めているときは、重複を避けるため0を入力できます。
      <a href="${usualSource}" target="_blank" rel="noopener noreferrer">出典（厚生労働省・令和5年度）</a></p>`;
  financeDetails.querySelector('p').after(medicalField);
  get('savingAssumption').labels[0].textContent = '普段の医療費を引く前に資産に回す割合（％）';
  get('livingAssumption').labels[0].textContent = '退職後の年間生活費（万円、医療費を除く）';
  const medicalInput = get('regularMedicalCost');
  OTHER_VALIDATED_FIELDS.push(medicalInput.id);

  const usualYen = age => medicalYen[Math.min(medicalYen.length - 1, Math.max(0, Math.floor((age - 20) / 5)))];
  const economicInputs = window.economicInputs;
  window.economicInputs = function () {
    const assumptions = economicInputs();
    const entered = n(medicalInput.id);
    assumptions.medicalAtAge = entered === null ? age => usualYen(age) / 10000 : () => entered;
    return assumptions;
  };

  const canvas = get('chart');
  const graph = canvas.closest('.graph-wrap');
  const ledgerNote = document.createElement('p');
  ledgerNote.id = 'regularMedicalNote';
  ledgerNote.className = 'regular-medical-note';
  ledgerNote.innerHTML = '<span></span> <a href="' + usualSource +
    '" target="_blank" rel="noopener noreferrer">医療費の出典</a>';
  graph.querySelector('.graph-sub').after(ledgerNote);
  const noteText = ledgerNote.querySelector('span');
  const noteSource = ledgerNote.querySelector('a');
  const legend = document.createElement('div');
  legend.className = 'checkup-asset-legend';
  legend.innerHTML = '<span class="g-dot" aria-hidden="true"></span> 健診値に連動する費用シナリオ';
  legend.hidden = true;
  graph.querySelector('.g-legend').append(legend);
  const section = document.createElement('section');
  section.id = 'checkupAssetScenario';
  section.className = 'checkup-asset-scenario';
  section.innerHTML = `
    <h4>健診値に連動する費用シナリオ</h4>
    <p data-status aria-live="polite"></p>
    <dl data-amounts hidden>
      <div><dt>80歳時点の資産額</dt><dd id="checkupAssetBalance"></dd></div>
      <div><dt>現在の家計条件との差額</dt><dd id="checkupAssetDifference"></dd></div>
    </dl>
    <details>
      <summary>比較の条件と出典</summary>
      <p>最後に編集した領域を比較します。写真読み取りなど、編集した領域が特定できない場合は、対象のうち参考費用が最も高い1領域を表示します。</p>
      <p>公的な健診判定値に照らし、血糖・血圧・脂質・肝機能の治療を仮定します。体格は、肥満に関連する疾患がある人を対象とした研究の、BMI 25以上と未満の5年目の年間医療費の差を使います。費用は普段の医療費に追加して試算する仮定です。</p>
      <p>参考医療費に下の負担割合を掛け、指定年数だけ追加します。健診の基準は診断と異なり、実際の自己負担額や改善による節約額は、治療内容や保険・給付で変わります。</p>
      <div class="illness-field-pair">
        <div class="field">
          <label for="checkupAssetYears">費用が続くと仮定する年数</label>
          <select id="checkupAssetYears">
            <option value="1">1年</option><option value="3">3年</option><option value="5" selected>5年</option><option value="10">10年</option>
          </select>
        </div>
        <div class="field">
          <label for="checkupAssetShare">自己負担割合の仮定（％）</label>
          <input id="checkupAssetShare" type="number" min="0" max="100" step="1" value="30">
        </div>
      </div>
      <p><a href="${thresholdSource}" target="_blank" rel="noopener noreferrer">健診判定値（厚生労働省・別紙5）</a> ／
        <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">疾患別医療費（八王子市・図表21）</a> ／
        <a href="${bmiSource}" target="_blank" rel="noopener noreferrer">体格別の費用（JMDCを用いた研究）</a></p>
    </details>`;
  graph.querySelector('.g-legend').after(section);
  canvas.setAttribute('aria-describedby', canvas.getAttribute('aria-describedby') + ' ' + section.id);

  const years = get('checkupAssetYears');
  const share = get('checkupAssetShare');
  OTHER_VALIDATED_FIELDS.push(share.id);
  const status = section.querySelector('[data-status]');
  const amounts = section.querySelector('[data-amounts]');
  const balance = get('checkupAssetBalance');
  const difference = get('checkupAssetDifference');
  const money = value => (value < 0 ? '−' : '') + Math.abs(value).toLocaleString('ja-JP', {maximumFractionDigits: 4}) + '万円';
  const round = value => Math.sign(value) * Math.round(Math.abs(value));

  function readGroups() {
    const inputs = Object.fromEntries(Object.keys(BPClinical.rules).map(id => [id, n(id)]));
    const {areas} = BPClinical.evaluate(inputs, get('fastingCondition').value);
    const profiles = Object.entries(areas)
      .filter(([key]) => readingGroups[key])
      .map(([key, value]) => {
        const info = readingGroups[key];
        const [treatmentName, yen] = diseases[info.treatment];
        return {key, ...info, treatmentName, yen, entered: value.entered > 0, match: value.level === 'high'};
      });
    const height = n('height');
    const weight = n('weight');
    const bmi = height && weight ? weight / ((height / 100) ** 2) : null;
    // 2026年公表のJMDC研究、肥満関連疾患を持つ集団の追跡5年目の医療費差（円）。
    profiles.push({key: 'bmi', ...readingGroups.bmi, treatmentName: '体格別の医療費差',
      yen: 323086 - 265919, entered: bmi !== null, match: bmi >= 25});
    return profiles;
  }

  const drawChart = window.drawChart;
  window.drawChart = function (ages, baseline, current, age, changed, illness, cachedCheckup) {
    if (cachedCheckup !== undefined) return drawChart(ages, baseline, current, age, changed, illness, cachedCheckup);

    const assumptions = window.economicInputs();
    const ordinary = assumptions.medicalAtAge(age).toLocaleString('ja-JP', {maximumFractionDigits: 4});
    noteText.textContent = `${age}歳の普段の医療費 年${ordinary}万円（${n(medicalInput.id) === null ?
      '年齢別の自己負担統計。年齢帯ごとに切替' : '入力した自己負担額'}）。全条件に計上します。`;
    noteSource.hidden = n(medicalInput.id) !== null;
    const profiles = readGroups();
    const edited = profiles.find(item => item.key === activeGroup && item.entered);
    const matched = profiles.filter(item => item.match).sort((a, b) => b.yen - a.yen);
    const profile = edited ?? matched[0] ?? profiles.find(item => item.entered);
    amounts.hidden = !profile;
    const extra = profile?.match ? profile.yen / 10000 * (n(share.id) ?? Number(share.defaultValue)) / 100 : 0;
    const duration = Math.min(Number(years.value), 80 - age);
    let series = null;
    legend.hidden = !extra || duration <= 0;

    if (!profile) {
      status.textContent = '血糖・血圧・脂質・肝機能、または身長と体重を入力すると、費用の比較が変わります。';
    } else {
      status.textContent = extra > 0 ?
        `${profile.name}の入力に連動。${profile.treatmentName}を参考に、年${money(extra)}の自己負担が${duration}年続くと仮定します。` :
        `${profile.name}の入力では、このシナリオの追加費用は0万円です。`;
      if (extra > 0 && duration > 0) {
        series = BPReviewed.project(assumptions, age, 'current', {
          age, costPerMonth: extra / 12, costMonths: duration * 12, lossPerMonth: 0, lossMonths: 0,
        }).arr;
      }
      const result = round((series ?? current).at(-1));
      balance.textContent = money(result);
      difference.textContent = money(result - round(current.at(-1)));
    }

    return drawChart(ages, baseline, current, age, changed, illness, series);
  };

  function trackReading(event) {
    const group = inputGroups.get(event.target.id);
    if (group) activeGroup = group;
  }
  get('advancedInputs').addEventListener('input', trackReading, {capture: true});
  get('advancedInputs').addEventListener('change', trackReading, {capture: true});
  medicalInput.addEventListener('input', () => updateAll());
  share.addEventListener('input', () => updateAll());
  years.addEventListener('change', () => updateAll());
  get('resetFormBtn').addEventListener('click', () => {
    activeGroup = null;
    medicalInput.value = '';
    years.value = '5';
    share.value = share.defaultValue;
  }, {capture: true});
})();
