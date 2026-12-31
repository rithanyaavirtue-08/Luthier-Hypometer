(() => {
  'use strict';

  // Logical coordinate system (16:9). Crisp scaling via devicePixelRatio.
  const WORLD = {
    width: 1280,
    height: 720,
    chairRailY: 404,
    floorY: 604,
    sideTableY: 468,
    benchY: 516,
  };

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const toggleSteamBtn = document.getElementById('toggleSteamBtn');
  const toggleLampBtn = document.getElementById('toggleLampBtn');
  const togglePauseBtn = document.getElementById('togglePauseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const statusState = document.getElementById('statusState');
  const statusFps = document.getElementById('statusFps');
  const statusRes = document.getElementById('statusRes');
  const statusHumidity = document.getElementById('statusHumidity');
  const statusSteam = document.getElementById('statusSteam');

  // Interactive steampunk workshop inspection hotspots
  const HOTSPOTS = [
    {
      id: 'window',
      label: 'Arched Workshop Window',
      detail: 'Morning daylight reveals steam & floating dust.',
      x: 78,
      y: 102,
      w: 236,
      h: 224,
    },
    {
      id: 'gears',
      label: 'Clockwork Gear Assembly',
      detail: 'Interlocking brass gears regulating the valve timing.',
      x: 356,
      y: 118,
      w: 204,
      h: 214,
    },
    {
      id: 'hypometer',
      label: 'Brass Hypometer Dial',
      detail: 'Ideal tonewood humidity range: 45% – 55% RH.',
      x: 572,
      y: 158,
      w: 136,
      h: 136,
    },
    {
      id: 'tubes',
      label: 'Pressurized Glass Tubes',
      detail: 'Borosilicate condenser cylinders balancing moisture.',
      x: 734,
      y: 112,
      w: 202,
      h: 242,
    },
    {
      id: 'pegboard',
      label: 'Luthier Tool Pegboard',
      detail: 'Pull saw, chisels, mallet, calipers & C-clamp.',
      x: 966,
      y: 114,
      w: 248,
      h: 232,
    },
    {
      id: 'pipes',
      label: 'Copper Steam Pipes',
      detail: 'Riveted overhead manifold feeding pressure valves.',
      x: 20,
      y: 44,
      w: 1240,
      h: 42,
    },
    {
      id: 'leftTable',
      label: 'Left Wooden Side Table',
      detail: 'Condenser glass tube, coiled copper & varnish jars.',
      x: 36,
      y: 378,
      w: 248,
      h: 256,
    },
    {
      id: 'rightTable',
      label: 'Right Wooden Side Table',
      detail: 'Double bubbler glass tubes & stacked tonewood.',
      x: 996,
      y: 382,
      w: 248,
      h: 252,
    },
    {
      id: 'workbench',
      label: 'Central Oak Workbench',
      detail: 'Main luthier table with spruce soundboard & tools.',
      x: 266,
      y: 492,
      w: 748,
      h: 186,
    },
  ];

  // Animated glass tubes (wall manifold + side-table apparatus)
  const GLASS_TUBES = [
    // Wall manifold (center-right)
    {
      x: 758,
      y: 138,
      w: 36,
      h: 178,
      fill: 0.62,
      colorTop: 'rgba(244, 184, 74, 0.78)',
      colorBot: 'rgba(182, 92, 22, 0.90)',
      glow: 'rgba(255, 198, 92, 0.28)',
      phase: 0.0,
      bubbleRate: 1.0,
    },
    {
      x: 817,
      y: 128,
      w: 40,
      h: 196,
      fill: 0.54,
      colorTop: 'rgba(98, 214, 196, 0.76)',
      colorBot: 'rgba(32, 128, 122, 0.88)',
      glow: 'rgba(110, 232, 214, 0.28)',
      phase: 1.7,
      bubbleRate: 1.35,
    },
    {
      x: 878,
      y: 146,
      w: 34,
      h: 168,
      fill: 0.70,
      colorTop: 'rgba(146, 220, 124, 0.76)',
      colorBot: 'rgba(66, 134, 62, 0.90)',
      glow: 'rgba(154, 232, 132, 0.24)',
      phase: 3.1,
      bubbleRate: 0.9,
    },
    // Left side-table tall glass condenser tube
    {
      x: 88,
      y: 356,
      w: 34,
      h: 108,
      fill: 0.66,
      colorTop: 'rgba(104, 214, 202, 0.76)',
      colorBot: 'rgba(36, 126, 126, 0.90)',
      glow: 'rgba(104, 222, 210, 0.24)',
      phase: 0.8,
      bubbleRate: 1.15,
    },
    // Right side-table twin bubbler glass tubes
    {
      x: 1054,
      y: 382,
      w: 28,
      h: 82,
      fill: 0.58,
      colorTop: 'rgba(246, 190, 82, 0.80)',
      colorBot: 'rgba(186, 98, 26, 0.90)',
      glow: 'rgba(255, 202, 98, 0.24)',
      phase: 2.3,
      bubbleRate: 1.25,
    },
    {
      x: 1094,
      y: 368,
      w: 28,
      h: 96,
      fill: 0.72,
      colorTop: 'rgba(116, 222, 178, 0.76)',
      colorBot: 'rgba(42, 134, 102, 0.90)',
      glow: 'rgba(116, 226, 184, 0.22)',
      phase: 4.2,
      bubbleRate: 0.95,
    },
  ];

  // Properly meshed rotating gears (center-left clockwork plate + small bench gear)
  // Pitch radii match distances so neighboring teeth interlock cleanly.
  const GEARS = [
    // Large brass driver gear
    { cx: 432, cy: 204, rOuter: 54, rInner: 43, teeth: 16, speed: 0.55, phase: 0, fill: '#cf9642', rim: '#f1c772', spokeColor: '#6d4716', spokes: 6 },
    // Medium copper driven gear (meshed bottom-right: dist ≈ 85.0, sum pitch ≈ 85.0)
    { cx: 496, cy: 260, rOuter: 42, rInner: 31, teeth: 12, speed: -0.55 * (16 / 12), phase: 0.25, fill: '#b8683a', rim: '#e09666', spokeColor: '#5c2e16', spokes: 5 },
    // Small steel idler gear (meshed upper-right: dist ≈ 73.6, sum pitch ≈ 73.5)
    { cx: 493, cy: 163, rOuter: 29, rInner: 21, teeth: 8, speed: -0.55 * (16 / 8), phase: 0.36, fill: '#88929b', rim: '#c4cdd6', spokeColor: '#3f464d', spokes: 4 },
    // Small decorative brass gear beside the workbench tool cluster (dist ≈ 31.6, sum pitch ≈ 31.5)
    { cx: 906, cy: 554, rOuter: 22, rInner: 16, teeth: 10, speed: 0.85, phase: 0.1, fill: '#c88d3a', rim: '#e9bd69', spokeColor: '#634114', spokes: 4 },
    { cx: 936, cy: 563, rOuter: 15, rInner: 10, teeth: 7, speed: -0.85 * (10 / 7), phase: 0.42, fill: '#a96236', rim: '#d99364', spokeColor: '#542a12', spokes: 3 },
  ];

  // Offscreen static background cache
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = WORLD.width;
  bgCanvas.height = WORLD.height;
  const bgCtx = bgCanvas.getContext('2d');

  // Core game state
  const state = {
    level: 1,
    levelName: 'Steampunk Workshop',
    phase: 2,
    phaseName: 'Workshop Design',
    running: true,
    lampOn: true,
    steamOn: true,
    time: 0,
    gearTime: 0,
    lastTimestamp: 0,
    fpsSmooth: 60,
    humidity: 48.0,
    targetHumidity: 48.0,
    pressureBar: 2.4,
    pointer: { x: -1, y: -1, inside: false },
    hoveredHotspot: null,
    motes: [],
    steamPuffs: [],
    bubbles: [],
    shavings: [],
    steamSpawnTimer: 0,
    dpr: 1,
  };

  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drawRoundedRect(g, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.lineTo(x + w - rad, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rad);
    g.lineTo(x + w, y + h - rad);
    g.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    g.lineTo(x + rad, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rad);
    g.lineTo(x, y + rad);
    g.quadraticCurveTo(x, y, x + rad, y);
    g.closePath();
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

  // ---------- Particle / Prop Initializers ----------

  function initDustMotes() {
    const rng = createRng(4091);
    state.motes = [];
    for (let i = 0; i < 42; i++) {
      state.motes.push({
        x: rng() * WORLD.width,
        y: 65 + rng() * 520,
        r: 1.0 + rng() * 2.1,
        vx: 6 + rng() * 14,
        vy: -4 + rng() * 9,
        phase: rng() * Math.PI * 2,
        alpha: 0.16 + rng() * 0.42,
      });
    }
  }

  function initBubbles() {
    const rng = createRng(7711);
    state.bubbles = [];
    GLASS_TUBES.forEach((tube, tubeIdx) => {
      const count = tube.h > 140 ? 9 : 6;
      for (let i = 0; i < count; i++) {
        state.bubbles.push({
          tubeIdx,
          rx: 0.22 + rng() * 0.56,
          progress: rng(),
          speed: (0.28 + rng() * 0.36) * tube.bubbleRate,
          r: 1.6 + rng() * 2.8,
          wobble: rng() * Math.PI * 2,
        });
      }
    });
  }

  function initWoodShavings() {
    const rng = createRng(1337);
    state.shavings = [];
    const clusters = [
      { cx: 430, cy: 562, count: 6 },
      { cx: 690, cy: 552, count: 6 },
      { cx: 815, cy: 572, count: 4 },
    ];
    for (const c of clusters) {
      for (let i = 0; i < c.count; i++) {
        state.shavings.push({
          x: c.cx + (rng() - 0.5) * 80,
          y: c.cy + (rng() - 0.5) * 24,
          rx: 4.5 + rng() * 8,
          ry: 2 + rng() * 3.5,
          rot: (rng() - 0.5) * Math.PI,
          tone: rng() > 0.45 ? '#dba86b' : '#c48b4d',
        });
      }
    }
  }

  function spawnSteamPuff(x, y) {
    const rngOffset = (Math.random() - 0.5) * 8;
    state.steamPuffs.push({
      x: x + rngOffset,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -26 - Math.random() * 24,
      r: 5 + Math.random() * 5,
      age: 0,
      maxAge: 1.8 + Math.random() * 1.1,
    });
  }

  // ---------- Static Steampunk Workshop Background ----------

  function buildStaticWorkshop() {
    const g = bgCtx;
    const rng = createRng(2026);
    g.clearRect(0, 0, WORLD.width, WORLD.height);

    // 1. Upper workshop wall (aged plaster + subtle warm brick bands)
    const wallGrad = g.createLinearGradient(0, 0, 0, WORLD.chairRailY);
    wallGrad.addColorStop(0, '#2d2018');
    wallGrad.addColorStop(0.5, '#423024');
    wallGrad.addColorStop(1, '#312319');
    g.fillStyle = wallGrad;
    g.fillRect(0, 0, WORLD.width, WORLD.chairRailY);

    // Subtle recessed brick patches on sides for steampunk warmth
    drawSubtleBrickwork(g, 0, 38, 1280, WORLD.chairRailY - 38, rng);

    // Ceiling timber beam with iron straps & rivets
    const beamGrad = g.createLinearGradient(0, 0, 0, 38);
    beamGrad.addColorStop(0, '#18100b');
    beamGrad.addColorStop(1, '#302016');
    g.fillStyle = beamGrad;
    g.fillRect(0, 0, WORLD.width, 38);
    g.fillStyle = 'rgba(0,0,0,0.48)';
    g.fillRect(0, 38, WORLD.width, 6);
    for (let bx = 120; bx < WORLD.width; bx += 260) {
      g.fillStyle = '#2c3036';
      g.fillRect(bx, 0, 18, 38);
      drawRivet(g, bx + 9, 12);
      drawRivet(g, bx + 9, 28);
    }

    // 2. Lower wainscoting & workshop floor
    const wainscotGrad = g.createLinearGradient(0, WORLD.chairRailY, 0, WORLD.floorY);
    wainscotGrad.addColorStop(0, '#2c1d14');
    wainscotGrad.addColorStop(1, '#180f0a');
    g.fillStyle = wainscotGrad;
    g.fillRect(0, WORLD.chairRailY, WORLD.width, WORLD.floorY - WORLD.chairRailY);

    for (let x = 0; x < WORLD.width; x += 64) {
      g.fillStyle = (x / 64) % 2 === 0 ? 'rgba(255,212,162,0.03)' : 'rgba(0,0,0,0.09)';
      g.fillRect(x, WORLD.chairRailY, 64, WORLD.floorY - WORLD.chairRailY);
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.fillRect(x, WORLD.chairRailY, 2, WORLD.floorY - WORLD.chairRailY);
    }

    // Floor planks
    const floorGrad = g.createLinearGradient(0, WORLD.floorY, 0, WORLD.height);
    floorGrad.addColorStop(0, '#24170f');
    floorGrad.addColorStop(0.5, '#19100a');
    floorGrad.addColorStop(1, '#0e0805');
    g.fillStyle = floorGrad;
    g.fillRect(0, WORLD.floorY, WORLD.width, WORLD.height - WORLD.floorY);
    for (let fy = WORLD.floorY; fy < WORLD.height; fy += 24) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, fy, WORLD.width, 1.5);
    }
    // Baseboard shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(0, WORLD.floorY - 6, WORLD.width, 10);

    // Chair rail molding with brass trim line
    const railGrad = g.createLinearGradient(0, WORLD.chairRailY - 10, 0, WORLD.chairRailY + 12);
    railGrad.addColorStop(0, '#5a3d28');
    railGrad.addColorStop(0.5, '#3b2718');
    railGrad.addColorStop(1, '#1a110a');
    g.fillStyle = railGrad;
    g.fillRect(0, WORLD.chairRailY - 10, WORLD.width, 22);
    g.fillStyle = 'rgba(217, 155, 67, 0.32)';
    g.fillRect(0, WORLD.chairRailY - 7, WORLD.width, 2);

    // 3. Arched sunlit workshop window
    drawWindow(g, 88, 110, 216, 206);

    // 4. Steampunk riveted backplate for clockwork gears
    drawGearBackplate(g, 360, 122, 196, 206);

    // 5. Wall manifold backplate for glass tubes
    drawTubeManifoldBackplate(g, 738, 114, 194, 234);

    // 6. Static copper & brass pipes across walls + vertical risers
    drawWorkshopPipes(g);

    // 7. Hypometer plaque mount (live dial rendered each frame)
    drawHypometerPlaque(g, 640, 226, 62);

    // 8. Luthier tool pegboard
    drawPegboardAndTools(g, 972, 118, 236, 222);

    // 9. Wooden side tables (left & right)
    drawLeftSideTable(g, rng);
    drawRightSideTable(g, rng);

    // 10. Static brass frame caps around glass tubes
    for (const tube of GLASS_TUBES) {
      drawGlassTubeCaps(g, tube);
    }

    // 11. Central heavy oak workbench
    drawCentralWorkbench(g, rng);
  }

  function drawSubtleBrickwork(g, x, y, w, h, rng) {
    const brickW = 46;
    const brickH = 18;
    g.save();
    for (let row = 0; row * brickH < h; row++) {
      const py = y + row * brickH;
      const offset = row % 2 === 0 ? 0 : brickW / 2;
      for (let bx = x - offset; bx < x + w; bx += brickW) {
        const shade = rng();
        if (shade > 0.35) {
          g.fillStyle = shade > 0.72
            ? 'rgba(130, 74, 46, 0.08)'
            : 'rgba(20, 12, 8, 0.08)';
          g.fillRect(bx + 1, py + 1, brickW - 2, brickH - 2);
        }
      }
    }
    g.restore();
  }

  function drawRivet(g, x, y, r = 2.6) {
    g.fillStyle = '#1d140c';
    g.beginPath();
    g.arc(x + 0.5, y + 0.8, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b98840';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,235,190,0.6)';
    g.beginPath();
    g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    g.fill();
  }

  function drawHorizontalPipe(g, x1, x2, y, thickness, isCopper = true) {
    const grad = g.createLinearGradient(0, y - thickness / 2, 0, y + thickness / 2);
    if (isCopper) {
      grad.addColorStop(0, '#723a1d');
      grad.addColorStop(0.28, '#df8f56');
      grad.addColorStop(0.5, '#f2b885');
      grad.addColorStop(0.8, '#984e26');
      grad.addColorStop(1, '#4b2410');
    } else {
      grad.addColorStop(0, '#624419');
      grad.addColorStop(0.3, '#dfae56');
      grad.addColorStop(0.5, '#f4d38a');
      grad.addColorStop(0.8, '#8a6022');
      grad.addColorStop(1, '#452e0d');
    }
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.fillRect(x1, y - thickness / 2 + 4, x2 - x1, thickness);
    g.fillStyle = grad;
    g.fillRect(x1, y - thickness / 2, x2 - x1, thickness);
  }

  function drawVerticalPipe(g, x, y1, y2, thickness, isCopper = true) {
    const grad = g.createLinearGradient(x - thickness / 2, 0, x + thickness / 2, 0);
    if (isCopper) {
      grad.addColorStop(0, '#6b361a');
      grad.addColorStop(0.3, '#de8e54');
      grad.addColorStop(0.5, '#f0b682');
      grad.addColorStop(0.8, '#914a24');
      grad.addColorStop(1, '#46210e');
    } else {
      grad.addColorStop(0, '#5a3f18');
      grad.addColorStop(0.3, '#ddb05a');
      grad.addColorStop(0.5, '#f4d388');
      grad.addColorStop(0.8, '#825920');
      grad.addColorStop(1, '#3e290c');
    }
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.fillRect(x - thickness / 2 + 4, y1, thickness, y2 - y1);
    g.fillStyle = grad;
    g.fillRect(x - thickness / 2, y1, thickness, y2 - y1);
  }

  function drawPipeCollar(g, x, y, w, h) {
    g.fillStyle = '#33251a';
    drawRoundedRect(g, x - w / 2, y - h / 2, w, h, 3);
    g.fill();
    g.fillStyle = '#c89140';
    drawRoundedRect(g, x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, 2);
    g.fill();
    g.fillStyle = 'rgba(255, 232, 180, 0.35)';
    g.fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, 3);
  }

  function drawValveWheel(g, cx, cy, r) {
    g.save();
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx + 2, cy + 3, r, 0, Math.PI * 2);
    g.stroke();

    // Spokes
    g.strokeStyle = '#9c2d22';
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      g.stroke();
    }
    // Outer rim
    g.strokeStyle = '#b9382a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    // Center brass nut
    g.fillStyle = '#d99b43';
    g.beginPath();
    g.arc(cx, cy, 5, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawWorkshopPipes(g) {
    // 1. Overhead main copper steam line
    drawHorizontalPipe(g, 0, WORLD.width, 64, 18, true);

    // Bracket collars along main overhead pipe
    const collarXs = [58, 220, 390, 560, 720, 896, 1086, 1218];
    collarXs.forEach((cx) => drawPipeCollar(g, cx, 64, 14, 28));

    // 2. Left vertical riser running cleanly beside the window to the side-table glass condenser
    drawVerticalPipe(g, 56, 64, 342, 12, true);
    drawPipeCollar(g, 56, 64, 24, 14);
    drawPipeCollar(g, 56, 342, 20, 10);
    drawHorizontalPipe(g, 56, 156, 342, 10, true);
    drawPipeCollar(g, 105, 342, 18, 14);
    drawVerticalPipe(g, 105, 342, 356, 12, true);
    // Exhaust valve stub on left table side (steam puffs come from x=156, y=320)
    drawVerticalPipe(g, 156, 322, 342, 8, false);
    drawPipeCollar(g, 156, 322, 14, 6);

    // 3. Secondary pipe linking overhead -> gear assembly -> hypometer
    drawVerticalPipe(g, 386, 64, 124, 12, false);
    drawHorizontalPipe(g, 554, 594, 226, 10, true);
    drawPipeCollar(g, 554, 226, 10, 18);
    drawPipeCollar(g, 590, 226, 10, 18);

    // 4. Pipe linking hypometer -> glass tube manifold
    drawHorizontalPipe(g, 686, 760, 226, 10, true);
    drawPipeCollar(g, 692, 226, 10, 18);
    drawPipeCollar(g, 742, 226, 10, 18);

    // 5. Right manifold top feeder & exhaust stack
    drawVerticalPipe(g, 837, 64, 126, 14, true);
    drawPipeCollar(g, 837, 64, 26, 14);
    drawHorizontalPipe(g, 774, 898, 124, 10, false);
    drawHorizontalPipe(g, 774, 898, 326, 10, false);

    // 6. Right riser feeding the right wooden table twin bubblers (runs continuously behind pegboard)
    drawVerticalPipe(g, 1068, 64, 382, 12, true);
    drawPipeCollar(g, 1068, 64, 24, 14);
    drawHorizontalPipe(g, 932, 1068, 366, 10, true);
    drawVerticalPipe(g, 932, 326, 366, 10, true);
    drawVerticalPipe(g, 1108, 366, 368, 10, true);
    drawHorizontalPipe(g, 1068, 1108, 366, 10, true);
    drawPipeCollar(g, 1068, 366, 18, 14);
    // Exhaust valve above right manifold (steam puffs come from x=896, y=104)
    drawVerticalPipe(g, 896, 102, 124, 9, false);
    drawPipeCollar(g, 896, 102, 15, 6);

    // 7. Clean lower copper return line spanning between the two side tables (drops behind wall)
    drawHorizontalPipe(g, 294, 986, 446, 14, true);
    drawVerticalPipe(g, 294, 446, 520, 12, true);
    drawVerticalPipe(g, 986, 446, 520, 12, true);
    drawPipeCollar(g, 294, 446, 20, 18);
    drawPipeCollar(g, 986, 446, 20, 18);
    [450, 640, 830].forEach((cx) => drawPipeCollar(g, cx, 446, 12, 24));

    // Red brass valve wheels
    drawValveWheel(g, 336, 64, 16);
    drawValveWheel(g, 730, 226, 15);
    drawValveWheel(g, 956, 446, 14);
  }

  function drawWindow(g, x, y, w, h) {
    // Deep frame shadow
    g.fillStyle = 'rgba(0,0,0,0.48)';
    g.fillRect(x - 14, y - 10, w + 32, h + 30);

    // Warm golden morning sky outside
    const sky = g.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#6e97ad');
    sky.addColorStop(0.55, '#d1c29b');
    sky.addColorStop(1, '#ecc37a');
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);

    // Faint industrial roofline & trees
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = 'rgba(48, 56, 52, 0.52)';
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + h - 52);
    g.quadraticCurveTo(x + 42, y + h - 92, x + 90, y + h - 58);
    g.quadraticCurveTo(x + 146, y + h - 98, x + w, y + h - 48);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fill();

    // Diagonal glass sheen
    g.fillStyle = 'rgba(255, 248, 224, 0.14)';
    g.beginPath();
    g.moveTo(x + 14, y);
    g.lineTo(x + 76, y);
    g.lineTo(x + 6, y + h);
    g.lineTo(x - 36, y + h);
    g.closePath();
    g.fill();
    g.restore();

    // Frame & iron mullions
    g.lineWidth = 13;
    g.strokeStyle = '#382416';
    g.strokeRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = '#3f2a1a';
    g.fillRect(x + w / 2 - 4, y, 8, h);
    g.fillRect(x, y + h / 2 - 4, w, 8);

    // Brass rivets on corners
    drawRivet(g, x - 2, y - 2, 3);
    drawRivet(g, x + w + 2, y - 2, 3);
    drawRivet(g, x - 2, y + h + 2, 3);
    drawRivet(g, x + w + 2, y + h + 2, 3);

    // Sill
    const sill = g.createLinearGradient(0, y + h, 0, y + h + 18);
    sill.addColorStop(0, '#6c4930');
    sill.addColorStop(1, '#26170e');
    g.fillStyle = sill;
    g.fillRect(x - 16, y + h + 2, w + 32, 16);
  }

  function drawGearBackplate(g, x, y, w, h) {
    // Drop shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    drawRoundedRect(g, x + 5, y + 6, w, h, 10);
    g.fill();

    // Recessed riveted iron housing
    const plateGrad = g.createLinearGradient(x, y, x + w, y + h);
    plateGrad.addColorStop(0, '#272c31');
    plateGrad.addColorStop(0.5, '#1d2125');
    plateGrad.addColorStop(1, '#14171a');
    g.fillStyle = plateGrad;
    drawRoundedRect(g, x, y, w, h, 10);
    g.fill();

    g.strokeStyle = '#996d2d';
    g.lineWidth = 4;
    drawRoundedRect(g, x, y, w, h, 10);
    g.stroke();

    // Corner brass rivets
    drawRivet(g, x + 12, y + 12, 3);
    drawRivet(g, x + w - 12, y + 12, 3);
    drawRivet(g, x + 12, y + h - 12, 3);
    drawRivet(g, x + w - 12, y + h - 12, 3);

    // Subtle label plate
    g.fillStyle = 'rgba(217, 155, 67, 0.72)';
    g.font = '700 9px ui-monospace, Consolas, monospace';
    g.textAlign = 'center';
    g.fillText('GEAR TRAIN · MK I', x + w / 2, y + h - 12);
  }

  function drawTubeManifoldBackplate(g, x, y, w, h) {
    g.fillStyle = 'rgba(0,0,0,0.42)';
    drawRoundedRect(g, x + 5, y + 6, w, h, 10);
    g.fill();

    const plateGrad = g.createLinearGradient(x, y, x, y + h);
    plateGrad.addColorStop(0, '#2c221a');
    plateGrad.addColorStop(1, '#1a130e');
    g.fillStyle = plateGrad;
    drawRoundedRect(g, x, y, w, h, 10);
    g.fill();

    g.strokeStyle = '#7c5527';
    g.lineWidth = 3;
    drawRoundedRect(g, x, y, w, h, 10);
    g.stroke();

    drawRivet(g, x + 12, y + 12, 2.8);
    drawRivet(g, x + w - 12, y + 12, 2.8);
    drawRivet(g, x + 12, y + h - 12, 2.8);
    drawRivet(g, x + w - 12, y + h - 12, 2.8);
  }

  function drawGlassTubeCaps(g, tube) {
    const { x, y, w, h } = tube;
    // Empty glass tube background contour
    const glassBg = g.createLinearGradient(x, 0, x + w, 0);
    glassBg.addColorStop(0, 'rgba(180, 224, 228, 0.14)');
    glassBg.addColorStop(0.5, 'rgba(220, 245, 248, 0.06)');
    glassBg.addColorStop(1, 'rgba(180, 224, 228, 0.16)');
    g.fillStyle = glassBg;
    g.fillRect(x, y, w, h);

    // Top & bottom brass end-caps
    const capH = 11;
    const capGrad = g.createLinearGradient(x - 4, 0, x + w + 4, 0);
    capGrad.addColorStop(0, '#6d4b19');
    capGrad.addColorStop(0.35, '#e8bc6a');
    capGrad.addColorStop(0.65, '#f4d996');
    capGrad.addColorStop(1, '#634315');
    g.fillStyle = capGrad;
    drawRoundedRect(g, x - 5, y - capH + 2, w + 10, capH, 3);
    g.fill();
    drawRoundedRect(g, x - 5, y + h - 2, w + 10, capH, 3);
    g.fill();

    // Vertical brass tie-rods flanking the tube
    g.fillStyle = 'rgba(204, 152, 68, 0.65)';
    g.fillRect(x - 3, y, 2, h);
    g.fillRect(x + w + 1, y, 2, h);
  }

  function drawHypometerPlaque(g, cx, cy, r) {
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.48)';
    g.beginPath();
    g.arc(cx + 4, cy + 7, r + 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#261810';
    g.beginPath();
    g.arc(cx, cy, r + 8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#755024';
    g.lineWidth = 2.5;
    g.stroke();
    g.restore();
  }

  function drawPegboardAndTools(g, x, y, w, h) {
    g.fillStyle = 'rgba(0,0,0,0.42)';
    g.fillRect(x + 5, y + 6, w, h);

    g.fillStyle = '#281b13';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#5c3c24';
    g.lineWidth = 5;
    g.strokeRect(x, y, w, h);

    g.fillStyle = '#110a06';
    for (let px = x + 16; px < x + w - 12; px += 18) {
      for (let py = y + 16; py < y + h - 12; py += 18) {
        g.beginPath();
        g.arc(px, py, 2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Pull saw
    g.save();
    g.translate(x + 38, y + 28);
    g.fillStyle = '#8b5e34';
    drawRoundedRect(g, -5, 0, 10, 50, 3);
    g.fill();
    g.fillStyle = '#c4c9cf';
    g.fillRect(-9, 50, 18, 92);
    g.restore();

    // Three chisels
    [x + 82, x + 110, x + 138].forEach((cx, idx) => {
      const bw = [14, 10, 7][idx];
      g.fillStyle = '#a46434';
      drawRoundedRect(g, cx - 6, y + 32, 12, 46, 5);
      g.fill();
      g.fillStyle = '#d99b43';
      g.fillRect(cx - 5, y + 74, 10, 5);
      g.fillStyle = '#c4cbd2';
      g.fillRect(cx - bw / 2, y + 79, bw, 56);
    });

    // Mallet
    g.save();
    g.translate(x + 190, y + 42);
    g.fillStyle = '#9b6b3e';
    drawRoundedRect(g, -22, 0, 44, 24, 4);
    g.fill();
    g.fillStyle = '#be8d5a';
    g.fillRect(-6, 24, 12, 82);
    g.restore();

    // Hanging brass calipers
    g.save();
    g.translate(x + 192, y + 150);
    g.strokeStyle = '#d99b43';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 8, 18, Math.PI * 0.2, Math.PI * 0.8);
    g.moveTo(-16, 8);
    g.lineTo(-3, 52);
    g.moveTo(16, 8);
    g.lineTo(3, 52);
    g.stroke();
    g.restore();

    // C-clamp
    g.save();
    g.translate(x + 106, y + 174);
    g.strokeStyle = '#737c86';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 18, Math.PI * 0.3, Math.PI * 1.7);
    g.stroke();
    g.strokeStyle = '#b7bfc7';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(12, -16);
    g.lineTo(12, 24);
    g.stroke();
    g.restore();
  }

  function drawWoodenTableBase(g, x, y, w, h, rng) {
    // Ground contact shadow
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.ellipse(x + w / 2, y + h + 4, w * 0.52, 10, 0, 0, Math.PI * 2);
    g.fill();

    // Back legs (darker for depth)
    g.fillStyle = '#2d1c11';
    g.fillRect(x + 22, y + 18, 14, h - 18);
    g.fillRect(x + w - 36, y + 18, 14, h - 18);

    // Lower wooden stretcher shelf
    g.fillStyle = '#4e331f';
    g.fillRect(x + 14, y + h - 42, w - 28, 12);
    g.fillStyle = 'rgba(255,220,170,0.14)';
    g.fillRect(x + 14, y + h - 42, w - 28, 2);

    // Front legs
    const legGrad = g.createLinearGradient(0, y, 0, y + h);
    legGrad.addColorStop(0, '#5a3a23');
    legGrad.addColorStop(1, '#311e12');
    g.fillStyle = legGrad;
    g.fillRect(x + 12, y + 18, 18, h - 18);
    g.fillRect(x + w - 30, y + 18, 18, h - 18);

    // Table apron
    g.fillStyle = '#472c1a';
    g.fillRect(x + 10, y + 18, w - 20, 22);
    drawRivet(g, x + 22, y + 29, 2.2);
    drawRivet(g, x + w - 22, y + 29, 2.2);

    // Table top plank
    const topGrad = g.createLinearGradient(0, y, 0, y + 22);
    topGrad.addColorStop(0, '#8e5f39');
    topGrad.addColorStop(0.55, '#72492a');
    topGrad.addColorStop(1, '#4b2f1a');
    g.fillStyle = topGrad;
    drawRoundedRect(g, x, y, w, 22, 4);
    g.fill();

    // Wood grain highlight
    g.save();
    g.strokeStyle = 'rgba(42, 24, 10, 0.25)';
    g.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const gy = y + 4 + rng() * 14;
      g.beginPath();
      g.moveTo(x + 8 + rng() * 20, gy);
      g.lineTo(x + w - 8 - rng() * 20, gy);
      g.stroke();
    }
    g.restore();

    g.fillStyle = 'rgba(255, 226, 178, 0.24)';
    g.fillRect(x + 4, y + 1, w - 8, 2);
  }

  function drawLeftSideTable(g, rng) {
    const x = 44;
    const y = WORLD.sideTableY;
    const w = 228;
    const h = 152;
    drawWoodenTableBase(g, x, y, w, h, rng);

    // Copper coil condenser beside the left glass tube
    g.save();
    g.strokeStyle = '#d98952';
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.ellipse(158, y - 16 - i * 10, 14, 5, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // Small base plate
    g.fillStyle = '#5c3c24';
    drawRoundedRect(g, 138, y - 8, 40, 10, 3);
    g.fill();
    g.restore();

    // Amber varnish & hide glue jars
    g.fillStyle = 'rgba(196, 118, 42, 0.88)';
    drawRoundedRect(g, 198, y - 34, 24, 34, 5);
    g.fill();
    g.fillStyle = '#e0be8d';
    g.fillRect(201, y - 20, 18, 10);
    g.fillStyle = '#2d1d13';
    g.fillRect(203, y - 40, 14, 7);

    g.fillStyle = 'rgba(218, 224, 198, 0.65)';
    drawRoundedRect(g, 232, y - 42, 20, 42, 5);
    g.fill();
    g.fillStyle = '#b48c58';
    g.fillRect(237, y - 48, 10, 7);
  }

  function drawRightSideTable(g, rng) {
    const x = 1008;
    const y = WORLD.sideTableY;
    const w = 228;
    const h = 152;
    drawWoodenTableBase(g, x, y, w, h, rng);

    // Stacked tonewood blanks on right edge
    g.fillStyle = '#b8834d';
    g.fillRect(1148, y - 11, 70, 11);
    g.fillStyle = '#d39d62';
    g.fillRect(1152, y - 21, 64, 10);
    g.fillStyle = '#a46f3d';
    g.fillRect(1146, y - 31, 68, 10);

    // Small brass bridge pipe connecting twin bubblers on table
    drawHorizontalPipe(g, 1054, 1122, y - 2, 8, false);

    // Lower shelf storage crate
    g.fillStyle = '#624026';
    drawRoundedRect(g, 1068, y + h - 72, 104, 30, 3);
    g.fill();
    g.strokeStyle = '#3b2414';
    g.lineWidth = 2;
    g.strokeRect(1068, y + h - 72, 104, 30);
    drawRivet(g, 1076, y + h - 57, 2.2);
    drawRivet(g, 1164, y + h - 57, 2.2);
  }

  function drawCentralWorkbench(g, rng) {
    const x = 264;
    const y = WORLD.benchY;
    const w = 752;
    const h = 172;

    // Ground shadow beneath bench
    g.fillStyle = 'rgba(0,0,0,0.52)';
    g.beginPath();
    g.ellipse(x + w / 2, y + h + 8, w * 0.51, 16, 0, 0, Math.PI * 2);
    g.fill();

    // Heavy wooden legs
    g.fillStyle = '#2d1c11';
    g.fillRect(x + 42, y + 92, 26, h - 92);
    g.fillRect(x + w - 68, y + 92, 26, h - 92);
    // Stretcher cross-beam
    g.fillStyle = '#4e311c';
    g.fillRect(x + 42, y + 136, w - 84, 14);

    // Workbench top surface
    const topGrad = g.createLinearGradient(0, y, 0, y + 86);
    topGrad.addColorStop(0, '#7d5230');
    topGrad.addColorStop(0.5, '#916139');
    topGrad.addColorStop(1, '#6f4627');
    g.fillStyle = topGrad;
    drawRoundedRect(g, x, y, w, 86, 6);
    g.fill();

    // Plank seams & subtle grain
    for (let py = y + 20; py < y + 86; py += 21) {
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x + 4, py, w - 8, 1.5);
    }
    g.save();
    g.strokeStyle = 'rgba(42, 24, 12, 0.22)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 32; i++) {
      const gx = x + 16 + rng() * (w - 140);
      const gy = y + 6 + rng() * 72;
      const len = 36 + rng() * 96;
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + len / 2, gy + (rng() - 0.5) * 5, gx + len, gy);
      g.stroke();
    }
    g.restore();

    // Top highlight rim
    g.fillStyle = 'rgba(255, 224, 175, 0.26)';
    g.fillRect(x + 6, y + 1, w - 12, 3);

    // Thick front apron with brass corner brackets
    const frontGrad = g.createLinearGradient(0, y + 84, 0, y + 120);
    frontGrad.addColorStop(0, '#54351e');
    frontGrad.addColorStop(1, '#2b1a0e');
    g.fillStyle = frontGrad;
    g.fillRect(x, y + 84, w, 36);
    g.fillStyle = '#a87933';
    g.fillRect(x + 2, y + 84, 14, 36);
    g.fillRect(x + w - 16, y + 84, 14, 36);
    drawRivet(g, x + 9, y + 94, 2.2);
    drawRivet(g, x + 9, y + 110, 2.2);
    drawRivet(g, x + w - 9, y + 94, 2.2);
    drawRivet(g, x + w - 9, y + 110, 2.2);

    // Front wooden vise on left
    g.fillStyle = '#5c3c24';
    drawRoundedRect(g, x + 38, y + 82, 134, 36, 5);
    g.fill();
    g.strokeStyle = '#2d1c10';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#3c424a';
    g.beginPath();
    g.arc(x + 105, y + 100, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c4cbd2';
    g.fillRect(x + 62, y + 97, 86, 6);
    g.fillStyle = '#d99b43';
    g.beginPath();
    g.arc(x + 62, y + 100, 4.5, 0, Math.PI * 2);
    g.arc(x + 148, y + 100, 4.5, 0, Math.PI * 2);
    g.fill();

    // Central spruce soundboard blank
    g.save();
    g.translate(640, y + 40);
    g.rotate(-0.02);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(g, -108, -26, 220, 56, 8);
    g.fill();
    const spruce = g.createLinearGradient(-110, -28, 110, 28);
    spruce.addColorStop(0, '#e5c18d');
    spruce.addColorStop(0.5, '#d7ab71');
    spruce.addColorStop(1, '#c8955a');
    g.fillStyle = spruce;
    drawRoundedRect(g, -110, -28, 220, 56, 7);
    g.fill();
    g.strokeStyle = 'rgba(90, 56, 24, 0.36)';
    g.lineWidth = 1.4;
    g.stroke();
    g.beginPath();
    g.moveTo(-110, 0);
    g.lineTo(110, 0);
    g.stroke();
    // Soundhole pencil outline
    g.strokeStyle = 'rgba(72, 48, 26, 0.45)';
    g.setLineDash([4, 4]);
    g.beginPath();
    g.arc(-40, 0, 15, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();

    // Small hand plane (left of soundboard)
    g.save();
    g.translate(362, y + 48);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(g, -3, 3, 82, 22, 5);
    g.fill();
    g.fillStyle = '#2d3238';
    drawRoundedRect(g, 0, 0, 80, 20, 4);
    g.fill();
    g.fillStyle = '#d99b43';
    g.beginPath();
    g.arc(64, 5, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7c4829';
    drawRoundedRect(g, 12, -16, 14, 21, 5);
    g.fill();
    g.restore();

    // Brass ruler & red drafting pencil (clear of benchtop gear cluster)
    g.save();
    g.translate(744, y + 60);
    g.rotate(0.03);
    g.fillStyle = '#cf9642';
    g.fillRect(0, 0, 126, 13);
    g.fillStyle = '#472f10';
    for (let tx = 8; tx < 122; tx += 9) {
      g.fillRect(tx, 0, 1.4, tx % 18 === 0 ? 7 : 4);
    }
    g.restore();

    g.save();
    g.translate(772, y + 26);
    g.rotate(-0.14);
    g.fillStyle = '#c84536';
    g.fillRect(0, 0, 74, 5.5);
    g.fillStyle = '#e7c9a1';
    g.beginPath();
    g.moveTo(74, 0);
    g.lineTo(84, 2.75);
    g.lineTo(74, 5.5);
    g.closePath();
    g.fill();
    g.restore();

    // Scattered wood shavings
    for (const sh of state.shavings) {
      g.save();
      g.translate(sh.x, sh.y);
      g.rotate(sh.rot);
      g.strokeStyle = sh.tone;
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 1.45);
      g.stroke();
      g.restore();
    }
  }

  // ---------- Dynamic Rendering Layers ----------

  function drawGear(g, gear, time) {
    const { cx, cy, rOuter, rInner, teeth, speed, phase, fill, rim, spokeColor, spokes } = gear;
    const angle = phase + time * speed;

    g.save();
    g.translate(cx, cy);
    g.rotate(angle);

    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.arc(2, 3, rOuter - 2, 0, Math.PI * 2);
    g.fill();

    // Gear teeth silhouette
    g.fillStyle = fill;
    g.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.50;
      const a3 = a0 + step * 0.72;
      const p0x = Math.cos(a0) * rInner;
      const p0y = Math.sin(a0) * rInner;
      if (i === 0) g.moveTo(p0x, p0y);
      else g.lineTo(p0x, p0y);
      g.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
      g.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      g.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
    }
    g.closePath();
    g.fill();

    // Metallic rim highlight
    g.strokeStyle = rim;
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(0, 0, rInner - 3, 0, Math.PI * 2);
    g.stroke();

    // Cutout spokes look
    const holeR = rInner * 0.68;
    g.fillStyle = spokeColor;
    g.beginPath();
    g.arc(0, 0, holeR, 0, Math.PI * 2);
    g.fill();

    // Solid spokes
    g.strokeStyle = fill;
    g.lineWidth = Math.max(4, rInner * 0.17);
    for (let s = 0; s < spokes; s++) {
      const sa = (s * Math.PI * 2) / spokes;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(sa) * (rInner - 2), Math.sin(sa) * (rInner - 2));
      g.stroke();
    }

    // Center hub + bolt
    g.fillStyle = rim;
    g.beginPath();
    g.arc(0, 0, Math.max(6, rInner * 0.23), 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2d241c';
    g.beginPath();
    g.arc(0, 0, Math.max(3, rInner * 0.1), 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawGlassTubeLiquid(g, tube, tubeIdx, time) {
    const { x, y, w, h, fill, colorTop, colorBot, glow, phase } = tube;
    const wave = Math.sin(time * 1.9 + phase) * 3;
    const levelH = Math.max(18, Math.min(h - 14, h * fill + wave));
    const topY = y + h - levelH;

    g.save();
    // Clip to tube interior
    g.beginPath();
    g.rect(x + 2, y + 2, w - 4, h - 4);
    g.clip();

    // Soft internal glow
    const glowGrad = g.createRadialGradient(x + w / 2, topY + levelH * 0.45, 4, x + w / 2, topY + levelH * 0.45, Math.max(w, levelH * 0.8));
    glowGrad.addColorStop(0, glow);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glowGrad;
    g.fillRect(x, y, w, h);

    // Liquid column
    const liq = g.createLinearGradient(0, topY, 0, y + h);
    liq.addColorStop(0, colorTop);
    liq.addColorStop(1, colorBot);
    g.fillStyle = liq;
    g.fillRect(x + 2, topY, w - 4, levelH);

    // Bright meniscus highlight
    g.fillStyle = 'rgba(255, 255, 240, 0.45)';
    g.fillRect(x + 2, topY, w - 4, 2.5);

    // Animated rising bubbles
    g.fillStyle = 'rgba(255, 255, 245, 0.55)';
    for (const b of state.bubbles) {
      if (b.tubeIdx !== tubeIdx) continue;
      const by = y + h - 4 - b.progress * (levelH - 8);
      if (by < topY + 2) continue;
      const bx = x + w * b.rx + Math.sin(time * 3.2 + b.wobble) * 2;
      g.beginPath();
      g.arc(bx, by, b.r, 0, Math.PI * 2);
      g.fill();
    }

    // Crisp vertical glass reflection highlight
    g.fillStyle = 'rgba(255, 255, 255, 0.24)';
    g.fillRect(x + 5, y + 4, 4, h - 8);
    g.fillStyle = 'rgba(255, 255, 255, 0.10)';
    g.fillRect(x + w - 7, y + 4, 2, h - 8);
    g.restore();

    // Subtle glass border
    g.strokeStyle = 'rgba(220, 246, 250, 0.35)';
    g.lineWidth = 1;
    g.strokeRect(x, y, w, h);
  }

  function drawSunbeams(g) {
    g.save();
    const beam = g.createLinearGradient(110, 115, 580, 560);
    beam.addColorStop(0, 'rgba(255, 226, 158, 0.18)');
    beam.addColorStop(0.65, 'rgba(255, 214, 130, 0.06)');
    beam.addColorStop(1, 'rgba(255, 210, 120, 0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(88, 110);
    g.lineTo(304, 110);
    g.lineTo(620, WORLD.floorY + 20);
    g.lineTo(140, WORLD.floorY + 20);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawHypometerGauge(g, cx, cy, r, humidity, time) {
    g.save();
    // Brass bezel
    const brass = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    brass.addColorStop(0, '#f0c574');
    brass.addColorStop(0.5, '#b67d30');
    brass.addColorStop(1, '#7a511c');
    g.fillStyle = brass;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();

    // Ivory dial face
    const face = g.createRadialGradient(cx, cy - 10, 6, cx, cy, r - 7);
    face.addColorStop(0, '#fbf3e2');
    face.addColorStop(1, '#dfcca3');
    g.fillStyle = face;
    g.beginPath();
    g.arc(cx, cy, r - 7, 0, Math.PI * 2);
    g.fill();

    // Ideal range (45% - 55% RH)
    const startAngle = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;
    g.strokeStyle = 'rgba(79, 148, 86, 0.78)';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, r - 16, startAngle + sweep * 0.45, startAngle + sweep * 0.55);
    g.stroke();

    // Ticks
    for (let i = 0; i <= 20; i++) {
      const a = startAngle + sweep * (i / 20);
      const major = i % 5 === 0;
      const inner = r - (major ? 22 : 17);
      const outer = r - 10;
      g.strokeStyle = '#3b2b1e';
      g.lineWidth = major ? 2 : 1.1;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      g.stroke();
    }

    // Text
    g.fillStyle = '#3d2a18';
    g.font = '700 8.5px ui-monospace, Consolas, monospace';
    g.textAlign = 'center';
    g.fillText('HYPOMETER', cx, cy + 25);
    g.font = '600 10.5px ui-monospace, Consolas, monospace';
    g.fillText(`${humidity.toFixed(1)}%`, cx, cy + 37);

    // Glass sheen
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(cx - 10, cy - 16, r * 0.4, Math.PI * 1.05, Math.PI * 1.85);
    g.fill();

    // Needle
    const na = startAngle + sweep * (humidity / 100);
    g.strokeStyle = '#9c2d1f';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - Math.cos(na) * 9, cy - Math.sin(na) * 9);
    g.lineTo(cx + Math.cos(na) * (r - 18), cy + Math.sin(na) * (r - 18));
    g.stroke();

    // Center cap
    g.fillStyle = '#3b2919';
    g.beginPath();
    g.arc(cx, cy, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e7b865';
    g.beginPath();
    g.arc(cx, cy, 2.2, 0, Math.PI * 2);
    g.fill();

    // Breathing status LED
    const ledAlpha = 0.65 + 0.35 * Math.sin(time * 2.5);
    g.fillStyle = `rgba(111, 191, 115, ${ledAlpha.toFixed(2)})`;
    g.beginPath();
    g.arc(cx, cy - r + 13, 2.4, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawPendantLamp(g, time, isOn) {
    const anchorX = 640;
    const cordLen = 84;
    const sway = Math.sin(time * 0.85) * 0.02;

    g.save();
    g.translate(anchorX, 0);
    g.rotate(sway);

    if (isOn) {
      const cone = g.createRadialGradient(0, cordLen + 22, 12, 0, cordLen + 250, 440);
      cone.addColorStop(0, 'rgba(255, 224, 152, 0.34)');
      cone.addColorStop(0.45, 'rgba(255, 198, 112, 0.12)');
      cone.addColorStop(1, 'rgba(255, 190, 95, 0)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(-44, cordLen + 22);
      g.lineTo(44, cordLen + 22);
      g.lineTo(420, WORLD.height);
      g.lineTo(-420, WORLD.height);
      g.closePath();
      g.fill();
    }

    // Cord + brass socket
    g.strokeStyle = '#1b130e';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, cordLen);
    g.stroke();

    g.fillStyle = '#c28a38';
    g.fillRect(-10, cordLen - 8, 20, 14);

    // Industrial brass-trimmed enamel shade
    const shadeGrad = g.createLinearGradient(-52, cordLen + 4, 52, cordLen + 28);
    shadeGrad.addColorStop(0, '#2a4036');
    shadeGrad.addColorStop(0.5, '#3b5c4d');
    shadeGrad.addColorStop(1, '#1d2d26');
    g.fillStyle = shadeGrad;
    g.beginPath();
    g.moveTo(-14, cordLen + 2);
    g.lineTo(14, cordLen + 2);
    g.quadraticCurveTo(42, cordLen + 12, 54, cordLen + 27);
    g.lineTo(-54, cordLen + 27);
    g.quadraticCurveTo(-42, cordLen + 12, -14, cordLen + 2);
    g.closePath();
    g.fill();

    // Brass rim edge
    g.strokeStyle = '#d99b43';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-54, cordLen + 27);
    g.lineTo(54, cordLen + 27);
    g.stroke();

    // Edison bulb glow
    g.fillStyle = isOn ? '#fff2c2' : '#574e44';
    g.beginPath();
    g.ellipse(0, cordLen + 27, 15, 6.5, 0, 0, Math.PI * 2);
    g.fill();

    g.restore();
  }

  function drawSteamPuffs(g) {
    g.save();
    for (const p of state.steamPuffs) {
      const life = p.age / p.maxAge;
      const alpha = (1 - life) * 0.28;
      g.fillStyle = `rgba(242, 238, 226, ${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawDustMotes(g, time) {
    g.save();
    for (const m of state.motes) {
      const shimmer = 0.55 + 0.45 * Math.sin(time * 2.1 + m.phase);
      const inLight = m.x > 100 && m.x < 980;
      const alpha = m.alpha * shimmer * (state.lampOn || m.x < 500 ? (inLight ? 1 : 0.42) : 0.24);
      g.fillStyle = `rgba(255, 232, 178, ${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawLightingOverlay(g, isOn) {
    if (!isOn) {
      g.save();
      g.fillStyle = 'rgba(10, 8, 12, 0.36)';
      g.fillRect(0, 0, WORLD.width, WORLD.height);
      g.restore();
    }

    g.save();
    const vig = g.createRadialGradient(
      WORLD.width * 0.5,
      WORLD.height * 0.48,
      WORLD.width * 0.30,
      WORLD.width * 0.5,
      WORLD.height * 0.5,
      WORLD.width * 0.64
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8, 5, 3, 0.44)');
    g.fillStyle = vig;
    g.fillRect(0, 0, WORLD.width, WORLD.height);
    g.restore();
  }

  function drawHotspotTooltip(g) {
    const hs = state.hoveredHotspot;
    if (!hs || !state.pointer.inside) return;

    g.save();
    g.strokeStyle = 'rgba(242, 190, 107, 0.62)';
    g.lineWidth = 2;
    g.setLineDash([7, 5]);
    drawRoundedRect(g, hs.x, hs.y, hs.w, hs.h, 10);
    g.stroke();
    g.setLineDash([]);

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

    g.fillStyle = 'rgba(24, 16, 11, 0.94)';
    drawRoundedRect(g, bx, by, boxW, boxH, 8);
    g.fill();
    g.strokeStyle = 'rgba(217, 155, 67, 0.78)';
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
    g.strokeStyle = 'rgba(242, 190, 107, 0.78)';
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
    state.gearTime += dt * (state.steamOn ? 1.0 : 0.12);

    // Gentle humidity & pressure oscillation
    state.targetHumidity = 48.0 + Math.sin(state.time * 0.35) * 1.8 + Math.cos(state.time * 0.17) * 0.9;
    state.humidity += (state.targetHumidity - state.humidity) * Math.min(1, dt * 1.5);
    state.pressureBar = state.steamOn
      ? 2.35 + Math.sin(state.time * 0.9) * 0.18
      : 0.4 + Math.sin(state.time * 0.4) * 0.05;

    // Animate bubbles rising inside all glass tubes
    for (const b of state.bubbles) {
      b.progress += b.speed * dt;
      if (b.progress > 1) {
        b.progress -= 1;
      }
    }

    // Spawn & update steam puffs from brass exhaust nozzles
    if (state.steamOn) {
      state.steamSpawnTimer += dt;
      if (state.steamSpawnTimer >= 0.22) {
        state.steamSpawnTimer = 0;
        spawnSteamPuff(156, 320);
        spawnSteamPuff(896, 100);
      }
    }
    for (let i = state.steamPuffs.length - 1; i >= 0; i--) {
      const p = state.steamPuffs[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        state.steamPuffs.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 11 * dt;
    }

    // Drift dust motes
    for (const m of state.motes) {
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(state.time * 0.8 + m.phase) * 5) * dt;
      if (m.x > WORLD.width + 10) m.x = -10;
      if (m.y < 40) m.y = WORLD.floorY;
      if (m.y > WORLD.floorY + 18) m.y = 44;
    }

    if (statusHumidity) {
      statusHumidity.textContent = `Workshop RH: ${state.humidity.toFixed(1)}%`;
    }
    if (statusSteam) {
      statusSteam.textContent = `Pressure: ${state.pressureBar.toFixed(1)} bar`;
    }
  }

  function render() {
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // 1. Static cached workshop background (walls, pipes, wooden tables, pegboard)
    ctx.drawImage(bgCanvas, 0, 0);

    // 2. Sunlight beam across window
    drawSunbeams(ctx);

    // 3. Rotating interlocking gears (smoothly slows down when steam is off)
    for (const gear of GEARS) {
      drawGear(ctx, gear, state.gearTime);
    }

    // 4. Glass tubes liquid levels & bubbles
    GLASS_TUBES.forEach((tube, idx) => {
      drawGlassTubeLiquid(ctx, tube, idx, state.time);
    });

    // 5. Analog brass hypometer dial
    drawHypometerGauge(ctx, 640, 226, 62, state.humidity, state.time);

    // 6. Steam puffs from exhaust valves
    drawSteamPuffs(ctx);

    // 7. Hanging pendant lamp & warm cone
    drawPendantLamp(ctx, state.time, state.lampOn);

    // 8. Atmospheric dust motes & vignette
    drawDustMotes(ctx, state.time);
    drawLightingOverlay(ctx, state.lampOn);

    // 9. Inspection hover tooltip
    drawHotspotTooltip(ctx);

    // 10. Corner scene stamp
    ctx.save();
    ctx.fillStyle = 'rgba(243, 232, 212, 0.56)';
    ctx.font = '600 11.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('L1 · STEAMPUNK WORKSHOP · TABLES · PIPES · GEARS · GLASS TUBES', 20, WORLD.height - 15);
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
    if (toggleSteamBtn) {
      toggleSteamBtn.textContent = state.steamOn ? 'Steam: On' : 'Steam: Off';
      toggleSteamBtn.setAttribute('aria-pressed', String(state.steamOn));
    }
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

  function toggleSteam() {
    state.steamOn = !state.steamOn;
    syncHud();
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
    state.gearTime = 0;
    state.humidity = 48.0;
    state.pressureBar = 2.4;
    state.lampOn = true;
    state.steamOn = true;
    state.running = true;
    state.steamPuffs = [];
    initDustMotes();
    initBubbles();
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
    // Prefer specific stations over the wide overhead pipe strip when overlapping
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

  if (toggleSteamBtn) toggleSteamBtn.addEventListener('click', toggleSteam);
  if (toggleLampBtn) toggleLampBtn.addEventListener('click', toggleLamp);
  if (togglePauseBtn) togglePauseBtn.addEventListener('click', togglePause);
  if (resetBtn) resetBtn.addEventListener('click', resetScene);

  window.addEventListener('keydown', (event) => {
    if (event.target && ['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return;
    const key = event.key.toLowerCase();
    if (event.code === 'Space') {
      event.preventDefault();
      togglePause();
    } else if (key === 'l') {
      toggleLamp();
    } else if (key === 's') {
      toggleSteam();
    } else if (key === 'r') {
      resetScene();
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Initialize & start
  initDustMotes();
  initBubbles();
  initWoodShavings();
  buildStaticWorkshop();
  resizeCanvas();
  syncHud();

  window.LuthiyarGame = {
    world: WORLD,
    state,
    gears: GEARS,
    glassTubes: GLASS_TUBES,
    toggleSteam,
    toggleLamp,
    togglePause,
    resetScene,
  };

  requestAnimationFrame(loop);
})();
