// Company logos. src/data/board.js picks which ones are pinned to the home page
// wall; the flat backup page floats all of them.
// To add one: drop the logo in /public/logos/ and add a line here.
// Keep files small: about 400px wide is plenty. /public/logos/small/ holds shrunk copies.
// pad = breathing room around the logo in px at 90px wide.
// dark = the logo has white parts, so its pinned sheet gets dark paper.
// invert = the logo is black, so the flat home page flips it to white.
export const COMPANIES = [
  { name: 'RAMP',        color: '#ccff00', logoPath: '/logos/small/ramp.webp',         pad: 4  },
  { name: 'BREX',        color: '#a78bfa', logoPath: '/logos/small/brex.webp',   pad: 8,  invert: true },
  { name: 'STRIPE',      color: '#635BFF', logoPath: '/logos/stripe.jpg',       pad: 12 },
  { name: 'PAYPAL',      color: '#003087', logoPath: '/logos/small/paypal.webp',       pad: 0  },
  { name: 'JIRA',        color: '#0052CC', logoPath: '/logos/jira.svg',         pad: 10 },
  { name: 'FIGMA',       color: '#F24E1E', logoPath: '/logos/small/figma.webp',        pad: 14 },
  { name: 'NOTION',      color: '#e2d9f3', logoPath: '/logos/small/notion.webp',       pad: 14, invert: true },
  { name: 'ANTHROPIC',   color: '#D97757', logoPath: '/logos/anthropic.svg',    pad: 18 },
  { name: 'META',        color: '#0082FB', logoPath: '/logos/small/meta.webp',         pad: 16 },
  { name: 'CAPITAL ONE', color: '#D03027', logoPath: '/logos/small/capitalone.webp',   pad: 4, dark: true },
  { name: 'DROPBOX',     color: '#0061FF', logoPath: '/logos/small/dropbox.webp',      pad: 14 },
  { name: 'GITHUB',      color: '#e2d9f3', logoPath: '/logos/small/github.webp',       pad: 18, invert: true },
  { name: 'INSTAGRAM',   color: '#E1306C', logoPath: '/logos/small/instagram.webp',    pad: 14 },
  { name: 'SLACK',       color: '#4A154B', logoPath: '/logos/small/slack.webp',        pad: 12 },
  { name: 'SERVICENOW',  color: '#62D84E', logoPath: '/logos/servicenow.svg',   pad: 10 },
  { name: 'PLAID',       color: '#00C9A7', logoPath: '/logos/plaid.jpg',        pad: 8  },
  { name: 'BLOCK',       color: '#3E4348', logoPath: '/logos/block.svg',        pad: 10, invert: true },
]
