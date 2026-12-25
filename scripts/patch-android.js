// Dijalankan setelah `npx cap add android`:
// 1. Tambah izin notifikasi
// 2. Samakan versi APK dengan package.json & ubah nama file output menjadi kontenmanajemen.apk
// 3. Buat icon aplikasi Android (launcher, adaptive icon, monochrome, & notifikasi) sama dengan icon di dalam aplikasi
// 4. Tambah plugin native FolderSync (ACTION_OPEN_DOCUMENT_TREE) untuk pilih 1 folder penuh dari File Manager Android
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
if (!m.includes('android.permission.READ_MEDIA_VIDEO')) {
  m = m.replace('</manifest>', `    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />\n</manifest>`);
}
if (!m.includes('android.permission.READ_EXTERNAL_STORAGE')) {
  m = m.replace('</manifest>', `    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />\n</manifest>`);
}
if (!m.includes('com.shopee.id')) {
  m = m.replace('</manifest>', `    <queries>\n        <package android:name="com.shopee.id" />\n    </queries>\n</manifest>`);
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

// ---------- 4. Plugin native FolderSync (pilih 1 folder penuh via File Manager Android) ----------
const capCfg = fs.existsSync('capacitor.config.json')
  ? JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'))
  : { appId: 'com.hanszy.videoaffiliate' };
const appPkg = String(capCfg.appId || 'com.hanszy.videoaffiliate').trim();
const pkgDir = path.join('android', 'app', 'src', 'main', 'java', ...appPkg.split('.'));

const folderSyncPluginJava = `package ${appPkg};

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.DocumentsContract;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@CapacitorPlugin(
    name = "FolderSync",
    permissions = {
        @Permission(alias = "video", strings = { "android.permission.READ_MEDIA_VIDEO" }),
        @Permission(alias = "storage", strings = { "android.permission.READ_EXTERNAL_STORAGE" })
    }
)
public class FolderSyncPlugin extends Plugin {
    private static final Pattern VIDEO_EXT = Pattern.compile("\\\\.(mp4|mov|m4v|mkv|webm|avi|3gp)$", Pattern.CASE_INSENSITIVE);
    private static final int MAX_DEPTH = 12;

    private static class ScanNode {
        final String docId;
        final String folderPath;
        final int depth;

        ScanNode(String docId, String folderPath, int depth) {
            this.docId = docId;
            this.folderPath = folderPath;
            this.depth = depth;
        }
    }

    private static boolean isVideoFile(String mime, String name) {
        if (mime != null && mime.toLowerCase(Locale.ROOT).startsWith("video/")) return true;
        return name != null && VIDEO_EXT.matcher(name).find();
    }

    private static String safeId(String raw) {
        if (raw == null || raw.isEmpty()) return String.valueOf(System.currentTimeMillis());
        String s = raw.replaceAll("[^a-zA-Z0-9_-]", "");
        return s.isEmpty() ? String.valueOf(System.currentTimeMillis()) : s;
    }

    private static String safeExt(String fileName) {
        if (fileName == null) return "mp4";
        int dot = fileName.lastIndexOf('.');
        if (dot < 0 || dot == fileName.length() - 1) return "mp4";
        String ext = fileName.substring(dot + 1).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        if (ext.isEmpty() || ext.length() > 6) return "mp4";
        return ext;
    }

    private File getVideosDir() {
        File dir = new File(getContext().getFilesDir(), "videos");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private boolean isInsideVideosDir(File f) {
        try {
            String base = getVideosDir().getCanonicalPath() + File.separator;
            return f.getCanonicalPath().startsWith(base);
        } catch (Exception e) {
            return false;
        }
    }

    private String queryDisplayName(ContentResolver cr, Uri docUri, String fallback) {
        Cursor c = null;
        try {
            c = cr.query(docUri, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME);
                if (idx >= 0) {
                    String n = c.getString(idx);
                    if (n != null && !n.trim().isEmpty()) return n.trim();
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        return fallback;
    }

    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(
            Intent.FLAG_GRANT_READ_URI_PERMISSION
            | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
            | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
        );
        intent.putExtra("android.content.extra.SHOW_ADVANCED", true);
        startActivityForResult(call, intent, "onFolderPicked");
    }

    @ActivityCallback
    private void onFolderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK
            || result.getData() == null
            || result.getData().getData() == null) {
            JSObject out = new JSObject();
            out.put("cancelled", true);
            call.resolve(out);
            return;
        }

        final Uri treeUri = result.getData().getData();
        final ContentResolver cr = getContext().getContentResolver();
        try {
            cr.takePersistableUriPermission(treeUri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {}

        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    String rootDocId = DocumentsContract.getTreeDocumentId(treeUri);
                    Uri rootDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId);
                    String rootName = queryDisplayName(cr, rootDocUri, "Folder terpilih");

                    Map<String, List<JSObject>> folderMap = new LinkedHashMap<>();
                    Deque<ScanNode> queue = new ArrayDeque<>();
                    Set<String> visited = new HashSet<>();
                    queue.add(new ScanNode(rootDocId, rootName, 0));
                    visited.add(rootDocId);

                    String[] proj = new String[]{
                        DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                        DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                        DocumentsContract.Document.COLUMN_MIME_TYPE,
                        DocumentsContract.Document.COLUMN_SIZE
                    };

                    while (!queue.isEmpty()) {
                        ScanNode node = queue.poll();
                        if (node == null) continue;
                        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, node.docId);
                        Cursor c = null;
                        try {
                            c = cr.query(childrenUri, proj, null, null, null);
                            if (c == null) continue;
                            int idIdx = c.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID);
                            int nameIdx = c.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME);
                            int mimeIdx = c.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE);
                            int sizeIdx = c.getColumnIndex(DocumentsContract.Document.COLUMN_SIZE);

                            while (c.moveToNext()) {
                                String docId = idIdx >= 0 ? c.getString(idIdx) : null;
                                if (docId == null || docId.isEmpty()) continue;
                                String name = nameIdx >= 0 ? c.getString(nameIdx) : "";
                                String mime = mimeIdx >= 0 ? c.getString(mimeIdx) : "";
                                long size = sizeIdx >= 0 ? c.getLong(sizeIdx) : 0L;

                                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                                    if (node.depth < MAX_DEPTH && !visited.contains(docId)) {
                                        visited.add(docId);
                                        String subName = (name == null || name.trim().isEmpty()) ? "Subfolder" : name.trim();
                                        queue.add(new ScanNode(docId, node.folderPath + "/" + subName, node.depth + 1));
                                    }
                                } else if (isVideoFile(mime, name)) {
                                    Uri fileUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId);
                                    JSObject fObj = new JSObject();
                                    fObj.put("name", name != null ? name : "video.mp4");
                                    fObj.put("uri", fileUri.toString());
                                    fObj.put("mimeType", mime != null && !mime.isEmpty() ? mime : "video/mp4");
                                    fObj.put("size", size);
                                    List<JSObject> list = folderMap.get(node.folderPath);
                                    if (list == null) {
                                        list = new ArrayList<>();
                                        folderMap.put(node.folderPath, list);
                                    }
                                    list.add(fObj);
                                }
                            }
                        } catch (Exception ignored) {
                            // Skip subfolder yang dibatasi izin OS agar pemindaian tetap lanjut
                        } finally {
                            if (c != null) c.close();
                        }
                    }

                    JSArray foldersArr = new JSArray();
                    for (Map.Entry<String, List<JSObject>> entry : folderMap.entrySet()) {
                        JSArray filesArr = new JSArray();
                        for (JSObject fo : entry.getValue()) filesArr.put(fo);
                        JSObject group = new JSObject();
                        group.put("name", entry.getKey());
                        group.put("files", filesArr);
                        foldersArr.put(group);
                    }

                    JSObject out = new JSObject();
                    out.put("cancelled", false);
                    out.put("treeUri", treeUri.toString());
                    out.put("rootName", rootName);
                    out.put("folders", foldersArr);
                    call.resolve(out);
                } catch (Exception e) {
                    call.reject("Gagal memindai folder: " + e.getMessage());
                }
            }
        }).start();
    }

    @PluginMethod
    public void copyToLocal(PluginCall call) {
        final String sourceUriStr = call.getString("sourceUri");
        final String id = safeId(call.getString("id"));
        final String fileName = call.getString("fileName");
        if (sourceUriStr == null || (!sourceUriStr.startsWith("content://") && !sourceUriStr.startsWith("file://"))) {
            call.reject("URI sumber tidak valid");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                InputStream in = null;
                FileOutputStream out = null;
                try {
                    Uri srcUri = Uri.parse(sourceUriStr);
                    File dest = new File(getVideosDir(), "vid_" + id + "." + safeExt(fileName));
                    in = getContext().getContentResolver().openInputStream(srcUri);
                    if (in == null) {
                        call.reject("Tidak bisa membuka file sumber");
                        return;
                    }
                    out = new FileOutputStream(dest, false);
                    byte[] buf = new byte[65536];
                    long total = 0L;
                    int read;
                    while ((read = in.read(buf)) != -1) {
                        out.write(buf, 0, read);
                        total += read;
                    }
                    out.flush();
                    JSObject res = new JSObject();
                    res.put("path", dest.getAbsolutePath());
                    res.put("uri", Uri.fromFile(dest).toString());
                    res.put("size", total);
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject("Gagal menyalin video: " + e.getMessage());
                } finally {
                    try { if (in != null) in.close(); } catch (Exception ignored) {}
                    try { if (out != null) out.close(); } catch (Exception ignored) {}
                }
            }
        }).start();
    }

    @PluginMethod
    public void copyLocalFile(PluginCall call) {
        final String srcPath = call.getString("srcPath");
        final String id = safeId(call.getString("id"));
        if (srcPath == null || srcPath.isEmpty()) {
            call.reject("Path sumber kosong");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                FileInputStream in = null;
                FileOutputStream out = null;
                try {
                    File src = new File(srcPath);
                    if (!isInsideVideosDir(src) || !src.exists()) {
                        call.reject("File sumber tidak ditemukan");
                        return;
                    }
                    File dest = new File(getVideosDir(), "vid_" + id + "." + safeExt(src.getName()));
                    in = new FileInputStream(src);
                    out = new FileOutputStream(dest, false);
                    byte[] buf = new byte[65536];
                    long total = 0L;
                    int read;
                    while ((read = in.read(buf)) != -1) {
                        out.write(buf, 0, read);
                        total += read;
                    }
                    out.flush();
                    JSObject res = new JSObject();
                    res.put("path", dest.getAbsolutePath());
                    res.put("uri", Uri.fromFile(dest).toString());
                    res.put("size", total);
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject("Gagal menduplikat file: " + e.getMessage());
                } finally {
                    try { if (in != null) in.close(); } catch (Exception ignored) {}
                    try { if (out != null) out.close(); } catch (Exception ignored) {}
                }
            }
        }).start();
    }

    @PluginMethod
    public void deleteLocalFile(PluginCall call) {
        String rawPath = call.getString("path");
        if (rawPath != null && !rawPath.isEmpty()) {
            File f = new File(rawPath);
            if (isInsideVideosDir(f) && f.exists()) {
                f.delete();
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void makeThumb(PluginCall call) {
        final String uriStr = call.getString("uri");
        if (uriStr == null || uriStr.isEmpty()) {
            call.resolve(new JSObject().put("dataUrl", ""));
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                MediaMetadataRetriever mmr = new MediaMetadataRetriever();
                try {
                    mmr.setDataSource(getContext(), Uri.parse(uriStr));
                    Bitmap bmp = mmr.getFrameAtTime(0L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC);
                    if (bmp == null) bmp = mmr.getFrameAtTime(0L);
                    if (bmp == null) {
                        call.resolve(new JSObject().put("dataUrl", ""));
                        return;
                    }
                    int w = bmp.getWidth();
                    int h = bmp.getHeight();
                    int maxW = 360;
                    Bitmap scaled = bmp;
                    if (w > maxW && h > 0) {
                        int newH = Math.max(1, Math.round((float) h * maxW / w));
                        scaled = Bitmap.createScaledBitmap(bmp, maxW, newH, true);
                    }
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    scaled.compress(Bitmap.CompressFormat.JPEG, 72, baos);
                    String b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
                    if (scaled != bmp) scaled.recycle();
                    bmp.recycle();
                    call.resolve(new JSObject().put("dataUrl", "data:image/jpeg;base64," + b64));
                } catch (Exception e) {
                    call.resolve(new JSObject().put("dataUrl", ""));
                } finally {
                    try { mmr.release(); } catch (Exception ignored) {}
                }
            }
        }).start();
    }

    private boolean writeSystemClipboard(String label, String text) {
        if (text == null || text.isEmpty()) return false;
        try {
            ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null) return false;
            String safeLabel = (label == null || label.trim().isEmpty()) ? "Konten Manajemen" : label.trim();
            cm.setPrimaryClip(ClipData.newPlainText(safeLabel, text));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void copyText(PluginCall call) {
        final String text = call.getString("text");
        final String label = call.getString("label", "Konten Manajemen");
        if (text == null || text.isEmpty()) {
            call.resolve(new JSObject().put("copied", false));
            return;
        }
        final Activity act = getActivity();
        if (act == null) {
            call.resolve(new JSObject().put("copied", writeSystemClipboard(label, text)));
            return;
        }
        act.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                boolean ok = writeSystemClipboard(label, text);
                call.resolve(new JSObject().put("copied", ok));
            }
        });
    }

    private JSObject readSystemClipboard() {
        JSObject res = new JSObject();
        try {
            ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null) {
                res.put("ok", false);
                res.put("text", "");
                return res;
            }
            if (!cm.hasPrimaryClip()) {
                res.put("ok", true);
                res.put("text", "");
                return res;
            }
            ClipData clip = cm.getPrimaryClip();
            if (clip == null || clip.getItemCount() <= 0) {
                res.put("ok", true);
                res.put("text", "");
                return res;
            }
            CharSequence cs = clip.getItemAt(0).coerceToText(getContext());
            res.put("ok", true);
            res.put("text", cs == null ? "" : cs.toString());
            return res;
        } catch (Exception e) {
            res.put("ok", false);
            res.put("text", "");
            return res;
        }
    }

    @PluginMethod
    public void readText(PluginCall call) {
        final Activity act = getActivity();
        if (act == null) {
            call.resolve(readSystemClipboard());
            return;
        }
        act.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                call.resolve(readSystemClipboard());
            }
        });
    }

    @PluginMethod
    public void openShopee(PluginCall call) {
        final String copyTextVal = call.getString("text");
        final String copyLabel = call.getString("label", "Caption dan hashtag");
        final boolean shouldCopy = copyTextVal != null && !copyTextVal.trim().isEmpty();
        final Activity act = getActivity();
        Runnable launchTask = new Runnable() {
            @Override
            public void run() {
                boolean copied = false;
                if (shouldCopy) {
                    copied = writeSystemClipboard(copyLabel, copyTextVal);
                }
                try {
                    Intent launch = getContext().getPackageManager().getLaunchIntentForPackage("com.shopee.id");
                    if (launch != null) {
                        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getContext().startActivity(launch);
                        JSObject res = new JSObject();
                        res.put("opened", true);
                        res.put("source", "app");
                        res.put("copied", copied);
                        call.resolve(res);
                        return;
                    }
                    Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse("https://shopee.co.id/"));
                    web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(web);
                    JSObject res = new JSObject();
                    res.put("opened", true);
                    res.put("source", "web");
                    res.put("copied", copied);
                    call.resolve(res);
                } catch (Exception e) {
                    JSObject res = new JSObject();
                    res.put("opened", false);
                    res.put("copied", copied);
                    res.put("error", e.getMessage());
                    call.resolve(res);
                }
            }
        };
        if (act != null) {
            act.runOnUiThread(launchTask);
        } else {
            launchTask.run();
        }
    }

    private boolean hasAnyVideoPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (getPermissionState("video") == PermissionState.GRANTED) return true;
            if (Build.VERSION.SDK_INT >= 34) {
                return getContext().checkSelfPermission("android.permission.READ_MEDIA_VISUAL_USER_SELECTED") == PackageManager.PERMISSION_GRANTED;
            }
            return false;
        }
        return getPermissionState("storage") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void resolveMediaName(PluginCall call) {
        if (hasAnyVideoPermission()) {
            doResolveMediaName(call);
            return;
        }
        String alias = Build.VERSION.SDK_INT >= 33 ? "video" : "storage";
        requestPermissionForAlias(alias, call, "onResolvePermResult");
    }

    @PermissionCallback
    private void onResolvePermResult(PluginCall call) {
        if (call == null) return;
        if (hasAnyVideoPermission()) doResolveMediaName(call);
        else call.resolve(new JSObject());
    }

    private void doResolveMediaName(PluginCall call) {
        JSObject res = new JSObject();
        Cursor c = null;
        try {
            Uri uri = ContentUris.withAppendedId(
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                Long.parseLong(call.getString("mediaId", "")));
            c = getContext().getContentResolver().query(uri, new String[]{
                MediaStore.Video.Media.DISPLAY_NAME, MediaStore.Video.Media.SIZE
            }, null, null, null);
            if (c != null && c.moveToFirst()) {
                res.put("name", c.getString(0));
                res.put("size", c.getLong(1));
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        call.resolve(res);
    }

    @PluginMethod
    public void checkMediaPermission(PluginCall call) {
        JSObject res = new JSObject();
        res.put("granted", hasAnyVideoPermission());
        call.resolve(res);
    }

    @PluginMethod
    public void scanDeviceVideos(PluginCall call) {
        if (hasAnyVideoPermission()) {
            doScanMediaStore(call);
            return;
        }
        String alias = Build.VERSION.SDK_INT >= 33 ? "video" : "storage";
        requestPermissionForAlias(alias, call, "onMediaPermResult");
    }

    @PermissionCallback
    private void onMediaPermResult(PluginCall call) {
        if (call == null) return;
        if (!hasAnyVideoPermission()) {
            JSObject res = new JSObject();
            res.put("permissionDenied", true);
            res.put("files", new JSArray());
            call.resolve(res);
            return;
        }
        doScanMediaStore(call);
    }

    private void doScanMediaStore(final PluginCall call) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                Cursor c = null;
                try {
                    Uri collection = MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                    boolean hasRelPath = Build.VERSION.SDK_INT >= 29;
                    String[] proj = hasRelPath
                        ? new String[]{
                            MediaStore.Video.Media._ID,
                            MediaStore.Video.Media.DISPLAY_NAME,
                            MediaStore.Video.Media.MIME_TYPE,
                            MediaStore.Video.Media.SIZE,
                            MediaStore.Video.Media.RELATIVE_PATH
                        }
                        : new String[]{
                            MediaStore.Video.Media._ID,
                            MediaStore.Video.Media.DISPLAY_NAME,
                            MediaStore.Video.Media.MIME_TYPE,
                            MediaStore.Video.Media.SIZE,
                            MediaStore.Video.Media.DATA
                        };

                    c = getContext().getContentResolver().query(
                        collection,
                        proj,
                        null,
                        null,
                        MediaStore.Video.Media.DATE_MODIFIED + " DESC"
                    );

                    JSArray filesArr = new JSArray();
                    if (c != null) {
                        int idIdx = c.getColumnIndex(MediaStore.Video.Media._ID);
                        int nameIdx = c.getColumnIndex(MediaStore.Video.Media.DISPLAY_NAME);
                        int mimeIdx = c.getColumnIndex(MediaStore.Video.Media.MIME_TYPE);
                        int sizeIdx = c.getColumnIndex(MediaStore.Video.Media.SIZE);
                        int pathIdx = hasRelPath
                            ? c.getColumnIndex(MediaStore.Video.Media.RELATIVE_PATH)
                            : c.getColumnIndex(MediaStore.Video.Media.DATA);

                        while (c.moveToNext()) {
                            if (idIdx < 0) continue;
                            long rowId = c.getLong(idIdx);
                            String name = nameIdx >= 0 ? c.getString(nameIdx) : "";
                            String mime = mimeIdx >= 0 ? c.getString(mimeIdx) : "video/mp4";
                            long size = sizeIdx >= 0 ? c.getLong(sizeIdx) : 0L;
                            if (name == null || name.trim().isEmpty()) continue;
                            if (!isVideoFile(mime, name)) continue;

                            String folder = "HP";
                            if (pathIdx >= 0) {
                                String p = c.getString(pathIdx);
                                if (p != null && !p.trim().isEmpty()) {
                                    String clean = p.replaceAll("/+$", "");
                                    if (!hasRelPath) {
                                        int slash = clean.lastIndexOf('/');
                                        if (slash > 0) clean = clean.substring(0, slash);
                                    }
                                    if (!clean.isEmpty()) folder = clean;
                                }
                            }

                            Uri fileUri = ContentUris.withAppendedId(collection, rowId);
                            JSObject fObj = new JSObject();
                            fObj.put("name", name);
                            fObj.put("uri", fileUri.toString());
                            fObj.put("mimeType", mime != null && !mime.isEmpty() ? mime : "video/mp4");
                            fObj.put("size", size);
                            fObj.put("folder", folder);
                            filesArr.put(fObj);
                        }
                    }

                    boolean isPartial = Build.VERSION.SDK_INT >= 34 && getPermissionState("video") != PermissionState.GRANTED;
                    JSObject res = new JSObject();
                    res.put("permissionDenied", false);
                    res.put("partialAccess", isPartial);
                    res.put("totalVideos", filesArr.length());
                    res.put("files", filesArr);
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject("Gagal memindai video di HP: " + e.getMessage());
                } finally {
                    if (c != null) c.close();
                }
            }
        }).start();
    }

    private String pendingJsonContent = null;
    private String pendingJsonName = "kontenmanajemen.json";

    @PluginMethod
    public void saveJsonFile(PluginCall call) {
        String content = call.getString("content");
        if (content == null) {
            call.reject("Isi file JSON kosong");
            return;
        }
        String fileName = call.getString("fileName", "kontenmanajemen.json");
        if (fileName == null || fileName.trim().isEmpty()) {
            fileName = "kontenmanajemen.json";
        }
        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".json")) {
            fileName = fileName + ".json";
        }
        pendingJsonContent = content;
        pendingJsonName = fileName.trim();

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, pendingJsonName);
        intent.putExtra("android.content.extra.SHOW_ADVANCED", true);
        startActivityForResult(call, intent, "onJsonSaved");
    }

    @ActivityCallback
    private void onJsonSaved(PluginCall call, ActivityResult result) {
        final String data = pendingJsonContent;
        final String fallbackName = pendingJsonName;
        pendingJsonContent = null;

        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK
            || result.getData() == null
            || result.getData().getData() == null) {
            JSObject out = new JSObject();
            out.put("cancelled", true);
            call.resolve(out);
            return;
        }
        if (data == null) {
            call.reject("Data JSON tidak tersedia");
            return;
        }

        final Uri uri = result.getData().getData();
        final ContentResolver cr = getContext().getContentResolver();
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
                    try (OutputStream os = cr.openOutputStream(uri, "wt")) {
                        if (os == null) throw new Exception("Tidak bisa membuka lokasi penyimpanan");
                        os.write(bytes);
                        os.flush();
                    }
                    String savedName = queryDisplayName(cr, uri, fallbackName);
                    JSObject res = new JSObject();
                    res.put("saved", true);
                    res.put("uri", uri.toString());
                    res.put("fileName", savedName);
                    res.put("size", bytes.length);
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject("Gagal menyimpan JSON: " + e.getMessage());
                }
            }
        }).start();
    }

    private boolean isLikelyBackupName(String name) {
        if (name == null) return false;
        String lower = name.toLowerCase(Locale.ROOT);
        return lower.contains("kontenmanajemen")
            || lower.contains("konten-manajemen")
            || lower.contains("konten_manajemen")
            || lower.contains("cadangan")
            || lower.contains("bankvideo")
            || lower.contains("bank-video")
            || lower.contains("affiliate");
    }

    private boolean looksLikeBackupJson(InputStream is) {
        if (is == null) return false;
        try {
            byte[] buf = new byte[4096];
            int n = is.read(buf);
            if (n <= 0) return false;
            String head = new String(buf, 0, n, StandardCharsets.UTF_8).trim();
            return head.startsWith("{") && head.contains("\\"videos\\"");
        } catch (Exception e) {
            return false;
        } finally {
            try { is.close(); } catch (Exception e) {}
        }
    }

    private void addJsonCandidate(
        List<JSObject> out,
        Set<String> seenKeys,
        String name,
        String uriStr,
        String pathStr,
        String folderLabel,
        long size,
        long mtime,
        boolean nameMatch,
        boolean contentVerified
    ) {
        if (name == null || !name.toLowerCase(Locale.ROOT).endsWith(".json")) return;
        if (size <= 0) return;
        String dedupKey = (pathStr != null && !pathStr.isEmpty())
            ? ("p:" + pathStr.toLowerCase(Locale.ROOT))
            : ("n:" + name.toLowerCase(Locale.ROOT) + ":" + size);
        String nameSizeKey = "ns:" + name.toLowerCase(Locale.ROOT) + ":" + size;
        if (seenKeys.contains(dedupKey) || seenKeys.contains(nameSizeKey)) return;
        seenKeys.add(dedupKey);
        seenKeys.add(nameSizeKey);

        String lower = name.toLowerCase(Locale.ROOT);
        int priority = lower.startsWith("kontenmanajemen") ? 3 : (nameMatch ? 2 : (contentVerified ? 1 : 0));
        JSObject obj = new JSObject();
        obj.put("name", name);
        obj.put("uri", uriStr == null ? "" : uriStr);
        obj.put("path", pathStr == null ? "" : pathStr);
        obj.put("folder", (folderLabel == null || folderLabel.trim().isEmpty()) ? "Penyimpanan HP" : folderLabel.trim());
        obj.put("size", size);
        obj.put("mtime", mtime);
        obj.put("matched", priority > 0);
        obj.put("priority", priority);
        out.add(obj);
    }

    private void scanDirForJson(File rootDir, String label, int maxDepth, List<JSObject> out, Set<String> seenKeys) {
        if (rootDir == null || !rootDir.exists() || !rootDir.isDirectory()) return;
        ArrayDeque<Object[]> stack = new ArrayDeque<>();
        stack.push(new Object[] { rootDir, 0, label });
        int visited = 0;
        while (!stack.isEmpty() && visited < 120) {
            Object[] cur = stack.pop();
            File dir = (File) cur[0];
            int depth = (Integer) cur[1];
            String curLabel = (String) cur[2];
            visited++;
            File[] children;
            try { children = dir.listFiles(); } catch (Exception e) { continue; }
            if (children == null) continue;
            for (File f : children) {
                if (f == null) continue;
                String fn = f.getName();
                if (fn == null || fn.startsWith(".")) continue;
                if (f.isDirectory()) {
                    if (depth < maxDepth) {
                        stack.push(new Object[] { f, depth + 1, curLabel + "/" + fn });
                    }
                    continue;
                }
                if (!fn.toLowerCase(Locale.ROOT).endsWith(".json")) continue;
                long len = f.length();
                if (len <= 0 || len > 50L * 1024L * 1024L) continue;
                boolean nameMatch = isLikelyBackupName(fn);
                boolean contentVerified = false;
                if (!nameMatch) {
                    try {
                        contentVerified = looksLikeBackupJson(new FileInputStream(f));
                    } catch (Exception e) {
                        contentVerified = false;
                    }
                    if (!contentVerified) continue;
                }
                addJsonCandidate(
                    out,
                    seenKeys,
                    fn,
                    Uri.fromFile(f).toString(),
                    f.getAbsolutePath(),
                    curLabel,
                    len,
                    f.lastModified(),
                    nameMatch,
                    contentVerified
                );
            }
        }
    }

    @PluginMethod
    public void scanJsonBackups(PluginCall call) {
        final Context ctx = getContext();
        final ContentResolver cr = ctx.getContentResolver();
        new Thread(new Runnable() {
            @Override
            public void run() {
                List<JSObject> found = new ArrayList<>();
                Set<String> seenKeys = new HashSet<>();

                try {
                    File dlDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    scanDirForJson(dlDir, "Download", 2, found, seenKeys);
                } catch (Exception e) {}
                try {
                    File docDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOCUMENTS);
                    scanDirForJson(docDir, "Documents", 2, found, seenKeys);
                } catch (Exception e) {}
                try {
                    File appDoc = ctx.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
                    scanDirForJson(appDoc, "KontenManajemen", 2, found, seenKeys);
                } catch (Exception e) {}
                try {
                    File appRoot = ctx.getExternalFilesDir(null);
                    scanDirForJson(appRoot, "KontenManajemen", 2, found, seenKeys);
                } catch (Exception e) {}

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    Cursor cursor = null;
                    try {
                        Uri collection = MediaStore.Files.getContentUri("external");
                        String[] proj = new String[] {
                            MediaStore.Files.FileColumns._ID,
                            MediaStore.Files.FileColumns.DISPLAY_NAME,
                            MediaStore.Files.FileColumns.SIZE,
                            MediaStore.Files.FileColumns.DATE_MODIFIED,
                            MediaStore.Files.FileColumns.RELATIVE_PATH
                        };
                        String sel = MediaStore.Files.FileColumns.DISPLAY_NAME + " LIKE ?";
                        String[] selArgs = new String[] { "%.json" };
                        String sort = MediaStore.Files.FileColumns.DATE_MODIFIED + " DESC";
                        cursor = cr.query(collection, proj, sel, selArgs, sort);
                        if (cursor != null) {
                            int idCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns._ID);
                            int nameCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.DISPLAY_NAME);
                            int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.SIZE);
                            int modCol = cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.DATE_MODIFIED);
                            int relCol = cursor.getColumnIndex(MediaStore.Files.FileColumns.RELATIVE_PATH);
                            int scanned = 0;
                            while (cursor.moveToNext() && scanned < 150) {
                                scanned++;
                                String name = cursor.getString(nameCol);
                                if (name == null || !name.toLowerCase(Locale.ROOT).endsWith(".json")) continue;
                                long size = cursor.getLong(sizeCol);
                                if (size <= 0 || size > 50L * 1024L * 1024L) continue;
                                long mtime = cursor.getLong(modCol) * 1000L;
                                long id = cursor.getLong(idCol);
                                String relPath = relCol >= 0 ? cursor.getString(relCol) : "";
                                if (relPath != null && relPath.endsWith("/")) relPath = relPath.substring(0, relPath.length() - 1);
                                Uri itemUri = ContentUris.withAppendedId(collection, id);
                                boolean nameMatch = isLikelyBackupName(name);
                                boolean contentVerified = false;
                                if (!nameMatch) {
                                    try {
                                        contentVerified = looksLikeBackupJson(cr.openInputStream(itemUri));
                                    } catch (Exception e) {
                                        contentVerified = false;
                                    }
                                    if (!contentVerified) continue;
                                }
                                addJsonCandidate(
                                    found,
                                    seenKeys,
                                    name,
                                    itemUri.toString(),
                                    "",
                                    relPath,
                                    size,
                                    mtime,
                                    nameMatch,
                                    contentVerified
                                );
                            }
                        }
                    } catch (Exception e) {
                    } finally {
                        if (cursor != null) {
                            try { cursor.close(); } catch (Exception e) {}
                        }
                    }
                }

                Collections.sort(found, new Comparator<JSObject>() {
                    @Override
                    public int compare(JSObject a, JSObject b) {
                        int pa = a.optInt("priority", 0);
                        int pb = b.optInt("priority", 0);
                        if (pa != pb) return Integer.compare(pb, pa);
                        long ma = a.optLong("mtime", 0L);
                        long mb = b.optLong("mtime", 0L);
                        return Long.compare(mb, ma);
                    }
                });

                JSArray arr = new JSArray();
                int limit = Math.min(found.size(), 50);
                for (int i = 0; i < limit; i++) {
                    arr.put(found.get(i));
                }
                JSObject res = new JSObject();
                res.put("files", arr);
                res.put("total", arr.length());
                call.resolve(res);
            }
        }).start();
    }

    @PluginMethod
    public void readJsonFile(PluginCall call) {
        final String uriStr = call.getString("uri", "");
        final String pathStr = call.getString("path", "");
        final ContentResolver cr = getContext().getContentResolver();
        new Thread(new Runnable() {
            @Override
            public void run() {
                InputStream is = null;
                try {
                    if (uriStr != null && !uriStr.trim().isEmpty()) {
                        is = cr.openInputStream(Uri.parse(uriStr.trim()));
                    }
                    if (is == null && pathStr != null && !pathStr.trim().isEmpty()) {
                        File f = new File(pathStr.trim());
                        if (f.exists() && f.isFile()) {
                            is = new FileInputStream(f);
                        }
                    }
                    if (is == null) {
                        call.resolve(new JSObject().put("ok", false).put("error", "File tidak dapat dibuka"));
                        return;
                    }
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = is.read(buf)) != -1) {
                        baos.write(buf, 0, n);
                    }
                    byte[] bytes = baos.toByteArray();
                    String content = new String(bytes, StandardCharsets.UTF_8);
                    JSObject res = new JSObject();
                    res.put("ok", true);
                    res.put("content", content);
                    res.put("size", bytes.length);
                    call.resolve(res);
                } catch (Exception e) {
                    call.resolve(new JSObject().put("ok", false).put("error", "Gagal membaca file: " + e.getMessage()));
                } finally {
                    if (is != null) {
                        try { is.close(); } catch (Exception e) {}
                    }
                }
            }
        }).start();
    }
}
`;

writeFileEnsure(path.join(pkgDir, 'FolderSyncPlugin.java'), folderSyncPluginJava);

const mainActPath = path.join(pkgDir, 'MainActivity.java');
if (fs.existsSync(mainActPath)) {
  let ma = fs.readFileSync(mainActPath, 'utf8');
  if (!ma.includes('registerPlugin(FolderSyncPlugin.class)')) {
    const newMainAct = `package ${appPkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FolderSyncPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
    fs.writeFileSync(mainActPath, newMainAct);
  }
} else {
  const newMainAct = `package ${appPkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FolderSyncPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
  writeFileEnsure(mainActPath, newMainAct);
}

console.log(`Patched: versi ${pkg.version} (code ${versionCode}), output kontenmanajemen.apk, icon kamera video, izin notifikasi & plugin FolderSync ditambahkan`);
