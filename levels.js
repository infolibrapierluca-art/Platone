// Cinque livelli, uno per ogni fase del mito della caverna (Repubblica, libro VII).
// Coordinate in tile da 32 px (griglia 30 x 16). Solidi e tile: [x, y, w, h].
// spawn e enemies usano la riga del pavimento (solido) su cui si sta in piedi.
const LEVELS = [
  {
    name: 'I. Le catene',
    concept: "Prigionieri fin dall'infanzia, con collo e gambe incatenati, vedono solo le ombre che il fuoco proietta sul muro di fronte. Le scambiano per la realtà. Raccogli le idee: sono la prima, fioca luce.",
    bg: ['#1c1426', '#050307'], rock: '#3a2d3f', accent: '#e8a050',
    spawn: [2, 15], exit: [27, 1], speed: 60,
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [3,12,5,1],[10,10,4,1],[16,8,4,1],[21,5,4,1],[25,2,4,1]],
    orbs: [[4,11],[11,9],[17,7],[22,4],[26,1]],
    enemies: [[4,7,12],[17,19,8],[13,20,15]],
    hazards: [], lights: [], guards: []
  },
  {
    name: 'II. Il fuoco',
    concept: "Liberato, è costretto a voltarsi e a guardare la fiamma. Il fuoco ferisce gli occhi abituati al buio: il vero vedere comincia con il dolore.",
    bg: ['#2a0f08', '#080201'], rock: '#4a2418', accent: '#ffae3c',
    spawn: [2, 15], exit: [10, 2], speed: 60,
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [4,12,4,1],[7,9,3,1],[11,10,3,1],[17,12,4,1],[22,9,4,1],
             [13,7,5,1],[10,5,3,1],[9,3,4,1]],
    hazards: [[8,14,3,1],[15,14,4,1],[18,11,2,1],[13,6,2,1],[24,8,2,1]],
    orbs: [[5,11],[12,9],[19,10],[15,5],[11,4]],
    enemies: [[20,27,15]],
    lights: [], guards: []
  },
  {
    name: 'III. La salita',
    concept: "Chi esce deve salire un sentiero ripido e lungo. Il sole abbaglia, la luce pulsa a intervalli che non si possono prevedere: ogni passo va scelto con cura.",
    bg: ['#0d1a22', '#02060a'], rock: '#2a3b44', accent: '#9ff0ff', speed: 60,
    spawn: [3, 13], exit: [5, 1],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [2,13,3,1],[7,11,3,1],[12,9,2,1],[16,11,3,1],[20,8,3,1],
             [24,6,3,1],[18,4,3,1],[14,5,2,1],[11,3,3,1],[4,2,4,1]],
    lights: [[15,0,2,4,0],[27,3,2,3,1],[9,0,2,2,1]],
    hazards: [[10,14,4,1]],
    orbs: [[3,12],[8,10],[13,8],[21,7],[19,3]],
    enemies: [[16,18,11]],
    guards: []
  },
  {
    name: 'IV. Il sole',
    concept: "Prima le ombre, poi i riflessi, poi le cose stesse, infine il sole. Il sole è l'Idea del Bene: si vede a fatica, ma è ciò che rende visibile tutto il resto.",
    bg: ['#ffe7a0', '#4c9fc0'], rock: '#6b4a33', accent: '#ffd24a', speed: 90,
    spawn: [3, 12], exit: [26, 5],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [2,12,5,1],[9,9,3,1],[14,7,4,1],[17,4,3,1],[20,10,4,1],[24,6,4,1]],
    orbs: [[4,11],[4,8],[10,8],[15,6],[21,9],[18,3],[25,5]],
    enemies: [[2,5,12],[20,23,10],[14,17,7]],
    hazards: [], lights: [], guards: []
  },
  {
    name: 'V. Il ritorno',
    concept: "Torna nella caverna per liberare gli altri. Gli occhi, ormai abituati al sole, non vedono più nel buio, e chi è rimasto laggiù ti deride e lancia pietre. Usa la luce per fermare chi ti minaccia.",
    bg: ['#0b0809', '#000000'], rock: '#261e1a', accent: '#c9b8ff', speed: 60,
    spawn: [4, 13], exit: [21, 4],
    solids: [[0,0,30,1],[0,0,1,16],[29,0,1,16],[0,15,30,1],
             [3,13,4,1],[10,11,3,1],[15,9,4,1],[17,7,2,1],[21,11,4,1],[18,5,5,1]],
    orbs: [[5,12],[11,10],[16,8],[22,10],[19,4]],
    enemies: [[3,6,13],[15,18,9]],
    guards: [[11,11],[22,11],[19,5]],
    hazards: [], lights: []
  }
];
