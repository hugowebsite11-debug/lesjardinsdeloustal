/* ─────────────────────────────────────────
   Visionneuse photo plein écran (toutes les galeries du site)
   Téléphone : on fait glisser les photos avec le doigt (comme l'app Photos),
   glisser vers le bas pour fermer, double-tap pour zoomer, bouton retour du téléphone = fermer.
   Ordinateur : flèches à l'écran et au clavier, Échap pour fermer.

   Utilisation : ljdoGallery.open(photos, index)
     photos = ['images/a.jpg', …]  ou  [{ src: 'images/a.jpg', caption: 'Légende' }, …]
   ───────────────────────────────────────── */
(function () {
  const LANG = (document.documentElement.lang || 'fr').slice(0, 2);
  const T = {
    fr: { close: 'Fermer', prev: 'Photo précédente', next: 'Photo suivante', label: 'Photos' },
    en: { close: 'Close', prev: 'Previous photo', next: 'Next photo', label: 'Photos' },
    es: { close: 'Cerrar', prev: 'Foto anterior', next: 'Foto siguiente', label: 'Fotos' },
    nl: { close: 'Sluiten', prev: 'Vorige foto', next: 'Volgende foto', label: "Foto's" },
  }[LANG] || { close: 'Fermer', prev: 'Photo précédente', next: 'Photo suivante', label: 'Photos' };

  let root, track, countEl, capEl, thumbsEl, prevBtn, nextBtn;
  let photos = [];
  let current = 0;
  let isOpen = false;
  let lockedY = 0;
  let pushedState = false;
  let lastFocus = null;

  function build() {
    root = document.createElement('div');
    root.className = 'pv';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', T.label);
    root.innerHTML = `
      <div class="pv-top">
        <span class="pv-count" aria-live="polite"></span>
        <button class="pv-close" type="button" aria-label="${T.close}">✕</button>
      </div>
      <div class="pv-track"></div>
      <button class="pv-nav pv-prev" type="button" aria-label="${T.prev}">‹</button>
      <button class="pv-nav pv-next" type="button" aria-label="${T.next}">›</button>
      <div class="pv-bottom">
        <p class="pv-cap"></p>
        <div class="pv-thumbs"></div>
        <div class="pv-dots" aria-hidden="true"></div>
      </div>`;
    document.body.appendChild(root);
    track = root.querySelector('.pv-track');
    countEl = root.querySelector('.pv-count');
    capEl = root.querySelector('.pv-cap');
    thumbsEl = root.querySelector('.pv-thumbs');
    prevBtn = root.querySelector('.pv-prev');
    nextBtn = root.querySelector('.pv-next');

    root.querySelector('.pv-close').addEventListener('click', () => close());
    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));

    // Ordinateur : clic sur le fond noir (à côté de la photo) = fermer
    track.addEventListener('click', (e) => {
      if (e.target.classList.contains('pv-slide') && !isTouch()) close();
    });

    // Photo affichée = celle qui est au centre après le glissement
    let raf = 0;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== current && i >= 0 && i < photos.length) { resetZoom(); setCurrent(i); }
      });
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') goTo(current - 1);
      if (e.key === 'ArrowRight') goTo(current + 1);
    });
    window.addEventListener('resize', () => { if (isOpen) jump(current); });
    window.addEventListener('popstate', () => { if (isOpen) { pushedState = false; close(); } });

    setupSwipeDown();
    setupDoubleTap();
  }

  const isTouch = () => window.matchMedia('(hover: none)').matches;

  function render() {
    track.innerHTML = photos.map((p, i) => `
      <div class="pv-slide"><img src="${p.src}" alt="${(p.caption || '').replace(/"/g, '&quot;')}" ${Math.abs(i - current) > 1 ? 'loading="lazy"' : ''} decoding="async" draggable="false"></div>`).join('');
    thumbsEl.innerHTML = photos.length > 1 ? photos.map((p, i) => `
      <button type="button" class="pv-thumb" data-i="${i}" aria-label="${i + 1} / ${photos.length}"><img src="${p.src}" alt="" loading="lazy" decoding="async"></button>`).join('') : '';
    thumbsEl.querySelectorAll('.pv-thumb').forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.i))));
    // Téléphone : petits points (les miniatures chargeraient toutes les photos d'un coup)
    root.querySelector('.pv-dots').innerHTML = photos.length > 1 ? photos.map(() => '<span></span>').join('') : '';
    root.classList.toggle('is-single', photos.length < 2);
  }

  function setCurrent(i) {
    current = i;
    countEl.textContent = photos.length > 1 ? `${i + 1} / ${photos.length}` : '';
    capEl.textContent = photos[i].caption || '';
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === photos.length - 1;
    thumbsEl.querySelectorAll('.pv-thumb').forEach((b, k) => b.classList.toggle('is-active', k === i));
    root.querySelectorAll('.pv-dots span').forEach((d, k) => d.classList.toggle('is-active', k === i));
    // Charger tout de suite la photo affichée et ses voisines (glissement sans écran noir)
    track.querySelectorAll('.pv-slide img').forEach((img, k) => { if (Math.abs(k - i) <= 1) img.loading = 'eager'; });
    const t = thumbsEl.children[i];
    if (t) thumbsEl.scrollTo({ left: t.offsetLeft - thumbsEl.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' });
  }

  function jump(i) {
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = i * track.clientWidth;
    track.style.scrollBehavior = '';
  }
  function goTo(i) {
    if (i < 0 || i >= photos.length) return;
    resetZoom();
    track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    setCurrent(i);
  }

  function lockPage() {
    lockedY = window.scrollY;
    const b = document.body.style;
    b.position = 'fixed'; b.top = `-${lockedY}px`; b.left = '0'; b.right = '0'; b.width = '100%';
  }
  function unlockPage() {
    const b = document.body.style;
    b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = '';
    const html = document.documentElement, prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, lockedY);
    html.style.scrollBehavior = prev;
  }

  function open(list, index) {
    if (!root) build();
    photos = (list || []).map((p) => (typeof p === 'string' ? { src: p } : p)).filter((p) => p && p.src);
    if (!photos.length) return;
    current = Math.min(Math.max(index || 0, 0), photos.length - 1);
    lastFocus = document.activeElement;
    render();
    root.style.removeProperty('--pv-drag');
    root.classList.add('open');
    isOpen = true;
    lockPage();
    jump(current);
    setCurrent(current);
    requestAnimationFrame(() => { root.classList.add('show'); jump(current); });
    // Bouton « retour » du téléphone : ferme la visionneuse au lieu de quitter la page
    try { history.pushState({ pv: 1 }, ''); pushedState = true; } catch (e) { pushedState = false; }
    root.querySelector('.pv-close').focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    resetZoom();
    root.classList.remove('show');
    unlockPage();
    setTimeout(() => {
      if (isOpen) return;
      root.classList.remove('open');
      track.innerHTML = '';
      thumbsEl.innerHTML = '';
    }, 250);
    if (pushedState) { pushedState = false; try { history.back(); } catch (e) {} }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ── Glisser vers le bas pour fermer ── */
  function setupSwipeDown() {
    let x0 = 0, y0 = 0, dy = 0, mode = null;
    track.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || zoomed()) { mode = 'skip'; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dy = 0; mode = null;
    }, { passive: true });
    track.addEventListener('touchmove', (e) => {
      if (mode === 'skip' || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - x0;
      dy = e.touches[0].clientY - y0;
      if (!mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) mode = Math.abs(dy) > Math.abs(dx) && dy > 0 ? 'down' : 'side';
      if (mode === 'down') {
        e.preventDefault();
        root.classList.add('is-dragging');
        root.style.setProperty('--pv-drag', Math.max(0, dy) + 'px');
        root.style.setProperty('--pv-fade', String(Math.max(0.25, 1 - dy / 450)));
      }
    }, { passive: false });
    const end = () => {
      if (mode === 'down') {
        root.classList.remove('is-dragging');
        if (dy > 110) close();
        root.style.removeProperty('--pv-drag');
        root.style.removeProperty('--pv-fade');
      }
      mode = null;
    };
    track.addEventListener('touchend', end);
    track.addEventListener('touchcancel', end);
  }

  /* ── Double-tap (ou double-clic) pour zoomer sur la photo ── */
  let zoomImg = null;
  const zoomed = () => !!zoomImg;
  function resetZoom() {
    if (!zoomImg) return;
    const slide = zoomImg.parentElement;
    zoomImg.style.width = zoomImg.style.height = zoomImg.style.margin = '';
    slide.classList.remove('is-zoomed');
    slide.scrollLeft = 0; slide.scrollTop = 0;
    zoomImg = null;
    track.classList.remove('is-locked');
  }
  function toggleZoom(img, cx, cy) {
    if (zoomImg) { resetZoom(); return; }
    const slide = img.parentElement;
    const r = img.getBoundingClientRect();
    const Z = 2.5;
    const w = r.width * Z, h = r.height * Z;
    const sw = slide.clientWidth, sh = slide.clientHeight;
    slide.classList.add('is-zoomed');
    track.classList.add('is-locked');
    zoomImg = img;
    // Agrandi ×2.5 ; on se déplace dedans avec le doigt, centré sur l'endroit touché
    img.style.width = w + 'px';
    img.style.height = h + 'px';
    img.style.margin = `${Math.max(0, (sh - h) / 2)}px ${Math.max(0, (sw - w) / 2)}px`;
    slide.scrollLeft = (cx - r.left) * Z - sw / 2;
    slide.scrollTop = (cy - r.top) * Z - sh / 2;
  }
  function setupDoubleTap() {
    let lastTap = 0;
    track.addEventListener('dblclick', (e) => {
      const img = e.target.closest('.pv-slide img');
      if (img && !isTouch()) toggleZoom(img, e.clientX, e.clientY);
    });
    track.addEventListener('touchend', (e) => {
      const img = e.target.closest('.pv-slide img');
      if (!img || e.changedTouches.length !== 1) return;
      const now = Date.now();
      if (now - lastTap < 300) {
        e.preventDefault();
        toggleZoom(img, e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        lastTap = 0;
      } else lastTap = now;
    });
  }

  window.ljdoGallery = { open, close };
})();
