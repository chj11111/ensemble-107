import roster from './data/roster.json'

type Unit = (typeof roster.units)[number]
type Route = Record<number, string[]>
type Plan = { route: Route; score: number }
const hero: Record<string, Unit> = Object.fromEntries(roster.units.map((u) => [u.id, u]))
const bonds = roster.traits.filter((t) => !t.unique && t.name !== '合奏')
const tags: Record<string, number[]> = Object.fromEntries(
  roster.units.map((u) => [
    u.id,
    u.traits.map((name) => bonds.findIndex((t) => t.name === name)).filter((i) => i >= 0),
  ]),
)
const maxCost = [0, 0, 0, 0, 2, 2, 3, 4, 4]
const beamWidth = 8

// A level adds one slot and can replace two more units. Respect that limit
// across multiple levels as well, even on all-expensive custom teams.
function affordable(ids: string[], level: number) {
  if (level < 6) return true
  let fours = 0,
    threes = 0
  for (const id of ids) {
    if (hero[id].cost === 4) fours++
    if (hero[id].cost === 3) threes++
  }
  return fours <= 3 * (level - 6) && fours + threes <= 3 * (level - 5)
}

function subsets(ids: string[], size: number): string[][] {
  const result: string[][] = []
  const chosen: string[] = []
  function visit(start: number) {
    if (chosen.length === size) {
      result.push([...chosen])
      return
    }
    for (let i = start; i <= ids.length - size + chosen.length; i++) {
      chosen.push(ids[i])
      visit(i + 1)
      chosen.pop()
    }
  }
  visit(0)
  return result
}

// Work backwards so temporary units always have a destination for their slot.
export function transition(team: string[], pool: string[]): Route {
  const final = new Set(team)
  const collab = new Set(pool)
  const counts = new Uint8Array(bonds.length)
  function scoreBoard(ids: string[], level: number) {
    let tanks = 0,
      front = 0,
      price = 0,
      topCost = 0,
      points = 0,
      active = 0
    counts.fill(0)
    for (const id of ids) {
      const u = hero[id]
      if (u.role.includes('坦克')) tanks++
      if (u.range < 3) front++
      if (u.cost === maxCost[level]) topCost++
      price += u.cost
      if (final.has(id)) points += 1.5
      if (u.unlock) points -= level < 7 ? 2 : 0.6
      for (const index of tags[id]) {
        const n = ++counts[index]
        const t = bonds[index]
        if (n === t.levels[0]) {
          active++
          points += t.name === '爵士乐' ? 3 : 2
        } else if (n === t.levels[1]) points++
      }
    }
    const back = ids.length - front
    if (!tanks) points -= 24
    else if (tanks === 1 && level >= 6) points -= 5
    if (!back) points -= 24
    else if (back === 1 && level >= 6) points -= 4
    points -= (front < 2 ? 8 : 3) * Math.max(0, Math.floor(ids.length / 2) - front)
    points -= 4 * Math.max(0, ids.length - 3 - active)
    // Avoid asking for a whole board of two-costs on 4 or four-costs on 7.
    const budget = [0, 0, 0, 0, 2, 3, 2, 1, 4][level]
    return points + price * 0.4 - Math.max(0, topCost - budget) * 1.6
  }

  let plans: Plan[] = [{ route: { 9: [...team] }, score: 0 }]
  for (let level = 8; level >= 4; level--) {
    const available = roster.units.filter(
      (u) =>
        u.cost <= maxCost[level] && (!u.unlock || final.has(u.id)) && !(u.id === 'Vladimir' && level < 8),
    )
    const candidates = available.map((u) => u.id)
    const ensemble = candidates.filter((id) => collab.has(id))
    const target = Math.min(3, ensemble.length)
    const bridges = candidates.filter((id) => hero[id].cost <= 3)
    const boards = new Map<string, Plan>()

    for (const plan of plans) {
      const next = plan.route[level + 1]
      const eligible = next.filter((id) => candidates.includes(id))
      const later = new Set(Object.values(plan.route).flat())
      const fill = bridges.filter((id) => !later.has(id))
      const choices = ensemble.filter((id) => !next.includes(id))
      // Preserve the core first. A temporary early unit is worthwhile if it
      // fixes a lopsided formation or activates multiple traits.
      let found = false
      // With a custom pool the only remaining third musician might be a
      // five-cost, or unavailable without more than two substitutions.
      for (let needed = target; needed >= 0 && !found; needed--) {
        for (let keep = Math.min(level, eligible.length); keep >= level - 2; keep--) {
          if (found && (level === 8 || (level === 7 && keep < 6))) break
          const optional = found
          const seeds: { ids: string[]; penalty: number }[] = []
          for (const retained of subsets(eligible, keep)) {
            const missing = Math.max(0, needed - retained.filter((id) => collab.has(id)).length)
            if (missing > level - keep || (optional && keep === level - 2 && !missing)) continue
            for (const extra of subsets(choices, missing)) {
              const ids = [...retained, ...extra]
              if (!affordable(ids, level)) continue
              const repeat = extra.filter((id) => later.has(id)).length
              const penalty = 3 * (level - keep) + 12 * repeat + 50 * (target - needed)
              seeds.push({ ids, penalty })
            }
          }

          // Bound the number of partial boards before trying temporary
          // units. Every expansion adds one unit, at most twice per level.
          let layer = seeds
          while (layer.length) {
            const partial: typeof seeds = []
            for (const { ids, penalty } of layer) {
              if (ids.length < level) {
                partial.push({ ids, penalty })
                continue
              }
              found = true
              const key = [...ids].sort().join(',')
              const score = plan.score + scoreBoard(ids, level) - penalty
              if (score > (boards.get(key)?.score ?? -Infinity)) {
                boards.set(key, { route: { ...plan.route, [level]: ids }, score })
              }
            }
            layer = []
            const top = partial
              .map((s) => ({ ...s, rank: scoreBoard(s.ids, level) - s.penalty }))
              .sort((a, b) => b.rank - a.rank)
              .slice(0, 4)
            for (const { ids, penalty } of top) {
              for (const id of fill) {
                if (ids.includes(id)) continue
                const nextIds = [...ids, id]
                if (affordable(nextIds, level)) layer.push({ ids: nextIds, penalty })
              }
            }
          }
        }
      }
    }

    plans = [...boards.values()].sort((a, b) => b.score - a.score).slice(0, beamWidth)
  }
  return plans[0].route
}
