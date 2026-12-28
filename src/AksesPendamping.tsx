import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LockKeyhole, ShieldCheck } from 'lucide-react'
import { Head, Modal } from './Komponen'
import { save } from './state'

// Local child lock for a shared browser. Never keep the PIN in preferences,
// route state, the URL, or the standalone HTML.
const key = 'langkah-1-pin'
type Lock = { salt: number[]; check: string; failures: number; until: number }
function readLock(): Lock | null {
  const raw = localStorage.getItem(key)
  if (raw === null) return null
  const lock = JSON.parse(raw)
  if (!Array.isArray(lock?.salt) || typeof lock.check !== 'string') throw Error()
  return lock
}
async function derive(pin: string, salt: number[]) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations: 600000 },
    material,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
function Pin({ changing = false, done }: { changing?: boolean; done: () => void }) {
  const [initial] = useState(() => {
    try {
      return readLock()
    } catch {
      return undefined
    }
  })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const [busy, setBusy] = useState(false)
  const [message, warn] = useState('')
  const [pin, setPin] = useState('')
  const [fresh, setFresh] = useState('')
  const [repeat, setRepeat] = useState('')
  const creating = initial === null
  const setup = creating || changing
  if (initial === undefined || !globalThis.crypto?.subtle)
    return (
      <p role="alert">
        PIN belum bisa digunakan di sini. Buka aplikasi melalui HTTPS, localhost, atau berkas portabel
        dan izinkan penyimpanan lokal.
      </p>
    )
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (setup && fresh !== repeat) {
      warn('Kedua PIN baru belum sama. Coba lagi.')
      return
    }
    setBusy(true)
    warn('')
    try {
      const lock = readLock()
      if ((lock === null) !== creating) {
        warn('Pengaturan PIN berubah. Buka kembali halaman ini.')
        return
      }
      if (lock) {
        const wait = Math.ceil((lock.until - Date.now()) / 1000)
        if (wait > 0) {
          warn('Coba lagi dalam ' + wait + ' detik.')
          return
        }
        const check = await derive(pin, lock.salt)
        if (!mounted.current || readLock()?.check !== lock.check) return
        if (check !== lock.check) {
          const failures = lock.failures + 1
          const pause = failures >= 5
          save('pin', { ...lock, failures: pause ? 0 : failures, until: pause ? Date.now() + 30000 : 0 })
          setPin('')
          warn(
            pause
              ? 'Tunggu 30 detik sebelum mencoba lagi.'
              : 'PIN belum cocok. Minta bantuan pendamping.',
          )
          return
        }
      }
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      const next = setup ? { salt, check: await derive(fresh, salt) } : lock
      // Avoid replacing another tab's newly configured PIN.
      if (!mounted.current || document.hidden) return
      if (readLock()?.check !== lock?.check) {
        warn('PIN berubah. Buka kembali halaman ini.')
        return
      }
      if (!save('pin', { ...next, failures: 0, until: 0 })) throw Error()
      done()
    } catch {
      warn('PIN tidak dapat diperiksa. Periksa penyimpanan peramban lalu coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  function field(label: string, value: string, set: (s: string) => void) {
    return (
      <label>
        {label}
        <input
          required
          type="password"
          autoComplete="off"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={value}
          onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
        />
      </label>
    )
  }
  return (
    <form className="pin-form" onSubmit={submit}>
      {creating ? (
        <>
          <h2>
            <ShieldCheck />
            Buat PIN pendamping
          </h2>
          <p>
            Ayah, Ibu, atau Guru, buat PIN 6 angka sebelum menyerahkan perangkat kepada anak. Simpan PIN
            ini dengan baik. PIN hanya berlaku di peramban ini.
          </p>
        </>
      ) : (
        !changing && (
          <>
            <h2>
              <LockKeyhole />
              Masukkan PIN
            </h2>
            <p>Minta Ayah, Ibu, atau Guru membuka pengaturan dan catatan.</p>
          </>
        )
      )}
      {!creating && field(changing ? 'PIN saat ini' : 'PIN pendamping', pin, setPin)}
      {setup && (
        <>
          {field('PIN baru', fresh, setFresh)}
          {field('Ulangi PIN baru', repeat, setRepeat)}
        </>
      )}
      <div role="alert">{message}</div>
      <button className="primary" disabled={busy}>
        {busy ? 'Sebentar…' : setup ? 'Simpan PIN' : 'Buka pendamping'}
      </button>
    </form>
  )
}

export function GantiPin() {
  const [show, setShow] = useState(false)
  return (
    <>
      <button onClick={() => setShow(true)}>
        <LockKeyhole />
        Ganti PIN
      </button>
      {show && (
        <Modal title="Ganti PIN pendamping" close={() => setShow(false)}>
          <Pin changing done={() => setShow(false)} />
        </Modal>
      )}
    </>
  )
}

export default function AksesPendamping({ children, back }: { children: ReactNode; back: () => void }) {
  const [allowed, unlock] = useState(false)
  const [revision, refresh] = useState(0)
  useEffect(() => {
    let timer: number
    const lock = () => {
      unlock(false)
      refresh((v) => v + 1)
    }
    const hide = () => {
      if (document.hidden) lock()
    }
    const change = (event: StorageEvent) => {
      if (!event.key || event.key === key) lock()
    }
    const renew = () => {
      clearTimeout(timer)
      if (allowed) timer = window.setTimeout(lock, 300000)
    }
    renew()
    window.addEventListener('pointerdown', renew)
    window.addEventListener('keydown', renew)
    window.addEventListener('pagehide', lock)
    window.addEventListener('storage', change)
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', renew)
      window.removeEventListener('keydown', renew)
      window.removeEventListener('pagehide', lock)
      window.removeEventListener('storage', change)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [allowed])
  if (allowed) return children
  return (
    <main className="page companion access">
      <Head title="Pendamping" back={back} />
      <div className="paper">
        <Pin
          key={revision}
          done={() => {
            if (!document.hidden) unlock(true)
          }}
        />
      </div>
    </main>
  )
}
