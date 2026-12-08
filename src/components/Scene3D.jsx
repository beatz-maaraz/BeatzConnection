import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Scroll keyframes: [camX,camY,camZ, lookX,lookY,lookZ, phoneRotY, pcRotY, relay, flow, pair, spread]
const K = [
  [0, 0.55, 11.4, 0, 1.35, 0, 0.34, -0.28, 0, 1, 0, 1],
  [-2.6, 0.1, 5.4, -2.55, -0.05, 0, 0.14, -0.45, 0, 0, 1, 1],
  [0, 1.05, 9.6, 0, 0.05, 0, 0.25, -0.25, 0, 1, 0, 1],
  [0, 2.45, 10.6, 0, 1.05, -0.45, 0.3, -0.3, 1, 1, 0, 1],
  [2.5, 0.5, 5.8, 2.5, 0.25, 0, 0.72, -0.08, 0, 1, 0, 1],
  [0, 0.5, 7.8, 0, 0.05, 0, 0.16, -0.16, 0, 1, 0, 0.82],
  [-1.2, 0.4, 8.6, -1.2, 0.05, 0, 0.48, -0.15, 0, 1, 0, 1],
  [0, 3.0, 12.2, 0, 0.1, 0, 1.05, -1.05, 0, 0, 0, 1.15],
  [0, 0.35, 9.0, 0, 0.05, 0, 0.2, -0.2, 0, 1, 0, 0.65],
];

const rr = (x, a, b, w, h, r) => {
  x.beginPath();
  if (typeof x.roundRect === 'function') {
    x.roundRect(a, b, w, h, r);
  } else {
    x.rect(a, b, w, h);
  }
};

const rrShape = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

const slab = (w, h, r, d, bv, mat) => {
  const g = new THREE.ExtrudeGeometry(rrShape(w, h, r), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.translate(0, 0, -d / 2);
  return new THREE.Mesh(g, mat);
};

const face = (w, h, r, mat, z) => {
  const g = new THREE.ShapeGeometry(rrShape(w, h, r), 8);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  }
  uv.needsUpdate = true;
  const m = new THREE.Mesh(g, mat);
  m.position.z = z;
  return m;
};

const mkTex = (w, h, opts = {}) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.dynamic) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
  } else {
    t.anisotropy = 4;
  }
  return { x: c.getContext('2d'), t, canvas: c };
};

const makeOffscreen = (w, h, drawFn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx);
  return c;
};

const makeRadialTexture = (size, stops) => {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  stops.forEach(([offset, color]) => g.addColorStop(offset, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
};

const QR_GRID = [
  [1, 1, 1, 0, 1, 0, 1, 1, 1],
  [1, 0, 1, 0, 0, 1, 1, 0, 1],
  [1, 1, 1, 0, 1, 0, 1, 1, 1],
  [0, 0, 0, 1, 0, 1, 0, 0, 0],
  [1, 0, 1, 1, 1, 0, 1, 0, 1],
  [0, 1, 0, 0, 1, 1, 0, 1, 0],
  [1, 1, 1, 0, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 0, 1, 0],
  [1, 1, 1, 0, 1, 1, 1, 0, 1],
];

const fu = (t) => 0.5 + 0.4 * Math.sin(t * 1.25);
const fv = (t) => 0.5 + 0.38 * Math.sin(t * 1.85 + 1.1);

export default function Scene3D({ isVisible, onScrollUpdate }) {
  const canvasRef = useRef(null);
  const isVisibleRef = useRef(isVisible);
  const onScrollUpdateRef = useRef(onScrollUpdate);
  const renderPausedRef = useRef(!isVisible);
  const resumeLoopRef = useRef(null);

  useEffect(() => {
    isVisibleRef.current = isVisible;
    if (isVisible) {
      renderPausedRef.current = false;
      if (resumeLoopRef.current) resumeLoopRef.current();
    } else {
      const timer = setTimeout(() => {
        renderPausedRef.current = true;
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  useEffect(() => {
    onScrollUpdateRef.current = onScrollUpdate;
  }, [onScrollUpdate]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    let animId = null;
    const cur = K[0].slice();
    const tgt = K[0].slice();
    let mx = 0;
    let my = 0;
    let mode = 'lan';

    let isMobile = window.innerWidth < 760;
    let isPortrait = window.innerWidth < window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      canvas: cv,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });

    // Detect software WebGL rasterizers (e.g. SwiftShader/llvmpipe) to prevent main-thread blocking
    let isSoftwareWebGL = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareWebGL = /swiftshader|llvmpipe|software|mesa offscreen/i.test(gpuName);
      }
    } catch {
      // Ignore extension errors
    }

    renderer.setPixelRatio(
      isSoftwareWebGL ? 0.75 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(isPortrait ? 42 : 35, 1, 0.1, 65);

    // Lightweight studio 3-point lighting (avoids expensive PMREM shader compilation)
    const hemiLight = new THREE.HemisphereLight(0xe6efff, 0x101724, 1.2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.65);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88bcff, 1.4);
    rimLight.position.set(-5.5, 3, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffcf8b, 0.75);
    fillLight.position.set(-4, -1, 4);
    scene.add(fillLight);

    const PT = mkTex(512, 1024, { srgb: true, dynamic: true });
    const MT = mkTex(1024, 640, { srgb: true, dynamic: true });

    // Hardware PBR materials (MeshStandardMaterial for 3x faster fragment shading)
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0xa6b0bf,
      metalness: 0.78,
      roughness: 0.24,
    });
    const aluMat = new THREE.MeshStandardMaterial({
      color: 0xcbd2dc,
      metalness: 0.76,
      roughness: 0.24,
    });
    const darkAnodized = new THREE.MeshStandardMaterial({
      color: 0x141b28,
      roughness: 0.28,
      metalness: 0.55,
    });
    const backGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1a2230,
      roughness: 0.18,
      metalness: 0.3,
    });
    const bezelBlack = new THREE.MeshStandardMaterial({
      color: 0x06080b,
      roughness: 0.18,
      metalness: 0.12,
    });
    const lensRingMat = new THREE.MeshStandardMaterial({
      color: 0x555e6e,
      metalness: 0.82,
      roughness: 0.2,
    });
    const lensGlassMat = new THREE.MeshStandardMaterial({
      color: 0x0c1a30,
      metalness: 0.25,
      roughness: 0.08,
      emissive: 0x102848,
      emissiveIntensity: 0.5,
    });

    const phoneScreenMat = new THREE.MeshStandardMaterial({
      map: PT.t,
      emissiveMap: PT.t,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.94,
      roughness: 0.2,
      metalness: 0.05,
    });

    const pcScreenMat = new THREE.MeshStandardMaterial({
      map: MT.t,
      emissiveMap: MT.t,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.94,
      roughness: 0.22,
      metalness: 0.05,
    });

    // ========================
    // 1. SMARTPHONE 3D MODEL
    // ========================
    const phone = new THREE.Group();
    phone.add(slab(1.12, 2.32, 0.24, 0.09, 0.036, titaniumMat));
    phone.add(face(1.1, 2.3, 0.21, bezelBlack, 0.082));
    phone.add(face(1.03, 2.21, 0.17, phoneScreenMat, 0.085));

    const island = face(0.32, 0.085, 0.042, bezelBlack, 0.088);
    island.position.set(0, 0.97, 0);
    phone.add(island);
    const frontCam = new THREE.Mesh(new THREE.CircleGeometry(0.022, 20), lensGlassMat);
    frontCam.position.set(0.09, 0.97, 0.09);
    phone.add(frontCam);

    [
      [0.6, 0.35, 0.26],
      [-0.6, 0.56, 0.18],
      [-0.6, 0.28, 0.18],
    ].forEach(([x, y, h]) => {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.028, h, 0.042), titaniumMat);
      btn.position.set(x, y, 0);
      phone.add(btn);
    });

    const rearGlass = face(1.06, 2.24, 0.2, backGlassMat, -0.082);
    rearGlass.rotation.y = Math.PI;
    phone.add(rearGlass);

    const camBump = slab(0.46, 0.48, 0.1, 0.03, 0.015, darkAnodized);
    camBump.position.set(0.24, 0.76, -0.095);
    phone.add(camBump);

    [
      [0.34, 0.87],
      [0.34, 0.65],
      [0.14, 0.76],
    ].forEach(([lx, ly]) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.026, 20), lensRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, ly, -0.115);
      phone.add(ring);

      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.056, 18), lensGlassMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, ly, -0.129);
      phone.add(glass);
    });

    const flash = new THREE.Mesh(
      new THREE.CircleGeometry(0.025, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
    );
    flash.rotation.y = Math.PI;
    flash.position.set(0.14, 0.89, -0.112);
    phone.add(flash);

    // ========================
    // 2. WINDOWS PC DESK SETUP
    // ========================
    const pc = new THREE.Group();

    pc.add(slab(3.42, 2.08, 0.09, 0.055, 0.022, darkAnodized));
    pc.add(face(3.38, 2.04, 0.07, bezelBlack, 0.051));
    pc.add(face(3.26, 1.94, 0.035, pcScreenMat, 0.054));

    const rearPlate = slab(1.2, 0.75, 0.06, 0.02, 0.01, aluMat);
    rearPlate.position.set(0, -0.05, -0.052);
    pc.add(rearPlate);

    const biasLight = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.035, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.75 })
    );
    biasLight.position.set(0, 0.45, -0.055);
    pc.add(biasLight);

    const neck = slab(0.26, 0.95, 0.04, 0.05, 0.015, aluMat);
    neck.position.set(0, -1.46, -0.08);
    neck.rotation.x = 0.08;
    pc.add(neck);

    const standBase = slab(1.35, 0.88, 0.14, 0.03, 0.012, aluMat);
    standBase.rotation.x = -Math.PI / 2;
    standBase.position.set(0, -1.94, 0.05);
    pc.add(standBase);

    const deskMatMaterial = new THREE.MeshStandardMaterial({
      color: 0x10151e,
      roughness: 0.88,
      metalness: 0.08,
    });
    const deskMat = slab(3.4, 1.15, 0.08, 0.014, 0.006, deskMatMaterial);
    deskMat.rotation.x = -Math.PI / 2;
    deskMat.position.set(0.25, -1.965, 1.25);
    pc.add(deskMat);

    const kbTex = mkTex(1024, 340, { srgb: true });
    const kCtx = kbTex.x;
    kCtx.fillStyle = '#1b1e24';
    kCtx.fillRect(0, 0, 1024, 340);
    for (let r = 0; r < 5; r++) {
      const n = r === 4 ? 7 : 14 - (r % 2);
      for (let c = 0; c < n; c++) {
        let w = 62;
        let x0 = 26 + c * 70 + (r % 2) * 18;
        if (r === 4) {
          if (c === 3) {
            w = 340;
            x0 = 290;
          } else if (c > 3) {
            x0 = 646 + (c - 4) * 86;
            w = 74;
          } else {
            x0 = 26 + c * 86;
            w = 74;
          }
        }
        kCtx.fillStyle = '#0f1116';
        rr(kCtx, x0, 22 + r * 60, w, 50, 8);
        kCtx.fill();

        kCtx.fillStyle = r === 0 && c === 0 ? '#ffb547' : '#2f343f';
        rr(kCtx, x0 + 3, 24 + r * 60, w - 6, 42, 6);
        kCtx.fill();

        kCtx.fillStyle = 'rgba(255,255,255,0.08)';
        rr(kCtx, x0 + 5, 25 + r * 60, w - 10, 10, 4);
        kCtx.fill();
      }
    }
    kbTex.t.needsUpdate = true;

    const kb = new THREE.Group();
    const kbBody = slab(2.14, 0.72, 0.05, 0.042, 0.014, darkAnodized);
    kbBody.rotation.x = -Math.PI / 2;
    kb.add(kbBody);

    const kbTop = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 0.64),
      new THREE.MeshStandardMaterial({ map: kbTex.t, roughness: 0.45, metalness: 0.2 })
    );
    kbTop.rotation.x = -Math.PI / 2;
    kbTop.position.y = 0.038;
    kb.add(kbTop);

    const kbGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.012, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.55 })
    );
    kbGlow.position.set(0, -0.015, 0.365);
    kb.add(kbGlow);

    kb.position.set(-0.22, -1.93, 1.25);
    kb.rotation.x = 0.06;
    pc.add(kb);

    const mouse = new THREE.Group();
    const mouseShell = slab(0.28, 0.48, 0.13, 0.075, 0.032, darkAnodized);
    mouseShell.rotation.x = -Math.PI / 2;
    mouse.add(mouseShell);
    const scrollWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.04, 16),
      new THREE.MeshBasicMaterial({ color: 0xffb547 })
    );
    scrollWheel.rotation.z = Math.PI / 2;
    scrollWheel.position.set(0, 0.065, -0.11);
    mouse.add(scrollWheel);
    pc.add(mouse);

    // ========================
    // 3. CLOUD RELAY CORE
    // ========================
    const relay = new THREE.Group();
    relay.position.set(0, 2.42, -1.05);

    const relayInner = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffc66d, transparent: true, opacity: 0.9 })
    );
    relay.add(relayInner);

    const relayShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.58, 1),
      new THREE.MeshBasicMaterial({
        color: 0xffb547,
        wireframe: true,
        transparent: true,
        opacity: 0.65,
      })
    );
    relay.add(relayShell);

    const relayRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.012, 8, 56),
      new THREE.MeshBasicMaterial({ color: 0x7ec0ff, transparent: true, opacity: 0.55 })
    );
    relayRingA.rotation.x = Math.PI / 3;
    relay.add(relayRingA);

    const relayRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.009, 8, 56),
      new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.35 })
    );
    relayRingB.rotation.y = Math.PI / 4;
    relay.add(relayRingB);

    scene.add(phone, pc, relay);

    // ========================
    // 4. STUDIO STAGE & SHADOWS
    // ========================
    const stage = new THREE.Group();
    scene.add(stage);

    const floorAlpha = makeRadialTexture(512, [
      [0, '#ffffff'],
      [0.45, '#b8b8b8'],
      [0.8, '#282828'],
      [1, '#000000'],
    ]);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b111c,
      metalness: 0.78,
      roughness: 0.26,
      transparent: true,
      opacity: 0.94,
      alphaMap: floorAlpha,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.02;
    stage.add(floor);

    const shadowTex = makeRadialTexture(256, [
      [0, 'rgba(0,0,0,0.65)'],
      [0.55, 'rgba(0,0,0,0.28)'],
      [1, 'rgba(0,0,0,0)'],
    ]);
    const pcShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 3.0),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    pcShadow.rotation.x = -Math.PI / 2;
    pcShadow.position.set(0.15, -1.98, 0.75);
    pc.add(pcShadow);

    const phoneGlowTex = makeRadialTexture(256, [
      [0, 'rgba(255,181,71,0.22)'],
      [0.5, 'rgba(255,181,71,0.06)'],
      [1, 'rgba(255,181,71,0)'],
    ]);
    const phoneFloorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({ map: phoneGlowTex, transparent: true, depthWrite: false })
    );
    phoneFloorGlow.rotation.x = -Math.PI / 2;
    phoneFloorGlow.position.set(-3.5, -1.99, 0);
    stage.add(phoneFloorGlow);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb547, transparent: true, opacity: 0.22 });
    const ringMatCool = new THREE.MeshBasicMaterial({ color: 0x6da9e8, transparent: true, opacity: 0.16 });
    [3.4, 4.7, 6.2].forEach((r, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.008, 6, 96),
        i === 1 ? ringMatCool : ringMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -2.0 + i * 0.006;
      stage.add(ring);
    });

    const amberPoint = new THREE.PointLight(0xffb45c, 2.2, 18, 2);
    amberPoint.position.set(-4.2, 2.8, 4.2);
    scene.add(amberPoint);

    const bluePoint = new THREE.PointLight(0x548ed0, 1.8, 20, 2);
    bluePoint.position.set(4.5, 1.4, -4.2);
    scene.add(bluePoint);

    const particleTex = makeRadialTexture(64, [
      [0, 'rgba(255,226,178,1)'],
      [0.45, 'rgba(255,214,154,0.45)'],
      [1, 'rgba(255,214,154,0)'],
    ]);
    const particleCount = window.innerWidth < 700 ? 70 : 130;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSeeds = [];
    for (let i = 0; i < particleCount; i++) {
      const radius = 3.8 + Math.random() * 10;
      const angle = Math.random() * Math.PI * 2;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = (Math.random() - 0.15) * 7.5;
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius - 2;
      particleSeeds.push({ phase: Math.random() * Math.PI * 2, speed: 0.25 + Math.random() * 0.55 });
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      map: particleTex,
      color: 0xffdfad,
      size: 0.085,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.012, 6, 120),
      new THREE.MeshBasicMaterial({ color: 0x8bbcff, transparent: true, opacity: 0.18 })
    );
    halo.position.set(0, 1.0, -2.3);
    scene.add(halo);

    const glowTex = makeRadialTexture(256, [
      [0, 'rgba(255,181,71,.24)'],
      [0.42, 'rgba(65,113,174,.11)'],
      [1, 'rgba(5,8,14,0)'],
    ]);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })
    );
    glow.position.set(0, 1, -4.8);
    scene.add(glow);

    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x182333,
      metalness: 0.55,
      roughness: 0.14,
      transparent: true,
      opacity: 0.92,
    });
    const nodes = [];
    [
      [-2.9, 1.45, 0.25],
      [3.0, 1.95, -0.45],
      [0, 3.15, -1.6],
    ].forEach((p, i) => {
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), nodeMat.clone());
      node.position.set(p[0], p[1], p[2]);
      node.material.emissive = new THREE.Color(i === 1 ? 0x143662 : 0x452608);
      node.material.emissiveIntensity = 0.55;
      scene.add(node);
      nodes.push(node);
    });

    // ========================
    // 5. CACHED CURVED 3D BEAM
    // ========================
    const A = new THREE.Vector3(-3.3, 0.1, 0.2);
    const B = new THREE.Vector3(3.1, 0.42, 0.2);
    const midArc = new THREE.Vector3(0, 1.0, 0.85);
    const Rl = relay.position;

    let curve = new THREE.QuadraticBezierCurve3(A.clone(), midArc.clone(), B.clone());
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffb547,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffb547,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const beamMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.014, 6, false), beamMat);
    const beamGlowMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.048, 6, false), beamGlowMat);
    scene.add(beamMesh, beamGlowMesh);

    let lastBeamMode = '';
    let lastBeamSp = -999;

    const syncBeamIfNeeded = (m, spreadVal) => {
      if (m === lastBeamMode && Math.abs(spreadVal - lastBeamSp) < 0.004) return;
      lastBeamMode = m;
      lastBeamSp = spreadVal;

      A.set(-3.45 * spreadVal + 0.15, 0.1, 0.2);
      B.set(3.35 * spreadVal - 0.25, 0.42, 0.2);

      if (m === 'lan') {
        midArc.set((A.x + B.x) * 0.5, 0.65 * spreadVal + 0.35, 0.85);
        curve = new THREE.QuadraticBezierCurve3(A.clone(), midArc.clone(), B.clone());
      } else {
        curve = new THREE.CatmullRomCurve3([A.clone(), Rl.clone(), B.clone()]);
      }

      beamMesh.geometry.dispose();
      beamGlowMesh.geometry.dispose();
      beamMesh.geometry = new THREE.TubeGeometry(curve, 28, 0.014, 6, false);
      beamGlowMesh.geometry = new THREE.TubeGeometry(curve, 28, 0.048, 6, false);
    };

    const packetGeo = new THREE.CapsuleGeometry(0.026, 0.12, 4, 8);
    packetGeo.rotateX(Math.PI / 2);
    const dots = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        packetGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffe8bd,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      scene.add(m);
      dots.push(m);
    }

    // ========================
    // 6. CACHED HIGH-RES UIs
    // ========================
    const buildPhoneStatic = (m) =>
      makeOffscreen(512, 1024, (x) => {
        const bgGrad = x.createLinearGradient(0, 0, 0, 1024);
        bgGrad.addColorStop(0, '#171b24');
        bgGrad.addColorStop(1, '#0e1118');
        x.fillStyle = bgGrad;
        x.fillRect(0, 0, 512, 1024);

        x.fillStyle = '#d8dee9';
        x.font = '600 24px system-ui, sans-serif';
        x.fillText('9:41', 38, 48);

        x.strokeStyle = 'rgba(255,255,255,0.45)';
        x.lineWidth = 2.5;
        rr(x, 428, 30, 44, 22, 6);
        x.stroke();
        x.fillStyle = '#8ce7b0';
        rr(x, 432, 34, 34, 14, 3);
        x.fill();

        x.fillStyle = '#f5f7fb';
        x.font = '700 34px system-ui, sans-serif';
        x.fillText('Beatz Connect', 34, 118);

        x.fillStyle = m === 'lan' ? 'rgba(140,231,176,0.16)' : 'rgba(255,181,71,0.18)';
        rr(x, 34, 136, 200, 38, 19);
        x.fill();
        x.fillStyle = m === 'lan' ? '#8ce7b0' : '#ffb547';
        x.font = '600 20px system-ui, sans-serif';
        x.fillText(m === 'lan' ? '● Direct Wi-Fi · 2ms' : '● Cloud Relay · 18ms', 50, 162);

        // Touchpad background
        x.fillStyle = '#1d2330';
        rr(x, 28, 200, 456, 560, 32);
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.08)';
        x.lineWidth = 2;
        x.stroke();

        // Dot grid (baked once!)
        x.fillStyle = 'rgba(255,255,255,0.06)';
        for (let gx = 68; gx <= 444; gx += 42) {
          for (let gy = 240; gy <= 720; gy += 42) {
            x.beginPath();
            x.arc(gx, gy, 2.2, 0, Math.PI * 2);
            x.fill();
          }
        }

        // Media controls dock
        x.fillStyle = '#1b202b';
        rr(x, 28, 788, 456, 150, 28);
        x.fill();

        x.fillStyle = '#2a3140';
        rr(x, 48, 816, 120, 94, 22);
        x.fill();
        x.fillStyle = '#d8dee9';
        x.beginPath();
        x.moveTo(122, 845);
        x.lineTo(94, 863);
        x.lineTo(122, 881);
        x.closePath();
        x.fill();

        x.fillStyle = '#ffb547';
        rr(x, 196, 816, 120, 94, 22);
        x.fill();
        x.fillStyle = '#17100a';
        x.fillRect(240, 845, 11, 36);
        x.fillRect(261, 845, 11, 36);

        x.fillStyle = '#2a3140';
        rr(x, 344, 816, 120, 94, 22);
        x.fill();
        x.fillStyle = '#d8dee9';
        x.beginPath();
        x.moveTo(390, 845);
        x.lineTo(418, 863);
        x.lineTo(390, 881);
        x.closePath();
        x.fill();
      });

    const phoneStaticLan = buildPhoneStatic('lan');
    const phoneStaticWan = buildPhoneStatic('wan');

    const phonePairLayer = makeOffscreen(512, 1024, (x) => {
      x.fillStyle = '#171c27';
      rr(x, 28, 200, 456, 620, 32);
      x.fill();

      x.fillStyle = '#ffffff';
      rr(x, 146, 240, 220, 220, 20);
      x.fill();
      x.fillStyle = '#0f131a';
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (QR_GRID[r][c]) {
            x.fillRect(166 + c * 20, 260 + r * 20, 17, 17);
          }
        }
      }

      x.fillStyle = '#9ba6b6';
      x.font = '600 24px system-ui, sans-serif';
      x.fillText('Enter pairing code', 148, 520);

      x.fillStyle = '#ffb547';
      x.font = '800 68px system-ui, sans-serif';
      x.fillText('482 913', 112, 608);

      x.fillStyle = '#ffb547';
      rr(x, 64, 670, 384, 88, 24);
      x.fill();
      x.fillStyle = '#17100a';
      x.font = '700 30px system-ui, sans-serif';
      x.fillText('Connect to PC', 152, 725);
    });

    const buildPCStatic = (m) =>
      makeOffscreen(1024, 640, (x) => {
        const bg = x.createLinearGradient(0, 0, 1024, 640);
        bg.addColorStop(0, '#1a2346');
        bg.addColorStop(0.55, '#11253a');
        bg.addColorStop(1, '#0d1828');
        x.fillStyle = bg;
        x.fillRect(0, 0, 1024, 640);

        const wg = x.createRadialGradient(780, 160, 20, 780, 160, 380);
        wg.addColorStop(0, 'rgba(255,181,71,0.18)');
        wg.addColorStop(1, 'rgba(255,181,71,0)');
        x.fillStyle = wg;
        x.fillRect(0, 0, 1024, 640);

        x.fillStyle = 'rgba(18, 22, 31, 0.94)';
        rr(x, 110, 70, 804, 440, 22);
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.12)';
        x.lineWidth = 2;
        x.stroke();

        x.fillStyle = '#1a202c';
        rr(x, 110, 70, 260, 440, 22);
        x.fill();
        x.fillRect(340, 70, 30, 440);

        x.fillStyle = '#f5f7fb';
        x.font = '700 28px system-ui, sans-serif';
        x.fillText('Pixel 9 Pro', 142, 130);

        x.fillStyle = '#8ce7b0';
        x.font = '600 21px system-ui, sans-serif';
        x.fillText('● Connected', 142, 168);

        x.fillStyle = '#9ba6b6';
        x.font = '500 20px system-ui, sans-serif';
        x.fillText(m === 'lan' ? 'Local Wi-Fi · 2 ms' : 'Cloud Relay · 18 ms', 142, 208);
        x.fillText('Battery · 94%', 142, 246);

        x.fillStyle = '#252c3b';
        rr(x, 142, 284, 196, 176, 18);
        x.fill();
        x.fillStyle = '#ffb547';
        x.font = '700 22px system-ui, sans-serif';
        x.fillText('Touchpad Active', 160, 336);
        x.fillStyle = '#9ba6b6';
        x.font = '500 18px system-ui, sans-serif';
        x.fillText('120 Hz input stream', 160, 372);

        x.fillStyle = '#f5f7fb';
        x.font = '700 26px system-ui, sans-serif';
        x.fillText('Pointer speed', 410, 132);
        x.fillStyle = '#ffb547';
        x.fillText('2.2×', 804, 132);

        x.fillStyle = '#2c3444';
        rr(x, 410, 156, 450, 14, 7);
        x.fill();
        x.fillStyle = '#ffb547';
        rr(x, 410, 156, 235, 14, 7);
        x.fill();
        x.fillStyle = '#ffffff';
        x.beginPath();
        x.arc(645, 163, 13, 0, Math.PI * 2);
        x.fill();

        x.fillStyle = '#181d28';
        rr(x, 410, 210, 450, 130, 16);
        x.fill();
        x.fillStyle = '#9ba6b6';
        x.font = '600 19px system-ui, sans-serif';
        x.fillText('Live packet latency', 436, 248);

        x.strokeStyle = '#8ce7b0';
        x.lineWidth = 3.5;
        x.beginPath();
        [308, 300, 312, 296, 304, 298, 306, 294, 302, 297].forEach((py, idx) => {
          const px = 436 + idx * 44;
          if (idx === 0) x.moveTo(px, py);
          else x.lineTo(px, py);
        });
        x.stroke();

        x.fillStyle = '#181d28';
        rr(x, 410, 364, 216, 108, 16);
        x.fill();
        rr(x, 644, 364, 216, 108, 16);
        x.fill();
        x.fillStyle = '#f5f7fb';
        x.font = '600 20px system-ui, sans-serif';
        x.fillText('Tray Mode', 434, 408);
        x.fillText('Media Keys', 668, 408);
        x.fillStyle = '#8ce7b0';
        x.font = '500 18px system-ui, sans-serif';
        x.fillText('Enabled', 434, 442);
        x.fillText('Ready', 668, 442);

        x.fillStyle = 'rgba(12, 16, 24, 0.78)';
        x.fillRect(0, 582, 1024, 58);
        [420, 466, 512, 558, 604].forEach((ix, idx) => {
          x.fillStyle = idx === 2 ? '#ffb547' : 'rgba(255,255,255,0.22)';
          rr(x, ix, 597, 28, 28, 7);
          x.fill();
        });
      });

    const pcStaticLan = buildPCStatic('lan');
    const pcStaticWan = buildPCStatic('wan');

    function drawPhoneCanvas(u, v, pair, t) {
      const x = PT.x;
      x.globalAlpha = 1;
      x.drawImage(mode === 'lan' ? phoneStaticLan : phoneStaticWan, 0, 0);

      if (pair < 0.98) {
        x.globalAlpha = 1 - pair;
        const fx = 72 + 368 * u;
        const fy = 246 + 468 * v;
        const pulse = 52 + 12 * Math.sin(t * 4);
        const rg = x.createRadialGradient(fx, fy, 4, fx, fy, pulse);
        rg.addColorStop(0, 'rgba(255,181,71,0.48)');
        rg.addColorStop(0.6, 'rgba(255,181,71,0.14)');
        rg.addColorStop(1, 'rgba(255,181,71,0)');
        x.fillStyle = rg;
        x.beginPath();
        x.arc(fx, fy, pulse, 0, Math.PI * 2);
        x.fill();

        x.fillStyle = '#ffb547';
        x.beginPath();
        x.arc(fx, fy, 18, 0, Math.PI * 2);
        x.fill();
      }

      if (pair > 0.02) {
        x.globalAlpha = pair;
        x.drawImage(phonePairLayer, 0, 0);
      }

      x.globalAlpha = 1;
      PT.t.needsUpdate = true;
    }

    function drawPCCanvas(u, v) {
      const x = MT.x;
      x.drawImage(mode === 'lan' ? pcStaticLan : pcStaticWan, 0, 0);

      const cx = 130 + 760 * u;
      const cy = 90 + 420 * v;
      x.fillStyle = '#ffffff';
      x.strokeStyle = '#07090d';
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx, cy + 32);
      x.lineTo(cx + 9, cy + 25);
      x.lineTo(cx + 16, cy + 40);
      x.lineTo(cx + 22, cy + 37);
      x.lineTo(cx + 15, cy + 22);
      x.lineTo(cx + 26, cy + 22);
      x.closePath();
      x.fill();
      x.stroke();

      MT.t.needsUpdate = true;
    }

    let cachedPanes = [];
    let paneMetrics = [];
    let cachedVH = window.innerHeight;
    let maxScroll = 0;
    let scrollIndex = 0;
    let curScrollIndex = 0;
    let scrollDirty = true;

    function refreshLayoutMetrics() {
      cachedPanes = Array.from(document.querySelectorAll('.pane'));
      cachedVH = window.innerHeight;
      paneMetrics = cachedPanes.map((p) => ({
        top: p.offsetTop,
        height: p.offsetHeight,
      }));
      maxScroll = Math.max(0, document.documentElement.scrollHeight - cachedVH);
    }

    function readScroll() {
      if (!isVisibleRef.current) return;
      if (cachedPanes.length === 0 || !cachedPanes[0].isConnected) {
        refreshLayoutMetrics();
      }
      const N = paneMetrics.length;
      if (N === 0) return;

      const scrollY = window.scrollY || window.pageYOffset || 0;
      const vhHalf = cachedVH * 0.5;
      let s = 0;
      for (let idx = 0; idx < N; idx++) {
        const m = paneMetrics[idx];
        if (m.height <= 0) continue;
        const rTop = m.top - scrollY;
        s += Math.max(0, Math.min(1, (vhHalf - rTop) / m.height));
      }
      s = Math.max(0, Math.min(N - 1, s - 0.5));
      scrollIndex = s;
      const i = Math.min(Math.floor(s), N - 2);
      const f = s - i;
      const e = f * f * (3 - 2 * f);
      for (let k = 0; k < 12; k++) {
        tgt[k] = K[i][k] + (K[i + 1][k] - K[i][k]) * e;
      }

      const prog = maxScroll > 0 ? scrollY / maxScroll : 0;
      const scrolled = scrollY > 40;

      if (onScrollUpdateRef.current) {
        onScrollUpdateRef.current({ progress: prog, scrolledPast: scrolled });
      }
      scrollDirty = false;
    }

    const onScroll = () => {
      scrollDirty = true;
    };

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      isMobile = w < 760;
      isPortrait = w < h;
      renderer.setPixelRatio(
        isSoftwareWebGL ? 0.75 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = isPortrait ? 42 : 35;
      camera.updateProjectionMatrix();
      refreshLayoutMetrics();
      readScroll();
    }

    const onPointerMove = (e) => {
      if (isMobile) {
        mx = 0;
        my = 0;
        return;
      }
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    resize();

    const still =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tmp = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const look = new THREE.Vector3();
    const timer = new THREE.Timer();
    let elapsed = 0;
    let lastCanvasUpdate = -1;
    let lastRenderTime = -1;
    let slowFrames = 0;

    function frame(timestamp) {
      if (!isVisibleRef.current && renderPausedRef.current) {
        animId = null;
        return;
      }

      // On software WebGL or slow CPUs, throttle WebGL render cadence so main thread stays responsive
      const minFrameInterval = isSoftwareWebGL || slowFrames >= 3 ? 0.12 : 0;
      if (minFrameInterval > 0 && lastRenderTime >= 0 && timestamp * 0.001 - lastRenderTime < minFrameInterval) {
        animId = requestAnimationFrame(frame);
        return;
      }
      lastRenderTime = timestamp * 0.001;

      const frameStart = performance.now();

      if (isVisibleRef.current && (cachedPanes.length === 0 || !cachedPanes[0].isConnected)) {
        refreshLayoutMetrics();
        readScroll();
      } else if (scrollDirty) {
        readScroll();
      }

      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      elapsed += dt;
      const t = elapsed;
      const alpha = still ? 1 : 1 - Math.exp(-8.5 * dt);

      stage.rotation.y = still ? 0 : Math.sin(t * 0.08) * 0.025;
      halo.rotation.z = still ? 0 : t * 0.035;
      halo.material.opacity = 0.13 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.7));
      amberPoint.intensity = 1.9 + 0.3 * Math.sin(t * 0.8);
      bluePoint.intensity = 1.6 + 0.25 * Math.sin(t * 0.65 + 1.2);

      for (let i = 0; i < nodes.length; i++) {
        nodes[i].position.y =
          [1.45, 1.95, 3.15][i] + (still ? 0 : Math.sin(t * 0.8 + i * 1.7) * 0.12);
        nodes[i].rotation.y = t * 0.25 + i;
      }

      const pp = particleGeo.attributes.position;
      if (!still) {
        for (let i = 0; i < particleCount; i++) {
          const seed = particleSeeds[i];
          const base = particlePositions[i * 3 + 1];
          pp.array[i * 3 + 1] = base + Math.sin(t * seed.speed + seed.phase) * 0.12;
        }
        pp.needsUpdate = true;
      }

      for (let k = 0; k < 12; k++) {
        cur[k] += (tgt[k] - cur[k]) * alpha;
      }
      curScrollIndex += (scrollIndex - curScrollIndex) * alpha;

      // Mobile portrait framing: keep both devices inside narrow viewports and
      // position them cleanly below the hero text (index 0) or above bottom cards (index >= 1)
      const portraitFactor = isPortrait ? Math.min(1, Math.max(0, (0.9 - camera.aspect) / 0.45)) : 0;
      const portraitPull = isPortrait ? Math.max(0, 0.9 - camera.aspect) * 9.5 : 0;
      const mobileSpread = isPortrait ? 0.56 : 1;
      const heroToCardBlend = Math.min(1, Math.max(0, curScrollIndex));
      const mobileLookOffsetY = isPortrait ? 1.45 - heroToCardBlend * 2.6 : 0;
      const panScale = isPortrait ? 0.55 : 1;

      camera.position.set(
        cur[0] * panScale + (still || isMobile ? 0 : mx * 0.55),
        cur[1] + (still || isMobile ? 0 : -my * 0.38),
        cur[2] + portraitPull
      );
      look.set(cur[3] * panScale, cur[4] + mobileLookOffsetY, cur[5]);
      camera.lookAt(look);

      const sp = cur[11] * mobileSpread;
      const devScale = 1 - portraitFactor * 0.12;
      phone.scale.setScalar(devScale);
      pc.scale.setScalar(devScale * (isPortrait ? 0.92 : 1));

      phone.position.set(-3.45 * sp, -0.05 + (still ? 0 : Math.sin(t * 0.85) * 0.065), 0);
      phone.rotation.y = cur[6];
      phoneFloorGlow.position.x = phone.position.x;

      pc.position.set(3.35 * sp, 0.32, 0);
      pc.rotation.y = cur[7];
      mouse.position.set(
        1.32 + (fu(t - 0.15) - 0.5) * 0.32,
        -1.92,
        1.25 + (fv(t - 0.15) - 0.5) * 0.24
      );

      const wanWant = cur[8] > 0.5 ? 'wan' : 'lan';
      if (wanWant !== mode) {
        mode = wanWant;
      }

      const relayScale = Math.max(0.001, cur[8]);
      relay.scale.setScalar(relayScale);
      relayShell.rotation.y = t * 0.55;
      relayShell.rotation.x = t * 0.28;
      relayRingA.rotation.z = t * 0.8;
      relayRingB.rotation.x = -t * 0.65;

      syncBeamIfNeeded(mode, sp);
      const beamAlpha = Math.max(0.12, cur[9]);
      beamMat.opacity = 0.36 * beamAlpha;
      beamGlowMat.opacity = 0.12 * beamAlpha;

      for (let i = 0; i < dots.length; i++) {
        const uPos = (t * 0.42 + i / dots.length) % 1;
        curve.getPoint(uPos, tmp);
        curve.getTangent(uPos, tan);
        dots[i].position.copy(tmp);
        lookTarget.copy(tmp).add(tan);
        dots[i].lookAt(lookTarget);
        const edgeFade = Math.sin(uPos * Math.PI);
        dots[i].material.opacity = cur[9] * (0.25 + 0.75 * edgeFade);
      }

      // Throttle 2D canvas texture uploads (~24fps mobile / ~30fps desktop)
      const canvasInterval = isMobile ? 0.042 : 0.032;
      if (t - lastCanvasUpdate >= canvasInterval || lastCanvasUpdate < 0) {
        lastCanvasUpdate = t;
        drawPhoneCanvas(fu(t), fv(t), cur[10], t);
        drawPCCanvas(fu(t - 0.15), fv(t - 0.15));
      }

      renderer.render(scene, camera);
      const frameMs = performance.now() - frameStart;
      if (frameMs > 38) slowFrames++;
      else if (slowFrames > 0) slowFrames--;

      animId = requestAnimationFrame(frame);
    }

    resumeLoopRef.current = () => {
      cachedPanes = [];
      refreshLayoutMetrics();
      readScroll();
      for (let k = 0; k < 12; k++) {
        cur[k] = tgt[k];
      }
      curScrollIndex = scrollIndex;
      lastCanvasUpdate = -1;

      requestAnimationFrame(() => {
        if (!isVisibleRef.current) return;
        refreshLayoutMetrics();
        readScroll();
        for (let k = 0; k < 12; k++) {
          cur[k] = tgt[k];
        }
        curScrollIndex = scrollIndex;
      });

      if (!animId) {
        timer.reset();
        animId = requestAnimationFrame(frame);
      }
    };

    readScroll();
    animId = requestAnimationFrame(frame);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      resumeLoopRef.current = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);

      if (typeof timer.dispose === 'function') timer.dispose();
      renderer.dispose();
      PT.t.dispose();
      MT.t.dispose();
      kbTex.t.dispose();
      floorAlpha.dispose();
      shadowTex.dispose();
      phoneGlowTex.dispose();
      particleTex.dispose();
      glowTex.dispose();
      beamMat.dispose();
      beamGlowMat.dispose();
      beamMesh.geometry.dispose();
      beamGlowMesh.geometry.dispose();
      packetGeo.dispose();
      floorMat.dispose();
      ringMat.dispose();
      ringMatCool.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      scene.clear();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="c"
      className={isVisible ? 'canvas-visible' : 'canvas-hidden'}
      aria-label="3D preview of using an Android phone as a wireless mouse, phone trackpad, and remote keyboard to control a Windows 11 PC over Wi-Fi or cloud relay"
    />
  );
}
