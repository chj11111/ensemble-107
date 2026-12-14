import { hero, nameOf, traits } from './game'

const palette = ['#6779af', '#18837f', '#5e63cd', '#8e56c6', '#b35198', '#af6455']
const cache = new Map<string, string>()

// Generate self-contained badges without requesting game artwork from a CDN.
export function mark(key: string) {
  const cached = cache.get(key)
  if (cached) return cached
  const [kind, id] = key.split('/')
  const trait = traits.find((t) => t.id === id)
  const label = kind === 'champions' ? nameOf(id) : kind === 'traits' ? trait!.name : id
  const short =
    kind === 'traits'
      ? label === '合奏'
        ? '♫'
        : label.slice(0, 1)
      : kind === 'items'
        ? label.replace(/的|之/g, '').slice(0, 2)
        : label.length < 4
          ? label.slice(0, 2)
          : label.slice(-2)
  const text = short.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const color = palette[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % palette.length]
  const tile = `<defs><linearGradient id="bg" x2="0.8" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#15142e"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#bg)"/>
    <path d="M0 84 84 0h6L0 90zm0-26L58 0h16L0 74z" fill="#fff" opacity=".06"/>
    <circle cx="50" cy="50" r="43" stroke="#fff" fill="none" opacity=".16"/>`
  const badge = kind === 'traits'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    ${badge ? '' : tile}
    <text x="50" y="${badge ? 79 : 57}" text-anchor="middle" font-family="sans-serif" font-size="${badge ? 80 : 37}" fill="white" font-weight="bold">${text}</text>
    ${kind === 'champions' ? `<text x="50" y="78" text-anchor="middle" font-size="14" fill="white">${hero[id].cost} 费</text>` : ''}
    </svg>`
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  cache.set(key, url)
  return url
}
