(() => {
  const bilangan = n => n.toLocaleString('id-ID', { maximumFractionDigits: 3 });
  const warna = ['#1e40af', '#b45309'];
  const konfigurasi = {
    deret: {
      judul: 'Jumlah parsial deret geometri',
      petunjuk: 'Amati jumlah parsial Sₙ. Bandingkan rasio di bawah, sama dengan, dan di atas 1.',
      label: 'Rasio r', min: 0.1, max: 1.15, langkah: 0.05, awal: 0.7,
      rentang: [1, 20], sumbu: 'n', legenda: ['Jumlah parsial', 'Limit'],
      kurva: r => [{ titik: true, nilai: n => r === 1 ? n : (1 - r ** n) / (1 - r) },
        ...(r < 1 ? [{ nilai: () => 1 / (1 - r) }] : [])],
      hasil: r => r < 1 ? 'Limit = ' + bilangan(1 / (1 - r)) : 'Deret divergen untuk rasio ini.'
    },
    taylor: {
      judul: 'Polinom Maclaurin untuk eˣ',
      petunjuk: 'Naikkan orde polinom dan bandingkan selisihnya dengan fungsi eˣ di sekitar x = 0.',
      label: 'Orde polinom', min: 0, max: 8, langkah: 1, awal: 2,
      rentang: [-2, 2], sumbu: 'x', legenda: ['eˣ', 'Polinom Maclaurin'],
      kurva: orde => [{ nilai: Math.exp }, { nilai: x => {
        let jumlah = 1;
        let suku = 1;
        for (let n = 1; n <= orde; n++) { suku *= x / n; jumlah += suku; }
        return jumlah;
      } }],
      hasil: (orde, kurva) => 'Galat mutlak di x = 2: ' + (Math.exp(2) - kurva[1].nilai(2)).toExponential(2)
    },
    euler: {
      judul: 'Bagian nyata dan imajiner dari eⁱ⁽ᵗ⁺φ⁾',
      petunjuk: 'Ubah fase φ. Kedua kurva bergeser bersama dan tetap terpisah seperempat periode.',
      label: 'Fase φ (radian)', min: 0, max: 6.28, langkah: 0.01, awal: 0,
      rentang: [0, 2 * Math.PI], sumbu: 't (rad)', legenda: ['cos(t + φ)', 'sin(t + φ)'],
      kurva: fase => [{ nilai: t => Math.cos(t + fase) }, { nilai: t => Math.sin(t + fase) }],
      hasil: fase => 'Pada t = 0: bagian nyata ' + bilangan(Math.cos(fase)) +
        ' dan bagian imajiner ' + bilangan(Math.sin(fase)) + '.'
    },
    kinetika: {
      judul: 'Peluruhan reaktan orde pertama',
      petunjuk: 'Ubah konstanta laju k. Grafik memperlihatkan konsentrasi yang tersisa sebagai fraksi terhadap konsentrasi awal.',
      label: 'k (menit⁻¹)', min: 0.05, max: 1, langkah: 0.05, awal: 0.2,
      rentang: [0, 20], sumbu: 't (menit)', legenda: ['[A](t) / [A]₀'],
      kurva: k => [{ nilai: t => Math.exp(-k * t) }],
      hasil: k => 'Waktu paruh = ' + bilangan(Math.log(2) / k) + ' menit.'
    },
    kotak: {
      judul: 'Partikel dalam kotak 1D',
      petunjuk: 'Pilih keadaan n. Bandingkan fungsi gelombang dan rapat probabilitas. Pada grafik, u = x/L dan ordinat diskalakan agar tak berdimensi.',
      label: 'Bilangan kuantum n', min: 1, max: 6, langkah: 1, awal: 1,
      rentang: [0, 1], sumbu: 'u = x/L', legenda: ['√L ψ(x)', 'L |ψ(x)|²'],
      kurva: n => [{ nilai: u => Math.SQRT2 * Math.sin(n * Math.PI * u) },
        { nilai: u => 2 * Math.sin(n * Math.PI * u) ** 2 }],
      hasil: n => 'Simpul interior: ' + (n - 1) + '. Energi Eₙ/E₁ = ' + n ** 2 + '.'
    }
  };

  function gambar(canvas, opsi, kurva) {
    const ctx = canvas.getContext('2d');
    const kiri = 62;
    const lebar = canvas.width - kiri - 26;
    const atas = 18;
    const tinggi = canvas.height - atas - 46;
    const [awal, akhir] = opsi.rentang;
    const data = kurva.map(({ titik, nilai }) => {
      const banyak = titik ? akhir - awal : 200;
      return Array.from({ length: banyak + 1 }, (_, i) => {
        const x = awal + (akhir - awal) * i / banyak;
        return [x, nilai(x)];
      });
    });
    const nilaiY = data.flatMap(d => d.map(([, y]) => y));
    const minY = Math.min(0, ...nilaiY);
    const maxY = Math.max(1, ...nilaiY);
    const posisiX = x => kiri + lebar * (x - awal) / (akhir - awal);
    const posisiY = y => atas + tinggi * (maxY - y) / (maxY - minY);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '15px system-ui';
    ctx.fillStyle = '#364566';
    ctx.strokeStyle = '#bec9e4';
    for (let i = 0; i <= 4; i++) {
      const y = minY + (maxY - minY) * i / 4;
      ctx.beginPath();
      ctx.moveTo(kiri, posisiY(y));
      ctx.lineTo(kiri + lebar, posisiY(y));
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(bilangan(y), kiri - 7, posisiY(y) + 5);
    }
    ctx.textAlign = 'center';
    const tandaX = kurva[0].titik ? [1, 5, 10, 15, 20] :
      Array.from({ length: 5 }, (_, i) => awal + (akhir - awal) * i / 4);
    tandaX.forEach(x => ctx.fillText(bilangan(x), posisiX(x), atas + tinggi + 19));
    ctx.fillText(opsi.sumbu, kiri + lebar / 2, canvas.height - 5);

    data.forEach((titik, i) => {
      ctx.strokeStyle = warna[i];
      ctx.fillStyle = warna[i];
      ctx.lineWidth = 3;
      if (kurva[i].titik) {
        titik.forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(posisiX(x), posisiY(y), 4, 0, 2 * Math.PI);
          ctx.fill();
        });
      } else {
        ctx.setLineDash(i === 0 ? [] : [8, 5]);
        ctx.beginPath();
        titik.forEach(([x, y], j) => {
          if (j === 0) ctx.moveTo(posisiX(x), posisiY(y));
          else ctx.lineTo(posisiX(x), posisiY(y));
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }

  function pasang(el, opsi) {
    el.innerHTML = `<h3>${opsi.judul}</h3><p>${opsi.petunjuk}</p>
      <label class="controls">${opsi.label} <input type="range" min="${opsi.min}" max="${opsi.max}"
      step="${opsi.langkah}" value="${opsi.awal}"> <output></output></label>
      <canvas width="620" height="310" role="img" aria-label="Grafik ${opsi.judul}"></canvas>
      <p class="mute" data-legenda></p><p aria-live="polite" data-hasil></p>`;
    const canvas = el.querySelector('canvas');
    const input = el.querySelector('input');
    input.addEventListener('input', perbarui);
    perbarui();
    function perbarui() {
      const nilai = Number(input.value);
      const kurva = opsi.kurva(nilai);
      const legenda = opsi.legenda.slice(0, kurva.length)
        .map((label, i) => label + (i === 0 ? ' (biru)' : ' (jingga putus-putus)'));
      el.querySelector('output').textContent = bilangan(nilai);
      el.querySelector('[data-legenda]').textContent = legenda.join(' · ');
      el.querySelector('[data-hasil]').textContent = opsi.hasil(nilai, kurva);
      gambar(canvas, opsi, kurva);
    }
  }

  Object.assign(window.SIMS, Object.fromEntries(
    Object.entries(konfigurasi).map(([id, opsi]) => ['ml-' + id, [el => pasang(el, opsi)]])
  ));
})();
