import { asset } from './aset'
type Cue = 'buka' | 'ketuk' | 'tetes'
const clip = (name: string) => new Audio(asset('/audio/' + name + '.mp3'))
const grove = clip('serambi')
const water = clip('air')
grove.loop = true
grove.volume = 0.65
water.loop = true
water.volume = 0.55
const sounds: Record<Cue, HTMLAudioElement> = {
  buka: clip('buka'),
  ketuk: clip('ketuk'),
  tetes: clip('tetes'),
}
const play = (a: HTMLAudioElement) => {
  a.play().catch(() => {})
}
let active = false,
  enabled = true,
  birds = false,
  flow = false,
  silent = false
function sync() {
  const on = active && enabled && !document.hidden && !silent
  if (on && birds) play(grove)
  else grove.pause()
  if (on && flow) play(water)
  else water.pause()
  if (!on) Object.values(sounds).forEach((s) => s.pause())
}
export function ambience(on: boolean, outside: boolean, running: boolean, reading: boolean) {
  enabled = on
  birds = outside
  flow = running
  silent = reading
  if (!flow) water.currentTime = 0
  sync()
}
export function tap(cue: Cue) {
  if (!active) {
    active = true
    sync()
  }
  if (!enabled || silent) return
  const s = sounds[cue]
  s.volume = 0.38
  s.currentTime = 0
  play(s)
}
document.addEventListener('visibilitychange', sync)
document.addEventListener(
  'click',
  (e) => {
    const button = (e.target as Element).closest('button,a')
    if (!button) {
      active = true
      sync()
      return
    }
    if (button.hasAttribute('data-quiet')) {
      active = true
      sync()
      return
    }
    tap((button.getAttribute('data-cue') || 'ketuk') as Cue)
  },
  true,
)
