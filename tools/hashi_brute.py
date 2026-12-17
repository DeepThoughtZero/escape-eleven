#!/usr/bin/env python3
"""Unabhängige Gegenprobe zu hashi_solver.py: zählt ALLE Lösungen eines Brückenrätsels durch stumpfes Durchprobieren.

Teilt keinen Code mit hashi_solver.py (eigene Nachbarsuche, eigene Kreuzungsprüfung, keine Schlussregeln).
Aufruf: python3 shared/tools/hashi_brute.py '·2····2' '···2·2·' ...   (7 Zeilen)
"""
import sys


def alle_loesungen(rows):
    n = len(rows)
    insel = {(r, c): int(ch) for r, line in enumerate(rows) for c, ch in enumerate(line) if ch.isdigit()}
    punkte = sorted(insel)
    # mögliche Verbindungen: nächster Kreis nach rechts und nach unten
    kanten = []
    for (r, c) in punkte:
        for dr, dc in ((0, 1), (1, 0)):
            rr, cc = r + dr, c + dc
            zellen = []
            while 0 <= rr < n and 0 <= cc < n and (rr, cc) not in insel:
                zellen.append((rr, cc)); rr += dr; cc += dc
            if (rr, cc) in insel:
                kanten.append(((r, c), (rr, cc), frozenset(zellen)))
    # zwei Verbindungen kreuzen sich, wenn sie ein Zwischenfeld teilen
    kreuzt = [[bool(a[2] & b[2]) for b in kanten] for a in kanten]
    letzte = {}  # nach welcher Kante ist ein Kreis vollständig entschieden
    for i, (a, b, _) in enumerate(kanten):
        letzte[a] = i; letzte[b] = i
    if any(p not in letzte for p in punkte):
        return []  # Kreis ohne jeden Nachbarn
    grad = {p: 0 for p in punkte}
    w = [0] * len(kanten)
    loesungen = []

    def zusammenhaengend():
        nach = {p: [] for p in punkte}
        for i, (a, b, _) in enumerate(kanten):
            if w[i]:
                nach[a].append(b); nach[b].append(a)
        gesehen = {punkte[0]}; stapel = [punkte[0]]
        while stapel:
            for q in nach[stapel.pop()]:
                if q not in gesehen:
                    gesehen.add(q); stapel.append(q)
        return len(gesehen) == len(punkte)

    def rek(i):
        if i == len(kanten):
            if all(grad[p] == insel[p] for p in punkte) and zusammenhaengend():
                loesungen.append(w[:])
            return
        a, b, _ = kanten[i]
        for k in (0, 1, 2):
            if k and any(w[j] and kreuzt[i][j] for j in range(i)):
                break
            if grad[a] + k > insel[a] or grad[b] + k > insel[b]:
                break
            w[i] = k; grad[a] += k; grad[b] += k
            ok = all(grad[p] == insel[p] for p in (a, b) if letzte[p] == i)
            if ok:
                rek(i + 1)
            w[i] = 0; grad[a] -= k; grad[b] -= k

    rek(0)
    return [(sum(s), sum(1 for k in s if k == 2)) for s in loesungen]


if __name__ == '__main__':
    res = alle_loesungen(sys.argv[1:])
    print(f'{len(res)} Lösung(en)', ' '.join(f'[{t} Leitungen, {d} doppelt]' for t, d in res[:5]))
