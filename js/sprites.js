// Code-defined 8-bit pixel art sprites & MUSTHAVE x Vice City palette
window.MH_PALETTE = {
  mango: '#FF9E1B',       // Pantone 1375
  peach: '#FF8066',       // Pantone 170
  pineapple: '#FFD100',   // Pantone 109
  pink: '#FF4A8D',        // Start screen hot pink accent
  pinkLight: '#FF85B3',
  pinkDark: '#C82868',
  ink: '#140C1C',         // Deep plum-black (outlines & silhouettes)
  cream: '#FFF9F2',
};

const SPRITE_COLORS = {
  '.': null,
  'K': '#140C1C',
  'O': '#F78C26',
  'D': '#D46212',
  'L': '#FFB057',
  'W': '#FFF9F2',
  'S': '#E8D6D8',
  'Q': '#FFC2D4', // soft pink cloud underside
  'P': '#FF9BB3',
  'R': '#E62E4D',
  'H': '#A81732',
  'A': '#FF4A8D',
  'M': '#FF9E1B',
  'C': '#FF8066',
  'Y': '#FFD100',
  'G': '#3ED568',
  'E': '#1F8F45',
  'V': '#35224A',
  'I': '#9BA8B8',
  'T': '#DCE4EE',
  'B': '#4A3A5C',
};

function bakeSprite(rows, colorMap = SPRITE_COLORS) {
  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = colorMap[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

function flipSpriteH(src) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

// ============================================================
// CORGI HERO (28x24) — Faithful to ref 3_corgi.png!
// Plump ginger body on left w/ stubby tail & 4 white paws,
// smiling symmetrical face looking straight at viewer on right!
// ============================================================
const CORGI_HERO = [
    '............KKK......KKK....',
    '...........KOOOK....KOOOK...',
    '...........KOPOK....KOPOK...',
    '...........KOPPOK..KOPPOK...',
    '...........KOPPOKKKKOPPOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOWKOOWWOKWOK...',
    '...........KOOKKOOWWOKKOK...',
    '...........KOOOOOWKKWOOOOK..',
    '..KKK......KWWWWWWKKWWWWWK..',
    '.KOOKKKKKKKKWWKWWWWWWKWWWK..',
    'KLOOOOOOOOOKWWWKWWPPWKWWWK..',
    'KKOOOOOOOOOOKWWWKKKKKWWWK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KDOOOOOOOOOWWWWWWWWWWOK....',
    '..KDOOWWWWOOWWWWWWWWWOK.....',
    '..KWWKKWWKKKKKWWKKWWK.......',
    '..KWWK.KWWK..KWWK.KWWK......',
    '..KKKK.KKKK..KKKK.KKKK......',
];

// Front-facing corgi for intro spin (24x24)

// Hero wag frame (tail & rump perked 1px + happy ear/cheek wiggle)
const CORGI_HERO_WAG = [
    '............KKK......KKK....',
    '...........KOOOK....KOOOK...',
    '...........KOPOK....KOPOK...',
    '...........KOPPOK..KOPPOK...',
    '...........KOPPOKKKKOPPOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOWKOOWWOKWOK...',
    '...........KOOKKOOWWOKKOK...',
    '...KKK.....KOOOOOWKKWOOOOK..',
    '..KOOOK....KWWWWWWKKWWWWWK..',
    '..KOOKKKKKKKWWKWWWWWWKWWWK..',
    '.KLOOOOOOOOKWWWKWWPPWKWWWK..',
    '.KKOOOOOOOOOKWWWKKKKKWWWK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KDOOOOOOOOOWWWWWWWWWWOK....',
    '..KDOOWWWWOOWWWWWWWWWOK.....',
    '..KWWKKWWKKKKKWWKKWWK.......',
    '..KWWK.KWWK..KWWK.KWWK......',
    '..KKKK.KKKK..KKKK.KKKK......',
];



// Tall 1x pixel palm for night menu (no fractional scaling!)
const PALM_MENU_TRUNK = [
  '............GG............',
  '............GG............',
  '...........GGG............',
  '...........GG.............',
  '...........GG.............',
  '..........GGG.............',
  '..........GG..............',
  '..........GG..............',
  '.........GGG..............',
  '.........GG...............',
  '.........GG...............',
  '........GGG...............',
  '........GG................',
  '........GG................',
  '.......GGG................',
  '.......GG.................',
  '.......GG.................',
  '.......GG.................',
  '......GGG.................',
  '......GG..................',
  '......GG..................',
  '.....GGGG.................',
  '....GGGGGG................',
];

const PIXEL_MOON = [
  '...CCCC..',
  '..CYYYY..',
  '.CYYY....',
  'CYYY.....',
  'CYYY.....',
  'CYYY.....',
  '.CYYY....',
  '..CYYYY..',
  '...CCCC..',
];


// 8-bit rooftop cat (2 frames: tail up / tail flick) & sidewalk pixel trash can
const CAT_ROOF_A = [
  '.K...K....',
  '.KK.KK....',
  '.KKKKK..K.',
  '.KYKYK..K.',
  '.KKKKK..K.',
  '..KKKK.KK.',
  '..KKKKKK..',
  '..KKKKK...',
];
const CAT_ROOF_B = [
  '.K...K....',
  '.KK.KK....',
  '.KKKKK....',
  '.KYKYK.KK.',
  '.KKKKK..K.',
  '..KKKKKK..',
  '..KKKKKK..',
  '..KKKKK...',
];
const TRASH_CAN = [
  '..KKKKK..',
  '.KIIIIKK.',
  'KKKKKKKKK',
  'KITITITIK',
  'KIVIVIVIK',
  'KITITITIK',
  'KIVIVIVIK',
  'KITITITIK',
  'KIVIVIVIK',
  '.KKKKKKK.',
];

const NEON_MOTH = [
  ['Y.Y', '.W.', 'Y.Y'],
  ['.Y.', 'YMY', '.Y.'],
];


const CORGI_HERO_BLINK = [
    '............KKK......KKK....',
    '...........KOOOK....KOOOK...',
    '...........KOPOK....KOPOK...',
    '...........KOPPOK..KOPPOK...',
    '...........KOPPOKKKKOPPOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOKKOOWWOKKOK...',
    '...........KOOOOOOWWOOOOOK..',
    '...........KOOOOOWKKWOOOOK..',
    '..KKK......KWWWWWWKKWWWWWK..',
    '.KOOKKKKKKKKWWKWWWWWWKWWWK..',
    'KLOOOOOOOOOKWWWKWWPPWKWWWK..',
    'KKOOOOOOOOOOKWWWKKKKKWWWK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KDOOOOOOOOOWWWWWWWWWWOK....',
    '..KDOOWWWWOOWWWWWWWWWOK.....',
    '..KWWKKWWKKKKKWWKKWWK.......',
    '..KWWK.KWWK..KWWK.KWWK......',
    '..KKKK.KKKK..KKKK.KKKK......',
];

const CORGI_HERO_YAWN = [
    '............KKK......KKK....',
    '...........KOOOK....KOOOK...',
    '...........KOPOK....KOPOK...',
    '...........KOPPOK..KOPPOK...',
    '...........KOPPOKKKKOPPOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOOOOWWWOOOOK...',
    '...........KOOKKOOWWOKKOK...',
    '...........KOOOOOOWWOOOOOK..',
    '...........KOOOOOWKKWOOOOK..',
    '..KKK......KWWWWWWKKWWWWWK..',
    '.KOOKKKKKKKKWWKWWWWKKKWWWK..',
    'KLOOOOOOOOOKWWWKWWPPPKWWWK..',
    'KKOOOOOOOOOOKWWWKPPPPKWWK...',
    '.KOOOOOOOOOOWWWWWKKKKWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KOOOOOOOOOOWWWWWWWWWWWOK...',
    '.KDOOOOOOOOOWWWWWWWWWWOK....',
    '..KDOOWWWWOOWWWWWWWWWOK.....',
    '..KWWKKWWKKKKKWWKKWWK.......',
    '..KWWK.KWWK..KWWK.KWWK......',
    '..KKKK.KKKK..KKKK.KKKK......',
];

const CORGI_FRONT = [
  '..KKK..........KKK......',
  '.KOOOK........KOOOK.....',
  '.KOPOK........KOPOK.....',
  '.KOPPOK..KKKK.KOPPOK....',
  '.KOPPOKKKOWWOKOPPOK.....',
  '.KOOOOOOOWWWWOOOOOK.....',
  '..KOOOOOOWWWWOOOOOK.....',
  '..KOOKOOOWWWWOOOKOK.....',
  '..KOOWKOOWWWWOKWOOK.....',
  '..KOOOOOWWKKWWOOOOK.....',
  '..KOOOOWWKKKKWWOOOK.....',
  '..KWWWWWWKWWKWWWWWWK....',
  '...KWWWWKPPPPKWWWWK.....',
  '...KWWWWWWWWWWWWWWK.....',
  '..KOWWWWWWWWWWWWWOK.....',
  '.KOOWWWWWWWWWWWWWOK.....',
  '.KOOWWWWWWWWWWWWWOK.....',
  'KOOOWWWWWWWWWWWWWOK.....',
  'KDDOOWWWWWWWWWWWOK......',
  '.KKOOOWWWWWWWWWOK.......',
  '...KOOOWWWWWWOOOK.......',
  '...KWWKWWKKWWKWWK.......',
  '...KWWKWWKKWWKWWK.......',
  '...KKKKKK..KKKKKK.......',
];

// Back-facing corgi (22x22) — big ears, fluffy butt + wagging stubby tail!
const CORGI_BACK_A = [
  '..KKK..........KKK....',
  '.KOOOK........KOOOK...',
  '.KODOK........KODOK...',
  '.KOODOK.KKKKKKODOK....',
  '.KOOOOOKOOOOOOKOOOK...',
  '.KOOOOOOOOOOOOOOOOK...',
  '..KOOOOOOOOOOOOOOK....',
  '..KOOOOOOOOOOOOOOK....',
  '..KOOOOOOOOOOOOOOK....',
  '...KOOOOOOOOOOOOOK....',
  '..KOOOOOOOKKKOOOOOK...',
  '.KOOOOOOOKOLOKOOOOOK..',
  '.KOOOOOOOKOOOKOOOOOK..',
  '.KOOOOOOOKDDKOOOOOOK..',
  '.KOOOOOOOOKKOOOOOOOK..',
  '.KOOOOOOWWWWWOOOOOOK..',
  '.KDOOOOWWWWWWWOOOODK..',
  '..KDOOWWWWSWWWWOOODK..',
  '..KWWOWWWSSSWWWOWWWK..',
  '...KWWKWWK.KWWKWWK....',
  '...KWWKWWK.KWWKWWK....',
  '...KKKKKK...KKKKKK....',
];

const CORGI_BACK_B = [
  '..KKK..........KKK....',
  '.KOOOK........KOOOK...',
  '.KODOK........KODOK...',
  '.KOODOK.KKKKKKODOK....',
  '.KOOOOOKOOOOOOKOOOK...',
  '.KOOOOOOOOOOOOOOOOK...',
  '..KOOOOOOOOOOOOOOK....',
  '..KOOOOOOOOOOOOOOK....',
  '..KOOOOOOOOOOOOOOK....',
  '...KOOOOOOOOOOOOOK....',
  '..KOOOOOOKKKOOOOOOK...',
  '.KOOOOOOKOLOKOOOOOOK..',
  '.KOOOOOOKOOOKOOOOOOK..',
  '.KOOOOOOKDDKOOOOOOOK..',
  '.KOOOOOOOKKOOOOOOOOK..',
  '.KOOOOOOWWWWWOOOOOOK..',
  '.KDOOOOWWWWWWWOOOODK..',
  '..KDOOWWWWSWWWWOOODK..',
  '..KWWOWWWSSSWWWOWWWK..',
  '...KWWKWWK.KWWKWWK....',
  '...KWWKWWK.KWWKWWK....',
  '...KKKKKK...KKKKKK....',
];

const CORGI_BACK_RIGHT = [
  '......KKK......KKK......',
  '.....KOOOK....KOOOK.....',
  '.....KODOK....KOPOK.....',
  '.....KOODOKKKKOPOOK.....',
  '....KOOOOOOOOWWOOOK.....',
  '....KOOOOOOOOWWOOOK.....',
  '....KOOOOOOOOOWOOOK.....',
  '....KOOOOOOOOOOKWOK.....',
  '...KOOOOOOOOOOOOOOK.....',
  '...KOOOOOOOOOOOOOKK.....',
  '..KOOOOOOOOOOOOOWWK.....',
  '.KKKOOOOOOOOOOOWWWK.....',
  'KOLOKOOOOOOOOOWWWWK.....',
  'KOOOKOOOOOOOOWWWWK......',
  '.KKDOOOOOOOOWWWWK.......',
  '.KOOOOOOOOOOWWWOK.......',
  '.KOOOOOWWWWWWWOK........',
  '.KDOOOWWWWWWWOK.........',
  '.KDOOWWW..KWWOK.........',
  '.KWWKWWK..KWWK..........',
  '.KWWKWWK..KWWK..........',
  '.KKKKKK...KKKK..........',
];

const CORGI_FRONT_RIGHT = [
  '....KKK.......KKK.......',
  '...KOOOK.....KOOOK......',
  '...KOPOK.....KOPOK......',
  '...KOPPOKKKK.KOPOK......',
  '...KOOOOOOOWWKOOOK......',
  '...KOOOOOOWWWWOOOK......',
  '....KOOOOOWWKWOOOK......',
  '....KOWOKOWWWOKOWOK.....',
  '....KOOKKOWWWOKKOOK.....',
  '....KOOOOWWWWWKKKK......',
  '....KOOOOWWWWKKWWK......',
  '...KWWWWWWWWWKKPPWK.....',
  '.KKKWWWWWWWWWWWWWWK.....',
  'KOLOKWWWWWWWWWWWWK......',
  'KOOOKWWWWWWWWWWWK.......',
  'KDOOOWWWWWWWWWWOK.......',
  'KOOOOWWWWWWWWWOK........',
  '.KDOOOWWWWWWWOK.........',
  '.KDOOWWW..KWWOK.........',
  '.KWWKWWK..KWWK..........',
  '.KWWKWWK..KWWK..........',
  '.KKKKKK...KKKK..........',
];

const CORGI_SIDE_RIGHT = [
  '...............KKK....KKK.....',
  '..............KOOOK..KOOOK....',
  '..............KOPOK..KOPOK....',
  '..............KOPPOKKKOOOK....',
  '..KKK.........KOOOWWOOOOOK....',
  '.KOOOKKKKKKKKKKOOOWWKWKOOK....',
  'KLOOOOOOOOOOOOKOOOWWKKKOOKKK..',
  'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
  'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
  'KOOOOOOOOOOOOOOOWWWWWKKKKWWK..',
  'KDOOOOOOWWWOOOOOWWWWKPPWWK....',
  '.KDOOOOWWWWWOOOOWWWWWKKKK.....',
  '.KWWOWWWWWWWWWWWWWWWWK........',
  '..KWWOWWWWWWWWWWWWWWWK........',
  '..KWWKWWKKWWK...KWWKWWK.......',
  '..KWWKWWK.KKK...KWWKWWK.......',
  '..KKKKKKK.......KKKKKKK.......',
];

// 27x19 Run Cycle (at 1x on 195x422 = ~1/7 screen width! Exaggerated cute butt wiggle)
const CORGI_RUN_0 = [  // Gallop stretch: front paws forward, hind paws back, butt UP
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..............KOPOK..KOPOK....',
    '..............KOPPOKKKOOOK....',
    '..KKK.........KOOOWWOOOOOK....',
    '.KOLOKKKKKKKKKKOOOWWKWKOOK....',
    'KLOOOOOOOOOOOOKOOOWWKKKOOKKK..',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWKKKKWWK..',
    'KWOOOOOWWWWWOOOOWWWWKPPWWK....',
    'KWWOOOWWWWWWWOOOWWWWWKKKK.....',
    '.KWWOWWWWWWWWWWWWWWWWK........',
    '.KDDOWWWWWWWWWWWWWWWK.........',
    '..KDDWWKKKKKK...KWWKWK........',
    '.KWWWK...........KWWKWK.......',
    '.KWWK.............KWWK........',
    '.KKKK.............KKKK........',
    '..............................',
];

const CORGI_RUN_1 = [  // Contact / Squish: butt drops DOWN & puffs out
    '..............................',
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..............KOPOK..KOPOK....',
    '..............KOPPOKKKOOOK....',
    '..............KOOOWWOOOOOK....',
    '..KKKKKKKKK...KOOOWWKWKOOK....',
    '.KOOOOOOOOOKKKKOOOWWKKKOOKKK..',
    'KLOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWKKKKWWK..',
    'KDOOOOOOWWWOOOOOWWWWKPPWWK....',
    '.KDOOOOWWWWWOOOOWWWWWKKKK.....',
    '..KWWOWWWWWWWWWWWWWWWK........',
    '...KWWKWWKKKKK..KWWKWWK.......',
    '...KWWKWWK......KWWKWWK.......',
    '...KKKKKKK......KKKKKKK.......',
    '..............................',
];

const CORGI_RUN_2 = [  // Wiggle Peak: fluffy butt bounces HIGH w/ white pants & bobtail
    '..KKK.........................',
    '.KOLOK.........KKK....KKK.....',
    'KLOOOOKKKKK...KOOOK..KOOOK....',
    'KOOOOOOOOOOKKKKOPOK..KOPOK....',
    'KOOOOOOOOOOOOOKOPPOKKKOOOK....',
    'KOOOOOOOOOOOOOKOOOWWOOOOOK....',
    'KWOOOOOWWWWOOOKOOOWWKWKOOK....',
    'KWWOOOWWWWWWWOKOOOWWKKKOOKKK..',
    '.KWWOWWWWWWWWWWOWWWWWWWWWWKKK.',
    '..KDDOWWWWWWWWWWWWWWWWWWWWKKK.',
    '...KDDOWWWWWWWWOWWWWWKKKKWWK..',
    '....KKWWKKKKWWWWWWWWKPPWWK....',
    '.....KWWK...KWWKWWWWWKKKK.....',
    '....KWWK....KWWKKWWKWK........',
    '....KKKK....KKKK.KWWK.........',
    '.................KKKK.........',
    '..............................',
    '..............................',
];

const CORGI_RUN_3 = [  // Push-off: hind paws push, butt settles low & tail drops
    '..............................',
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..............KOPOK..KOPOK....',
    '..............KOPPOKKKOOOK....',
    '..............KOOOWWOOOOOK....',
    '..KKK.........KOOOWWKWKOOK....',
    'KKOOOKKKKKKKKKKOOOWWKKKOOKKK..',
    'KLOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOWWWOOOOOWWWWWKKKKWWK..',
    '.KDOOOOWWWWWOOOOWWWWKPPWWK....',
    '.KDOOOWWWWWWWWWWWWWWWKKKK.....',
    '..KWWOWWWWWWWWWWWWWWWK........',
    '..KWWKWWKKKKKKKWWKWWK.........',
    '..KWWK.KK..KWWK.KWWKWK........',
    '..KKKK.....KKKK..KKKK.........',
    '..............................',
];


const CORGI_RUN_4 = [  // Airborne suspension: body 1px up, ears perked, joyful gallop
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..KKK.........KOPOK..KOPOK....',
    '.KOLOK........KOPPOKKKOOOK....',
    'KLOOOOKKKKKKKKKOOOWWOOOOOK....',
    'KOOOOOOOOOOOOOKOOOWWKWKOOK....',
    'KOOOOOOOOOOOOOKOOOWWKKKOOKKK..',
    'KWOOOOWWWWWOOOOOWWWWWWWWWWKKK.',
    'KWWOOOWWWWWWWOOOWWWWWWWWWWKKK.',
    '.KWWOWWWWWWWWWWWWWWWWKKKKWWK..',
    '..KDDOWWWWWWWWWWWWWWWKPPWK....',
    '...KDDWWKKKKKWWWWWWWWKKKK.....',
    '..KWWWK......KWWKWWKWWK.......',
    '..KWWK.......KKKK.KWWK........',
    '..KKKK............KKKK........',
    '..............................',
    '..............................',
    '..............................',
];

const CORGI_RUN_5 = [  // Landing reach: front legs reach forward, hind legs gather
    '..............................',
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..............KOPOK..KOPOK....',
    '...KKK........KOPPOKKKOOOK....',
    '.KKOLOKKKKKKK.KOOOWWOOOOOK....',
    'KLOOOOOOOOOOOKKOOOWWKWKOOK....',
    'KOOOOOOOOOOOOOKOOOWWKKKOOKKK..',
    'KOOOOOWWWWWOOOOOWWWWWWWWWWKKK.',
    'KDOOOWWWWWWWWOOOWWWWWWWWWWKKK.',
    '.KDOOWWWWWWWWWWOWWWWWKKKKWWK..',
    '..KWWOWWWWWWWWWWWWWWWKPPWK....',
    '...KWWKWWKKKKKWWWWWWWKKKK.....',
    '...KWWKWWK...KWWKWWKWWK.......',
    '...KKKKKKK...KKKK.KWWK........',
    '..................KKKK........',
    '..............................',
    '..............................',
];

const CORGI_CROUCH = [  // Ready-to-sprint crouch
    '..............................',
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..KKK.........KOPOK..KOPOK....',
    '.KOLOKKKKKK...KOPPOKKKOOOK....',
    'KLOOOOOOOOOKKKKOOOWWOOOOOK....',
    'KOOOOOOOOOOOOOKOOOWWKWKOOK....',
    'KOOOOOWWWWOOOOKOOOWWKKKOOKKK..',
    'KDOOOWWWWWWWWOOOWWWWWWWWWWKKK.',
    '.KDOOWWWWWWWWWWOWWWWWWWWWWKKK.',
    '..KWWOWWWWWWWWWWWWWWWKKKKWWK..',
    '..KWWKWWKKKKKWWWWWWWKPPWWK....',
    '..KKKKKK.....KWWKWWKWWKK......',
    '.............KKKK.KKKK........',
];

const CORGI_JUMP = [  // Joyful leap
    '...............KKK....KKK.....',
    '..............KOOOK..KOOOK....',
    '..............KOPOK..KOPOK....',
    '..............KOPPOKKKOOOK....',
    '..KKK.........KOOOWWOOOOOK....',
    '.KOLOKKKKKKKKKKOOOWWKWKOOK....',
    'KLOOOOOOOOOOOOKOOOWWKKKOOKKK..',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOOOOOOOOOOOWWWWWWWWWWKKK.',
    'KOOOOOWWWWWOOOOOWWWWWKKKKWWK..',
    '.KDOOWWWWWWWWOOOWWWWKPPWWK....',
    '.KWWOWWWKKKKKWWWWWWWWKKKK.....',
    'KWWK.KK......KKWWKWWKWWK......',
    'KKKK...........KKKK.KWWK......',
    '....................KKKK......',
];

const CORGI_SLEEP = [  // Cozy sleeping sploot (36x13)
    '....................................',
    '....KKK................KKK..........',
    '..KKOLOKK.............KOOOK.........',
    '.KLOOOOOOKKKKKK.......KOPOK..KKK....',
    'KOOOOOOOOOOOOOOKKKKKKKKOOOK.KOOOK...',
    'KOOOOOOOOOOOOOOOOOOOOOODODOKKOOOK...',
    'KOOOOOOOOOOOOOOOOOOOOOOOOWWOOOOOK...',
    'KDOOOOOOWWWOOOOOOOOOOOOOOWWKKKOOOKK.',
    '.KDOOOOWWWWWOOOOOOWWWWWWWWWWWWWWWKK.',
    '.KWWOWWWWWWWWWWWWWWWWWWWWWWWWWWWKK..',
    'KWWKWWWWWWWWWWWWWWWWWWWWWWWWWWKKKK..',
    'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK....',
];

const DOG_BOWL = [
  '..KKKKKKKKKKKK..',
  '.KBBBBBBBBBBBBK.',
  '.KAKBBBBBBBBKAK.',
  'KAAKKKKKKKKKKAAK',
  'KAAWWWWWWWWWWAAK',
  'KAAAAAAAAAAAAAAK',
  'KAAWWWWAAAAAAWWK',
  '.KKKKKKKKKKKKKK.',
  '................',
];

const SANTA_HAT = [
  '...KKKK...',
  '..KRRRRK..',
  '.KRRRRHHKW',
  'KRRRRRHKWW',
  'KWWWWWWKK.',
  '.KKKKKKK..',
];

const PIXEL_Z_BIG = [
  'KKKKKKK',
  'KYYYYYK',
  'KKKKYYK',
  '..KYYK.',
  '.KYYK..',
  'KYYKKKK',
  'KYYYYYK',
  'KKKKKKK',
];

const PIXEL_Z_SMALL = [
  'KKKKKK',
  'KWWWWK',
  'KKKWWK',
  '.KWWK.',
  'KWWKKK',
  'KWWWWK',
  'KKKKKK',
];

// ============================================================
// OBSTACLES (1x clean Chrome-dino proportions)
// ============================================================

const OBSTACLE_COLORS = {
  '.': null,
  'K': '#140C1C',
  'D': '#2E1E45',
  'B': '#4A3A5C',
  'L': '#7A62A0',
  'Y': '#FFD100',
  'M': '#FF9E1B',
  'R': '#E62E4D',
  'T': '#DCE4EE',
  'I': '#9BA8B8',
  'W': '#FFF9F2',
  'A': '#FF4A8D',
  'C': '#2FD6C8',
  'U': '#8FF5EA',
  'N': '#118C92',
  'X': '#0A5A66',
  'P': '#FFB3C6',
  'H': '#A81732',
  'O': '#F78C26',
  'F': '#C9A227',
  'Z': '#1B8F9A',
};

// Small hookah: 19x29 - ink outline, violet body, gold bands, teal glass flask with glare
const OBSTACLE_HOOKAH = [
  '......KKKKKKKKK....',
  '.....KMYMRMYMRMK...',
  '......KDLDDDDDK....',
  '......KDLDDDDDK....',
  '....KKKKDDDDDKKKK..',
  '...KYYYYYYYYYYYYYK.',
  '....KFFFFFFFFFFFK..',
  '.....KKKKLDDKKKK...',
  '........KLDDK......',
  '...KKKKKKLDDK......',
  '..KLLLLLYYYYYK.....',
  '.KLBBBBBFFFFFK.....',
  '.KLBKKKKKLDDK......',
  '.KLBK...KLDDK......',
  '.KLBK..KYYYYYK.....',
  '.KLBK..KKLDDKK.....',
  '.KLBK.KFFFFFFFK....',
  '.KLBK..KYYYYYKK....',
  '.KLBK.KCWCCCCCNK...',
  '.KLBKKCWCCCCCCCNK..',
  '.KLBKCCWCCCCCCCCNK.',
  '.KLBCCCUCCCCCCCCCNK',
  '.KLBZZZZZZZZZZZZZZK',
  '.KLBNNNNNNNNNNNNNNK',
  'KBBBNNNNNNNNUNNNNNK',
  'KYYBKNNNNNNNNNUNNK.',
  'KYYK.KXXXXXXXXXXK..',
  '.KK...KFFFFFFFFK...',
  '.......KKKKKKKK....',
];

// BIG hookah: 37x72 - needs a double jump
const OBSTACLE_HOOKAH_BIG = [
  '..............KKKKKKKKKKKKKKK........',
  '.............KMYMRMYMRMYMRMYMK.......',
  '..............KDLDDDDDDDDDDDK........',
  '..............KDLDBDDBDDBDDDK........',
  '..............KFFFFFFFFFFFFFK........',
  '..............KDLDDDDDDDDDDDK........',
  '..............KDLDDDDDDDDDDDK........',
  '...............KLDDDDDDDDDDK.........',
  '...............KDDDDDDDDDDDK.........',
  '................KDDDDDDDDDK..........',
  '..........KKKKKKKYYYYYYYYYKKKKKKK....',
  '.........KYYYYYYYYYYYYYYYYYYYYYYYK...',
  '..........KFFFFFFFFFFFFFFFFFFFFFK....',
  '...........KKKKDDDDDDDDDDDDDKKKK.....',
  '...............KKKKLDDDBKKKK.........',
  '..................KLDDDBK............',
  '..................KLDDDBK............',
  '.................KKLDDDBKK...........',
  '................KYYYYYYYYYK..........',
  '................KFFFFFFFFFK..........',
  '.................KYYYYYYYK...........',
  '..................KLDDDBK............',
  '..................KLDDDBK............',
  '..................KLDDDBK............',
  '..................KLDDDBK............',
  '.................KKLDDDBKK...........',
  '................KYYYYYYYYYK..........',
  '................KFFFFFFFFFK..........',
  '.................KYYYYYYYK...........',
  '....KKKKKKKKKKKKKKKLDDDBKK...........',
  '...KLLLLLLLLLLLLLLDDDDDDDBK..........',
  '..KLBBBBBBBBBBBBBLDDDDDDDBK..........',
  '..KLBBBBBBBBBBBBBLDDDDDDDBK..........',
  '..KLBBKKKKKKKKKKKLDDDDDDDBKK.........',
  '..KLBBK.......KFFFFFFFFFFFFFK........',
  '..KLBBK........KLDDDDYDDDDBK.........',
  '..KLBBK........KLDDDYDYDDDBK.........',
  '..KLBBK........KLDDDDYDDDDBK.........',
  '..KLBBK........KLDDDDDDDDDBK.........',
  '..KLBBK........KLDDDDDDDDDBK.........',
  '..KLBBK........KLDDDDYDDDDBK.........',
  '..KLBBK........KLDDDYDYDDDBK.........',
  '..KLBBK........KLDDDDYDDDDBK.........',
  '..KLBBK........KLDDDDDDDDDBK.........',
  '..KLBBK........KLDDDDDDDDDBK.........',
  '..KLBBK.......KYYYYYYYYYYYYYK........',
  '..KLBBK......KFFFFFFFFFFFFFFFK.......',
  '..KLBBK.......KKKKKKKCKKKKKKK........',
  '..KLBBK.......KKCCCCCCCCCCNKK........',
  '..KLBBK.....KKCCCCCCCCCCCCCCNKK......',
  '..KLBBK....KCCWCCCCCCCCCCCCCCCNK.....',
  '..KLBBK...KCCWCCCCCCCCCCCCCCCCCNK....',
  '..KLBBK..KCCWCCCCCCCCCCCCCCCCCCCNK...',
  '..KLBBK..KCCWCCCCCCCCCCCCCCCCCCCNK...',
  '..KLBBK.KCCCWCCCCCCCCCCCCCCCCCCCCNK..',
  '..KLBBK.KCCCUCCCCCCCCCCCCCCCCCCCCNK..',
  '..KLBBKKCCCCCCCCCCCCCCCCCCCCCCCCCCNK.',
  '..KLBBKKZZZZZZZZZZZZZZZZZZZZZZZZZZZK.',
  '..KLBBKKNNNNNNNNNNNNNNNNNNNNNNNNNNNK.',
  '..KLBBKKNNNNNNNNNNNNNNNNNNNNNNNNNNNK.',
  '..KLBBKKNNNNNNNNNNNNNNNNNNNNNNUNNNNK.',
  '..KLBBKKNNNNNNNNNNUNNNNNNNNNNNNNNNNK.',
  '..KLBBK.KNNNNNNNNNNNNNNUNNNNNNNNNNK..',
  '.KBBBBK.KNNNNNNNNNNNNNNNNNNNNUNNNNK..',
  '.KWYYBK..KNNNNNNNNNNUNNNNNNNNNNNNK...',
  '.KYYYBK..KXXXXXXXXXXXXXXXXXUXXXXXK...',
  '.KYYYK....KXXXXXXXXXXXXXXXXXXXXXK....',
  '..KKK......KXXXXXXXXXXXXXXXXXXXK.....',
  '............KKXXXXXXXXXXXXXXXKK......',
  '.............KKKXXXXXXXXXXXKKK.......',
  '............KFFFFFFFFFFFFFFFFFK......',
  '.............KKKKKKKKKKKKKKKKK.......',
];

// Shila-vilka: a steel fork with exactly THREE prongs
const OBSTACLE_SHILAVILKI = [
  '.KK....KK....KK.',
  'KWIK..KWIK..KWIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIK..KTIK..KTIK',
  'KTIKKKKTIKKKKTIK',
  'KWWWWWWWWWWWWWWK',
  'KTTTTTTTTTTTTTTK',
  'KIIIIIIIIIIIIIIK',
  '.KKKKTTIIIIKKKK.',
  '....KTTIIIIK....',
  '.....KYMMOK.....',
  '.....KYMMOK.....',
  '.....KAAAAK.....',
  '.....KYMMOK.....',
  '.....KYMMOK.....',
  '.....KYMMOK.....',
  '.....KAAAAK.....',
  '.....KYMMOK.....',
  '.....KYMMOK.....',
  '.....KYMMOK.....',
  '....KKYMMOKK....',
  '...KDDDDDDDDK...',
  '....KKKKKKKK....',
];

const OBSTACLE_COALS_A = [
  '.......KKKKKK...........',
  '......KKVVVVKK..........',
  '.....KKVYYRRVKK..KKKK...',
  '...KKKKKRMYYRKKKKKVVKK..',
  '..KKVVVKKRRRRKVVVKKRRKK.',
  '.KKVRRRVKKKKKKVMRVKKVKK.',
  'KKVMRYYMVVVVVVVRYYMVKVKK',
  'KKVRMMMMRKKKKKKRMMMVKVKK',
  'KKVKKKKKKVRRRVVKKKKVVVKK',
  'KKKKKKKKVRYYMRVKKKKKKKKK',
  'KKKKKKKKKRRRRRKKKKKKKKKK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
];

const OBSTACLE_COALS_B = [
  '.......KKKKKK...........',
  '......KKVVVVKK..........',
  '.....KKVRRMYYKK..KKKK...',
  '...KKKKKYYMRRKKKKKVVKK..',
  '..KKVVVKKMMRRKVVVKKMMKK.',
  '.KKVMMMVKKKKKKVRYVKKVKK.',
  'KKVRRYMMVVVVVVVMYYMVKVKK',
  'KKVRYYYYRKKKKKKRRRMVKVKK',
  'KKVKKKKKKVMMMVVKKKKVVVKK',
  'KKKKKKKKVMYYRRVKKKKKKKKK',
  'KKKKKKKKKRMMRRKKKKKKKKKK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
];

// ============================================================
// COLLECTIBLE FRUITS (14x16)
// ============================================================

const FRUIT_PINEAPPLE = [
  '......KK......',
  '...KK.KGK.KK..',
  '..KGGKGEGKGGK.',
  '...KGEGGGEGK..',
  '..KKKEGGGEKKK.',
  '.KGGGGGGGGGGGK',
  '..KKKKYYKKKK..',
  '.KYYYYWWYYYYK.',
  'KYYMYYYYYYMYYK',
  'KYMYYMYYMYYMYK',
  'KYYYYMYYMYYYYK',
  'KYMYYMYYMYYMYK',
  'KYYMYYYYYYMYYK',
  '.KYMYYMMYYMYK.',
  '..KYYMMMMYYK..',
  '...KKKKKKKK...',
];

const FRUIT_PEACH = [
  '.......KKKK...',
  '......KGGGEK..',
  '...KKKKGGEK...',
  '..KCCCCKKEK...',
  '.KCCWWCCKCCK..',
  'KCCWYYCCCCAAK.',
  'KCCYYCCCCAAAK.',
  'KCCCCCCCCAAAK.',
  'KCCCCCCCCAAAK.',
  'KCCCCCCCAAAAK.',
  '.KCCCCCCAAAK..',
  '.KCCCCCCAAAK..',
  '..KCCCCAAAK...',
  '...KCCAAAK....',
  '....KKKKK.....',
];

const FRUIT_MANGO = [
  '.......KKKK...',
  '......KGGGEK..',
  '....KKKGGEK...',
  '...KAAAKKK....',
  '..KAAWWAAK....',
  '.KAAAYYMMMK...',
  '.KAAAMMMMMMK..',
  '.KAMMMMMMMMK..',
  '..KMMMMMMMMYK.',
  '..KMMMMMMYYYK.',
  '...KMMMMYYYYK.',
  '....KMMYYYYK..',
  '.....KYYYYK...',
  '......KKKK....',
];

const ICON_HEART_FULL = [
  '.KKK...KKK.',
  'KAAAK.KAAAK',
  'KAWWAKKAAAK',
  'KAWAAAAAAAK',
  'KAAAAAAAAAK',
  '.KAAAAAAAK.',
  '..KAAAAAK..',
  '...KAAAK...',
  '....KAK....',
  '.....K.....',
];

const ICON_HEART_EMPTY = [
  '.KKK...KKK.',
  'KBBBK.KBBBK',
  'KB.BBKBB.BK',
  'KB..BBB..BK',
  'KB.......BK',
  '.KB.....BK.',
  '..KB...BK..',
  '...KB.BK...',
  '....KBK....',
  '.....K.....',
];

// Puffy, charming 8-bit pixel clouds (matching 1_start_screen.png & 6_scale_reference.png!)
const CLOUD_SMALL = [
  '......KKKKK.......',
  '.....KWWWWWK......',
  '..KKKKWWWWWWKKK...',
  '.KWWWWWWWWWWWWWK..',
  'KWWWWWWWWWWWWWWWK.',
  'KWWWQQQQQQQQQWWWWK',
  '.KKKKKKKKKKKKKKKK.',
];

const CLOUD_LARGE = [
  '..........KKKKKK..........',
  '.........KWWWWWWK.........',
  '....KKKKKWWWWWWWWKKKK.....',
  '..KKWWWWWWWWWWWWWWWWWKK...',
  '.KWWWWWWWWWWWWWWWWWWWWWK..',
  'KWWWWWWWQQQQQQQQQQQQWWWWK.',
  'KQQQQQQQQQQQQQQQQQQQQQQQQK',
  '.KKKKKKKKKKKKKKKKKKKKKKKK.',
];

const AMBIENT_COLORS = {
  '.': null,
  'P': '#FF9CC2',
  'C': '#FFCC99',
  'Y': '#FFF0B8',
  'Q': '#FFC2D4',
  'W': '#FFE4EE',
  'B': '#7D3B72',
  'N': '#5B285C',
  'A': '#FF6AA3',
};

// High-altitude soft wisp cloud (muted pastel, borderless for atmospheric depth)
const CLOUD_WISP = [
  '....PPPPPP......',
  '..PPQQQQQQPP....',
  '.PQQWWWWWWQQPP..',
  'PPQQQQQQQQQQQQP.',
];

// Pixel birds / seagulls at 2 parallax depths (muted dusk plum so foreground pops)
const BIRD_FAR_UP = [
  'B...B',
  '.B.B.',
  '..B..',
];
const BIRD_FAR_DOWN = [
  '..B..',
  '.B.B.',
  'B...B',
];

const BIRD_NEAR_UP = [
  'N.....N',
  '.N...N.',
  '..NNN..',
  '...P...',
];
const BIRD_NEAR_GLIDE = [
  '.NN.NN.',
  'N..N..N',
  '...P...',
];
const BIRD_NEAR_DOWN = [
  '..NNN..',
  '.N...N.',
  'N..P..N',
];

// Distant retro blimp & airplane (low-contrast atmospheric silhouettes)
const DISTANT_BLIMP = [
  '..NNNNNNNNNN......',
  '.NPPPPPPPPPPN...N.',
  'NPAAAPAAAPAAAN.NN.',
  'NPPPPPPPPPPPPNNNN.',
  '.NNNNNNNNNNNNN..N.',
  '....N....N........',
];

const DISTANT_PLANE = [
  '......N....',
  'N....NN....',
  'NNNNNNNNNN.',
  '.N...NN....',
];

// 11x10 pixel music-note icon (beamed pair); the "off" version is greyed with a red slash
const ICON_MUSIC = [
  '...WWWWWWW.',
  '...WWWWWWW.',
  '...W.....W.',
  '...W.....W.',
  '...W.....W.',
  '...W.....W.',
  '...W.....W.',
  '.WWW...WWW.',
  'WWWW..WWWW.',
  '.WW....WW..',
];

function bakeMusicIcon(off) {
  const rows = ICON_MUSIC.map(r => r.split(''));
  if (off) {
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < rows[y].length; x++) if (rows[y][x] === 'W') rows[y][x] = 'I';
    }
    for (let i = 0; i < 10; i++) {
      const x = Math.round(i * 10 / 9);
      const y = 9 - i;
      rows[y][x] = 'K';
      rows[y][Math.min(10, x + 1)] = 'R';
      if (x > 0) rows[y][x - 1] = 'K';
    }
  }
  return bakeSprite(rows.map(r => r.join('')));
}


// ---- Feature round 3: bird, slide pose, MUSTHAVE tin trampoline, pickups ----
const CORGI_SLIDE_A = [
  '.................KKKK.KKKK....',
  '..KKK...........KOOOKKOOOOK...',
  '.KOLOKKKKKKKKKKKKOOOOOWWOOOK..',
  'KLOOOOOOOOOOOOOOOOOOWWWWKWOKKK',
  'KOOOOOOOOOOOOOOOOOWWWWWKKKWWKK',
  'KDOOWWWWWWWOOOOOWWWWWWWWWWWKK.',
  '.KDWWWWWWWWWWWWWWWWWWKPPWWK...',
  'KWWKKKKKKKKKKKKKKKKKKKKKKK....',
  'KKK...............KWWKWWK.....',
  '..................KKKKKKKK....',
];
const CORGI_SLIDE_B = [
  '.................KKKK.KKKK....',
  '..KKK...........KOOOKKOOOOK...',
  '.KOLOKKKKKKKKKKKKOOOOOWWOOOK..',
  'KLOOOOOOOOOOOOOOOOOOWWWWKWOKKK',
  'KOOOOOOOOOOOOOOOOOWWWWWKKKWWKK',
  'KDOOWWWWWWWOOOOOWWWWWWWWWWWKK.',
  '.KDWWWWWWWWWWWWWWWWWWKPPWWK...',
  '.KWWKKKKKKKKKKKKKKKKKKKKKK....',
  '..KWWK.............KWWKWWK....',
  '..KKKK.............KKKKKKKK...',
];
const OBSTACLE_BIRD_A = [
  '....KK......KK..',
  '....KWK....KSK..',
  '.....KWK..KSK...',
  '..KKK.KWKKSK....',
  '.KWWWKKWWWWKKK..',
  'KYYKWWWWWWWWWSKK',
  '.KKWWWWWWWWWSKK.',
  '...KKSSSSSKKK...',
  '.....KKKKK......',
];
const OBSTACLE_BIRD_B = [
  '................',
  '................',
  '..KKK...........',
  '.KWWWK..........',
  'KYYKWKKKKKKKKKK.',
  '.KKWWWWWWWWWWSKK',
  '...KWWSWWWWWSKK.',
  '....KSSKKSSSKK..',
  '.....KK..KSK....',
];
// MUSTHAVE tobacco tin used as a trampoline (silver lid, mango label "MH")
const TRAMP_TIN = [
  '..KKKKKKKKKKKKKKKKKKKK..',
  '.KTTWTTTTTTTTTTTTTTTTIK.',
  'KIIIIIIIIIIIIIIIIIIIIIIK',
  'KKKKKKKKKKKKKKKKKKKKKKKK',
  'KMMMMMMMMMMMMMMMMMMMMMMK',
  'KMKMMMKMKMKMMAAAAAAAAMMK',
  'KMKKMKKMKKKMMMMMMMMMMMDK',
  'KMKMKMKMKMKMMAAAAAAAAMDK',
  'KDDDDDDDDDDDDDDDDDDDDDDK',
  '.KKKKKKKKKKKKKKKKKKKKKK.',
];
const PICKUP_COAL = [
  '...KKKKK...',
  '..KVRMRVK..',
  '.KVRYYMRVK.',
  'KVRYWWYMRVK',
  'KVMYYWYYRVK',
  'KVRMYYYMRVK',
  '.KVRRMRRVK.',
  '..KKVVVKK..',
  '....KKK....',
];
const GOLD_COLORS = Object.assign({}, SPRITE_COLORS, {
  'A': '#FFB000', 'M': '#FFD100', 'Y': '#FFF1A0', 'W': '#FFFFFF', 'G': '#FFE45C', 'E': '#C9A227',
});

window.MH_SPRITES = (function () {
  const backRight = bakeSprite(CORGI_BACK_RIGHT);
  const frontRight = bakeSprite(CORGI_FRONT_RIGHT);
  const sideRight = bakeSprite(CORGI_SIDE_RIGHT);

// ============================================================
// NEW YEAR AMBIENT: DETAILED SANTA IN SLEIGH + 2 GALLOPING REINDEER (72x20)
// ============================================================
const SANTA_SLEIGH_COLORS = {
  '.': null,
  'K': '#140C1C', // crisp dark outline
  'R': '#E62E4D', // bright sleigh & Santa red
  'H': '#9E1832', // deep crimson sleigh shade
  'W': '#FFF9F2', // white beard, fur trim, tail tuft
  'P': '#FFCCA8', // Santa peach face
  'Y': '#FFD100', // gold runners, reins, bell, trim
  'M': '#FF9E1B', // amber gold shade
  'B': '#B56B38', // warm tawny reindeer coat
  'D': '#7A3E1A', // dark brown reindeer & antlers
  'C': '#F0CFA8', // cream reindeer belly & gift sack highlight
  'S': '#8C5230', // gift sack brown
  'G': '#3ED568', // green gift box peek
  'Q': '#4CE6FF', // cyan gift box peek
  'N': '#FF2244', // glowing Rudolph red nose
};

const SANTA_SLEIGH = [
  '............................................K..K..................K..K..',
  '.............KKKK..........................KDKDK.................KDKDK..',
  '............KRRRRKW.........................KDK...................KDK...',
  '...........KRRRRRWWK.......................KKDKK.................KKDKK..',
  '..........KWWWWWWWWK......................KBBBBBK...............KBBBBBK.',
  '....KKKK..KWWPPKPPWK......................KBBKBBBK..............KBBKBBBN',
  '...KSSGGK.KWWPPPPPWK.....................KBBBBBBK..............KBBBBBBK.',
  '..KSSSQQKKKWWWWWWWWK.....................KBBKRRK...............KBBKRRK..',
  '..KSSSSSSKKKWWWWWWKK....................KBBBBYK...............KBBBBYK...',
  '.KKSSSSSSKRRRRRRRRRK...................KBBBBBKK..............KBBBBBKK...',
  'KRRKSSSSKRRRRRRRRRRYK.................KBBBBBBK..............KBBBBBBK....',
  'KRRRKSSKRRRRRRRRRRYKYYYYYYYYYYYYYYYYYKBBBBBBBBKYYYYYYYYYYYYKBBBBBBBBK...',
  'KRRRRKKRRRRRRRRRRRK..Y..............KBBBBBBBBBBK..........KBBBBBBBBBBK..',
  '.KRRRRRRRRRRRRRRRKH..Y.............KWBBBBBBBBBCCK........KWBBBBBBBBBCCK.',
  '..KRRRRRRRRRRRRRKH...Y.............KKBBBBBBBBCCK.........KKBBBBBBBBCCK..',
  '...KHHHHHHHHHHHHK...Y...............KBBK....KBBK..........KBBK....KBBK..',
  '....KKKKKKKKKKKK...Y...............KBBK......KBBK........KBBK......KBBK.',
  '.....Y........Y...Y...............KDDK........KDDK......KDDK........KDDK',
  '..YYYYYYYYYYYYYYYY...............KKK...........KKK.....KKK...........KKK',
  '.YY.....................................................................',
];

// ============================================================
// CUSTOM 16x16 PIXEL-ART ICONS FOR ADVENT CALENDAR & MENU BUTTON (ZERO EMOJIS!)
// ============================================================
const ADV_ICON_COLORS = {
  '.': null,
  'K': '#140C1C',
  'W': '#FFF9F2',
  'Y': '#FFD100',
  'M': '#FF9E1B',
  'O': '#F78C26',
  'R': '#FF4A8D',
  'D': '#C82868',
  'E': '#E62E4D',
  'C': '#5CEEFF',
  'B': '#209CEE',
  'T': '#DCE8F5',
  'G': '#3ED568',
  'F': '#1F8F45',
  'P': '#9B6BD6',
  'V': '#4A2B72',
};

const ADV_ICON_SHIELD = [
  '.....KKKKKK.....',
  '...KKCCCCCCKK...',
  '..KCCWWWWWWCCK..',
  '.KCWWCCCCCCBBCK.',
  '.KCWCCBBBBCCBBK.',
  '.KCWCBBWWBBCBBK.',
  '.KCWCBWWWWBCBBK.',
  '.KCWCCBBBBCCBBK.',
  '..KCCBBBBBBCCK..',
  '..KCCBBBBBBCCK..',
  '...KCCBBBBCCK...',
  '....KCCBBCCK....',
  '.....KCCCCK.....',
  '......KCCK......',
  '.......KK.......',
  '................',
];

const ADV_ICON_SKIN_SANTA = [
  '......KKKK......',
  '....KKEEEEKK....',
  '...KEEEEEEEDKW..',
  '..KEEEEEEEEDKWW.',
  '..KWWWWWWWWWWKK.',
  '..KWWOOOOOOWWK..',
  '..KOOWKOOWKOOK..',
  '..KOOKKOOKKOOK..',
  '..KOOOWKKWOOOK..',
  '..KWWWWKKWWWWK..',
  '...KWWKWWKWWK...',
  '...KWWKKKKWWK...',
  '....KWWWWWWK....',
  '.....KKKKKK.....',
  '................',
  '................',
];

const ADV_ICON_SKIN_NY = [
  '................',
  '...KKK....KKK...',
  '..KGGGK..KGGGK..',
  '..KGGGGKKGGGGK..',
  '...KKGGYYGGKK...',
  '.KKKKKKYYKKKKKK.',
  '.KPPPPPYYPPPPPK.',
  '.KPPPPPYYPPPPPK.',
  '.KKKKKKYYKKKKKK.',
  '..KPPPPYYPPPVK..',
  '..KPPPPYYPPPVK..',
  '..KPPPPYYPPPVK..',
  '..KPPPPYYPPPVK..',
  '..KVVVVYYVVVVK..',
  '..KKKKKKKKKKKK..',
  '................',
];

const ADV_ICON_SKIN_DINO = [
  '.....KK.KK......',
  '....KYYKYYK.....',
  '...KGGGGGGGK....',
  '..KGGGGGGGGGK...',
  '.KYYGGGGGGGGGK..',
  '..KGGGKWWGGGGK..',
  '..KGGGKWKGGGGK..',
  '.KYYGGGGGGGGGK..',
  '..KGGGGGGGGGGK..',
  '..KGGWWWWWWWWK..',
  '...KGGFFFFFFK...',
  '...KGGGGGGGGK...',
  '....KFFKKFFK....',
  '....KKK..KKK....',
  '................',
  '................',
];

const ADV_ICON_SCORE = [
  '.......KK.......',
  '......KYYK......',
  '......KYYK......',
  '.....KWWYYK.....',
  '.KKKKWWYYYYKKKK.',
  'KWWYYYYYYYYYYYYK',
  '.KYYYYYYYYYYMMK.',
  '..KYYYYYYYYMMK..',
  '...KYYYYYYMMK...',
  '...KYYYYYYMMK...',
  '..KYYYYKKYYMMK..',
  '..KYYYK..KYMMK..',
  '.KYYKK....KKMMK.',
  '.KKK........KKK.',
  '................',
  '................',
];

const ADV_ICON_LIVES = [
  '................',
  '..KKKK....KKKK..',
  '.KRRRRK..KRRRRK.',
  'KRWWRRRKKRRRRRRK',
  'KRWRRRRRRRRRRRDK',
  'KRRRRRRRRRRRRDDK',
  'KRRRRRRRRRRRRDDK',
  '.KRRRRRRRRRRDDK.',
  '..KRRRRRRRRDDK..',
  '...KRRRRRRDDK...',
  '....KRRRRDDK....',
  '.....KRRDDK.....',
  '......KDDK......',
  '.......KK.......',
  '................',
  '................',
];

const ADV_ICON_VIP = [
  '................',
  '................',
  '.KK....KK....KK.',
  'KYYK..KWWK..KYYK',
  'KYYK..KYYK..KYYK',
  'KYYYKKYYYYKKYYYK',
  'KYYYYYYYYYYYYYYK',
  'KYYCYYYRRYCYYYYK',
  'KYYYYYYYYYYYYYYK',
  'KMMMMMMMMMMMMMMK',
  '.KYYYYYYYYYYYYK.',
  '.KMMMMMMMMMMMMK.',
  '..KKKKKKKKKKKK..',
  '................',
  '................',
  '................',
];

const ADV_ICON_X2 = [
  '................',
  '........KKKKK...',
  '.......KYYYYK...',
  '......KWWYYK....',
  '.....KWWYYK.....',
  '....KYYYYKKKK...',
  '...KYYYYYYYYYK..',
  '...KKKKKKKKYYK..',
  '........KYYYK...',
  '.......KYYMK....',
  '......KYYMK.....',
  '.....KYYMK......',
  '....KYYMK.......',
  '....KKKK........',
  '................',
  '................',
];

const ADV_ICON_MYSTERY = [
  '...KKK....KKK...',
  '..KYYYK..KYYYK..',
  '..KYWWKKKKWWYK..',
  '...KKYYYYYYKK...',
  '.KKKKKKKKKKKKKK.',
  '.KRRRRKYYKRRRRK.',
  '.KRRRRKYYKRRRRK.',
  '.KKKKKKKKKKKKKK.',
  '..KRRRKYYKRRDK..',
  '..KRRRKYYKRRDK..',
  '..KRRRKYYKRRDK..',
  '..KRRRKYYKRRDK..',
  '..KDDDKMMKDDDK..',
  '..KKKKKKKKKKKK..',
  '................',
  '................',
];

const ADV_ICON_LOCK = [
  '.....KKKKKK.....',
  '....KPPPPPPK....',
  '...KPPKKKKPPK...',
  '...KPK....KPK...',
  '...KPK....KPK...',
  '..KKKKKKKKKKKK..',
  '..KVVVVVVVVVVK..',
  '..KVVVVYYVVVVK..',
  '..KVVVYYYYVVVK..',
  '..KVVVVYYVVVVK..',
  '..KVVVVYYVVVVK..',
  '..KVVVVVVVVVVK..',
  '..KKKKKKKKKKKK..',
  '................',
  '................',
  '................',
];

const ADV_ICON_CHECK = [
  '................',
  '................',
  '............KK..',
  '...........KGGK.',
  '..........KGGGK.',
  '.........KGGGFK.',
  '..KK....KGGGFK..',
  '.KGGK..KGGGFK...',
  '.KGGGK.KGGFK....',
  '..KGGGKGGFK.....',
  '...KGGGGFK......',
  '....KGGFK.......',
  '.....KFK........',
  '......K.........',
  '................',
  '................',
];

const ADV_ICON_GIFT_BTN = [
  '..KKK..KKK..',
  '.KYYK..KYYK.',
  '..KKYYYYKK..',
  'KKKKKKKKKKKK',
  'KRRRKYYKRRRK',
  'KKKKKKKKKKKK',
  '.KRRKYYKRDK.',
  '.KRRKYYKRDK.',
  '.KRRKYYKRDK.',
  '.KDDKMMKDDK.',
  '.KKKKKKKKKK.',
  '............',
];

// ============================================================
// NEW YEAR & DINO CORGI SKINS (Headgear + Pixel-Exact Body Baker)
// ============================================================
const SKIN_COLORS = Object.assign({}, SPRITE_COLORS, {
  'N': '#8B4513', // antler brown
  'n': '#5C2C0C', // dark antler brown
  'F': '#146E36', // deep tree green
  'f': '#0D4A24', // dark pine
  'C': '#4CE6FF', // cyan ornament
  'X': '#2A1F33', // dark belt / hat highlight
  'Z': '#FF7A1A', // carrot nose orange
});

const SKIN_ANTLERS = [
  '.K...K.....K...K.',
  'KNK.KNK...KNK.KNK',
  '.KNKNK.....KNKNK.',
  '..KNK.......KNK..',
  '..KnnK.....KnnK..',
  '...KK.......KK...',
];

const SKIN_TREE_STAR = [
  '....K....',
  '...KYK...',
  '.KKYWYKK.',
  'KYYWYYYK.',
  '.KKYYYKK.',
  '..KYKYK..',
  '..K...K..',
];

const SKIN_TOP_HAT = [
  '...KKKKKK...',
  '..KXKKKKXK..',
  '..KXKKKKXK..',
  '..KRRRRRRK..',
  'KKKKKKKKKKKK',
  '.KKKKKKKKKK.',
];

const SKIN_SWEATER_HAT = [
  '....KKKK....',
  '...KRRRRK...',
  '..KRRRRHHKW.',
  '.KRRRRRHKWW.',
  '.KWWWWWWKK..',
  '..KKKKKKK...',
];

// Explicit anatomy for every corgi frame. Coordinates refer to the original sprite matrix.
// body rows are inclusive spans; tails and paws outside these spans retain their natural fur.
const CORGI_ANATOMY = (() => {
  const map = new Map();
  function add(rows, view, hx, crown, nose, top, bottom, left, right, options = {}) {
    const spans = {};
    for (let y = top; y <= bottom; y++) spans[y] = [left, right];
    if (options.extra) Object.assign(spans, options.extra);
    map.set(rows, {
      view, hx, crown, nose, spans,
      exclude: options.exclude || [],
      hoodLeft: options.hoodLeft ?? (hx - 9),
      hoodBottom: options.hoodBottom ?? (crown + 2),
    });
  }

  for (const rows of [CORGI_HERO, CORGI_HERO_WAG, CORGI_HERO_BLINK, CORGI_HERO_YAWN]) {
    const wag = rows === CORGI_HERO_WAG;
    add(rows, 'hero', 18, 5, [18, 9], 12, 18, 3, 11, {
      hoodLeft: 11,
      hoodBottom: 6,
      exclude: wag
        ? [[0, 4, 0, 13]]
        : [[0, 3, 0, 14]],
      // Cover the chest beneath the chin so the costume continues across the torso.
      extra: {
        15: [3, 23],
        16: [3, 23],
        17: [3, 22],
        18: [3, 21],
      },
    });
  }

  add(CORGI_FRONT, 'front', 10, 5, [10, 9], 14, 20, 0, 23, {
    hoodLeft: 0, hoodBottom: 6,
    exclude: [[0, 2, 16, 19]],
  });
  add(CORGI_BACK_A, 'back', 10, 5, null, 9, 18, 0, 21, {
    hoodLeft: 0, hoodBottom: 9,
    exclude: [[10, 12, 10, 10], [9, 13, 11, 12], [9, 12, 13, 13], [10, 11, 14, 14]],
  });
  add(CORGI_BACK_B, 'back', 10, 5, null, 9, 18, 0, 21, {
    hoodLeft: 0, hoodBottom: 9,
    exclude: [[9, 11, 10, 10], [8, 12, 11, 12], [8, 11, 13, 13], [9, 10, 14, 14]],
  });
  add(CORGI_FRONT_RIGHT, 'front', 10, 5, [14, 9], 13, 17, 0, 19, {
    hoodLeft: 2, hoodBottom: 7,
    exclude: [[0, 4, 11, 15]],
  });
  add(CORGI_BACK_RIGHT,
    'back', 11, 5, null, 9, 17, 0, 19, {
      hoodLeft: 3, hoodBottom: 9,
      exclude: [[0, 4, 11, 14]],
    });

  add(CORGI_SIDE_RIGHT, 'side', 20, 4, [26, 7], 6, 13, 4, 14);
  add(CORGI_RUN_0, 'side', 20, 4, [26, 7], 6, 13, 4, 14);
  add(CORGI_RUN_1, 'side', 20, 5, [26, 8], 7, 13, 4, 14);
  add(CORGI_RUN_2, 'side', 20, 5, [26, 8], 3, 11, 4, 14);
  add(CORGI_RUN_3, 'side', 20, 5, [26, 8], 8, 13, 4, 14);
  add(CORGI_RUN_4, 'side', 20, 4, [26, 7], 5, 11, 4, 14);
  add(CORGI_RUN_5, 'side', 20, 5, [26, 8], 6, 11, 4, 14);
  add(CORGI_CROUCH, 'side', 20, 5, [26, 8], 5, 11, 4, 14);
  add(CORGI_JUMP, 'side', 20, 4, [26, 7], 6, 11, 4, 14);
  add(CORGI_SLEEP, 'side', 28, 6, [32, 8], 4, 9, 4, 22, {
    hoodLeft: 23, hoodBottom: 7,
  });
  add(CORGI_SLIDE_A, 'side', 21, 2, [27, 3], 3, 6, 3, 17, {
    hoodLeft: 16, hoodBottom: 2,
  });
  add(CORGI_SLIDE_B, 'side', 21, 2, [27, 3], 3, 6, 3, 17, {
    hoodLeft: 16, hoodBottom: 2,
  });
  return map;
})();

const POSE_HEADWEAR = {
  cap: [
    '...KKKKK...',
    '..KRRRRRKK.',
    '.KRRRRRRRW.',
    '.KRRRRRRHWW',
    'KWWWWWWWWK.',
    '.KKKKKKKK..',
  ],
  santa: [
    '...KKKKK...',
    '..KRRRRRKK.',
    '.KRRRRRRRW.',
    '.KRRRRRRHWW',
    'KWWWWWWWWK.',
    '.KKKKKKKK..',
  ],
  sweater: [
    '....KWK....',
    '...KWWWK...',
    '..KRRRRRK..',
    '.KRRWRRRRK.',
    '.KRRRRWRRK.',
    'KWWWWWWWWWK',
    '.KKKKKKKKK.',
  ],
  snowman: [
    '..KKKKKKK..',
    '..KXKKKXK..',
    '..KXKKKXK..',
    '..KRRRRRK..',
    'KKKKKKKKKKK',
    '.KKKKKKKKK.',
  ],
  tree: [
    '...K...',
    '..KYK..',
    'KKYYWKK',
    'KYYYYYK',
    '.KYYYK.',
    '.KYKYK.',
    '..K.K..',
  ],
  reindeer: [
    '.K..K...K..K.',
    'KNKNK...KNKNK',
    '.KNNK...KNNK.',
    '..KNK...KNK..',
    '..KNK...KNK..',
    '..KNKKKKKNK..',
  ],
};

// Use the existing base art palette, extended with snowman highlights.
const POSE_HAT_COLORS = Object.assign({}, SKIN_COLORS, { X: '#4A3A5C', N: '#C9823E' });

const TINT_SNOW = '#E8D6D8';

function bakeCorgiSkin(rows, skinKey, poseType) {
  if (skinKey === 'default' || skinKey === 'cap') return bakeSprite(rows);
  const a = CORGI_ANATOMY.get(rows);
  if (!a) return bakeSprite(rows);

  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const padL = 4, padT = 7, padR = 4;
  const c = document.createElement('canvas');
  c.width = w + padL + padR;
  c.height = h + padT;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const at = (x, y) => (rows[y] && rows[y][x]) || '.';
  const fur = (x, y) => 'ODLWS'.includes(at(x, y)) && at(x, y) !== '.';
  const excluded = (x, y) => a.exclude.some(([x0, x1, y0, y1]) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const isBody = (x, y) => {
    const span = a.spans[y];
    return !!span && x >= span[0] && x <= span[1] && fur(x, y) && !excluded(x, y);
  };
  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + padL, y + padT, 1, 1);
  };
  const inside = (x, y, color) => {
    if (isBody(x, y)) px(x, y, color);
  };

  const K = '#140C1C', W = '#FFF9F2', R = '#E62E4D', H = '#A81732';
  const G = '#3ED568', E = '#1F8F45', F = '#146E36', Y = '#FFD100';

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = at(x, y);
      if (ch !== '.') px(x, y, SKIN_COLORS[ch]);
    }
  }

  const body = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (isBody(x, y)) body.push([x, y]);
  }
  const ys = [...new Set(body.map(p => p[1]))];
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const frontal = a.view === 'front' || a.view === 'back';
  const centerY = Math.floor((top + bottom) / 2);
  const rowSpan = y => {
    const xs = body.filter(p => p[1] === y).map(p => p[0]);
    return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, -1];
  };

  // Each costume replaces fur only within the torso of this particular pose.
  for (const [x, y] of body) {
    const [l, r] = rowSpan(y);
    const shade = at(x, y) === 'D' || x === r;
    let col = null;
    if (skinKey === 'santa') {
      col = shade ? H : R;
      if (frontal) {
        if (y === top || y === bottom) col = W;
        else if (y === centerY + (bottom - top >= 6 ? 1 : 0)) col = K;
      } else {
        // Side view keeps the continuous coat with a vertical-looking side belt
        // matching the approved waist belt, plus white fur at collar and hem.
        if (y === bottom) col = W;
        else {
          const beltX = a.view === 'hero' ? 8 : Math.round(l + (r - l) * 0.48);
          if (x === beltX && !(a.view === 'hero' && x > 12)) col = K;
        }
      }
    } else if (skinKey === 'sweater') {
      col = shade || ((x + y) % 4 === 0 && y % 2 === 0) ? H : R;
      if (y === bottom || y === top) col = (x % 2 === 0) ? W : TINT_SNOW;
      else if (y === bottom - 1 && x % 3 === 0) col = W;
    } else if (skinKey === 'tree') {
      // Layered pine branches follow the body, with a regular festive garland.
      const tier = (top + bottom - y) % 3;
      col = tier === 0 ? F : (shade ? E : G);
      if (tier === 1 && ((x + y) % 4 === 0)) {
        col = [Y, W, '#4CE6FF', R][Math.abs(x + y * 2) % 4];
      }
    } else if (skinKey === 'snowman') {
      col = shade || y === bottom ? '#DCE4EE' : W;
    } else if (skinKey === 'dino') {
      col = shade || y === bottom ? E : G;
      if (a.view === 'front' && Math.abs(x - a.hx) <= 2 && y < bottom) {
        col = y % 2 === 0 ? '#D9F5A5' : '#B8E88A';
      }
    }
    if (col) px(x, y, col);
  }

  const focusX = a.view === 'hero' ? 7
    : frontal ? a.hx
    : Math.round((rowSpan(centerY)[0] + rowSpan(centerY)[1]) / 2);

  if (skinKey === 'santa') {
    if (frontal) {
      const beltY = centerY + (bottom - top >= 6 ? 1 : 0);
      if (a.view === 'front') {
        inside(a.hx - 1, beltY, Y);
        inside(a.hx, beltY, Y);
        inside(a.hx + 1, beltY, Y);
      }
    } else {
      const bx = a.view === 'hero' ? 8 : Math.round(rowSpan(centerY)[0] +
        (rowSpan(centerY)[1] - rowSpan(centerY)[0]) * 0.48);
      inside(bx, centerY, Y);
      if (bottom - top >= 4) inside(bx, centerY - 1, Y);
    }
  }

  if (skinKey === 'sweater') {
    const cx = frontal ? a.hx : focusX;
    const cy = centerY;
    const radius = bottom - top < 4 ? 1 : 2;
    inside(cx, cy, W);
    for (let d = 1; d <= radius; d++) {
      inside(cx - d, cy, W); inside(cx + d, cy, W);
      inside(cx, cy - d, W); inside(cx, cy + d, W);
    }
    inside(cx - 1, cy - 1, W); inside(cx + 1, cy - 1, W);
    inside(cx - 1, cy + 1, W); inside(cx + 1, cy + 1, W);
  }

  if (skinKey === 'snowman' || skinKey === 'reindeer') {
    const c1 = R;
    const c2 = skinKey === 'reindeer' ? E : W;
    if (frontal) {
      const [l, r] = rowSpan(top);
      for (let x = l; x <= r; x++) {
        inside(x, top, x % 3 === 0 ? c2 : c1);
        if (yExists(top + 1)) inside(x, top + 1, c1);
      }
      if (a.view === 'front') {
        const sx = a.hx + 3;
        for (let y = top + 2; y <= Math.min(bottom, top + 4); y++) {
          inside(sx, y, y === top + 4 ? H : R);
          inside(sx + 1, y, R);
        }
        if (skinKey === 'reindeer') {
          inside(a.hx, top + 1, Y);
          inside(a.hx, top + 2, '#FF9E1B');
        } else {
          inside(a.hx, Math.min(bottom - 1, top + 3), K);
          inside(a.hx, Math.min(bottom - 1, top + 5), K);
        }
      }
    } else {
      for (let y = top; y <= bottom; y++) {
        const [, r] = rowSpan(y);
        if (a.view === 'hero') {
          if (y >= 15) {
            for (let x = 13; x <= 22; x++) inside(x, y, y === 15 ? R : atColor(x, y));
            if (y === 16 && skinKey === 'reindeer') inside(18, y, Y);
          }
        } else {
          inside(r, y, (y - top) % 2 === 0 ? c1 : c2);
          if (r - 1 >= rowSpan(y)[0]) inside(r - 1, y, c1);
        }
      }
      if (a.view === 'hero') {
        // Short hanging scarf end on the chest.
        for (let y = 16; y <= 18; y++) {
          inside(20, y, R);
          inside(21, y, y === 17 ? c2 : R);
        }
        if (skinKey === 'snowman') {
          inside(7, 15, K);
          inside(7, 17, K);
        } else {
          inside(18, 16, Y);
        }
      } else if (skinKey === 'reindeer') {
        const by = Math.min(bottom - 1, top + Math.max(1, Math.floor((bottom - top) / 2)));
        inside(rowSpan(by)[1] - 1, by, Y);
      } else {
        inside(focusX - 2, centerY, K);
      }
    }
  }

  function yExists(y) { return y <= bottom; }
  function atColor(x, y) {
    return (x === rowSpan(y)[1] || y === bottom) ? '#DCE4EE' : W;
  }

  // Reindeer has no large body coat, so restore the white scarf/chest choice
  // only where the hero's upper chest received the snowman-specific white.
  if (skinKey === 'reindeer' && a.view === 'hero') {
    for (const [x, y] of body) {
      if (x >= 13 && y >= 16 && !(x === 18 && y === 16) && x !== 20 && x !== 21) {
        px(x, y, SKIN_COLORS[at(x, y)]);
      }
    }
  }

  // Facial features are drawn only on the actual nose and never on rear views.
  if (a.nose && a.view !== 'back') {
    const [nx, ny] = a.nose;
    if (skinKey === 'reindeer') {
      if (a.view === 'side') {
        px(nx, ny, R); px(nx + 1, ny, R);
        if (at(nx, ny + 1) !== '.') px(nx, ny + 1, H);
        if (at(nx + 1, ny + 1) !== '.') px(nx + 1, ny + 1, R);
      } else {
        const noseW = rows === CORGI_FRONT ? 2 : 1;
        for (let dx = 0; dx < noseW; dx++) px(nx + dx, ny, R);
        px(nx - 1, ny + 1, H);
        px(nx, ny + 1, R);
        px(nx + 1, ny + 1, R);
        if (rows === CORGI_FRONT) px(nx + 2, ny + 1, H);
      }
    } else if (skinKey === 'snowman') {
      const Z = '#FF7A1A', ZL = '#FFB057';
      if (a.view === 'side') {
        // Start on the snout and point outward along the facing direction.
        let sx = nx;
        while (sx + 1 < w && at(sx + 1, ny) !== '.') sx++;
        px(sx, ny, Z);
        px(sx + 1, ny, ZL);
        px(sx + 2, ny, Z);
      } else {
        px(nx, ny, ZL);
        if (rows === CORGI_FRONT) px(nx + 1, ny, Z);
        px(nx, ny + 1, Z);
        px(nx + 1, ny + 1, Z);
        if (rows === CORGI_FRONT_RIGHT) {
          px(nx + 2, ny + 1, ZL);
          px(nx + 3, ny + 1, Z);
        } else {
          px(nx, ny + 2, Z);
        }
      }
    }
  }

  function stamp(art, colors, x0, y0) {
    for (let y = 0; y < art.length; y++) {
      for (let x = 0; x < art[y].length; x++) {
        const ch = art[y][x];
        if (ch !== '.' && colors[ch]) px(x0 + x, y0 + y, colors[ch]);
      }
    }
  }

  if (skinKey !== 'dino') {
    const art = POSE_HEADWEAR[skinKey];
    if (art) {
      const aw = art[0].length;
      // Antlers rise above the crown while their base remains attached to the head.
      const lift = skinKey === 'reindeer' ? 2 : 0;
      stamp(art, POSE_HAT_COLORS, a.hx - Math.floor(aw / 2), a.crown - art.length + 1 - lift);
      if (skinKey === 'reindeer') {
        const x0 = a.hx - Math.floor(aw / 2);
        const bottomY = a.crown - lift;
        for (const col of [3, 9]) {
          const x = x0 + col;
          for (let y = bottomY + 1; y <= a.crown && at(x, y) === '.'; y++) {
            px(x, y, POSE_HAT_COLORS.N);
          }
        }
      }
    }
  } else {
    // Hood follows the ears and crown, leaving every front-facing feature intact.
    for (let y = 0; y <= a.hoodBottom; y++) {
      for (let x = Math.max(0, a.hoodLeft); x < w; x++) {
        const ch = at(x, y);
        // Preserve the white facial blaze and muzzle on the angled front view.
        if (rows === CORGI_FRONT_RIGHT && y > 5 && !'ODL'.includes(ch)) continue;
        if ('ODLWS'.includes(ch) && ch !== '.') {
          px(x, y, ch === 'D' ? E : G);
        }
      }
    }

    // Small dorsal spikes sit directly on the existing upper contour.
    function spike(x) {
      let y = 0;
      while (y < h && at(x, y) === '.') y++;
      if (y >= h) return;
      px(x, y - 1, Y);
      px(x, y - 2, K);
    }
    spike(a.hx - 2);
    spike(a.hx);
    spike(a.hx + 2);

    if (a.view === 'back') {
      // Spikes run down the center of the back, avoiding the natural tail.
      for (let y = top + 1; y <= bottom - 1; y += 2) {
        inside(a.hx, y, Y);
        inside(a.hx, y - 1, F);
      }
      if (rows === CORGI_BACK_A || rows === CORGI_BACK_B) {
        // The central tail hides some spikes; show paired dorsal spikes beside it.
        inside(a.hx - 4, 12, Y);
        inside(a.hx + 4, 12, Y);
        inside(a.hx - 4, 15, Y);
        inside(a.hx + 4, 15, Y);
      }
    } else if (!frontal) {
      const xs = body.map(p => p[0]);
      const minBodyX = Math.min(...xs), maxBodyX = Math.max(...xs);
      for (let x = minBodyX + 1; x <= Math.min(maxBodyX - 1, a.hoodLeft - 1); x += 3) {
        let y = 0;
        while (y < h && !isBody(x, y)) y++;
        if (y > 0 && y < h) {
          // Attach the spike to the upper edge of the body.
          let edge = y;
          while (edge > 0 && at(x, edge - 1) !== '.') edge--;
          px(x, edge - 1, Y);
          px(x, edge - 2, K);
        }
      }
    } else {
      // A short crest remains on the hood; the face stays completely uncovered.
      for (let x = a.hx - 1; x <= a.hx + 1; x++) {
        if (fur(x, a.crown)) px(x, a.crown, Y);
      }
    }
  }

  return c;
}


const CAP_ART = bakeSprite(POSE_HEADWEAR.cap, POSE_HAT_COLORS);
const CAP_POSES = {
  hero: CORGI_HERO, heroWag: CORGI_HERO_WAG, heroBlink: CORGI_HERO_BLINK, heroYawn: CORGI_HERO_YAWN,
  front: CORGI_FRONT, backA: CORGI_BACK_A, backB: CORGI_BACK_B,
  backRight: CORGI_BACK_RIGHT, frontRight: CORGI_FRONT_RIGHT, sideRight: CORGI_SIDE_RIGHT,
  run0: CORGI_RUN_0, run1: CORGI_RUN_1, run2: CORGI_RUN_2,
  run3: CORGI_RUN_3, run4: CORGI_RUN_4, run5: CORGI_RUN_5,
  crouch: CORGI_CROUCH, jump: CORGI_JUMP, sleep: CORGI_SLEEP,
  slide0: CORGI_SLIDE_A, slide1: CORGI_SLIDE_B,
};
const capAnchors = {};
for (const [pose, rows] of Object.entries(CAP_POSES)) {
  const a = CORGI_ANATOMY.get(rows);
  capAnchors[pose] = { x: a.hx - Math.floor(CAP_ART.width / 2), y: a.crown - CAP_ART.height + 1 };
}

function buildSkinSet(skinKey) {
  const sideR = bakeCorgiSkin(CORGI_SIDE_RIGHT, skinKey, 'side');
  const frontR = bakeCorgiSkin(CORGI_FRONT_RIGHT, skinKey, 'front');
  const backR = bakeCorgiSkin(CORGI_BACK_RIGHT, skinKey, 'back');
  return {
    padL: skinKey === 'default' || skinKey === 'cap' ? 0 : 4,
    padT: skinKey === 'default' || skinKey === 'cap' ? 0 : 7,
    hero: bakeCorgiSkin(CORGI_HERO, skinKey, 'hero'),
    heroWag: bakeCorgiSkin(CORGI_HERO_WAG, skinKey, 'hero'),
    heroBlink: bakeCorgiSkin(CORGI_HERO_BLINK, skinKey, 'hero'),
    heroYawn: bakeCorgiSkin(CORGI_HERO_YAWN, skinKey, 'hero'),
    front: bakeCorgiSkin(CORGI_FRONT, skinKey, 'front'),
    backA: bakeCorgiSkin(CORGI_BACK_A, skinKey, 'back'),
    backB: bakeCorgiSkin(CORGI_BACK_B, skinKey, 'back'),
    backRight: backR,
    frontRight: frontR,
    sideRight: sideR,
    sideLeft: flipSpriteH(sideR),
    frontLeft: flipSpriteH(frontR),
    backLeft: flipSpriteH(backR),
    run: [
      bakeCorgiSkin(CORGI_RUN_0, skinKey, 'run'),
      bakeCorgiSkin(CORGI_RUN_1, skinKey, 'run'),
      bakeCorgiSkin(CORGI_RUN_2, skinKey, 'run'),
      bakeCorgiSkin(CORGI_RUN_3, skinKey, 'run'),
      bakeCorgiSkin(CORGI_RUN_4, skinKey, 'run'),
      bakeCorgiSkin(CORGI_RUN_5, skinKey, 'run'),
    ],
    crouch: bakeCorgiSkin(CORGI_CROUCH, skinKey, 'crouch'),
    jump: bakeCorgiSkin(CORGI_JUMP, skinKey, 'jump'),
    sleep: bakeCorgiSkin(CORGI_SLEEP, skinKey, 'sleep'),
    slide: [
      bakeCorgiSkin(CORGI_SLIDE_A, skinKey, 'slide'),
      bakeCorgiSkin(CORGI_SLIDE_B, skinKey, 'slide'),
    ],
  };
}

const SKIN_LIST = ['default', 'cap', 'santa', 'reindeer', 'tree', 'snowman', 'sweater', 'dino'];
const SKIN_CACHE = {};
function getCorgiSkin(skinKey) {
  const k = SKIN_LIST.includes(skinKey) ? skinKey : 'default';
  if (!SKIN_CACHE[k]) SKIN_CACHE[k] = buildSkinSet(k);
  return SKIN_CACHE[k];
}

const ADVENT_ICONS = {
  shield: bakeSprite(ADV_ICON_SHIELD, ADV_ICON_COLORS),
  skin_santa: bakeSprite(ADV_ICON_SKIN_SANTA, ADV_ICON_COLORS),
  skin_ny: bakeSprite(ADV_ICON_SKIN_NY, ADV_ICON_COLORS),
  skin_dino: bakeSprite(ADV_ICON_SKIN_DINO, ADV_ICON_COLORS),
  score: bakeSprite(ADV_ICON_SCORE, ADV_ICON_COLORS),
  lives: bakeSprite(ADV_ICON_LIVES, ADV_ICON_COLORS),
  vip: bakeSprite(ADV_ICON_VIP, ADV_ICON_COLORS),
  x2: bakeSprite(ADV_ICON_X2, ADV_ICON_COLORS),
  mystery: bakeSprite(ADV_ICON_MYSTERY, ADV_ICON_COLORS),
  lock: bakeSprite(ADV_ICON_LOCK, ADV_ICON_COLORS),
  check: bakeSprite(ADV_ICON_CHECK, ADV_ICON_COLORS),
  giftBtn: bakeSprite(ADV_ICON_GIFT_BTN, ADV_ICON_COLORS),
};

  return {
    getCorgiSkin,
    capArt: CAP_ART,
    capAnchors,
    SKIN_LIST,
    adventIcons: ADVENT_ICONS,
    corgi: {
      hero: bakeSprite(CORGI_HERO),
      heroWag: bakeSprite(CORGI_HERO_WAG),
      heroBlink: bakeSprite(CORGI_HERO_BLINK),
      heroYawn: bakeSprite(CORGI_HERO_YAWN),
      front: bakeSprite(CORGI_FRONT),
      backA: bakeSprite(CORGI_BACK_A),
      backB: bakeSprite(CORGI_BACK_B),
      backRight,
      frontRight,
      sideRight,
      sideLeft: flipSpriteH(sideRight),
      frontLeft: flipSpriteH(frontRight),
      backLeft: flipSpriteH(backRight),
      run: [
        bakeSprite(CORGI_RUN_0),
        bakeSprite(CORGI_RUN_1),
        bakeSprite(CORGI_RUN_2),
        bakeSprite(CORGI_RUN_3),
        bakeSprite(CORGI_RUN_4),
        bakeSprite(CORGI_RUN_5),
      ],
      crouch: bakeSprite(CORGI_CROUCH),
      jump: bakeSprite(CORGI_JUMP),
      sleep: bakeSprite(CORGI_SLEEP),
      slide: [bakeSprite(CORGI_SLIDE_A), bakeSprite(CORGI_SLIDE_B)],
    },
    bowl: bakeSprite(DOG_BOWL),
    santaHat: bakeSprite(SANTA_HAT),
    zBig: bakeSprite(PIXEL_Z_BIG),
    zSmall: bakeSprite(PIXEL_Z_SMALL),
    obstacles: {
      hookah: bakeSprite(OBSTACLE_HOOKAH, OBSTACLE_COLORS),
      hookahBig: bakeSprite(OBSTACLE_HOOKAH_BIG, OBSTACLE_COLORS),
      shilavilki: bakeSprite(OBSTACLE_SHILAVILKI, OBSTACLE_COLORS),
      coals: [bakeSprite(OBSTACLE_COALS_A), bakeSprite(OBSTACLE_COALS_B)],
      bird: [bakeSprite(OBSTACLE_BIRD_A), bakeSprite(OBSTACLE_BIRD_B)],
      tramp: bakeSprite(TRAMP_TIN, OBSTACLE_COLORS),
      trampSquash: bakeSprite([TRAMP_TIN[0], TRAMP_TIN[1]].concat(TRAMP_TIN.slice(5)), OBSTACLE_COLORS),
    },
    pickups: {
      coal: bakeSprite(PICKUP_COAL),
      hat: bakeSprite(SANTA_HAT),
    },
    fruits: {
      pineapple: bakeSprite(FRUIT_PINEAPPLE),
      peach: bakeSprite(FRUIT_PEACH),
      mango: bakeSprite(FRUIT_MANGO),
      golden: bakeSprite(FRUIT_MANGO, GOLD_COLORS),
    },
    ui: {
      heartFull: bakeSprite(ICON_HEART_FULL),
      heartEmpty: bakeSprite(ICON_HEART_EMPTY),
      noteOn: bakeMusicIcon(false),
      noteOff: bakeMusicIcon(true),
    },
    clouds: {
      small: bakeSprite(CLOUD_SMALL),
      large: bakeSprite(CLOUD_LARGE),
      wisp: bakeSprite(CLOUD_WISP, AMBIENT_COLORS),
    },
    ambient: {
      birdFar: [bakeSprite(BIRD_FAR_UP, AMBIENT_COLORS), bakeSprite(BIRD_FAR_DOWN, AMBIENT_COLORS)],
      birdNear: [
        bakeSprite(BIRD_NEAR_UP, AMBIENT_COLORS),
        bakeSprite(BIRD_NEAR_GLIDE, AMBIENT_COLORS),
        bakeSprite(BIRD_NEAR_DOWN, AMBIENT_COLORS),
        bakeSprite(BIRD_NEAR_GLIDE, AMBIENT_COLORS),
      ],
      blimp: bakeSprite(DISTANT_BLIMP, AMBIENT_COLORS),
      plane: bakeSprite(DISTANT_PLANE, AMBIENT_COLORS),
      moth: NEON_MOTH.map(m => bakeSprite(m)),
      moon: bakeSprite(PIXEL_MOON, AMBIENT_COLORS),
      palmMenuTrunk: bakeSprite(PALM_MENU_TRUNK, { '.': null, 'G': '#471B54' }),
      catRoof: [bakeSprite(CAT_ROOF_A, { '.': null, 'K': '#11051E', 'Y': '#FFD100' }), bakeSprite(CAT_ROOF_B, { '.': null, 'K': '#11051E', 'Y': '#FFD100' })],
      trashCan: bakeSprite(TRASH_CAN),
      santaSleigh: bakeSprite(SANTA_SLEIGH, SANTA_SLEIGH_COLORS),
    },
  };
})();
