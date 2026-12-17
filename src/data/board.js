// Everything pinned to the wall on the home page.
//
// kind   logo   a company from companies.js, by name
//        photo  an episode's artwork, by episode id, with a caption
//        sticky / card / torn   handwriting; the first line is written big
//        play   the drawn-up basketball play
// wide   [x, y] on a computer. The TV covers roughly x -3 to 0.6, y below 2.4,
//        and the bookcase x 1.5 to 4.6, y below 1.7.
// narrow [x, y] on a phone; leave it out to hide the item there.
export const BOARD = [
  // EP. 003
  { id: 'ramp', kind: 'logo', company: 'RAMP', wide: [-5.16, 3.02], narrow: [-2.66, 2.86] },
  { id: 'tape3', kind: 'photo', episode: 3, caption: 'ramp vs brex', wide: [-4.12, 2.66], narrow: [-0.5, 3.0] },
  { id: 'brex', kind: 'logo', company: 'BREX', wide: [-3.1, 3.1], narrow: [0.42, 2.78] },
  { id: 'money', kind: 'card', lines: ['$32B  vs  $5.15B', 'worth 6x Brex!!'], wide: [-5.14, 2.06] },
  { id: 'user', kind: 'sticky', color: '#efd45a', lines: ["who's the", 'user', 'REALLY?'], circle: 2, wide: [-4.2, 1.5], narrow: [-1.62, 2.78] },
  { id: 'capital', kind: 'logo', company: 'CAPITAL ONE', wide: [-3.24, 2.02] },
  { id: 'grad', kind: 'torn', lines: ['"graduate', 'to Ramp"', 'sell who they', 'want to be'], wide: [-5.18, 0.86] },
  { id: 'cut', kind: 'sticky', color: '#ee95a8', lines: ['30 days', 'notice??', 'june 2022'], wide: [-3.34, 0.98] },

  // EP. 002
  { id: 'stripe', kind: 'logo', company: 'STRIPE', wide: [-2.2, 2.86], narrow: [-2.7, 3.92] },
  { id: 'play', kind: 'play', wide: [-1.16, 3.2], narrow: [-1.64, 3.82] },
  { id: 'lines', kind: 'sticky', color: '#efd45a', lines: ['7 lines', 'of code'], wide: [-0.16, 2.86], narrow: [-0.56, 4.08] },
  { id: 'paypal', kind: 'logo', company: 'PAYPAL', wide: [0.72, 3.2] },
  { id: 'tape2', kind: 'photo', episode: 2, caption: 'stripe vs paypal', wide: [1.2, 2.16] },
  { id: 'hide', kind: 'torn', lines: ['hide the', 'hard part', 'weeks', '-> hours'], wide: [1.02, 0.96] },

  // EP. 001
  { id: 'insta', kind: 'logo', company: 'INSTAGRAM', wide: [1.84, 3.06], narrow: [0.42, 3.74] },
  { id: 'tape1', kind: 'photo', episode: 1, caption: 'instagram', wide: [2.76, 2.6] },
  { id: 'upload', kind: 'card', lines: ['uploads while', 'you type the caption'], wide: [3.8, 3.14], narrow: [-2.2, 4.84] },
  { id: 'sticky62', kind: 'sticky', color: '#93c3dd', lines: ['62%', 'DAU / MAU', 'how???'], circle: 0, wide: [3.7, 2.36] },
  { id: 'airport', kind: 'torn', lines: ['longer', 'walk', '= 0 complaints', '(houston airport)'], wide: [4.86, 2.5] },
  { id: 'feels', kind: 'sticky', color: '#f2a354', lines: ['FEELS fast', '>', 'IS fast'], wide: [5.16, 1.28], narrow: [-0.2, 4.98] },

  // What's next
  { id: 'next', kind: 'sticky', color: '#efd45a', lines: ['next', 'tape?'], circle: 1, wide: [-4.3, -0.14] },
  { id: 'figma', kind: 'logo', company: 'FIGMA', wide: [-5.22, -0.62] },
  { id: 'notion', kind: 'logo', company: 'NOTION', wide: [-3.42, -0.26] },
  { id: 'anthropic', kind: 'logo', company: 'ANTHROPIC', wide: [-4.0, -1.14] },
]

// String between two pins, by id. A pair is skipped if either isn't showing.
export const STRINGS = [
  // each episode's own web
  ['ramp', 'tape3'], ['tape3', 'capital'], ['money', 'user'], ['user', 'grad'], ['brex', 'capital'], ['capital', 'cut'],
  ['stripe', 'play'], ['paypal', 'tape2'], ['tape2', 'hide'],
  ['insta', 'tape1'], ['tape1', 'sticky62'], ['upload', 'tape1'], ['sticky62', 'airport'], ['airport', 'feels'],
  ['next', 'figma'], ['next', 'notion'], ['next', 'anthropic'],
  // and the long ones, where one story explains another
  ['ramp', 'cut'], ['brex', 'play'], ['lines', 'tape2'], ['play', 'insta'], ['user', 'next'], ['paypal', 'upload'],
]

// Phones pin fewer things closer together, so they get their own string
export const STRINGS_NARROW = [
  ['ramp', 'tape3'], ['tape3', 'brex'], ['user', 'stripe'], ['stripe', 'play'], ['play', 'tape3'], ['lines', 'insta'],
  ['insta', 'brex'], ['upload', 'lines'], ['feels', 'insta'],
]
