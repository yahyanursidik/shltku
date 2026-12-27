import { Fragment } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import type { Edit, Settings } from './state'
import { stillFile } from './Pemain'
import { poseImage } from './contoh'
import { handDetail, parts } from './isyarat'
import { finger, liftPhrase, repeatedDua, duaGripCue, betweenLeftCue, betweenRightCue } from './telunjuk'
import { betweenLeftPose, betweenSelection, betweenSurface, betweenLeftKey, withGrip } from './variasi'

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
    id: 'betweenRing',
    title: 'Bentuk tangan kanan di antara dua sujud',
    motion: 'duduk',
    previous: 'sujud',
    labels: ['Genggam selain telunjuk', 'Bentuk lingkaran'],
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
    title: 'Bentuk tangan kanan saat tasyahud',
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

const handOptions = [
  {
    id: 'betweenRight',
    title: 'Tangan kanan di antara dua sujud',
    choices: [
      [{ betweenRight: 'thigh' }, 'Telapak di paha kanan'],
      [{ betweenRight: 'knee' }, 'Telapak di lutut kanan'],
    ],
  },
  {
    id: 'betweenLeft',
    title: 'Tangan kiri di antara dua sujud',
    choices: [
      [{ betweenLeft: 'thigh' }, 'Telapak di paha kiri'],
      [{ betweenLeft: 'cup' }, 'Pegang lutut kiri'],
    ],
  },
] as const

function BetweenHandChoices({ settings, edit }: Props) {
  const current = betweenSelection(settings)
  const knee = betweenSurface(current) === 'lutut'
  const left = betweenLeftPose(current)
  return (
    <>
      <p>Pilih letak kedua tangan di atas, atau atur satu per satu di bawah.</p>
      {handOptions.map(({ id, title, choices }) => {
        const right = id === 'betweenRight'
        const selected = right ? (knee ? 'knee' : 'thigh') : left
        return (
          <fieldset key={id} className={right ? 'right-gesture' : 'left-gesture'}>
            <legend>{title}</legend>
            <div className="choices">
              {choices.map(([choice, label]) => {
                const position = 'betweenRight' in choice ? choice.betweenRight : choice.betweenLeft
                const file = stillFile({
                  motion: 'duduk',
                  previous: 'sujud',
                  progress: 0.805,
                  variant: betweenSelection({ ...settings, ...choice, betweenIndex: false }),
                  leftHand: !right,
                  rightHand: right,
                  time: 0,
                })
                return (
                  <button
                    key={position}
                    aria-pressed={selected === position}
                    onClick={() => edit(choice)}
                  >
                    <img src={poseImage(settings.example, file)} alt="" width="720" height="566" />
                    {selected === position && <Check aria-hidden="true" />}
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
            <p aria-live="polite">
              {right
                ? knee
                  ? 'Letakkan telapak di bagian atas lutut kanan. Rilekskan pergelangan.'
                  : betweenRightCue(current, true) + ' Rilekskan pergelangan.'
                : betweenLeftCue(current)}
            </p>
          </fieldset>
        )
      })}
      {betweenLeftKey(current) && (
        <button className="match-hands" onClick={() => edit(pairedHands(knee))}>
          Samakan kedua tangan
        </button>
      )}
    </>
  )
}

const pairedHands = (betweenKnees: boolean) =>
  ({ betweenKnees, betweenLeft: 'follow', betweenRight: 'follow' }) as const

export default function PilihanGerak({ settings, edit, compact }: Props) {
  const current = betweenSelection(settings)
  const split = !!betweenLeftKey(current)
  const left = betweenLeftPose(current)
  const surface = betweenSurface(current)
  const choices = (
    <div className="move-options">
      {options
        .filter(({ id }) => settings.betweenIndex || (id !== 'moveBetweenIndex' && id !== 'betweenRing'))
        .map((option) => {
          const { id, title, motion, previous, labels } = option
          return (
            <Fragment key={id}>
              <fieldset>
                <legend>{title}</legend>
                <div className="choices">
                  {labels.map((label, index) => {
                    const alternative = index === 1
                    const selected =
                      id === 'betweenKnees'
                        ? !split && (surface === 'lutut') === alternative
                        : settings[id] === alternative
                    const choice =
                      motion === 'duduk'
                        ? id === 'betweenKnees'
                          ? betweenSelection(pairedHands(alternative))
                          : betweenSelection({
                              ...settings,
                              betweenIndex: id !== 'betweenIndex' || alternative,
                              moveBetweenIndex: id === 'moveBetweenIndex' && alternative,
                              betweenRing: id === 'betweenRing' ? alternative : settings.betweenRing,
                            })
                        : alternative
                          ? option.variant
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
                        onClick={() =>
                          edit(id === 'betweenKnees' ? pairedHands(alternative) : { [id]: alternative })
                        }
                      >
                        <img alt="" src={poseImage(settings.example, file)} />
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
                {id === 'betweenRing' && <p aria-live="polite">{duaGripCue(settings.betweenRing)}</p>}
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
              {id === 'betweenKnees' && <BetweenHandChoices settings={settings} edit={edit} />}
            </Fragment>
          )
        })}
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
                  <img src={poseImage(settings.example, file)} alt="" width="720" height="566" />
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
            Di antara dua sujud · {split ? 'Kanan' : 'Tangan'} di {surface}
            {split &&
              (left === 'cup'
                ? ' · Pegang lutut kiri'
                : left === 'open'
                  ? ' · Kiri di lutut'
                  : ' · Kiri di paha')}{' '}
            · Telunjuk{' '}
            {settings.betweenIndex
              ? settings.moveBetweenIndex
                ? 'diangkat dan digerakkan'
                : 'diangkat dan ditahan'
              : 'tidak diangkat'}
            {settings.betweenIndex && (settings.betweenRing ? ' · Lingkaran' : ' · Genggaman')}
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
