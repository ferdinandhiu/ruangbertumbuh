// Simulasi interaktif. Satuan atom: jari-jari dalam a0, energi dalam hartree (Eh).
(() => {
  const EH = 27.211386;
  const R = {
    '1s': [1,0,(r,Z)=>2*Z**1.5*Math.exp(-Z*r)],
    '2s': [2,0,(r,Z)=>Z**1.5/(2*Math.SQRT2)*(2-Z*r)*Math.exp(-Z*r/2)],
    '2p': [2,1,(r,Z)=>Z**1.5/(2*Math.sqrt(6))*Z*r*Math.exp(-Z*r/2)],
    '3s': [3,0,(r,Z)=>2*Z**1.5/(81*Math.sqrt(3))*(27-18*Z*r+2*Z*Z*r*r)*Math.exp(-Z*r/3)],
    '3p': [3,1,(r,Z)=>4*Z**1.5/(81*Math.sqrt(6))*(6*Z*r-Z*Z*r*r)*Math.exp(-Z*r/3)],
    '3d': [3,2,(r,Z)=>4*Z**1.5/(81*Math.sqrt(30))*Z*Z*r*r*Math.exp(-Z*r/3)]
  };
  const el = (box, html) => { box.innerHTML = html; return s => box.querySelector(s); };
  const opts = a => a.map(v => `<option>${v}</option>`).join('');

  function axes(c, xlabel) {
    const g = c.getContext('2d'); g.clearRect(0,0,c.width,c.height);
    g.strokeStyle = '#9db5ad'; g.fillStyle = '#41584f'; g.lineWidth = 1; g.font = '14px system-ui';
    g.beginPath(); g.moveTo(40,10); g.lineTo(40,c.height-30); g.lineTo(c.width-10,c.height-30); g.stroke();
    // label sumbu di ujung kanan, di atas garis, supaya tidak menimpa angka skala
    g.fillText(xlabel, c.width - g.measureText(xlabel).width - 12, c.height-36);
    return g;
  }

  function radial(box) {
    const $ = el(box, `<h3>Simulasi: fungsi distribusi radial P(r) = r²R²</h3>
      <div class="controls"><label>Orbital <select id="o">${opts(Object.keys(R))}</select></label>
      <label>Z <select id="z">${opts([1,2,3])}</select></label></div>
      <canvas width="800" height="320"></canvas><p id="info"></p>`);
    const c = box.querySelector('canvas');
    const draw = () => {
      const [n,l,f] = R[$('#o').value], Z = +$('#z').value, max = [8,16,30][n-1]/Z, N = 600;
      const pts = [...Array(N+1)].map((_,i) => { const r = max*i/N; return [r, (r*f(r,Z))**2]; });
      const top = Math.max(...pts.map(p => p[1])), peak = pts.find(p => p[1] === top)[0];
      const g = axes(c, 'r / a₀');
      const X = r => 40 + (c.width-70)*r/max, Y = p => c.height-30 - (c.height-50)*p/top;
      for (let i = 0; i <= 6; i++) g.fillText((max*i/6).toFixed(1), X(max*i/6)-10, c.height-14);
      g.strokeStyle = '#1e3a8a'; g.lineWidth = 3; g.beginPath();
      pts.forEach(([r,p],i) => i ? g.lineTo(X(r),Y(p)) : g.moveTo(X(r),Y(p))); g.stroke();
      $('#info').innerHTML = `Simpul radial: <b>${n-l-1}</b> · simpul sudut: <b>${l}</b> · puncak tertinggi di <b>${peak.toFixed(2)} a₀</b> · ⟨r⟩ = <b>${((3*n*n-l*(l+1))/(2*Z)).toFixed(2)} a₀</b> · E = <b>${(-EH*Z*Z/(2*n*n)).toFixed(2)} eV</b>`;
    };
    $('#o').onchange = $('#z').onchange = draw; draw();
  }

  function cloud(box) {
    const shapes = {
      '1s': ['1s', () => 1, 8], '2s': ['2s', () => 1, 18], '2p_z': ['2p', c => c*c, 18], '3d_z²': ['3d', c => (3*c*c-1)**2/4, 30]
    };
    const $ = el(box, `<h3>Animasi: awan probabilitas elektron (irisan bidang xz, Z = 1)</h3>
      <div class="controls"><label>Orbital <select id="o">${opts(Object.keys(shapes))}</select></label><span class="mute">Daerah bertitik rapat = peluang lebih besar (kontras diperjelas, sebanding |ψ|). Tiap orbital memakai skala sendiri.</span></div>
      <canvas width="440" height="440" style="max-width:440px"></canvas>`);
    const c = box.querySelector('canvas'), g = c.getContext('2d');
    let run = 0;
    const start = () => {
      const id = ++run, [key, ang, L] = shapes[$('#o').value], f = R[key][2];
      const density = (x,z) => { const r = Math.hypot(x,z); return f(r,1)**2 * ang(r ? z/r : 1); };
      let top = 0;
      for (let i = 0; i <= 200; i++) { const r = L*i/200; top = Math.max(top, density(0,r), density(r,0), density(r*.707,r*.707)); }
      g.clearRect(0,0,c.width,c.height); g.fillStyle = 'rgba(30,58,138,.55)';
      let dots = 0;
      const step = () => {
        if (id !== run || !c.isConnected) return;
        for (let added = 0, tries = 0; added < 60 && tries < 60000; tries++) {
          const x = (Math.random()*2-1)*L, z = (Math.random()*2-1)*L;
          // akar kuadrat memperjelas daerah berkerapatan rendah (kulit luar)
          if (Math.random() < Math.sqrt(density(x,z)/top)) { g.fillRect((x/L+1)*c.width/2, (1-z/L)*c.height/2, 1.6, 1.6); added++; dots++; }
        }
        if (dots < 5000) requestAnimationFrame(step);
      };
      step();
    };
    $('#o').onchange = start; start();
  }

  function spectrum(box) {
    const $ = el(box, `<h3>Simulasi: transisi elektron atom mirip hidrogen</h3>
      <div class="controls"><label>dari n = <select id="i">${opts([2,3,4,5,6])}</select></label>
      <label>ke n = <select id="f">${opts([1,2,3,4,5])}</select></label><label>Z <select id="z">${opts([1,2,3])}</select></label></div><p id="out"></p>`);
    const draw = () => {
      const i = +$('#i').value, f = +$('#f').value, Z = +$('#z').value;
      if (i <= f) { $('#out').textContent = 'Untuk emisi, n awal harus lebih besar daripada n akhir.'; return; }
      const nm = 1e7 / (109677.58*Z*Z*(1/f**2 - 1/i**2)), dE = 1239.841984/nm;
      const band = nm < 400 ? 'ultraungu' : nm <= 750 ? 'tampak' : 'inframerah';
      $('#out').innerHTML = `Energi foton <b>${dE.toFixed(3)} eV</b> · λ (vakum) <b>${nm.toFixed(1)} nm</b> · daerah <b>${band}</b>`;
    };
    $('#i').value = 3; $('#f').value = 2;
    box.onchange = draw; draw();
  }

  function helium(box) {
    const $ = el(box, `<h3>Simulasi: metode variasi untuk helium</h3>
      <div class="controls"><label>Muatan inti efektif ζ = <b id="v"></b> <input id="z" type="range" min="1" max="2.4" step="0.0025" value="2"></label><button type="button" id="play">▶ Animasikan pencarian minimum</button></div>
      <canvas id="kurva" width="800" height="320"></canvas><p id="out"></p>
      <canvas id="awan" width="260" height="260" style="max-width:260px"></canvas><p class="mute">Awan 1s dua elektron: makin besar ζ, makin rapat ke inti.</p>`);
    const c = $('#kurva'), a = $('#awan').getContext('2d');
    // bilangan acak tetap agar awan hanya berubah ukuran, tidak berkedip
    const titik = [...Array(1400)].map(() => {
      const r = -Math.log(Math.random()*Math.random()*Math.random())/2, u = Math.random()*2-1, p = Math.random()*2*Math.PI;
      return [r*Math.sqrt(1-u*u)*Math.cos(p), r*u];
    });
    const awan = z => {
      a.clearRect(0,0,260,260);
      titik.forEach(([x,y],i) => { a.fillStyle = i % 2 ? '#1e3a8a' : '#d97706'; a.fillRect(130 + 55*x/z, 130 - 55*y/z, 1.8, 1.8); });
      a.fillStyle = '#b91c1c'; a.beginPath(); a.arc(130,130,4,0,7); a.fill();
    };
    const E = z => z*z - 27*z/8;
    const draw = () => {
      const z = +$('#z').value, g = axes(c, 'ζ');
      const X = v => 40 + (c.width-70)*(v-1)/1.4, Y = e => 20 + (c.height-60)*(-2.2 - e)/0.75;
      [1,1.2,1.4,1.6,1.8,2,2.2,2.4].forEach(v => g.fillText(v, X(v)-8, c.height-14));
      g.strokeStyle = '#d97706'; g.setLineDash([6,4]); g.beginPath(); g.moveTo(40,Y(-2.9037)); g.lineTo(c.width-10,Y(-2.9037)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#b45309'; g.fillText('eksperimen −2,904 Eh', c.width-190, Y(-2.9037)+18);
      g.strokeStyle = '#1e3a8a'; g.lineWidth = 3; g.beginPath();
      for (let v = 1; v <= 2.4001; v += .01) v === 1 ? g.moveTo(X(v),Y(E(v))) : g.lineTo(X(v),Y(E(v)));
      g.stroke(); g.fillStyle = '#1e3a8a'; g.beginPath(); g.arc(X(z),Y(E(z)),7,0,7); g.fill();
      $('#v').textContent = z.toFixed(4); awan(z);
      $('#out').innerHTML = `E(ζ) = <b>${E(z).toFixed(4)} Eh</b> = <b>${(E(z)*EH).toFixed(2)} eV</b>. Cari ζ yang memberi energi paling rendah.`;
    };
    let timer = 0;
    $('#z').oninput = () => { clearInterval(timer); draw(); };
    $('#play').onclick = () => {
      clearInterval(timer); let t = 0;
      timer = setInterval(() => {
        t += 1; const s = Math.min(t/90, 1);
        $('#z').value = 27/16 + (1 - s)**2 * 0.7 * Math.cos(3*Math.PI*s); draw();
        if (s === 1 || !c.isConnected) clearInterval(timer);
      }, 40);
    };
    draw();
  }

  // ---------- Kimia Kuantum: pertemuan 1–2 ----------
  const H = 6.62607015e-34, C0 = 2.99792458e8, KB = 1.380649e-23, QE = 1.602176634e-19;

  function benda(box) {
    const $ = el(box, `<h3>Simulasi: pancaran benda hitam</h3>
      <div class="controls"><label>Suhu <b id="v"></b> <input id="t" type="range" min="3000" max="8000" step="100" value="5800"></label><span class="mute">Garis penuh: Planck. Garis putus: ramalan klasik (Rayleigh–Jeans).</span></div>
      <canvas width="800" height="300"></canvas><p id="out"></p>`);
    const c = box.querySelector('canvas');
    const planck = (l, T) => 2*H*C0*C0 / l**5 / (Math.exp(H*C0/(l*KB*T)) - 1);
    const klasik = (l, T) => 2*C0*KB*T / l**4;
    const draw = () => {
      const T = +$('#t').value, g = axes(c, 'λ (nm)'), maks = 3000;
      const atas = planck(2.897771955e-3/8000, 8000) * Math.max(.12, (T/8000)**3);
      const X = nm => 40 + (c.width-60)*nm/maks, Y = v => c.height-30 - (c.height-50)*v/atas;
      // pita cahaya tampak
      [[380,'#7c3aed'],[440,'#2563eb'],[500,'#16a34a'],[570,'#eab308'],[600,'#f97316'],[650,'#dc2626']].forEach(([nm, w], k, a) => { g.fillStyle = w; g.globalAlpha = .14; g.fillRect(X(nm), 20, X(a[k+1]?.[0] ?? 750) - X(nm), c.height-50); });
      g.globalAlpha = 1; g.fillStyle = '#41584f';
      [500,1000,1500,2000,2500].forEach(v => g.fillText(v, X(v)-12, c.height-14));
      const garis = (f, warna, putus) => {
        g.save(); g.beginPath(); g.rect(40, 10, c.width-50, c.height-40); g.clip();
        g.strokeStyle = warna; g.lineWidth = 3; g.setLineDash(putus); g.beginPath();
        for (let nm = 60; nm <= maks; nm += 6) { const y = Math.max(-50, Y(f(nm*1e-9, T))); nm === 60 ? g.moveTo(X(nm), y) : g.lineTo(X(nm), y); }
        g.stroke(); g.restore();
      };
      garis(klasik, '#b91c1c', [8,6]); garis(planck, '#1e3a8a', []);
      $('#v').textContent = T + ' K';
      $('#out').innerHTML = `Puncak di <b>${Math.round(2.897771955e6/T)} nm</b> · daya pancar <b>${(5.670374e-8*T**4/1e6).toFixed(1)} MW/m²</b>`;
    };
    $('#t').oninput = draw; draw();
  }

  function fotolistrik(box) {
    const $ = el(box, `<h3>Simulasi: efek fotolistrik</h3>
      <div class="controls"><label>Logam <select id="m"><option value="2.14">Sesium (2,14 eV)</option><option value="2.28" selected>Natrium (2,28 eV)</option><option value="4.30">Seng (4,30 eV)</option></select></label>
      <label>λ <b id="vl"></b> <input id="l" type="range" min="150" max="700" step="5" value="400"></label><label>Intensitas <input id="i" type="range" min="1" max="10" value="4"></label></div>
      <canvas width="800" height="260"></canvas><p id="out"></p>`);
    const c = box.querySelector('canvas'), g = c.getContext('2d');
    const warna = nm => nm < 380 ? '#6d28d9' : nm < 450 ? '#4338ca' : nm < 500 ? '#0284c7' : nm < 570 ? '#16a34a' : nm < 590 ? '#ca8a04' : nm < 620 ? '#ea580c' : '#dc2626';
    let foton = [], elektron = [], t = 0;
    const baca = () => {
      const l = +$('#l').value, phi = +$('#m').value, E = 1239.841984/l, ke = E - phi;
      $('#vl').textContent = l + ' nm';
      $('#out').innerHTML = `Energi foton <b>${E.toFixed(2)} eV</b> · ${ke > 0 ? `elektron keluar, energi gerak maksimum <b>${ke.toFixed(2)} eV</b>` : '<b>tidak ada elektron</b>, seterang apa pun'} · ambang λ₀ = ${Math.round(1239.841984/phi)} nm`;
      return { l, ke, i: +$('#i').value };
    };
    box.addEventListener('input', () => { elektron = []; baca(); });
    const langkah = () => {
      if (!c.isConnected) return;
      const l = +$('#l').value, ke = 1239.841984/l - +$('#m').value, I = +$('#i').value;
      t += I;
      while (t > 24) { t -= 24; foton.push({ x: 120 + Math.random()*520, y: -10 }); }
      g.clearRect(0,0,c.width,c.height);
      g.fillStyle = '#8a94ad'; g.fillRect(40, 215, c.width-80, 30); g.fillStyle = '#0b1440'; g.font = '14px system-ui'; g.fillText('permukaan logam', 50, 235);
      g.fillStyle = warna(l);
      foton = foton.filter(p => {
        p.y += 6; p.x += 1.2;
        g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fill();
        if (p.y < 212) return true;
        if (ke > 0) elektron.push({ x: p.x, y: 208, vx: (Math.random()-.5)*2, vy: -(1.5 + 3*Math.sqrt(ke)*(.6 + Math.random()*.4)) });
        return false;
      });
      g.fillStyle = '#b45309';
      elektron = elektron.filter(e => { e.x += e.vx; e.y += e.vy; g.beginPath(); g.arc(e.x, e.y, 4, 0, 7); g.fill(); return e.y > -10; });
      requestAnimationFrame(langkah);
    };
    baca(); langkah();
  }

  function debroglie(box) {
    const $ = el(box, `<h3>Simulasi: panjang gelombang de Broglie</h3>
      <div class="controls"><label>Benda <select id="b"><option value="e">Elektron</option><option value="p">Proton</option><option value="k">Bola kasti 150 g, 30 m/s</option></select></label>
      <label>Tegangan <b id="vv"></b> <input id="v" type="range" min="1" max="500" value="100"></label></div>
      <canvas width="800" height="170"></canvas><p id="out"></p>`);
    const c = box.querySelector('canvas');
    const draw = () => {
      const b = $('#b').value, V = +$('#v').value, m = b === 'p' ? 1.67262e-27 : 9.10938e-31;
      const lam = b === 'k' ? H/(0.150*30) : H/Math.sqrt(2*m*QE*V), nm = lam*1e9;
      $('#vv').textContent = b === 'k' ? '—' : V + ' V'; $('#v').disabled = b === 'k';
      const g = c.getContext('2d'), skala = 1000; // piksel per nm
      g.clearRect(0,0,c.width,c.height);
      g.fillStyle = 'rgba(30,58,138,.18)';
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(100 + k*200, 85, 50, 0, 7); g.fill(); }
      g.fillStyle = '#41584f'; g.font = '14px system-ui'; g.fillText('lingkaran = atom berdiameter 0,1 nm', 12, 20);
      if (nm*skala >= 3) {
        g.strokeStyle = '#b45309'; g.lineWidth = 3; g.beginPath();
        for (let x = 0; x <= c.width; x++) { const y = 85 - 38*Math.sin(2*Math.PI*x/(nm*skala)); x ? g.lineTo(x,y) : g.moveTo(x,y); }
        g.stroke();
      } else g.fillText('gelombangnya terlalu pendek untuk digambar pada skala atom', 220, 160);
      $('#out').innerHTML = `λ = <b>${nm >= 1e-3 ? nm.toFixed(4) + ' nm' : lam.toExponential(2).replace('.', ',') + ' m'}</b>`;
    };
    $('#b').onchange = draw; $('#v').oninput = draw; draw();
  }

  function celah(box) {
    const $ = el(box, `<h3>Simulasi: celah ganda, satu elektron demi satu</h3>
      <div class="controls"><button type="button" id="j">▶ Tembakkan</button><button type="button" id="r" class="ghost">Ulangi</button>
      <label><input type="checkbox" id="a"> Amati celah yang dilewati</label><label>Jarak celah <input id="d" type="range" min="2" max="8" value="4"></label><span>Titik: <b id="n">0</b></span></div>
      <canvas width="800" height="260"></canvas>`);
    const c = box.querySelector('canvas'), g = c.getContext('2d');
    let n = 0, jalan = false, urut = 0;
    const bersih = () => { n = 0; $('#n').textContent = 0; g.clearRect(0,0,c.width,c.height); };
    // peluang tiba di posisi u (−1…1): interferensi × selubung satu celah; diamati = dua gumpalan tanpa pita
    const peluang = u => {
      if ($('#a').checked) return (Math.exp(-((u-.22)**2)/.07) + Math.exp(-((u+.22)**2)/.07))/2;
      const beta = 3.6*u, env = beta ? (Math.sin(beta)/beta)**2 : 1;
      return env * Math.cos(+$('#d').value * Math.PI * u)**2;
    };
    const langkah = id => {
      if (id !== urut || !jalan || !c.isConnected) return;
      const banyak = n < 40 ? (Math.random() < .25 ? 1 : 0) : Math.min(30, 1 + n/60|0);
      for (let k = 0; k < banyak && n < 6000; ) {
        const u = Math.random()*2 - 1;
        if (Math.random() < peluang(u)) { g.fillStyle = '#1e3a8a'; g.fillRect((u+1)*c.width/2, 8 + Math.random()*(c.height-16), 2.4, 2.4); n++; k++; }
      }
      $('#n').textContent = n;
      if (n < 6000) requestAnimationFrame(() => langkah(id));
    };
    $('#j').onclick = () => { jalan = !jalan; $('#j').textContent = jalan ? '❚❚ Jeda' : '▶ Tembakkan'; if (jalan) langkah(++urut); };
    $('#r').onclick = bersih;
    $('#a').onchange = $('#d').oninput = bersih;
  }

  window.SIMS = { hidrogen: [radial, cloud, spectrum], helium: [helium], foton: [benda, fotolistrik], gelombang: [debroglie, celah, spectrum] };
})();
