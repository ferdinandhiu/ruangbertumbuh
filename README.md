# Ruang Bertumbuh

LMS kecil untuk mata kuliah **Struktur Atom** (16 pertemuan): materi, animasi, simulasi, kuis, tugas, dan rekap nilai, ditambah tab **Materi Seminar** yang terpisah dari perkuliahan dan tab **Materi BabyShark** khusus tim bimbingan (PKM, lomba, Tugas Akhir).

Daftar pertemuan, RPS, dan materi seminar terbuka untuk umum. Isi materi, kuis, tugas, dan nilai hanya bisa dibuka mahasiswa yang terdaftar.

- Situs statis (HTML/CSS/JavaScript), di-hosting gratis di GitHub Pages
- Login dan database di Supabase (paket Free)

Selama `assets/config.js` masih kosong, situs menampilkan info mata kuliah (`assets/publik.js`) dan simulasi saja; login belum aktif.

Repo ini **tidak** memuat isi materi kuliah, kunci jawaban, atau data mahasiswa. Semuanya ada di database, dilindungi Row Level Security.

## Pemasangan (sekali saja)

1. Buat akun dan proyek di [supabase.com](https://supabase.com) (pilih region Singapore).
2. Di **SQL Editor**, jalankan `supabase/schema.sql`, lalu berkas `seed.sql` privat Anda (disimpan di luar repo ini).
3. Di **Authentication**, pada penyedia **Email**: matikan **Confirm email** dan atur panjang kata sandi minimal 8.
4. Salin **Project URL** dan kunci **anon / publishable** ke `assets/config.js`. Jangan pernah memakai kunci `service_role` / `secret`.
5. Di GitHub: **Settings → Pages → Deploy from a branch → main / (root)**.
6. Buka situs, pilih **Aktivasi akun**, masuk sebagai dosen memakai NIP dan kode aktivasi yang ditampilkan di akhir `seed.sql`.

## Pemakaian dosen

- **Rekap Dosen → Peserta**: tambahkan mahasiswa (`NIM;Nama`), lalu bagikan kode aktivasi secara pribadi.
- Buka/tutup pertemuan, isi UTS/UAS/kehadiran, nilai tugas, unduh rekap CSV.
- Lupa kata sandi: **Reset akun**, lalu beri kode aktivasi baru. Nilai tidak hilang.
- **Materi seminar**: tambahkan dari **Rekap Dosen → Materi seminar** (judul, acara, audiens, durasi, tautan). Tampil untuk umum; taruh berkas di Google Drive atau Canva lalu tempel tautannya.
- **Tim BabyShark**: tambahkan anggota (`NIM;Nama`) atau centang kolom BabyShark, lalu isi materinya di **Rekap Dosen → Materi BabyShark**. Anggota yang bukan peserta kuliah tidak bisa membuka materi kuliah.
- Menambah materi kuliah: isi tabel `meeting_content`, `questions`, `answer_keys` (urutan soal mulai dari 1), lalu buka pertemuannya.

## Rumus nilai

Tugas & kuis = rata-rata dari (rata-rata nilai kuis terbaik) dan (rata-rata nilai tugas), dihitung atas pertemuan yang sudah dibuka. Bobot akhir diatur di tabel `course`. Batas huruf mutu ada di `assets/app.js`; sesuaikan dengan pedoman akademik.

## Batasan paket gratis

- Proyek Supabase Free dijeda bila sepi selama sekitar 1 minggu; lanjutkan lewat dashboard.
- Tidak ada backup otomatis: unduh rekap CSV secara berkala.
- Batas saat ini: database 500 MB, 50.000 pengguna aktif per bulan.
