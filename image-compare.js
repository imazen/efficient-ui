// @ts-check
// <image-compare> — Zero-dependency image comparison web component
// Single file, shadow DOM, works via <script src> or ES module import.

const STYLES = /* css */`
:host {
  display: block;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--ic-bg, #0f0f0f);
  color: var(--ic-text, #e0e0e0);
  overflow: hidden;
  contain: layout style;
  --_bg: var(--ic-bg, #0f0f0f);
  --_bg-card: var(--ic-bg-card, #1a1a1a);
  --_bg-hover: var(--ic-bg-hover, #252525);
  --_text: var(--ic-text, #e0e0e0);
  --_text-muted: var(--ic-text-muted, #888);
  --_border: var(--ic-border, #333);
  --_primary: var(--ic-primary, #3b82f6);
  --_green: var(--ic-green, #22c55e);
  --_red: var(--ic-red, #ef4444);
  --_left-color: var(--ic-left-color, #2563eb);
  --_right-color: var(--ic-right-color, #7c3aed);
}

* { box-sizing: border-box; margin: 0; padding: 0; }

/* ---- Layout bars ---- */
.bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--_border);
  background: var(--_bg-card);
  flex-wrap: wrap;
}
.bar-top {
  gap: 8px;
  padding: 8px 16px;
}

button {
  padding: 6px 12px;
  min-height: 36px;
  border: 1px solid var(--_border);
  background: var(--_bg);
  color: var(--_text);
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  white-space: nowrap;
  flex-shrink: 0;
  font-family: inherit;
  line-height: 1.3;
}
button:hover { background: var(--_bg-hover); }
button:disabled { opacity: 0.3; cursor: default; }
button.active { background: var(--_primary); color: white; border-color: var(--_primary); }

/* ---- Header ---- */
.header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--_border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.header h1 { font-size: 1.1rem; font-weight: 600; }
.header .info { font-size: 0.8rem; color: var(--_text-muted); }

/* ---- Group filter ---- */
.group-bar { overflow-x: auto; }
.group-bar button { font-size: 0.8rem; padding: 6px 14px; min-height: 36px; }

/* ---- Image nav ---- */
.image-nav { gap: 8px; padding: 8px 16px; }
.image-nav button { min-width: 44px; min-height: 44px; font-size: 1.2rem; }
.image-name {
  flex: 1;
  text-align: center;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.image-counter { font-size: 0.75rem; color: var(--_text-muted); flex-shrink: 0; }

/* ---- Slot: header ---- */
.slot-header { border-bottom: 1px solid var(--_border); }
::slotted([slot="header"]) { display: block; padding: 6px 16px; }

/* ---- Zoom bar ---- */
.zoom-bar button { font-size: 0.75rem; }
.zoom-info { font-size: 0.7rem; color: var(--_text-muted); margin-left: auto; }
.mode-btn { margin-left: 8px; }
.mode-btn.diff-active { background: var(--_red) !important; border-color: var(--_red) !important; color: white !important; }
.expand-btn.active { background: var(--_primary); color: white; border-color: var(--_primary); }

/* ---- Viewport ---- */
.viewport-container {
  position: relative;
  background: #111;
  overflow: hidden;
  touch-action: none;
}
.viewport-scroll {
  overflow: auto;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: grab;
}
.viewport-scroll.dragging { cursor: grabbing; }

.compare-container {
  position: relative;
  user-select: none;
  -webkit-user-select: none;
}
.compare-container.diff-mode { isolation: isolate; }
.compare-container.diff-boost { filter: brightness(5) saturate(3); }

.compare-container img {
  display: block;
  user-select: none;
  -webkit-user-drag: none;
}

.compare-left { position: relative; z-index: 1; }
.compare-right {
  position: absolute;
  top: 0; left: 0;
  z-index: 2;
}
.diff-overlay {
  position: absolute;
  top: 0; left: 0;
  z-index: 2;
  mix-blend-mode: difference;
}
.diff-label {
  position: absolute;
  bottom: 8px; left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.8);
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 0.75rem;
  z-index: 15;
  pointer-events: none;
}

/* ---- Slider handle ---- */
.slider-handle {
  position: absolute;
  top: 0; bottom: 0;
  width: 4px;
  background: white;
  z-index: 10;
  cursor: ew-resize;
  box-shadow: 0 0 8px rgba(0,0,0,0.5);
  transition: width 0.15s, background 0.15s, box-shadow 0.15s;
  padding: 0 20px;
  margin: 0 -20px;
  background-clip: content-box;
}
.slider-handle.active {
  width: 1px;
  background: rgba(255,255,255,0.05);
  box-shadow: none;
}
.slider-handle::before {
  content: '';
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 40px; height: 40px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  transition: opacity 0.15s;
}
.slider-handle.active::before { opacity: 0; }
.slider-handle::after {
  content: '\\2194';
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  font-size: 1.25rem;
  color: #333;
  z-index: 1;
  transition: opacity 0.15s;
}
.slider-handle.active::after { opacity: 0; }

.slider-peek {
  position: absolute;
  top: 0; left: 0;
  pointer-events: none;
  z-index: 9;
  clip-path: inset(0 100% 0 100%);
}

/* ---- Compare labels ---- */
.compare-labels {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-weight: 600;
  position: absolute;
  bottom: 0; left: 0; right: 0;
  z-index: 15;
  pointer-events: none;
}
.compare-labels span {
  display: inline-block;
  max-width: 33%;
  padding: 3px 10px;
  border-radius: 6px;
  background: transparent;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.compare-labels span:first-child { border: 1px solid var(--_left-color); color: var(--_left-color); }
.compare-labels span:last-child { border: 1px solid var(--_right-color); color: var(--_right-color); text-align: right; margin-left: auto; }

/* Zoom rendering modes */
.zoom-fit img, .zoom-smooth img { image-rendering: auto; }
.zoom-pixel img {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* ---- Choice tabs ---- */
.choice-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 12px;
  border-top: 1px solid var(--_border);
  background: var(--_bg-card);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.choice-tabs button {
  padding: 8px 16px;
  min-height: 44px;
  transition: transform 0.1s ease-out;
}
.choice-tabs button.sel-left { background: var(--_left-color); color: white; border-color: var(--_left-color); }
.choice-tabs button.sel-right { background: var(--_right-color); color: white; border-color: var(--_right-color); }
.choice-tabs button .note { font-size: 0.65rem; color: var(--_text-muted); display: block; }
.choice-tabs button.sel-left .note,
.choice-tabs button.sel-right .note { color: rgba(255,255,255,0.7); }

.side-badge {
  display: inline-block;
  font-size: 0.6rem; font-weight: 700;
  width: 16px; height: 16px; line-height: 16px;
  text-align: center; border-radius: 3px;
  margin-right: 4px; vertical-align: middle;
  background: rgba(255,255,255,0.25);
}
.lock-icon {
  display: inline-block;
  width: 1em; text-align: center;
  transition: opacity 0.1s ease-out;
}
.lock-icon.lock-ghost { opacity: 0; }
.lock-icon.lock-hidden { opacity: 0; }
.choice-tabs button.sel-left:hover .lock-icon.lock-ghost,
.choice-tabs button.sel-right:hover .lock-icon.lock-ghost { opacity: 0.2; }
.choice-tabs button.locked { position: relative; overflow: hidden; }
.choice-tabs button.locked::after {
  content: '';
  position: absolute; inset: 0;
  border: 2px solid currentColor;
  border-radius: 4px;
  opacity: 0.5;
  pointer-events: none;
}
.choice-tabs button.locked:hover { transform: scale(0.95); }
.choice-tabs button.locked:hover .lock-icon { opacity: 0.15; }
.choice-tabs button.sel-left:not(.locked):hover,
.choice-tabs button.sel-right:not(.locked):hover { transform: scale(0.95); }
.choice-tabs button.locking { animation: lock-pulse 0.4s ease-out; }
@keyframes lock-pulse {
  0% { transform: scale(1); }
  50% { transform: scale(0.93); }
  100% { transform: scale(1); }
}
.tab-sep {
  width: 1px; height: 28px;
  background: var(--_border);
  flex-shrink: 0; align-self: center;
}

/* ---- Direction arrows (directional mode) ---- */
.direction-arrows {
  position: absolute;
  inset: 0;
  z-index: 20;
  pointer-events: none;
}
.dir-btn {
  position: absolute;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 14px;
  min-width: 44px; min-height: 44px;
  background: rgba(0,0,0,0.6);
  color: white;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 6px;
  cursor: pointer;
  font-size: 1.2rem;
  backdrop-filter: blur(4px);
  transition: background 0.15s;
}
.dir-btn:hover { background: rgba(0,0,0,0.8); }
.dir-btn:disabled { opacity: 0.3; cursor: default; }
.dir-btn .dir-label { font-size: 0.6rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
.dir-btn.dir-left { left: 12px; top: 50%; transform: translateY(-50%); }
.dir-btn.dir-right { right: 12px; top: 50%; transform: translateY(-50%); }
.dir-btn.dir-up { top: 12px; left: 50%; transform: translateX(-50%); }
.dir-btn.dir-down { bottom: 12px; left: 50%; transform: translateX(-50%); }

/* View mode indicator for directional */
.view-mode-badge {
  position: absolute;
  top: 8px; right: 8px;
  z-index: 15;
  background: rgba(0,0,0,0.7);
  color: white;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.75rem;
  pointer-events: none;
}

/* ---- Metrics table ---- */
.metrics-section {
  padding: 8px 12px;
  border-top: 1px solid var(--_border);
}
.metrics-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.metrics-table th, .metrics-table td {
  padding: 4px 8px;
  text-align: right;
  border-bottom: 1px solid var(--_border);
}
.metrics-table th { color: var(--_text-muted); font-weight: 500; cursor: pointer; }
.metrics-table td:first-child, .metrics-table th:first-child { text-align: left; }
.metrics-table tr.active { background: rgba(59, 130, 246, 0.15); }
.metrics-table .best { color: var(--_green); font-weight: 600; }
.metrics-table th.sorted { color: var(--_primary); }
.metrics-table tr { cursor: pointer; }

/* ---- Summary ---- */
.summary-toggle {
  padding: 8px 12px;
  border-top: 1px solid var(--_border);
  cursor: pointer;
  font-size: 0.8rem;
  color: var(--_text-muted);
  background: var(--_bg-card);
}
.summary-toggle:hover { background: var(--_bg-hover); }
.summary-section {
  padding: 8px 12px;
  border-top: 1px solid var(--_border);
  display: none;
}
.summary-section.open { display: block; }
.summary-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.summary-table th, .summary-table td {
  padding: 4px 8px;
  text-align: right;
  border-bottom: 1px solid var(--_border);
  cursor: pointer;
}
.summary-table th { color: var(--_text-muted); font-weight: 500; }
.summary-table td:first-child, .summary-table th:first-child { text-align: left; cursor: default; }
.summary-table .best { color: var(--_green); font-weight: 600; }
.summary-table th.sorted { color: var(--_primary); }
.metrics-table a, .summary-table a { color: inherit; text-decoration: underline; text-decoration-color: var(--_text-muted); text-underline-offset: 2px; }
.metrics-table a:hover, .summary-table a:hover { text-decoration-color: var(--_primary); }

/* ---- Keyboard help ---- */
.kbd-help {
  padding: 8px 12px;
  font-size: 0.7rem;
  color: var(--_text-muted);
  border-top: 1px solid var(--_border);
}
.kbd-help kbd {
  background: var(--_bg-hover);
  border: 1px solid var(--_border);
  border-radius: 3px;
  padding: 1px 4px;
  font-family: monospace;
}

/* ---- Loading overlay ---- */
.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.5);
  z-index: 30;
  pointer-events: none;
}
.loading-spinner {
  width: 32px; height: 32px;
  border: 3px solid rgba(255,255,255,0.2);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 540px) {
  .choice-tabs { flex-wrap: wrap; }
  .zoom-bar { flex-wrap: wrap; }
  .kbd-help { display: none; }
}
`;

const TEMPLATE = /* html */`
<div class="header" part="header">
  <h1 id="title"></h1>
  <span class="info" id="info"></span>
</div>
<div class="bar group-bar" id="group-bar" style="display:none"></div>
<div class="bar bar-top image-nav" id="image-nav">
  <button id="btn-prev" aria-label="Previous image">&larr;</button>
  <span class="image-name" id="img-name"></span>
  <span class="image-counter" id="img-counter"></span>
  <button id="btn-next" aria-label="Next image">&rarr;</button>
</div>
<div class="slot-header"><slot name="header"></slot></div>
<div class="bar zoom-bar" id="zoom-bar"></div>
<div class="viewport-container" id="viewport-container">
  <div class="viewport-scroll zoom-fit" id="viewport-scroll">
    <div class="compare-container" id="compare-container"></div>
  </div>
</div>
<div class="choice-tabs" id="choice-tabs"></div>
<div class="metrics-section" id="metrics-section"></div>
<div class="summary-toggle" id="summary-toggle" style="display:none">&#9660; Summary</div>
<div class="summary-section" id="summary-section"></div>
<div class="kbd-help" id="kbd-help"></div>
`;

const HANDLE_HIT_RADIUS = 30;
const LONG_PRESS_MS = 400;

class ImageCompareElement extends HTMLElement {
  /** @type {ShadowRoot} */
  #shadow;

  // ---- State ----
  #config = /** @type {import('./image-compare').ImageCompareConfig} */ ({});
  #currentIdx = 0;
  #currentImage = /** @type {import('./image-compare').CompareImage | null} */ (null);
  #selected = [0, 1]; // choice indices: 0=original, 1..N=variants
  #lockedSet = new Set([0]);
  #expandedViewport = false;
  #zoomMode = 'fit';
  #viewMode = 'slider'; // 'slider' | 'diff' | 'diff+'
  #pixelateMode = true;
  #sliderPct = 20;
  #continuousZoom = null;
  #activeGroup = null;
  #metricSort = { key: null, asc: true };
  #summarySort = { key: null, asc: true };
  #summaryOpen = false;

  // Interaction state
  #isSliding = false;
  #isPanning = false;
  #panStart = { x: 0, y: 0, scrollLeft: 0, scrollTop: 0 };
  #pinchStartDist = 0;
  #pinchStartZoom = 1;
  #longPressTimer = null;
  #longPressFired = false;
  #loading = false;

  // Directional mode state
  #dirViewMode = 'encoded'; // 'encoded' | 'original' | 'diff'
  #dirSliderMode = false; // toggle between arrows and slider comparison

  // rAF debounce
  #renderPending = false;

  // Bound handlers (for cleanup)
  #boundHandlers = {};

  constructor() {
    super();
    this.#shadow = this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = STYLES;
    this.#shadow.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = TEMPLATE;
    while (wrapper.firstChild) this.#shadow.appendChild(wrapper.firstChild);

    // Bind event handlers
    this.#boundHandlers = {
      keydown: this.#onKeydown.bind(this),
      mousedown: this.#onMousedown.bind(this),
      mousemove: this.#onMousemove.bind(this),
      mouseup: this.#onMouseup.bind(this),
      wheel: this.#onWheel.bind(this),
      touchstart: this.#onTouchstart.bind(this),
      touchmove: this.#onTouchmove.bind(this),
      touchend: this.#onTouchend.bind(this),
      resize: this.#scheduleRender.bind(this),
      scroll: this.#onViewportScroll.bind(this),
    };
  }

  connectedCallback() {
    // Wire up static button handlers
    this.#$('btn-prev').addEventListener('click', () => this.#prevImage());
    this.#$('btn-next').addEventListener('click', () => this.#nextImage());
    this.#$('summary-toggle').addEventListener('click', () => this.#toggleSummary());

    // Scoped event listeners on shadow root / viewport
    const root = this.#shadow;
    const viewport = this.#$('viewport-scroll');

    root.addEventListener('mousedown', this.#boundHandlers.mousedown);
    root.addEventListener('mousemove', this.#boundHandlers.mousemove);
    root.addEventListener('mouseup', this.#boundHandlers.mouseup);
    viewport.addEventListener('wheel', this.#boundHandlers.wheel, { passive: false });
    root.addEventListener('touchstart', this.#boundHandlers.touchstart, { passive: true });
    root.addEventListener('touchmove', this.#boundHandlers.touchmove, { passive: false });
    root.addEventListener('touchend', this.#boundHandlers.touchend);
    viewport.addEventListener('scroll', this.#boundHandlers.scroll);

    // Keyboard on document so shortcuts work regardless of focus
    document.addEventListener('keydown', this.#boundHandlers.keydown);
    window.addEventListener('resize', this.#boundHandlers.resize);

    // Initial render if config already set
    if (this.#currentImage || (this.#config.images && this.#config.images.length > 0)) {
      this.#render();
    }
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.#boundHandlers.keydown);
    window.removeEventListener('resize', this.#boundHandlers.resize);
  }

  // ---- Public API ----

  /** @param {import('./image-compare').ImageCompareConfig} cfg */
  set config(cfg) {
    this.#config = cfg || {};
    this.#currentIdx = 0;
    this.#activeGroup = null;
    this.#summaryOpen = false;
    this.#sliderPct = cfg.initialSliderPct ?? 20;

    if (cfg.mode === 'directional') {
      this.#dirViewMode = 'encoded';
      this.#dirSliderMode = false;
    }

    if (cfg.images && cfg.images.length > 0) {
      this.#currentImage = cfg.images[0];
    } else if (cfg.current) {
      this.#currentImage = cfg.current;
    }

    // Apply zoom mode
    if (cfg.initialZoom && cfg.initialZoom !== 'fit') {
      this.#zoomMode = cfg.initialZoom;
    }

    this.#render();
  }

  get config() { return this.#config; }

  /** Navigate to image by index (list mode) */
  goToImage(index) {
    const filtered = this.#getFilteredImages();
    if (index >= 0 && index < filtered.length) {
      this.#currentIdx = index;
      this.#currentImage = filtered[index];
      this.#render();
      this.#preloadNeighbors();
      this.#emit('image-change', { index, image: this.#currentImage });
    }
  }

  /** Select variants for left/right comparison */
  selectVariants(left, right) {
    this.#selected = [left, right];
    this.#render();
    this.#emit('variant-change', {
      selected: [...this.#selected],
      locked: [...this.#lockedSet],
      names: this.#getChoiceNames(),
    });
  }

  /** Set zoom level programmatically */
  setZoom(level) {
    this.#zoomMode = level;
    this.#continuousZoom = null;
    this.#render();
  }

  /** Update the current image (callback mode) */
  set currentImage(img) {
    this.#currentImage = img;
    this.#loading = false;
    this.#render();
  }

  /** Update directional navigation config */
  set directions(dirs) {
    this.#config.directions = dirs;
    this.#renderDirectionArrows();
  }

  // ---- Helpers ----

  #$(id) { return this.#shadow.getElementById(id); }

  #emit(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  #getDPR() { return window.devicePixelRatio || 1; }

  #getZoomScale() {
    const dpr = this.#getDPR();
    switch (this.#zoomMode) {
      case 'fit': return 'fit';
      case 'native': return 1 / dpr;
      case '2x': return 2 / dpr;
      case '3x': return 3 / dpr;
      case '4x': return 4 / dpr;
      default: return 'fit';
    }
  }

  #getEffectiveScale() {
    if (this.#continuousZoom !== null) return this.#continuousZoom;
    const s = this.#getZoomScale();
    return s === 'fit' ? null : s;
  }

  #getFilteredImages() {
    const imgs = this.#config.images || [];
    if (this.#activeGroup === null) return imgs;
    return imgs.filter(img => img.group === this.#activeGroup);
  }

  #getGroups() {
    const seen = new Set();
    const groups = [];
    for (const img of (this.#config.images || [])) {
      if (img.group && !seen.has(img.group)) {
        seen.add(img.group);
        groups.push(img.group);
      }
    }
    return groups;
  }

  #getChoices() {
    const img = this.#currentImage;
    if (!img) return [];
    const choices = [{ name: 'original', note: '', isOriginal: true }];
    for (const v of img.variants) {
      if (v.name === 'original') continue;
      choices.push({ name: v.name, note: v.note || '', isOriginal: false });
    }
    return choices;
  }

  #getChoiceNames() {
    return this.#getChoices().map(c => c.name);
  }

  #nonOriginalVariants() {
    const img = this.#currentImage;
    return img ? img.variants.filter(v => v.name !== 'original') : [];
  }

  #choiceSrc(choiceIdx) {
    const img = this.#currentImage;
    if (!img) return '';
    if (choiceIdx === 0) {
      // original = first variant tagged as original, or variants[0]
      const orig = img.variants.find(v => v.name === 'original');
      return orig ? orig.url : img.variants[0]?.url || '';
    }
    return this.#nonOriginalVariants()[choiceIdx - 1]?.url || '';
  }

  #choiceLabel(choiceIdx) {
    const img = this.#currentImage;
    if (!img) return '';
    if (choiceIdx === 0) return 'original';
    const v = this.#nonOriginalVariants()[choiceIdx - 1];
    if (!v) return '';
    return v.name + (v.note ? ` (${v.note})` : '');
  }

  // ---- Render orchestration ----

  #scheduleRender() {
    if (this.#renderPending) return;
    this.#renderPending = true;
    requestAnimationFrame(() => {
      this.#renderPending = false;
      this.#render();
    });
  }

  #render() {
    const img = this.#currentImage;
    if (!img) return;

    const mode = this.#config.mode || 'slider';
    const isSliderMode = mode === 'slider';
    const isDirectional = mode === 'directional';
    const hasImages = this.#config.images && this.#config.images.length > 0;
    const hasNav = !!this.#config.imageNav;

    // Clamp selected indices
    const numChoices = this.#nonOriginalVariants().length + 1;
    this.#selected = this.#selected.map(s => Math.min(s, numChoices - 1));

    // Header
    this.#renderHeader(img, hasImages, hasNav);

    // Group bar
    this.#renderGroupBar();

    // Image nav
    this.#renderImageNav(img, hasImages, hasNav);

    // Zoom bar
    this.#renderZoomBar(isDirectional);

    // Viewport
    this.#renderViewport(img, isDirectional);

    // Choice tabs (slider mode only)
    const tabsEl = this.#$('choice-tabs');
    if (isSliderMode) {
      tabsEl.style.display = '';
      this.#renderChoiceTabs(img);
    } else {
      tabsEl.style.display = 'none';
    }

    // Metrics
    this.#renderMetrics(img);

    // Summary
    this.#renderSummaryToggle(hasImages);

    // Keyboard help
    this.#renderKeyHelp(isDirectional);
  }

  #renderHeader(img, hasImages, hasNav) {
    const titleEl = this.#$('title');
    const infoEl = this.#$('info');
    const headerEl = this.#shadow.querySelector('.header');

    if (this.#config.title) {
      headerEl.style.display = '';
      titleEl.textContent = this.#config.title || '';
      const filtered = this.#getFilteredImages();
      infoEl.textContent = hasImages ? `${filtered.length} images` : '';
    } else {
      headerEl.style.display = 'none';
    }
  }

  #renderGroupBar() {
    const bar = this.#$('group-bar');
    const groups = this.#getGroups();
    const show = this.#config.showGroupFilter !== undefined
      ? this.#config.showGroupFilter
      : groups.length > 1;

    if (!show) { bar.style.display = 'none'; return; }
    bar.style.display = '';

    let html = `<button class="${this.#activeGroup === null ? 'active' : ''}">All</button>`;
    for (const g of groups) {
      html += `<button class="${this.#activeGroup === g ? 'active' : ''}" data-group="${this.#esc(g)}">${this.#esc(g)}</button>`;
    }
    bar.innerHTML = html;

    // Wire up click handlers
    for (const btn of bar.querySelectorAll('button')) {
      btn.addEventListener('click', () => {
        const g = btn.dataset.group || null;
        this.#activeGroup = g;
        this.#currentIdx = 0;
        const filtered = this.#getFilteredImages();
        if (filtered.length > 0) this.#currentImage = filtered[0];
        this.#render();
      });
    }
  }

  #renderImageNav(img, hasImages, hasNav) {
    const nav = this.#$('image-nav');
    const nameEl = this.#$('img-name');
    const counterEl = this.#$('img-counter');
    const prevBtn = this.#$('btn-prev');
    const nextBtn = this.#$('btn-next');

    if (!hasImages && !hasNav) {
      nav.style.display = 'none';
      return;
    }
    nav.style.display = '';

    const displayName = img.group ? `${img.group}: ${img.name}` : img.name;
    nameEl.textContent = displayName;

    if (hasImages) {
      const filtered = this.#getFilteredImages();
      counterEl.textContent = `${this.#currentIdx + 1} / ${filtered.length}`;
      prevBtn.disabled = this.#currentIdx === 0;
      nextBtn.disabled = this.#currentIdx === filtered.length - 1;
    } else if (hasNav) {
      counterEl.textContent = this.#config.imageNav.positionLabel || '';
      prevBtn.disabled = !this.#config.imageNav.prev;
      nextBtn.disabled = !this.#config.imageNav.next;
    }
  }

  #renderZoomBar(isDirectional) {
    const dpr = this.#getDPR();
    const nativePct = Math.round((1 / dpr) * 100);
    const levels = [
      { key: 'fit', label: 'Fit' },
      { key: 'native', label: `1:1 (${nativePct}%)` },
      { key: '2x', label: '2:1' },
      { key: '3x', label: '3:1' },
      { key: '4x', label: '4:1' },
    ];

    const bar = this.#$('zoom-bar');
    let html = '';
    for (const z of levels) {
      const isActive = this.#continuousZoom === null && this.#zoomMode === z.key;
      html += `<button class="${isActive ? 'active' : ''}" data-zoom="${z.key}">${z.label}</button>`;
    }

    // Pixelate/Smooth toggle
    html += `<button class="${this.#pixelateMode ? 'active' : ''}" data-action="pixelate">${this.#pixelateMode ? 'Pixel' : 'Smooth'}</button>`;

    // Expand/Collapse
    html += `<button class="expand-btn ${this.#expandedViewport ? 'active' : ''}" data-action="expand">${this.#expandedViewport ? '\u25F3 Collapse' : '\u25F2 Expand'}</button>`;

    // View mode button
    if (isDirectional) {
      // Toggle between directional arrows and slider compare
      const label = this.#dirSliderMode ? 'Arrows' : 'Slider';
      html += `<button class="mode-btn" data-action="dir-toggle">${label}</button>`;
    }

    // Slide/Diff toggle
    const modeLabel = this.#viewMode === 'slider' ? 'Slide' : this.#viewMode === 'diff' ? 'Diff' : 'Diff+';
    const modeActive = this.#viewMode !== 'slider' ? ' diff-active' : '';
    html += `<button class="mode-btn${modeActive}" data-action="diff">${modeLabel}</button>`;

    // Info
    let info = `${dpr}x DPR`;
    if (this.#continuousZoom !== null) {
      info += ` \u00B7 ${Math.round(this.#continuousZoom * dpr * 100)}%`;
    }
    html += `<span class="zoom-info">${info}</span>`;

    bar.innerHTML = html;

    // Wire up handlers
    for (const btn of bar.querySelectorAll('button[data-zoom]')) {
      btn.addEventListener('click', () => {
        this.#zoomMode = btn.dataset.zoom;
        this.#continuousZoom = null;
        this.#render();
        this.#emit('zoom-change', { mode: this.#zoomMode, scale: this.#getEffectiveScale() });
      });
    }
    for (const btn of bar.querySelectorAll('button[data-action]')) {
      btn.addEventListener('click', () => {
        switch (btn.dataset.action) {
          case 'pixelate':
            this.#pixelateMode = !this.#pixelateMode;
            this.#render();
            break;
          case 'expand':
            this.#expandedViewport = !this.#expandedViewport;
            this.#render();
            break;
          case 'diff':
            this.#toggleDiff();
            break;
          case 'dir-toggle':
            this.#dirSliderMode = !this.#dirSliderMode;
            this.#render();
            break;
        }
      });
    }
  }

  #renderViewport(img, isDirectional) {
    const container = this.#$('compare-container');
    const scroll = this.#$('viewport-scroll');
    const vcont = this.#$('viewport-container');
    const scale = this.#continuousZoom !== null ? this.#continuousZoom : this.#getZoomScale();

    const isFit = scale === 'fit';
    const zoomCls = 'viewport-scroll ' + (isFit ? 'zoom-fit' : (this.#pixelateMode ? 'zoom-pixel' : 'zoom-smooth'));
    scroll.className = zoomCls;

    // Compute viewport height
    const headerH = this.#shadow.querySelector('.header')?.offsetHeight || 0;
    const navH = this.#$('image-nav')?.offsetHeight || 0;
    const zoomBarH = this.#$('zoom-bar')?.offsetHeight || 0;
    let viewportH;
    if (this.#expandedViewport) {
      const viewportW = scroll.clientWidth || this.offsetWidth;
      const aspect = img.width / img.height;
      viewportH = Math.round(viewportW / aspect);
      viewportH = Math.min(viewportH, Math.round(window.innerHeight * 0.9));
      viewportH = Math.max(200, viewportH);
    } else {
      const belowH = 250;
      const available = window.innerHeight - headerH - navH - zoomBarH - belowH;
      viewportH = Math.max(200, Math.min(available, window.innerHeight * 0.55));
    }
    scroll.style.height = viewportH + 'px';

    // Compute explicit pixel dimensions
    let styleAttr = '';
    if (isFit) {
      const viewportW = scroll.clientWidth || this.offsetWidth;
      const aspect = img.width / img.height;
      let fitW, fitH;
      if (viewportW / viewportH > aspect) {
        fitH = viewportH;
        fitW = Math.round(fitH * aspect);
      } else {
        fitW = viewportW;
        fitH = Math.round(fitW / aspect);
      }
      styleAttr = `width:${fitW}px;height:${fitH}px;`;
    } else {
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      styleAttr = `width:${w}px;height:${h}px;`;
    }

    // Directional mode rendering
    if (isDirectional && !this.#dirSliderMode) {
      this.#renderDirectionalViewport(img, container, styleAttr);
      this.#renderDirectionArrows();
      return;
    }

    // Remove any direction arrows
    const existingArrows = this.#shadow.querySelector('.direction-arrows');
    if (existingArrows) existingArrows.remove();
    const existingBadge = this.#shadow.querySelector('.view-mode-badge');
    if (existingBadge) existingBadge.remove();

    // Slider mode viewport
    const leftIdx = Math.min(...this.#selected);
    const rightIdx = Math.max(...this.#selected);
    const leftSrc = this.#choiceSrc(leftIdx);
    const rightSrc = this.#choiceSrc(rightIdx);
    const leftLabel = this.#choiceLabel(leftIdx);
    const rightLabel = this.#choiceLabel(rightIdx);

    const isDiff = (this.#viewMode === 'diff' || this.#viewMode === 'diff+') && leftIdx !== rightIdx;
    const diffCls = this.#viewMode === 'diff+' ? ' diff-mode diff-boost' : isDiff ? ' diff-mode' : '';
    container.className = 'compare-container' + diffCls;

    if (leftIdx === rightIdx) {
      container.innerHTML = `
        <img class="compare-left" src="${this.#esc(leftSrc)}" style="${styleAttr}" alt="${this.#esc(leftLabel)}" draggable="false">
        <div class="compare-labels"><span>${this.#esc(leftLabel)}</span></div>
      `;
    } else if (isDiff) {
      container.innerHTML = `
        <img class="compare-left" src="${this.#esc(leftSrc)}" style="${styleAttr}" alt="${this.#esc(leftLabel)}" draggable="false">
        <img class="diff-overlay" src="${this.#esc(rightSrc)}" style="${styleAttr}" alt="${this.#esc(rightLabel)}" draggable="false">
        <div class="diff-label">DIFF: ${this.#esc(leftLabel)} vs ${this.#esc(rightLabel)} (black = identical)</div>
      `;
    } else {
      const origSrc = this.#choiceSrc(0);
      container.innerHTML = `
        <img class="compare-left" src="${this.#esc(leftSrc)}" style="${styleAttr}" alt="${this.#esc(leftLabel)}" draggable="false">
        <img class="compare-right" src="${this.#esc(rightSrc)}" style="${styleAttr}clip-path:inset(0 0 0 ${this.#sliderPct}%);" alt="${this.#esc(rightLabel)}" draggable="false">
        <img class="slider-peek" src="${this.#esc(origSrc)}" style="${styleAttr}" alt="original peek" draggable="false">
        <div class="slider-handle" style="left:${this.#sliderPct}%;"></div>
        <div class="compare-labels">
          <span>${this.#esc(leftLabel)}</span>
          <span>${this.#esc(rightLabel)}</span>
        </div>
      `;
    }

    // Loading overlay
    if (this.#loading) {
      const overlay = document.createElement('div');
      overlay.className = 'loading-overlay';
      overlay.innerHTML = '<div class="loading-spinner"></div>';
      vcont.appendChild(overlay);
    } else {
      const existing = vcont.querySelector('.loading-overlay');
      if (existing) existing.remove();
    }

    requestAnimationFrame(() => {
      if (this.#viewMode === 'slider') this.#repositionSlider();
      this.#repositionLabels();
    });
  }

  #renderDirectionalViewport(img, container, styleAttr) {
    container.className = 'compare-container';

    // In directional mode, we show one image at a time based on dirViewMode
    // Variants: original is variants[0] or the one named 'original'
    // Encoded is the "primary" variant (usually index 1 or the non-original)
    const origVariant = img.variants.find(v => v.name === 'original') || img.variants[0];
    const encodedVariant = img.variants.find(v => v.name !== 'original') || img.variants[0];

    const origSrc = origVariant?.url || '';
    const encodedSrc = encodedVariant?.url || '';

    const isDiff = this.#dirViewMode === 'diff';

    if (isDiff) {
      container.className = 'compare-container diff-mode';
      container.innerHTML = `
        <img class="compare-left" src="${this.#esc(origSrc)}" style="${styleAttr}" alt="original" draggable="false">
        <img class="diff-overlay" src="${this.#esc(encodedSrc)}" style="${styleAttr}" alt="encoded" draggable="false">
        <div class="diff-label">DIFF (black = identical)</div>
      `;
    } else {
      const src = this.#dirViewMode === 'original' ? origSrc : encodedSrc;
      const label = this.#dirViewMode === 'original' ? 'Original' : encodedVariant?.name || 'Encoded';
      container.innerHTML = `
        <img class="compare-left" src="${this.#esc(src)}" style="${styleAttr}" alt="${this.#esc(label)}" draggable="false">
      `;
    }

    // View mode badge
    let badge = this.#shadow.querySelector('.view-mode-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'view-mode-badge';
      this.#$('viewport-container').appendChild(badge);
    }
    const modeNames = { encoded: 'Encoded', original: 'Original', diff: 'Diff' };
    badge.textContent = modeNames[this.#dirViewMode] || this.#dirViewMode;
  }

  #renderDirectionArrows() {
    const dirs = this.#config.directions;
    if (!dirs) return;
    if (this.#config.mode !== 'directional' || this.#dirSliderMode) {
      const existing = this.#shadow.querySelector('.direction-arrows');
      if (existing) existing.remove();
      return;
    }

    let arrowContainer = this.#shadow.querySelector('.direction-arrows');
    if (!arrowContainer) {
      arrowContainer = document.createElement('div');
      arrowContainer.className = 'direction-arrows';
      this.#$('viewport-container').appendChild(arrowContainer);
    }

    const arrows = [
      { dir: 'left', arrow: '\u2190', cfg: dirs.left },
      { dir: 'right', arrow: '\u2192', cfg: dirs.right },
      { dir: 'up', arrow: '\u2191', cfg: dirs.up },
      { dir: 'down', arrow: '\u2193', cfg: dirs.down },
    ];

    let html = '';
    for (const a of arrows) {
      if (!a.cfg) continue;
      html += `<button class="dir-btn dir-${a.dir}" ${a.cfg.enabled ? '' : 'disabled'} data-dir="${a.dir}">
        <span>${a.arrow}</span>
        <span class="dir-label">${this.#esc(a.cfg.label)}</span>
      </button>`;
    }
    arrowContainer.innerHTML = html;

    // Wire up handlers
    for (const btn of arrowContainer.querySelectorAll('button[data-dir]')) {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.dir;
        const nav = dirs[dir];
        if (nav && nav.enabled && nav.go) {
          nav.go();
        }
      });
    }
  }

  #renderChoiceTabs(img) {
    const tabs = this.#$('choice-tabs');
    const choices = this.#getChoices();
    const leftIdx = Math.min(...this.#selected);
    const rightIdx = Math.max(...this.#selected);

    let html = '';
    for (let i = 0; i < choices.length; i++) {
      const c = choices[i];
      const isLeft = i === leftIdx;
      const isRight = i === rightIdx && leftIdx !== rightIdx;
      const isLocked = this.#lockedSet.has(i);

      let cls = '';
      if (isLeft) cls = 'sel-left';
      else if (isRight) cls = 'sel-right';
      if (isLocked) cls += ' locked';

      const lockVis = isLocked ? '' : (isLeft || isRight) ? ' lock-ghost' : ' lock-hidden';
      const badge = isLeft ? '<span class="side-badge">L</span>' : isRight ? '<span class="side-badge">R</span>' : '';
      const note = c.note ? `<span class="note">${this.#esc(c.note)}</span>` : '';
      const label = c.isOriginal ? 'original' : c.name;

      html += `<button class="${cls}" data-choice="${i}">\u200B${badge}<span class="lock-icon${lockVis}">\u{1F512}</span> ${this.#esc(label)}${note}</button>`;

      if (i === 0) html += '<span class="tab-sep"></span>';
    }
    tabs.innerHTML = html;

    // Wire up pointer handlers for long-press lock / tap select
    for (const btn of tabs.querySelectorAll('button[data-choice]')) {
      const idx = parseInt(btn.dataset.choice);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.#longPressFired = false;
        this.#longPressTimer = setTimeout(() => {
          this.#longPressFired = true;
          this.#lockChoice(idx);
        }, LONG_PRESS_MS);
      });
      btn.addEventListener('pointerup', (e) => {
        e.stopPropagation();
        clearTimeout(this.#longPressTimer);
        if (this.#longPressFired) return;
        if (this.#lockedSet.has(idx)) {
          this.#unlockChoice(idx);
        } else {
          this.#toggleChoice(idx);
        }
      });
      btn.addEventListener('pointerleave', () => {
        clearTimeout(this.#longPressTimer);
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  #renderMetrics(img) {
    const section = this.#$('metrics-section');
    const columns = this.#config.columns;
    if (!columns || columns.length === 0 || !img.variants.some(v => v.stats)) {
      section.style.display = 'none';
      return;
    }
    section.style.display = '';

    // Only non-original variants with stats
    const variants = img.variants.filter(v => v.name !== 'original' && v.stats);
    if (variants.length === 0) { section.innerHTML = ''; return; }

    // Build sorted index array
    const indices = variants.map((_, i) => i);
    if (this.#metricSort.key) {
      const k = this.#metricSort.key;
      const asc = this.#metricSort.asc;
      indices.sort((a, b) => {
        const va = variants[a].stats?.[k] ?? Infinity;
        const vb = variants[b].stats?.[k] ?? Infinity;
        return asc ? va - vb : vb - va;
      });
    }

    // Find best values
    const best = {};
    for (const col of columns) {
      const vals = variants.map(v => v.stats?.[col.key]).filter(v => v != null && v > 0);
      if (vals.length > 0) {
        best[col.key] = col.direction === 'asc' ? Math.min(...vals) : Math.max(...vals);
      }
    }

    // Which variants are selected? Map selected choice indices to variant indices
    const selVariantNames = new Set(
      this.#selected.filter(s => s > 0).map(s => this.#nonOriginalVariants()[s - 1]?.name)
    );

    const defaultFmt = (v) => typeof v === 'number' ? v.toFixed(2) : String(v ?? '-');

    // Build table
    let html = '<table class="metrics-table"><tr><th>Variant</th>';
    for (const col of columns) {
      const arrow = col.direction === 'asc' ? ' \u2193' : ' \u2191';
      const sorted = this.#metricSort.key === col.key;
      const sortArrow = sorted ? (this.#metricSort.asc ? ' \u25B2' : ' \u25BC') : '';
      const cls = sorted ? ' class="sorted"' : '';
      html += `<th${cls} data-sort="${col.key}">${this.#esc(col.label)}${arrow}${sortArrow}</th>`;
    }
    html += '</tr>';

    for (const i of indices) {
      const v = variants[i];
      const active = selVariantNames.has(v.name) ? ' active' : '';
      // Map variant back to choice index (variant index + 1 since 0 = original)
      const choiceIdx = this.#nonOriginalVariants().indexOf(v) + 1;
      html += `<tr class="${active}" data-choice="${choiceIdx}">`;
      const nameHtml = v.nameUrl
        ? `<a href="${this.#esc(v.nameUrl)}" target="_blank" rel="noopener">${this.#esc(v.name)}</a>`
        : this.#esc(v.name);
      html += v.note ? `<td title="${this.#esc(v.note)}">${nameHtml}</td>` : `<td>${nameHtml}</td>`;
      for (const col of columns) {
        const val = v.stats?.[col.key];
        const fmt = col.format || defaultFmt;
        const isBest = val != null && val === best[col.key] ? ' best' : '';
        html += `<td class="${isBest}">${val != null ? fmt(val) : '-'}</td>`;
      }
      html += '</tr>';
    }
    html += '</table>';
    section.innerHTML = html;

    // Wire up sort and row click
    for (const th of section.querySelectorAll('th[data-sort]')) {
      th.addEventListener('click', () => {
        this.#sortMetrics(th.dataset.sort);
      });
    }
    for (const tr of section.querySelectorAll('tr[data-choice]')) {
      tr.addEventListener('click', () => {
        this.#toggleChoice(parseInt(tr.dataset.choice));
      });
    }
  }

  #renderSummaryToggle(hasImages) {
    const toggle = this.#$('summary-toggle');
    const section = this.#$('summary-section');

    const columns = this.#config.columns;
    if (!hasImages || !columns || columns.length === 0) {
      toggle.style.display = 'none';
      section.style.display = 'none';
      return;
    }
    toggle.style.display = '';

    if (this.#summaryOpen) {
      section.classList.add('open');
      this.#renderSummary();
    } else {
      section.classList.remove('open');
    }
  }

  #renderSummary() {
    const section = this.#$('summary-section');
    const filtered = this.#getFilteredImages();
    const columns = this.#config.columns;
    if (!columns || filtered.length === 0) return;

    // Check for pre-computed aggregates
    if (this.#config.aggregates && this.#config.aggregates.length > 0) {
      this.#renderAggregatesTable(section, this.#config.aggregates, columns);
      return;
    }

    // Compute averages from images
    const totals = {};
    const names = [];

    for (const img of filtered) {
      for (const v of img.variants) {
        if (!v.stats || v.name === 'original') continue;
        if (!totals[v.name]) {
          totals[v.name] = { n: 0, nameUrl: v.nameUrl || null };
          names.push(v.name);
          for (const col of columns) totals[v.name][col.key] = 0;
        }
        const t = totals[v.name];
        for (const col of columns) {
          t[col.key] += (v.stats[col.key] ?? 0);
        }
        t.n++;
      }
    }

    const avgs = names.map(name => {
      const t = totals[name];
      const row = { name, nameUrl: t.nameUrl };
      for (const col of columns) {
        row[col.key] = t.n > 0 ? t[col.key] / t.n : 0;
      }
      return row;
    });

    // Find best
    const best = {};
    for (const col of columns) {
      const vals = avgs.map(a => a[col.key]).filter(v => v > 0);
      if (vals.length > 0) {
        best[col.key] = col.direction === 'asc' ? Math.min(...vals) : Math.max(...vals);
      }
    }

    const defaultFmt = (v) => typeof v === 'number' ? v.toFixed(2) : String(v ?? '-');

    // Sort rows if a summary sort is active
    if (this.#summarySort.key) {
      const k = this.#summarySort.key;
      const asc = this.#summarySort.asc;
      avgs.sort((a, b) => asc ? (a[k] ?? Infinity) - (b[k] ?? Infinity) : (b[k] ?? -Infinity) - (a[k] ?? -Infinity));
    }

    let html = '<table class="summary-table"><tr><th>Variant</th>';
    for (const col of columns) {
      const arrow = col.direction === 'asc' ? ' \u2193' : ' \u2191';
      const sorted = this.#summarySort.key === col.key;
      const sortArrow = sorted ? (this.#summarySort.asc ? ' \u25B2' : ' \u25BC') : '';
      const cls = sorted ? ' class="sorted"' : '';
      html += `<th${cls} data-sort="${col.key}" style="cursor:pointer">Avg ${this.#esc(col.label)} ${arrow}${sortArrow}</th>`;
    }
    html += '</tr>';

    for (const a of avgs) {
      html += '<tr>';
      const nameHtml = a.nameUrl
        ? `<a href="${this.#esc(a.nameUrl)}" target="_blank" rel="noopener">${this.#esc(a.name)}</a>`
        : this.#esc(a.name);
      html += `<td>${nameHtml}</td>`;
      for (const col of columns) {
        const v = a[col.key];
        const fmt = col.format || defaultFmt;
        const isBest = v === best[col.key] ? ' best' : '';
        html += `<td class="${isBest}">${fmt(v)}</td>`;
      }
      html += '</tr>';
    }
    html += '</table>';
    section.innerHTML = html;

    // Wire up sort clicks
    for (const th of section.querySelectorAll('th[data-sort]')) {
      th.addEventListener('click', () => this.#sortSummary(th.dataset.sort));
    }
  }

  #renderAggregatesTable(section, aggregates, columns) {
    // Use aggregateColumns if provided, otherwise fall back to columns
    const aggCols = this.#config.aggregateColumns || columns;
    const defaultFmt = (v) => typeof v === 'number' ? v.toFixed(2) : String(v ?? '-');
    // Build format lookup from columns so aggregateColumns inherit formatters
    const colFmts = {};
    for (const col of columns) { if (col.format) colFmts[col.key] = col.format; }

    // Find best
    const best = {};
    for (const col of aggCols) {
      const vals = aggregates.map(a => a.stats?.[col.key]).filter(v => v != null && v > 0);
      if (vals.length > 0) {
        best[col.key] = col.direction === 'asc' ? Math.min(...vals) : Math.max(...vals);
      }
    }

    // Sort rows if a summary sort is active
    const sorted = [...aggregates];
    if (this.#summarySort.key) {
      const k = this.#summarySort.key;
      const asc = this.#summarySort.asc;
      sorted.sort((a, b) => asc
        ? (a.stats?.[k] ?? Infinity) - (b.stats?.[k] ?? Infinity)
        : (b.stats?.[k] ?? -Infinity) - (a.stats?.[k] ?? -Infinity));
    }

    let html = '<table class="summary-table"><tr><th>Variant</th>';
    for (const col of aggCols) {
      const arrow = col.direction === 'asc' ? ' \u2193' : ' \u2191';
      const isSorted = this.#summarySort.key === col.key;
      const sortArrow = isSorted ? (this.#summarySort.asc ? ' \u25B2' : ' \u25BC') : '';
      const cls = isSorted ? ' class="sorted"' : '';
      html += `<th${cls} data-sort="${col.key}" style="cursor:pointer">${this.#esc(col.label)} ${arrow}${sortArrow}</th>`;
    }
    html += '</tr>';

    for (const a of sorted) {
      html += '<tr>';
      const nameHtml = a.nameUrl
        ? `<a href="${this.#esc(a.nameUrl)}" target="_blank" rel="noopener">${this.#esc(a.name)}</a>`
        : this.#esc(a.name);
      html += `<td>${nameHtml}</td>`;
      for (const col of aggCols) {
        const v = a.stats?.[col.key];
        const fmt = col.format || colFmts[col.key] || defaultFmt;
        const isBest = v != null && v === best[col.key] ? ' best' : '';
        html += `<td class="${isBest}">${v != null ? fmt(v) : '-'}</td>`;
      }
      html += '</tr>';
    }
    html += '</table>';
    section.innerHTML = html;

    // Wire up sort clicks
    for (const th of section.querySelectorAll('th[data-sort]')) {
      th.addEventListener('click', () => this.#sortSummary(th.dataset.sort));
    }
  }

  #renderKeyHelp(isDirectional) {
    const el = this.#$('kbd-help');
    if (this.#config.showKeyLegend === false) { el.style.display = 'none'; return; }
    el.style.display = '';

    const keys = [];
    if (this.#config.images?.length > 0 || this.#config.imageNav) {
      keys.push('<kbd>\u2190</kbd><kbd>\u2192</kbd> prev/next');
    }
    if (isDirectional && this.#config.directions) {
      keys.push('<kbd>o</kbd> cycle view');
      if (this.#config.directions.up) keys.push('<kbd>\u2191</kbd> ' + (this.#config.directions.up.label || 'up'));
      if (this.#config.directions.down) keys.push('<kbd>\u2193</kbd> ' + (this.#config.directions.down.label || 'down'));
    } else {
      keys.push('<kbd>1</kbd> original');
      keys.push('<kbd>2</kbd>-<kbd>0</kbd> variants');
    }
    keys.push('<kbd>f</kbd> fit');
    keys.push('<kbd>n</kbd> native 1:1');
    keys.push('<kbd>+</kbd><kbd>-</kbd> zoom');
    keys.push('<kbd>d</kbd> diff');
    keys.push('<kbd>e</kbd> expand');

    // Custom key bindings
    for (const kb of (this.#config.keys || [])) {
      keys.push(`<kbd>${this.#esc(kb.key)}</kbd> ${this.#esc(kb.description)}`);
    }

    keys.push('scroll-wheel/pinch to zoom');
    keys.push('long-press tab to lock');

    el.innerHTML = keys.join(' &nbsp; ');
  }

  // ---- Navigation ----

  async #prevImage() {
    if (this.#config.images) {
      if (this.#currentIdx > 0) {
        this.#currentIdx--;
        this.#currentImage = this.#getFilteredImages()[this.#currentIdx];
        this.#render();
        this.#preloadNeighbors();
        this.#emit('image-change', { index: this.#currentIdx, image: this.#currentImage });
      }
    } else if (this.#config.imageNav?.prev) {
      this.#loading = true;
      this.#render();
      try {
        const result = await this.#config.imageNav.prev();
        if (result) {
          this.#currentImage = result;
          this.#loading = false;
          this.#render();
          this.#emit('image-change', { index: -1, image: result });
        } else {
          this.#loading = false;
          this.#render();
        }
      } catch (e) {
        this.#loading = false;
        this.#render();
      }
    }
  }

  async #nextImage() {
    if (this.#config.images) {
      const filtered = this.#getFilteredImages();
      if (this.#currentIdx < filtered.length - 1) {
        this.#currentIdx++;
        this.#currentImage = filtered[this.#currentIdx];
        this.#render();
        this.#preloadNeighbors();
        this.#emit('image-change', { index: this.#currentIdx, image: this.#currentImage });
      }
    } else if (this.#config.imageNav?.next) {
      this.#loading = true;
      this.#render();
      try {
        const result = await this.#config.imageNav.next();
        if (result) {
          this.#currentImage = result;
          this.#loading = false;
          this.#render();
          this.#emit('image-change', { index: -1, image: result });
        } else {
          this.#loading = false;
          this.#render();
        }
      } catch (e) {
        this.#loading = false;
        this.#render();
      }
    }
  }

  #preloadNeighbors() {
    const filtered = this.#getFilteredImages();
    const preloadImage = (img) => {
      if (!img) return;
      for (const v of img.variants) {
        const i = new Image();
        i.src = v.url;
        // Use decode() if available for smoother transitions
        if (i.decode) i.decode().catch(() => {});
      }
    };
    if (this.#currentIdx > 0) preloadImage(filtered[this.#currentIdx - 1]);
    if (this.#currentIdx < filtered.length - 1) preloadImage(filtered[this.#currentIdx + 1]);
  }

  // ---- Choice / variant management ----

  #toggleChoice(idx) {
    if (this.#selected.includes(idx)) {
      const leftIdx = Math.min(...this.#selected);
      this.#sliderPct = (idx === leftIdx) ? 80 : 20;
    } else {
      const slot0Locked = this.#lockedSet.has(this.#selected[0]);
      const slot1Locked = this.#lockedSet.has(this.#selected[1]);
      if (slot0Locked && !slot1Locked) {
        this.#selected[1] = idx;
      } else if (!slot0Locked && slot1Locked) {
        this.#selected[0] = idx;
      } else {
        this.#selected = [this.#selected[1], idx];
      }
      const leftIdx = Math.min(...this.#selected);
      this.#sliderPct = (idx === leftIdx) ? 80 : 20;
    }
    this.#render();
    this.#emit('variant-change', {
      selected: [...this.#selected],
      locked: [...this.#lockedSet],
      names: this.#getChoiceNames(),
    });
  }

  #lockChoice(idx) {
    this.#lockedSet.clear();
    this.#lockedSet.add(idx);
    if (!this.#selected.includes(idx)) {
      const unlocked = this.#selected.findIndex(s => !this.#lockedSet.has(s));
      if (unlocked >= 0) this.#selected[unlocked] = idx;
      else this.#selected[1] = idx;
    }
    this.#render();
    // Animate lock
    const btn = this.#$('choice-tabs')?.querySelector(`[data-choice="${idx}"]`);
    if (btn) {
      btn.classList.add('locking');
      btn.addEventListener('animationend', () => btn.classList.remove('locking'), { once: true });
    }
  }

  #unlockChoice(idx) {
    this.#lockedSet.delete(idx);
    this.#render();
  }

  #toggleDiff() {
    if (this.#viewMode === 'slider') this.#viewMode = 'diff';
    else if (this.#viewMode === 'diff') this.#viewMode = 'diff+';
    else this.#viewMode = 'slider';
    this.#render();
    this.#emit('mode-change', { mode: this.#viewMode });
  }

  #toggleSummary() {
    this.#summaryOpen = !this.#summaryOpen;
    this.#render();
  }

  #sortMetrics(key) {
    const columns = this.#config.columns || [];
    const col = columns.find(c => c.key === key);
    if (!col) return;
    if (this.#metricSort.key === key) {
      this.#metricSort.asc = !this.#metricSort.asc;
    } else {
      this.#metricSort.key = key;
      this.#metricSort.asc = col.direction === 'asc';
    }
    this.#render();
  }

  #sortSummary(key) {
    const columns = this.#config.columns || [];
    const col = columns.find(c => c.key === key);
    if (!col) return;
    if (this.#summarySort.key === key) {
      this.#summarySort.asc = !this.#summarySort.asc;
    } else {
      this.#summarySort.key = key;
      this.#summarySort.asc = col.direction === 'asc';
    }
    this.#renderSummary();
  }

  // ---- Slider positioning ----

  #repositionSlider() {
    const container = this.#$('compare-container');
    if (!container) return;
    const handle = container.querySelector('.slider-handle');
    const right = container.querySelector('.compare-right');
    const peek = container.querySelector('.slider-peek');
    if (!handle) return;

    if (right) right.style.clipPath = `inset(0 0 0 ${this.#sliderPct}%)`;

    const scroll = this.#$('viewport-scroll');
    if (!scroll) { handle.style.left = this.#sliderPct + '%'; return; }

    const containerRect = container.getBoundingClientRect();
    const scrollRect = scroll.getBoundingClientRect();
    const containerW = containerRect.width;

    const logicalX = containerW * this.#sliderPct / 100;
    const containerOffsetInScroll = containerRect.left - scrollRect.left;
    const sliderInViewport = containerOffsetInScroll + logicalX;

    const margin = 22;
    const clampedInViewport = Math.max(margin, Math.min(scrollRect.width - margin, sliderInViewport));
    const clampedX = clampedInViewport - containerOffsetInScroll;
    const clampedPct = (clampedX / containerW) * 100;
    handle.style.left = clampedPct + '%';

    if (peek) {
      const handleRect = handle.getBoundingClientRect();
      const peekRect = peek.getBoundingClientRect();
      if (peekRect.width > 0) {
        const clipL = Math.max(0, handleRect.left - peekRect.left);
        const clipR = Math.max(0, peekRect.right - handleRect.right);
        peek.style.clipPath = `inset(0 ${clipR}px 0 ${clipL}px)`;
      }
    }
  }

  #repositionLabels() {
    const container = this.#$('compare-container');
    const scroll = this.#$('viewport-scroll');
    if (!container || !scroll) return;
    const labels = container.querySelector('.compare-labels');
    if (!labels) return;

    const scrollRect = scroll.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    const visLeft = Math.max(0, scrollRect.left - containerRect.left);
    const visRight = Math.min(containerRect.width, scrollRect.right - containerRect.left);
    const visWidth = visRight - visLeft;

    labels.style.left = visLeft + 'px';
    labels.style.right = (containerRect.width - visRight) + 'px';
    labels.style.width = visWidth + 'px';

    const thirdW = visWidth / 3;
    const maxFontPx = 36;
    for (const span of labels.querySelectorAll('span')) {
      span.style.fontSize = maxFontPx + 'px';
      span.style.maxWidth = thirdW + 'px';
    }
    for (const span of labels.querySelectorAll('span')) {
      const textW = span.scrollWidth;
      if (textW > thirdW && thirdW > 0) {
        const scaled = Math.max(10, Math.floor(maxFontPx * thirdW / textW));
        span.style.fontSize = scaled + 'px';
      }
    }
  }

  #updateSlider(clientX) {
    const container = this.#$('compare-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    this.#sliderPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    this.#repositionSlider();
  }

  #setSliderActive(active) {
    const container = this.#$('compare-container');
    if (!container) return;
    const handle = container.querySelector('.slider-handle');
    const peek = container.querySelector('.slider-peek');
    if (handle) {
      handle.classList.toggle('active', active);
    }
    if (peek) {
      if (active) {
        this.#repositionSlider();
      } else {
        peek.style.clipPath = 'inset(0 100% 0 100%)';
      }
    }
  }

  #isHandleHit(clientX) {
    const container = this.#$('compare-container');
    if (!container) return false;
    const handle = container.querySelector('.slider-handle');
    if (!handle) return false;
    const hr = handle.getBoundingClientRect();
    const cx = hr.left + hr.width / 2;
    return Math.abs(clientX - cx) <= HANDLE_HIT_RADIUS;
  }

  // ---- Zoom ----

  #applyZoomAroundPoint(newScale, clientX, clientY) {
    const scroll = this.#$('viewport-scroll');
    if (!scroll) return;
    const rect = scroll.getBoundingClientRect();

    const px = clientX - rect.left + scroll.scrollLeft;
    const py = clientY - rect.top + scroll.scrollTop;

    const oldScale = this.#getEffectiveScale();
    if (oldScale === null) {
      this.#continuousZoom = newScale;
      this.#zoomMode = '_continuous';
      this.#render();
      return;
    }

    const ratio = newScale / oldScale;
    this.#continuousZoom = newScale;
    this.#zoomMode = '_continuous';

    // Fast path: update image sizes directly
    const container = this.#$('compare-container');
    const img = this.#currentImage;
    if (container && img) {
      const w = Math.round(img.width * newScale);
      const h = Math.round(img.height * newScale);
      for (const el of container.querySelectorAll('img')) {
        el.style.width = w + 'px';
        el.style.height = h + 'px';
      }
      scroll.className = 'viewport-scroll ' + (this.#pixelateMode ? 'zoom-pixel' : 'zoom-smooth');
    }

    scroll.scrollLeft = px * ratio - (clientX - rect.left);
    scroll.scrollTop = py * ratio - (clientY - rect.top);

    requestAnimationFrame(() => {
      if (this.#viewMode === 'slider') this.#repositionSlider();
      this.#repositionLabels();
    });

    // Debounce zoom bar update
    clearTimeout(this._zoomBarTimer);
    this._zoomBarTimer = setTimeout(() => this.#renderZoomBar(this.#config.mode === 'directional'), 100);
  }

  // ---- Event handlers ----

  #onKeydown(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const isDirectional = this.#config.mode === 'directional' && !this.#dirSliderMode;

    // Check custom key bindings first
    for (const kb of (this.#config.keys || [])) {
      const modMatch = !kb.modifier
        || (kb.modifier === 'shift' && e.shiftKey)
        || (kb.modifier === 'ctrl' && e.ctrlKey)
        || (kb.modifier === 'alt' && e.altKey)
        || (kb.modifier === 'meta' && e.metaKey);
      if (e.key === kb.key && modMatch) {
        // Check if it's a built-in action or custom
        this.#emit('shortcut', { action: kb.action, key: kb.key });
        e.preventDefault();
        return;
      }
    }

    switch (e.key) {
      case 'ArrowLeft':
        if (isDirectional && this.#config.directions?.left?.enabled) {
          this.#config.directions.left.go();
        } else {
          this.#prevImage();
        }
        e.preventDefault();
        break;
      case 'ArrowRight':
        if (isDirectional && this.#config.directions?.right?.enabled) {
          this.#config.directions.right.go();
        } else {
          this.#nextImage();
        }
        e.preventDefault();
        break;
      case 'ArrowUp':
        if (isDirectional && this.#config.directions?.up?.enabled) {
          this.#config.directions.up.go();
        }
        e.preventDefault();
        break;
      case 'ArrowDown':
        if (isDirectional && this.#config.directions?.down?.enabled) {
          this.#config.directions.down.go();
        }
        e.preventDefault();
        break;
      case 'o': case 'O':
        if (isDirectional) {
          // Cycle: encoded → original → diff → encoded
          const modes = ['encoded', 'original', 'diff'];
          const idx = modes.indexOf(this.#dirViewMode);
          this.#dirViewMode = modes[(idx + 1) % 3];
          this.#render();
        }
        e.preventDefault();
        break;
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9': {
        if (!isDirectional) {
          // 1=original(0), 2-9=choices 1-8, 0=choice 9
          const digit = parseInt(e.key);
          const choiceIdx = digit === 0 ? 10 : digit;
          const numChoices = this.#nonOriginalVariants().length + 1;
          if (this.#currentImage && choiceIdx <= numChoices) this.#toggleChoice(choiceIdx - 1);
        }
        e.preventDefault();
        break;
      }
      case 'f': case 'F':
        this.setZoom('fit');
        this.#emit('zoom-change', { mode: 'fit', scale: null });
        e.preventDefault();
        break;
      case 'n': case 'N':
        this.setZoom('native');
        this.#emit('zoom-change', { mode: 'native', scale: this.#getEffectiveScale() });
        e.preventDefault();
        break;
      case 'd': case 'D':
        this.#toggleDiff();
        e.preventDefault();
        break;
      case 'e': case 'E':
        this.#expandedViewport = !this.#expandedViewport;
        this.#render();
        e.preventDefault();
        break;
      case '+': case '=': {
        const dpr = this.#getDPR();
        const cur = this.#getEffectiveScale() || (1 / dpr);
        this.#applyZoomAroundPoint(cur * 1.25, this.offsetWidth / 2, this.offsetHeight / 2);
        e.preventDefault();
        break;
      }
      case '-': {
        const dpr = this.#getDPR();
        const cur = this.#getEffectiveScale() || (1 / dpr);
        this.#applyZoomAroundPoint(cur / 1.25, this.offsetWidth / 2, this.offsetHeight / 2);
        e.preventDefault();
        break;
      }
    }
  }

  #onMousedown(e) {
    const scroll = this.#$('viewport-scroll');
    const container = this.#$('compare-container');
    if (!scroll || !container) return;
    if (!scroll.contains(e.target) && !container.contains(e.target)) return;

    if (this.#viewMode === 'slider' && this.#isHandleHit(e.clientX)) {
      this.#isSliding = true;
      this.#setSliderActive(true);
      this.#updateSlider(e.clientX);
      e.preventDefault();
      return;
    }

    this.#isPanning = true;
    this.#panStart = {
      x: e.pageX, y: e.pageY,
      scrollLeft: scroll.scrollLeft, scrollTop: scroll.scrollTop,
    };
    scroll.classList.add('dragging');
    e.preventDefault();
  }

  #onMousemove(e) {
    if (this.#isSliding) {
      this.#updateSlider(e.clientX);
    } else if (this.#isPanning) {
      const scroll = this.#$('viewport-scroll');
      if (scroll) {
        scroll.scrollLeft = this.#panStart.scrollLeft - (e.pageX - this.#panStart.x);
        scroll.scrollTop = this.#panStart.scrollTop - (e.pageY - this.#panStart.y);
      }
    }
  }

  #onMouseup() {
    if (this.#isSliding) {
      this.#isSliding = false;
      this.#setSliderActive(false);
    }
    if (this.#isPanning) {
      this.#isPanning = false;
      const scroll = this.#$('viewport-scroll');
      if (scroll) scroll.classList.remove('dragging');
    }
  }

  #onWheel(e) {
    e.preventDefault();
    const dpr = this.#getDPR();
    const minScale = 0.1 / dpr;
    const maxScale = 8 / dpr;
    const current = this.#getEffectiveScale() || (1 / dpr);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const newScale = Math.max(minScale, Math.min(maxScale, current * factor));
    this.#applyZoomAroundPoint(newScale, e.clientX, e.clientY);
  }

  #onTouchstart(e) {
    const scroll = this.#$('viewport-scroll');
    if (!scroll || !scroll.contains(e.target)) return;

    if (e.touches.length === 1) {
      if (this.#viewMode === 'slider' && this.#isHandleHit(e.touches[0].clientX)) {
        this.#isSliding = true;
        this.#setSliderActive(true);
        this.#updateSlider(e.touches[0].clientX);
      } else {
        this.#isPanning = true;
        this.#panStart = {
          x: e.touches[0].pageX, y: e.touches[0].pageY,
          scrollLeft: scroll.scrollLeft, scrollTop: scroll.scrollTop,
        };
      }
    } else if (e.touches.length >= 2) {
      if (this.#isSliding) { this.#isSliding = false; this.#setSliderActive(false); }
      this.#isPanning = true;
      this.#pinchStartDist = this.#getTouchDist(e.touches[0], e.touches[1]);
      const dpr = this.#getDPR();
      this.#pinchStartZoom = this.#getEffectiveScale() || (1 / dpr);
      const center = this.#getTouchCenter(e.touches[0], e.touches[1]);
      this.#panStart = {
        x: center.x, y: center.y,
        scrollLeft: scroll.scrollLeft, scrollTop: scroll.scrollTop,
      };
    }
  }

  #onTouchmove(e) {
    if (e.touches.length >= 2 && this.#isSliding) {
      this.#isSliding = false;
      this.#setSliderActive(false);
    }

    if (e.touches.length >= 2) {
      e.preventDefault();
      if (this.#pinchStartDist === 0) {
        this.#pinchStartDist = this.#getTouchDist(e.touches[0], e.touches[1]);
        const dpr = this.#getDPR();
        this.#pinchStartZoom = this.#getEffectiveScale() || (1 / dpr);
        const scroll = this.#$('viewport-scroll');
        const center = this.#getTouchCenter(e.touches[0], e.touches[1]);
        this.#panStart = {
          x: center.x, y: center.y,
          scrollLeft: scroll ? scroll.scrollLeft : 0,
          scrollTop: scroll ? scroll.scrollTop : 0,
        };
        this.#isPanning = true;
        return;
      }
      const dist = this.#getTouchDist(e.touches[0], e.touches[1]);
      const dpr = this.#getDPR();
      const minScale = 0.1 / dpr;
      const maxScale = 8 / dpr;
      const ratio = dist / this.#pinchStartDist;
      const newScale = Math.max(minScale, Math.min(maxScale, this.#pinchStartZoom * ratio));
      const center = this.#getTouchCenter(e.touches[0], e.touches[1]);
      this.#applyZoomAroundPoint(newScale, center.x, center.y);
      if (this.#isPanning) {
        const scroll = this.#$('viewport-scroll');
        if (scroll) {
          scroll.scrollLeft = this.#panStart.scrollLeft - (center.x - this.#panStart.x);
          scroll.scrollTop = this.#panStart.scrollTop - (center.y - this.#panStart.y);
        }
      }
    } else if (this.#isSliding && e.touches.length === 1) {
      this.#updateSlider(e.touches[0].clientX);
      e.preventDefault();
    } else if (this.#isPanning && e.touches.length === 1) {
      const scroll = this.#$('viewport-scroll');
      if (scroll) {
        scroll.scrollLeft = this.#panStart.scrollLeft - (e.touches[0].pageX - this.#panStart.x);
        scroll.scrollTop = this.#panStart.scrollTop - (e.touches[0].pageY - this.#panStart.y);
      }
      e.preventDefault();
    }
  }

  #onTouchend(e) {
    if (e.touches.length === 0) {
      if (this.#isSliding) { this.#isSliding = false; this.#setSliderActive(false); }
      this.#isPanning = false;
      this.#pinchStartDist = 0;
    } else if (e.touches.length === 1 && !this.#isSliding) {
      this.#pinchStartDist = 0;
      const scroll = this.#$('viewport-scroll');
      if (scroll) {
        this.#isPanning = true;
        this.#panStart = {
          x: e.touches[0].pageX, y: e.touches[0].pageY,
          scrollLeft: scroll.scrollLeft, scrollTop: scroll.scrollTop,
        };
      }
    }
  }

  #onViewportScroll() {
    if (this.#viewMode === 'slider') this.#repositionSlider();
    this.#repositionLabels();
  }

  // ---- Touch utilities ----

  #getTouchDist(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  #getTouchCenter(t1, t2) {
    return {
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2,
    };
  }

  // ---- HTML escaping ----

  #esc(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}

// Register custom element
if (!customElements.get('image-compare')) {
  customElements.define('image-compare', ImageCompareElement);
}

export { ImageCompareElement };
