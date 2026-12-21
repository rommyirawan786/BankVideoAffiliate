// Dijalankan setelah `npx cap add android`:
// 1. Tambah izin notifikasi
// 2. Samakan versi APK dengan package.json & ubah nama file output menjadi kontenmanajemen.apk
// 3. Buat icon aplikasi Android (launcher, adaptive icon, monochrome, & notifikasi) sama dengan icon di dalam aplikasi
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const [maj, min, pat] = pkg.version.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;

// ---------- 1. Izin notifikasi di AndroidManifest.xml ----------
const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let m = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE'
];
for (const p of perms) {
  if (!m.includes(p)) {
    m = m.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
  }
}
fs.writeFileSync(manifestPath, m);

// ---------- 2. Versi & nama file APK (kontenmanajemen.apk) di build.gradle ----------
const gradlePath = path.join('android', 'app', 'build.gradle');
let g = fs.readFileSync(gradlePath, 'utf8');
g = g.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
     .replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`);

function insertInsideAndroidBlock(src, snippet) {
  if (src.includes('outputFileName = "kontenmanajemen.apk"')) return src;
  const match = src.match(/\bandroid\s*\{/);
  if (!match) return src;
  const start = match.index + match[0].length;
  let depth = 1;
  let i = start;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  if (depth !== 0) return src;
  const closeIdx = i - 1;
  return src.slice(0, closeIdx) + snippet + '\n' + src.slice(closeIdx);
}

const apkNameSnippet = `
    applicationVariants.all { variant ->
        variant.outputs.all { output ->
            outputFileName = "kontenmanajemen.apk"
        }
    }`;
g = insertInsideAndroidBlock(g, apkNameSnippet);
fs.writeFileSync(gradlePath, g);

// ---------- 3. Generator PNG tanpa dependensi eksternal ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, r) {
  const cx = rx + rw / 2;
  const cy = ry + rh / 2;
  const hw = rw / 2 - r;
  const hh = rh / 2 - r;
  const dx = Math.max(Math.abs(x - cx) - hw, 0);
  const dy = Math.max(Math.abs(y - cy) - hh, 0);
  return dx * dx + dy * dy <= r * r;
}

// Trapesium lensa kamera: (16.5,10.2) -> (21.5,7.2) -> (21.5,16.8) -> (16.5,13.8)
function inCameraLens(x, y) {
  if (x < 16.5 || x > 21.5) return false;
  const t = (x - 16.5) / 5.0; // 0..1
  const yTop = 10.2 - 3.0 * t;
  const yBot = 13.8 + 3.0 * t;
  return y >= yTop && y <= yBot;
}

// Icon kamera video solid putih (identik dengan .brand-mark di www/index.html)
function inCameraIcon(x, y) {
  return inRoundedRect(x, y, 2.5, 6, 13.5, 12, 2.5) || inCameraLens(x, y);
}

function renderIconPNG(size, mode) {
  // mode: 'square' (rounded rect #f05a3c), 'round' (circle #f05a3c), 'foreground' (transparent)
  const buf = Buffer.alloc(size * size * 4);
  const BG = [0xf0, 0x5a, 0x3c]; // #f05a3c
  const FG = [0xff, 0xff, 0xff]; // #ffffff
  const ss = 4; // 4x4 supersampling untuk tepi halus
  const iconSpan = mode === 'foreground' ? 1.0 / 0.45 : 1.0 / 0.62;
  const half = size / 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = px + (sx + 0.5) / ss;
          const y = py + (sy + 0.5) / ss;

          let bgA = 0;
          if (mode === 'square') {
            bgA = inRoundedRect(x, y, 0, 0, size, size, size * 0.22) ? 1 : 0;
          } else if (mode === 'round') {
            const dx = x - half;
            const dy = y - half;
            bgA = (dx * dx + dy * dy <= half * half) ? 1 : 0;
          }

          // Map ke ruang koordinat 24x24 icon kamera video
          const ix = 12 + ((x - half) / size) * 24 * iconSpan;
          const iy = 12 + ((y - half) / size) * 24 * iconSpan;
          const fgA = (mode === 'foreground' || bgA > 0) && inCameraIcon(ix, iy) ? 1 : 0;

          if (fgA) {
            rSum += FG[0]; gSum += FG[1]; bSum += FG[2]; aSum += 1;
          } else if (bgA) {
            rSum += BG[0]; gSum += BG[1]; bSum += BG[2]; aSum += 1;
          }
        }
      }
      const total = ss * ss;
      const idx = (py * size + px) * 4;
      if (aSum > 0) {
        buf[idx] = Math.round(rSum / aSum);
        buf[idx + 1] = Math.round(gSum / aSum);
        buf[idx + 2] = Math.round(bSum / aSum);
        buf[idx + 3] = Math.round((aSum / total) * 255);
      } else {
        buf[idx] = 0; buf[idx + 1] = 0; buf[idx + 2] = 0; buf[idx + 3] = 0;
      }
    }
  }
  return encodePNG(size, buf);
}

function writeFileEnsure(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

const resDir = path.join('android', 'app', 'src', 'main', 'res');

// Hapus drawable-v24/ic_launcher_foreground.xml bawaan Capacitor agar tidak menimpa icon baru
const v24Fg = path.join(resDir, 'drawable-v24', 'ic_launcher_foreground.xml');
if (fs.existsSync(v24Fg)) fs.unlinkSync(v24Fg);

// Background warna brand #F05A3C
writeFileEnsure(
  path.join(resDir, 'values', 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F05A3C</color>\n</resources>\n`
);

// Adaptive icon foreground (vector crisp di semua DPI, pas di safe zone 66x66)
const cameraForegroundXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group
        android:translateX="21.6"
        android:translateY="21.6"
        android:scaleX="2.7"
        android:scaleY="2.7">
        <path
            android:fillColor="#FFFFFF"
            android:pathData="M5,6 H13.5 A2.5,2.5 0 0 1 16,8.5 V15.5 A2.5,2.5 0 0 1 13.5,18 H5 A2.5,2.5 0 0 1 2.5,15.5 V8.5 A2.5,2.5 0 0 1 5,6 Z" />
        <path
            android:fillColor="#FFFFFF"
            android:pathData="M16.5,10.2 L21.5,7.2 L21.5,16.8 L16.5,13.8 Z" />
    </group>
</vector>
`;
writeFileEnsure(path.join(resDir, 'drawable', 'ic_launcher_foreground.xml'), cameraForegroundXml);

// Adaptive icon XML (Android 8+ & Android 13+ themed monochrome)
const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
writeFileEnsure(path.join(resDir, 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveIconXml);
writeFileEnsure(path.join(resDir, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveIconXml);

// Small icon notifikasi (monochrome putih)
const notifIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M5,6 H13.5 A2.5,2.5 0 0 1 16,8.5 V15.5 A2.5,2.5 0 0 1 13.5,18 H5 A2.5,2.5 0 0 1 2.5,15.5 V8.5 A2.5,2.5 0 0 1 5,6 Z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M16.5,10.2 L21.5,7.2 L21.5,16.8 L16.5,13.8 Z" />
</vector>
`;
writeFileEnsure(path.join(resDir, 'drawable', 'ic_stat_video.xml'), notifIconXml);

// Mipmap PNG untuk semua kepadatan layar (legacy & fallback)
const densities = [
  ['mipmap-mdpi', 48, 108],
  ['mipmap-hdpi', 72, 162],
  ['mipmap-xhdpi', 96, 216],
  ['mipmap-xxhdpi', 144, 324],
  ['mipmap-xxxhdpi', 192, 432]
];
for (const [folder, legacySize, fgSize] of densities) {
  writeFileEnsure(path.join(resDir, folder, 'ic_launcher.png'), renderIconPNG(legacySize, 'square'));
  writeFileEnsure(path.join(resDir, folder, 'ic_launcher_round.png'), renderIconPNG(legacySize, 'round'));
  writeFileEnsure(path.join(resDir, folder, 'ic_launcher_foreground.png'), renderIconPNG(fgSize, 'foreground'));
}

console.log(`Patched: versi ${pkg.version} (code ${versionCode}), output kontenmanajemen.apk, icon kamera video Android & izin notifikasi ditambahkan`);
