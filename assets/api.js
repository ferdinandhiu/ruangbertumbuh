// Sambungan ke Google Apps Script (data di Google Sheets milik dosen).
(() => {
  const C = window.CONFIG;
  function katalog(data) {
    const courses = data.courses || [data.course];
    const ml = window.MATEMATIKA;
    if (!ml || courses.some(c => c.id === 'ml')) return { ...data, courses };
    return { ...data, courses: [...courses, { ...ml.course, demo: true }],
      meetings: [...data.meetings, ...ml.meetings] };
  }
  if (!C.API_URL) {
    // Belum ada server: hanya halaman umum dan simulasi yang terbuka.
    const P = window.PUBLIK && katalog(window.PUBLIK);
    window.API = P ? { terbatas: true, async session() { return null; }, async logout() {},
      async course() { return P.course; }, async courses() { return P.courses || [P.course]; }, async meetings() { return P.meetings; }, async seminars() { return P.seminar; } } : null;
    return;
  }
  const sesi = {
    get() { try { return localStorage.getItem('sesi'); } catch (e) { return null; } },
    set(v) { try { v ? localStorage.setItem('sesi', v) : localStorage.removeItem('sesi'); } catch (e) {} }
  };
  const cache = new Map();
  let sibuk = 0;
  async function kirim(aksi, data) {
    document.body.classList.toggle('sibuk', ++sibuk > 0);
    try {
      let r;
      // body teks biasa: tanpa preflight CORS, yang tidak dilayani Apps Script
      try { r = await (await fetch(C.API_URL, { method: 'POST', body: JSON.stringify({ aksi, data, token: sesi.get() }) })).json(); }
      catch (e) { throw new Error('Tidak bisa menghubungi server. Periksa koneksi, lalu coba lagi.'); }
      if (!r.ok) {
        if (r.kode === 'SESI') { sesi.set(null); cache.clear(); }
        const e = new Error(r.pesan); e.kode = r.kode; throw e;
      }
      return r.data;
    } finally { document.body.classList.toggle('sibuk', --sibuk > 0); }
  }
  // bacaan disimpan 1 menit supaya pindah halaman tidak terus memanggil server
  function baca(aksi, data) {
    const k = aksi + JSON.stringify(data || {}), c = cache.get(k);
    if (c && Date.now() - c.t < 60000) return c.p;
    const p = kirim(aksi, data);
    cache.set(k, { t: Date.now(), p });
    p.catch(() => cache.delete(k));
    return p;
  }
  async function ubah(aksi, data) { try { return await kirim(aksi, data); } finally { cache.clear(); } }
  const masuk = async (aksi, data) => { const r = await ubah(aksi, data); sesi.set(r.token); };
  const publik = async () => katalog(await baca('publik'));
  const isi = n => baca('pertemuan', { nomor: n });
  const semua = () => baca('semua');

  window.API = {
    async session() {
      if (!sesi.get()) return null;
      try { return await baca('saya'); } catch (e) { if (e.kode === 'SESI') return null; throw e; }
    },
    login: (nim, sandi) => masuk('masuk', { nim, sandi }),
    activate: (nim, kode, sandi) => masuk('aktivasi', { nim, kode, sandi }),
    async logout() { sesi.set(null); cache.clear(); },
    async course() { return (await publik()).course; },
    async courses() { const p = await publik(); return p.courses || [p.course]; },
    async meetings() { return (await publik()).meetings; },
    async seminars() { return (await publik()).seminar; },
    async quizMeetings() { return (await publik()).kuis; },
    async taskMeetings() { return (await publik()).tugas; },
    async content(n) { const r = await isi(n); return { konten: r.konten, tugas: r.tugas, slide: r.slide }; },
    async questions(n) { return (await isi(n)).soal; },
    submitQuiz: (n, jawaban) => ubah('kuis', { nomor: n, jawaban }),
    submitAssignment: (n, teks) => ubah('tugas', { nomor: n, isi: teks }),
    myData: () => baca('data'),
    allData: semua,
    async roster() { return (await semua()).roster; },
    addRoster: (rows, grup = 'matkul') => ubah('tambahPeserta', { rows, grup }),
    setBabyShark: (nim, on) => ubah('setBabyShark', { nim, on }),
    extend: (nims, sampai) => ubah('perpanjang', { nims, sampai }),
    today: async () => (await semua()).hari_ini,
    removeStudent: nim => ubah('keluarkan', { nim }),
    revokeMathAccess: nim => ubah('cabutMatematikaLanjut', { nim }),
    resetAccount: nim => ubah('reset', { nim }),
    saveScore: row => ubah('simpanNilai', row),
    gradeSubmission: (nim, nomor, nilai) => ubah('nilaiTugas', { nim, nomor, nilai }),
    publish: (nomor, published) => ubah('buka', { nomor, published }),
    addSeminar: row => ubah('tambahSeminar', row),
    removeSeminar: id => ubah('hapusSeminar', { id }),
    babyshark: () => baca('babyshark'),
    addBabyShark: row => ubah('tambahBabyShark', row),
    removeBabyShark: id => ubah('hapusBabyShark', { id })
  };
})();
