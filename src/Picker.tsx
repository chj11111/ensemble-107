import { useState } from 'react'
import {
  Search,
  Trash2,
  Sparkles,
  X,
  Check,
  Plus,
  WandSparkles,
  LockKeyhole,
  ArrowRight,
} from 'lucide-react'
import { groups, hero, units, nameOf, namesOf } from './game'
import { Dialog, Face, Lineup } from './display'
import { matches, parseNames } from './search'
import { solve } from './solver'

const poolUnits = units.filter((u) => u.cost <= 5)
type PickerProps = {
  initial: string[]
  five: boolean
  close: () => void
  submit: (pool: string[], teams: string[][], five: boolean) => void
}
export function Picker({ initial, five, close, submit }: PickerProps) {
  const [selected, setSelected] = useState(initial)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('弈子')
  const [cost, setCost] = useState(0)
  const [allowed, setAllowed] = useState(five)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  function update(ids: string[]) {
    if (ids.includes('AkaliKDA') && ids.includes('AkaliTrueDamage')) {
      setError('阿卡丽的两种形态无法同时解锁，请只选一种。')
      return
    }
    if (ids.length > 6) {
      setError('最多选择 6 名合奏弈子，请先移除一名。')
      return
    }
    setSelected(ids)
    setError('')
  }
  function toggle(id: string) {
    update(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }
  const multiple = tab === '弈子' && /[，,、\s;；+|／]/.test(query.trim())
  function readInput() {
    const { ids, unknown } = parseNames(query)
    if (unknown.length) {
      setError('未识别或有多个匹配，请核对「' + unknown.join('、') + '」')
      return
    }
    if (ids.length > 6) {
      setError('最多可输入 6 名不同的弈子')
      return
    }
    const result = multiple ? ids : [...new Set([...selected, ...ids])]
    update(result)
    if (result.length > 6 || (result.includes('AkaliKDA') && result.includes('AkaliTrueDamage'))) return
    setQuery('')
    return result
  }
  const visible = poolUnits.filter((u) => (!cost || cost === u.cost) && matches(u.id, query))
  const list = groups.filter((g) =>
    query
      .trim()
      .split(/[，,、\s]+/)
      .every((s) => g.some((x) => matches(x, s))),
  )
  const related = groups.filter((g) => selected.every((id) => g.includes(id)) && g.length > selected.length)
  function run() {
    if (working) return
    const pool = multiple ? readInput() : selected
    if (!pool) return
    if (pool.length < 3) {
      setError('请至少选择 3 名不同的合奏弈子。')
      return
    }
    setWorking(true)
    setTimeout(() => {
      try {
        const answers = solve(pool, { allowFive: allowed })
        if (!answers.length)
          setError('这组合奏暂时没有找到符合条件的九人口阵容，请核对当局名单或补全合奏池。')
        else submit(pool, answers, allowed)
      } finally {
        setWorking(false)
      }
    }, 10)
  }
  return (
    <Dialog
      wide
      close={close}
      title={
        <>
          <WandSparkles size={20} />
          编辑本局合奏
        </>
      }
    >
      <div className="picker-top">
        <div className="between">
          <span>选 3–6 名合奏弈子，10 级另配娑娜</span>
          <button
            className="link"
            onClick={() => {
              update([])
              setQuery('')
            }}
          >
            <Trash2 />
            清空
          </button>
        </div>
        <div className="selected">
          {Array.from({ length: 6 }, (_, i) => {
            const id = selected[i]
            return id ? (
              <button key={id} onClick={() => toggle(id)} title={'移除' + hero[id].name}>
                <Face id={id} />
                <span>{nameOf(id)}</span>
                <X />
              </button>
            ) : (
              <div key={i}>
                <Plus size={16} />
              </div>
            )
          })}
        </div>
        <div className="tabs">
          <button
            className={tab === '弈子' ? 'on' : ''}
            onClick={() => {
              setTab('弈子')
              setQuery('')
              setError('')
            }}
          >
            手动选择
          </button>
          <button
            className={tab === '组合' ? 'on' : ''}
            onClick={() => {
              setTab('组合')
              setQuery('')
              setError('')
            }}
          >
            常见组合 · 40
          </button>
        </div>
        <div className="filterbar">
          <div className="search">
            <Search size={17} />
            <input
              placeholder={
                tab === '弈子' ? '搜索名字、外号，或粘贴多名弈子' : '按弈子筛选组合，多个名字用空格分隔'
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && query.trim() && tab === '弈子')
                  readInput()
              }}
            />
            {query && (
              <button
                onClick={() => {
                  setQuery('')
                  setError('')
                }}
                aria-label="清除搜索"
              >
                <X size={16} />
              </button>
            )}
          </div>
          {tab === '弈子' && (
            <div className="filters">
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <button key={n} className={cost === n ? 'on c' + n : ''} onClick={() => setCost(n)}>
                  {n ? n + '费' : '全部'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="picker-scroll" key={tab + cost + query}>
        {tab === '弈子' ? (
          <>
            {multiple ? (
              <div className="empty">
                多名弈子会替换当前选择
                <button className="soft" onClick={readInput}>
                  导入名单 <ArrowRight size={15} />
                </button>
              </div>
            ) : (
              <>
                {selected.length > 0 && related.length > 0 && !query && (
                  <div className="matches">
                    匹配到 {related.length} 组常见组合
                    <button
                      className="link accent"
                      onClick={() => {
                        if (related.length === 1) update(related[0])
                        else {
                          setTab('组合')
                          setQuery(selected.map((id) => hero[id].name).join(' '))
                        }
                      }}
                    >
                      {related.length === 1 ? '一键补全' : '查看组合'}
                      <ArrowRight />
                    </button>
                  </div>
                )}
                <div className="chargrid">
                  {visible.map((u) => (
                    <button
                      aria-pressed={selected.includes(u.id)}
                      title={u.name + ' · ' + u.traits.join(' / ')}
                      key={u.id}
                      onClick={() => toggle(u.id)}
                    >
                      <Face id={u.id} selected={selected.includes(u.id)} />
                      <span>
                        {u.id.startsWith('Akali')
                          ? (u.id === 'AkaliKDA' ? 'KDA' : '真伤') + '阿卡丽'
                          : nameOf(u.id)}
                      </span>
                    </button>
                  ))}
                </div>
                {!visible.length && <div className="empty">没有匹配的弈子，试试其他名称或费用</div>}
              </>
            )}
          </>
        ) : (
          <div className="group-list">
            {list.map((g) => (
              <button
                key={g.join()}
                onClick={() => {
                  update(g)
                  setQuery('')
                  setTab('弈子')
                }}
              >
                <Lineup team={g} />
                <span>{namesOf(g)}</span>
                {selected.length === g.length && g.every((x) => selected.includes(x)) ? (
                  <Check className="accent" />
                ) : (
                  <Plus />
                )}
              </button>
            ))}
            {!list.length && <div className="empty">未收录这组搭配，可以手动选择</div>}
          </div>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <footer className="picker-foot">
        <label>
          <input type="checkbox" checked={!allowed} onChange={(e) => setAllowed(!e.target.checked)} />
          优先用免解锁的 1–4 费卡
        </label>
        <button className="primary" disabled={(!multiple && selected.length < 3) || working} onClick={run}>
          <Sparkles size={17} />
          {working ? '正在计算…' : multiple ? '导入并生成' : '生成阵容 · ' + selected.length + '/6'}
        </button>
      </footer>
    </Dialog>
  )
}

type ReplaceProps = {
  team: string[]
  pool: string[]
  out: string
  close: () => void
  apply: (teams: string[][]) => void
}
export function Replace({ team, pool, out, close, apply }: ReplaceProps) {
  const [query, setQuery] = useState('')
  const [chosen, choose] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const visible = poolUnits.filter((u) => !team.includes(u.id) && matches(u.id, query))
  function run() {
    setWorking(true)
    setTimeout(() => {
      try {
        const answers = solve(pool, { include: [chosen], exclude: [out], prefer: team, allowFive: true })
        if (answers.length) apply(answers)
        else setError('未找到能保留三合奏与九羁绊的替换方案，请尝试其他弈子。')
      } finally {
        setWorking(false)
      }
    }, 10)
  }
  return (
    <Dialog title={'替换' + nameOf(out)} close={close} wide>
      <div className="picker-top">
        <p>选择新弈子后会尽量保留原班底，自动调整其他位置以满足 3 合奏、9 羁绊。</p>
        <div className="search">
          <Search size={17} />
          <input placeholder="搜索弈子或羁绊" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>
      <div className="picker-scroll">
        <div className="chargrid">
          {visible.map((u) => (
            <button
              key={u.id}
              title={u.name + ' · ' + u.traits.join(' / ')}
              onClick={() => {
                choose(u.id)
                setError('')
              }}
            >
              <Face id={u.id} selected={u.id === chosen} />
              <span>
                {u.id.startsWith('Akali')
                  ? (u.id === 'AkaliKDA' ? 'KDA' : '真伤') + '阿卡丽'
                  : nameOf(u.id)}
              </span>
            </button>
          ))}
        </div>
        {!visible.length && <div className="empty">未找到可换入的弈子</div>}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {chosen && hero[chosen].unlock && (
        <p className="task">
          <LockKeyhole size={16} />
          {hero[chosen].unlock}
        </p>
      )}
      <footer className="picker-foot">
        <span>
          {nameOf(out)} → {chosen ? hero[chosen].name : '请选择'}
        </span>
        <button className="primary" onClick={run} disabled={!chosen || working}>
          {working ? '正在计算…' : '换入并重算'}
        </button>
      </footer>
    </Dialog>
  )
}
