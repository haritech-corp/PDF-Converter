/* Converty — kode bersama untuk semua halaman.
   Semua pemrosesan terjadi di peramban; berkas tidak pernah diunggah. */
(function () {
'use strict';
const C = window.Converty = {};

/* ---------- Bahasa ----------
   HTML: teks Indonesia di elemen, terjemahan di atribut data-en.
   JS  : L('Indonesia', 'English') */
let lang = 'id';
try { if (localStorage.getItem('lang') === 'en') lang = 'en'; } catch (e) {}
const L = C.L = (id, en) => (lang === 'en' ? en : id);
const langListeners = [];
C.onLang = fn => langListeners.push(fn);
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-en]').forEach(el => {
    if (el.dataset.id === undefined) el.dataset.id = el.textContent;
    el.textContent = lang === 'en' ? el.dataset.en : el.dataset.id;
  });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
}
function setLang(l) {
  lang = l;
  try { localStorage.setItem('lang', l); } catch (e) {}
  applyLang();
  langListeners.forEach(fn => fn());
}

/* ---------- Utilitas ---------- */
const h = C.h = (tag, props, ...kids) => {
  const el = document.createElement(tag);
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // hanya untuk ikon statis
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  });
  kids.flat().forEach(k => { if (k !== null && k !== undefined) el.append(k); });
  return el;
};
const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const ICON = C.ICON = {
  left: svg('<path d="M15 18l-6-6 6-6"/>'), right: svg('<path d="M9 18l6-6-6-6"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), check: svg('<path d="M5 12l5 5 9-10"/>'),
  eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  down: svg('<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'), trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>'),
  undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>')
};
C.size = b => {
  if (!b) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'], i = Math.min(Math.floor(Math.log(b) / Math.log(1024)), 3);
  return (b / Math.pow(1024, i)).toFixed(i < 2 ? 0 : 1).replace('.', lang === 'id' ? ',' : '.') + ' ' + u[i];
};
C.stem = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(0, i) : n; };
C.kind = f => {
  const n = (f.name || '').toLowerCase();
  if (n.endsWith('.pdf') || f.type === 'application/pdf') return 'pdf';
  if (n.endsWith('.docx')) return 'docx';
  if (/\.(png|jpe?g|webp)$/.test(n) || /^image\/(png|jpeg|webp)$/.test(f.type)) return 'image';
  return null;
};
C.download = (blob, name) => {
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
let toastTimer;
const toast = C.toast = msg => {
  let el = document.querySelector('.toast');
  if (!el) { el = h('div', { class: 'toast', role: 'status' }); document.body.append(el); }
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 4500);
};
C.errorText = err => {
  const m = String((err && (err.name + ' ' + err.message)) || err);
  if (/password|encrypt/i.test(m)) return L('PDF ini dikunci kata sandi. Buka kuncinya dulu, lalu coba lagi.', 'This PDF is password-protected. Unlock it first, then try again.');
  if (/LIB_LOAD/.test(m)) return L('Komponen gagal dimuat. Periksa koneksi internet, lalu coba lagi.', 'A component failed to load. Check your connection and try again.');
  return L('Berkas ini tidak bisa diproses. Mungkin rusak atau formatnya tidak sesuai.', 'This file could not be processed. It may be damaged or in a different format.');
};

/* ---------- Pustaka, dimuat hanya saat diperlukan ---------- */
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/', NPM = 'https://cdn.jsdelivr.net/npm/';
const LIBS = {
  pdfjs: [CDN + 'pdf.js/3.11.174/pdf.min.js'], pdflib: [CDN + 'pdf-lib/1.17.1/pdf-lib.min.js'],
  zip: [CDN + 'jszip/3.10.1/jszip.min.js'],
  docx: [CDN + 'jszip/3.10.1/jszip.min.js', NPM + 'docx-preview@0.3.5/dist/docx-preview.min.js', CDN + 'html2canvas/1.4.1/html2canvas.min.js']
};
const scripts = {};
const script = src => scripts[src] || (scripts[src] = new Promise((ok, no) => {
  document.head.append(h('script', { src, onload: ok, onerror: () => { delete scripts[src]; no(new Error('LIB_LOAD')); } }));
}));
C.load = async (...names) => {
  for (const n of names) for (const s of LIBS[n]) await script(s);
  if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.js/3.11.174/pdf.worker.min.js';
};

/* ---------- PDF ---------- */
C.openPdf = async bytes => {
  await C.load('pdfjs');
  return pdfjsLib.getDocument({
    data: new Uint8Array(bytes).slice(), // pdf.js mengambil alih buffer, jadi beri salinan
    cMapUrl: NPM + 'pdfjs-dist@3.11.174/cmaps/', cMapPacked: true,
    standardFontDataUrl: NPM + 'pdfjs-dist@3.11.174/standard_fonts/'
  }).promise;
};
const MAX_PIXELS = 16e6; // batas kanvas Safari iOS
C.renderPage = async (pdf, n, scale) => {
  const page = await pdf.getPage(n), base = page.getViewport({ scale: 1 });
  scale = Math.min(scale, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
  const vp = page.getViewport({ scale }), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
};
C.renderWidth = async (pdf, n, px) => {
  const page = await pdf.getPage(n);
  return C.renderPage(pdf, n, px / page.getViewport({ scale: 1 }).width);
};
C.toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('canvas')), type, q));
// PDF bertanda tangan digital (termasuk yang sudah ber-e-Meterai) memuat /ByteRange
C.hasDigitalSignature = bytes => {
  const u = new Uint8Array(bytes), k = [47, 66, 121, 116, 101, 82, 97, 110, 103, 101];
  for (let i = u.indexOf(47); i !== -1; i = u.indexOf(47, i + 1)) {
    let j = 1; while (j < k.length && u[i + j] === k[j]) j++;
    if (j === k.length) return true;
  }
  return false;
};
C.confirmSigned = bytes => !C.hasDigitalSignature(bytes) || window.confirm(L(
  'PDF ini sudah memuat tanda tangan digital atau e-Meterai. Mengubahnya akan membuat segel digital itu tidak valid. Tetap lanjutkan?',
  'This PDF already carries a digital signature or e-Meterai. Changing it will invalidate that digital seal. Continue anyway?'));

/* ---------- Gambar ---------- */
C.loadImage = blob => new Promise((ok, no) => {
  const url = URL.createObjectURL(blob), img = new Image();
  img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 60000); };
  img.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); };
  img.src = url;
});
function jpegOrientation(buf) {
  const v = new DataView(buf);
  if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return 1;
  try {
    for (let o = 2; o + 4 < v.byteLength;) {
      const m = v.getUint16(o), len = v.getUint16(o + 2);
      if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949, d = t + v.getUint32(t + 4, le);
        for (let i = 0, n = v.getUint16(d, le); i < n; i++)
          if (v.getUint16(d + 2 + i * 12, le) === 0x0112) return v.getUint16(d + 10 + i * 12, le);
        return 1;
      }
      if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) return 1;
      o += 2 + len;
    }
  } catch (e) {}
  return 1;
}
C.imageCanvas = img => {
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (img.naturalWidth * img.naturalHeight)));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  return c;
};
C.addImagePage = async (doc, file, mode) => {
  const img = await C.loadImage(file), buf = await file.arrayBuffer(), u = new Uint8Array(buf);
  const isJpg = u[0] === 0xFF && u[1] === 0xD8, isPng = u[0] === 0x89 && u[1] === 0x50;
  let emb;
  try {
    // Foto ponsel sering menyimpan rotasi di EXIF, yang diabaikan PDF
    if (isJpg && jpegOrientation(buf) === 1) emb = await doc.embedJpg(buf);
    else if (isPng) emb = await doc.embedPng(buf);
  } catch (e) {}
  if (!emb) {
    const c = C.imageCanvas(img), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    emb = await doc.embedJpg(await (await C.toBlob(c, 'image/jpeg', .93)).arrayBuffer());
  }
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (mode === 'a4') {
    const land = iw > ih, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89, m = 28;
    const r = Math.min((pw - m * 2) / iw, (ph - m * 2) / ih);
    doc.addPage([pw, ph]).drawImage(emb, { x: (pw - iw * r) / 2, y: (ph - ih * r) / 2, width: iw * r, height: ih * r });
  } else {
    const r = Math.min(.75, 14000 / Math.max(iw, ih));
    doc.addPage([iw * r, ih * r]).drawImage(emb, { x: 0, y: 0, width: iw * r, height: ih * r });
  }
};

/* ---------- Word → PDF ---------- */
C.docxToPdf = async (file, onProgress) => {
  await C.load('docx', 'pdflib');
  const host = h('div', { class: 'docx-stage', 'aria-hidden': 'true' });
  document.body.append(host);
  try {
    await docx.renderAsync(await file.arrayBuffer(), host, host, { className: 'dx', inWrapper: false, breakPages: true, experimental: true, useBase64URL: true });
    await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    const out = await PDFLib.PDFDocument.create(), secs = [...host.querySelectorAll('section.dx')];
    for (let s = 0; s < secs.length; s++) {
      if (onProgress) onProgress(s + 1, secs.length);
      const sec = secs[s], css = getComputedStyle(sec), w = sec.offsetWidth, full = sec.offsetHeight;
      const pageH = parseFloat(css.minHeight) || w * 1.4142;
      const art = sec.querySelector('article') || sec, box = sec.getBoundingClientRect(), ab = art.getBoundingClientRect();
      const top = art === sec ? parseFloat(css.paddingTop) : ab.top - box.top;
      const bottom = art === sec ? parseFloat(css.paddingBottom) : box.bottom - ab.bottom;
      const k = Math.min(2, 16000 / full, Math.sqrt(6e7 / (w * full)));
      const shot = await html2canvas(sec, { scale: k, backgroundColor: '#ffffff', logging: false, useCORS: true });
      const put = async c => {
        const e = await out.embedJpg(await (await C.toBlob(c, 'image/jpeg', .92)).arrayBuffer());
        const pw = w * .75, ph = pageH * .75;
        out.addPage([pw, ph]).drawImage(e, { x: 0, y: 0, width: pw, height: ph });
      };
      const blank = () => {
        const c = document.createElement('canvas'); c.width = shot.width; c.height = Math.round(pageH * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return [c, x];
      };
      if (full <= pageH * 1.01) { const [c, x] = blank(); x.drawImage(shot, 0, 0); await put(c); continue; }
      // Bagian lebih panjang dari satu halaman: potong di baris kosong agar teks tidak terbelah
      const sx = shot.getContext('2d', { willReadFrequently: true });
      const T = Math.round(top * k), foot = Math.min(bottom, pageH * .25) * k, end = shot.height - Math.round(bottom * k);
      const room = Math.floor(pageH * k - T - foot);
      const isBlank = y => {
        const d = sx.getImageData(0, y, shot.width, 1).data;
        for (let i = 0; i < d.length; i += 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) return false;
        return true;
      };
      for (let y = T; y < end - 2;) {
        let cut = Math.min(y + room, end);
        if (cut < end) for (let t = cut; t > cut - room * .3; t--) if (isBlank(t)) { cut = t; break; }
        const [c, x] = blank();
        x.drawImage(shot, 0, 0, shot.width, T, 0, 0, shot.width, T);
        x.drawImage(shot, 0, y, shot.width, cut - y, 0, T, shot.width, cut - y);
        x.drawImage(shot, 0, end, shot.width, shot.height - end, 0, c.height - (shot.height - end), shot.width, shot.height - end);
        await put(c); y = cut;
      }
    }
    return new Uint8Array(await out.save());
  } finally { host.remove(); }
};
C.toPdfBytes = async (file, imageMode) => {
  const k = C.kind(file);
  if (k === 'pdf') return new Uint8Array(await file.arrayBuffer());
  if (k === 'docx') return C.docxToPdf(file);
  await C.load('pdflib');
  const d = await PDFLib.PDFDocument.create();
  await C.addImagePage(d, file, imageMode); return new Uint8Array(await d.save());
};

/* ---------- Penampil ---------- */
C.view = async (blob, name) => {
  const body = h('div', { class: 'viewer-body' }, h('p', { class: 'viewer-msg' }, L('Memuat pratinjau…', 'Loading preview…')));
  const count = h('span', { class: 'muted' });
  const dlg = h('dialog', { class: 'viewer', 'aria-label': name },
    h('div', { class: 'viewer-head' }, h('strong', {}, name), count,
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': L('Tutup', 'Close'), html: ICON.x, onclick: () => dlg.close() })), body);
  let pdf, io;
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (io) io.disconnect(); if (pdf) pdf.destroy(); dlg.remove(); document.body.classList.remove('locked'); });
  document.body.append(dlg); document.body.classList.add('locked'); dlg.showModal();
  try {
    const f = blob.name ? blob : new File([blob], name, { type: blob.type });
    if (C.kind(f) === 'image') { const img = await C.loadImage(f); img.alt = name; body.replaceChildren(img); return; }
    pdf = await C.openPdf(await C.toPdfBytes(f));
    if (!dlg.isConnected) { pdf.destroy(); return; }
    count.textContent = pdf.numPages + ' ' + L('halaman', pdf.numPages === 1 ? 'page' : 'pages');
    body.replaceChildren();
    io = new IntersectionObserver(es => es.forEach(async e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      try { e.target.append(await C.renderWidth(pdf, +e.target.dataset.n, e.target.clientWidth * Math.min(devicePixelRatio || 1, 2))); } catch (x) {}
    }), { root: body, rootMargin: '400px' });
    for (let n = 1; n <= pdf.numPages; n++) {
      const v = (await pdf.getPage(n)).getViewport({ scale: 1 });
      const p = h('div', { class: 'viewer-page', 'data-n': n, style: 'aspect-ratio:' + v.width + '/' + v.height });
      body.append(p); io.observe(p);
    }
  } catch (err) { console.error(err); body.replaceChildren(h('p', { class: 'viewer-msg' }, C.errorText(err))); }
};

/* ---------- Pilih & seret berkas ---------- */
const ACCEPT = { pdf: '.pdf,application/pdf', image: '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp', docx: '.docx' };
C.picker = (zone, { kinds, multiple, onFiles }) => {
  const input = h('input', { type: 'file', accept: kinds.map(k => ACCEPT[k]).join(','), multiple: !!multiple, hidden: true });
  zone.after(input);
  const take = list => {
    const all = [...list], ok = all.filter(f => kinds.includes(C.kind(f)));
    if (ok.length < all.length) toast(L('Sebagian berkas dilewati karena formatnya tidak didukung di alat ini.', 'Some files were skipped because this tool does not support their format.'));
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };
  zone.addEventListener('click', () => input.click());
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  let depth = 0;
  document.addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; document.body.classList.add('dropping'); } });
  document.addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; document.body.classList.remove('dropping'); } });
  document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; document.body.classList.remove('dropping'); take(e.dataTransfer.files); });
  takeHandoff().then(fs => { if (fs && fs.length) take(fs); });
  return { open: () => input.click() };
};

/* Beranda → alat: berkas dititipkan sebentar di IndexedDB perangkat, lalu dihapus */
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('converty', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('handoff');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
C.handoff = async files => {
  const d = await db();
  await new Promise((ok, no) => { const t = d.transaction('handoff', 'readwrite'); t.objectStore('handoff').put({ files, at: Date.now() }, 'f'); t.oncomplete = ok; t.onerror = () => no(t.error); });
};
async function takeHandoff() {
  try {
    const wanted = location.hash === '#berkas';
    if (wanted) history.replaceState(null, '', location.pathname + location.search);
    const d = await db();
    const v = await new Promise((ok, no) => {
      const t = d.transaction('handoff', 'readwrite'), s = t.objectStore('handoff'), g = s.get('f');
      g.onsuccess = () => s.delete('f'); t.oncomplete = () => ok(g.result); t.onerror = () => no(t.error);
    });
    return wanted && v && Date.now() - v.at < 600000 ? v.files : null;
  } catch (e) { return null; }
}

/* ---------- Daftar berkas dengan pratinjau ---------- */
C.tray = (el, { reorder, onChange }) => {
  let items = [], seq = 0, dragging = null;
  const move = (from, to) => { if (to < 0 || to >= items.length) return; items.splice(to, 0, items.splice(from, 1)[0]); draw(); };
  async function thumb(it) {
    try {
      const k = C.kind(it.file);
      if (k === 'image') { it.thumb = await C.loadImage(it.file); it.info = it.thumb.naturalWidth + '×' + it.thumb.naturalHeight; }
      else {
        const pdf = await C.openPdf(await C.toPdfBytes(it.file));
        it.pages = pdf.numPages; it.thumb = await C.renderWidth(pdf, 1, 320); pdf.destroy();
      }
      it.thumb.className = 'thumb-img';
    } catch (err) { console.error(err); it.error = C.errorText(err); }
    draw();
  }
  const btn = (icon, label, fn, off) => h('button', { class: 'icon-btn', type: 'button', 'aria-label': label, title: label, html: ICON[icon], disabled: off, onclick: fn });
  function draw() {
    el.replaceChildren(...items.map((it, i) => {
      const meta = [it.pages ? it.pages + ' ' + L('hlm', it.pages === 1 ? 'page' : 'pages') : it.info, C.size(it.file.size)].filter(Boolean).join(' · ');
      const li = h('li', { class: 'file-card' + (it.error ? ' bad' : ''), draggable: reorder && items.length > 1 ? 'true' : null },
        h('button', { class: 'thumb', type: 'button', 'aria-label': L('Lihat ', 'View ') + it.file.name, onclick: () => C.view(it.file, it.file.name) },
          it.thumb || h('span', { class: it.error ? 'thumb-err' : 'spin' }, it.error ? '!' : ''),
          h('span', { class: 'thumb-hint', html: ICON.eye }), reorder ? h('span', { class: 'order' }, String(i + 1)) : null),
        h('div', { class: 'file-meta' }, h('span', { class: 'fname', title: it.file.name }, it.file.name), h('span', { class: 'muted' }, it.error || meta)),
        h('div', { class: 'file-actions' },
          reorder ? [btn('left', L('Geser ke depan', 'Move earlier'), () => move(i, i - 1), i === 0), btn('right', L('Geser ke belakang', 'Move later'), () => move(i, i + 1), i === items.length - 1)] : null,
          btn('trash', L('Hapus dari daftar', 'Remove from list'), () => { items.splice(i, 1); draw(); })));
      li.addEventListener('dragstart', e => { dragging = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); li.classList.add('moving'); });
      li.addEventListener('dragend', () => { dragging = null; li.classList.remove('moving'); });
      li.addEventListener('dragover', e => { if (dragging !== null) e.preventDefault(); });
      li.addEventListener('drop', e => { if (dragging !== null) { e.preventDefault(); const d = dragging; dragging = null; move(d, i); } });
      return li;
    }));
    onChange(items);
  }
  C.onLang(draw);
  return {
    async add(files) {
      const fresh = files.filter(f => !items.some(i => i.file.name === f.name && i.file.size === f.size && i.file.lastModified === f.lastModified)).map(file => ({ id: ++seq, file }));
      items.push(...fresh); draw();
      for (const it of fresh) await thumb(it); // satu per satu agar ponsel tidak kehabisan memori
    },
    files: () => items.filter(i => !i.error).map(i => i.file)
  };
};

/* ---------- Status & hasil ---------- */
C.job = (btn, out, fn) => btn.addEventListener('click', async () => {
  btn.disabled = true; btn.classList.add('busy');
  const msg = h('span'), bar = h('i');
  out.replaceChildren(h('div', { class: 'progress', role: 'status' }, msg, h('b', {}, bar)));
  const step = (text, frac) => { msg.textContent = text; bar.style.width = Math.round((frac || 0) * 100) + '%'; return new Promise(r => setTimeout(r)); };
  try {
    const res = await fn(step);
    if (!res) { out.replaceChildren(); return; }
    await C.showResult(out, res);
  } catch (err) { console.error(err); out.replaceChildren(h('p', { class: 'error', role: 'alert' }, C.errorText(err))); }
  finally { btn.disabled = false; btn.classList.remove('busy'); }
});
C.showResult = async (out, { items, note, zipName, extra }) => {
  const rows = items.slice(0, 30).map(o => h('li', {},
    h('div', { class: 'file-meta' }, h('span', { class: 'fname' }, o.name), h('span', { class: 'muted' }, o.note || C.size(o.blob.size))),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => C.view(o.blob, o.name) }, L('Lihat', 'View')),
    h('button', { class: 'btn' + (items.length > 1 ? ' ghost' : ''), type: 'button', onclick: () => C.download(o.blob, o.name) }, L('Unduh', 'Download'))));
  let zipBtn = null;
  if (items.length > 1) {
    await C.load('zip');
    const z = new JSZip(), used = {};
    items.forEach(o => { let n = o.name; if (used[n]) n = C.stem(n) + '-' + (used[n] + 1) + n.slice(C.stem(n).length); used[o.name] = (used[o.name] || 0) + 1; z.file(n, o.blob); });
    const zb = await z.generateAsync({ type: 'blob' });
    zipBtn = h('button', { class: 'btn', type: 'button', onclick: () => C.download(zb, zipName) }, L('Unduh semua (.zip)', 'Download all (.zip)'));
  }
  out.replaceChildren(h('section', { class: 'result' },
    h('div', { class: 'result-head' }, h('span', { class: 'tick', html: ICON.check }), h('div', {}, h('h2', {}, L('Berkas siap', 'Your file is ready')), note ? h('p', {}, note) : null), zipBtn),
    h('ul', {}, rows), extra || null));
  out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
};

/* ---------- Kerangka halaman ---------- */
const mark = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 7a3 3 0 013-3h11v18a3 3 0 01-3 3H4z" fill="#ffb627"/><path d="M12 10h10l6 6v9a3 3 0 01-3 3H12z" fill="#0f766e"/><path d="M22 10l6 6h-6z" fill="#8fd3c8"/></svg>';
const TOOLS = [['gabung', 'Gabung PDF', 'Merge PDF'], ['kompres', 'Kompres', 'Compress'], ['word-pdf', 'Word ke PDF', 'Word to PDF'], ['gambar-pdf', 'Gambar ke PDF', 'Image to PDF'], ['pdf-gambar', 'PDF ke Gambar', 'PDF to Image'], ['sign', 'Tanda Tangan', 'Sign'], ['meterai', 'e-Meterai', 'e-Meterai']];
const here = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
const link = ([f, id, en]) => h('a', { href: f + '.html', 'data-en': en, 'aria-current': f === here ? 'page' : null }, id);
document.querySelector('[data-header]').append(h('div', { class: 'wrap bar' },
  h('a', { class: 'brand', href: 'index.html', html: mark + '<span>Converty</span>' }),
  h('nav', { class: 'tools-nav', 'aria-label': 'Converty' }, TOOLS.map(link)),
  h('div', { class: 'lang', role: 'group', 'aria-label': 'Bahasa / Language' }, ['id', 'en'].map(l => h('button', { type: 'button', 'data-lang': l, onclick: () => setLang(l) }, l.toUpperCase())))));
document.querySelector('[data-footer]').append(h('div', { class: 'wrap foot' },
  h('p', { 'data-en': 'Files are processed in your browser and never uploaded.' }, 'Berkas diproses di peramban Anda dan tidak pernah diunggah.'),
  h('p', { class: 'by' }, 'Converty · haritech')));
document.body.append(h('div', { class: 'drop-veil', 'aria-hidden': 'true' }, h('p', { 'data-en': 'Drop your files' }, 'Lepaskan berkas')));
const cur = document.querySelector('.tools-nav [aria-current]');
if (cur) cur.parentNode.scrollLeft = cur.offsetLeft - 60;
applyLang();
})();
