// Menjalankan distribusi beta ke Firebase App Distribution lewat REST API,
// lalu merekam bukti hasilnya ke tool/release/results/distribution.txt.
//
// Pemakaian:
//   $env:FIREBASE_ACCESS_TOKEN = "<token>"      # PowerShell
//   node tool/release/distribution.mjs verify
//   node tool/release/distribution.mjs upload --notes "..." --group beta-testers --tester a@b.c
//
// Mengapa lewat REST API, bukan `firebase appdistribution:distribute`:
// CLI Firebase memerlukan login interaktif yang membuka peramban. Di mesin
// ini peramban tidak tersedia untuk alur itu, sehingga CLI tidak dapat
// dipakai. REST API memberi hasil yang sama, dan justru lebih baik untuk
// bukti karena setiap respons dapat disimpan apa adanya.
//
// Token TIDAK PERNAH ditulis ke berkas. Nilainya hanya dibaca dari variabel
// lingkungan, dan setiap keluaran yang disimpan sudah dipastikan tidak
// memuatnya. Ini penting karena token memberi akses penuh ke proyek selama
// masa berlakunya.
import fs from 'node:fs';
import path from 'node:path';

const RESULTS = path.resolve('tool/release/results');
const BASE = 'https://firebaseappdistribution.googleapis.com';

// Nilai berikut berasal dari android/app/google-services.json, bukan diketik
// dari ingatan. Kalau proyek Firebase berganti, ubah di satu tempat ini.
const PROJECT_NUMBER = '1000454076185';
const PROJECT_ID = 'campus-notify-4a9ca';
const APP_ID = '1:1000454076185:android:d3a70dc1027e4d6bbaf788';
const APK = 'build/app/outputs/flutter-apk/app-release.apk';

const token = process.env.FIREBASE_ACCESS_TOKEN;
if (!token) {
  console.error(
    'FIREBASE_ACCESS_TOKEN belum diisi. Jalankan di Cloud Shell:\n' +
      '  gcloud auth print-access-token\n' +
      'lalu set sebagai variabel lingkungan sebelum memanggil skrip ini.',
  );
  process.exit(1);
}

/**
 * Memanggil API dan mengembalikan status serta isi mentahnya.
 *
 * Header x-goog-user-project wajib ada. Tanpa header itu, API menolak
 * permintaan dengan 403 SERVICE_DISABLED karena token dari gcloud tidak
 * membawa quota project, sehingga penagihan kuota tidak punya tujuan.
 */
async function call(method, url, body, contentType = 'application/json') {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'x-goog-user-project': PROJECT_ID,
      ...(body ? { 'Content-Type': contentType } : {}),
    },
    body,
  });
  const text = await response.text();
  return { status: response.status, text };
}

const appPath = `${BASE}/v1/projects/${PROJECT_NUMBER}/apps/${encodeURIComponent(APP_ID)}`;

/** Membaca satu argumen bernama, mis. --group beta-testers. */
function arg(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

// ---------------------------------------------------------------------------
// Mode upload: unggah APK, isi catatan, distribusikan, lalu rekam bukti.
// ---------------------------------------------------------------------------
async function upload() {
  const notes = arg('notes', 'Kandidat beta.');
  const group = arg('group', 'beta-testers');
  const tester = arg('tester', null);

  if (!fs.existsSync(APK)) {
    console.error(`APK tidak ditemukan: ${APK}`);
    process.exit(1);
  }

  const apk = fs.readFileSync(APK);
  console.log(`Mengunggah ${path.basename(APK)} (${(apk.length / 1048576).toFixed(2)} MB)`);

  const started = Date.now();
  const uploaded = await call(
    'POST',
    `${BASE}/upload/v1/projects/${PROJECT_NUMBER}/apps/${encodeURIComponent(APP_ID)}/releases:upload`,
    apk,
    'application/octet-stream',
  );
  console.log(`  unggah: HTTP ${uploaded.status} dalam ${((Date.now() - started) / 1000).toFixed(1)} detik`);

  if (uploaded.status !== 200) {
    console.error(uploaded.text);
    process.exit(1);
  }

  // Unggahan berjalan sebagai long-running operation. Yang dicari adalah
  // objek rilis di dalam responsnya, bukan sekadar status selesai.
  const operation = JSON.parse(uploaded.text).name;
  let release = null;
  for (let attempt = 1; attempt <= 40; attempt++) {
    const polled = await call('GET', `${BASE}/v1/${operation}`);
    if (polled.status === 200) {
      const body = JSON.parse(polled.text);
      if (body.done) {
        release = body.response?.release ?? null;
        break;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }

  if (!release) {
    console.error('Operation tidak selesai atau tidak memuat objek rilis.');
    process.exit(1);
  }
  console.log(`  rilis : ${release.name}`);
  console.log(`  versi : ${release.displayVersion}+${release.buildVersion}`);

  const patched = await call(
    'PATCH',
    `${BASE}/v1/${release.name}?updateMask=releaseNotes.text`,
    JSON.stringify({ releaseNotes: { text: notes } }),
  );
  console.log(`  catatan: HTTP ${patched.status}`);

  const distributed = await call(
    'POST',
    `${BASE}/v1/${release.name}:distribute`,
    JSON.stringify({
      groupAliases: group ? [group] : [],
      testerEmails: tester ? [tester] : [],
    }),
  );
  console.log(`  distribusi: HTTP ${distributed.status}`);
  if (distributed.status !== 200) {
    console.error(distributed.text);
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------
// Mode verify: membaca keadaan di server dan menuliskan buktinya.
//
// Mode ini tidak mengubah apa pun. Ia dipakai untuk memastikan bahwa yang
// dilaporkan benar-benar ada di server, bukan hanya niat yang tercatat di
// mesin pengembang.
// ---------------------------------------------------------------------------
async function verify() {
  const releases = await call('GET', `${appPath}/releases?pageSize=5`);
  if (releases.status !== 200) {
    console.error(`Gagal membaca daftar rilis: HTTP ${releases.status}`);
    console.error(releases.text);
    process.exit(1);
  }

  const list = JSON.parse(releases.text).releases ?? [];
  if (list.length === 0) {
    console.error('Belum ada rilis pada aplikasi ini.');
    process.exit(1);
  }

  const release = list[0];
  const groups = await call('GET', `${BASE}/v1/projects/${PROJECT_NUMBER}/groups`);
  const testers = await call('GET', `${BASE}/v1/projects/${PROJECT_NUMBER}/testers?pageSize=20`);

  const groupList = groups.status === 200 ? (JSON.parse(groups.text).groups ?? []) : [];
  const testerList = testers.status === 200 ? (JSON.parse(testers.text).testers ?? []) : [];

  const lines = [];
  lines.push('DISTRIBUSI KE FIREBASE APP DISTRIBUTION');
  lines.push('');
  lines.push(`proyek         : ${PROJECT_ID} (${PROJECT_NUMBER})`);
  lines.push(`app id         : ${APP_ID}`);
  lines.push(`package        : com.example.week14_deployment_monitoring`);
  lines.push('');
  lines.push('RILIS');
  lines.push(`  nama         : ${release.name}`);
  lines.push(`  versi        : ${release.displayVersion}+${release.buildVersion}`);
  lines.push(`  jenis biner  : ${release.binaryType}`);
  lines.push(`  dibuat       : ${release.createTime}`);
  lines.push(`  kedaluwarsa  : ${release.expireTime}`);
  lines.push('');
  if (release.releaseNotes?.text) {
    lines.push('CATATAN RILIS');
    for (const chunk of release.releaseNotes.text.match(/.{1,72}(\s|$)/g) ?? []) {
      lines.push(`  ${chunk.trim()}`);
    }
    lines.push('');
  }
  lines.push('TAUTAN');
  lines.push(`  konsol       : ${release.firebaseConsoleUri}`);
  lines.push(`  penguji      : ${release.testingUri}`);
  lines.push('');
  lines.push('GRUP PENGUJI');
  if (groupList.length === 0) {
    lines.push('  (tidak ada grup terbaca)');
  }
  for (const group of groupList) {
    const alias = group.name.split('/').pop();
    lines.push(`  ${alias.padEnd(16)} ${group.displayName ?? ''}  rilis: ${group.releaseCount ?? 0}`);
  }
  lines.push('');
  lines.push('PENGUJI TERDAFTAR');
  if (testerList.length === 0) {
    lines.push('  (tidak ada penguji terbaca)');
  }
  for (const tester of testerList) {
    const email = tester.name.split('/').pop();
    lines.push(`  ${email.padEnd(32)} aktivitas terakhir: ${tester.lastActivityTime ?? '(belum ada)'}`);
  }
  lines.push('');
  lines.push('Cara membaca:');
  lines.push('  "rilis: 1" pada grup       rilis ini sudah didistribusikan ke grup itu');
  lines.push('  "aktivitas terakhir"       waktu undangan atau pembukaan terakhir oleh penguji');
  lines.push('  "tautan konsol"            halaman rilis di Firebase Console');
  lines.push('  "tautan penguji"           halaman pemasangan untuk penguji');
  lines.push('');
  lines.push('Token akses tidak disimpan dan tidak tercetak di berkas ini.');

  fs.mkdirSync(RESULTS, { recursive: true });
  const out = path.join(RESULTS, 'distribution.txt');
  fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
  console.log(lines.join('\n'));
  console.log(`\nTersimpan di ${path.relative(process.cwd(), out)}`);
}

const mode = process.argv[2];
if (mode === 'upload') await upload();
if (mode === 'verify') await verify();
if (!['upload', 'verify'].includes(mode)) {
  console.error('Pemakaian: node tool/release/distribution.mjs <upload|verify> [opsi]');
  process.exit(1);
}
