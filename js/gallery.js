import { ARTWORKS } from './catalog.js';

const FRAME_MS = 1000 / 15;
const SPEEDS = [0.5, 1, 2];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** @type {Map<string, any>} */
const controllers = new Map();
let activeFilter = 'all';
let globalPaused = reducedMotion.matches;

// Theater modal state
const theater = {
  open: false,
  index: 0,
  t: 0,
  playing: !reducedMotion.matches,
  speedIdx: 1,
  scene: null,
  el: null,
  canvas: null,
  titleEl: null,
  captionEl: null,
  clockEl: null,
  secEl: null,
  scrubberEl: null,
  playBtn: null,
  speedBtn: null,
  chaptersEl: null,
  lastWidth: 0,
};

function formatSec(t, loop) {
  const ct = ((t % loop) + loop) % loop;
  return `${ct.toFixed(1).padStart(4, '0')}s / ${loop}s`;
}

function buildIndexStrip() {
  const list = document.getElementById('index-list');
  if (!list) return;
  list.innerHTML = '';
  for (const art of ARTWORKS) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'index-link';
    a.href = `#art-${art.id}`;
    a.innerHTML = `
      <span class="index-dot ${art.status === 'archive' ? 'index-dot--archive' : ''}" aria-hidden="true"></span>
      <span class="index-num">${art.number}</span>
      <span>${art.titleJa}</span>
    `;
    li.appendChild(a);
    list.appendChild(li);
  }
}

function createArtworkSection(art, idx) {
  const section = document.createElement('article');
  section.className = 'artwork';
  section.id = `art-${art.id}`;
  section.dataset.status = art.status;

  const badgeClass = art.status === 'current' ? 'status-badge--current' : 'status-badge--archive';
  const badgeText = art.status === 'current' ? 'CURRENT' : 'ARCHIVE';

  section.innerHTML = `
    <div class="artwork-head">
      <div class="container artwork-head-grid">
        <div>
          <div class="artwork-kicker">
            <span class="artwork-index">${art.number} / 0${ARTWORKS.length}</span>
            <span class="status-badge ${badgeClass}">${badgeText}</span>
            <span>${art.siteName}</span>
          </div>
          <h2 class="artwork-title">${art.titleJa}</h2>
          <p class="artwork-subtitle">${art.titleEn}</p>
        </div>
        <div class="artwork-meta">
          <p class="artwork-desc">${art.description}</p>
          <div class="artwork-provenance">
            <span>${art.historyNote}</span>
            <a class="provenance-link" href="${art.liveUrl}" target="_blank" rel="noopener noreferrer">
              サイトを見る <span aria-hidden="true">&#x2197;&#xFE0E;</span>
            </a>
          </div>
        </div>
      </div>
    </div>

    <div class="artwork-stage">
      <div class="container stage-top-bar">
        <span>${art.repoName}</span>
        <span class="stage-clock-wrap">
          <span>${art.clockPrefix}</span>
          <span class="stage-clock" data-clock>${art.module.clockAt(art.stillTime)}</span>
        </span>
      </div>

      <div class="stage-canvas-wrap">
        <canvas class="stage-canvas" role="img" aria-label="${art.ariaLabel}" data-canvas></canvas>
      </div>

      <div class="stage-controls">
        <div class="container controls-inner">
          <button type="button" class="ctrl-btn ctrl-btn--primary" data-play aria-label="${art.titleJa}を再生または一時停止">
            ${globalPaused ? '▶ 再生' : '❚❚ 停止'}
          </button>

          <div class="scrubber-wrap">
            <input
              type="range"
              class="scrubber"
              min="0"
              max="${art.module.LOOP}"
              step="0.1"
              value="${reducedMotion.matches ? art.stillTime : 0}"
              aria-label="${art.titleJa}の再生位置（秒）"
              data-scrubber
            >
            <span class="scrubber-sec" data-sec>${formatSec(reducedMotion.matches ? art.stillTime : 0, art.module.LOOP)}</span>
          </div>

          <div class="chapter-group" data-chapters aria-label="見どころへジャンプ"></div>

          <button type="button" class="ctrl-btn" data-speed aria-label="再生速度を切り替え">1×</button>
          <button type="button" class="ctrl-btn" data-theater aria-label="${art.titleJa}をシアター表示で拡大">拡大 ⤢</button>
        </div>
      </div>
    </div>
  `;

  const canvas = section.querySelector('[data-canvas]');
  const clockEl = section.querySelector('[data-clock]');
  const playBtn = section.querySelector('[data-play]');
  const scrubber = section.querySelector('[data-scrubber]');
  const secEl = section.querySelector('[data-sec]');
  const speedBtn = section.querySelector('[data-speed]');
  const theaterBtn = section.querySelector('[data-theater]');
  const chaptersWrap = section.querySelector('[data-chapters]');

  const state = {
    art,
    idx,
    section,
    canvas,
    clockEl,
    playBtn,
    scrubber,
    secEl,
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
    secEl.textContent = formatSec(ct, loop);
  }

  function syncPlayLabel() {
    playBtn.textContent = state.playing ? '❚❚ 停止' : '▶ 再生';
    playBtn.classList.toggle('ctrl-btn--active', !state.playing);
  }

  // Chapter buttons
  for (const ch of art.chapters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chapter-btn';
    btn.textContent = ch.label;
    btn.title = `${ch.t}s (${art.module.clockAt(ch.t)}) へ移動`;
    btn.addEventListener('click', () => {
      state.t = ch.t;
      draw();
    });
    chaptersWrap.appendChild(btn);
  }

  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    syncPlayLabel();
  });

  speedBtn.addEventListener('click', () => {
    state.speedIdx = (state.speedIdx + 1) % SPEEDS.length;
    speedBtn.textContent = `${SPEEDS[state.speedIdx]}×`;
  });

  scrubber.addEventListener('pointerdown', () => {
    state.scrubbing = true;
  });
  scrubber.addEventListener('pointerup', () => {
    state.scrubbing = false;
  });
  scrubber.addEventListener('input', () => {
    state.t = parseFloat(scrubber.value);
    draw();
  });

  theaterBtn.addEventListener('click', () => {
    openTheater(idx, state.t);
  });

  // Clicking canvas toggles play/pause or opens theater on double-click
  canvas.addEventListener('dblclick', () => {
    openTheater(idx, state.t);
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

function setupFilters() {
  const buttons = document.querySelectorAll('[data-filter]');
  const countAll = document.getElementById('count-all');
  const countCurrent = document.getElementById('count-current');
  const countArchive = document.getElementById('count-archive');

  const nCurrent = ARTWORKS.filter((a) => a.status === 'current').length;
  const nArchive = ARTWORKS.filter((a) => a.status === 'archive').length;
  if (countAll) countAll.textContent = String(ARTWORKS.length);
  if (countCurrent) countCurrent.textContent = String(nCurrent);
  if (countArchive) countArchive.textContent = String(nArchive);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

      for (const ctrl of controllers.values()) {
        const show = activeFilter === 'all' || ctrl.art.status === activeFilter;
        ctrl.section.hidden = !show;
        if (show) {
          requestAnimationFrame(() => ctrl.resize());
        }
      }
    });
  });

  const globalToggle = document.getElementById('btn-global-play');
  if (globalToggle) {
    const updateGlobalBtn = () => {
      globalToggle.textContent = globalPaused ? '▶ すべて再生' : '❚❚ すべて一時停止';
    };
    updateGlobalBtn();
    globalToggle.addEventListener('click', () => {
      globalPaused = !globalPaused;
      for (const ctrl of controllers.values()) {
        ctrl.playing = !globalPaused;
        ctrl.syncPlayLabel();
      }
      updateGlobalBtn();
    });
  }
}

/* ---------- Theater Modal ---------- */
function initTheaterElements() {
  theater.el = document.getElementById('theater-modal');
  theater.canvas = document.getElementById('theater-canvas');
  theater.titleEl = document.getElementById('theater-title');
  theater.captionEl = document.getElementById('theater-caption');
  theater.clockEl = document.getElementById('theater-clock');
  theater.secEl = document.getElementById('theater-sec');
  theater.scrubberEl = document.getElementById('theater-scrubber');
  theater.playBtn = document.getElementById('theater-play');
  theater.speedBtn = document.getElementById('theater-speed');
  theater.chaptersEl = document.getElementById('theater-chapters');

  document.getElementById('theater-close')?.addEventListener('click', closeTheater);
  document.getElementById('theater-prev')?.addEventListener('click', () => switchTheater(-1));
  document.getElementById('theater-next')?.addEventListener('click', () => switchTheater(1));

  theater.playBtn?.addEventListener('click', () => {
    theater.playing = !theater.playing;
    syncTheaterPlay();
  });

  theater.speedBtn?.addEventListener('click', () => {
    theater.speedIdx = (theater.speedIdx + 1) % SPEEDS.length;
    theater.speedBtn.textContent = `${SPEEDS[theater.speedIdx]}×`;
  });

  theater.scrubberEl?.addEventListener('input', () => {
    theater.t = parseFloat(theater.scrubberEl.value);
    drawTheater();
  });

  window.addEventListener('keydown', (e) => {
    if (!theater.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeTheater();
    } else if (e.key === ' ') {
      e.preventDefault();
      theater.playing = !theater.playing;
      syncTheaterPlay();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const loop = ARTWORKS[theater.index].module.LOOP;
      theater.t = ((theater.t - 2) % loop + loop) % loop;
      drawTheater();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const loop = ARTWORKS[theater.index].module.LOOP;
      theater.t = (theater.t + 2) % loop;
      drawTheater();
    } else if (e.key === '[') {
      e.preventDefault();
      switchTheater(-1);
    } else if (e.key === ']') {
      e.preventDefault();
      switchTheater(1);
    }
  });
}

function syncTheaterPlay() {
  if (!theater.playBtn) return;
  theater.playBtn.textContent = theater.playing ? '❚❚ 停止' : '▶ 再生';
}

function mountTheaterArtwork(index, startT) {
  theater.index = ((index % ARTWORKS.length) + ARTWORKS.length) % ARTWORKS.length;
  const art = ARTWORKS[theater.index];
  theater.t = startT != null ? startT : (reducedMotion.matches ? art.stillTime : 0);

  theater.titleEl.textContent = `${art.number}. ${art.titleJa}`;
  theater.captionEl.textContent = `${art.clockPrefix}`;
  theater.scrubberEl.max = String(art.module.LOOP);
  theater.speedBtn.textContent = `${SPEEDS[theater.speedIdx]}×`;

  theater.chaptersEl.innerHTML = '';
  for (const ch of art.chapters) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chapter-btn';
    btn.textContent = ch.label;
    btn.addEventListener('click', () => {
      theater.t = ch.t;
      drawTheater();
    });
    theater.chaptersEl.appendChild(btn);
  }

  theater.scene = art.module.createScene(theater.canvas);
  theater.lastWidth = theater.canvas.clientWidth;
  syncTheaterPlay();
  drawTheater();
}

function drawTheater() {
  if (!theater.open || !theater.scene) return;
  const art = ARTWORKS[theater.index];
  const loop = art.module.LOOP;
  const ct = ((theater.t % loop) + loop) % loop;
  theater.scene.render(ct);
  theater.clockEl.textContent = art.module.clockAt(ct);
  theater.scrubberEl.value = ct.toFixed(1);
  theater.secEl.textContent = formatSec(ct, loop);
}

function openTheater(index, startT) {
  if (!theater.el) return;
  theater.open = true;
  theater.playing = !reducedMotion.matches;
  theater.el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    mountTheaterArtwork(index, startT);
    document.getElementById('theater-close')?.focus();
  });
}

function closeTheater() {
  if (!theater.el) return;
  // Sync current time back to inline card
  const art = ARTWORKS[theater.index];
  const ctrl = controllers.get(art.id);
  if (ctrl) {
    ctrl.t = theater.t;
    ctrl.draw();
  }
  theater.open = false;
  theater.scene = null;
  theater.el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function switchTheater(delta) {
  mountTheaterArtwork(theater.index + delta, 0);
}

/* ---------- Main Bootstrap ---------- */
function boot() {
  buildIndexStrip();
  initTheaterElements();

  const container = document.getElementById('gallery-list');
  if (!container) return;

  ARTWORKS.forEach((art, idx) => {
    container.appendChild(createArtworkSection(art, idx));
  });

  setupFilters();

  // Observe visibility to animate only visible canvases
  const io = new IntersectionObserver(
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
    { rootMargin: '120px 0px' }
  );

  for (const ctrl of controllers.values()) {
    io.observe(ctrl.section);
  }

  // Handle window resize
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      for (const ctrl of controllers.values()) {
        if (!ctrl.section.hidden) ctrl.resize();
      }
      if (theater.open && theater.scene && theater.canvas.clientWidth !== theater.lastWidth) {
        theater.lastWidth = theater.canvas.clientWidth;
        theater.scene.resize();
        drawTheater();
      }
    });
  });

  // Single master 15fps animation loop
  let lastTick = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = now - lastTick;
    if (dt < FRAME_MS - 2) return;
    lastTick = now;
    const sec = Math.min(dt, 200) / 1000;

    if (theater.open) {
      if (theater.playing && theater.scene) {
        theater.t += sec * SPEEDS[theater.speedIdx];
        drawTheater();
      }
      return;
    }

    for (const ctrl of controllers.values()) {
      if (ctrl.visible && !ctrl.section.hidden && ctrl.playing && !ctrl.scrubbing) {
        ctrl.t += sec * SPEEDS[ctrl.speedIdx];
        ctrl.draw();
      }
    }
  }

  // Initial draw for top visible cards
  requestAnimationFrame(() => {
    for (const ctrl of controllers.values()) {
      ctrl.resize();
      ctrl.draw();
    }
    requestAnimationFrame(tick);
  });
}

boot();
