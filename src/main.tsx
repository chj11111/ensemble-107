import { useState, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  BookOpen,
  Check,
  ChevronRight,
  PencilLine,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  CircleHelp,
} from 'lucide-react'
import {
  groups,
  hero,
  synergies,
  lateTeam,
  position,
  nameOf,
  namesOf,
  roles,
  routeRoles,
  isTank,
  collabs,
  type Bond,
} from './game'
import { solve } from './solver'
import { transition } from './transitions'
import { Face, asset, Dialog, Lineup, gear } from './display'
import { Board, Bonds } from './Board'
import { Picker, Replace } from './Picker'
import { UnitInfo, TraitInfo, Help, GearPanel, Plan } from './Guide'
import './style.css'

type Boards = Record<number, string[]>
type Session = {
  pool: string[]
  teams: string[][]
  index: number
  boards: Boards
  five: boolean
  example?: boolean
}
type Modal = 'picker' | 'favorites' | 'info' | 'help' | 'trait' | 'replace' | 'copy' | ''
type Favorite = { key: string; pool: string[]; team: string[]; boards: Boards; five: boolean }
const defaultPool = groups[1]
const prefKey = 'concert107-s19-v1'
function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(prefKey + key) || 'null')
  } catch {
    return null
  }
}
function store(key: string, x: unknown) {
  try {
    localStorage.setItem(prefKey + key, JSON.stringify(x))
    return true
  } catch {
    return false
  }
}
function valid(list: string[]) {
  return Array.isArray(list) && list.every((id) => hero[id])
}
function load() {
  const s = read<Session>('draft')
  if (s && valid(s.pool) && valid(s.teams?.[s.index]) && s.teams[s.index].length === 9) return s
  return {
    pool: defaultPool,
    teams: solve(defaultPool),
    index: 0,
    boards: {},
    five: false,
    example: true,
  } as Session
}
function logo() {
  return (
    <svg viewBox="0 0 56 46" className="logo" aria-hidden="true">
      <defs>
        <linearGradient id="logo" x1="0%" x2="88%" y1="91%" y2="4%">
          <stop stopColor="#58e6ff" />
          <stop offset=".43" stopColor="#9b7bff" />
          <stop offset="1" stopColor="#ff56b4" />
        </linearGradient>
      </defs>
      <path
        d="M3 25 10 13l5 2-6 18zm9 9 8-27 8-4-12 37zm9 6 9-29 7 3-8 25-6 4zm12-4 10-33 5 7-7 23-9 7zm11-6 4-12 5 5z"
        fill="url(#logo)"
      />
    </svg>
  )
}
const keyOf = (pool: string[], team: string[]) => [...pool].sort().join() + ':' + [...team].sort().join()
function App() {
  const [session, setSession] = useState<Session>(load)
  const { pool, teams, index, boards, five, example } = session
  const team = teams[index]
  const [level, setLevel] = useState(9)
  const [modal, setModal] = useState<Modal>('')
  const [unit, setUnit] = useState('')
  const [bond, setBond] = useState<Bond>()
  const [highlight, setHighlight] = useState<string[]>([])
  const [toast, setToast] = useState('')
  const [copyText, setCopyText] = useState('')
  const [draft, setDraft] = useState<string[]>([])
  const [favs, setFavs] = useState<Favorite[]>(() => read<Favorite[]>('saved') || [])
  const timer = useRef(0)
  const route = useMemo<Record<number, string[]>>(
    () => ({ ...transition(team, pool), 10: lateTeam(team, pool) }),
    [team, pool],
  )
  const assignments = useMemo(() => routeRoles(route, pool), [route, pool])
  const assigned = assignments[level]
  const current = route[level]
  const board = boards[level] || position(current, pool, assigned)
  const key = keyOf(pool, team)
  const saved = favs.some((f) => f.key === key)
  function notify(s: string) {
    clearTimeout(timer.current)
    setToast(s)
    timer.current = window.setTimeout(() => setToast(''), 2500)
  }
  function close() {
    setModal('')
    setHighlight([])
  }
  function write(next: Session) {
    setSession(next)
    store('draft', next)
  }
  function show(next: Session) {
    write(next)
    close()
    setLevel(9)
  }
  function select(l: number) {
    setLevel(l)
    setHighlight([])
  }
  function edit(ids = pool) {
    setDraft(ids)
    setModal('picker')
  }
  function submit(ids: string[], answers: string[][], allowFive: boolean) {
    show({ pool: ids, teams: answers, index: 0, boards: {}, five: allowFive })
    const tasks = answers[0].filter((id) => hero[id].unlock)
    notify(tasks.length ? '已生成，需先解锁' + namesOf(tasks) : '已生成 ' + answers.length + ' 套阵容')
  }
  function shuffle() {
    const next =
      groups[
        (groups.findIndex((g) => g.length === pool.length && g.every((id) => pool.includes(id))) + 1) %
          groups.length
      ]
    show({ pool: next, teams: solve(next, { allowFive: five }), index: 0, boards: {}, five, example: true })
  }
  function change() {
    const n = (index + 1) % teams.length
    show({ ...session, index: n, boards: {} })
    notify('已切换到方案 ' + (n + 1) + ' / ' + teams.length)
  }
  function saveList(list: Favorite[]) {
    setFavs(list)
    return store('saved', list)
  }
  function remove(id: string) {
    saveList(favs.filter((f) => f.key !== id))
  }
  function save() {
    if (saved) {
      remove(key)
      notify('已取消收藏')
    } else {
      const ok = saveList([{ key, team, pool, boards, five }, ...favs])
      notify(ok ? '已加入我的收藏' : '浏览器限制存储，本次打开期间已收藏')
    }
  }
  function restore(f: Favorite) {
    const more = solve(f.pool, { allowFive: f.five }).filter((t) => keyOf(f.pool, t) !== f.key)
    show({ pool: f.pool, teams: [f.team, ...more], boards: f.boards, index: 0, five: f.five })
  }
  function arrange(ids: string[]) {
    const next = { ...boards, [level]: ids }
    write({ ...session, boards: next })
    if (saved) saveList(favs.map((f) => (f.key === key ? { ...f, boards: next } : f)))
  }
  function inspect(id: string) {
    setUnit(id)
    setModal('info')
  }
  async function copy() {
    const { carry, tank, secondary } = assigned
    const bonds = synergies(current, pool).active
    const text = [
      '金铲铲之战 S19 · 合奏107 · ' + level + ' 级',
      '本局合奏池　' + namesOf(pool),
      '上阵合奏　' + namesOf(collabs(current, pool)),
      '阵容　' + namesOf(current),
      bonds.length + ' 个有效羁绊　' + bonds.map((b) => b.count + b.name).join(' / '),
      ...[carry, tank, secondary].map(
        (id, i) =>
          ['主C', '主坦', isTank(secondary) ? '副坦' : '副C'][i] +
          ' ' +
          nameOf(id) +
          '　' +
          gear[id].join(' / '),
      ),
      '站位（从前到后，数字为列）',
      ...[0, 1, 2, 3].map(
        (r) =>
          '第' +
          (r + 1) +
          '排　' +
          (board
            .slice(r * 7, r * 7 + 7)
            .map((id, i) => (id ? i + 1 + nameOf(id) : ''))
            .filter(Boolean)
            .join('  ') || '空'),
      ),
      '运营路线',
      ...Object.entries(route).map(([n, ids]) => n + ' 级　' + namesOf(ids)),
      '史密奇需 9 级且激活 9 个非唯一羁绊。娑娜需 10 级且累计 20 次灵光一闪。',
      ...team.filter((id) => hero[id].unlock).map((id) => nameOf(id) + '　' + hero[id].unlock),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      notify('已复制阵容、出装和运营路线')
    } catch {
      setCopyText(text)
      setModal('copy')
    }
  }
  const help = () => setModal('help')
  return (
    <>
      <header className="top">
        <div className="shell top-inside">
          <div className="brand">
            {logo()}
            <strong>
              合奏<em>107</em>
            </strong>
          </div>
          <div className="season">
            <b>S19</b>棱彩音乐盛典
          </div>
          <nav>
            <button className="link" onClick={help}>
              <BookOpen />
              使用说明
            </button>
            <button className="link fave-link" onClick={() => setModal('favorites')}>
              <Star />
              我的收藏{!!favs.length && <span>{favs.length}</span>}
            </button>
          </nav>
        </div>
      </header>
      <main className="shell">
        <section className="banner">
          <img className="hero-art" src={asset('banner')} alt="" draggable={false} />
          <div className="banner-heading">
            <h1>
              <AudioLines />
              本局合奏弈子
            </h1>
            {example && <span className="sample">示例</span>}
            <button className="link" onClick={shuffle} title="切换到下一组常见合奏池">
              <RefreshCw />
              换一组
            </button>
          </div>
          <div className="pool-bar">
            <div className="pool">
              {pool.map((id) => (
                <button key={id} title={hero[id].name + ' · 点击编辑本局合奏'} onClick={() => edit()}>
                  <Face id={id} />
                  <span>{nameOf(id)}</span>
                </button>
              ))}
              {pool.length < 6 && (
                <button className="add" onClick={() => edit()} aria-label="添加合奏弈子">
                  <span>
                    <Plus />
                  </span>
                  <span>添加</span>
                </button>
              )}
            </div>
            <button className="primary edit" onClick={() => edit()}>
              <PencilLine size={17} />
              编辑弈子
            </button>
          </div>
        </section>
        <div className="dashboard">
          <Board
            key={key + level}
            {...{
              team: current,
              pool,
              level,
              board,
              arrange,
              inspect,
              change,
              copy,
              saved,
              save,
              highlight,
            }}
            reset={() => {
              arrange(position(current, pool, assigned))
              notify('已重置站位')
            }}
            selectLevel={select}
            canChange={teams.length > 1}
          />
          <Bonds
            team={current}
            pool={pool}
            inspect={(b) => {
              setBond(b)
              setModal('trait')
            }}
            hover={setHighlight}
            help={help}
          />
          <Plan
            assigned={assigned}
            route={route}
            pool={pool}
            level={level}
            inspect={inspect}
            select={select}
          />
          <GearPanel assigned={assigned} team={current} pool={pool} inspect={inspect} />
        </div>
        <footer className="foot">
          <span>金铲铲之战 · S19 阵容编辑器</span>
          <button className="link" onClick={help}>
            <CircleHelp />
            数据与规则
          </button>
        </footer>
      </main>
      {modal === 'picker' && <Picker initial={draft} five={five} close={close} submit={submit} />}
      {modal === 'info' && (
        <UnitInfo
          id={unit}
          team={current}
          pool={pool}
          close={close}
          replace={level === 9 ? () => setModal('replace') : undefined}
        />
      )}
      {modal === 'replace' && (
        <Replace
          out={unit}
          team={team}
          pool={pool}
          close={close}
          apply={(answers) => {
            show({ pool, teams: answers, index: 0, boards: {}, five })
            notify('已换入' + namesOf(answers[0].filter((id) => !team.includes(id))))
          }}
        />
      )}
      {modal === 'trait' && bond && <TraitInfo bond={bond} pool={pool} close={close} />}
      {modal === 'help' && <Help close={close} team={current} pool={pool} />}
      {modal === 'favorites' && (
        <Dialog
          title={
            <>
              <Star size={20} />
              我的收藏
            </>
          }
          close={close}
        >
          <div className="saved-list">
            {favs.map((f) => (
              <div className="saved" key={f.key}>
                <button onClick={() => restore(f)}>
                  <strong>
                    {nameOf(roles(f.team, f.pool).carry)}主 C · {synergies(f.team, f.pool).active.length}{' '}
                    羁绊 <ChevronRight size={15} />
                  </strong>
                  <Lineup team={f.team} />
                  <span>合奏池　{namesOf(f.pool)}</span>
                </button>
                <button className="icon" aria-label="移除收藏" onClick={() => remove(f.key)}>
                  <Trash2 />
                </button>
              </div>
            ))}
            {!favs.length && (
              <div className="empty">
                <Star size={28} />
                还没有收藏阵容<span>点击推荐阵容右上方的星标，即可在这里找回。</span>
              </div>
            )}
          </div>
        </Dialog>
      )}
      {modal === 'copy' && (
        <Dialog title="复制阵容" close={close}>
          <div className="info">
            <p>请复制下方已选中的阵容文本。</p>
            <textarea readOnly value={copyText} autoFocus onFocus={(e) => e.currentTarget.select()} />
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
