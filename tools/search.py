import random
from hashi_solver import raster_puzzle, rate, count_solutions

rng = random.Random(1211)
best = 0
for i in range(30000):
    rows = raster_puzzle(rng, rng.randint(23, 31), 7)
    if not rows or count_solutions(rows)[0] != 1:
        continue
    result = rate(rows)
    score = result['punkte'] or 0
    if score > best and result['stufen'][4] >= 2:
        print(i, rows, score, result['stufen'], flush=True)
        best = score
        if score >= 56:
            break
