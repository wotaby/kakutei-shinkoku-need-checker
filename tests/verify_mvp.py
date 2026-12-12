"""python -I tests/verify_mvp.py : Python reference vs JS calc.js (1円単位一致) + 設計書 T01-T06"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ref_calc import calc as pycalc

T = {
 "T01": ({}, dict(incomeTaxMandatory=False, residentTaxRequired=True, residentTaxIncrease=15000)),
 "T02": (dict(medical=120000, furusatoAmount=50000, furusatoCount=4, onestop=True),
         dict(forcedMerge=True, onestopVoid=True, medicalDeduction=20000, netBenefitOfFiling=-2186, reversal=True)),
 "T03": (dict(mainSalary=5000000, sideIncome=200001, socialIns=720000),
         dict(incomeTaxMandatory=True, incomeTaxDiff=12763, residentTaxIncrease=20000)),
 "T04": (dict(mainSalary=1200000, subSalary=180000, sideIncome=0, socialIns=0),
         dict(exempt150=True, incomeTaxMandatory=False, residentTaxRequired=True, residentTaxIncrease=18000)),
 "T05": (dict(mainSalary=3000000, yearEndDone=False, withheld=50000, socialIns=432000, sideIncome=0),
         dict(refund=22025, netBenefitOfFiling=22025, incomeTaxMandatory=False)),
 "T06": (dict(mainSalary=1000000, socialIns=0, sideIncome=0),
         dict(incomeTaxMandatory=False, residentTaxRequired=False, incomeTaxDiff=0, netBenefitOfFiling=0, residentTaxIncrease=0)),
}
fail = 0; ok = 0
def js_all(path):
    r = subprocess.run(["node", os.path.join(HERE, "run_cases.js"), path], capture_output=True, text=True, cwd=HERE)
    if r.returncode: print(r.stderr); sys.exit(2)
    return json.loads(r.stdout)

# T01-T06 (both Python and JS)
tpath = os.path.join(HERE, "_t06.json")
json.dump([{"input": x[0]} for x in T.values()], open(tpath, "w"))
js_t = js_all(tpath)
os.remove(tpath)
for (name, (inp, exp)), j in zip(T.items(), js_t):
    p = pycalc(inp)
    for k, v in exp.items():
        for src, res in (("py", p), ("js", j)):
            if res[k] == v: ok += 1
            else: fail += 1; print("FAIL", name, src, k, res[k], "!=", v)

# grid/random cases: JS vs Python
cases = json.load(open(os.path.join(HERE, "cases.json")))
js = js_all(os.path.join(HERE, "cases.json"))
mism = 0
for i, (c, j) in enumerate(zip(cases, js)):
    p = pycalc(c["input"])
    if p == j and p == c["expected"]: ok += 1
    else:
        mism += 1; fail += 1
        diffs = {k: (p[k], j[k]) for k in p if p[k] != j.get(k)}
        print("MISMATCH", i, c["input"], diffs)
print(f"cases={len(cases)} mismatches={mism} PASS={ok} FAIL={fail}")
sys.exit(1 if fail else 0)
