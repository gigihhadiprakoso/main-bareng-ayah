# Main Bareng Ayah

Game web untuk bermain bersama anak usia 1–2 tahun, dengan instruksi Bahasa Indonesia dan sesi 3 atau 5 menit. Kamera perangkat dapat mengenali gerakan sederhana dan menampilkan tracing bagian tubuh sesuai aktivitas. Orang tua juga dapat menjalankan semua aktivitas tanpa kamera.

## Fitur

- Dua kategori dengan total 16 aktivitas.
- Preview kamera memenuhi layar, dengan instruksi di atas dan kontrol di bagian bawah.
- Tracing mata, mulut, hidung, area telinga/pipi, kepala, serta bagian tubuh sesuai instruksi.
- Tombol ulangi suara, **Lewati**, dan **Sudah mencoba** pada setiap aktivitas.
- Urutan aktivitas diacak setiap sesi dan berulang sampai waktu selesai.
- Ajakan melanjutkan permainan tanpa layar setelah sesi berakhir.
- PWA dengan service worker untuk menyimpan aset aplikasi dan cache model kamera.

## Aktivitas

| Kategori | Aktivitas |
| --- | --- |
| Kenali Tubuhku | Sekitar mata, telinga, hidung, mulut, pipi, kepala, pundak, lutut, dan kaki |
| Gerak Bersama | Angkat kedua tangan, rentangkan tangan seperti pesawat, angkat satu tangan, satukan tangan seperti akan bertepuk, peluk diri, tangan di dada, dan lambaikan tangan |

Gerak Bersama hanya memakai tubuh bagian atas. Aktivitas lutut dan kaki tetap tersedia di Kenali Tubuhku dan membutuhkan posisi kamera yang lebih jauh.

## Tech stack

| Bagian | Teknologi |
| --- | --- |
| Antarmuka | React 19, TypeScript, CSS |
| Development server dan build | Vite 7 |
| Kamera | MediaDevices API (`getUserMedia`) |
| Deteksi | MediaPipe Tasks Vision: Pose, Face, dan Hand Landmarker |
| Tracing | Canvas 2D |
| Narasi | Web Audio API untuk klip lokal dan Web Speech API sebagai cadangan |
| PWA dan cache | `vite-plugin-pwa`, Workbox |
| Preferensi suara | `localStorage` |

Aplikasi tidak memerlukan backend, database, file `.env`, atau API key. Game menyertakan 23 klip MP3 narator perempuan berbahasa Indonesia (suara B dari preview), dibuat dengan Sound. Instruksi dan respons diputar dari aset game. Jika klip gagal dimuat atau diputar, game mencoba suara bahasa Indonesia dari perangkat.

### Mengganti suara narator

Simpan satu rekaman per kalimat di `src/audio/` dalam format WAV, MP3, atau M4A. Gunakan nama dari `src/data/narration.ts`, misalnya `nose.mp3`, `hands_up.mp3`, atau `great.mp3`. Pilih satu format per nama. Naskah ini mencakup 16 instruksi, tiga pujian, respons untuk kedua tombol manual, bantuan, dan penutup. Teks singkat di layar diatur terpisah di `src/data/activities.ts`.

Untuk menyiapkan naskah rekaman dengan arahan gaya bicara, gunakan Node.js 22.12+ dan jalankan perintah berikut.

```bash
npm run --silent narration
npm run --silent narration -- nose great arms_wide
```

Perintah pertama hanya menyertakan nama klip yang belum ada di `src/audio/`. Jika teks atau gaya berubah, sebutkan nama klip seperti pada perintah kedua. Skrip menghasilkan JSON lokal tanpa memanggil API. Gunakan `caption`, `transcript`, dan `seconds` bersama profil B di Sound. Arahan di dalam kurung siku mengatur cara membawakan kalimat. Sesuaikan arahan dan durasi di `scripts/narration.mjs`. Dengarkan hasilnya, periksa pelafalan dan batas tiap kalimat, lalu simpan klip terpisah. Teks untuk suara cadangan tetap bebas dari arahan.

Setelah mengganti rekaman, jalankan ulang server pengembangan atau buat ulang build produksi. PWA menyimpan rekaman untuk pemutaran offline. Web Audio menyimpan hasil dekode selama halaman terbuka. Jika Web Audio tidak bisa memutar klip, game mencoba elemen audio HTML sebelum menggunakan suara perangkat. Permainan dan build tidak memanggil API pembuatan suara.

Deteksi kamera langsung menampilkan pujian di layar. Narator menunggu instruksi selesai sebelum mengucapkan pujian. Tombol ulangi memulai kembali waktu tunggu bantuan selama 15 detik setelah rekaman selesai. Tombol manual tetap bisa memotong instruksi.

## Prasyarat

- Node.js 22.12 atau lebih baru. Vite yang terpasang juga mendukung Node.js 20.19 ke atas pada seri 20.
- npm.
- Browser dengan dukungan kamera dan WebGL untuk mode deteksi.
- Koneksi internet untuk memasang dependensi dan memuat model kamera pertama kali.

Kamera bersifat opsional. Mulai pengujian di Chrome desktop; kompatibilitas kamera, suara, dan PWA perlu diperiksa pada perangkat tujuan.

## Menjalankan di komputer

```bash
cd /Users/sevima-099/Working/www/main-bareng-ayah
npm ci
npm run dev
```

Buka alamat yang ditampilkan Vite, biasanya `http://localhost:5173`. Izinkan kamera ketika memilih **Mulai dengan kamera**. Tekan `Ctrl+C` di Terminal untuk menghentikan server.

Jika lokasi proyek berbeda, sesuaikan perintah `cd`. `npm ci` memasang versi dependensi dari `package-lock.json`.

### Mengakses dari ponsel dalam Wi-Fi yang sama

```bash
npm run dev -- --host 0.0.0.0
```

Buka alamat **Network** yang ditampilkan Vite dari ponsel. Komputer dan ponsel harus berada pada jaringan yang sama, dan firewall komputer harus mengizinkan port tersebut.

Alamat HTTP jaringan lokal seperti `http://192.168.1.10:5173` dapat dipakai untuk mencoba mode tanpa kamera. Akses kamera membutuhkan HTTPS atau `localhost`; `localhost` di ponsel menunjuk ke ponsel itu sendiri. Untuk mencoba kamera dari ponsel, gunakan hosting HTTPS atau server lokal HTTPS dengan sertifikat yang dipercaya perangkat.

## Cara bermain

1. Tekan **Mulai bermain**, lalu pilih durasi 3 atau 5 menit.
2. Pilih **Kenali Tubuhku** atau **Gerak Bersama**.
3. Pilih bermain dengan kamera atau tanpa kamera. Setelah akses kamera diizinkan, gambar muncul sambil game menyiapkan deteksi gerakan.
4. Ikuti instruksi bersama anak. Saat deteksi berhasil, game melanjutkan aktivitas secara otomatis.
5. Gunakan **Lewati** atau **Sudah mencoba** untuk melanjutkan secara manual. Keduanya tetap tersedia dalam mode kamera.
6. Saat waktu habis, ikuti ajakan bermain tanpa layar. Untuk kembali lebih awal, tekan nama aplikasi di bagian atas.

Setelah sekitar 15 detik pada satu aktivitas, game memberi ajakan agar ayah memperagakan gerakan. Tidak ada skor atau hukuman bila anak belum mengikuti.

## Build produksi

```bash
npm run build
```

Perintah ini memeriksa TypeScript dan menghasilkan folder `dist/`. Untuk memeriksa hasil build secara lokal:

```bash
npm run preview
```

Buka alamat yang ditampilkan, biasanya `http://localhost:4173`. Service worker PWA digunakan pada build produksi; `npm run dev` tidak mengaktifkannya dengan konfigurasi saat ini.

Untuk deploy, gunakan static hosting HTTPS dengan build command `npm run build` dan output directory `dist`. Konfigurasi saat ini mengasumsikan aplikasi berada pada root domain. Jika dipasang di subfolder, sesuaikan `base` Vite dan path pada manifest terlebih dahulu.

Pada browser yang mendukung, pilih **Install app** atau **Tambahkan ke Layar Utama**. Pemasangan PWA bersifat opsional; game tetap bisa dibuka dari browser.

## Privasi dan penggunaan offline

- Video kamera hanya diproses di browser perangkat dan tidak direkam atau dikirim ke server.
- Tidak ada akun, database, iklan, atau analitik pihak ketiga.
- Mikrofon tidak diminta. Preferensi suara tersimpan dengan key `main-ayah-sound` di `localStorage`.
- Runtime WASM MediaPipe dimuat dari server game. Saat kamera pertama kali dimulai, aplikasi mengunduh model dari Google Cloud Storage tanpa mengirim gambar kamera.
- Build produksi menyimpan aset aplikasi melalui service worker. Model dan runtime memakai cache saat berhasil dimuat di bawah kendali service worker; jangan menganggap semuanya tersedia offline hanya karena beranda sudah terbuka.
- Untuk memeriksa offline, buka build produksi saat online, muat ulang setelah service worker aktif, mulai mode kamera sampai siap, lalu coba lagi tanpa jaringan. Cache dapat hilang ketika data situs dibersihkan atau browser membebaskan penyimpanan.
- Rekaman diputar dari aset aplikasi. Saat memakai suara cadangan, sebagian perangkat mengirim teks ke penyedia suara dan memerlukan koneksi internet.
- Jika akses kamera ditolak, periksa izin lalu coba lagi atau pilih **Main tanpa kamera**. Jika hanya deteksi yang gagal, preview tetap aktif dan kedua tombol manual bisa digunakan.

## Cara kerja dan batasan deteksi

`useCameraMotion` memuat model wajah, tangan, dan pose. Selama bermain, aplikasi memilih pemeriksaan sesuai target dan membandingkan posisi landmark pada beberapa frame berturut-turut. Frame diproses di thread utama dengan jarak pemeriksaan minimal sekitar 90 milidetik; perangkat lambat dapat menghasilkan frame rate lebih rendah.

Untuk sentuhan tubuh, aplikasi memakai ujung jari dan kedekatannya dengan target. Ini adalah perkiraan dari gambar kamera, bukan bukti kontak fisik. Aktivitas sekitar mata memakai landmark mata dan dapat mempertahankan posisi wajah terakhir hingga 450 milidetik saat wajah tertutup tangan.

Batasan versi saat ini:

- Model dapat menghasilkan dua wajah atau pose untuk tracing, tetapi pemeriksaan keberhasilan masih menggunakan wajah/pose pertama. Belum ada pelacakan identitas atau validasi gerakan masing-masing pemain.
- Tracing telinga dan pipi berupa area perkiraan dari batas wajah; kepala memakai kontur wajah.
- Aktivitas tepuk tangan mendeteksi tangan berdekatan, bukan menghitung tepukan atau mendengar bunyinya.
- Tangan yang menutupi wajah, pencahayaan kurang, dan bagian tubuh di luar frame dapat membuat deteksi gagal atau keliru.

## Struktur proyek

```text
main-bareng-ayah/
├── public/icon.svg             # Ikon aplikasi
├── src/
│   ├── App.tsx                 # Alur layar, timer, dan kontrol aktivitas
│   ├── FaceTrace.tsx           # Tracing wajah dan tubuh pada canvas
│   ├── audio/                  # 23 klip MP3 narator perempuan
│   ├── data/activities.ts      # Konten kedua kategori
│   ├── data/narration.ts       # Naskah lisan dan nama klip
│   ├── hooks/useCameraMotion.ts # Kamera dan pemeriksaan gerakan
│   ├── hooks/useSpeech.ts      # Pemutaran rekaman dan suara cadangan
│   ├── types.ts                # Tipe aktivitas, target, dan status kamera
│   ├── styles.css              # Layout dan tampilan
│   └── main.tsx                # Entry point dan registrasi service worker
├── index.html
├── package.json
├── package-lock.json
└── vite.config.ts              # Build, manifest, dan aturan cache
```

Untuk mengubah instruksi, edit `src/data/activities.ts`. Untuk gerakan baru, tambahkan target di `src/types.ts`, aturan deteksi di `src/hooks/useCameraMotion.ts`, dan tracing yang sesuai di `src/FaceTrace.tsx`.

## Pemeriksaan perubahan

Jalankan `npm run build` setelah mengubah kode. Proyek saat ini belum menyediakan script unit test atau pengujian browser otomatis.

Untuk pengujian manual, coba kedua kategori tanpa kamera, tombol ulangi/lewati/sudah mencoba, akhir timer, izin kamera ditolak, tracing saat kamera aktif, dan suara pada perangkat tujuan. Periksa mode offline melalui build produksi.

## Pemecahan masalah

| Masalah | Langkah pemeriksaan |
| --- | --- |
| `npm` tidak ditemukan atau versi Node ditolak | Pasang Node.js yang memenuhi prasyarat, lalu buka ulang Terminal. |
| Port 5173 sudah dipakai | Gunakan URL yang ditampilkan Vite atau jalankan `npm run dev -- --port 5174`. |
| Kamera tidak menyala | Periksa izin situs dan sistem operasi, gunakan localhost/HTTPS, lalu tutup aplikasi lain yang memakai kamera. |
| Gambar terlihat tetapi deteksi tidak aktif | Pastikan Google Cloud Storage dapat diakses dan akselerasi grafis browser aktif. Kembali ke beranda dan mulai lagi untuk mencoba ulang. |
| Gerakan sulit terbaca | Tambahkan pencahayaan dan pastikan tangan serta target tubuh masuk frame. Gunakan tombol manual jika diperlukan. |
| Suara tidak keluar atau terdengar kaku | Aktifkan suara di beranda, periksa volume, tekan ulangi instruksi, dan periksa ketersediaan voice Bahasa Indonesia pada perangkat. |
| Versi lama masih muncul setelah deploy | Tutup lalu buka kembali aplikasi. Jika masih sama, hapus service worker/cache situs melalui pengaturan browser; aset offline perlu diunduh ulang. |

## Catatan penggunaan

- Letakkan tablet/ponsel di penyangga stabil, di luar area gerak anak.
- Dampingi anak sepanjang sesi dan gunakan durasi 3–5 menit.
- Instruksi area mata selalu berarti menyentuh bagian di sekeliling mata dengan lembut, tidak menekan bola mata.
