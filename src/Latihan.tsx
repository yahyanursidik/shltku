import { useState, useEffect, useLayoutEffect, useRef, useMemo, type ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Eye,
  Menu,
  Droplets,
  MoveUp,
  MoveDown,
  Turtle,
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
  lessonPause,
  stillnessAt,
  stillnessCue,
  prayerFrames,
  leftFrames,
  rightFrames,
  parts,
  partAt,
  nearestFrame,
} from './isyarat'
import { lessonGuide, readingTime } from './tempo'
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
  const [dialog, open] = useState<'baca' | 'pilih' | 'simulasi' | 'opsi' | null>(null)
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
  const [missing, setMissing] = useState(false)
  const [retry, setRetry] = useState(0)
  const [, refreshCue] = useState(0)
  const [ready, setReady] = useState(false)
  // The clock waits for each still. Keep Pause and ambience available while
  // the next frame loads so a tap is never lost between pictures.
  const [started, setStarted] = useState<number>()
  useEffect(() => {
    if (ready) setStarted(at)
  }, [ready, at])
  const playable = !missing && (ready || started === at)
  const step = list[at]
  const previous = list[at - 1]?.motion
  const done = !step
  const paud = settings.level === 'PAUD',
    auto = settings.mode === 'Lihat'
  const hidden = settings.mode === 'Coba sendiri' && !help
  const lastExcerpt = useRef<[number, number, 'detail' | 'full'] | null>(null)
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
  const fullFeet = motion === 'kaki' && !near
  const fullExample = focus === 'full' && !(fullFeet && lastExcerpt.current)
  const discreteFull = settings.reduced || (images && (!!rinseFrames(motion) || !wet))
  const guide = useMemo(
    () =>
      step
        ? lessonGuide(
            step,
            previous,
            settings.level,
            settings.example === 'Akhwat',
            finalSeat,
            settings.indexAfterSalam,
            discreteFull,
          )
        : null,
    [
      step,
      previous,
      settings.level,
      settings.example,
      finalSeat,
      settings.indexAfterSalam,
      discreteFull,
    ],
  )
  function returnToExample() {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  useLayoutEffect(() => {
    if (!dialog && !done && !hidden) returnToExample()
  }, [at, run, dialog, focus, done, hidden])
  function inspect(index: number, replayPart = false) {
    if (!guide) return
    lastExcerpt.current = null
    const interval = guide.intervals[index]
    if (!interval) return
    const landmark = stages[index]?.at
    const midpoint = (interval.start + interval.end) / 2
    const hasPose =
      landmark !== undefined &&
      landmark >= interval.start &&
      landmark < interval.end &&
      stages.length === guide.intervals.length
    const time = replayPart ? interval.start + 1e-8 : hasPose ? landmark : midpoint
    const p = guide.pose(time)
    elapsed.current = time * step.seconds * 1000
    frame.current = {
      motion,
      variant: step.variant,
      previous,
      progress: p,
      time: p * step.seconds,
      angle,
    }
    excerptEnd.current = replayPart ? interval.end - 1e-8 : undefined
    tick(
      stages.length
        ? partAt(stages, p)
        : sitting
          ? indexPhase(p, step.variant)
          : motion === 'usap'
            ? wipePhase(time)
            : motion === 'salam'
              ? salamSide(p)
              : multiple > 1
                ? Math.min(multiple - 1, Math.floor(p * multiple))
                : handPhase(motion, p),
    )
    setSwitchingFeet(fullFeet ? footChangeCue(p, paud, false) : '')
    setPhase(replayPart ? 'main' : 'jeda')
    if (replayPart) restart((n) => n + 1)
    open(null)
    refreshCue((v) => v + 1)
  }
  function go(n: number, repeat = false) {
    if (n < 0) return
    returnToExample()
    lastExcerpt.current = null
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
  function showDetail(target: 'detail' | 'feet' | 'gaze' | 'left' | 'right') {
    lastExcerpt.current = null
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
      if (focus === target && (motion === 'tangan' || motion === 'usap' || motion === 'kaki')) {
        setPhase('jeda')
        setSwitchingFeet('')
      }
      if (focus === target) excerptEnd.current = undefined
      zoom(focus === target ? 'full' : target)
      rotate(false)
      return
    }
    // Seek to the key pose even if the example has already finished.
    // Play continues from here. Repeat starts at the beginning.
    const p = detail.at
    excerptEnd.current = undefined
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
    returnToExample()
    lastExcerpt.current = [start, stop, view]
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
  function replay() {
    if (handSide) playPlacement(handSide)
    else if (showIndex && near) playIndex(indexPart)
    else if (lastExcerpt.current) excerpt(...lastExcerpt.current)
    else go(at, true)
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
      playing && playable && wet && motion !== 'siap' && motion !== 'tutup',
      isReading,
    )
    return () => ambience(settings.sound, false, false, false)
  }, [settings.sound, playing, playable, wet, motion, isReading])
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
    if (!playing || !ready || !step || !guide) return
    const wash = rinseFrames(step.motion, !near)
    const replayFeet = fullFeet && excerptEnd.current === footChange.stop
    // In image mode the visible pose may be well ahead of or behind the
    // animation clock. Classify instructions from the same sample as Pemain.
    const discrete = settings.reduced || (images && (wash || !wet))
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
      if (!document.hidden) {
        const dt = Math.max(0, Math.min(120, now - last)) * speed
        const old = elapsed.current
        elapsed.current = fullExample ? guide.advance(old, dt) : old + dt
        // The short instant when both feet rest on the floor needs time to read.
        if (replayFeet && old >= dur * 0.491 && old <= dur * 0.509) {
          elapsed.current =
            old +
            dt * Math.min(1, (0.018 * dur) / (readingTime(settings.level, 'Kedua kaki menapak.') * 0.5))
        }
        if (fullExample && guide.at(old / dur) !== guide.at(elapsed.current / dur))
          refreshCue((v) => v + 1)
      }
      last = now
      const p = Math.min(excerptEnd.current ?? 1, elapsed.current / dur)
      const samples = multiple * 3
      const join = discrete && !near && !wash && washBridge(motion, p)
      frame.current.progress = fullExample
        ? guide.pose(p)
        : join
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
        const shown = motion === 'kaki' ? frame.current.progress : p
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
    guide,
    fullExample,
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
    settings.level,
    images,
    fullFeet,
    near,
    multiple,
    motion,
    stages,
    paud,
    wet,
  ])
  useEffect(() => {
    if (phase !== 'diam' || dialog || !auto || !motion || !ready || hidden) return
    // The child must actually see the hold. Do not advance behind another
    // tab or a reading card. In Ikuti only the learner advances the lesson.
    const calm = stillnessCue(motion, paud)
    let remaining = Math.max(lessonPause(motion, paud), calm ? readingTime(settings.level, calm) : 0)
    let started = 0
    let timer: number | undefined
    const resume = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer)
        remaining = Math.max(0, remaining - (performance.now() - started))
        timer = undefined
      }
      if (!document.hidden) {
        started = performance.now()
        timer = window.setTimeout(() => go(at + 1), remaining)
      }
    }
    resume()
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [phase, dialog, auto, motion, paud, at, ready, hidden, settings.level])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (done || dialog || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft' && at > 0) go(at - 1)
      if (
        e.code === 'Space' &&
        !hidden &&
        playable &&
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
  const steadyFrom = stillnessAt(motion, previous, step.variant)
  const settled = steadyFrom !== undefined && frame.current.progress >= steadyFrom && !release
  const atPose =
    settled ||
    phase === 'diam' ||
    ((focus !== 'full' || (reviewing && count === stages.length - 1)) && phase === 'jeda')
  const followHands = near && (motion === 'duduk' || previous === 'duduk') && count < stages.length - 1
  const stageText =
    (reviewing || followHands) && !(duringDua && phase === 'diam')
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
  const currentGuide = guide?.at(elapsed.current / (step.seconds * 1000)) ?? 0
  const pacedCue = fullExample && guide?.intervals[currentGuide]?.text
  const cue =
    (settled && phase === 'diam' && focus === 'full' && stillnessCue(motion, paud)) ||
    pacedCue ||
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
    (phase !== 'diam' && rinseText) ||
    (motion === 'usap'
      ? wipeCue(count, paud)
      : handCue(step.motion, count, paud, step.variant) ||
        (near ? step.focus : paud ? paudCue(step) : step.cue))
  const detailLabel = near ? 'Lihat utuh' : (hands?.label ?? 'Lihat dekat')
  const feetLabel = showFeet ? 'Lihat utuh' : 'Lihat kaki'
  const CueIcon =
    motion === 'kaki' || showFeet
      ? Footprints
      : motion === 'bangkit' || motion === 'itidal'
        ? MoveUp
        : motion === 'sujud' || motion === 'ruku'
          ? MoveDown
          : wet
            ? Droplets
            : Hand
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
          <span>Langkah</span>
        </button>
      </Head>
      <div className="lesson-grid">
        <div className="stage" data-motion={motion}>
          <div className="stage-img" hidden={hidden}>
            <Pemain
              frame={frame}
              key={settings.example + retry}
              reduced={settings.reduced}
              onMissing={setMissing}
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
              {missing && (
                <div className="missing" role="alert">
                  <p>Gambar belum siap.</p>
                  <button
                    onClick={() => {
                      setStarted(undefined)
                      setMissing(false)
                      setReady(false)
                      setRetry((n) => n + 1)
                    }}
                  >
                    <RotateCcw />
                    Coba lagi
                  </button>
                </div>
              )}
              <div className="stage-nav">
                <button className="play" disabled={!playable} onClick={toggle}>
                  {phase === 'main' ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                  {phase === 'main' ? 'Jeda' : 'Putar'}
                </button>
                {focus !== 'full' ? (
                  <button onClick={() => showDetail(focus)}>
                    <SearchX />
                    Lihat utuh
                  </button>
                ) : step.texts.length > 0 ? (
                  <button
                    className="read-now"
                    onClick={() => open('baca')}
                    aria-description={choiceHint}
                    data-quiet
                  >
                    <BookOpen />
                    Bacaan
                  </button>
                ) : simulation ? (
                  <button onClick={() => open('simulasi')} aria-label="Info simulasi">
                    <Info />
                    Simulasi
                  </button>
                ) : null}
                <button className="more" onClick={() => open('opsi')} aria-haspopup="dialog">
                  <Menu />
                  Lainnya
                </button>
              </div>
            </>
          )}
        </div>
        <section className="instructions">
          <div>
            <div className="line">
              <b className="step-num">{unit}</b>
              {!hidden && (
                <span className="count-text">
                  {counter ||
                    (auto
                      ? 'Otomatis'
                      : guide && guide.intervals.length > 1 && focus === 'full'
                        ? 'Tahap ' + (currentGuide + 1) + '/' + guide.intervals.length
                        : '')}
                </span>
              )}
            </div>
            <progress value={at + 1} max={list.length} aria-label="Posisi latihan" />
            <h2>{hidden ? 'Giliranku' : step.label}</h2>
            {simulation && !hidden && (
              <div className="sim-label">
                {near && (motion === 'kaki' || motion === 'usap')
                  ? 'Alat peraga'
                  : motion === 'kaki'
                    ? 'Kaus kaki hanya untuk simulasi'
                    : motion === 'usap'
                      ? 'Jilbab hanya untuk simulasi'
                      : 'Contoh berpakaian'}
              </div>
            )}
            <div aria-live="polite" aria-atomic="true">
              <span className="sr-only">{hidden ? 'Giliranku' : step.label}. </span>
              {!hidden && showFeet && feet && <strong className="foot-title">{feet.title}</strong>}
              <p className="cue">
                {!hidden && paud && <CueIcon aria-hidden="true" />}
                {hidden ? 'Peragakan di depan Ayah, Ibu, atau Guru.' : cue}
              </p>
            </div>
            {!hidden && settings.level === 'SD 1–3' && phase === 'diam' && !auto && (
              <p className="source">Sekarang giliranmu. Coba tirukan gerakannya.</p>
            )}
          </div>
          <div className="controls">
            {hidden ? (
              <button onClick={() => edit({ mode: 'Ikuti' })}>
                <Hand />
                Ikuti lagi
              </button>
            ) : (
              <button disabled={missing} onClick={replay}>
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
      {dialog === 'opsi' && (
        <Modal title="Pilihan latihan" close={() => open(null)}>
          <div
            className="practice-options"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button:enabled'))
                open((dialog) => (dialog === 'opsi' ? null : dialog))
            }}
          >
            {simulation && (step.texts.length > 0 || focus !== 'full') && (
              <button onClick={() => open('simulasi')}>
                <Info />
                Info simulasi
              </button>
            )}
            {focus !== 'full' && step.texts.length > 0 && (
              <button data-quiet onClick={() => open('baca')}>
                <BookOpen />
                Bacaan
              </button>
            )}
            {step.close && !near && (
              <button onClick={() => showDetail('detail')}>
                <Search />
                {detailLabel}
              </button>
            )}
            {feet && !showFeet && (
              <button onClick={() => showDetail('feet')}>
                <Footprints />
                {feetLabel}
              </button>
            )}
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
              </div>
            )}

            {focus === 'full' && guide && guide.intervals.length > 1 && (
              <details className="inspect">
                <summary>Lihat per tahap</summary>
                <p>Pilih satu petunjuk. Contoh akan berhenti sampai kamu menekan Putar.</p>
                <button onClick={() => inspect(currentGuide, true)}>
                  <RotateCcw />
                  Ulangi tahap ini
                </button>
                {guide.intervals.map((part, i) => (
                  <button
                    key={part.start}
                    aria-current={currentGuide === i ? 'step' : undefined}
                    onClick={() => inspect(i)}
                  >
                    <b>{i + 1}</b> {part.text}
                  </button>
                ))}
              </details>
            )}
            <button aria-pressed={slow} onClick={() => setSlow(!slow)}>
              <Turtle />
              Pelan
            </button>
            {!paud &&
              (!images ||
                hands ||
                ['usap', 'salam', 'bangkit', 'kaki', 'tangan', 'mulut', 'wajah', 'siku'].includes(
                  motion,
                )) && (
                <button aria-pressed={angle} onClick={() => rotate(!angle)}>
                  <SwitchCamera />
                  Ganti sudut pandang
                </button>
              )}
            {!full && (
              <button
                onClick={() => edit({ mode: settings.mode === 'Ikuti' ? 'Lihat' : 'Ikuti' })}
                aria-label={settings.mode === 'Ikuti' ? 'Ganti ke mode Lihat' : 'Ganti ke mode Ikuti'}
              >
                {settings.mode === 'Ikuti' ? <Eye /> : <Hand />}
                {settings.mode === 'Ikuti' ? 'Putar otomatis' : 'Ikuti satu per satu'}
              </button>
            )}
            {at > 0 && (
              <button onClick={() => go(at - 1)}>
                <ChevronLeft />
                Langkah sebelumnya
              </button>
            )}
            {tools}
            {settings.level === 'SD 4–6' && <p className="source">{step.refs.join(' · ')}</p>}
          </div>
        </Modal>
      )}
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
