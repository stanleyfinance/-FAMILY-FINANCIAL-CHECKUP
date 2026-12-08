const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../assets/js/app.js'), 'utf8');
const pureSource = source.split('let protectionChart;')[0];
const values = {
  'p-monthly-number': 25000, 'p-years-number': 15, 'p-loans-number': 3000000,
  'p-life-number': 500000, 'p-ci-number': 300000,
  'r-age-number': 35, 'r-retire-number': 65, 'r-expense-number': 20000,
  'r-years-number': 20, 'r-balance-number': 300000, 'r-contribution-number': 3000,
  'r-return-number': 4.5, 'r-inflation-number': 2.5
};
const context = {
  Intl, Math, Number,
  values,
  document: { getElementById: (id) => ({ value: String(values[id]) }) },
  assert
};
const checks = `
const p = calcProtection();
assert.equal(p.lifeTarget, 7500000, 'family responsibility target');
assert.equal(p.lifeGap, 7000000, 'life cover shortfall');
assert.equal(p.ciTarget, 900000, '36-month critical illness reserve');
assert.equal(p.ciGap, 600000, 'critical illness shortfall');
values['p-life-number'] = 8000000;
assert.equal(calcProtection().lifeGap, 0, 'surplus cover never reports a negative gap');
const r = calcRetirement();
assert.equal(r.years, 30, 'years to retirement');
assert.ok(r.firstRetirementMonthlyExpense > 20000, 'future monthly spending reflects inflation');
assert.ok(r.projectedAssets > r.balance + r.monthlyContribution * 360, 'growth includes compounding');
assert.ok(r.retirementTarget > 0 && Number.isFinite(r.retirementTarget), 'retirement target is finite');
assert.ok(r.gap > 0 && Number.isFinite(r.additionalMonthly), 'positive deficit has a finite extra monthly saving');
assert.equal(futureValueContributions(100, 0, 12), 1200, 'zero-rate contribution FV limit');
assert.equal(annuityPresentValue(500, 0, 12), 6000, 'zero-real-rate annuity PV limit');
assert.equal(annuityPresentValue(500, 0.02, 0), 0, 'zero retirement months');
values['r-age-number'] = 65;
values['r-retire-number'] = 60;
assert.equal(calcRetirement().years, 0, 'retirement age at or below current age uses zero accumulation horizon');
console.log('Calculation tests passed (protection targets, gaps, inflation, compounding, and edge cases).');
`;
vm.runInNewContext(`${pureSource}\n${checks}`, context, { filename: 'calculator-pure-logic.js' });
