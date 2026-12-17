#!/usr/bin/env python3
"""Brückenrätsel (Hashiwokakero) für Sektor D: Lösungen zählen, Schwierigkeit bewerten, Pläne erzeugen.

Lokale Arbeitskopie für variable Raster. Siehe verify.py und search.py.

Schwierigkeit: Der Bewerter löst wie ein Mensch und nimmt immer die leichteste Regel, die noch weiterhilft.
  Stufe 1 „voll“:        Eine Zahl braucht genau alles, was ihre Nachbarn noch zulassen, ist schon fertig,
                         oder hat nur noch eine offene Richtung (dann geht der Rest dorthin).
  Stufe 2 „mindestens“:  Die anderen Richtungen reichen nicht, also muss in diese Richtung mindestens eine/zwei.
  Stufe 3 „Zusammenhang“: Eine Leitung würde eine abgeschlossene Insel bilden (z. B. 1–1, 2=2),
                          oder eine Leitung ist die einzige Verbindung zwischen zwei Netzteilen.
  Stufe 4 „Probieren“:   Eine Annahme führt mit den Stufen 1–3 in einen Widerspruch.
  Bleibt er stecken, braucht der Plan Raten (für Kinder ungeeignet).
Wertung: Engstellen sind Abschnitte, in denen Stufe 1 nicht weiterhilft. Jede zählt nach ihrer schwersten Stufe:
  Stufe 2 = 2, Stufe 3 = 4, Stufe 4 = 8 Punkte. Lange Ketten aus Stufe 1 machen einen Plan nicht schwerer.
„Kette am Anfang“ = reine Stufe-1-Schritte vor der ersten Engstelle (lange Kette = Plan läuft sich wie eine Spirale ab).
„Einstiege“ = Zahl der Felder, an denen man ganz am Anfang mit Stufe 1 etwas sicher weiß (weniger = schwerer).
"""
PLAENE = {
    'CODE RED': "2·3·3·2 ······· 2·2·2·2 ······· 1·1·1·3 ······· 1·····3".split(),
    'SUBZERO': "··2·3·1 ······· 1·4·4·1 ······· 1···1·1 ······· 3·4·2·2".split(),
    'MATRIX RUNNERS': "··1·3·3 ······· 4·5·2·1 ······· 3·3·2·1 ······· 1·2·2·1".split(),
}


def parse(rows):
    isl = {}
    for r, line in enumerate(rows):
        for c, ch in enumerate(line):
            if ch.isdigit():
                isl[(r, c)] = int(ch)
    return isl


class Puzzle:
    def __init__(self, isl):
        self.isl = isl
        self.nodes = sorted(isl)
        self.idx = {p: i for i, p in enumerate(self.nodes)}
        self.val = [isl[p] for p in self.nodes]
        max_r, max_c = (max(axis) for axis in zip(*self.nodes))
        edges = []
        for (r, c) in self.nodes:
            for dr, dc in ((0, 1), (1, 0)):
                rr, cc = r + dr, c + dc
                while 0 <= rr <= max_r and 0 <= cc <= max_c and (rr, cc) not in isl:
                    rr += dr; cc += dc
                if (rr, cc) in isl:
                    edges.append((self.idx[(r, c)], self.idx[(rr, cc)]))
        self.edges = edges
        self.inc = [[] for _ in self.nodes]
        for e, (a, b) in enumerate(edges):
            self.inc[a].append(e); self.inc[b].append(e)
        self.cross = [[] for _ in edges]
        for i, (a, b) in enumerate(edges):
            for j in range(i + 1, len(edges)):
                if self._crosses(i, j):
                    self.cross[i].append(j); self.cross[j].append(i)

    def _crosses(self, i, j):
        (a, b), (c, d) = self.edges[i], self.edges[j]
        A, B, C, D = (self.nodes[x] for x in (a, b, c, d))
        if A[0] == B[0] and C[1] == D[1]:  # i waagerecht, j senkrecht
            return C[0] < A[0] < D[0] and A[1] < C[1] < B[1]
        if A[1] == B[1] and C[0] == D[0]:
            return A[0] < C[0] < B[0] and C[1] < A[1] < D[1]
        return False

    def initial(self):
        lo = [0] * len(self.edges)
        hi = [min(2, self.val[a], self.val[b]) for a, b in self.edges]
        return lo, hi


class Contradiction(Exception):
    pass


def _set(lo, hi, e, nlo, nhi):
    nlo, nhi = max(lo[e], nlo), min(hi[e], nhi)
    if nlo > nhi:
        raise Contradiction
    ch = (nlo, nhi) != (lo[e], hi[e])
    lo[e], hi[e] = nlo, nhi
    return ch


def _crossing(P, lo, hi):
    ch = False
    for e in range(len(P.edges)):
        if lo[e] >= 1:
            for f in P.cross[e]:
                ch |= _set(lo, hi, f, 0, 0)
    return ch


def rule1(P, lo, hi):
    """Zahl voll (braucht genau die Kapazität oder ist schon erreicht) oder nur noch eine Richtung offen."""
    ch = _crossing(P, lo, hi)
    for n, v in enumerate(P.val):
        es = P.inc[n]
        smin = sum(lo[e] for e in es); smax = sum(hi[e] for e in es)
        if v < smin or v > smax:
            raise Contradiction
        if v == smax:
            for e in es: ch |= _set(lo, hi, e, hi[e], hi[e])
        elif v == smin:
            for e in es: ch |= _set(lo, hi, e, lo[e], lo[e])
        else:
            offen = [e for e in es if lo[e] < hi[e]]
            if len(offen) == 1:
                e = offen[0]
                ch |= _set(lo, hi, e, lo[e] + v - smin, lo[e] + v - smin)
        if ch:
            return True
    return ch


def rule2(P, lo, hi):
    """Untergrenzen/Obergrenzen je Richtung aus den übrigen Richtungen."""
    ch = False
    for n, v in enumerate(P.val):
        es = P.inc[n]
        smin = sum(lo[e] for e in es); smax = sum(hi[e] for e in es)
        for e in es:
            ch |= _set(lo, hi, e, v - (smax - hi[e]), v - (smin - lo[e]))
        if ch:
            return True
    return ch


def _comp(P, lo, extra=None):
    """Komponenten über Kanten mit lo>=1 (plus optional eine Zusatzkante)."""
    par = list(range(len(P.nodes)))
    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    for e, (a, b) in enumerate(P.edges):
        if lo[e] >= 1 or e == extra:
            par[f(a)] = f(b)
    return [f(x) for x in range(len(P.nodes))]


def rule3(P, lo, hi):
    """Zusammenhang: keine abgeschlossene Teilinsel, Engpass-Kanten sind Pflicht."""
    ch = False
    total = len(P.nodes)
    for e, (a, b) in enumerate(P.edges):
        for k in (2, 1):
            if hi[e] < k or lo[e] >= k:
                continue
            l2 = lo[:]; l2[e] = k
            comp = _comp(P, l2)
            root = comp[a]
            members = [x for x in range(total) if comp[x] == root]
            if len(members) == total:
                continue
            if all(sum(l2[f] for f in P.inc[x]) == P.val[x] for x in members):
                _set(lo, hi, e, 0, k - 1)
                return True
    # Engpass: Brücke im Graphen der noch möglichen Kanten
    for e in range(len(P.edges)):
        if lo[e] == 0 and hi[e] >= 1:
            par = list(range(total))
            def f(x):
                while par[x] != x:
                    par[x] = par[par[x]]; x = par[x]
                return x
            for g, (a, b) in enumerate(P.edges):
                if g != e and hi[g] >= 1:
                    par[f(a)] = f(b)
            if len({f(x) for x in range(total)}) > 1:
                _set(lo, hi, e, 1, 2)
                return True
    return ch


def _check_done_conn(P, lo, hi):
    """Widerspruch, wenn die noch möglichen Kanten das Netz nicht mehr verbinden."""
    total = len(P.nodes)
    par = list(range(total))
    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    for g, (a, b) in enumerate(P.edges):
        if hi[g] >= 1:
            par[f(a)] = f(b)
    if len({f(x) for x in range(total)}) > 1:
        raise Contradiction
    if any(lo[e] and any(lo[f] for f in P.cross[e]) for e in range(len(lo))):
        raise Contradiction
    if all(lo[e] == hi[e] for e in range(len(P.edges))):
        if len(set(_comp(P, lo))) > 1:
            raise Contradiction
        for n, v in enumerate(P.val):
            if sum(lo[e] for e in P.inc[n]) != v:
                raise Contradiction


RULES = [rule1, rule2, rule3]


def propagate(P, lo, hi, maxlevel=3):
    while True:
        _check_done_conn(P, lo, hi)
        for r in RULES[:maxlevel]:
            if r(P, lo, hi):
                break
        else:
            _check_done_conn(P, lo, hi)
            return


def rule4(P, lo, hi):
    """Probieren: eine Annahme, dann Stufen 1–3; Widerspruch schließt sie aus."""
    for e in range(len(P.edges)):
        if lo[e] == hi[e]:
            continue
        # Der Ausschluss von 1 aus [0,2] erlaubt noch keinen Schluss auf 0 oder 2.
        for k in (lo[e], hi[e]):
            l2, h2 = lo[:], hi[:]
            l2[e] = h2[e] = k
            try:
                propagate(P, l2, h2, 3)
            except Contradiction:
                if k == lo[e]:
                    _set(lo, hi, e, k + 1, hi[e])
                else:
                    _set(lo, hi, e, lo[e], k - 1)
                return True
    return False


def rate(rows):
    P = Puzzle(parse(rows))
    lo, hi = P.initial()
    l2, h2 = lo[:], hi[:]
    einstiege = 0
    for n, v in enumerate(P.val):
        es = P.inc[n]
        if v == sum(h2[e] for e in es) or any(v - (sum(h2[f] for f in es) - h2[e]) >= 2 for e in es):
            einstiege += 1
    counts = {1: 0, 2: 0, 3: 0, 4: 0}
    folge = []
    rules = [rule1, rule2, rule3, rule4]
    try:
        while not all(lo[e] == hi[e] for e in range(len(P.edges))):
            _check_done_conn(P, lo, hi)
            for lvl, r in enumerate(rules, 1):
                if r(P, lo, hi):
                    counts[lvl] += 1
                    folge.append(lvl)
                    break
            else:
                return dict(status='Raten nötig', stufen=counts, einstiege=einstiege, punkte=None)
        _check_done_conn(P, lo, hi)
    except Contradiction:
        return dict(status='widersprüchlich', stufen=counts, einstiege=einstiege, punkte=None)
    # Engstellen: zusammenhängende Abschnitte, in denen Stufe 1 nicht weiterhalf.
    # Gewertet wird je Engstelle nur ihre schwerste Stufe (eine Einsicht = mehrere Buchungsschritte).
    engstellen = []
    for lvl in folge:
        if lvl == 1:
            if engstellen and engstellen[-1] is not None:
                engstellen.append(None)
        elif engstellen and engstellen[-1] is not None:
            engstellen[-1] = max(engstellen[-1], lvl)
        else:
            engstellen.append(lvl)
    engstellen = [x for x in engstellen if x is not None]
    punkte = sum({2: 2, 3: 4, 4: 8}[x] for x in engstellen)
    kette = next((i for i, x in enumerate(folge) if x > 1), len(folge))
    return dict(status='logisch lösbar', stufen=counts, einstiege=einstiege, punkte=punkte,
                engstellen=engstellen, kette=kette, folge=''.join(map(str, folge)),
                hoechste=max(k for k, v in counts.items() if v), loesung=lo, P=P,
                moeglich=len(P.edges), fallen=sum(1 for k in lo if k == 0))


def count_solutions(rows, limit=2):
    P = Puzzle(parse(rows))
    lo, hi = P.initial()
    found = []
    def rec(lo, hi):
        if len(found) >= limit:
            return
        try:
            propagate(P, lo, hi, 2)
        except Contradiction:
            return
        open_ = [e for e in range(len(P.edges)) if lo[e] != hi[e]]
        if not open_:
            found.append(lo[:]); return
        e = open_[0]
        for k in range(lo[e], hi[e] + 1):
            l2, h2 = lo[:], hi[:]; l2[e] = h2[e] = k
            rec(l2, h2)
    rec(lo, hi)
    return len(found), found, P


def raster_puzzle(rng, n_islands, size):
    """Erzeuge einen dünn besetzten, verbundenen Kandidaten auf einem quadratischen Raster."""
    cand = [(r, c) for r in range(size) for c in range(size)]
    rng.shuffle(cand)
    pts = set(cand[:n_islands])
    if len(pts) < n_islands:
        return None
    P = Puzzle({p: 1 for p in pts})
    order = list(range(len(P.edges)))
    rng.shuffle(order)
    par = list(range(len(P.nodes)))
    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    w = [0] * len(P.edges)
    def frei(e):
        return all(w[g] == 0 for g in P.cross[e])
    for e in order:
        a, b = P.edges[e]
        if f(a) != f(b) and frei(e):
            par[f(a)] = f(b); w[e] = rng.choice((1, 1, 1, 1, 1, 1, 1, 2))
    if len({f(x) for x in range(len(P.nodes))}) > 1:
        return None
    for e in order:
        if w[e] == 0 and frei(e) and rng.random() < 0.04:
            w[e] = 1
    val = [0] * len(P.nodes)
    for e, (a, b) in enumerate(P.edges):
        val[a] += w[e]; val[b] += w[e]
    isl = {P.nodes[i]: val[i] for i in range(len(P.nodes))}
    return [''.join(str(isl[(r, c)]) if (r, c) in isl else '·' for c in range(size)) for r in range(size)]
