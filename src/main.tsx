import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  UsersRound,
  Play,
  ChevronRight,
  Eye,
  Hand,
  ArrowLeft,
  Moon,
  CloudMoon,
  Sun,
  Sunrise,
  Sunset,
  PersonStanding,
  Smartphone,
  LockKeyhole,
} from 'lucide-react'
import Pemain from './Pemain'
import { SetupInfo } from './InfoWudhu'
import type { Frame } from './dunia'
import { ambience } from './audio'
import { Air, Masjid, Buku } from './Ikon'
import { type Mode, type Lesson, prayers, steps, type Prayer } from './materi'
import { type Example, type Edit, type Progress, prefs, progress, save } from './state'
import { Modal, Tools, ExampleChoice } from './Komponen'
import Perpustakaan from './Perpustakaan'
import Pendamping from './Pendamping'
import AksesPendamping from './AksesPendamping'
import Latihan from './Latihan'
import './style.css'
import './latihan.css'
import { asset, portable } from './aset'

document.documentElement.style.setProperty('--vista', 'url("' + asset('/serambi.webp') + '")')

function Mascot({ reduced, example }: { reduced: boolean; example: Example }) {
  const frame = useRef<Frame>({ motion: 'sapa', progress: 0, time: 0 })
  return (
    <div className="anak">
      <Pemain
        frame={frame}
        example={example}
        key={example}
        label={
          example === 'Akhwat'
            ? 'Anak bermukena merah muda menyapa dari serambi.'
            : 'Anak berbaju koko kuning dan berpeci menyapa dari serambi.'
        }
        reduced={reduced}
      />
    </div>
  )
}
const times = [Sunrise, Sun, Sunset, CloudMoon, Moon]
const modes: [Mode, typeof Hand, string][] = [
  ['Ikuti', Hand, 'Tiru satu per satu'],
  ['Lihat', Eye, 'Bergerak otomatis'],
  ['Coba sendiri', PersonStanding, 'Tanpa petunjuk'],
]
type Page = '/' | '/wudhu' | '/shalat' | '/bacaan' | '/pendamping'
const page = (): Page => {
  const path = portable ? location.hash.slice(1) : location.pathname
  return ['/wudhu', '/shalat', '/bacaan', '/pendamping'].includes(path) ? (path as Page) : '/'
}
function App() {
  const [settings, update] = useState(prefs)
  const [path, setPath] = useState<Page>(page)
  const [last, setLast] = useState<Progress | null>(() => (prefs().shared ? null : progress()))
  const [session, start] = useState<Progress | null>(null)
  const [prayer, setPrayer] = useState<Prayer>(last && last.lesson !== 'Wudhu' ? last.lesson : 'Subuh')
  const [returnTo, setReturnTo] = useState<Page>('/')
  const [sessionMode, setSessionMode] = useState<Mode | null>(null)
  const [selected, choose] = useState(!!history.state?.chosen)
  const [full, setFull] = useState(false)
  const [post, after] = useState(false)
  const [before, setBefore] = useState<Progress | null>(null)
  const lesson: Lesson = path === '/wudhu' ? 'Wudhu' : prayer
  const edit: Edit = (part) =>
    update((prev) => {
      const next = { ...prev, ...part }
      save('pref', next)
      if (part.shared === true) setLast(null)
      if (part.shared === false) setLast(progress())
      return next
    })
  function remember(p: Progress | null) {
    if (settings.shared) return
    setLast(p)
    save('pos', p)
  }
  const panel = (path === '/wudhu' || path === '/shalat') && !session
  useEffect(() => {
    if (!session) ambience(settings.sound, path === '/' || panel, false, path === '/bacaan')
  }, [settings.sound, path, panel, session])
  useEffect(() => {
    const pop = () => {
      setReturnTo('/')
      setSessionMode(null)
      setPath(page())
      choose(!!history.state?.chosen)
      start(null)
      after(false)
      setBefore(null)
    }
    const screen = () => setFull(!!document.fullscreenElement)
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setFull(false)
    }
    const syncShared = (e: StorageEvent) => {
      if (e.key !== 'langkah-1-pref' && e.key !== null) return
      const { shared } = prefs()
      update((prev) => ({ ...prev, shared }))
      setLast(shared ? null : progress())
    }
    addEventListener('storage', syncShared)
    addEventListener('popstate', pop)
    document.addEventListener('fullscreenchange', screen)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('storage', syncShared)
      removeEventListener('popstate', pop)
      document.removeEventListener('fullscreenchange', screen)
      removeEventListener('keydown', esc)
    }
  }, [])
  function toggleFull() {
    if (full) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      setFull(false)
    } else {
      setFull(true)
      document.documentElement.requestFullscreen?.().catch(() => setFull(true))
    }
  }
  function nav(dest: Page, action?: 'post' | 'resume' | 'class') {
    const fromSetup = dest === '/pendamping' && panel
    setReturnTo(fromSetup ? path : '/')
    setSessionMode(null)
    const chosen =
      (path === '/pendamping' && dest === '/shalat') ||
      dest === '/wudhu' ||
      (dest === '/shalat' && action === 'resume')
    history.pushState({ chosen }, '', portable ? '#' + dest : dest)
    setPath(dest)
    choose(chosen)
    if (action === 'post') setBefore(session)
    else if (dest === '/') setBefore(null)
    after(action === 'post')
    start(action === 'resume' ? last : null)
    window.scrollTo(0, 0)
  }
  function home() {
    nav('/')
  }
  const mode = sessionMode ?? (settings.mode === 'Coba sendiri' ? 'Ikuti' : settings.mode)
  const tools = <Tools settings={settings} edit={edit} toggleFull={toggleFull} full={full} />
  return (
    <div
      className={(full ? 'kelas ' : '') + (settings.reduced ? 'tenang' : '')}
      data-level={settings.level}
    >
      {session ? (
        <Latihan
          key={session.lesson}
          initial={session}
          settings={{ ...settings, mode }}
          edit={(part) => {
            const { mode: temporary, ...prefs } = part
            if (temporary) setSessionMode(temporary)
            if (Object.keys(prefs).length) edit(prefs)
          }}
          back={home}
          tools={tools}
          store={remember}
          post={() => nav('/bacaan', 'post')}
          full={full}
        />
      ) : path === '/bacaan' ? (
        <Perpustakaan
          settings={settings}
          edit={edit}
          post={post}
          back={() => {
            if (before) {
              const p = before
              nav(p.lesson === 'Wudhu' ? '/wudhu' : '/shalat')
              start({ ...p, at: steps(p.lesson).length })
            } else home()
          }}
        />
      ) : path === '/pendamping' ? (
        <AksesPendamping back={() => nav(returnTo)}>
          <Pendamping
            settings={settings}
            edit={edit}
            back={() => nav(returnTo)}
            clear={() => {
              setLast(null)
              save('pos', null)
            }}
            openClass={() => {
              if (!full) toggleFull()
              edit({ shared: true, mode: 'Lihat' })
              home()
            }}
          />
        </AksesPendamping>
      ) : (
        <main className="home">
          <picture>
            <source media="(max-aspect-ratio:11/10)" srcSet={asset('/tegak.webp')} />
            <img
              className="landscape"
              src={asset('/serambi.webp')}
              alt=""
              fetchPriority="high"
              width="1672"
              height="941"
            />
          </picture>
          <header className="homebar">
            <div className="brand" role="img" aria-label="Langkah Ibadahku">
              <img src={asset('/logo-terang.svg')} alt="" width="760" height="128" />
              <img src={asset('/logo-gelap.svg')} alt="" width="760" height="128" />
            </div>
            <div className="row">
              {tools}
              <button
                className="raised guide"
                onClick={() => nav('/pendamping')}
                aria-label="Pendamping"
              >
                <UsersRound />
                <span>Pendamping</span>
              </button>
            </div>
          </header>
          <div className="salam">
            <h1>
              <i />
              <span>Assalamu’alaikum!</span>
              <i />
            </h1>
            <p>Hari ini kita mau belajar apa?</p>
          </div>
          <Mascot reduced={settings.reduced} example={settings.example} />
          <div className="water-fx" aria-hidden="true">
            <b />
            <b />
            <b />
          </div>
          <nav aria-label="Pilih latihan">
            <button className="destination wash" onClick={() => nav('/wudhu')} data-cue="tetes">
              <span className="hit" />
              <span className="toy">
                <Air />
                <span>Belajar Wudhu</span>
              </span>
            </button>
            <button className="destination pray" onClick={() => nav('/shalat')} data-cue="buka">
              <span className="hit" />
              <span className="toy">
                <Masjid />
                <span>Belajar Shalat</span>
              </span>
            </button>
            <button className="reading" onClick={() => nav('/bacaan')} data-quiet>
              <Buku />
              Bacaan Ibadah
            </button>
          </nav>
          {last && steps(last.lesson)[last.at] && (
            <button
              className="resume raised"
              onClick={() => nav(last.lesson === 'Wudhu' ? '/wudhu' : '/shalat', 'resume')}
            >
              <Play size={19} fill="currentColor" />
              <span>
                Lanjut {last.lesson} · {steps(last.lesson)[last.at].label}
              </span>
            </button>
          )}
          {panel && (
            <Modal
              title={
                lesson !== 'Wudhu' && !selected
                  ? 'Pilih shalat'
                  : lesson === 'Wudhu'
                    ? 'Belajar Wudhu'
                    : 'Shalat ' + lesson
              }
              close={home}
            >
              {lesson !== 'Wudhu' && !selected ? (
                <div className="prayers">
                  {(Object.keys(prayers) as Prayer[]).map((p, i) => {
                    const Icon = times[i]
                    return (
                      <button
                        key={p}
                        onClick={() => {
                          setPrayer(p)
                          choose(true)
                        }}
                      >
                        <Icon />
                        <b>{p}</b>
                        <span>{prayers[p]} rakaat</span>
                        <ChevronRight />
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="setup">
                  <p className="hint">
                    <Smartphone aria-hidden="true" />
                    {lesson === 'Wudhu'
                      ? 'Simpan perangkat di tempat kering sebelum mencoba dengan air.'
                      : 'Simpan perangkat sebelum shalat.'}
                  </p>
                  <div className="example">
                    <p>
                      {lesson === 'Wudhu'
                        ? '8 langkah wudhu'
                        : prayers[lesson] + ' rakaat · Shalat sendiri'}
                    </p>
                    {lesson === 'Wudhu' && settings.example === 'Akhwat' && <SetupInfo />}
                    {lesson !== 'Wudhu' && (
                      <button className="plain" onClick={() => choose(false)}>
                        <ArrowLeft size={18} />
                        Ganti
                      </button>
                    )}
                  </div>
                  <ExampleChoice settings={settings} edit={edit} />
                  <button className="setup-level plain" onClick={() => nav('/pendamping')}>
                    <LockKeyhole />
                    {settings.level} · Ganti jenjang
                  </button>
                  {settings.level !== 'PAUD' && (
                    <fieldset>
                      <legend>Cara belajar</legend>
                      <div className="choices mode">
                        {modes.map(([m, Icon, desc]) => (
                          <button key={m} aria-pressed={m === mode} onClick={() => setSessionMode(m)}>
                            <Icon />
                            {m}
                            <small>{desc}</small>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  <button
                    className="primary start"
                    data-cue="buka"
                    onClick={() => start({ lesson, at: 0 })}
                  >
                    <Play fill="currentColor" />
                    Mulai latihan
                  </button>
                </div>
              )}
            </Modal>
          )}
        </main>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
