import test from 'node:test'
import assert from 'node:assert/strict'
import { mark } from '../src/marks'
import sources from '../docs/mobile-sources.json'
import {
  groups,
  hero,
  units,
  traits,
  synergies,
  position,
  isTank,
  isFront,
  collabs,
  lateTeam,
  routeRoles,
} from '../src/game'
import gear from '../src/data/gear.json'
import { solve, validTeam } from '../src/solver'
import { parseNames, matches } from '../src/search'
import { transition } from '../src/transitions'

test('S19 弈子、羁绊和装备都有完整的资源映射与离线标识', () => {
  function verifyAsset(path: string) {
    assert.ok(
      sources.some((s) => s.path === path + '.png'),
      path,
    )
    assert.ok(mark(path).startsWith('data:image/svg+xml'), path)
  }
  assert.equal(units.length, 94)
  assert.equal(traits.filter((t) => !t.unique).length, 28)
  assert.equal(units.filter((u) => u.unlock).length, 32)
  for (const u of units) {
    verifyAsset('champions/' + u.id)
    assert.ok(u.traits.every((name) => traits.some((t) => t.name === name)))
    const items = gear[u.id as keyof typeof gear]
    assert.equal(items.length, 3)
    for (const name of items) verifyAsset('items/' + name)
  }
  for (const t of traits) verifyAsset('traits/' + t.id)
})

test('心之钢、R&B 计入，独特羁绊及两张一星 K/DA 不计入', () => {
  const team = ['KSante', 'Mel', 'Garen', 'Ahri', 'Leona']
  const result = synergies(team, [])
  assert.deepEqual(result.active.map((b) => b.name).sort(), ['R&B', '心之钢', '护卫', '编舞师'].sort())
  assert.ok(result.unique.some((b) => b.name === '合成器浪潮'))
  assert.ok(result.pending.some((b) => b.name === 'K/DA'))
  assert.equal(synergies([...team, 'Neeko', 'Neeko'], []).active.find((b) => b.name === 'K/DA')?.count, 3)
  assert.ok(!synergies(['Ahri', 'KSante', 'KSante'], groups[1]).active.some((b) => b.name === '合奏'))
  const ref = ['Galio', 'Illaoi', 'Jax', 'KSante', 'Lucian', 'Bard', 'Senna', 'Yuumi', 'Mel']
  assert.equal(synergies(ref, []).active.length, 9)
  assert.equal(synergies(['Vi', 'Jax'], []).active[0].name, '电子舞曲')
})

test('40 组首选与备选逐级验证', () => {
  assert.equal(groups.length, 40)
  let smeech = 0
  for (const pool of groups) {
    const teams = solve(pool)
    assert.equal(teams.length, 6)
    assert.equal(new Set(teams.map((t) => [...t].sort().join())).size, teams.length)
    assert.ok(teams[0].some((id) => isTank(id) && hero[id].cost === 4))
    assert.ok(synergies(teams[0], pool).active.some((b) => b.name === '爵士乐'))
    for (const team of teams) {
      assert.ok(validTeam(team, pool))
      assert.ok(team.every((id) => hero[id].cost <= 4 && !hero[id].unlock))
      const route = transition(team, pool)
      route[10] = lateTeam(team, pool)
      const assignments = routeRoles(route, pool)
      assert.ok(route[10].includes('Sona'))
      if (route[10].includes('Smeech')) smeech++
      assert.ok(synergies(route[10], pool).active.length >= 9)
      for (let l = 4; l <= 10; l++) {
        const ids = route[l]
        const msg = [pool, team, l, ids].join(' ')
        assert.ok(ids.length === l && new Set(ids).size === l, msg)
        assert.ok(
          ids.every((id) => hero[id].cost <= [0, 0, 0, 0, 2, 2, 3, 4, 4, 4, 7][l]),
          msg,
        )
        assert.ok(collabs(ids, pool).length >= 3, msg)
        assert.ok(
          ids.filter(isFront).length >= 2 && ids.some(isTank) && ids.some((id) => !isFront(id)),
          msg,
        )
        if (l > 4) assert.ok(route[l - 1].filter((x) => !ids.includes(x)).length <= (l === 9 ? 0 : 2), msg)
        assert.deepEqual(position(ids, pool, assignments[l]).filter(Boolean).sort(), [...ids].sort())
        assert.equal(new Set(Object.values(assignments[l])).size, 3)
        assert.ok(Object.values(assignments[l]).every((id) => ids.includes(id)))
      }
    }
  }
  console.log('保留九羁绊且同时上阵双七费', smeech, '/ 240')
})

test('自定义池、换人、任务棋子与非法输入', () => {
  const pool = groups[1]
  const base = solve(pool)[0]
  const alt = solve(pool, { include: ['Leona'], exclude: ['Shyvana'], prefer: base, allowFive: true })
  assert.ok(alt.length)
  for (const team of alt)
    assert.ok(team.includes('Leona') && !team.includes('Shyvana') && validTeam(team, pool))
  assert.deepEqual(solve(['Ahri', 'Mel']), [])
  assert.deepEqual(solve(['Mel', 'Mel', 'Ahri']), [])
  assert.deepEqual(solve(['Mel', 'Ahri', 'Sona']), [])
  assert.deepEqual(solve(['Ahri', 'Mel', 'unknown']), [])
  for (const g of [
    ['Elise', 'Karthus', 'Qiyana'],
    ['Mel', 'Ahri', 'Jhin'],
    ['Jinx', 'KSante', 'Galio'],
    ['Vayne', 'Jax', 'Rell', 'Jhin'],
  ]) {
    const [team] = solve(g)
    assert.ok(team && validTeam(team, g))
    const route = transition(team, g)
    assert.ok(route[4].every((x) => hero[x].cost <= 2))
  }
})

test('中文别称、拼音和粘贴多名弈子', () => {
  assert.ok(matches('Ahri', '狐狸') && matches('Ahri', 'al'))
  assert.deepEqual(parseNames('蜘蛛 死歌，琪亚娜、奎桑提 阿狸 狐狸'), { ids: groups[1], unknown: [] })
  assert.deepEqual(parseNames('jks、错误名字').unknown, ['jks', '错误名字'])
})
