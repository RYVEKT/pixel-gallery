import { ARTWORKS } from './catalog.js';

const FRAME_MS = 1000 / 15;
const SPEEDS = [0.5, 1, 2];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const controllers = new Map();
let activeFilter = 'all';
let globalPaused = reducedMotion.matches;

const theater = {
  open: false,
  index: 0,
  t: 0,
  playing: !reducedMotion.matches,
  speedIdx: 1,
  scene: null,
  el: null,
  canvas: null,
  captionEl: null,
  clockEl: null,
  scrubberEl: null,
  playBtn: null,
  speedBtn: null,
  lastWidth: 0,
  idleTimer: 0,
};

function createArtworkSection(art, idx) {
  const section = document.createElement('article');
  section.className = 'artwork';
  section.id = `art-${art.id}`;
  section.dataset.status = art.status;

  const archiveBadge = art.status === 'archive'
    ? '<span class="archive-tag">Archive</span>'
    : '';

  section.innerHTML = `
    <div class="stage-canvas-wrap" title="クリックで拡大">
      <canvas class="stage-canvas" role="img" aria-label="${art.ariaLabel}" data-canvas></canvas>
    </div>

    <div class="artwork-bar">
      <div class="artwork-label">
        <span class="artwork-num">${art.number}</span>
        <span class="artwork-name">${art.caption}</span>
        ${archiveBadge}
      </div>

      <div class="artwork-right">
        <div class="hover-controls">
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
          <button type="button" class="ctrl-btn" data-theater aria-label="フルスクリーン鑑賞">⤢</button>
        </div>
        <span class="stage-clock" data-clock>${art.module.clockAt(art.stillTime)}</span>
      </div>
    </div>
  `;

  const canvasWrap = section.querySelector('.stage-canvas-wrap');
  const canvas = section.querySelector('[data-canvas]');
  const clockEl = section.querySelector('[data-clock]');
  const playBtn = section.querySelector('[data-play]');
  const scrubber = section.querySelector('[data-scrubber]');
  const speedBtn = section.querySelector('[data-speed]');
  const theaterBtn = section.querySelector('[data-theater]');

  const state = {
    art,
    idx,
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

  theaterBtn.addEventListener('click', () => openTheater(idx, state.t));
  canvasWrap.addEventListener('click', () => openTheater(idx, state.t));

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

function setupHeaderControls() {
  const buttons = document.querySelectorAll('[data-filter]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      for (const ctrl of controllers.values()) {
        const show = activeFilter === 'all' || ctrl.art.status === activeFilter;
        ctrl.section.hidden = !show;
        if (show) requestAnimationFrame(() => ctrl.resize());
      }
    });
  });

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
}

/* ---------- Theater Mode ---------- */
function bumpTheaterActivity() {
  if (!theater.el || !theater.open) return;
  theater.el.classList.remove('is-idle');
  clearTimeout(theater.idleTimer);
  theater.idleTimer = window.setTimeout(() => {
    if (theater.open && theater.playing) {
      theater.el.classList.add('is-idle');
    }
  }, 2400);
}

function initTheater() {
  theater.el = document.getElementById('theater-modal');
  theater.canvas = document.getElementById('theater-canvas');
  theater.captionEl = document.getElementById('theater-caption');
  theater.clockEl = document.getElementById('theater-clock');
  theater.scrubberEl = document.getElementById('theater-scrubber');
  theater.playBtn = document.getElementById('theater-play');
  theater.speedBtn = document.getElementById('theater-speed');

  document.getElementById('theater-close')?.addEventListener('click', closeTheater);
  document.getElementById('theater-prev')?.addEventListener('click', () => switchTheater(-1));
  document.getElementById('theater-next')?.addEventListener('click', () => switchTheater(1));
  document.getElementById('theater-stage')?.addEventListener('click', () => {
    theater.playing = !theater.playing;
    syncTheaterPlay();
    bumpTheaterActivity();
  });

  theater.playBtn?.addEventListener('click', () => {
    theater.playing = !theater.playing;
    syncTheaterPlay();
    bumpTheaterActivity();
  });

  theater.speedBtn?.addEventListener('click', () => {
    theater.speedIdx = (theater.speedIdx + 1) % SPEEDS.length;
    theater.speedBtn.textContent = `${SPEEDS[theater.speedIdx]}×`;
    bumpTheaterActivity();
  });

  theater.scrubberEl?.addEventListener('input', () => {
    theater.t = parseFloat(theater.scrubberEl.value);
    drawTheater();
    bumpTheaterActivity();
  });

  theater.el?.addEventListener('pointermove', bumpTheaterActivity);
  theater.el?.addEventListener('pointerdown', bumpTheaterActivity);

  window.addEventListener('keydown', (e) => {
    if (!theater.open) return;
    bumpTheaterActivity();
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
  theater.playBtn.textContent = theater.playing ? '❚❚' : '▶';
  if (!theater.playing && theater.el) {
    theater.el.classList.remove('is-idle');
  }
}

function mountTheaterArtwork(index, startT) {
  theater.index = ((index % ARTWORKS.length) + ARTWORKS.length) % ARTWORKS.length;
  const art = ARTWORKS[theater.index];
  theater.t = startT != null ? startT : (reducedMotion.matches ? art.stillTime : 0);

  theater.captionEl.textContent = `${art.number}  ${art.caption}`;
  theater.scrubberEl.max = String(art.module.LOOP);
  theater.speedBtn.textContent = `${SPEEDS[theater.speedIdx]}×`;

  theater.scene = art.module.createScene(theater.canvas);
  theater.lastWidth = theater.canvas.clientWidth;
  syncTheaterPlay();
  drawTheater();
  bumpTheaterActivity();
}

function drawTheater() {
  if (!theater.open || !theater.scene) return;
  const art = ARTWORKS[theater.index];
  const loop = art.module.LOOP;
  const ct = ((theater.t % loop) + loop) % loop;
  theater.scene.render(ct);
  theater.clockEl.textContent = art.module.clockAt(ct);
  theater.scrubberEl.value = ct.toFixed(1);
}

function openTheater(index, startT) {
  if (!theater.el) return;
  theater.open = true;
  theater.playing = !reducedMotion.matches;
  theater.el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    mountTheaterArtwork(index, startT);
  });
}

function closeTheater() {
  if (!theater.el) return;
  const art = ARTWORKS[theater.index];
  const ctrl = controllers.get(art.id);
  if (ctrl) {
    ctrl.t = theater.t;
    ctrl.draw();
  }
  clearTimeout(theater.idleTimer);
  theater.open = false;
  theater.scene = null;
  theater.el.classList.remove('is-idle');
  theater.el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function switchTheater(delta) {
  mountTheaterArtwork(theater.index + delta, 0);
}

/* ---------- Bootstrap ---------- */
function boot() {
  initTheater();
  const container = document.getElementById('gallery-list');
  if (!container) return;

  ARTWORKS.forEach((art, idx) => {
    container.appendChild(createArtworkSection(art, idx));
  });

  setupHeaderControls();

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
    { rootMargin: '140px 0px' }
  );

  for (const ctrl of controllers.values()) {
    io.observe(ctrl.section);
  }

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

  requestAnimationFrame(() => {
    for (const ctrl of controllers.values()) {
      ctrl.resize();
      ctrl.draw();
    }
    requestAnimationFrame(tick);
  });
}

boot();
