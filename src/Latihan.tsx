import { useState, useEffect, useRef, useMemo, type ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Footprints,
  Hand,
  House,
  Info,
  Lightbulb,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  Search,
  SearchX,
  SwitchCamera,
} from 'lucide-react'
import { type Edit, type Progress, type Settings } from './state'
import {
  gazeDetail,
  salamSide,
  footDetail,
  handDetail,
  handCue,
  handPhase,
  prayerFrames,
  leftFrames,
  rightFrames,
  parts,
  partAt,
  nearestFrame,
} from './isyarat'
import { steps, prayers, paudCue } from './materi'
import {
  finger,
  fingerClips,
  indexCue,
  indexPhase,
  leftCue,
  betweenLeftCue,
  betweenRightCue,
  rightCue,
  duaClipCue,
  duaClips,
  duaTiming,
} from './telunjuk'
import { pointsBetween } from './variasi'
import {
  footChange,
  footChangeCue,
  rinseCue,
  rinseFrames,
  handRinse,
  toeRinse,
  washBridge,
} from './sela'
import { wipe, wipeCue, wipePhase, wipeViews, wipeView } from './usap'
import { alternatives } from './bacaan'
import type { Frame } from './dunia'
import { Modal, Head } from './Komponen'
import { Kartu } from './Perpustakaan'
import { ambience } from './audio'
import Pemain from './Pemain'
import { InfoWudhu } from './InfoWudhu'
import { asset } from './aset'
type Props = {
  initial: Progress
  settings: Settings
  edit: Edit
  back: () => void
  tools: ReactNode
  store: (p: Progress | null) => void
  post: () => void
  full: boolean
}
export default function Latihan({ initial, settings, edit, back, tools, store, post, full }: Props) {
  const lesson = initial.lesson
  const wet = lesson === 'Wudhu'
  const list = useMemo(
    () =>
      steps(lesson, settings.surahs, settings.subuhSeat, {
        earsHigh: settings.earsHigh,
        foldItidal: settings.foldItidal,
        kneesFirst: settings.kneesFirst,
        betweenKnees: settings.betweenKnees,
        betweenLeft: settings.betweenLeft,
        betweenRight: settings.betweenRight,
        betweenIndex: settings.betweenIndex,
        betweenRing: settings.betweenRing,
        moveBetweenIndex: settings.moveBetweenIndex,
        skipRest: settings.skipRest,
        clenchHand: settings.clenchHand,
        leftKnee: settings.leftKnee,
        rightKnee: settings.rightKnee,
        moveIndex: settings.moveIndex,
        indexAtIllallah: settings.indexAtIllallah,
        indexAfterSalam: settings.indexAfterSalam,
      }),
    [
      lesson,
      settings.surahs,
      settings.subuhSeat,
      settings.earsHigh,
      settings.foldItidal,
      settings.kneesFirst,
      settings.betweenKnees,
      settings.betweenLeft,
      settings.betweenRight,
      settings.betweenIndex,
      settings.betweenRing,
      settings.moveBetweenIndex,
      settings.skipRest,
      settings.clenchHand,
      settings.leftKnee,
      settings.rightKnee,
      settings.moveIndex,
      settings.indexAtIllallah,
      settings.indexAfterSalam,
    ],
  )
  const [at, setAt] = useState(Math.min(initial.at, list.length))
  // Selections last for this practice, including the next rak'ah.
  const [selected, choose] = useState<Record<string, string>>({})
  const [help, setHelp] = useState(false)
  const [dialog, open] = useState<'baca' | 'pilih' | 'simulasi' | null>(null)
  const [focus, zoom] = useState<'full' | 'detail' | 'feet' | 'gaze' | 'left' | 'right'>('full')
  const showLeft = focus === 'left'
  const showRight = focus === 'right'
  const handSide = showLeft || showRight ? focus : null
  const near = focus === 'detail'
  const showFeet = focus === 'feet'
  const showGaze = focus === 'gaze'
  const [images, setImages] = useState(false)
  const [angle, rotate] = useState(false)
  const [phase, setPhase] = useState<'main' | 'diam' | 'jeda'>('main')
  const [count, tick] = useState(0)
  const [run, restart] = useState(0)
  const [slow, setSlow] = useState(false)
  const [ready, setReady] = useState(false)
  const step = list[at]
  const previous = list[at - 1]?.motion
  const done = !step
  const paud = settings.level === 'PAUD',
    auto = settings.mode === 'Lihat'
  const hidden = settings.mode === 'Coba sendiri' && !help
  const stageImage = useRef<HTMLDivElement>(null)
  const frame = useRef<Frame>({
    motion: step?.motion || 'tegak',
    previous,
    variant: step?.variant,
    progress: 0,
    time: 0,
  })
  const elapsed = useRef(0)
  const excerptEnd = useRef<number | undefined>(undefined)
  const [rinseText, setRinseText] = useState('')
  const [switchingFeet, setSwitchingFeet] = useState('')
  const motion = step?.motion
  const sitting = motion === 'tasyahud' || motion === 'akhir'
  const finalSeat = sitting && list[at + 1]?.motion === 'salam'
  const [indexPart, pickIndexPart] = useState<number | null>(null)
  const duringDua = motion === 'duduk' && pointsBetween(step.variant)
  const showIndex = sitting || duringDua
  const clips = duringDua
    ? duaClips(step.variant)
    : fingerClips(step?.variant, finalSeat, settings.indexAfterSalam)
  // The release belongs to the next movement. Preview it here without
  // advancing the rak'ah, the reading card or the saved lesson position.
  const release = indexPart !== null && clips[indexPart]?.nextStep
  const sample = release ? list[at + 1] : step
  const hands = handDetail(motion)
  const feet = footDetail(motion)
  const gaze = gazeDetail(motion)
  const stages = parts(motion, previous, step?.variant)
  const reviewing = stages.length > 0 && focus === 'full' && !hidden
  const multiple =
    motion === 'siku' || motion === 'kaki' ? 6 : ['tangan', 'mulut', 'wajah'].includes(motion) ? 3 : 1
  const playing = phase === 'main' && !dialog && !hidden
  const label = wet ? 'Wudhu' : 'Shalat ' + lesson
  const isReading = dialog === 'baca'
  const simulation = wet && settings.example === 'Akhwat'
  const fullFeet = simulation && motion === 'kaki' && !near
  function go(n: number, repeat = false) {
    if (n < 0) return
    const next = Math.min(n, list.length)
    if (!repeat) {
      zoom('full')
      rotate(false)
      setHelp(false)
    }
    setAt(next)
    pickIndexPart(null)
    open(null)
    setPhase('main')
    tick(0)
    restart((r) => r + 1)
    setRinseText('')
    setSwitchingFeet('')
    elapsed.current = 0
    excerptEnd.current = undefined
    if (list[next])
      frame.current = {
        motion: list[next].motion,
        variant: list[next].variant,
        previous: list[next - 1]?.motion,
        progress: 0,
        time: 0,
        close: repeat && near,
        feet: repeat && showFeet,
        gaze: repeat && showGaze,
        angle: repeat && angle,
      }
    if (done) setReady(false)
  }
  function stopAt(index: number) {
    const p = stages[index]?.at
    if (p === undefined) return
    elapsed.current = p * step.seconds * 1000
    Object.assign(frame.current, { progress: p, time: elapsed.current / 1000 })
    tick(index)
    setPhase('jeda')
  }
  function showDetail(target: 'detail' | 'feet' | 'gaze' | 'left' | 'right') {
    if (fullFeet) {
      excerptEnd.current = undefined
      setSwitchingFeet('')
    }
    const detail = target === 'gaze' ? gaze : target === 'feet' ? feet : hands
    if (sitting || motion === 'duduk') {
      if ((target === 'left' || target === 'right') && focus !== target) {
        rotate(false)
        playPlacement(target)
        return
      }
      if (sitting && target === 'detail' && !near) {
        rotate(false)
        playIndex(null)
        return
      }
      if (near || handSide) {
        excerptEnd.current = undefined
        if (release || handSide) {
          const p = motion === 'duduk' ? duaTiming(step.variant).held : finger.held
          elapsed.current = p * step.seconds * 1000
          Object.assign(frame.current, {
            motion,
            previous,
            variant: step.variant,
            progress: p,
            leftHand: false,
            rightHand: false,
            time: p * step.seconds,
          })
          tick(motion === 'duduk' ? stages.length - 1 : 4)
          setPhase('jeda')
        }
        pickIndexPart(null)
      }
    }
    if (focus === target || !detail) {
      if (focus === target) excerptEnd.current = undefined
      zoom(focus === target ? 'full' : target)
      rotate(false)
      return
    }
    // Seek to the key pose even if the example has already finished.
    // Play continues from here. Repeat starts at the beginning.
    const p = detail.at
    elapsed.current = step.seconds * 1000 * p
    Object.assign(frame.current, {
      progress: p,
      time: elapsed.current / 1000,
      close: target === 'detail',
      feet: target === 'feet',
      gaze: target === 'gaze',
      angle: false,
    })
    tick(
      sitting
        ? indexPhase(p, step.variant)
        : stages.length
          ? partAt(stages, p)
          : step.motion === 'salam'
            ? salamSide(p)
            : handPhase(step.motion, p),
    )
    rotate(false)
    zoom(target)
    setPhase('jeda')
  }
  function playPlacement(side: 'left' | 'right') {
    const placement = (side === 'right' ? rightFrames : leftFrames)(step.motion, step.variant).times
    const p = placement[0]
    frame.current = {
      motion: step.motion,
      previous,
      variant: step.variant,
      progress: p,
      time: p * step.seconds,
      leftHand: side === 'left',
      rightHand: side === 'right',
      angle: side === focus && angle,
    }
    elapsed.current = p * step.seconds * 1000
    excerptEnd.current = placement[placement.length - 1]
    pickIndexPart(null)
    tick(0)
    zoom(side)
    setPhase('main')
    restart((r) => r + 1)
  }
  function playIndex(i: number | null) {
    const timing = duringDua ? duaTiming(step.variant) : finger
    const range = i === null ? { start: timing.seated, end: timing.held, nextStep: false } : clips[i]
    const source = range.nextStep ? list[at + 1] : step
    const time = range.start * source.seconds
    frame.current = {
      motion: source.motion,
      previous: range.nextStep ? motion : previous,
      variant: source.variant,
      progress: range.start,
      time,
      close: true,
      angle: near && angle,
    }
    elapsed.current = time * 1000
    excerptEnd.current = range.end
    pickIndexPart(i)
    tick(duringDua ? partAt(stages, range.start) : indexPhase(range.start, step.variant))
    zoom('detail')
    setPhase('main')
    restart((r) => r + 1)
  }
  function excerpt(start: number, stop: number, view: 'detail' | 'full' = 'detail') {
    // On a short screen the ear button can sit below the whole player.
    if (motion === 'usap' || (simulation && motion === 'kaki'))
      stageImage.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    zoom(view)
    elapsed.current = start * step.seconds * 1000
    Object.assign(frame.current, {
      progress: start,
      time: elapsed.current / 1000,
      close: view === 'detail',
    })
    excerptEnd.current = stop
    tick(step.motion === 'usap' ? wipePhase(start) : Math.floor(start * multiple))
    setSwitchingFeet(view === 'full' ? footChangeCue(start, paud, true) : '')
    setRinseText(rinseCue(step.motion, start, paud) ?? '')
    setPhase('main')
    restart((r) => r + 1)
  }
  function showGaps(left = false) {
    const range = motion === 'tangan' ? handRinse : toeRinse(left)
    excerpt(range.start, range.stop)
  }
  function toggle() {
    if (handSide && phase === 'jeda' && excerptEnd.current === undefined) {
      playPlacement(handSide)
      return
    }
    if (showIndex && near && phase === 'jeda' && excerptEnd.current === undefined) {
      playIndex(indexPart)
      return
    }
    if (phase === 'diam' || (phase === 'jeda' && elapsed.current >= step.seconds * 1000)) go(at, true)
    else setPhase(phase === 'main' ? 'jeda' : 'main')
  }
  useEffect(() => {
    store(done ? null : { lesson, at })
    window.scrollTo(0, 0)
  }, [at, lesson, done])
  useEffect(() => {
    ambience(
      settings.sound,
      false,
      playing && ready && wet && motion !== 'siap' && motion !== 'tutup',
      isReading,
    )
    return () => ambience(settings.sound, false, false, false)
  }, [settings.sound, playing, ready, wet, motion, isReading])
  useEffect(() => {
    if (!step) return
    frame.current.close = near
    frame.current.leftHand = showLeft
    frame.current.rightHand = showRight
    frame.current.feet = showFeet
    frame.current.gaze = showGaze
    frame.current.angle = angle
  }, [near, showLeft, showRight, showFeet, showGaze, angle, step])
  useEffect(() => {
    if (!playing || !ready || !step) return
    const wash = rinseFrames(step.motion, simulation && !near)
    const replayFeet = fullFeet && excerptEnd.current === footChange.stop
    const discrete =
      settings.reduced || (images && (wash || sitting || motion === 'salam' || stages.length > 0))
    const frames = discrete
      ? handSide
        ? (handSide === 'right' ? rightFrames : leftFrames)(sample.motion, sample.variant)
        : (wash ?? prayerFrames(sample.motion, frame.current.previous, sample.variant))
      : undefined
    const speed =
      (slow ? 0.6 : 1) *
      (replayFeet ? 0.5 : handSide === 'right' ? 0.82 : handSide || indexPart !== null ? 0.6 : 1)
    let last = performance.now(),
      id: number
    const render = (now: number) => {
      const dur = sample.seconds * 1000
      if (!document.hidden) elapsed.current += Math.max(0, Math.min(120, now - last)) * speed
      last = now
      const p = Math.min(excerptEnd.current ?? 1, elapsed.current / dur)
      const samples = multiple * 3
      const join = discrete && simulation && !near && !wash && washBridge(motion, p)
      frame.current.progress = join
        ? join.progress
        : discrete
          ? motion === 'usap'
            ? wipeViews[wipeView(p)]
            : frames
              ? frames.times[nearestFrame(frames.times, p)]
              : Math.min(1, Math.floor(p * samples + 0.5) / samples)
          : p
      frame.current.time = settings.reduced
        ? (frame.current.progress * dur) / 1000
        : elapsed.current / 1000
      if (wash) setRinseText(rinseCue(step.motion, frame.current.progress, paud) ?? '')
      if (multiple > 1) {
        const feet = simulation && motion === 'kaki'
        const shown = feet ? frame.current.progress : p
        if (fullFeet) setSwitchingFeet(footChangeCue(shown, paud, replayFeet))
        tick(Math.min(multiple - 1, Math.floor(shown * multiple)))
      }
      if (stages.length) tick(release ? stages.length - 1 : partAt(stages, frame.current.progress))
      if (motion === 'salam') tick(salamSide(frame.current.progress))
      if (motion === 'usap') tick(wipePhase(p))
      if (sitting) tick(release ? 4 : indexPhase(frame.current.progress, step.variant))
      if (motion === 'takbir' || motion === 'itidal' || motion === 'ruku')
        tick(handPhase(motion, frame.current.progress))
      if (excerptEnd.current !== undefined && p >= excerptEnd.current) {
        elapsed.current = p * dur
        excerptEnd.current = undefined
        setPhase('jeda')
      } else if (p >= 1) setPhase('diam')
      else id = requestAnimationFrame(render)
    }
    id = requestAnimationFrame(render)
    return () => cancelAnimationFrame(id)
  }, [
    playing,
    ready,
    step,
    sample,
    release,
    indexPart,
    handSide,
    sitting,
    slow,
    run,
    settings.reduced,
    images,
    simulation,
    fullFeet,
    near,
    multiple,
    motion,
    stages,
    paud,
  ])
  useEffect(() => {
    if (phase === 'diam' && !dialog && auto && !done) {
      const timer = setTimeout(() => go(at + 1), 2300)
      return () => clearTimeout(timer)
    }
  }, [phase, dialog, auto, done, at])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (done || dialog || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft' && at > 0) go(at - 1)
      if (
        e.code === 'Space' &&
        !hidden &&
        !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      ) {
        e.preventDefault()
        toggle()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  if (done)
    return (
      <main className="page end-page">
        <div className="paper end">
          <img src={asset('/logo-tegak.svg')} width="154" height="115" alt="Langkah Ibadahku" />
          <h1>Alhamdulillah!</h1>
          <p>Kita sudah berlatih {label.toLowerCase()}. Sekarang coba bersama Ayah, Ibu, atau Guru.</p>
          <button className="primary" onClick={wet ? () => open('baca') : post}>
            <BookOpen />
            {wet ? 'Dzikir setelah wudhu' : 'Dzikir setelah shalat'}
          </button>
          <button
            onClick={() => {
              edit({ mode: 'Coba sendiri' })
              go(0)
            }}
          >
            <Footprints />
            Coba tanpa petunjuk
          </button>
          <button
            onClick={() => {
              edit({ mode: 'Ikuti' })
              go(0)
            }}
          >
            <RotateCcw />
            Latihan lagi
          </button>
          <button className="plain" onClick={back}>
            <House />
            Kembali ke serambi
          </button>
        </div>
        {wet && isReading && (
          <Modal title="Bacaan" close={() => open(null)} wide>
            <Kartu settings={settings} edit={edit} items={list[list.length - 1].texts} />
          </Modal>
        )}
      </main>
    )
  const unit =
    step.rakaat && !wet
      ? 'Rakaat ' + step.rakaat + ' dari ' + prayers[lesson]
      : 'Langkah ' + (at + 1) + ' dari ' + list.length
  const choices = step.texts.filter((id) => alternatives[id])
  const choiceHint =
    choices.length === 1
      ? alternatives[choices[0]].length + ' pilihan'
      : choices.length
        ? 'Pilih lafaz'
        : undefined
  // Show the recitation for the held pose, keeping the transition accessible.
  const atPose =
    phase === 'diam' ||
    ((focus !== 'full' || (reviewing && count === stages.length - 1)) && phase === 'jeda')
  const followHands = near && (motion === 'duduk' || previous === 'duduk') && count < stages.length - 1
  const stageText =
    (reviewing || followHands) && phase !== 'diam'
      ? paud
        ? stages[count]?.short
        : stages[count]?.cue
      : ''
  const footText = feet && showFeet ? (paud ? feet.short : feet.cue) : ''
  const gazeText = gaze && showGaze ? (paud ? gaze.short : gaze.cue) : ''
  const indexText = sitting
    ? count === 4 && indexPart === null
      ? (finalSeat ? 'Baca shalawat dan doa. ' : '') +
        (finalSeat
          ? settings.indexAfterSalam
            ? 'Telunjuk tetap terangkat sampai salam kedua selesai.'
            : 'Telunjuk tetap terangkat sampai menjelang salam pertama.'
          : 'Telunjuk tetap terangkat sampai hendak berdiri.')
      : indexCue(
          indexPart === null ? count : indexPart + 1,
          paud,
          step.variant,
          finalSeat,
          settings.indexAfterSalam,
        )
    : ''
  const change = fullFeet && switchingFeet
  const cue =
    (settings.example === 'Akhwat' &&
      motion === 'siap' &&
      (paud
        ? 'Di tempat tertutup, niatkan wudhu. Baca Bismillāh.'
        : 'Pilih tempat tertutup. Niatkan wudhu karena Allah, baca Bismillāh, lalu buka sedikit kerannya.')) ||
    (settings.example === 'Akhwat' &&
      step.id === 'S00' &&
      (paud
        ? 'Rapikan mukena. Hadap kiblat dan niatkan shalat dalam hati.'
        : 'Pastikan sudah masuk waktu dan sudah bersuci. Rapikan mukena hingga kaki tertutup. Hadap kiblat dan niatkan shalat dalam hati.')) ||
    (duringDua && near && indexPart !== null && duaClipCue(indexPart, step.variant, paud)) ||
    (showLeft &&
      (motion === 'duduk' ? betweenLeftCue(step.variant, paud) : leftCue(settings.leftKnee, paud))) ||
    (showRight &&
      (motion === 'duduk' ? betweenRightCue(step.variant, paud) : rightCue(settings.rightKnee))) ||
    gazeText ||
    footText ||
    stageText ||
    indexText ||
    change ||
    (fullFeet &&
      count % 3 === 0 &&
      'Kaus kaki hanya untuk simulasi. Basuh kulit kaki ' +
        (count < 3 ? 'kanan' : 'kiri') +
        ' sampai mata kaki.') ||
    (phase !== 'diam' && rinseText) ||
    (settings.example === 'Akhwat' &&
      motion === 'usap' &&
      !near &&
      count === 0 &&
      'Basahi kedua telapak tangan. Ini simulasi berjilbab.') ||
    (settings.example === 'Akhwat' &&
      motion === 'usap' &&
      !near &&
      count === 1 &&
      'Usap kepala langsung dari depan ke belakang. Coba Lihat dekat.') ||
    (motion === 'usap'
      ? wipeCue(count, paud)
      : ((near || phase !== 'diam') && handCue(step.motion, count, paud, step.variant)) ||
        (near ? step.focus : paud ? paudCue(step) : step.cue))
  const detailLabel = near ? 'Lihat utuh' : (hands?.label ?? 'Lihat dekat')
  const feetLabel = showFeet ? 'Lihat utuh' : 'Lihat kaki'
  const initialReading =
    (atPose ||
      (motion === 'duduk' && handSide) ||
      (duringDua && count >= 2) ||
      (sitting && (handSide || near || count > 0))) &&
    ['takbir', 'tasmi'].includes(step.texts[0]) &&
    (alternatives[step.texts[1]] || step.texts[1] === 'ampun')
      ? 1
      : 0
  const counter = change
    ? 'Ganti kaki'
    : multiple > 1
      ? (multiple === 6 ? (count < 3 ? 'Kanan · ' : 'Kiri · ') : '') + ((count % 3) + 1) + ' dari 3'
      : motion === 'salam' && count
        ? (count === 1 ? 'Kanan' : 'Kiri') + (showGaze !== angle ? ' anak' : '')
        : ''
  return (
    <main className={'page lesson ' + (wet ? 'wet ' : '') + (paud ? 'paud' : '')}>
      <Head title={label} back={back}>
        <button onClick={() => open('pilih')} className="raised list-btn" aria-label="Daftar langkah">
          <ListOrdered />
          <span>
            {at + 1} / {list.length}
          </span>
        </button>
        {tools}
      </Head>
      <div className="lesson-grid">
        <div
          className="stage"
          data-motion={motion}
          data-simulation={simulation ? '' : undefined}
          data-hands={
            hands ||
            motion === 'tangan' ||
            motion === 'kaki' ||
            (simulation && (motion === 'mulut' || motion === 'wajah' || motion === 'siku'))
              ? ''
              : undefined
          }
          data-feet={feet ? '' : undefined}
          data-gaze={showGaze ? '' : undefined}
        >
          <div ref={stageImage} className="stage-img" hidden={hidden}>
            <Pemain
              frame={frame}
              key={settings.example}
              example={settings.example}
              label={
                settings.example +
                '. ' +
                step.label +
                '. ' +
                (simulation && motion === 'kaki' && near ? 'Alat peraga kaki. ' : '') +
                cue
              }
              onStill={setImages}
              prayer={lesson}
              onReady={setReady}
            />
          </div>
          {hidden ? (
            <div className="guess">
              <Hand />
              <h2>{at === 0 ? 'Apa yang kita siapkan?' : 'Gerakan apa selanjutnya?'}</h2>
              <button onClick={() => setHelp(true)}>
                <Lightbulb />
                Lihat petunjuk
              </button>
            </div>
          ) : (
            <>
              {counter && <div className="counter">{counter}</div>}
              {simulation && (
                <button className="simulation-info" onClick={() => open('simulasi')}>
                  <Info aria-hidden="true" />
                  Info simulasi
                </button>
              )}
              <div className="stage-nav">
                <button
                  className="round raised"
                  title={phase === 'main' ? 'Jeda' : 'Putar'}
                  aria-label={phase === 'main' ? 'Jeda' : 'Putar'}
                  onClick={toggle}
                >
                  {phase === 'main' ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                </button>
                {!paud && (
                  <button className="raised" aria-pressed={slow} onClick={() => setSlow(!slow)}>
                    Pelan
                  </button>
                )}
                {step.close && (
                  <button
                    className="raised detail"
                    aria-label={detailLabel}
                    onClick={() => showDetail('detail')}
                  >
                    {near ? <SearchX /> : <Search />}
                    <span>{detailLabel}</span>
                    {feet && (
                      <span className="compact" aria-hidden="true">
                        {near ? 'Utuh' : hands?.label === 'Lihat telunjuk' ? 'Telunjuk' : 'Tangan'}
                      </span>
                    )}
                  </button>
                )}
                {feet && (
                  <button
                    className="raised detail feet"
                    aria-label={feetLabel}
                    onClick={() => showDetail('feet')}
                  >
                    {showFeet ? <SearchX /> : <Footprints />}
                    <span>{feetLabel}</span>
                    <span className="compact" aria-hidden="true">
                      {showFeet ? 'Utuh' : 'Kaki'}
                    </span>
                  </button>
                )}
                {!paud && (
                  <button
                    className="round raised angle"
                    aria-label="Ganti sudut pandang"
                    aria-pressed={angle}
                    onClick={() => rotate(!angle)}
                  >
                    <SwitchCamera />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <section className="instructions">
          <div>
            <div className="line">
              <b className="step-num">{unit}</b>
              {!full && (
                <button
                  className="mode-switch plain"
                  onClick={() => edit({ mode: settings.mode === 'Ikuti' ? 'Lihat' : 'Ikuti' })}
                  aria-label={settings.mode === 'Ikuti' ? 'Ganti ke mode Lihat' : 'Ganti ke mode Ikuti'}
                >
                  {auto ? <Eye /> : <Hand />}
                  {settings.mode}
                </button>
              )}
            </div>
            <progress value={at + 1} max={list.length} aria-label="Posisi latihan" />
            <h2>{hidden ? 'Giliranku' : step.label}</h2>
            {reviewing && (
              <div role="group" className="parts" aria-label="Periksa gerakan per tahap">
                <button
                  disabled={count === 0}
                  onClick={() => stopAt(count - 1)}
                  aria-label="Tahap sebelumnya"
                >
                  <ChevronLeft />
                </button>
                <button
                  className="part-pause"
                  aria-label={`Lihat tahap ${count + 1} dari ${stages.length}`}
                  onClick={() => stopAt(count)}
                >
                  Tahap {count + 1} dari {stages.length}
                </button>
                <button
                  disabled={count === stages.length - 1}
                  onClick={() => stopAt(count + 1)}
                  aria-label="Tahap berikutnya"
                >
                  <ChevronRight />
                </button>
              </div>
            )}
            <div aria-live="polite" aria-atomic="true">
              <span className="sr-only">{hidden ? 'Giliranku' : step.label}. </span>
              {!hidden && showFeet && feet && <strong className="foot-title">{feet.title}</strong>}
              <p className="cue">{hidden ? 'Peragakan di depan Ayah, Ibu, atau Guru.' : cue}</p>
            </div>
            {!hidden && showIndex && near && (
              <div className="index-actions" role="group" aria-label="Peragakan telunjuk kanan">
                {clips.map(({ label }, i) => (
                  <button key={label} onClick={() => playIndex(i)} aria-pressed={indexPart === i}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            {!hidden &&
              (motion === 'tangan' || motion === 'kaki') &&
              (motion === 'kaki' && near ? (
                <div className="reading-actions gap-actions">
                  <button className="bacaan-btn" onClick={() => showGaps(false)}>
                    Sela jari kanan
                  </button>
                  <button className="bacaan-btn" onClick={() => showGaps(true)}>
                    Sela jari kiri
                  </button>
                </div>
              ) : fullFeet ? (
                <div className="reading-actions gap-actions">
                  <button className="bacaan-btn" onClick={() => showGaps(count >= 3)}>
                    Lihat sela jari
                  </button>
                  <button
                    className="bacaan-btn"
                    onClick={() => excerpt(footChange.start, footChange.stop, 'full')}
                  >
                    Ulangi ganti kaki
                  </button>
                </div>
              ) : (
                <button className="bacaan-btn" onClick={() => showGaps(count >= 3)}>
                  <Search /> Lihat sela jari
                </button>
              ))}
            {!hidden && motion === 'usap' && (
              <button className="bacaan-btn" onClick={() => excerpt(wipe.ears, wipe.finish)}>
                <Search /> Lihat telinga
              </button>
            )}
            {!hidden && step.voice && !paud && (
              <p>
                {step.voice === 'Jahr' ? 'Jahr · Bacaan terdengar' : 'Sirr · Tetap dibaca dengan lirih'}
              </p>
            )}
            {!hidden && step.texts.length > 0 && (
              <div
                className={
                  sitting || motion === 'duduk'
                    ? 'reading-actions seat-actions'
                    : gaze
                      ? 'reading-actions'
                      : undefined
                }
              >
                {(sitting || motion === 'duduk') &&
                  (['left', 'right'] as const).map((side) => {
                    const active = handSide === side
                    const label = side === 'left' ? 'kiri' : 'kanan'
                    return (
                      <button
                        key={side}
                        className="gaze-btn hand-position"
                        aria-label={active ? 'Lihat utuh' : 'Lihat tangan ' + label}
                        aria-pressed={active}
                        onClick={() => showDetail(side)}
                      >
                        {active ? <SearchX /> : <Hand />}
                        {active ? (
                          'Lihat utuh'
                        ) : (
                          <span>
                            <span className="verb">Lihat </span>tangan {label}
                          </span>
                        )}
                      </button>
                    )
                  })}
                {gaze && (
                  <button
                    className="gaze-btn"
                    aria-pressed={showGaze}
                    onClick={() => showDetail('gaze')}
                  >
                    {showGaze ? <SearchX /> : <Eye />}
                    {showGaze ? 'Lihat utuh' : 'Lihat kepala'}
                  </button>
                )}
                <button
                  className="bacaan-btn"
                  onClick={() => open('baca')}
                  data-quiet
                  aria-description={choiceHint}
                >
                  <BookOpen />
                  Bacaan
                  {choiceHint && <small aria-hidden="true">{choiceHint}</small>}
                </button>
              </div>
            )}
            {!hidden && settings.level === 'SD 4–6' && <p className="source">{step.refs.join(' · ')}</p>}
            {!hidden && settings.level === 'SD 1–3' && phase === 'diam' && !auto && (
              <p className="source">Sekarang giliranmu. Coba tirukan gerakannya.</p>
            )}
          </div>
          <div className="controls">
            {at > 0 && (
              <button className="back" aria-label="Langkah sebelumnya" onClick={() => go(at - 1)}>
                <ChevronLeft />
              </button>
            )}
            {!hidden && (
              <button
                onClick={() =>
                  handSide ? playPlacement(handSide) : showIndex && near ? playIndex(null) : go(at, true)
                }
              >
                <RotateCcw />
                Ulangi
              </button>
            )}
            <button className="primary" data-cue="buka" onClick={() => go(at + 1)}>
              {at === list.length - 1 ? 'Selesai' : hidden ? 'Sudah mencoba' : 'Lanjut'}
              {at === list.length - 1 ? <Check /> : <ArrowRight />}
            </button>
          </div>
        </section>
      </div>
      {dialog === 'simulasi' && <InfoWudhu motion={motion} close={() => open(null)} />}
      {dialog === 'baca' && (
        <Modal title="Bacaan" close={() => open(null)} wide>
          <Kartu
            selected={wet ? undefined : selected}
            onChoose={wet ? undefined : choose}
            settings={settings}
            edit={edit}
            items={step.texts}
            initial={initialReading}
            onEnd={() => open(null)}
          />
        </Modal>
      )}
      {dialog === 'pilih' && (
        <Modal title="Daftar langkah" close={() => open(null)}>
          <div className="rows select-step">
            {list.map((s, i) => (
              <button key={s.id} onClick={() => go(i)} aria-current={i === at ? 'step' : undefined}>
                <b>{i + 1}</b>
                {s.label}
                {s.rakaat && <small>Rakaat {s.rakaat}</small>}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </main>
  )
}
