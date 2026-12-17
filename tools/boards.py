"""Generate verified boards plus a replayable deduction trace for in-game hints."""
import json
from pathlib import Path
from catalogue import canonical, RANGES
from hashi_solver import PLAENE, rate, count_solutions, rule1, rule2, rule3, rule4
from hashi_brute import alle_loesungen


def board(key, level, rows):
    r = rate(rows)
    solution = r['loesung']
    totals = (sum(solution),solution.count(2))
    assert count_solutions(rows)[:2] == (1, [solution])
    assert alle_loesungen(rows) == [totals]
    p = r['P']
    lo, hi = p.initial()
    trace = []
    for step in r['folge']:
        before = list(zip(lo,hi))
        assert [rule1,rule2,rule3,rule4][int(step)-1](p,lo,hi)
        changes = [[k,a,b] for k,(a,b) in enumerate(zip(lo,hi)) if before[k]!=(a,b)]
        assert changes
        trace.append([int(step),changes])
    assert lo == hi == solution
    print(key, r['punkte'], 'Punkte', r['stufen'][4], 'Widersprüche', totals, 'eindeutig',flush=True)
    return dict(id=key,level=level,rows=rows,points=r['punkte'],solution=solution,trace=trace)


def generate():
    data=json.loads(Path(__file__).with_name('boards.json').read_text())
    assert len(set(map(canonical,data)))==len(data)==37
    assert data[9:12]==[[row[::2] for row in rows[::2]] for rows in PLAENE.values()]
    plans=[]
    for i,rows in enumerate(data):
        level=min(12,i//3+1)
        p=board(f'net-{level}-{i%3}' if i<36 else 'final',level,rows)
        if i<36:
            size,low,high=RANGES[level-1]
            assert len(rows)==size and low<=p['points']<=high
            if level>=9:
                assert sum(k==4 for k,_ in p['trace'])>=1+(level>=11)
        plans.append(p)
    return plans


if __name__ == '__main__':
    path = Path(__file__).resolve().parents[1] / 'site/content/plans.js'
    plans = generate()
    data = ',\n'.join('  '+json.dumps(p,ensure_ascii=False) for p in plans)
    path.write_text('export const plans = [\n'+data+'\n];\n')
    # Printable solution log, kept outside the static app.
    lines=['# Netzlösungen und Prüfprotokoll', '',
           'Jedes Brett hat genau eine Lösung nach beiden Prüfern. Waagerechte und senkrechte Doppelstriche stehen für je zwei Gummis. Die Stufenfolge der Herleitungen ist in `site/content/plans.js` unter `trace` enthalten. Ein Schritt enthält die Regel und die Änderungen als Kantenindex, Untergrenze und Obergrenze. Regeln 1 bis 4 stehen für Zahlenzwang, notwendige Kapazität, Zusammenhang und Widerspruch. Kanten werden zeilenweise sortiert, zuerst nach rechts und dann nach unten.', '']
    from hashi_solver import Puzzle, parse
    for entry in plans:
        rows=entry['rows']
        p=Puzzle(parse(rows))
        n=len(rows)*2-1
        g=[['·']*n for _ in range(n)]
        for (y,x),v in p.isl.items():
            g[2*y][2*x]=str(v)
        w=entry['solution']
        for (a,b),m in zip(p.edges,w):
            if not m:
                continue
            y,x=p.nodes[a]
            yy,xx=p.nodes[b]
            for i in range(y*2+1,yy*2):
                g[i][2*x]=' │║'[m]
            for i in range(x*2+1,xx*2):
                g[2*y][i]=' ─═'[m]
        label='Schlussnetz' if entry['id']=='final' else f"Level {entry['level']} · "+['Rot','Blau','Grün'][int(entry['id'][-1])]
        lines.extend(['## '+label,'',f"{sum(w)} Gummis · {w.count(2)} Doppelstrecken · {entry['points']} Punkte · {len(entry['trace'])} Schritte",'','```text',*map(''.join,g),'```',''])
    (path.parents[2]/'NETZE.md').write_text('\n'.join(lines))
