(function () {
  'use strict';
  var KEY = 'kakutei_shinkoku_need_checker_v1';
  var C = window.KakuteiCalc, D = C.DEFAULTS;
  var NUM = ['mainSalary','subSalary','sideIncome','withheld','socialIns','otherDed','medical','furusatoAmount','furusatoCount','resRatePct'];
  var CHK = ['yearEndDone','onestop','nonWithheldSalary','specialObligation'];
  var $ = function (id) { return document.getElementById(id); };
  var yen = function (n) { return (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('ja-JP') + '円'; };
  var signed = function (n) { return (n > 0 ? '+' : '') + yen(n); };

  function read() {
    var o = {};
    NUM.forEach(function (k) { var v = $(k).value; o[k] = v === '' ? 0 : Number(v); });
    CHK.forEach(function (k) { o[k] = $(k).checked; });
    return o;
  }
  function write(o) {
    NUM.forEach(function (k) { $(k).value = o[k] !== undefined ? o[k] : D[k]; });
    CHK.forEach(function (k) { $(k).checked = o[k] !== undefined ? !!o[k] : !!D[k]; });
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function load() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  function rows(r, inp) {
    var a = [];
    a.push(['所得税の確定申告', r.incomeTaxMandatory ? '必要（法定義務）' : (r.refundNeed ? '義務なし（還付・控除目的なら申告可）' : '不要')]);
    a.push(['住民税の申告', r.residentTaxRequired ? '必要（20万円特例なし）' : (r.incomeTaxMandatory ? '確定申告に含めて対応' : '追加の申告は不要')]);
    a.push(['2か所給与の150万円例外', r.exempt150 ? '該当' : '非該当']);
    a.push(['副業等による住民税の増加', yen(r.residentTaxIncrease)]);
    a.push(['医療費控除額', yen(r.medicalDeduction)]);
    a.push(['寄附金控除額（所得税側）', yen(r.furusatoDeduction)]);
    a.push(['申告した場合の所得税（復興税込）', yen(r.taxFiling)]);
    a.push(['申告による所得税の増減', signed(r.incomeTaxDiff)]);
    a.push(['申告による住民税の増減', signed(r.resDiff)]);
    a.push(['申告した場合の純損益', signed(r.netBenefitOfFiling)]);
    if (r.refund !== null) a.push(['年末調整未済の還付見込み', yen(r.refund)]);
    return a;
  }
  function alerts(r) {
    var a = [];
    if (r.incomeTaxMandatory) a.push(['warn', '所得税の確定申告が必要です（期限：翌年3月15日）。']);
    if (r.residentTaxRequired) a.push(['info', '所得税は申告不要でも、住民税は翌年3月15日までに市区町村へ申告が必要です。']);
    if (r.forcedMerge) a.push(['warn', '還付・控除のために申告すると、20万円以下の副業所得もすべて合算して申告する必要があります。']);
    if (r.onestopVoid) a.push(['warn', '確定申告をするとワンストップ特例の申請はすべて無効になります。寄附金控除を申告書に全額記載してください。']);
    if (r.reversal) a.push(['warn', '逆転トラップ：申告すると全体の負担が増える見込みです（純損益が赤字）。']);
    if (r.refund !== null && r.refund > 0) a.push(['ok', '年末調整未済のため、還付申告で源泉徴収税額の一部が戻る見込みです。']);
    if (!a.length) a.push(['ok', '入力内容では、追加の申告義務は見当たりません。']);
    return a;
  }
  function chart(r) {
    var vals = [r.costNoFiling, r.costFiling], max = Math.max(1, Math.abs(vals[0]), Math.abs(vals[1]));
    var labels = ['申告しない', '申告する'], col = ['#1c5fd6', '#b42318'];
    var s = '<line x1="10" y1="75" x2="310" y2="75" stroke="#9aa5b5"/>';
    vals.forEach(function (v, i) {
      var h = Math.round(Math.abs(v) / max * 55), x = 50 + i * 130, y = v >= 0 ? 75 - h : 75;
      s += '<rect x="' + x + '" y="' + y + '" width="80" height="' + h + '" fill="' + col[i] + '" rx="3"/>';
      s += '<text x="' + (x + 40) + '" y="' + (v >= 0 ? y - 4 : y + h + 12) + '" text-anchor="middle" font-size="11" fill="#17202e">' + yen(v) + '</text>';
      s += '<text x="' + (x + 40) + '" y="143" text-anchor="middle" font-size="11" fill="#5b6678">' + labels[i] + '</text>';
    });
    $('chart').innerHTML = s;
  }
  function render() {
    var inp = read(), r = C.calc(inp);
    $('alerts').innerHTML = alerts(r).map(function (x) { return '<div class="alert ' + x[0] + '">' + x[1] + '</div>'; }).join('');
    $('res').innerHTML = rows(r, inp).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('');
    chart(r);
    save(inp);
    return r;
  }
  function summary() {
    var inp = read(), r = C.calc(inp);
    var t = ['【確定申告要否チェッカー 結果】参考目安（2026年12月時点）'];
    rows(r, inp).forEach(function (x) { t.push(x[0] + '：' + x[1]); });
    alerts(r).forEach(function (x) { t.push('※' + x[1]); });
    return t.join('\n');
  }
  function copy() {
    var t = summary(), done = function () { $('copied').textContent = 'コピーしました'; setTimeout(function () { $('copied').textContent = ''; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(ta);
    }
  }
  write(load() || D);
  NUM.concat(CHK).forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
  $('reset').addEventListener('click', function () { write(D); render(); });
  $('copy').addEventListener('click', copy);
  render();
})();
