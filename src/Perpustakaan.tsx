import { useRef, useState } from 'react'
import { BookOpen, ChevronRight, ChevronLeft, Languages, Text } from 'lucide-react'
import { readings, groups, alternatives, readingGuide } from './bacaan'
import { dhikr } from './materi'
import type { Settings, Edit } from './state'
import { Head, Modal } from './Komponen'
import { betweenSelection } from './variasi'
import { betweenCue, gripCue, leftCue, rightCue, liftPhrase, lowerWhen, duaGripCue } from './telunjuk'

type Options = { settings: Settings; edit: Edit }
type Selection = Record<string, string>
type Cards = Options & {
  items: string[]
  initial?: number
  onEnd?: () => void
  selected?: Selection
  onChoose?: (selection: Selection) => void
}
function markLift(text: string, late: boolean, arabic = false) {
  const phrase = arabic ? (late ? 'إِلَّا اللَّهُ' : 'التَّحِيَّاتُ') : liftPhrase(late)
  const start = text.indexOf(phrase)
  return start < 0 ? (
    text
  ) : (
    <>
      {text.slice(0, start)}
      <mark>{phrase}</mark>
      {text.slice(start + phrase.length)}
    </>
  )
}
const sectionLabels: Record<string, string> = {
  shalawat: 'Shalawat',
  doa: 'Doa',
  tasmi: 'Tasmi’',
  tahmid: 'Tahmid',
  ampun: 'Mohon ampun',
}
export function Kartu({ items, settings, edit, onEnd, initial = 0, selected, onChoose }: Cards) {
  const [index, idx] = useState(initial)
  const card = useRef<HTMLDivElement>(null)
  const [local, chooseLocal] = useState<Selection>({})
  const key = items[index]
  const wudu = key === 'syahadat'
  const options = alternatives[key] ?? []
  const alt = (selected ?? local)[key]
  const current = options.some(([id]) => id === alt) ? alt : key
  const item = readings[current]
  const tashahhud = key === 'tasyahud'
  const late = settings.indexAtIllallah
  const sections =
    !!selected &&
    items.length > 1 &&
    items.length <= 4 &&
    items.some((id) => alternatives[id] || id === 'ampun')
  const resetScroll = () => card.current?.closest('.sheet')?.scrollTo(0, 0)
  const choose = (id: string) => {
    const next = { ...(selected ?? local), [key]: id }
    if (onChoose) onChoose(next)
    else chooseLocal(next)
    resetScroll()
  }
  const move = (n: number) => {
    idx(n)
    resetScroll()
  }
  return (
    <div className={options.length ? 'read-card has-options' : 'read-card'} ref={card}>
      {sections && (
        <nav aria-label="Bagian bacaan" className="reading-parts">
          {items.map((name, n) => (
            <button key={name} aria-pressed={index === n} onClick={() => move(n)}>
              {sectionLabels[name] ?? readings[name].title}
            </button>
          ))}
        </nav>
      )}
      <div className="line">
        <h3>{readings[key].title}</h3>
        {items.length > 1 && (
          <span>
            {index + 1} / {items.length}
          </span>
        )}
      </div>
      {key === 'basmalah' && <p className="when-read">Baca saat mulai berwudhu.</p>}
      {key === 'ampun' && (
        <p className="when-read">
          Duduk tenang. {betweenCue(betweenSelection(settings))}{' '}
          {settings.betweenIndex ? (
            <>
              {duaGripCue(settings.betweenRing, true)} Angkat telunjuk kanan saat mulai membaca
              “Rabbighfir lī”.{' '}
              {settings.moveBetweenIndex
                ? 'Gerakkan sedikit saat mengulang doa.'
                : 'Tahan dengan tenang.'}{' '}
              Turunkan setelah doa, sebelum sujud kedua.
            </>
          ) : (
            'Buka telapak kanan dan rilekskan jari.'
          )}
        </p>
      )}
      {tashahhud ? (
        <p className="when-read">
          {leftCue(settings.leftKnee, true)} {rightCue(settings.rightKnee)}{' '}
          {gripCue(settings.clenchHand)} Angkat telunjuk kanan pada lafaz yang ditandai.{' '}
          {settings.moveIndex ? 'Gerakkan pelan saat berdoa.' : 'Tahan dengan tenang.'}
          {selected && <> Turunkan {lowerWhen(items.includes('shalawat'), settings.indexAfterSalam)}.</>}
        </p>
      ) : (
        readingGuide[key] && <p className="when-read">{readingGuide[key]}</p>
      )}
      {options.length > 0 && (
        <div
          className={wudu ? 'choices small' : 'choices small reading-variants'}
          data-count={options.length}
          role="group"
          aria-label="Pilihan bacaan"
        >
          {options.map(([id, label]) => (
            <button key={id} aria-pressed={id === current} onClick={() => choose(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {key === 'istighfar' && <p>Ucapkan tiga kali.</p>}
      {key === 'salam' && (
        <p>
          Salam ke kanan lalu ke kiri. Turunkan telunjuk {lowerWhen(true, settings.indexAfterSalam)}.
        </p>
      )}
      <article aria-live="polite" aria-atomic="true">
        {options.length > 0 && <p className="source">Sahih {item.ref}</p>}
        <p className="arab" lang="ar" dir="rtl">
          {tashahhud ? markLift(item.arab, late, true) : item.arab}
        </p>
        {settings.latin && (
          <p className="latin" dir="ltr">
            {tashahhud ? markLift(item.latin, late) : item.latin}
          </p>
        )}
        {settings.meaning && <p>{item.arti}</p>}
        {options.length === 0 && <p className="source">{item.ref}</p>}
      </article>
      <div className="row small switches">
        <button onClick={() => edit({ latin: !settings.latin })} aria-pressed={settings.latin}>
          <Text size={20} />
          Latin
        </button>
        <button onClick={() => edit({ meaning: !settings.meaning })} aria-pressed={settings.meaning}>
          <Languages size={19} />
          Arti
        </button>
      </div>
      {items.length > 1 && (
        <div className="row step-pager">
          <button disabled={index === 0} aria-label="Bacaan sebelumnya" onClick={() => move(index - 1)}>
            <ChevronLeft />
          </button>
          <button
            className="primary"
            onClick={() => (index < items.length - 1 ? move(index + 1) : onEnd ? onEnd() : move(0))}
          >
            {index === items.length - 1
              ? onEnd
                ? 'Selesai'
                : 'Kembali ke awal'
              : sections
                ? 'Berikutnya'
                : readings[items[index + 1]].title}
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  )
}
function Dzikir({ settings, edit }: Options) {
  const [path, choose] = useState<'A' | 'B'>('A')
  const [active, show] = useState(0)
  return (
    <section className="dzikir">
      <h3>Latihan dzikir setelah shalat</h3>
      <div className="choices small">
        {(['A', 'B'] as const).map((l) => (
          <button
            key={l}
            aria-pressed={l === path}
            onClick={() => {
              choose(l)
              show(0)
            }}
          >
            Rangkaian {l}
          </button>
        ))}
      </div>
      <p>{path === 'A' ? 'Muslim 597a' : 'Muslim 596a'}</p>
      <div className="choices small">
        {dhikr[path].map(([name, count], i) => (
          <button key={name} aria-pressed={active === i} onClick={() => show(i)}>
            {readings[name].title} {count}×
          </button>
        ))}
      </div>
      <Kartu items={[dhikr[path][active][0]]} settings={settings} edit={edit} />
    </section>
  )
}
export default function Perpustakaan({
  settings,
  edit,
  back,
  post = false,
}: Options & { back: () => void; post?: boolean }) {
  const [group, change] = useState(post ? 'Setelah shalat' : 'Wudhu')
  const [selected, select] = useState(-1)
  return (
    <main className="page library">
      <Head title="Bacaan Ibadah" back={back} />
      <div className="paper">
        <h2>Baca bersama guru</h2>
        <div className="choices wrap groups">
          {Object.keys(groups)
            .filter((s) => settings.variations || s !== 'Bacaan lain')
            .map((s) => (
              <button key={s} onClick={() => change(s)} aria-pressed={s === group}>
                {s}
              </button>
            ))}
        </div>
        <div className="rows">
          {groups[group].map((key, i) => {
            const item = readings[key]
            const count = alternatives[key]?.length
            return (
              <button
                key={key}
                className="read-row"
                onClick={() => select(i)}
                aria-description={count ? count + ' pilihan bacaan' : undefined}
              >
                <BookOpen />
                <span>
                  {item.title}
                  {group === 'Bacaan lain' && ' ' + (i + 1)}
                </span>
                {count && <small aria-hidden="true">{count} pilihan</small>}
                <ChevronRight />
              </button>
            )
          })}
        </div>
        {group === 'Setelah shalat' && <Dzikir settings={settings} edit={edit} />}
        <p className="source">
          Bacaan ini masih dalam telaah. Pelajari cara membacanya langsung bersama guru.
        </p>
      </div>
      {selected >= 0 && (
        <Modal title={group} close={() => select(-1)} wide>
          <Kartu
            initial={selected}
            items={groups[group]}
            onEnd={() => select(-1)}
            settings={settings}
            edit={edit}
          />
        </Modal>
      )}
    </main>
  )
}
