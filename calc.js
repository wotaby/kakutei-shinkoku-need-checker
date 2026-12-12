/* kakutei-shinkoku-need-checker calc.js (令和8年分・参考目安 2026年12月時点) */
(function (root) {
  'use strict';
  var F = Math.floor;
  function int(v) { v = Number(v); return isFinite(v) ? Math.max(0, F(v)) : 0; }

  function salaryIncome(s) {
    if (s < 741000) return 0;
    if (s < 2191000) return s - 740000;
    if (s < 2193000) return 1451000;
    if (s < 2196000) return 1453000;
    if (s < 2200000) return 1456000;
    if (s <= 3600000) return Math.max(0, s - (F(s * 0.30) + 80000));
    if (s <= 6600000) return Math.max(0, s - (F(s * 0.20) + 440000));
    if (s <= 8500000) return Math.max(0, s - (F(s * 0.10) + 1100000));
    return Math.max(0, s - 1950000);
  }
  function basicDeduction(ti) {
    if (ti <= 4890000) return 1040000;
    if (ti <= 6550000) return 670000;
    if (ti <= 23500000) return 620000;
    if (ti <= 24000000) return 480000;
    if (ti <= 24500000) return 320000;
    if (ti <= 25000000) return 160000;
    return 0;
  }
  // [上限, 税率(%), 控除額] 整数演算で浮動小数点誤差を回避
  var BR = [[1950000, 5, 0], [3300000, 10, 97500], [6950000, 20, 427500],
    [9000000, 23, 636000], [18000000, 33, 1536000], [40000000, 40, 2796000],
    [Infinity, 45, 4796000]];
  function incomeTax(taxableIncome) {
    var t = F(Math.max(0, taxableIncome) / 1000) * 1000, i = 0;
    while (t > BR[i][0]) i++;
    var base = Math.max(0, F((t * BR[i][1] + 50) / 100) - BR[i][2]);
    return F((base * 1021 + 500) / 1000);
  }
  function medicalDeduction(exp, ti) {
    return exp > 0 ? Math.min(2000000, Math.max(0, exp - Math.min(100000, F(ti * 0.05)))) : 0;
  }
  function furusatoDeduction(amt, ti) {
    return amt > 2000 ? Math.min(F(ti * 0.40), amt - 2000) : 0;
  }

  var DEFAULTS = {
    mainSalary: 4500000, yearEndDone: true, subSalary: 0, sideIncome: 150000,
    withheld: 0, socialIns: 648000, otherDed: 0, medical: 0,
    furusatoAmount: 0, furusatoCount: 0, onestop: false,
    nonWithheldSalary: false, specialObligation: false, resRatePct: 10
  };

  function calc(inp) {
    var d = {}, k;
    for (k in DEFAULTS) d[k] = (inp && inp[k] !== undefined) ? inp[k] : DEFAULTS[k];
    var main = int(d.mainSalary), sub = int(d.subSalary), side = int(d.sideIncome);
    var withheld = int(d.withheld), ins = int(d.socialIns), oth = int(d.otherDed);
    var med = int(d.medical), fAmt = int(d.furusatoAmount), fCnt = int(d.furusatoCount);
    var rate = Math.max(0, Number(d.resRatePct) || 0) / 100;
    var yearEndDone = !!d.yearEndDone, onestop = !!d.onestop;
    var totalSalary = main + sub;

    // 1) 所得税の申告要否
    var twentyManTarget = sub > 0 ? (sub + side) : side;
    var exempt150 = sub > 0 && (main + sub - (ins + oth)) <= 1500000 && side <= 200000;
    var incomeTaxMandatory = totalSalary > 20000000 || !!d.nonWithheldSalary ||
      !!d.specialObligation || (twentyManTarget > 200000 && !exempt150);

    // 2) 還付・控除目的の申告
    var salInc = salaryIncome(totalSalary);
    var tiFiling = salInc + side;
    var medDed = medicalDeduction(med, tiFiling);
    var furuNeedsFiling = fAmt > 0 && (fCnt > 5 || !onestop);
    var refundNeed = medDed > 0 || !yearEndDone || furuNeedsFiling;

    // 3) 住民税申告
    var residentTaxRequired = !incomeTaxMandatory && twentyManTarget > 0;
    var residentTaxIncrease = F(twentyManTarget * rate);

    // 4) 申告する場合 / しない場合
    var furuDed = furusatoDeduction(fAmt, tiFiling);
    var filingTaxable = tiFiling - ins - oth - basicDeduction(tiFiling) - medDed - furuDed;
    var taxFiling = incomeTax(filingTaxable);
    var baseTi = salInc;
    var baseTaxable = baseTi - ins - oth - basicDeduction(baseTi);
    var taxBase = yearEndDone ? incomeTax(baseTaxable) : 0;
    var incomeTaxDiff = taxFiling - taxBase - withheld;
    var resDiff = -F(medDed * rate);
    var costNoFiling = residentTaxIncrease;
    var costFiling = incomeTaxDiff + residentTaxIncrease + resDiff;
    var netBenefitOfFiling = -(incomeTaxDiff + resDiff);

    var forcedMerge = side > 0 && side <= 200000 && refundNeed;
    var onestopVoid = fAmt > 0 && onestop && (refundNeed || incomeTaxMandatory);
    var filingChosen = incomeTaxMandatory || refundNeed;
    var reversal = !incomeTaxMandatory && refundNeed && netBenefitOfFiling < 0;
    var refund = (!yearEndDone && !incomeTaxMandatory) ? (withheld - taxFiling) : null;

    return {
      incomeTaxMandatory: incomeTaxMandatory, exempt150: exempt150,
      residentTaxRequired: residentTaxRequired, residentTaxIncrease: residentTaxIncrease,
      twentyManTarget: twentyManTarget, refundNeed: refundNeed, filingChosen: filingChosen,
      forcedMerge: forcedMerge, onestopVoid: onestopVoid, reversal: reversal,
      medicalDeduction: medDed, furusatoDeduction: furuDed,
      taxFiling: taxFiling, taxBase: taxBase, incomeTaxDiff: incomeTaxDiff, resDiff: resDiff,
      costNoFiling: costNoFiling, costFiling: costFiling,
      netBenefitOfFiling: netBenefitOfFiling, refund: refund
    };
  }

  var api = { calc: calc, DEFAULTS: DEFAULTS, salaryIncome: salaryIncome, incomeTax: incomeTax, basicDeduction: basicDeduction };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KakuteiCalc = api;
})(typeof window !== 'undefined' ? window : this);
