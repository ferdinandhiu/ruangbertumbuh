(() => {
  const C = window.CONFIG;
  if (!C.SUPABASE_URL) {
    // Belum ada database: hanya halaman umum dan simulasi yang terbuka.
    const P = window.PUBLIK;
    window.API = P ? { terbatas: true, async session() { return null; }, async logout() {},
      async course() { return P.course; }, async meetings() { return P.meetings; }, async seminars() { return P.seminar; } } : null;
    return;
  }
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const email = nim => nim.toLowerCase() + '@student.untan.ac.id';
  const all = async (t, order) => ok(await sb.from(t).select('*').order(order));
  const data = async () => ({ attempts: await all('attempts', 'id'), submissions: await all('submissions', 'nim'), scores: await all('scores', 'nim') });

  window.API = {
    async session() {
      const s = ok(await sb.auth.getSession()).session;
      if (!s) return null;
      const p = ok(await sb.from('profiles').select('nim').eq('id', s.user.id).maybeSingle());
      if (!p) { await sb.auth.signOut(); return null; }
      return ok(await sb.from('roster').select('nim,nama,role,matkul,babyshark').eq('nim', p.nim).single());
    },
    async login(nim, password) { ok(await sb.auth.signInWithPassword({ email: email(nim), password })); },
    async activate(nim, kode, password) {
      ok(await sb.auth.signUp({ email: email(nim), password, options: { data: { nim: nim.toUpperCase(), kode: kode.toUpperCase() } } }));
    },
    async logout() { await sb.auth.signOut(); },
    async course() { return ok(await sb.from('course').select('*').single()); },
    async meetings() { return all('meetings', 'nomor'); },
    async content(n) { return ok(await sb.from('meeting_content').select('konten,tugas').eq('nomor', n).maybeSingle()) || { konten: '', tugas: null }; },
    async questions(n) { return ok(await sb.from('questions').select('*').eq('nomor', n).order('urutan')); },
    async submitQuiz(n, answers) { return ok(await sb.rpc('submit_quiz', { p_nomor: n, p_answers: answers })); },
    async submitAssignment(n, isi) { ok(await sb.rpc('submit_assignment', { p_nomor: n, p_isi: isi })); },
    async myData(nim) {
      const d = await data(), mine = r => r.nim === nim;
      return { attempts: d.attempts.filter(mine), submissions: d.submissions.filter(mine), scores: d.scores.filter(mine) };
    },
    allData: data,
    async taskMeetings() { return ok(await sb.from('meeting_content').select('nomor').not('tugas', 'is', null)).map(r => r.nomor); },
    async seminars() { return all('seminar', 'id'); },
    async addSeminar(row) { ok(await sb.from('seminar').insert(row)); },
    async removeSeminar(id) { ok(await sb.from('seminar').delete().eq('id', id)); },
    async quizMeetings() { return [...new Set(ok(await sb.from('questions').select('nomor')).map(r => r.nomor))]; },
    async roster() { return all('roster', 'nim'); },
    // grup: 'matkul' atau 'babyshark'. NIM yang sudah ada hanya ditambah keanggotaannya.
    async addRoster(rows, grup = 'matkul') {
      const baru = rows.map(r => ({ ...r, matkul: grup === 'matkul', babyshark: grup === 'babyshark' }));
      ok(await sb.from('roster').upsert(baru, { onConflict: 'nim', ignoreDuplicates: true }));
      ok(await sb.from('roster').update({ [grup]: true }).in('nim', rows.map(r => r.nim)));
    },
    async setBabyShark(nim, on) { ok(await sb.from('roster').update({ babyshark: on }).eq('nim', nim)); },
    async babyshark() { return all('babyshark', 'id'); },
    async addBabyShark(row) { ok(await sb.from('babyshark').insert(row)); },
    async removeBabyShark(id) { ok(await sb.from('babyshark').delete().eq('id', id)); },
    async removeStudent(nim) { await this.resetAccount(nim); ok(await sb.from('roster').delete().eq('nim', nim).eq('role', 'mahasiswa')); },
    async resetAccount(nim) { ok(await sb.rpc('reset_account', { p_nim: nim })); },
    async saveScore(row) { ok(await sb.from('scores').upsert(row)); },
    async gradeSubmission(nim, nomor, nilai) { ok(await sb.from('submissions').update({ nilai }).eq('nim', nim).eq('nomor', nomor)); },
    async publish(nomor, published) { ok(await sb.from('meetings').update({ published }).eq('nomor', nomor)); }
  };
})();
