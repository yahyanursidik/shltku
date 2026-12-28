import { useState, useEffect } from 'react'
import {
  BookMarked,
  Check,
  ChevronDown,
  Download,
  MonitorPlay,
  NotebookPen,
  Settings2,
  Trash2,
  WifiOff,
} from 'lucide-react'
import type { Settings, Edit, Note } from './state'
import { notes, save } from './state'
import { Head, Modal, LevelChoice, ExampleChoice } from './Komponen'
import { chapters, steps, titleSurah, sourceUrl, type Surah } from './materi'
import { readings } from './bacaan'
import { poseImage } from './contoh'
import { portable } from './aset'
import { stillFile } from './Pemain'
import PilihanGerak from './PilihanGerak'
import { WashExplanation, washReferences } from './InfoWudhu'
import { GantiPin } from './AksesPendamping'
import { withGrip } from './variasi'

const ratings = ['Belum diamati', 'Dengan contoh', 'Dengan pengingat', 'Mandiri']
const empty: Note = { gerak: ratings[0], hafalan: ratings[0], saran: '' }
const sources = Array.from(
  new Set(
    [...steps('Wudhu'), ...steps('Maghrib')]
      .flatMap((s) => s.refs)
      .concat(
        Object.values(readings).map((s) => s.ref),
        'Muslim 596a',
        'Al-Bukhari 757',
        'Muslim 391b',
        'Muslim 579b',
        'Muslim 580b',
        'An-Nasa’i 1268',
        'Telunjuk sejak awal',
        'Telunjuk saat illallāh',
        'Sebelum salam pertama',
        'Setelah salam kedua',
        'Atsar Umar',
        'Fikih duduk istirahat',
        'Penjelasan Ibnu Utsaimin',
        'Bentuk tangan di antara dua sujud',
        'Perbedaan pendapat tentang telunjuk',
        'Isyarat saat berdoa',
      ),
  ),
)
const modules = ['Wudhu', 'Shalat']
const choices: [
  keyof Pick<Settings, 'latin' | 'meaning' | 'variations' | 'sound' | 'reduced' | 'shared'>,
  string,
][] = [
  ['sound', 'Efek suara dan suasana pagi'],
  ['reduced', 'Kurangi gerakan'],
  ['latin', 'Tampilkan teks Latin'],
  ['meaning', 'Tampilkan arti'],
  ['variations', 'Tampilkan kelompok “Bacaan lain” di pustaka'],
  ['shared', 'Perangkat bersama tanpa riwayat baru'],
]
function Offline() {
  const [size, setSize] = useState('')
  const [status, setStatus] = useState('idle')
  useEffect(() => {
    if (!import.meta.env.PROD) return
    if (!('serviceWorker' in navigator)) {
      setStatus('unsupported')
      return
    }
    fetch('/paket.json')
      .then((r) => r.json())
      .then(async (p) => {
        setSize(' (' + (p.bytes / 1000000).toFixed(1).replace('.', ',') + ' MB)')
        const registration = await navigator.serviceWorker.getRegistration()
        if (registration?.active && (await caches.has(p.version))) {
          const cache = await caches.open(p.version)
          if (await cache.match('/paket.json')) setStatus('ok')
        }
      })
      .catch(() => setStatus('error'))
  }, [])
  async function install() {
    setStatus('loading')
    try {
      const reg = await navigator.serviceWorker.register('/sw.js')
      await reg.update()
      const next = reg.installing || reg.waiting || reg.active
      if (!next) throw Error()
      if (next.state !== 'activated')
        await new Promise<void>((resolve, reject) => {
          next.addEventListener('statechange', () => {
            if (next.state === 'activated') resolve()
            if (next.state === 'redundant') reject()
          })
        })
      const p = await (await fetch('/paket.json')).json()
      setStatus((await caches.has(p.version)) ? 'ok' : 'error')
    } catch {
      setStatus('error')
    }
  }
  return (
    <section>
      <h2>
        <WifiOff />
        Belajar luring
      </h2>
      {!import.meta.env.PROD ? (
        <p>Unduhan tersedia pada versi hasil build.</p>
      ) : status === 'unsupported' ? (
        <p>Peramban ini belum mendukung penyimpanan paket.</p>
      ) : status === 'ok' ? (
        <p className="line">
          <Check />
          Paket tersedia di perangkat ini{size}.
        </p>
      ) : (
        <>
          <p>Simpan animasi, gambar, suara, dan bacaan untuk belajar tanpa internet.</p>
          {status === 'error' && (
            <p role="alert">Paket belum tersimpan. Periksa koneksi dan ruang penyimpanan.</p>
          )}
          <button onClick={install} className="primary" disabled={status === 'loading'}>
            <Download />
            {status === 'loading' ? 'Mengunduh…' : 'Unduh paket' + size}
          </button>
        </>
      )}
    </section>
  )
}
export default function Pendamping({
  settings,
  edit,
  back,
  clear,
  openClass,
}: {
  settings: Settings
  edit: Edit
  back: () => void
  clear: () => void
  openClass: () => void
}) {
  const [confirm, ask] = useState(false)
  const [cat, pick] = useState('Wudhu')
  const [data, update] = useState(notes)
  const [status, msg] = useState('')
  const note = data[cat] || empty
  function noteEdit(part: Partial<Note>) {
    const changed = { ...data, [cat]: { ...note, ...part } }
    update(changed)
    msg(
      save('notes', changed)
        ? 'Tersimpan di perangkat ini.'
        : 'Catatan belum tersimpan. Periksa ruang penyimpanan.',
    )
  }
  return (
    <main className="page companion">
      <Head title="Pendamping" back={back} />
      <div className="paper">
        <section>
          <h2>
            <Settings2 />
            Pengaturan belajar
          </h2>
          <GantiPin />
          <LevelChoice edit={edit} level={settings.level} />
          <fieldset>
            <legend>Cara belajar saat mulai</legend>
            <div className="choices">
              {(['Ikuti', 'Lihat'] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={m === (settings.mode === 'Lihat' ? 'Lihat' : 'Ikuti')}
                  onClick={() => edit({ mode: m })}
                >
                  {m}
                </button>
              ))}
            </div>
            <p>Ikuti menunggu anak menekan Lanjut. Lihat memutar semua langkah secara otomatis.</p>
          </fieldset>
          <ExampleChoice settings={settings} edit={edit} />
          <p>Karakter yang dipilih akan menemani latihan wudhu dan shalat di perangkat ini.</p>
          {choices.map(([id, label]) => (
            <button
              key={id}
              className="switch"
              role="switch"
              aria-checked={settings[id]}
              onClick={() => edit({ [id]: !settings[id] })}
            >
              <span>{label}</span>
              <i />
            </button>
          ))}
          <h3>Contoh surah setelah Al-Fatihah</h3>
          <div className="row selects">
            {settings.surahs.map((v, i) => (
              <label key={i}>
                Rakaat {i + 1}
                <select
                  value={v}
                  onChange={(e) =>
                    edit({
                      surahs: settings.surahs.map((s, j) => (i === j ? (e.target.value as Surah) : s)),
                    })
                  }
                >
                  {chapters.map((s) => (
                    <option key={s} value={s}>
                      {titleSurah[s]}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <h3>Pilihan gerakan shalat</h3>
          <PilihanGerak settings={settings} edit={edit} />
          <fieldset className="seat-choice">
            <legend>Contoh tasyahud akhir Subuh</legend>
            <div className="choices">
              {(['Iftirasy', 'Tawarruk'] as const).map((seat) => (
                <button
                  key={seat}
                  aria-pressed={settings.subuhSeat === seat}
                  onClick={() => edit({ subuhSeat: seat })}
                >
                  <img
                    alt=""
                    src={poseImage(
                      settings.example,
                      stillFile({
                        motion: seat === 'Iftirasy' ? 'tasyahud' : 'akhir',
                        previous: 'sujud',
                        variant: withGrip(
                          settings.clenchHand,
                          undefined,
                          settings.leftKnee,
                          settings.rightKnee,
                        ),
                        progress: 1,
                        time: 7,
                        feet: true,
                      }),
                    )}
                  />
                  <span>
                    {settings.subuhSeat === seat && <Check size={17} />} {seat}
                  </span>
                </button>
              ))}
            </div>
            <p aria-live="polite">
              {settings.subuhSeat === 'Tawarruk'
                ? 'Panggul kiri menyentuh sajadah. Kaki kiri masuk ke bawah betis kanan.'
                : 'Duduk di atas kaki kiri yang dihamparkan. Kaki kanan tegak.'}
            </p>
            <p>
              Ulama berbeda pendapat tentang duduk akhir shalat dua rakaat. Pilih contoh yang diajarkan
              guru. Pilihan ini hanya berlaku untuk Subuh.
            </p>
          </fieldset>
        </section>
        <section>
          <h2>
            <MonitorPlay />
            Mode kelas
          </h2>
          <p>
            Perbesar tampilan dan putar gerakan otomatis tanpa menyimpan riwayat baru. Gunakan panah
            untuk berpindah, spasi untuk jeda, dan Esc untuk keluar dari layar penuh.
          </p>
          <button className="primary" onClick={openClass}>
            Buka mode kelas
          </button>
        </section>
        <section>
          <h2>
            <NotebookPen />
            Catatan latihan
          </h2>
          <p>
            Hindari menulis nama anak atau data pribadi. Pilih satu hal untuk diamati. Misalnya, apakah
            bagian belakang siku ikut terbasuh? Beri kesempatan anak mencoba lagi.
          </p>
          {settings.shared ? (
            <p>Catatan disembunyikan saat perangkat digunakan bersama.</p>
          ) : (
            <>
              <div className="choices">
                {modules.map((s) => (
                  <button
                    aria-pressed={cat === s}
                    key={s}
                    onClick={() => {
                      pick(s)
                      msg('')
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="row selects">
                {(['gerak', 'hafalan'] as const).map((k) => (
                  <label key={k}>
                    {k === 'gerak' ? 'Gerakan' : 'Hafalan'}
                    <select value={note[k]} onChange={(e) => noteEdit({ [k]: e.target.value })}>
                      {ratings.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label>
                Latihan berikutnya
                <textarea
                  maxLength={320}
                  placeholder="Tulis tanpa nama atau data pribadi anak."
                  value={note.saran}
                  onChange={(e) => noteEdit({ saran: e.target.value })}
                />
              </label>
              <small role="status">{status}</small>
            </>
          )}
        </section>
        {portable ? (
          <section>
            <h2>
              <WifiOff />
              Belajar luring
            </h2>
            <p>
              Semua gerakan, suara, dan bacaan tersimpan dalam file ini. Hanya tautan rujukan yang perlu
              internet.
            </p>
          </section>
        ) : (
          <Offline />
        )}
        <section>
          <h2>
            <BookMarked />
            Materi dan rujukan
          </h2>
          <p>
            Versi uji untuk latihan dengan pendamping. Gerakan, rincian duduk, basmalah wudhu, teks Arab,
            alih aksara, dan arti perlu ditelaah pengajar sebelum digunakan secara luas.
          </p>
          <p>
            Peragakan dahulu tanpa air. Sebelum praktik, simpan perangkat di tempat kering. Pastikan
            badan, pakaian, dan tempat shalat bersih. Sajadah, peci, dan model mukena di sini hanya
            contoh. Suasana cahaya tidak menunjukkan waktu atau arah kiblat setempat.
          </p>
          <details>
            <summary>
              Wudhu dan shalat akhwat <ChevronDown />
            </summary>
            <WashExplanation />
            <p>
              Jilbab akhwat menjulur menutupi dada sebagaimana disebutkan dalam Surah An-Nur ayat 31.
              Tombol <b>Info simulasi</b> dapat dibuka sebelum dan selama latihan wudhu.
            </p>
            <p>
              Mukena shalat menjuntai lebar melewati lutut dan tetap menutup pinggul saat rukuk dan
              sujud. Ketuk <b>Lihat kaki</b> untuk mempelajari tumpuan dengan peraga kaus kaki. Ketuk{' '}
              <b>Lihat utuh</b> untuk kembali ke contoh lengkap.
            </p>
            <p>
              Hadis Abu Dawud 641 membahas penutup kepala bagi perempuan yang sudah balig. Anak memakai
              mukena untuk berlatih. Model dan panjang kain di sini adalah contoh pakaian.
            </p>
            <p>
              Kedua karakter memperagakan gerakan dasar yang sama, mengikuti penjelasan Syekh Ibnu Baz
              tentang hadis Al-Bukhari 631. Ulama berbeda pendapat mengenai sebagian rincian postur.
              Pilih contoh bersama guru dan biarkan anak bergerak sesuai kemampuannya.
            </p>
            <div className="references">
              {[...washReferences, 'Al-Bukhari 631', 'Abu Dawud 641', 'Gerakan shalat perempuan'].map(
                (s) => (
                  <a key={s} href={sourceUrl(s)} target="_blank" rel="noreferrer">
                    {s}
                  </a>
                ),
              )}
            </div>
          </details>
          <details>
            <summary>
              Takbir dan tangan saat i’tidal <ChevronDown />
            </summary>
            <p>
              Kedua telapak diangkat sejajar bahu (Al-Bukhari 735) atau telinga (Muslim 391b). Ibu jari
              tidak perlu menyentuh telinga. Amati saat mulai shalat, sebelum rukuk dan saat bangkit dari
              rukuk. Anak juga mengangkat tangan ketika berdiri menuju rakaat ketiga (Al-Bukhari 739).
            </p>
            <p>
              Saat bangkit dari rukuk, baca tasmi’ lalu tahmid. Setelah tegak, berdirilah dengan tenang.
              Imam Ahmad membolehkan kedua tangan di samping badan atau bersedekap. Ulama berbeda
              pendapat dalam memahami riwayat tentang posisi tangan saat i’tidal. Pilih bersama guru.
            </p>
          </details>
          <details>
            <summary>
              Kedua tangan di antara dua sujud <ChevronDown />
            </summary>
            <p>
              Nabi ﷺ mengajarkan agar kita duduk dengan tenang setelah bangun dari sujud (Al-Bukhari
              757). Tunggu sampai tubuh tenang sebelum sujud lagi. Pada contoh tangan di paha, telapak
              berada dekat lutut dan jari mengarah ke depan.
            </p>
            <p>
              <b>Tangan kanan.</b> Letakkan telapak di paha kanan atau di bagian atas lutut kanan.
              Rilekskan pergelangan. Tekan <b>Lihat tangan kanan</b> untuk mengamati posisi telapak saat
              duduk. Pilihan telunjuk bisa diatur terpisah.
            </p>
            <p>
              <b>Tangan kiri.</b> Letakkan telapak di paha kiri atau pegang lutut kiri dengan lembut.
              Biarkan jari mengikuti lengkung lutut tanpa meremasnya. Tekan <b>Lihat tangan kiri</b>{' '}
              untuk melihat contohnya.
            </p>
            <p>
              Syekh Ibnu Utsaimin menjelaskan letak kedua tangan di antara dua sujud dalam
              <i> Ṣifat Ṣalāt an-Nabī</i> (hlm. 8). Hadis Muslim 580c (paha kanan), 580b (lutut kanan)
              dan 579b (lutut kiri) membahas tasyahud. Penerapannya pada duduk ini mengikuti penjelasan
              beliau. Pilih contoh bersama guru.
            </p>
            <p>
              <b>Telunjuk kanan tidak diangkat.</b> Mayoritas ulama membatasi isyarat telunjuk pada
              tasyahud. Syekh Ibnu Baz menilai riwayat yang secara khusus menyebut isyarat di antara dua
              sujud menyelisihi riwayat yang lebih kuat. Letakkan kedua telapak terbuka di atas paha atau
              lutut (fatwa 20925 dan 23669).
            </p>
            <p>
              <b>Diangkat saat berdoa.</b> Syekh Ibnu Utsaimin memahami lafaz umum tentang duduk dalam
              shalat (Muslim 580) juga mencakup duduk di antara dua sujud. Beliau menganjurkan isyarat
              ketika memohon kepada Allah. Tunggu sampai duduk tenang sebelum berisyarat.
            </p>
            <p>
              <b>Bentuk tangan kanan.</b> Dalam penjelasannya tentang duduk di antara dua sujud, Syekh
              Ibnu Utsaimin menyebut dua bentuk. Untuk genggaman, lipat semua jari kecuali telunjuk dan
              letakkan ibu jari pada jari tengah. Untuk lingkaran, lipat jari manis dan kelingking, lalu
              sentuhkan ujung ibu jari ke ujung jari tengah.
            </p>
            <p>
              Riwayat Muslim 580c dan 579b menjelaskan genggaman dan letak ibu jari saat tasyahud. Dalam
              An-Nasa’i 1265, perawi memperagakan lingkaran dengan ibu jari dan jari tengah. Ulama
              berbeda pendapat tentang penerapan isyarat ini di antara dua sujud. Ikuti bimbingan guru.
            </p>
            <p>
              <b>Gerakkan saat berdoa.</b> Angkat telunjuk kanan saat mulai membaca “Rabbighfir lī”.
              Dalam contoh ini, tekuk sedikit pangkal telunjuk lalu angkat lagi saat mengulang doa. Jaga
              pergelangan tetap tenang.
            </p>
            <p>
              <b>Tahan tanpa gerakan.</b> Contoh latihan ini memperlihatkan satu isyarat yang ditahan
              selama doa. Pada kedua contoh, turunkan telunjuk setelah doa. Buka tangan kanan sebelum
              bertumpu untuk sujud kedua.
            </p>
            <p>
              Hadis Abu Dawud 874 memuat bacaan doa. Hadis itu tidak menentukan gerak telunjuk, jumlah
              gerakan, atau waktu persis mengangkat dan menurunkannya. Waktu dalam animasi hanya contoh
              latihan. Pilih bersama guru. Pengaturan tasyahud tetap terpisah.
            </p>
          </details>
          <details>
            <summary>
              Tangan kiri saat tasyahud <ChevronDown />
            </summary>
            <p>
              <b>Di atas paha kiri.</b> Ibnu Umar meriwayatkan bahwa Nabi ﷺ meletakkan telapak tangan
              kiri di paha kiri (Muslim 580c). Pada contoh ini, jari mengarah ke lutut.
            </p>
            <p>
              <b>Memegang lutut kiri.</b> Riwayat Abdullah bin Zubair menyebut tangan kiri di paha dengan
              telapak menutupi lutut (Muslim 579b). Biarkan jari mengikuti lengkung lutut dengan lembut.
              Kedua keterangan ini bisa saling melengkapi.
            </p>
            <p>
              Pilih contoh bersama guru, lalu tekan <b>Lihat tangan kiri</b> pada tasyahud awal atau
              akhir. Jarak dari lutut dan tekukan jari pada model hanya contoh.
            </p>
          </details>
          <details>
            <summary>
              Letak tangan kanan saat tasyahud <ChevronDown />
            </summary>
            <p>
              <b>Di atas paha kanan.</b> Ibnu Umar meriwayatkan bahwa Nabi ﷺ meletakkan telapak kanan di
              paha kanan dan memberi isyarat dengan telunjuk (Muslim 580c).
            </p>
            <p>
              <b>Di atas lutut kanan.</b> Dalam riwayat lain, Ibnu Umar menyebut tangan kanan diletakkan
              di atas lutut kanan saat tasyahud dan telunjuk memberi isyarat (Muslim 580b).
            </p>
            <p>
              Tekan <b>Lihat tangan kanan</b> untuk mengamati tumpuannya. Pilih bentuk jari dan gerak
              telunjuk bersama guru. Jarak dan sudut tangan pada animasi hanya contoh.
            </p>
          </details>
          <details>
            <summary>
              Telunjuk saat tasyahud <ChevronDown />
            </summary>
            <p>
              Nabi ﷺ memberi isyarat dengan telunjuk kanan saat duduk tasyahud (Muslim 580a). Pilih salah
              satu bentuk tangan kanan untuk tasyahud awal dan akhir.
            </p>
            <p>
              <b>Lingkaran.</b> Pertemukan ujung ibu jari dan jari tengah. Tekuk jari manis dan
              kelingking. Dalam riwayat Wail bin Hujr, perawi Bisyr memperagakan lingkaran ini (An-Nasa’i
              1265, dinilai sahih oleh Darussalam).
            </p>
            <p>
              <b>Genggaman.</b> Genggam semua jari kecuali telunjuk kanan, seperti dalam riwayat Ibnu
              Umar (Muslim 580c). Dalam animasi, ibu jari bersandar di sisi jari tengah yang tertekuk.
            </p>
            <p>
              Riwayat Wail bin Hujr menyebut gerak telunjuk saat berdoa (An-Nasa’i 1268). Darussalam
              menilainya sahih. Majelis Tarjih mempermasalahkan tambahan lafaz tentang gerakan itu dan
              memilih menahan telunjuk sejak awal bacaan.
            </p>
            <p>
              Ulama berbeda pendapat tentang waktunya. Dua contoh yang tersedia dimulai saat
              “At-taḥiyyātu” atau saat “illallāh” dalam syahadat. Pada tasyahud awal, turunkan telunjuk
              saat hendak berdiri. Pada tasyahud akhir, pilih sebelum salam pertama atau setelah salam
              kedua.
            </p>
            <p>
              Tekan <b>Lihat telunjuk</b> lalu <b>Bentuk</b> untuk mengulang cara menata jari. Buka{' '}
              <b>Bacaan</b> untuk melihat lafaz yang ditandai. Ikuti guru dalam memilih contoh.
              Kecepatan, jumlah gerakan dan sudut jari di layar hanya untuk peragaan.
            </p>
          </details>
          <details>
            <summary>
              Sela jari saat wudhu <ChevronDown />
            </summary>
            <p>
              Pada langkah kedua, selipkan jari kedua tangan agar air sampai ke sela jari (At-Tirmidzi
              38). Pada langkah ketujuh, gunakan kelingking untuk membersihkan sela jari kaki (Abu Dawud
              148). Tangan yang dipakai dan urutan tiap sela dalam peragaan hanya contoh.
            </p>
            <p>
              Pilih <b>Lihat sela jari</b> untuk memperbesar gerakan. Basuh kaki kanan lalu kiri,
              termasuk tumit dan mata kaki.
            </p>
          </details>
          <details>
            <summary>
              Kepala dan pandangan saat shalat <ChevronDown />
            </summary>
            <p>
              Saat rukuk, kepala sejajar dengan punggung. Saat sujud, dahi dan hidung menempel di
              sajadah. Saat berisyarat dalam tasyahud, pandangan mengikuti telunjuk kanan atau area di
              dekatnya.
            </p>
            <p>
              Latihan ini mencontohkan pandangan ke tempat sujud saat berdiri dan rukuk. Saat salam, anak
              menoleh ke kanan lalu ke kiri sampai pipinya terlihat dari belakang. Gunakan arah kepala
              dan petunjuk tertulis untuk menjelaskan arah pandangan.
            </p>
          </details>
          <details>
            <summary>
              Turun sujud dan bangkit <ChevronDown />
            </summary>
            <p>
              Ulama berbeda pendapat tentang urutan tangan dan lutut saat turun dari berdiri. Contoh
              tangan dahulu mengikuti Abu Dawud 840 yang dinilai sahih oleh Al-Albani. Contoh lutut
              dahulu mengikuti praktik Umar bin Khattab yang diriwayatkan Ath-Thahawi dan pendapat banyak
              ulama, termasuk ulama Syafi’iyah. Pilih bersama guru sesuai kemampuan anak.
            </p>
            <p>
              Duduk istirahat sebelum rakaat kedua dan keempat dicontohkan dalam Al-Bukhari 823 dan 824.
              Sebagian ulama menganjurkannya ketika diperlukan dan membolehkan langsung bangkit. Pada
              kedua pilihan, anak tetap duduk di antara dua sujud. Setelah tasyahud awal, anak mengangkat
              tangan saat berdiri untuk rakaat ketiga (Al-Bukhari 739).
            </p>
            <p>
              Ketuk nomor tahap untuk berhenti. Gunakan panah untuk maju atau mundur, lalu pilih Putar
              untuk melanjutkan. Jeda dan kecepatan di layar hanya untuk belajar. Cukup satu takbir saat
              berpindah meski contoh dibagi menjadi beberapa tahap.
            </p>
          </details>
          <details>
            <summary>
              Lihat rujukan kerja <ChevronDown />
            </summary>
            <div className="references">
              {sources.map((s) => (
                <a key={s} href={sourceUrl(s)} rel="noreferrer" target="_blank">
                  {s}
                </a>
              ))}
            </div>
          </details>
        </section>
        <button className="danger" onClick={() => ask(true)}>
          <Trash2 />
          Hapus progres dan catatan
        </button>
        {confirm && (
          <Modal close={() => ask(false)} title="Hapus data latihan?">
            <p>Posisi terakhir, catatan gerakan, dan hafalan di perangkat ini akan dihapus.</p>
            <div className="row">
              <button onClick={() => ask(false)}>Batal</button>
              <button
                className="danger"
                onClick={() => {
                  save('notes', null)
                  update({})
                  clear()
                  msg('Data latihan sudah dihapus.')
                  ask(false)
                }}
              >
                Ya, hapus
              </button>
            </div>
          </Modal>
        )}
      </div>
    </main>
  )
}
