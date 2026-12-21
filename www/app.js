(() => {
'use strict';
const VER = '1.0.0';
const KEY = 'vam.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  close: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
  trash: svg('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>'),
  film: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v16M16 4v16"/>', 'width="38" height="38"')
};

// ---------- data ----------
const Cap = window.Capacitor || {};
const native = !!(Cap.isNativePlatform && Cap.isNativePlatform());
const P = native ? (Cap.Plugins || {}) : {};
const LN = P.LocalNotifications, AppP = P.App, FS = P.Filesystem, Share = P.Share;

const def = () => ({
  videos: [], cats: ['Fashion Anak', 'Tas Wanita', 'Tas Anak'], nextId: 1,
  set: { store: 'Hanszy Store', remind: 1, atTime: true }
});
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && Array.isArray(d.videos)) return Object.assign(def(), d, { set: Object.assign(def().set, d.set || {}) });
  } catch (e) {}
  return def();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Penyimpanan penuh. Hapus beberapa video atau buat cadangan dulu.'); }
  syncNotifs();
}
const V = { cat: 'all', st: 'all', q: '' };
let cur = null, editing = null, draft = {}, sheetOpen = false;
const get = id => S.videos.find(v => v.id === id);

// ---------- waktu ----------
const dtf = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dtfShort = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const tf = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
const ts = v => v.jadwal ? new Date(v.jadwal).getTime() : NaN;
const late = v => v.status === 'siap' && ts(v) < Date.now();
function rel(t) {
  const diff = t - Date.now(), m = Math.round(Math.abs(diff) / 60000);
  let x;
  if (m < 60) x = `${Math.max(m, 1)} menit`;
  else if (m < 48 * 60) x = `${Math.round(m / 60)} jam`;
  else x = `${Math.round(m / 1440)} hari`;
  return diff > 0 ? `dalam ${x}` : `terlambat ${x}`;
}
const rl = h => h === 0.5 ? '30 menit' : h === 24 ? '1 hari' : `${h} jam`;
const remindH = v => v.remind == null ? S.set.remind : v.remind;
function toInput(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function defaultDate() { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return d; }

// ---------- render ----------
function stat(n, l, cls = '') { return `<div class="${cls}"><b>${n}</b><span>${l}</span></div>`; }
function chip(act, val, label, n, on) {
  return `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(val)}">${esc(label)}${n == null ? '' : `<i>${n}</i>`}</button>`;
}
function pill(v) {
  if (v.status === 'sudah') return `<span class="pill ok">${I.check}Sudah upload</span>`;
  if (late(v)) return `<span class="pill late">${I.clock}Terlambat</span>`;
  return `<span class="pill wait">${I.clock}Siap tayang</span>`;
}
function list() {
  const q = V.q.trim().toLowerCase();
  return S.videos.filter(v =>
    (V.cat === 'all' || (V.cat === '_none' ? !v.kat : v.kat === V.cat)) &&
    (V.st === 'all' || (V.st === 'telat' ? late(v) : v.status === V.st)) &&
    (!q || [v.judul, v.produk, v.caption, v.hashtag].join(' ').toLowerCase().includes(q))
  ).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'siap' ? -1 : 1;
    const ta = isNaN(ts(a)) ? 8.64e15 : ts(a), tb = isNaN(ts(b)) ? 8.64e15 : ts(b);
    return a.status === 'siap' ? ta - tb : tb - ta;
  });
}
function card(v) {
  const t = ts(v), has = !isNaN(t);
  let l1 = 'Belum dijadwalkan', l2 = '';
  if (has) {
    l1 = dtfShort.format(t);
    l2 = v.status === 'sudah' ? `${tf.format(t)}, sudah diupload` : `${tf.format(t)}, ${rel(t)}`;
  }
  const bg = v.thumb ? `style="background-image:url('${v.thumb}')"` : '';
  return `<article class="card" data-act="open" data-id="${v.id}">
    <div class="thumb" ${bg}>
      ${v.thumb ? '' : `<div class="noimg">${I.film}</div>`}
      <div>${pill(v)}${v.badge ? `<div class="badge">${esc(v.badge)}</div>` : ''}</div>
      <div class="ttl">${esc(v.judul)}</div>
    </div>
    <div class="meta">
      <div class="when"><b>${esc(l1)}</b><span class="${late(v) ? 'late' : ''}">${esc(l2)}</span></div>
      <button class="icon-btn" data-act="copyall" data-id="${v.id}" aria-label="Salin caption dan hashtag">${I.copy}</button>
    </div></article>`;
}
function render() {
  const vs = S.videos;
  const siap = vs.filter(v => v.status === 'siap').length, telat = vs.filter(late).length;
  $('#storeName').textContent = S.set.store || '';
  $('#stats').innerHTML = stat(vs.length, 'Video') + stat(siap, 'Siap tayang') + stat(vs.length - siap, 'Sudah upload') + (telat ? stat(telat, 'Terlambat', 'warn') : '');
  const none = vs.filter(v => !v.kat).length;
  $('#cats').innerHTML = chip('cat', 'all', 'Semua Kategori', vs.length, V.cat === 'all') +
    S.cats.map(c => chip('cat', c, c, vs.filter(v => v.kat === c).length, V.cat === c)).join('') +
    (none ? chip('cat', '_none', 'Tanpa kategori', none, V.cat === '_none') : '');
  $('#sts').innerHTML = chip('st', 'all', 'Semua', vs.length, V.st === 'all') +
    chip('st', 'siap', 'Siap tayang', siap, V.st === 'siap') +
    chip('st', 'sudah', 'Sudah upload', vs.length - siap, V.st === 'sudah') +
    (telat ? chip('st', 'telat', 'Terlambat', telat, V.st === 'telat') : '');
  const items = list();
  $('#grid').innerHTML = items.map(card).join('');
  const e = $('#empty');
  e.hidden = items.length > 0;
  if (!items.length) {
    e.innerHTML = vs.length
      ? '<b>Tidak ada video yang cocok</b>Ubah filter kategori, status, atau kata pencarian.'
      : '<b>Belum ada video</b>Tekan Tambah Video untuk menyimpan video, caption, hashtag, dan jadwal upload.';
  }
}

// ---------- sheet ----------
function openSheet(html) {
  const s = $('#sheet'); s.innerHTML = html; s.scrollTop = 0;
  s.classList.add('on'); $('#scrim').classList.add('on'); sheetOpen = true;
}
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); sheetOpen = false; }
let tt;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400);
}
async function copy(text, label) {
  if (!text || !text.trim()) { toast(`${label} masih kosong`); return; }
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
  }
  toast(`${label} disalin`);
}
const both = v => [v.caption, v.hashtag].filter(x => x && x.trim()).join('\n\n');

// ---------- detail ----------
function openDetail(id) {
  const v = get(id); if (!v) return; cur = id;
  const t = ts(v), has = !isNaN(t), h = remindH(v);
  let info = '<small>Jadwal upload</small><b>Belum dijadwalkan</b>';
  if (has) {
    info = `<small>Jadwal upload</small><b>${dtf.format(t)}, ${tf.format(t)}</b>`;
    if (v.status === 'sudah') info += '<small>Sudah diupload, pengingat dimatikan</small>';
    else {
      info += `<small class="${late(v) ? 'late' : ''}">${rel(t)}</small>`;
      if (t > Date.now()) {
        if (h > 0 && t - h * 3600e3 > Date.now()) info += `<small>Pengingat ${rl(h)} sebelum tayang, pukul ${tf.format(t - h * 3600e3)}</small>`;
        else if (h > 0) info += '<small>Waktu pengingat sudah lewat, notifikasi hanya muncul saat waktu tayang</small>';
        else info += '<small>Tanpa pengingat sebelum tayang</small>';
      }
    }
  }
  openSheet(`
    <div class="grab"></div>
    <div class="sh-head"><div><h3>${esc(v.judul)}</h3>${v.produk ? `<p>${esc(v.produk)}</p>` : ''}</div>
      <button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button></div>
    <div class="seg" role="group" aria-label="Status upload">
      <button class="siap ${v.status === 'siap' ? 'on' : ''}" data-act="setst" data-v="siap">Siap tayang</button>
      <button class="sudah ${v.status === 'sudah' ? 'on' : ''}" data-act="setst" data-v="sudah">Sudah diupload</button>
    </div>
    <div class="info">${info}</div>
    <div class="fh"><b>Caption</b><button class="mini" data-act="copy" data-w="cap">${I.copy}Salin</button></div>
    <div class="box">${v.caption ? esc(v.caption) : '<em>Belum ada caption</em>'}</div>
    <div class="fh"><b>Hashtag</b><button class="mini" data-act="copy" data-w="tag">${I.copy}Salin</button></div>
    <div class="box tag">${v.hashtag ? esc(v.hashtag) : '<em>Belum ada hashtag</em>'}</div>
    ${v.link ? `<div class="fh"><b>Link produk</b><button class="mini" data-act="copy" data-w="link">${I.copy}Salin</button></div><div class="box">${esc(v.link)}</div>` : ''}
    <button class="btn pri" data-act="copyall" data-id="${v.id}">${I.copy}Salin caption dan hashtag</button>
    ${v.file ? `<p class="hint">File video: ${esc(v.file)}${v.kat ? `, kategori ${esc(v.kat)}` : ''}</p>` : (v.kat ? `<p class="hint">Kategori ${esc(v.kat)}</p>` : '')}
    <div class="row2">
      <button class="btn sec" data-act="edit" data-id="${v.id}">${I.edit}Ubah</button>
      <button class="btn dng" data-act="del" data-id="${v.id}">${I.trash}Hapus</button>
    </div>`);
}

// ---------- form ----------
const normTags = s => s.split(/[\s,]+/).filter(Boolean).map(t => t.startsWith('#') ? t : '#' + t).join(' ');
function openForm(id) {
  const v = id ? get(id) : null;
  editing = v ? v.id : null;
  draft = { thumb: v ? v.thumb || '' : '', file: v ? v.file || '' : '' };
  const rem = v && v.remind != null ? String(v.remind) : '';
  const ro = [['', `Ikuti pengaturan (${rl(S.set.remind)} sebelum)`], ['0', 'Tanpa pengingat'], ['0.5', '30 menit sebelum'], ['1', '1 jam sebelum'], ['2', '2 jam sebelum'], ['3', '3 jam sebelum'], ['6', '6 jam sebelum'], ['12', '12 jam sebelum'], ['24', '1 hari sebelum']];
  openSheet(`
    <div class="grab"></div>
    <div class="sh-head"><div><h3>${v ? 'Ubah video' : 'Tambah video'}</h3></div>
      <button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button></div>

    <div class="picker">
      <div class="pv" id="fThumb">${draft.thumb ? '' : 'Belum ada cover'}</div>
      <div class="pbtns">
        <label class="mini">${I.film.replace('width="38" height="38"', 'width="16" height="16"')}Pilih video<input type="file" id="fVideo" accept="video/*" hidden></label>
        <label class="mini">Pilih gambar cover<input type="file" id="fCover" accept="image/*" hidden></label>
        <div class="fname" id="fFile">${esc(draft.file)}</div>
      </div>
    </div>
    <p class="hint">Video tetap ada di galeri HP. Aplikasi menyimpan cover dan nama file agar mudah dicari saat upload.</p>

    <label class="l" for="fJudul">Judul video</label>
    <input class="in" id="fJudul" value="${esc(v ? v.judul : '')}" placeholder="Contoh: G&Z Handbag Syal Hati Cream">
    <label class="l" for="fProduk">Nama produk <small>opsional</small></label>
    <input class="in" id="fProduk" value="${esc(v ? v.produk : '')}">
    <label class="l" for="fBadge">Label di cover <small>opsional</small></label>
    <input class="in" id="fBadge" value="${esc(v ? v.badge : '')}" placeholder="★ 4.9 | 10RB+ Terjual">

    <label class="l" for="fCat">Kategori</label>
    <select class="in" id="fCat">
      <option value="">Tanpa kategori</option>
      ${S.cats.map(c => `<option ${v && v.kat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
      <option value="__new">Kategori baru...</option>
    </select>
    <input class="in" id="fCatNew" placeholder="Nama kategori baru" hidden style="margin-top:8px">

    <label class="l" for="fCap">Caption</label>
    <textarea class="in" id="fCap" placeholder="Tulis caption video">${esc(v ? v.caption : '')}</textarea>
    <label class="l" for="fTag">Hashtag <small>pisahkan dengan spasi, tanda # otomatis</small></label>
    <textarea class="in" id="fTag" style="min-height:70px" placeholder="fashionanak tasanak racunshopee">${esc(v ? v.hashtag : '')}</textarea>
    <label class="l" for="fLink">Link produk <small>opsional</small></label>
    <input class="in" id="fLink" type="url" inputmode="url" value="${esc(v ? v.link : '')}" placeholder="https://s.shopee.co.id/...">

    <label class="l" for="fJadwal">Tanggal dan jam upload</label>
    <input class="in" id="fJadwal" type="datetime-local" value="${esc(v ? v.jadwal : toInput(defaultDate()))}">
    <label class="l" for="fRemind">Pengingat</label>
    <select class="in" id="fRemind">${ro.map(([k, t]) => `<option value="${k}" ${k === rem ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label class="l" for="fStatus">Status</label>
    <select class="in" id="fStatus">
      <option value="siap" ${!v || v.status === 'siap' ? 'selected' : ''}>Siap tayang</option>
      <option value="sudah" ${v && v.status === 'sudah' ? 'selected' : ''}>Sudah diupload</option>
    </select>
    <p class="hint">Pengingat hanya berbunyi selama status Siap tayang.</p>

    <button class="btn pri" data-act="saveform">Simpan</button>
    <button class="btn sec" data-act="close">Batal</button>`);

  setThumbPreview();
  $('#fCat').onchange = e => { $('#fCatNew').hidden = e.target.value !== '__new'; if (e.target.value === '__new') $('#fCatNew').focus(); };
  $('#fVideo').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    draft.file = f.name; $('#fFile').textContent = f.name;
    const t = await makeThumb(f);
    if (t) { draft.thumb = t; setThumbPreview(); } else toast('Cover tidak bisa dibuat otomatis. Pilih gambar cover.');
  };
  $('#fCover').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const t = await makeThumb(f);
    if (t) { draft.thumb = t; setThumbPreview(); } else toast('Gambar tidak bisa dibaca');
  };
}
function setThumbPreview() {
  const el = $('#fThumb'); if (!el) return;
  el.style.backgroundImage = draft.thumb ? `url('${draft.thumb}')` : '';
  el.textContent = draft.thumb ? '' : 'Belum ada cover';
}
function coverDraw(src, w, h) {
  const W = 300, H = 533, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = Math.max(W / w, H / h), dw = w * r, dh = h * r;
  x.fillStyle = '#241810'; x.fillRect(0, 0, W, H);
  x.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return c.toDataURL('image/jpeg', 0.72);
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
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
    v.onerror = () => done(null);
    v.onloadedmetadata = () => { try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch (e) { done(null); } };
    v.onseeked = () => { try { done(coverDraw(v, v.videoWidth, v.videoHeight)); } catch (e) { done(null); } };
  });
}
function saveForm() {
  const judul = $('#fJudul').value.trim();
  if (!judul) { toast('Isi judul video dulu'); $('#fJudul').focus(); return; }
  let kat = $('#fCat').value;
  if (kat === '__new') { kat = $('#fCatNew').value.trim(); if (kat && !S.cats.includes(kat)) S.cats.push(kat); }
  const rem = $('#fRemind').value;
  const o = {
    judul, produk: $('#fProduk').value.trim(), badge: $('#fBadge').value.trim(), kat,
    caption: $('#fCap').value.trim(), hashtag: normTags($('#fTag').value), link: $('#fLink').value.trim(),
    jadwal: $('#fJadwal').value, remind: rem === '' ? null : +rem, status: $('#fStatus').value,
    thumb: draft.thumb, file: draft.file
  };
  if (editing) {
    const v = get(editing), was = v.status;
    Object.assign(v, o);
    if (o.status === 'sudah' && was !== 'sudah') v.uploadedAt = Date.now();
  } else {
    S.videos.push(Object.assign({ id: S.nextId++, created: Date.now() }, o, o.status === 'sudah' ? { uploadedAt: Date.now() } : {}));
  }
  save(); render(); closeSheet(); toast('Video tersimpan');
}

// ---------- pengaturan ----------
function openSettings() {
  openSheet(`
    <div class="grab"></div>
    <div class="sh-head"><div><h3>Pengaturan</h3></div><button class="icon-btn" data-act="close" aria-label="Tutup">${I.close}</button></div>
    <label class="l" for="sStore">Nama toko</label>
    <input class="in" id="sStore" value="${esc(S.set.store)}">
    <label class="l" for="sRemind">Pengingat bawaan sebelum tayang</label>
    <select class="in" id="sRemind">${[0.5, 1, 2, 3, 6, 12, 24].map(h => `<option value="${h}" ${S.set.remind === h ? 'selected' : ''}>${rl(h)} sebelum</option>`).join('')}</select>
    <label class="toggle"><span>Bunyikan juga tepat saat waktu tayang</span><input type="checkbox" id="sAt" ${S.set.atTime ? 'checked' : ''}></label>

    <div class="fh"><b>Notifikasi</b></div>
    <div class="info"><small id="nStat">${native ? 'Memeriksa izin...' : 'Notifikasi hanya aktif di aplikasi Android'}</small></div>
    <div class="row2">
      <button class="btn sec" data-act="perm">Izinkan notifikasi</button>
      <button class="btn sec" data-act="exact">Alarm tepat waktu</button>
    </div>
    <button class="btn sec" data-act="testnotif">Tes notifikasi 5 detik</button>

    <div class="fh"><b>Kategori</b></div>
    <div class="catlist" id="catList">${catRows()}</div>
    <div class="addrow"><input class="in" id="sNewCat" placeholder="Kategori baru"><button class="mini" data-act="addcat">Tambah</button></div>

    <div class="fh"><b>Cadangan data</b></div>
    <div class="row2">
      <button class="btn sec" data-act="export">Ekspor</button>
      <label class="btn sec" style="cursor:pointer">Impor<input type="file" id="sImport" accept=".json,application/json" hidden></label>
    </div>
    <button class="btn pri" data-act="savesettings">Simpan pengaturan</button>
    <p class="ver">Bank Video Affiliate versi ${VER}</p>`);
  $('#sImport').onchange = importData;
  notifStatus();
}
const catRows = () => S.cats.length ? S.cats.map((c, i) => `<div class="catrow"><span>${esc(c)}</span><button data-act="delcat" data-i="${i}" aria-label="Hapus ${esc(c)}">${I.trash}</button></div>`).join('') : '<p class="hint">Belum ada kategori</p>';
async function notifStatus() {
  if (!LN) return;
  try {
    const p = await LN.checkPermissions(); let ex = '';
    try { const e = await LN.checkExactNotificationSetting(); ex = e.exact_alarm === 'granted' ? 'alarm tepat waktu aktif' : 'alarm tepat waktu belum aktif'; } catch (e) {}
    const el = $('#nStat'); if (el) el.textContent = `Izin notifikasi: ${p.display === 'granted' ? 'aktif' : 'belum aktif'}${ex ? `, ${ex}` : ''}`;
  } catch (e) {}
}
function saveSettings() {
  S.set.store = $('#sStore').value.trim(); S.set.remind = +$('#sRemind').value; S.set.atTime = $('#sAt').checked;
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
async function exportData() {
  const json = JSON.stringify(S), name = `cadangan-video-affiliate-${new Date().toISOString().slice(0, 10)}.json`;
  if (FS && Share) {
    try {
      const r = await FS.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
      await Share.share({ title: 'Cadangan Bank Video Affiliate', files: [r.uri] });
    } catch (e) { toast('Cadangan dibatalkan atau gagal'); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click();
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.videos)) throw 0;
      if (!confirm(`Ganti semua data dengan cadangan ini (${d.videos.length} video)?`)) return;
      S = Object.assign(def(), d, { set: Object.assign(def().set, d.set || {}) });
      save(); render(); closeSheet(); toast('Cadangan dipulihkan');
    } catch (x) { toast('File cadangan tidak valid'); }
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
      out.push({ id: v.id * 2, title: `Upload video ${rl(h)} lagi`, body: `${v.judul} tayang pukul ${when}. Caption dan hashtag sudah siap disalin.`,
        schedule: { at: new Date(t - h * 3600e3), allowWhileIdle: true }, channelId: 'upload' });
    }
    if (S.set.atTime) {
      out.push({ id: v.id * 2 + 1, title: 'Waktunya upload video', body: `${v.judul} dijadwalkan tayang sekarang.`,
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
    case 'close': closeSheet(); break;
    case 'cat': V.cat = b.dataset.v; render(); break;
    case 'st': V.st = b.dataset.v; render(); break;
    case 'settings': openSettings(); break;
    case 'savesettings': saveSettings(); break;
    case 'saveform': saveForm(); break;
    case 'edit': openForm(id); break;
    case 'copyall': { e.stopPropagation(); const v = get(id); if (v) copy(both(v), 'Caption dan hashtag'); break; }
    case 'copy': { const v = get(cur); if (!v) break; const w = b.dataset.w;
      copy(w === 'cap' ? v.caption : w === 'tag' ? v.hashtag : v.link, w === 'cap' ? 'Caption' : w === 'tag' ? 'Hashtag' : 'Link'); break; }
    case 'setst': {
      const v = get(cur); if (!v || v.status === b.dataset.v) break;
      v.status = b.dataset.v; v.uploadedAt = v.status === 'sudah' ? Date.now() : null;
      save(); render(); openDetail(cur);
      toast(v.status === 'sudah' ? 'Ditandai sudah diupload' : 'Dikembalikan ke siap tayang'); break;
    }
    case 'del': {
      const v = get(id); if (!v) break;
      if (!confirm(`Hapus "${v.judul}"?`)) break;
      S.videos = S.videos.filter(x => x.id !== id); save(); render(); closeSheet(); toast('Video dihapus'); break;
    }
    case 'addcat': { const el = $('#sNewCat'), n = el.value.trim(); if (n && !S.cats.includes(n)) { S.cats.push(n); save(); render(); } el.value = ''; $('#catList').innerHTML = catRows(); break; }
    case 'delcat': {
      const c = S.cats[+b.dataset.i]; if (c == null) break;
      if (!confirm(`Hapus kategori "${c}"? Video di dalamnya menjadi tanpa kategori.`)) break;
      S.cats.splice(+b.dataset.i, 1); S.videos.forEach(v => { if (v.kat === c) v.kat = ''; });
      if (V.cat === c) V.cat = 'all';
      save(); render(); $('#catList').innerHTML = catRows(); break;
    }
    case 'perm': if (!LN) { toast('Hanya tersedia di aplikasi Android'); break; } try { await LN.requestPermissions(); } catch (x) {} notifStatus(); break;
    case 'exact': if (!LN) { toast('Hanya tersedia di aplikasi Android'); break; } try { await LN.changeExactNotificationSetting(); } catch (x) {} notifStatus(); break;
    case 'testnotif': testNotif(); break;
    case 'export': exportData(); break;
  }
});
$('#q').addEventListener('input', e => { V.q = e.target.value; render(); });

if (AppP) {
  AppP.addListener('backButton', () => { if (sheetOpen) closeSheet(); else AppP.exitApp(); });
  AppP.addListener('appStateChange', s => { if (s.isActive) { render(); syncNotifs(); } });
}
setInterval(() => { if (!document.hidden) render(); }, 60000);
render();
initNotif();
})();
