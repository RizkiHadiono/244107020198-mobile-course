// Memperkecil tangkapan layar perangkat menjadi lebar tampil 320 px.
//
// Pemakaian:
//   node tool/release/screenshots.mjs
//
// Input : screenshots/raw-*.png   (hasil `adb shell screencap`)
// Output: screenshots/<nama>.png  (lebar 640 px, tampil 320 px di laporan)
//
// Mengapa 640 px, bukan 320 px: laporan menampilkan gambar dengan atribut
// width="320", dan layar berkerapatan tinggi memakai dua piksel per piksel
// CSS. Menyimpan pada 640 px membuat teks tetap tajam saat diperbesar, tanpa
// membengkakkan ukuran repository seperti tangkapan asli 1080 px.
//
// Nama berkas keluaran ditentukan oleh daftar JOBS di bawah, supaya laporan
// tidak bergantung pada urutan pengambilan. Berkas mentah yang tidak terdaftar
// dilaporkan, bukan diabaikan diam-diam.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const DIR = path.resolve('screenshots');
const DEBUG_PORT = Number(process.env.SHOT_DEBUG_PORT ?? 9577);
const CHROME =
  process.env.CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const TARGET_WIDTH = 640;
const DISPLAY_WIDTH = 320;

/** Pemetaan berkas mentah ke nama berkas yang dipakai laporan. */
const JOBS = [
  // Skenario pada build beta, yaitu build yang benar-benar diserahkan.
  {
    input: 'raw-b01-masuk.png',
    output: 'test-01-masuk.png',
    caption: 'Layar masuk pada build beta terpasang',
  },
  {
    input: 'raw-b02-kosong.png',
    output: 'test-02-daftar-kosong.png',
    caption: 'Daftar catatan kosong setelah login',
  },
  {
    input: 'raw-b03b-dialog-isi.png',
    output: 'test-03-dialog-baru.png',
    caption: 'Dialog buat catatan baru, judul terisi',
  },
  {
    input: 'raw-b04-tersimpan.png',
    output: 'test-04-catatan-tersimpan.png',
    caption: 'Catatan berhasil disimpan',
  },
  {
    input: 'raw-b05-cari.png',
    output: 'test-05-pencarian.png',
    caption: 'Pencarian kata kunci menemukan catatan',
  },
  {
    input: 'raw-b06-menu.png',
    output: 'test-06-menu-beta.png',
    caption: 'Menu build beta: hanya Kirim umpan balik',
  },
  {
    input: 'raw-b07-umpanbalik.png',
    output: 'test-07-umpan-balik.png',
    caption: 'Dialog umpan balik beta berisi teks penguji',
  },
  {
    input: 'raw-b08-terkirim.png',
    output: 'test-08-setelah-kirim.png',
    caption: 'Dialog tertutup setelah umpan balik terkirim',
  },
  // Layar yang hanya ada pada build verifikasi. Dipakai untuk membuktikan
  // jalur telemetry, dan sengaja ditandai berbeda di laporan.
  {
    input: 'raw-11-diagnostics.png',
    output: 'verify-01-diagnostik.png',
    caption: 'Layar diagnostik, hanya pada build verifikasi',
  },
  {
    input: 'raw-12-nonfatal.png',
    output: 'verify-02-nonfatal.png',
    caption: 'Konfirmasi error non-fatal terkirim ke Crashlytics',
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const present = fs
  .readdirSync(DIR)
  .filter((name) => name.startsWith('raw-') && name.endsWith('.png'));

const missing = JOBS.filter((job) => !present.includes(job.input));
const unused = present.filter((name) => !JOBS.some((job) => job.input === name));

if (missing.length) {
  console.warn(
    `Berkas mentah belum ada: ${missing.map((job) => job.input).join(', ')}`,
  );
}
if (unused.length) {
  console.warn(`Berkas mentah tanpa pemetaan: ${unused.join(', ')}`);
}

const jobs = JOBS.filter((job) => present.includes(job.input));
if (jobs.length === 0) {
  console.error('Tidak ada berkas mentah untuk diproses.');
  process.exit(1);
}

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'week14-shots-'));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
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
    width: TARGET_WIDTH,
    height: 1400,
    deviceScaleFactor: 1,
    mobile: false,
  });

  for (const job of jobs) {
    const file = path.join(DIR, job.input);
    const base64 = fs.readFileSync(file).toString('base64');
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; background: #ffffff; }
      img { display: block; width: ${TARGET_WIDTH}px; height: auto; }
    </style></head><body>
      <img id="shot" src="data:image/png;base64,${base64}">
    </body></html>`;

    await send('Page.navigate', {
      url: 'data:text/html;base64,' + Buffer.from(html, 'utf8').toString('base64'),
    });
    await sleep(600);

    // Tinggi gambar diukur dari elemen, bukan dari asumsi rasio, sehingga
    // tangkapan dengan tinggi berbeda tetap utuh tanpa terpotong.
    const measured = await send('Runtime.evaluate', {
      expression:
        "(() => { const r = document.getElementById('shot').getBoundingClientRect();" +
        ' return JSON.stringify({ w: Math.ceil(r.width), h: Math.ceil(r.height) }); })()',
      returnByValue: true,
    });
    const size = JSON.parse(measured.result.value);

    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: size.w, height: size.h, scale: 1 },
    });

    fs.writeFileSync(
      path.join(DIR, job.output),
      Buffer.from(data, 'base64'),
    );
    console.log(
      `${job.input.padEnd(26)} -> ${job.output.padEnd(30)} ` +
        `${size.w}x${size.h} px (tampil ${DISPLAY_WIDTH} px)`,
    );
  }
} finally {
  ws?.close();
  chrome.kill();
  await sleep(400);
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
