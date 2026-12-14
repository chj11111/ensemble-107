import { hero, units, traits, isTank, isFront, synergies, collabs } from './game'

// Bits track the number of different units sharing a trait. Even the most
// demanding first breakpoint only needs three. Unique traits never get bits.
const countable = traits.filter((t) => !t.unique)
const bit = (name: string) => {
  const i = countable.findIndex((t) => t.name === name)
  return i < 0 ? 0 : 1 << i
}
const first = (n: number) => countable.reduce((m, t) => m | (t.levels[0] === n ? bit(t.name) : 0), 0)
const one = first(1),
  two = first(2),
  three = first(3)
const jazz = bit('爵士乐'),
  collab = bit('合奏')
const teamBuff = bit('主唱') | bit('编舞师') | bit('护卫') | bit('天才') | bit('法师') | bit('经纪人')

function size(n: number) {
  n = n - ((n >>> 1) & 0x55555555)
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333)
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

const choices = units
  .filter((u) => u.cost < 7)
  .map((u) => ({
    id: u.id,
    mask: u.traits.reduce((m, t) => m | bit(t), 0),
    tank: +isTank(u.id),
    front: +isFront(u.id),
    cost: u.cost,
    tankCore: +(isTank(u.id) && u.cost >= 4),
    carry: +(!isFront(u.id) && u.cost >= 4),
    task: !!u.unlock,
  }))
type Choice = (typeof choices)[number] & { music: boolean }
type State = {
  team: string[]
  once: number
  twice: number
  thrice: number
  active: number
  front: number
  tanks: number
  bigTank: number
  carry: number
  gold: number
  music: number
  value: number
  score: number
  start: number
}

const empty: State = {
  team: [],
  once: 0,
  twice: 0,
  thrice: 0,
  active: 0,
  front: 0,
  tanks: 0,
  bigTank: 0,
  carry: 0,
  gold: 0,
  music: 0,
  value: 0,
  score: 0,
  start: 0,
}
function add(s: State, u: Choice, start: number, prefer: string[]) {
  const once = s.once | u.mask,
    twice = s.twice | (s.once & u.mask),
    thrice = s.thrice | (s.twice & u.mask)
  const active = (once & one) | (twice & two) | (thrice & three)
  const tanks = s.tanks + u.tank,
    front = s.front + u.front,
    carry = s.carry + u.carry,
    bigTank = s.bigTank + u.tankCore
  const gold = s.gold + Number(u.cost === 5)
  const music = s.music + Number(u.music)
  const value =
    s.value +
    [0, 0, 1.25, 2.7, 4.6, 5][u.cost] +
    (u.music && u.cost <= 3 ? 0.8 : 0) +
    (u.music && u.carry ? 1.7 : 0) -
    (u.task ? 5 : 0) +
    (prefer.includes(u.id) ? 6 : 0)
  const final = s.team.length === 8
  // Potential breakpoints guide partial states. On the final board the
  // front line, four-cost DPS, Jazz and team-wide bonuses take precedence.
  const count = size(active)
  const score =
    value +
    count * (final ? 4 : 8) +
    (final ? 0 : size(once & two & ~twice) * 1.95 + size(once & three) * 0.66 + size(twice & three) * 1.2) +
    (active & jazz ? 11 : !final && once & jazz ? 3.7 : 0) +
    (thrice & jazz ? 3 : 0) +
    size(active & teamBuff) * 1.6 +
    (carry ? 7 : 0) +
    (bigTank ? 6.3 : 0) +
    (tanks >= 3 ? 3 : 0) +
    (music === 3 ? 1.5 : music >= 5 ? 4 : 0) -
    Math.max(0, front - 5) * 3 -
    gold * 1.35 -
    (final ? Math.abs(4 - front) * 2.3 : 0)
  return {
    team: [...s.team, u.id],
    once,
    twice,
    thrice,
    active,
    tanks,
    front,
    carry,
    bigTank,
    gold,
    music,
    value,
    score,
    start,
  }
}

export type Options = { include?: string[]; exclude?: string[]; prefer?: string[]; allowFive?: boolean }
export function validTeam(team: string[], pool: string[]) {
  return (
    new Set(team).size === 9 &&
    team.length === 9 &&
    team.every((id) => hero[id]?.cost <= 5) &&
    team.filter((id) => id.startsWith('Akali')).length <= 1 &&
    collabs(team, pool).length >= 3 &&
    synergies(team, pool).active.length >= 9 &&
    team.filter(isTank).length >= 2 &&
    team.filter(isFront).length >= 3 &&
    team.some((id) => hero[id].cost >= 4 && !isFront(id))
  )
}

function search(pool: string[], options: Options, width: number, allowFive: boolean) {
  const { include = [], exclude = [], prefer = [] } = options
  const sorted: Choice[] = choices
    .filter(
      (u) =>
        !exclude.includes(u.id) &&
        (include.includes(u.id) ||
          (allowFive && pool.includes(u.id)) ||
          (!u.task && (u.cost < 5 || allowFive))),
    )
    .map((u) => ({
      ...u,
      music: pool.includes(u.id),
      mask: u.mask | (pool.includes(u.id) ? collab : 0),
    }))
  const forced = sorted.filter((u) => include.includes(u.id))
  if (forced.length !== include.length) return []
  // Enumerate every possible triple, including any pinned Collab units.
  const music = sorted
    .filter((u) => u.music && !include.includes(u.id))
    .sort((a, b) => pool.indexOf(a.id) - pool.indexOf(b.id))
  let states: State[] = []
  const seed = (s: State, at: number) => {
    if (s.team.length > 9 || s.gold > 3) return
    if (s.music >= 3) {
      states.push(s)
      return
    }
    for (let i = at; i < music.length; i++) seed(add(s, music[i], 0, prefer), i + 1)
  }
  seed(
    forced.reduce((s, u) => add(s, u, 0, prefer), empty),
    0,
  )
  if (!states.length) return []
  // Complete each seed with an ordered, bounded search. Keeping broad team
  // synergies early in the order prevents them being pruned before activation.
  const followers = sorted
    .filter((u) => !include.includes(u.id))
    .sort(
      (a, b) =>
        Number(!!(b.mask & jazz)) - Number(!!(a.mask & jazz)) ||
        size(b.mask) - size(a.mask) ||
        b.cost - a.cost ||
        b.tank - a.tank,
    )
  while (states.length && states[0].team.length < 9) {
    const next: State[] = []
    const remaining = 8 - states[0].team.length
    for (const s of states) {
      for (let i = s.start; i < followers.length - remaining; i++) {
        const u = followers[i]
        if (s.team.includes(u.id) || (u.cost === 5 && s.gold >= 2)) continue
        if (u.music && !include.length && pool.indexOf(s.team[2]) > pool.indexOf(u.id)) continue
        const candidate = add(s, u, i + 1, prefer)
        if (
          candidate.tanks + remaining < 2 ||
          candidate.carry + remaining < 1 ||
          candidate.front + remaining < 3
        )
          continue
        if (remaining === 0 && (size(candidate.active) < 9 || candidate.front > 6)) continue
        next.push(candidate)
      }
    }
    states = next.sort((a, b) => b.score - a.score).slice(0, width)
  }
  const accepted: State[] = []
  const seen = new Set<string>()
  for (const s of states) {
    const key = [...s.team].sort().join(',')
    if (seen.has(key) || !validTeam(s.team, pool)) continue
    seen.add(key)
    accepted.push(s)
    if (accepted.length === 150) break
  }
  // Prefer substantively different boards for "换一套".
  const result: string[][] = []
  while (accepted.length && result.length < 6) {
    const adjusted = (s: State) =>
      s.score -
      result.reduce((v, t) => v + Math.max(0, s.team.filter((x) => t.includes(x)).length - 5) * 3.7, 0)
    const best = accepted.reduce((a, b) => (adjusted(a) >= adjusted(b) ? a : b))
    result.push(best.team)
    accepted.splice(accepted.indexOf(best), 1)
  }
  return result
}

export function solve(pool: string[], options: Options = {}) {
  if (
    pool.length < 3 ||
    pool.length > 6 ||
    new Set(pool).size !== pool.length ||
    pool.some((id) => !hero[id] || hero[id].cost === 7)
  )
    return []
  const ordered = [...pool].sort((a, b) => hero[a].cost - hero[b].cost || a.localeCompare(b))
  const fast = search(ordered, options, 1000, !!options.allowFive)
  if (fast.length) return fast
  return search(ordered, options, 6500, true)
}
