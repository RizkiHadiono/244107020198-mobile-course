// Merender bukti rilis menjadi PNG bergaya terminal.
//
// Pemakaian:
//   node tool/release/render.mjs
//
// Input : tool/release/results/  (dihasilkan collect.mjs)
// Output: screenshots/*.png
//
// Semua isi gambar berasal dari berkas hasil yang benar-benar dihasilkan
// perintah Flutter, Git, dan aapt2. Tidak ada nilai yang diketik ulang di
// dalam skrip ini, sehingga gambar tidak dapat memuat angka yang tidak ada di
// berkas bukti.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const OUT = path.resolve('screenshots');
const RESULTS = path.resolve('tool/release/results');
const DEBUG_PORT = Number(process.env.RELEASE_DEBUG_PORT ?? 9566);
const CHROME =
  process.env.CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

/** Membaca berkas hasil, atau null bila belum ada. */
const read = (name) => {
  const file = path.join(RESULTS, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trimEnd() : null;
};

/** Mengubah daftar artefak JSON menjadi teks yang enak dibaca. */
function artifactsText() {
  const raw = read('artifacts.json');
  if (!raw) return null;
  const items = JSON.parse(raw);
  return items
    .map((item) => {
      if (!item.exists) {
        return `${item.kind.toUpperCase().padEnd(4)} belum dibangun\n     ${item.path}`;
      }
      return [
        `${item.kind.toUpperCase()}`,
        `  path        : ${item.path}`,
        `  ukuran      : ${item.sizeBytes} byte (${item.sizeMB} MB)`,
        `  sha256      : ${item.sha256}`,
        `  diubah      : ${item.modifiedAt}`,
      ].join('\n');
    })
    .join('\n\n');
}

/** Mengubah gate JSON menjadi tabel teks. */
function gatesText() {
  const raw = read('gates.json');
  if (!raw) return null;
  const gates = JSON.parse(raw);
  if (gates.length === 0) return 'Gate tidak dijalankan pada pengambilan ini.';
  const lines = gates.map(
    (gate) =>
      `${gate.exitCode === 0 ? 'LULUS' : 'GAGAL'}  ${gate.name.padEnd(8)} ` +
      `${String(gate.durationSeconds).padStart(6)} detik   ${gate.command}`,
  );
  const failed = gates.filter((g) => g.exitCode !== 0).length;
  lines.push('');
  lines.push(
    `${gates.length} gate dijalankan, ${failed} gagal, ` +
      `${gates.length - failed} lulus.`,
  );
  return lines.join('\n');
}

/**
 * Membaca log Crashlytics yang sudah disamarkan dan menambahkan keterangan
 * cara membacanya. Tidak ada baris log yang diubah; keterangan ditambahkan
 * sebagai blok terpisah di akhir.
 */
function crashlyticsText() {
  const raw = read('crashlytics.clean.txt');
  if (!raw) return null;
  return [
    raw,
    '',
    'Cara membaca:',
    '  "Persisting non-fatal event"        error non-fatal tersimpan di perangkat',
    '  "Finalizing report for session"     laporan difinalisasi saat sesi ditutup',
    '  "enqueued to DataTransport"         laporan masuk antrean pengiriman',
    '  "Making request to ... batchlog"    permintaan HTTP ke server Crashlytics',
    '  "Status Code: 200"                  server menerima laporan',
    '',
    'Penanda perangkat (installation ID, session ID) sudah disamarkan oleh',
    'tool/release/sanitize.mjs. Nama event dan hasil pengiriman tidak diubah.',
  ].join('\n');
}

/** Mengambil baris penting dari keluaran aapt2 badging. */
function manifestText() {
  const raw = read('manifest.txt');
  if (!raw) return null;
  const lines = raw.split('\n');
  const wanted = lines.filter(
    (line) =>
      line.startsWith('package:') ||
      line.startsWith('sdkVersion:') ||
      line.startsWith('targetSdkVersion:') ||
      line.startsWith('application-label') ||
      line.includes('uses-permission:'),
  );
  if (wanted.length === 0) return raw;
  return [
    'Baris penting dari aapt2 dump badging:',
    '',
    ...wanted,
    '',
    `(${lines.length} baris lengkap tersimpan di tool/release/results/manifest.txt)`,
  ].join('\n');
}

const JOBS = [
  {
    input: 'version.txt',
    output: 'release-version.png',
    title: 'node tool/release/collect.mjs  -  versi',
    accent: '#22c55e',
  },
  {
    input: 'commit.txt',
    output: 'release-commit.png',
    title: 'git  -  commit kandidat rilis',
    accent: '#38bdf8',
  },
  {
    input: 'gates.json',
    output: 'release-gates.png',
    title: 'dart format, flutter analyze, flutter test',
    accent: '#a78bfa',
    transform: gatesText,
  },
  {
    input: 'artifacts.json',
    output: 'release-artifacts.png',
    title: 'AAB dan APK  -  ukuran serta sha256',
    accent: '#f59e0b',
    transform: artifactsText,
  },
  {
    input: 'manifest.txt',
    output: 'release-manifest.png',
    title: 'aapt2 dump badging  -  isi APK release',
    accent: '#f472b6',
    transform: manifestText,
  },
  // Bukti telemetry. Isinya berasal dari `adb logcat` yang sudah disamarkan
  // oleh tool/release/sanitize.mjs, bukan ditulis ulang di sini.
  {
    input: 'crashlytics.clean.txt',
    output: 'telemetry-crashlytics.png',
    title: 'adb logcat  -  Crashlytics menerima laporan non-fatal',
    accent: '#ef4444',
    transform: () => crashlyticsText(),
  },
  {
    input: 'analytics.clean.txt',
    output: 'telemetry-analytics.png',
    title: 'adb logcat  -  event Analytics yang dikirim aplikasi',
    accent: '#06b6d4',
  },
  {
    input: 'apk-compare.txt',
    output: 'release-apk-compare.png',
    title: 'Perbandingan isi biner APK beta dan build verifikasi',
    accent: '#e879f9',
  },
  // Bukti distribusi. Isinya dibaca ulang dari server lewat
  // `node tool/release/distribution.mjs verify`, bukan disalin dari catatan.
  {
    input: 'distribution.txt',
    output: 'release-distribution.png',
    title: 'Firebase App Distribution  -  rilis dan penguji',
    accent: '#fb7185',
  },
  {
    input: 'device.txt',
    output: 'device-test.png',
    title: 'Perangkat uji dan paket terpasang',
    accent: '#84cc16',
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function buildHtml(title, body, accent) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 28px;
    background: #0b1120;
    font-family: "Cascadia Mono", Consolas, "Courier New", monospace;
  }
  .card {
    background: #0f172a;
    border: 1px solid #1e293b;
    border-radius: 14px;
    overflow: hidden;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 18px;
    background: #111c33;
    border-bottom: 1px solid #1e293b;
  }
  .dot { width: 11px; height: 11px; border-radius: 50%; }
  .title {
    color: #e2e8f0;
    font-size: 15px;
    font-weight: 600;
    margin-left: 6px;
    letter-spacing: .2px;
  }
  .tag {
    margin-left: auto;
    font-size: 11px;
    color: #0b1120;
    background: ${accent};
    padding: 3px 9px;
    border-radius: 999px;
    font-weight: 700;
    letter-spacing: .5px;
  }
  pre {
    margin: 0;
    padding: 20px 22px;
    color: #cbd5e1;
    font-size: 13.5px;
    line-height: 1.62;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style></head><body>
<div class="card" id="card">
  <div class="bar">
    <span class="dot" style="background:#ef4444"></span>
    <span class="dot" style="background:#f59e0b"></span>
    <span class="dot" style="background:#22c55e"></span>
    <span class="title">${escapeHtml(title)}</span>
    <span class="tag">BUKTI RILIS</span>
  </div>
  <pre>${escapeHtml(body)}</pre>
</div>
</body></html>`;
}

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'week14-release-'));
fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--window-size=1180,900',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function waitForEndpoint(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      /* belum siap */
    }
    await sleep(200);
  }
  throw new Error(`Endpoint tidak siap: ${url}`);
}

let ws;
try {
  await waitForEndpoint(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
  const target = await (
    await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, {
      method: 'PUT',
    })
  ).json();

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => {
    const msgId = ++id;
    ws.send(JSON.stringify({ id: msgId, method, params }));
    return new Promise((resolve, reject) => {
      pending.set(msgId, { resolve, reject });
      setTimeout(
        () => pending.has(msgId) && reject(new Error(`timeout ${method}`)),
        60000,
      );
    });
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1180,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });

  for (const job of JOBS) {
    const raw = job.transform ? job.transform() : read(job.input);
    if (raw === null || raw === undefined) {
      console.warn(`Lewati ${job.input}: berkas tidak ditemukan`);
      continue;
    }

    const html = buildHtml(job.title, raw, job.accent);
    const dataUrl =
      'data:text/html;base64,' + Buffer.from(html, 'utf8').toString('base64');

    await send('Page.navigate', { url: dataUrl });
    await sleep(500);

    const measured = await send('Runtime.evaluate', {
      expression:
        "(() => { const r = document.getElementById('card').getBoundingClientRect();" +
        ' return JSON.stringify({ h: Math.ceil(r.height + 56), w: 1180 }); })()',
      returnByValue: true,
    });
    const size = JSON.parse(measured.result.value);

    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 },
    });

    fs.writeFileSync(path.join(OUT, job.output), Buffer.from(data, 'base64'));
    console.log(`render -> screenshots/${job.output} (${size.w}x${size.h} CSS px)`);
  }
} finally {
  ws?.close();
  chrome.kill();
  await sleep(400);
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
