import { useRef, useEffect, useState, type MutableRefObject } from 'react'
import type { Frame } from './dunia'
import { nearestFrame, prayerFrames, leftFrames, rightFrames } from './isyarat'
import { poseImage } from './contoh'
import type { Example } from './state'
import { rinseFrames, washBridge } from './sela'
import { wipeView, wipeViews } from './usap'

function stillFor({ motion, progress, close, angle }: Frame) {
  if (motion === 'sapa') return 0
  if (motion === 'usap') {
    return wipeView(progress) + wipeViews.length * ((close ? 1 : 0) + (angle ? 2 : 0))
  }
  const both = motion === 'siku' || motion === 'kaki'
  const count = both ? 6 : ['tangan', 'mulut', 'wajah'].includes(motion) ? 3 : 1
  const t = progress === 1 ? 1 : (progress * count) % 1
  const index = both ? (progress < 0.5 ? 0 : 6) + (t < 0.5 ? 0 : 1) : Math.min(2, Math.floor(t * 3))
  return index + (close ? 3 : 0)
}

export function stillFile(frame: Frame, example?: Example) {
  const { motion, previous, progress } = frame
  if (example === 'Akhwat' && !frame.close) {
    const join = washBridge(motion, progress)
    if (join) return join.file
  }
  if (frame.leftHand || frame.rightHand) {
    const { key, times } = (frame.rightHand ? rightFrames : leftFrames)(motion, frame.variant)
    return key + '-' + (nearestFrame(times, progress) + (frame.angle ? times.length : 0))
  }
  const sequence = rinseFrames(motion) ?? prayerFrames(motion, previous, frame.variant)
  if (!sequence) return motion + '-' + stillFor(frame)
  const { key, times, views } = sequence
  const view = Math.max(
    0,
    views.findIndex(
      (v) =>
        !!v.feet === !!frame.feet &&
        !!v.close === !!frame.close &&
        !!v.angle === !!frame.angle &&
        !!v.gaze === !!frame.gaze,
    ),
  )
  return key + '-' + (nearestFrame(times, progress) + times.length * view)
}
export default function Pemain({
  frame,
  example,
  label,
  prayer = '',
  reduced = false,
  onReady,
  onStill,
}: {
  frame: MutableRefObject<Frame>
  example: Example
  label: string
  prayer?: string
  reduced?: boolean
  onReady?: (ready: boolean) => void
  onStill?: (usingImages: boolean) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState('loading')
  const home = frame.current.motion === 'sapa'
  const [, setStill] = useState('')
  useEffect(() => {
    onReady?.(status !== 'loading')
    onStill?.(status === 'failed')
  }, [onReady, onStill, status])
  useEffect(() => {
    const el = canvas.current!
    let live = true,
      id = 0,
      dispose: (() => void) | undefined
    const fail = () => {
      if (live) {
        cancelAnimationFrame(id)
        setStatus('failed')
      }
    }
    el.addEventListener('webglcontextlost', fail)
    import('./dunia')
      .then(async ({ mount }) => {
        if (!live) return
        const world = await mount(el, frame.current.motion, prayer, example)
        if (!live) {
          world.dispose()
          return
        }
        dispose = world.dispose
        const start = performance.now()
        let last = 0,
          previous = ''
        const loop = (now: number) => {
          if (!live) return
          if (now - last >= (reduced ? 31 : 15)) {
            last = now
            const f = frame.current
            if (home) f.time = reduced ? 0 : Math.min(4.55, (now - start) / 1000)
            const token = [
              f.progress,
              f.motion,
              f.previous,
              f.variant,
              f.close,
              f.leftHand,
              f.rightHand,
              f.feet,
              f.gaze,
              f.angle,
              f.time,
              el.clientWidth,
              el.clientHeight,
            ].join('-')
            if (token !== previous) {
              try {
                if (el.clientWidth && el.clientHeight) world.render(f)
                previous = token
              } catch {
                fail()
                return
              }
            }
          }
          id = requestAnimationFrame(loop)
        }
        loop(start)
        if (id) setStatus('ready')
      })
      .catch(fail)
    return () => {
      live = false
      el.removeEventListener('webglcontextlost', fail)
      cancelAnimationFrame(id)
      dispose?.()
    }
  }, [frame, home, prayer, reduced, example])
  useEffect(() => {
    if (home || status !== 'failed') return
    const timer = setInterval(() => {
      const f = frame.current
      setStill(stillFile(f, example) + (f.angle ? '-samping' : ''))
    }, 120)
    return () => clearInterval(timer)
  }, [home, frame, status, example])
  return (
    <div className={'pemain ' + status} role="img" aria-label={label}>
      <canvas ref={canvas} aria-hidden="true" />
      {status !== 'ready' && (
        <img alt="" src={poseImage(example, stillFile(frame.current, example), frame.current.angle)} />
      )}
      {status === 'failed' && !home && <small>Mode gambar</small>}
    </div>
  )
}
