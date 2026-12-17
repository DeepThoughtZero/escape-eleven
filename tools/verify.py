"""Cross-check campaign candidates with two independent solution counters."""
import json
from pathlib import Path
from hashi_solver import PLAENE, count_solutions, rate
from hashi_brute import alle_loesungen


def verify(name, rows, expected):
    assert all(len(row) == len(rows) and set(row) <= set('·12345678') for row in rows)
    result = rate(rows)
    count, solutions, _ = count_solutions(rows)
    assert count == 1 and solutions == [result['loesung']], name
    edges = solutions[0]
    totals = (sum(edges), edges.count(2))
    assert alle_loesungen(rows) == [totals], name
    assert (result['punkte'], *totals) == expected, name
    print(name, len(result['P'].nodes), 'Knoten', result['punkte'], 'Punkte',
          result['stufen'][4], 'Widerspruchsschritte', totals, 'eindeutig')
    return result


if __name__ == '__main__':
    for team, expected in zip(('CODE RED', 'SUBZERO', 'MATRIX RUNNERS'),
                              [(24, 14, 1), (20, 15, 1), (20, 17, 3)]):
        verify(team, PLAENE[team], expected)
    master = json.loads((Path(__file__).resolve().parents[1] / 'site/content/master.json').read_text())
    result = verify(master['id'], master['rows'], (60, 31, 2))
    assert result['stufen'][4] >= 2
    assert len(master['rows']) == 7
    # Same screw layout with a separator cell between screws.
    expanded = list(('\n' + '·' * 13 + '\n').join('·'.join(row) for row in master['rows']).splitlines())
    assert alle_loesungen(expanded) == [(31, 2)]
    assert count_solutions(expanded)[0] == 1
