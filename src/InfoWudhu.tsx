import { useState } from 'react'
import { Droplets, Footprints, Hand, Info } from 'lucide-react'
import { Modal } from './Komponen'
import { sourceUrl } from './materi'
import type { Motion } from './gerak'

const guides = [
  {
    motion: 'tangan',
    icon: Hand,
    title: 'Kedua tangan',
    cue: 'Ketuk Lihat sela jari untuk melihat gerakan dari dekat.',
    text: 'Basuh kedua tangan sampai pergelangan. Selipkan jari satu tangan di antara jari tangan lainnya. Gosok perlahan.',
  },
  {
    motion: 'mulut',
    icon: Droplets,
    title: 'Mulut dan hidung',
    cue: 'Perhatikan tangan kanan saat menadah air. Lingkaran kuning menandai mulut dan hidung.',
    text: 'Berkumurlah pelan. Hirup sedikit air ke hidung, lalu keluarkan. Minta Ayah, Ibu, atau Guru mendampingi.',
  },
  {
    motion: 'wajah',
    icon: Droplets,
    title: 'Wajah',
    cue: 'Lingkaran kuning mengikuti gerakan tangan di wajah.',
    text: 'Basuh seluruh wajah dari dahi sampai dagu, dari dekat telinga kanan sampai dekat telinga kiri.',
  },
  {
    motion: 'siku',
    icon: Hand,
    title: 'Tangan sampai siku',
    cue: 'Lengan baju tetap panjang selama simulasi. Ikuti lingkaran kuning sampai siku.',
    text: 'Ratakan air pada kulit dari ujung jari sampai kedua siku. Basuh juga bagian belakang siku. Membasahi lengan baju saja tidak cukup.',
  },
  {
    motion: 'usap',
    icon: Droplets,
    title: 'Kepala dan telinga',
    cue: 'Jilbab tetap dipakai untuk simulasi. Ketuk Lihat dekat atau Lihat telinga untuk melihat alat peraga hijau.',
    text: 'Usap kepala langsung dengan kedua tangan basah dari depan ke belakang, lalu kembali. Usap lekuk telinga dengan telunjuk dan belakang telinga dengan ibu jari.',
  },
  {
    motion: 'kaki',
    icon: Footprints,
    title: 'Kaki sampai mata kaki',
    cue: 'Kaus kaki hanya untuk simulasi. Ketuk Lihat dekat atau Lihat sela jari untuk melihat alat peraga hijau.',
    text: 'Saat berlatih, basuh kulit kaki sampai mata kaki. Basuh juga tumit dan bersihkan sela jari satu per satu.',
  },
]
export const washReferences = [
  'An-Nur 31',
  'Al-Ma’idah 6',
  'Al-Bukhari 185',
  'Ibnu Majah 439',
  'Abu Dawud 148',
  'Wudhu perempuan',
]
export function WashExplanation({ motion }: { motion?: Motion }) {
  const active = guides.find((guide) => guide.motion === motion)
  return (
    <div className="wash-explanation">
      <p>
        Anak tetap berpakaian lengkap untuk menjaga aurat dalam simulasi ini.{' '}
        {active?.cue ??
          'Lingkaran kuning menandai bagian yang dibasuh. Alat peraga hijau menunjukkan cara mengusap kepala dan membasuh kaki.'}
      </p>
      <ul>
        {(active ? [active] : guides).map(({ motion: key, title, text, icon: Icon }) => (
          <li key={key} data-current={motion === key || undefined}>
            <Icon aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p>
        <strong>Saat berwudhu, pilih tempat tertutup.</strong> Minta pendamping menjelaskan caranya.
      </p>
    </div>
  )
}
export function InfoWudhu({ motion, close }: { motion?: Motion; close: () => void }) {
  return (
    <Modal title="Info simulasi wudhu" close={close}>
      <WashExplanation motion={motion} />
      <details className="wash-sources">
        <summary>Dalil dan penjelasan</summary>
        <p>
          Surah An-Nur ayat 31 menyebutkan agar kerudung dijulurkan menutupi dada. Panjang dan warna
          jilbab di layar adalah contoh. Gerakan wudhu mengikuti Surah Al-Ma’idah ayat 6 dan peragaan
          dalam hadis Al-Bukhari 185.
        </p>
        <div className="references">
          {washReferences.map((ref) => (
            <a key={ref} href={sourceUrl(ref)} target="_blank" rel="noreferrer">
              {ref}
            </a>
          ))}
        </div>
      </details>
      <button className="primary wash-return" onClick={close}>
        {motion ? 'Kembali ke latihan' : 'Kembali ke pilihan'}
      </button>
    </Modal>
  )
}
export function SetupInfo() {
  const [show, setShow] = useState(false)
  return (
    <>
      <button className="plain info-trigger" onClick={() => setShow(true)}>
        <Info aria-hidden="true" />
        Info simulasi
      </button>
      {show && <InfoWudhu close={() => setShow(false)} />}
    </>
  )
}
