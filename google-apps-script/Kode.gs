// Ruang Bertumbuh: server di Google Apps Script, data di Google Sheets milik dosen.
// Aman untuk repo publik: tidak memuat materi, kunci jawaban, atau data mahasiswa.

/** @OnlyCurrentDoc  izin skrip dibatasi hanya untuk spreadsheet ini */

const KOLOM = {
  // kode = password di kartu login (mahasiswa) atau kode aktivasi (dosen); sampai = masa aktif
  Peserta: ['nim','nama','role','matkul','babyshark','kode','salt','sandi','sampai','kk','ml'],
  Matkul: ['kunci','nilai'],
  Pertemuan: ['nomor','judul','ringkasan','tag','tingkat','menit','published','sim'],
  Materi: ['nomor','konten','tugas','slide'],
  Soal: ['nomor','urutan','teks','opsi','benar','pembahasan'],
  Percobaan: ['nim','nomor','skor','waktu'],
  Tugas: ['nim','nomor','isi','nilai','waktu'],
  Nilai: ['nim','uts','uas','kehadiran','mk'],
  Seminar: ['id','judul','ringkasan','acara','audiens','durasi','tautan'],
  BabyShark: ['id','kategori','judul','ringkasan','tautan']
};

// ---------- spreadsheet ----------
function buku() { return SpreadsheetApp.getActiveSpreadsheet(); }
function lembar(nama) { return buku().getSheetByName(nama); }
function baca(nama) {
  return lembar(nama).getDataRange().getValues().slice(1)
    .map((r, i) => Object.assign({ _baris: i + 2 }, ...KOLOM[nama].map((k, j) => ({ [k]: r[j] }))))
    .filter(o => o[KOLOM[nama][0]] !== '');
}
// Teks selalu disimpan sebagai teks: NIM panjang tidak dibulatkan, dan isian tidak pernah jadi rumus.
function sel(v) { return typeof v === 'string' ? (v === '' ? '' : "'" + v) : (v === null || v === undefined ? '' : v); }
function larik(nama, o) { return KOLOM[nama].map(k => sel(o[k])); }
function tambah(nama, o) { lembar(nama).appendRow(larik(nama, o)); }
function ubah(nama, o) { lembar(nama).getRange(o._baris, 1, 1, KOLOM[nama].length).setValues([larik(nama, o)]); }
function hapus(nama, cocok) {
  const semua = baca(nama), sisa = semua.filter(o => !cocok(o));
  if (sisa.length === semua.length) return;
  const s = lembar(nama);
  s.getRange(2, 1, s.getLastRow() - 1, KOLOM[nama].length).clearContent();
  if (sisa.length) s.getRange(2, 1, sisa.length, KOLOM[nama].length).setValues(sisa.map(o => larik(nama, o)));
}

// ---------- akun ----------
function salah(pesan, kode) { const e = new Error(pesan); e.tampil = true; e.kode = kode; return e; }
function acak() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function kodeBaru() { return acak().slice(0, 10).toUpperCase(); }
function tanda(teks) {
  const k = PropertiesService.getScriptProperties().getProperty('RAHASIA');
  if (!k) throw salah('Server belum dipasang. Jalankan fungsi pasang di Apps Script.');
  return Utilities.computeHmacSha256Signature(teks, k, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}
function sandiAcak(sandi, salt) { let h = salt + sandi; for (let i = 0; i < 200; i++) h = tanda(salt + h); return h; }
const bersihNim = v => String(v === undefined ? '' : v).trim().toUpperCase().slice(0, 40);
function orang(nim) { return baca('Peserta').find(p => bersihNim(p.nim) === nim); }
const ya = v => v === true || String(v).toLowerCase() === 'true';
// ---------- masa aktif ----------
const LAMA_BULAN = 5;
const hariIni = () => Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
const tanggal = v => v instanceof Date ? Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd') : String(v || '');
function tambahBulan(t, n) {
  const [y, m, d] = t.split('-').map(Number), akhir = new Date(Date.UTC(y, m + n, 0));
  akhir.setUTCDate(Math.min(d, akhir.getUTCDate()));
  return akhir.toISOString().slice(0, 10);
}
const masihAktif = p => p.role === 'dosen' || tanggal(p.sampai) >= hariIni();
const HABIS = 'Masa aktif akun sudah berakhir. Hubungi dosen untuk memperpanjang.';
// password kartu: 8 huruf kecil dan angka, tanpa karakter yang mirip (l, o, 0, 1, i)
function sandiKartu() {
  const huruf = 'abcdefghjkmnpqrstuvwxyz23456789', h = tanda(acak());
  return [0,1,2,3,4,5,6,7].map(i => huruf[parseInt(h.substr(i * 2, 2), 16) % huruf.length]).join('');
}
function pasangSandi(p, sandi) { p.salt = acak().slice(0, 32); p.sandi = sandiAcak(sandi, p.salt); }
function profil(p) { return { nim: bersihNim(p.nim), nama: p.nama, role: p.role === 'dosen' ? 'dosen' : 'mahasiswa', matkul: ya(p.matkul), kk: p.role === 'dosen' || ya(p.kk), ml: p.role === 'dosen' || ya(p.ml), babyshark: ya(p.babyshark), sampai: p.role === 'dosen' ? '' : tanggal(p.sampai) }; }
function buatToken(p) {
  const isi = [bersihNim(p.nim), Date.now() + 7 * 864e5, String(p.salt).slice(0, 8)].join('|');
  return isi + '|' + tanda(isi);
}
function pemilik(token) {
  const b = String(token || '').split('|');
  if (b.length === 4 && b[3] === tanda(b.slice(0, 3).join('|')) && +b[1] > Date.now()) {
    const p = orang(b[0]);
    if (p && p.sandi && String(p.salt).slice(0, 8) === b[2]) { if (!masihAktif(p)) throw salah(HABIS, 'SESI'); return profil(p); }
  }
  throw salah('Sesi habis. Silakan masuk lagi.', 'SESI');
}
// maksimal 5 percobaan gagal per NIM dalam 15 menit; dihitung sebelum diperiksa, dihapus kalau berhasil
function hitungCoba(nim) {
  const c = CacheService.getScriptCache(), n = +c.get('gagal:' + nim) || 0;
  if (n >= 5) throw salah('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  c.put('gagal:' + nim, String(n + 1), 900);
}
const lolos = nim => CacheService.getScriptCache().remove('gagal:' + nim);

// ---------- isi ----------
function matkul() {
  const o = {};
  baca('Matkul').forEach(r => o[r.kunci] = r.nilai);
  ['sks','bobot_tugas','bobot_uts','bobot_uas','bobot_hadir'].forEach(k => o[k] = Number(o[k]));
  return o;
}
function pertemuan() {
  return baca('Pertemuan').map(m => ({ nomor: +m.nomor, judul: String(m.judul), ringkasan: String(m.ringkasan),
    tag: String(m.tag).split(',').map(t => t.trim()).filter(Boolean), tingkat: String(m.tingkat), menit: +m.menit || 100,
    published: ya(m.published), sim: String(m.sim) || null })).sort((a, b) => a.nomor - b.nomor);
}
const tanpaBaris = o => { const x = Object.assign({}, o); delete x._baris; return x; };
function soal(n) { return baca('Soal').filter(q => +q.nomor === n).sort((a, b) => a.urutan - b.urutan); }
// Pertemuan 1–16 untuk Struktur Atom, 101–116 untuk Kimia Kuantum,
// dan 201–216 untuk Matematika Lanjut.
const ikut = (u, n) => n > 200 ? u.ml : n > 100 ? u.kk : u.matkul;
function bolehKuliah(u, n) {
  if (u.role === 'dosen') return;
  if (!ikut(u, n)) throw salah('Akunmu belum terdaftar di mata kuliah ini.');
  if (!pertemuan().some(m => m.nomor === n && m.published)) throw salah('Pertemuan ini belum dibuka.');
}
function pelajar(u, n) { bolehKuliah(u, n); if (!ikut(u, n) || !pertemuan().some(m => m.nomor === n && m.published)) throw salah('Tidak diizinkan.'); }
const angka = v => v === '' || v === null || v === undefined ? null : Number(v);
function skor100(v) { const x = angka(v); if (x !== null && !(x >= 0 && x <= 100)) throw salah('Nilai harus antara 0 dan 100.'); return x; }
const teks = (v, maks) => String(v === null || v === undefined ? '' : v).trim().slice(0, maks);
function tautan(v) { const t = teks(v, 500); if (t && !/^https?:\/\//i.test(t)) throw salah('Tautan harus diawali https://'); return t; }
function data(nim) {
  const saya = r => nim === null || bersihNim(r.nim) === nim;
  return {
    attempts: baca('Percobaan').filter(saya).map(a => ({ nim: bersihNim(a.nim), nomor: +a.nomor, skor: +a.skor })),
    submissions: baca('Tugas').filter(saya).map(s => ({ nim: bersihNim(s.nim), nomor: +s.nomor, isi: String(s.isi), nilai: angka(s.nilai) })),
    scores: baca('Nilai').filter(saya).map(s => ({ nim: bersihNim(s.nim), uts: angka(s.uts), uas: angka(s.uas), kehadiran: angka(s.kehadiran), mk: String(s.mk || 'sa') }))
  };
}

// ---------- aksi yang boleh dipanggil dari web ----------
const UMUM = {
  publik: () => {
    const sa = matkul();
    const courses = [];
    ['kk', 'ml'].forEach(id => {
      const raw = sa[id];
      delete sa[id];
      if (!raw) return;
      try {
        const c = JSON.parse(raw);
        if (c && typeof c === 'object' && c.kode) courses.push(Object.assign({}, c, { id }));
      } catch (e) { /* Katalog publik tetap dapat dibaca saat entri tambahan belum valid. */ }
    });
    return { course: sa, courses: [Object.assign({}, sa, { id: 'sa' }), ...courses],
      meetings: pertemuan(), seminar: baca('Seminar').map(tanpaBaris),
      kuis: [...new Set(baca('Soal').map(q => +q.nomor))], tugas: baca('Materi').filter(m => String(m.tugas) !== '').map(m => +m.nomor) };
  },
  aktivasi: d => {
    const nim = bersihNim(d.nim), sandi = String(d.sandi || '');
    if (sandi.length < 8 || sandi.length > 100) throw salah('Password minimal 8 karakter.');
    hitungCoba(nim);
    const p = orang(nim);
    if (!p || p.sandi || !p.kode || String(p.kode).toUpperCase() !== String(d.kode || '').trim().toUpperCase())
      throw salah('Aktivasi gagal. Periksa NIM dan kode, atau akun sudah aktif.');
    lolos(nim);
    pasangSandi(p, sandi); ubah('Peserta', p);
    return { token: buatToken(p) };
  },
  masuk: d => {
    const nim = bersihNim(d.nim);
    hitungCoba(nim);
    const p = orang(nim);
    if (!p || !p.sandi || sandiAcak(String(d.sandi || '').slice(0, 100), String(p.salt)) !== String(p.sandi)) throw salah('NIM atau password salah.');
    lolos(nim);
    if (!masihAktif(p)) throw salah(HABIS);
    return { token: buatToken(p) };
  }
};

const PESERTA = {
  saya: (d, u) => u,
  pertemuan: (d, u) => {
    const n = +d.nomor; bolehKuliah(u, n);
    const m = baca('Materi').find(x => +x.nomor === n);
    // catatan dosen pada slide tidak dikirim ke mahasiswa
    let slide = m ? String(m.slide || '') : '';
    if (u.role !== 'dosen') slide = slide.replace(/ data-catatan="[^"]*"/g, '');
    return { slide: slide, konten: m ? String(m.konten) : '', tugas: m && String(m.tugas) !== '' ? String(m.tugas) : null,
      soal: soal(n).map(q => ({ nomor: n, urutan: +q.urutan, teks: String(q.teks), opsi: JSON.parse(q.opsi) })) };
  },
  data: (d, u) => data(u.nim),
  babyshark: (d, u) => u.role === 'dosen' || u.babyshark ? baca('BabyShark').map(tanpaBaris) : [],
  kuis: (d, u) => {
    const n = +d.nomor; pelajar(u, n);
    const pakai = baca('Percobaan').filter(a => bersihNim(a.nim) === u.nim && +a.nomor === n).length;
    if (pakai >= 3) throw salah('Kesempatan kuis sudah habis.');
    const qs = soal(n), jawab = Array.isArray(d.jawaban) ? d.jawaban : [];
    if (!qs.length) throw salah('Belum ada soal.');
    const benar = qs.map((q, i) => jawab[i] === Number(q.benar));
    const skor = Math.round(10000 * benar.filter(Boolean).length / qs.length) / 100;
    tambah('Percobaan', { nim: u.nim, nomor: n, skor: skor, waktu: new Date().toISOString() });
    return { skor, percobaan: pakai + 1, benar, pembahasan: pakai + 1 >= 3 || skor === 100 ? qs.map(q => String(q.pembahasan)) : null };
  },
  tugas: (d, u) => {
    const n = +d.nomor; pelajar(u, n);
    const isi = teks(d.isi, 5000);
    if (!isi) throw salah('Jawaban masih kosong.');
    const lama = baca('Tugas').find(s => bersihNim(s.nim) === u.nim && +s.nomor === n);
    const baru = { nim: u.nim, nomor: n, isi: isi, nilai: '', waktu: new Date().toISOString() };
    if (!lama) return tambah('Tugas', baru);
    if (angka(lama.nilai) !== null) throw salah('Tugas sudah dinilai dan tidak bisa diubah.');
    ubah('Tugas', Object.assign(baru, { _baris: lama._baris }));
  }
};

const DOSEN = {
  semua: () => Object.assign(data(null), {
    roster: baca('Peserta').map(p => Object.assign(profil(p), { kartu: String(p.kode) })).sort((a, b) => a.nim.localeCompare(b.nim)), hari_ini: hariIni() }),
  tambahPeserta: d => {
    const grup = ['kk','ml','babyshark'].indexOf(d.grup) >= 0 ? d.grup : 'matkul';
    const rows = (d.rows || []).map(r => ({ nim: bersihNim(r.nim), nama: teks(r.nama, 100) }));
    const buruk = rows.find(r => !/^[A-Z0-9]{5,25}$/.test(r.nim) || !r.nama);
    if (buruk) throw salah('Baris tidak valid: ' + buruk.nim);
    // akun baru langsung aktif 5 bulan sejak ditambahkan; akun lama hanya ditambah keanggotaannya
    const ada = baca('Peserta'), baru = [], sampai = tambahBulan(hariIni(), LAMA_BULAN);
    rows.forEach(({ nim, nama }) => {
      let p = ada.find(x => bersihNim(x.nim) === nim);
      if (p) { p[grup] = true; if (p._baris) ubah('Peserta', p); return; }
      p = { nim, nama, role: 'mahasiswa', matkul: grup === 'matkul', kk: grup === 'kk', ml: grup === 'ml', babyshark: grup === 'babyshark', kode: sandiKartu(), sampai };
      pasangSandi(p, p.kode);
      ada.push(p); baru.push(p);
    });
    if (baru.length) {
      const s = lembar('Peserta');
      s.getRange(s.getLastRow() + 1, 1, baru.length, KOLOM.Peserta.length).setValues(baru.map(p => larik('Peserta', p)));
    }
    return { baru: baru.map(p => p.nim), sudahAda: rows.length - baru.length };
  },
  perpanjang: d => {
    const t = String(d.sampai || ''), nims = (d.nims || []).map(bersihNim);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || isNaN(Date.parse(t)) || new Date(t).toISOString().slice(0, 10) !== t) throw salah('Pilih tanggal yang benar.');
    const kena = baca('Peserta').filter(p => p.role !== 'dosen' && nims.includes(bersihNim(p.nim)));
    if (!kena.length) throw salah('Pilih mahasiswa dulu.');
    kena.forEach(p => { p.sampai = t; ubah('Peserta', p); });
  },
  setBabyShark: d => { const p = orang(bersihNim(d.nim)); if (p) { p.babyshark = d.on === true; ubah('Peserta', p); } },
  cabutMatematikaLanjut: d => {
    const p = orang(bersihNim(d.nim));
    if (!p || p.role === 'dosen') throw salah('Tidak diizinkan.');
    if (ya(p.ml)) { p.ml = false; ubah('Peserta', p); }
  },
  keluarkan: d => {
    const nim = bersihNim(d.nim), p = orang(nim);
    if (!p || p.role === 'dosen') throw salah('Tidak diizinkan.');
    ['Peserta','Percobaan','Tugas','Nilai'].forEach(n => hapus(n, o => bersihNim(o.nim) === nim));
  },
  reset: (d, u) => {
    const nim = bersihNim(d.nim), p = orang(nim);
    if (!p || p.role === 'dosen') throw salah('Tidak diizinkan.');
    p.kode = sandiKartu(); pasangSandi(p, p.kode); ubah('Peserta', p);
  },
  simpanNilai: d => {
    const mk = d.mk == null ? '' : d.mk;
    if (!['', 'sa', 'kk', 'ml'].includes(mk)) throw salah('Mata kuliah tidak dikenal.');
    const row = { nim: bersihNim(d.nim), uts: skor100(d.uts), uas: skor100(d.uas), kehadiran: skor100(d.kehadiran), mk: mk === 'sa' ? '' : mk };
    const p = orang(row.nim);
    if (!p) throw salah('NIM tidak ditemukan.');
    if (row.mk === 'ml' && !ya(p.ml)) throw salah('Peserta belum terdaftar di Matematika Lanjut.');
    const lama = baca('Nilai').find(s => bersihNim(s.nim) === row.nim && String(s.mk || '') === row.mk);
    if (lama) ubah('Nilai', Object.assign(row, { _baris: lama._baris })); else tambah('Nilai', row);
  },
  nilaiTugas: d => {
    const s = baca('Tugas').find(x => bersihNim(x.nim) === bersihNim(d.nim) && +x.nomor === +d.nomor);
    if (!s) throw salah('Tugas tidak ditemukan.');
    s.nilai = skor100(d.nilai); ubah('Tugas', s);
  },
  buka: d => { const m = baca('Pertemuan').find(x => +x.nomor === +d.nomor); if (m) { m.published = d.published === true; ubah('Pertemuan', m); } },
  tambahSeminar: d => {
    if (!teks(d.judul, 200)) throw salah('Judul wajib diisi.');
    tambah('Seminar', { id: Date.now(), judul: teks(d.judul, 200), ringkasan: teks(d.ringkasan, 1000), acara: teks(d.acara, 200),
      audiens: teks(d.audiens, 100), durasi: teks(d.durasi, 50), tautan: tautan(d.tautan) });
  },
  hapusSeminar: d => hapus('Seminar', o => +o.id === +d.id),
  tambahBabyShark: d => {
    if (!teks(d.judul, 200) || !['PKM','Lomba','TA'].includes(d.kategori)) throw salah('Judul dan kategori wajib diisi.');
    tambah('BabyShark', { id: Date.now(), kategori: d.kategori, judul: teks(d.judul, 200), ringkasan: teks(d.ringkasan, 1000), tautan: tautan(d.tautan) });
  },
  hapusBabyShark: d => hapus('BabyShark', o => +o.id === +d.id)
};

// tanpa antrean: hanya membaca (masuk ikut di sini supaya sekelas bisa login bersamaan)
const TANPA_KUNCI = ['publik','masuk','saya','pertemuan','data','babyshark','semua'];
const punya = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function jalankan(aksi, d, token) {
  let fn;
  if (punya(UMUM, aksi)) fn = () => UMUM[aksi](d);
  else if (punya(PESERTA, aksi)) fn = () => PESERTA[aksi](d, pemilik(token));
  else if (punya(DOSEN, aksi)) fn = () => { const u = pemilik(token); if (u.role !== 'dosen') throw salah('Khusus dosen.'); return DOSEN[aksi](d, u); };
  else throw salah('Aksi tidak dikenal.');
  if (TANPA_KUNCI.includes(aksi)) return fn();
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) throw salah('Server sedang sibuk. Coba lagi sebentar.');
  try { return fn(); } finally { kunci.releaseLock(); }
}

function jawab(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return jawab({ ok: true, data: 'Ruang Bertumbuh aktif' }); }
function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    return jawab({ ok: true, data: jalankan(String(q.aksi), q.data || {}, q.token) });
  } catch (err) {
    if (!err.tampil) console.error(err);
    return jawab({ ok: false, pesan: err.tampil ? err.message : 'Terjadi kesalahan di server.', kode: err.kode });
  }
}

// ---------- dijalankan dosen dari editor Apps Script ----------
function pasang() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), prop = PropertiesService.getScriptProperties();
  if (!prop.getProperty('RAHASIA')) prop.setProperty('RAHASIA', acak() + acak());
  Object.keys(KOLOM).forEach(nama => {
    const s = ss.getSheetByName(nama) || ss.insertSheet(nama);
    if (s.getLastRow() === 0) { s.appendRow(KOLOM[nama]); s.setFrozenRows(1); }
  });
  if (typeof ISI !== 'undefined') isiAwal(ISI);
  kodeDosen();
}
// hanya mengisi lembar yang masih kosong, jadi aman dijalankan ulang
function isiAwal(isi) {
  const isiLembar = (nama, daftar) => {
    const s = lembar(nama);
    if (s.getLastRow() > 1 || !daftar.length) return;
    s.getRange(2, 1, daftar.length, KOLOM[nama].length).setValues(daftar.map(o => larik(nama, o)));
  };
  isiLembar('Matkul', Object.keys(isi.course).map(k => ({ kunci: k, nilai: isi.course[k] })));
  isiLembar('Pertemuan', isi.meetings.map(m => Object.assign({}, m, { tag: m.tag.join(', '), sim: m.sim || '' })));
  isiLembar('Materi', Object.keys(isi.content).map(n => ({ nomor: +n, konten: isi.content[n].konten, tugas: isi.content[n].tugas || '' })));
  isiLembar('Soal', [].concat(...Object.keys(isi.questions).map(n => isi.questions[n].map((q, i) =>
    ({ nomor: +n, urutan: q.urutan, teks: q.teks, opsi: JSON.stringify(q.opsi), benar: isi.keys[n][i][0], pembahasan: isi.keys[n][i][1] })))));
  isiLembar('Peserta', [{ nim: isi.dosen.nim, nama: isi.dosen.nama, role: 'dosen', matkul: true, kk: true, babyshark: false, kode: kodeBaru() }]);
}
function kodeDosen() {
  const d = baca('Peserta').find(p => p.role === 'dosen');
  if (!d) return Logger.log('Belum ada dosen. Tambahkan satu baris di lembar Peserta dengan role "dosen" dan isi kolom kode.');
  Logger.log(d.sandi ? 'Akun dosen ' + d.nim + ' sudah aktif.' : 'NIP dosen: ' + d.nim + '   KODE AKTIVASI: ' + d.kode);
}
// lupa password dosen: jalankan ini, lalu aktivasi ulang dengan kode yang muncul
function resetSandiDosen() {
  baca('Peserta').filter(p => p.role === 'dosen').forEach(p => { p.salt = ''; p.sandi = ''; p.kode = kodeBaru(); ubah('Peserta', p); });
  kodeDosen();
}
