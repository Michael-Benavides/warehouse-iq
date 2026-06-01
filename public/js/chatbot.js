(() => {
  const fab = document.getElementById('fabAi');
  const panel = document.getElementById('aiPanel');
  const close = document.getElementById('aiClose');
  const form = document.getElementById('aiForm');
  const input = document.getElementById('aiInput');
  const box = document.getElementById('aiMessages');
  const STORAGE_KEY = 'warehouseiq_ai_fab_pos_v1';
  const GAP = 12;

  function add(role, text) {
    if (!box) return;
    const d = document.createElement('div');
    d.className = 'bubble ' + (role === 'user' ? 'user' : 'bot');
    d.textContent = text;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
  }

  function safeText(v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    return String(v);
  }

  function tryParseJson(text) {
    if (typeof text !== 'string') return null;
    const t = text.trim();
    if (!t.startsWith('{') || !t.endsWith('}')) return null;
    try {
      return JSON.parse(t);
    } catch {
      return null;
    }
  }

  function renderRichInto(container, payload) {
    const blocks = Array.isArray(payload?.blocks) ? payload.blocks : [];
    if (!blocks.length) {
      container.textContent = safeText(payload?.text || '');
      return;
    }

    container.textContent = '';
    blocks.forEach((b) => {
      if (!b || typeof b !== 'object') return;
      const type = b.type;

      if (type === 'title') {
        const el = document.createElement('div');
        el.className = 'ai-title';
        el.textContent = safeText(b.text);
        container.appendChild(el);
        return;
      }

      if (type === 'text') {
        const el = document.createElement('div');
        el.className = 'ai-text';
        el.textContent = safeText(b.text);
        container.appendChild(el);
        return;
      }

      if (type === 'table') {
        if (b.title) {
          const title = document.createElement('div');
          title.className = 'ai-table-title';
          title.textContent = safeText(b.title);
          container.appendChild(title);
        }

        const cols = Array.isArray(b.columns) ? b.columns : [];
        const rows = Array.isArray(b.rows) ? b.rows : [];
        if (!cols.length) return;

        const table = document.createElement('table');
        table.className = 'ai-table';

        const thead = document.createElement('thead');
        const trh = document.createElement('tr');
        cols.forEach((c) => {
          const th = document.createElement('th');
          th.textContent = safeText(c);
          trh.appendChild(th);
        });
        thead.appendChild(trh);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        rows.slice(0, 10).forEach((r) => {
          const tr = document.createElement('tr');
          (Array.isArray(r) ? r : []).slice(0, cols.length).forEach((cell) => {
            const td = document.createElement('td');
            td.textContent = safeText(cell);
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        container.appendChild(table);
        return;
      }

      if (type === 'links') {
        if (b.title) {
          const title = document.createElement('div');
          title.className = 'ai-table-title';
          title.textContent = safeText(b.title);
          container.appendChild(title);
        }

        const wrap = document.createElement('div');
        wrap.className = 'ai-links';
        const items = Array.isArray(b.items) ? b.items : [];
        items.slice(0, 8).forEach((it) => {
          if (!it) return;
          const a = document.createElement('a');
          a.className = 'ai-link';
          a.href = safeText(it.url || '#');

          const left = document.createElement('div');
          const label = document.createElement('div');
          label.className = 'ai-link-label';
          label.textContent = safeText(it.label || it.url);
          const url = document.createElement('div');
          url.className = 'ai-link-url';
          url.textContent = safeText(it.url || '');
          left.appendChild(label);
          left.appendChild(url);

          const icon = document.createElement('div');
          icon.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i>';
          a.appendChild(left);
          a.appendChild(icon);
          wrap.appendChild(a);
        });

        container.appendChild(wrap);
        return;
      }
    });
  }

  function setBotMessage(el, text) {
    const payload = tryParseJson(text);
    if (!payload) {
      el.textContent = safeText(text || 'Sin respuesta.');
      return;
    }
    renderRichInto(el, payload);
  }

  // Expose renderer for /chatbot page (pantalla completa)
  try {
    window.WarehouseIQAi = window.WarehouseIQAi || {};
    window.WarehouseIQAi.renderReplyInto = (el, replyText) => setBotMessage(el, replyText);
  } catch {}

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function saveFabPos(left, top) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ left, top }));
    } catch {}
  }

  function loadFabPos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const j = JSON.parse(raw);
      if (typeof j?.left !== 'number' || typeof j?.top !== 'number') return null;
      return j;
    } catch {
      return null;
    }
  }

  function applyFabPos(left, top) {
    if (!fab) return;
    fab.style.right = 'auto';
    fab.style.bottom = 'auto';
    fab.style.left = `${left}px`;
    fab.style.top = `${top}px`;
  }

  function ensureFabInViewport() {
    if (!fab) return;
    const rect = fab.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = clamp(rect.left, GAP, vw - rect.width - GAP);
    const top = clamp(rect.top, GAP, vh - rect.height - GAP);
    applyFabPos(left, top);
    saveFabPos(left, top);
  }

  function positionPanelNearFab() {
    if (!fab || !panel) return;
    const fabRect = fab.getBoundingClientRect();

    // Ensure panel has dimensions (it exists even when closed)
    const panelW = panel.offsetWidth || 380;
    const panelH = panel.offsetHeight || 520;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Prefer "above" the bubble; fallback to "below"
    const preferredLeft = fabRect.right - panelW;
    const aboveTop = fabRect.top - panelH - GAP;
    const belowTop = fabRect.bottom + GAP;

    let left = clamp(preferredLeft, GAP, vw - panelW - GAP);
    let top = aboveTop >= GAP ? aboveTop : clamp(belowTop, GAP, vh - panelH - GAP);

    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  async function ask(message) {
    const r = await fetch('/chatbot/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Error');
    return j.reply;
  }

  function open() {
    if (!panel) return;
    positionPanelNearFab();
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    setTimeout(() => input && input.focus(), 50);
  }
  function hide() {
    if (!panel) return;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
  }

  // Draggable floating bubble (FAB)
  if (fab) {
    // restore last position
    const saved = loadFabPos();
    if (saved) applyFabPos(saved.left, saved.top);
    // keep it within viewport
    setTimeout(ensureFabInViewport, 0);

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    fab.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      moved = false;
      fab.classList.add('dragging');
      fab.setPointerCapture?.(e.pointerId);

      const rect = fab.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = rect.left;
      startTop = rect.top;
    });

    fab.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) moved = true;

      const rect = fab.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const left = clamp(startLeft + dx, GAP, vw - w - GAP);
      const top = clamp(startTop + dy, GAP, vh - h - GAP);
      applyFabPos(left, top);

      if (panel && panel.classList.contains('open')) positionPanelNearFab();
    });

    fab.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove('dragging');
      const rect = fab.getBoundingClientRect();
      saveFabPos(rect.left, rect.top);
    });

    // Click toggles panel only when user didn't drag
    fab.addEventListener('click', (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      panel.classList.contains('open') ? hide() : open();
    });
  }
  if (close) close.addEventListener('click', hide);
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = (input.value || '').trim();
      if (!msg) return;
      add('user', msg);
      input.value = '';
      add('bot', 'Procesando...');
      const last = box.lastChild;
      try {
        const reply = await ask(msg);
        setBotMessage(last, reply);
      } catch (err) {
        last.textContent = 'Error: ' + (err.message || err);
      }
    });
  }

  // seed greeting once
  if (box && !box.dataset.seeded) {
    box.dataset.seeded = '1';
    add('bot', 'Hola. Puedo ayudarte a consultar productos, stock y movimientos en lenguaje natural.');
  }

  window.addEventListener('resize', () => {
    ensureFabInViewport();
    if (panel && panel.classList.contains('open')) positionPanelNearFab();
  });
})();

