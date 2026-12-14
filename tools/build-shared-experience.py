"""Generate the common experience from the approved Nippn reference.
Company-specific Google campaigns keep their own settings and data.
"""
from pathlib import Path
import re, shutil, hashlib, base64, mimetypes
root=Path(__file__).resolve().parent.parent
source=root/'nippn'
for src in (source/'assets').rglob('*'):
    if not src.is_file(): continue
    dest=root/'assets'/src.relative_to(source/'assets')
    dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists() or dest.read_bytes()!=src.read_bytes(): shutil.copy2(src,dest)
# The reference company stays in its own directory; common assets have no company name.
p=root/'assets/message-first.js';s=p.read_text()
s=s.replace('株式会社ニップン様｜操作確認用','BODY PALETTE｜共通体験ページ').replace('公開期間は未設定です。アンケートの回答は送信・保存されません。','このページでは回答を送信・保存しません。回答の保存には、企業から案内された専用URLをご利用ください。')
s=s.replace('健診値・生活習慣・試算条件を入力し、グラフと結果を確認します。','分かる健診結果を入力します。健康資産の試算には年収を使います。')
p.write_text(s)
# The company reference retains its existing two-mode input control.
p=root/'assets/body-palette-ui.js'
s=p.read_text()
chooser_start=s.index(" const photo=document.querySelector('.ocr-box')")
chooser_end=s.index(" // The logo is a navigation affordance",chooser_start)
p.write_text(s[:chooser_start]+s[chooser_end:])
h=(source/'index.html').read_text()
h=h.replace('assets/min/body-palette-ui.js','assets/body-palette-ui.js',1)
h=h.replace('ニップン様｜健康資産・健康年数シミュレーション | BODY PALETTE','健康資産・健康年数シミュレーション | BODY PALETTE')
h=h.replace('株式会社ニップン様｜操作確認用','BODY PALETTE｜共通体験ページ').replace('公開期間は未設定です。アンケートの回答は送信・保存されません。','このページでは回答を送信・保存しません。回答の保存には、企業から案内された専用URLをご利用ください。')
h=h.replace('aria-label="操作確認用のご案内"','aria-label="共通体験ページのご案内"')
h=h.replace(
    '経済モデルは年率3%・年齢別収入・貯蓄率等を仮定します。医療費はモデル費用×入力した負担割合、収入減は入力した率を使用。高額療養費・付加給付・税・個別家計・通院時間・交通費・運動費用は自動反映しません。',
    '資産は入力した収入・支出・運用利回りなどの条件で試算します。追加費用、収入減、運動費用、たばこ代は入力した金額や率を反映します。税・給付・借入利息は自動計算しません。',
    1,
)
h=h.replace('この結果は印刷・画像保存して、受診時の参考資料としてお使いいただけます。','',1)
h=h.replace('<head>','<head>\n<link rel="canonical" href="https://takase-creator.github.io/fractal-health-asset-simulation/health-asset-simulation.html">',1)
for f in ['assets/message-first.js','assets/body-palette-ui.js']:
    digest=hashlib.sha256((root/f).read_bytes()).hexdigest()[:10]
    h=re.sub(re.escape(f)+r'\?v=[a-f0-9]+',f+'?v='+digest,h)

# Public and saved copies include the shared result comparisons.
research_comparison = '''
    <section class="habit-comparison" id="habitComparison" aria-labelledby="habitComparisonTitle">
      <h3 id="habitComparisonTitle">今の習慣を変えたら？</h3>
      <div class="habit-comparison-actions" role="group" aria-label="比べたい習慣">
        <button type="button" data-habit-scenario="exercise" aria-controls="habitScenarioPreview habitComparisonOutput" aria-pressed="false">運動を増やしたら</button>
        <button type="button" data-habit-scenario="smoking" aria-controls="habitScenarioPreview habitComparisonOutput" aria-pressed="false">タバコをやめたら</button>
      </div>
      <p class="habit-comparison-context" id="habitScenarioNote" role="status" hidden></p>
      <div class="habit-scenario-preview" id="habitScenarioPreview" hidden>
        <div role="status">総合参考点 <strong></strong><p></p></div>
        <a href="#scenarioRiskComparison">6領域の内訳・条件を見る →</a>
      </div>
      <div class="habit-comparison-output" id="habitComparisonOutput" aria-live="polite" hidden>
        <dl class="habit-comparison-habits">
          <div><dt>今の習慣（入力）</dt><dd data-field="current"></dd></div>
          <div><dt>研究で比べる条件</dt><dd data-field="scenario"></dd></div>
        </dl>
        <div class="habit-comparison-study">
          <h4 data-field="study"></h4>
          <dl class="habit-comparison-values">
            <div><dt data-field="baseline-label"></dt><dd data-field="baseline"></dd></div>
            <div><dt data-field="change-label"></dt><dd data-field="change"></dd></div>
          </dl>
          <p class="habit-comparison-unit" data-field="unit"></p>
          <p class="habit-comparison-context" data-field="context"></p>
          <p class="habit-comparison-context">研究に参加した集団の数値です。個人の発症確率や改善幅は予測できません。</p>
          <a class="habit-comparison-source" target="_blank" rel="noopener noreferrer"></a>
        </div>
      </div>
    </section>
'''
previous_comparison = '''      <div class="improve-result" id="improveResult" style="display:none">
        <div class="ir-item">
          <div class="ir-label" id="impRiskLabel">総合疾患リスクスコア</div>
          <div class="ir-val small" id="impRiskScore">--</div>
        </div>'''
score_comparison = '''      <section class="scenario-risk-comparison" id="scenarioRiskComparison" aria-labelledby="scenarioRiskComparisonTitle" hidden>
        <h3 id="scenarioRiskComparisonTitle">リスクの参考点を比べる</h3>
        <p>入力値と選んだ生活習慣に基づく独自の0〜100点です。発症確率や健診値の変化は予測できません。</p>
        <div class="scenario-risk-total">
          <div><strong>総合点</strong><small id="impRiskLabel">独自参考ポイント</small></div>
          <strong id="impRiskScore" aria-live="polite">--</strong>
        </div>
        <table class="scenario-risk-table">
          <thead><tr><th scope="col">領域</th><th scope="col">現在</th><th scope="col">変更後</th></tr></thead>
          <tbody></tbody>
        </table>
      </section>
      <div class="improve-result" id="improveResult" style="display:none">'''
result_start = '    <div class="print-title">健康資産シミュレーション｜参考試算結果</div>'
asset_result_start = '    <div class="age80-box mode-asset-only" id="age80box">'
asset_balance = '''
      <div class="current-asset-result">
        <div>80歳時点の資産額（現在の条件）</div>
        <strong id="currentAsset80">--</strong>
      </div>'''
if any(h.count(marker)!=1 for marker in (result_start,previous_comparison,asset_result_start)):
    raise ValueError('Could not find the shared result comparison insertion points')
h=h.replace(result_start,research_comparison+'\n'+result_start,1)
h=h.replace(previous_comparison,score_comparison,1)
h=h.replace(asset_result_start,asset_result_start+asset_balance,1)
for css_file in ('assets/habit-comparison.css','assets/evidence-disclosure.css','assets/basic-input-flow.css','assets/shared-step-layout.css'):
    css_digest=hashlib.sha256((root/css_file).read_bytes()).hexdigest()[:10]
    h=h.replace('</head>',f'<link rel="stylesheet" href="{css_file}?v={css_digest}">\n</head>',1)
for js_file in ('assets/habit-comparison.js','assets/basic-input-flow.js','assets/shared-result-explanations.js','assets/evidence-disclosure.js','assets/shared-step-layout.js'):
    js_digest=hashlib.sha256((root/js_file).read_bytes()).hexdigest()[:10]
    h=h.replace('</body>',f'<script src="{js_file}?v={js_digest}"></script>\n</body>',1)
for name in ['health-asset-simulation.html','body-palette.html']:(root/name).write_text(h)
# Keep the previous standalone download usable without relative CSS, JS or images.
public='https://takase-creator.github.io/fractal-health-asset-simulation/'
def data_url(relative):
    p=root/relative.split('?')[0]
    if not p.is_file():return relative
    return 'data:'+str(mimetypes.guess_type(p.name)[0] or 'application/octet-stream')+';base64,'+base64.b64encode(p.read_bytes()).decode()
def css(m):
    p=root/m[1].split('?')[0]
    if not p.exists():return m[0]
    s=p.read_text()
    def url(u):
        raw=u[1].strip('"\'');path=(p.parent/raw).resolve()
        if path.is_file() and path.is_relative_to(root):return 'url("'+data_url(str(path.relative_to(root)))+'")'
        return u[0]
    return '<style>'+re.sub(r'url\(([^)]+)\)',url,s)+'</style>'
off=re.sub(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>',css,h)
def js(m):
    p=root/m[1].split('?')[0]
    if not p.exists():return m[0]
    code=p.read_text().replace('</script','<\\/script')
    for folder in ['ocr/','vendor/']:
        for q in ['"',"'"]:code=code.replace(q+'assets/'+folder,q+public+'assets/'+folder)
    return '<script>'+code+'</script>'
off=re.sub(r'<script src="([^"]+)"[^>]*></script>',js,off)
off=re.sub(r'\s+srcset="[^"]+"','',off)
off=re.sub(r'(src=")((?:\./)?assets/images/[^\"]+)(")',lambda m:m[1]+data_url(m[2].removeprefix('./'))+m[3],off)
off=off.replace('BODY PALETTE｜共通体験ページ','BODY PALETTE｜保存用HTML').replace('このページでは回答を送信・保存しません。回答の保存には、企業から案内された専用URLをご利用ください。','回答は送信・保存しません。写真の読取エンジン等の取得には通信が必要です。')
(root/'BODY_PALETTE_offline.html').write_text(off)
# Separate preview has the same logo, typography, palette and current survey fields.
css_hash=hashlib.sha256((root/'assets/min/seminar-survey.css').read_bytes()).hexdigest()[:10]
js_hash=hashlib.sha256((root/'assets/min/seminar-survey.js').read_bytes()).hexdigest()[:10]
(root/'survey-preview.html').write_text('''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>アンケート画面確認｜BODY PALETTE</title><link rel="stylesheet" href="assets/min/seminar-survey.css?v='''+css_hash+'''"><link rel="stylesheet" href="assets/shared-pages.css"></head><body data-mode="asset" class="shared-survey-page"><header class="shared-header"><a href="health-asset-simulation.html"><img src="assets/images/bp-logo-official.png" alt="BODY PALETTE" width="200" height="108"></a><span>アンケート画面確認</span></header><main class="shared-content"><p class="shared-note">企業別の本番URLでは、事前と同じ意欲設問を加えた9問をGoogleに保存できます。この画面は共通の8問を確認するためのもので、回答は送信・保存しません。</p><div id="p1" hidden></div><button id="resetFormBtn" type="button" hidden>リセット</button></main><script src="assets/min/seminar-survey.js?v='''+js_hash+'''"></script><script>document.querySelector('.ph-step').textContent='STEP 4';</script></body></html>''')
print('Generated common simulator, legacy entry, standalone HTML and survey preview from the approved reference.')
