(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const usualSource = 'https://www.mhlw.go.jp/content/kiso_r05.pdf#page=55';
  const bmiSource = 'https://kyushu-u.elsevierpure.com/ja/publications/medical-costs-attributable-to-obesity-and-obesity-related-health-/';
  const thresholdSource = 'https://www.mhlw.go.jp/content/10900000/001231392.pdf';
  const diagnosisSource = 'https://www.jds.or.jp/uploads/files/publications/gl2024/01.pdf';
  const diabetesCostsSource = 'https://dmic.jihs.go.jp/general/about-dm/080/100/01.html';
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

  const evidence = document.createElement('section');
  evidence.id = 'hba1cEvidence';
  evidence.className = 'hba1c-evidence';
  evidence.hidden = true;
  evidence.setAttribute('aria-labelledby', 'hba1cEvidenceTitle');
  evidence.innerHTML = `
    <h4 id="hba1cEvidenceTitle">HbA1cが高い状態が続くと</h4>
    <p data-reading aria-live="polite"></p>
    <p>高血糖が長く続くと、目の網膜や腎臓、足などの神経に影響が出やすくなります。網膜症は初期に自覚症状が乏しく、進むと視力に影響することがあります。
      <a href="https://dmic.jihs.go.jp/general/about-dm/060/020/02.html" target="_blank" rel="noopener noreferrer">糖尿病の慢性合併症</a></p>
    <details>
      <summary>研究で分かったことと出典</summary>
      <ul>
        <li><strong>健診値と5年以内の網膜症。</strong> 糖尿病の診断歴がない日本の健診受診者2,605人の追跡では、健診時HbA1cが6.5％以上の群は5.3％未満の群に比べ、新たな網膜症の調整ハザード比が3.4（95％信頼区間1.1～10.2）でした。
          <a href="https://pubmed.ncbi.nlm.nih.gov/28081449/" target="_blank" rel="noopener noreferrer">Nakagamiら、2017年</a></li>
        <li><strong>追跡中のHbA1cと網膜症。</strong> 2型糖尿病の日本人を8年間追跡した研究では、繰り返し測ったHbA1cが1ポイント高いことは、新たな網膜症の調整ハザード比1.36（95％信頼区間1.27～1.47）と関連しました。
          <a href="https://link.springer.com/article/10.1007/s00125-011-2199-0" target="_blank" rel="noopener noreferrer">Kawasakiら、2011年</a></li>
        <li><strong>腎臓への影響。</strong> 2型糖尿病の日本人1,558人を8年間追跡した研究では、高いHbA1cは、腎症の進行を示す持続的な蛋白尿との関連がありました。
          <a href="https://link.springer.com/article/10.1007/s00125-010-2025-0" target="_blank" rel="noopener noreferrer">Katayamaら、2011年</a></li>
        <li><strong>その後の医療費。</strong> 羽咋市の60～74歳の集団では、HbA1cが高いことと、健診の3～4年度後の保険診療費が高いことに関連がありました。
          <a href="https://link.springer.com/article/10.1186/s13561-026-00818-9" target="_blank" rel="noopener noreferrer">Nakamuraら、2026年</a></li>
      </ul>
      <p>数値は各研究集団の結果です。ハザード比は集団間で発症の起こりやすさを比べる指標で、個人の発症割合や費用への換算には使いません。</p>
    </details>`;
  get('precisionMeter').after(evidence);
  const evidenceReading = evidence.querySelector('[data-reading]');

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
  legend.innerHTML = '<span class="g-dot" aria-hidden="true"></span> <span></span>';
  const legendLabel = legend.lastElementChild;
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
      <p>血糖が受診勧奨の目安に該当するときは、糖尿病の治療を想定した線を表示します。ほかの条件では最後に編集した領域、写真読み取りなどでは費用の高い1領域を比べます。</p>
      <p>公的な健診判定値に照らし、血糖・血圧・脂質・肝機能の治療を仮定します。体格は、肥満に関連する疾患がある人を対象とした研究の、BMI 25以上と未満の5年目の年間医療費の差を使います。費用は普段の医療費に追加して試算する仮定です。</p>
      <p>糖尿病の治療を想定した場合は、開始年齢から80歳時点まで、参考医療費に下の負担割合を掛けた額を毎年追加します。実際の負担は治療内容・保険・給付によって変わります。
        <a href="${diabetesCostsSource}" target="_blank" rel="noopener noreferrer">糖尿病の自己負担例</a></p>
      <div class="field">
        <label for="checkupAssetMode">比較する条件</label>
        <select id="checkupAssetMode">
          <option value="auto">健診値に連動</option>
          <option value="diabetes">糖尿病の治療が80歳まで続く場合</option>
        </select>
      </div>
      <div class="illness-field-pair">
        <div class="field" id="checkupAssetStartField" hidden>
          <label for="checkupAssetStart">治療を始める想定年齢（歳）</label>
          <input id="checkupAssetStart" type="number" min="20" max="79" step="1" inputmode="numeric" placeholder="空欄は現在の年齢">
        </div>
        <div class="field" id="checkupAssetYearsField">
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
  const chartDescription = `${canvas.getAttribute('aria-describedby')} ${section.id}`;
  canvas.setAttribute('aria-describedby', chartDescription);

  const mode = get('checkupAssetMode');
  const onset = get('checkupAssetStart');
  const onsetField = get('checkupAssetStartField');
  const years = get('checkupAssetYears');
  const yearsField = get('checkupAssetYearsField');
  const share = get('checkupAssetShare');
  OTHER_VALIDATED_FIELDS.push(share.id);
  const status = section.querySelector('[data-status]');
  const amounts = section.querySelector('[data-amounts]');
  const summary = document.createElement('section');
  summary.id = 'checkupAssetSummary';
  summary.className = 'checkup-asset-scenario checkup-asset-summary';
  summary.hidden = true;
  summary.setAttribute('aria-labelledby', 'checkupAssetSummaryTitle');
  summary.innerHTML = '<h4 id="checkupAssetSummaryTitle"></h4><p data-readings></p>';
  get('age80box').querySelector('.asset-result-metrics').prepend(summary);
  const summaryTitle = summary.querySelector('h4');
  const summaryReadings = summary.querySelector('[data-readings]');
  const scenarioDetails = section.querySelector('details');
  const balance = get('checkupAssetBalance');
  const difference = get('checkupAssetDifference');
  const money = (value, maximumFractionDigits = 4) => (value < 0 ? '−' : '') +
    Math.abs(value).toLocaleString('ja-JP', {maximumFractionDigits}) + '万円';
  const round = value => Math.sign(value) * Math.round(Math.abs(value));

  function renderEvidence({hba1c, glucose}) {
    evidence.hidden = hba1c.value === null && glucose.level !== 'high';
    if (evidence.hidden) return;
    const description = [];
    if (hba1c.value !== null) {
      description.push(`HbA1c ${hba1c.value}％` + (hba1c.level === 'high' ?
        `は健診の受診勧奨判定値（${hba1c.refer}％以上）に該当します。` : 'が入力されています。'));
    }
    if (glucose.value !== null) {
      description.push(`空腹時血糖は${glucose.value} mg/dLです（糖尿病型の血糖値の基準は${glucose.refer} mg/dL以上）。`);
    }
    evidenceReading.textContent = description.join('');
    if (hba1c.level === 'high' || glucose.level === 'high') {
      const link = document.createElement('a');
      link.href = diagnosisSource;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '糖尿病の診断基準（日本糖尿病学会）';
      evidenceReading.append('診断は血糖値などをあわせて医療機関で確認します。', ' ', link);
    }
  }

  function readGroups(areas) {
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
      yen: 323086 - 265919, entered: bmi !== null, match: bmi >= 25, bmi});
    return profiles;
  }

  function describeReadings(profile, areas) {
    if (mode.value === 'diabetes') return '「比較の条件と出典」で選んだ費用の仮定';
    if (profile.key === 'bmi') return `BMI ${profile.bmi.toFixed(1)}`;
    const pressureLabels = {sbp: '上の血圧', dbp: '下の血圧'};
    return areas[profile.key].items.filter(item => item.level === 'high').map(item =>
      `${pressureLabels[item.id] ?? item.label} ${item.value} ${item.unit}`).join(' ／ ');
  }

  const drawChart = window.drawChart;
  window.drawChart = function (ages, baseline, current, age, changed, illness, cachedCheckup) {
    if (cachedCheckup !== undefined) return drawChart(ages, baseline, current, age, changed, illness, cachedCheckup);

    const assumptions = window.economicInputs();
    const ordinary = assumptions.medicalAtAge(age).toLocaleString('ja-JP', {maximumFractionDigits: 4});
    noteText.textContent = `${age}歳の普段の医療費 年${ordinary}万円（${n(medicalInput.id) === null ?
      '年齢別の自己負担統計。年齢帯ごとに切替' : '入力した自己負担額'}）。全条件に計上します。`;
    noteSource.hidden = n(medicalInput.id) !== null;
    const values = Object.fromEntries(Object.keys(BPClinical.rules).map(id => [id, n(id)]));
    const {items, areas} = BPClinical.evaluate(values, get('fastingCondition').value);
    renderEvidence(items);
    const profiles = readGroups(areas);
    const diabetes = profiles.find(item => item.key === 'glucose');
    const compareDiabetes = mode.value === 'diabetes' || diabetes.match;
    onsetField.hidden = onset.disabled = !compareDiabetes;
    yearsField.hidden = years.disabled = compareDiabetes;
    onset.min = age;
    const invalidOnset = compareDiabetes && !onset.validity.valid;
    onset.setAttribute('aria-invalid', String(invalidOnset));
    const edited = profiles.find(item => item.key === activeGroup && item.entered);
    const matched = profiles.filter(item => item.match).sort((a, b) => b.yen - a.yen);
    const profile = compareDiabetes ? diabetes : edited ?? matched[0] ?? profiles.find(item => item.entered);
    const hasTreatmentCase = compareDiabetes || profile?.match;
    const extra = hasTreatmentCase ? profile.yen / 10000 * (n(share.id) ?? Number(share.defaultValue)) / 100 : 0;
    const endAge = ages.at(-1);
    const startAge = compareDiabetes ? n(onset.id) ?? age : age;
    const duration = compareDiabetes ? endAge - startAge : Math.min(Number(years.value), endAge - age);
    legendLabel.textContent = compareDiabetes ? '糖尿病の治療が80歳まで続く場合' :
      profile ? `${profile.name}に連動する費用シナリオ` : '健診値に連動する費用シナリオ';
    section.querySelector('h4').textContent = legendLabel.textContent;
    let series = null;
    legend.hidden = true;
    amounts.hidden = !profile || invalidOnset;

    if (invalidOnset) {
      status.textContent = `治療を始める想定年齢を、${age}歳から79歳の間で入力してください。`;
    } else if (!profile) {
      status.textContent = '健診値を入力するか、「比較の条件と出典」から糖尿病の治療が続く場合を選べます。';
    } else {
      if (compareDiabetes) {
        status.textContent = `糖尿病の治療を${startAge}歳から始め、${endAge}歳時点まで${duration}年間続ける想定です。仮の追加自己負担は年約${money(extra, 2)}、期間の合計は約${money(extra * duration, 2)}です。`;
      } else {
        status.textContent = extra > 0 ?
          `${profile.name}の入力に連動。${profile.treatmentName}を参考に、年${money(extra)}の自己負担が${duration}年続くと仮定します。` :
          `${profile.name}の入力では、このシナリオの追加費用は0万円です。`;
      }
      if (extra > 0 && duration > 0) {
        series = BPReviewed.project(assumptions, age, 'current', {
          age: startAge, costPerMonth: extra / 12, costMonths: duration * 12, lossPerMonth: 0, lossMonths: 0,
        }).arr;
        legend.hidden = false;
      }
      const result = round((series ?? current).at(-1));
      balance.textContent = money(result);
      difference.textContent = money(result - round(current.at(-1)));
    }

    summary.hidden = series === null;
    canvas.setAttribute('aria-describedby', summary.hidden ? chartDescription : `${chartDescription} ${summary.id}`);
    if (summary.hidden) {
      if (amounts.parentElement === summary) scenarioDetails.before(amounts);
    } else {
      summaryTitle.textContent = `${legendLabel.textContent}（茶色の線）`;
      summaryReadings.textContent = describeReadings(profile, areas);
      if (amounts.parentElement !== summary) summary.append(amounts);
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
  mode.addEventListener('change', () => updateAll());
  onset.addEventListener('input', () => updateAll());
  years.addEventListener('change', () => updateAll());
  get('resetFormBtn').addEventListener('click', () => {
    activeGroup = null;
    medicalInput.value = '';
    mode.value = 'auto';
    onset.value = '';
    years.value = '5';
    share.value = share.defaultValue;
    evidence.querySelector('details').open = false;
    scenarioDetails.open = false;
  }, {capture: true});
})();
