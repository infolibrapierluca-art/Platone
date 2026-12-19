// Cinque livelli, uno per ogni fase del mito della caverna (Repubblica, libro VII).
// Coordinate in tile da 32 px (griglia 30 x 16). Solidi e tile: [x, y, w, h].
// Regola di progetto: dislivelli di al massimo 2 tile e vuoti di al massimo 3 tile,
// così ogni salto ha margine e il livello resta superabile anche con un salto più debole.
// spawn e check indicano la riga del pavimento su cui si sta in piedi; exit è la tile sopra la piattaforma d'uscita.
const LEVELS = [
  {
    name: 'I. Le catene',
    concept: "Prigionieri fin dall'infanzia, con collo e gambe incatenati, vedono solo le ombre che il fuoco proietta sul muro di fronte. Le scambiano per la realtà. Raccogli le idee: sono la prima, fioca luce.",
    bg: ['#1c1426', '#050307'], rock: '#3a2d3f', accent: '#e8a050',
    spawn: [2, 15], check: [13, 9], exit: [26, 2], speed: 50,
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [3,13,4,1],[8,11,3,1],[12,9,3,1],[16,7,3,1],[20,5,3,1],[24,3,4,1]],
    orbs: [[4,12],[9,10],[13,8],[17,6],[21,4]],
    enemies: [[8,10,11],[13,19,15]],
    hazards: [], lights: [], guards: []
  },
  {
    name: 'II. Il fuoco',
    concept: "Liberato, è costretto a voltarsi e a guardare la fiamma. Il fuoco ferisce gli occhi abituati al buio: il vero vedere comincia con il dolore.",
    bg: ['#2a0f08', '#080201'], rock: '#4a2418', accent: '#ffae3c',
    spawn: [2, 15], check: [9, 11], exit: [25, 6], speed: 50,
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [4,13,3,1],[8,11,3,1],[12,9,3,1],[16,7,3,1],[20,9,3,1],[23,7,4,1]],
    hazards: [[8,14,2,1],[20,14,3,1]],
    orbs: [[5,12],[9,10],[13,8],[17,6],[21,8]],
    enemies: [[8,10,11],[20,27,15]],
    lights: [], guards: []
  },
  {
    name: 'III. La salita',
    concept: "Chi esce deve salire un sentiero ripido e lungo. Il sole abbaglia, la luce pulsa a intervalli che non si possono prevedere: ogni passo va scelto con cura.",
    bg: ['#0d1a22', '#02060a'], rock: '#2a3b44', accent: '#9ff0ff', speed: 50,
    spawn: [3, 13], check: [14, 7], exit: [22, 2],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [2,13,3,1],[6,11,3,1],[10,9,2,1],[13,7,3,1],[17,5,3,1],[20,3,3,1]],
    lights: [[11,4,2,4,0],[7,5,2,4,1]],
    hazards: [[10,14,4,1]],
    orbs: [[3,12],[7,10],[14,6],[18,4],[21,2]],
    enemies: [[13,15,7]],
    guards: []
  },
  {
    name: 'IV. Il sole',
    concept: "Prima le ombre, poi i riflessi, poi le cose stesse, infine il sole. Il sole è l'Idea del Bene: si vede a fatica, ma è ciò che rende visibile tutto il resto.",
    bg: ['#ffe7a0', '#4c9fc0'], rock: '#6b4a33', accent: '#ffd24a', speed: 75,
    spawn: [3, 12], check: [15, 8], exit: [26, 5],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [2,12,5,1],[9,10,3,1],[14,8,3,1],[18,6,3,1],[22,8,3,1],[25,6,4,1]],
    orbs: [[4,11],[10,9],[15,7],[19,5],[23,7]],
    enemies: [[2,5,12],[14,16,8],[22,24,8]],
    hazards: [], lights: [], guards: []
  },
  {
    name: 'V. Il ritorno',
    concept: "Torna nella caverna per liberare gli altri. Gli occhi, ormai abituati al sole, non vedono più nel buio, e chi è rimasto laggiù ti deride e lancia pietre. Usa la luce per dissolvere chi ti minaccia.",
    bg: ['#0b0809', '#000000'], rock: '#261e1a', accent: '#c9b8ff', speed: 50,
    spawn: [4, 13], check: [14, 9], exit: [21, 4],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [3,13,4,1],[9,11,3,1],[13,9,3,1],[17,7,2,1],[18,5,5,1]],
    orbs: [[5,12],[10,10],[14,8],[17,6],[20,4]],
    enemies: [[3,6,13],[13,15,9]],
    guards: [[10,11],[14,9],[19,5]],
    hazards: [], lights: []
  }
];
