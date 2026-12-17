# Netzlösungen und Prüfprotokoll

Jedes Brett hat genau eine Lösung nach beiden Prüfern. Waagerechte und senkrechte Doppelstriche stehen für je zwei Gummis. Die Stufenfolge der Herleitungen ist in `site/content/plans.js` unter `trace` enthalten. Ein Schritt enthält die Regel und die Änderungen als Kantenindex, Untergrenze und Obergrenze. Regeln 1 bis 4 stehen für Zahlenzwang, notwendige Kapazität, Zusammenhang und Widerspruch. Kanten werden zeilenweise sortiert, zuerst nach rechts und dann nach unten.

## Level 1 · Rot

5 Gummis · 0 Doppelstrecken · 4 Punkte · 8 Schritte

```text
··1─2
····│
1···│
│···│
2─2─2
```

## Level 1 · Blau

4 Gummis · 0 Doppelstrecken · 4 Punkte · 7 Schritte

```text
1─2─2
····│
··1─2
·····
·····
```

## Level 1 · Grün

6 Gummis · 1 Doppelstrecken · 4 Punkte · 8 Schritte

```text
3─2·1
║·│·│
2·│·│
··│·│
··2─2
```

## Level 2 · Rot

12 Gummis · 2 Doppelstrecken · 10 Punkte · 18 Schritte

```text
··2·1··
··║·│··
1·║·2·1
│·║·│·│
3─5─2·│
│·│···│
1·3═══3
```

## Level 2 · Blau

9 Gummis · 0 Doppelstrecken · 6 Punkte · 16 Schritte

```text
2───1··
│······
3─3───2
│·│···│
1·│···2
··│···│
··1·1─2
```

## Level 2 · Grün

12 Gummis · 2 Doppelstrecken · 10 Punkte · 18 Schritte

```text
2───2─1
│······
2···3─1
│···║··
3···║··
║···║··
3─2─4─1
```

## Level 3 · Rot

12 Gummis · 2 Doppelstrecken · 12 Punkte · 18 Schritte

```text
2─3─3═4
│·│···║
│·3─2·║
│·│·│·║
1·│·│·2
··│·│··
1─2·1··
```

## Level 3 · Blau

10 Gummis · 1 Doppelstrecken · 12 Punkte · 17 Schritte

```text
····1·1
····│·│
····3─4
····│·║
2─2·│·2
│·│·│··
1·2─2··
```

## Level 3 · Grün

13 Gummis · 1 Doppelstrecken · 16 Punkte · 22 Schritte

```text
1·1───2
│·····│
2·2─1·2
│·│···│
3─3───4
│·····║
1·1───3
```

## Level 4 · Rot

14 Gummis · 1 Doppelstrecken · 24 Punkte · 30 Schritte

```text
2─3─3─2
│·│·│·│
2·2·2·2
│·│·│·│
1·1·1·3
······║
1─────3
```

## Level 4 · Blau

15 Gummis · 1 Doppelstrecken · 20 Punkte · 25 Schritte

```text
··2─3─1
··│·│··
1─4─4─1
··│·│··
1·│·1·1
│·│···│
3═4─2─2
```

## Level 4 · Grün

17 Gummis · 3 Doppelstrecken · 20 Punkte · 27 Schritte

```text
··1·3═3
··│·│·│
4═5─2·1
║·│····
3·3─2─1
│·│····
1·2─2─1
```

## Level 5 · Rot

19 Gummis · 3 Doppelstrecken · 28 Punkte · 32 Schritte

```text
2─3═2·1··
│·····│··
│·1───4─3
│·····│·║
2─2───2·║
········║
2───2───5
│·······║
2─1···1─3
```

## Level 5 · Blau

19 Gummis · 1 Doppelstrecken · 28 Punkte · 36 Schritte

```text
··1·1─3─1
··│···│··
1·│·2─3─2
│·│·│···│
2─3·│·1·│
··│·│·│·│
1·│·│·2·2
│·│·│·│·│
3═4─2·2─2
```

## Level 5 · Grün

21 Gummis · 1 Doppelstrecken · 24 Punkte · 38 Schritte

```text
2─2─2·1·1
│···│·│·│
2─1·3─3─3
····│···│
····1·1─3
········│
1·2─2───4
│·│·····║
2─2···1─3
```

## Level 6 · Rot

17 Gummis · 0 Doppelstrecken · 32 Punkte · 38 Schritte

```text
2─1·1─2··
│·····│··
2─2─2·2··
····│·│··
1─2·3─3··
··│·│·│··
··2─2·2─2
········│
1───────2
```

## Level 6 · Blau

19 Gummis · 1 Doppelstrecken · 32 Punkte · 38 Schritte

```text
1·1─2·2─2
│···│·│·│
│·2─4─3·│
│·│·│·│·│
3·1·2·│·1
║···│·│··
3───2·3─2
······│·│
1─────2·1
```

## Level 6 · Grün

19 Gummis · 1 Doppelstrecken · 30 Punkte · 44 Schritte

```text
1·2───2·1
│·│···│·│
2─2·2─3·2
····│·│·│
1···│·│·2
│···│·│·│
2·2═3·│·2
│·····│·│
2─2───3─2
```

## Level 7 · Rot

19 Gummis · 1 Doppelstrecken · 36 Punkte · 38 Schritte

```text
1─3─3─1·1
··│·│···│
1─2·│···3
····│···║
··1─4─2─4
····│···│
··1·│·1─3
··│·│···│
1─3─2···1
```

## Level 7 · Blau

18 Gummis · 0 Doppelstrecken · 36 Punkte · 38 Schritte

```text
1·1─2─3─1
│·····│··
│·1─3─4─1
│···│·│··
2···│·│·1
│···│·│·│
2···2·1·2
│···│···│
2─2─3───2
```

## Level 7 · Grün

18 Gummis · 1 Doppelstrecken · 36 Punkte · 34 Schritte

```text
··1·2─1··
··│·│····
2─4─3─1··
│·│······
4─3─3─2·1
║···│·│·│
3···1·│·│
│·····│·│
1·····2─2
```

## Level 8 · Rot

22 Gummis · 2 Doppelstrecken · 42 Punkte · 47 Schritte

```text
1···1─2─2
│·······│
4═2·2───3
│···│···│
3═══5─2·2
····│·│·│
1·2─2·│·2
│·│···│·│
2─3─1·1·1
```

## Level 8 · Blau

20 Gummis · 1 Doppelstrecken · 40 Punkte · 41 Schritte

```text
1·1·3═3·1
│·│·│·│·│
3─2·│·│·2
│···│·│·│
3───3·3─3
│···│·│·│
2─2·1·2·│
··│···│·│
1─2···1·1
```

## Level 8 · Grün

21 Gummis · 2 Doppelstrecken · 38 Punkte · 35 Schritte

```text
··1·2─1·1
··│·│···│
1─4─3───3
··│·····│
1─4─3···│
··│·║···│
1─4·║·1·1
··║·║·│··
1─3·3─3─1
```

## Level 9 · Rot

26 Gummis · 2 Doppelstrecken · 48 Punkte · 52 Schritte

```text
1─3─2─1·1─3
··│·······║
··2─────4═4
········│··
2───2───2··
│··········
3───3─3─1··
│···│·│····
2─2·2─3───2
··│·······│
··2─1·····1
```

## Level 9 · Blau

27 Gummis · 4 Doppelstrecken · 44 Punkte · 50 Schritte

```text
1─2─3─1···2
····│·····║
1···2─3─2·║
│·····│·│·║
4═3───3·2─4
│·····│···│
│···2·│···2
│···║·│···│
│·1─4─2···2
│·········│
2─3═══════3
```

## Level 9 · Grün

21 Gummis · 1 Doppelstrecken · 44 Punkte · 43 Schritte

```text
········1··
········│··
1·2─3───2··
│·│·│······
2·│·│·1─3─2
│·│·│···│·│
2·2─3···1·│
│···│·····│
2···│·3───2
│···│·║····
2───3─4─1··
```

## Level 10 · Rot

25 Gummis · 3 Doppelstrecken · 52 Punkte · 53 Schritte

```text
1···3───1·1
│···║·····│
3─2─3·1···│
│·····│···│
│·2═══5───3
│·····│···│
│·2─2·2···1
│·│·│·│····
2·│·2─3───1
│·│········
2─3───3═2··
```

## Level 10 · Blau

28 Gummis · 5 Doppelstrecken · 52 Punkte · 52 Schritte

```text
2─4═3─1····
│·│········
│·1·2═══3·1
│·······│·│
2─2───3·2─3
······║···│
1─2─2─4───3
··········│
··2═════4═4
··········│
····1─2───2
```

## Level 10 · Grün

26 Gummis · 3 Doppelstrecken · 52 Punkte · 48 Schritte

```text
··3═4───1·1
··│·│·····│
1─3·3─────2
··│·│······
1·│·4───2─2
│·│·║·····│
2·1·║·2───2
│···║·│····
3───3·2·1··
│·····│·│··
1···2═4─2··
```

## Level 11 · Rot

32 Gummis · 2 Doppelstrecken · 58 Punkte · 67 Schritte

```text
1·2─2─3─3═3─2
│·│···│·····│
2·│·1·3───1·│
│·│·│·│·····│
│·2·2·│·1·1·│
│·│·│·│·│·│·│
│·4═3·3─2·│·1
│·│···│···│··
│·│·2─3───4─1
│·│·│·····│··
2─2·│·2─1·│··
····│·│···│··
····2─2···1··
```

## Level 11 · Blau

31 Gummis · 4 Doppelstrecken · 56 Punkte · 59 Schritte

```text
3───2·2───4═3
║···│·│···│·│
║···2·│···1·│
║···│·│·····│
║···2·│·1───2
║···│·│······
║·2·2─3───2─2
║·║·········│
3·║·1───3─1·2
│·║·····│···│
1·5─2─2─3───2
··║··········
··3───────1··
```

## Level 11 · Grün

29 Gummis · 1 Doppelstrecken · 56 Punkte · 61 Schritte

```text
2─3─2·1─────2
│·│·│·······│
3·1·1·······│
║···········│
4───2───1···│
│···········│
2─2─3─2─────2
····│········
····2───3─1··
········│····
1─2·2─1·3─2··
··│·│···│·│··
··2─3───2·1··
```

## Level 12 · Rot

30 Gummis · 3 Doppelstrecken · 60 Punkte · 60 Schritte

```text
1─2───────3─2
··········│·│
1───2───4─3─2
········║····
2───2───5═══3
│···········│
2·2·1─2·····│
│·║···│·····│
│·3─2─3─────2
│············
2───3───1····
····│········
····2───2─1··
```

## Level 12 · Blau

29 Gummis · 1 Doppelstrecken · 78 Punkte · 65 Schritte

```text
2─2─1·2─2─1·1
│·····│·····│
3─────4─2─2─3
│·····│·····│
│·2───4─1···│
│·│···│·····│
1·│·1·2·····│
··│·│·│·····│
3─2·│·1···1─3
║···│·······│
║···│·····2─2
║···│·····│··
2···2─2───2··
```

## Level 12 · Grün

31 Gummis · 2 Doppelstrecken · 78 Punkte · 66 Schritte

```text
··2─2─2·2─2─1
··│···│·│····
2─5═══3·│····
│·│·····│····
2·3─2───3─1··
│·│··········
│·4───────2··
│·║·······│··
1·3···2───4─1
··│···│···│··
··2─2·3───2··
····│·│······
····1·2─1····
```

## Schlussnetz

4 Gummis · 0 Doppelstrecken · 4 Punkte · 8 Schritte

```text
2───2
│···│
│···│
│···│
2───2
```
