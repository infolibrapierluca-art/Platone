# La Caverna

Gioco action platform 2D in HTML5 Canvas, ispirato al mito della caverna di Platone (Repubblica, libro VII). Cinque livelli, uno per ogni fase del mito, con grafica in stile vasi greci a figure nere e rosse, colonne doriche, fregi a greca e il sole di Elio.

## Avvio

Nessuna dipendenza né build. Apri `index.html` in un browser moderno (Chrome, Firefox, Safari, Edge). Il font Cinzel viene caricato da Google Fonts; senza connessione il gioco usa un font di ricambio. Se il browser blocca l'audio, premi Invio: la musica parte con il primo input.

## Telefono e tablet

Su dispositivi touch compaiono i pulsanti a schermo: ◀ ▶ per muoversi, ▲ per saltare, ✦ per lanciare la luce, e in alto a destra ▶ (avanti) o II (pausa). Il gioco va usato in orizzontale: in verticale appare un avviso per ruotare il telefono. L'audio parte al primo tocco, perché i browser mobili lo richiedono.

## Comandi

| Azione | Tasto |
|---|---|
| Muovi | ← → oppure A / D |
| Salta | ↑, W o Spazio |
| Lancia luce | J, X o Z |
| Avanti / inizia | Invio |
| Pausa | Esc |

## Regole

- Raccogli tutte le idee (le stelle dorate) per aprire la porta del tempio.
- Il raggio di luce dissolve le ombre e stordisce gli opliti.
- Le ombre e le pietre dei guardiani tolgono una vita. Le colonne votive fanno da punto di controllo: la rinascita avviene lì.

## File

- `index.html`: pagina e canvas
- `levels.js`: definizione dei cinque livelli (mappe, idee, ombre, guardiani, testi)
- `art.js`: grafica (sfondi, personaggi, oggetti, schermate)
- `music.js`: musica procedurale e effetti sonori con Web Audio API
- `game.js`: motore di gioco, fisica e ciclo principale
- `tools/feasibility.js`: verifica che ogni livello sia completabile con la fisica del gioco (`node tools/feasibility.js`)
- `tools/smoke.js`: prova a secco delle schermate con un DOM finto (`node tools/smoke.js`)

## Note

- Nessun asset esterno: grafica disegnata via codice, audio sintetizzato.
- Le coordinate dei livelli sono in tile da 32 px su una griglia 30 × 16. I dislivelli sono di al massimo due tile e i vuoti di al massimo tre, per lasciare margine ai salti.
