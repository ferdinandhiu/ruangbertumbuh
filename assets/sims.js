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
    g.fillText(xlabel, c.width/2-30, c.height-6);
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
      g.strokeStyle = '#0f766e'; g.lineWidth = 3; g.beginPath();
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
      g.clearRect(0,0,c.width,c.height); g.fillStyle = 'rgba(15,118,110,.55)';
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
      titik.forEach(([x,y],i) => { a.fillStyle = i % 2 ? '#0f766e' : '#d97706'; a.fillRect(130 + 55*x/z, 130 - 55*y/z, 1.8, 1.8); });
      a.fillStyle = '#b91c1c'; a.beginPath(); a.arc(130,130,4,0,7); a.fill();
    };
    const E = z => z*z - 27*z/8;
    const draw = () => {
      const z = +$('#z').value, g = axes(c, 'ζ');
      const X = v => 40 + (c.width-70)*(v-1)/1.4, Y = e => 20 + (c.height-60)*(-2.2 - e)/0.75;
      [1,1.2,1.4,1.6,1.8,2,2.2,2.4].forEach(v => g.fillText(v, X(v)-8, c.height-14));
      g.strokeStyle = '#d97706'; g.setLineDash([6,4]); g.beginPath(); g.moveTo(40,Y(-2.9037)); g.lineTo(c.width-10,Y(-2.9037)); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#b45309'; g.fillText('eksperimen −2,904 Eh', c.width-190, Y(-2.9037)+18);
      g.strokeStyle = '#0f766e'; g.lineWidth = 3; g.beginPath();
      for (let v = 1; v <= 2.4001; v += .01) v === 1 ? g.moveTo(X(v),Y(E(v))) : g.lineTo(X(v),Y(E(v)));
      g.stroke(); g.fillStyle = '#0f766e'; g.beginPath(); g.arc(X(z),Y(E(z)),7,0,7); g.fill();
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

  window.SIMS = { hidrogen: [radial, cloud, spectrum], helium: [helium] };
})();
