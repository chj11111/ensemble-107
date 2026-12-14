import { useRef, useState, type PointerEvent } from 'react'
import {
  AudioLines,
  BadgeCheck,
  Check,
  ChevronRight,
  CircleHelp,
  Coins,
  Copy,
  FlipHorizontal2,
  Hexagon,
  Layers,
  Music2,
  RotateCcw,
  Shuffle,
  Star,
  UserRound,
} from 'lucide-react'
import { asset, Note, Badge, styleVar } from './display'
import { hero, nameOf, isCollab, costOf, type Bond, synergies, namesOf } from './game'

type BoardProps = {
  team: string[]
  pool: string[]
  level: number
  board: string[]
  arrange: (ids: string[]) => void
  reset: () => void
  inspect: (id: string) => void
  change: () => void
  copy: () => void
  saved: boolean
  save: () => void
  selectLevel: (level: number) => void
  highlight: string[]
  canChange: boolean
}

const levels = [4, 5, 6, 7, 8, 9, 10]
function StageLights() {
  return (
    <svg className="stage-lights" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 900 410">
      <defs>
        <linearGradient id="beam">
          <stop stopColor="#ab7bff" stopOpacity=".25" />
          <stop offset="1" stopColor="#502d9a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="glimmer">
          <stop stopColor="#da96ff" stopOpacity=".42" />
          <stop offset="1" stopColor="#9340e7" stopOpacity="0" />
        </linearGradient>
        <g id="side">
          <path
            d="M0 0 80 0 275 324 220 324Z M86 0 104 0 289 309 269 309Z"
            fill="url(#beam)"
            opacity=".52"
          />
          <path
            fill="none"
            stroke="url(#glimmer)"
            d="M0 60 190 374 M12 0 210 328 M0 109 177 415 M0 341 L118 341 145 379 148 379 M0 335 86 335 104 312 161 312"
          />
          {Array.from({ length: 24 }, (_, i) => (
            <rect
              key={i}
              x={i * 6}
              y={196 - Math.cos(i * 4.66) * 15 - 17}
              width={3}
              height={34 + Math.cos(i * 4.66) * 30}
              fill="#b576ff"
              opacity={(24 - i) * 0.005}
            />
          ))}
        </g>
      </defs>
      <use href="#side" />
      <use href="#side" transform="translate(900 0) scale(-1 1)" />
      {Array.from({ length: 145 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 283.76) % 900}
          cy={(i * i * 17.4) % 410}
          r={i % 11 === 0 ? 1.35 : 0.72}
          fill={i % 3 ? '#b694ff' : '#fa7cfc'}
          opacity={(i % 7) * 0.085}
        />
      ))}
    </svg>
  )
}

export function Board({
  team,
  pool,
  level,
  board,
  arrange,
  reset,
  inspect,
  change,
  copy,
  saved,
  save,
  selectLevel,
  highlight,
  canChange,
}: BoardProps) {
  const drag = useRef<{ from: number; x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState(-1)
  const [target, setTarget] = useState(-1)
  const [picked, pick] = useState(-1)
  const [point, setPoint] = useState({ x: 0, y: 0 })
  const boardRef = useRef<HTMLDivElement>(null)
  function swap(from: number, to: number) {
    if (from !== to && from >= 0 && to >= 0) {
      const moved = [...board]
      ;[moved[from], moved[to]] = [moved[to], moved[from]]
      arrange(moved)
    }
    pick(-1)
  }
  const start = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (!board[i] || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { from: i, x: e.clientX, y: e.clientY }
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return
    const { from, x, y } = drag.current
    if (Math.hypot(e.clientX - x, e.clientY - y) < 5 && dragging === -1) return
    setDragging(from)
    const rect = boardRef.current!.getBoundingClientRect()
    setPoint({ x: e.clientX - rect.x, y: e.clientY - rect.y })
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-index]')
    setTarget(cell ? Number(cell.dataset.index) : -1)
  }
  function cancel() {
    drag.current = null
    setDragging(-1)
    setTarget(-1)
  }
  const end = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return
    const { from } = drag.current
    if (dragging === -1) {
      if (picked !== -1) swap(picked, from)
      else inspect(board[from])
    } else swap(from, target)
    e.currentTarget.releasePointerCapture(e.pointerId)
    cancel()
  }
  function mirror() {
    arrange(board.map((_, i) => board[i + 6 - 2 * (i % 7)]))
  }
  return (
    <section className="panel board-panel">
      <div className="panel-title">
        <h2>
          <span className="heading-icon">
            <Hexagon />
            <Hexagon />
            <Hexagon />
          </span>
          推荐阵容
        </h2>
        <div className="stats">
          <span title="上阵人数">
            <UserRound />
            {team.length}/{level}
          </span>
          <span className="gold" title="全员一星总价">
            <Coins />
            {costOf(team)}
          </span>
        </div>
        <div className="actions">
          <button
            className="link switch"
            onClick={change}
            disabled={!canChange}
            title="从当前合奏池换一套推荐阵容"
          >
            <Shuffle />
            换一套
          </button>
          <i />
          <button
            className={'icon ' + (saved ? 'favorite' : '')}
            title={saved ? '取消收藏' : '收藏阵容'}
            aria-label={saved ? '取消收藏' : '收藏阵容'}
            onClick={save}
          >
            <Star fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button className="icon" onClick={copy} title="复制阵容文本" aria-label="复制阵容">
            <Copy />
          </button>
        </div>
      </div>
      <div className="stage">
        <StageLights />
        <div className="grid-wrap" ref={boardRef}>
          {[0, 1, 2, 3].map((r) => (
            <div className="hex-row" key={r}>
              {board.slice(r * 7, r * 7 + 7).map((id, c) => {
                const i = r * 7 + c
                const music = id && isCollab(id, pool)
                return (
                  <button
                    key={i}
                    data-index={i}
                    aria-label={
                      id
                        ? hero[id].name + '，' + hero[id].cost + '费' + (music ? '，合奏' : '')
                        : '空位 ' + (r + 1) + ' 排 ' + (c + 1) + ' 列'
                    }
                    title={
                      id
                        ? hero[id].name + ' · ' + hero[id].traits.join(' / ') + (music ? ' / 合奏' : '')
                        : ''
                    }
                    className={
                      'tile ' +
                      (id ? 'occupied c' + hero[id].cost : 'vacant') +
                      (dragging === i ? ' dragging' : '') +
                      (target === i || picked === i ? ' drop' : '') +
                      (highlight.length && id && !highlight.includes(id) ? ' muted' : '')
                    }
                    onPointerDown={(e) => start(e, i)}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={cancel}
                    onClick={(e) => {
                      if (!e.detail || !id) {
                        if (picked >= 0) swap(picked, i)
                        else if (id) inspect(id)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === ' ') {
                        e.preventDefault()
                        if (picked >= 0) swap(picked, i)
                        else if (id) pick(i)
                      } else if (e.key === 'Escape') pick(-1)
                    }}
                  >
                    <span className="hex">
                      <span>{id && <img alt="" draggable={false} src={asset('champions/' + id)} />}</span>
                    </span>
                    {id && <strong>{nameOf(id)}</strong>}
                    {music && <Note />}
                  </button>
                )
              })}
            </div>
          ))}
          {dragging >= 0 && board[dragging] && (
            <img
              className="drag-ghost"
              style={{ left: point.x, top: point.y }}
              src={asset('champions/' + board[dragging])}
              alt=""
            />
          )}
        </div>
        <div className="stage-tools">
          <span>
            <Music2 fill="currentColor" strokeWidth={2.5} />
            合奏弈子
          </span>
          <i />
          <span className="drag-hint">拖动调整站位，点击查看弈子</span>
          <button className="link" onClick={mirror} title="左右镜像">
            <FlipHorizontal2 />
            镜像
          </button>
          <button className="link" onClick={reset} title="重置站位">
            <RotateCcw />
            重置
          </button>
        </div>
      </div>
      <div className="levels">
        <div className="level-label">
          <AudioLines />
          运营阶段
        </div>
        <div className="steps">
          {levels.map((l) => (
            <button
              className={l === level ? 'current' : ''}
              key={l}
              aria-pressed={l === level}
              onClick={() => selectLevel(l)}
            >
              <b>{l}</b>级{l === 9 ? <span>成型</span> : l === 10 ? <span>上限</span> : null}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

type BondsProps = {
  team: string[]
  pool: string[]
  inspect: (b: Bond) => void
  hover: (ids: string[]) => void
  help: () => void
}
export function Bonds({ team, pool, inspect, hover, help }: BondsProps) {
  const { active, unique, pending } = synergies(team, pool)
  const ready = active.length >= 9
  return (
    <section className="panel bonds-panel">
      <div className="panel-title">
        <h2>
          <Layers />
          激活羁绊
        </h2>
        <div className={'bond-count ' + (ready ? 'ready' : '')}>
          {ready && <Check strokeWidth={3} />}
          <b>{active.length}</b> / 9
        </div>
        <button className="icon" onClick={help} aria-label="羁绊计数规则" title="羁绊计数规则">
          <CircleHelp />
        </button>
      </div>
      <div className="bond-list" style={styleVar('--rows', active.length)}>
        {active.map((b) => (
          <button
            key={b.id}
            title={namesOf(b.ids)}
            className={'bond ' + (b.name === '合奏' ? 'ensemble' : '')}
            onClick={() => inspect(b)}
            onMouseEnter={() => hover(b.ids)}
            onMouseLeave={() => hover([])}
            onBlur={() => hover([])}
          >
            <Badge bond={b} />
            <strong>{b.count}</strong>
            <b>{b.name}</b>
            <span className="tiers">
              {b.levels.slice(0, 4).map((n, i) => (
                <span key={n} className={i === b.tier ? 'met' : ''}>
                  {n}
                </span>
              ))}
            </span>
          </button>
        ))}
        {!ready && <div className="missing">距离目标还差 {9 - active.length} 个羁绊</div>}
        {!ready &&
          pending.slice(0, Math.max(0, 7 - active.length)).map((b) => (
            <button key={b.id} className="bond inactive" onClick={() => inspect(b)}>
              <Badge bond={b} />
              <b>{b.name}</b>
              <span>
                {b.count} / {b.levels[0]}
              </span>
            </button>
          ))}
      </div>
      <button className="bond-bottom" onClick={help}>
        {ready ? <BadgeCheck /> : <CircleHelp />}
        {unique.length ? unique.length + ' 个专属羁绊未计入' : '仅计算非唯一羁绊'}
        <ChevronRight />
      </button>
    </section>
  )
}
