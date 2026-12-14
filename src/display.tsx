import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import { X, Music2, Check } from 'lucide-react'
import { hero, nameOf, type Bond } from './game'
import gears from './data/gear.json'
import { mark } from './marks'
declare const __LOCAL_ART__: string[]
const available = new Set(__LOCAL_ART__)

declare global {
  interface Window {
    embedded?: Record<string, string>
  }
}
export const asset = (key: string) =>
  window.embedded?.[key + '.png'] ??
  (!window.embedded && available.has(key + '.png') ? './assets/' + key + '.png' : mark(key))
export const gear: Record<string, string[]> = gears

export function Face({ id, selected = false }: { id: string; selected?: boolean }) {
  return (
    <span className={'face c' + hero[id].cost}>
      <img src={asset('champions/' + id)} alt={nameOf(id)} draggable={false} />
      {selected && (
        <i>
          <Check size={15} strokeWidth={3} />
        </i>
      )}
    </span>
  )
}
export function Lineup({ team }: { team: string[] }) {
  return (
    <span className="lineup">
      {team.map((id) => (
        <span key={id} title={hero[id].name}>
          <Face id={id} />
        </span>
      ))}
    </span>
  )
}

export function Note() {
  return (
    <span className="note" title="合奏">
      <Music2 size={13} fill="currentColor" strokeWidth={2.5} />
    </span>
  )
}

export function Badge({ bond }: { bond: Bond }) {
  const kind = bond.name === '合奏' ? 'music' : 'tier' + bond.color
  return (
    <span className={'badge ' + kind}>
      <img src={asset('traits/' + bond.id)} alt="" />
    </span>
  )
}

export function Dialog({
  title,
  children,
  close,
  wide = false,
}: {
  title: ReactNode
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-inner">
        <header>
          <h2 id="modal-title">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Equipment({ id, label, open }: { id: string; label: string; open: () => void }) {
  return (
    <button className="gear" onClick={open}>
      <Face id={id} />
      <span className="gear-name">
        <b>{nameOf(id)}</b>
        <small>{label}</small>
      </span>
      <span className="items">
        {gear[id].map((item, i) => (
          <span key={i} title={item}>
            <img src={asset('items/' + item)} alt={item} />
          </span>
        ))}
      </span>
    </button>
  )
}

export const styleVar = (variable: string, value: string | number) =>
  ({ [variable]: value }) as CSSProperties
