/* Hong Kong family protection and retirement gap calculator
 * Educational estimates only. See the disclosure in index.html.
 * To enable WhatsApp booking, enter the international number without +, spaces or punctuation.
 */
const WHATSAPP_NUMBER = '53882261';
const BRAND_NAME = '｜AMG Wealth Management Limited  方先生 Stanley（持牌保險經紀及註冊強積金中介人）';
const HKD = new Intl.NumberFormat('zh-HK', { style: 'currency', currency: 'HKD', maximumFractionDigits: 0 });
const HKD_COMPACT = new Intl.NumberFormat('zh-HK', { style: 'currency', currency: 'HKD', notation: 'compact', maximumFractionDigits: 1 });
const number = (id) => Number(document.getElementById(id).value);
const money = (value) => HKD.format(Math.max(0, Number.isFinite(value) ? value : 0));
const compactMoney = (value) => HKD_COMPACT.format(Math.max(0, Number.isFinite(value) ? value : 0));
const safe = (value, min, max) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
const byId = (id) => document.getElementById(id);

const pairDefs = [
  ['p-age-range', 'p-age-number'], ['p-monthly-range', 'p-monthly-number'],
  ['p-years-range', 'p-years-number'], ['p-loans-range', 'p-loans-number'],
  ['p-life-range', 'p-life-number'], ['p-ci-range', 'p-ci-number'],
  ['r-age-range', 'r-age-number'], ['r-retire-range', 'r-retire-number'],
  ['r-expense-range', 'r-expense-number'], ['r-years-range', 'r-years-number'],
  ['r-balance-range', 'r-balance-number'], ['r-contribution-range', 'r-contribution-number'],
  ['r-return-range', 'r-return-number'], ['r-inflation-range', 'r-inflation-number']
];

function refreshRange(range) {
  const min = Number(range.min);
  const max = Number(range.max);
  const value = safe(Number(range.value), min, max);
  const progress = max === min ? 0 : ((value - min) / (max - min)) * 100;
  range.style.setProperty('--range-progress', `${progress}%`);
}

function bindInputs() {
  pairDefs.forEach(([rangeId, numberId]) => {
    const range = byId(rangeId);
    const input = byId(numberId);
    const min = Number(range.min);
    const max = Number(range.max);
    range.addEventListener('input', () => {
      input.value = range.value;
      refreshRange(range);
      if (rangeId === 'p-age-range') {
        byId('r-age-number').value = range.value;
        byId('r-age-range').value = range.value;
        refreshRange(byId('r-age-range'));
      }
      if (rangeId === 'r-age-range') {
        byId('p-age-number').value = range.value;
        byId('p-age-range').value = range.value;
        refreshRange(byId('p-age-range'));
      }
      scheduleUpdate();
    });
    input.addEventListener('input', () => {
      if (input.value === '') return;
      const raw = Number(input.value);
      if (!Number.isFinite(raw)) return;
      // While typing, preserve out-of-range edits; clamp and reflect them on blur.
      range.value = String(safe(raw, min, max));
      refreshRange(range);
      scheduleUpdate();
    });
    input.addEventListener('blur', () => {
      const value = safe(Number(input.value), min, max);
      input.value = String(value);
      range.value = String(value);
      refreshRange(range);
      scheduleUpdate();
    });
    refreshRange(range);
  });

  // The family age field is shared in meaning with the retirement age field.
  const familyAge = byId('p-age-number');
  const retirementAge = byId('r-age-number');
  familyAge.addEventListener('input', () => mirrorAge(familyAge, retirementAge));
  retirementAge.addEventListener('input', () => mirrorAge(retirementAge, familyAge));
  familyAge.addEventListener('blur', () => mirrorAge(familyAge, retirementAge, true));
  retirementAge.addEventListener('blur', () => mirrorAge(retirementAge, familyAge, true));
}

function mirrorAge(source, target, clamp = false) {
  if (source.value === '') return;
  const sourceRange = source.id === 'p-age-number' ? byId('p-age-range') : byId('r-age-range');
  const value = safe(Number(source.value), Number(sourceRange.min), Number(sourceRange.max));
  target.value = String(clamp ? value : source.value);
  const targetRange = target.id === 'p-age-number' ? byId('p-age-range') : byId('r-age-range');
  targetRange.value = String(value);
  refreshRange(sourceRange);
  refreshRange(targetRange);
  if (clamp) source.value = String(value);
  scheduleUpdate();
}

let updatePending = false;
function scheduleUpdate() {
  if (updatePending) return;
  updatePending = true;
  requestAnimationFrame(() => {
    updatePending = false;
    renderAll();
  });
}

function calcProtection() {
  const monthly = safe(number('p-monthly-number'), 5000, 150000);
  const years = safe(number('p-years-number'), 1, 40);
  const loans = safe(number('p-loans-number'), 0, 30000000);
  const lifeCover = safe(number('p-life-number'), 0, 30000000);
  const ciCover = safe(number('p-ci-number'), 0, 15000000);
  const lifeTarget = monthly * 12 * years + loans;
  const ciTarget = monthly * 36;
  return {
    monthly, years, loans, lifeCover, ciCover, lifeTarget, ciTarget,
    lifeGap: Math.max(0, lifeTarget - lifeCover),
    ciGap: Math.max(0, ciTarget - ciCover),
    lifeSurplus: Math.max(0, lifeCover - lifeTarget),
    ciSurplus: Math.max(0, ciCover - ciTarget)
  };
}

function calcRetirement() {
  const age = safe(number('r-age-number'), 20, 60);
  const retireAge = safe(number('r-retire-number'), 45, 80);
  const monthlyExpenseToday = safe(number('r-expense-number'), 5000, 200000);
  const retirementYears = safe(number('r-years-number'), 5, 45);
  const balance = safe(number('r-balance-number'), 0, 30000000);
  const monthlyContribution = safe(number('r-contribution-number'), 0, 100000);
  const annualReturn = safe(number('r-return-number'), 2, 8) / 100;
  const annualInflation = safe(number('r-inflation-number'), 0, 8) / 100;
  const years = Math.max(0, retireAge - age);
  const months = Math.round(years * 12);
  const retirementMonths = Math.round(retirementYears * 12);
  const monthlyReturnFactor = Math.pow(1 + annualReturn, 1 / 12);
  const monthlyReturn = monthlyReturnFactor - 1;
  const monthlyInflationFactor = Math.pow(1 + annualInflation, 1 / 12);
  const monthlyRealReturnFactor = monthlyReturnFactor / monthlyInflationFactor;
  const monthlyRealReturn = monthlyRealReturnFactor - 1;
  const inflationAtRetirement = Math.pow(1 + annualInflation, years);
  const firstRetirementMonthlyExpense = monthlyExpenseToday * inflationAtRetirement;
  const totalProjectedContributions = futureValueContributions(monthlyContribution, monthlyReturn, months);
  const projectedCurrentSavings = balance * Math.pow(monthlyReturnFactor, months);
  const projectedAssets = projectedCurrentSavings + totalProjectedContributions;
  const retirementTarget = annuityPresentValue(firstRetirementMonthlyExpense, monthlyRealReturn, retirementMonths);
  const gap = Math.max(0, retirementTarget - projectedAssets);
  const surplus = Math.max(0, projectedAssets - retirementTarget);
  const additionalMonthly = months > 0 && gap > 0
    ? gap / annuityFutureValueFactor(monthlyReturn, months)
    : 0;
  return {
    age, retireAge, monthlyExpenseToday, retirementYears, balance, monthlyContribution,
    annualReturn, annualInflation, years, months, retirementMonths, monthlyReturn,
    firstRetirementMonthlyExpense, projectedCurrentSavings, totalProjectedContributions,
    projectedAssets, retirementTarget, gap, surplus, additionalMonthly, monthlyRealReturn
  };
}

function futureValueContributions(payment, rate, periods) {
  if (periods <= 0 || payment <= 0) return 0;
  if (Math.abs(rate) < 1e-12) return payment * periods;
  return payment * (Math.pow(1 + rate, periods) - 1) / rate;
}

function annuityFutureValueFactor(rate, periods) {
  if (periods <= 0) return 0;
  if (Math.abs(rate) < 1e-12) return periods;
  return (Math.pow(1 + rate, periods) - 1) / rate;
}

// Retirement withdrawals are modelled as a monthly growing annuity: the first
// payment is at retirement, later payments rise with inflation, and all are
// discounted at the assumed nominal monthly investment return.
function annuityPresentValue(firstPayment, realMonthlyRate, periods) {
  if (periods <= 0 || firstPayment <= 0) return 0;
  if (Math.abs(realMonthlyRate) < 1e-10) return firstPayment * periods;
  const factor = 1 + realMonthlyRate;
  if (factor <= 0) return firstPayment * periods;
  return firstPayment * (1 - Math.pow(factor, -periods)) / realMonthlyRate;
}

let protectionChart;
let growthChart;
let sourceChart;
const chartMoney = (value) => money(value);

function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 220 },
    font: { family: "'DM Sans','Noto Sans HK',sans-serif" },
    color: '#718093'
  };
}

function renderProtectionChart(p) {
  const canvas = byId('protectionChart');
  if (!window.Chart || !canvas) return;
  const data = {
    labels: ['人壽保障', '危疾保障'],
    datasets: [
      { label: '現有保障', data: [p.lifeCover, p.ciCover], backgroundColor: '#bdc7d4', borderRadius: 5, barThickness: 18 },
      { label: '建議保障額', data: [p.lifeTarget, p.ciTarget], backgroundColor: '#d4af37', borderRadius: 5, barThickness: 18 }
    ]
  };
  const options = {
    ...chartDefaults(), indexAxis: 'y', interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}：${chartMoney(ctx.parsed.x)}` } }
    },
    scales: {
      x: { beginAtZero: true, grid: { color: '#edf0f4' }, border: { display: false }, ticks: { maxTicksLimit: 5, font: { size: 9 }, callback: (v) => compactMoney(v) } },
      y: { grid: { display: false }, border: { display: false }, ticks: { font: { size: 10, weight: '600' } } }
    }
  };
  if (protectionChart) {
    protectionChart.data = data;
    protectionChart.options = options;
    protectionChart.update('none');
  } else {
    protectionChart = new Chart(canvas, { type: 'bar', data, options });
  }
}

function valueAtMonth(r, month) {
  const factor = Math.pow(1 + r.monthlyReturn, month);
  const contributionValue = Math.abs(r.monthlyReturn) < 1e-12
    ? r.monthlyContribution * month
    : r.monthlyContribution * (factor - 1) / r.monthlyReturn;
  return r.balance * factor + contributionValue;
}

function renderGrowthChart(r) {
  const canvas = byId('growthChart');
  if (!window.Chart || !canvas) return;
  const years = Math.ceil(r.years);
  const labels = [];
  const assets = [];
  for (let year = 0; year <= years; year += 1) {
    const elapsed = Math.min(year, r.years);
    const months = Math.round(elapsed * 12);
    labels.push(`${Math.round(r.age + elapsed)}歲`);
    assets.push(valueAtMonth(r, months));
  }
  if (labels.length === 1) {
    labels.push(`${r.retireAge}歲`);
    assets.push(r.projectedAssets);
  }
  const targets = labels.map(() => r.retirementTarget);
  const data = {
    labels,
    datasets: [
      { label: '預計資產', data: assets, borderColor: '#14223a', backgroundColor: 'rgba(20,34,58,.09)', fill: true, borderWidth: 2.5, pointRadius: labels.length < 12 ? 3 : 0, pointHitRadius: 10, tension: .3 },
      { label: '退休儲備目標', data: targets, borderColor: '#d4af37', borderDash: [6, 5], borderWidth: 2, pointRadius: 0, fill: false }
    ]
  };
  const options = {
    ...chartDefaults(), interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'bottom', labels: { usePointStyle: true, pointStyle: 'line', boxWidth: 16, padding: 16, font: { size: 9 } } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}：${chartMoney(ctx.parsed.y)}` } }
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { maxTicksLimit: 7, maxRotation: 0, font: { size: 9 } } },
      y: { beginAtZero: true, grid: { color: '#edf0f4' }, border: { display: false }, ticks: { maxTicksLimit: 5, font: { size: 9 }, callback: (v) => compactMoney(v) } }
    }
  };
  if (growthChart) {
    growthChart.data = data;
    growthChart.options = options;
    growthChart.update('none');
  } else {
    growthChart = new Chart(canvas, { type: 'line', data, options });
  }
}

function renderSourceChart(r) {
  const canvas = byId('sourceChart');
  if (!window.Chart || !canvas) return;
  const sources = [Math.max(0, r.projectedCurrentSavings), Math.max(0, r.totalProjectedContributions)];
  const total = sources.reduce((sum, v) => sum + v, 0);
  const labels = ['現有儲備及其預計增值', '未來定期供款累積'];
  const colors = ['#14223a', '#d4af37'];
  const percentages = sources.map((v) => total > 0 ? v / total * 100 : 0);
  const legend = byId('source-legend');
  legend.innerHTML = labels.map((label, i) => `<div class="donut-legend-row"><i class="donut-swatch" style="background:${colors[i]}"></i><div>${label}<strong>${money(sources[i])} <span style="font-weight:500;color:#8b94a2">(${percentages[i].toFixed(1)}%)</span></strong></div></div>`).join('');
  const data = {
    labels,
    datasets: [{ data: total > 0 ? sources : [1, 0], backgroundColor: colors, borderWidth: 0, hoverOffset: 5, cutout: '72%' }]
  };
  const options = {
    ...chartDefaults(), plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => total > 0 ? `${ctx.label}：${money(ctx.raw)} (${percentages[ctx.dataIndex].toFixed(1)}%)` : `${ctx.label}：HK$0 (0.0%)` } }
    }
  };
  if (sourceChart) {
    sourceChart.data = data;
    sourceChart.options = options;
    sourceChart.update('none');
  } else {
    sourceChart = new Chart(canvas, { type: 'doughnut', data, options });
  }
}

function setGapCard(id, gap, surplus, prefix) {
  const card = byId(`${prefix}-gap-card`);
  const amount = byId(`${prefix}-gap`);
  const caption = byId(`${prefix}-gap-caption`);
  const sufficient = gap <= 0;
  card.classList.toggle('is-sufficient', sufficient);
  amount.textContent = sufficient ? '保障充足' : money(gap);
  caption.textContent = sufficient
    ? (surplus > 0 ? `高於本模型建議額 ${money(surplus)}` : '已達本模型估算的建議額')
    : '按輸入資料估算，尚未由現有保障覆蓋';
  const head = card.querySelector('.gap-head');
  if (head) head.lastChild.textContent = prefix === 'life' ? '人壽保障缺口' : '危疾保障缺口';
}

function renderProtection(p) {
  byId('life-target').textContent = money(p.lifeTarget);
  byId('ci-target').textContent = money(p.ciTarget);
  setGapCard('life-gap-card', p.lifeGap, p.lifeSurplus, 'life');
  setGapCard('ci-gap-card', p.ciGap, p.ciSurplus, 'ci');
  renderProtectionChart(p);
}

function renderRetirement(r) {
  byId('years-to-retire').textContent = String(r.years);
  byId('retire-age-caption').textContent = r.years > 0
    ? `預計於 ${r.retireAge} 歲退休，按 ${r.age} 歲現況推算`
    : `目標退休年齡 ${r.retireAge} 歲已達或低於現時 ${r.age} 歲`;
  byId('projected-assets').textContent = money(r.projectedAssets);
  byId('assets-breakdown').textContent = `現有儲備增值 ${money(r.projectedCurrentSavings)} ＋ 未來供款累積 ${money(r.totalProjectedContributions)}`;
  byId('retirement-target').textContent = money(r.retirementTarget);
  byId('target-breakdown').textContent = `退休首月生活費估算 ${money(r.firstRetirementMonthlyExpense)}（當時幣值）・預計 ${r.retirementYears} 年`;
  const gapCard = byId('retirement-gap-card');
  gapCard.classList.toggle('is-sufficient', r.gap <= 0);
  byId('retirement-gap').textContent = r.gap <= 0 ? '目標已達' : money(r.gap);
  byId('retirement-gap-caption').textContent = r.gap <= 0
    ? (r.surplus > 0 ? `較模型目標多 ${money(r.surplus)}` : '已達本模型估算的退休目標')
    : '退休目標減去預計退休資產的差額';
  if (r.gap <= 0) {
    byId('extra-saving').innerHTML = `${money(0)}<small>/月</small>`;
    byId('extra-saving-caption').textContent = '按此組假設，毋須額外月儲蓄以填補模型缺口';
  } else if (r.months <= 0) {
    byId('extra-saving').textContent = '—';
    byId('extra-saving-caption').textContent = '退休目標年齡已達或低於現時年齡；無法按退休前供款年期推算月額';
  } else {
    byId('extra-saving').innerHTML = `${money(r.additionalMonthly)}<small>/月</small>`;
    byId('extra-saving-caption').textContent = `由現在起每月月底額外儲蓄 ${r.years} 年的估算，按年回報 ${(r.annualReturn * 100).toFixed(1)}%`;
  }
  renderGrowthChart(r);
  renderSourceChart(r);
}

function renderDiagnosis(p, r) {
  const ratios = [
    p.lifeTarget > 0 ? p.lifeGap / p.lifeTarget : 0,
    p.ciTarget > 0 ? p.ciGap / p.ciTarget : 0,
    r.retirementTarget > 0 ? r.gap / r.retirementTarget : 0
  ];
  const maxGapRatio = Math.max(...ratios);
  const anyGap = p.lifeGap > 0 || p.ciGap > 0 || r.gap > 0;
  let grade;
  let gradeClass;
  if (!anyGap) {
    grade = '準備充足';
    gradeClass = 'grade-excellent';
  } else if (maxGapRatio >= .5) {
    grade = '急需補強';
    gradeClass = 'grade-urgent';
  } else {
    grade = '尚算穩健';
    gradeClass = 'grade-watch';
  }
  const badge = byId('health-badge');
  badge.className = `health-badge ${gradeClass}`;
  byId('health-grade').textContent = grade;
  const summary = !anyGap
    ? `按目前輸入及模型假設，你的家庭保障與退休儲備均已達到本工具估算目標。這不代表實際風險已完全覆蓋，建議定期檢視。`
    : grade === '急需補強'
      ? `按目前資料，至少一項保障或退休目標有較大差距。家庭責任保障缺口 ${money(p.lifeGap)}、危疾保障缺口 ${money(p.ciGap)}；退休儲備${r.gap > 0 ? `缺口 ${money(r.gap)}` : '按模型已達目標'}。可優先核對保障內容與供款假設。`
      : `按目前資料，整體已有一定準備，但仍有部分估算差距：家庭責任保障缺口 ${money(p.lifeGap)}、危疾保障缺口 ${money(p.ciGap)}；退休儲備${r.gap > 0 ? `缺口 ${money(r.gap)}` : '按模型已達目標'}。可逐步檢視以下方向。`;
  byId('health-summary').textContent = summary;

  const protectionTip = p.lifeGap > 0 || p.ciGap > 0
    ? `核對現有保單的受保額、受保人、保單持有人、等候期及除外責任；本工具只按總保額粗略比較，應按家庭責任及醫療自付費結構再作檢視。`
    : '定期核對受保額、保單持有人、受保人及保障條款，並按家庭責任與醫療自付費結構更新安排。';
  const mpfTip = r.gap > 0
    ? `檢視 MPF 帳戶分散情況、基金配置、管理費及投資期限；可比較整合帳戶的利弊，並留意投資風險與個人風險承受能力。`
    : '定期檢視 MPF 基金配置與管理費，評估退休年期及風險承受能力是否與投資安排一致。';
  const savingTip = r.gap > 0
    ? `模型估算需額外儲蓄約 ${money(r.additionalMonthly)}／月${r.months <= 0 ? '（退休年齡已達或低於目前年齡，請重新設定退休時間或尋求個別分析）' : ''}；可了解自願性供款及可扣稅自願性供款（TVC）的資格、限額、鎖定安排及稅務條件。`
    : '可了解可扣稅自願性供款（TVC）及其他儲蓄安排的資格、扣稅上限、鎖定條款與投資風險，按個人需要評估。';
  const tips = [protectionTip, mpfTip, savingTip];
  byId('recommendations').innerHTML = tips.map((tip, index) => `<div class="recommendation"><span class="recommendation-num">${index + 1}</span><span>${tip}</span></div>`).join('');
}

function renderAll() {
  const p = calcProtection();
  const r = calcRetirement();
  renderProtection(p);
  renderRetirement(r);
  renderDiagnosis(p, r);
}

function setupTabs() {
  document.querySelectorAll('.module-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      document.querySelectorAll('.module-tab').forEach((other) => {
        const active = other === tab;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', String(active));
        other.tabIndex = active ? 0 : -1;
      });
      document.querySelectorAll('.module-section').forEach((section) => {
        const active = section.id === targetId;
        section.hidden = !active;
        section.classList.toggle('is-active', active);
      });
      requestAnimationFrame(() => {
        [protectionChart, growthChart, sourceChart].forEach((chart) => chart && chart.resize());
      });
    });
    tab.tabIndex = tab.classList.contains('is-active') ? 0 : -1;
  });
  document.querySelectorAll('.module-tab').forEach((tab) => tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...document.querySelectorAll('.module-tab')];
    const index = tabs.indexOf(tab);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[next].focus();
    tabs[next].click();
  }));
}

function reportText() {
  const p = calcProtection();
  const r = calcRetirement();
  const pStatus = (gap, surplus) => gap > 0 ? `缺口 ${money(gap)}` : `保障充足${surplus > 0 ? `（高於估算額 ${money(surplus)}）` : ''}`;
  const rStatus = r.gap > 0 ? `缺口 ${money(r.gap)}` : `已達目標${r.surplus > 0 ? `（高於估算額 ${money(r.surplus)}）` : ''}`;
  const extra = r.gap <= 0 ? `${money(0)}/月` : r.months > 0 ? `${money(r.additionalMonthly)}/月` : '現時年齡已達／高於目標退休年齡，無法按退休前供款推算';
  return [
    '香港家庭保障及 MPF 退休缺口測算摘要',
    `家庭責任建議保障額：${money(p.lifeTarget)}；現有人壽保障：${money(p.lifeCover)}；${pStatus(p.lifeGap, p.lifeSurplus)}`,
    `建議危疾儲備額（36個月）：${money(p.ciTarget)}；現有危疾保障：${money(p.ciCover)}；${pStatus(p.ciGap, p.ciSurplus)}`,
    `退休假設：現時 ${r.age} 歲，目標 ${r.retireAge} 歲，退休 ${r.retirementYears} 年；年回報 ${(r.annualReturn * 100).toFixed(1)}%，通脹 ${(r.annualInflation * 100).toFixed(1)}%`,
    `預計退休儲備：${money(r.projectedAssets)}；退休目標：${money(r.retirementTarget)}；${rStatus}；填補缺口額外月儲蓄：${extra}`,
    '',
    '本摘要為一般參考及教育用途估算，不構成任何受規管投資建議、保險建議、推介或要約。結果根據輸入與簡化假設，並非保證。',
    BRAND_NAME
  ].join('\n');
}

async function copyReport() {
  const text = reportText();
  const status = byId('copy-status');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.append(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('clipboard unavailable');
    }
    status.textContent = '已複製測算摘要，可貼上並自行分享。';
  } catch (error) {
    status.textContent = '瀏覽器未允許複製，請重試或手動選取頁面數字。';
  }
}

function setupBooking() {
  const button = byId('consult-button');
  const feedback = byId('consult-feedback');
  button.addEventListener('click', () => {
    const phone = String(WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
    if (phone) {
      const message = encodeURIComponent('你好 Stanley，我想預約免費 1 對 1 家庭保障及 MPF 退休規劃檢視。以下是我的測算摘要：\n\n' + reportText());
      window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer');
      feedback.textContent = '已開啟 WhatsApp 預約訊息。請自行檢視內容後傳送。';
      return;
    }
    feedback.textContent = '';
    let dialog = byId('booking-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'booking-dialog';
      dialog.className = 'booking-dialog';
      dialog.setAttribute('aria-labelledby', 'booking-title');
      dialog.innerHTML = `<div class="booking-dialog-inner"><button class="dialog-close" type="button" aria-label="關閉">×</button><p class="section-kicker">FREE 1-TO-1 REVIEW</p><h2 id="booking-title">預約免費 1 對 1 檢視</h2><p>聯絡方式尚未設定。網站管理者可在 <code>assets/js/app.js</code> 填入 <code>WHATSAPP_NUMBER</code>（國際區號及電話號碼，只用數字）以啟用 WhatsApp 預約跳轉。</p><p class="dialog-advisor">方先生 Stanley<br>AMG Wealth Management Limited 區域副總監助理<br>持牌保險經紀及註冊強積金中介人</p><button class="button button-gold dialog-ok" type="button">知道了</button></div>`;
      document.body.append(dialog);
      dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
      dialog.querySelector('.dialog-ok').addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    }
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else feedback.textContent = 'WhatsApp 聯絡電話尚未設定。請於 app.js 設定 WHATSAPP_NUMBER。';
  });
}

byId('copy-report').addEventListener('click', copyReport);
bindInputs();
setupTabs();
setupBooking();
renderAll();
