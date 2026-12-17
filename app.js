(() => {
  const STORAGE_ITEMS_KEY = "siteboard_items_v1";
  const STORAGE_VAULT_KEY = "siteboard_vault_v1";
  const STORAGE_STROKES_KEY = "siteboard_strokes_v1";
  const STORAGE_SHAPES_KEY = "siteboard_shapes_v1";
  const STORAGE_NOTES_KEY = "siteboard_notes_v1";
  const STORAGE_THEME_KEY = "siteboard_theme_v1";
  const STORAGE_SECRET_KEY = "siteboard_secret_v1";

  const DRAG_THRESHOLD_PX = 5;

  const PRESET_ICONS = {
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'
  };

  const TOOL_STYLES = {
    pen: { width: 2.5, opacity: 1 },
    marker: { width: 14, opacity: 0.36 },
    pencil: { width: 1.5, opacity: 0.78 }
  };

  const boardEl = document.getElementById("whiteboard");
  const drawLayer = document.getElementById("draw-layer");
  const shapesLayer = document.getElementById("shapes-layer");
  const notesLayer = document.getElementById("notes-layer");
  const itemsContainer = document.getElementById("board-items");
  const emptyHintEl = document.getElementById("empty-hint");

  const addSiteBtn = document.getElementById("add-site-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");

  // Modal elements
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalSubmitBtn = document.getElementById("modal-submit-btn");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");
  const addSiteForm = document.getElementById("add-site-form");
  const urlInput = document.getElementById("site-url-input");
  const nameInput = document.getElementById("site-name-input");
  const sizeInput = document.getElementById("site-size-input");
  const sizeValueEl = document.getElementById("site-size-value");
  const urlError = document.getElementById("url-error");
  const nameError = document.getElementById("name-error");
  const previewFavicon = document.getElementById("preview-favicon");
  const previewFallbackSvg = document.getElementById("preview-fallback-svg");
  const previewStatus = document.getElementById("preview-status");
  const sourceTabs = document.querySelectorAll(".source-tab");
  const presetPicker = document.getElementById("preset-picker");
  const uploadPicker = document.getElementById("upload-picker");
  const customIconFile = document.getElementById("custom-icon-file");
  const customIconUrl = document.getElementById("custom-icon-url");

  // Wheel elements
  const wheelContainer = document.getElementById("tool-wheel-container");
  const toolHubBtn = document.getElementById("tool-hub-btn");
  const wheelItemsEl = document.getElementById("wheel-items");
  const wheelBtns = Array.from(wheelItemsEl.querySelectorAll(".wheel-btn"));
  const shapesSubwheel = document.getElementById("shapes-subwheel");
  const colorsSubwheel = document.getElementById("colors-subwheel");
  const wheelColorDot = document.getElementById("wheel-color-dot");
  const customColorInput = document.getElementById("custom-color-input");

  // Clear buttons & Chest elements
  const clearDrawingsBtn = document.getElementById("clear-drawings-btn");
  const clearTextBtn = document.getElementById("clear-text-btn");
  const clearBoardBtn = document.getElementById("clear-board-btn");
  const chestBtn = document.getElementById("chest-btn");
  const chestDrawer = document.getElementById("chest-drawer");
  const chestCloseBtn = document.getElementById("chest-close-btn");
  const chestGrid = document.getElementById("chest-grid");
  const chestEmpty = document.getElementById("chest-empty");

  let items = loadJson(STORAGE_ITEMS_KEY, []);
  let vault = loadJson(STORAGE_VAULT_KEY, []);
  let strokes = loadJson(STORAGE_STROKES_KEY, []);
  let shapes = loadJson(STORAGE_SHAPES_KEY, []);
  let notes = loadJson(STORAGE_NOTES_KEY, []);

  let activeTool = "select"; // select | pen | marker | pencil | eraser | shape
  let activeShapeType = "square";
  let activeColor = "auto";
  let selectedShapeId = null;
  let selectedNoteId = null;

  let editingSiteId = null;
  let modalIconType = "auto";
  let modalPresetId = "globe";
  let modalCustomIcon = "";
  let previewDebounce = null;
  let lastFocusedBeforeModal = null;

  // --- Theme ---
  function applyTheme(theme, shouldSync = true) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    localStorage.setItem(STORAGE_THEME_KEY, resolved);
    themeToggleBtn.setAttribute(
      "aria-label",
      resolved === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
    themeToggleBtn.setAttribute("aria-pressed", String(resolved === "dark"));
    if (shouldSync) scheduleRemoteSync();
  }

  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "light", false);
  themeToggleBtn.addEventListener("click", () => {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // --- Storage ---
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function updateEmptyHint() {
    emptyHintEl.hidden = items.length > 0 || strokes.length > 0 || shapes.length > 0 || notes.length > 0;
  }

  function saveItems() {
    localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
    updateEmptyHint();
    scheduleRemoteSync();
  }

  function saveStrokes() {
    localStorage.setItem(STORAGE_STROKES_KEY, JSON.stringify(strokes));
    updateEmptyHint();
    scheduleRemoteSync();
  }

  function saveShapes() {
    localStorage.setItem(STORAGE_SHAPES_KEY, JSON.stringify(shapes));
    updateEmptyHint();
    scheduleRemoteSync();
  }

  function saveNotes() {
    localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    updateEmptyHint();
    scheduleRemoteSync();
  }

  function saveVault() {
    localStorage.setItem(STORAGE_VAULT_KEY, JSON.stringify(vault));
    scheduleRemoteSync();
  }

  function upsertVaultSite(site) {
    const existing = vault.find((v) => v.url === site.url && v.name === site.name);
    const snapshot = {
      vaultId: existing?.vaultId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: site.url,
      name: site.name,
      size: site.size || 48,
      iconType: site.iconType || "auto",
      presetId: site.presetId || "globe",
      customIcon: site.customIcon || ""
    };
    if (existing) {
      Object.assign(existing, snapshot);
    } else {
      vault.unshift(snapshot);
    }
    saveVault();
    renderChest();
  }

  // Ensure any pre-existing board sites are also in the permanent lifetime vault
  if (items.length > 0) {
    let seeded = false;
    items.forEach((it) => {
      if (!vault.some((v) => v.url === it.url && v.name === it.name)) {
        vault.push({
          vaultId: it.id,
          url: it.url,
          name: it.name,
          size: it.size || 48,
          iconType: it.iconType || "auto",
          presetId: it.presetId || "globe",
          customIcon: it.customIcon || ""
        });
        seeded = true;
      }
    });
    if (seeded) saveVault();
  }

  // --- Radial Wheel Layout ---
  function layoutWheel() {
    // 3 inner arc buttons + 5 outer arc buttons in the top-left quadrant
    const coords = [
      { r: 74, deg: -95 },
      { r: 74, deg: -135 },
      { r: 74, deg: -175 },
      { r: 128, deg: -92 },
      { r: 128, deg: -113.5 },
      { r: 128, deg: -135 },
      { r: 128, deg: -156.5 },
      { r: 128, deg: -178 }
    ];
    wheelBtns.forEach((btn, i) => {
      const { r, deg } = coords[i];
      const rad = (deg * Math.PI) / 180;
      btn.style.setProperty("--tx", `${Math.round(Math.cos(rad) * r)}px`);
      btn.style.setProperty("--ty", `${Math.round(Math.sin(rad) * r)}px`);
    });
  }

  layoutWheel();

  function setWheelOpen(open) {
    wheelContainer.classList.toggle("is-open", open);
    toolHubBtn.setAttribute("aria-expanded", String(open));
    wheelItemsEl.setAttribute("aria-hidden", String(!open));
    if (!open) {
      shapesSubwheel.hidden = true;
      colorsSubwheel.hidden = true;
    }
  }

  function setActiveTool(tool) {
    activeTool = tool;
    boardEl.classList.remove("mode-select", "mode-draw", "mode-eraser", "mode-shape");

    if (tool === "select") boardEl.classList.add("mode-select");
    else if (tool === "eraser") boardEl.classList.add("mode-eraser");
    else if (tool === "shape") boardEl.classList.add("mode-shape");
    else boardEl.classList.add("mode-draw");

    if (tool !== "select") {
      selectShape(null);
      selectNote(null);
    }

    wheelBtns.forEach((btn) => {
      const isMatch = btn.dataset.tool === tool || (tool === "shape" && btn.dataset.action === "shapes");
      btn.classList.toggle("is-active", Boolean(isMatch));
    });
  }

  setActiveTool("select");

  toolHubBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setWheelOpen(!wheelContainer.classList.contains("is-open"));
  });

  wheelBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const tool = btn.dataset.tool;
      const action = btn.dataset.action;

      if (tool) {
        shapesSubwheel.hidden = true;
        colorsSubwheel.hidden = true;
        setActiveTool(tool);
        setWheelOpen(false);
        return;
      }

      if (action === "shapes") {
        colorsSubwheel.hidden = true;
        shapesSubwheel.hidden = !shapesSubwheel.hidden;
      } else if (action === "color") {
        shapesSubwheel.hidden = true;
        colorsSubwheel.hidden = !colorsSubwheel.hidden;
      } else if (action === "undo") {
        if (strokes.length > 0) {
          strokes.pop();
          saveStrokes();
          renderStrokes();
        }
      }
    });
  });

  shapesSubwheel.querySelectorAll("[data-shape]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      activeShapeType = btn.dataset.shape;
      shapesSubwheel.querySelectorAll("[data-shape]").forEach((b) => b.classList.toggle("is-active", b === btn));
      setActiveTool("shape");
      setWheelOpen(false);
    });
  });

  function updateColorUI(color) {
    activeColor = color;
    wheelColorDot.style.backgroundColor = color === "auto" ? "var(--text)" : color;
    colorsSubwheel.querySelectorAll(".color-swatch").forEach((sw) => {
      sw.classList.toggle("is-active", sw.dataset.color === color);
    });
  }

  updateColorUI("auto");

  colorsSubwheel.querySelectorAll(".color-swatch").forEach((sw) => {
    sw.addEventListener("click", (e) => {
      e.stopPropagation();
      updateColorUI(sw.dataset.color);
      colorsSubwheel.hidden = true;
    });
  });

  customColorInput.addEventListener("input", (e) => {
    updateColorUI(e.target.value);
  });

  // --- URL & Favicon Helpers ---
  function normalizeUrl(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      if (!parsed.hostname || (parsed.hostname !== "localhost" && !parsed.hostname.includes("."))) {
        return null;
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }

  function getFaviconCandidates(urlStr) {
    try {
      const { hostname, origin } = new URL(urlStr);
      const cleanHost = hostname.replace(/^www\./, "");
      return [
        `${origin}/favicon.svg`,
        `${origin}/favicon.png`,
        `${origin}/apple-touch-icon.png`,
        `${origin}/images/logo.jpg`,
        `${origin}/images/logo.png`,
        `${origin}/favicon.ico`,
        `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=128`,
        `https://icons.duckduckgo.com/ip3/${encodeURIComponent(cleanHost)}.ico`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanHost)}&sz=128`,
        `https://icon.horse/icon/${encodeURIComponent(cleanHost)}`
      ];
    } catch {
      return [];
    }
  }

  function suggestNameFromUrl(urlStr) {
    try {
      const host = new URL(urlStr).hostname.replace(/^www\./, "");
      const root = host.split(".")[0];
      return root.charAt(0).toUpperCase() + root.slice(1);
    } catch {
      return "";
    }
  }

  function loadImageWithFallback(imgEl, fallbackEl, candidates, onState) {
    if (!candidates.length) {
      imgEl.hidden = true;
      imgEl.style.display = "none";
      fallbackEl.style.display = "";
      onState?.(false);
      return;
    }
    imgEl.referrerPolicy = "no-referrer";
    let idx = 0;
    let settled = false;
    let timer = null;

    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const tryNext = () => {
      cleanup();
      if (settled) return;
      if (idx >= candidates.length) {
        settled = true;
        imgEl.hidden = true;
        imgEl.style.display = "none";
        fallbackEl.style.display = "";
        onState?.(false);
        return;
      }
      const nextSrc = candidates[idx++];
      timer = setTimeout(tryNext, 6000);
      imgEl.src = nextSrc;
    };

    imgEl.onload = () => {
      cleanup();
      if (settled) return;
      if (imgEl.naturalWidth === 0) {
        tryNext();
        return;
      }
      settled = true;
      imgEl.hidden = false;
      imgEl.removeAttribute("hidden");
      imgEl.style.display = "";
      fallbackEl.style.display = "none";
      onState?.(true);
    };

    imgEl.onerror = tryNext;
    tryNext();
  }

  function createSvgFromMarkup(markup, className) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (className) svg.classList.add(className);
    svg.innerHTML = markup;
    return svg;
  }

  // --- Pinned Sites & Non-Overlapping Hitbox Physics ---
  const HITBOX_GAP = 6;

  function getSiteDimensions(size = 48) {
    return {
      w: Math.max(88, size + 28),
      h: size + 44
    };
  }

  function clampSitePosition(x, y, size = 48) {
    const { w, h } = getSiteDimensions(size);
    return {
      x: Math.min(Math.max(16, x), Math.max(16, window.innerWidth - w - 16)),
      y: Math.min(Math.max(16, y), Math.max(16, window.innerHeight - h - 16))
    };
  }

  function rectsOverlap(a, b, gap = HITBOX_GAP) {
    return !(
      a.x + a.w + gap <= b.x ||
      b.x + b.w + gap <= a.x ||
      a.y + a.h + gap <= b.y ||
      b.y + b.h + gap <= a.y
    );
  }

  function findFreePosition(startX, startY, size = 48, ignoreId = null) {
    const { w, h } = getSiteDimensions(size);
    const others = items
      .filter((it) => it.id !== ignoreId)
      .map((it) => ({ x: it.x, y: it.y, ...getSiteDimensions(it.size || 48) }));

    const base = clampSitePosition(startX, startY, size);
    if (!others.some((o) => rectsOverlap({ x: base.x, y: base.y, w, h }, o))) {
      return base;
    }

    for (let radius = 24; radius <= 480; radius += 24) {
      for (let angle = 0; angle < 360; angle += 30) {
        const rad = (angle * Math.PI) / 180;
        const candidate = clampSitePosition(
          base.x + Math.cos(rad) * radius,
          base.y + Math.sin(rad) * radius,
          size
        );
        if (!others.some((o) => rectsOverlap({ x: candidate.x, y: candidate.y, w, h }, o))) {
          return candidate;
        }
      }
    }
    return base;
  }

  function resolveSiteCollision(movingItem, targetX, targetY) {
    const size = movingItem.size || 48;
    const { w, h } = getSiteDimensions(size);
    const clamped = clampSitePosition(targetX, targetY, size);
    const others = items
      .filter((it) => it.id !== movingItem.id)
      .map((it) => ({ x: it.x, y: it.y, ...getSiteDimensions(it.size || 48) }));

    let nextX = clamped.x;
    let nextY = movingItem.y;

    // Resolve X axis first: stop flush at hitbox edge if colliding
    for (const o of others) {
      if (rectsOverlap({ x: nextX, y: nextY, w, h }, o)) {
        if (movingItem.x + w + HITBOX_GAP <= o.x) {
          nextX = Math.min(nextX, o.x - w - HITBOX_GAP);
        } else if (movingItem.x >= o.x + o.w + HITBOX_GAP) {
          nextX = Math.max(nextX, o.x + o.w + HITBOX_GAP);
        } else {
          nextX = movingItem.x;
        }
      }
    }

    // Resolve Y axis: stop flush at hitbox edge if colliding
    nextY = clamped.y;
    for (const o of others) {
      if (rectsOverlap({ x: nextX, y: nextY, w, h }, o)) {
        if (movingItem.y + h + HITBOX_GAP <= o.y) {
          nextY = Math.min(nextY, o.y - h - HITBOX_GAP);
        } else if (movingItem.y >= o.y + o.h + HITBOX_GAP) {
          nextY = Math.max(nextY, o.y + o.h + HITBOX_GAP);
        } else {
          nextY = movingItem.y;
        }
      }
    }

    return clampSitePosition(nextX, nextY, size);
  }

  function getInitialSitePosition(size = 48) {
    const baseX = Math.round(window.innerWidth / 2 - 46);
    const baseY = Math.round(window.innerHeight / 2 - 46);
    return findFreePosition(baseX, baseY, size);
  }

  function renderSiteNode(item) {
    const size = Number(item.size) || 48;
    const node = document.createElement("div");
    node.className = "site-node";
    node.style.setProperty("--icon-size", `${size}px`);
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", `${item.name} (${item.url}). Press Enter to open, arrow keys to move.`);
    node.dataset.id = item.id;

    const pos = clampSitePosition(item.x, item.y, size);
    node.style.left = `${pos.x}px`;
    node.style.top = `${pos.y}px`;

    const iconWrap = document.createElement("div");
    iconWrap.className = "site-icon-wrap";

    if (item.iconType === "preset" && PRESET_ICONS[item.presetId]) {
      iconWrap.appendChild(createSvgFromMarkup(PRESET_ICONS[item.presetId], "site-icon-preset"));
    } else if (item.iconType === "upload" && item.customIcon) {
      const fallbackSvg = createSvgFromMarkup(PRESET_ICONS.globe, "site-icon-fallback");
      const img = document.createElement("img");
      img.className = "site-icon-img";
      img.alt = "";
      img.hidden = true;
      img.draggable = false;
      iconWrap.appendChild(fallbackSvg);
      iconWrap.appendChild(img);
      loadImageWithFallback(img, fallbackSvg, [item.customIcon]);
    } else {
      const fallbackSvg = createSvgFromMarkup(PRESET_ICONS.globe, "site-icon-fallback");
      const img = document.createElement("img");
      img.className = "site-icon-img";
      img.alt = "";
      img.hidden = true;
      img.draggable = false;
      iconWrap.appendChild(fallbackSvg);
      iconWrap.appendChild(img);
      loadImageWithFallback(img, fallbackSvg, getFaviconCandidates(item.url));
    }

    const label = document.createElement("span");
    label.className = "site-label";
    label.textContent = item.name;

    const actions = document.createElement("div");
    actions.className = "site-node-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "site-action-btn";
    editBtn.setAttribute("aria-label", `Edit ${item.name}`);
    editBtn.title = "Edit site & icon";
    editBtn.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>';
    editBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openModal(item);
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "site-action-btn is-danger";
    removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
    removeBtn.title = "Remove";
    removeBtn.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    removeBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      items = items.filter((entry) => entry.id !== item.id);
      saveItems();
      node.remove();
    });

    actions.appendChild(editBtn);
    actions.appendChild(removeBtn);

    const resizeHandle = document.createElement("button");
    resizeHandle.type = "button";
    resizeHandle.className = "site-resize-handle";
    resizeHandle.setAttribute("aria-label", `Resize ${item.name}`);
    resizeHandle.title = "Drag to resize icon";
    resizeHandle.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline>' +
      '<line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>';

    resizeHandle.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origSize = Number(item.size) || 48;
      node.classList.add("is-resizing");
      resizeHandle.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const delta = Math.round(((ev.clientX - startX) + (ev.clientY - startY)) * 0.6);
        const nextSize = Math.min(140, Math.max(36, origSize + delta));
        item.size = nextSize;
        node.style.setProperty("--icon-size", `${nextSize}px`);
        const clamped = clampSitePosition(item.x, item.y, nextSize);
        item.x = clamped.x;
        item.y = clamped.y;
        node.style.left = `${clamped.x}px`;
        node.style.top = `${clamped.y}px`;
      };

      const onUp = (ev) => {
        node.classList.remove("is-resizing");
        resizeHandle.removeEventListener("pointermove", onMove);
        resizeHandle.removeEventListener("pointerup", onUp);
        resizeHandle.removeEventListener("pointercancel", onUp);
        if (resizeHandle.hasPointerCapture(ev.pointerId)) {
          resizeHandle.releasePointerCapture(ev.pointerId);
        }
        saveItems();
        upsertVaultSite(item);
      };

      resizeHandle.addEventListener("pointermove", onMove);
      resizeHandle.addEventListener("pointerup", onUp);
      resizeHandle.addEventListener("pointercancel", onUp);
    });

    node.appendChild(iconWrap);
    node.appendChild(label);
    node.appendChild(actions);
    node.appendChild(resizeHandle);

    attachSiteDrag(node, item);
    attachSiteKeyboard(node, item);
    itemsContainer.appendChild(node);
  }

  function attachSiteDrag(node, item) {
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let dragging = false;
    let moved = false;

    node.addEventListener("pointerdown", (e) => {
      if (activeTool !== "select") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origX = item.x;
      origY = item.y;
      node.setPointerCapture(e.pointerId);
    });

    node.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        moved = true;
        node.classList.add("is-dragging");
      }
      if (!moved) return;
      const next = resolveSiteCollision(item, origX + dx, origY + dy);
      item.x = next.x;
      item.y = next.y;
      node.style.left = `${next.x}px`;
      node.style.top = `${next.y}px`;
    });

    const finish = (e) => {
      if (!dragging) return;
      dragging = false;
      node.classList.remove("is-dragging");
      if (node.hasPointerCapture(e.pointerId)) node.releasePointerCapture(e.pointerId);
      if (moved) saveItems();
      else window.open(item.url, "_blank", "noopener,noreferrer");
    };

    node.addEventListener("pointerup", finish);
    node.addEventListener("pointercancel", finish);
  }

  function attachSiteKeyboard(node, item) {
    node.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 32 : 12;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        window.open(item.url, "_blank", "noopener,noreferrer");
        return;
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        items = items.filter((entry) => entry.id !== item.id);
        saveItems();
        node.remove();
        return;
      } else return;

      e.preventDefault();
      const next = resolveSiteCollision(item, item.x + dx, item.y + dy);
      item.x = next.x;
      item.y = next.y;
      node.style.left = `${next.x}px`;
      node.style.top = `${next.y}px`;
      saveItems();
    });
  }

  function renderAllSites() {
    itemsContainer.innerHTML = "";
    items.forEach(renderSiteNode);
    updateEmptyHint();
  }

  // --- Modal (Add / Edit Site + Icon Customization) ---
  function initPresetGrid() {
    Object.entries(PRESET_ICONS).forEach(([id, markup]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-btn";
      btn.dataset.preset = id;
      btn.title = id;
      btn.setAttribute("aria-label", `${id} icon`);
      btn.appendChild(createSvgFromMarkup(markup));
      btn.addEventListener("click", () => {
        modalPresetId = id;
        updatePresetSelection();
        refreshModalPreview();
      });
      presetPicker.appendChild(btn);
    });
  }

  initPresetGrid();

  function updatePresetSelection() {
    presetPicker.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === modalPresetId);
    });
  }

  function setModalIconSource(source) {
    modalIconType = source;
    sourceTabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.source === source));
    presetPicker.hidden = source !== "preset";
    uploadPicker.hidden = source !== "upload";
    refreshModalPreview();
  }

  sourceTabs.forEach((tab) => {
    tab.addEventListener("click", () => setModalIconSource(tab.dataset.source));
  });

  function refreshModalPreview() {
    previewFallbackSvg.innerHTML = PRESET_ICONS.globe;

    if (modalIconType === "preset") {
      previewFavicon.hidden = true;
      previewFallbackSvg.style.display = "";
      previewFallbackSvg.innerHTML = PRESET_ICONS[modalPresetId] || PRESET_ICONS.globe;
      previewStatus.textContent = `Preset icon: ${modalPresetId}`;
      return;
    }

    if (modalIconType === "upload") {
      if (modalCustomIcon) {
        loadImageWithFallback(previewFavicon, previewFallbackSvg, [modalCustomIcon], (ok) => {
          previewStatus.textContent = ok ? "Custom icon ready" : "Could not load custom image";
        });
      } else {
        previewFavicon.hidden = true;
        previewFallbackSvg.style.display = "";
        previewStatus.textContent = "Choose a file or paste image URL";
      }
      return;
    }

    const normalized = normalizeUrl(urlInput.value);
    if (!normalized) {
      previewFavicon.hidden = true;
      previewFallbackSvg.style.display = "";
      previewStatus.textContent = "Enter a URL to fetch icon";
      return;
    }

    previewStatus.textContent = "Fetching icon…";
    loadImageWithFallback(previewFavicon, previewFallbackSvg, getFaviconCandidates(normalized), (ok) => {
      const host = new URL(normalized).hostname.replace(/^www\./, "");
      previewStatus.textContent = ok ? `Icon loaded for ${host}` : `Using default icon for ${host}`;
    });
  }

  function openModal(existingItem = null) {
    lastFocusedBeforeModal = document.activeElement;
    addSiteForm.reset();
    urlError.hidden = true;
    nameError.hidden = true;

    if (existingItem) {
      editingSiteId = existingItem.id;
      modalTitle.textContent = "Edit site";
      modalSubmitBtn.textContent = "Save changes";
      urlInput.value = existingItem.url;
      nameInput.value = existingItem.name;
      sizeInput.value = String(existingItem.size || 48);
      modalPresetId = existingItem.presetId || "globe";
      modalCustomIcon = existingItem.customIcon || "";
      customIconUrl.value = modalCustomIcon.startsWith("http") ? modalCustomIcon : "";
      setModalIconSource(existingItem.iconType || "auto");
    } else {
      editingSiteId = null;
      modalTitle.textContent = "Add site";
      modalSubmitBtn.textContent = "Add to board";
      sizeInput.value = "48";
      modalPresetId = "globe";
      modalCustomIcon = "";
      customIconUrl.value = "";
      setModalIconSource("auto");
    }

    sizeValueEl.textContent = `${sizeInput.value} px`;
    updatePresetSelection();
    modalBackdrop.hidden = false;
    urlInput.focus();
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
      lastFocusedBeforeModal.focus();
    }
  }

  addSiteBtn.addEventListener("click", () => openModal(null));
  modalCloseBtn.addEventListener("click", closeModal);
  modalCancelBtn.addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  sizeInput.addEventListener("input", () => {
    sizeValueEl.textContent = `${sizeInput.value} px`;
  });

  customIconFile.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        modalCustomIcon = reader.result;
        customIconUrl.value = "";
        refreshModalPreview();
      }
    };
    reader.readAsDataURL(file);
  });

  customIconUrl.addEventListener("input", () => {
    modalCustomIcon = customIconUrl.value.trim();
    clearTimeout(previewDebounce);
    previewDebounce = setTimeout(refreshModalPreview, 250);
  });

  urlInput.addEventListener("input", () => {
    urlError.hidden = true;
    clearTimeout(previewDebounce);
    previewDebounce = setTimeout(() => {
      const normalized = normalizeUrl(urlInput.value);
      if (normalized && !nameInput.value.trim()) {
        nameInput.placeholder = suggestNameFromUrl(normalized) || "Site name";
      }
      if (modalIconType === "auto") refreshModalPreview();
    }, 260);
  });

  nameInput.addEventListener("input", () => {
    nameError.hidden = true;
  });

  addSiteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const normalized = normalizeUrl(urlInput.value);
    const name = nameInput.value.trim();
    const size = Number(sizeInput.value) || 48;

    let valid = true;
    if (!normalized) {
      urlError.hidden = false;
      valid = false;
    }
    if (!name) {
      nameError.hidden = false;
      valid = false;
    }
    if (!valid) return;

    if (editingSiteId) {
      const target = items.find((it) => it.id === editingSiteId);
      if (target) {
        target.url = normalized;
        target.name = name;
        target.size = size;
        target.iconType = modalIconType;
        target.presetId = modalPresetId;
        target.customIcon = modalIconType === "upload" ? modalCustomIcon : "";
        upsertVaultSite(target);
      }
      saveItems();
      renderAllSites();
    } else {
      const pos = getInitialSitePosition(size);
      const newItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: normalized,
        name,
        x: pos.x,
        y: pos.y,
        size,
        iconType: modalIconType,
        presetId: modalPresetId,
        customIcon: modalIconType === "upload" ? modalCustomIcon : ""
      };
      items.push(newItem);
      saveItems();
      renderSiteNode(newItem);
      upsertVaultSite(newItem);
    }

    closeModal();
  });

  // --- Freehand Drawing ---
  function pointsToPath(points) {
    if (!points.length) return "";
    if (points.length === 1) {
      const [x, y] = points[0];
      return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
    }
    let d = `M ${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i][0]} ${points[i][1]}`;
    }
    return d;
  }

  function createStrokeElement(stroke) {
    const style = TOOL_STYLES[stroke.tool] || TOOL_STYLES.pen;
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pointsToPath(stroke.points));
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", stroke.color === "auto" ? "currentColor" : stroke.color);
    path.setAttribute("stroke-width", String(style.width));
    path.setAttribute("stroke-opacity", String(style.opacity));
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.dataset.strokeId = stroke.id;

    path.addEventListener("pointerdown", (e) => {
      if (activeTool !== "eraser") return;
      e.stopPropagation();
      strokes = strokes.filter((s) => s.id !== stroke.id);
      saveStrokes();
      path.remove();
    });

    path.addEventListener("pointerenter", (e) => {
      if (activeTool === "eraser" && e.buttons === 1) {
        strokes = strokes.filter((s) => s.id !== stroke.id);
        saveStrokes();
        path.remove();
      }
    });

    return path;
  }

  function renderStrokes() {
    drawLayer.innerHTML = "";
    strokes.forEach((s) => drawLayer.appendChild(createStrokeElement(s)));
    updateEmptyHint();
  }

  let currentStroke = null;
  let currentPathEl = null;

  boardEl.addEventListener("pointerdown", (e) => {
    if (wheelContainer.classList.contains("is-open")) {
      setWheelOpen(false);
    }

    if (activeTool === "shape") {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      spawnShapeAt(e.clientX, e.clientY);
      return;
    }

    if (activeTool === "select") {
      if (e.target === boardEl || e.target === drawLayer || e.target === shapesLayer || e.target === notesLayer) {
        selectShape(null);
        selectNote(null);
      }
      return;
    }

    if (activeTool === "pen" || activeTool === "marker" || activeTool === "pencil") {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      currentStroke = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tool: activeTool,
        color: activeColor,
        points: [[Math.round(e.clientX), Math.round(e.clientY)]]
      };
      currentPathEl = createStrokeElement(currentStroke);
      drawLayer.appendChild(currentPathEl);
      boardEl.setPointerCapture(e.pointerId);
    }
  });

  boardEl.addEventListener("pointermove", (e) => {
    if (!currentStroke || !currentPathEl) return;
    const x = Math.round(e.clientX);
    const y = Math.round(e.clientY);
    const last = currentStroke.points[currentStroke.points.length - 1];
    if (Math.hypot(x - last[0], y - last[1]) < 2) return;
    currentStroke.points.push([x, y]);
    currentPathEl.setAttribute("d", pointsToPath(currentStroke.points));
  });

  const finishStroke = (e) => {
    if (!currentStroke) return;
    if (boardEl.hasPointerCapture(e.pointerId)) boardEl.releasePointerCapture(e.pointerId);
    strokes.push(currentStroke);
    saveStrokes();
    currentStroke = null;
    currentPathEl = null;
  };

  boardEl.addEventListener("pointerup", finishStroke);
  boardEl.addEventListener("pointercancel", finishStroke);

  // --- Basic Shapes (Click once to appear -> drag/resize/tilt -> click outside to paste -> click again to edit) ---
  function spawnShapeAt(cx, cy) {
    const defaults = {
      square: { w: 110, h: 110 },
      circle: { w: 110, h: 110 },
      oval: { w: 150, h: 92 },
      line: { w: 150, h: 32 },
      arrow: { w: 150, h: 36 }
    };
    const dim = defaults[activeShapeType] || defaults.square;
    const shape = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: activeShapeType,
      color: activeColor,
      x: Math.round(cx - dim.w / 2),
      y: Math.round(cy - dim.h / 2),
      w: dim.w,
      h: dim.h,
      rotation: 0
    };
    shapes.push(shape);
    saveShapes();
    const el = createShapeElement(shape);
    shapesLayer.appendChild(el);
    setActiveTool("select");
    selectShape(shape.id);
  }

  function selectShape(id) {
    selectedShapeId = id;
    if (id) selectNote(null);
    shapesLayer.querySelectorAll(".shape-item").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.id === id);
    });
  }

  function selectNote(id) {
    selectedNoteId = id;
    if (id) {
      selectedShapeId = null;
      shapesLayer.querySelectorAll(".shape-item").forEach((el) => el.classList.remove("is-selected"));
    }
    notesLayer.querySelectorAll(".text-note").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.id === id);
    });
  }

  function buildShapeSvg(shape) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("shape-svg");
    svg.setAttribute("viewBox", `0 0 ${shape.w} ${shape.h}`);
    svg.setAttribute("preserveAspectRatio", "none");

    const strokeColor = shape.color === "auto" ? "currentColor" : shape.color;
    const w = shape.w;
    const h = shape.h;

    if (shape.type === "square") {
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", "2");
      rect.setAttribute("y", "2");
      rect.setAttribute("width", String(Math.max(4, w - 4)));
      rect.setAttribute("height", String(Math.max(4, h - 4)));
      rect.setAttribute("rx", "6");
      rect.setAttribute("fill", "none");
      rect.setAttribute("stroke", strokeColor);
      rect.setAttribute("stroke-width", "2.5");
      svg.appendChild(rect);
    } else if (shape.type === "circle" || shape.type === "oval") {
      const ellipse = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
      ellipse.setAttribute("cx", String(w / 2));
      ellipse.setAttribute("cy", String(h / 2));
      ellipse.setAttribute("rx", String(Math.max(2, w / 2 - 2)));
      ellipse.setAttribute("ry", String(Math.max(2, h / 2 - 2)));
      ellipse.setAttribute("fill", "none");
      ellipse.setAttribute("stroke", strokeColor);
      ellipse.setAttribute("stroke-width", "2.5");
      svg.appendChild(ellipse);
    } else if (shape.type === "line" || shape.type === "arrow") {
      const midY = h / 2;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", "4");
      line.setAttribute("y1", String(midY));
      line.setAttribute("x2", String(Math.max(8, w - 6)));
      line.setAttribute("y2", String(midY));
      line.setAttribute("stroke", strokeColor);
      line.setAttribute("stroke-width", "2.5");
      line.setAttribute("stroke-linecap", "round");
      svg.appendChild(line);

      if (shape.type === "arrow") {
        const head = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        const tipX = Math.max(10, w - 4);
        head.setAttribute("points", `${tipX - 10},${midY - 7} ${tipX},${midY} ${tipX - 10},${midY + 7}`);
        head.setAttribute("fill", "none");
        head.setAttribute("stroke", strokeColor);
        head.setAttribute("stroke-width", "2.5");
        head.setAttribute("stroke-linecap", "round");
        head.setAttribute("stroke-linejoin", "round");
        svg.appendChild(head);
      }
    }
    return svg;
  }

  function applyShapeTransform(el, shape) {
    el.style.left = `${shape.x}px`;
    el.style.top = `${shape.y}px`;
    el.style.width = `${shape.w}px`;
    el.style.height = `${shape.h}px`;
    el.style.transform = `rotate(${shape.rotation}deg)`;
    const existingSvg = el.querySelector(".shape-svg");
    if (existingSvg) existingSvg.replaceWith(buildShapeSvg(shape));
  }

  function createShapeElement(shape) {
    const el = document.createElement("div");
    el.className = "shape-item";
    el.dataset.id = shape.id;
    if (selectedShapeId === shape.id) el.classList.add("is-selected");

    el.appendChild(buildShapeSvg(shape));
    applyShapeTransform(el, shape);

    // Resize handles
    ["nw", "ne", "sw", "se"].forEach((corner) => {
      const h = document.createElement("div");
      h.className = `shape-handle handle-${corner}`;
      h.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        startShapeResize(e, el, shape, corner);
      });
      el.appendChild(h);
    });

    // Rotate / tilt handle
    const rotHandle = document.createElement("div");
    rotHandle.className = "shape-handle handle-rotate";
    rotHandle.title = "Drag to tilt";
    rotHandle.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      startShapeRotate(e, el, shape);
    });
    el.appendChild(rotHandle);

    // Delete button
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "shape-delete-btn";
    delBtn.setAttribute("aria-label", "Delete shape");
    delBtn.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    delBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      shapes = shapes.filter((s) => s.id !== shape.id);
      selectedShapeId = null;
      saveShapes();
      el.remove();
    });
    el.appendChild(delBtn);

    // Move / select on click
    el.addEventListener("pointerdown", (e) => {
      if (activeTool !== "select") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      selectShape(shape.id);

      const startX = e.clientX;
      const startY = e.clientY;
      const origX = shape.x;
      const origY = shape.y;
      let moved = false;
      el.setPointerCapture(e.pointerId);

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 2) moved = true;
        if (!moved) return;
        shape.x = Math.round(origX + dx);
        shape.y = Math.round(origY + dy);
        el.style.left = `${shape.x}px`;
        el.style.top = `${shape.y}px`;
      };

      const onUp = (ev) => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId);
        if (moved) saveShapes();
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
    });

    return el;
  }

  function startShapeResize(e, el, shape, corner) {
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: shape.x, y: shape.y, w: shape.w, h: shape.h };
    const minW = 28;
    const minH = shape.type === "line" || shape.type === "arrow" ? 20 : 28;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, w, h } = orig;

      if (corner.includes("e")) w = Math.max(minW, orig.w + dx);
      if (corner.includes("s")) h = Math.max(minH, orig.h + dy);
      if (corner.includes("w")) {
        const nextW = Math.max(minW, orig.w - dx);
        x = orig.x + (orig.w - nextW);
        w = nextW;
      }
      if (corner.includes("n")) {
        const nextH = Math.max(minH, orig.h - dy);
        y = orig.y + (orig.h - nextH);
        h = nextH;
      }

      shape.x = Math.round(x);
      shape.y = Math.round(y);
      shape.w = Math.round(w);
      shape.h = Math.round(h);
      applyShapeTransform(el, shape);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      saveShapes();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startShapeRotate(e, el, shape) {
    const cx = shape.x + shape.w / 2;
    const cy = shape.y + shape.h / 2;

    const onMove = (ev) => {
      const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      shape.rotation = Math.round(angle);
      el.style.transform = `rotate(${shape.rotation}deg)`;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      saveShapes();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function renderAllShapes() {
    shapesLayer.innerHTML = "";
    shapes.forEach((s) => shapesLayer.appendChild(createShapeElement(s)));
    updateEmptyHint();
  }

  // --- Handwritten Text Notes (Double-click anywhere to write, resize, tilt, re-edit) ---
  function applyNoteStyle(wrapper, body, note) {
    wrapper.style.left = `${note.x}px`;
    wrapper.style.top = `${note.y}px`;
    wrapper.style.width = note.w ? `${note.w}px` : "auto";
    wrapper.style.transform = `rotate(${note.rotation || 0}deg)`;
    body.style.fontSize = `${note.fontSize || 28}px`;
  }

  function createNoteElement(note, startEditing = false) {
    const wrapper = document.createElement("div");
    wrapper.className = "text-note";
    wrapper.dataset.id = note.id;

    const body = document.createElement("div");
    body.className = "text-note-body";
    body.textContent = note.text || "";
    body.style.color = note.color && note.color !== "auto" ? note.color : "var(--text)";
    body.dataset.empty = note.text ? "false" : "true";

    applyNoteStyle(wrapper, body, note);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "shape-delete-btn";
    delBtn.setAttribute("aria-label", "Delete text note");
    delBtn.innerHTML =
      '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    delBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      notes = notes.filter((n) => n.id !== note.id);
      if (selectedNoteId === note.id) selectedNoteId = null;
      saveNotes();
      wrapper.remove();
    });

    wrapper.appendChild(body);
    wrapper.appendChild(delBtn);

    // Corner resize handles
    ["nw", "ne", "sw", "se"].forEach((corner) => {
      const h = document.createElement("div");
      h.className = `shape-handle handle-${corner}`;
      h.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        startNoteResize(e, wrapper, body, note, corner);
      });
      wrapper.appendChild(h);
    });

    // Rotate / tilt handle
    const rotHandle = document.createElement("div");
    rotHandle.className = "shape-handle handle-rotate";
    rotHandle.title = "Drag to tilt";
    rotHandle.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      startNoteRotate(e, wrapper, note);
    });
    wrapper.appendChild(rotHandle);

    function enterEdit() {
      selectNote(note.id);
      wrapper.classList.add("is-editing");
      body.contentEditable = "true";
      body.focus();
      const range = document.createRange();
      range.selectNodeContents(body);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }

    function exitEdit() {
      wrapper.classList.remove("is-editing");
      body.contentEditable = "false";
      const text = body.innerText.replace(/\r\n/g, "\n").trim();
      if (!text) {
        notes = notes.filter((n) => n.id !== note.id);
        if (selectedNoteId === note.id) selectedNoteId = null;
        saveNotes();
        wrapper.remove();
        return;
      }
      note.text = text;
      body.dataset.empty = "false";
      saveNotes();
    }

    body.addEventListener("input", () => {
      body.dataset.empty = body.innerText.trim() ? "false" : "true";
    });

    body.addEventListener("blur", exitEdit);
    body.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        body.blur();
      }
    });

    wrapper.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      if (activeTool !== "select") return;
      enterEdit();
    });

    wrapper.addEventListener("pointerdown", (e) => {
      if (activeTool !== "select") return;
      if (wrapper.classList.contains("is-editing")) {
        e.stopPropagation();
        return;
      }
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      selectNote(note.id);

      // Let double-click trigger editing cleanly without pointer capture interference
      if (e.detail >= 2) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const origX = note.x;
      const origY = note.y;
      let moved = false;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 3) moved = true;
        if (!moved) return;
        note.x = Math.max(8, Math.round(origX + dx));
        note.y = Math.max(8, Math.round(origY + dy));
        wrapper.style.left = `${note.x}px`;
        wrapper.style.top = `${note.y}px`;
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (moved) saveNotes();
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    notesLayer.appendChild(wrapper);
    if (startEditing) {
      requestAnimationFrame(enterEdit);
    }
  }

  function startNoteResize(e, wrapper, body, note, corner) {
    const startX = e.clientX;
    const startY = e.clientY;
    const rect = wrapper.getBoundingClientRect();
    const origW = note.w || Math.round(rect.width);
    const origFont = note.fontSize || 28;
    const origX = note.x;
    const origY = note.y;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      let nextW = origW;
      let nextX = origX;
      if (corner.includes("e")) nextW = Math.max(80, origW + dx);
      if (corner.includes("w")) {
        nextW = Math.max(80, origW - dx);
        nextX = origX + (origW - nextW);
      }

      const deltaY = corner.includes("s") ? dy : -dy;
      const nextFont = Math.min(72, Math.max(16, Math.round(origFont + deltaY * 0.25)));
      const nextY = corner.includes("n") ? origY + Math.min(dy, rect.height - 32) : origY;

      note.w = Math.round(nextW);
      note.x = Math.round(nextX);
      note.y = Math.round(nextY);
      note.fontSize = nextFont;
      applyNoteStyle(wrapper, body, note);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      saveNotes();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startNoteRotate(e, wrapper, note) {
    const rect = wrapper.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const onMove = (ev) => {
      const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      note.rotation = Math.round(angle);
      wrapper.style.transform = `rotate(${note.rotation}deg)`;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      saveNotes();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function renderAllNotes() {
    notesLayer.innerHTML = "";
    notes.forEach((n) => createNoteElement(n, false));
    updateEmptyHint();
  }

  boardEl.addEventListener("dblclick", (e) => {
    if (activeTool !== "select") return;
    if (![boardEl, drawLayer, shapesLayer, notesLayer, itemsContainer].includes(e.target)) return;

    const note = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x: Math.max(16, Math.round(e.clientX - 12)),
      y: Math.max(16, Math.round(e.clientY - 20)),
      text: "",
      color: activeColor,
      fontSize: 28,
      rotation: 0
    };
    notes.push(note);
    saveNotes();
    createNoteElement(note, true);
  });

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!modalBackdrop.hidden) {
        closeModal();
        return;
      }
      if (wheelContainer.classList.contains("is-open")) {
        setWheelOpen(false);
        return;
      }
      if (selectedShapeId || selectedNoteId) {
        selectShape(null);
        selectNote(null);
        return;
      }
      if (activeTool !== "select") {
        setActiveTool("select");
      }
    }

    if ((e.key === "Delete" || e.key === "Backspace") && modalBackdrop.hidden) {
      if (
        document.activeElement &&
        (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName) || document.activeElement.isContentEditable)
      ) {
        return;
      }
      if (selectedShapeId) {
        shapes = shapes.filter((s) => s.id !== selectedShapeId);
        const el = shapesLayer.querySelector(`[data-id="${selectedShapeId}"]`);
        if (el) el.remove();
        selectedShapeId = null;
        saveShapes();
      } else if (selectedNoteId) {
        notes = notes.filter((n) => n.id !== selectedNoteId);
        const el = notesLayer.querySelector(`[data-id="${selectedNoteId}"]`);
        if (el) el.remove();
        selectedNoteId = null;
        saveNotes();
      }
    }
  });

  window.addEventListener("resize", () => {
    items.forEach((item) => {
      const clamped = clampSitePosition(item.x, item.y, item.size || 48);
      item.x = clamped.x;
      item.y = clamped.y;
      const el = itemsContainer.querySelector(`[data-id="${item.id}"]`);
      if (el) {
        el.style.left = `${clamped.x}px`;
        el.style.top = `${clamped.y}px`;
      }
    });
  });

  // --- Lifetime Sites Chest & Clear Buttons ---
  function buildSiteIconGraphic(site) {
    const wrap = document.createElement("div");
    wrap.className = "chest-item-icon";
    if (site.iconType === "preset" && PRESET_ICONS[site.presetId]) {
      wrap.appendChild(createSvgFromMarkup(PRESET_ICONS[site.presetId]));
    } else if (site.iconType === "upload" && site.customIcon) {
      const fb = createSvgFromMarkup(PRESET_ICONS.globe);
      const img = document.createElement("img");
      img.alt = "";
      img.hidden = true;
      wrap.appendChild(fb);
      wrap.appendChild(img);
      loadImageWithFallback(img, fb, [site.customIcon]);
    } else {
      const fb = createSvgFromMarkup(PRESET_ICONS.globe);
      const img = document.createElement("img");
      img.alt = "";
      img.hidden = true;
      wrap.appendChild(fb);
      wrap.appendChild(img);
      loadImageWithFallback(img, fb, getFaviconCandidates(site.url));
    }
    return wrap;
  }

  function pinSiteFromVault(site, clientX, clientY) {
    const size = Number(site.size) || 48;
    const rawX = typeof clientX === "number" ? clientX - Math.max(44, (size + 28) / 2) : getInitialSitePosition(size).x;
    const rawY = typeof clientY === "number" ? clientY - Math.max(44, (size + 44) / 2) : getInitialSitePosition(size).y;
    const pos = findFreePosition(rawX, rawY, size);

    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: site.url,
      name: site.name,
      x: pos.x,
      y: pos.y,
      size,
      iconType: site.iconType || "auto",
      presetId: site.presetId || "globe",
      customIcon: site.customIcon || ""
    };
    items.push(newItem);
    saveItems();
    renderSiteNode(newItem);
  }

  function renderChest() {
    chestGrid.innerHTML = "";
    chestEmpty.hidden = vault.length > 0;

    vault.forEach((site) => {
      const card = document.createElement("div");
      card.className = "chest-item";
      card.title = `Drag "${site.name}" onto the board`;
      card.appendChild(buildSiteIconGraphic(site));

      const nameEl = document.createElement("span");
      nameEl.className = "chest-item-name";
      nameEl.textContent = site.name;
      card.appendChild(nameEl);

      card.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        let dragging = false;
        let ghost = null;

        const onMove = (ev) => {
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (!dragging && dist > 6) {
            dragging = true;
            ghost = buildSiteIconGraphic(site);
            ghost.classList.add("chest-drag-ghost");
            document.body.appendChild(ghost);
          }
          if (ghost) {
            ghost.style.left = `${ev.clientX}px`;
            ghost.style.top = `${ev.clientY}px`;
          }
        };

        const onUp = (ev) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (ghost) {
            ghost.remove();
            ghost = null;
          }

          if (dragging) {
            const drawerRect = chestDrawer.getBoundingClientRect();
            const droppedInsideDrawer =
              ev.clientX >= drawerRect.left &&
              ev.clientX <= drawerRect.right &&
              ev.clientY >= drawerRect.top &&
              ev.clientY <= drawerRect.bottom;
            if (!droppedInsideDrawer) {
              pinSiteFromVault(site, ev.clientX, ev.clientY);
            }
          } else {
            pinSiteFromVault(site);
          }
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      chestGrid.appendChild(card);
    });
  }

  function setChestOpen(open) {
    chestDrawer.hidden = !open;
    chestBtn.setAttribute("aria-expanded", String(open));
  }

  chestBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setChestOpen(chestDrawer.hidden);
  });

  chestCloseBtn.addEventListener("click", () => setChestOpen(false));

  clearDrawingsBtn.addEventListener("click", () => {
    strokes = [];
    saveStrokes();
    renderStrokes();
  });

  clearTextBtn.addEventListener("click", () => {
    notes = [];
    selectedNoteId = null;
    saveNotes();
    renderAllNotes();
  });

  clearBoardBtn.addEventListener("click", () => {
    items = [];
    strokes = [];
    shapes = [];
    notes = [];
    selectedShapeId = null;
    selectedNoteId = null;
    saveItems();
    saveStrokes();
    saveShapes();
    saveNotes();
    renderAllSites();
    renderStrokes();
    renderAllShapes();
    renderAllNotes();
  });

  // --- PostgreSQL / Vercel API Sync ---
  const isHttpOrigin = window.location.protocol.startsWith("http");
  let remoteSyncTimer = null;
  let remoteDisabled = false;

  function scheduleRemoteSync() {
    if (!isHttpOrigin || remoteDisabled) return;
    clearTimeout(remoteSyncTimer);
    remoteSyncTimer = setTimeout(pushRemoteState, 450);
  }

  async function pushRemoteState() {
    if (!isHttpOrigin || remoteDisabled) return;
    const payload = {
      items,
      vault,
      strokes,
      shapes,
      notes,
      theme: document.documentElement.getAttribute("data-theme") || "light"
    };

    try {
      const headers = { "Content-Type": "application/json" };
      const secret = localStorage.getItem(STORAGE_SECRET_KEY);
      if (secret) headers["x-board-secret"] = secret;

      const res = await fetch("/api/board", {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        const entered = window.prompt("Enter board passcode to save changes:");
        if (entered) {
          localStorage.setItem(STORAGE_SECRET_KEY, entered);
          await pushRemoteState();
        }
      } else if (res.status === 404 || res.status === 503) {
        remoteDisabled = true;
      }
    } catch {
      // Offline or local static server without /api/board
    }
  }

  async function loadFromRemote() {
    if (!isHttpOrigin) return;
    try {
      const res = await fetch("/api/board");
      if (res.status === 404 || res.status === 503) {
        remoteDisabled = true;
        return;
      }
      if (!res.ok) return;
      const json = await res.json();
      if (json.empty || !json.data) return;

      const d = json.data;
      if (Array.isArray(d.items)) {
        items = d.items;
        localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
      }
      if (Array.isArray(d.vault)) {
        vault = d.vault;
        localStorage.setItem(STORAGE_VAULT_KEY, JSON.stringify(vault));
      }
      if (Array.isArray(d.strokes)) {
        strokes = d.strokes;
        localStorage.setItem(STORAGE_STROKES_KEY, JSON.stringify(strokes));
      }
      if (Array.isArray(d.shapes)) {
        shapes = d.shapes;
        localStorage.setItem(STORAGE_SHAPES_KEY, JSON.stringify(shapes));
      }
      if (Array.isArray(d.notes)) {
        notes = d.notes;
        localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
      }
      if (d.theme) {
        applyTheme(d.theme, false);
      }

      renderAllSites();
      renderStrokes();
      renderAllShapes();
      renderAllNotes();
      renderChest();
    } catch {
      // Offline or local static server without /api/board
    }
  }

  // Initial render
  renderAllSites();
  renderStrokes();
  renderAllShapes();
  renderAllNotes();
  renderChest();
  loadFromRemote();
})();
