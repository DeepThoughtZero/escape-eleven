"""Build the portable board catalogue from independently verified puzzle data."""
import json
from pathlib import Path
from hashi_solver import PLAENE, rate, count_solutions
from hashi_brute import alle_loesungen


def board(key, level, rows):
    r = rate(rows)
    solution = r['loesung']
    assert count_solutions(rows)[:2] == (1, [solution])
    assert alle_loesungen(rows) == [(sum(solution),solution.count(2))]
    return dict(id=key,level=level,rows=rows,points=r['punkte'],solution=solution)


def write(plans):
    path = Path(__file__).resolve().parents[1] / 'site/content/plans.js'
    data = ',\n'.join('  '+json.dumps(p,ensure_ascii=False) for p in plans)
    path.write_text('export const plans = [\n'+data+'\n];\n')


if __name__ == '__main__':
    write([board('net-4-0',4,[row[::2] for row in PLAENE['CODE RED'][::2]])])
