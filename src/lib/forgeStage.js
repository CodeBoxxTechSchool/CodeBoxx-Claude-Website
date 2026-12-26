// The Forge in 3D, for /crewkit-forge-20 (src/components/forge/ForgeStage.astro, which imports
// this file only when the stage is about to scroll into view: three.js never delays the page).
// Modelled in metres from the Rev K general arrangement: a 1 m cube with 90 mm chamfers and
// twin light bars, a 600 mm console, a 2.0 x 1.5 x 0.25 m pedestal, 1.88 m overall. The
// internals (three slide-in cartridges, two UPS, six battery modules) are to scale but simplified.
import {
  AdditiveBlending,
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  Shape,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CUBE_BASE = 0.28;
const CHAMFER = 0.09;
const BAND = 0.045;

// One pose per step of the page: camera (yaw, pitch, dist, y), then how far each part is moved
// out, 0 to 1 (walls, rear panel, cartridges, console and cap, cube lift, deck, batteries).
const POSES = [
  {
    yaw: -0.62,
    pitch: 0.17,
    dist: 6.5,
    y: 0.86,
    walls: 0,
    rear: 0,
    cart: 0,
    cap: 0,
    lift: 0,
    deck: 0,
  },
  {
    yaw: -0.5,
    pitch: 0.2,
    dist: 6.7,
    y: 0.96,
    walls: 1,
    rear: 0,
    cart: 0,
    cap: 0.35,
    lift: 0,
    deck: 0,
  },
  {
    yaw: 2.5,
    pitch: 0.24,
    dist: 7,
    y: 1.0,
    walls: 0.25,
    rear: 1,
    cart: 1,
    cap: 0.8,
    lift: 0,
    deck: 0,
  },
  {
    yaw: -0.7,
    pitch: 0.46,
    dist: 7.9,
    y: 1.12,
    walls: 0,
    rear: 0,
    cart: 0,
    cap: 0,
    lift: 1,
    deck: 1,
  },
  {
    yaw: -0.62,
    pitch: 0.1,
    dist: 6.2,
    y: 0.88,
    walls: 0,
    rear: 0,
    cart: 0,
    cap: 0,
    lift: 0,
    deck: 0,
  },
];

// Machined parts get a fine rounded edge, so every outline catches the studio light.
const box = (w, h, d, material, x = 0, y = 0, z = 0) => {
  const thin = Math.min(w, h, d);
  const geometry =
    thin < 0.014
      ? new BoxGeometry(w, h, d)
      : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.005, thin / 3));
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
};

// A chamfered-corner slab, h thick, lying flat with its underside at y.
function slab(size, chamfer, h, y, material) {
  const a = size / 2;
  const b = a - chamfer;
  const shape = new Shape();
  shape.moveTo(-b, -a);
  for (const [x, z] of [
    [b, -a],
    [a, -b],
    [a, b],
    [b, a],
    [-b, a],
    [-a, b],
    [-a, -b],
  ])
    shape.lineTo(x, z);
  shape.closePath();
  const bevel = 0.005;
  const geometry = new ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.position.y = y + bevel;
  return mesh;
}

function gradientTexture(draw, w = 256, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const radial = (stops) =>
  gradientTexture((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

// A photo studio for the metal to reflect: a large softbox above, two strips at the sides.
function studio(renderer) {
  const scene = new Scene();
  scene.background = new Color(0x59656d);
  const light = (color, power, w, h, x, y, z, ry, rx = 0) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const mesh = new Mesh(new PlaneGeometry(w, h), material);
    mesh.material.side = 2;
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    scene.add(mesh);
  };
  light(0xffffff, 7, 7, 4, 0, 6, 1, 0, Math.PI / 2);
  light(0xf2fbff, 9, 0.8, 7, -6, 2, 2.5, Math.PI / 2.6);
  light(0xf2fbff, 6, 1.4, 7, 6, 2, 1, -Math.PI / 2.3);
  light(0x8fd8ff, 4, 5, 0.5, 0, 0.4, -7, 0);
  light(0xffffff, 3, 6, 1, 0, 3.4, 7.5, Math.PI);
  const pmrem = new PMREMGenerator(renderer);
  const map = pmrem.fromScene(scene, 0.03).texture;
  pmrem.dispose();
  return map;
}

export function mountForgeStage(canvas, { screens, reduced = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(26, 1, 0.1, 40);
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 6, 5);
  scene.add(key);
  const glowLight = new PointLight(0x43b4f0, 0, 6, 1.6);
  glowLight.position.set(0, 0.35, 1.4);
  scene.add(glowLight);

  // ---- Materials ----
  const metal = (color, roughness, metalness = 0.9) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  const satin = metal(0x2b3237, 0.42);
  const frame = metal(0x3a434a, 0.36);
  const deckMetal = metal(0x59646c, 0.5);
  const steel = metal(0xaeb8bf, 0.32, 1);
  const dark = metal(0x0a0d0f, 0.6, 0.6);
  const glass = metal(0x04070a, 0.09, 0.2);
  const battery = metal(0x5a656d, 0.55, 0.7);
  const copper = metal(0xc98b5e, 0.35, 1);
  const bars = new MeshBasicMaterial({ toneMapped: false });
  const halo = new MeshBasicMaterial({
    // Soft in both directions: bright along the bar, gone before the plane's edge.
    map: gradientTexture(
      (ctx, w, h) => {
        const image = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const across = Math.abs((x + 0.5) / w - 0.5) * 2;
            const along = Math.max(0, (Math.abs((y + 0.5) / h - 0.5) * 2 - 0.62) / 0.38);
            const alpha = Math.max(0, 1 - Math.hypot(across, along)) ** 2.4;
            image.data.set([60, 170, 255, alpha * 255], (y * w + x) * 4);
          }
        ctx.putImageData(image, 0, 0);
      },
      64,
      256
    ),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const loader = new TextureLoader();
  const screenMaterials = Object.fromEntries(
    Object.entries(screens).map(([name, url]) => {
      const material = new MeshBasicMaterial({ color: 0x000000, toneMapped: false });
      loader.load(url, (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        material.map = texture;
        material.needsUpdate = true;
        wake();
      });
      return [name, material];
    })
  );

  const forge = new Group();
  scene.add(forge);

  // Twin light bars on a vertical face, with their halo; the face looks along +z.
  const lightBars = (height, spread, width) => {
    const group = new Group();
    for (const x of [-spread, spread]) group.add(box(width, height, 0.006, bars, x, 0, 0.004));
    const glow = new Mesh(new PlaneGeometry(spread * 2 + 0.34, height + 0.24), halo);
    glow.position.z = 0.02;
    group.add(glow);
    return group;
  };

  // ---- Pedestal ----
  const pedestal = new Group();
  forge.add(pedestal);
  const [pw, pd, ph] = [2, 1.5, 0.205];
  const py = 0.045 + ph / 2;
  pedestal.add(box(pw, ph, 0.03, satin, 0, py, pd / 2 - 0.015));
  pedestal.add(box(pw, ph, 0.03, satin, 0, py, -pd / 2 + 0.015));
  pedestal.add(box(0.03, ph, pd, satin, pw / 2 - 0.015, py, 0));
  pedestal.add(box(0.03, ph, pd, satin, -pw / 2 + 0.015, py, 0));
  pedestal.add(box(pw - 0.04, 0.015, pd - 0.04, dark, 0, 0.055, 0));
  for (const x of [-0.94, -0.5, 0, 0.5, 0.94])
    for (const z of [-0.68, 0.68]) {
      const foot = new Mesh(new CylinderGeometry(0.03, 0.036, 0.045, 20), frame);
      foot.position.set(x, 0.0225, z);
      pedestal.add(foot);
    }
  for (const [x, z, r] of [
    [-1, 1, -0.785],
    [1, 1, 0.785],
    [1, -1, 2.356],
    [-1, -1, -2.356],
  ]) {
    const b = lightBars(0.15, 0.022, 0.012);
    b.position.set((x * pw) / 2 - x * 0.004, py, (z * pd) / 2 - z * 0.004);
    b.rotation.y = r;
    pedestal.add(b);
  }
  const deck = [];
  for (const [x, z] of [
    [-0.5, 0.375],
    [0.5, 0.375],
    [-0.5, -0.375],
    [0.5, -0.375],
  ]) {
    const tile = box(0.985, 0.02, 0.735, deckMetal, x, 0.248, z);
    tile.userData = { x, z, y: 0.248 };
    deck.push(tile);
    pedestal.add(tile);
  }
  // Per string, one UPS and three battery modules.
  const cells = [];
  for (const side of [-1, 1]) {
    const ups = box(0.44, 0.13, 0.5, steel, side * 0.26, 0.13, 0);
    ups.add(box(0.2, 0.002, 0.012, bars, 0, 0.066, 0.18));
    cells.push(ups);
    for (const z of [-0.46, 0, 0.46]) {
      const module = box(0.38, 0.13, 0.4, battery, side * 0.72, 0.13, z);
      module.add(box(0.05, 0.012, 0.05, copper, -0.1, 0.07, 0.1));
      module.add(box(0.05, 0.012, 0.05, copper, 0.1, 0.07, 0.1));
      cells.push(module);
    }
  }
  cells.forEach((c) => pedestal.add(c));

  // ---- Cube ----
  const cube = new Group();
  forge.add(cube);
  for (const x of [-0.36, 0.36])
    for (const z of [-0.36, 0.36]) cube.add(box(0.07, 0.03, 0.07, frame, x, 0.265, z));
  cube.add(slab(1, CHAMFER, BAND, CUBE_BASE, satin));
  const wallH = 1 - BAND * 2;
  const wallY = CUBE_BASE + BAND + wallH / 2;
  const flat = 1 - CHAMFER * 2;

  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const post = new Group();
    const at = 0.5 - CHAMFER / 2;
    post.position.set(x * at, wallY, z * at);
    post.rotation.y = Math.atan2(x, z);
    post.add(box(CHAMFER * Math.SQRT2, wallH, 0.02, frame, 0, 0, -0.01));
    const lit = lightBars(0.87, 0.026, 0.012);
    post.add(lit);
    cube.add(post);
  }
  // The bolted frame that shows once the walls come off.
  for (const x of [-0.4, 0.4])
    for (const z of [-0.4, 0.4]) cube.add(box(0.035, wallH, 0.035, frame, x, wallY, z));

  const wall = (rotation, material) => {
    const pivot = new Group();
    pivot.rotation.y = rotation;
    const panel = new Group();
    panel.position.set(0, wallY, 0.49);
    panel.add(box(flat, wallH, 0.02, satin));
    if (material) {
      panel.add(box(0.77, 0.465, 0.012, glass, 0, 0.045, 0.008));
      const screen = new Mesh(new PlaneGeometry(0.708, 0.398), material);
      screen.position.set(0, 0.045, 0.0155);
      panel.add(screen);
    } else {
      // Rear: front-to-rear air leaves through a vented panel.
      for (let i = 0; i < 13; i++)
        panel.add(box(0.6, 0.008, 0.012, dark, 0, -0.3 + i * 0.05, 0.008));
    }
    pivot.add(panel);
    cube.add(pivot);
    return panel;
  };
  const walls = [
    wall(0, screenMaterials.front),
    wall(-Math.PI / 2, screenMaterials.left),
    wall(Math.PI / 2, screenMaterials.right),
  ];
  const rear = wall(Math.PI, null);

  // 19-inch column: a service shelf and three slide-in cartridges, reached from the rear.
  for (const x of [-0.25, 0.25])
    for (const z of [-0.3, 0.3]) cube.add(box(0.025, wallH - 0.04, 0.025, steel, x, wallY, z));
  cube.add(box(0.48, 0.012, 0.6, steel, 0, CUBE_BASE + 0.11, 0));
  const cartridges = [0, 1, 2].map((i) => {
    const c = new Group();
    c.position.y = CUBE_BASE + 0.26 + i * 0.255;
    c.add(box(0.445, 0.2, 0.58, i === 2 ? frame : steel));
    c.add(box(0.482, 0.21, 0.012, i === 2 ? satin : metal(0xd4dbe0, 0.3, 1), 0, 0, -0.295));
    for (const x of [-0.13, 0, 0.13]) {
      const fan = new Mesh(new CylinderGeometry(0.052, 0.052, 0.012, 36), dark);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(x, 0.015, -0.303);
      const hub = new Mesh(new CylinderGeometry(0.018, 0.018, 0.016, 24), steel);
      hub.rotation.x = Math.PI / 2;
      hub.position.copy(fan.position);
      c.add(fan, hub);
    }
    for (const x of [-0.215, 0.215]) c.add(box(0.014, 0.12, 0.035, dark, x, 0, -0.315));
    c.add(box(0.26, 0.007, 0.004, bars, 0, -0.078, -0.303));
    cube.add(c);
    return c;
  });

  // ---- Cap and console: the wedge of the side elevation, 620 mm wide ----
  const cap = new Group();
  cube.add(cap);
  cap.add(slab(1, CHAMFER, BAND, CUBE_BASE + 1 - BAND, satin));
  const profile = [
    [0.46, 0],
    [0.182, 0.27],
    [0, 0.6],
    [-0.043, 0.6],
    [-0.06, 0],
  ];
  const side = new Shape();
  profile.forEach(([z, y], i) => (i ? side.lineTo(z, y) : side.moveTo(z, y)));
  side.closePath();
  const wedge = new Mesh(
    new ExtrudeGeometry(side, { depth: 0.62, bevelEnabled: false }).rotateY(-Math.PI / 2),
    satin
  );
  wedge.position.set(0.31, CUBE_BASE + 1, 0);
  cap.add(wedge);
  const slope = ([z1, y1], [z2, y2], material) => {
    const panel = new Group();
    panel.position.set(0, CUBE_BASE + 1 + (y1 + y2) / 2, (z1 + z2) / 2);
    panel.rotation.x = -Math.atan2(z1 - z2, y2 - y1);
    panel.add(box(0.6, 0.355, 0.014, glass, 0, 0, 0.004));
    const screen = new Mesh(new PlaneGeometry(0.527, 0.297), material);
    screen.position.z = 0.0125;
    panel.add(screen);
    cap.add(panel);
  };
  slope(profile[0], profile[1], screenMaterials.lower);
  slope(profile[1], profile[2], screenMaterials.upper);
  cap.add(box(0.1, 0.03, 0.05, dark, 0, CUBE_BASE + 1.615, -0.02));

  // ---- Floor: a soft contact shadow by day, the light bars' pool of light by night ----
  const floor = (w, d, texture, blending) => {
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    if (blending) material.blending = blending;
    material.toneMapped = false;
    const mesh = new Mesh(new PlaneGeometry(w, d), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.001;
    forge.add(mesh);
    return material;
  };
  const shadow = floor(
    3.5,
    2.9,
    radial([
      [0, 'rgba(6,20,28,0.8)'],
      [0.55, 'rgba(6,20,28,0.5)'],
      [1, 'rgba(6,20,28,0)'],
    ])
  );
  const pool = floor(
    5.4,
    4.6,
    radial([
      [0, 'rgba(60,180,255,0.75)'],
      [0.45, 'rgba(20,110,210,0.4)'],
      [1, 'rgba(0,30,80,0)'],
    ]),
    AdditiveBlending
  );

  // ---- State ----
  const now = { ...POSES[0], night: 0, screen: 1, turnX: 0, turnY: 0 };
  const goal = { ...now };
  const barDay = new Color(0xbfe6fa);
  const barNight = new Color(0xd6f4ff);
  let visible = false;
  let raf = 0;
  let last = 0;
  let clock = 0;

  function apply() {
    const { night } = now;
    walls.forEach((panel) => (panel.position.z = 0.49 + now.walls * 0.34));
    rear.position.z = 0.49 + now.rear * 0.7;
    rear.position.x = now.rear * 2.4;
    rear.rotation.y = now.rear * -0.5;
    cartridges.forEach((c, i) => (c.position.z = -now.cart * (0.3 + i * 0.16)));
    cap.position.y = now.cap * 0.42;
    cube.position.y = now.lift * 0.78;
    deck.forEach((tile) => {
      const { x, y, z } = tile.userData;
      tile.position.set(x * (1 + now.deck * 0.55), y + now.deck * 0.2, z * (1 + now.deck * 0.55));
    });
    cells.forEach((c, i) => (c.position.y = 0.13 + now.deck * (0.06 + (i % 4) * 0.012)));

    bars.color.copy(barDay).lerp(barNight, night);
    halo.opacity = 0.1 + night * 0.9;
    scene.environmentIntensity = 1.45 - night * 1.23;
    key.intensity = 2.6 * (1 - night * 0.95);
    glowLight.intensity = night * 5;
    shadow.opacity = 0.9 - night * 0.5;
    pool.opacity = night * 0.85;
    for (const material of Object.values(screenMaterials))
      if (material.map) material.color.setScalar(0.85 + night * 0.35);

    const sway = reduced ? 0 : Math.sin(clock * 0.35) * 0.07;
    const yaw = now.yaw + now.turnX + sway;
    const pitch = Math.min(1.1, Math.max(0.03, now.pitch + now.turnY));
    // Narrow stages step back so the pedestal always fits.
    const dist = now.dist * Math.max(1, 1.02 / Math.min(camera.aspect, 1.02));
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      now.y + Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(0, now.y, 0);
  }

  function frameTick(time) {
    raf = 0;
    const dt = Math.min(0.05, (time - (last || time)) / 1000);
    last = time;
    clock += dt;
    const ease = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    let moving = !reduced;
    for (const k of Object.keys(goal)) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0005) moving = true;
      now[k] += d * (k.startsWith('turn') ? Math.min(1, ease * 2.4) : ease);
    }
    apply();
    renderer.render(scene, camera);
    if (visible && moving) raf = requestAnimationFrame(frameTick);
  }
  function wake() {
    if (raf || !visible) return;
    last = 0;
    raf = requestAnimationFrame(frameTick);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(canvas);

  // Drag to turn. Vertical swipes keep scrolling the page (touch-action: pan-y in the styles).
  let from = null;
  canvas.addEventListener('pointerdown', (e) => {
    from = { x: e.clientX, y: e.clientY, tx: goal.turnX, ty: goal.turnY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!from) return;
    goal.turnX = from.tx - (e.clientX - from.x) * 0.008;
    goal.turnY = from.ty + (e.clientY - from.y) * 0.004;
    wake();
  });
  for (const type of ['pointerup', 'pointercancel'])
    canvas.addEventListener(type, () => {
      from = null;
    });

  resize();
  return {
    setStep(i) {
      Object.assign(goal, POSES[i]);
      // Back to the step's own angle, by the shortest way round.
      const turns = Math.round(goal.turnX / (Math.PI * 2)) * Math.PI * 2;
      now.turnX -= turns;
      goal.turnX = 0;
      goal.turnY = 0;
      wake();
    },
    setNight(on) {
      goal.night = on ? 1 : 0;
      wake();
    },
  };
}
