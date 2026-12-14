import data from './data/roster.json'
export { default as groups } from './data/groups.json'

export type Unit = (typeof data.units)[number]
export type Trait = (typeof data.traits)[number]
export const units = data.units
export const traits = data.traits
export const hero: Record<string, Unit> = Object.fromEntries(units.map((u) => [u.id, u]))
export const trait: Record<string, Trait> = Object.fromEntries(traits.map((t) => [t.name, t]))
export const nameOf = (id: string) =>
  hero[id].name.split(/[·（]/)[0].replace('努努和威朗普', '努努').replace('蒙多医生', '蒙多')
export const namesOf = (ids: string[]) => ids.map(nameOf).join('、')
export const costOf = (ids: string[]) => ids.reduce((s, id) => s + hero[id].cost, 0)
export const isTank = (id: string) => hero[id].role.includes('坦克')
export const isFront = (id: string) => hero[id].range < 3
export const isCollab = (id: string, pool: string[]) => id === 'Sona' || pool.includes(id)
export const collabs = (team: string[], pool: string[]) => team.filter((id) => isCollab(id, pool))

export function synergies(team: string[], pool: string[]) {
  const members = new Map<string, string[]>()
  for (const id of new Set(team)) {
    const tags = new Set(hero[id].traits)
    if (pool.includes(id)) tags.add('合奏')
    for (const t of tags) {
      if (!members.has(t)) members.set(t, [])
      members.get(t)!.push(id)
    }
  }
  // Every unit counts as one star. This is also the lower bound for K/DA.
  const all = Array.from(members, ([name, ids]) => {
    const t = trait[name]
    const tier = t.levels.filter((n) => n <= ids.length).length - 1
    return { ...t, ids, count: ids.length, tier, color: t.colors[tier] || 0 }
  }).sort(
    (a, b) =>
      Number(b.name === '合奏') - Number(a.name === '合奏') ||
      b.color - a.color ||
      b.count - a.count ||
      traits.indexOf(trait[a.name]) - traits.indexOf(trait[b.name]),
  )
  return {
    active: all.filter((t) => !t.unique && t.tier >= 0),
    unique: all.filter((t) => t.unique),
    pending: all.filter((t) => t.tier < 0),
  }
}

export type Bond = ReturnType<typeof synergies>['active'][number]

export function roles(team: string[], pool: string[]) {
  const active = synergies(team, pool).active.map((t) => t.name)
  const rank = (id: string) => {
    const u = hero[id]
    const bonus: Record<string, number> = {
      Sona: 10,
      Smeech: 3,
      Ahri: 0.68,
      Mel: 0.56,
      Jhin: 0.5,
      Leona: 0.5,
      DrMundo: 0.5,
      Garen: 0.52,
      Alune: -0.45,
    }
    return (
      u.cost +
      (bonus[id] || 0) +
      (isCollab(id, pool) ? 0.49 : 0) +
      0.32 * u.traits.filter((t) => active.includes(t)).length
    )
  }
  const order = [...team].sort((a, b) => rank(b) - rank(a))
  const tank = order.find(isTank) || order.find(isFront) || order[order.length - 1]
  const damage = order.filter((id) => !isTank(id) && id !== tank)
  const carry =
    damage.find(
      (id) => !isFront(id) && (hero[id].cost >= 4 || hero[id].cost >= hero[damage[0]].cost - 1),
    ) ||
    damage[0] ||
    order.find((id) => id !== tank)!
  const secondary = damage.find((id) => id !== carry) || order.find((id) => id !== tank && id !== carry)!
  return { carry, tank, secondary }
}

// A 10th seat always goes to Sona. Try to fit Smeech without sacrificing the two goals.
export function lateTeam(team: string[], pool: string[]) {
  const { tank, carry } = roles(team, pool)
  let best = team.concat('Sona')
  let high = -Infinity
  const allowed = units.filter((u) => !u.unlock && u.cost <= 5 && !team.includes(u.id))
  const consider = (removed: string[], add?: string) => {
    const keep = team.filter((id) => !removed.includes(id))
    const ids = keep.concat(add ? [add, 'Smeech', 'Sona'] : ['Smeech', 'Sona'])
    if (collabs(ids, pool).length < 3 || ids.filter(isTank).length < 2) return
    const { active } = synergies(ids, pool)
    if (active.length < 9) return
    const score =
      active.length * 2 +
      costOf(ids) -
      removed.length * 5 -
      (removed.includes(tank) ? 7 : 0) -
      (removed.includes(carry) ? 7 : 0) +
      (active.some((t) => t.name === '爵士乐') ? 5 : 0) -
      Math.abs(ids.filter(isFront).length - 5)
    if (score > high) {
      best = ids
      high = score
    }
  }
  for (const id of team) consider([id])
  if (high === -Infinity || !best.includes(tank) || !best.includes(carry)) {
    for (let i = 0; i < team.length; i++)
      for (let j = i + 1; j < team.length; j++) {
        const pair = [team[i], team[j]]

        for (const unit of allowed) consider(pair, unit.id)
      }
  }
  return best
}

export type Roles = ReturnType<typeof roles>
export function routeRoles(route: Record<number, string[]>, pool: string[]) {
  const result: Record<number, Roles> = { 9: roles(route[9], pool), 10: roles(route[10], pool) }
  // While levelling, leave items on their current holder until a replacement
  // is needed or the intended level-nine carry or tank arrives.
  for (let l = 4; l <= 8; l++) {
    const team = route[l],
      last = result[l - 1],
      end = result[9]
    const ranked = roles(team, pool)
    const sameType = (id: string) => hero[id].role.slice(0, 2) === hero[end.carry].role.slice(0, 2)
    const candidates = team
      .filter((id) => !isFront(id) && sameType(id))
      .sort((a, b) => hero[b].cost - hero[a].cost)
    const carry = team.includes(end.carry)
      ? end.carry
      : last && team.includes(last.carry) && (sameType(last.carry) || !candidates.length)
        ? last.carry
        : candidates[0] || ranked.carry
    const tank = team.includes(end.tank)
      ? end.tank
      : last && team.includes(last.tank) && isTank(last.tank)
        ? last.tank
        : ranked.tank
    if (carry === tank) {
      result[l] = ranked
      continue
    }
    const rest = [ranked.carry, ranked.secondary, ranked.tank, ...team].filter(
      (id) => id !== carry && id !== tank,
    )
    result[l] = { carry, tank, secondary: rest.find((id) => !isTank(id)) || rest[0] }
  }
  return result
}
export function position(team: string[], pool: string[], assigned = roles(team, pool)) {
  const board: string[] = Array(28).fill('')
  const { carry, tank, secondary } = assigned
  const front = team
    .filter(isFront)
    .sort(
      (a, b) =>
        Number(b === tank) - Number(a === tank) ||
        Number(isTank(b)) - Number(isTank(a)) ||
        hero[b].cost - hero[a].cost,
    )
  const back = team
    .filter((x) => !isFront(x))
    .sort(
      (a, b) =>
        Number(b === carry) - Number(a === carry) ||
        Number(b === secondary) - Number(a === secondary) ||
        hero[b].cost - hero[a].cost,
    )
  const frontline = front.length >= 5 ? [3, 1, 5, 2, 4, 9, 11, 0, 6, 10] : [3, 1, 5, 10]
  const backline = back.length >= 5 ? [26, 21, 24, 16, 18, 27, 22, 20, 14, 15] : [26, 21, 24, 17]
  front.forEach((id, i) => (board[frontline[i]] = id))
  back.forEach((id, i) => (board[backline[i]] = id))
  return board
}
