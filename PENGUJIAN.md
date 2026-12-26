# Hasil pemeriksaan teknis

Uji lokal dijalankan dengan Node.js, Blender 5.3 dan Chromium melalui Playwright. Layar kecil disimulasikan dengan ukuran area tampilan. Uji ini belum mencakup anak PAUD atau SD, penilaian pengajar, uji ponsel fisik, atau pengukuran kinerja perangkat.

## Pilihan karakter akhwat

- **Pemilih karakter.** Uji Chromium memakai tampilan 390 × 844, 1280 × 800, 320 × 568, 768 × 1024, dan 844 × 390. Uji mencakup pemilihan dengan papan ketik, penggunaan ulang pilihan setelah memuat ulang, pergantian latihan, pilihan di Pendamping, dan kembali ke ikhwan. Dua ukuran terakhir memakai HTML portabel tanpa jaringan. Pada 320 dan 768 piksel, WebGL sengaja dimatikan untuk memeriksa gambar.
- **Wudhu.** Uji memeriksa delapan langkah, posisi ujung lengan, penutup kaki dan panjang jilbab. Pada langkah keenam dan ketujuh, hanya alat peraga kepala atau kaki serta tangan yang terlihat. Anak, keran, dan ruangan muncul kembali pada langkah penutup.
- **Info simulasi.** Pengujian mencakup tombol sebelum dan selama latihan, enam rujukan, petunjuk langsung sesuai langkah, jeda saat Info dibuka, dan kembali ke latihan. Pada ukuran 320 × 568, 390 × 844, 844 × 390, 640 × 360 dan 568 × 320, petunjuk khusus siku, usapan, dan kaki masing-masing tampak tanpa menggulir. Tombol diperiksa agar tidak menutup penghitung basuhan pada layar kecil.
- **Shalat.** Pengujian membandingkan sendi lengan dan kaki, orientasi kepala, serta posisi tangan selama pergantian karakter. Setiap lintasan berbeda di dua rangkaian Maghrib diperiksa pada 21 titik waktu. Uji mengukur ketinggian titik permukaan rok, kerudung, dan penutup kaki terhadap sajadah, termasuk ketika bangkit langsung dan ketika memilih duduk istirahat.
- **Mukena.** Uji mengukur jarak kain dari panggul ke samping dan belakang, posisi kelim terhadap lutut saat berdiri, dan ruang di depan kedua pergelangan tangan saat rukuk dan duduk. Uji peraga kaus kaki membandingkan posisi dan rotasi kedua kaki serta jari dengan karakter pada sujud dan tiga posisi duduk. Uji tampilan membuka **Lihat kaki** dan kembali dengan **Lihat utuh**.
- **Lengan mukena.** Pada 24 bingkai per detik, uji mengikuti 80 titik jahitan di tiap lengan serta jarak ujung manset ke pergelangan. Uji perpotongan segitiga mengambil 101 sampel per lintasan untuk dua tinggi takbir, dua cara memasuki rukuk dan empat kombinasi i’tidal, ditambah lima sampel ketika bersedekap. Uji membandingkan lengan dengan bagian mukena lain, tangan yang menyilang, pakaian di dalamnya, lengan sebelah, dan lipatannya sendiri. Segitiga yang berbagi titik jahitan boleh bersentuhan. [Lihat cuplikan](tes/hasil/Lengan-Mukena.mp4).
- **Perpindahan mukena.** Pada 101 titik waktu dalam sembilan lintasan, uji memeriksa perpotongan segitiga permukaan mukena dengan baju, panggul, dan rok. Lintasan meliputi turun dengan tangan atau lutut lebih dulu, duduk, sujud kedua, bangkit dengan atau tanpa duduk istirahat, dua bentuk tasyahud, dan bangkit menuju rakaat ketiga. Pada 21 titik di setiap lintasan, uji memeriksa ruang di depan kedua pergelangan tangan.
- **Ruang untuk tangan.** Pada 1.316 sampel dari 16 lintasan, uji membandingkan lengan dengan mukena, baju, rok, lengan sebelah, tangan yang menyilang, dan lipatannya sendiri. Uji memeriksa tangan dan jari terhadap bagian depan mukena dan rok, serta kain luar terhadap kedua tungkai. Sampel mencakup dua cara turun setelah i’tidal bersedekap, pilihan letak tangan saat duduk, dan kedua tasyahud. Pengukuran dilakukan pada permukaan segitiga setelah model bergerak.
- **Kelim.** Pada 24 bingkai per detik, uji memeriksa ketinggian dan perubahan posisi seluruh titik kelim. Uji membandingkan akhir dan awal dua langkah yang bersambung, arah ayunan saat sendi yang sama bergerak naik atau turun, serta kesamaan lipatan saat mengulang bingkai. [Lihat tahap perpindahan](tes/hasil/Perpindahan-Mukena.png) atau [putar cuplikannya](tes/hasil/Perpindahan-Mukena.mp4).
- **Gambar.** Sebanyak 7.000 gambar shalat akhwat dibuat ulang. Pemilihan gambar memperhitungkan arah gerakan siku dan pergelangan agar lipatan saat mengangkat dan menurunkan tangan dapat dibedakan. Pemeriksaan berkas sebelum dan sesudah perubahan memastikan 240 gambar beranda dan wudhu tetap identik. [Lihat delapan pose](tes/hasil/Mukena-Shalat.png).
- **Blender.** Pemeriksaan posisi mencakup berdiri, takbir sejajar bahu dan telinga, sedekap, rukuk, sujud, duduk, tasyahud akhir, salam, usapan kepala, basuhan kaki kanan dan kiri, serta penutup wudhu. Ekspor 176 klip shalat menggunakan perhitungan kain yang sama dengan aplikasi. Pemeriksaan tambahan mencakup dua cara turun sujud dan tiga lintasan bangkit. Adegan Latihan-Isya berisi 32 langkah. Kamera khusus kepala dan kaki serta pengembalian karakter diperiksa setelah ekspor.
- **Batas uji.** Hasil ini mencakup simulasi ukuran layar dan pengukuran model 3D. Guru masih perlu menilai peragaan dan petunjuk bersama anak.

## Jalur yang berhasil diuji

| Bagian | Tindakan dan hasil |
| --- | --- |
| Beranda | Belajar Wudhu membuka pilihan jenjang dan mode. Belajar Shalat membuka daftar shalat. Bacaan Ibadah membuka pustaka. Pendamping membuka pengaturan. |
| Suara | Setelah interaksi, suara serambi berjalan. Air terdengar saat contoh membasuh. Jeda dan Matikan suara menghentikan air. Putar dan Nyalakan suara mengaktifkannya kembali. Semua lima berkas audio dapat diproses peramban. Kartu bacaan hening. |
| Ikuti | Mulai latihan menampilkan Bersiap. Lanjut menampilkan Kedua tangan. Daftar langkah membuka basuhan siku. Jeda, Ulangi, kembali satu langkah, dan panah kanan dapat digunakan. |
| Detail | Lihat dekat memperbesar area basuhan. Lihat utuh mengembalikan kamera. Saat WebGL diblokir, detail siku menggunakan berkas gambar jarak dekat. |
| Kepala dan telinga | Petunjuk mengikuti arah usapan. Lihat telinga memutar bagian telinga lalu berhenti. Ganti sudut pandang pada jenjang SD, Lihat utuh, dan Ulangi diperiksa dalam tampilan 3D dan gambar cadangan. |
| Bacaan wudhu | Kartu pada langkah 1 memuat basmalah. Langkah 6 berisi panduan gerak. Di langkah 8, layar selesai, dan pustaka, pilihan Singkat dan Lebih panjang menampilkan teks Arab, Latin, arti dan sumber masing-masing. |
| Lihat | Contoh pertama berakhir dan gerakan kedua dimulai otomatis. Membuka daftar menjeda putaran. |
| Coba sendiri | Sesudah latihan, Coba tanpa petunjuk menampilkan Giliranku. Lihat petunjuk mengembalikan demonstrasi. |
| Progres | Kembali ke serambi lalu muat ulang. Lanjut Wudhu kembali ke langkah yang ditinggalkan. |
| Shalat | Pilih Subuh, SD 4–6, Ikuti. Uji tombol Pelan, Ganti sudut pandang, ruku’, i’tidal, sujud pertama, tasyahud akhir, salam, dan penutup. Maghrib dipakai untuk uji tampilan cadangan. |
| Tangan kanan di antara dua sujud | Tekan **Telapak di paha kanan** atau **Telapak di lutut kanan**. Tangan kiri tetap pada pilihan sebelumnya. Muat ulang, lalu periksa pengaturan tasyahud. Coba **Lihat tangan kanan**, **Bacaan**, **Ulangi** dan dua sudut SD. Saat beralih ke sujud kedua, telapak membuka dan kembali menumpu. |
| Tangan kiri di antara dua sujud | Pilih **Pegang lutut kiri** dan ganti letak tangan kanan. Muat ulang, pilih **Samakan kedua tangan**, lalu coba **Telapak di paha kiri**. Periksa gambar, ringkasan, **Lihat tangan kiri**, **Ulangi**, **Bacaan**, dan dua sudut pada jenjang SD. Perubahan hanya berlaku untuk duduk ini dan awal sujud kedua. |
| Bentuk tangan di antara dua sujud | Pilih **Diangkat saat berdoa**, lalu ubah genggaman menjadi lingkaran. Periksa gambar, petunjuk **Bentuk**, kartu doa serta tampilan setelah memuat ulang. Ubah pilihan tasyahud dan pastikan bentuk di antara dua sujud tetap tersimpan. |
| Gerak telunjuk di antara dua sujud | Sesudah memilih **Diangkat saat berdoa**, bandingkan **Tahan tanpa gerakan** dan **Gerakkan saat berdoa**. Buka **Lihat tangan**. Ulangi keempat cuplikan termasuk **Turunkan**. Periksa bahwa kartu **Mohon ampun** masih terbuka ketika diminta dan pilihan tasyahud tidak berubah. |
| Telunjuk di antara dua sujud | Pilih **Diangkat saat berdoa**, tutup lalu buka ulang latihan. Periksa posisi pada rakaat pertama dan keempat, kartu doa dan tahap membuka telapak sebelum sujud kedua. Uji kembali dengan **Tidak diangkat**. Pilihan tasyahud tetap sama. |
| Tangan di antara dua sujud | Ubah dari **Di atas paha** ke **Di atas lutut**. Buka **Lihat tangan** pada rakaat pertama dan keempat Isya. Periksa posisi jari dan petunjuk doa **Mohon ampun**, lalu ulangi dengan pilihan paha. |
| Perpindahan shalat | Dalam latihan Isya, periksa dua sujud, duduk di antaranya dan tiga langkah Bangkit berdiri. Jeda pada nomor tahap, pindah dengan kedua panah, lalu putar kembali. Pastikan Takbir tersedia saat turun dan Dzikir sujud terbuka di tahap terakhir. |
| Tangan saat shalat | Lihat takbir, Lihat tangan dan Lihat telunjuk menghentikan contoh di posisi yang dipilih. Sudut kedua untuk SD, tasyahud awal, tasyahud akhir, serta perbedaan dengan duduk di antara dua sujud diperiksa. |
| Pandangan saat shalat | Lihat kepala menghentikan gerak ketika berdiri membaca, rukuk, dua sujud, tasyahud dan salam. Periksa panduan samping dan kamera kedua untuk SD, posisi kembali ke tampilan tangan atau kaki, penanda kanan dan kiri anak, Putar serta Ulangi. |
| Kaki saat shalat | Periksa tombol Lihat kaki saat sujud pertama, duduk di antara dua sujud, sujud kedua dan tasyahud. Amati jeda pada pose, peralihan ke tangan, sudut kedua untuk SD, Lihat utuh dan Ulangi. |
| Tasyahud Subuh | Ganti iftirasy menjadi tawarruk di Pendamping. Muat ulang, buka Subuh, periksa posisi kaki, telunjuk, pilihan bacaan dan posisi saat salam. Uji ini berjalan di profil peramban terpisah. |
| Pilihan bacaan | Ketujuh kelompok pilihan diuji dengan pengaturan kelompok tambahan di pustaka dimatikan. Teks Arab, Latin, arti dan nomor riwayat berubah bersama. Pilihan rukuk bertahan pada rakaat kedua, dan pilihan tasyahud awal bertahan hingga tasyahud akhir. |
| Bacaan | Dzikir sujud bisa dibuka dan ditutup. Latin dan Arti bisa ditampilkan atau disembunyikan. Tombol bacaan berikutnya dan sebelumnya mengganti kartu. Esc menutup dialog. |
| Dzikir | Rangkaian B membuka takbir 34 kali. Rangkaian A memiliki kartu tahlil. Keduanya tidak berbagi indeks pilihan. |
| Pendamping | Variasi bacaan, pilihan surah, catatan lokal, tingkat gerakan, daftar rujukan, pembatalan penghapusan dan konfirmasi penghapusan diuji. Catatan bertahan setelah muat ulang dan kosong setelah dihapus. |
| Mode kelas | Buka mode kelas menampilkan serambi. Esc keluar dari layar penuh. |
| PWA | Unduh paket, putuskan jaringan, tutup tab asal, lalu buka rute wudhu di tab baru dengan profil yang sama. Model GLB berhasil tampil dan langkah bisa berpindah. Dalam kondisi tetap luring, buka Subuh, pilih tasyahud akhir, perbesar kaki, kepala lalu telunjuk dan buka bacaan Ibnu Abbas. Teks Arab dan rujukan Muslim 403a tampil. |
| HTML portabel | File dibuka dalam kondisi luring tanpa permintaan HTTP. Shalat, bacaan takbir, wudhu, tampilan dekat, Pendamping dan pemulihan progres diuji. |
| Tanpa WebGL | Halaman utama, persiapan, latihan, kartu istiftah dan Al-Fatihah, Pendamping dan pustaka tetap dapat diakses. Tidak ditemukan luapan horizontal pada area yang diuji. |

Ukuran yang diperiksa dengan WebGL dimatikan adalah 320 × 568, 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 844 × 390 dan 1366 × 768 piksel. Tampilan 3D juga diperiksa pada lebar ponsel dan laptop.

`node tes/wudhu.mjs` dan `node tes/shalat.mjs` masing-masing menguji versi web dan HTML luring. Lima konfigurasi mencakup PAUD dan kedua kelompok SD, tampilan 3D dan mode gambar, gerakan biasa dan ringkas, serta lebar 320, 390, 768, 844 dan 1280 piksel. Uji shalat memakai Subuh, Maghrib dan Zuhur.

`node tes/kaki.mjs` memeriksa kedua gambar pilihan Subuh, penyimpanan preferensi di web dan HTML luring serta letak tombol pada 13 lebar layar dari 320 hingga 1280 piksel. Setiap karakter memiliki 6.757 gambar cadangan unik untuk 16.736 nama tampilan. Dua sudut untuk setiap detail tersedia pada 121 rangkaian kepala, 116 rangkaian kaki, 14 rangkaian tangan kiri dan 34 rangkaian tangan kanan.

`node tes/transisi.mjs` memeriksa enam perpindahan di Isya pada empat ukuran layar. Uji meliputi SD 1–3 dalam mode gambar 320 × 568, PAUD pada HTML luring 3D 390 × 844, SD 4–6 dalam tampilan web 3D 1280 × 800 serta HTML luring 844 × 390 dengan gerakan dikurangi dan WebGL dimatikan. Pada mode gambar, nama atau data WebP dibandingkan dengan pose yang sesuai. Pemeriksaan juga meliputi pilihan sudut, kembali dari detail kaki, tampilan petunjuk, tombol tahap dan pengulangan.

`node tes/pilihan.mjs` menguji pilihan gerakan pada lebar 320, 390, 768, 844 dan 1280 piksel untuk PAUD, SD 1–3 dan SD 4–6. Uji meliputi pilihan awal, penyimpanan lokal, pemuatan ulang, serta kesesuaian antara menu Pendamping dan menu sebelum latihan. Uji memeriksa takbir, i’tidal, kedua sujud, letak tangan serta isyarat telunjuk selama duduk di antaranya dan perpindahan ke rakaat berikutnya dalam shalat Isya. Pada wudhu, uji memeriksa cuplikan sela jari tangan, kaki kanan dan kaki kiri beserta jeda dan pilihan sudut pandang. Uji memakai web dan HTML luring, dengan dan tanpa WebGL. Dalam mode gambar, uji juga mencocokkan berkas yang tampil.

`node tes/telunjuk.mjs` menguji dua letak tangan kanan, dua posisi tangan kiri, dua bentuk jari kanan dan pilihan telunjuk pada lima ukuran layar dan tiga jenjang. Uji memeriksa perubahan dengan tombol Enter, penyimpanan setelah memuat ulang, pemutaran cuplikan tanpa berpindah rakaat, pilihan kamera, kedua lafaz tasyahud serta penanda Arab dan Latin. Setelah cuplikan telunjuk turun, kamera harus bisa kembali ke masing-masing tangan di tasyahud yang sedang dipelajari. Hasil dibandingkan pada web dan HTML luring, dengan dan tanpa WebGL.

`npm test` menjalankan 86 uji. Lima belas uji khusus akhwat memeriksa model, alat peraga kepala dan kaki, cakupan pakaian, kesamaan tumpuan dan gambar. Sebanyak 25 uji mencakup urutan rakaat, jumlah gerakan dan basuhan, pemisahan dzikir, keterhubungan data, pilihan syahadat, bacaan shalat, pilihan duduk Subuh, kombinasi gerakan pada kelima shalat serta urutan gambar cadangan. Sebanyak 46 uji memeriksa model dan gerakannya.

- Uji materi memadukan dua letak tangan kanan, dua posisi tangan kiri, dua bentuk jari kanan, delapan kombinasi pengaturan telunjuk saat tasyahud dan 2.304 kombinasi tinggi takbir, posisi i’tidal, urutan sujud, letak tangan, pilihan isyarat, bentuk tangan kanan dan gerak telunjuk di antara dua sujud serta cara bangkit. Urutan rakaat, bacaan dan jenis duduk tetap sama pada 147.456 kombinasi pengaturan itu, termasuk ketika pilihan bentuk dan gerak tersimpan namun telunjuk tidak diangkat. Uji memeriksa rujukan sesuai pilihan dan ketersediaan seluruh sudut gambar luring untuk 112 rangkaian tasyahud, bangkit dan salam, delapan cuplikan tangan kiri dan 16 cuplikan tangan kanan.
- Di antara dua sujud, uji mencocokkan enam cuplikan tangan kiri, 18 cuplikan tangan kanan dan 48 rangkaian duduk serta sujud kedua. Untuk kedua pilihan kanan maupun kiri, uji membandingkan jarak telapak dan kelima jari ke kain, posisi ujung jari terhadap lutut, tekukan jari tengah, panjang lengan dan arah pergelangan. Sampel 60 kali per detik memastikan pergelangan, siku dan bahu kiri tetap pada jalur yang sama ketika hanya posisi kanan yang berubah. Uji juga memeriksa pergelangan kanan saat tangan kiri berubah.
- Uji gerak mengukur panjang ketiga ruas telunjuk, posisi pergelangan, jarak ibu jari dan jari tengah serta posisi tangan kiri saat telunjuk kanan bergerak. Ujung telunjuk diam sebelum waktu mengangkat yang dipilih. Uji membandingkan kedua pilihan gerak dan memastikan waktu melepas isyarat tidak mengubah putaran kepala.

- Panjang setiap ruas lengan dan tungkai kiri dan kanan dipertahankan pada 60 sampel per detik animasi.
- Putaran dan perpindahan kedua tangan diperiksa pada langkah yang sama, termasuk pergantian sisi saat wudhu.
- Akhir dan awal tiap pasangan gerak diperiksa pada urutan Wudhu, Subuh, Maghrib dan Isya.
- Pangkal jari kaki kanan tetap bertumpu saat turun dan bangkit. Selama kaki kiri dihamparkan dan dikembalikan ke posisi tegak, lututnya tetap di alas. Periksa jarak tumit dari panggul.
- Saat turun dari i’tidal, periksa urutan telapak, lutut, lalu wajah pada pilihan tangan dahulu. Pada pilihan lutut dahulu, kedua telapak harus masih terangkat saat kedua lutut menyentuh alas. Pada sujud kedua, lutut tetap di alas.
- Periksa permukaan kedua telapak, jari dan ujung lengan baju saat bergerak di dekat alas. Kedua pergelangan tetap di tempat selama menumpu. Saat bangkit dari duduk, kedua telapak tetap di alas saat lutut mulai terangkat. Saat bangkit langsung, kedua tangan terangkat lebih dahulu dan kaki kiri tidak dihamparkan.
- Bandingkan posisi duduk istirahat dengan iftirasy. Pastikan telunjuk dilepas setelah tasyahud awal dan kedua tangan terangkat saat berdiri untuk rakaat ketiga.
- Posisi permukaan model pada dahi, hidung, telapak tangan, lutut, dan jari kaki diperiksa saat sujud. Jarak tangan dari pusat lutut diperiksa saat rukuk.
- Tepi kiri dan kanan kopiah simetris. Posisi relatif terhadap kepala diperiksa sepanjang sapaan, takbir, rukuk, sujud, duduk, bangkit dan salam. Model wudhu tampil tanpa kopiah.
- Setiap titik permukaan kopiah dan sulaman diperiksa pada 181 posisi per transisi untuk sujud pertama dan kedua, bangkit, duduk dan duduk akhir.
- Kedua telapak saling berhadapan ketika menggosok tangan. Pada ketiga basuhan, periksa posisi jari kanan dan kiri yang saling menyela.
- Periksa gerak ujung kelingking kiri saat membasuh empat sela di tiap kaki. Kelingking terangkat sebelum berpindah ke sela berikutnya.
- Selama usapan kepala, arah kedua telapak dan lintasan melengkung diperiksa dalam koordinat kepala. Sampel permukaan jari dan telapak dibandingkan dengan permukaan model untuk memeriksa jarak dari rambut serta memastikan tangan tidak bersilangan.
- Saat mengusap telinga, posisi ujung telunjuk diperiksa di lekuk daun telinga kanan dan kiri. Ibu jari berada di belakang telinga dan bergerak ke atas. Pengujian juga memeriksa jarak permukaan kedua jari dari model telinga.
- Saat takbir, bandingkan kedua pilihan tinggi tangan, arah telapak serta posisi ibu jari. Untuk pilihan sejajar telinga, ketinggian kedua telapak harus sama dan berada dalam rentang tinggi kedua daun telinga. Ibu jari tetap berjarak dari telinga.
- Saat i’tidal, periksa kedua posisi akhir tangan. Saat bersedekap, ukur jarak tangan kanan terhadap pergelangan kiri. Periksa transisi saat anak melepas sedekap untuk kedua cara turun menuju sujud.
- Saat rukuk, periksa jangkauan setiap tangan ke lutut dan jarak antarjari. Saat sujud pertama dan kedua, periksa dua telapak dan sepuluh jari terhadap alas serta ketinggian siku.
- Ukur jarak tepi telapak kanan dan kelingking terhadap kain di paha atau lutut kanan. Saat telunjuk diangkat, periksa arah ujung jari terhadap pergelangan. Letaknya terhadap lutut berubah sesuai pilihan. Ukur panjang lengan, gerak pergelangan dan kesinambungan saat bangkit atau salam.
- Dalam kedua posisi duduk tasyahud, periksa titik sentuh di ujung jari untuk lingkaran dan jarak jari tengah dari telapak untuk genggaman. Periksa kestabilan pose saat telunjuk diangkat dan digerakkan, serta peralihan ke bangkit atau salam.
- Periksa telunjuk saat doa di kedua tumpuan. Pada 60 sampel per detik, uji naik dan turunnya ujung telunjuk, letak kedua pergelangan, ibu jari, jari tengah dan telunjuk kiri. Periksa panjang lengan serta perubahan siku mengikuti gerak bahu saat bernapas. Saat beralih ke sujud, cek posisi awal, penurunan jari dan tangan terbuka.
- Periksa telapak, ibu jari dan keempat jari lain pada permukaan celana ketika duduk di antara dua sujud. Cek sudut siku dan pergelangan, ujung jari terhadap tempurung lutut, serta kesesuaian tangan pada akhir sujud pertama, ketika duduk dan pada awal sujud kedua. Untuk pilihan **Tidak diangkat**, periksa kedua telapak terbuka. Pada **Diangkat saat berdoa**, telunjuk kanan bergerak setelah anak duduk. Periksa kestabilan pergelangan kanan dan tangan kiri saat jari terangkat, lalu pastikan keduanya terbuka sebelum kembali bertumpu.
- Untuk tangan kiri, ukur jarak telapak dan kelima jari terhadap permukaan kain di paha dan lutut. Periksa panjang lengan, sudut pergelangan, jalur dari sujud menuju duduk dan saat melepas lutut untuk bertumpu. Pastikan tangan kiri stabil selama isyarat telunjuk dan salam. Bandingkan dengan kedua tangan terbuka saat duduk di antara dua sujud.

- Saat sujud, kelima jari di setiap kaki diuji terhadap permukaan sajadah, berikut arah jari dan tinggi tumit. Selama peralihan, pengujian memeriksa putaran kaki, sentuhan lutut, posisi jari kanan serta jarak kain dan kaki dari lantai.
- Saat iftirasy, jarak tumit kiri ke dudukan diukur pada permukaan model. Saat tawarruk, uji memeriksa panggul kiri dan membandingkan tinggi punggung kaki kiri dengan bagian bawah betis kanan pada koordinat yang sama. Kedua posisi diperiksa kembali saat salam.
- Periksa bentuk wajah yang sama di beranda, wudhu dan shalat. Periksa ketiadaan objek mata, alis dan kelopak di ketiga adegan dan keempat berkas GLB.
- Periksa kemiringan kepala saat berdiri dan kesejajaran kepala dengan punggung saat rukuk. Pada setiap jalur sujud, dahi dan hidung menyentuh sajadah dan tepi kopiah tetap di atasnya.
- Saat tasyahud, bandingkan kemiringan kepala dalam posisi iftirasy dan tawarruk. Saat salam, periksa putaran leher ke kanan lalu kiri dan posisi dada yang stabil.
- Perpindahan kepala diperiksa pada 24 bingkai per detik di sepanjang gerak Subuh, Maghrib dan 16 kombinasi Isya, termasuk sambungan antarklip.

Seluruh uji lulus. Frekuensi sampel menyatakan kerapatan pemeriksaan. Kecepatan tampilan bergantung pada perangkat.

Berkas Blender dibuka kembali setelah ekspor pada 24 bingkai per detik. Adegan Shalat berisi 176 klip dengan lima penanda khusus tangan kanan dan lima penanda tangan kiri di antara dua sujud, 16 penanda untuk mengangkat, menggerakkan dan menurunkan telunjuk di antara dua sujud, 15 penanda tangan, enam penanda letak tangan kanan, enam penanda posisi tangan kiri, enam penanda pilihan bentuk tangan kanan, 11 penanda khusus telunjuk, enam penanda kaki dan sembilan penanda kepala. Pada 21 penanda perpindahan, skrip membandingkan ketinggian telapak, wajah, lutut dan jari kaki dengan alas. Tumpuan tangan diperiksa selama 178 bingkai di lima klip.

Masing-masing dari 60 adegan Isya memiliki 32 langkah dan 29 objek animasi. Empat adegan dengan isyarat yang ditahan berdurasi 4.811 bingkai. Delapan adegan dengan isyarat yang digerakkan saat berdoa berdurasi 5.003 bingkai. Adegan lain berdurasi 4.515 bingkai dengan duduk istirahat, atau 4.419 bingkai tanpa duduk istirahat. Skrip membandingkan posisi dan orientasi kepala, tangan, panggul serta kaki di 31 sambungan per adegan. Posisi ujung ibu jari, jari tengah dan telunjuk kedua tangan diperiksa pada 1.860 sambungan. Seluruh sambungan lulus. Uji juga membandingkan letak kedua pergelangan dan ujung jari antara adegan **Latihan-Isya** dan **Isya-Tangan-di-Lutut** melalui klip masing-masing. Pada klip **Isya-Telunjuk-Antara-Paha** dan **Isya-Telunjuk-Antara-Lutut**, periksa posisi ujung telunjuk sesudah terangkat, saat dilepas dan saat kembali terbuka. Pada varian bergerak, periksa ujung telunjuk saat melentur dan kembali terangkat. Sebanyak 89 gambar Blender memperlihatkan sapaan, pembersihan sela jari, usapan kepala dan telinga, serta pose shalat tampak utuh dan dekat. Hasil teknis ini perlu dilengkapi dengan [telaah gerak dan bacaan oleh guru](TELAAH.md).

Setelah paket PWA diunduh, koneksi peramban diputus sebelum membuka ulang latihan. Uji luring mencakup model 3D, cuplikan sela jari tangan, **Info simulasi** pada langkah siku, usapan kepala dan basuhan kaki akhwat, bacaan tasyahud dan tumpuan saat berdiri. Teks Info tersedia saat luring. Membuka halaman rujukan eksternal memerlukan internet. Uji Subuh memakai tangan kanan di paha dengan jari membentuk lingkaran. Uji Isya memakai takbir sejajar telinga, sedekap saat i’tidal, lutut dahulu, tangan kiri memegang lutut dan tangan kanan di lutut dengan ibu jari dan jari tengah membentuk lingkaran serta telunjuk kanan digerakkan saat berdoa di antara dua sujud, langsung berdiri, tangan kiri memegang lutut kiri dan tangan kanan menggenggam di atas lutut kanan. Saat duduk di antara dua sujud, uji berpindah dari tampilan kiri ke kanan dan membuka **Mohon ampun**. Pada tasyahud akhir, uji membuka **Lihat tangan kanan**, **Lihat tangan kiri**, **Bentuk**, **Gerakkan** dan **Turunkan** serta memeriksa penanda “illallāh” dan petunjuk setelah salam kedua. Uji juga membandingkan gambar yang disimpan sekali untuk beberapa alamat pada 176 rangkaian gerak. Seluruh 13.546 berkas di daftar unduhan tersedia ketika diuji luring.

Pemeriksaan identitas visual mencakup logo terang dan gelap pada 16 ukuran area tampilan, dengan tombol lanjut latihan terlihat. Uji dijalankan untuk paket web dan berkas HTML luring. Ikon tab dibandingkan dengan berkas ICO dan ukuran ikon pemasangan diperiksa terhadap manifest. Logo tegak diperiksa di halaman selesai.

## Menjalankan ulang

```sh
npm test
node tes/akhwat.mjs
node tes/logo.mjs
node tes/portabel.mjs
node tes/aplikasi.mjs
node tes/wudhu.mjs
node tes/shalat.mjs
node tes/transisi.mjs
node tes/pilihan.mjs
node tes/telunjuk.mjs
node tes/kaki.mjs
node tes/suara.mjs
node tes/responsif.mjs
node tes/luring.mjs
```

Skrip opsional `node tes/kopiah.mjs`, `node tes/anatomi.mjs` dan `node tes/video.mjs` memakai server pengembangan pada port 5184. Gunakan `node tes/video.mjs --usap` untuk membuat video langkah keenam wudhu selama 12 detik dan `node tes/video.mjs --shalat` untuk peragaan tangan selama 28 detik. Gunakan `node tes/video.mjs --kaki` untuk menghasilkan peragaan kaki sekitar 31 detik dan lembar enam gambar. Jalankan `node tes/video.mjs --pandangan` untuk video posisi kepala selama 36 detik serta enam gambar detail. Jalankan `node tes/video.mjs --perpindahan` untuk video 879 bingkai pada 24 fps dan enam gambar perbandingan. Skrip `node tes/perpindahan.mjs` membuat lembar 58 cuplikan. Gunakan `node tes/perpindahan.mjs tes/hasil/perpindahan-sudut-kedua.png lain` untuk memeriksa sisi lainnya. Gunakan `node tes/pose.mjs --pandangan` untuk memperbarui hanya gambar kamera kepala. Bila bentuk atau gerak model berubah, jalankan `node tes/pose.mjs` untuk memperbarui seluruh gambar. Pembuatan video juga memerlukan FFmpeg dengan libx264.

Gunakan `node tes/pilihan-video.mjs` untuk membuat video perbandingan berdampingan (546 bingkai, 24 fps) dan lembar empat gambar. Gunakan `node tes/perpindahan.mjs tes/hasil/perpindahan-pilihan.png variasi` untuk membuat lembar 36 cuplikan turun dan bangkit.

Jalankan `node tes/pilihan-video.mjs --tangan` untuk [video pilihan tangan](tes/hasil/Posisi-Tangan.mp4) dan `node tes/pilihan-video.mjs --sela` untuk [video sela jari](tes/hasil/Sela-Jari.mp4). Keduanya memuat 460 bingkai pada 24 fps dengan ukuran 1440 × 828 piksel. Untuk meninjau tahapan gerakan, gunakan `node tes/tinjau-tangan.mjs tes/hasil/cek-tangan.png` dan `node tes/tinjau-tangan.mjs tes/hasil/cek-sela.png --wudhu` dengan server pengembangan pada port 5184.

Gunakan `node tes/pose.mjs --kanan-antara` untuk membuat cuplikan tangan kanan dan gerakan dengan telapak kanan di paha saat telapak kiri terbuka di lutut. Jalankan `node tes/pilihan-video.mjs --kanan-antara` untuk [lembar letak telapak kanan](tes/hasil/Letak-Tangan-Kanan-Antara-Dua-Sujud.png) dan [video hingga sujud kedua](tes/hasil/Letak-Tangan-Kanan-Antara-Dua-Sujud.mp4) sepanjang 566 bingkai pada 24 fps.

Jalankan `node tes/pose.mjs --kiri-antara` untuk membuat gambar pilihan kiri dan dua sudut cuplikan dekat. Gunakan `node tes/pilihan-video.mjs --kiri-antara` untuk [lembar pembanding](tes/hasil/Tangan-Kiri-Antara-Dua-Sujud.png) dan [video tangan kiri hingga sujud kedua](tes/hasil/Tangan-Kiri-Antara-Dua-Sujud.mp4) sepanjang 566 bingkai pada 24 fps.

Jalankan `node tes/pose.mjs --telunjuk-antara` untuk memperbarui kedua bentuk tangan saat duduk dan awal sujud kedua. Gunakan `node tes/pilihan-video.mjs --bentuk-antara` untuk [video 647 bingkai pada 24 fps](tes/hasil/Bentuk-Tangan-Antara-Dua-Sujud.mp4) dan [perbandingan kedua bentuk](tes/hasil/Bentuk-Tangan-Antara-Dua-Sujud.png).

Jalankan `node tes/pose.mjs --gerak-antara` untuk memperbarui 480 gambar gerak telunjuk kanan di paha dan di lutut. Gunakan `node tes/pilihan-video.mjs --gerak-antara` untuk membuat [video 634 bingkai pada 24 fps](tes/hasil/Gerak-Telunjuk-Antara-Dua-Sujud.mp4) serta [lembar perbandingan](tes/hasil/Gerak-Telunjuk-Antara-Dua-Sujud.png).

Gunakan `node tes/pilihan-video.mjs --telunjuk-antara` untuk video telunjuk di antara dua sujud (612 bingkai, 24 fps) dan lembar empat gambar. Gunakan `node tes/pose.mjs --telunjuk-antara` untuk gambar kedua letak tangan dengan isyarat, termasuk pelepasannya.

Gunakan `node tes/pilihan-video.mjs --antara` untuk membandingkan posisi tangan di antara dua sujud dari dua sudut dan melihat gerak menuju sujud kedua (554 bingkai, 24 fps). Jalankan `node tes/pose.mjs --antara` untuk memperbarui hanya gambar duduk dan sujud kedua. Tambahkan `-- --antara` setelah `pratinjau.py` untuk membatasi gambar yang dirender saat ekspor Blender. Semua adegan tetap disimpan.

Gunakan `node tes/pilihan-video.mjs --kanan` untuk video letak tangan kanan sepanjang 562 bingkai pada 24 fps dan lembar pembanding. Jalankan `node tes/tinjau-tangan.mjs tes/hasil/cek-kanan.png --kanan` untuk memeriksa posisi tangan dan telunjuk. Gunakan `node tes/pose.mjs --tangan-kanan` untuk membuat ulang hanya gambar dekat tangan kanan.

Gunakan `node tes/pilihan-video.mjs --kiri` untuk video tangan kiri sepanjang 485 bingkai pada 24 fps dan lembar pembanding. Gunakan `node tes/tinjau-tangan.mjs tes/hasil/cek-kiri.png --kiri` untuk meninjau tahapannya dan `node tes/pose.mjs --tangan-kiri` untuk membuat ulang hanya gambar dekat tangan kiri.

Gunakan `node tes/pilihan-video.mjs --genggam` untuk video 514 bingkai beserta lembar pembanding. Untuk memeriksa proses membentuk dan melepas genggaman, jalankan `node tes/tinjau-tangan.mjs tes/hasil/cek-genggam.png --genggam` dan `node tes/tinjau-tangan.mjs tes/hasil/cek-lepas.png --lepas`. Gunakan `node tes/pilihan-video.mjs --telunjuk` untuk peragaan 788 bingkai pada 24 fps. Gunakan `node tes/tinjau-tangan.mjs tes/hasil/cek-telunjuk.png --telunjuk` untuk memeriksa enam cuplikan dari tiap sudut atau perpindahan. Dengan `node tes/pose.mjs --telunjuk`, pembaruan gambar luring hanya mencakup kedua posisi tasyahud, bangkit ke rakaat ketiga dan salam.

Gunakan pratinjau hasil build pada port 4184 untuk uji web. File portabel dapat diperiksa terpisah. Skrip peramban memerlukan Chromium untuk versi Playwright yang ada di proyek.

Untuk memeriksa hasil ekspor 3D, jalankan perintah berikut dari folder proyek. Skrip membaca titik permukaan yang sudah mengikuti animasi pada enam penanda kaki, sembilan penanda kepala, 21 penanda perpindahan dan kedua pilihan di setiap tangan serta sambungan dalam 60 adegan Isya. Berkas Blender tetap utuh.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec 'produksi/blender/Langkah Ibadahku.blend' --python-exit-code 1 --python tes/kaki_blender.py --python tes/pandangan_blender.py --python tes/perpindahan_blender.py --python tes/telunjuk_blender.py
```

Dengan server pengembangan pada port 5184, `node tes/sudut-kaki.mjs` membuat lembar tiga sudut pandang. Perintah `node tes/sudut-kaki.mjs tes/hasil/peralihan-kaki.png transisi` menampilkan delapan tahap untuk masing-masing peralihan menuju iftirasy, tawarruk dan sujud kedua.

## Contoh hasil

- [Posisi telunjuk di antara dua sujud](tes/hasil/pilihan-telunjuk-antara-390.png), [tangan kanan saat berdoa](tes/hasil/pilihan-telunjuk-S06-1-390.png), [telapak terbuka sebelum sujud kedua](tes/hasil/pilihan-buka-tangan-320.png), [perbandingan](tes/hasil/Telunjuk-Antara-Dua-Sujud.png) dan [video](tes/hasil/Telunjuk-Antara-Dua-Sujud.mp4).
- [Pilihan kedua tangan di antara dua sujud](tes/hasil/pilihan-antara-390.png), [di atas paha](tes/hasil/pilihan-S06-1-1280.png), [di atas lutut](tes/hasil/pilihan-S06-1-390.png), [lembar perbandingan](tes/hasil/Tangan-Antara-Dua-Sujud.png) dan [video](tes/hasil/Tangan-Antara-Dua-Sujud.mp4).
- [Letak tangan kanan](tes/hasil/telunjuk-pilihan-kanan-390.png), [tangan di paha](tes/hasil/telunjuk-kanan-awal-768.png), [tangan di lutut](tes/hasil/telunjuk-kanan-akhir-390.png), [video](tes/hasil/Letak-Tangan-Kanan-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Letak-Tangan-Kanan-Tasyahud.png)
- [Pilihan tangan kiri](tes/hasil/telunjuk-pilihan-kiri-390.png), [tangan di paha](tes/hasil/telunjuk-kiri-awal-320.png), [tangan di lutut](tes/hasil/telunjuk-kiri-akhir-390.png), [video](tes/hasil/Tangan-Kiri-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Tangan-Kiri-Tasyahud.png)
- [Video dua bentuk tangan kanan](tes/hasil/Tangan-Tasyahud.mp4), [perbandingan dua sudut](tes/hasil/Tangan-Tasyahud.png) dan [tombol Bentuk di layar sempit](tes/hasil/telunjuk-akhir-bentuk-320.png)
- [Pilihan telunjuk di ponsel](tes/hasil/telunjuk-pilihan-390.png), [penanda lafaz](tes/hasil/telunjuk-bacaan-390.png), [tasyahud awal](tes/hasil/telunjuk-awal-2-390.png), [tasyahud akhir](tes/hasil/telunjuk-akhir-2-390.png), [video](tes/hasil/Telunjuk-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Telunjuk-Tasyahud.png)
- [Beranda versi portabel](tes/hasil/portabel.png)
- [Kartu bacaan di ponsel](tes/hasil/dzikir.png)
- [Sujud di ponsel](tes/hasil/sujud.png)
- [Pilihan tangan](tes/hasil/pilihan-tangan-390.png), [sejajar telinga](tes/hasil/pilihan-S01-1-390.png), [bersedekap saat i’tidal](tes/hasil/pilihan-S04-1-390.png) dan [perbandingan empat posisi](tes/hasil/Posisi-Tangan.png)
- [Sela jari tangan](tes/hasil/pilihan-sela-tangan-390.png), [kaki kanan](tes/hasil/pilihan-sela-kanan-390.png), [kaki kiri](tes/hasil/pilihan-sela-kiri-390.png) dan [perbandingan dari dekat](tes/hasil/Sela-Jari.png)
- [Pilihan gerakan di ponsel](tes/hasil/pilihan-menu-390.png), [lutut dahulu](tes/hasil/pilihan-S05-1-390.png) dan [bangkit langsung](tes/hasil/pilihan-S08-1-390.png)
- [Perbandingan gerakan](tes/hasil/Pilihan-Gerakan.mp4), [empat posisi](tes/hasil/Pilihan-Gerakan.png) dan [36 cuplikan gerakan baru](tes/hasil/perpindahan-pilihan.png)
- [Turun dan bangkit](tes/hasil/Perpindahan-Shalat.mp4), [enam posisi](tes/hasil/Perpindahan-Shalat.png) dan 58 cuplikan dari [sudut utama](tes/hasil/perpindahan.png) dan [sudut kedua](tes/hasil/perpindahan-sudut-kedua.png)
- [Telapak sebelum lutut di mode gambar](tes/hasil/transisi-S05-1-320.png), [bangkit di PAUD](tes/hasil/transisi-S08-1-390.png) dan [berdiri ke rakaat ketiga di SD](tes/hasil/transisi-S08-2-1280.png)
- [Posisi kepala saat shalat](tes/hasil/Pandangan-Shalat.png), [video dari beberapa sudut](tes/hasil/Pandangan-Shalat.mp4) dan [salam dari depan](tes/hasil/shalat-pandangan-salam-akhir-1280.png)
- [Detail kaki saat shalat](tes/hasil/Kaki-Shalat.png), [video dari samping dan belakang](tes/hasil/Kaki-Shalat.mp4) dan [pilihan duduk Subuh](tes/hasil/duduk-subuh.png)
- [Detail tangan saat shalat](tes/hasil/Tangan-Shalat.png) dan [video peragaan](tes/hasil/Tangan-Shalat.mp4)
- [Pilihan dzikir sujud di ponsel](tes/hasil/shalat-bacaan-sujud-390.png) dan [pilihan tasyahud akhir](tes/hasil/shalat-tasyahud-akhir-1280.png)
- [Detail basuhan siku](tes/hasil/portabel-siku.png)
- [Ibu jari di belakang telinga](tes/hasil/telinga-1280.png) dan [telunjuk di lekuk telinga](tes/hasil/telunjuk-1280.png)
- [Pilihan bacaan setelah wudhu di ponsel](tes/hasil/dzikir-wudhu-390.png)
- [Lembar pose](tes/hasil/pose.png)
