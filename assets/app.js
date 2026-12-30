(() => {
  const app = document.getElementById('app'), top = document.getElementById('top');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const avg = a => a.length ? a.reduce((x,y) => x+y, 0)/a.length : 0;
  const fmt = v => Number(v).toFixed(2);
  // Batas huruf mutu: sesuaikan dengan pedoman akademik yang berlaku.
  const huruf = n => [[80,'A'],[75,'B+'],[70,'B'],[65,'C+'],[60,'C'],[50,'D'],[0,'E']].find(([b]) => n >= b)[1];
  let me = null;

  function rekap(nim, d, meetings, course, berkuis) {
    const aktif = meetings.filter(m => m.published);
    const kuis = aktif.filter(m => berkuis.includes(m.nomor)).map(m => Math.max(0, ...d.attempts.filter(a => a.nim === nim && a.nomor === m.nomor).map(a => +a.skor)));
    const tugas = aktif.filter(m => m.tugas).map(m => +(d.submissions.find(s => s.nim === nim && s.nomor === m.nomor)?.nilai ?? 0));
    const s = d.scores.find(x => x.nim === nim) || {};
    const t = avg([avg(kuis), avg(tugas)]);
    const akhir = (t*course.bobot_tugas + (s.uts||0)*course.bobot_uts + (s.uas||0)*course.bobot_uas + (s.kehadiran||0)*course.bobot_hadir)/100;
    return { kuis: avg(kuis), tugas: avg(tugas), gabungan: t, ...{ uts: s.uts, uas: s.uas, kehadiran: s.kehadiran }, akhir, huruf: huruf(akhir),
             lengkap: s.uts != null && s.uas != null && s.kehadiran != null };
  }

  function nav() {
    top.innerHTML = `<a href="#/"><b>🌱 Ruang Bertumbuh</b></a>` + (me ? `<nav><a href="#/">Materi</a>
      ${me.role === 'dosen' ? '<a href="#/dosen">Rekap Dosen</a>' : '<a href="#/nilai">Nilai Saya</a>'}
      <span class="mute">${esc(me.nama)}</span><button class="ghost" id="logout">Keluar</button></nav>` : '');
    const b = document.getElementById('logout');
    if (b) b.onclick = async () => { await API.logout(); me = null; location.hash = '#/'; route(); };
  }

  function loginPage(aktivasi) {
    app.innerHTML = `<form class="card login"><h2>${aktivasi ? 'Aktivasi akun' : 'Masuk'}</h2>
      <p class="mute">Hanya untuk mahasiswa yang terdaftar di mata kuliah ini.</p>
      <input name="nim" placeholder="NIM" required autocomplete="username">
      ${aktivasi ? '<input name="kode" placeholder="Kode aktivasi dari dosen" required>' : ''}
      <input name="pw" type="password" placeholder="Kata sandi${aktivasi ? ' baru (min. 8 karakter)' : ''}" minlength="8" required autocomplete="${aktivasi ? 'new' : 'current'}-password">
      <button>${aktivasi ? 'Aktifkan' : 'Masuk'}</button><p class="err" id="e"></p>
      <p><a href="${aktivasi ? '#/' : '#/aktivasi'}">${aktivasi ? 'Sudah punya akun? Masuk' : 'Baru pertama kali? Aktivasi akun'}</a></p></form>`;
    app.querySelector('form').onsubmit = async ev => {
      ev.preventDefault();
      const f = ev.target.elements, nim = f.nim.value.trim().toUpperCase();
      try {
        aktivasi ? await API.activate(nim, f.kode.value.trim(), f.pw.value) : await API.login(nim, f.pw.value);
        location.hash = '#/'; route();
      } catch (e) {
        document.getElementById('e').textContent = aktivasi ? 'Aktivasi gagal. Periksa NIM dan kode, atau akun sudah aktif.' : 'NIM atau kata sandi salah.';
      }
    };
  }

  async function home() {
    const [c, ms] = await Promise.all([API.course(), API.meetings()]);
    app.innerHTML = `<div class="card"><h1>${esc(c.nama)}</h1><p class="mute">${esc(c.kode)} · ${c.sks} SKS · 16 pertemuan</p><p>${esc(c.deskripsi)}</p>
      <p class="mute">Penilaian: Tugas & kuis ${c.bobot_tugas}% · UTS ${c.bobot_uts}% · UAS ${c.bobot_uas}% · Kehadiran ${c.bobot_hadir}%</p></div>
      <div class="grid">${ms.map(m => {
        const buka = m.published || me.role === 'dosen';
        const inner = `<span class="num">${m.nomor}</span><h3>${esc(m.judul)}</h3><p class="mute">${esc(m.ringkasan)}</p><p class="mute">${m.published ? 'Terbuka' : 'Belum dibuka'}</p>`;
        return buka ? `<a class="card" style="color:inherit" href="#/p/${m.nomor}">${inner}</a>` : `<div class="card locked">${inner}</div>`;
      }).join('')}</div>`;
  }

  async function meeting(n) {
    const ms = await API.meetings(), m = ms.find(x => x.nomor === n);
    if (!m || (!m.published && me.role !== 'dosen')) { app.innerHTML = '<div class="card">Pertemuan ini belum dibuka.</div>'; return; }
    const [konten, qs, d] = await Promise.all([API.content(n), API.questions(n), API.myData(me.nim)]);
    const used = d.attempts.filter(a => a.nomor === n), sub = d.submissions.find(s => s.nomor === n);
    app.innerHTML = `<p><a href="#/">← Semua pertemuan</a></p><div class="card"><span class="num">${n}</span><h1>${esc(m.judul)}</h1>${konten || '<p class="mute">Materi sedang disiapkan.</p>'}</div>
      <div id="sims"></div>
      ${qs.length ? `<form class="card" id="quiz"><h2>Kuis</h2><p class="mute">Maksimal 3 kali; nilai tertinggi yang dipakai. Sudah dipakai: ${used.length}${used.length ? ` · terbaik ${fmt(Math.max(...used.map(a => +a.skor)))}` : ''}</p>
        ${qs.map((q,i) => `<div class="q"><p><b>${i+1}.</b> ${q.teks}</p>${q.opsi.map((o,j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${o}</label>`).join('')}<p class="mute" id="r${i}"></p></div>`).join('')}
        <button ${used.length >= 3 || me.role === 'dosen' ? 'disabled' : ''}>Kirim jawaban</button><p id="skor"></p></form>` : ''}
      ${m.tugas ? `<form class="card" id="tugas"><h2>Tugas</h2><p>${m.tugas}</p><textarea rows="6" maxlength="5000" required placeholder="Tulis jawaban atau tempel tautan berkas (Google Drive, dsb.)">${esc(sub?.isi)}</textarea>
        <p class="mute">${sub?.nilai != null ? `Nilai: ${sub.nilai}` : sub ? 'Sudah dikirim, menunggu dinilai.' : ''}</p>
        <button ${sub?.nilai != null || me.role === 'dosen' ? 'disabled' : ''}>Simpan tugas</button><p id="tmsg"></p></form>` : ''}`;
    (window.SIMS[m.sim] || []).forEach(make => { const box = document.createElement('div'); box.className = 'card'; document.getElementById('sims').append(box); make(box); });
    math();
    const quiz = document.getElementById('quiz');
    if (quiz) quiz.onsubmit = async ev => {
      ev.preventDefault();
      const out = document.getElementById('skor');
      try {
        const r = await API.submitQuiz(n, qs.map((_,i) => +quiz.elements['q'+i].value));
        r.benar.forEach((ok,i) => { const p = document.getElementById('r'+i); p.className = ok ? 'okmsg' : 'err'; p.textContent = (ok ? '✓ Benar. ' : '✗ Belum tepat. ') + (r.pembahasan ? r.pembahasan[i] : ''); });
        out.textContent = `Nilai: ${fmt(r.skor)} (percobaan ${r.percobaan} dari 3)`;
        quiz.querySelector('button').disabled = r.percobaan >= 3 || r.skor === 100;
        math();
      } catch (e) { out.textContent = e.message; }
    };
    const tugas = document.getElementById('tugas');
    if (tugas) tugas.onsubmit = async ev => {
      ev.preventDefault();
      const out = document.getElementById('tmsg');
      try { await API.submitAssignment(n, tugas.querySelector('textarea').value.trim()); out.textContent = 'Tersimpan.'; } catch (e) { out.textContent = e.message; }
    };
  }

  async function nilai() {
    const [c, ms, d, bk] = await Promise.all([API.course(), API.meetings(), API.myData(me.nim), API.quizMeetings()]);
    const r = rekap(me.nim, d, ms, c, bk), show = v => v ?? '—';
    app.innerHTML = `<div class="card"><h2>Nilai saya</h2><div class="table"><table>
      ${[['Rata-rata kuis', fmt(r.kuis)], ['Rata-rata tugas', fmt(r.tugas)], [`Tugas & kuis (${c.bobot_tugas}%)`, fmt(r.gabungan)], [`UTS (${c.bobot_uts}%)`, show(r.uts)],
         [`UAS (${c.bobot_uas}%)`, show(r.uas)], [`Kehadiran (${c.bobot_hadir}%)`, show(r.kehadiran)], [r.lengkap ? 'Nilai akhir' : 'Nilai sementara', `${fmt(r.akhir)}${r.lengkap ? ' · ' + r.huruf : ''}`]]
        .map(([a,b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div></div>`;
  }

  function csv(name, rows) {
    // tanda kutip awal mencegah isi sel dijalankan sebagai rumus oleh Excel
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g,'""') + '"'; };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }

  async function dosen() {
    if (me.role !== 'dosen') { location.hash = '#/'; return; }
    const [c, ms, ro, d, bk] = await Promise.all([API.course(), API.meetings(), API.roster(), API.allData(), API.quizMeetings()]);
    const mhs = ro.filter(x => x.role === 'mahasiswa');
    const rows = mhs.map(m => ({ ...m, ...rekap(m.nim, d, ms, c, bk) }));
    app.innerHTML = `<div class="card"><h2>Rekap nilai (${mhs.length} mahasiswa)</h2><button id="csv">Unduh CSV</button>
      <div class="table"><table><tr><th>NIM</th><th>Nama</th><th>Kuis</th><th>Tugas</th><th>UTS</th><th>UAS</th><th>Hadir</th><th>Akhir</th><th></th></tr>
      ${rows.map(r => `<tr data-nim="${esc(r.nim)}"><td>${esc(r.nim)}</td><td>${esc(r.nama)}</td><td>${fmt(r.kuis)}</td><td>${fmt(r.tugas)}</td>
        ${['uts','uas','kehadiran'].map(k => `<td><input type="number" min="0" max="100" step="0.01" name="${k}" value="${r[k] ?? ''}"></td>`).join('')}
        <td>${fmt(r.akhir)} ${r.lengkap ? r.huruf : ''}</td><td><button class="ghost" data-act="save">Simpan</button></td></tr>`).join('')}</table></div><p id="msg"></p></div>
    <div class="card"><h2>Tugas masuk</h2><div class="table"><table><tr><th>NIM</th><th>Pert.</th><th>Jawaban</th><th>Nilai</th><th></th></tr>
      ${d.submissions.map(s => `<tr data-nim="${esc(s.nim)}" data-n="${s.nomor}"><td>${esc(s.nim)}</td><td>${s.nomor}</td><td style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s.isi)}</td>
        <td><input type="number" min="0" max="100" name="nilai" value="${s.nilai ?? ''}"></td><td><button class="ghost" data-act="grade">Simpan</button></td></tr>`).join('') || '<tr><td colspan="5">Belum ada.</td></tr>'}</table></div></div>
    <div class="card"><h2>Peserta mata kuliah</h2><p class="mute">Tambah satu mahasiswa per baris: <code>NIM;Nama</code>. Berikan kode aktivasi secara pribadi.</p>
      <textarea id="baru" rows="4" placeholder="NIM;Nama Mahasiswa"></textarea><p><button id="add">Tambahkan</button> <button class="ghost" id="kode">Unduh daftar kode</button></p>
      <div class="table"><table><tr><th>NIM</th><th>Nama</th><th>Kode aktivasi</th><th></th></tr>
      ${mhs.map(m => `<tr data-nim="${esc(m.nim)}"><td>${esc(m.nim)}</td><td>${esc(m.nama)}</td><td><code>${esc(m.kode_aktivasi)}</code></td>
        <td><button class="ghost" data-act="reset">Reset akun</button> <button class="ghost" data-act="remove">Keluarkan</button></td></tr>`).join('')}</table></div></div>
    <div class="card"><h2>Buka / tutup pertemuan</h2>${ms.map(m => `<label style="display:block"><input type="checkbox" data-pub="${m.nomor}" ${m.published ? 'checked' : ''}> ${m.nomor}. ${esc(m.judul)}</label>`).join('')}</div>`;
    const run = async fn => { try { await fn(); await dosen(); } catch (e) { alert(e.message); } };
    document.getElementById('csv').onclick = () => csv('rekap-nilai.csv', [['NIM','Nama','Kuis','Tugas','UTS','UAS','Kehadiran','Nilai Akhir','Huruf','Status'],
      ...rows.map(r => [r.nim, r.nama, fmt(r.kuis), fmt(r.tugas), r.uts, r.uas, r.kehadiran, fmt(r.akhir), r.huruf, r.lengkap ? 'lengkap' : 'sementara'])]);
    document.getElementById('kode').onclick = () => csv('kode-aktivasi.csv', [['NIM','Nama','Kode'], ...mhs.map(m => [m.nim, m.nama, m.kode_aktivasi])]);
    document.getElementById('add').onclick = () => run(async () => {
      const list = document.getElementById('baru').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
        const [nim, ...nama] = l.split(/[;\t,]/); const row = { nim: nim.trim().toUpperCase(), nama: nama.join(' ').trim() };
        if (!/^[A-Z0-9]{5,25}$/.test(row.nim) || !row.nama) throw new Error('Baris tidak valid: ' + l);
        return row;
      });
      if (list.length) await API.addRoster(list);
    });
    app.querySelectorAll('[data-pub]').forEach(x => x.onchange = () => run(() => API.publish(+x.dataset.pub, x.checked)));
    app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const tr = b.closest('tr'), nim = tr.dataset.nim, val = k => { const v = tr.querySelector(`[name=${k}]`).value; return v === '' ? null : +v; };
      const act = b.dataset.act;
      if (act === 'save') run(() => API.saveScore({ nim, uts: val('uts'), uas: val('uas'), kehadiran: val('kehadiran') }));
      if (act === 'grade') run(() => API.gradeSubmission(nim, +tr.dataset.n, val('nilai')));
      if (act === 'reset' && confirm(`Reset akun ${nim}? Kata sandinya dihapus dan kode aktivasi diganti.`)) run(() => API.resetAccount(nim));
      if (act === 'remove' && confirm(`Keluarkan ${nim}? Semua nilainya ikut terhapus.`)) run(() => API.removeStudent(nim));
    });
  }

  function math() {
    if (window.renderMathInElement) renderMathInElement(app, { delimiters: [{left:'$$',right:'$$',display:true},{left:'\\(',right:'\\)',display:false}] });
  }

  async function route() {
    if (!window.API) { app.innerHTML = '<div class="card"><h2>Belum tersambung ke database</h2><p>Isi <code>assets/config.js</code> sesuai petunjuk di README.</p></div>'; return; }
    try {
      me = await API.session(); nav();
      const h = location.hash;
      if (!me) return loginPage(h === '#/aktivasi');
      const p = h.match(/^#\/p\/(\d+)$/);
      await (p ? meeting(+p[1]) : h === '#/nilai' ? nilai() : h === '#/dosen' ? dosen() : home());
    } catch (e) { app.innerHTML = `<div class="card err">Terjadi kesalahan: ${esc(e.message)}</div>`; }
  }
  window.addEventListener('hashchange', route);
  route();
})();
