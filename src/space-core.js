import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';

function createGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(180, 248, 255, 0.85)');
  grad.addColorStop(0.65, 'rgba(0, 229, 255, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

const coreVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const coreFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uLightTheme;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.2);

    float scan = 0.5 + 0.5 * sin(vLocalPos.y * 2.4 - uTime * 2.4);
    float grid = abs(sin(vLocalPos.x * 1.4 + uTime * 0.7) * cos(vLocalPos.z * 1.4 - uTime * 0.6));
    float pulse = smoothstep(0.55, 0.98, scan) * 0.6 + smoothstep(0.65, 1.0, grid) * 0.5;

    vec3 darkInner = vec3(0.05, 0.04, 0.14);
    vec3 lightInner = vec3(0.10, 0.18, 0.34);
    vec3 base = mix(darkInner, lightInner, uLightTheme);

    vec3 cyan = vec3(0.0, 0.90, 1.0);
    vec3 magenta = vec3(0.92, 0.22, 0.68);
    vec3 violet = vec3(0.45, 0.30, 1.0);

    vec3 col = base;
    col += mix(violet, cyan, scan) * (0.35 + 0.75 * pulse);
    col += mix(cyan, magenta, fresnel) * fresnel * 1.35;

    float alpha = mix(0.68, 0.85, fresnel);
    gl_FragColor = vec4(col, alpha);
  }
`;

function buildRingTicks(radius, count, tickLen) {
  const positions = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const inner = radius - tickLen * (i % 5 === 0 ? 1.5 : 0.75);
    positions.push(Math.cos(a) * inner, Math.sin(a) * inner, 0);
    positions.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return geo;
}

function buildCircleLoop(radius, segments = 128) {
  const positions = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return geo;
}

export function mountSpaceCore(host, control, motion) {
  if (!host) return;
  const canvas = host.querySelector('canvas');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 300);
  camera.position.z = 84;

  const isLight = () => document.documentElement.dataset.theme === 'light';
  const glowTexture = createGlowTexture();

  // 1. Deep-Space Starfield
  const starCount = 460;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 42 + Math.random() * 75;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPos[i * 3 + 2] = r * Math.cos(phi) - 18;

    const palettePick = Math.random();
    const c =
      palettePick < 0.6
        ? new Color(0xc9f7ff)
        : palettePick < 0.85
          ? new Color(0x8899ff)
          : new Color(0xff77cc);
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new BufferAttribute(starCol, 3));
  const starMat = new PointsMaterial({
    size: 1.35,
    map: glowTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const starField = new Points(starGeo, starMat);
  scene.add(starField);

  // Main Cyberpunk AI Core + Orbital Assembly
  const root = new Group();
  scene.add(root);

  // 2. Inner Quantum AI Core Sphere
  const coreUniforms = {
    uTime: { value: 0 },
    uLightTheme: { value: isLight() ? 1 : 0 },
  };
  const coreSphere = new Mesh(
    new SphereGeometry(6.4, 48, 48),
    new ShaderMaterial({
      vertexShader: coreVertexShader,
      fragmentShader: coreFragmentShader,
      uniforms: coreUniforms,
      transparent: true,
    })
  );
  root.add(coreSphere);

  // 3. Outer & Inner Geodesic Neural Lattice Wireframes
  const outerLatticeMat = new LineBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.34,
  });
  const outerLattice = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(13.8, 1)), outerLatticeMat);
  root.add(outerLattice);

  const innerLatticeMat = new LineBasicMaterial({
    color: 0x9b5de5,
    transparent: true,
    opacity: 0.45,
  });
  const innerLattice = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(9.6, 1)), innerLatticeMat);
  root.add(innerLattice);

  // 4. Fibonacci Neural Constellation Nodes + Synaptic Edges
  const nodeCount = 84;
  const nodePts = [];
  const nodePos = new Float32Array(nodeCount * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nodeCount; i++) {
    const y = 1 - (i / (nodeCount - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    const radius = 15.2 + (i % 3) * 0.7;
    const v = new Vector3(Math.cos(theta) * rad * radius, y * radius, Math.sin(theta) * rad * radius);
    nodePts.push(v);
    nodePos[i * 3] = v.x;
    nodePos[i * 3 + 1] = v.y;
    nodePos[i * 3 + 2] = v.z;
  }

  const synapseVerts = [];
  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      if (nodePts[i].distanceTo(nodePts[j]) < 7.6) {
        synapseVerts.push(nodePts[i].x, nodePts[i].y, nodePts[i].z);
        synapseVerts.push(nodePts[j].x, nodePts[j].y, nodePts[j].z);
      }
    }
  }
  const synapseGeo = new BufferGeometry();
  synapseGeo.setAttribute('position', new BufferAttribute(new Float32Array(synapseVerts), 3));
  const synapseMat = new LineBasicMaterial({
    color: 0x38e8ff,
    transparent: true,
    opacity: 0.24,
  });
  const neuralNet = new Group();
  neuralNet.add(new LineSegments(synapseGeo, synapseMat));

  const nodeGeo = new BufferGeometry();
  nodeGeo.setAttribute('position', new BufferAttribute(nodePos, 3));
  const nodeMat = new PointsMaterial({
    size: 1.9,
    map: glowTexture,
    color: 0x5ef2ff,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  neuralNet.add(new Points(nodeGeo, nodeMat));
  root.add(neuralNet);

  // 5. Gyroscopic Space Orbital Rings & Satellites
  const ringGroup1 = new Group();
  ringGroup1.rotation.set(1.08, 0.35, 0.25);
  const ring1Mat = new LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.65 });
  ringGroup1.add(new LineLoop(buildCircleLoop(20.5, 128), ring1Mat));
  ringGroup1.add(
    new LineSegments(
      buildRingTicks(21.4, 72, 0.7),
      new LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.38 })
    )
  );
  const sat1 = new Mesh(new SphereGeometry(0.55, 12, 12), new MeshBasicMaterial({ color: 0xffffff }));
  sat1.position.set(20.5, 0, 0);
  const sat1Halo = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([20.5, 0, 0]), 3)),
    new PointsMaterial({ size: 5.5, map: glowTexture, color: 0x00e5ff, transparent: true, blending: AdditiveBlending, depthWrite: false })
  );
  ringGroup1.add(sat1, sat1Halo);
  root.add(ringGroup1);

  const ringGroup2 = new Group();
  ringGroup2.rotation.set(-0.78, 0.62, -0.4);
  const ring2Torus = new Mesh(
    new TorusGeometry(24.2, 0.08, 8, 120),
    new MeshBasicMaterial({ color: 0xe040fb, transparent: true, opacity: 0.55 })
  );
  const sat2 = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-24.2, 0, 0]), 3)),
    new PointsMaterial({ size: 5.2, map: glowTexture, color: 0xff4da6, transparent: true, blending: AdditiveBlending, depthWrite: false })
  );
  ringGroup2.add(ring2Torus, sat2);
  root.add(ringGroup2);

  const ringGroup3 = new Group();
  ringGroup3.rotation.set(0.32, -0.82, 0.5);
  ringGroup3.add(
    new LineLoop(
      buildCircleLoop(28.5, 160),
      new LineBasicMaterial({ color: 0x6c7bff, transparent: true, opacity: 0.32 })
    )
  );
  ringGroup3.add(
    new LineSegments(
      buildRingTicks(29.2, 48, 0.8),
      new LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.35 })
    )
  );
  root.add(ringGroup3);

  function syncThemeColors() {
    const light = isLight();
    outerLatticeMat.color.setHex(light ? 0x0077b6 : 0x00e5ff);
    outerLatticeMat.opacity = light ? 0.5 : 0.34;
    innerLatticeMat.color.setHex(light ? 0x5e35b1 : 0x9b5de5);
    synapseMat.color.setHex(light ? 0x0088aa : 0x38e8ff);
    synapseMat.opacity = light ? 0.36 : 0.24;
    nodeMat.color.setHex(light ? 0x0077b6 : 0x5ef2ff);
    nodeMat.blending = light ? 1 : AdditiveBlending; // NormalBlending in light mode for crisp contrast
    starMat.opacity = light ? 0.25 : 0.78;
    ring1Mat.color.setHex(light ? 0x0077b6 : 0x00e5ff);
  }
  syncThemeColors();

  let frame = 0;
  let previous = 0;
  let visible = false;
  let paused = motion.matches;
  let aimX = 0;
  let aimY = 0;

  function render(now) {
    frame = 0;
    const delta = previous ? Math.min(now - previous, 64) : 16;
    previous = now;

    const targetLight = isLight() ? 1 : 0;
    coreUniforms.uLightTheme.value += (targetLight - coreUniforms.uLightTheme.value) * 0.12;

    if (!paused) {
      const dt = delta * 0.001;
      coreUniforms.uTime.value += dt;

      starField.rotation.y += dt * 0.015;
      outerLattice.rotation.y += dt * 0.14;
      outerLattice.rotation.x += dt * 0.06;
      innerLattice.rotation.y -= dt * 0.22;
      innerLattice.rotation.z += dt * 0.1;
      neuralNet.rotation.y += dt * 0.11;
      neuralNet.rotation.x -= dt * 0.04;

      ringGroup1.rotation.z += dt * 0.42;
      ringGroup2.rotation.z -= dt * 0.31;
      ringGroup3.rotation.z += dt * 0.16;

      root.rotation.x += (aimY * 0.45 - root.rotation.x) * 0.06;
      root.rotation.y += (aimX * 0.65 - root.rotation.y) * 0.06;
    }

    renderer.render(scene, camera);
    const settlingTheme = Math.abs(targetLight - coreUniforms.uLightTheme.value) > 0.005;
    if (visible && !document.hidden && (!paused || settlingTheme)) {
      frame = requestAnimationFrame(render);
    }
  }

  function update() {
    cancelAnimationFrame(frame);
    previous = 0;
    syncThemeColors();
    if (visible && !document.hidden) render(performance.now());
    if (control) control.textContent = paused ? 'Play motion' : 'Pause motion';
  }

  host.parentElement?.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused) return;
    const bounds = host.parentElement.getBoundingClientRect();
    aimX = (event.clientX - bounds.left) / bounds.width - 0.5;
    aimY = (event.clientY - bounds.top) / bounds.height - 0.5;
  });

  host.parentElement?.addEventListener('pointerleave', () => {
    aimX = 0;
    aimY = 0;
  });

  control?.addEventListener('click', () => {
    paused = !paused;
    update();
  });

  motion.addEventListener('change', () => {
    paused = motion.matches;
    update();
  });

  window.addEventListener('themechange', update);

  const resize = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = 84 / Math.min(1, camera.aspect * 1.05);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    host.classList.add('rendered');
    if (control) control.hidden = false;
  });
  resize.observe(host);

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(host);

  document.addEventListener('visibilitychange', update);

  canvas.addEventListener('webglcontextlost', () => {
    resize.disconnect();
    observer.disconnect();
    visible = false;
    update();
    if (control) control.hidden = true;
    host.classList.remove('rendered');
  });
}
