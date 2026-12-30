# Ruang Bertumbuh

LMS kecil untuk mata kuliah **Struktur Atom** (16 pertemuan): materi, animasi, simulasi, kuis, tugas, dan rekap nilai, ditambah tab **Materi Seminar** yang terpisah dari perkuliahan dan tab **Materi BabyShark** khusus tim bimbingan (PKM, lomba, Tugas Akhir).

Daftar pertemuan, RPS, dan materi seminar terbuka untuk umum. Isi materi, kuis, tugas, dan nilai hanya bisa dibuka mahasiswa yang terdaftar.

- Situs statis (HTML/CSS/JavaScript), di-hosting gratis di GitHub Pages
- Login, materi, dan nilai di Google Sheets milik dosen, lewat Google Apps Script

Selama `assets/config.js` masih kosong, situs menampilkan info mata kuliah (`assets/publik.js`) dan simulasi saja; login belum aktif.

Repo ini **tidak** memuat isi materi kuliah, kunci jawaban, atau data mahasiswa. Semuanya ada di spreadsheet privat dosen; hanya skrip Apps Script yang membacanya untuk web.

## Pemasangan (sekali saja)

1. Dengan akun Google pribadi, buka [sheets.new](https://sheets.new) dan beri nama, misalnya "Data Ruang Bertumbuh".
2. Pilih **Ekstensi → Apps Script**. Hapus isi yang ada, tempel `google-apps-script/Kode.gs` (atau berkas privat `KodeLengkap.gs` yang sudah berisi materi), lalu simpan.
3. Pilih fungsi `pasang`, tekan **Jalankan**, dan setujui izinnya. Peringatan "belum diverifikasi" muncul karena skrip ini milik Anda sendiri. Kode aktivasi dosen muncul di log.
4. **Deploy → New deployment → Web app**, dengan **Execute as: Me** dan **Who has access: Anyone**. Salin alamat yang berakhiran `/exec`.
5. Tempel alamat itu di `assets/config.js`.
6. Di GitHub: **Settings → Pages → Deploy from a branch → main / (root)**.
7. Buka situs, pilih **Masuk → Dosen: aktivasi pertama kali**, masukkan NIP, kode aktivasi, dan password baru.

Jangan membagikan spreadsheet kepada mahasiswa.

Memperbarui skrip: tempel kode baru, simpan, lalu **Deploy → Manage deployments → ikon pensil → New version → Deploy**. Alamatnya tetap.

## Matematika Lanjut

Halaman Matematika Lanjut (MPK 1006) memuat RPS, bacaan Erich Steiner edisi kedua, dan lima simulasi publik. Setelah paket data kelas dipasang pada Apps Script, daftar peserta, kuis, tugas, dan nilai kelas tersedia di menu **Rekap Dosen**. Akses mahasiswa memakai akun Ruang Bertumbuh dengan keanggotaan Matematika Lanjut. Paket materi, soal, dan kunci kuis disimpan di luar repositori publik.

## Akun mahasiswa dan kartu login

- Di **Rekap Dosen**, unggah CSV berisi NIM dan Nama, lalu aktifkan. Akun baru berlaku 5 bulan sejak hari itu.
- Cetak kartu login, satu halaman per mahasiswa, atau satu kartu saja untuk dikirim satu per satu.
- Perpanjang: centang mahasiswa, pilih tanggal, tekan **Perpanjang**.
- Password kartu tersimpan di spreadsheet dosen supaya kartu bisa dicetak ulang. Jangan bagikan spreadsheet itu.

## Pemakaian dosen

- Buka/tutup pertemuan, isi UTS/UAS/kehadiran, nilai tugas, unduh rekap CSV.
- Mahasiswa lupa password: **Ganti password**, lalu cetak kartu baru. Nilai tidak hilang.
- **Materi seminar**: tambahkan dari **Rekap Dosen → Materi seminar** (judul, acara, audiens, durasi, tautan). Tampil untuk umum; taruh berkas di Google Drive atau Canva lalu tempel tautannya.
- **Tim BabyShark**: tambahkan anggota (`NIM;Nama`) atau centang kolom BabyShark, lalu isi materinya di **Rekap Dosen → Materi BabyShark**. Anggota yang bukan peserta kuliah tidak bisa membuka materi kuliah.
- Menambah materi kuliah: isi lembar `Materi` dan `Soal` (kolom `opsi` berupa daftar seperti `["A","B"]`; `benar` dihitung dari 0), lalu buka pertemuannya.

## Rumus nilai

Tugas & kuis = rata-rata dari (rata-rata nilai kuis terbaik) dan (rata-rata nilai tugas), dihitung atas pertemuan yang sudah dibuka. Bobot akhir diatur di lembar `Matkul`. Batas huruf mutu ada di `assets/app.js`; sesuaikan dengan pedoman akademik.

## Batasan

- Apps Script melayani sekitar 30 permintaan bersamaan, dan tiap permintaan butuh beberapa saat.
- Unduh rekap CSV secara berkala sebagai cadangan.
- Lupa password dosen: jalankan `resetSandiDosen` di Apps Script.
