import { useRef, useEffect, useState, type MutableRefObject } from 'react'
import type { Frame } from './dunia'
import { nearestFrame, prayerFrames, leftFrames, rightFrames } from './isyarat'
import { poseImage } from './contoh'
import type { Example } from './state'
import { rinseFrames, washBridge } from './sela'
import { wipeView, wipeViews } from './usap'

function frameKey(f: Frame) {
  return [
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
  ].join('-')
}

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

export function stillFile(frame: Frame) {
  const { motion, previous, progress } = frame
  if (!frame.close) {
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
  onMissing,
}: {
  frame: MutableRefObject<Frame>
  example: Example
  label: string
  prayer?: string
  reduced?: boolean
  onReady?: (ready: boolean) => void
  onStill?: (usingImages: boolean) => void
  onMissing?: (missing: boolean) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState('loading')
  const home = frame.current.motion === 'sapa'
  const [, setStill] = useState('')
  const image =
    status === 'ready' ? undefined : poseImage(example, stillFile(frame.current), frame.current.angle)
  const [loaded, setLoaded] = useState<string>()
  const [failed, setFailed] = useState<string>()
  const missing = status === 'failed' && !!image && failed === image
  const usable = status === 'ready' || (status === 'failed' && loaded === image && !missing)
  useEffect(() => {
    if (home || status !== 'failed' || !image || usable || missing) return
    const timeout = window.setTimeout(() => setFailed(image), 12000)
    return () => clearTimeout(timeout)
  }, [status, home, image, usable, missing])
  useEffect(() => {
    onStill?.(status === 'failed')
    onReady?.(usable)
    onMissing?.(missing)
  }, [onReady, onStill, onMissing, status, usable, missing])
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
            const token = [frameKey(f), f.time, el.clientWidth, el.clientHeight].join('-')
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
    let id: number
    let last = ''
    const update = () => {
      const f = frame.current
      const token = frameKey(f)
      if (last !== token) {
        last = token
        setStill(stillFile(f) + (f.angle ? '-samping' : ''))
      }
      id = requestAnimationFrame(update)
    }
    id = requestAnimationFrame(update)
    return () => cancelAnimationFrame(id)
  }, [home, frame, status, example])
  return (
    <div className={'pemain ' + status} role="img" aria-label={label}>
      <canvas ref={canvas} aria-hidden="true" />
      {image && (
        <img
          alt=""
          src={image}
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth) {
              setLoaded(image)
              setFailed(undefined)
            }
          }}
          onError={() => {
            setFailed(image)
            setLoaded(undefined)
          }}
        />
      )}
      {status === 'failed' && !home && usable && <small>Mode gambar</small>}
    </div>
  )
}
