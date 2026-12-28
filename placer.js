/* Converty — menaruh cap (tanda tangan / penanda) di atas halaman.
   Posisi disimpan sebagai pecahan halaman yang TERLIHAT, sehingga pratinjau
   dan hasil selalu sama di layar ukuran apa pun. */
(function () {
'use strict';
const C = window.Converty, { h, L, ICON } = C;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

C.placer = (root, { onChange }) => {
  let doc = null, page = 0, marks = [], sel = null, seq = 0, token = 0;
  const canvasBox = h('div', { class: 'sheet-canvas' }), layer = h('div', { class: 'sheet-layer' });
  const sheet = h('div', { class: 'sheet' }, canvasBox, layer);
  const pos = h('span', { class: 'page-pos' });
  const prev = h('button', { class: 'icon-btn', type: 'button', html: ICON.left, onclick: () => go(page - 1) });
  const next = h('button', { class: 'icon-btn', type: 'button', html: ICON.right, onclick: () => go(page + 1) });
  const pager = h('div', { class: 'pager' }, prev, pos, next), tools = h('div', { class: 'mark-tools' });
  root.replaceChildren(h('div', { class: 'stage-bar' }, pager, tools), h('div', { class: 'stage' }, sheet));

  const heightOf = m => m.w * doc.pages[m.page].w / m.ar / doc.pages[m.page].h;
  const fit = m => {
    if (heightOf(m) > 1) m.w = m.ar * doc.pages[m.page].h / doc.pages[m.page].w;
    m.w = clamp(m.w, .04, 1);
    m.x = clamp(m.x, 0, 1 - m.w); m.y = clamp(m.y, 0, Math.max(0, 1 - heightOf(m)));
  };
  const paint = (el, m) => { el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; el.style.width = m.w * 100 + '%'; };
  const current = () => marks.find(m => m.id === sel);
  const scale = (m, f) => { const cx = m.x + m.w / 2, cy = m.y + heightOf(m) / 2; m.w = clamp(m.w * f, .04, 1); m.x = cx - m.w / 2; m.y = cy - heightOf(m) / 2; fit(m); };

  function drawTools() {
    const m = current();
    const b = (icon, label, fn) => h('button', { class: 'icon-btn', type: 'button', html: ICON[icon], title: label, 'aria-label': label, onclick: fn });
    tools.replaceChildren(...(m ? [
      b('minus', L('Perkecil', 'Smaller'), () => { scale(m, 1 / 1.12); drawMarks(); }),
      b('plus', L('Perbesar', 'Larger'), () => { scale(m, 1.12); drawMarks(); }),
      doc.pages.length > 1 ? h('button', { class: 'btn ghost small', type: 'button', onclick: () => {
        doc.pages.forEach((_, i) => { if (i !== m.page && !marks.some(o => o.page === i && o.src === m.src)) { const n = { ...m, id: ++seq, page: i }; fit(n); marks.push(n); } });
        C.toast(L('Ditaruh di semua halaman.', 'Placed on every page.')); changed();
      } }, L('Ke semua halaman', 'All pages')) : null,
      b('trash', L('Hapus', 'Delete'), () => remove(m))
    ].filter(Boolean) : []));
  }
  const remove = m => { marks = marks.filter(o => o !== m); sel = null; drawMarks(); changed(); };
  const changed = () => onChange(marks);

  function drawMarks() {
    layer.replaceChildren(...marks.filter(m => m.page === page).map(m => {
      const img = h('img', { src: m.src, alt: '', draggable: 'false' });
      const grip = h('span', { class: 'grip', 'aria-hidden': 'true' });
      const el = h('div', { class: 'mark-box' + (m.id === sel ? ' on' : ''), tabindex: '0', role: 'button', 'aria-label': L('Cap. Geser dengan tombol panah, hapus dengan Delete.', 'Mark. Move with arrow keys, remove with Delete.') }, img, grip);
      paint(el, m);
      el.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId);
        if (sel !== m.id) { sel = m.id; layer.querySelectorAll('.on').forEach(o => o.classList.remove('on')); el.classList.add('on'); drawTools(); }
        const r = layer.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, o = { ...m }, resizing = e.target === grip;
        const mv = ev => {
          const dx = (ev.clientX - sx) / r.width, dy = (ev.clientY - sy) / r.height;
          if (resizing) { m.w = clamp(o.w + dx, .04, Math.min(1 - o.x, (1 - o.y) * m.ar * doc.pages[m.page].h / doc.pages[m.page].w)); }
          else { m.x = o.x + dx; m.y = o.y + dy; fit(m); }
          paint(el, m);
        };
        const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      });
      el.addEventListener('focus', () => { if (sel !== m.id) { sel = m.id; layer.querySelectorAll('.on').forEach(o => o.classList.remove('on')); el.classList.add('on'); drawTools(); } });
      el.addEventListener('keydown', e => {
        const s = e.shiftKey ? .05 : .01, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (k) { e.preventDefault(); m.x += k[0]; m.y += k[1]; fit(m); paint(el, m); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(m); }
      });
      return el;
    }));
    drawTools();
  }
  sheet.addEventListener('pointerdown', () => { if (sel !== null) { sel = null; drawMarks(); } });

  async function go(n) {
    page = clamp(n, 0, doc.pages.length - 1); sel = null;
    const p = doc.pages[page], mine = ++token;
    sheet.style.aspectRatio = p.w + '/' + p.h; sheet.style.setProperty('--ar', p.w / p.h);
    canvasBox.replaceChildren(h('span', { class: 'spin' }));
    pager.hidden = doc.pages.length < 2;
    pos.textContent = L('Hlm ', 'Page ') + (page + 1) + ' / ' + doc.pages.length;
    prev.disabled = page === 0; next.disabled = page === doc.pages.length - 1;
    prev.setAttribute('aria-label', L('Halaman sebelumnya', 'Previous page')); next.setAttribute('aria-label', L('Halaman berikutnya', 'Next page'));
    drawMarks();
    const px = Math.max(sheet.clientWidth, 300) * Math.min(devicePixelRatio || 1, 2);
    const c = doc.img || await C.renderWidth(doc.pdf, page + 1, px);
    if (mine === token) canvasBox.replaceChildren(c);
  }
  C.onLang(() => { if (doc) go(page); });

  return {
    async loadPdf(bytes) {
      const pdf = await C.openPdf(bytes), pages = [];
      for (let i = 1; i <= pdf.numPages; i++) { const v = (await pdf.getPage(i)).getViewport({ scale: 1 }); pages.push({ w: v.width, h: v.height, vp: v }); }
      if (doc && doc.pdf) doc.pdf.destroy();
      doc = { pdf, bytes, pages }; marks = []; await go(0); changed();
    },
    async loadImage(file) {
      const img = await C.loadImage(file);
      if (doc && doc.pdf) doc.pdf.destroy();
      doc = { img, pages: [{ w: img.naturalWidth, h: img.naturalHeight }] }; marks = []; await go(0); changed();
    },
    add(src, ar, w, x, y) {
      const m = { id: ++seq, page, src, ar, w, x: 0, y: 0 };
      fit(m); m.x = x === undefined ? .92 - m.w : x; m.y = y === undefined ? .86 - heightOf(m) : y; fit(m);
      const off = marks.filter(o => o.page === page).length * .04; m.x -= off; m.y -= off; fit(m);
      marks.push(m); sel = m.id; drawMarks(); changed();
    },
    goLast: () => go(doc.pages.length - 1),
    pages: () => doc.pages, marks: () => marks,
    async exportPdf() {
      await C.load('pdflib');
      const d = await PDFLib.PDFDocument.load(doc.bytes, { updateMetadata: false }), cache = {};
      for (const m of marks) {
        const e = cache[m.src] || (cache[m.src] = await d.embedPng(m.src)), p = doc.pages[m.page], hh = heightOf(m);
        // Sudut kiri-bawah yang terlihat → koordinat PDF. Ini juga menangani halaman berotasi dan CropBox.
        const [x, y] = p.vp.convertToPdfPoint(m.x * p.w, (m.y + hh) * p.h);
        d.getPage(m.page).drawImage(e, { x, y, width: m.w * p.w, height: hh * p.h, rotate: PDFLib.degrees(p.vp.rotation) });
      }
      return new Blob([await d.save()], { type: 'application/pdf' });
    },
    async exportImage(type) {
      const c = C.imageCanvas(doc.img), x = c.getContext('2d');
      if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(doc.img, 0, 0, c.width, c.height);
      for (const m of marks) { const i = new Image(); i.src = m.src; await i.decode(); x.drawImage(i, m.x * c.width, m.y * c.height, m.w * c.width, heightOf(m) * c.height); }
      return C.toBlob(c, type, .94);
    }
  };
};
})();
