import {echo,lengths} from '../games/echo.js';
import {plans} from '../content/plans.js';

export const levels = [1,4,12];
export const games = [
  {id:'echo',name:'Code-Echo',icon:'◉',create:echo,
    help:l=>'Merke dir die leuchtenden Tasten. Tippe sie danach in Reihenfolge an (1–6). Folgen: '+lengths[l-1].join(' · ')+'. Drei Fehler beenden das Spiel.'+(l>=9?' Letzte Folge rückwärts!':'')}
];
export const boards = plans.map(p=>({...p, demo:true, icon:'▦',name:'Netz · Rot',
  help:()=> 'Verbinde zwei Zahlen waagerecht oder senkrecht. Tippe beide an oder ziehe. Noch einmal ergibt zwei Gummis, danach null. Kein Kreuzen. Alle Zahlen müssen stimmen und zusammenhängen.'}));
