// Company logos. src/data/board.js picks which ones are pinned to the home page
// wall; the flat backup page floats all of them.
// To add one: drop the logo in /public/logos/ and add a line here.
// pad = breathing room around the logo in px at 90px wide.
// dark = the logo has white parts, so its pinned sheet gets dark paper.
// invert = the logo is black, so the flat home page flips it to white.
export const COMPANIES = [
  { name: 'RAMP',        color: '#ccff00', logoPath: '/logos/ramp.png',         pad: 4  },
  { name: 'BREX',        color: '#a78bfa', logoPath: '/logos/brex-small.png',   pad: 8,  invert: true },
  { name: 'STRIPE',      color: '#635BFF', logoPath: '/logos/stripe.jpg',       pad: 12 },
  { name: 'PAYPAL',      color: '#003087', logoPath: '/logos/paypal.png',       pad: 0  },
  { name: 'JIRA',        color: '#0052CC', logoPath: '/logos/jira.svg',         pad: 10 },
  { name: 'FIGMA',       color: '#F24E1E', logoPath: '/logos/figma.png',        pad: 14 },
  { name: 'NOTION',      color: '#e2d9f3', logoPath: '/logos/notion.png',       pad: 14, invert: true },
  { name: 'ANTHROPIC',   color: '#D97757', logoPath: '/logos/anthropic.svg',    pad: 18 },
  { name: 'META',        color: '#0082FB', logoPath: '/logos/meta.png',         pad: 16 },
  { name: 'CAPITAL ONE', color: '#D03027', logoPath: '/logos/capitalone.png',   pad: 4, dark: true },
  { name: 'DROPBOX',     color: '#0061FF', logoPath: '/logos/dropbox.png',      pad: 14 },
  { name: 'GITHUB',      color: '#e2d9f3', logoPath: '/logos/github.png',       pad: 18, invert: true },
  { name: 'INSTAGRAM',   color: '#E1306C', logoPath: '/logos/instagram.png',    pad: 14 },
  { name: 'SLACK',       color: '#4A154B', logoPath: '/logos/slack.png',        pad: 12 },
  { name: 'SERVICENOW',  color: '#62D84E', logoPath: '/logos/servicenow.svg',   pad: 10 },
  { name: 'PLAID',       color: '#00C9A7', logoPath: '/logos/plaid.jpg',        pad: 8  },
  { name: 'BLOCK',       color: '#3E4348', logoPath: '/logos/block.svg',        pad: 10, invert: true },
]
