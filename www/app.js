(() => {
'use strict';
const VER = '2.2.70';
  
const KEY = 'vam.v1';
const VIEW_KEY = 'vam.view';
const THEME_KEY = 'vam.theme';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = s => {
  const raw = String(s ?? '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw);
    return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
  } catch (e) { return ''; }
};
const safeBgUrl = s => {
  if (!s) return '';
  const v = String(s);
  if (v.startsWith('data:image/')) return `style="background-image:url('${v.replace(/'/g, '')}')"`;
  return '';
};
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  paste: svg('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  checkCircle: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>'),
  close: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
  trash: svg('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>'),
  ext: svg('<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  play: svg('<path d="m8 5 11 7-11 7V5z" fill="currentColor" stroke="none"/>'),
  folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>'),
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
  upload: svg('<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
  download: svg('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: svg('<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>'),
  chevL: svg('<path d="m15 18-6-6 6-6"/>'),
  chevR: svg('<path d="m9 18 6-6-6-6"/>'),
  alert: svg('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
  film: svg('<rect x="2" y="6" width="14" height="12" rx="2.5"/><path d="m16 10 6-3.5v11L16 14z" fill="currentColor" stroke="none"/>', 'width="30" height="30"')
};
function getTheme() {
  try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; }
  catch (e) { return 'dark'; }
}
function applyTheme(mode, persist = true) {
  const t = mode === 'light' ? 'light' : 'dark';
  if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
  else document.documentElement.removeAttribute('data-theme');
  if (persist) {
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'light' ? '#f6f4ef' : '#111110');
  const btn = $('#themeBtn');
  if (btn) {
    const nextLbl = t === 'light' ? 'Ganti ke tampilan gelap' : 'Ganti ke tampilan terang';
    btn.innerHTML = t === 'light' ? I.moon : I.sun;
    btn.setAttribute('aria-label', nextLbl);
    btn.setAttribute('title', nextLbl);
  }
  document.querySelectorAll('[data-act="settheme"]').forEach(el => {
    const on = el.dataset.v === t;
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

// ---------- data ----------
const Cap = window.Capacitor || {};
const native = !!(Cap.isNativePlatform && Cap.isNativePlatform());
const P = native ? (Cap.Plugins || {}) : {};
const LN = P.LocalNotifications, AppP = P.App, FS = P.Filesystem, Share = P.Share, FolderSync = P.FolderSync;
const hasNativeFolderSync = () => !!(native && FolderSync && typeof FolderSync.pickFolder === 'function');
const hasNativeAutoScan = () => !!(native && FolderSync && typeof FolderSync.scanDeviceVideos === 'function');
const hasNativeJsonSave = () => !!(native && FolderSync && typeof FolderSync.saveJsonFile === 'function');
const hasNativeCopyText = () => !!(native && FolderSync && typeof FolderSync.copyText === 'function');
const hasNativeReadText = () => !!(native && FolderSync && typeof FolderSync.readText === 'function');
const BACKUP_META_KEY = 'vam.backup.meta';
const BACKUP_REMIND_KEY = 'vam.backup.remind';
const BACKUP_DB = 'vam_json_backups';
const BACKUP_STORE = 'snapshots';
const HANDLE_STORE = 'handles';
const ANDROID_BACKUP_DIR = 'KontenManajemen';
const ANDROID_AUTO_FILE = 'cadangan-otomatis.json';
const MAX_BACKUP_SNAPSHOTS = 5;

const SAMPLE_CATS = new Set(['Fashion Anak', 'Tas Wanita', 'Tas Anak']);
const PLATFORMS = [
  { key: 'tiktok', label: 'TikTok', short: 'TT' },
  { key: 'shopee', label: 'Shopee', short: 'SP' },
  { key: 'instagram', label: 'Instagram', short: 'IG' },
  { key: 'facebook', label: 'Facebook', short: 'FB' },
  { key: 'threads', label: 'Threads', short: 'TH' }
];
const emptyPlatforms = () => ({ tiktok: false, shopee: false, instagram: false, facebook: false, threads: false });
function normPlatforms(p) {
  const out = emptyPlatforms();
  if (p && typeof p === 'object') {
    PLATFORMS.forEach(pl => { out[pl.key] = !!p[pl.key]; });
  }
  return out;
}
const platformCount = v => PLATFORMS.filter(pl => v && v.platforms && v.platforms[pl.key]).length;
const uploadedPlatformNames = v => PLATFORMS.filter(pl => v && v.platforms && v.platforms[pl.key]).map(pl => pl.label);
const def = () => ({
  videos: [],
  cats: [],
  nextId: 1,
  set: { remind: 1, atTime: true, autoBackup: true }
});
function normalizeState(d) {
  const base = def();
  const merged = Object.assign(base, d, { set: Object.assign(base.set, d.set || {}) });
  delete merged.set.store;
  if (!Array.isArray(merged.cats)) merged.cats = [];
  if (typeof merged.set.autoBackup !== 'boolean') merged.set.autoBackup = true;
  if (Array.isArray(merged.videos)) {
    merged.videos = merged.videos.map(v => Object.assign({}, v, { platforms: normPlatforms(v && v.platforms) }));
  }
  return merged;
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && Array.isArray(d.videos)) {
      const hasOldStore = d.set && 'store' in d.set;
      const s = normalizeState(d);
      const usedCats = new Set(s.videos.map(v => v.kat).filter(Boolean));
      const beforeLen = s.cats.length;
      s.cats = s.cats.filter(c => !SAMPLE_CATS.has(c) || usedCats.has(c));
      if (hasOldStore || s.cats.length !== beforeLen) {
        try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
      }
      return s;
    }
  } catch (e) {}
  return def();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Penyimpanan penuh. Hapus beberapa video atau ekspor cadangan.'); }
  recordDataChange();
  syncNotifs();
  scheduleAutoBackup();
}
let savedView = 'grid';
try { const v = localStorage.getItem(VIEW_KEY); if (v === 'list' || v === 'grid' || v === 'agenda') savedView = v; } catch (e) {}
const _today = new Date();
const V = { cat: 'all', st: 'all', plat: 'all', q: '', sort: 'schedule', view: savedView, agendaYear: _today.getFullYear(), agendaMonth: _today.getMonth(), agendaDay: null, agendaReadyOnly: false };
let lastAgendaTap = { day: null, ts: 0 };
let cur = null, editing = null, draft = {}, sheetOpen = false, confirmCb = null;
let playerCur = null, playerUrl = null;
const mediaIds = new Set();
const hasMedia = v => !!v && (mediaIds.has(v.id) || !!(native && v.localUri && typeof Cap.convertFileSrc === 'function'));
const get = id => S.videos.find(v => v.id === id);

// ---------- indexeddb media ----------
const MEDIA_DB = 'vam_media';
const MEDIA_STORE = 'videos';
let dbPromise = null;
function openMediaDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('no-idb')); return; }
    const req = indexedDB.open(MEDIA_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}
async function saveVideoFile(id, file) {
  try {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).put({ id, blob: file, name: file.name || `video-${id}.mp4`, type: file.type || 'video/mp4', size: file.size || 0, updatedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    mediaIds.add(id);
    return true;
  } catch (e) { return false; }
}
async function getVideoFile(id) {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) { return null; }
}
async function copyVideoFile(srcId, destId) {
  try {
    const rec = await getVideoFile(srcId);
    if (!rec || !rec.blob) return false;
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).put({
        id: destId,
        blob: rec.blob,
        name: rec.name || `video-${destId}.mp4`,
        type: rec.type || 'video/mp4',
        size: rec.size || rec.blob.size || 0,
        updatedAt: Date.now()
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    mediaIds.add(destId);
    return true;
  } catch (e) { return false; }
}
async function deleteVideoFile(id, localPath = '') {
  const v = get(id);
  const pathToDel = localPath || (v && v.localPath) || '';
  if (pathToDel && hasNativeFolderSync()) {
    try { await FolderSync.deleteLocalFile({ path: pathToDel }); } catch (e) {}
  }
  mediaIds.delete(id);
  try {
    const db = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}
async function hydrateMediaIds() {
  try {
    const db = await openMediaDB();
    const keys = await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    mediaIds.clear();
    keys.forEach(k => mediaIds.add(+k));
    render();
    await backfillSizes();
  } catch (e) {}
}
function formatBytes(n) {
  if (!n || n <= 0) return '';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || '');
      const i = s.indexOf(',');
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

// ---------- waktu ----------
const dtf = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dtfShort = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const tf = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
const ts = v => v.jadwal ? new Date(v.jadwal).getTime() : NaN;
const late = v => v.status === 'siap' && ts(v) < Date.now();
const AUTO_DELETE_MS = 24 * 3600 * 1000;
function isExpiredUploaded(v, now = Date.now()) {
  if (!v || v.status !== 'sudah') return false;
  const t = ts(v);
  return !isNaN(t) && (now - t) > AUTO_DELETE_MS;
}
function pruneExpiredUploaded(showToast = false) {
  const now = Date.now();
  const expired = S.videos.filter(v => isExpiredUploaded(v, now));
  if (!expired.length) return 0;
  const expIds = new Set(expired.map(v => v.id));
  S.videos = S.videos.filter(v => !expIds.has(v.id));
  expired.forEach(v => deleteVideoFile(v.id, v.localPath || ''));
  if (sheetOpen && cur != null && expIds.has(cur)) closeSheet();
  if (!$('#playerScrim').hidden && playerCur != null && playerCur !== '__draft' && expIds.has(playerCur)) closePlayer();
  save();
  if (showToast) toast(`${expired.length} jadwal sudah upload (>24 jam) dihapus otomatis`);
  return expired.length;
}
function rel(t) {
  const diff = t - Date.now(), m = Math.round(Math.abs(diff) / 60000);
  let x;
  if (m < 60) x = `${Math.max(m, 1)} menit`;
  else if (m < 48 * 60) x = `${Math.round(m / 60)} jam`;
  else x = `${Math.round(m / 1440)} hari`;
  return diff > 0 ? `dalam ${x}` : `terlewat ${x}`;
}
const rl = h => h === 0.5 ? '30 menit' : h === 24 ? '1 hari' : `${h} jam`;
const remindH = v => v.remind == null ? S.set.remind : v.remind;
function toInput(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function defaultDate() { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return d; }
function presetDate(days, hour, min = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, min, 0, 0);
  return toInput(d);
}
function parseTagLines(s) {
  const out = [];
  for (const rawLine of String(s || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const hashCount = (line.match(/#/g) || []).length;
    if (hashCount > 1) {
      for (const tok of line.split(/[\s,]+/)) {
        const cleaned = tok.replace(/^#+/, '').trim();
        if (cleaned) out.push('#' + cleaned);
      }
    } else {
      const cleaned = line.replace(/^#+/, '').replace(/\s+/g, '');
      if (cleaned) out.push('#' + cleaned);
    }
  }
  return out;
}
const normTags = s => parseTagLines(s).join('\n');
const rawTagsForInput = s => parseTagLines(s).map(t => t.slice(1)).join('\n');
const countTags = s => parseTagLines(s).length;
let formPasteHandler = null;
function mergeRawTags(existingStr, incomingRawList) {
  const seen = new Set();
  const out = [];
  const add = tag => {
    const clean = String(tag || '').replace(/^#+/, '').replace(/\s+/g, '');
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };
  parseTagLines(existingStr).forEach(t => add(t.slice(1)));
  incomingRawList.forEach(add);
  return out.join('\n');
}
function extractCaptionParts(rawText) {
  let text = String(rawText || '').replace(/\r\n/g, '\n');
  let link = '';
  const urlRe = /https?:\/\/[^\s<>"'()]+/gi;
  text = text.replace(urlRe, match => {
    const cleanUrl = match.replace(/[.,;:)\]]+$/, '');
    const trailing = match.slice(cleanUrl.length);
    if (!link && cleanUrl) link = cleanUrl;
    return trailing;
  });
  const tags = [];
  const tagRe = /(^|[\s,(;.!?])#([A-Za-z0-9_\u00C0-\u024F]+)/g;
  text = text.replace(tagRe, (match, sep, word) => {
    if (word) tags.push(word);
    return sep;
  });
  const caption = text
    .split('\n')
    .map(l => l.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { caption, link, tags };
}

// ---------- render ----------
function statusInfo(v) {
  if (v.status === 'sudah') return { cls: 'ok', icon: I.check, text: 'Sudah upload' };
  if (late(v)) return { cls: 'late', icon: I.clock, text: 'Terlewatkan' };
  return { cls: 'wait', icon: I.clock, text: 'Siap tayang' };
}
function statBtn(st, n, l, cls = '') {
  const on = V.st === st ? 'active' : '';
  return `<button class="stat-item ${cls} ${on}" data-act="st" data-v="${st}" aria-pressed="${V.st === st}">
    <span class="stat-num">${n}</span>
    <span class="stat-lbl">${l}</span>
  </button>`;
}
function tabBtn(act, val, label, n, on, extraCls = '') {
  return `<button class="tab-btn ${on ? 'on' : ''} ${extraCls}" role="tab" aria-selected="${on}" data-act="${act}" data-v="${esc(val)}">${esc(label)}<i>${n}</i></button>`;
}
function catBtn(val, label, n, on) {
  return `<button class="cat-btn ${on ? 'on' : ''}" role="tab" aria-selected="${on}" data-act="cat" data-v="${esc(val)}">${esc(label)}<i>${n}</i></button>`;
}
function platformChipsHtml(v, cls = 'plat-row') {
  const ps = normPlatforms(v && v.platforms);
  return `<div class="${cls}" role="group" aria-label="Sudah diupload di">${PLATFORMS.map(pl => {
    const on = ps[pl.key];
    return `<button type="button" class="plat-chip ${on ? 'on' : ''}" data-act="toggleplat" data-id="${v.id}" data-p="${pl.key}" aria-pressed="${on}" title="${on ? `Sudah diupload di ${pl.label}` : `Tandai sudah diupload di ${pl.label}`}">${on ? I.check : ''}${pl.short}</button>`;
  }).join('')}</div>`;
}
function platformGridHtml(ps, act, idAttr = '') {
  const norm = normPlatforms(ps);
  return `<div class="plat-grid" role="group" aria-label="Pilih platform upload">${PLATFORMS.map(pl => {
    const on = norm[pl.key];
    return `<button type="button" class="plat-btn ${on ? 'on' : ''}" data-act="${act}"${idAttr} data-p="${pl.key}" aria-pressed="${on}">
      <span class="plat-check" aria-hidden="true">${on ? I.check : ''}</span>
      <span class="plat-name">${pl.label}</span>
    </button>`;
  }).join('')}</div>`;
}
function list() {
  const q = V.q.trim().toLowerCase();
  const filtered = S.videos.filter(v =>
    (V.cat === 'all' || (V.cat === '_none' ? !v.kat : v.kat === V.cat)) &&
    (V.st === 'all' || (V.st === 'telat' ? late(v) : v.status === V.st)) &&
    (V.plat === 'all' || !(v.platforms && v.platforms[V.plat])) &&
    (!q || [v.judul, v.produk, v.caption, v.hashtag, v.kat, uploadedPlatformNames(v).join(' ')].join(' ').toLowerCase().includes(q))
  );
  return filtered.sort((a, b) => {
    if (V.sort === 'newest') return (b.created || b.id) - (a.created || a.id);
    if (V.sort === 'title') return displayTitle(a).localeCompare(displayTitle(b), 'id');
    if (a.status !== b.status) return a.status === 'siap' ? -1 : 1;
    const ta = isNaN(ts(a)) ? 8.64e15 : ts(a), tb = isNaN(ts(b)) ? 8.64e15 : ts(b);
    return a.status === 'siap' ? ta - tb : tb - ta;
  });
}
const VIDEO_EXT_RE = /\.(mp4|mov|mkv|webm|avi|m4v|3gp|mpeg|mpg)$/i;
function stripVideoExt(s) {
  return String(s || '').replace(VIDEO_EXT_RE, '').trim();
}
function looksLikeFileName(judul, file) {
  const j = String(judul || '').trim();
  if (!j) return true;
  const jl = j.toLowerCase();
  if (file) {
    const fl = String(file).trim().toLowerCase();
    if (jl === fl) return true;
    const fBase = stripVideoExt(file).toLowerCase();
    if (fBase && jl === fBase) return true;
  }
  return VIDEO_EXT_RE.test(j);
}
function displayTitle(v) {
  if (!v) return 'Tanpa judul';
  const p = String(v.produk || '').trim();
  return p || 'Tanpa judul';
}
function cardGrid(v) {
  const t = ts(v), has = !isNaN(t), st = statusInfo(v), isDone = v.status === 'sudah';
  const title = displayTitle(v);
  const dateLbl = has ? `${dtfShort.format(t)}, ${tf.format(t)}` : 'Belum dijadwalkan';
  const subLbl = has
    ? (v.status === 'sudah' ? 'Sudah diupload' : rel(t))
    : 'Atur jadwal tayang';
  const subCls = v.status === 'sudah' ? 'ok' : (late(v) ? 'late' : '');
  const kicker = v.kat || '';
  const hasVid = hasMedia(v);
  return `<article class="card" data-act="open" data-id="${v.id}">
    <div class="thumb" data-act="play" data-id="${v.id}" role="button" tabindex="0" aria-label="Putar video ${esc(title)}" ${safeBgUrl(v.thumb)}>
      ${v.thumb ? '' : `<div class="noimg">${I.film}</div>`}
      <span class="thumb-status ${st.cls}">${st.icon}${st.text}</span>
      <span class="thumb-play ${hasVid ? 'has-media' : ''}" aria-hidden="true">${I.play}</span>
      <div class="thumb-bottom">
        ${kicker ? `<div class="thumb-kicker">${esc(kicker)}</div>` : ''}
        <div class="ttl">${esc(title)}</div>
      </div>
    </div>
    <div class="card-body">
      <div class="card-meta">
        <div class="meta-date">${esc(dateLbl)}</div>
        <div class="meta-sub ${subCls}">${esc(subLbl)}</div>
        ${platformChipsHtml(v, 'plat-row')}
      </div>
      <div class="card-actions">
        <button class="qbtn" data-act="copyall" data-id="${v.id}" aria-label="Salin caption dan hashtag">${I.copy}<span>Salin</span></button>
        <button class="qbtn icon-only ${isDone ? 'done-on' : ''}" data-act="togglest" data-id="${v.id}" aria-label="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}" title="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}">${isDone ? I.check : I.checkCircle}</button>
      </div>
    </div>
  </article>`;
}
function cardList(v) {
  const t = ts(v), has = !isNaN(t), st = statusInfo(v), isDone = v.status === 'sudah';
  const title = displayTitle(v);
  const when = has ? `${dtfShort.format(t)}, ${tf.format(t)}` : 'Belum dijadwalkan';
  const subRel = has && v.status === 'siap' ? rel(t) : '';
  const hasVid = hasMedia(v);
  const metaParts = [
    `<span class="row-st ${st.cls}">${st.text}</span>`,
    v.kat ? `<span>${esc(v.kat)}</span>` : '',
    `<span>${esc(when)}</span>`,
    subRel ? `<span class="${late(v) ? 'late' : ''}">${esc(subRel)}</span>` : ''
  ].filter(Boolean).join('<span class="sep" aria-hidden="true">·</span>');
  return `<article class="row-card" data-act="open" data-id="${v.id}">
    <button class="row-thumb ${hasVid ? 'has-media' : ''}" data-act="play" data-id="${v.id}" aria-label="Putar video ${esc(title)}" ${safeBgUrl(v.thumb)}>
      ${v.thumb ? '' : I.film}
      <span class="mini-play" aria-hidden="true">${I.play}</span>
    </button>
    <div class="row-main">
      <div class="row-title">${esc(title)}</div>
      <div class="row-meta">${metaParts}</div>
      ${platformChipsHtml(v, 'row-plats')}
    </div>
    <div class="row-actions">
      <button class="qbtn icon-only ${hasVid ? 'done-on' : ''}" data-act="play" data-id="${v.id}" aria-label="Lihat video ${esc(title)}" title="Lihat video">${I.play}</button>
      <button class="qbtn" data-act="copyall" data-id="${v.id}" aria-label="Salin caption dan hashtag">${I.copy}<span class="row-copy-lbl">Salin</span></button>
      <button class="qbtn icon-only ${isDone ? 'done-on' : ''}" data-act="togglest" data-id="${v.id}" aria-label="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}" title="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}">${isDone ? I.check : I.checkCircle}</button>
    </div>
  </article>`;
}
function localDayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function agendaMonthLabel(y, m) {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(y, m, 1));
}
function agendaDayHeading(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const today = new Date();
  const todayKey = localDayKey(today.getTime());
  const tom = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const tomKey = localDayKey(tom.getTime());
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const yestKey = localDayKey(yest.getTime());
  const base = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }).format(dt);
  if (dayKey === todayKey) return { text: `Hari ini · ${base}`, cls: 'is-today' };
  if (dayKey === tomKey) return { text: `Besok · ${base}`, cls: '' };
  if (dayKey === yestKey) return { text: `Kemarin · ${base}`, cls: '' };
  return { text: base, cls: '' };
}
function agendaCard(v) {
  const t = ts(v), has = !isNaN(t), st = statusInfo(v), isDone = v.status === 'sudah';
  const title = displayTitle(v);
  const timeTxt = has ? tf.format(t) : '--:--';
  const hasVid = hasMedia(v);
  const metaParts = [
    `<span class="agenda-time ${st.cls}">${esc(timeTxt)}</span>`,
    `<span class="row-st ${st.cls}">${st.text}</span>`,
    v.kat ? `<span>${esc(v.kat)}</span>` : ''
  ].filter(Boolean).join('<span class="sep" aria-hidden="true">·</span>');
  return `<article class="row-card agenda-row" data-act="open" data-id="${v.id}">
    <button class="row-thumb ${hasVid ? 'has-media' : ''}" data-act="play" data-id="${v.id}" aria-label="Putar video ${esc(title)}" ${safeBgUrl(v.thumb)}>
      ${v.thumb ? '' : I.film}
      <span class="mini-play" aria-hidden="true">${I.play}</span>
    </button>
    <div class="row-main">
      <div class="row-title">${esc(title)}</div>
      <div class="row-meta">${metaParts}</div>
      ${platformChipsHtml(v, 'row-plats')}
    </div>
    <div class="row-actions">
      <button class="qbtn icon-only ${hasVid ? 'done-on' : ''}" data-act="play" data-id="${v.id}" aria-label="Lihat video ${esc(title)}" title="Lihat video">${I.play}</button>
      <button class="qbtn" data-act="copyall" data-id="${v.id}" aria-label="Salin caption dan hashtag">${I.copy}<span class="row-copy-lbl">Salin</span></button>
      <button class="qbtn icon-only ${isDone ? 'done-on' : ''}" data-act="togglest" data-id="${v.id}" aria-label="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}" title="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}">${isDone ? I.check : I.checkCircle}</button>
    </div>
  </article>`;
}
function renderAgenda(items) {
  const wrap = $('#agendaWrap');
  if (!wrap) return;
  const y = V.agendaYear, m = V.agendaMonth;
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const todayKey = localDayKey(Date.now());
  const monthPrefix = `${y}-${String(m + 1).padStart(2, '0')}-`;

  const byDay = new Map();
  const unscheduled = [];
  for (const v of items) {
    const t = ts(v);
    if (isNaN(t)) { unscheduled.push(v); continue; }
    const k = localDayKey(t);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(v);
  }
  for (const arr of byDay.values()) {
    arr.sort((a, b) => ts(a) - ts(b));
  }

  let dayCells = '';
  for (let i = 0; i < firstDow; i++) dayCells += '<span class="agenda-day empty" aria-hidden="true"></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const k = `${monthPrefix}${String(d).padStart(2, '0')}`;
    const arr = byDay.get(k) || [];
    const hasLate = arr.some(late);
    const hasWait = arr.some(v => v.status === 'siap' && !late(v));
    const hasOk = arr.some(v => v.status === 'sudah');
    const dots = [
      hasLate ? '<i class="agenda-dot late"></i>' : '',
      hasWait ? '<i class="agenda-dot wait"></i>' : '',
      hasOk ? '<i class="agenda-dot ok"></i>' : ''
    ].join('');
    const isToday = k === todayKey;
    const isOn = V.agendaDay === k;
    const isReadyOn = isOn && V.agendaReadyOnly;
    const readyCnt = arr.filter(v => v.status === 'siap').length;
    const lbl = `${d} ${agendaMonthLabel(y, m)}${arr.length ? `, ${arr.length} video (${readyCnt} siap tayang)` : ''}`;
    dayCells += `<button type="button" class="agenda-day ${isToday ? 'today' : ''} ${isOn ? 'on' : ''} ${isReadyOn ? 'ready-only' : ''}" data-act="agendaday" data-d="${k}" aria-pressed="${isOn}" aria-label="${esc(lbl)}">
      <span>${d}</span>
      <span class="agenda-dots" aria-hidden="true">${dots}</span>
    </button>`;
  }

  const groupKeys = V.agendaDay
    ? (byDay.has(V.agendaDay) ? [V.agendaDay] : [])
    : Array.from(byDay.keys()).filter(k => k.startsWith(monthPrefix)).sort();

  let groupsHtml = '';
  for (const k of groupKeys) {
    const rawArr = byDay.get(k) || [];
    const arr = (V.agendaDay === k && V.agendaReadyOnly) ? rawArr.filter(v => v.status === 'siap') : rawArr;
    if (!arr.length) continue;
    const hd = agendaDayHeading(k);
    const hdText = (V.agendaDay === k && V.agendaReadyOnly) ? `Siap tayang · ${hd.text}` : hd.text;
    groupsHtml += `<div class="agenda-group">
      <div class="agenda-group-head ${hd.cls}"><b>${esc(hdText)}</b><span>${arr.length} video</span></div>
      ${arr.map(agendaCard).join('')}
    </div>`;
  }
  if (!V.agendaDay && unscheduled.length) {
    groupsHtml += `<div class="agenda-group">
      <div class="agenda-group-head is-unsched"><b>Belum dijadwalkan</b><span>${unscheduled.length} video</span></div>
      ${unscheduled.map(agendaCard).join('')}
    </div>`;
  }
  if (!groupsHtml) {
    const emptyMsg = V.agendaDay
      ? (V.agendaReadyOnly ? 'Tidak ada video siap tayang di tanggal ini.' : 'Tidak ada video dijadwalkan di tanggal ini.')
      : 'Tidak ada jadwal video di bulan ini.';
    groupsHtml = `<div class="agenda-empty">${emptyMsg}</div>`;
  }

  const footRight = V.agendaDay
    ? `<div class="agenda-foot-actions">
        ${V.agendaReadyOnly ? `<button type="button" class="agenda-clear-day" data-act="agendashowall">Semua di tgl ini</button>` : ''}
        <button type="button" class="agenda-clear-day" data-act="agendaclearday">Semua bulan</button>
      </div>`
    : '<span>Ketuk: semua · 2× ketuk: siap tayang</span>';

  wrap.innerHTML = `<div class="agenda-cal">
    <div class="agenda-cal-head">
      <button type="button" class="agenda-nav-btn" data-act="agendaprev" aria-label="Bulan sebelumnya">${I.chevL}</button>
      <div class="agenda-cal-title">${esc(agendaMonthLabel(y, m))}</div>
      <button type="button" class="agenda-today-btn" data-act="agendatoday">Hari ini</button>
      <button type="button" class="agenda-nav-btn" data-act="agendanext" aria-label="Bulan berikutnya">${I.chevR}</button>
    </div>
    <div class="agenda-weekdays" aria-hidden="true">
      <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span>
    </div>
    <div class="agenda-days" role="grid" aria-label="Kalender jadwal upload">${dayCells}</div>
    <div class="agenda-cal-foot">
      <div class="agenda-legend">
        <span><i class="agenda-dot wait"></i>Siap</span>
        <span><i class="agenda-dot late"></i>Terlewat</span>
        <span><i class="agenda-dot ok"></i>Selesai</span>
      </div>
      ${footRight}
    </div>
  </div>
  <div class="agenda-groups">${groupsHtml}</div>`;
}
function render() {
  const vs = S.videos;
  const siap = vs.filter(v => v.status === 'siap').length;
  const sudah = vs.length - siap;
  const telat = vs.filter(late).length;

  const statsEl = $('#stats');
  statsEl.classList.add('has-late');
  statsEl.innerHTML =
    statBtn('all', vs.length, 'Total video') +
    statBtn('siap', siap, 'Siap tayang', 'wait') +
    statBtn('sudah', sudah, 'Sudah upload', 'ok') +
    statBtn('telat', telat, 'Terlewatkan', telat ? 'warn' : '');

  renderBackupBanner();

  $('#sts').innerHTML =
    tabBtn('st', 'all', 'Semua', vs.length, V.st === 'all') +
    tabBtn('st', 'siap', 'Siap tayang', siap, V.st === 'siap') +
    tabBtn('st', 'sudah', 'Sudah upload', sudah, V.st === 'sudah') +
    tabBtn('st', 'telat', 'Terlewatkan', telat, V.st === 'telat', telat ? 'warn-tab' : '');

  const platsEl = $('#plats');
  if (platsEl) {
    if (vs.length) {
      platsEl.hidden = false;
      const basePool = vs.filter(v =>
        (V.cat === 'all' || (V.cat === '_none' ? !v.kat : v.kat === V.cat)) &&
        (V.st === 'all' || (V.st === 'telat' ? late(v) : v.status === V.st))
      );
      platsEl.innerHTML =
        `<span class="plat-f-lbl">Belum di:</span>` +
        PLATFORMS.map(pl => {
          const miss = basePool.filter(v => !(v.platforms && v.platforms[pl.key])).length;
          const on = V.plat === pl.key;
          return `<button type="button" class="plat-f-btn ${on ? 'on' : ''} ${miss === 0 ? 'done' : ''}" data-act="platfilter" data-v="${pl.key}" aria-pressed="${on}" title="Tampilkan yang belum diupload di ${pl.label}">${pl.short}<i>${miss}</i></button>`;
        }).join('') +
        (V.plat !== 'all' ? `<button type="button" class="plat-f-clear" data-act="platfilter" data-v="all">Semua</button>` : '');
    } else {
      platsEl.hidden = true;
      platsEl.innerHTML = '';
      if (V.plat !== 'all') V.plat = 'all';
    }
  }

  const none = vs.filter(v => !v.kat).length;
  const catsEl = $('#cats');
  if (S.cats.length || (vs.length && none && none < vs.length)) {
    catsEl.hidden = false;
    catsEl.innerHTML =
      catBtn('all', 'Semua kategori', vs.length, V.cat === 'all') +
      S.cats.map(c => catBtn(c, c, vs.filter(v => v.kat === c).length, V.cat === c)).join('') +
      (none ? catBtn('_none', 'Tanpa kategori', none, V.cat === '_none') : '');
  } else {
    catsEl.hidden = true;
    catsEl.innerHTML = '';
    if (V.cat !== 'all') V.cat = 'all';
  }

  document.querySelectorAll('.vt-btn').forEach(b => b.classList.toggle('on', b.dataset.v === V.view));
  $('#sort').value = V.sort;
  $('#qClear').hidden = !V.q;

  const items = list();
  const grid = $('#grid');
  const agendaWrap = $('#agendaWrap');
  const isAgenda = V.view === 'agenda' && vs.length > 0;
  if (agendaWrap) agendaWrap.hidden = !isAgenda;
  grid.hidden = isAgenda;
  if (isAgenda) {
    grid.innerHTML = '';
    renderAgenda(items);
  } else {
    if (agendaWrap) agendaWrap.innerHTML = '';
    grid.classList.toggle('list', V.view === 'list');
    grid.innerHTML = items.map(V.view === 'list' ? cardList : cardGrid).join('');
  }

  const e = $('#empty');
  e.hidden = isAgenda || items.length > 0;
  if (!isAgenda && !items.length) {
    if (vs.length) {
      if (V.st === 'telat' && !V.q.trim() && V.cat === 'all' && V.plat === 'all') {
        e.innerHTML = `<div class="empty-ico">${I.check}</div>
          <b>Tidak ada video terlewatkan</b>
          <p>Semua video yang belum diupload masih sesuai jadwal tayang.</p>
          <div class="empty-actions"><button class="btn sec" style="width:auto;margin:0" data-act="resetall">Lihat semua video</button></div>`;
      } else {
        e.innerHTML = `<div class="empty-ico">${I.film}</div>
          <b>Tidak ada video yang cocok</b>
          <p>Coba ubah filter status, platform, kategori, atau kata kunci pencarian.</p>
          <div class="empty-actions"><button class="btn sec" style="width:auto;margin:0" data-act="resetall">Reset filter</button></div>`;
      }
    } else {
      e.innerHTML = `<div class="empty-ico">${I.upload}</div>
        <b>Bank video masih kosong</b>
        <p>Impor file cadangan JSON untuk memulihkan data dan jadwal Anda, atau tambahkan video baru.</p>
        <div class="empty-actions">
          <label for="emptyImportGlobal" class="btn pri" style="width:auto;margin:0;cursor:pointer">${I.upload}<span>Impor JSON</span></label>
          <button type="button" class="btn sec" style="width:auto;margin:0" data-act="add">${I.plus}<span>Tambah Video</span></button>
        </div>`;
    }
  }
}

// ---------- sheet & confirm ----------
function openSheet(html) {
  const s = $('#sheet');
  s.innerHTML = html;
  const body = s.querySelector('.sh-body');
  if (body) body.scrollTop = 0;
  s.classList.add('on');
  $('#scrim').classList.add('on');
  sheetOpen = true;
}
function closeSheet() {
  $('#sheet').classList.remove('on');
  $('#scrim').classList.remove('on');
  sheetOpen = false;
}
function askConfirm({ title, message, confirmLabel = 'Lanjutkan', danger = false, onConfirm }) {
  $('#confirmTitle').textContent = title;
  $('#confirmMsg').textContent = message;
  const ok = $('#confirmOk');
  ok.textContent = confirmLabel;
  ok.className = `btn ${danger ? 'dng' : 'pri'}`;
  confirmCb = onConfirm;
  $('#confirmScrim').hidden = false;
  ok.focus();
}
function closeConfirm() {
  $('#confirmScrim').hidden = true;
  confirmCb = null;
}

// ---------- pop-up date & time picker ----------
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
let dtState = { year: 2026, month: 0, day: 1, hour: 19, min: 0 };
const pad2 = n => String(n).padStart(2, '0');
function fmtJadwalVal(val) {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return `${dtf.format(d)} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function syncJadwalBtn() {
  const inp = $('#fJadwal');
  const btn = $('#fJadwalBtn');
  if (!inp || !btn) return;
  const txt = fmtJadwalVal(inp.value);
  btn.classList.toggle('empty', !txt);
  const sp = btn.querySelector('span');
  if (sp) sp.textContent = txt || 'Pilih tanggal & jam upload';
}
function initDtSelects() {
  const hSel = $('#dtHour');
  const mSel = $('#dtMin');
  if (hSel && !hSel.options.length) {
    hSel.innerHTML = Array.from({ length: 24 }, (_, i) => `<option value="${i}">${pad2(i)}</option>`).join('');
  }
  if (mSel && !mSel.options.length) {
    mSel.innerHTML = Array.from({ length: 60 }, (_, i) => `<option value="${i}">${pad2(i)}</option>`).join('');
  }
}
function renderDtPicker() {
  const { year, month, day, hour, min } = dtState;
  const maxDay = new Date(year, month + 1, 0).getDate();
  if (day > maxDay) dtState.day = maxDay;

  $('#dtMonthLbl').textContent = `${MONTHS_ID[month]} ${year}`;
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
  const prevMonthDays = new Date(year, month, 0).getDate();
  const today = new Date();
  const cells = [];

  for (let i = firstDow - 1; i >= 0; i--) {
    const pd = new Date(year, month - 1, prevMonthDays - i);
    const key = `${pd.getFullYear()}-${pad2(pd.getMonth() + 1)}-${pad2(pd.getDate())}`;
    cells.push(`<button type="button" class="dt-day muted" data-act="dtday" data-d="${key}">${pd.getDate()}</button>`);
  }
  for (let d = 1; d <= maxDay; d++) {
    const key = `${year}-${pad2(month + 1)}-${pad2(d)}`;
    const isToday = year === today.getFullYear() && month === today.getMonth() && d === today.getDate();
    const isSel = d === dtState.day;
    cells.push(`<button type="button" class="dt-day${isToday ? ' today' : ''}${isSel ? ' sel' : ''}" data-act="dtday" data-d="${key}" aria-pressed="${isSel}">${d}</button>`);
  }
  const rem = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= rem; d++) {
    const nd = new Date(year, month + 1, d);
    const key = `${nd.getFullYear()}-${pad2(nd.getMonth() + 1)}-${pad2(nd.getDate())}`;
    cells.push(`<button type="button" class="dt-day muted" data-act="dtday" data-d="${key}">${nd.getDate()}</button>`);
  }
  $('#dtDays').innerHTML = cells.join('');

  initDtSelects();
  $('#dtHour').value = String(hour);
  $('#dtMin').value = String(min);
  const chosen = new Date(year, month, dtState.day, hour, min);
  $('#dtPreview').textContent = `${dtf.format(chosen)} · ${pad2(hour)}:${pad2(min)}`;
  const curTime = `${pad2(hour)}:${pad2(min)}`;
  document.querySelectorAll('#dtRhythm .dt-rhythm-btn').forEach(btn => {
    const active = btn.dataset.t === curTime;
    btn.classList.toggle('on', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}
function openDtPicker() {
  const inp = $('#fJadwal');
  const raw = inp ? inp.value : '';
  const d = raw ? new Date(raw) : defaultDate();
  const base = isNaN(d.getTime()) ? defaultDate() : d;
  dtState = {
    year: base.getFullYear(),
    month: base.getMonth(),
    day: base.getDate(),
    hour: base.getHours(),
    min: base.getMinutes()
  };
  renderDtPicker();
  $('#dtScrim').hidden = false;
}
function closeDtPicker() {
  const s = $('#dtScrim');
  if (s) s.hidden = true;
}

// ---------- video player & file manager ----------
function revokePlayerUrl() {
  if (playerUrl) { URL.revokeObjectURL(playerUrl); playerUrl = null; }
}
function playerNavList() {
  const items = list();
  if (playerCur != null && playerCur !== '__draft' && !items.some(x => x.id === playerCur)) {
    const curV = get(playerCur);
    if (curV) return [curV];
  }
  return items;
}
function updatePlayerNav() {
  const prevBtn = $('#playerPrev');
  const nextBtn = $('#playerNext');
  const posEl = $('#playerPos');
  if (!prevBtn || !nextBtn || !posEl) return;
  if (playerCur == null || playerCur === '__draft') {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    posEl.hidden = true;
    return;
  }
  const items = playerNavList();
  const idx = items.findIndex(x => x.id === playerCur);
  const multi = items.length > 1 && idx >= 0;
  prevBtn.hidden = !multi;
  nextBtn.hidden = !multi;
  posEl.hidden = idx < 0 || items.length < 1;
  if (idx >= 0) posEl.textContent = `${idx + 1} / ${items.length}`;
}
function renderPlayerStatus(v) {
  const bar = $('#playerStatusBar');
  if (!bar) return;
  if (!v) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }
  const st = statusInfo(v), isDone = v.status === 'sudah';
  const t = ts(v), has = !isNaN(t);
  const dateLbl = has ? `${dtfShort.format(t)}, ${tf.format(t)}` : 'Belum dijadwalkan';
  const subLbl = has
    ? (isDone ? 'Sudah diupload' : rel(t))
    : '';
  const subCls = isDone ? 'ok' : (late(v) ? 'late' : '');
  const schedHtml = subLbl
    ? `${esc(dateLbl)} · <span class="${subCls}">${esc(subLbl)}</span>`
    : esc(dateLbl);
  const platCnt = platformCount(v);
  bar.innerHTML = `<div class="player-status-top">
      <div class="player-status-left">
        <span class="player-st-badge ${st.cls}">${st.icon}<span>${st.text}</span></span>
        <span class="player-st-sched">${schedHtml}</span>
      </div>
      <div class="player-status-right">
        <span class="player-st-count" title="${platCnt} dari ${PLATFORMS.length} platform">${platCnt}/${PLATFORMS.length}</span>
        <button type="button" class="player-done-btn ${isDone ? 'on' : ''}" data-act="togglest" data-id="${v.id}" aria-pressed="${isDone}" aria-label="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}" title="${isDone ? 'Kembalikan ke siap tayang' : 'Tandai sudah upload'}">${isDone ? I.check : I.checkCircle}<span>Sudah upload</span></button>
      </div>
    </div>
    ${platformChipsHtml(v, 'player-plats')}`;
  bar.hidden = false;
}
function stepPlayer(dir) {
  if (playerCur == null || playerCur === '__draft') return;
  const items = playerNavList();
  if (items.length <= 1) return;
  const idx = items.findIndex(x => x.id === playerCur);
  const nextIdx = idx < 0 ? 0 : (idx + dir + items.length) % items.length;
  const target = items[nextIdx];
  if (!target || target.id === playerCur) return;
  const stage = $('#playerStage');
  if (stage) {
    stage.classList.remove('slide-next', 'slide-prev');
    void stage.offsetWidth;
    stage.classList.add(dir > 0 ? 'slide-next' : 'slide-prev');
  }
  openPlayer(target.id);
}
async function openPlayer(id) {
  const v = get(id); if (!v) return;
  playerCur = id;
  revokePlayerUrl();
  $('#playerTitle').textContent = displayTitle(v);
  $('#playerMeta').textContent = v.file || 'Belum ada file video terhubung';
  const copyBtn = $('#playerCopyName');
  copyBtn.hidden = !v.file;
  renderPlayerStatus(v);
  updatePlayerNav();

  const vid = $('#playerVideo');
  const empty = $('#playerEmpty');
  const pickLbl = $('#playerPickLbl');
  const openMgrBtn = $('#playerOpenMgr');

  vid.onerror = null;
  vid.pause();
  vid.removeAttribute('src');
  vid.load();
  vid.hidden = true;
  empty.hidden = true;

  $('#playerScrim').hidden = false;

  if (native && v.localUri && typeof Cap.convertFileSrc === 'function') {
    const showMissingLocal = () => {
      if (playerCur !== id || $('#playerScrim').hidden) return;
      vid.hidden = true;
      empty.hidden = false;
      $('#playerEmptyTitle').textContent = 'File video tidak ditemukan di perangkat';
      $('#playerEmptyDesc').textContent = v.file
        ? `Nama file tercatat: "${v.file}". Sinkronkan ulang folder atau pilih file dari File Manager.`
        : 'Pilih file video dari File Manager untuk memutar dan menyimpannya.';
      pickLbl.textContent = 'Pilih dari File Manager';
      openMgrBtn.querySelector('span').textContent = 'Salin & bagi ke aplikasi lain';
      openMgrBtn.disabled = true;
    };
    vid.onerror = showMissingLocal;
    vid.src = Cap.convertFileSrc(v.localUri);
    vid.hidden = false;
    empty.hidden = true;
    pickLbl.textContent = 'Ganti file video';
    const info = [v.file, formatBytes(v.localSize)].filter(Boolean).join(' · ');
    $('#playerMeta').textContent = info || 'Video tersimpan lokal';
    openMgrBtn.querySelector('span').textContent = 'Salin & bagi ke aplikasi lain';
    openMgrBtn.disabled = false;
    vid.play().catch(() => {});
    return;
  }

  const rec = await getVideoFile(id);
  if (playerCur !== id || $('#playerScrim').hidden) return;
  if (rec && rec.blob) {
    playerUrl = URL.createObjectURL(rec.blob);
    vid.src = playerUrl;
    vid.hidden = false;
    empty.hidden = true;
    pickLbl.textContent = 'Ganti file video';
    const info = [rec.name || v.file, formatBytes(rec.size || rec.blob.size)].filter(Boolean).join(' · ');
    $('#playerMeta').textContent = info;
    openMgrBtn.querySelector('span').textContent = 'Salin & bagi ke aplikasi lain';
    openMgrBtn.disabled = false;
    vid.play().catch(() => {});
  } else {
    empty.hidden = false;
    $('#playerEmptyTitle').textContent = v.file ? 'File video belum disimpan lokal' : 'Belum ada file video';
    $('#playerEmptyDesc').textContent = v.file
      ? `Nama file tercatat: "${v.file}". Pilih file dari File Manager / galeri untuk langsung memutar dan menyimpannya di aplikasi.`
      : 'Pilih file video dari File Manager atau galeri untuk langsung memutar dan menyimpannya di perangkat ini.';
    pickLbl.textContent = 'Pilih dari File Manager';
    openMgrBtn.querySelector('span').textContent = 'Salin & bagi ke aplikasi lain';
    openMgrBtn.disabled = true;
  }
}
function openPlayerWithFile(file, titleText) {
  if (!file) return;
  playerCur = '__draft';
  revokePlayerUrl();
  $('#playerTitle').textContent = (titleText || '').trim() || 'Tanpa judul';
  $('#playerMeta').textContent = [file.name, formatBytes(file.size)].filter(Boolean).join(' · ');
  $('#playerCopyName').hidden = !file.name;
  renderPlayerStatus(null);
  updatePlayerNav();

  const vid = $('#playerVideo');
  const empty = $('#playerEmpty');
  vid.onerror = null;
  vid.pause();
  playerUrl = URL.createObjectURL(file);
  vid.src = playerUrl;
  vid.hidden = false;
  empty.hidden = true;
  $('#playerPickLbl').textContent = 'Ganti file video';
  const openMgrBtn = $('#playerOpenMgr');
  openMgrBtn.querySelector('span').textContent = 'Salin & bagi ke aplikasi lain';
  openMgrBtn.disabled = false;
  $('#playerScrim').hidden = false;
  vid.play().catch(() => {});
}
function setPlayerFullView(on) {
  const scrim = $('#playerScrim');
  if (!scrim) return;
  const next = !!on;
  const changed = scrim.classList.contains('full-view') !== next;
  scrim.classList.toggle('full-view', next);
  if (changed && next && !scrim.hidden) {
    toast('Ketuk 2x untuk kembali');
  }
}
function closePlayer() {
  const vid = $('#playerVideo');
  vid.onerror = null;
  vid.pause();
  vid.removeAttribute('src');
  vid.load();
  revokePlayerUrl();
  $('#playerScrim').hidden = true;
  setPlayerFullView(false);
  renderPlayerStatus(null);
  playerCur = null;
  updatePlayerNav();
}
async function openInFileManager(id, copyCapFirst = false, triggerBtn = null) {
  const capTxt = copyCapFirst
    ? (id === '__draft' ? liveFormCaption() : (get(id) ? both(get(id)) : ''))
    : '';
  const hasCap = !!(capTxt && capTxt.trim());
  const copiedOk = (copyCapFirst && hasCap)
    ? await copy(capTxt, 'Caption dan hashtag', triggerBtn, true)
    : false;
  const sharePayload = (title, files) => hasCap ? { title, text: capTxt, files } : { title, files };
  if (id === '__draft' && draft.videoFile) {
    const f = draft.videoFile;
    const fileName = f.name || 'video.mp4';
    if (FS && Share) {
      try {
        const b64 = await blobToBase64(f);
        const r = await FS.writeFile({ path: fileName, data: b64, directory: 'CACHE' });
        if (copiedOk) toast('Caption & hashtag disalin · Membuka menu bagi...');
        await Share.share(sharePayload($('#fProduk')?.value.trim() || 'Tanpa judul', [r.uri]));
      } catch (e) { toast(copiedOk ? 'Caption & hashtag disalin · Gagal membagikan' : 'Tidak bisa membuka file atau dibatalkan'); }
      return;
    }
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share(sharePayload($('#fProduk')?.value.trim() || 'Tanpa judul', [f]));
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(copiedOk ? `Caption & hashtag disalin · Video diunduh: ${fileName}` : `Video disimpan ke Downloads: ${fileName}`);
    return;
  }
  const v = get(id); if (!v) return;
  if (!hasMedia(v)) {
    if ($('#playerScrim').hidden) openPlayer(id);
    $('#playerPick').click();
    return;
  }
  if (native && v.localUri && Share) {
    try {
      if (copiedOk) toast('Caption & hashtag disalin · Membuka menu bagi...');
      await Share.share(sharePayload(displayTitle(v), [v.localUri]));
    } catch (e) { toast(copiedOk ? 'Caption & hashtag disalin · Gagal membagikan' : 'Tidak bisa membuka file atau dibatalkan'); }
    return;
  }
  const rec = await getVideoFile(id);
  if (rec && rec.blob) {
    const fileName = rec.name || v.file || `video-${id}.mp4`;
    const mime = rec.type || rec.blob.type || 'video/mp4';
    if (FS && Share) {
      try {
        const b64 = await blobToBase64(rec.blob);
        const r = await FS.writeFile({ path: fileName, data: b64, directory: 'CACHE' });
        if (copiedOk) toast('Caption & hashtag disalin · Membuka menu bagi...');
        await Share.share(sharePayload(displayTitle(v), [r.uri]));
      } catch (e) { toast(copiedOk ? 'Caption & hashtag disalin · Gagal membagikan' : 'Tidak bisa membuka file atau dibatalkan'); }
      return;
    }
    try {
      const f = new File([rec.blob], fileName, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share(sharePayload(displayTitle(v), [f]));
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    const url = URL.createObjectURL(rec.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(copiedOk ? `Caption & hashtag disalin · Video diunduh: ${fileName}` : `Video disimpan ke Downloads: ${fileName}`);
    return;
  }
  if ($('#playerScrim').hidden) await openPlayer(id);
  $('#playerPick').click();
}

let tt;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 2400);
}
function execCopyFallback(text, triggerBtn) {
  const prevFocus = document.activeElement;
  const host = (triggerBtn && triggerBtn.closest('[role="dialog"]'))
    || (!$('#playerScrim').hidden ? $('#playerScrim') : null)
    || (sheetOpen ? $('#sheet') : null)
    || document.body;
  const t = document.createElement('textarea');
  t.value = text;
  t.setAttribute('readonly', '');
  t.setAttribute('aria-hidden', 'true');
  t.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;outline:0;box-shadow:none;background:transparent;opacity:0.001;font-size:16px;pointer-events:none;z-index:-1;';
  host.appendChild(t);
  let ok = false;
  try {
    if (typeof t.focus === 'function') t.focus({ preventScroll: true });
    t.select();
    t.setSelectionRange(0, t.value.length);
    ok = !!document.execCommand('copy');
  } catch (e) {
    try {
      t.select();
      ok = !!document.execCommand('copy');
    } catch (e2) { ok = false; }
  }
  t.remove();
  try {
    if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus !== document.body) {
      prevFocus.focus({ preventScroll: true });
    }
  } catch (e) {}
  return ok;
}
function execPasteFallback() {
  const host = (sheetOpen && $('#sheet')) || document.body;
  const prevFocus = document.activeElement;
  const t = document.createElement('textarea');
  t.setAttribute('aria-hidden', 'true');
  t.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;outline:0;box-shadow:none;background:transparent;opacity:0.001;font-size:16px;pointer-events:none;z-index:-1;';
  host.appendChild(t);
  let text = null;
  try {
    if (typeof t.focus === 'function') t.focus({ preventScroll: true });
    if (document.execCommand('paste') && t.value) {
      text = t.value;
    }
  } catch (e) {}
  t.remove();
  try {
    if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus !== document.body) {
      prevFocus.focus({ preventScroll: true });
    }
  } catch (e) {}
  return text;
}
function markBtnCopied(triggerBtn) {
  if (!triggerBtn) return;
  const sp = triggerBtn.querySelector('span');
  if (sp && !triggerBtn.dataset.origLabel) triggerBtn.dataset.origLabel = sp.textContent;
  triggerBtn.classList.add('copied');
  if (sp) sp.textContent = 'Disalin';
  if (triggerBtn._copyTimer) clearTimeout(triggerBtn._copyTimer);
  triggerBtn._copyTimer = setTimeout(() => {
    triggerBtn.classList.remove('copied');
    if (sp && triggerBtn.dataset.origLabel != null) {
      sp.textContent = triggerBtn.dataset.origLabel;
    }
    delete triggerBtn.dataset.origLabel;
    triggerBtn._copyTimer = null;
  }, 1200);
}
async function copy(text, label, triggerBtn, silent = false) {
  const val = String(text ?? '');
  if (!val.trim()) { if (!silent) toast(`${label} masih kosong`); return false; }

  // 1. Jalankan fallback sinkron terlebih dahulu selagi user gesture masih aktif (penting di Android WebView & iframe)
  let ok = execCopyFallback(val, triggerBtn);

  // 2. Di APK Android, tulis langsung ke system ClipboardManager agar selalu muncul Paste/Tempel di Shopee & keyboard
  let nativeCopied = false;
  if (hasNativeCopyText()) {
    try {
      const r = await FolderSync.copyText({ text: val, label: label || 'Konten Manajemen' });
      if (r && r.copied) {
        ok = true;
        nativeCopied = true;
      }
    } catch (e) {}
  }

  // 3. Coba Clipboard API modern sebagai penguat / fallback di browser (dilewati jika native sudah sukses)
  if (!nativeCopied && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(val);
      ok = true;
    } catch (e) {}
  }

  if (!ok) {
    if (!silent) toast(`Gagal menyalin ${label}. Tekan lama teks untuk salin.`);
    return false;
  }

  if (!silent) toast(`${label} disalin`);
  markBtnCopied(triggerBtn);
  return true;
}
const both = v => [String(v.caption || '').trim(), normTags(v.hashtag)].filter(Boolean).join('\n\n');
const liveFormCaption = () => both({ caption: $('#fCap')?.value || '', hashtag: $('#fTag')?.value || '' });

// ---------- detail ----------
function openDetail(id) {
  const v = get(id); if (!v) return;
  cur = id;
  const t = ts(v), has = !isNaN(t), h = remindH(v);
  let schedHtml = '<span>Belum dijadwalkan</span>';
  if (has) {
    schedHtml = `<span>${dtf.format(t)}, ${tf.format(t)}</span>`;
    if (v.status === 'sudah') {
      schedHtml += '<small>Sudah diupload, pengingat nonaktif</small>';
      const expAt = t + AUTO_DELETE_MS;
      if (expAt > Date.now()) schedHtml += `<small>Dihapus otomatis ${rel(expAt)}</small>`;
      else schedHtml += '<small class="late">Akan dihapus otomatis (sudah &gt;24 jam)</small>';
    }
    else {
      schedHtml += `<small class="${late(v) ? 'late' : ''}">${rel(t)}</small>`;
      if (t > Date.now()) {
        if (h > 0 && t - h * 3600e3 > Date.now()) schedHtml += `<small>Pengingat ${rl(h)} sebelum (${tf.format(t - h * 3600e3)})</small>`;
        else if (h > 0) schedHtml += '<small>Notifikasi muncul saat waktu tayang</small>';
      }
    }
  }
  const linkHref = safeUrl(v.link);
  const metaParts = [v.kat ? `Kategori: ${esc(v.kat)}` : '', v.file ? `File: ${esc(v.file)}` : ''].filter(Boolean).join(' · ');

  openSheet(`
    <div class="grab"></div>
    <div class="sh-head">
      <div><h3>Detail video</h3></div>
      <button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button>
    </div>
    <div class="sh-body">
      <div class="detail-hero">
        <button class="detail-cover ${hasMedia(v) ? 'has-media' : ''}" data-act="play" data-id="${v.id}" aria-label="Putar video ${esc(displayTitle(v))}" ${safeBgUrl(v.thumb)}>
          ${v.thumb ? '' : I.film}
          <span class="mini-play" aria-hidden="true">${I.play}</span>
        </button>
        <div class="detail-info">
          <h4>${esc(displayTitle(v))}</h4>
          <div style="height:6px"></div>
          <div class="detail-sched">${schedHtml}</div>
        </div>
      </div>

      <div class="detail-video-bar">
        <button class="btn pri" data-act="play" data-id="${v.id}">${I.play}<span>Lihat video</span></button>
        <button class="btn sec" data-act="openfilemgr" data-id="${v.id}">${I.folder}<span>File Manager</span></button>
      </div>

      <div class="seg" role="group" aria-label="Status upload">
        <button class="siap ${v.status === 'siap' ? 'on' : ''}" data-act="setst" data-v="siap">Siap tayang</button>
        <button class="sudah ${v.status === 'sudah' ? 'on' : ''}" data-act="setst" data-v="sudah">Sudah diupload</button>
      </div>

      <div class="plat-box">
        <div class="plat-head">
          <span>Sudah diupload di</span>
          <small>${platformCount(v)}/${PLATFORMS.length} platform</small>
        </div>
        ${platformGridHtml(v.platforms, 'toggleplat', ` data-id="${v.id}"`)}
      </div>

      <div class="fh">
        <b>Caption</b>
        <button class="mini" data-act="copy" data-w="cap">${I.copy}<span>Salin</span></button>
      </div>
      <div class="box">${v.caption ? esc(v.caption) : '<em>Belum ada caption</em>'}</div>

      <div class="fh">
        <b>Hashtag</b>
        <button class="mini" data-act="copy" data-w="tag">${I.copy}<span>Salin</span></button>
      </div>
      <div class="box tag">${normTags(v.hashtag) ? esc(normTags(v.hashtag)) : '<em>Belum ada hashtag</em>'}</div>

      ${v.link ? `<div class="fh">
        <b>Link produk</b>
        <div class="fh-actions">
          ${linkHref ? `<a class="mini" href="${esc(linkHref)}" target="_blank" rel="noopener noreferrer">${I.ext}<span>Buka</span></a>` : ''}
          <button class="mini" data-act="copy" data-w="link">${I.copy}<span>Salin</span></button>
        </div>
      </div>
      <div class="box link">${esc(v.link)}</div>` : ''}

      <button class="btn pri" data-act="copyall" data-id="${v.id}">${I.copy}<span>Salin caption dan hashtag</span></button>
      <button class="btn sec" data-act="dup" data-id="${v.id}">${I.cal}<span>Duplikat jadwal</span></button>
      ${metaParts ? `<p class="meta-line">${metaParts}</p>` : ''}
    </div>
    <div class="sh-foot">
      <button class="btn sec" data-act="edit" data-id="${v.id}">${I.edit}<span>Ubah</span></button>
      <button class="btn dng" data-act="del" data-id="${v.id}">${I.trash}<span>Hapus</span></button>
    </div>`);
}

// ---------- form ----------
function openForm(id) {
  const v = id ? get(id) : null;
  editing = v ? v.id : null;
  draft = {
    thumb: v ? v.thumb || '' : '',
    file: v ? v.file || '' : '',
    videoFile: null,
    platforms: normPlatforms(v && v.platforms)
  };
  const rem = v && v.remind != null ? String(v.remind) : '';
  const ro = [['', `Ikuti pengaturan (${rl(S.set.remind)} sebelum)`], ['0', 'Tanpa pengingat'], ['0.5', '30 menit sebelum'], ['1', '1 jam sebelum'], ['2', '2 jam sebelum'], ['3', '3 jam sebelum'], ['6', '6 jam sebelum'], ['12', '12 jam sebelum'], ['24', '1 hari sebelum']];
  openSheet(`
    <div class="grab"></div>
    <div class="sh-head">
      <div><h3>${v ? 'Ubah video' : 'Tambah video'}</h3></div>
      <button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button>
    </div>
    <div class="sh-body">
      <div class="form-sec">
        <div class="form-sec-title">Video</div>
        <div class="picker">
          <button type="button" class="pv" id="fThumb" data-act="playdraft" aria-label="Putar video" title="Klik untuk memutar video"></button>
          <div class="pbtns">
            <div class="pbtns-row">
              <label class="mini" style="cursor:pointer">${I.film.replace('width="30" height="30"', 'width="14" height="14"')}Pilih video<input type="file" id="fVideo" accept="video/*" hidden></label>
            </div>
            <div class="fname" id="fFile">${esc(draft.file)}</div>
          </div>
        </div>
        <p class="hint">Cover otomatis dari gambar awal video. Klik gambar untuk memutar video.</p>
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Info video</div>
        <div class="l-row">
          <label for="fProduk"><span>Nama produk <small>tampil di halaman depan</small></span></label>
          <button type="button" class="mini paste-btn" data-act="paste" data-t="fProduk">${I.paste}<span>Tempel</span></button>
        </div>
        <input class="in" id="fProduk" value="${esc(v ? v.produk : '')}" placeholder="Tanpa judul (opsional)">

        <label class="l" for="fCat">Kategori</label>
        <select class="in" id="fCat">
          <option value="">Tanpa kategori</option>
          ${S.cats.map(c => `<option ${v && v.kat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          <option value="__new">+ Kategori baru...</option>
        </select>
        <input class="in" id="fCatNew" placeholder="Tulis nama kategori baru" hidden style="margin-top:8px">
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Caption & link</div>
        <div class="l-row">
          <label for="fCap"><span>Caption <small id="capCount">${(v && v.caption ? v.caption.length : 0)} karakter</small></span></label>
          <button type="button" class="mini paste-btn" data-act="paste" data-t="fCap">${I.paste}<span>Tempel</span></button>
        </div>
        <textarea class="in" id="fCap" placeholder="Tulis atau tempel caption (link & hashtag dipindah otomatis)">${esc(v ? v.caption : '')}</textarea>

        <div class="l-row">
          <label for="fTag"><span>Hashtag <small id="tagCount">${countTags(v ? v.hashtag : '')} tag · 1 baris per hashtag, # otomatis</small></span></label>
          <button type="button" class="mini paste-btn" data-act="paste" data-t="fTag">${I.paste}<span>Tempel</span></button>
        </div>
        <textarea class="in" id="fTag" style="min-height:84px" placeholder="fashionanak&#10;tasanak&#10;racunshopee">${esc(rawTagsForInput(v ? v.hashtag : ''))}</textarea>
        <div class="tag-preview" id="tagPreview" hidden></div>

        <button type="button" class="btn sec" data-act="copyformcap" style="margin-top:10px">${I.copy}<span>Salin caption dan hashtag</span></button>

        <div class="l-row">
          <label for="fLink"><span>Link produk <small>opsional</small></span></label>
          <button type="button" class="mini paste-btn" data-act="paste" data-t="fLink">${I.paste}<span>Tempel</span></button>
        </div>
        <input class="in" id="fLink" type="url" inputmode="url" value="${esc(v ? v.link : '')}" placeholder="https://s.shopee.co.id/...">
        <button type="button" class="btn sec" data-act="copyformlink" style="margin-top:8px">${I.copy}<span>Salin link produk</span></button>
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Jadwal & pengingat</div>
        <label class="l" for="fJadwalBtn">Tanggal dan jam upload</label>
        <input type="hidden" id="fJadwal" value="${esc(v ? v.jadwal : toInput(defaultDate()))}">
        <button type="button" class="in dt-trigger" id="fJadwalBtn" data-act="opendtpick" aria-haspopup="dialog">
          ${I.cal}
          <span></span>
          <em>Ubah</em>
        </button>
        <div class="preset-row">
          <button type="button" class="preset-btn" data-act="preset" data-d="0" data-h="12" data-m="0">Hari ini 12:00</button>
          <button type="button" class="preset-btn" data-act="preset" data-d="0" data-h="19" data-m="30">Hari ini 19:30</button>
          <button type="button" class="preset-btn" data-act="preset" data-d="1" data-h="7" data-m="30">Besok 07:30</button>
          <button type="button" class="preset-btn" data-act="preset" data-d="1" data-h="12" data-m="0">Besok 12:00</button>
          <button type="button" class="preset-btn" data-act="preset" data-d="1" data-h="19" data-m="30">Besok 19:30</button>
          <button type="button" class="preset-btn" data-act="preset" data-d="1" data-h="21" data-m="0">Besok 21:00</button>
        </div>

        ${v ? `<div class="form-grid-2" style="margin-top:4px">
          <div>
            <label class="l" for="fRemind">Pengingat</label>
            <select class="in" id="fRemind">${ro.map(([k, t]) => `<option value="${k}" ${k === rem ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div>
          <div>
            <label class="l" for="fStatus">Status</label>
            <select class="in" id="fStatus">
              <option value="siap" ${v.status === 'siap' ? 'selected' : ''}>Siap tayang</option>
              <option value="sudah" ${v.status === 'sudah' ? 'selected' : ''}>Sudah diupload</option>
            </select>
          </div>
        </div>` : `<div style="margin-top:4px">
          <label class="l" for="fRemind">Pengingat</label>
          <select class="in" id="fRemind">${ro.map(([k, t]) => `<option value="${k}" ${k === rem ? 'selected' : ''}>${t}</option>`).join('')}</select>
        </div>
        <div class="info-strip" id="fStatusHint" style="margin-top:10px">${PLATFORMS.some(pl => draft.platforms[pl.key]) ? 'Status otomatis: <b>Sudah diupload</b>' : 'Status awal video otomatis: <b>Siap tayang</b>'}</div>`}
        <p class="hint">Pengingat hanya aktif selama status video Siap tayang.</p>
        <div class="plat-head" style="margin-top:14px">
          <span>Sudah diupload di</span>
          <small id="fPlatCount">${PLATFORMS.filter(pl => draft.platforms[pl.key]).length}/${PLATFORMS.length} platform</small>
        </div>
        <div id="fPlatGrid">${platformGridHtml(draft.platforms, 'toggleformplat')}</div>
        ${v ? `<button type="button" class="btn sec" data-act="dup" data-id="${v.id}" style="margin-top:10px">${I.cal}<span>Duplikat jadwal (+1 hari)</span></button>` : ''}
      </div>
    </div>
    <div class="sh-foot">
      <button class="btn sec" data-act="close">Batal</button>
      <button class="btn pri" data-act="saveform">Simpan</button>
    </div>`);

  setThumbPreview();
  syncJadwalBtn();
  const updateTagPreview = () => {
    const val = $('#fTag').value;
    const formatted = normTags(val);
    const cnt = countTags(val);
    $('#tagCount').textContent = `${cnt} tag · 1 baris per hashtag, # otomatis`;
    const pv = $('#tagPreview');
    if (pv) {
      pv.textContent = formatted;
      pv.hidden = !formatted;
    }
  };
  updateTagPreview();
  const applySmartCaption = (rawText, atCursor) => {
    const res = extractCaptionParts(rawText);
    const capEl = $('#fCap');
    if (atCursor && capEl) {
      const start = capEl.selectionStart ?? capEl.value.length;
      const end = capEl.selectionEnd ?? capEl.value.length;
      const before = capEl.value.slice(0, start);
      const after = capEl.value.slice(end);
      const combined = [before.replace(/[ \t]+$/, ''), res.caption, after.replace(/^[ \t]+/, '')]
        .filter((part, idx) => part || idx === 1)
        .join(before && res.caption ? '\n' : '');
      capEl.value = combined.replace(/\n{3,}/g, '\n\n').trim();
    } else if (capEl) {
      capEl.value = res.caption;
    }
    if (capEl) $('#capCount').textContent = `${capEl.value.length} karakter`;
    if (res.link) {
      const linkEl = $('#fLink');
      if (linkEl) linkEl.value = res.link;
    }
    if (res.tags.length) {
      const tagEl = $('#fTag');
      if (tagEl) {
        tagEl.value = mergeRawTags(tagEl.value, res.tags);
        updateTagPreview();
      }
    }
    const moved = [];
    if (res.link) moved.push('link');
    if (res.tags.length) moved.push(`${res.tags.length} hashtag`);
    toast(moved.length ? `Ditempel · ${moved.join(' & ')} dipindahkan otomatis` : 'Caption ditempel');
  };
  $('#fCap').addEventListener('paste', e => {
    const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
    if (!text) return;
    const res = extractCaptionParts(text);
    if (res.link || res.tags.length) {
      e.preventDefault();
      applySmartCaption(text, true);
    }
  });
  $('#fTag').addEventListener('paste', e => {
    const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
    if (!text) return;
    if (/#/.test(text) || /[,;]/.test(text)) {
      e.preventDefault();
      const incoming = parseTagLines(text.replace(/[,;]+/g, '\n')).map(t => t.slice(1));
      $('#fTag').value = mergeRawTags($('#fTag').value, incoming);
      updateTagPreview();
      toast(`${incoming.length} hashtag diformat (1 baris per hashtag)`);
    }
  });
  formPasteHandler = (targetId, text) => {
    const t = String(text || '');
    if (!t.trim()) { toast('Clipboard masih kosong'); return; }
    if (targetId === 'fCap') {
      applySmartCaption(t, false);
      return;
    }
    if (targetId === 'fTag') {
      const incoming = parseTagLines(t.replace(/[,;]+/g, '\n')).map(x => x.slice(1));
      $('#fTag').value = mergeRawTags($('#fTag').value, incoming);
      updateTagPreview();
      toast(`${incoming.length} hashtag ditempel`);
      return;
    }
    if (targetId === 'fLink') {
      const urlMatch = t.match(/https?:\/\/[^\s<>"'()]+/i);
      const cleanLink = urlMatch ? urlMatch[0].replace(/[.,;:)\]]+$/, '') : t.trim().split(/\r?\n/)[0].trim();
      $('#fLink').value = cleanLink;
      toast('Link produk ditempel');
      return;
    }
    const el = $('#' + targetId);
    if (el) {
      el.value = t.replace(/\s*\r?\n+\s*/g, ' ').trim();
      toast('Nama produk ditempel');
    }
  };
  $('#fCat').onchange = e => { $('#fCatNew').hidden = e.target.value !== '__new'; if (e.target.value === '__new') $('#fCatNew').focus(); };
  $('#fCap').oninput = e => { $('#capCount').textContent = `${e.target.value.length} karakter`; };
  $('#fTag').oninput = updateTagPreview;
  $('#fVideo').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const name = await realFileName(f);
    draft.file = name;
    draft.videoFile = f;
    const sizeTxt = formatBytes(f.size);
    $('#fFile').textContent = sizeTxt ? `${name} · ${sizeTxt}` : name;
    const t = await makeThumb(f);
    if (t) { draft.thumb = t; } else { draft.thumb = ''; toast('Gambar awal video tidak bisa dibaca'); }
    setThumbPreview();
  };
}
function setThumbPreview() {
  const el = $('#fThumb'); if (!el) return;
  const hasVid = !!draft.videoFile || (editing != null && hasMedia(get(editing)));
  el.style.backgroundImage = draft.thumb ? `url('${draft.thumb}')` : '';
  el.classList.toggle('has-media', hasVid);
  if (hasVid) {
    el.innerHTML = `<span class="mini-play" aria-hidden="true">${I.play}</span>`;
    el.title = 'Klik untuk memutar video';
  } else if (draft.thumb) {
    el.innerHTML = `<span class="mini-play" aria-hidden="true">${I.play}</span>`;
    el.title = 'Klik untuk memilih / memutar video';
  } else {
    el.textContent = 'Pilih video';
    el.title = 'Klik untuk memilih video';
  }
}
function coverDraw(src, w, h) {
  const W = 320, H = 400, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = Math.max(W / w, H / h), dw = w * r, dh = h * r;
  x.fillStyle = '#171513'; x.fillRect(0, 0, W, H);
  x.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return c.toDataURL('image/jpeg', 0.78);
}
function makeThumb(file) {
  return new Promise(res => {
    const url = URL.createObjectURL(file);
    let fin = false;
    const done = r => { if (fin) return; fin = true; clearTimeout(to); URL.revokeObjectURL(url); res(r); };
    const to = setTimeout(() => done(null), 10000);
    if (file.type.startsWith('image/')) {
      const im = new Image();
      im.onload = () => { try { done(coverDraw(im, im.naturalWidth, im.naturalHeight)); } catch (e) { done(null); } };
      im.onerror = () => done(null); im.src = url; return;
    }
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    v.onerror = () => done(null);
    const capture = () => {
      if (!v.videoWidth || !v.videoHeight) return false;
      try { done(coverDraw(v, v.videoWidth, v.videoHeight)); return true; } catch (e) { return false; }
    };
    v.onloadedmetadata = () => {
      try { v.currentTime = Math.min(0.05, (v.duration || 0.1) * 0.01); }
      catch (e) { if (!capture()) done(null); }
    };
    v.onseeked = () => { if (!capture()) done(null); };
    v.onloadeddata = () => {
      if (v.currentTime === 0) capture();
    };
  });
}
async function saveForm() {
  const produk = ($('#fProduk')?.value || '').trim();
  const judul = produk || 'Tanpa judul';
  let kat = $('#fCat').value;
  if (kat === '__new') {
    kat = $('#fCatNew').value.trim();
    if (kat && !S.cats.includes(kat)) S.cats.push(kat);
  }
  const rem = $('#fRemind').value;
  const plats = normPlatforms(draft.platforms);
  const hasPlat = PLATFORMS.some(pl => plats[pl.key]);
  const stEl = $('#fStatus');
  const statusVal = editing ? (stEl ? stEl.value : (get(editing)?.status || 'siap')) : (hasPlat ? 'sudah' : 'siap');
  const o = {
    judul,
    produk,
    badge: '',
    kat,
    caption: $('#fCap').value.trim(),
    hashtag: normTags($('#fTag').value),
    link: $('#fLink').value.trim(),
    jadwal: $('#fJadwal').value,
    remind: rem === '' ? null : +rem,
    status: statusVal,
    platforms: plats,
    thumb: draft.thumb,
    file: draft.file
  };
  let targetId = editing;
  if (editing) {
    const v = get(editing), was = v.status;
    Object.assign(v, o);
    if (o.status === 'sudah' && was !== 'sudah') v.uploadedAt = Date.now();
  } else {
    targetId = S.nextId++;
    S.videos.push(Object.assign({ id: targetId, created: Date.now(), uploadedAt: statusVal === 'sudah' ? Date.now() : null }, o));
  }
  const vidFile = draft.videoFile;
  if (vidFile) get(targetId).srcSize = vidFile.size || 0;
  save(); render(); closeSheet();
  if (vidFile) {
    const ok = await saveVideoFile(targetId, vidFile);
    render();
    toast(ok ? 'Video & file tersimpan' : 'Info tersimpan, file video terlalu besar untuk disimpan');
  } else {
    toast('Video tersimpan');
  }
}
function nextDayJadwal(jadwalStr) {
  const base = jadwalStr ? new Date(jadwalStr) : defaultDate();
  const d = isNaN(base.getTime()) ? defaultDate() : base;
  if (jadwalStr && !isNaN(base.getTime())) d.setDate(d.getDate() + 1);
  return toInput(d);
}
async function duplicateSchedule(id) {
  const v = get(id); if (!v) return;
  const newId = S.nextId++;
  S.videos.push({
    id: newId,
    created: Date.now(),
    judul: v.judul,
    produk: v.produk || '',
    badge: '',
    kat: v.kat || '',
    caption: v.caption || '',
    hashtag: normTags(v.hashtag || ''),
    link: v.link || '',
    jadwal: nextDayJadwal(v.jadwal),
    remind: v.remind == null ? null : v.remind,
    status: 'siap',
    platforms: emptyPlatforms(),
    thumb: v.thumb || '',
    file: v.file || '',
    srcSize: v.srcSize || 0
  });
  save();
  if (native && v.localPath && hasNativeFolderSync()) {
    try {
      const r = await FolderSync.copyLocalFile({ srcPath: v.localPath, id: String(newId) });
      const nv = get(newId);
      if (nv && r && r.uri) {
        nv.localUri = r.uri;
        nv.localPath = r.path;
        nv.localSize = r.size || v.localSize || 0;
        save();
      }
    } catch (e) {}
  } else if (mediaIds.has(id)) {
    await copyVideoFile(id, newId);
  }
  render();
  openForm(newId);
  toast('Jadwal diduplikat (+1 hari). Ubah tanggal jika perlu.');
}

// ---------- pengaturan ----------
function openSettings() {
  openSheet(`
    <div class="grab"></div>
    <div class="sh-head">
      <div><h3>Pengaturan</h3></div>
      <button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button>
    </div>
    <div class="sh-body">
      <div class="form-sec">
        <div class="form-sec-title">Tampilan</div>
        <div class="theme-seg" role="group" aria-label="Pilih mode tampilan">
          <button type="button" class="theme-opt ${getTheme() === 'dark' ? 'on' : ''}" data-act="settheme" data-v="dark" aria-pressed="${getTheme() === 'dark'}">${I.moon}<span>Gelap</span></button>
          <button type="button" class="theme-opt ${getTheme() === 'light' ? 'on' : ''}" data-act="settheme" data-v="light" aria-pressed="${getTheme() === 'light'}">${I.sun}<span>Terang</span></button>
        </div>
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Pengingat upload</div>
        <label class="l" for="sRemind">Pengingat bawaan sebelum tayang</label>
        <select class="in" id="sRemind">${[0.5, 1, 2, 3, 6, 12, 24].map(h => `<option value="${h}" ${S.set.remind === h ? 'selected' : ''}>${rl(h)} sebelum</option>`).join('')}</select>
        <label class="toggle"><span>Bunyikan juga tepat saat waktu tayang</span><input type="checkbox" id="sAt" ${S.set.atTime ? 'checked' : ''}></label>
        <div class="info-strip" style="margin-top:10px" id="nStat">${native ? 'Memeriksa izin...' : 'Notifikasi otomatis hanya aktif di aplikasi Android'}</div>
        ${native ? `<div class="row2">
          <button class="btn sec" data-act="perm">Izinkan notifikasi</button>
          <button class="btn sec" data-act="exact">Alarm tepat waktu</button>
        </div>
        <button class="btn sec" data-act="testnotif">Tes notifikasi 5 detik</button>` : ''}
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Kategori</div>
        <div class="catlist" id="catList">${catRows()}</div>
        <div class="addrow">
          <input class="in" id="sNewCat" placeholder="Tambah kategori baru">
          <button class="mini" data-act="addcat">Tambah</button>
        </div>
      </div>

      <div class="form-sec">
        <div class="form-sec-title">Penyimpanan &amp; cadangan JSON</div>
        <p class="hint" style="margin:0 0 8px">Simpan data video ke file JSON di penyimpanan HP/perangkat atau pulihkan dari cadangan.</p>
        <div class="info-strip" id="backupStat">${backupStatusText()}</div>
        <div id="backupLinkedRow" hidden></div>
        <div class="row2 tight">
          <button type="button" class="btn pri" data-act="exportlocal">${I.download}<span>Simpan JSON ke HP</span></button>
          <label class="btn sec" style="cursor:pointer">${I.upload}<span>Impor JSON</span><input type="file" id="sImport" accept=".json,application/json" hidden></label>
        </div>
        <div class="row2 tight">
          <button type="button" class="btn sec" data-act="snapshotnow">Cadangkan sekarang</button>
          ${native
            ? `<button type="button" class="btn sec" data-act="sharejson">Bagikan JSON</button>`
            : `<button type="button" class="btn sec" data-act="export">Unduh JSON</button>`}
        </div>
        <label class="toggle"><span>Simpan otomatis cadangan JSON lokal</span><input type="checkbox" id="sAutoBackup" ${S.set.autoBackup !== false ? 'checked' : ''}></label>
        <div class="backup-subhead"><span>Riwayat cadangan lokal</span><span id="backupCountLbl"></span></div>
        <div class="backup-list" id="backupHistory"><p class="hint" style="margin:2px 0 0">Memuat riwayat cadangan...</p></div>
        <div class="info-strip" style="margin-top:12px" id="linkMediaStat">${linkMediaStatusText()}</div>
        <button type="button" class="btn sec" data-act="batchlink" style="margin-top:8px">${I.folder}<span>Sinkronkan folder video</span></button>
        <p class="hint">Pilih 1 folder berisi video Anda. Aplikasi otomatis membaca isi folder dan mencocokkannya sesuai nama file asli.</p>
      </div>
      <p class="ver">Konten Manajemen versi ${VER}</p>
    </div>
    <div class="sh-foot">
      <button class="btn sec" data-act="close">Tutup</button>
      <button class="btn pri" data-act="savesettings">Simpan pengaturan</button>
    </div>`);
  $('#sImport').onchange = importData;
  $('#sNewCat').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); document.querySelector('[data-act="addcat"]').click(); } };
  $('#sAutoBackup').onchange = e => {
    S.set.autoBackup = !!e.target.checked;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (x) {}
    if (S.set.autoBackup) runAutoBackup();
  };
  notifStatus();
  renderBackupUI();
}
const catRows = () => S.cats.length
  ? S.cats.map((c, i) => `<div class="catrow"><span>${esc(c)}</span><button data-act="delcat" data-i="${i}" aria-label="Hapus ${esc(c)}">${I.trash}</button></div>`).join('')
  : '<p class="hint">Belum ada kategori</p>';
async function notifStatus() {
  if (!LN) return;
  try {
    const p = await LN.checkPermissions(); let ex = '';
    try { const e = await LN.checkExactNotificationSetting(); ex = e.exact_alarm === 'granted' ? 'alarm tepat waktu aktif' : 'alarm tepat waktu belum aktif'; } catch (e) {}
    const el = $('#nStat'); if (el) el.textContent = `Izin notifikasi: ${p.display === 'granted' ? 'aktif' : 'belum aktif'}${ex ? `, ${ex}` : ''}`;
  } catch (e) {}
}
function saveSettings() {
  S.set.remind = +$('#sRemind').value;
  S.set.atTime = $('#sAt').checked;
  const ab = $('#sAutoBackup');
  if (ab) S.set.autoBackup = !!ab.checked;
  save(); render(); closeSheet(); toast('Pengaturan tersimpan');
}
async function testNotif() {
  if (!LN) { toast('Notifikasi hanya berjalan di aplikasi Android'); return; }
  try {
    const p = await LN.requestPermissions();
    if (p.display !== 'granted') { toast('Izin ditolak. Aktifkan notifikasi di pengaturan HP.'); return; }
    await LN.schedule({ notifications: [{ id: 2147483000, title: 'Tes pengingat', body: 'Notifikasi berfungsi.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, channelId: 'upload' }] });
    toast('Tutup aplikasi, notifikasi muncul dalam 5 detik');
  } catch (e) { toast('Gagal menjadwalkan notifikasi tes'); }
}

// ---------- penyimpanan & cadangan json lokal ----------
let backupDbPromise = null;
let autoBackupTimer = null;
let backupCacheList = [];

function openBackupDB() {
  if (backupDbPromise) return backupDbPromise;
  backupDbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('no-idb')); return; }
    const req = indexedDB.open(BACKUP_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BACKUP_STORE)) db.createObjectStore(BACKUP_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(HANDLE_STORE)) db.createObjectStore(HANDLE_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return backupDbPromise;
}
function getBackupMeta() {
  try { return JSON.parse(localStorage.getItem(BACKUP_META_KEY) || 'null'); }
  catch (e) { return null; }
}
function getBackupRemind() {
  try {
    const r = JSON.parse(localStorage.getItem(BACKUP_REMIND_KEY) || 'null');
    return r && typeof r === 'object' ? r : { lastManualAt: null, lastManualCount: 0, changesSince: 0, dismissedAt: null, dismissedCount: null, dismissedChanges: null };
  } catch (e) {
    return { lastManualAt: null, lastManualCount: 0, changesSince: 0, dismissedAt: null, dismissedCount: null, dismissedChanges: null };
  }
}
function setBackupRemind(r) {
  try { localStorage.setItem(BACKUP_REMIND_KEY, JSON.stringify(r)); } catch (e) {}
}
function recordDataChange() {
  const r = getBackupRemind();
  r.changesSince = (r.changesSince || 0) + 1;
  setBackupRemind(r);
}
function getBackupReminderInfo() {
  const total = S.videos.length;
  if (total < 1) return null;
  const r = getBackupRemind();
  const bm = getBackupMeta();
  const hasMetaManual = !!(bm && bm.savedAt && bm.source && bm.source !== 'auto' && bm.source !== 'idb');
  const lastManualAt = r.lastManualAt || (hasMetaManual ? bm.savedAt : null);
  const baseCount = lastManualAt ? (r.lastManualAt ? (r.lastManualCount || 0) : (bm.count || 0)) : 0;
  const added = Math.max(0, total - baseCount);
  const changes = r.changesSince || 0;
  if (r.dismissedAt) {
    const sinceDismissAdd = total - (r.dismissedCount ?? total);
    const sinceDismissChg = changes - (r.dismissedChanges ?? changes);
    const ageOk = (Date.now() - r.dismissedAt) < 24 * 3600e3;
    if (ageOk && sinceDismissAdd < 5 && sinceDismissChg < 15) return null;
  }
  if (!lastManualAt && total >= 3) {
    return `Belum ada backup file JSON (${total} video). Simpan cadangan agar data aman.`;
  }
  if (lastManualAt && added >= 5) {
    return `<b>${added} video baru</b> belum disimpan ke file backup JSON.`;
  }
  if (lastManualAt && changes >= 15) {
    return `Ada banyak perubahan baru yang belum di-backup ke file JSON.`;
  }
  return null;
}
function renderBackupBanner() {
  const el = $('#backupBanner');
  if (!el) return;
  const msg = getBackupReminderInfo();
  if (!msg) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<span class="backup-banner-ico" aria-hidden="true">${I.alert}</span>
    <span class="backup-banner-text">${msg}</span>
    <div class="backup-banner-actions">
      <button type="button" class="bb-btn" data-act="quickbackup">Backup</button>
      <button type="button" class="bb-close" data-act="dismissbackup" aria-label="Tutup pengingat backup">${I.close}</button>
    </div>`;
}
function dismissBackupBanner() {
  const r = getBackupRemind();
  r.dismissedAt = Date.now();
  r.dismissedCount = S.videos.length;
  r.dismissedChanges = r.changesSince || 0;
  setBackupRemind(r);
  renderBackupBanner();
}
function setBackupMeta(meta) {
  try { localStorage.setItem(BACKUP_META_KEY, JSON.stringify(meta)); } catch (e) {}
  if (meta && meta.source && meta.source !== 'auto' && meta.source !== 'idb') {
    setBackupRemind({
      lastManualAt: meta.savedAt || Date.now(),
      lastManualCount: meta.count ?? S.videos.length,
      changesSince: 0,
      dismissedAt: null,
      dismissedCount: null,
      dismissedChanges: null
    });
    renderBackupBanner();
  }
  const el = $('#backupStat');
  if (el) el.textContent = backupStatusText();
}
function jsonByteSize(str) {
  try { return new Blob([str]).size; } catch (e) { return str.length; }
}
function backupStatusText() {
  const m = getBackupMeta();
  if (!m || !m.savedAt) return 'Belum ada cadangan JSON tersimpan';
  const dt = new Date(m.savedAt);
  const when = isNaN(dt.getTime()) ? '' : `${dtfShort.format(dt)}, ${tf.format(dt)}`;
  const size = formatBytes(m.size || 0);
  const parts = [when, `${m.count ?? 0} video`, size].filter(Boolean).join(' · ');
  return `Tersimpan: ${parts}${m.location ? ` (${m.location})` : ''}`;
}
function backupFileName() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `kontenmanajemen(${d}-${mo}-${y}_${hh}-${mm}-${ss}).json`;
}
function buildBackupPayload() {
  return JSON.stringify(S);
}
function downloadJsonBlob(json, name) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
const canUseSaveFilePicker = () => !native && !inIframe && typeof window.showSaveFilePicker === 'function';

async function getLinkedJsonHandle() {
  try {
    const db = await openBackupDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readonly');
      const req = tx.objectStore(HANDLE_STORE).get('local-json');
      req.onsuccess = () => resolve(req.result ? req.result.handle : null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) { return null; }
}
async function saveLinkedJsonHandle(handle) {
  try {
    const db = await openBackupDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).put({ id: 'local-json', handle, name: handle.name || 'cadangan.json', updatedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
}
async function clearLinkedJsonHandle() {
  try {
    const db = await openBackupDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      tx.objectStore(HANDLE_STORE).delete('local-json');
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {}
  await renderBackupUI();
  toast('Tautan file JSON dilepas');
}
async function writeToLinkedHandle(handle, json, requestPerm = false) {
  if (!handle) return false;
  try {
    if (typeof handle.queryPermission === 'function') {
      let perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted' && requestPerm && typeof handle.requestPermission === 'function') {
        perm = await handle.requestPermission({ mode: 'readwrite' });
      }
      if (perm !== 'granted') return false;
    }
    const w = await handle.createWritable();
    await w.write(json);
    await w.close();
    return true;
  } catch (e) { return false; }
}

async function writeAndroidLocalFile(fileName, json) {
  if (!FS) return null;
  const relPath = `${ANDROID_BACKUP_DIR}/${fileName}`;
  for (const dir of ['DOCUMENTS', 'DATA']) {
    try {
      await FS.writeFile({ path: relPath, data: json, directory: dir, encoding: 'utf8', recursive: true });
      return { directory: dir, path: relPath, location: dir === 'DOCUMENTS' ? `Dokumen/${relPath}` : `App/${relPath}` };
    } catch (e) {}
  }
  return null;
}
async function putSnapshotRecord(rec) {
  try {
    const db = await openBackupDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORE, 'readwrite');
      tx.objectStore(BACKUP_STORE).put(rec);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    const all = await getIdbSnapshots();
    const manual = all.filter(x => !x.isAuto);
    if (manual.length > MAX_BACKUP_SNAPSHOTS) {
      const toDel = manual.slice(MAX_BACKUP_SNAPSHOTS);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(BACKUP_STORE, 'readwrite');
        const st = tx.objectStore(BACKUP_STORE);
        toDel.forEach(item => st.delete(item.id));
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }
  } catch (e) {}
}
async function getIdbSnapshots() {
  try {
    const db = await openBackupDB();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORE, 'readonly');
      const req = tx.objectStore(BACKUP_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return rows.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  } catch (e) { return []; }
}
async function listLocalBackups() {
  const out = [];
  if (FS) {
    for (const dir of ['DOCUMENTS', 'DATA']) {
      try {
        const res = await FS.readdir({ path: ANDROID_BACKUP_DIR, directory: dir });
        const files = (res && res.files) || [];
        for (const f of files) {
          const fname = typeof f === 'string' ? f : (f.name || '');
          if (!fname.toLowerCase().endsWith('.json')) continue;
          const mtime = (typeof f === 'object' && f.mtime) ? Number(f.mtime) : 0;
          const size = (typeof f === 'object' && f.size) ? Number(f.size) : 0;
          out.push({
            id: `fs:${dir}:${fname}`,
            source: 'fs',
            directory: dir,
            path: `${ANDROID_BACKUP_DIR}/${fname}`,
            name: fname,
            location: dir === 'DOCUMENTS' ? `Dokumen/${ANDROID_BACKUP_DIR}` : 'Penyimpanan internal app',
            savedAt: mtime || 0,
            size,
            count: null,
            isAuto: fname === ANDROID_AUTO_FILE
          });
        }
        if (out.length) break;
      } catch (e) {}
    }
  }
  const fsNames = new Set(out.map(x => x.name));
  const idb = await getIdbSnapshots();
  idb.forEach(r => {
    if (fsNames.has(r.name)) return;
    out.push({
      id: `idb:${r.id}`,
      rawId: r.id,
      source: 'idb',
      name: r.name,
      location: r.location || 'Penyimpanan lokal browser',
      savedAt: r.savedAt || 0,
      size: r.size || 0,
      count: typeof r.count === 'number' ? r.count : null,
      json: r.json,
      isAuto: !!r.isAuto
    });
  });
  out.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  backupCacheList = out;
  return out;
}

function scheduleAutoBackup() {
  if (S.set.autoBackup === false) return;
  if (autoBackupTimer) clearTimeout(autoBackupTimer);
  autoBackupTimer = setTimeout(() => { runAutoBackup(); }, 900);
}
async function runAutoBackup() {
  if (S.set.autoBackup === false) return;
  const json = buildBackupPayload();
  const size = jsonByteSize(json);
  const savedAt = Date.now();
  const count = S.videos.length;
  let location = 'Lokal (otomatis)';

  if (FS) {
    const written = await writeAndroidLocalFile(ANDROID_AUTO_FILE, json);
    if (written) location = written.location;
  }
  const handle = await getLinkedJsonHandle();
  if (handle) {
    const ok = await writeToLinkedHandle(handle, json, false);
    if (ok) location = handle.name || 'File JSON tertaut';
  }
  await putSnapshotRecord({
    id: 'auto-latest',
    name: ANDROID_AUTO_FILE,
    json,
    size,
    count,
    savedAt,
    location,
    isAuto: true
  });
  setBackupMeta({ savedAt, name: ANDROID_AUTO_FILE, location, count, size, source: 'auto' });
  if (sheetOpen && $('#backupHistory')) renderBackupUI();
}

async function createManualSnapshot() {
  const json = buildBackupPayload();
  const size = jsonByteSize(json);
  const savedAt = Date.now();
  const name = backupFileName(true);
  const count = S.videos.length;
  let location = 'Penyimpanan lokal aplikasi';
  if (FS) {
    const written = await writeAndroidLocalFile(name, json);
    if (written) {
      location = written.location;
      setBackupMeta({ savedAt, name, location, count, size, source: 'fs' });
      await renderBackupUI();
      toast(`Cadangan tersimpan di ${written.location}`);
      return;
    }
  }
  await putSnapshotRecord({
    id: `manual-${savedAt}`,
    name,
    json,
    size,
    count,
    savedAt,
    location,
    isAuto: false
  });
  setBackupMeta({ savedAt, name, location, count, size, source: 'idb' });
  await renderBackupUI();
  toast('Cadangan JSON lokal tersimpan');
}

let jsonSaveBusy = false;
async function saveJsonChunkedNative(name, json) {
  const CHUNK_SIZE = 200000;
  await FolderSync.beginJsonBackup({ fileName: name });
  for (let i = 0; i < json.length; i += CHUNK_SIZE) {
    const chunk = json.slice(i, i + CHUNK_SIZE);
    await FolderSync.appendJsonBackup({ chunk });
  }
  return await FolderSync.commitJsonBackup({ fileName: name });
}
async function saveJsonToDevice() {
  if (jsonSaveBusy) return;
  jsonSaveBusy = true;
  try {
    const json = buildBackupPayload();
    const name = backupFileName(false);
    const size = jsonByteSize(json);
    const savedAt = Date.now();
    const count = S.videos.length;

    // 1. Android APK: stream per-potongan ke file sementara lalu buka dialog SAF (ACTION_CREATE_DOCUMENT)
    if (hasNativeJsonSave()) {
      try {
        const useChunked = typeof FolderSync.beginJsonBackup === 'function'
          && typeof FolderSync.appendJsonBackup === 'function'
          && typeof FolderSync.commitJsonBackup === 'function';
        const r = useChunked
          ? await saveJsonChunkedNative(name, json)
          : await FolderSync.saveJsonFile({ fileName: name, content: json });
        if (r && r.cancelled) return;
        if (r && r.saved) {
          const savedName = r.fileName || name;
          setBackupMeta({ savedAt, name: savedName, location: `Storage HP/${savedName}`, count, size: r.size || size, source: 'saf' });
          toast(`JSON tersimpan di HP: ${savedName}`);
          return;
        }
      } catch (e) {
        toast('Pemilih lokasi gagal dibuka. Mencoba simpan ke folder Dokumen...');
      }
    }
    // 2. Android APK fallback: simpan langsung ke Dokumen/KontenManajemen
    if (FS) {
      const written = await writeAndroidLocalFile(name, json);
      if (written) {
        setBackupMeta({ savedAt, name, location: written.location, count, size, source: 'fs' });
        await renderBackupUI();
        toast(`JSON tersimpan di ${written.location}`);
        return;
      }
    }
    // 3. Browser dengan File System Access API (bisa pilih folder & simpan langsung)
    if (canUseSaveFilePicker()) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: 'File Cadangan JSON', accept: { 'application/json': ['.json'] } }]
        });
        const ok = await writeToLinkedHandle(handle, json, true);
        if (ok) {
          await saveLinkedJsonHandle(handle);
          const savedName = handle.name || name;
          setBackupMeta({ savedAt, name: savedName, location: `File lokal/${savedName}`, count, size, source: 'handle' });
          await renderBackupUI();
          toast(`JSON tersimpan & ditautkan: ${savedName}`);
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    // 4. Fallback universal: unduh langsung file JSON + simpan snapshot lokal
    downloadJsonBlob(json, name);
    await putSnapshotRecord({
      id: `manual-${savedAt}`,
      name,
      json,
      size,
      count,
      savedAt,
      location: 'Unduhan perangkat',
      isAuto: false
    });
    setBackupMeta({ savedAt, name, location: 'Unduhan perangkat', count, size, source: 'download' });
    await renderBackupUI();
    toast('File JSON diekspor ke perangkat');
  } catch (e) {
    toast('Gagal membuat file backup JSON');
  } finally {
    jsonSaveBusy = false;
  }
}

async function shareJsonData() {
  const json = buildBackupPayload();
  const name = backupFileName(false);
  if (FS && Share) {
    try {
      const r = await FS.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
      await Share.share({ title: 'Cadangan Konten Manajemen', files: [r.uri] });
      return;
    } catch (e) { toast('Berbagi cadangan dibatalkan atau gagal'); return; }
  }
  await exportData();
}

async function exportData() {
  const json = buildBackupPayload();
  const name = backupFileName(false);
  const size = jsonByteSize(json);
  const savedAt = Date.now();
  const count = S.videos.length;
  downloadJsonBlob(json, name);
  setBackupMeta({ savedAt, name, location: 'Unduhan perangkat', count, size, source: 'download' });
  toast('File cadangan JSON diunduh');
}

async function readBackupEntry(entry) {
  if (!entry) return null;
  if (entry.source === 'idb') return entry.json || null;
  if (entry.source === 'fs' && FS) {
    try {
      const res = await FS.readFile({ path: entry.path, directory: entry.directory, encoding: 'utf8' });
      return typeof res.data === 'string' ? res.data : null;
    } catch (e) { return null; }
  }
  return null;
}

async function renderBackupUI() {
  const statEl = $('#backupStat');
  if (statEl) statEl.textContent = backupStatusText();

  const linkRow = $('#backupLinkedRow');
  if (linkRow) {
    const handle = await getLinkedJsonHandle();
    if (handle) {
      linkRow.hidden = false;
      linkRow.className = 'backup-link-row';
      linkRow.innerHTML = `<span>Tertaut: <b>${esc(handle.name || 'cadangan.json')}</b></span><button type="button" class="backup-btn dng" data-act="unlinkjson">Putus</button>`;
    } else {
      linkRow.hidden = true;
      linkRow.innerHTML = '';
    }
  }

  const listEl = $('#backupHistory');
  const cntEl = $('#backupCountLbl');
  if (!listEl) return;
  const items = await listLocalBackups();
  if (cntEl) cntEl.textContent = items.length ? `${items.length} file` : '';
  if (!items.length) {
    listEl.innerHTML = '<p class="hint" style="margin:2px 0 0">Belum ada riwayat cadangan lokal.</p>';
    return;
  }
  listEl.innerHTML = items.map((it, idx) => {
    const dt = it.savedAt ? new Date(it.savedAt) : null;
    const when = dt && !isNaN(dt.getTime()) ? `${dtfShort.format(dt)}, ${tf.format(dt)}` : it.name;
    const title = it.isAuto ? 'Cadangan otomatis' : it.name;
    const meta = [when, it.count != null ? `${it.count} video` : '', formatBytes(it.size || 0), it.location].filter(Boolean).join(' · ');
    return `<div class="backup-item">
      <div class="backup-info">
        <b>${esc(title)}</b>
        <span>${esc(meta)}</span>
      </div>
      <div class="backup-actions">
        <button type="button" class="backup-btn" data-act="bkrestore" data-i="${idx}">Pulihkan</button>
        <button type="button" class="backup-btn ico" data-act="bkdl" data-i="${idx}" aria-label="Unduh ${esc(it.name)}" title="Unduh JSON">${I.download}</button>
        <button type="button" class="backup-btn ico dng" data-act="bkdel" data-i="${idx}" aria-label="Hapus ${esc(it.name)}" title="Hapus">${I.trash}</button>
      </div>
    </div>`;
  }).join('');
}

async function deleteBackupEntry(entry) {
  if (!entry) return;
  if (entry.source === 'fs' && FS) {
    try { await FS.deleteFile({ path: entry.path, directory: entry.directory }); } catch (e) {}
  } else if (entry.source === 'idb') {
    try {
      const db = await openBackupDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(BACKUP_STORE, 'readwrite');
        tx.objectStore(BACKUP_STORE).delete(entry.rawId);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (e) {}
  }
  await renderBackupUI();
  toast('Cadangan lokal dihapus');
}
function linkMediaStatusText() {
  if (!S.videos.length) return 'Belum ada data video';
  const unlinked = S.videos.filter(v => !hasMedia(v)).length;
  if (!unlinked) return 'Semua video sudah terhubung & siap diputar';
  return `${unlinked} dari ${S.videos.length} video belum terhubung file lokal`;
}
function cleanFileName(raw) {
  let s = String(raw || '').trim();
  try { s = decodeURIComponent(s); } catch (e) {}
  s = s.replace(/^.*[\\/]/, '');
  if (s.normalize) s = s.normalize('NFKC');
  return s.trim().toLowerCase();
}
function normBaseName(name) {
  return cleanFileName(name)
    .replace(/\.[^.]+$/, '')
    .replace(/\s*\(\d+\)$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function normCompactKey(name) {
  return normBaseName(name)
    .replace(/[-_.\s]+copy\d*$/i, '')
    .replace(/[^a-z0-9]/g, '');
}
function pickBestCandidate(list) {
  if (!list || !list.length) return null;
  if (list.length === 1) return list[0];
  return list.slice().sort((a, b) => (b.size || 0) - (a.size || 0))[0];
}
function buildFileIndex(files) {
  const byExact = new Map();
  const byStem = new Map();
  const byCompact = new Map();
  const push = (map, k, f) => {
    if (!k) return;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(f);
  };
  for (const f of files) {
    push(byExact, cleanFileName(f.name), f);
    push(byStem, normBaseName(f.name), f);
    push(byCompact, normCompactKey(f.name), f);
  }
  return { byExact, byStem, byCompact, files };
}
function findBestVideoMatch(v, idx) {
  const cands = [v.file, v.judul].filter(Boolean);
  // 1. Ukuran byte persis: tetap cocok walau nama berbeda.
  const size = v.srcSize || v.localSize || 0;
  if (size) {
    const same = idx.files.filter(f => f.size === size);
    if (same.length) {
      const names = cands.map(cleanFileName);
      return same.find(f => names.includes(cleanFileName(f.name))) || same[0];
    }
  }
  for (const c of cands) {
    const ex = cleanFileName(c);
    if (idx.byExact.has(ex)) return pickBestCandidate(idx.byExact.get(ex));
  }
  // Nama alias angka = ID MediaStore (hanya berlaku di HP yang sama).
  for (const c of cands) {
    const id = aliasId(c);
    if (!id) continue;
    const hit = idx.files.find(f => String(f.nativeUri || '').endsWith(`/video/media/${id}`));
    if (hit) return hit;
  }
  for (const c of cands) {
    const st = normBaseName(c);
    if (st && idx.byStem.has(st)) return pickBestCandidate(idx.byStem.get(st));
  }
  for (const c of cands) {
    const ck = normCompactKey(c);
    if (ck.length >= 3 && idx.byCompact.has(ck)) return pickBestCandidate(idx.byCompact.get(ck));
  }
  for (const c of cands) {
    const ck = normCompactKey(c);
    if (ck.length < 6) continue;
    const hits = idx.files.filter(f => {
      const fk = normCompactKey(f.name);
      return fk.length >= 6 && (fk.includes(ck) || ck.includes(fk));
    });
    if (hits.length) return pickBestCandidate(hits);
  }
  return null;
}
// Pemilih media Android sering memberi nama alias angka (mis. 1000012345.mp4), bukan nama asli.
const aliasId = name => (cleanFileName(name).match(/^(\d+)\.[a-z0-9]+$/) || [])[1] || '';
async function realFileName(f) {
  const id = aliasId(f.name);
  if (!id || !hasNativeFolderSync() || typeof FolderSync.resolveMediaName !== 'function') return f.name;
  try {
    const r = await FolderSync.resolveMediaName({ mediaId: id });
    if (r && r.name && (!r.size || !f.size || r.size === f.size)) return r.name;
  } catch (e) {}
  return f.name;
}
// Isi ukuran file untuk data lama, supaya ikut tersimpan di cadangan JSON.
async function backfillSizes() {
  let dirty = false;
  for (const v of S.videos) {
    if (v.srcSize) continue;
    let size = v.localSize || 0;
    if (!size && mediaIds.has(v.id)) { const rec = await getVideoFile(v.id); size = rec ? rec.size || 0 : 0; }
    if (size) { v.srcSize = size; dirty = true; }
  }
  if (dirty) save();
}
const isVideoFile = f => !!f && ((f.type && f.type.startsWith('video/')) || VIDEO_EXT_RE.test(f.name || ''));
let scannedFolders = [];
let diagFiles = [];
let diagMeta = { matched: 0, totalFound: 0, partialAccess: false };
async function collectDirVideos(dirHandle, out = [], relDir = '') {
  const curDir = relDir ? `${relDir}/${dirHandle.name}` : (dirHandle.name || 'Folder terpilih');
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file') {
      try {
        const f = await entry.getFile();
        if (isVideoFile(f)) out.push({ file: f, folder: curDir });
      } catch (e) {}
    } else if (entry.kind === 'directory') {
      try { await collectDirVideos(entry, out, curDir); } catch (e) {}
    }
  }
  return out;
}
function folderMatchCount(files) {
  const targets = S.videos.filter(v => !hasMedia(v));
  if (!targets.length) return 0;
  const idx = buildFileIndex(files);
  let n = 0;
  for (const v of targets) {
    if (findBestVideoMatch(v, idx)) n++;
  }
  return n;
}
function buildFolderGroups(entries) {
  const map = new Map();
  for (const item of entries) {
    const f = item.file || item;
    if (!isVideoFile(f)) continue;
    let folder = item.folder;
    if (!folder) {
      const rel = f.webkitRelativePath || '';
      const parts = rel.split('/').filter(Boolean);
      folder = parts.length > 1 ? parts.slice(0, -1).join('/') : 'Folder terpilih';
    }
    if (!map.has(folder)) map.set(folder, []);
    map.get(folder).push(f);
  }
  const groups = Array.from(map.entries()).map(([name, files]) => ({
    name,
    files,
    matches: folderMatchCount(files),
    selected: false
  }));
  const anyMatch = groups.some(g => g.matches > 0);
  groups.forEach(g => { g.selected = anyMatch ? g.matches > 0 : true; });
  groups.sort((a, b) => (b.matches - a.matches) || a.name.localeCompare(b.name, 'id'));
  return groups;
}
function updateFolderSyncBtn() {
  const btn = $('#folderSyncBtn');
  if (!btn) return;
  const selGroups = scannedFolders.filter(g => g.selected);
  const vidCount = selGroups.reduce((sum, g) => sum + g.files.length, 0);
  btn.textContent = selGroups.length ? `Sinkronkan (${vidCount} video)` : 'Pilih folder dulu';
  btn.disabled = !selGroups.length;
}
function renderFolderGroups() {
  const listEl = $('#folderList');
  const sumEl = $('#folderSummary');
  if (!listEl) return;
  const totalVids = scannedFolders.reduce((sum, g) => sum + g.files.length, 0);
  if (sumEl) sumEl.textContent = `${scannedFolders.length} folder · ${totalVids} video`;
  listEl.innerHTML = scannedFolders.map((g, idx) => `
    <label class="folder-item${g.selected ? ' sel' : ''}">
      <input type="checkbox" data-folder-idx="${idx}" ${g.selected ? 'checked' : ''}>
      <span class="folder-item-ico" aria-hidden="true">${I.folder}</span>
      <span class="folder-item-info">
        <span class="folder-item-name" style="display:block">${esc(g.name)}</span>
        <span class="folder-item-meta" style="display:block">${g.files.length} video${g.matches ? ` · <b>${g.matches} cocok</b>` : ''}</span>
      </span>
    </label>
  `).join('');
  updateFolderSyncBtn();
}
const inIframe = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const isAndroidUA = /Android/i.test(navigator.userAgent || '');
let dirPickerBlocked = false;
const canUseShowDirPicker = () => hasNativeFolderSync() || (!native && !inIframe && !isAndroidUA && !dirPickerBlocked && typeof window.showDirectoryPicker === 'function');
function setFolderScanMsg(text, isErr = false) {
  const el = $('#folderScanMsg');
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = '';
    el.classList.remove('err');
    return;
  }
  el.textContent = text;
  el.classList.toggle('err', isErr);
  el.hidden = false;
}
function syncFolderPickerMode() {
  const btnAuto = $('#btnAutoScanHp');
  const btnApi = $('#btnPickFolderApi');
  const lblDir = $('#lblPickFolderInput');
  const lblMulti = $('#lblPickMultiVid');
  const desc = $('#folderHeroDesc');
  if (!btnApi || !lblDir || !lblMulti) return;
  const useAuto = hasNativeAutoScan();
  const useApi = canUseShowDirPicker();
  if (btnAuto) btnAuto.hidden = !useAuto;
  btnApi.hidden = !useApi;
  lblDir.hidden = useApi;
  lblMulti.className = 'btn sec';
  lblMulti.style.marginTop = '8px';
  lblDir.className = 'btn pri';
  lblDir.style.marginTop = '16px';
  const body = $('#folderStagePick');
  if (body && lblDir.compareDocumentPosition(lblMulti) & Node.DOCUMENT_POSITION_PRECEDING) {
    body.insertBefore(lblDir, lblMulti);
  }
  if (useAuto) {
    btnApi.className = 'btn sec';
    btnApi.style.marginTop = '8px';
    if (desc) desc.textContent = 'Aplikasi bisa mencari semua video di HP Anda secara otomatis tanpa pilih folder. Atau pilih 1 folder langsung di File Manager.';
  } else if (hasNativeFolderSync()) {
    btnApi.className = 'btn pri';
    btnApi.style.marginTop = '16px';
    if (desc) desc.textContent = 'Pilih 1 folder penuh langsung dari File Manager Android. Aplikasi otomatis memindai dan langsung menyinkronkan video yang cocok.';
  } else if (native) {
    btnApi.className = 'btn pri';
    btnApi.style.marginTop = '16px';
    lblMulti.className = 'btn pri';
    lblMulti.style.marginTop = '16px';
    lblDir.className = 'btn sec';
    lblDir.style.marginTop = '8px';
    if (body && lblMulti.compareDocumentPosition(lblDir) & Node.DOCUMENT_POSITION_PRECEDING) {
      body.insertBefore(lblMulti, lblDir);
    }
    if (desc) desc.textContent = 'Di aplikasi Android, pilih beberapa video sekaligus dari folder Anda agar langsung dicocokkan otomatis. Anda juga bisa mencoba pemilih folder di bawahnya.';
  } else {
    btnApi.className = 'btn pri';
    btnApi.style.marginTop = '16px';
    if (desc) desc.textContent = 'Pilih folder utama yang berisi video Anda. Jika hanya 1 folder, langsung disinkronkan otomatis tanpa langkah tambahan.';
  }
}
async function applyScannedEntries(entries) {
  if (!entries.length) {
    setFolderScanMsg('Tidak ditemukan file video di folder tersebut. Coba pilih folder lain.', true);
    toast('Tidak ditemukan file video di folder tersebut');
    return;
  }
  const groups = buildFolderGroups(entries);
  if (!groups.length) {
    setFolderScanMsg('Tidak ditemukan file video di folder tersebut. Coba pilih folder lain.', true);
    toast('Tidak ditemukan file video di folder tersebut');
    return;
  }
  setFolderScanMsg('');
  if (groups.length === 1) {
    scannedFolders = [];
    await batchMatchVideos(groups[0].files, { openDiagOnUnmatched: true });
    return;
  }
  scannedFolders = groups;
  renderFolderGroups();
  showFolderStage('list');
}
let autoScanBusy = false;
async function autoSyncDeviceVideos({ silent = false } = {}) {
  if (!hasNativeAutoScan() || autoScanBusy) return false;
  const targets = S.videos.filter(v => !hasMedia(v));
  if (!targets.length) {
    if (!silent) toast('Semua video sudah tersinkron & siap diputar');
    return false;
  }
  autoScanBusy = true;
  try {
    if (silent) {
      if (typeof FolderSync.checkMediaPermission !== 'function') return false;
      const perm = await FolderSync.checkMediaPermission();
      if (!perm || !perm.granted) return false;
    } else {
      setFolderScanMsg('Memindai semua video di HP Anda...');
    }
    const res = await FolderSync.scanDeviceVideos();
    if (res && res.permissionDenied) {
      if (!silent) {
        setFolderScanMsg('Izin akses video ditolak. Aktifkan izin video untuk pencarian otomatis, atau pilih folder manual di bawah.', true);
        toast('Izin akses video diperlukan');
      }
      return false;
    }
    const rawFiles = (res && Array.isArray(res.files)) ? res.files : [];
    const files = rawFiles.map(f => ({
      name: f.name || 'video.mp4',
      type: f.mimeType || 'video/mp4',
      size: f.size || 0,
      folder: f.folder || '',
      nativeUri: f.uri || ''
    })).filter(f => f.nativeUri);
    if (!files.length) {
      if (!silent) {
        setFolderScanMsg('Tidak ditemukan file video di HP Anda.', true);
        toast('Tidak ditemukan file video di HP');
      }
      return false;
    }
    if (!silent) {
      setFolderScanMsg('');
      scannedFolders = [];
    }
    await batchMatchVideos(files, { silent, partialAccess: !!(res && res.partialAccess), openDiagOnUnmatched: !silent });
    return true;
  } catch (err) {
    if (!silent) {
      setFolderScanMsg('Gagal memindai video di HP. Coba pilih folder manual di bawah.', true);
      toast('Gagal memindai video di HP');
    }
    return false;
  } finally {
    autoScanBusy = false;
  }
}
function renderDiagStage() {
  const sumEl = $('#diagSummary');
  const warnEl = $('#diagPartialWarn');
  const listEl = $('#diagList');
  if (!listEl) return;
  const unmatched = S.videos.filter(v => !hasMedia(v));
  if (sumEl) {
    sumEl.innerHTML = `Ditemukan <b>${diagMeta.totalFound}</b> video · <b>${diagMeta.matched}</b> tersinkron · <b>${unmatched.length}</b> belum cocok`;
  }
  if (warnEl) warnEl.hidden = !diagMeta.partialAccess;
  if (!unmatched.length) {
    listEl.innerHTML = '<div class="diag-empty">Semua video sudah terhubung &amp; siap diputar.</div>';
    return;
  }
  const opts = diagFiles
    .map((f, idx) => `<option value="${idx}">${esc(f.name)}${f.folder ? ` (${esc(f.folder)})` : ''}</option>`)
    .join('');
  listEl.innerHTML = unmatched.map(v => `
    <div class="diag-card">
      <div class="diag-title">${esc(displayTitle(v))}</div>
      <div class="diag-expected">Nama tercatat: ${esc(v.file || '-')}</div>
      ${diagFiles.length ? `
      <div class="diag-row">
        <select class="in" id="diagSel_${v.id}" aria-label="Pilih file untuk ${esc(displayTitle(v))}">
          <option value="">Pilih file dari daftar (${diagFiles.length})...</option>
          ${opts}
        </select>
        <button type="button" class="mini" data-act="diaglink" data-id="${v.id}">Hubungkan</button>
      </div>` : '<div class="diag-expected">Tidak ada file video terdeteksi. Coba pilih folder manual.</div>'}
    </div>
  `).join('');
}
function showFolderStage(stage) {
  const isPick = stage === 'pick';
  const isList = stage === 'list';
  const isDiag = stage === 'diag';
  $('#folderStagePick').hidden = !isPick;
  $('#folderFootPick').hidden = !isPick;
  $('#folderStageList').hidden = !isList;
  $('#folderFootList').hidden = !isList;
  $('#folderStageDiag').hidden = !isDiag;
  $('#folderFootDiag').hidden = !isDiag;
  $('#folderSub').textContent = isDiag
    ? 'Hubungkan manual video yang namanya berbeda'
    : isList
      ? 'Centang folder yang ingin disinkronkan'
      : 'Cari otomatis di HP atau pilih folder';
  if (isPick) syncFolderPickerMode();
}
function openFolderModal() {
  if (!S.videos.length) { toast('Belum ada data video untuk disinkronkan'); return; }
  const unlinked = S.videos.filter(v => !hasMedia(v)).length;
  if (!unlinked) { toast('Semua video sudah tersinkron & siap diputar'); return; }
  setFolderScanMsg('');
  syncFolderPickerMode();
  if (scannedFolders.length) showFolderStage('list');
  else showFolderStage('pick');
  $('#folderScrim').hidden = false;
}
function closeFolderModal() {
  const s = $('#folderScrim');
  if (s) s.hidden = true;
}
function syncFolder() {
  if (hasNativeAutoScan()) {
    autoSyncDeviceVideos({ silent: false });
    return;
  }
  openFolderModal();
}
async function pickFolderDirectory() {
  setFolderScanMsg('');
  if (hasNativeFolderSync()) {
    try {
      setFolderScanMsg('Membuka File Manager Android & memindai folder...');
      const res = await FolderSync.pickFolder();
      if (!res || res.cancelled) {
        setFolderScanMsg('');
        return;
      }
      const entries = [];
      for (const grp of (res.folders || [])) {
        for (const f of (grp.files || [])) {
          entries.push({
            folder: grp.name || res.rootName || 'Folder terpilih',
            file: {
              name: f.name || 'video.mp4',
              type: f.mimeType || 'video/mp4',
              size: f.size || 0,
              nativeUri: f.uri || ''
            }
          });
        }
      }
      await applyScannedEntries(entries);
      return;
    } catch (err) {
      setFolderScanMsg('Gagal membuka folder di File Manager Android. Coba pilih folder lain atau gunakan "Pilih beberapa file video".', true);
      toast('Gagal membuka File Manager Android');
      return;
    }
  }
  if (!canUseShowDirPicker()) {
    syncFolderPickerMode();
    return;
  }
  try {
    const dir = await window.showDirectoryPicker({ mode: 'read' });
    setFolderScanMsg('Memindai folder dan subfolder video...');
    const entries = await collectDirVideos(dir);
    await applyScannedEntries(entries);
  } catch (err) {
    if (err && err.name === 'AbortError') {
      setFolderScanMsg('');
      return;
    }
    dirPickerBlocked = true;
    syncFolderPickerMode();
    setFolderScanMsg('Mode folder langsung tidak tersedia di browser ini. Ketuk ulang "Buka pemilih folder" atau gunakan "Pilih beberapa file video".', true);
    toast('Ketuk ulang "Buka pemilih folder"');
  }
}
async function syncSelectedFolders() {
  const selectedFiles = [];
  for (const g of scannedFolders) {
    if (g.selected) selectedFiles.push(...g.files);
  }
  if (!selectedFiles.length) { toast('Pilih minimal 1 folder'); return; }
  scannedFolders = [];
  await batchMatchVideos(selectedFiles, { openDiagOnUnmatched: true });
}
async function linkSingleVideoFile(v, hit) {
  if (!v || !hit) return false;
  if (hit.nativeUri && hasNativeFolderSync()) {
    try {
      const r = await FolderSync.copyToLocal({ sourceUri: hit.nativeUri, id: String(v.id), fileName: hit.name });
      if (!r || !r.uri) return false;
      v.localUri = r.uri;
      v.localPath = r.path || '';
      v.localSize = r.size || hit.size || 0;
      if (!v.file) v.file = hit.name;
      if (!v.thumb) {
        try {
          const tr = await FolderSync.makeThumb({ uri: r.uri });
          if (tr && tr.dataUrl) v.thumb = tr.dataUrl;
        } catch (e) {}
      }
      return true;
    } catch (e) { return false; }
  }
  const ok = await saveVideoFile(v.id, hit);
  if (!ok) return false;
  if (!v.file) v.file = hit.name;
  if (!v.thumb) {
    const th = await makeThumb(hit);
    if (th) v.thumb = th;
  }
  return true;
}
async function batchMatchVideos(fileList, { silent = false, partialAccess = false, openDiagOnUnmatched = false } = {}) {
  const files = Array.from(fileList || []).filter(isVideoFile);
  if (!files.length) { if (!silent) toast('Tidak ditemukan file video di folder tersebut'); return; }
  const idx = buildFileIndex(files);
  const targets = S.videos.filter(v => !hasMedia(v));
  if (!targets.length) {
    if (!silent) toast('Semua video sudah tersinkron');
    return;
  }
  let matched = 0;
  let dirty = false;
  if (!silent) toast(`Menyinkronkan ${files.length} video...`);
  for (const v of targets) {
    const hit = findBestVideoMatch(v, idx);
    if (!hit) continue;
    const ok = await linkSingleVideoFile(v, hit);
    if (!ok) continue;
    matched++;
    dirty = true;
  }
  if (dirty) save();
  render();
  const stEl = $('#linkMediaStat');
  if (stEl) stEl.textContent = linkMediaStatusText();
  const remaining = S.videos.filter(v => !hasMedia(v)).length;
  if (silent) {
    if (matched > 0) toast(`${matched} video otomatis tersinkron dari HP`);
    return;
  }
  if (remaining === 0) {
    closeFolderModal();
    toast(`${matched} video berhasil disinkronkan & siap diputar`);
    return;
  }
  if (!matched) toast(`0 cocok dari ${files.length} video yang ditemukan`);
  else toast(`${matched} video disinkronkan · ${remaining} belum cocok`);
  if (openDiagOnUnmatched) {
    diagFiles = files.slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
    diagMeta = { matched, totalFound: files.length, partialAccess };
    renderDiagStage();
    showFolderStage('diag');
    $('#folderScrim').hidden = false;
  }
}
function restoreFromJsonObject(d) {
  if (!d || !Array.isArray(d.videos)) {
    toast('File cadangan tidak valid');
    return;
  }
  askConfirm({
    title: 'Pulihkan cadangan?',
    message: `Semua data saat ini akan diganti dengan cadangan ini (${d.videos.length} video).`,
    confirmLabel: 'Pulihkan',
    onConfirm: async () => {
      scannedFolders = [];
      S = normalizeState(d);
      S.videos.forEach(v => { if (!v.srcSize && v.localSize) v.srcSize = v.localSize; delete v.localUri; delete v.localPath; delete v.localSize; });
      pruneExpiredUploaded(false);
      save(); render(); closeSheet();
      const unlinked = S.videos.filter(v => !hasMedia(v)).length;
      if (unlinked > 0 && hasNativeAutoScan()) {
        const autoDone = await autoSyncDeviceVideos({ silent: true });
        const stillUnlinked = S.videos.filter(v => !hasMedia(v)).length;
        if (autoDone && stillUnlinked === 0) return;
        askConfirm({
          title: 'Cari & sinkronkan video otomatis?',
          message: `Cadangan dipulihkan. Ada ${stillUnlinked} video yang belum terhubung. Aplikasi dapat mencari langsung di penyimpanan HP Anda tanpa pilih folder.`,
          confirmLabel: 'Cari otomatis',
          onConfirm: () => { autoSyncDeviceVideos({ silent: false }); }
        });
      } else if (unlinked > 0) {
        askConfirm({
          title: 'Sinkronkan folder video?',
          message: `Cadangan dipulihkan. Ada ${unlinked} video yang belum punya file lokal. Pilih 1 folder berisi video Anda agar semua otomatis terhubung & siap diputar.`,
          confirmLabel: 'Pilih folder',
          onConfirm: () => { syncFolder(); }
        });
      } else {
        toast('Cadangan dipulihkan');
      }
    }
  });
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.videos)) throw 0;
      restoreFromJsonObject(d);
    } catch (x) { toast('File cadangan tidak valid'); }
    e.target.value = '';
  };
  r.onerror = () => {
    toast('Gagal membaca file cadangan');
    e.target.value = '';
  };
  r.readAsText(f);
}

// ---------- notifikasi ----------
async function initNotif() {
  if (!LN) return;
  try {
    await LN.createChannel({ id: 'upload', name: 'Pengingat upload', description: 'Pengingat jadwal upload video', importance: 5, visibility: 1, vibration: true });
    let p = await LN.checkPermissions();
    if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await LN.requestPermissions();
  } catch (e) {}
  syncNotifs();
}
let chain = Promise.resolve();
function syncNotifs() { if (LN) chain = chain.then(doSync).catch(() => {}); }
async function doSync() {
  const pend = await LN.getPending();
  if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
  const now = Date.now(), out = [];
  for (const v of S.videos) {
    if (v.status !== 'siap' || !v.jadwal) continue;
    const t = ts(v); if (!(t > now)) continue;
    const h = remindH(v), when = `${tf.format(t)}`;
    if (h > 0 && t - h * 3600e3 > now) {
      out.push({ id: v.id * 2, title: `Upload video ${rl(h)} lagi`, body: `${displayTitle(v)} tayang pukul ${when}. Caption dan hashtag sudah siap disalin.`,
        schedule: { at: new Date(t - h * 3600e3), allowWhileIdle: true }, channelId: 'upload' });
    }
    if (S.set.atTime) {
      out.push({ id: v.id * 2 + 1, title: 'Waktunya upload video', body: `${displayTitle(v)} dijadwalkan tayang sekarang.`,
        schedule: { at: new Date(t), allowWhileIdle: true }, channelId: 'upload' });
    }
  }
  if (out.length) await LN.schedule({ notifications: out });
}

// ---------- event ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id ? +b.dataset.id : cur;
  switch (a) {
    case 'add': openForm(null); break;
    case 'open': openDetail(id); break;
    case 'play': e.stopPropagation(); openPlayer(id); break;
    case 'playdraft': {
      e.stopPropagation();
      const titleText = ($('#fProduk')?.value || '').trim() || 'Tanpa judul';
      if (draft.videoFile) openPlayerWithFile(draft.videoFile, titleText);
      else if (editing != null && hasMedia(get(editing))) openPlayer(editing);
      else { const fv = $('#fVideo'); if (fv) fv.click(); }
      break;
    }
    case 'closeplayer': closePlayer(); break;
    case 'playerprev': e.stopPropagation(); stepPlayer(-1); break;
    case 'playernext': e.stopPropagation(); stepPlayer(1); break;
    case 'openfilemgr': {
      e.stopPropagation();
      const fromPlayer = playerCur != null && !!b.closest('#playerScrim');
      openInFileManager(fromPlayer ? playerCur : id, fromPlayer, fromPlayer ? b : null);
      break;
    }
    case 'copyplayercap': {
      e.stopPropagation();
      if (playerCur === '__draft') {
        copy(liveFormCaption(), 'Caption dan hashtag', b);
        break;
      }
      const v = get(playerCur);
      if (v) copy(both(v), 'Caption dan hashtag', b);
      break;
    }
    case 'copyplayerlink': {
      e.stopPropagation();
      if (playerCur === '__draft') {
        copy($('#fLink')?.value.trim() || '', 'Link produk', b);
        break;
      }
      const v = get(playerCur);
      if (v) copy(v.link || '', 'Link produk', b);
      break;
    }
    case 'copyopenshopee': {
      e.stopPropagation();
      const capTxt = playerCur === '__draft'
        ? liveFormCaption()
        : (get(playerCur) ? both(get(playerCur)) : '');
      const hasCap = !!(capTxt && capTxt.trim());
      let copiedOk = hasCap ? await copy(capTxt, 'Caption dan hashtag', b, true) : false;
      if (hasNativeFolderSync() && typeof FolderSync.openShopee === 'function') {
        try {
          const res = await FolderSync.openShopee(hasCap ? { text: capTxt, label: 'Caption dan hashtag' } : {});
          if (res && res.copied) {
            copiedOk = true;
            markBtnCopied(b);
          }
          if (res && res.opened) {
            toast(hasCap
              ? (copiedOk
                ? (res.source === 'app' ? 'Caption & hashtag disalin · Membuka Shopee...' : 'Caption & hashtag disalin · Membuka Shopee (web)')
                : 'Gagal menyalin caption · Membuka Shopee...')
              : (res.source === 'app' ? 'Membuka Shopee...' : 'Membuka Shopee (web)'));
          } else {
            toast(hasCap ? (copiedOk ? 'Caption & hashtag disalin · Aplikasi Shopee tidak ditemukan' : 'Gagal menyalin caption · Aplikasi Shopee tidak ditemukan') : 'Aplikasi Shopee tidak ditemukan');
          }
        } catch (err) {
          toast(hasCap ? (copiedOk ? 'Caption & hashtag disalin · Gagal membuka Shopee' : 'Gagal menyalin caption · Gagal membuka Shopee') : 'Gagal membuka Shopee');
        }
      } else {
        toast(hasCap
          ? (copiedOk ? 'Caption & hashtag disalin · Buka aplikasi Shopee otomatis aktif di APK Android' : 'Gagal menyalin caption · Tekan lama caption untuk salin')
          : 'Caption & hashtag kosong · Buka aplikasi Shopee otomatis aktif di APK Android');
      }
      break;
    }
    case 'copyformcap': {
      e.stopPropagation();
      copy(liveFormCaption(), 'Caption dan hashtag', b);
      break;
    }
    case 'copyformlink': {
      e.stopPropagation();
      copy($('#fLink')?.value.trim() || '', 'Link produk', b);
      break;
    }
    case 'paste': {
      e.preventDefault();
      e.stopPropagation();
      const targetId = b.dataset.t;
      let got = false;
      let txt = '';
      if (hasNativeReadText()) {
        try {
          const r = await FolderSync.readText();
          if (r && r.ok) {
            txt = String(r.text ?? '');
            got = true;
          }
        } catch (err) {}
      }
      if (!got) {
        const syncTxt = execPasteFallback();
        if (syncTxt !== null) {
          txt = syncTxt;
          got = true;
        }
      }
      if (!got && navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        try {
          txt = await navigator.clipboard.readText();
          got = true;
        } catch (err) {}
      }
      if (got) {
        if (formPasteHandler) formPasteHandler(targetId, txt);
      } else {
        const el = $('#' + targetId);
        if (el) {
          el.focus();
          try {
            const len = (el.value || '').length;
            el.setSelectionRange(len, len);
          } catch (err) {}
        }
        toast('Tekan lama kolom lalu pilih Tempel');
      }
      break;
    }
    case 'copyfname': {
      if (playerCur === '__draft' && draft.videoFile?.name) { copy(draft.videoFile.name, 'Nama file', b); break; }
      const v = get(playerCur);
      if (v && v.file) copy(v.file, 'Nama file', b);
      break;
    }
    case 'close': closeSheet(); break;
    case 'cat': V.cat = b.dataset.v; render(); break;
    case 'st': V.st = b.dataset.v; render(); break;
    case 'platfilter':
      V.plat = (b.dataset.v === 'all' || V.plat === b.dataset.v) ? 'all' : b.dataset.v;
      render();
      break;
    case 'agendaprev':
      V.agendaMonth -= 1;
      if (V.agendaMonth < 0) { V.agendaMonth = 11; V.agendaYear -= 1; }
      V.agendaDay = null;
      V.agendaReadyOnly = false;
      render();
      break;
    case 'agendanext':
      V.agendaMonth += 1;
      if (V.agendaMonth > 11) { V.agendaMonth = 0; V.agendaYear += 1; }
      V.agendaDay = null;
      V.agendaReadyOnly = false;
      render();
      break;
    case 'agendatoday': {
      const td = new Date();
      V.agendaYear = td.getFullYear();
      V.agendaMonth = td.getMonth();
      V.agendaDay = localDayKey(td.getTime());
      V.agendaReadyOnly = false;
      render();
      break;
    }
    case 'agendaday': {
      const day = b.dataset.d;
      const nowMs = Date.now();
      const isDouble = lastAgendaTap.day === day && (nowMs - lastAgendaTap.ts) < 360;
      if (isDouble) {
        lastAgendaTap = { day: null, ts: 0 };
        V.agendaDay = day;
        V.agendaReadyOnly = true;
        if (V.st === 'sudah') V.st = 'all';
        render();
        const readyCnt = list().filter(v => !isNaN(ts(v)) && localDayKey(ts(v)) === day && v.status === 'siap').length;
        toast(readyCnt ? `Menampilkan ${readyCnt} video siap tayang` : 'Tidak ada video siap tayang di tanggal ini');
        break;
      }
      lastAgendaTap = { day, ts: nowMs };
      if (V.agendaDay === day) {
        V.agendaDay = null;
        V.agendaReadyOnly = false;
      } else {
        V.agendaDay = day;
        V.agendaReadyOnly = false;
      }
      render();
      break;
    }
    case 'agendashowall':
      V.agendaReadyOnly = false;
      render();
      break;
    case 'agendaclearday':
      V.agendaDay = null;
      V.agendaReadyOnly = false;
      render();
      break;
    case 'quickbackup':
      await saveJsonToDevice();
      break;
    case 'dismissbackup':
      dismissBackupBanner();
      break;
    case 'view':
      V.view = (b.dataset.v === 'list' || b.dataset.v === 'agenda') ? b.dataset.v : 'grid';
      try { localStorage.setItem(VIEW_KEY, V.view); } catch (x) {}
      render();
      break;
    case 'clearq': V.q = ''; $('#q').value = ''; render(); $('#q').focus(); break;
    case 'resetall':
      e.preventDefault();
      V.cat = 'all'; V.st = 'all'; V.plat = 'all'; V.agendaDay = null; V.agendaReadyOnly = false; V.q = ''; $('#q').value = ''; render();
      break;
    case 'toggletheme': {
      const next = getTheme() === 'light' ? 'dark' : 'light';
      applyTheme(next);
      toast(next === 'light' ? 'Tampilan terang aktif' : 'Tampilan gelap aktif');
      break;
    }
    case 'settheme': {
      applyTheme(b.dataset.v);
      break;
    }
    case 'settings': openSettings(); break;
    case 'savesettings': saveSettings(); break;
    case 'saveform': saveForm(); break;
    case 'edit': openForm(id); break;
    case 'dup': duplicateSchedule(id); break;
    case 'opendtpick': openDtPicker(); break;
    case 'closedtpick': closeDtPicker(); break;
    case 'dtprev': {
      dtState.month -= 1;
      if (dtState.month < 0) { dtState.month = 11; dtState.year -= 1; }
      renderDtPicker();
      break;
    }
    case 'dtnext': {
      dtState.month += 1;
      if (dtState.month > 11) { dtState.month = 0; dtState.year += 1; }
      renderDtPicker();
      break;
    }
    case 'dtday': {
      const [yy, mm, dd] = (b.dataset.d || '').split('-').map(Number);
      if (yy && mm && dd) {
        dtState.year = yy;
        dtState.month = mm - 1;
        dtState.day = dd;
        renderDtPicker();
      }
      break;
    }
    case 'dttime': {
      const [hh, mn] = (b.dataset.t || '19:00').split(':').map(Number);
      dtState.hour = hh || 0;
      dtState.min = mn || 0;
      renderDtPicker();
      break;
    }
    case 'dtclear': {
      const inp = $('#fJadwal');
      if (inp) inp.value = '';
      syncJadwalBtn();
      closeDtPicker();
      break;
    }
    case 'dtsave': {
      const inp = $('#fJadwal');
      if (inp) {
        inp.value = `${dtState.year}-${pad2(dtState.month + 1)}-${pad2(dtState.day)}T${pad2(dtState.hour)}:${pad2(dtState.min)}`;
      }
      syncJadwalBtn();
      closeDtPicker();
      break;
    }
    case 'preset': {
      const inp = $('#fJadwal');
      if (inp) inp.value = presetDate(+b.dataset.d, +b.dataset.h, +(b.dataset.m || 0));
      syncJadwalBtn();
      break;
    }
    case 'copyall': {
      e.stopPropagation();
      const v = get(id);
      if (v) copy(both(v), 'Caption dan hashtag', b);
      break;
    }
    case 'copy': {
      const v = get(cur); if (!v) break;
      const w = b.dataset.w;
      copy(w === 'cap' ? v.caption : w === 'tag' ? normTags(v.hashtag) : v.link, w === 'cap' ? 'Caption' : w === 'tag' ? 'Hashtag' : 'Link', b);
      break;
    }
    case 'togglest': {
      e.stopPropagation();
      const v = get(id); if (!v) break;
      v.status = v.status === 'sudah' ? 'siap' : 'sudah';
      v.uploadedAt = v.status === 'sudah' ? Date.now() : null;
      save(); render();
      if (!$('#playerScrim').hidden && playerCur === v.id) renderPlayerStatus(v);
      if (sheetOpen && cur === v.id && !b.closest('.card') && !b.closest('.row-card') && !b.closest('#playerScrim')) openDetail(v.id);
      toast(v.status === 'sudah' ? 'Ditandai sudah diupload' : 'Dikembalikan ke siap tayang');
      break;
    }
    case 'setst': {
      const v = get(cur); if (!v || v.status === b.dataset.v) break;
      v.status = b.dataset.v; v.uploadedAt = v.status === 'sudah' ? Date.now() : null;
      save(); render(); openDetail(cur);
      toast(v.status === 'sudah' ? 'Ditandai sudah diupload' : 'Dikembalikan ke siap tayang');
      break;
    }
    case 'toggleplat': {
      e.stopPropagation();
      const v = get(id); if (!v) break;
      const pKey = b.dataset.p;
      const pl = PLATFORMS.find(x => x.key === pKey);
      if (!pl) break;
      v.platforms = normPlatforms(v.platforms);
      v.platforms[pKey] = !v.platforms[pKey];
      let autoMarked = false;
      if (v.platforms[pKey] && v.status !== 'sudah') {
        v.status = 'sudah';
        v.uploadedAt = Date.now();
        autoMarked = true;
      }
      save(); render();
      if (!$('#playerScrim').hidden && playerCur === v.id) renderPlayerStatus(v);
      if (sheetOpen && cur === v.id && !b.closest('.card') && !b.closest('.row-card') && !b.closest('#playerScrim')) openDetail(v.id);
      toast(v.platforms[pKey] ? (autoMarked ? `Sudah diupload di ${pl.label} · Status: Sudah upload` : `Sudah diupload di ${pl.label}`) : `Batal tanda upload di ${pl.label}`);
      break;
    }
    case 'toggleformplat': {
      e.stopPropagation();
      const pKey = b.dataset.p;
      if (!PLATFORMS.some(x => x.key === pKey)) break;
      draft.platforms = normPlatforms(draft.platforms);
      draft.platforms[pKey] = !draft.platforms[pKey];
      const grid = $('#fPlatGrid');
      if (grid) grid.innerHTML = platformGridHtml(draft.platforms, 'toggleformplat');
      const platCnt = PLATFORMS.filter(pl => draft.platforms[pl.key]).length;
      const cnt = $('#fPlatCount');
      if (cnt) cnt.textContent = `${platCnt}/${PLATFORMS.length} platform`;
      if (draft.platforms[pKey]) {
        const stSel = $('#fStatus');
        if (stSel) stSel.value = 'sudah';
      }
      const stHint = $('#fStatusHint');
      if (stHint) stHint.innerHTML = platCnt > 0 ? 'Status otomatis: <b>Sudah diupload</b>' : 'Status awal video otomatis: <b>Siap tayang</b>';
      break;
    }
    case 'del': {
      const v = get(id); if (!v) break;
      askConfirm({
        title: 'Hapus video?',
        message: `"${displayTitle(v)}" akan dihapus permanen dari bank video.`,
        confirmLabel: 'Hapus',
        danger: true,
        onConfirm: () => {
          S.videos = S.videos.filter(x => x.id !== id);
          deleteVideoFile(id);
          save(); render(); closeSheet(); toast('Video dihapus');
        }
      });
      break;
    }
    case 'addcat': {
      const el = $('#sNewCat'), n = el.value.trim();
      if (n && !S.cats.includes(n)) { S.cats.push(n); save(); render(); }
      el.value = '';
      $('#catList').innerHTML = catRows();
      break;
    }
    case 'delcat': {
      const idx = +b.dataset.i, c = S.cats[idx]; if (c == null) break;
      askConfirm({
        title: 'Hapus kategori?',
        message: `Kategori "${c}" akan dihapus. Video di dalamnya tetap aman tanpa kategori.`,
        confirmLabel: 'Hapus',
        danger: true,
        onConfirm: () => {
          S.cats.splice(idx, 1);
          S.videos.forEach(v => { if (v.kat === c) v.kat = ''; });
          if (V.cat === c) V.cat = 'all';
          save(); render();
          const cl = $('#catList'); if (cl) cl.innerHTML = catRows();
          toast('Kategori dihapus');
        }
      });
      break;
    }
    case 'perm': if (!LN) { toast('Hanya tersedia di aplikasi Android'); break; } try { await LN.requestPermissions(); } catch (x) {} notifStatus(); break;
    case 'exact': if (!LN) { toast('Hanya tersedia di aplikasi Android'); break; } try { await LN.changeExactNotificationSetting(); } catch (x) {} notifStatus(); break;
    case 'testnotif': testNotif(); break;
    case 'export': exportData(); break;
    case 'exportlocal': saveJsonToDevice(); break;
    case 'snapshotnow': createManualSnapshot(); break;
    case 'sharejson': shareJsonData(); break;
    case 'unlinkjson': clearLinkedJsonHandle(); break;
    case 'bkrestore': {
      const entry = backupCacheList[+b.dataset.i];
      if (!entry) break;
      const raw = await readBackupEntry(entry);
      if (!raw) { toast('Gagal membaca cadangan lokal'); break; }
      try { restoreFromJsonObject(JSON.parse(raw)); } catch (x) { toast('File cadangan tidak valid'); }
      break;
    }
    case 'bkdl': {
      const entry = backupCacheList[+b.dataset.i];
      if (!entry) break;
      const raw = await readBackupEntry(entry);
      if (!raw) { toast('Gagal membaca cadangan lokal'); break; }
      const outName = entry.name || backupFileName(false);
      if (hasNativeJsonSave()) {
        try {
          const r = await FolderSync.saveJsonFile({ fileName: outName, content: raw });
          if (r && r.saved) toast(`JSON tersimpan di HP: ${r.fileName || outName}`);
          break;
        } catch (x) {}
      }
      downloadJsonBlob(raw, outName);
      toast('File cadangan JSON diunduh');
      break;
    }
    case 'bkdel': {
      const entry = backupCacheList[+b.dataset.i];
      if (!entry) break;
      askConfirm({
        title: 'Hapus cadangan lokal?',
        message: `Cadangan "${entry.isAuto ? 'Cadangan otomatis' : entry.name}" akan dihapus dari riwayat lokal.`,
        confirmLabel: 'Hapus',
        danger: true,
        onConfirm: () => { deleteBackupEntry(entry); }
      });
      break;
    }
    case 'batchlink': openFolderModal(); break;
    case 'autoscanhp': autoSyncDeviceVideos({ silent: false }); break;
    case 'closefolder': closeFolderModal(); break;
    case 'pickfolderdir': pickFolderDirectory(); break;
    case 'pickmultivid': { const inp = $('#batchMultiGlobal'); if (inp) inp.click(); break; }
    case 'folderreset': scannedFolders = []; showFolderStage('pick'); break;
    case 'folderall': scannedFolders.forEach(g => { g.selected = true; }); renderFolderGroups(); break;
    case 'foldernone': scannedFolders.forEach(g => { g.selected = false; }); renderFolderGroups(); break;
    case 'foldersync': syncSelectedFolders(); break;
    case 'diaglink': {
      const v = get(id);
      const sel = $('#diagSel_' + id);
      if (!v || !sel || sel.value === '') { toast('Pilih file video dulu'); break; }
      const hit = diagFiles[+sel.value];
      if (!hit) { toast('File tidak ditemukan'); break; }
      b.disabled = true;
      b.textContent = '...';
      const ok = await linkSingleVideoFile(v, hit);
      if (ok) {
        diagMeta.matched += 1;
        save(); render();
        const stEl = $('#linkMediaStat');
        if (stEl) stEl.textContent = linkMediaStatusText();
        const left = S.videos.filter(x => !hasMedia(x)).length;
        if (!left) {
          closeFolderModal();
          toast('Semua video berhasil dihubungkan & siap diputar');
        } else {
          renderDiagStage();
          toast(`"${displayTitle(v)}" terhubung · ${left} tersisa`);
        }
      } else {
        b.disabled = false;
        b.textContent = 'Hubungkan';
        toast('Gagal menghubungkan file video');
      }
      break;
    }
  }
});

$('#q').addEventListener('input', e => { V.q = e.target.value; render(); });
$('#sort').addEventListener('change', e => { V.sort = e.target.value; render(); });
$('#confirmCancel').addEventListener('click', closeConfirm);
$('#confirmOk').addEventListener('click', () => {
  const fn = confirmCb;
  closeConfirm();
  if (fn) fn();
});
$('#confirmScrim').addEventListener('click', e => { if (e.target.id === 'confirmScrim') closeConfirm(); });
$('#playerScrim').addEventListener('click', e => { if (e.target.id === 'playerScrim') closePlayer(); });
$('#playerPick').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || playerCur == null) return;
  const name = await realFileName(f);
  if (playerCur === '__draft') {
    draft.file = name;
    draft.videoFile = f;
    const fp = $('#fProduk');
    const ff = $('#fFile');
    if (ff) ff.textContent = formatBytes(f.size) ? `${name} · ${formatBytes(f.size)}` : name;
    const t = await makeThumb(f);
    if (t) draft.thumb = t;
    setThumbPreview();
    openPlayerWithFile(f, (fp && fp.value.trim()) || 'Tanpa judul');
    return;
  }
  const v = get(playerCur);
  if (!v) return;
  if (v.localPath && hasNativeFolderSync()) {
    try { await FolderSync.deleteLocalFile({ path: v.localPath }); } catch (err) {}
  }
  delete v.localUri; delete v.localPath; delete v.localSize;
  v.file = name;
  v.srcSize = f.size || 0;
  const saved = await saveVideoFile(playerCur, f);
  const t = await makeThumb(f);
  if (t) v.thumb = t;
  save(); render();
  if (sheetOpen && cur === playerCur) openDetail(playerCur);
  await openPlayer(playerCur);
  toast(saved ? 'Video disimpan & siap diputar' : 'Gagal menyimpan file video lokal');
});
$('#dtScrim').addEventListener('click', e => { if (e.target.id === 'dtScrim') closeDtPicker(); });
$('#folderScrim').addEventListener('click', e => { if (e.target.id === 'folderScrim') closeFolderModal(); });
$('#folderList').addEventListener('change', e => {
  const cb = e.target.closest('input[data-folder-idx]');
  if (!cb) return;
  const idx = +cb.dataset.folderIdx;
  if (scannedFolders[idx]) {
    scannedFolders[idx].selected = cb.checked;
    const item = cb.closest('.folder-item');
    if (item) item.classList.toggle('sel', cb.checked);
    updateFolderSyncBtn();
  }
});
$('#batchFolderGlobal').addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  if (!files.length) return;
  await applyScannedEntries(files.map(f => ({ file: f })));
});
$('#batchMultiGlobal').addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  if (!files.length) return;
  setFolderScanMsg('');
  scannedFolders = [];
  closeFolderModal();
  await batchMatchVideos(files);
});
$('#emptyImportGlobal').addEventListener('change', importData);
$('#dtHour').addEventListener('change', e => { dtState.hour = +e.target.value || 0; renderDtPicker(); });
$('#dtMin').addEventListener('change', e => { dtState.min = +e.target.value || 0; renderDtPicker(); });
(() => {
  const stage = $('#playerStage');
  if (!stage) return;
  let sx = 0, sy = 0, st = 0, tracking = false, canSwipe = false;
  let lastTapAt = 0, lastTapX = 0, lastTapY = 0, lastTouchToggleAt = 0;
  const isInVideoControls = (target, clientY) => {
    const vid = $('#playerVideo');
    if (vid && !vid.hidden && target === vid) {
      const rect = vid.getBoundingClientRect();
      if (clientY > rect.bottom - 56) return true;
    }
    return false;
  };
  const toggleFullView = () => {
    const scrim = $('#playerScrim');
    const vid = $('#playerVideo');
    if (!scrim || scrim.hidden || !vid || vid.hidden) return;
    setPlayerFullView(!scrim.classList.contains('full-view'));
  };
  stage.addEventListener('touchstart', e => {
    if (playerCur == null || e.touches.length !== 1) { tracking = false; return; }
    if (e.target.closest('.player-nav')) { tracking = false; return; }
    const touch = e.touches[0];
    if (isInVideoControls(e.target, touch.clientY)) { tracking = false; return; }
    sx = touch.clientX;
    sy = touch.clientY;
    st = Date.now();
    canSwipe = playerCur !== '__draft';
    tracking = true;
  }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!tracking || e.changedTouches.length !== 1) return;
    tracking = false;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - sx;
    const dy = touch.clientY - sy;
    const dt = Date.now() - st;
    if (canSwipe && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      lastTapAt = 0;
      stepPlayer(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20 && dt < 300) {
      const now = Date.now();
      const closeEnough = Math.hypot(touch.clientX - lastTapX, touch.clientY - lastTapY) < 42;
      if (now - lastTapAt <= 320 && closeEnough) {
        lastTapAt = 0;
        lastTouchToggleAt = now;
        if (e.cancelable) e.preventDefault();
        toggleFullView();
      } else {
        lastTapAt = now;
        lastTapX = touch.clientX;
        lastTapY = touch.clientY;
      }
    }
  }, { passive: false });
  stage.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });
  stage.addEventListener('dblclick', e => {
    if (Date.now() - lastTouchToggleAt < 500) return;
    if (e.target.closest('.player-nav')) return;
    if (isInVideoControls(e.target, e.clientY)) return;
    toggleFullView();
  });
})();
document.addEventListener('keydown', e => {
  if (!$('#playerScrim').hidden && playerCur != null && playerCur !== '__draft') {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepPlayer(-1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepPlayer(1); return; }
  }
  if (e.key === 'Escape') {
    if (!$('#confirmScrim').hidden) closeConfirm();
    else if (!$('#folderScrim').hidden) closeFolderModal();
    else if (!$('#dtScrim').hidden) closeDtPicker();
    else if (!$('#playerScrim').hidden) {
      if ($('#playerScrim').classList.contains('full-view')) setPlayerFullView(false);
      else closePlayer();
    }
    else if (sheetOpen) closeSheet();
  }
});

if (AppP) {
  AppP.addListener('backButton', () => {
    if (!$('#confirmScrim').hidden) closeConfirm();
    else if (!$('#folderScrim').hidden) closeFolderModal();
    else if (!$('#dtScrim').hidden) closeDtPicker();
    else if (!$('#playerScrim').hidden) {
      if ($('#playerScrim').classList.contains('full-view')) setPlayerFullView(false);
      else closePlayer();
    }
    else if (sheetOpen) closeSheet();
    else AppP.exitApp();
  });
  AppP.addListener('appStateChange', s => { if (s.isActive) { pruneExpiredUploaded(true); render(); syncNotifs(); autoSyncDeviceVideos({ silent: true }); } });
}
setInterval(() => { if (!document.hidden) { pruneExpiredUploaded(true); render(); } }, 60000);
const verEl = $('#appVer');
if (verEl) verEl.textContent = `v${VER}`;
applyTheme(getTheme(), false);
pruneExpiredUploaded(true);
render();
hydrateMediaIds().then(() => autoSyncDeviceVideos({ silent: true }));
initNotif();
})();
// Uji release APK otomatis tiap push ke main (2026-12-24).
