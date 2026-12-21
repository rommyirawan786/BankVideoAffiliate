// Dijalankan setelah `npx cap add android`: tambah izin notifikasi & samakan versi APK dengan package.json
const fs = require('fs');
const path = require('path');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const [maj, min, pat] = pkg.version.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;

const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let m = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE'
];
for (const p of perms) {
  if (!m.includes(p)) m = m.replace('</manifest>', `    <uses-permission android:name="${p}" />\n</manifest>`);
}
fs.writeFileSync(manifestPath, m);

const gradlePath = path.join('android', 'app', 'build.gradle');
let g = fs.readFileSync(gradlePath, 'utf8');
g = g.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
     .replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`);
fs.writeFileSync(gradlePath, g);

// ikon launcher, ikon notifikasi, dan splash dari folder resources/android
const resSrc = path.join('resources', 'android', 'res');
const resDst = path.join('android', 'app', 'src', 'main', 'res');
fs.cpSync(resSrc, resDst, { recursive: true, force: true });
// ikon lama berformat vector/webp dari template bisa bentrok dengan PNG baru: hapus bila ada
for (const f of ['drawable-v24/ic_launcher_foreground.xml', 'drawable/ic_launcher_background.xml']) {
  const fp = path.join(resDst, f);
  if (fs.existsSync(fp)) fs.rmSync(fp);
}
(function splash(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) splash(fp);
    else if (e.name === 'splash.png') {
      fs.copyFileSync(path.join('resources', 'android', dir.includes('land') ? 'splash-land.png' : 'splash-port.png'), fp);
    }
  }
})(resDst);

console.log(`Patched: versi ${pkg.version} (code ${versionCode}), izin notifikasi ditambahkan`);
