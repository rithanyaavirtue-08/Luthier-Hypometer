(() => {
  'use strict';

  // Logical coordinate system (16:9). Crisp scaling via devicePixelRatio.
  const WORLD = {
    width: 1280,
    height: 720,
    benchY: 505,
    chairRailY: 405,
  };

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const toggleLampBtn = document.getElementById('toggleLampBtn');
  const togglePauseBtn = document.getElementById('togglePauseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const statusState = document.getElementById('statusState');
  const statusFps = document.getElementById('statusFps');
  const statusRes = document.getElementById('statusRes');
  const statusHumidity = document.getElementById('statusHumidity');

  // Interactive workshop regions for Phase 1 hover inspection
  const HOTSPOTS = [
    {
      id: 'window',
      label: 'Workshop Window',
      detail: 'Morning airflow affects indoor humidity.',
      x: 78,
      y: 92,
      w: 290,
      h: 258,
    },
    {
      id: 'hypometer',
      label: 'Analog Hypometer',
      detail: 'Target luthier humidity: 45% – 55% RH.',
      x: 422,
      y: 158,
      w: 146,
      h: 146,
    },
    {
      id: 'blueprint',
      label: 'Soundboard Blueprint',
      detail: 'Acoustic spruce bracing plan (Phase 2).',
      x: 616,
      y: 124,
      w: 204,
      h: 242,
    },
    {
      id: 'pegboard',
      label: 'Tool Pegboard',
      detail: 'Chisels, hand saw, mallet, and calipers.',
      x: 866,
      y: 112,
      w: 332,
      h: 256,
    },
    {
      id: 'workbench',
      label: 'Oak Workbench',
      detail: 'Tonewood resting & calibration station.',
      x: 64,
      y: 495,
      w: 1152,
      h: 175,
    },
  ];

  // Offscreen static background cache for crisp 60fps rendering
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = WORLD.width;
  bgCanvas.height = WORLD.height;
  const bgCtx = bgCanvas.getContext('2d');

  // Core game state exposed for inspection and future phases
  const state = {
    level: 1,
    levelName: 'Basic Workshop',
    phase: 1,
    phaseName: 'Game Setup',
    running: true,
    lampOn: true,
    time: 0,
    lastTimestamp: 0,
    fpsSmooth: 60,
    humidity: 48.0,
    targetHumidity: 48.0,
    pointer: { x: -1, y: -1, inside: false },
    hoveredHotspot: null,
    motes: [],
    shavings: [],
    dpr: 1,
  };

  // Seeded pseudo-random helper so wood grain & shavings stay consistent
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;

    const targetW = Math.max(1, Math.round(WORLD.width * dpr));
    const targetH = Math.max(1, Math.round(WORLD.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const displayW = Math.round(rect.width);
    const displayH = Math.round(rect.height);
    if (statusRes) {
      statusRes.textContent =
        displayW > 0 && displayH > 0
          ? `Canvas: ${WORLD.width}×${WORLD.height} (${displayW}×${displayH})`
          : `Canvas: ${WORLD.width}×${WORLD.height}`;
    }
  }

  function initDustMotes() {
    const rng = createRng(4091);
    state.motes = [];
    for (let i = 0; i < 42; i++) {
      state.motes.push({
        x: rng() * WORLD.width,
        y: 60 + rng() * (WORLD.benchY + 50),
        r: 1.0 + rng() * 2.1,
        vx: 6 + rng() * 14,
        vy: -4 + rng() * 10,
        phase: rng() * Math.PI * 2,
        alpha: 0.18 + rng() * 0.45,
      });
    }
  }

  function initWoodShavings() {
    const rng = createRng(1337);
    state.shavings = [];
    const clusters = [
      { cx: 340, cy: 562, count: 6 },
      { cx: 690, cy: 548, count: 7 },
      { cx: 980, cy: 575, count: 5 },
    ];
    for (const c of clusters) {
      for (let i = 0; i < c.count; i++) {
        state.shavings.push({
          x: c.cx + (rng() - 0.5) * 90,
          y: c.cy + (rng() - 0.5) * 28,
          rx: 5 + rng() * 9,
          ry: 2 + rng() * 4,
          rot: (rng() - 0.5) * Math.PI,
          tone: rng() > 0.45 ? '#d9a76a' : '#c68d4f',
        });
      }
    }
  }

  // ---------- Static Workshop Background ----------

  function drawRoundedRect(g, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + radius, y);
    g.lineTo(x + w - radius, y);
    g.quadraticCurveTo(x + w, y, x + w, y + radius);
    g.lineTo(x + w, y + h - radius);
    g.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    g.lineTo(x + radius, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - radius);
    g.lineTo(x, y + radius);
    g.quadraticCurveTo(x, y, x + radius, y);
    g.closePath();
  }

  function buildStaticWorkshop() {
    const g = bgCtx;
    const rng = createRng(2026);
    g.clearRect(0, 0, WORLD.width, WORLD.height);

    // 1. Upper plaster wall
    const wallGrad = g.createLinearGradient(0, 0, 0, WORLD.chairRailY);
    wallGrad.addColorStop(0, '#3a2b20');
    wallGrad.addColorStop(0.55, '#4b3829');
    wallGrad.addColorStop(1, '#3d2c20');
    g.fillStyle = wallGrad;
    g.fillRect(0, 0, WORLD.width, WORLD.chairRailY);

    // Subtle vertical plaster texture lines
    g.save();
    for (let i = 0; i < 64; i++) {
      const x = rng() * WORLD.width;
      const alpha = 0.015 + rng() * 0.025;
      g.fillStyle = rng() > 0.5 ? `rgba(255,220,175,${alpha})` : `rgba(0,0,0,${alpha})`;
      g.fillRect(x, 0, 2 + rng() * 14, WORLD.chairRailY);
    }
    g.restore();

    // Ceiling crown beam
    const beamGrad = g.createLinearGradient(0, 0, 0, 36);
    beamGrad.addColorStop(0, '#1e140e');
    beamGrad.addColorStop(1, '#312116');
    g.fillStyle = beamGrad;
    g.fillRect(0, 0, WORLD.width, 36);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(0, 36, WORLD.width, 6);

    // 2. Lower wood wainscoting
    const wainscotGrad = g.createLinearGradient(0, WORLD.chairRailY, 0, WORLD.benchY);
    wainscotGrad.addColorStop(0, '#302016');
    wainscotGrad.addColorStop(1, '#1e130d');
    g.fillStyle = wainscotGrad;
    g.fillRect(0, WORLD.chairRailY, WORLD.width, WORLD.benchY - WORLD.chairRailY);

    // Vertical planks
    const plankW = 64;
    for (let x = 0; x < WORLD.width; x += plankW) {
      g.fillStyle = (x / plankW) % 2 === 0 ? 'rgba(255,210,160,0.03)' : 'rgba(0,0,0,0.08)';
      g.fillRect(x, WORLD.chairRailY, plankW, WORLD.benchY - WORLD.chairRailY);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(x, WORLD.chairRailY, 2, WORLD.benchY - WORLD.chairRailY);
      g.fillStyle = 'rgba(255,218,170,0.06)';
      g.fillRect(x + 2, WORLD.chairRailY, 1, WORLD.benchY - WORLD.chairRailY);
    }

    // Chair rail molding
    const railGrad = g.createLinearGradient(0, WORLD.chairRailY - 10, 0, WORLD.chairRailY + 12);
    railGrad.addColorStop(0, '#5a3d28');
    railGrad.addColorStop(0.5, '#3b2718');
    railGrad.addColorStop(1, '#1c120b');
    g.fillStyle = railGrad;
    g.fillRect(0, WORLD.chairRailY - 10, WORLD.width, 22);

    // 3. Sunlit Workshop Window (left wall)
    drawWindow(g, 88, 102, 270, 238);

    // 4. Wall shelf beneath blueprint area? No, small side shelf above pegboard on right corner
    drawBlueprint(g, 622, 128, 192, 232);

    // 5. Pegboard & Luthier Tools
    drawPegboardAndTools(g, 872, 118, 320, 244);

    // 6. Wall shelf with jars & glue bottle (between window & bottom left of blueprint)
    drawSmallShelf(g, 412, 344, 168, 14);

    // 7. Static mount ring for Analog Hypometer (live dial is drawn in render loop)
    drawHypometerPlaque(g, 495, 231, 68);

    // 8. Heavy Oak Workbench in foreground
    drawWorkbench(g, rng);

    // 9. Floor hint below bench
    const floorGrad = g.createLinearGradient(0, 665, 0, WORLD.height);
    floorGrad.addColorStop(0, '#160e09');
    floorGrad.addColorStop(1, '#0d0805');
    g.fillStyle = floorGrad;
    g.fillRect(0, 665, WORLD.width, WORLD.height - 665);

    // Subtle bench shadow on wall
    const benchShadow = g.createLinearGradient(0, WORLD.benchY - 18, 0, WORLD.benchY);
    benchShadow.addColorStop(0, 'rgba(0,0,0,0)');
    benchShadow.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = benchShadow;
    g.fillRect(0, WORLD.benchY - 18, WORLD.width, 18);
  }

  function drawWindow(g, x, y, w, h) {
    // Deep frame shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(x - 14, y - 10, w + 32, h + 32);

    // Sky gradient outside
    const sky = g.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#7ea8be');
    sky.addColorStop(0.55, '#d5c9a8');
    sky.addColorStop(1, '#f0cb86');
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);

    // Soft distant treeline silhouette
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = 'rgba(54, 72, 56, 0.55)';
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + h - 55);
    g.quadraticCurveTo(x + 48, y + h - 98, x + 98, y + h - 62);
    g.quadraticCurveTo(x + 150, y + h - 108, x + 215, y + h - 66);
    g.quadraticCurveTo(x + 245, y + h - 84, x + w, y + h - 52);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fill();

    // Subtle glass reflections
    g.fillStyle = 'rgba(255, 250, 232, 0.14)';
    g.beginPath();
    g.moveTo(x + 20, y);
    g.lineTo(x + 90, y);
    g.lineTo(x + 10, y + h);
    g.lineTo(x - 40, y + h);
    g.closePath();
    g.fill();
    g.restore();

    // Outer wooden window frame
    g.lineWidth = 14;
    g.strokeStyle = '#3a2517';
    g.strokeRect(x - 3, y - 3, w + 6, h + 6);

    // Inner mullions
    g.fillStyle = '#472e1d';
    g.fillRect(x + w / 2 - 5, y, 10, h);
    g.fillRect(x, y + h / 2 - 5, w, 10);

    // Outer brass corner highlight
    g.strokeStyle = 'rgba(240, 200, 140, 0.18)';
    g.lineWidth = 2;
    g.strokeRect(x + 4, y + 4, w - 8, h - 8);

    // Window sill
    const sillGrad = g.createLinearGradient(0, y + h, 0, y + h + 20);
    sillGrad.addColorStop(0, '#6c4930');
    sillGrad.addColorStop(0.6, '#432c1c');
    sillGrad.addColorStop(1, '#22150d');
    g.fillStyle = sillGrad;
    g.fillRect(x - 18, y + h + 2, w + 36, 18);
  }

  function drawHypometerPlaque(g, cx, cy, r) {
    // Wall shadow
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.arc(cx + 4, cy + 7, r + 9, 0, Math.PI * 2);
    g.fill();

    // Dark walnut mounting plaque
    g.fillStyle = '#2b1b12';
    g.beginPath();
    g.arc(cx, cy, r + 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#5c3c24';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  function drawSmallShelf(g, x, y, w, h) {
    // Shelf brackets
    g.fillStyle = '#281910';
    g.fillRect(x + 22, y + h, 10, 26);
    g.fillRect(x + w - 32, y + h, 10, 26);

    // Varnish & hide-glue jars
    // Amber varnish jar
    g.fillStyle = 'rgba(196, 118, 42, 0.85)';
    drawRoundedRect(g, x + 28, y - 36, 26, 36, 5);
    g.fill();
    g.fillStyle = '#d9b98c';
    g.fillRect(x + 31, y - 22, 20, 11);
    g.fillStyle = '#2c1e16';
    g.fillRect(x + 33, y - 42, 16, 7);

    // Clear oil bottle
    g.fillStyle = 'rgba(218, 224, 198, 0.65)';
    drawRoundedRect(g, x + 70, y - 44, 22, 44, 6);
    g.fill();
    g.fillStyle = '#b48c58';
    g.fillRect(x + 76, y - 50, 10, 8);

    // Small stacked tonewood blanks
    g.fillStyle = '#b8834d';
    g.fillRect(x + 108, y - 10, 44, 10);
    g.fillStyle = '#d09b63';
    g.fillRect(x + 111, y - 19, 38, 9);

    // Shelf board
    const shelfGrad = g.createLinearGradient(0, y, 0, y + h);
    shelfGrad.addColorStop(0, '#6a462b');
    shelfGrad.addColorStop(1, '#362214');
    g.fillStyle = shelfGrad;
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,220,170,0.16)';
    g.fillRect(x, y, w, 2);
  }

  function drawBlueprint(g, x, y, w, h) {
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.fillRect(x + 5, y + 6, w, h);

    // Blueprint paper
    const paperGrad = g.createLinearGradient(x, y, x + w, y + h);
    paperGrad.addColorStop(0, '#274c6b');
    paperGrad.addColorStop(1, '#1b364d');
    g.fillStyle = paperGrad;
    g.fillRect(x, y, w, h);

    // Technical grid
    g.save();
    g.strokeStyle = 'rgba(182, 220, 245, 0.14)';
    g.lineWidth = 1;
    for (let gx = x + 16; gx < x + w; gx += 16) {
      g.beginPath();
      g.moveTo(gx, y);
      g.lineTo(gx, y + h);
      g.stroke();
    }
    for (let gy = y + 16; gy < y + h; gy += 16) {
      g.beginPath();
      g.moveTo(x, gy);
      g.lineTo(x + w, gy);
      g.stroke();
    }

    // Inner border
    g.strokeStyle = 'rgba(220, 242, 255, 0.65)';
    g.lineWidth = 1.4;
    g.strokeRect(x + 8, y + 8, w - 16, h - 16);

    // Acoustic guitar / luthier body silhouette
    const cx = x + w / 2;
    const topY = y + 36;
    g.strokeStyle = 'rgba(235, 248, 255, 0.88)';
    g.lineWidth = 2;
    g.beginPath();
    // Upper bout right
    g.moveTo(cx, topY + 26);
    g.bezierCurveTo(cx + 42, topY + 26, cx + 48, topY + 68, cx + 26, topY + 92);
    // Waist -> lower bout right
    g.bezierCurveTo(cx + 62, topY + 114, cx + 66, topY + 178, cx, topY + 178);
    // Lower bout left -> waist
    g.bezierCurveTo(cx - 66, topY + 178, cx - 62, topY + 114, cx - 26, topY + 92);
    // Upper bout left
    g.bezierCurveTo(cx - 48, topY + 68, cx - 42, topY + 26, cx, topY + 26);
    g.stroke();

    // Soundhole
    g.beginPath();
    g.arc(cx, topY + 76, 17, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([3, 3]);
    g.beginPath();
    g.arc(cx, topY + 76, 22, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    // X-bracing faint schematic
    g.strokeStyle = 'rgba(255, 220, 145, 0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx - 32, topY + 100);
    g.lineTo(cx + 38, topY + 158);
    g.moveTo(cx + 32, topY + 100);
    g.lineTo(cx - 38, topY + 158);
    g.stroke();

    // Title block text
    g.fillStyle = 'rgba(225, 244, 255, 0.85)';
    g.font = '600 10px ui-monospace, Consolas, monospace';
    g.textAlign = 'center';
    g.fillText('SOUNDBOARD PLAN #01', cx, y + h - 18);

    // Brass thumbtacks
    const pins = [
      [x + 12, y + 12],
      [x + w - 12, y + 12],
      [x + 12, y + h - 12],
      [x + w - 12, y + h - 12],
    ];
    for (const [px, py] of pins) {
      g.fillStyle = '#d99b43';
      g.beginPath();
      g.arc(px, py, 3.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath();
      g.arc(px - 1, py - 1, 1.2, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawPegboardAndTools(g, x, y, w, h) {
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.42)';
    g.fillRect(x + 6, y + 7, w, h);

    // Frame & board
    g.fillStyle = '#2d1e15';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#5c3c24';
    g.lineWidth = 6;
    g.strokeRect(x, y, w, h);

    // Peg holes grid
    g.fillStyle = '#120b07';
    for (let px = x + 18; px < x + w - 12; px += 20) {
      for (let py = y + 18; py < y + h - 12; py += 20) {
        g.beginPath();
        g.arc(px, py, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Tool 1: Japanese pull saw (left)
    g.save();
    g.translate(x + 48, y + 36);
    g.fillStyle = '#8b5e34';
    drawRoundedRect(g, -6, 0, 12, 58, 4);
    g.fill();
    g.fillStyle = '#c4c9cf';
    g.fillRect(-10, 58, 20, 108);
    g.fillStyle = '#9aa1aa';
    g.fillRect(7, 58, 3, 108);
    g.restore();

    // Tool 2: Three woodworking chisels
    const chiselX = [x + 106, x + 138, x + 170];
    const bladeWidths = [16, 12, 8];
    chiselX.forEach((cx, idx) => {
      g.fillStyle = '#a46434';
      drawRoundedRect(g, cx - 7, y + 38, 14, 54, 6);
      g.fill();
      // Brass ferrule
      g.fillStyle = '#d99b43';
      g.fillRect(cx - 6, y + 88, 12, 6);
      // Steel blade
      const bw = bladeWidths[idx];
      g.fillStyle = '#c2c8cf';
      g.fillRect(cx - bw / 2, y + 94, bw, 62);
      g.fillStyle = '#e5eaef';
      g.fillRect(cx - bw / 2, y + 148, bw, 8);
    });

    // Tool 3: Wooden mallet
    g.save();
    g.translate(x + 240, y + 48);
    g.fillStyle = '#9b6b3e';
    drawRoundedRect(g, -28, 0, 56, 30, 5);
    g.fill();
    g.strokeStyle = '#5e3c1f';
    g.lineWidth = 2;
    g.strokeRect(-28, 0, 56, 30);
    g.fillStyle = '#be8d5a';
    g.fillRect(-7, 30, 14, 96);
    g.restore();

    // Tool 4: Hanging brass calipers (bottom right)
    g.save();
    g.translate(x + 272, y + 138);
    g.strokeStyle = '#d99b43';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 14, 24, Math.PI * 0.2, Math.PI * 0.8);
    g.moveTo(-22, 14);
    g.lineTo(-4, 70);
    g.moveTo(22, 14);
    g.lineTo(4, 70);
    g.stroke();
    g.restore();

    // Tool 5: C-clamp
    g.save();
    g.translate(x + 116, y + 188);
    g.strokeStyle = '#6f7782';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 0, 22, Math.PI * 0.3, Math.PI * 1.7);
    g.stroke();
    g.strokeStyle = '#aeb6bf';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(14, -20);
    g.lineTo(14, 30);
    g.stroke();
    g.restore();

    // Hanging shelf accent strip
    g.fillStyle = '#5a3d28';
    g.fillRect(x + 16, y + 216, 175, 10);
  }

  function drawWorkbench(g, rng) {
    const by = WORLD.benchY;

    // Bench top surface (perspective trapezoid edge feeling)
    const topGrad = g.createLinearGradient(0, by, 0, by + 118);
    topGrad.addColorStop(0, '#784f2f');
    topGrad.addColorStop(0.5, '#8a5b35');
    topGrad.addColorStop(1, '#684326');
    g.fillStyle = topGrad;
    g.fillRect(0, by, WORLD.width, 118);

    // Laminated wood planks & subtle grain
    for (let py = by; py < by + 118; py += 20) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, py, WORLD.width, 1.5);
    }
    g.save();
    g.strokeStyle = 'rgba(42, 24, 12, 0.22)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const gx = rng() * WORLD.width;
      const gy = by + 6 + rng() * 106;
      const len = 45 + rng() * 130;
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + len / 2, gy + (rng() - 0.5) * 6, gx + len, gy);
      g.stroke();
    }
    g.restore();

    // Benchtop highlight edge
    g.fillStyle = 'rgba(255, 224, 175, 0.22)';
    g.fillRect(0, by, WORLD.width, 3);

    // Bench front apron
    const frontGrad = g.createLinearGradient(0, by + 118, 0, by + 165);
    frontGrad.addColorStop(0, '#4f321d');
    frontGrad.addColorStop(1, '#2b1a0e');
    g.fillStyle = frontGrad;
    g.fillRect(0, by + 118, WORLD.width, 48);

    // Front wooden vise on left
    g.fillStyle = '#5c3c24';
    drawRoundedRect(g, 96, by + 112, 168, 44, 6);
    g.fill();
    g.strokeStyle = '#2d1c10';
    g.lineWidth = 2;
    g.stroke();
    // Vise hub & handle
    g.fillStyle = '#3c424a';
    g.beginPath();
    g.arc(180, by + 134, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b9c0c8';
    g.fillRect(126, by + 131, 108, 6);
    g.fillStyle = '#d99b43';
    g.beginPath();
    g.arc(126, by + 134, 5, 0, Math.PI * 2);
    g.arc(234, by + 134, 5, 0, Math.PI * 2);
    g.fill();

    // Props resting on the workbench
    // 1. Tonewood soundboard blank (center)
    g.save();
    g.translate(640, by + 56);
    g.rotate(-0.025);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(g, -118, -31, 240, 68, 10);
    g.fill();

    const spruceGrad = g.createLinearGradient(-120, -34, 120, 34);
    spruceGrad.addColorStop(0, '#e3be8a');
    spruceGrad.addColorStop(0.5, '#d6ab72');
    spruceGrad.addColorStop(1, '#c8975d');
    g.fillStyle = spruceGrad;
    drawRoundedRect(g, -120, -34, 240, 68, 8);
    g.fill();
    g.strokeStyle = 'rgba(92, 58, 28, 0.35)';
    g.lineWidth = 1.5;
    g.stroke();
    // Bookmatch center seam
    g.beginPath();
    g.moveTo(-120, 0);
    g.lineTo(120, 0);
    g.stroke();
    // Faint pencil outline of future soundhole
    g.strokeStyle = 'rgba(70, 48, 28, 0.45)';
    g.setLineDash([4, 4]);
    g.beginPath();
    g.arc(-44, 0, 18, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();

    // 2. Brass ruler & drafting pencil (right-center)
    g.save();
    g.translate(880, by + 78);
    g.rotate(0.06);
    g.fillStyle = '#cf9642';
    g.fillRect(0, 0, 165, 16);
    g.fillStyle = '#472f10';
    for (let tx = 8; tx < 160; tx += 10) {
      g.fillRect(tx, 0, 1.5, tx % 20 === 0 ? 8 : 5);
    }
    g.restore();

    // Pencil
    g.save();
    g.translate(860, by + 40);
    g.rotate(-0.18);
    g.fillStyle = '#d44c3c';
    g.fillRect(0, 0, 88, 6);
    g.fillStyle = '#e7c9a1';
    g.beginPath();
    g.moveTo(88, 0);
    g.lineTo(100, 3);
    g.lineTo(88, 6);
    g.closePath();
    g.fill();
    g.fillStyle = '#262626';
    g.beginPath();
    g.moveTo(96, 2);
    g.lineTo(100, 3);
    g.lineTo(96, 4);
    g.closePath();
    g.fill();
    g.restore();

    // 3. Small hand plane (left)
    g.save();
    g.translate(310, by + 68);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(g, -4, 4, 96, 26, 6);
    g.fill();
    g.fillStyle = '#2c3138';
    drawRoundedRect(g, 0, 0, 94, 24, 5);
    g.fill();
    g.fillStyle = '#d99b43';
    g.beginPath();
    g.arc(76, 6, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7c4829';
    drawRoundedRect(g, 14, -18, 16, 24, 6);
    g.fill();
    g.fillStyle = '#c2c8cf';
    g.save();
    g.translate(46, 2);
    g.rotate(-0.65);
    g.fillRect(-4, -22, 16, 26);
    g.restore();
    g.restore();

    // 4. Subtle benchtop wood shavings
    for (const sh of state.shavings) {
      g.save();
      g.translate(sh.x, sh.y);
      g.rotate(sh.rot);
      g.strokeStyle = sh.tone;
      g.lineWidth = 2.4;
      g.beginPath();
      g.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 1.45);
      g.stroke();
      g.restore();
    }
  }

  // ---------- Dynamic Foreground & Lighting ----------

  function drawSunbeams(g) {
    g.save();
    const beamGrad = g.createLinearGradient(110, 110, 620, 610);
    beamGrad.addColorStop(0, 'rgba(255, 226, 158, 0.20)');
    beamGrad.addColorStop(0.65, 'rgba(255, 214, 130, 0.07)');
    beamGrad.addColorStop(1, 'rgba(255, 210, 120, 0)');
    g.fillStyle = beamGrad;
    g.beginPath();
    g.moveTo(88, 102);
    g.lineTo(358, 102);
    g.lineTo(680, WORLD.benchY + 115);
    g.lineTo(180, WORLD.benchY + 115);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawHypometerGauge(g, cx, cy, r, humidity, time) {
    g.save();
    // Brass outer ring
    const brass = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    brass.addColorStop(0, '#f0c574');
    brass.addColorStop(0.5, '#b67d30');
    brass.addColorStop(1, '#7a511c');
    g.fillStyle = brass;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // Ivory dial face
    const face = g.createRadialGradient(cx, cy - 12, 8, cx, cy, r - 8);
    face.addColorStop(0, '#fbf3e2');
    face.addColorStop(1, '#e1cfa9');
    g.fillStyle = face;
    g.beginPath();
    g.arc(cx, cy, r - 8, 0, Math.PI * 2);
    g.fill();

    // Ideal luthier zone arc (45% - 55% RH)
    const startAngle = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;
    const idealStart = startAngle + sweep * 0.45;
    const idealEnd = startAngle + sweep * 0.55;
    g.strokeStyle = 'rgba(79, 148, 86, 0.75)';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, cy, r - 18, idealStart, idealEnd);
    g.stroke();

    // Tick marks (0 to 100%)
    for (let i = 0; i <= 20; i++) {
      const pct = i / 20;
      const angle = startAngle + sweep * pct;
      const isMajor = i % 5 === 0;
      const inner = r - (isMajor ? 25 : 20);
      const outer = r - 12;
      g.strokeStyle = '#3b2b1e';
      g.lineWidth = isMajor ? 2.2 : 1.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      g.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      g.stroke();
    }

    // Labels
    g.fillStyle = '#3d2a18';
    g.font = '700 9px ui-monospace, Consolas, monospace';
    g.textAlign = 'center';
    g.fillText('HYPOMETER', cx, cy + 28);
    g.font = '600 11px ui-monospace, Consolas, monospace';
    g.fillText(`${humidity.toFixed(1)}%`, cx, cy + 41);

    // Subtle glass sheen
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(cx - 12, cy - 18, r * 0.42, Math.PI * 1.05, Math.PI * 1.85);
    g.fill();

    // Animated needle
    const needleAngle = startAngle + sweep * (humidity / 100);
    g.strokeStyle = '#9c2d1f';
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - Math.cos(needleAngle) * 10, cy - Math.sin(needleAngle) * 10);
    g.lineTo(cx + Math.cos(needleAngle) * (r - 20), cy + Math.sin(needleAngle) * (r - 20));
    g.stroke();

    // Center pivot cap
    g.fillStyle = '#3b2919';
    g.beginPath();
    g.arc(cx, cy, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e7b865';
    g.beginPath();
    g.arc(cx, cy, 2.5, 0, Math.PI * 2);
    g.fill();

    // Subtle status LED dot on plaque
    const ledAlpha = 0.65 + 0.35 * Math.sin(time * 2.5);
    g.fillStyle = `rgba(111, 191, 115, ${ledAlpha.toFixed(2)})`;
    g.beginPath();
    g.arc(cx, cy - r + 14, 2.6, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawPendantLamp(g, time, isOn) {
    const anchorX = 640;
    const anchorY = 0;
    const sway = Math.sin(time * 0.9) * 0.022;
    const cordLen = 96;

    g.save();
    g.translate(anchorX, anchorY);
    g.rotate(sway);

    // Warm light cone underneath lamp
    if (isOn) {
      const cone = g.createRadialGradient(0, cordLen + 26, 12, 0, cordLen + 260, 460);
      cone.addColorStop(0, 'rgba(255, 224, 152, 0.36)');
      cone.addColorStop(0.42, 'rgba(255, 200, 115, 0.14)');
      cone.addColorStop(1, 'rgba(255, 190, 95, 0)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(-48, cordLen + 26);
      g.lineTo(48, cordLen + 26);
      g.lineTo(430, WORLD.height);
      g.lineTo(-430, WORLD.height);
      g.closePath();
      g.fill();
    }

    // Cord
    g.strokeStyle = '#1b130e';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, cordLen);
    g.stroke();

    // Brass socket
    g.fillStyle = '#b98236';
    g.fillRect(-10, cordLen - 8, 20, 14);

    // Shade
    const shadeGrad = g.createLinearGradient(-56, cordLen + 4, 56, cordLen + 32);
    shadeGrad.addColorStop(0, '#2e473c');
    shadeGrad.addColorStop(0.5, '#3e6252');
    shadeGrad.addColorStop(1, '#20322a');
    g.fillStyle = shadeGrad;
    g.beginPath();
    g.moveTo(-14, cordLen + 2);
    g.lineTo(14, cordLen + 2);
    g.quadraticCurveTo(46, cordLen + 14, 58, cordLen + 30);
    g.lineTo(-58, cordLen + 30);
    g.quadraticCurveTo(-46, cordLen + 14, -14, cordLen + 2);
    g.closePath();
    g.fill();

    // Bulb glow
    g.fillStyle = isOn ? '#fff2c2' : '#574e44';
    g.beginPath();
    g.ellipse(0, cordLen + 30, 16, 7, 0, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawDustMotes(g, time) {
    g.save();
    for (const m of state.motes) {
      const shimmer = 0.55 + 0.45 * Math.sin(time * 2.1 + m.phase);
      const inLight = m.x > 110 && m.x < 980;
      const alpha = m.alpha * shimmer * (state.lampOn || m.x < 520 ? (inLight ? 1 : 0.45) : 0.25);
      g.fillStyle = `rgba(255, 232, 178, ${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawWorkshopLightingOverlay(g, isOn) {
    // Dim ambient mood gently when pendant lamp is switched off
    if (!isOn) {
      g.save();
      g.fillStyle = 'rgba(10, 8, 12, 0.36)';
      g.fillRect(0, 0, WORLD.width, WORLD.height);
      g.restore();
    }

    // Subtle cinematic vignette
    g.save();
    const vig = g.createRadialGradient(
      WORLD.width * 0.5,
      WORLD.height * 0.48,
      WORLD.width * 0.28,
      WORLD.width * 0.5,
      WORLD.height * 0.5,
      WORLD.width * 0.62
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(8, 5, 3, 0.42)');
    g.fillStyle = vig;
    g.fillRect(0, 0, WORLD.width, WORLD.height);
    g.restore();
  }

  function drawHotspotTooltip(g) {
    const hs = state.hoveredHotspot;
    if (!hs || !state.pointer.inside) return;

    g.save();
    // Soft highlight outline around hovered workshop station
    g.strokeStyle = 'rgba(242, 190, 107, 0.62)';
    g.lineWidth = 2;
    g.setLineDash([7, 5]);
    drawRoundedRect(g, hs.x, hs.y, hs.w, hs.h, 10);
    g.stroke();
    g.setLineDash([]);

    // Tooltip box near pointer
    const title = hs.label;
    const detail = hs.detail;
    g.font = '700 13px "Segoe UI", system-ui, sans-serif';
    const titleW = g.measureText(title).width;
    g.font = '400 12px "Segoe UI", system-ui, sans-serif';
    const detailW = g.measureText(detail).width;

    const boxW = Math.max(titleW, detailW) + 26;
    const boxH = 50;
    let bx = state.pointer.x + 18;
    let by = state.pointer.y + 18;
    if (bx + boxW > WORLD.width - 14) bx = state.pointer.x - boxW - 14;
    if (by + boxH > WORLD.height - 14) by = state.pointer.y - boxH - 14;

    g.fillStyle = 'rgba(24, 16, 11, 0.92)';
    drawRoundedRect(g, bx, by, boxW, boxH, 8);
    g.fill();
    g.strokeStyle = 'rgba(217, 155, 67, 0.72)';
    g.lineWidth = 1.2;
    g.stroke();

    g.fillStyle = '#f2be6b';
    g.font = '700 13px "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(title, bx + 12, by + 20);

    g.fillStyle = '#e7d9c2';
    g.font = '400 12px "Segoe UI", system-ui, sans-serif';
    g.fillText(detail, bx + 12, by + 38);
    g.restore();
  }

  function drawPausedBanner(g) {
    g.save();
    g.fillStyle = 'rgba(14, 9, 6, 0.5)';
    g.fillRect(0, 0, WORLD.width, WORLD.height);

    const bw = 290;
    const bh = 86;
    const bx = (WORLD.width - bw) / 2;
    const by = (WORLD.height - bh) / 2;
    g.fillStyle = 'rgba(32, 22, 15, 0.94)';
    drawRoundedRect(g, bx, by, bw, bh, 12);
    g.fill();
    g.strokeStyle = 'rgba(242, 190, 107, 0.75)';
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = '#f2be6b';
    g.font = '700 22px "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('PAUSED', WORLD.width / 2, by + 38);

    g.fillStyle = '#cbb79b';
    g.font = '400 13px "Segoe UI", system-ui, sans-serif';
    g.fillText('Press Space or click Resume', WORLD.width / 2, by + 63);
    g.restore();
  }

  // ---------- Update & Render Loop ----------

  function update(dt) {
    state.time += dt;

    // Gentle ambient humidity drift around ideal 48% RH
    state.targetHumidity = 48.0 + Math.sin(state.time * 0.35) * 1.8 + Math.cos(state.time * 0.17) * 0.9;
    state.humidity += (state.targetHumidity - state.humidity) * Math.min(1, dt * 1.5);

    // Drift dust motes
    for (const m of state.motes) {
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(state.time * 0.8 + m.phase) * 5) * dt;
      if (m.x > WORLD.width + 10) m.x = -10;
      if (m.y < 38) m.y = WORLD.benchY + 80;
      if (m.y > WORLD.benchY + 90) m.y = 44;
    }

    if (statusHumidity) {
      statusHumidity.textContent = `Workshop RH: ${state.humidity.toFixed(1)}%`;
    }
  }

  function render() {
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // 1. Static cached workshop background
    ctx.drawImage(bgCanvas, 0, 0);

    // 2. Dynamic ambient sunlight & gauge
    drawSunbeams(ctx);
    drawHypometerGauge(ctx, 495, 231, 68, state.humidity, state.time);

    // 3. Hanging lamp + soft glow
    drawPendantLamp(ctx, state.time, state.lampOn);

    // 4. Floating dust motes & atmosphere
    drawDustMotes(ctx, state.time);
    drawWorkshopLightingOverlay(ctx, state.lampOn);

    // 5. Phase 1 hover inspection tooltip
    drawHotspotTooltip(ctx);

    // 6. Subtle corner stamp inside canvas
    ctx.save();
    ctx.fillStyle = 'rgba(243, 232, 212, 0.55)';
    ctx.font = '600 12px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('L1 · BASIC WORKSHOP · PHASE 1 SETUP', 22, WORLD.height - 16);
    ctx.restore();

    if (!state.running) {
      drawPausedBanner(ctx);
    }

    ctx.restore();
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    const rawDt = (timestamp - state.lastTimestamp) / 1000;
    state.lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);

    if (rawDt > 0) {
      const instantFps = 1 / rawDt;
      state.fpsSmooth = state.fpsSmooth * 0.9 + instantFps * 0.1;
      if (statusFps) {
        statusFps.textContent = `FPS: ${Math.round(state.fpsSmooth)}`;
      }
    }

    if (state.running) {
      update(dt);
    }
    render();
    requestAnimationFrame(loop);
  }

  // ---------- Controls & Events ----------

  function syncHud() {
    if (toggleLampBtn) {
      toggleLampBtn.textContent = state.lampOn ? 'Lamp: On' : 'Lamp: Off';
      toggleLampBtn.setAttribute('aria-pressed', String(state.lampOn));
    }
    if (togglePauseBtn) {
      togglePauseBtn.textContent = state.running ? 'Pause' : 'Resume';
      togglePauseBtn.setAttribute('aria-pressed', String(!state.running));
    }
    if (statusState) {
      statusState.textContent = state.running ? 'Running' : 'Paused';
      statusState.classList.toggle('status-pill--paused', !state.running);
    }
  }

  function toggleLamp() {
    state.lampOn = !state.lampOn;
    syncHud();
  }

  function togglePause() {
    state.running = !state.running;
    syncHud();
  }

  function resetScene() {
    state.time = 0;
    state.humidity = 48.0;
    state.lampOn = true;
    state.running = true;
    initDustMotes();
    initWoodShavings();
    buildStaticWorkshop();
    syncHud();
  }

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((event.clientX - rect.left) / rect.width) * WORLD.width;
    const y = ((event.clientY - rect.top) / rect.height) * WORLD.height;
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.inside = true;

    let hit = null;
    for (const hs of HOTSPOTS) {
      if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) {
        hit = hs;
        break;
      }
    }
    state.hoveredHotspot = hit;
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
    state.hoveredHotspot = null;
  });

  if (toggleLampBtn) toggleLampBtn.addEventListener('click', toggleLamp);
  if (togglePauseBtn) togglePauseBtn.addEventListener('click', togglePause);
  if (resetBtn) resetBtn.addEventListener('click', resetScene);

  window.addEventListener('keydown', (event) => {
    if (event.target && ['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return;
    if (event.code === 'Space') {
      event.preventDefault();
      togglePause();
    } else if (event.key.toLowerCase() === 'l') {
      toggleLamp();
    } else if (event.key.toLowerCase() === 'r') {
      resetScene();
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Initialize & start
  initDustMotes();
  initWoodShavings();
  buildStaticWorkshop();
  resizeCanvas();
  syncHud();

  // Expose minimal API for Phase 2+ modules
  window.LuthiyarGame = {
    world: WORLD,
    state,
    toggleLamp,
    togglePause,
    resetScene,
  };

  requestAnimationFrame(loop);
})();
