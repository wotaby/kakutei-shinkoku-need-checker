import json, itertools, random, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ref_calc import calc
random.seed(105)
cases = []
def add(**k): cases.append({"input": k})
mains = [0, 740999, 741000, 1000000, 1200000, 2190999, 2191000, 2192999, 2193000, 2195999, 2196000, 2199999, 2200000, 3000000, 3600000, 3600001, 4500000, 5000000, 6600000, 6600001, 8500000, 8500001, 12000000, 20000000, 20000001]
sides = [0, 1, 150000, 199999, 200000, 200001, 500000]
for m, s in itertools.product(mains, sides):
    add(mainSalary=m, sideIncome=s, socialIns=int(m*0.144))
for m in (1200000, 1000000, 1300000, 1500000):
    for sub in (50000, 180000, 300000, 600000):
        for s in (0, 100000, 200001):
            add(mainSalary=m, subSalary=sub, sideIncome=s, socialIns=0)
for _ in range(120):
    m = random.randrange(0, 15000000, 1000) + random.choice([0, 1, 7])
    add(mainSalary=m, yearEndDone=random.random() < 0.6, subSalary=random.choice([0, 0, random.randrange(0, 800000, 1000)]),
        sideIncome=random.randrange(0, 600000, 100), withheld=random.choice([0, random.randrange(0, 200000, 100)]),
        socialIns=int(m*random.uniform(0, 0.16)), otherDed=random.choice([0, random.randrange(0, 500000, 1000)]),
        medical=random.choice([0, random.randrange(0, 1500000, 100)]),
        furusatoAmount=random.choice([0, random.randrange(0, 400000, 1000)]), furusatoCount=random.randrange(0, 9),
        onestop=random.random() < 0.5, nonWithheldSalary=random.random() < 0.1,
        specialObligation=random.random() < 0.05, resRatePct=random.choice([10, 10, 10, 6, 8.5]))
for c in cases:
    c["expected"] = calc(c["input"])
json.dump(cases, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cases.json"), "w"), ensure_ascii=False)
print(len(cases), "cases")
