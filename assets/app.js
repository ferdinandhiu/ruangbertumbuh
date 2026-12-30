(() => {
  const app = document.getElementById('app'), top = document.getElementById('top'), side = document.getElementById('side'), cari = document.getElementById('cari');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const avg = a => a.length ? a.reduce((x,y) => x+y, 0)/a.length : 0;
  const fmt = v => Number(v).toFixed(2);
  // Batas huruf mutu: sesuaikan dengan pedoman akademik yang berlaku.
  const huruf = n => [[80,'A'],[75,'B+'],[70,'B'],[65,'C+'],[60,'C'],[50,'D'],[0,'E']].find(([b]) => n >= b)[1];
  const P = {
    wave:'<path d="M2 12c2-7 4-7 6 0s4 7 6 0 4-7 6 0"/><path d="M2 20h20"/>',
    math:'<path d="M13 4H5l5 8-5 8h8m4-13v8m-4-4h8"/>',
    atom:'<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    sprout:'<path d="M12 21v-9M12 13c0-4 3-7 8-7 0 4-3 7-8 7zM12 16c0-3-2.5-5-7-5 0 3 2.5 5 7 5z"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    login:'<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>', logout:'<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>',
    panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>', home:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/>',
    grid:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', cap:'<path d="m2 9 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>',
    screen:'<path d="M3 4h18M5 4v11h14V4M12 15v5M9 20h6"/>', book:'<path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1zm0 0v14"/>',
    flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10"/>', play:'<path d="m8 5 11 7-11 7z"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', users:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a6 6 0 0 1 3 6"/>', pen:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
    chart:'<path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6"/>', right:'<path d="m9 6 6 6-6 6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', out:'<path d="M8 16 17 7M9 7h8v8"/>'
  };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  const wordmark = '<span class="wm">ruang <span>bertumbuh</span></span>';
  // Nomor pertemuan 1–16, 101–116, dan 201–216 memakai ruang nomor masing-masing.
  const KURSUS = {
    sa: { slug: '#/kursus/struktur-atom', ikon: 'atom', nama: 'Struktur Atom', grup: 'matkul' },
    kk: { slug: '#/kursus/kimia-kuantum', ikon: 'wave', nama: 'Kimia Kuantum', grup: 'kk' },
    ml: { slug: '#/kursus/matematika-lanjut', ikon: 'math', nama: 'Matematika Lanjut', grup: 'ml' }
  };
  const idDari = n => n > 200 ? 'ml' : n > 100 ? 'kk' : 'sa';
  const urut = n => n % 100;
  const dua = n => String(urut(n)).padStart(2, '0');
  let me = null;
  const ikut = (id, u = me) => !!u && (u.role === 'dosen' || !!u[KURSUS[id].grup]);
  const kursusPeserta = u => Object.keys(KURSUS).filter(id => ikut(id, u));
  const peserta = () => kursusPeserta(me).length > 0;
  const utama = () => kursusPeserta(me)[0] || 'sa';
  const daftarKursus = async () => (await API.courses()).map(c => {
    const id = c.id || 'sa';
    return { ...KURSUS[id], ...c, id };
  });
  const milik = (ms, id) => ms.filter(m => idDari(m.nomor) === id);
  let mkRekap = 'sa'; // mata kuliah yang sedang dibuka di Rekap Dosen
  const anggota = () => !!me && (me.role === 'dosen' || me.babyshark);
  const KATEGORI = { PKM: 'Pembimbingan PKM', Lomba: 'Pembimbingan Lomba', TA: 'Pembimbingan Tugas Akhir' };
  const tglIndo = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  let pilih = new Set(), pesanPeserta = ''; // mahasiswa yang dicentang di Rekap Dosen

  function rekap(nim, d, meetings, course, berkuis, bertugas) {
    const aktif = meetings.filter(m => m.published);
    const kuis = aktif.filter(m => berkuis.includes(m.nomor)).map(m => Math.max(0, ...d.attempts.filter(a => a.nim === nim && a.nomor === m.nomor).map(a => +a.skor)));
    const tugas = aktif.filter(m => bertugas.includes(m.nomor)).map(m => +(d.submissions.find(s => s.nim === nim && s.nomor === m.nomor)?.nilai ?? 0));
    const s = d.scores.find(x => x.nim === nim && (x.mk || 'sa') === course.id) || {};
    const t = avg([avg(kuis), avg(tugas)]);
    const akhir = (t*course.bobot_tugas + (s.uts||0)*course.bobot_uts + (s.uas||0)*course.bobot_uas + (s.kehadiran||0)*course.bobot_hadir)/100;
    return { kuis: avg(kuis), tugas: avg(tugas), gabungan: t, uts: s.uts, uas: s.uas, kehadiran: s.kehadiran, akhir, huruf: huruf(akhir),
             lengkap: s.uts != null && s.uas != null && s.kehadiran != null };
  }

  // progres = pertemuan yang kuisnya sudah dikerjakan, dari pertemuan selain ujian
  async function progres(ms) {
    if (!me) return { done: new Set(), pct: 0 };
    const nomor = new Set(ms.filter(m => m.tingkat !== 'Ujian').map(m => m.nomor));
    const done = new Set((await API.myData(me.nim)).attempts.map(a => a.nomor).filter(n => nomor.has(n)));
    return { done, pct: Math.round(100*done.size/(ms.filter(m => m.tingkat !== 'Ujian').length || 1)) };
  }
  const bar = pct => `<div class="bar"><span><span style="width:${pct}%"></span></span>${pct}%</div>`;

  function nav(punyaSide) {
    top.innerHTML = `${punyaSide ? `<button class="tb" id="panel" aria-label="Buka atau tutup menu">${icon('panel')}</button>` : ''}
      <a class="logo" href="#/"><i class="mark">${icon('sprout')}</i>${wordmark}</a>
      <button class="tb" id="s" aria-label="Cari (Ctrl K)">${icon('search')}</button>
      <button class="tb" id="tema" aria-label="Mode siang/malam">${icon('moon')}</button>
      ${me ? `${peserta() ? `<a class="tb" href="#/${me.role === 'dosen' ? 'dosen' : 'nilai'}" title="${esc(me.nama)}">${icon('chart')}<span>${me.role === 'dosen' ? 'Rekap Dosen' : 'Nilai Saya'}</span></a>` : ''}
        <button class="tb" id="logout">${icon('logout')}<span>Keluar</span></button>` : `<a class="tb" href="#/masuk">${icon('login')}<span>Masuk</span></a>`}`;
    const $ = id => document.getElementById(id);
    if ($('panel')) $('panel').onclick = () => side.classList.toggle(matchMedia('(max-width:860px)').matches ? 'open' : 'shut');
    $('s').onclick = bukaCari;
    $('tema').onclick = () => {
      const h = document.documentElement, gelap = h.dataset.theme ? h.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      h.dataset.theme = gelap ? 'light' : 'dark';
      try { localStorage.setItem('tema', h.dataset.theme); } catch (e) {}
    };
    if ($('logout')) $('logout').onclick = async () => { await API.logout(); me = null; location.hash = '#/'; route(); };
  }

  function sidebar(cs, semua, aktif, id) {
    const h = location.hash;
    const c = cs.find(x => x.id === (id || (aktif ? idDari(aktif) : utama()))) || cs[0];
    const ms = milik(semua, c.id).filter(m => !c.demo || m.sim);
    side.hidden = false; side.classList.remove('open');
    side.innerHTML = `<button class="find">${icon('search')} Cari modul… <kbd>Ctrl K</kbd></button><nav>
      <a href="#/">${icon('home')} Beranda</a><a href="#/kursus">${icon('grid')} Semua Mata Kuliah</a>
      <a class="${h === '#/simulasi' ? 'on' : ''}" href="#/simulasi">${icon('flask')} Simulasi & Animasi</a>
      <a class="${h === '#/babyshark' ? 'on' : ''}" href="#/babyshark">${icon('users')} BabyShark</a>
      ${me?.role === 'dosen' ? `<a class="${h === '#/dosen' ? 'on' : ''}" href="#/dosen">${icon('chart')} Rekap Dosen</a>` : ''}
      <h4>Mata Kuliah</h4><ul>${cs.map(x => `<li><a class="${h === x.slug ? 'on' : ''}" href="${x.slug}">${esc(x.nama)}<b>${milik(semua, x.id).length}</b></a></li>`).join('')}</ul>
      <h4>Pertemuan · ${esc(c.kode)}</h4><ul>${ms.map(m => `<li><a class="${m.nomor === aktif ? 'on' : ''}" href="${c.demo ? '#/simulasi/' + m.sim : '#/p/' + m.nomor}"><span class="mono">${dua(m.nomor)}</span>${esc(m.judul)}</a></li>`).join('')}</ul></nav>`;
    side.querySelector('.find').onclick = bukaCari;
  }

  async function bukaCari() {
    const [ms, sem] = await Promise.all([API.meetings(), API.seminars()]);
    const bs = anggota() ? await API.babyshark() : [];
    const items = [...bs.map(b => ({ t: 'BabyShark · ' + b.judul, k: b.judul + ' ' + b.kategori + ' ' + b.ringkasan, h: '#/babyshark' })),
                   ...ms.map(m => ({ t: `${KURSUS[idDari(m.nomor)].nama} ${urut(m.nomor)} · ${m.judul}`, k: m.judul + ' ' + m.ringkasan + ' ' + m.tag.join(' '), h: idDari(m.nomor) === 'ml' && !m.published ? (m.sim ? '#/simulasi/' + m.sim : KURSUS.ml.slug) : '#/p/' + m.nomor })),
                   ...sem.map(s => ({ t: 'Seminar · ' + s.judul, k: s.judul + ' ' + s.acara + ' ' + s.ringkasan, h: '#/seminar' }))];
    const input = cari.querySelector('input'), ul = cari.querySelector('ul');
    const show = () => {
      const q = input.value.toLowerCase();
      ul.innerHTML = items.filter(x => (x.t + ' ' + x.k).toLowerCase().includes(q)).map(x => `<li><a href="${x.h}">${esc(x.t)}</a></li>`).join('') || '<li class="mute">Tidak ditemukan.</li>';
    };
    input.value = ''; input.oninput = show; show();
    input.onkeydown = e => { if (e.key === 'Enter') ul.querySelector('a')?.click(); if (e.key === 'Escape') { e.preventDefault(); cari.close(); } };
    ul.onclick = e => { if (e.target.closest('a')) cari.close(); };
    if (!cari.open) cari.showModal();
    input.focus();
  }
  cari.onclick = e => { if (e.target === cari) cari.close(); };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && window.API) { e.preventDefault(); bukaCari(); } });

  const orbit = jumlah => {
    const slug = KURSUS[utama()].slug;
    const items = [['atom','Struktur Atom','#1e3a8a',KURSUS.sa.slug], ['flask','Simulasi','#2b50c0','#/simulasi'], ['wave','Kimia Kuantum','#3f63d8',KURSUS.kk.slug], ['check','Kuis','#1d5b93',slug],
                   ['math','Matematika Lanjut','#1f6f86',KURSUS.ml.slug], ['chart','Rekap Nilai','#4a4fae',me ? '#/nilai' : '#/masuk'], ['screen','Seminar','#122a63','#/seminar'], ['users','BabyShark','#5566a8','#/babyshark']];
    return `<div class="orbit"><div class="core"><i class="mark">${icon('sprout')}</i><b>${wordmark}</b><small>${jumlah} mata kuliah</small></div>
      ${items.map(([i,t,c,h], n) => { const a = (n*45 - 67.5)*Math.PI/180; return `<a class="sat" href="${h}" style="--c:${c};left:${(50+37*Math.cos(a)).toFixed(2)}%;top:${(50+37*Math.sin(a)).toFixed(2)}%"><i>${icon(i)}</i>${t}</a>`; }).join('')}</div>`;
  };

  async function home(mode) {
    const [cs, ms, sem] = await Promise.all([daftarKursus(), API.meetings(), API.seminars()]);
    const c = cs[0], slug = KURSUS[utama()].slug;
    const kemajuan = await Promise.all(cs.map(async x => (await progres(milik(ms, x.id))).pct));
    const seminar = mode === 'seminar', shark = mode === 'babyshark';
    const bs = anggota() ? await API.babyshark() : [];
    const link = s => /^https?:\/\//i.test(s.tautan) ? s.tautan : '';
    app.innerHTML = `<div class="wrap">
      ${mode === 'kursus' ? '' : `<section class="hero"><div><h1>Tempat rasa ingin tahu <em>tumbuh jadi paham.</em></h1>
        <p>Setiap pertemuan di Ruang Bertumbuh punya materi ringkas, animasi, simulasi yang bisa dicoba sendiri, dan kuis yang langsung dinilai. Cukup dari browser.</p>
        <div class="row"><a class="btn" href="#/materi">Pilih materi →</a>${me ? `<a class="btn alt" href="${slug}">Lanjut belajar</a>` : API.terbatas ? `<a class="btn alt" href="#/simulasi">${icon('flask')} Coba simulasi</a>` : `<a class="btn alt" href="#/masuk">${icon('login')} Masuk</a>`}</div></div>${orbit(cs.length)}</section>`}
      <section id="materi"><div class="head"><h2>Pilih materi</h2>${mode === 'kursus' ? '' : '<a href="#/kursus">Lihat semua →</a>'}</div>
      <div class="tabs" role="tablist">
        <a class="tab ${seminar || shark ? '' : 'on'}" role="tab" aria-selected="${!seminar && !shark}" href="#/materi"><i>${icon('cap')}</i><div><b>Materi Perkuliahan</b><small>${cs.length} mata kuliah</small><span>Mata kuliah semester: 16 pertemuan, kuis, tugas, UTS dan UAS.</span></div></a>
        <a class="tab ${seminar ? 'on' : ''}" role="tab" aria-selected="${seminar}" href="#/seminar"><i>${icon('screen')}</i><div><b>Materi Seminar</b><small>${sem.length} materi</small><span>Materi dari seminar, pelatihan, dan undangan sebagai pemateri.</span></div></a>
        <a class="tab ${shark ? 'on' : ''}" role="tab" aria-selected="${shark}" href="#/babyshark"><i>${icon('users')}</i><div><b>Materi BabyShark</b><small>${anggota() ? bs.length + ' materi' : 'khusus anggota'}</small><span>Pembimbingan PKM, lomba, dan Tugas Akhir untuk tim bimbingan.</span></div></a></div>
      ${shark ? (!me ? `<div class="box"><p>Materi BabyShark khusus anggota tim bimbingan.${API.terbatas ? ' Akun belum dibuka.' : ''}</p>${API.terbatas ? '' : `<a class="btn" id="masukshark" href="#/masuk">${icon('login')} Masuk</a>`}</div>`
        : !anggota() ? '<div class="box">Tab ini khusus anggota BabyShark. Hubungi dosen pembimbing.</div>'
        : Object.entries(KATEGORI).map(([k, nama]) => `<h3 class="sec">${nama}</h3>` + (bs.some(b => b.kategori === k) ? `<div class="cards">${bs.filter(b => b.kategori === k).map(s => `<${link(s) ? `a href="${esc(link(s))}" target="_blank" rel="noopener noreferrer"` : 'div'} class="sem">
          <div class="top"><i>${icon('users')}</i><div class="chips"><span class="chip">${k}</span></div></div>
          <h3>${esc(s.judul)}</h3><p>${esc(s.ringkasan)}</p>${link(s) ? `<span class="open">Buka materi ${icon('out')}</span>` : ''}</${link(s) ? 'a' : 'div'}>`).join('')}</div>`
          : '<div class="box mute">Belum ada materi.</div>')).join(''))
      : seminar ? (sem.length ? `<div class="cards">${sem.map(s => `<${link(s) ? `a href="${esc(link(s))}" target="_blank" rel="noopener noreferrer"` : 'div'} class="sem">
          <div class="top"><i>${icon('screen')}</i><div class="chips">${[s.acara, s.audiens, s.durasi].filter(Boolean).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>
          <h3>${esc(s.judul)}</h3><p>${esc(s.ringkasan)}</p>${link(s) ? `<span class="open">Buka materi ${icon('out')}</span>` : ''}</${link(s) ? 'a' : 'div'}>`).join('')}</div>`
        : '<div class="box mute">Belum ada materi seminar.</div>')
      : `<div class="uni"><i class="mark">${icon('cap')}</i><div><b>${esc(c.universitas)}</b><small>${esc(c.prodi)} · ${cs.length} mata kuliah</small></div></div>
        <div class="cards">${cs.map((x, i) => `<a class="course" href="${x.slug}"><i>${icon(x.ikon)}</i><div><h3>${esc(x.nama)}</h3>
          <p class="mono mute"><span class="lbl">Dosen Pengampu</span>${esc(x.dosen)}</p><p class="mute">${esc(x.prodi)}<br><b>${esc(x.universitas)}</b></p>
          <ul><li>${icon('book')} ${milik(ms, x.id).length} Pertemuan</li><li>${icon('flask')} ${x.id === 'ml' ? milik(ms, x.id).filter(m => m.sim).length + ' simulasi' : milik(ms, x.id).filter(m => m.published).length + ' modul interaktif'}</li><li>${icon('cap')} ${esc(x.kode)} · ${x.sks} SKS</li></ul>${bar(kemajuan[i])}</div></a>`).join('')}</div>`}
      </section></div>`;
    if (mode === 'materi' || mode === 'seminar' || shark) document.getElementById('materi').scrollIntoView();
    const ms2 = document.getElementById('masukshark');
    if (ms2) ms2.onclick = () => sessionStorage.setItem('next', '#/babyshark');
  }

  const info = m => `<div class="info"><span>Pertemuan ${urut(m.nomor)}</span><span class="lv ${esc(m.tingkat)}">${esc(m.tingkat)}</span><span>${icon('clock')} ${m.menit} mnt</span></div>`;

  async function kursus(id) {
    const [cs, semua] = await Promise.all([daftarKursus(), API.meetings()]);
    const c = cs.find(x => x.id === id);
    if (!c) { nav(true); app.innerHTML = '<div class="narrow"><div class="box">Mata kuliah ini belum tersedia.</div></div>'; return; }
    const ms = milik(semua, id), boleh = !me || ikut(id);
    const { done, pct } = await progres(ms);
    nav(true); sidebar(cs, semua, 0, id);
    app.innerHTML = `<div class="narrow"><div class="crumb"><a href="#/kursus">Mata Kuliah</a>${icon('right')}<span>${esc(c.nama)}</span></div>
      <h1>${esc(c.nama)}</h1><div class="meta"><span class="mono">${esc(c.kode)}</span><span>${c.sks} SKS</span><span>${ms.length} pertemuan</span><span>${id === 'ml' ? ms.filter(m => m.sim).length + ' simulasi' : ms.filter(m => m.published).length + ' modul interaktif'}</span></div>
      <p class="mute">${esc(c.prodi)} · ${esc(c.universitas)}</p>
      <div class="intro"><p>${esc(c.deskripsi)}</p><div class="box"><span class="mono mute">Progres mata kuliah</span>${bar(pct)}</div></div>
      ${c.demo ? `<div class="notice"><span><b>RPS dan simulasi tersedia.</b> Akses materi, kuis, dan tugas menunggu aktivasi kelas.</span><a class="btn" href="#/simulasi">${icon('flask')} Coba simulasi</a></div>`
        : me ? '' : API.terbatas ? `<div class="notice"><span><b>Login kelas belum dibuka.</b> Simulasi dan animasi sudah bisa dicoba tanpa akun.</span><a class="btn" href="#/simulasi">${icon('flask')} Coba simulasi</a></div>`
        : `<div class="notice"><span><b>Materi hanya bisa dibuka setelah masuk.</b> Gunakan NIM yang sudah didaftarkan dosen.</span><a class="btn" href="#/masuk">${icon('login')} Masuk</a></div>`}
      ${boleh || c.demo ? '' : '<div class="notice"><span><b>Akunmu belum terdaftar di mata kuliah ini.</b> Hubungi dosen pengampu.</span></div>'}
      <details class="box"><summary>Rencana Pembelajaran Semester (OBE)</summary>${c.rps}<p><b>Penilaian:</b> Tugas & kuis ${c.bobot_tugas}% · UTS ${c.bobot_uts}% · UAS ${c.bobot_uas}% · Kehadiran ${c.bobot_hadir}%</p></details>
      <h2 class="sec">Rencana Pembelajaran Mingguan</h2><div class="list">${ms.map(m => {
        const buka = !c.demo && ((m.published && boleh) || me?.role === 'dosen');
        const href = buka ? '#/p/' + m.nomor : id === 'ml' && m.sim ? '#/simulasi/' + m.sim : '';
        return `<${href ? `a href="${href}"` : 'div'} class="row-m ${href ? '' : 'locked'}"><span class="no ${done.has(m.nomor) ? 'done' : ''}">${dua(m.nomor)}</span>
          <div>${info(m)}<h3>${esc(m.judul)}</h3><p>${esc(m.ringkasan)}${m.published || (id === 'ml' && (m.sim || m.tingkat === 'Ujian')) ? '' : ' · <b>Segera</b>'}</p><div class="tags">${m.tag.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>${icon('right')}</${href ? 'a' : 'div'}>`;
      }).join('')}</div></div>`;
  }

  async function meeting(n) {
    const [cs, semua] = await Promise.all([daftarKursus(), API.meetings()]);
    const id = idDari(n), c = cs.find(x => x.id === id) || cs[0], ms = milik(semua, id);
    const m = ms.find(x => x.nomor === n), k = ms.indexOf(m);
    nav(true); sidebar(cs, semua, n);
    if (!m || c.demo || (!m.published && me.role !== 'dosen')) { app.innerHTML = '<div class="narrow"><div class="box">Pertemuan ini belum dibuka.</div></div>'; return; }
    if (!ikut(id)) { app.innerHTML = '<div class="narrow"><div class="box">Akunmu belum terdaftar di mata kuliah ini.</div></div>'; return; }
    const [isi, qs, d] = await Promise.all([API.content(n), API.questions(n), API.myData(me.nim)]);
    const used = d.attempts.filter(a => a.nomor === n), sub = d.submissions.find(s => s.nomor === n);
    const sims = window.SIMS[m.sim] || [];
    const jump = [['materi','book','Materi'], sims.length && ['sims','flask','Animasi & Simulasi'], qs.length && ['quiz','check','Kuis'], isi.tugas && ['tugas','pen','Tugas']].filter(Boolean);
    app.innerHTML = `<div class="narrow"><div class="crumb"><a href="${c.slug}">${esc(c.nama)}</a>${icon('right')}<span>Pertemuan ${urut(n)}</span></div>
      <h1>${esc(m.judul)}</h1>${info(m)}${isi.slide ? `<p class="pemandu"><a class="btn" href="#/slide/${n}">${icon('screen')} Buka slide pemandu</a></p>` : ''}<div class="jump">${jump.map(([id,i,t]) => `<button type="button" data-go="${id}">${icon(i)} ${t}</button>`).join('')}</div>
      <div class="card lesson" id="materi">${isi.konten || '<p class="mute">Materi sedang disiapkan.</p>'}</div>
      <div id="sims"></div>
      ${qs.length ? `<form class="card" id="quiz"><h2>Kuis</h2><p class="mute">Maksimal 3 kali; nilai tertinggi yang dipakai. Sudah dipakai: ${used.length}${used.length ? ` · terbaik ${fmt(Math.max(...used.map(a => +a.skor)))}` : ''}</p>
        ${qs.map((q,i) => `<div class="q"><p><b>${i+1}.</b> ${q.teks}</p>${q.opsi.map((o,j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${o}</label>`).join('')}<p class="mute" id="r${i}"></p></div>`).join('')}
        <button ${used.length >= 3 || me.role === 'dosen' ? 'disabled' : ''}>Kirim jawaban</button><p id="skor"></p></form>` : ''}
      ${isi.tugas ? `<form class="card" id="tugas"><h2>Tugas</h2><p>${isi.tugas}</p><textarea rows="6" maxlength="5000" required placeholder="Tulis jawaban atau tempel tautan berkas (Google Drive, dsb.)">${esc(sub?.isi)}</textarea>
        <p class="mute">${sub?.nilai != null ? `Nilai: ${sub.nilai}` : sub ? 'Sudah dikirim, menunggu dinilai.' : ''}</p>
        <button ${sub?.nilai != null || me.role === 'dosen' ? 'disabled' : ''}>Simpan tugas</button><p id="tmsg"></p></form>` : ''}
      <div class="pager">${k > 0 ? `<a class="btn alt" href="#/p/${n-1}">← Pertemuan ${urut(n-1)}</a>` : '<span></span>'}${k < ms.length - 1 ? `<a class="btn alt" href="#/p/${n+1}">Pertemuan ${urut(n+1)} →</a>` : '<span></span>'}</div></div>`;
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const t = document.getElementById(b.dataset.go); window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' }); });
    sims.forEach(make => { const box = document.createElement('div'); box.className = 'card'; document.getElementById('sims').append(box); make(box); });
    math();
    const quiz = document.getElementById('quiz');
    if (quiz) quiz.onsubmit = async ev => {
      ev.preventDefault();
      const out = document.getElementById('skor'), tombol = quiz.querySelector('button');
      tombol.disabled = true; out.textContent = 'Mengirim…';
      try {
        const r = await API.submitQuiz(n, qs.map((_,i) => +quiz.elements['q'+i].value));
        r.benar.forEach((ok,i) => { const p = document.getElementById('r'+i); p.className = ok ? 'okmsg' : 'err'; p.textContent = (ok ? '✓ Benar. ' : '✗ Belum tepat. ') + (r.pembahasan ? r.pembahasan[i] : ''); });
        out.textContent = `Nilai: ${fmt(r.skor)} (percobaan ${r.percobaan} dari 3)`;
        quiz.querySelector('button').disabled = r.percobaan >= 3 || r.skor === 100;
        math();
      } catch (e) { out.textContent = e.message; tombol.disabled = false; }
    };
    const tugas = document.getElementById('tugas');
    if (tugas) tugas.onsubmit = async ev => {
      ev.preventDefault();
      const out = document.getElementById('tmsg');
      try { await API.submitAssignment(n, tugas.querySelector('textarea').value.trim()); out.textContent = 'Tersimpan.'; } catch (e) { out.textContent = e.message; }
    };
  }

  async function slidePemandu(n, awal) {
    const h = location.hash, id = idDari(n), kembali = '#/p/' + n;
    const [cs, ms] = await Promise.all([daftarKursus(), API.meetings()]);
    const c = cs.find(x => x.id === id), m = ms.find(x => x.nomor === n);
    const tolak = pesan => { nav(true); sidebar(cs, ms, n); app.innerHTML = `<div class="narrow"><div class="box">${pesan}</div></div>`; };
    if (!c || !m || (!m.published && me.role !== 'dosen')) return tolak('Pertemuan ini belum dibuka.');
    if (!ikut(id)) return tolak('Akunmu belum terdaftar di mata kuliah ini.');
    const isi = await API.content(n);
    if (location.hash !== h) return; // sudah pindah halaman selagi memuat
    if (!isi.slide) return tolak('Slide pertemuan ini belum tersedia.');
    app.innerHTML = `<div class="narrow"><a class="btn alt" href="${kembali}">← Kembali ke materi</a></div>`;
    Slide.buka({ html: isi.slide, judul: `${c.nama} · Pertemuan ${urut(n)}`, kembali, dosen: me.role === 'dosen', awal,
      rumus: math, pindah: k => history.replaceState(null, '', `#/slide/${n}/${k}`) });
  }

  // simulasi dan animasi terbuka untuk siapa saja
  async function simulasi(sim) {
    const [cs, ms] = await Promise.all([daftarKursus(), API.meetings()]);
    nav(true); sidebar(cs, ms, 0, sim ? 'ml' : undefined);
    app.innerHTML = `<div class="narrow"><div class="crumb"><a href="#/kursus">Mata Kuliah</a>${icon('right')}<span>Simulasi & Animasi</span></div>
      <h1>Simulasi & Animasi</h1><p class="mute">Bisa dicoba tanpa login. Geser pengaturnya dan lihat hasilnya berubah.</p></div>`;
    const wrap = app.querySelector('.narrow');
    ms.filter(m => (m.published || idDari(m.nomor) === 'ml') && window.SIMS[m.sim] && (!sim || sim === m.sim)).forEach(m => {
      const h = document.createElement('h2'); h.className = 'sec'; h.textContent = `${cs.find(x => x.id === idDari(m.nomor))?.nama || ''} · Pertemuan ${urut(m.nomor)} · ${m.judul}`; wrap.append(h);
      window.SIMS[m.sim].forEach(make => { const box = document.createElement('div'); box.className = 'card'; wrap.append(box); make(box); });
    });
    math();
  }

  async function loginPage(aktivasi) {
    const [cs, ms] = await Promise.all([daftarKursus(), API.meetings()]);
    nav(true); sidebar(cs, ms);
    if (API.terbatas) {
      app.innerHTML = `<div class="login"><h1>Masuk</h1><p>Akun kelas belum dibuka. Materi, kuis, tugas, dan nilai tersedia setelah dosen mengaktifkannya.</p>
        <p><a class="btn" href="#/simulasi">${icon('flask')} Coba simulasi</a></p></div>`;
      return;
    }
    app.innerHTML = `<div class="login"><h1>${aktivasi ? 'Aktivasi akun dosen' : 'Masuk'}</h1>
      <p>${aktivasi ? 'Khusus dosen: isi NIP, kode aktivasi, dan password baru.' : 'Pakai NIM dan password yang ada di kartu login dari dosen.'}</p>
      <form><label>${aktivasi ? 'NIP' : 'NIM / NIP'}<input name="nim" required autocomplete="username" autocapitalize="characters"></label>
      ${aktivasi ? '<label>Kode aktivasi<input name="kode" required></label>' : ''}
      <label>${aktivasi ? 'Password baru (min. 8 karakter)' : 'Password'}<input name="pw" type="password" minlength="8" required autocomplete="${aktivasi ? 'new' : 'current'}-password"></label>
      <button>${icon('login')} ${aktivasi ? 'Aktifkan' : 'Masuk'}</button><p class="err" id="e"></p></form>
      <p class="note">Hanya mahasiswa yang sudah didaftarkan dosen. Lupa password? Hubungi dosen pengampu.</p>
      <p><a href="${aktivasi ? '#/masuk' : '#/aktivasi'}">${aktivasi ? 'Sudah punya akun? Masuk' : 'Dosen: aktivasi pertama kali'}</a></p></div>`;
    app.querySelector('form').onsubmit = async ev => {
      ev.preventDefault();
      const f = ev.target.elements, nim = f.nim.value.trim().toUpperCase();
      try {
        aktivasi ? await API.activate(nim, f.kode.value.trim(), f.pw.value) : await API.login(nim, f.pw.value);
        const next = sessionStorage.getItem('next'); sessionStorage.removeItem('next');
        const u = await API.session();
        const kelas = kursusPeserta(u);
        location.hash = next || (u?.role === 'dosen' ? '#/dosen' : kelas.length > 1 ? '#/kursus' :
          kelas.length === 1 ? KURSUS[kelas[0]].slug : '#/babyshark');
      } catch (e) {
        document.getElementById('e').textContent = e.message;
      }
    };
  }

  async function nilai() {
    if (!peserta()) { location.hash = '#/babyshark'; return; }
    const [cs, ms, d, bk, tg] = await Promise.all([daftarKursus(), API.meetings(), API.myData(me.nim), API.quizMeetings(), API.taskMeetings()]);
    const show = v => v ?? '—';
    nav(true); sidebar(cs, ms);
    app.innerHTML = `<div class="narrow"><h1>Nilai Saya</h1><p class="mute">${esc(me.nama)} · ${esc(me.nim)}${me.sampai ? ' · akun berlaku sampai ' + tglIndo(me.sampai) : ''}</p>${cs.filter(c => !c.demo && ikut(c.id)).map(c => {
      const r = rekap(me.nim, d, milik(ms, c.id), c, bk, tg);
      return `<div class="card"><h2>${esc(c.nama)}</h2><div class="table"><table>
      ${[['Rata-rata kuis', fmt(r.kuis)], ['Rata-rata tugas', fmt(r.tugas)], [`Tugas & kuis (${c.bobot_tugas}%)`, fmt(r.gabungan)], [`UTS (${c.bobot_uts}%)`, show(r.uts)],
         [`UAS (${c.bobot_uas}%)`, show(r.uas)], [`Kehadiran (${c.bobot_hadir}%)`, show(r.kehadiran)], [r.lengkap ? 'Nilai akhir' : 'Nilai sementara', `${fmt(r.akhir)}${r.lengkap ? ' · ' + r.huruf : ''}`]]
        .map(([a,b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div></div>`;
    }).join('')}</div>`;
  }

  function csv(name, rows) {
    // tanda kutip awal mencegah isi sel dijalankan sebagai rumus oleh Excel
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g,'""') + '"'; };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }

  // ubah isi berkas CSV menjadi baris "NIM;Nama"; kolom dicari dari judulnya bila ada
  function bacaCsv(isi) {
    const baris = isi.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim());
    if (!baris.length) return '';
    const pisah = (baris[0].match(/[;\t,]/) || [';'])[0];
    const urai = l => {
      const o = ['']; let kutip = false;
      for (let i = 0; i < l.length; i++) {
        const c = l[i];
        if (kutip) { if (c !== '"') o[o.length-1] += c; else if (l[i+1] === '"') { o[o.length-1] += c; i++; } else kutip = false; }
        else if (c === '"') kutip = true; else if (c === pisah) o.push(''); else o[o.length-1] += c;
      }
      return o.map(x => x.trim());
    };
    let data = baris.map(urai), iNim = 0, iNama = 1;
    const judul = data[0].map(x => x.toLowerCase()), a = judul.findIndex(x => /^(nim|npm)/.test(x)), b = judul.findIndex(x => x.startsWith('nama'));
    if (a >= 0 && b >= 0) { iNim = a; iNama = b; data = data.slice(1); }
    return data.map(r => `${r[iNim] || ''};${r[iNama] || ''}`).join('\n');
  }

  let cetak = [];
  async function kartu() {
    if (me.role !== 'dosen') { location.hash = '#/'; return; }
    const [cs, ro] = await Promise.all([daftarKursus(), API.roster()]);
    const c = cs[0];
    const daftar = ro.filter(x => x.role === 'mahasiswa' && cetak.includes(x.nim));
    if (!daftar.length) { location.hash = '#/dosen'; return; }
    const alamat = location.origin + location.pathname + '#/masuk';
    if (daftar.length === 1) document.title = `Kartu login ${daftar[0].nim} ${daftar[0].nama}`;
    else document.title = 'Kartu login Ruang Bertumbuh';
    app.innerHTML = `<style>@page{size:A6 landscape;margin:0}</style><div class="cetak">
      <div class="noprint"><p><button id="print">Cetak / simpan PDF (${daftar.length} halaman)</button> <a class="btn alt" href="#/dosen">Kembali</a></p>
      <p class="mute">Satu halaman untuk satu mahasiswa. Di jendela cetak, pilih "Simpan sebagai PDF". Untuk dikirim satu per satu, pakai tombol Kartu di baris mahasiswa.</p></div>
      ${daftar.map(m => `<section class="kartu"><div class="kop">${icon('sprout')}<b>Ruang Bertumbuh</b><span>${esc(c.universitas)}</span></div>
        <div class="isi"><h2>${esc(m.nama)}</h2><p class="kelas">${[...cs.filter(x => ikut(x.id, m)).map(x => `${x.nama} · ${x.kode}`), m.babyshark && 'BabyShark'].filter(Boolean).map(esc).join(' · ')}</p>
        <dl><div><dt>NIM</dt><dd>${esc(m.nim)}</dd></div><div><dt>Password</dt><dd>${esc(m.kartu)}</dd></div></dl>
        <p>Alamat: <b>${esc(alamat)}</b></p><p>Berlaku sampai <b>${tglIndo(m.sampai)}</b></p>
        <p class="pesan">Simpan kartu ini. Jangan beritahukan password kepada siapa pun.</p></div></section>`).join('')}</div>`;
    document.getElementById('print').onclick = () => window.print();
  }

  async function dosen() {
    if (me.role !== 'dosen') { location.hash = '#/'; return; }
    const [cs, semuaMs, ro, d, bk, tg, sem] = await Promise.all([daftarKursus(), API.meetings(), API.roster(), API.allData(), API.quizMeetings(), API.taskMeetings(), API.seminars()]);
    const kelasAktif = cs.filter(c => !c.demo);
    const c = kelasAktif.find(x => x.id === mkRekap) || kelasAktif[0], mk = c.id, ms = milik(semuaMs, mk);
    const mlAktif = kelasAktif.some(x => x.id === 'ml');
    const masuk = d.submissions.filter(s => idDari(s.nomor) === mk);
    const [bs, kini] = await Promise.all([API.babyshark(), API.today()]);
    const semua = ro.filter(x => x.role === 'mahasiswa'), mhs = semua.filter(x => ikut(mk, x));
    const rows = mhs.map(m => ({ ...m, ...rekap(m.nim, d, ms, c, bk, tg) }));
    app.innerHTML = `<div class="wrap"><h1>Rekap Dosen</h1><p><label>Mata kuliah <select id="pilihmk">${kelasAktif.map(x => `<option value="${x.id}" ${x.id === mk ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select></label></p>
      <div class="card"><h2>Rekap nilai ${esc(c.nama)} (${mhs.length} mahasiswa)</h2><button id="csv">Unduh CSV</button>
      <div class="table"><table><tr><th>NIM</th><th>Nama</th><th>Kuis</th><th>Tugas</th><th>UTS</th><th>UAS</th><th>Hadir</th><th>Akhir</th><th></th></tr>
      ${rows.map(r => `<tr data-nim="${esc(r.nim)}"><td>${esc(r.nim)}</td><td>${esc(r.nama)}</td><td>${fmt(r.kuis)}</td><td>${fmt(r.tugas)}</td>
        ${['uts','uas','kehadiran'].map(k => `<td><input type="number" min="0" max="100" step="0.01" name="${k}" value="${r[k] ?? ''}"></td>`).join('')}
        <td>${fmt(r.akhir)} ${r.lengkap ? r.huruf : ''}</td><td><button class="ghost" data-act="save">Simpan</button></td></tr>`).join('')}</table></div><p id="msg"></p></div>
    <div class="card"><h2>Tugas masuk</h2><div class="table"><table><tr><th>NIM</th><th>Pert.</th><th>Jawaban</th><th>Nilai</th><th></th></tr>
      ${masuk.map(s => `<tr data-nim="${esc(s.nim)}" data-n="${s.nomor}"><td>${esc(s.nim)}</td><td>${urut(s.nomor)}</td><td style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s.isi)}</td>
        <td><input type="number" min="0" max="100" name="nilai" value="${s.nilai ?? ''}"></td><td><button class="ghost" data-act="grade">Simpan</button></td></tr>`).join('') || '<tr><td colspan="5">Belum ada.</td></tr>'}</table></div></div>
    <div class="card"><h2>Peserta dan tim BabyShark</h2><p class="mute">Unggah CSV berisi NIM dan Nama, atau ketik satu mahasiswa per baris: <code>NIM;Nama</code>. Akun baru langsung aktif <b>5 bulan</b> sejak ditambahkan, lengkap dengan password untuk kartu login.</p>
      <p><input type="file" id="berkas" accept=".csv,.txt,text/csv" aria-label="Berkas CSV"></p>
      <textarea id="baru" rows="4" placeholder="NIM;Nama Mahasiswa"></textarea><p><button id="add">Aktifkan di Struktur Atom</button> <button id="addkk">Aktifkan di Kimia Kuantum</button> ${mlAktif ? '<button id="addml">Aktifkan di Matematika Lanjut</button>' : ''} <button id="addbs">Aktifkan sebagai anggota BabyShark</button></p>
      <p class="okmsg" role="status">${esc(pesanPeserta)}</p>
      <div class="table"><table class="peserta"><tr><th><input type="checkbox" id="semuapilih" aria-label="Pilih semua"></th><th>NIM</th><th>Nama</th><th>Struktur Atom</th><th>Kimia Kuantum</th>${mlAktif ? '<th>Matematika Lanjut</th>' : ''}<th>BabyShark</th><th>Password</th><th>Berlaku sampai</th><th></th></tr>
      ${semua.map(m => `<tr data-nim="${esc(m.nim)}"><td><input type="checkbox" data-pilih="${esc(m.nim)}" aria-label="Pilih ${esc(m.nama)}" ${pilih.has(m.nim) ? 'checked' : ''}></td><td>${esc(m.nim)}</td><td>${esc(m.nama)}</td><td>${m.matkul ? '✓' : '—'}</td><td>${m.kk ? '✓' : '—'}</td>${mlAktif ? `<td>${m.ml ? '✓' : '—'}</td>` : ''}<td><input type="checkbox" data-bs="${esc(m.nim)}" aria-label="Anggota BabyShark" ${m.babyshark ? 'checked' : ''}></td><td><code>${esc(m.kartu)}</code></td>
        <td>${tglIndo(m.sampai)}${m.sampai < kini ? ' <b class="err">habis</b>' : ''}</td>
        <td><button class="ghost" data-act="card">Kartu</button> <button class="ghost" data-act="reset">Ganti password</button> ${mlAktif && m.ml ? '<button class="ghost" data-act="revoke-ml">Cabut akses Matematika Lanjut</button> ' : ''}<button class="ghost" data-act="remove">Hapus akun LMS</button></td></tr>`).join('')}</table></div>
      <p class="aksi"><button id="cetak">Cetak kartu yang dipilih</button> <label>Perpanjang yang dipilih sampai <input type="date" id="sampai"></label> <button id="perpanjang">Perpanjang</button> <button class="ghost" id="akun">Unduh daftar akun (CSV)</button></p></div>
    <div class="card"><h2>Buka / tutup pertemuan ${esc(c.nama)}</h2>${ms.map(m => `<label style="display:block"><input type="checkbox" data-pub="${m.nomor}" ${m.published ? 'checked' : ''}> ${urut(m.nomor)}. ${esc(m.judul)}</label>`).join('')}</div>
    <div class="card"><h2>Materi seminar</h2><p class="mute">Tampil untuk umum di tab Materi Seminar. Tautan bisa berupa slide Google Drive, Canva, atau halaman lain.</p>
      <form id="sem" class="form2"><input name="judul" placeholder="Judul materi" required><input name="acara" placeholder="Nama acara"><input name="audiens" placeholder="Audiens (mis. Mahasiswa)">
        <input name="durasi" placeholder="Durasi (mis. 60 menit)"><input name="tautan" type="url" pattern="https?://.*" placeholder="Tautan https://…"><input name="ringkasan" placeholder="Ringkasan singkat"><button>Tambah materi seminar</button></form>
      <div class="table"><table>${sem.map(s => `<tr><td>${esc(s.judul)}</td><td>${esc(s.acara)}</td><td><button class="ghost" data-sem="${s.id}">Hapus</button></td></tr>`).join('')}</table></div></div>
    <div class="card"><h2>Materi BabyShark</h2><p class="mute">Hanya terlihat oleh anggota BabyShark dan dosen.</p>
      <form id="bs" class="form2"><select name="kategori" aria-label="Kategori">${Object.entries(KATEGORI).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select><input name="judul" placeholder="Judul materi" required>
        <input name="tautan" type="url" pattern="https?://.*" placeholder="Tautan https://…"><input name="ringkasan" placeholder="Ringkasan singkat"><button>Tambah materi BabyShark</button></form>
      <div class="table"><table>${bs.map(s => `<tr><td>${esc(s.judul)}</td><td>${esc(s.kategori)}</td><td><button class="ghost" data-hapusbs="${s.id}">Hapus</button></td></tr>`).join('')}</table></div></div></div>`;
    const run = async fn => { try { await fn(); await dosen(); } catch (e) { alert(e.message); } };
    document.getElementById('pilihmk').onchange = ev => { mkRekap = ev.target.value; run(() => {}); };
    document.getElementById('csv').onclick = () => csv(`rekap-nilai-${mk}.csv`, [['NIM','Nama','Kuis','Tugas','UTS','UAS','Kehadiran','Nilai Akhir','Huruf','Status'],
      ...rows.map(r => [r.nim, r.nama, fmt(r.kuis), fmt(r.tugas), r.uts, r.uas, r.kehadiran, fmt(r.akhir), r.huruf, r.lengkap ? 'lengkap' : 'sementara'])]);
    pesanPeserta = '';
    document.getElementById('akun').onclick = () => csv('akun-mahasiswa.csv', [['NIM','Nama','Password','Berlaku sampai'], ...semua.map(m => [m.nim, m.nama, m.kartu, m.sampai])]);
    document.getElementById('berkas').onchange = async ev => {
      const f = ev.target.files[0]; if (f) document.getElementById('baru').value = bacaCsv(await f.text());
    };
    const tambah = grup => () => run(async () => {
      const list = document.getElementById('baru').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
        const [, nim = '', nama = ''] = l.match(/^([^;\t,]*)[;\t,](.*)$/) || [];
        const row = { nim: nim.trim().toUpperCase(), nama: nama.trim() };
        if (!/^[A-Z0-9]{5,25}$/.test(row.nim) || !row.nama) throw new Error('Baris tidak valid: ' + l);
        return row;
      });
      if (!list.length) throw new Error('Isi daftar mahasiswa dulu.');
      const r = await API.addRoster(list, grup);
      pilih = new Set(r.baru);
      pesanPeserta = `${r.baru.length} akun baru aktif${r.sudahAda ? `, ${r.sudahAda} sudah ada (password dan masa aktif tidak berubah)` : ''}.${r.baru.length ? ' Akun baru sudah dicentang: tekan "Cetak kartu yang dipilih".' : ''}`;
    });
    document.getElementById('add').onclick = tambah('matkul');
    document.getElementById('addkk').onclick = tambah('kk');
    if (mlAktif) document.getElementById('addml').onclick = tambah('ml');
    document.getElementById('addbs').onclick = tambah('babyshark');
    const kotak = [...app.querySelectorAll('[data-pilih]')];
    const catat = () => { pilih = new Set(kotak.filter(x => x.checked).map(x => x.dataset.pilih)); };
    kotak.forEach(x => x.onchange = catat);
    document.getElementById('semuapilih').onchange = ev => { kotak.forEach(x => x.checked = ev.target.checked); catat(); };
    const bukaKartu = nims => { if (!nims.length) return alert('Centang mahasiswa dulu.'); cetak = nims; location.hash = '#/kartu'; };
    document.getElementById('cetak').onclick = () => { catat(); bukaKartu([...pilih]); };
    document.getElementById('perpanjang').onclick = () => {
      catat();
      const t = document.getElementById('sampai').value;
      if (!pilih.size) return alert('Centang mahasiswa dulu.');
      if (!t) return alert('Pilih tanggalnya dulu.');
      if (confirm(`Atur masa aktif ${pilih.size} akun sampai ${tglIndo(t)}?`)) run(async () => { await API.extend([...pilih], t); pesanPeserta = `${pilih.size} akun diatur berlaku sampai ${tglIndo(t)}.`; });
    };
    app.querySelectorAll('[data-bs]').forEach(x => x.onchange = () => run(() => API.setBabyShark(x.dataset.bs, x.checked)));
    document.getElementById('bs').onsubmit = ev => {
      ev.preventDefault();
      const row = Object.fromEntries([...new FormData(ev.target)].map(([k,v]) => [k, v.trim()]));
      run(() => API.addBabyShark(row));
    };
    app.querySelectorAll('[data-hapusbs]').forEach(b => b.onclick = () => { if (confirm('Hapus materi BabyShark ini?')) run(() => API.removeBabyShark(+b.dataset.hapusbs)); });
    document.getElementById('sem').onsubmit = ev => {
      ev.preventDefault();
      const row = Object.fromEntries([...new FormData(ev.target)].map(([k,v]) => [k, v.trim()]));
      run(() => API.addSeminar(row));
    };
    app.querySelectorAll('[data-sem]').forEach(b => b.onclick = () => { if (confirm('Hapus materi seminar ini?')) run(() => API.removeSeminar(+b.dataset.sem)); });
    app.querySelectorAll('[data-pub]').forEach(x => x.onchange = () => run(() => API.publish(+x.dataset.pub, x.checked)));
    app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const tr = b.closest('tr'), nim = tr.dataset.nim, val = k => { const v = tr.querySelector(`[name=${k}]`).value; return v === '' ? null : +v; };
      const act = b.dataset.act;
      if (act === 'save') run(() => API.saveScore({ nim, mk, uts: val('uts'), uas: val('uas'), kehadiran: val('kehadiran') }));
      if (act === 'grade') run(() => API.gradeSubmission(nim, +tr.dataset.n, val('nilai')));
      if (act === 'card') bukaKartu([nim]);
      if (act === 'reset' && confirm(`Ganti password ${nim}? Password di kartu lama tidak berlaku lagi.`)) run(() => API.resetAccount(nim));
      if (act === 'revoke-ml' && confirm(`Cabut akses Matematika Lanjut untuk ${nim}? Riwayat kuis, tugas, dan nilai tetap tersimpan.`)) run(() => API.revokeMathAccess(nim));
      if (act === 'remove' && confirm(`Hapus akun LMS ${nim} beserta kuis, tugas, dan nilai seluruh mata kuliah?`)) run(() => API.removeStudent(nim));
    });
  }

  function math(el = app) {
    if (window.renderMathInElement) renderMathInElement(el, { delimiters: [{left:'$$',right:'$$',display:true},{left:'\\(',right:'\\)',display:false}] });
  }

  let lalu = null;
  const judulAwal = document.title;
  async function route() {
    if (!window.API) { nav(false); app.innerHTML = '<div class="narrow"><div class="box"><h2>Belum tersambung ke database</h2><p>Isi <code>assets/config.js</code> sesuai petunjuk di README.</p></div></div>'; return; }
    try {
      if (!app.firstElementChild) app.innerHTML = '<p class="narrow mute">Memuat…</p>';
      me = await API.session();
      const h = location.hash, p = h.match(/^#\/p\/(\d+)$/), s = h.match(/^#\/slide\/(\d+)(?:\/(\d+))?$/);
      window.Slide?.tutup();
      if (cari.open) cari.close();
      document.title = judulAwal;
      side.hidden = true; nav(false);
      if (h !== lalu) window.scrollTo(0, 0);
      lalu = h;
      if (h === '#/masuk' || h === '#/aktivasi') await loginPage(h === '#/aktivasi');
      else if ((p || s || h === '#/nilai' || h === '#/dosen' || h === '#/kartu') && !me) { sessionStorage.setItem('next', h); location.hash = '#/masuk'; }
      else if (p) await meeting(+p[1]);
      else if (s) await slidePemandu(+s[1], +s[2] || 1);
      else if (h === KURSUS.sa.slug) await kursus('sa');
      else if (h === KURSUS.kk.slug) await kursus('kk');
      else if (h === KURSUS.ml.slug) await kursus('ml');
      else if (h.startsWith('#/simulasi/ml-')) {
        const sim = h.slice('#/simulasi/'.length);
        await simulasi(Object.hasOwn(window.SIMS, sim) ? sim : undefined);
      }
      else if (h === '#/simulasi') await simulasi();
      else if (h === '#/nilai') await nilai();
      else if (h === '#/kartu') await kartu();
      else if (h === '#/dosen') { const [cs, ms] = await Promise.all([daftarKursus(), API.meetings()]); nav(true); sidebar(cs, ms); await dosen(); }
      else await home({ '#/seminar':'seminar', '#/babyshark':'babyshark', '#/materi':'materi', '#/kursus':'kursus' }[h]);
    } catch (e) { app.innerHTML = `<div class="narrow"><div class="box err">Terjadi kesalahan: ${esc(e.message)}</div></div>`; }
  }
  window.addEventListener('hashchange', route);
  route();
})();
