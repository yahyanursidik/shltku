import { Check, ChevronDown } from 'lucide-react'
import type { Edit, Settings } from './state'
import { stillFile } from './Pemain'
import { asset } from './aset'
import { handDetail, parts } from './isyarat'
import { finger, liftPhrase, repeatedDua } from './telunjuk'
import { betweenVariant, withGrip } from './variasi'

type Props = { settings: Settings; edit: Edit; compact?: boolean }
const options = [
  {
    id: 'earsHigh',
    title: 'Tinggi tangan saat takbir',
    motion: 'takbir',
    previous: 'tegak',
    variant: 'ears',
    labels: ['Sejajar bahu', 'Sejajar telinga'],
  },
  {
    id: 'foldItidal',
    title: 'Tangan saat i’tidal',
    motion: 'itidal',
    previous: 'ruku',
    variant: 'fold',
    labels: ['Lurus di samping badan', 'Bersedekap'],
  },
  {
    id: 'kneesFirst',
    title: 'Turun ke sujud pertama',
    motion: 'sujud',
    previous: 'itidal',
    variant: 'knees',
    labels: ['Tangan dahulu', 'Lutut dahulu'],
  },
  {
    id: 'betweenKnees',
    title: 'Kedua tangan saat duduk di antara dua sujud',
    motion: 'duduk',
    previous: 'sujud',
    variant: 'both-knees',
    labels: ['Di atas paha', 'Di atas lutut'],
  },
  {
    id: 'betweenIndex',
    title: 'Telunjuk kanan di antara dua sujud',
    motion: 'duduk',
    previous: 'sujud',
    variant: 'between-point',
    labels: ['Tidak diangkat', 'Diangkat saat berdoa'],
  },
  {
    id: 'moveBetweenIndex',
    title: 'Gerak telunjuk di antara dua sujud',
    motion: 'duduk',
    previous: 'sujud',
    variant: 'between-point-pulse',
    labels: ['Tahan tanpa gerakan', 'Gerakkan saat berdoa'],
  },
  {
    id: 'skipRest',
    title: 'Bangkit ke rakaat kedua atau keempat',
    motion: 'bangkit',
    previous: 'sujud',
    variant: 'direct',
    labels: ['Duduk istirahat', 'Langsung berdiri'],
  },
] as const

const gestures = [
  {
    id: 'leftKnee',
    title: 'Tangan kiri saat tasyahud',
    labels: ['Di atas paha kiri', 'Memegang lutut kiri'],
  },
  {
    id: 'rightKnee',
    title: 'Letak tangan kanan saat tasyahud',
    labels: ['Di atas paha kanan', 'Di atas lutut kanan'],
  },
  {
    id: 'clenchHand',
    title: 'Bentuk jari tangan kanan',
    labels: ['Lingkarkan ibu jari dan jari tengah', 'Genggam semua jari kecuali telunjuk'],
  },
  {
    id: 'moveIndex',
    title: 'Telunjuk kanan saat tasyahud',
    labels: ['Tidak digerakkan', 'Digerakkan saat berdoa'],
  },
] as const
const timing = [
  {
    id: 'indexAtIllallah',
    title: 'Mulai angkat telunjuk',
    labels: ['Sejak awal tasyahud', 'Saat “illallāh”'],
  },
  {
    id: 'indexAfterSalam',
    title: 'Turunkan pada tasyahud akhir',
    labels: ['Sebelum salam pertama', 'Setelah salam kedua'],
  },
] as const

export default function PilihanGerak({ settings, edit, compact }: Props) {
  const choices = (
    <div className="move-options">
      {options
        .filter(({ id }) => id !== 'moveBetweenIndex' || settings.betweenIndex)
        .map(({ id, title, motion, previous, variant, labels }) => (
          <fieldset key={id}>
            <legend>{title}</legend>
            <div className="choices">
              {labels.map((label, index) => {
                const alternative = index === 1
                const selected = settings[id] === alternative
                // Show placement before the gesture, so both knees remain
                // visible. The next pair compares the finger on that support.
                const choice =
                  id === 'moveBetweenIndex'
                    ? betweenVariant(settings.betweenKnees, true, alternative)
                    : id === 'betweenIndex'
                      ? betweenVariant(settings.betweenKnees, alternative)
                      : alternative
                        ? variant
                        : undefined
                const detail = motion === 'sujud' ? undefined : handDetail(motion)
                const close = !!detail
                const progress =
                  id === 'moveBetweenIndex' && alternative
                    ? repeatedDua.relax
                    : (detail?.at ?? parts(motion, previous, choice)[choice === 'direct' ? 2 : 1].at)
                const file = stillFile({
                  motion,
                  previous,
                  variant: choice,
                  progress,
                  close,
                  angle: id === 'betweenIndex',
                  time: 0,
                })
                return (
                  <button
                    key={label}
                    aria-pressed={selected}
                    onClick={() => edit({ [id]: alternative })}
                  >
                    <img alt="" src={asset('/pose/' + file + '.webp')} />
                    {selected && <Check aria-hidden="true" />}
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
            {id === 'betweenIndex' && (
              <p>
                Mayoritas ulama memilih tanpa isyarat. Syekh Ibnu Utsaimin menganjurkan isyarat saat
                berdoa. Pilih bersama guru.
              </p>
            )}
            {id === 'moveBetweenIndex' && (
              <p aria-live="polite">
                Setelah duduk tenang, angkat telunjuk saat mulai berdoa.{' '}
                {settings.moveBetweenIndex
                  ? 'Gerakkan sedikit saat mengulang doa.'
                  : 'Tahan tanpa menggerakkannya.'}{' '}
                Turunkan setelah doa, sebelum sujud kedua. Waktu ini hanya contoh latihan.
              </p>
            )}
          </fieldset>
        ))}
      <p aria-live="polite">
        {settings.skipRest
          ? 'Setelah sujud kedua, langsung bangkit tanpa duduk istirahat.'
          : 'Setelah sujud kedua, duduk sebentar sebelum berdiri.'}{' '}
        Pilihan bangkit ini berlaku untuk rakaat kedua dan keempat.
      </p>
      {gestures.map(({ id, title, labels }) => (
        <fieldset
          key={id}
          className={
            id === 'leftKnee' ? 'left-gesture' : id === 'rightKnee' ? 'right-gesture' : 'index-gesture'
          }
        >
          <legend>{title}</legend>
          <div className="choices">
            {labels.map((label, i) => {
              const choice = i === 1
              const selected = settings[id] === choice
              const left = id === 'leftKnee'
              const right = id === 'rightKnee'
              const clench = id === 'clenchHand' ? choice : settings.clenchHand
              const moving = id === 'moveIndex' && choice
              const file = stillFile({
                motion: 'tasyahud',
                previous: 'sujud',
                variant: withGrip(
                  clench,
                  moving ? 'move' : undefined,
                  left ? choice : settings.leftKnee,
                  right ? choice : settings.rightKnee,
                ),
                close: !left && !right,
                rightHand: right,
                leftHand: left,
                progress: left ? finger.seated : moving ? finger.secondDip : finger.held,
                time: 0,
              })
              return (
                <button key={label} aria-pressed={selected} onClick={() => edit({ [id]: choice })}>
                  <img src={asset('/pose/' + file + '.webp')} alt="" width="720" height="566" />
                  {selected && <Check aria-hidden="true" />}
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
      {timing.map(({ id, title, labels }) => (
        <fieldset className="index-time" key={id}>
          <legend>{title}</legend>
          <div className="choices">
            {labels.map((label, i) => (
              <button
                key={label}
                aria-pressed={settings[id] === (i === 1)}
                onClick={() => edit({ [id]: i === 1 })}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <p>
        Pada tasyahud awal, turunkan telunjuk saat hendak berdiri untuk rakaat ketiga. Pilih contoh
        bersama guru.
      </p>
    </div>
  )
  if (!compact) return choices
  return (
    <details
      className="move-setup"
      onToggle={(e) => {
        if (e.currentTarget.open)
          e.currentTarget.querySelector('summary')?.scrollIntoView({ block: 'start' })
      }}
    >
      <summary>
        <span>
          Pilihan gerakan
          <small>
            {settings.earsHigh ? 'Sejajar telinga' : 'Sejajar bahu'} ·{' '}
            {settings.foldItidal ? 'Bersedekap' : 'Tangan di samping'}
          </small>
          <small>
            {settings.kneesFirst ? 'Lutut dahulu' : 'Tangan dahulu'} ·{' '}
            {settings.skipRest ? 'Langsung berdiri' : 'Duduk istirahat'}
          </small>
          <small>
            Di antara dua sujud · Tangan di {settings.betweenKnees ? 'lutut' : 'paha'} · Telunjuk{' '}
            {settings.betweenIndex
              ? settings.moveBetweenIndex
                ? 'diangkat dan digerakkan'
                : 'diangkat dan ditahan'
              : 'tidak diangkat'}
          </small>
          <small>
            Tasyahud · {settings.leftKnee ? 'Pegang lutut kiri' : 'Di paha kiri'} ·{' '}
            {settings.rightKnee ? 'Di lutut kanan' : 'Di paha kanan'} ·{' '}
            {settings.clenchHand ? 'Genggaman' : 'Lingkaran'} · Telunjuk{' '}
            {settings.moveIndex ? 'bergerak' : 'diam'} · {liftPhrase(settings.indexAtIllallah)} ·{' '}
            {settings.indexAfterSalam ? 'Setelah salam kedua' : 'Sebelum salam pertama'}
          </small>
        </span>
        <ChevronDown aria-hidden="true" />
      </summary>
      {choices}
    </details>
  )
}
