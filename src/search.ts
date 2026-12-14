import { units, hero } from './game'
import aliases from './data/aliases.json'
const aliasMap: Record<string, string> = aliases
const terms = (id: string) => [hero[id].name, id, ...aliasMap[id].split(' ')].map((x) => x.toLowerCase())
const names = Object.fromEntries(units.map((u) => [u.id, terms(u.id)]))
export function matches(id: string, input: string) {
  const q = input.trim().toLowerCase()
  return !q || [...names[id], ...hero[id].traits].some((x) => x.toLowerCase().includes(q))
}
export function parseNames(text: string) {
  const tokens = text
    .toLowerCase()
    .trim()
    .split(/[，,\s、;；+|／]+/)
    .filter(Boolean)
  const ids: string[] = []
  const unknown: string[] = []
  for (const token of tokens) {
    const candidates = units.filter((u) => u.cost < 7 && names[u.id].includes(token))
    if (candidates.length !== 1) unknown.push(token)
    else if (!ids.includes(candidates[0].id)) ids.push(candidates[0].id)
  }
  return { ids, unknown }
}
