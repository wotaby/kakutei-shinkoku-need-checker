"""Independent Python reference (Decimal, ROUND_HALF_UP / floor). Mirrors design doc section 6."""
from decimal import Decimal as D, ROUND_HALF_UP, ROUND_FLOOR

def fl(x): return int(D(x).to_integral_value(ROUND_FLOOR))
def rnd(x): return int(D(x).to_integral_value(ROUND_HALF_UP))
def iv(x):
    try: return max(0, fl(D(str(x))))
    except Exception: return 0

DEFAULTS = dict(mainSalary=4500000, yearEndDone=True, subSalary=0, sideIncome=150000, withheld=0,
    socialIns=648000, otherDed=0, medical=0, furusatoAmount=0, furusatoCount=0, onestop=False,
    nonWithheldSalary=False, specialObligation=False, resRatePct=10)

def salary_income(s):
    s = D(s)
    if s < 741000: return 0
    if s < 2191000: return int(s - 740000)
    if s < 2193000: return 1451000
    if s < 2196000: return 1453000
    if s < 2200000: return 1456000
    if s <= 3600000: return max(0, int(s - (fl(s * D('0.30')) + 80000)))
    if s <= 6600000: return max(0, int(s - (fl(s * D('0.20')) + 440000)))
    if s <= 8500000: return max(0, int(s - (fl(s * D('0.10')) + 1100000)))
    return max(0, int(s - 1950000))

def basic(ti):
    for lim, v in ((4890000,1040000),(6550000,670000),(23500000,620000),(24000000,480000),(24500000,320000),(25000000,160000)):
        if ti <= lim: return v
    return 0

TABLE = [(1950000,D('0.05'),0),(3300000,D('0.10'),97500),(6950000,D('0.20'),427500),(9000000,D('0.23'),636000),
         (18000000,D('0.33'),1536000),(40000000,D('0.40'),2796000),(10**12,D('0.45'),4796000)]
def income_tax(ti):
    t = fl(D(max(0, ti)) / 1000) * 1000
    for lim, r, ded in TABLE:
        if t <= lim:
            base = max(0, rnd(D(t) * r) - ded)
            return rnd(D(base) * D('1.021'))

def calc(inp):
    d = dict(DEFAULTS); d.update(inp)
    main, sub, side = iv(d['mainSalary']), iv(d['subSalary']), iv(d['sideIncome'])
    wh, ins, oth, med = iv(d['withheld']), iv(d['socialIns']), iv(d['otherDed']), iv(d['medical'])
    fa, fc = iv(d['furusatoAmount']), iv(d['furusatoCount'])
    rate = max(D(0), D(str(d['resRatePct']))) / 100
    ye, os_ = bool(d['yearEndDone']), bool(d['onestop'])
    tot = main + sub
    target = sub + side if sub > 0 else side
    ex150 = sub > 0 and (main + sub - (ins + oth)) <= 1500000 and side <= 200000
    mand = tot > 20000000 or bool(d['nonWithheldSalary']) or bool(d['specialObligation']) or (target > 200000 and not ex150)
    sal = salary_income(tot)
    ti = sal + side
    md = min(2000000, max(0, med - min(100000, fl(D(ti) * D('0.05'))))) if med > 0 else 0
    refund_need = md > 0 or (not ye) or (fa > 0 and (fc > 5 or not os_))
    fd = min(fl(D(ti) * D('0.40')), fa - 2000) if fa > 2000 else 0
    tax_f = income_tax(ti - ins - oth - basic(ti) - md - fd)
    tax_b = income_tax(sal - ins - oth - basic(sal)) if ye else 0
    diff = tax_f - tax_b - wh
    res_inc = fl(D(target) * rate)
    res_diff = -fl(D(md) * rate)
    net = -(diff + res_diff)
    return dict(incomeTaxMandatory=mand, exempt150=ex150,
        residentTaxRequired=(not mand) and target > 0, residentTaxIncrease=res_inc,
        twentyManTarget=target, refundNeed=refund_need, filingChosen=mand or refund_need,
        forcedMerge=0 < side <= 200000 and refund_need,
        onestopVoid=fa > 0 and os_ and (refund_need or mand),
        reversal=(not mand) and refund_need and net < 0,
        medicalDeduction=md, furusatoDeduction=fd, taxFiling=tax_f, taxBase=tax_b,
        incomeTaxDiff=diff, resDiff=res_diff, costNoFiling=res_inc,
        costFiling=diff + res_inc + res_diff, netBenefitOfFiling=net,
        refund=(wh - tax_f) if (not ye and not mand) else None)
