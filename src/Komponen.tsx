import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ArrowLeft, Check, Volume2, VolumeX, Maximize, Minimize, X } from 'lucide-react'
import type { Settings, Edit } from './state'
import { asset } from './aset'
import type { Level } from './materi'
export function Modal({
  close,
  children,
  title,
  wide = false,
}: {
  close: () => void
  children: ReactNode
  title: string
  wide?: boolean
}) {
  const heading = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    const previous = document.activeElement as HTMLElement
    d.showModal()
    return () => {
      d.close()
      previous?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-labelledby={heading}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="sheet">
        <header className="sheet-head">
          <h2 id={heading}>{title}</h2>
          <button aria-label="Tutup" onClick={close} className="plain round">
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function ExampleChoice({ settings, edit }: { settings: Settings; edit: Edit }) {
  return (
    <fieldset className="example-choice">
      <legend>Pilih karakter</legend>
      <div className="choices portraits">
        {(['Ikhwan', 'Akhwat'] as const).map((example) => {
          const active = example === settings.example
          const name = '/sapa-' + example.toLowerCase()
          return (
            <button key={example} aria-pressed={active} onClick={() => edit({ example })}>
              <img
                alt=""
                width="300"
                height="187"
                src={asset(name + (settings.reduced || !active ? '' : '-gerak') + '.webp')}
              />
              <span>{example}</span>
              <i aria-hidden="true">{active && <Check size={16} strokeWidth={3.6} />}</i>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
export function LevelChoice({ level, edit }: { level: Level; edit: Edit }) {
  return (
    <fieldset>
      <legend>Jenjang belajar</legend>
      <div className="choices">
        {(['PAUD', 'SD 1–3', 'SD 4–6'] as Level[]).map((l) => (
          <button key={l} aria-pressed={level === l} onClick={() => edit({ level: l })}>
            {level === l && <Check size={18} />}
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
export function Tools({
  settings,
  edit,
  full,
  toggleFull,
}: {
  settings: Settings
  edit: Edit
  full: boolean
  toggleFull: () => void
}) {
  return (
    <>
      <button
        data-quiet
        title={settings.sound ? 'Matikan suara' : 'Nyalakan suara'}
        aria-label={settings.sound ? 'Matikan suara' : 'Nyalakan suara'}
        aria-pressed={settings.sound}
        onClick={() => edit({ sound: !settings.sound })}
        className="round raised"
      >
        {settings.sound ? <Volume2 /> : <VolumeX />}
        <span className="short-label">Suara</span>
        <span className="tool-label">{settings.sound ? 'Matikan suara' : 'Nyalakan suara'}</span>
      </button>
      <button
        className="round raised full"
        title={full ? 'Keluar layar penuh' : 'Layar penuh'}
        aria-label={full ? 'Keluar layar penuh' : 'Layar penuh'}
        onClick={toggleFull}
      >
        {full ? <Minimize /> : <Maximize />}
        <span className="short-label">{full ? 'Keluar' : 'Layar'}</span>
        <span className="tool-label">{full ? 'Keluar layar penuh' : 'Layar penuh'}</span>
      </button>
    </>
  )
}
export function Head({
  children,
  title,
  back,
}: {
  children?: ReactNode
  title: string
  back: () => void
}) {
  return (
    <header className="bar">
      <button className="round raised" aria-label="Kembali" onClick={back}>
        <ArrowLeft />
        <span className="back-label">Kembali</span>
      </button>
      <h1>{title}</h1>
      {children}
    </header>
  )
}
