// Menyamarkan penanda perangkat pada log bukti, sebelum dirender menjadi gambar.
//
// Pemakaian:
//   node tool/release/sanitize.mjs
//
// Input : tool/release/results/crashlytics.txt
//         tool/release/results/analytics.txt
// Output: tool/release/results/crashlytics.clean.txt
//         tool/release/results/analytics.clean.txt
//
// Mengapa perlu: logcat memuat installation ID Firebase, Crashlytics install
// ID, dan session ID. Nilai itu unik per pemasangan aplikasi. Walaupun tidak
// memuat nama atau email, nilainya tidak perlu ikut dipublikasikan di
// repository, jadi diganti penanda.
//
// Yang TIDAK disamarkan, dengan alasan:
//
// | Nilai                       | Alasan dibiarkan                     |
// | :-------------------------- | :----------------------------------- |
// | nama event dan parameter    | justru inilah bukti yang dicari      |
// | versi SDK dan model perangkat | konteks teknis, bukan identitas    |
// | stempel waktu               | diperlukan untuk mencocokkan urutan  |
// | nama package                | sudah publik di repository           |
//
// Skrip ini tidak menambah atau mengubah baris lain. Jumlah baris sebelum dan
// sesudah penyaringan dicetak, sehingga pembaca dapat memeriksa bahwa tidak
// ada baris yang hilang tanpa penjelasan.
import fs from 'node:fs';
import path from 'node:path';

const RESULTS = path.resolve('tool/release/results');

/** Aturan penyamaran: pola, pengganti, dan keterangan untuk laporan. */
const RULES = [
  {
    name: 'Crashlytics install ID',
    pattern: /crashlyticsInstallId=[0-9a-fA-F]+/g,
    replace: 'crashlyticsInstallId=<disamarkan>',
  },
  {
    name: 'Firebase installation ID',
    pattern: /firebaseInstallationId=[A-Za-z0-9_-]+/g,
    replace: 'firebaseInstallationId=<disamarkan>',
  },
  {
    name: 'Firebase installation ID (baris cache)',
    pattern: /(Cached|Fetched) Firebase Installation ID: [A-Za-z0-9_-]+/g,
    replace: '$1 Firebase Installation ID: <disamarkan>',
  },
  {
    name: 'session ID Crashlytics',
    pattern: /\b[0-9A-F]{32}\b/g,
    replace: '<session-id>',
  },
  {
    name: 'session ID sesi aplikasi',
    pattern: /sessionId=[0-9a-f]{32}/g,
    replace: 'sessionId=<disamarkan>',
  },
  {
    name: 'session ID App Quality',
    pattern: /appQualitySessionId: [0-9a-f]{32}/g,
    replace: 'appQualitySessionId: <disamarkan>',
  },
  {
    name: 'ID layar Analytics',
    pattern: /ga_screen_id\(_si\)=-?\d+/g,
    replace: 'ga_screen_id(_si)=<disamarkan>',
  },
  {
    name: 'ID layar Analytics sebelumnya',
    pattern: /ga_previous_id\(_pi\)=-?\d+/g,
    replace: 'ga_previous_id(_pi)=<disamarkan>',
  },
  {
    name: 'org ID proyek',
    pattern: /"org_id":"[0-9a-fA-F]+"/g,
    replace: '"org_id":"<disamarkan>"',
  },
];

/** Baris yang dipertahankan pada berkas log Crashlytics. */
const CRASHLYTICS_KEEP =
  /FirebaseCrashlytics|CctTransportBackend|DataTransport/;

/** Baris yang dipertahankan pada berkas log Analytics. */
const ANALYTICS_KEEP =
  /beta_feedback_sent|telemetry_selftest|Logging event|Data collection/;

/** Berkas log yang diproses: nama dasar dan pola baris yang dipertahankan. */
const SOURCES = [
  { name: 'crashlytics', keep: CRASHLYTICS_KEEP },
  { name: 'analytics', keep: ANALYTICS_KEEP },
  // Log dari build beta normal. Tidak memuat telemetry_selftest, dan itu
  // sendiri sudah menjadi bukti bahwa layar uji tidak ada di build tersebut.
  { name: 'analytics-beta', keep: ANALYTICS_KEEP },
];

const counts = new Map(RULES.map((rule) => [rule.name, 0]));

/** Menerapkan seluruh aturan penyamaran pada satu baris. */
function sanitizeLine(line) {
  let result = line;
  for (const rule of RULES) {
    const matches = result.match(rule.pattern);
    if (matches) {
      counts.set(rule.name, counts.get(rule.name) + matches.length);
      result = result.replace(rule.pattern, rule.replace);
    }
  }
  return result;
}

/**
 * Membaca satu berkas log, menyaring baris, lalu menyamarkan penanda.
 * Mengembalikan null bila berkas tidak ada, supaya pemanggil dapat melewati.
 */
function processLog(name, keepPattern) {
  const input = path.join(RESULTS, `${name}.txt`);
  if (!fs.existsSync(input)) {
    console.warn(`Lewati ${name}: ${path.relative(process.cwd(), input)} tidak ada`);
    return null;
  }

  const raw = fs.readFileSync(input, 'utf8').split(/\r?\n/);
  const kept = raw.filter((line) => keepPattern.test(line));

  // Logcat membungkus baris panjang, sehingga satu peristiwa dapat terpecah
  // menjadi beberapa baris. Baris sambungan tidak memuat penanda sendiri dan
  // tetap disamarkan oleh aturan yang sama.
  const cleaned = kept.map(sanitizeLine);
  const output = path.join(RESULTS, `${name}.clean.txt`);
  fs.writeFileSync(output, cleaned.join('\n') + '\n', 'utf8');

  console.log(
    `${name.padEnd(12)} ${String(raw.length).padStart(4)} baris mentah -> ` +
      `${String(cleaned.length).padStart(3)} baris relevan -> ` +
      `${path.relative(process.cwd(), output)}`,
  );
  return cleaned.length;
}

const results = SOURCES.map((source) => processLog(source.name, source.keep));

console.log('\nPenanda yang disamarkan:');
for (const [name, total] of counts) {
  console.log(`  ${name.padEnd(38)} ${total}`);
}

const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
const processed = results.filter((n) => n !== null).length;
console.log(`\nTotal ${total} penanda disamarkan pada ${processed} berkas.`);

if (total === 0) {
  console.error(
    '\nTidak ada penanda yang disamarkan. Periksa apakah berkas log benar-benar ' +
      'berisi keluaran logcat, bukan berkas kosong.',
  );
  process.exit(1);
}
