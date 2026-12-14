import {
  ArrowRightLeft,
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  ChevronRight,
  Gem,
  LockKeyhole,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react'
import {
  hero,
  collabs,
  synergies,
  roles,
  nameOf,
  namesOf,
  isFront,
  isTank,
  type Bond,
  type Roles,
  units,
} from './game'
import { gear, Face, Lineup, Badge, Equipment, asset, Dialog } from './display'

type GuideProps = {
  assigned: Roles
  route: Record<number, string[]>
  pool: string[]
  level: number
  inspect: (id: string) => void
  select: (level: number) => void
}
const timing = ['', '', '', '', '2-1', '2-5', '3-2', '3-5 / 4-1', '4-2 / 4-5', '5 阶段', '经济充足']
const instructions = [
  '',
  '',
  '',
  '',
  '优先用两星前排稳血，凑不齐合奏就先留在备战席。',
  '优先做通用输出装和肉装，保留利息，不为一张低费卡大搜。',
  '补足前排，留好下一阶段要用的牌。血量健康就攒钱升级。',
  '没有四费核心时先用两星打工，等替换牌都到手再一起换。',
  '先稳住前后排质量。掉血快就先把主坦或主 C 搜到两星，再存钱上九。',
  '开出九羁绊解锁史密奇。血量吃紧就留在九级补两星。',
  '先确认已累计 20 次灵光一闪，再升十找娑娜。客串乐队优先补能开出下一档的羁绊。',
]

function outgoingForSmeech(team: string[], pool: string[], late: string[]) {
  const { carry, tank } = roles(team, pool)
  return team.find((id) => {
    if (id === carry || id === tank || late.includes(id)) return false
    const swapped = team.filter((x) => x !== id).concat('Smeech')
    return (
      collabs(swapped, pool).length >= 3 &&
      swapped.filter(isTank).length >= 2 &&
      synergies(swapped, pool).active.length >= 9
    )
  })
}

export function Plan({ assigned, route, pool, level, inspect, select }: GuideProps) {
  const team = route[level],
    last = route[level - 1] ?? []
  const { tank, carry } = assigned
  const end = roles(route[9], pool)
  const incoming = team.filter((id) => !last.includes(id))
  const outgoing = last.filter((id) => !team.includes(id))
  const musicians = collabs(team, pool)
  const late = level >= 9
  const handoff =
    !late && !team.includes(end.carry) && hero[end.carry].role.slice(0, 2) === hero[carry].role.slice(0, 2)
  const transfer = route[9].includes(carry)
    ? '有拆卸器时再把输出装交给' + nameOf(end.carry) + '，保留' + nameOf(carry) + '。'
    : '换下' + nameOf(carry) + '时可回收装备，留给' + nameOf(end.carry) + '。'
  const substitute = level === 9 && route[10].includes('Smeech') && outgoingForSmeech(team, pool, route[10])
  return (
    <section className="panel guide-panel">
      <div className="panel-title">
        <h2>
          <AudioLines />
          过渡路线
        </h2>
        <span className="route-hint">按经济与血量调整升级节奏</span>
      </div>
      <div className="plan-content">
        {Object.keys(route)
          .map(Number)
          .map((l) => {
            const ids = route[l],
              prev = route[l - 1] ?? []
            return (
              <div key={l} className={'plan-line ' + (l === level ? 'active' : '')}>
                <button onClick={() => select(l)} aria-expanded={level === l}>
                  <strong>{l} 级</strong>
                  <span className="when">{timing[l]}</span>
                  <Lineup team={ids} />
                  <span className="line-change">
                    {l === 4
                      ? '开局'
                      : prev.every((id) => ids.includes(id))
                        ? '只补 1 张'
                        : '替换 ' + prev.filter((id) => !ids.includes(id)).length + ' 张'}
                  </span>
                  <ChevronRight size={16} />
                </button>
                {level === l && (
                  <div className="plan-note">
                    <p>
                      <b>上阵</b>
                      {namesOf(incoming)}{' '}
                      {outgoing.length > 0 && (
                        <>
                          <em /> <b>换下</b>
                          {namesOf(outgoing)}
                        </>
                      )}
                    </p>
                    <p>
                      {musicians.length >= 3
                        ? '保留' + namesOf(musicians) + '开合奏。'
                        : '当前可上 ' + musicians.length + ' 名合奏，优先保血。'}
                      {instructions[level]}
                    </p>
                    {level === 9 && route[10].includes('Smeech') && (
                      <p>
                        留 7 金币买史密奇。
                        {substitute
                          ? '可将' + nameOf(substitute) + '换成史密奇，保留三合奏和九羁绊。'
                          : '先留在备战席，升十后再换上。'}
                      </p>
                    )}
                    <p>
                      {nameOf(carry)}
                      {late ? '主输出' : '先带输出装'}，{nameOf(tank)}接肉装。{handoff && transfer}
                    </p>
                    {team
                      .filter((id) => hero[id].unlock)
                      .map((id) => (
                        <p className="task" key={id}>
                          <LockKeyhole size={14} />
                          <button onClick={() => inspect(id)}>{hero[id].name}</button>
                          {hero[id].unlock}
                        </p>
                      ))}
                  </div>
                )}
              </div>
            )
          })}
      </div>
    </section>
  )
}

export function GearPanel({
  assigned,
  team,
  pool,
  inspect,
}: {
  assigned: Roles
  team: string[]
  pool: string[]
  inspect: (id: string) => void
}) {
  const { tank, carry, secondary } = assigned
  return (
    <section className="panel equipment">
      <div className="panel-title">
        <h2>
          <Gem />
          核心装备
        </h2>
        <span className="route-hint">{team.length} 级</span>
      </div>
      <div className="gear-list">
        <Equipment id={carry} label="主 C" open={() => inspect(carry)} />
        <Equipment id={tank} label="主坦" open={() => inspect(tank)} />
        <Equipment
          id={secondary}
          label={isTank(secondary) ? '副坦' : '副 C'}
          open={() => inspect(secondary)}
        />
      </div>
      <div className="priority">
        <h3>
          <Sparkles size={16} />
          运营要点
        </h3>
        <p>
          {team.length >= 9
            ? '优先把' + nameOf(carry) + '和' + nameOf(tank) + '升到两星。'
            : '优先保留终局弈子，过渡牌不追三星。'}
          {synergies(team, pool).active.some((b) => b.name === '爵士乐')
            ? '爵士乐按已激活的非唯一羁绊数，给全队提供生命值和伤害增幅。'
            : '前排先合一件防装，再根据散件补主 C 的启动或输出装。'}
        </p>
      </div>
    </section>
  )
}

export function UnitInfo({
  id,
  team,
  pool,
  replace,
  close,
}: {
  id: string
  team: string[]
  pool: string[]
  replace?: () => void
  close: () => void
}) {
  const u = hero[id]
  const tags = synergies(team, pool)
  const active = tags.active.concat(tags.unique)
  const list = [...active, ...tags.pending].filter((t) => t.ids.includes(id))
  return (
    <Dialog title="弈子详情" close={close}>
      <div className="info">
        <div className="unit-title">
          <Face id={id} />
          <div>
            <h3>
              {u.name} <small className={'c' + u.cost}>{u.cost} 费</small>
            </h3>
            <p>
              {u.role} · {isFront(id) ? '前排' : '后排'} · {u.skill}
            </p>
          </div>
        </div>
        <div className="chips">
          {list.map((b) => (
            <span key={b.id} className={b.tier >= 0 ? 'lit' : ''}>
              <Badge bond={b} />
              {b.name} {b.count}
              {b.tier === -1 && '/' + b.levels[0]}
            </span>
          ))}
        </div>
        {u.unlock && (
          <p className="task">
            <LockKeyhole size={15} />
            解锁条件 · {u.unlock}
          </p>
        )}
        <h4>推荐装备</h4>
        <div className="item-list">
          {gear[id].map((item, i) => (
            <div key={i}>
              <img src={asset('items/' + item)} alt="" />
              {item}
            </div>
          ))}
        </div>
      </div>
      {replace && (
        <footer>
          <button className="primary" onClick={replace}>
            <ArrowRightLeft size={16} />
            替换弈子
          </button>
        </footer>
      )}
    </Dialog>
  )
}

export function TraitInfo({ bond, pool, close }: { bond: Bond; pool: string[]; close: () => void }) {
  const group = (
    bond.name === '合奏'
      ? [...pool, 'Sona']
      : units.filter((u) => u.traits.includes(bond.name)).map((u) => u.id)
  ).filter((id) => !bond.ids.includes(id))
  return (
    <Dialog
      title={
        <>
          <Badge bond={bond} />
          {bond.name}
        </>
      }
      close={close}
    >
      <div className="info">
        <div className="tiers-large">
          {bond.levels.map((n, i) => (
            <span key={n} className={i === bond.tier ? 'lit' : ''}>
              {n}
            </span>
          ))}
        </div>
        <p>
          当前 {bond.count} {bond.name === 'K/DA' ? '星' : '人'}，
          {bond.tier === -1
            ? '还差 ' + (bond.levels[0] - bond.count) + ' 激活。'
            : '已激活 ' + bond.levels[bond.tier] + ' 档，计入 1 个有效羁绊。'}
        </p>
        {bond.name === 'K/DA' && <p>K/DA 按不同弈子的总星级激活，这里保守按每人一星算。</p>}
        {bond.name === '合奏' && <p>玩家对战中累计触发 20 次灵光一闪，达到 10 级后可解锁娑娜。</p>}
        {bond.name === '爵士乐' && <p>每多激活一个非唯一羁绊，全队获得额外生命值和伤害增幅。</p>}
        <h4>已上阵</h4>
        <Lineup team={bond.ids} />
        <p>{namesOf(bond.ids)}</p>
        {!!group.length && (
          <>
            <h4>未上阵</h4>
            <Lineup team={group} />
            <p>{namesOf(group)}</p>
          </>
        )}
      </div>
    </Dialog>
  )
}

export function Help({ close, team, pool }: { close: () => void; team: string[]; pool: string[] }) {
  const { active, unique } = synergies(team, pool)
  return (
    <Dialog title="使用说明" close={close}>
      <div className="info help-info">
        <h3>
          <Sparkles />
          录入当局合奏
        </h3>
        <p>
          点击「编辑弈子」，选中本局的 5–6 名合奏弈子，至少指定 3
          名即可计算。可粘贴用空格或顿号分隔的名单，也可按外号或首字母找人。名单不全时，只把已输入的弈子算作合奏。
        </p>
        <h3>
          <BadgeCheck />
          九羁绊怎么算
        </h3>
        <p>
          9 人口同时激活至少 9 个非唯一羁绊，其中必须有 3 名或更多合奏弈子。心之钢、R&amp;B
          一人即开。按无转职、全员一星计算，K/DA 按总星级，娑娜的客串羁绊未预先计入。
        </p>
        <p className="help-callout">
          当前 {team.length} 人，共 {active.length} 个有效羁绊。
          {unique.length ? '未计入的专属羁绊有' + unique.map((t) => t.name).join('、') + '。' : ''}
        </p>
        <h3>
          <Swords />
          阵容选择
        </h3>
        <p>
          优先考虑爵士乐、前排厚度、四费以上后排输出和过渡成本。默认先选免任务的一至四费卡，找不到时会扩展到五费与本局合奏任务卡。解锁要求见弈子详情和过渡路线。推荐是按阵容结构推算，实战还取决于星级、装备和来牌。
        </p>
        <h3>
          <Shield />从 9 级到 10 级
        </h3>
        <p>
          9 级满足条件后可解锁史密奇。合奏弈子在玩家对战中累计 20 次灵光一闪，且升到 10
          级后可解锁娑娜。建议先稳血，有余钱再冲十。
        </p>
        <h3>
          <ArrowRightLeft />
          调整和保存
        </h3>
        <p>
          点击阶段查看该级站位，拖动弈子可换位。键盘使用空格选择起点和终点。点击九级弈子可换人并重算。收藏保存在当前浏览器，复制得到可分享的文字清单。
        </p>
        <div className="sources">
          S19 · 2026-12-14 数据快照
          <a href="https://www.dataj.cc/hero" target="_blank" rel="noreferrer">
            装备统计
            <ArrowUpRight />
          </a>
          <a href="https://op.gg/zh-cn/tft/collab" target="_blank" rel="noreferrer">
            合奏池
            <ArrowUpRight />
          </a>
          <a href="https://mydown.yesky.com/news/389044.html" target="_blank" rel="noreferrer">
            解锁条件
            <ArrowUpRight />
          </a>
        </div>
      </div>
    </Dialog>
  )
}
