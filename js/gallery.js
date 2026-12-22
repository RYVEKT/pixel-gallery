import { ARTWORKS, ASCII_ARTWORKS } from './catalog.js?v=20261222-1';

const FRAME_MS = 1000 / 15;
const SPEEDS = [0.5, 1, 2];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const controllers = new Map();
let globalPaused = reducedMotion.matches;
let currentMode =
  new URLSearchParams(window.location.search).get('mode') === 'ascii' ? 'ascii' : 'pixel';
let io = null;

function createArtworkSection(art) {
  const section = document.createElement('article');
  section.className = 'artwork';
  section.id = `art-${art.id}`;
  const isAscii = art.renderMode === 'ascii';

  section.innerHTML = `
    <div class="artwork-placard">
      <div class="artwork-top">
        <div class="artwork-heading">
          <span class="artwork-num">${art.number}</span>
          <h2 class="artwork-title">${art.title}</h2>
          <span class="artwork-caption">${art.caption}</span>
        </div>

        <div class="artwork-right">
          <div class="inline-controls">
            <button type="button" class="ctrl-btn" data-play aria-label="再生・一時停止">${globalPaused ? '▶' : '❚❚'}</button>
            <input
              type="range"
              class="scrubber"
              min="0"
              max="${art.module.LOOP}"
              step="0.1"
              value="${reducedMotion.matches ? art.stillTime : 0}"
              aria-label="再生位置"
              data-scrubber
            >
            <button type="button" class="ctrl-btn" data-speed aria-label="再生速度">1×</button>
          </div>
          <span class="stage-clock" data-clock>${art.module.clockAt(art.stillTime)}</span>
        </div>
      </div>

      <p class="artwork-desc">${art.description}</p>
    </div>

    <div class="stage-canvas-wrap">
      <canvas class="stage-canvas${isAscii ? ' stage-canvas--ascii' : ''}" role="img" aria-label="${art.ariaLabel}" data-canvas></canvas>
    </div>
  `;

  const canvas = section.querySelector('[data-canvas]');
  const clockEl = section.querySelector('[data-clock]');
  const playBtn = section.querySelector('[data-play]');
  const scrubber = section.querySelector('[data-scrubber]');
  const speedBtn = section.querySelector('[data-speed]');

  const state = {
    art,
    section,
    canvas,
    clockEl,
    playBtn,
    scrubber,
    speedBtn,
    scene: null,
    t: reducedMotion.matches ? art.stillTime : 0,
    playing: !globalPaused,
    speedIdx: 1,
    visible: false,
    lastWidth: 0,
    scrubbing: false,
  };

  function ensureScene() {
    if (!state.scene && canvas.clientWidth > 0) {
      state.scene = art.module.createScene(canvas);
      state.lastWidth = canvas.clientWidth;
    }
  }

  function draw() {
    ensureScene();
    if (!state.scene) return;
    const loop = art.module.LOOP;
    const ct = ((state.t % loop) + loop) % loop;
    state.scene.render(ct);
    clockEl.textContent = art.module.clockAt(ct);
    if (!state.scrubbing) {
      scrubber.value = ct.toFixed(1);
    }
  }

  function syncPlayLabel() {
    playBtn.textContent = state.playing ? '❚❚' : '▶';
    section.classList.toggle('is-paused', !state.playing);
  }

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    syncPlayLabel();
  });

  speedBtn.addEventListener('click', () => {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    speedBtn.textContent = `${SPEEDS[state.speedIdx]}×`;
  });

  scrubber.addEventListener('pointerdown', () => { state.scrubbing = true; });
  scrubber.addEventListener('pointerup', () => { state.scrubbing = false; });
  scrubber.addEventListener('input', () => {
    state.t = parseFloat(scrubber.value);
    draw();
  });

  state.draw = draw;
  state.syncPlayLabel = syncPlayLabel;
  state.resize = () => {
    if (canvas.clientWidth <= 0) return;
    if (!state.scene) {
      ensureScene();
      draw();
      return;
    }
    if (canvas.clientWidth !== state.lastWidth) {
      state.lastWidth = canvas.clientWidth;
      state.scene.resize();
      draw();
    }
  };

  syncPlayLabel();
  controllers.set(art.id, state);
  return section;
}

function renderGallery(mode, { scrollTop = false } = {}) {
  const container = document.getElementById('gallery-list');
  if (!container) return;

  currentMode = mode === 'ascii' ? 'ascii' : 'pixel';
  document.documentElement.dataset.mode = currentMode;
  container.setAttribute('aria-label', currentMode === 'ascii' ? 'ASCII Gallery' : 'Pixel Gallery');

  // Update header toggle buttons
  document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
    const active = btn.dataset.mode === currentMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  // Sync URL query param without adding history entries
  const url = new URL(window.location.href);
  if (currentMode === 'ascii') {
    url.searchParams.set('mode', 'ascii');
  } else {
    url.searchParams.delete('mode');
  }
  window.history.replaceState(null, '', url.toString());

  // Tear down previous artwork observers & controllers
  if (io) {
    io.disconnect();
  }
  controllers.clear();
  container.textContent = '';

  const list = currentMode === 'ascii' ? ASCII_ARTWORKS : ARTWORKS;
  list.forEach((art) => {
    container.appendChild(createArtworkSection(art));
  });

  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id.replace(/^art-/, '');
        const ctrl = controllers.get(id);
        if (!ctrl) continue;
        ctrl.visible = entry.isIntersecting;
        if (ctrl.visible) {
          ctrl.resize();
          ctrl.draw();
        }
      }
    },
    { rootMargin: '140px 0px' }
  );

  for (const ctrl of controllers.values()) {
    io.observe(ctrl.section);
  }

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  requestAnimationFrame(() => {
    for (const ctrl of controllers.values()) {
      ctrl.resize();
      ctrl.draw();
    }
  });
}

function setupHeaderControls() {
  const globalToggle = document.getElementById('btn-global-play');
  if (globalToggle) {
    const syncBtn = () => {
      globalToggle.textContent = globalPaused ? '▶' : '❚❚';
      globalToggle.title = globalPaused ? 'すべて再生' : 'すべて一時停止';
    };
    syncBtn();
    globalToggle.addEventListener('click', () => {
      globalPaused = !globalPaused;
      for (const ctrl of controllers.values()) {
        ctrl.playing = !globalPaused;
        ctrl.syncPlayLabel();
      }
      syncBtn();
    });
  }

  document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode;
      if (nextMode !== currentMode) {
        renderGallery(nextMode, { scrollTop: true });
      }
    });
  });
}

function boot() {
  const container = document.getElementById('gallery-list');
  if (!container) return;

  setupHeaderControls();
  renderGallery(currentMode);

  // Re-render once JetBrains Mono finishes loading so ASCII glyphs align crisply
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      for (const ctrl of controllers.values()) {
        ctrl.draw();
      }
    });
  }

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      for (const ctrl of controllers.values()) {
        ctrl.resize();
      }
    });
  });

  let lastTick = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = now - lastTick;
    if (dt < FRAME_MS - 2) return;
    lastTick = now;
    const sec = Math.min(dt, 200) / 1000;

    for (const ctrl of controllers.values()) {
      if (ctrl.visible && ctrl.playing && !ctrl.scrubbing) {
        ctrl.t += sec * SPEEDS[ctrl.speedIdx];
        ctrl.draw();
      }
    }
  }

  requestAnimationFrame(tick);
}

boot();
