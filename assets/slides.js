// Slide pemandu per pertemuan. Berkas ini hanya mesin tampilan; isi slide tersimpan di database.
// Format isi: deretan <section data-judul="…" data-bagian="…" data-catatan="…">.
window.Slide = (() => {
  let aktif = null;

  function tutup() {
    if (!aktif) return;
    removeEventListener('keydown', aktif.tombol);
    removeEventListener('resize', aktif.ukur);
    clearInterval(aktif.jam);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    aktif.el.remove();
    document.body.classList.remove('ada-dek');
    aktif = null;
  }

  function buka({ html, judul, kembali, dosen, awal = 1, rumus, pindah }) {
    tutup();
    const el = document.createElement('div');
    el.className = 'dek';
    el.innerHTML = `<div class="dek-panggung"><div class="dek-layar"><div class="dek-kop"><b>ruang <span>bertumbuh</span></b><nav></nav><small></small></div>${html}<div class="dek-hitam" hidden></div></div></div>
      <div class="dek-catatan" hidden></div><div class="dek-ikhtisar" hidden></div>
      <div class="dek-alat"><a href="${kembali}">← Materi</a>
        <span class="dek-nav"><button type="button" data-a="mundur" aria-label="Slide sebelumnya">◀</button><output></output><button type="button" data-a="maju" aria-label="Slide berikutnya">▶</button></span>
        <button type="button" data-a="jam" title="Mulai atau jeda (T). Klik dua kali untuk mengulang.">⏱ <span>00:00</span></button>
        <button type="button" data-a="ikhtisar" title="Ikhtisar (O)">▦ <span>Ikhtisar</span></button>
        ${dosen ? '<button type="button" data-a="catatan" title="Catatan dosen (N)">✎ <span>Catatan</span></button>' : ''}
        <button type="button" data-a="penuh" title="Layar penuh (F)">⛶ <span>Layar penuh</span></button></div>`;
    document.body.append(el);
    document.body.classList.add('ada-dek');

    const $ = s => el.querySelector(s), layar = $('.dek-layar'), panggung = $('.dek-panggung');
    const slide = [...layar.querySelectorAll(':scope > section')];
    $('.dek-kop small').textContent = judul;
    if (!slide.length) { layar.insertAdjacentHTML('beforeend', '<section class="ada"><h2>Slide belum tersedia.</h2></section>'); return void (aktif = { el, tombol() {}, ukur() {}, jam: 0 }); }

    slide.forEach(s => {
      const isi = document.createElement('div'); isi.className = 'isi';
      isi.append(...s.childNodes); s.append(isi);
      s.querySelectorAll('.balik').forEach(k => { k.tabIndex = 0; k.setAttribute('role', 'button'); });
    });
    const bagian = [...new Set(slide.map(s => s.dataset.bagian).filter(Boolean))];
    const nav = $('.dek-kop nav');
    bagian.forEach(b => { const t = document.createElement('button'); t.type = 'button'; t.textContent = b; t.onclick = () => ke(slide.findIndex(s => s.dataset.bagian === b)); nav.append(t); });

    let i = 0;
    const baca = () => el.classList.contains('baca');
    // isi yang terlalu tinggi diperkecil supaya tetap muat di satu slide
    function pas(s) {
      const isi = s.firstElementChild; isi.style.zoom = '';
      if (baca()) return;
      const muat = 604;
      if (isi.scrollHeight > muat + 2) isi.style.zoom = Math.max(.6, muat / isi.scrollHeight);
    }
    function siapkan(s) {
      s.querySelectorAll('[data-sim]:not([data-jadi])').forEach(wadah => {
        const [kunci, n] = wadah.dataset.sim.split(':'), buat = window.SIMS && window.SIMS[kunci] && window.SIMS[kunci][+n || 0];
        wadah.dataset.jadi = '1';
        if (buat) buat(wadah);
      });
    }
    function ke(n, lengkap) {
      const lama = i;
      i = Math.max(0, Math.min(slide.length - 1, n));
      slide.forEach((s, k) => { s.classList.toggle('ada', k === i); s.classList.toggle('lewat', k < i); });
      const s = slide[i];
      siapkan(s);
      // mundur: semua tahap langsung tampil
      if (lengkap || i < lama) s.querySelectorAll('.tahap > *').forEach(x => x.classList.add('muncul'));
      layar.classList.toggle('di-sampul', s.classList.contains('sampul'));
      [...nav.children].forEach(t => t.classList.toggle('on', t.textContent === s.dataset.bagian));
      $('output').textContent = `${i + 1} / ${slide.length}`;
      $('.dek-catatan').textContent = s.dataset.catatan || 'Tidak ada catatan untuk slide ini.';
      pas(s);
      pindah && pindah(i + 1);
    }
    function maju() {
      const sisa = slide[i].querySelector('.tahap > :not(.muncul)');
      if (sisa && !baca()) sisa.classList.add('muncul'); else if (i < slide.length - 1) ke(i + 1);
    }
    function ikhtisar(buka_) {
      const k = $('.dek-ikhtisar');
      k.hidden = !(buka_ ?? k.hidden);
      if (k.hidden) return;
      k.innerHTML = '';
      slide.forEach((s, n) => {
        const t = document.createElement('button'); t.type = 'button'; t.className = n === i ? 'on' : '';
        const nomor = document.createElement('b'); nomor.textContent = n + 1;
        t.append(nomor, document.createTextNode(s.dataset.judul || 'Slide'));
        t.onclick = () => { k.hidden = true; ke(n); };
        k.append(t);
      });
    }
    let detik = 0;
    const tulisJam = () => { $('[data-a=jam] span').textContent = `${String(Math.floor(detik / 60)).padStart(2, '0')}:${String(detik % 60).padStart(2, '0')}`; };
    function jam() {
      if (aktif.jam) { clearInterval(aktif.jam); aktif.jam = 0; }
      else aktif.jam = setInterval(() => { detik++; tulisJam(); }, 1000);
      $('[data-a=jam]').classList.toggle('on', !!aktif.jam);
    }
    const penuh = () => { document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen && el.requestFullscreen().catch(() => {}); };
    const catatan = () => { if (dosen) { const c = $('.dek-catatan'); c.hidden = !c.hidden; } };
    const aksi = { maju, mundur: () => ke(i - 1), jam, ikhtisar: () => ikhtisar(), catatan, penuh };

    el.addEventListener('click', e => {
      const t = e.target;
      const alat = t.closest('[data-a]');
      if (alat) { aksi[alat.dataset.a](); alat.blur(); return; }
      const pilihan = t.closest('.opsi > button');
      if (pilihan) {
        const kotak = pilihan.parentElement, semua = [...kotak.querySelectorAll(':scope > button')], benar = semua[+kotak.dataset.benar];
        semua.forEach(b => b.classList.remove('salah', 'benar'));
        pilihan.classList.add(pilihan === benar ? 'benar' : 'salah');
        kotak.classList.toggle('terjawab', pilihan === benar);
        return;
      }
      const tombolBuka = t.closest('button.buka');
      if (tombolBuka) { tombolBuka.nextElementSibling?.classList.toggle('tampak'); return; }
      const tab = t.closest('button[data-pilih]');
      if (tab) {
        const s = tab.closest('section');
        s.querySelectorAll('button[data-pilih]').forEach(b => b.classList.toggle('on', b === tab));
        s.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab.dataset.pilih; });
        pas(s); return;
      }
      t.closest('.balik')?.classList.toggle('putar');
    });
    $('[data-a=jam]').addEventListener('dblclick', () => { clearInterval(aktif.jam); aktif.jam = 0; detik = 0; tulisJam(); $('[data-a=jam]').classList.remove('on'); });

    const tombol = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea,dialog')) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ((k === ' ' || k === 'Enter') && e.target.closest?.('button,a,.balik')) {
        if (e.target.closest('.balik')) { e.preventDefault(); e.target.closest('.balik').classList.toggle('putar'); }
        return;
      }
      const peta = { ArrowRight: maju, PageDown: maju, ' ': maju, ArrowLeft: aksi.mundur, PageUp: aksi.mundur, Home: () => ke(0), End: () => ke(slide.length - 1),
        o: aksi.ikhtisar, n: catatan, t: jam, f: penuh, b: () => { const h = $('.dek-hitam'); h.hidden = !h.hidden; }, '.': () => { const h = $('.dek-hitam'); h.hidden = !h.hidden; },
        Escape: () => { $('.dek-ikhtisar').hidden = true; $('.dek-catatan').hidden = true; $('.dek-hitam').hidden = true; } };
      if (!peta[k] || (baca() && k !== 'o' && k !== 'Escape')) return;
      e.preventDefault(); peta[k]();
    };

    let x0 = null;
    panggung.addEventListener('pointerdown', e => { x0 = e.pointerType === 'touch' && !e.target.closest('input,select,canvas,button') ? e.clientX : null; });
    panggung.addEventListener('pointerup', e => { if (x0 === null || baca()) return; const d = e.clientX - x0; x0 = null; if (d < -60) maju(); else if (d > 60) ke(i - 1); });

    // layar lebar: panggung 1280×720 diskalakan; ponsel tegak: mode baca, slide tersusun ke bawah
    const ukur = () => {
      const sempit = innerWidth < 760 && innerHeight > innerWidth;
      el.classList.toggle('baca', sempit);
      if (sempit) { layar.style.transform = ''; slide.forEach(s => { siapkan(s); s.firstElementChild.style.zoom = ''; s.querySelectorAll('.tahap > *').forEach(x => x.classList.add('muncul')); }); return; }
      layar.style.transform = `translate(-50%,-50%) scale(${Math.min(panggung.clientWidth / 1280, panggung.clientHeight / 720)})`;
      pas(slide[i]);
    };

    aktif = { el, tombol, ukur, jam: 0 };
    addEventListener('keydown', tombol);
    addEventListener('resize', ukur);
    if (rumus) rumus(layar);
    ukur();
    ke(awal - 1, awal > 1);
    document.fonts?.ready.then(() => aktif && aktif.el === el && pas(slide[i]));
  }

  return { buka, tutup };
})();
