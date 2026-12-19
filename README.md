# La Caverna

Gioco action platform 2D in HTML5 Canvas, ispirato al mito della caverna di Platone (Repubblica, libro VII). Cinque livelli, uno per ogni fase del mito.

## Avvio

Nessuna dipendenza né build. Apri `index.html` in un browser moderno (Chrome, Firefox, Safari, Edge). Se il browser blocca l'audio, premi Invio: la musica parte con il primo input.

## Comandi

| Azione | Tasto |
|---|---|
| Muovi | ← → oppure A / D |
| Salta | ↑, W o Spazio |
| Lancia luce | J, X o Z |
| Avanti / inizia | Invio |
| Pausa | Esc |

## File

- `index.html`: pagina e canvas
- `levels.js`: definizione dei cinque livelli (mappe, idee, ombre, guardiani, testi)
- `music.js`: musica procedurale e effetti sonori con Web Audio API
- `game.js`: motore di gioco, fisica, disegno e schermate

## Note

- Nessun asset esterno: grafica disegnata via codice, audio sintetizzato.
- Le coordinate dei livelli sono in tile da 32 px su una griglia 30 × 16.
