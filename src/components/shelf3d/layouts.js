// Each layout maps a tape's distance from the centre of the row to a pose.
//   t     signed distance from centre, in tapes (0 = centred)
//   lift  0..1, how far the tape is pulled out (hovered or centred)
//   time  seconds, only used by layouts that drift
// rotation.y = PI/2 shows the spine face-on, 0 shows the front cover.
const HALF = Math.PI / 2

export const LAYOUTS = [
  { id: 'shelf', label: 'SHELF' },
  { id: 'skewed', label: 'SKEWED' },
  { id: 'wave', label: 'WAVE' },
  { id: 'arc', label: 'ARC' },
]

// Pushes neighbours aside so a tape that turns has room.
const part = (t, amount) => Math.tanh(t * 1.6) * amount

const poses = {
  shelf: (t, lift) => ({
    x: t * 0.46 + part(t, 0.34),
    y: 0,
    z: lift * 0.55,
    rx: 0,
    ry: HALF - lift * 0.62,
    rz: 0,
  }),
  skewed: (t, lift) => ({
    x: t * 0.74 + part(t, 0.3),
    y: -t * 0.13 + lift * 0.08,
    z: -t * 0.3 + lift * 0.55,
    rx: 0.1,
    ry: 0.98 - lift * 0.42,
    rz: -0.1,
  }),
  wave: (t, lift, time) => {
    const p = t * 0.72 + time * 0.55
    return {
      x: t * 0.7 + part(t, 0.22),
      y: Math.sin(p) * 0.34 + lift * 0.1,
      z: Math.cos(p) * 0.6 + lift * 0.6,
      rx: Math.cos(p) * 0.1,
      ry: 0.95 + Math.sin(p) * 0.34 - lift * 0.35,
      rz: Math.cos(p) * 0.09,
    }
  },
  arc: (t, lift) => {
    const a = t * 0.125 + part(t, 0.03)
    const r = 6.4 + lift * 0.26
    return {
      x: Math.sin(a) * r,
      y: Math.cos(a) * r - 6.42,
      z: -Math.abs(t) * 0.12 + lift * 0.5,
      rx: 0,
      ry: 0.62 - lift * 0.3,
      rz: -a,
    }
  },
}

export const poseFor = (layout, t, lift, time) => poses[layout](t, lift, time)
