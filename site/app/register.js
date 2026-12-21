import { echo,lengths } from '../games/echo.js';
import { plans } from '../content/plans.js';
import { duel } from '../games/arcade.js';
import { pong,balance,catcher } from '../games/motion.js';
import { maze } from '../games/maze.js';
import { reflex,energy,quick } from '../games/signals.js';

export const levels=Array.from({length:12},(_,i)=>i+1);
export const games=[
  {id:'pong',name:'Neon-Pong',icon:'◧',create:duel(pong),
    help:l=>`Ziehe den Steuerpunkt links neben dem Feld hoch oder runter. Auch Stick, ↑ ↓, W/S oder direkt im Feld. Triff den Ball am Rand des Schlägers für einen Winkel. Wer zuerst ${l<7?5:7} Punkte hat, gewinnt.`},
  {id:'data',name:'Datenjagd',icon:'◔',create:duel(maze),
    help:l=>'Bewege den Stick in vier Richtungen. Loslassen stoppt. Auch Pfeile oder WASD. Sammle alle Datenpunkte. Die Geister jagen dich, auch wenn du stehen bleibst. Große Punkte machen sie kurz blau und harmlos.'+(l>=4?' Laufe über das S-Feld im Labyrinth, um die Abkürzungen umzuschalten. Die Taste S lenkt nach unten.':'')},
  {id:'reflex',name:'Reaktion',icon:'✦',create:duel(reflex),
    help:l=>'Tippe schneller als Eleven auf die Pakete oder drücke die passende Feldtaste. Violette Viren kosten Punkte.'+(l>=4?' Triff nur die Form aus der Anzeige!':'')},
  {id:'echo',name:'Code-Echo',icon:'◉',create:echo,
    help:l=>{const r=lengths[l-1];return `Merke dir die leuchtenden Felder und tippe sie danach in derselben Reihenfolge an (auch Tastatur 1–6). ${r.length} Runden mit ${r[0]} bis ${r.at(-1)} Lichtern. Drei Fehler beenden das Spiel.`+(l>=9?' Letzte Runde rückwärts!':'');}},
  {id:'energy',name:'Energie-Stopp',icon:'ϟ',create:duel(energy),
    help:()=> 'Halte die Leertaste oder den Knopf und lasse direkt im gestreiften Ziel los. Es bewegt sich! Drei Fehler beenden die Runde.'},
  {id:'quick',name:'Schnellzieher',icon:'✧',create:duel(quick),
    help:l=>'Tippe direkt auf den großen Kreis oder drücke die Leertaste. Erst bei Grün'+(l>=7?' mit dem passenden Symbol':'')+'. Bei Fehlstart erhält Eleven einen Punkt.'},
  {id:'catch',name:'Brokkoli-Alarm',icon:'❀',create:duel(catcher),
    help:l=>'Bewege den Fänger mit ← →, A/D oder Ziehen. Gold zählt doppelt. Drei Brokkoli beenden die Runde.'+(l>=7?' Pfeile zeigen den Seitenwind.':'')},
  {id:'balance',name:'Balance-Akt',icon:'⚖',create:duel(balance),
    help:()=> 'Kippe den Balken mit ← →, A/D oder Ziehen. Halte die Kugel in der grünen Mitte. Wind drückt sie zur Seite. Drei Abstürze beenden die Runde.'}
];
export const boards=plans.map(p=>({...p,icon:'▦',name:p.id==='final'?'Schlussnetz':'Netzplan '+(1 + Number(p.id.at(-1))),
  help:()=> 'Verbinde zwei Zahlen waagerecht oder senkrecht. Tippe beide an oder ziehe. Noch einmal ergibt zwei Gummis, danach null. Kein Kreuzen. Alle Zahlen müssen stimmen und zusammenhängen.'}));
