"""Generate reproducible puzzle candidates, rejecting symmetries and guesses."""
import json
import random
from pathlib import Path
from hashi_solver import PLAENE, raster_puzzle, rate, count_solutions

RANGES = [(3,0,4),(4,6,10),(4,12,18),(4,20,24),(5,24,28),(5,30,32),
          (5,34,36),(5,38,42),(6,44,48),(6,50,54),(7,56,60),(7,60,78)]


def canonical(rows):
    variants=[]
    for _ in range(4):
        variants.extend([tuple(rows),tuple(rows[::-1])])
        rows=[''.join(line) for line in zip(*rows[::-1])]
    return min(variants)


def generate():
    data=[]
    seen=set()
    for level,(size,low,high) in enumerate(RANGES,1):
        rng=random.Random(3100+level)
        originals=[[row[::2] for row in rows[::2]] for rows in PLAENE.values()]
        count=0
        for i in range(50000):
            lo,hi={3:(5,8),4:(9,15),5:(15,23),6:(19,26),7:(23,31)}[size]
            rows=originals[count] if level==4 else raster_puzzle(rng,rng.randint(lo,hi),size)
            if not rows or canonical(rows) in seen or count_solutions(rows)[0]!=1:
                continue
            r=rate(rows)
            if r['punkte'] is None or not low<=r['punkte']<=high:
                continue
            if (level<=4 and r['stufen'][4]) or (level>=9 and r['stufen'][4]<1+(level>=11)):
                continue
            data.append(rows)
            seen.add(canonical(rows))
            print(level,i,rows,r['punkte'],flush=True)
            count+=1
            if count==3:
                break
        assert count==3,level
    return data


if __name__=='__main__':
    data=generate()
    data.append(['2·2','···','2·2'])
    Path(__file__).with_name('boards.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
