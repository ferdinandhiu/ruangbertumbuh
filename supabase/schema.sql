-- Ruang Bertumbuh: skema database (Supabase). Aman untuk repo publik: tidak memuat materi, kunci jawaban, atau data mahasiswa.
create table roster (
  nim text primary key check (nim ~ '^[A-Za-z0-9]{5,25}$'),
  nama text not null,
  role text not null default 'mahasiswa' check (role in ('mahasiswa','dosen')),
  kode_aktivasi text not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  matkul boolean not null default true,     -- peserta mata kuliah
  babyshark boolean not null default false  -- anggota tim bimbingan BabyShark
);
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  nim text not null unique references roster on delete cascade
);
create table course (
  id int primary key default 1 check (id = 1),
  nama text not null, kode text not null, sks int not null, deskripsi text not null,
  dosen text not null default '', prodi text not null default '', universitas text not null default '', rps text not null default '',
  bobot_tugas numeric not null, bobot_uts numeric not null, bobot_uas numeric not null, bobot_hadir numeric not null
);
-- meetings tampil publik (daftar pertemuan); materi dan tugas ada di meeting_content (hanya peserta).
create table meetings (
  nomor int primary key, judul text not null, ringkasan text not null default '',
  tag text[] not null default '{}', tingkat text not null default 'Sedang', menit int not null default 100,
  published boolean not null default false, sim text
);
create table meeting_content (nomor int primary key references meetings on delete cascade, konten text not null, tugas text);
-- materi seminar: publik bila published
create table seminar (
  id serial primary key, judul text not null, ringkasan text not null default '', acara text not null default '',
  audiens text not null default '', durasi text not null default '',
  tautan text not null default '' check (tautan = '' or tautan ~* '^https?://'),
  published boolean not null default true
);
-- materi BabyShark: hanya anggota dan dosen
create table babyshark (
  id serial primary key, kategori text not null check (kategori in ('PKM','Lomba','TA')),
  judul text not null, ringkasan text not null default '',
  tautan text not null default '' check (tautan = '' or tautan ~* '^https?://')
);
create table questions (
  id serial primary key, nomor int not null references meetings on delete cascade,
  urutan int not null, teks text not null, opsi jsonb not null
);
create table answer_keys (question_id int primary key references questions on delete cascade, benar int not null, pembahasan text not null);
create table attempts (
  id bigserial primary key, nim text not null references roster on delete cascade,
  nomor int not null references meetings, skor numeric not null, created_at timestamptz not null default now()
);
create table submissions (
  nim text not null references roster on delete cascade, nomor int not null references meetings,
  isi text not null check (length(isi) <= 5000), nilai numeric check (nilai between 0 and 100),
  updated_at timestamptz not null default now(), primary key (nim, nomor)
);
create table scores (
  nim text primary key references roster on delete cascade,
  uts numeric check (uts between 0 and 100), uas numeric check (uas between 0 and 100),
  kehadiran numeric check (kehadiran between 0 and 100)
);

create function my_nim() returns text language sql stable security definer set search_path = public
  as $$ select nim from profiles where id = auth.uid() $$;
create function is_dosen() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from profiles p join roster r using (nim) where p.id = auth.uid() and r.role = 'dosen') $$;

create function is_matkul() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from profiles p join roster r using (nim) where p.id = auth.uid() and r.matkul) $$;
create function is_babyshark() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from profiles p join roster r using (nim) where p.id = auth.uid() and r.babyshark) $$;

-- Hanya NIM yang ada di roster, dengan kode aktivasi yang cocok, yang bisa membuat akun.
create function check_signup() returns trigger language plpgsql security definer set search_path = public as $$
declare v_nim text := upper(coalesce(new.raw_user_meta_data->>'nim',''));
begin
  if not exists (select 1 from roster where nim = v_nim
                 and kode_aktivasi = upper(coalesce(new.raw_user_meta_data->>'kode','')))
     or lower(new.email) <> lower(v_nim) || '@student.untan.ac.id'
     or exists (select 1 from profiles where nim = v_nim) then
    raise exception 'Aktivasi ditolak';
  end if;
  return new;
end $$;
create function link_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, nim) values (new.id, upper(new.raw_user_meta_data->>'nim'));
  return new;
end $$;
create trigger before_signup before insert on auth.users for each row execute function check_signup();
create trigger after_signup after insert on auth.users for each row execute function link_profile();

alter table roster enable row level security;
alter table profiles enable row level security;
alter table course enable row level security;
alter table meetings enable row level security;
alter table meeting_content enable row level security;
alter table questions enable row level security;
alter table answer_keys enable row level security;
alter table attempts enable row level security;
alter table submissions enable row level security;
alter table scores enable row level security;
alter table seminar enable row level security;
alter table babyshark enable row level security;

create policy baca_roster on roster for select using (nim = my_nim() or is_dosen());
create policy dosen_roster on roster for all using (is_dosen()) with check (is_dosen());
create policy baca_profil on profiles for select using (id = auth.uid() or is_dosen());
create policy baca_course on course for select using (true);
create policy baca_meetings on meetings for select using (true);
create policy baca_seminar on seminar for select using (published or is_dosen());
create policy dosen_seminar on seminar for all using (is_dosen()) with check (is_dosen());
create policy baca_babyshark on babyshark for select using (is_babyshark() or is_dosen());
create policy dosen_babyshark on babyshark for all using (is_dosen()) with check (is_dosen());
create policy dosen_meetings on meetings for all using (is_dosen()) with check (is_dosen());
create policy baca_materi on meeting_content for select
  using (is_dosen() or (is_matkul() and exists (select 1 from meetings m where m.nomor = meeting_content.nomor and m.published)));
create policy baca_soal on questions for select
  using (is_dosen() or (is_matkul() and exists (select 1 from meetings m where m.nomor = questions.nomor and m.published)));
create policy dosen_kunci on answer_keys for select using (is_dosen());
create policy baca_attempt on attempts for select using (nim = my_nim() or is_dosen());
create policy baca_tugas on submissions for select using (nim = my_nim() or is_dosen());
create policy nilai_tugas on submissions for update using (is_dosen()) with check (is_dosen());
create policy baca_skor on scores for select using (nim = my_nim() or is_dosen());
create policy dosen_skor on scores for all using (is_dosen()) with check (is_dosen());

-- Kuis dinilai di server (maksimal 3 kali); kunci jawaban tidak pernah dikirim sebelum kesempatan habis.
create function submit_quiz(p_nomor int, p_answers int[]) returns json language plpgsql security definer set search_path = public as $$
declare v_nim text := my_nim(); v_used int; v_total int; v_right int; v_flags json; v_info json; v_score numeric;
begin
  if v_nim is null or not is_matkul() or not exists (select 1 from meetings where nomor = p_nomor and published) then raise exception 'Tidak diizinkan'; end if;
  perform pg_advisory_xact_lock(hashtext(v_nim));
  select count(*) into v_used from attempts where nim = v_nim and nomor = p_nomor;
  if v_used >= 3 then raise exception 'Kesempatan kuis sudah habis'; end if;
  select count(*), count(*) filter (where p_answers[q.urutan] = k.benar),
         json_agg(coalesce(p_answers[q.urutan] = k.benar, false) order by q.urutan),
         json_agg(k.pembahasan order by q.urutan)
    into v_total, v_right, v_flags, v_info
    from questions q join answer_keys k on k.question_id = q.id where q.nomor = p_nomor;
  if v_total = 0 then raise exception 'Belum ada soal'; end if;
  v_score := round(100.0 * v_right / v_total, 2);
  insert into attempts(nim, nomor, skor) values (v_nim, p_nomor, v_score);
  return json_build_object('skor', v_score, 'percobaan', v_used + 1, 'benar', v_flags,
    'pembahasan', case when v_used + 1 >= 3 or v_right = v_total then v_info end);
end $$;

create function submit_assignment(p_nomor int, p_isi text) returns void language plpgsql security definer set search_path = public as $$
begin
  if my_nim() is null or not is_matkul() or not exists (select 1 from meetings where nomor = p_nomor and published) then raise exception 'Tidak diizinkan'; end if;
  insert into submissions(nim, nomor, isi) values (my_nim(), p_nomor, p_isi)
  on conflict (nim, nomor) do update set isi = excluded.isi, updated_at = now() where submissions.nilai is null;
  if not found then raise exception 'Tugas sudah dinilai dan tidak bisa diubah'; end if;
end $$;

-- Dosen: hapus akun agar mahasiswa bisa aktivasi ulang (lupa kata sandi). Nilai tetap tersimpan.
create function reset_account(p_nim text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_dosen() or p_nim = my_nim() then raise exception 'Tidak diizinkan'; end if;
  delete from auth.users where id = (select id from profiles where nim = p_nim);
  update roster set kode_aktivasi = default where nim = p_nim;
end $$;

revoke execute on function submit_quiz(int, int[]), submit_assignment(int, text), reset_account(text) from public, anon;
grant execute on function submit_quiz(int, int[]), submit_assignment(int, text), reset_account(text) to authenticated;
