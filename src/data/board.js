// Everything pinned to the wall on the home page.
//
// kind   logo   a company from companies.js, by name
//        photo  an episode's artwork, by episode id, with a caption
//        sticky / card / torn   handwriting; the first line is written big
//        play   the drawn-up basketball play
//        page   a page of notes nobody could read, bar `lines`
//        motto  a quote held up with tape; `underline` picks the line to stress
//        hero   an instant photo of someone you admire
//        arrow  a taped scrap with an arrow, to point one thing at another
// hand   the pen for the main line, small the pen for the rest: marker, dying
//        (a marker running out), felt, scratchy, biro, cursive or pencil
// scrawl how many lines of unreadable writing to add underneath
// wide   [x, y] on a computer. The TV covers roughly x -3 to 0.6, y below 2.4,
//        and the bookcase x 1.5 to 4.6, y below 1.7.
// narrow [x, y] on a phone; leave it out to hide the item there.
export const BOARD = [
  // EP. 003
  { id: 'ramp', kind: 'logo', company: 'RAMP', wide: [-5.16, 3.02], narrow: [-2.66, 2.86] },
  { id: 'tape3', kind: 'photo', episode: 3, caption: 'ramp vs brex', wide: [-4.12, 2.66], narrow: [-0.5, 3.0] },
  { id: 'brex', kind: 'logo', company: 'BREX', wide: [-3.1, 3.1], narrow: [0.42, 2.78] },
  { id: 'money', kind: 'card', hand: 'felt', lines: ['$32B  vs  ~$5B', 'worth 6x Brex!!'], wide: [-5.14, 2.06] },
  { id: 'user', kind: 'sticky', hand: 'scratchy', color: '#efd45a', lines: ["who's the", 'user', 'REALLY?'], circle: 2, wide: [-4.2, 1.5], narrow: [-1.62, 2.78] },
  { id: 'capital', kind: 'logo', company: 'CAPITAL ONE', wide: [-3.24, 2.02] },
  { id: 'grad', kind: 'torn', hand: 'cursive', small: 'pencil', scrawl: 2, lines: ['"graduate', 'to Ramp"', 'who they want to be'], wide: [-5.18, 0.86] },
  { id: 'cut', kind: 'sticky', hand: 'dying', color: '#ee95a8', lines: ['30 days', 'notice??', 'june 2022'], wide: [-3.34, 0.98] },

  // EP. 002
  { id: 'stripe', kind: 'logo', company: 'STRIPE', wide: [-2.2, 2.86], narrow: [-2.7, 3.92] },
  { id: 'play', kind: 'play', wide: [-1.16, 3.2], narrow: [-1.64, 3.82] },
  { id: 'lines', kind: 'sticky', hand: 'felt', scrawl: 1, color: '#efd45a', lines: ['7 lines', 'of code'], wide: [-0.16, 2.86] },
  { id: 'paypal', kind: 'logo', company: 'PAYPAL', wide: [0.72, 3.2] },
  { id: 'hide', kind: 'torn', hand: 'dying', small: 'pencil', scrawl: 1, lines: ['hide the', 'hard part', 'weeks', '-> hours'], wide: [1.02, 0.96] },

  // EP. 001
  { id: 'insta', kind: 'logo', company: 'INSTAGRAM', wide: [1.84, 3.06], narrow: [0.42, 3.74] },
  { id: 'upload', kind: 'card', hand: 'cursive', small: 'biro', lines: ['uploads while', 'you type the caption'], wide: [3.72, 3.14] },
  { id: 'sticky62', kind: 'sticky', hand: 'felt', small: 'pencil', color: '#93c3dd', lines: ['62%', 'DAU / MAU', 'how???'], circle: 0, wide: [3.86, 2.3] },
  { id: 'airport', kind: 'torn', hand: 'scratchy', scrawl: 2, lines: ['longer', 'walk', '= 0 complaints!'], wide: [4.98, 2.5] },
  { id: 'feels', kind: 'sticky', hand: 'felt', color: '#f2a354', lines: ['FEELS fast', '>', 'IS fast'], wide: [5.16, 1.28] },

  // Words to work by, taped up rather than pinned
  { id: 'yc', kind: 'motto', hand: 'marker', size: [1.34, 0.66], lines: ['make something', 'PEOPLE WANT'], underline: 1, wide: [2.48, 2.4], narrow: [-1.95, 4.44] },
  { id: 'problem', kind: 'motto', hand: 'scratchy', size: [0.92, 0.94], paper: '#d9b98a', lines: ['fall in love', 'with the', 'PROBLEM', 'not the solution'], underline: 2, wide: [1.2, 2.32] },
  { id: 'win', kind: 'motto', hand: 'dying', size: [1.36, 0.64], lines: ['the work', 'IS THE WIN'], underline: 1, wide: [-4.24, -0.04], narrow: [-0.5, 4.04] },
  { id: 'process', kind: 'motto', hand: 'felt', size: [0.86, 0.86], paper: '#d9b98a', lines: ['stay', 'in', 'PROCESS'], underline: 2, wide: [5.14, 0.16] },

  { id: 'page', kind: 'page', lines: ['why tho?'], wide: [5.14, -0.98] },

  // Heroes. Photos live in /public/people/. `focus` is how far down the photo the
  // crop is centred (0 top, 1 bottom); add a `caption` to write underneath.
  { id: 'steve', kind: 'hero', image: '/people/steve.jpg', wide: [-5.0, -1.1] },
  { id: 'rick', kind: 'hero', image: '/people/rick.jpg', focus: 0.16, wide: [-3.68, -1.14] },
  { id: 'arrow', kind: 'arrow', wide: [-4.34, -1.12] },
]

// String between two pins, by id. A pair is skipped if either isn't showing.
export const STRINGS = [
  // each episode's own web
  ['ramp', 'tape3'], ['tape3', 'capital'], ['money', 'user'], ['user', 'grad'], ['brex', 'capital'], ['capital', 'cut'],
  ['stripe', 'play'], ['lines', 'hide'],
  ['insta', 'sticky62'], ['upload', 'sticky62'], ['sticky62', 'airport'], ['airport', 'feels'],
  // and the long ones, where one story explains another
  ['ramp', 'cut'], ['brex', 'play'], ['lines', 'paypal'], ['play', 'insta'], ['grad', 'steve'], ['cut', 'rick'], ['paypal', 'upload'],
]

// Phones pin fewer things closer together, so they get their own string
export const STRINGS_NARROW = [
  ['ramp', 'tape3'], ['tape3', 'brex'], ['user', 'stripe'], ['stripe', 'play'], ['play', 'tape3'], ['play', 'insta'],
  ['insta', 'brex'],
]
