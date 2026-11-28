// Mengumpulkan bukti kandidat rilis beta ke tool/release/results/.
//
// Pemakaian:
//   node tool/release/collect.mjs                 # gate + metadata artefak
//   node tool/release/collect.mjs --skip-gates    # hanya metadata artefak
//
// Yang dikumpulkan, dan mengapa:
//
// | Berkas         | Isi                                  | Menjawab pertanyaan        |
// | -------------- | ------------------------------------ | -------------------------- |
// | version.txt    | versi dari pubspec dan app_info.dart | build apa yang dirilis?    |
// | commit.txt     | hash, cabang, pesan commit           | kode mana yang dirilis?    |
// | gates.json     | format, analyze, test                | apakah kandidat lulus?     |
// | artifacts.json | ukuran, sha256, path AAB dan APK     | berkas mana yang diunggah? |
// | manifest.txt   | aab badging: package, version, izin  | isi APK sesuai harapan?    |
//
// Skrip ini tidak pernah mengarang nilai. Bila sebuah perintah gagal, exit
// code-nya dicatat apa adanya dan skrip keluar dengan kode bukan nol.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const RESULTS = path.resolve('tool/release/results');
const SKIP_GATES = process.argv.includes('--skip-gates');

const AAB = 'build/app/outputs/bundle/release/app-release.aab';
const APK = 'build/app/outputs/flutter-apk/app-release.apk';

fs.mkdirSync(RESULTS, { recursive: true });

const log = (message) => console.log(message);
const write = (name, content) =>
  fs.writeFileSync(path.join(RESULTS, name), content, 'utf8');

/** Menjalankan perintah dan mengembalikan keluaran beserta exit code. */
function run(command, args) {
  const startedAt = Date.now();
  try {
    const stdout = execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });
    return {
      exitCode: 0,
      stdout,
      durationSeconds: (Date.now() - startedAt) / 1000,
    };
  } catch (error) {
    return {
      exitCode: error.status ?? 1,
      stdout: `${error.stdout ?? ''}${error.stderr ?? ''}`,
      durationSeconds: (Date.now() - startedAt) / 1000,
    };
  }
}

// ---------------------------------------------------------------------------
// 1. Versi: pubspec.yaml harus sama dengan lib/core/app_info.dart
// ---------------------------------------------------------------------------

const pubspec = fs.readFileSync('pubspec.yaml', 'utf8');
const versionMatch = pubspec.match(/^version:\s*(\S+)\s*$/m);
if (!versionMatch) {
  console.error('Versi tidak ditemukan di pubspec.yaml');
  process.exit(1);
}
const pubspecVersion = versionMatch[1];
const [versionName, buildNumber] = pubspecVersion.split('+');

const appInfo = fs.readFileSync('lib/core/app_info.dart', 'utf8');
const constOf = (name) => {
  const match = appInfo.match(
    new RegExp(`const String ${name}\\s*=\\s*'([^']*)'`),
  );
  return match ? match[1] : null;
};

const declared = {
  version: constOf('kAppVersion'),
  name: constOf('kAppVersionName'),
  build: constOf('kAppBuildNumber'),
};

const versionLines = [
  `pubspec.yaml        : ${pubspecVersion}`,
  `app_info.dart       : ${declared.version}`,
  `nama versi          : ${versionName}`,
  `build number        : ${buildNumber}`,
];

const versionOk =
  declared.version === pubspecVersion &&
  declared.name === versionName &&
  declared.build === buildNumber;

versionLines.push(
  `status              : ${versionOk ? 'COCOK' : 'TIDAK COCOK'}`,
);

write('version.txt', versionLines.join('\n') + '\n');
log(versionLines.join('\n'));

if (!versionOk) {
  console.error(
    '\nVersi di lib/core/app_info.dart tidak sama dengan pubspec.yaml. ' +
      'Perbaiki dulu agar laporan tidak menyebut versi yang keliru.',
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 2. Commit
// ---------------------------------------------------------------------------

const git = (...args) => run('git', args).stdout.trim();

// Berkas bukti di tool/release/results/ dan screenshots/ ditulis oleh skrip
// sendiri. Kalau ikut dihitung, hasilnya selalu "kotor" dan angkanya bergerak
// setiap kali skrip dijalankan, sehingga tidak berguna sebagai bukti. Yang
// dilaporkan adalah perubahan di luar folder bukti, yaitu kode dan dokumentasi.
const EVIDENCE_PATHS = ['tool/release/results/', 'screenshots/'];
const dirtyPaths = git('status', '--porcelain')
  .split('\n')
  .filter((line) => line.trim() !== '')
  .filter((line) => !EVIDENCE_PATHS.some((dir) => line.includes(dir)));

// Commit yang membangun artefak, bukan sekadar HEAD. Artefak dibangun dari
// commit kode terakhir yang menyentuh lib, android, atau pubspec. Commit
// sesudahnya hanya menambah berkas bukti, dan menyebutnya sebagai "commit
// rilis" akan menyesatkan: kode yang ada di APK tidak berubah oleh commit itu.
const SOURCE_PATHS = ['lib', 'android', 'pubspec.yaml'];
const buildCommit = git('log', '-1', '--format=%H', '--', ...SOURCE_PATHS);
const headCommit = git('rev-parse', 'HEAD');

const commitLines = [
  `commit rilis        : ${buildCommit}`,
  `commit pendek       : ${buildCommit.slice(0, 7)}`,
  `subjek              : ${git('log', '-1', '--format=%s', buildCommit)}`,
  `waktu commit        : ${git('log', '-1', '--format=%cI', buildCommit)}`,
  `tag pada commit     : ${git('tag', '--points-at', buildCommit) || '(belum ada)'}`,
  `cabang              : ${git('rev-parse', '--abbrev-ref', 'HEAD')}`,
];

// Pertanyaan yang ingin dijawab baris berikut: apakah APK yang dibangun masih
// mewakili kode yang ada di commit rilis? Yang menentukan hanya berkas sumber,
// bukan dokumentasi atau skrip bukti.
const sourceChanges = dirtyPaths.filter((line) =>
  SOURCE_PATHS.some((dir) => line.includes(`/${dir}`) || line.includes(dir)),
);

commitLines.push(
  `kode berubah        : ${
    sourceChanges.length === 0
      ? 'tidak, artefak mewakili commit di atas'
      : `${sourceChanges.length} berkas, artefak perlu dibangun ulang`
  }`,
);

if (headCommit !== buildCommit) {
  commitLines.push(
    'catatan             : commit setelah commit rilis hanya menambah berkas',
  );
  commitLines.push(
    '                      bukti, tidak mengubah kode yang dibangun',
  );
}

if (dirtyPaths.length > 0) {
  commitLines.push('berkas berubah      :');
  for (const line of dirtyPaths) {
    commitLines.push(`  ${line}`);
  }
}
write('commit.txt', commitLines.join('\n') + '\n');
log('\n' + commitLines.join('\n'));

// ---------------------------------------------------------------------------
// 3. Gate
// ---------------------------------------------------------------------------

const gates = [];

if (SKIP_GATES) {
  log('\nGate dilewati (--skip-gates)');
} else {
  const specs = [
    {
      name: 'format',
      command: 'dart',
      args: ['format', '--output=none', '--set-exit-if-changed', '.'],
      file: '01-format.txt',
    },
    {
      name: 'analyze',
      command: 'flutter',
      args: ['analyze', '--fatal-infos'],
      file: '02-analyze.txt',
    },
    {
      name: 'test',
      command: 'flutter',
      args: ['test'],
      file: '03-test.txt',
    },
  ];

  log('\nMenjalankan gate:');
  for (const spec of specs) {
    const result = run(spec.command, spec.args);
    write(spec.file, result.stdout);
    gates.push({
      name: spec.name,
      command: `${spec.command} ${spec.args.join(' ')}`,
      exitCode: result.exitCode,
      durationSeconds: Number(result.durationSeconds.toFixed(1)),
    });
    log(
      `  ${result.exitCode === 0 ? 'OK  ' : 'X   '}${spec.name.padEnd(8)} ` +
        `${result.durationSeconds.toFixed(1)} detik (exit ${result.exitCode})`,
    );
  }
}

write('gates.json', JSON.stringify(gates, null, 2) + '\n');

// ---------------------------------------------------------------------------
// 4. Artefak: ukuran dan sha256
// ---------------------------------------------------------------------------

const sha256 = (file) =>
  createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const artifacts = [];
for (const [kind, file] of [
  ['aab', AAB],
  ['apk', APK],
]) {
  if (!fs.existsSync(file)) {
    artifacts.push({ kind, path: file, exists: false });
    continue;
  }
  const stat = fs.statSync(file);
  artifacts.push({
    kind,
    path: file,
    exists: true,
    sizeBytes: stat.size,
    sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
    sha256: sha256(file),
    modifiedAt: stat.mtime.toISOString(),
  });
}

write('artifacts.json', JSON.stringify(artifacts, null, 2) + '\n');

log('\nArtefak:');
for (const artifact of artifacts) {
  if (!artifact.exists) {
    log(`  ${artifact.kind.toUpperCase().padEnd(4)} belum dibangun (${artifact.path})`);
    continue;
  }
  log(
    `  ${artifact.kind.toUpperCase().padEnd(4)} ${String(artifact.sizeMB).padStart(6)} MB  ` +
      `sha256 ${artifact.sha256.slice(0, 16)}...`,
  );
}

// ---------------------------------------------------------------------------
// 5. Manifest APK lewat aapt2
// ---------------------------------------------------------------------------

const sdkRoot =
  process.env.ANDROID_HOME ??
  process.env.ANDROID_SDK_ROOT ??
  path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');

function findAapt2() {
  const buildTools = path.join(sdkRoot, 'build-tools');
  if (!fs.existsSync(buildTools)) return null;
  const versions = fs
    .readdirSync(buildTools)
    .filter((name) => fs.existsSync(path.join(buildTools, name, 'aapt2.exe')))
    .sort()
    .reverse();
  return versions.length ? path.join(buildTools, versions[0], 'aapt2.exe') : null;
}

const aapt2 = findAapt2();
if (!fs.existsSync(APK)) {
  write('manifest.txt', 'APK belum dibangun, manifest tidak dapat diperiksa.\n');
  log('\nManifest: dilewati, APK belum ada');
} else if (!aapt2) {
  write(
    'manifest.txt',
    `aapt2 tidak ditemukan di ${sdkRoot}. Periksa manifest secara manual.\n`,
  );
  log('\nManifest: dilewati, aapt2 tidak ditemukan');
} else {
  const dump = run(aapt2, ['dump', 'badging', APK]);
  write('manifest.txt', dump.stdout);
  log(`\nManifest: ${dump.exitCode === 0 ? 'terbaca' : 'gagal dibaca'}`);

  const packageLine = dump.stdout.split('\n').find((line) => line.startsWith('package:'));
  if (packageLine) log(`  ${packageLine.trim()}`);
  const sdkLine = dump.stdout.split('\n').find((line) => line.startsWith('sdkVersion:'));
  if (sdkLine) log(`  ${sdkLine.trim()}`);
  const internet = dump.stdout.includes('android.permission.INTERNET');
  log(`  izin INTERNET: ${internet ? 'ada' : 'TIDAK ADA'}`);
}

// ---------------------------------------------------------------------------
// 6. Ringkasan
// ---------------------------------------------------------------------------

const failedGates = gates.filter((gate) => gate.exitCode !== 0);
const summary = {
  version: pubspecVersion,
  versionConsistent: versionOk,
  commit: buildCommit.slice(0, 7),
  headAtCollection: headCommit.slice(0, 7),
  gatesRun: gates.length,
  gatesFailed: failedGates.length,
  artifactsBuilt: artifacts.filter((a) => a.exists).length,
  collectedAt: new Date().toISOString(),
};
write('summary.json', JSON.stringify(summary, null, 2) + '\n');

log('\n' + '='.repeat(58));
log(`Ringkasan: ${summary.gatesRun} gate, ${summary.gatesFailed} gagal, ` +
  `${summary.artifactsBuilt} artefak`);
log(`Tersimpan di ${path.relative(process.cwd(), RESULTS)}`);

if (failedGates.length > 0) {
  console.error(
    `\nGate gagal: ${failedGates.map((g) => g.name).join(', ')}. ` +
      'Kandidat rilis tidak boleh dilanjutkan.',
  );
  process.exit(1);
}
