# Langkah Ibadahku

Aplikasi latihan wudhu dan shalat sendiri untuk PAUD dan SD. Pilih **Ikhwan** atau **Akhwat** untuk melihat peragaan tanpa mata. Petunjuk dan bacaan ditampilkan sebagai teks.

Jika mengunduh kode dari GitHub, ikuti [petunjuk menjalankan proyek](#proyek-pengembang). Model siap pakai dan gambar latihan sudah tersedia di folder `public`. Bandingkan [bentuk tangan kanan](tes/hasil/Bentuk-Tangan-Antara-Dua-Sujud.png) dan [gerak telunjuk](tes/hasil/Gerak-Telunjuk-Antara-Dua-Sujud.png) atau unduh [video latihan 26 detik](tes/hasil/Gerak-Telunjuk-Antara-Dua-Sujud.mp4).

Versi HTML, paket PWA, berkas kerja Blender dan hasil pengujian lain dibuat di komputer saat menjalankan skrip. Tautan lain ke `tes/hasil/` merujuk ke keluaran lokal yang dijelaskan dalam [panduan pengujian](PENGUJIAN.md#menjalankan-ulang).

## Buka langsung

Buka **Langkah Ibadahku.html** dengan peramban seperti Chrome atau Firefox. File ini memuat model 3D, gambar cadangan, font, suara, dan naskah. Anda bisa menyalin file ini saja ke komputer lain. Jika aplikasi penampil berkas ponsel hanya menampilkan pratinjau, buka versi web di peramban.

Beri kesempatan anak memperhatikan satu gerakan. Bacakan petunjuk yang tertera. Sebelum mencoba dengan air, letakkan perangkat di tempat kering. Simpan perangkat sebelum shalat sungguhan.

| Pilihan | Cara menggunakan |
| --- | --- |
| Belajar Wudhu | Ketuk keran atau tombol biru. Pilih karakter dan baca pesan tentang tempat kering. |
| Belajar Shalat | Ketuk sajadah atau tombol hijau. Pilih salah satu dari lima shalat fardhu. |
| Pilih karakter | Pilih Ikhwan atau Akhwat sebelum mulai latihan. Pilihan yang sama berlaku untuk kedua latihan dan tersimpan di perangkat. |
| Ikuti | Contoh berhenti setelah satu gerakan. Tekan Ulangi atau Lanjut setelah anak siap. |
| Lihat | Gerakan berpindah otomatis. Gunakan jeda jika perlu. |
| Coba sendiri | Ajak anak memperagakan langkah berikutnya. Ketuk Lihat petunjuk jika perlu bantuan. |
| Bacaan Ibadah | Pilih kelompok dan kartu. Latin dan arti dapat ditampilkan atau disembunyikan. |
| Pendamping | Ganti jenjang, pilih surah, kurangi gerakan, atur suara, buka rujukan atau catat perkembangan. |

### Sebelum menyerahkan perangkat kepada anak

1. Buka **Pendamping**. Pada kunjungan pertama, buat dan ulangi PIN enam angka. Jika sudah ada catatan lama, lakukan ini sebelum anak memakai versi baru. Gunakan HTTPS, localhost atau berkas HTML portabel dengan penyimpanan lokal yang aktif.
2. Pilih **Jenjang belajar**, **Cara belajar saat mulai**, dan contoh yang diajarkan guru di **Pilihan gerakan shalat**. Dari layar persiapan, **Ganti jenjang** juga membuka akses pendamping. Tekan **Kembali** untuk mengunci dan kembali.
3. Jika dipakai bergantian, aktifkan **Perangkat bersama tanpa riwayat baru**. Catatan lama tersembunyi. Hindari menyimpan nama atau informasi pribadi.
4. PIN berlaku untuk penyimpanan peramban setempat. Halaman terkunci kembali ketika ditinggalkan, disembunyikan, dimuat ulang atau tidak aktif selama lima menit. Gunakan **Ganti PIN** dengan PIN lama. Simpan PIN baik-baik karena tidak ada pemulihan lewat akun. Penguncian di dalam aplikasi membatasi akses lewat antarmuka. Data latihan tetap disimpan secara lokal tanpa enkripsi oleh aplikasi.

### Latihan bersama anak

PAUD mendapat kalimat pendek dan kontrol sederhana. SD kelas 1–3 mendapat pengingat untuk meniru setelah demonstrasi. SD kelas 4–6 juga dapat melihat rujukan di **Lainnya**. Tahapan ibadah tetap sama. Tombol daftar di bagian atas dapat langsung membuka langkah tertentu. Misalnya, pilih langkah kelima wudhu dan tekan **Lainnya → Lihat dekat** untuk mengamati siku kanan lalu kiri. Penanda kanan dan kiri selalu mengikuti tubuh anak.

- **Jeda** menghentikan contoh. **Ulangi** menampilkan lagi tokoh sejak awal gerakan atau cuplikan yang dipilih. **Lanjut** berpindah langkah.
- **Lainnya → Lihat per tahap** membuka daftar petunjuk saat ada beberapa tahap. Pilih kalimat untuk menahan contoh. **Ulangi tahap ini** memutar bagian itu saja. Tekan **Putar** untuk melanjutkan.
- Semua pilihan perbesaran, tangan, kaki, telunjuk, kecepatan, audio dan sudut pandang yang didukung tersedia di **Lainnya**. Dari tampilan dekat tekan **Lihat utuh** untuk kembali. Petunjuk tombol detail di bawah menggunakan menu ini.
- **Coba sendiri** berlaku untuk sesi berjalan. Ketuk **Ikuti lagi** untuk kembali ke petunjuk atau **Lihat petunjuk** untuk satu langkah saja.
- Saat gambar tidak tersedia, tekan **Coba lagi**. Pilih **Langkah** untuk membuka urutan atau berpindah.

### Contoh akhwat

Pilih **Belajar Wudhu** atau buka **Belajar Shalat** dan pilih salah satu shalat. Ketuk gambar **Akhwat** lalu **Mulai latihan**. Untuk mengganti contoh, buka lagi pengaturan sebelum latihan atau pilih **Pendamping → Pengaturan belajar**. Jenjang, bacaan, dan pilihan gerakan tetap tersimpan.

- **Pakaian.** Sejak beranda, akhwat memakai jilbab lebar yang menjulur menutupi dada hingga melewati pinggang. Bahu, lengan sampai pergelangan, dan kaki tetap tertutup selama simulasi. [An-Nur 31](https://quran.com/24/31) menyebutkan menutup dada dengan kerudung. Panjang, warna, dan potongan kain yang ditampilkan merupakan pilihan ilustrasi.
- **Info simulasi.** Buka sebelum mulai atau selama wudhu. Animasi berhenti saat Info terbuka. Dari langkah kedua hingga ketujuh, petunjuk menampilkan bagian yang sedang dipelajari. Semua penjelasan juga tersedia di **Pendamping → Wudhu dan shalat akhwat**. Saat praktik, pilih tempat tertutup. Pada contoh basuhan biasa ini, air harus mengenai kulit hingga siku dan mata kaki sesuai [Al-Ma’idah 6](https://quran.com/5/6). Membasahi lengan baju saja tidak cukup.
- **Wudhu.** Lingkaran kuning mengikuti basuhan dari tangan hingga siku. Pada langkah keenam, akhwat tetap mengenakan jilbab dan baju berlengan panjang. Pakaian dipakai untuk simulasi. Saat praktik di tempat tertutup, usap langsung kepala dengan tangan basah. Ketuk **Lihat dekat** untuk melihat alat peraga hijau. Garis titik menunjukkan gerakan tangan dari depan kepala ke belakang lalu kembali, mengikuti [Al-Bukhari 185](https://sunnah.com/bukhari:185) dan [penjelasan tentang wudhu perempuan](https://binbaz.org.sa/fatwas/21176/ما-كيفية-مسح-المراة-راسها-في-الوضوء). Ketuk **Lihat telinga** untuk melihat posisi telunjuk dan ibu jari menurut [Ibnu Majah 439](https://sunnah.com/ibnmajah:439). Pada langkah ketujuh, pilih **Lihat sela jari** untuk memeriksa gerak kelingking pada alat peraga kaki sesuai [Abu Dawud 148](https://sunnah.com/abudawud:148).
- **Kedua tangan, mulut dan hidung.** Pada langkah kedua, ketuk **Lihat sela jari**. Perhatikan jari yang membuka dan saling menyela saat kedua pergelangan berputar. Pada langkah ketiga, ketuk **Lihat dekat** untuk mengikuti tangan kanan saat menadah air, berkumur dan membersihkan hidung. Lingkaran kuning menandai bagian wajah yang dituju. Untuk SD, **Ganti sudut pandang** juga tersedia dalam mode gambar. [Putar cuplikan](tes/hasil/Telapak-dan-Kumur.mp4) atau [lihat delapan gambar](tes/hasil/Telapak-dan-Kumur.png).
- **Wajah dan lengan akhwat.** Pada langkah keempat, pilih **Lihat dekat** untuk mengikuti gerakan dari dahi ke pipi dan dagu. Pada langkah kelima, perhatikan perubahan lipatan lengan saat tangan menyusuri pergelangan hingga siku. Kamera mengikuti perpindahan dari kanan ke kiri. Pada jenjang SD, gunakan **Ganti sudut pandang** untuk melihat kedua gerakan dari samping, termasuk dalam mode gambar. Pakaian tetap terpasang selama simulasi. Saat praktik, air harus mengenai kulit hingga siku. [Putar cuplikan](tes/hasil/Wajah-dan-Siku.mp4) atau [lihat delapan gambar](tes/hasil/Wajah-dan-Siku.png).
- **Jilbab saat wudhu.** Kain mengikuti gerakan kepala dan tarikan tangan. Lipatan lengan mengumpul saat siku menekuk dan mengendur ketika tangan turun. Pilih **Lihat utuh** untuk kembali ke karakter setelah melihat alat peraga. [Putar video](tes/hasil/Jilbab-Wudhu.mp4) atau [lihat delapan tahap](tes/hasil/Jilbab-Wudhu.png).
- **Perpindahan saat wudhu.** Pada tampilan utuh, kamera mengikuti gerakan dari satu langkah ke langkah berikutnya. Kaki kanan kembali menapak sebelum kaki kiri terangkat. Kedua telapak menapak selama kira-kira setengah detik. Amati manset, tepi bawah jilbab dan kelim rok di [video 39 detik](tes/hasil/Perpindahan-Wudhu.mp4) atau [delapan gambar](tes/hasil/Perpindahan-Wudhu.png). Saat [berganti lengan](tes/hasil/Wajah-dan-Siku.mp4), telapak terangkat dari siku sebelum melewati manset. Di **Akhwat → Wudhu → Kedua kaki**, ketuk **Ulangi ganti kaki**. Amati telapak tangan yang kembali ke pangkuan dan lipatan rok yang mengendur saat kedua kaki menapak. Cuplikan diputar dengan setengah kecepatan lalu berhenti setelah kaki kiri terangkat. Ketuk **Putar** untuk melanjutkan membasuh kaki kiri.
- **Kaki hingga mata kaki.** Pada langkah ketujuh, perhatikan lipatan rok saat kaki kanan terangkat dan kaki kiri menapak. Lalu lihat pergantian tumpuan saat membasuh kaki kiri. Kaus kaki hanya dipakai dalam simulasi. Ketuk **Lihat sela jari** untuk melihat kelingking bergerak satu per satu pada alat peraga hijau. Gunakan **Sela jari kanan** atau **Sela jari kiri** untuk mengulang sisi tertentu. **Lihat utuh** mengembalikan tampilan anak berpakaian lengkap. [Putar video 27 detik](tes/hasil/Kaki-dan-Sela-Jari.mp4) atau [lihat delapan tahap](tes/hasil/Kaki-dan-Sela-Jari.png).
- **Mukena shalat.** Saat berdiri, tepi mukena menjulur hingga di bawah lutut. Saat rukuk dan sujud, kain jatuh menutupi sisi dan belakang pinggul. Saat duduk, bagian depan terlipat di pangkuan agar tangan dan telunjuk terlihat. Ketuk **Lihat kaki** untuk mengamati tumpuan pada peraga kaus kaki di sajadah, lalu **Lihat utuh** untuk kembali ke karakter. [Lihat delapan posisi mukena](tes/hasil/Mukena-Shalat.png).
- **Lengan mukena.** Lipatan di samping siku ikut terangkat saat takbir sejajar bahu atau telinga. Saat bersedekap, kain lengan kiri mengempis sedikit di bawah tangan kanan. Saat rukuk, manset mengikuti pergelangan dan kedua tangan tetap terlihat di lutut. [Putar cuplikan](tes/hasil/Lengan-Mukena.mp4) atau [lihat delapan tahap gerakan](tes/hasil/Lengan-Mukena.png).
- **Lipatan saat berpindah gerakan.** Saat kedua tangan lepas dari sedekap untuk sujud, lipatan depan menunggu jari kiri lewat sebelum kembali mengembang. Saat lutut menekuk, lipatan samping memberi ruang di pinggang dan pergelangan kaki. [Lihat gerak pada seperempat kecepatan](tes/hasil/Lipatan-Mukena.mp4) atau [bandingkan delapan tampilan](tes/hasil/Lipatan-Mukena.png).
- **Tepi mukena.** Saat rukuk, bagian depan menggantung di belakang pergelangan tangan. Saat sujud, tepi bordir turun mendekati sajadah dan kain di atasnya membentuk lipatan lembut. [Bandingkan dua sudut dalam gerak lambat](tes/hasil/Kelim-Mukena.mp4) atau [lihat delapan tahap](tes/hasil/Kelim-Mukena.png).
- **Lapisan dalam mukena.** Saat rukuk, kain di bagian depan pinggang merapat sementara bagian belakang mengikuti punggung. Saat sujud, lipatan di belakang lutut memendek lalu terbuka kembali ketika berdiri. Kaus kaki masuk ke ujung celana agar pergelangan tetap tertutup.
- **Turun sujud dan bangkit.** Saat lutut maju, bagian depan mukena terangkat mengikuti paha dan lipatan samping memberi ruang bagi jari. Saat badan mulai terangkat dari sujud, ujung rok tetap dekat sajadah dan menutupi tumit. Lipatan di atas betis terbuka bertahap ketika lutut terangkat. Saat duduk, kain di atas lutut mengikuti tumpuan telapak. [Putar cuplikan kedua cara turun sujud dan bangkit](tes/hasil/Perpindahan-Mukena.mp4) atau [lihat delapan tahap gerakan](tes/hasil/Perpindahan-Mukena.png).
- **Gerak lambat.** [Bandingkan bangkit langsung dan bangkit dengan duduk istirahat](tes/hasil/Bangkit-Mukena.mp4). Dua sudut pandang memperlihatkan gerakan yang sama pada separuh kecepatan. [Lihat urutan gerak](tes/hasil/Bangkit-Mukena.png).
- **Tasyahud dan salam.** Pada tasyahud awal dan akhir, rok menutup kedua kaki sampai ke sajadah. Manset mengikuti arah lengan bawah hingga pergelangan, baik saat tangan bertumpu di paha maupun di lutut. Gunakan **Lihat telunjuk** untuk membandingkan bentuk lingkaran dan genggaman. Saat salam, kain di bahu mengikuti arah kepala dan tepi rok tetap di tempat. Gunakan **Lihat kaki** untuk mempelajari tumpuan dengan peraga kaus kaki. [Putar cuplikan](tes/hasil/Tasyahud-Mukena.mp4) atau [lihat 12 tampilan](tes/hasil/Tasyahud-Mukena.png).
- **Gerakan shalat.** Gerakan dasar kedua karakter mengikuti [Al-Bukhari 631](https://sunnah.com/bukhari:631) menurut [penjelasan Ibnu Baz](https://binbaz.org.sa/fatwas/17736/هل-صلاة-المراة-تختلف-عن-صلاة-الرجل). Ada perbedaan pendapat mengenai rincian postur. [Abu Dawud 641](https://sunnah.com/abudawud:641) membahas penutup kepala bagi perempuan yang sudah balig. Pakaian anak di sini merupakan contoh untuk berlatih.

[Lihat delapan pose akhwat](tes/hasil/Akhwat-Wudhu-Shalat.png) atau [putar cuplikan gerak](tes/hasil/Akhwat-Wudhu-Shalat.mp4). Cuplikan memperlihatkan sebagian langkah dengan waktu dipersingkat. Gunakan aplikasi untuk latihan lengkap.

### Perpindahan wudhu ikhwan

[Putar cuplikan gerakan tangan](tes/hasil/Wudhu-Tangan-dan-Kepala-Ikhwan.mp4) atau [lihat delapan gambar](tes/hasil/Wudhu-Tangan-dan-Kepala-Ikhwan.png). Perhatikan jari saat memutar keran, menyela jari tangan, berkumur, membersihkan hidung, dan membasuh wajah. Pada langkah 6, ikuti arah usapan dari dahi ke belakang lalu kembali ke depan. Ketuk **Lihat telinga** untuk melihat letak telunjuk dan ibu jari dari dekat.

Pada langkah 5, perhatikan ujung jari yang terkena air. Tangan lainnya mengusap lengan sampai siku, lalu terangkat sebelum berganti sisi. Pada langkah 7, ketuk **Ulangi ganti kaki** untuk melihat gerakan dengan kecepatan setengah dari biasanya. Turunkan kaki kanan, biarkan kedua kaki menapak sebentar, lalu angkat kaki kiri. Ketuk **Lihat sela jari** untuk mengamati gerakan kelingking dari dekat.

[Putar cuplikan 29 detik](tes/hasil/Perpindahan-Wudhu-Ikhwan.mp4) atau [lihat delapan gambar](tes/hasil/Perpindahan-Wudhu-Ikhwan.png). Tombol ulang juga tersedia untuk akhwat dan dalam mode gambar luring.

### Membersihkan sela jari saat wudhu

Pada **langkah 2, Kedua tangan**, ketuk **Lihat sela jari**. Amati bagaimana jari kedua tangan saling menyela dan bergerak perlahan di bawah air. Basuh telapak, punggung tangan dan pergelangan. Petunjuk menyela jari mengikuti [At-Tirmidzi 38](https://sunnah.com/tirmidhi:38).

Pada **langkah 7, Kedua kaki**, ketuk **Lihat sela jari**. Pilih **Sela jari kanan** atau **Sela jari kiri** untuk melihat kelingking membasuh empat sela di tiap kaki. Anak membasuh kaki kanan lalu kiri, termasuk tumit dan mata kaki. Penggunaan kelingking dicontohkan dalam [Abu Dawud 148](https://sunnah.com/abudawud:148), dinilai sahih oleh Al-Albani. Tangan yang dipakai dan urutan sela pada animasi merupakan contoh peragaan.

Cuplikan berhenti agar anak dapat melihat posisi jari. **Putar** melanjutkan dari titik itu. **Lihat utuh** kembali ke tampilan biasa. Anak SD juga dapat memilih **Pelan** atau **Ganti sudut pandang**.

### Kepala, telinga dan bacaan wudhu

Pada **langkah 6**, amati kedua telapak bergerak dari depan ke belakang kepala, lalu kembali ke depan. Tekan **Lihat telinga** untuk memperbesar gerak telunjuk di lekuk daun telinga dan ibu jari di belakangnya. Gambar berhenti pada akhir usapan telinga agar anak dapat menirukan posisi jari. **Putar** melanjutkan gerak, sedangkan **Ulangi** memutar seluruh langkah. Jenjang SD juga bisa menggunakan **Ganti sudut pandang**. Contoh ini mengacu pada [Al-Bukhari 185](https://sunnah.com/bukhari:185) dan [Ibnu Majah 439](https://sunnah.com/ibnmajah:439).

Pada **langkah 1**, buka **Bacaan** untuk melihat Bismillāh ([An-Nasa’i 78](https://sunnah.com/nasai:78)). Pada **langkah 8**, buka **Bacaan** dan pilih satu lafaz syahadat, **Singkat** ([Muslim 234a](https://sunnah.com/muslim:234a)) atau **Lebih panjang** ([Muslim 234b](https://sunnah.com/muslim:234b)). Kedua pilihan juga tersedia lewat **Dzikir setelah wudhu** di akhir latihan dan **Bacaan Ibadah → Wudhu → Setelah wudhu**. Tombol **Latin** dan **Arti** mengatur teks pendamping.

Suara burung, air, dan ketukan baru mulai setelah interaksi pertama sesuai pengaturan peramban. Suara dihentikan saat membuka kartu bacaan. Aplikasi memakai petunjuk tertulis tanpa narasi atau rekaman bacaan. Durasi setiap demonstrasi hanya membantu melihat gerak. Mode Lihat tidak menentukan durasi membaca surah atau lamanya seseorang harus shalat.

### Tangan dan bacaan shalat

Di **Belajar Shalat**, pilih shalat dan mode **Ikuti**. Lewat **Daftar langkah**, pilih **Takbiratul ihram** lalu **Lihat takbir**. Gunakan **Lihat tangan** saat berdiri membaca, rukuk, sujud dan duduk di antara dua sujud. Pada tasyahud, pilih **Lihat tangan kiri**, **Lihat tangan kanan** atau **Lihat telunjuk**. Gambar berhenti agar anak bisa menirukan posisi jari. Tekan **Putar** untuk melanjutkan, **Ulangi** untuk memulai gerakan dari awal, atau **Lihat utuh** untuk melihat seluruh tubuh. Jenjang SD juga bisa memilih **Ganti sudut pandang**.

Sebelum latihan, buka **Pendamping → Pilihan gerakan shalat**. Saat berdiri, dua pengaturan tangan berikut dapat dipilih secara terpisah.

| Pengaturan | Pilihan dan dasar peragaan |
| --- | --- |
| Tinggi tangan saat takbir | **Sejajar bahu** ([Al-Bukhari 735](https://sunnah.com/bukhari:735)) atau **Sejajar telinga** ([Muslim 391b](https://sunnah.com/muslim:391b)). Tangan terangkat saat mulai shalat, sebelum rukuk dan ketika bangkit dari rukuk. Aplikasi juga menggunakan tinggi terpilih ketika berdiri menuju rakaat ketiga. Lihat [Al-Bukhari 739](https://sunnah.com/bukhari:739) untuk waktu mengangkat tangan. |
| Tangan saat i’tidal | **Lurus di samping badan** dengan siku rileks atau **Bersedekap**. Keduanya mengikuti [pendapat yang dibolehkan Imam Ahmad dalam pembahasan fikih i’tidal](https://tarjih.muhammadiyah.or.id/bersedekap-sesudah-itidal-bangun-dari-ruku). Ulama berbeda pendapat tentang penerapan dalil umum sedekap setelah rukuk. |

Setelan awalnya sejajar bahu dan tangan di samping badan. Saat bangkit dari rukuk, bacaan tetap tasmi’ lalu tahmid ([Al-Bukhari 789](https://sunnah.com/bukhari:789)). Saat i’tidal, tekan **Lihat tangan** untuk mengamati posisi akhir. Pilihan ini tidak mengubah sedekap saat membaca Al-Fatihah.

Saat bersedekap, tangan kanan menutupi punggung tangan dan pergelangan kiri ([Abu Dawud 727](https://sunnah.com/abudawud:727)). Amati kedua tangan di lutut saat rukuk, lalu telapak di sajadah dan siku terangkat saat sujud ([Al-Bukhari 828](https://sunnah.com/bukhari:828)). Saat tasyahud, perhatikan isyarat telunjuk kanan dan bentuk tangan yang dipilih.

Tekan **Bacaan** saat mengamati tangan untuk melihat bacaan yang sesuai. Pada langkah dengan beberapa bagian, gunakan tombol di atas kartu untuk berpindah, misalnya dari **Takbir** ke **Dzikir sujud**. Pilih satu lafaz untuk dipelajari. Pilihan tiap bagian berlaku hingga keluar dari latihan. Semua pilihan dapat dibuka pula melalui **Bacaan Ibadah**.

### Kedua tangan saat duduk di antara dua sujud

Buka **Pendamping → Pilihan gerakan shalat**. Pada **Kedua tangan saat duduk di antara dua sujud**, pilih **Di atas paha** (bawaan) atau **Di atas lutut**. Pilihan ini mengatur kedua tangan sekaligus dan menggantikan pilihan terpisah sebelumnya. Untuk mengubah satu tangan saja, gunakan bagian tangan kanan atau tangan kiri di bawahnya. Pilihan tersimpan di perangkat. Pengaturan tasyahud dan duduk istirahat tetap terpisah.

Pilih **Ikuti → Mulai latihan → Daftar langkah → Duduk di antara dua sujud → Lihat tangan**. Bandingkan [letak kedua telapak dari depan dan samping](tes/hasil/Tangan-Antara-Dua-Sujud.png). Pada pilihan bawaan, telapak Ikhwan dan Akhwat bertumpu di paha dekat lutut. Ujung jari berhenti sebelum tempurung lutut. Siku sedikit menekuk dan pergelangan mengikuti arah lengan bawah. Pada contoh lutut, jari mengikuti lengkung lutut tanpa mencengkeramnya. **Bacaan** membuka doa **Mohon ampun** ketika anak sudah duduk. Tekan **Lanjut** untuk melihat kedua tangan lepas dari tumpuan dan kembali ke sajadah.

[Al-Bukhari 757](https://sunnah.com/bukhari:757) menerangkan tumakninah saat duduk. Pilihan letak telapak yang terbuka mengikuti [penjelasan Syekh Ibnu Baz, fatwa 23669](https://binbaz.org.sa/fatwas/23669/ما-السنة-في-هيىة-الاصابع-بين-السجدتين). Sudut sendi dan durasi animasi disesuaikan dengan model untuk membantu pengamatan.

### Tangan kanan di antara dua sujud

Buka **Pendamping → Pilihan gerakan shalat → Tangan kanan di antara dua sujud**. Pilih satu gambar bersama guru.

- **Telapak di paha kanan**. Letakkan telapak di paha kanan dekat lutut. Arahkan ujung jari ke depan.
- **Telapak di lutut kanan**. Letakkan telapak di bagian atas lutut kanan. Biarkan pergelangan dan jari rileks.

Pilihan ini berlaku pada setiap rakaat. Letak tangan kiri, isyarat telunjuk dan pengaturan tasyahud tetap seperti semula. Saat latihan, buka **Duduk di antara dua sujud → Lihat tangan kanan**. Amati [letak jari dari dua sudut](tes/hasil/Letak-Tangan-Kanan-Antara-Dua-Sujud.png) atau putar [video sampai sujud kedua](tes/hasil/Letak-Tangan-Kanan-Antara-Dua-Sujud.mp4). Jika isyarat diaktifkan, cuplikan di aplikasi juga memperlihatkan pembentukan jari sampai telunjuk terangkat. Tekan **Ulangi** untuk mengulang cuplikan di rakaat yang sama.

[Syekh Ibnu Utsaimin, *Ṣifat Ṣalāt an-Nabī*, hlm. 8](https://qurangallery.com/maktabah/book/21816) menyebut paha kanan atau bagian atas lutut kanan saat duduk di antara dua sujud. [Syekh Ibnu Baz, fatwa 23669](https://binbaz.org.sa/fatwas/23669/ما-السنة-في-هيىة-الاصابع-بين-السجدتين) menjelaskan letak kedua tangan terbuka di paha atau lutut. [Muslim 580c](https://sunnah.com/muslim:580c) tentang paha dan [Muslim 580b](https://sunnah.com/muslim:580b) tentang lutut secara khusus menyebut tasyahud. Peragaan ini memakai penjelasan ulama untuk duduk di antara dua sujud.

### Tangan kiri di antara dua sujud

Di **Pendamping → Pilihan gerakan shalat → Tangan kiri di antara dua sujud**, pilih salah satu gambar.

- **Telapak di paha kiri**. Letakkan telapak di paha kiri dekat lutut dan rilekskan jari.
- **Pegang lutut kiri**. Tutupi bagian atas lutut dengan telapak kiri. Biarkan jari mengikuti lengkung lutut tanpa meremasnya.

Jika posisi kedua tangan berbeda, tekan **Samakan kedua tangan** untuk meletakkan kedua telapak di paha atau lutut mengikuti posisi kanan. Pengaturan tasyahud dan gerak telunjuk kanan tetap seperti semula.

Saat latihan, buka **Duduk di antara dua sujud → Lihat tangan kiri**. Tekan **Ulangi** untuk melihat lagi bagaimana telapak diletakkan. Untuk jenjang SD, gunakan **Ganti sudut pandang**. Bandingkan [dua posisi dari dekat](tes/hasil/Tangan-Kiri-Antara-Dua-Sujud.png) atau putar [video hingga sujud kedua](tes/hasil/Tangan-Kiri-Antara-Dua-Sujud.mp4).

Riwayat [Muslim 580c](https://sunnah.com/muslim:580c) dan [Muslim 579b](https://sunnah.com/muslim:579b) menerangkan posisi tangan dalam tasyahud. Untuk duduk di antara dua sujud, kedua contoh mengikuti penjelasan [Syekh Ibnu Utsaimin dalam *Ṣifat Ṣalāt an-Nabī*, hlm. 8](https://qurangallery.com/maktabah/book/21816). Pilih bersama guru.

### Telunjuk kanan di antara dua sujud

Di **Pendamping → Pilihan gerakan shalat**, pilih contoh untuk telunjuk setelah memilih letak kedua tangan. Bandingkan [empat contoh di paha dan lutut](tes/hasil/Telunjuk-Antara-Dua-Sujud.png) atau putar [video perbandingan](tes/hasil/Telunjuk-Antara-Dua-Sujud.mp4).

- **Tidak diangkat** menjadi pilihan awal. Telapak kanan tetap terbuka dengan jari rileks. Mayoritas ulama membatasi isyarat pada tasyahud. [Syekh Ibnu Baz](https://binbaz.org.sa/fatwas/20925/هل-تشرع-اشارة-الاصبع-بين-السجدتين) menilai riwayat yang menyebut isyarat di antara dua sujud menyelisihi riwayat yang lebih kuat.
- **Diangkat saat berdoa** mengikuti [penjelasan Syekh Ibnu Utsaimin](https://www.al-fatawa.com/fatwa/35385/الرفع-من-السجود-والجلسة-بين-السجدتين-ابن-عثيمين). Setelah duduk tenang, biarkan tangan kiri bertumpu sesuai pilihan. Bentuk tangan kanan sesuai pilihan di bawah, lalu angkat telunjuk kanan saat membaca [Rabbighfir lī](https://sunnah.com/abudawud:874). Saat hendak sujud kedua, turunkan telunjuk dan buka telapak sebelum bertumpu.

[Ulama berbeda pendapat](https://islamqa.info/ar/answers/279700) tentang cakupan lafaz umum duduk dalam shalat pada riwayat Ibnu Umar dalam [Sahih Muslim 580](https://sunnah.com/muslim:580a). Penerapannya di antara dua sujud merupakan penafsiran fikih. Pilih bersama guru. Animasi memperlambat saat mengangkat dan menurunkan telunjuk agar mudah ditiru. Anak dapat berhenti di tiap tahap. Durasi dan sudut jari hanya contoh.

Jika memilih **Diangkat saat berdoa**, buka **Bentuk tangan kanan di antara dua sujud**. Kedua contoh mengikuti [penjelasan Syekh Ibnu Utsaimin tentang duduk di antara dua sujud](https://al-fatawa.com/fatwa/41746/الكلام-على-الجلسة-بين-السجدتين-وصفته-وما-يقال-فيه-ابن-عثيمين). Tangan kiri tetap di tempatnya.

| Pilihan | Cara membentuk tangan kanan |
| --- | --- |
| **Genggam selain telunjuk** | Lipat jari tengah, manis dan kelingking ke telapak. Letakkan ibu jari pada jari tengah. Telunjuk bebas untuk memberi isyarat. |
| **Bentuk lingkaran** | Lipat jari manis dan kelingking. Sentuhkan ujung ibu jari ke ujung jari tengah dengan lembut hingga membentuk lingkaran. |

[Muslim 580c](https://sunnah.com/muslim:580c) dan [Muslim 579b](https://sunnah.com/muslim:579b) menjelaskan genggaman dan posisi ibu jari dalam tasyahud. Dalam [An-Nasa’i 1265](https://sunnah.com/nasai:1265), perawi memperagakan lingkaran. [Ulama berbeda pendapat](https://islamqa.info/id/answers/107626) tentang isyarat di antara dua sujud. Kedua pilihan bentuk hanya berlaku jika isyarat diaktifkan. Pengaturan tasyahud tetap terpisah.

Bandingkan [kedua bentuk dari dekat](tes/hasil/Bentuk-Tangan-Antara-Dua-Sujud.png) atau putar [video latihan](tes/hasil/Bentuk-Tangan-Antara-Dua-Sujud.mp4). Tekan **Lihat tangan → Bentuk** untuk mengulang saat jari dilipat. Setelah doa, turunkan telunjuk dan buka tangan sebelum bertumpu di sajadah.

Di bagian **Gerak telunjuk di antara dua sujud**, pilih satu contoh bersama guru.

| Pilihan | Saat membaca doa |
| --- | --- |
| **Tahan tanpa gerakan** | Angkat telunjuk kanan saat mulai memohon ampun. Pertahankan satu isyarat dengan tenang. |
| **Gerakkan saat berdoa** | Angkat telunjuk kanan saat mulai memohon ampun. Tekuk sedikit pangkalnya, lalu angkat lagi saat mengulang doa. Pergelangan tetap bertumpu. |

Sesudah berdoa, turunkan telunjuk dan buka telapak kanan sebelum bertumpu untuk sujud kedua. [Abu Dawud 874](https://sunnah.com/abudawud:874) memuat bacaan “Rabbighfir lī, rabbighfir lī”. Riwayat itu tidak menetapkan jumlah gerakan atau saat persis mengangkat dan menurunkan jari. [Pembahasan fikih tentang isyarat saat berdoa](https://islamqa.info/ar/answers/121658) menjelaskan pandangan Syekh Ibnu Utsaimin. Contoh menahan satu isyarat berfungsi sebagai pembanding dalam latihan.

Pilih **Duduk di antara dua sujud → Lihat tangan**. Tekan **Bentuk**, **Angkat**, **Tahan** atau **Gerakkan**, lalu **Turunkan**. Setiap bagian bisa diputar ulang tanpa berpindah langkah. Tombol **Turunkan** memperlihatkan tangan kembali terbuka sebelum sujud kedua. Pada jenjang SD, **Ganti sudut pandang** memperlihatkan posisi kedua tangan. Pilihan ini berlaku di setiap rakaat, terpisah dari pengaturan telunjuk saat tasyahud. Duduk istirahat tetap tanpa isyarat.

### Kedua tangan saat tasyahud

Di **Pendamping → Pilihan gerakan shalat**, pilih contoh bersama guru. Aplikasi menyimpan enam pengaturan tasyahud di perangkat.

| Pengaturan | Pilihan awal | Pilihan lain |
| --- | --- | --- |
| Tangan kiri | Di atas paha kiri | Memegang lutut kiri |
| Letak tangan kanan | Di atas paha kanan | Di atas lutut kanan |
| Bentuk jari tangan kanan | Lingkarkan ibu jari dan jari tengah | Genggam semua jari kecuali telunjuk |
| Telunjuk kanan | Tidak digerakkan setelah diangkat | Digerakkan perlahan saat berdoa |
| Mulai mengangkat | Sejak awal bacaan “At-taḥiyyātu” | Ketika membaca “illallāh” dalam syahadat |
| Menurunkan pada tasyahud akhir | Sebelum salam pertama | Setelah salam kedua |

Pada **tasyahud awal**, turunkan telunjuk saat hendak bangkit untuk rakaat ketiga. Pada **tasyahud akhir**, ikuti pengaturan salam, termasuk ketika shalat Subuh dengan duduk iftirasy. Ketika duduk di antara dua sujud, tangan tetap terbuka.

1. Buka **Daftar langkah**, pilih tasyahud awal atau akhir, lalu tekan **Lihat tangan kiri** atau **Lihat tangan kanan**. Di layar kecil, kedua tombol bertuliskan **Tangan kiri** dan **Tangan kanan**. Perhatikan tempat telapak mendarat dan arah jari. Tekan **Ulangi** untuk memutarnya lagi. Pada jenjang SD, gunakan **Ganti sudut pandang** untuk melihat tangan kiri dari samping dan depan.
2. **Lihat tangan kanan** memperlihatkan tempat tangan bertumpu, cara membentuk jari dan saat telunjuk mulai terangkat. Untuk melihat dari atas, gunakan **Ganti sudut pandang** pada jenjang SD.
3. Tekan **Lihat telunjuk**. Ketuk **Bentuk** untuk mengulang cara menata jari kanan.
4. Lanjutkan dengan **Angkat**, **Tahan** atau **Gerakkan**, lalu **Turunkan** untuk memutar satu bagian perlahan. Saat menurunkan telunjuk, aplikasi memperlihatkan awal gerakan bangkit atau bagian salam yang dipilih. Posisi latihan tetap di tasyahud.
5. Tekan **Bacaan**. Pada kartu tasyahud, warna kuning menandai lafaz saat mengangkat telunjuk dalam bacaan Ibnu Mas‘ud maupun Ibnu Abbas. Sesuaikan waktu membaca dengan anak. **Ulangi** memutar lagi cuplikan jari dan **Lihat utuh** kembali ke tampilan seluruh badan.

**Tangan kiri.** Dalam [Muslim 580c](https://sunnah.com/muslim:580c), Ibnu Umar menyebut telapak kiri di atas paha kiri. Pada contoh ini, jari rileks mengarah ke lutut. Dalam [Muslim 579b](https://sunnah.com/muslim:579b), tangan kiri berada di paha dan telapak menutupi lutut. Pada contoh kedua, jari mengikuti lengkung lutut dengan lembut. Kedua keterangan bisa saling melengkapi. Animasi mempertahankan posisi yang dipilih selama salam dan memperlihatkan tangan lepas saat hendak bangkit dari tasyahud awal.

**Letak tangan kanan.** Dalam [Muslim 580c](https://sunnah.com/muslim:580c), Ibnu Umar menyebut telapak kanan di atas paha kanan. Dalam [Muslim 580b](https://sunnah.com/muslim:580b), ia menyebut tangan kanan di atas lutut kanan. Kedua riwayat menyebut isyarat telunjuk. Dalam latihan, pilih tumpuan tangan kemudian pilih bentuk jari. Pengaturan ini berlaku saat duduk iftirasy dan tawarruk. Pergelangan tetap tenang saat telunjuk bergerak. Jarak dan sudut pada model hanya contoh.

**Bentuk jari tangan kanan.** [An-Nasa’i 1265](https://sunnah.com/nasai:1265) memuat riwayat Wail bin Hujr. Bisyr, salah satu perawinya, memperagakan lingkaran dengan ibu jari dan jari tengah sambil menunjuk dengan telunjuk kanan. Edisi Darussalam menilai riwayat ini sahih. [Muslim 579b](https://sunnah.com/muslim:579b) menyebut ibu jari diletakkan pada jari tengah. Untuk genggaman, [Muslim 580c](https://sunnah.com/muslim:580c) memuat riwayat Ibnu Umar tentang menggenggam jari dan memberi isyarat dengan telunjuk. Tinjau [kedua contoh dari dua sudut](tes/hasil/Tangan-Tasyahud.png). Sudut tekuk dan titik sentuh pada model adalah ilustrasi untuk latihan.

**Catatan pendamping.** [Muslim 580a](https://sunnah.com/muslim:580a) meriwayatkan isyarat telunjuk kanan saat berdoa. Dalam [An-Nasa’i 1268](https://sunnah.com/nasai:1268), yang dinilai sahih dalam edisi Darussalam, Wail bin Hujr menyebut gerakan telunjuk. [Majelis Tarjih](https://tarjih.muhammadiyah.or.id/posisi-jari-telunjuk-saat-duduk-tahiyat) membahas perbedaan penilaian atas lafaz gerakan tersebut dan memilih mengacungkan telunjuk dengan tenang sejak awal tasyahud.

Waktu mulai dan selesai mengikuti penjelasan fikih. Bandingkan [isyarat saat “illallāh” dan saat akan bangkit](https://rumaysho.com/10026-sifat-shalat-nabi-28-kapan-menurunkan-jari-telunjuk-saat-tasyahud.html), [menurunkan sebelum salam pertama](https://islamqa.org/shafii/qibla-shafii/33938/) dan [mempertahankannya sampai salam kedua selesai](https://islamqa.info/en/answers/165999). Pengaturan dipisah untuk memudahkan perbandingan bersama guru. Jumlah gerak, sudut dan kecepatan dalam [video peragaan](tes/hasil/Telunjuk-Tasyahud.mp4) hanya contoh.

### Pilihan bacaan shalat

| Bagian | Pilihan dan rujukan |
| --- | --- |
| Istiftah pada rakaat pertama | [Mohon dijauhkan dari dosa](https://sunnah.com/bukhari:744) atau [pujian kepada Allah](https://sunnah.com/muslim:601) |
| Rukuk | [Tasbih rukuk](https://sunnah.com/muslim:772), [Subḥānaka](https://sunnah.com/bukhari:794) atau [Subbūḥun](https://sunnah.com/muslim:487a) |
| Tahmid saat i’tidal | [Rabbanā laka](https://sunnah.com/bukhari:789), [Rabbanā wa laka](https://sunnah.com/bukhari:735) atau [pujian panjang](https://sunnah.com/bukhari:799) |
| Sujud | [Tasbih sujud](https://sunnah.com/muslim:772), [Subḥānaka](https://sunnah.com/bukhari:794), [Subbūḥun](https://sunnah.com/muslim:487a) atau [doa ampunan](https://sunnah.com/muslim:483) |
| Tasyahud | Riwayat [Ibnu Mas‘ud](https://sunnah.com/muslim:402a) atau [Ibnu Abbas](https://sunnah.com/muslim:403a) |
| Shalawat setelah tasyahud akhir | Lafaz yang menyebut [keluarga Ibrahim](https://sunnah.com/bukhari:6357) atau [Ibrahim dan keluarganya](https://sunnah.com/bukhari:3370) |
| Doa sebelum salam | [Mohon perlindungan](https://sunnah.com/muslim:588a) atau [mohon ampunan](https://sunnah.com/bukhari:834) |

### Mengikuti gerakan dengan tenang

Saat rukuk, ajak anak menunggu sampai kedua tangan berada di lutut sebelum membaca doa rukuk. Saat i’tidal, tunggu hingga badan kembali tegak. Saat sujud dan duduk di antara dua sujud, beri kesempatan kepada anak untuk tenang sebelum melanjutkan. Petunjuk ini mengikuti [Al-Bukhari 757](https://sunnah.com/bukhari/10/151). Untuk tujuh tumpuan sujud, lihat [Al-Bukhari 812](https://sunnah.com/bukhari/10/207).

Dalam tampilan utuh, waktu baca minimum tiap arahan adalah 3,2 detik untuk PAUD, 2,7 detik untuk SD 1–3, dan 2,2 detik untuk SD 4–6. Kalimat panjang mendapat waktu tambahan. Dalam **Lihat**, sesudah rukuk, i’tidal, sujud dan duduk di antara dua sujud ada jeda setidaknya 3,5 detik untuk PAUD dan 3 detik untuk SD. Waktu ini dipilih untuk latihan. Anak dapat mengikuti bimbingan guru tanpa harus menghitung detik. Dalam **Ikuti**, anak bisa menunggu selama yang diperlukan lalu menekan **Lanjut**.

Petunjuk mengikuti gambar yang sedang tampil, termasuk saat memakai mode gambar. Buka **Bacaan** ketika posisi sudah mantap untuk langsung melihat bacaan posisi itu. Takbir perpindahan atau tasmi’ tetap dapat dipilih. Latihan menunggu selama kartu terbuka.

### Turun sujud dan bangkit

Bandingkan [delapan cuplikan ikhwan dan akhwat](tes/hasil/Peralihan-Shalat.mp4) atau buka [ringkasan bergambar](tes/hasil/Peralihan-Shalat.png). Ini kumpulan contoh gerakan. Beberapa cuplikan memperlihatkan pilihan yang berbeda untuk satu perpindahan.

Untuk mengamati keseimbangan dari samping, buka [lembar tumpuan](tes/hasil/Keseimbangan-Shalat.html) di peramban. Pilih gerakan lalu ketuk grafik atau gunakan **Sebelumnya** dan **Berikutnya**. Saat rukuk, perhatikan panggul bergerak ke belakang sementara telapak kaki tetap menapak. Saat beralih dari sujud ke duduk, perhatikan badan bergerak ke belakang sebelum kedua telapak tangan terangkat.

Pilih **Bangkit • duduk istirahat** atau **Bangkit ke rakaat ketiga**, lalu centang **Tampilkan tinggi panggul**. Amati posisi yang sama pada kedua karakter. Saat tangan mulai lepas dari sajadah, panggul tetap bergerak naik dan berat badan beralih ke kaki. Bandingkan dengan **Bangkit langsung**, saat tubuh melewati posisi rendah tanpa berhenti duduk.

Tangan di lutut dan punggung yang lurus saat rukuk mengikuti [Al-Bukhari 828](https://sunnah.com/bukhari:828). Contoh bangkit dengan duduk sejenak lalu bertumpu di lantai merujuk [Al-Bukhari 824](https://sunnah.com/bukhari:824). Grafik memperkirakan gerak model. Angka pada grafik tidak menentukan cara atau lama anak harus bergerak.

Saat turun, amati bagaimana siku ikut menekuk ketika bahu turun. Saat bangkit, perhatikan kapan telapak lepas dari sajadah dan bagaimana tangan kanan melewati pergelangan kiri saat kembali bersedekap. Ajak anak tenang sejenak ketika sudah rukuk, tegak setelah rukuk, sujud dan duduk di antara dua sujud ([Al-Bukhari 757](https://sunnah.com/bukhari:757)). Kecepatan, jalur tangan dan besar tekukan siku pada model hanya contoh untuk memudahkan pengamatan.

Buka **Pendamping → Pilihan gerakan shalat**. Pilih **Tangan dahulu** atau **Lutut dahulu** untuk turun dari i’tidal. Untuk bangkit, pilih **Duduk istirahat** atau **Langsung berdiri**. Kedua pilihan ini berpadu dengan tinggi takbir dan posisi i’tidal menjadi 16 kombinasi. Tiga pengaturan telunjuk saat tasyahud dapat dipilih secara terpisah. Aplikasi menyimpan pilihan di perangkat. Setelan awalnya tangan dahulu dan duduk istirahat. Keduanya juga dapat diubah di **Pendamping → Pilihan gerakan shalat**.

Untuk mencoba semua perpindahan, pilih **Isya → Ikuti → Mulai latihan**. Buka **Daftar langkah** dan pilih **Sujud pertama**, **Duduk di antara dua sujud**, **Sujud kedua** atau **Bangkit berdiri**. Ketuk **Lainnya → Lihat per tahap** dan pilih contoh yang ingin ditahan. **Putar** melanjutkan gerakan. **Ulangi** kembali ke awal langkah. Anak SD juga bisa memilih **Pelan** dan **Ganti sudut pandang**. Pilih **Lihat utuh** untuk kembali dari tampilan dekat.

| Perpindahan | Yang diamati bersama anak |
| --- | --- |
| Dari i’tidal ke sujud pertama setiap rakaat | Tekuk lutut sambil bertakbir. Pada pilihan **Tangan dahulu**, telapak menumpu sebelum lutut. Pada pilihan **Lutut dahulu**, lutut menyentuh sajadah saat telapak masih terangkat, kemudian tangan menumpu. Turunkan kepala sampai dahi dan hidung menempel. Perhatikan ujung jari kedua kaki dan siku yang terangkat. Lihat [Al-Bukhari 812](https://sunnah.com/bukhari:812). |
| Di antara dua sujud | Angkat kepala dan dada. Tarik badan ke belakang, lalu duduk tenang di atas kaki kiri. Saat sujud kedua, kedua lutut tetap menumpu. Lihat [Al-Bukhari 757](https://sunnah.com/bukhari:757) dan [Abu Dawud 730](https://sunnah.com/abudawud:730). |
| Menuju rakaat kedua dan keempat | Setelah sujud kedua, **Duduk istirahat** memperlihatkan anak duduk sebentar lalu bertumpu dengan kedua tangan untuk bangkit. Pada **Langsung berdiri**, anak mengangkat kepala dan tangan, lalu meluruskan tungkai tanpa menghamparkan kaki kiri. Anak bersedekap setelah tegak. |
| Menuju rakaat ketiga | Dari tasyahud awal, anak menurunkan telunjuk, bertumpu untuk berdiri, lalu mengangkat kedua tangan saat berdiri. Lihat [Al-Bukhari 739](https://sunnah.com/bukhari:739). |

Ulama berbeda pendapat tentang urutan tangan dan lutut. Contoh tangan dahulu mengikuti [Abu Dawud 840](https://sunnah.com/abudawud:840) yang dinilai sahih oleh Al-Albani. Dasar contoh lutut dahulu adalah [praktik Umar bin Khattab dan pendapat sejumlah ulama](https://muslim.or.id/44588-tata-cara-sujud-dalam-shalat.html). Penilaian atas riwayat yang menyandarkannya langsung kepada Nabi ﷺ berbeda-beda.

Duduk istirahat diriwayatkan dalam [Al-Bukhari 823](https://sunnah.com/bukhari:823) dan [824](https://sunnah.com/bukhari:824). Pilihan langsung berdiri mengikuti [pendapat ulama yang membolehkannya](https://rumaysho.com/21772-manhajus-salikin-cara-bangkit-dari-sujud-untuk-berdiri.html). Pilih contoh bersama guru sesuai kemampuan anak. Duduk di antara dua sujud dan tasyahud tetap sama. Cukup satu takbir untuk setiap perpindahan ([Al-Bukhari 789](https://sunnah.com/bukhari:789)). Pembagian tahap dan lamanya jeda membantu anak mengamati gerakan.

### Kepala dan arah pandangan saat shalat

Pilih **Lihat kepala** saat berdiri membaca, rukuk, sujud, tasyahud atau salam. Gerakan akan berhenti sejenak agar anak bisa mengamati contohnya. Tekan **Putar** untuk melanjutkan, **Ulangi** untuk memutar gerakan dari awal dengan kamera yang sama, atau **Lihat utuh** untuk kembali ke tampilan seluruh tubuh. Pada jenjang SD, tekan **Ganti sudut pandang** untuk melihat sisi kedua.

| Gerakan | Yang diamati bersama anak |
| --- | --- |
| Berdiri dan rukuk | Kepala selaras dengan punggung saat rukuk. Hindari mendongak atau menundukkan kepala terlalu jauh. Lihat [Muslim 498](https://sunnah.com/muslim:498). |
| Sujud pertama dan kedua | Turunkan kepala dengan tenang sampai dahi dan hidung menyentuh sajadah. Sudut kedua memperlihatkan keduanya dari dekat. Lihat [Al-Bukhari 812](https://sunnah.com/bukhari:812). |
| Tasyahud awal dan akhir | Pandang telunjuk kanan atau area di dekatnya saat memberi isyarat. Amati kemiringan kepala dan letak telunjuk dari samping dan depan. Lihat [An-Nasa’i 1160](https://sunnah.com/nasai:1160). |
| Salam | Dari belakang, perhatikan pipi saat anak menoleh ke kanan lalu ke kiri. Dari depan, kanan anak berada di kiri layar. Saat contoh berhenti di sisi kanan, tekan **Putar** untuk melihat gerak ke kiri. Lihat [Muslim 582](https://sunnah.com/muslim:582). |

Karakter dibuat tanpa mata di seluruh tampilan. Arah pandangan dijelaskan melalui posisi kepala dan teks. Petunjuk saat berdiri dan rukuk mengikuti [salah satu penjelasan fikih tentang memandang tempat sujud](https://islamqa.info/en/answers/25848). [Al-Bukhari 750](https://sunnah.com/bukhari:750) membahas larangan memandang ke langit saat shalat.

### Kaki saat sujud dan duduk

Di **Daftar langkah**, pilih salah satu sujud, duduk di antara dua sujud atau tasyahud. Tekan **Lihat kaki** untuk berhenti di posisi yang dicontohkan. **Ulangi** memperlihatkan gerak kaki sejak awal langkah. **Putar** melanjutkan dari posisi itu dan **Lihat utuh** mengembalikan tampilan seluruh tubuh. Di layar kecil, tombol ini bertuliskan **Kaki** dan **Utuh**. Jenjang SD dapat berganti sudut untuk melihat tumpuan dari samping dan belakang.

| Gerakan | Yang dapat diamati bersama anak |
| --- | --- |
| Sujud pertama dan kedua | Kedua lutut dan ujung jari kedua kaki menumpu. Tumit terangkat dan jari kaki menghadap kiblat. Lihat [Al-Bukhari 812](https://sunnah.com/bukhari:812) dan [Al-Bukhari 828](https://sunnah.com/bukhari:828). |
| Duduk di antara dua sujud | Kaki kiri dihamparkan untuk diduduki. Kaki kanan tegak, dengan jari mengarah ke kiblat. Lihat [Abu Dawud 730](https://sunnah.com/abudawud:730) dan [Abu Dawud 967](https://sunnah.com/abudawud:967). |
| Tasyahud awal | Anak duduk iftirasy, bertumpu di atas kaki kiri sambil menegakkan kaki kanan. Lihat [Al-Bukhari 827](https://sunnah.com/bukhari:827) dan [Al-Bukhari 828](https://sunnah.com/bukhari:828). |
| Tasyahud akhir shalat tiga dan empat rakaat | Pada contoh tawarruk, kaki kiri bergeser ke bawah betis kanan dan panggul kiri turun ke sajadah. Kaki kanan tetap tegak. Lihat [Al-Bukhari 828](https://sunnah.com/bukhari:828) dan [Abu Dawud 963](https://sunnah.com/abudawud:963). |

Untuk Subuh, buka **Pendamping → Contoh tasyahud akhir Subuh**. Pilih **Iftirasy** (bawaan aplikasi) atau **Tawarruk** bersama guru. Terdapat [perbedaan pendapat dalam menerapkan riwayat pada shalat dua rakaat](https://rumaysho.com/1259-cara-duduk-tasyahud-iftirosy-atau-tawarruk.html). Pilihan tersimpan di perangkat dan digunakan sampai salam. Urutan bacaan dan contoh shalat lain tetap sama.

## Kelas dan catatan

Buka **Pendamping** lalu **Buka mode kelas**. Gunakan panah kiri dan kanan untuk berganti langkah, spasi untuk menjeda demonstrasi atau menjalankannya lagi, serta Esc untuk keluar dari layar penuh. Saat fokus keyboard ada di tombol, spasi mengaktifkan tombol itu. Layar penuh bergantung pada dukungan peramban.

Mode kelas mengaktifkan Lihat dan Perangkat bersama. Pengaturan itu tetap aktif setelah keluar dari layar penuh. Nonaktifkan Perangkat bersama di Pendamping untuk melanjutkan penyimpanan progres pribadi. Catatan gerak dan hafalan tersimpan terpisah di peramban, masing-masing untuk wudhu dan shalat. Isilah tanpa nama atau identitas anak. Data tidak ikut ketika file disalin. Penyimpanan dapat terbatas dalam mode privat atau saat membuka file langsung.

## Status materi

Versi ini untuk dicoba bersama pendamping. Guru Al-Qur’an dan penelaah fikih masih perlu memeriksa teks, arti, bacaan, gerakan, dan urutan sebelum digunakan secara luas. Lihat [lembar pemeriksaan](TELAAH.md). Belum dilakukan uji bersama anak atau pengukuran kinerja pada Android fisik. Gerak membasuh, jari, pakaian dan tumpuan merupakan ilustrasi dengan model tiga dimensi. Posisi matahari, warna langit dan arah sajadah tidak menghitung waktu shalat atau arah kiblat lokasi pengguna.

Rujukan kerja tersedia di bagian Pendamping dan di tiap kartu. Kartu takbir merujuk [Abu Dawud 857](https://sunnah.com/abudawud:857) dan dzikir seusai salam merujuk [Muslim 591](https://sunnah.com/muslim:591). Terjemahan Indonesia ditulis sebagai bantuan memahami makna.

## Berkas produksi

- **Langkah Ibadahku.html** adalah versi portabel satu file.
- **dist/** memuat PWA. Salin isinya ke akar situs HTTPS yang mengarahkan rute aplikasi ke index.html. Untuk menyimpan paket di peramban, buka Pendamping lalu Unduh paket. File HTML portabel sudah memuat seluruh paket.
- **produksi/blender/Langkah Ibadahku.blend** memuat 63 adegan. **Shalat** berisi 176 klip, termasuk penanda **Telapak kanan di paha kanan**, **Telapak kanan di atas lutut kanan**, **Telapak kanan kembali menumpu**, **Tangan kiri memegang lutut**, **Tangan kiri melepas lutut**, **Telapak kiri kembali menumpu**, **Mulai doa di paha**, **Tekuk sedikit telunjuk di paha**, **Ulangi doa di paha**, **Telunjuk di antara dua sujud di paha**, **Telunjuk di antara dua sujud di lutut**, **Kedua telapak di paha**, **Kedua telapak di lutut**, **Tangan kanan di paha saat iftirasy**, **Tangan kanan di lutut saat tawarruk**, **Tangan kiri di atas paha saat iftirasy**, **Pegang lutut kiri saat tawarruk**, **Lingkaran ibu jari dan jari tengah**, **Genggam selain telunjuk** dan **Genggaman saat tawarruk**. **Wudhu** memiliki penanda **Sela jari tangan** dan empat penanda untuk tiap kaki. **Salam-serambi** berisi sapaan.
- Ada 60 adegan Isya dengan 32 langkah per adegan. Bandingkan **Isya-Antara-Kanan-Paha-Kiri-Terbuka** dan **Isya-Tangan-di-Lutut** untuk melihat letak tangan kanan saat tangan kiri tetap terbuka di lutut. **Isya-Isyarat-Doa-Lingkaran-Kanan-Paha-Kiri-Terbuka** menambahkan lingkaran dan isyarat saat berdoa pada contoh pertama. Untuk membandingkan posisi tangan kiri, gunakan tiga adegan **Isya-Antara-Kiri** dan tiga adegan **Isya-Isyarat-Doa-Lingkaran-Kiri**. Akhiran **Paha-Lutut**, **Pegang-Paha** atau **Pegang-Lutut** menyebut posisi kiri lebih dulu, lalu letak kanan. **Latihan-Isya** memakai pilihan bawaan. Adegan **Isya-Telunjuk-Antara-Paha** dan **Isya-Telunjuk-Antara-Lutut** menampilkan satu isyarat saat duduk di antara dua sujud. **Isya-Isyarat-Doa-Paha** dan **Isya-Isyarat-Doa-Lutut** menambahkan gerakan kecil saat mengulang doa. Empat adegan lain dengan kata **Lingkaran** memakai ibu jari dan jari tengah yang bertemu saat telunjuk diam atau bergerak. Dalam **Isya-Tangan-di-Lutut**, kedua telapak terletak di lutut saat duduk di antara dua sujud pada keempat rakaat. Enam belas adegan memadukan cara turun, bangkit, tinggi tangan dan posisi i’tidal. Tujuh adegan melengkapi contoh telunjuk dengan lingkaran dan delapan memakai genggaman. Dua belas adegan lain membandingkan letak tangan dengan akhiran **Lutut-Kiri**, **Lutut-Kanan** atau **Dua-Lutut**. Bandingkan **Latihan-Isya** dengan **Isya-Awal-Diam-Sebelum-Lutut-Kanan**. Tekan spasi untuk memutar.
- [Video telunjuk di antara dua sujud](tes/hasil/Telunjuk-Antara-Dua-Sujud.mp4) memperlihatkan perbedaan saat berdoa dan saat bersiap sujud kedua.
- [Video kedua tangan di antara dua sujud](tes/hasil/Tangan-Antara-Dua-Sujud.mp4) memperlihatkan cara meletakkan tangan dan mengangkatnya kembali untuk sujud kedua.
- [Video letak tangan kanan](tes/hasil/Letak-Tangan-Kanan-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Letak-Tangan-Kanan-Tasyahud.png) menunjukkan tumpuan di paha kanan dan di lutut kanan dari samping dan atas.
- [Video tangan kiri](tes/hasil/Tangan-Kiri-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Tangan-Kiri-Tasyahud.png) menampilkan kedua posisi saat duduk iftirasy dan tawarruk.
- [Video dua bentuk tangan kanan](tes/hasil/Tangan-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Tangan-Tasyahud.png) menampilkan lingkaran serta genggaman pada tasyahud awal dan akhir.
- [Video telunjuk](tes/hasil/Telunjuk-Tasyahud.mp4) dan [lembar pembanding](tes/hasil/Telunjuk-Tasyahud.png) menunjukkan tiga pilihan dan waktu menurunkan telunjuk saat menuju rakaat ketiga.
- **produksi/blender/Akhwat.blend** berisi adegan Shalat, Latihan-Isya, Wudhu, dan Salam-serambi. Dalam adegan Wudhu, gunakan penanda **Dahi**, **Pipi**, **Dagu**, **Siku kanan**, **Ganti tangan** dan **Siku kiri** untuk meninjau gerak kain. Penanda **Wudhu_usap** menampilkan simulasi berjilbab. **Wudhu_kaki** memperlihatkan anak berpakaian lengkap. Gunakan penanda **Mata kaki kanan**, **Ganti kaki**, **Mata kaki kiri** dan penanda setiap sela untuk meninjau posisi kain. Dua klip tambahan, **Wudhu_usap_detail** dan **Wudhu_kaki_detail**, menampilkan alat peraga kepala dan kaki secara terpisah.
- **produksi/blender/Ikhwan.blend** menyimpan salinan kerja model sumber dan bagian tubuh untuk dipakai aplikasi. File bapakanak.blend asli tidak diubah.
- **produksi/blender/*.glb** menyimpan versi animasi yang sudah disampel. Berkas web yang lebih kecil di public/model memakai perhitungan posisi sendi saat berjalan. Lingkungan, sudut kamera, tanda basuhan dan partikel air dibuat oleh aplikasi.
- [Video gerak ikhwan](tes/hasil/Gerak-Ikhwan.mp4) memperlihatkan cuplikan shalat dan wudhu selama 23 detik. Video tanpa suara ini dipercepat untuk pemeriksaan visual. Gunakan aplikasi untuk urutan, durasi dan pengulangan latihan.
- [Perbandingan takbir dan i’tidal](tes/hasil/Posisi-Tangan.mp4) dan [empat contoh posisi tangan](tes/hasil/Posisi-Tangan.png) memperlihatkan dua pilihan pada skala yang sama.
- [Video sela jari](tes/hasil/Sela-Jari.mp4) dan [empat gambar detail](tes/hasil/Sela-Jari.png) memperlihatkan dua sudut tangan dan kedua kaki. Putar latihan wudhu untuk melihat urutan kanan lalu kiri.
- [Video kepala dan telinga](tes/hasil/Kepala-dan-Telinga.mp4) menampilkan satu contoh lengkap selama 12 detik. Di Blender, buka adegan Wudhu dan pilih penanda Dahi, Belakang kepala, Kembali ke depan, atau Daun telinga.
- [Video perbandingan gerakan](tes/hasil/Pilihan-Gerakan.mp4) memperlihatkan kedua cara turun dan kedua cara bangkit berdampingan. Lihat [empat posisi](tes/hasil/Pilihan-Gerakan.png) dan [menu di ponsel](tes/hasil/pilihan-menu-390.png).
- [Video turun sujud dan bangkit](tes/hasil/Perpindahan-Shalat.mp4) memperlihatkan dua sujud serta cara bangkit dengan duduk istirahat dan setelah tasyahud awal. Gunakan [enam gambar tumpuan](tes/hasil/Perpindahan-Shalat.png) untuk membandingkan tahap.
- [Video tangan saat shalat](tes/hasil/Tangan-Shalat.mp4) memperlihatkan kelima gerakan selama 28 detik. [Lembar posisi](tes/hasil/Tangan-Shalat.png) memperlihatkan dua sudut tasyahud. Di Blender, adegan Shalat memiliki penanda untuk takbir, sedekap, rukuk, sujud serta telunjuk pada dua posisi duduk.
- [Video kepala dan pandangan](tes/hasil/Pandangan-Shalat.mp4) serta [enam gambar gerakan](tes/hasil/Pandangan-Shalat.png) menampilkan rukuk, sujud, kedua tasyahud dan salam. Video 36 detik diakhiri dengan salam yang dilihat dari belakang. Adegan Shalat di Blender memiliki sembilan penanda untuk meninjau arah kepala dan gerak leher.
- [Video posisi kaki](tes/hasil/Kaki-Shalat.mp4) dan [enam gambar detail](tes/hasil/Kaki-Shalat.png) memperlihatkan sujud, iftirasy dan tawarruk. Video merangkum beberapa langkah untuk membandingkan posisi. Cari penanda **Ujung jari kedua kaki**, **Duduk di atas kaki kiri**, **Kedua tumit terangkat**, **Kaki saat iftirasy**, **Kaki kiri melintas di bawah betis**, dan **Panggul kiri di sajadah** dalam adegan Shalat.
- [Posisi kopiah](tes/hasil/Perbandingan-Kopiah.png) memperlihatkan perubahan dari depan, samping, dan saat sujud. [Enam sudut pemeriksaan](tes/hasil/Kopiah.png) menampilkan bentuk terkini.
- [Logo di beranda](tes/hasil/logo-light.png), [varian gelap](tes/hasil/logo-dark.png) dan [logo tegak](tes/hasil/logo-selesai.png) memperlihatkan penerapan logo puzzle.
- **tes/hasil/pose.png** memuat lembar gambar pose. Lihat [catatan uji](PENGUJIAN.md) untuk perincian teknis.

## Proyek pengembang

Gunakan Node.js 26 dan npm. Proyek ini memakai Vite, React, TypeScript, Three.js dan penyimpanan lokal peramban. Tidak diperlukan akun atau kunci API. Jalankan perintah berikut dari folder proyek.

```sh
npm ci
npm run dev -- --port 5184
```

Jalankan uji, kemas kedua versi lalu buka pratinjau produksi.

```sh
npm test
npm run build
npm run portable
npm run preview -- --port 4184
```

Ketika server pratinjau aktif, jalankan skrip Playwright di folder tes. Skrip pose memerlukan server pengembangan pada port 5184. Skrip lain yang menguji PWA memakai pratinjau di port 4184. File portabel bisa dites tanpa server.

Data setiap langkah dan pembentuk urutan ada di src/materi.ts. Teks kartu tersimpan di src/bacaan.ts. Kedua karakter menggunakan urutan dan gerakan dasar yang sama. Untuk akhwat, `src/jilbabWudhu.ts` menyesuaikan arah siku dan pergelangan dengan ketebalan kain. Saat kedua telapak bertemu, putaran pergelangan diteruskan ke lipatan lengan. Saat berkumur dan membersihkan hidung, bahu kanan menarik bagian depan jilbab sementara tepinya turun sedikit lebih lambat. Telapak alat peraga mengikuti lintasan asli kepala dan telinga. `src/mukena.ts` menggerakkan 240 titik kendali pada mukena dengan mengikuti posisi tubuh saat ini dan sesaat sebelumnya dalam klip yang sama. Bagian leher mengikuti bahu. `src/lenganMukena.ts` menyatukan tiap lengan dengan bukaan mukena di sepanjang 80 titik jahitan. Delapan tulang per lengan mengatur arah dan lebar lipatan hingga manset. `src/kainDuduk.ts` mengatur 28 lingkar kain dari pinggang hingga kelim. Saat sujud dan duduk, rok membentang di atas kedua paha dan turun di belakang tumit. Tinggi lutut mengatur kapan kelim terangkat dari sajadah. Bentuk lipatan mengikuti kemiringan panggul, putaran pergelangan kaki kiri dan tumpuan telapak tangan. Perhitungan ini memberi hasil yang sama saat latihan dijeda, diulang, atau dibuka langsung pada tahap tertentu. Peraga kaus kaki mengikuti posisi pergelangan dan jari kaki pada tiap langkah. `src/akhwat.ts` membentuk kerudung mengikuti kontur pipi, mengatur jilbab beranda dan wudhu, serta menggerakkan rok dengan 56 tulang yang mengikuti panggul, lutut, dan pergelangan kaki. `src/contoh.ts` memilih gambar sesuai karakter untuk perangkat tanpa WebGL dan tombol pilihan gerakan.

### Gerak dan bentuk tubuh

`src/gerak.ts` menjaga panjang lengan atas, lengan bawah, paha dan betis selama peragaan. Saat turun, tumit naik mengikuti putaran kaki pada pangkal jari. Pada pilihan lutut dahulu, lutut sudah menumpu ketika telapak mulai menuju sajadah. Saat bangkit dengan duduk istirahat, tangan menumpu di dekat lutut sampai tungkai mulai mengambil alih. Saat bangkit langsung, kedua kaki tetap bertumpu pada pangkal jari dan tangan terangkat sebelum lutut. Bangkit setelah tasyahud awal memiliki urutan sendiri. Waktu peragaan di `src/isyarat.ts` dipakai oleh tombol tahap, gambar luring dan mode kurangi gerakan.

`src/bentuk.ts` mengatur bentuk dan kelenturan lengan serta celana dasar. Untuk shalat Akhwat, `src/lapisanMukena.ts` menyatukan tepi baju dalam, ban pinggang, dan kedua pangkal celana. Lengkung di lutut menyesuaikan sudut antara paha dan betis. `src/telapak.ts` mengatur jari tangan, tumit, pergelangan, dan pangkal jari kaki. `src/karakter.ts` menyatukan bagian itu dengan baju dan kepala dari model Blender. Bentuk wajah sengaja sederhana. Kain dan kulit mengikuti tulang dengan pembobotan pada permukaan model. Lipatan kain, gerak jari, kontak dengan air dan alas merupakan pendekatan visual.

`src/PilihanGerak.tsx` menyediakan pengaturan gerakan di Pendamping. Pengaturan kecepatan petunjuk ada di `src/tempo.ts`. `src/materi.ts` memilih animasi, petunjuk dan rujukan untuk tiap langkah sesuai pengaturan. Pertahankan wajah tanpa mata saat mengubah model, membuat gambar luring atau mengekspor animasi Blender.

`src/kakiWudhu.ts` mengatur tumpuan, gerak tangan dan lengkung rok ketika lutut menekuk. Pada tampilan utuh, kelingking mengikuti permukaan penutup kaki. Pada alat peraga, kelingking masuk ke sela jari. Keduanya mengikuti waktu yang sama dari `toeStroke` di `src/gerak.ts`.

`src/sela.ts` menyelaraskan tampilan dekat, petunjuk dan gambar cadangan saat membersihkan sela jari. `src/usap.ts` menyelaraskan petunjuk, sudut kamera, dan urutan gambar langkah keenam. Posisi kedua telapak dan jari mengikuti kepala selama anak menunduk. Jika model diganti, periksa ulang lekuk telinga kanan dan kiri secara terpisah. Gambar cadangan untuk langkah ini memuat tujuh posisi dari masing-masing empat sudut dan jarak kamera.

### Kopiah dan identitas visual

`src/kopiah.ts` menyesuaikan lingkar kopiah dengan ukuran kepala dan merapikan rambut di balik tepinya. Seluruh kopiah terpasang langsung pada objek kepala. Posisi dahi dan sudut kepala ketika sujud menjaga ruang di antara sulaman dan sajadah. Adegan wudhu menggunakan model tanpa kopiah.

`public/logo-terang.svg` dan `public/favicon.ico` adalah berkas dari pengguna. Jalankan `node produksi/logo.mjs` untuk menghasilkan versi gelap, logo tegak dan ikon pemasangan aplikasi dari jalur vektor SVG. Logo beranda menyesuaikan preferensi warna perangkat. Halaman selesai memakai logo tegak.

### Membangun ulang model

Dengan Blender 5.3 terpasang, gunakan perintah ini dari folder proyek. Perintah pertama hanya diperlukan bila hendak mengekspor ulang model dari berkas sumber milik pembuat. Untuk membuat animasi dan adegan Blender dari model yang sudah tersedia, mulai dari `node produksi/blender/klip.mjs`. Jalankan server pengembangan di port 5184 sebelum membuat ulang gambar.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec "$HOME/Documents/bapakanak.blend" --python-exit-code 1 --python produksi/blender/ekspor.py
node produksi/blender/klip.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python produksi/blender/pratinjau.py
node tes/pose.mjs
```

Saat mengekspor animasi shalat dan wudhu akhwat, `produksi/blender/selang.mjs` membandingkan posisi kain dan tangan di tengah tiap selang dengan lintasan lurus dari kedua ujungnya. Untuk wudhu, skrip juga mengikuti putaran lipatan jilbab, lengan dan rok dengan mengambil sampel pada permukaan kain. Skrip menambahkan kunci pada setengah atau seperempat bingkai ketika penyimpangan melebihi 0,00075 satuan model pada wudhu atau 0,0015 pada shalat. Durasi, kecepatan 24 bingkai per detik dan batas klip tetap sama.

Untuk membangun ulang karakter akhwat, gunakan model dasar yang sama dan daftar gambar ikhwan di `public/pose`. Jalankan server pengembangan di port 5184 sebelum menjalankan skrip di folder `tes`. Jika hanya lipatan tasyahud dan salam yang berubah, `node tes/akhwat-pose.mjs --tasyahud` memperbarui gambar yang terpengaruh, termasuk awal gerakan bangkit. Perintah ini memeriksa dahulu apakah nomor gambar masih sama.

```sh
node produksi/blender/klip.mjs --akhwat
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python produksi/blender/pratinjau.py -- --akhwat
node tes/akhwat-pose.mjs
node tes/akhwat-video.mjs
node tes/akhwat-video.mjs --kaki
node tes/akhwat-video.mjs --kumur
node tes/akhwat-video.mjs --basuh
node tes/akhwat-video.mjs --wudhu
node tes/akhwat-video.mjs --perpindahan
node tes/akhwat-video.mjs --bangkit
node tes/akhwat-video.mjs --lengan
node tes/akhwat-video.mjs --kelim
node tes/akhwat-video.mjs --selang
node tes/akhwat-video.mjs --tasyahud
```

Setelah mengubah aset, jalankan kembali perintah pengemasan. Ekspor setiap GLB dan file pemeriksaan akan menimpa hasil produksi sebelumnya di folder proyek.

## Asal aset

Baju, bentuk dasar kepala, telinga, rambut bagian belakang, dan senyum berasal dari model yang diberikan pengguna. Lengan, telapak, jari tangan, tungkai, kaki, bagian atas rambut, kopiah, sulaman, gerakan, dan ruangan disusun untuk aplikasi ini. Latar serambi lanskap dan potret dibuat dengan ImageGen. Latar merupakan gambar tetap, sedangkan anak dan adegan latihan dirender dalam 3D. Ambiens dan efek dibuat melalui Sound, kemudian dipotong dan diatur volumenya untuk penggunaan di aplikasi. Lisensi font dan pustaka disertakan di [LISENSI.txt](LISENSI.txt). Hak distribusi model sumber tetap mengikuti izin pemiliknya.
