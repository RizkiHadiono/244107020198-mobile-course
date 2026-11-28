// Membandingkan isi dua APK: kandidat beta dan build verifikasi.
//
// Pemakaian:
//   node tool/release/compare-apk.mjs <beta.apk> <verify.apk>
//
// Pertanyaan yang dijawab: **apakah layar diagnostik benar-benar tidak ikut
// ke build beta?**
//
// Kode Dart dikompilasi menjadi `lib/libapp.so`, bukan resource Android.
// Karena itu pemeriksaan memakai pencarian teks pada isi biner tersebut,
// bukan `aapt2 dump strings`. Cara ini membuktikan hal yang lebih kuat
// daripada sekadar melihat tombol tidak muncul: string halaman, nama rute,
// dan nama event tidak ada di dalam biner.
//
// Keluaran ditulis ke tool/release/results/apk-compare.txt agar dapat
// dirender menjadi gambar bukti.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const RESULTS = path.resolve('tool/release/results');
const [betaPath, verifyPath] = process.argv.slice(2);

if (!betaPath || !verifyPath) {
  console.error('Pemakaian: node tool/release/compare-apk.mjs <beta.apk> <verify.apk>');
  process.exit(1);
}

/** String yang menandai kode layar diagnostik dan umpan balik beta. */
const NEEDLES = [
  { text: 'Diagnostik Telemetry', note: 'judul layar diagnostik' },
  { text: 'Kirim error non-fatal', note: 'tombol aksi layar diagnostik' },
  { text: 'telemetry_selftest', note: 'nama event uji' },
  { text: 'TELEMETRY_SELFTEST', note: 'nama flag build' },
  { text: 'Umpan Balik Beta', note: 'judul dialog umpan balik' },
  { text: 'Kirim umpan balik', note: 'item menu AppBar' },
  { text: 'beta_feedback_sent', note: 'nama event umpan balik' },
  { text: 'Teks disimpan di perangkat ini saja', note: 'keterangan privasi dialog' },
];

/** Mengekstrak libapp.so dari APK memakai unzip bawaan Windows. */
function extractLibApp(apkPath, outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // APK adalah berkas zip. `tar` pada Windows 10 ke atas dapat membacanya
  // tanpa perkakas tambahan.
  try {
    execFileSync('tar', ['-xf', apkPath, '-C', outDir, 'lib/arm64-v8a/libapp.so'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    throw new Error(
      `Gagal mengekstrak libapp.so dari ${apkPath}: ${error.stderr ?? error.message}`,
    );
  }

  const lib = path.join(outDir, 'lib', 'arm64-v8a', 'libapp.so');
  if (!fs.existsSync(lib)) {
    throw new Error(`libapp.so tidak ditemukan di dalam ${apkPath}`);
  }
  return lib;
}

const tempRoot = path.join(process.env.TEMP ?? '.', 'week14-apk-compare');

function inspect(label, apkPath) {
  const lib = extractLibApp(apkPath, path.join(tempRoot, label));
  const buffer = fs.readFileSync(lib);
  const text = buffer.toString('latin1');
  const sizeMB = (buffer.length / (1024 * 1024)).toFixed(2);

  return {
    label,
    apkSizeMB: (fs.statSync(apkPath).size / (1024 * 1024)).toFixed(2),
    libSizeMB: sizeMB,
    found: NEEDLES.map((needle) => ({
      ...needle,
      present: text.includes(needle.text),
    })),
  };
}

const beta = inspect('beta', betaPath);
const verify = inspect('verify', verifyPath);

const pad = (text, width) => String(text).padEnd(width);
const center = (text, width) => String(text).padStart(width);

const lines = [];
lines.push('PERBANDINGAN ISI BINER APK');
lines.push('');
lines.push(`kandidat beta : ${betaPath}`);
lines.push(`  ukuran APK  : ${beta.apkSizeMB} MB`);
lines.push(`  libapp.so   : ${beta.libSizeMB} MB`);
lines.push(`build verifikasi : ${verifyPath}`);
lines.push(`  ukuran APK  : ${verify.apkSizeMB} MB`);
lines.push(`  libapp.so   : ${verify.libSizeMB} MB`);
lines.push('');
lines.push(`${pad('String yang dicari', 40)}${center('beta', 10)}${center('verify', 10)}`);
lines.push('-'.repeat(60));

let betaLeaks = 0;
let verifyHas = 0;
for (let i = 0; i < NEEDLES.length; i++) {
  const inBeta = beta.found[i].present;
  const inVerify = verify.found[i].present;
  if (inBeta) betaLeaks++;
  if (inVerify) verifyHas++;
  lines.push(
    `${pad(NEEDLES[i].text, 40)}${center(inBeta ? 'ADA' : 'tidak', 10)}${center(
      inVerify ? 'ADA' : 'tidak',
      10,
    )}`,
  );
}

lines.push('');
lines.push('Keterangan tiap string:');
for (const needle of NEEDLES) {
  lines.push(`  ${pad(needle.text, 40)} ${needle.note}`);
}

lines.push('');
lines.push('KESIMPULAN');
lines.push(
  `  Build verifikasi memuat ${verifyHas} dari ${NEEDLES.length} penanda layar diagnostik.`,
);
lines.push(
  `  Build beta memuat ${betaLeaks} dari ${NEEDLES.length} penanda tersebut.`,
);

// Penanda layar diagnostik adalah empat entri pertama. Penanda umpan balik
// beta harus ada di kedua build, karena fitur itu memang untuk penguji.
const diagnosticNeedles = 4;
const betaDiagnosticLeaks = beta.found.slice(0, diagnosticNeedles).filter((n) => n.present).length;
const verifyDiagnostic = verify.found.slice(0, diagnosticNeedles).filter((n) => n.present).length;

lines.push('');
if (betaDiagnosticLeaks === 0 && verifyDiagnostic > 0) {
  lines.push(
    '  LULUS: kode layar diagnostik ada di build verifikasi dan tidak ada di',
  );
  lines.push(
    '  build beta. Penguji tidak dapat membuka layar uji, bukan sekadar tidak',
  );
  lines.push('  melihat tombolnya.');
} else {
  lines.push(
    `  PERIKSA: build beta memuat ${betaDiagnosticLeaks} penanda diagnostik, ` +
      `build verifikasi ${verifyDiagnostic}.`,
  );
}

fs.mkdirSync(RESULTS, { recursive: true });
const out = path.join(RESULTS, 'apk-compare.txt');
fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));
console.log(`\nTersimpan di ${path.relative(process.cwd(), out)}`);

fs.rmSync(tempRoot, { recursive: true, force: true });

if (betaDiagnosticLeaks !== 0 || verifyDiagnostic === 0) process.exit(1);
