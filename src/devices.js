import {
  AmbientLight,
  Cache,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  MeshBasicMaterial,
  MeshDepthMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Mesh,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js';

Cache.enabled = true;

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(new URL('./draco/', document.baseURI).href);
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

const MODELS = {
  laptop: [
    { url: './models/macbook-pro.glb', position: [0, 0, 0], animation: 'laptop-open' },
  ],
  'dual-phone': [
    { url: './models/iphone-11.glb', position: [-0.6, 1.1, 0], animation: 'spring-up' },
    { url: './models/iphone-11.glb', position: [0.6, -0.5, 0.3], animation: 'spring-up' },
  ],
};

export function mountDeviceScene(host, { type, canvases, motion }) {
  if (!host) return null;
  const webglCanvas = host.querySelector('.device-canvas');
  if (!webglCanvas) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas: webglCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const cameraZ = type === 'dual-phone' ? 11.5 : 8;
  const camera = new PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, cameraZ);

  const modelGroup = new Group();
  scene.add(modelGroup);

  const ambientLight = new AmbientLight(0xffffff, 1.25);
  const keyLight = new DirectionalLight(0xffffff, 1.15);
  const fillLight = new DirectionalLight(0xffffff, 0.8);
  keyLight.position.set(0.5, 0, 0.866);
  fillLight.position.set(-6, 2, 2);
  scene.add(ambientLight, keyLight, fillLight);

  // Soft blurred contact shadow behind the 3D devices (HamishMW technique)
  const shadowGroup = new Group();
  shadowGroup.position.set(0, 0, -0.8);
  shadowGroup.rotateX(Math.PI / 2);
  scene.add(shadowGroup);

  const rtSize = 256;
  const renderTarget = new WebGLRenderTarget(rtSize, rtSize);
  renderTarget.texture.generateMipmaps = false;
  const renderTargetBlur = new WebGLRenderTarget(rtSize, rtSize);
  renderTargetBlur.texture.generateMipmaps = false;

  const planeGeo = new PlaneGeometry(8, 8).rotateX(Math.PI / 2);
  const shadowPlane = new Mesh(
    planeGeo,
    new MeshBasicMaterial({ map: renderTarget.texture, opacity: 0.72, transparent: true })
  );
  shadowPlane.scale.y = -1;
  shadowGroup.add(shadowPlane);

  const blurPlane = new Mesh(planeGeo);
  blurPlane.visible = false;
  shadowGroup.add(blurPlane);

  const shadowCamera = new OrthographicCamera(-4, 4, 4, -4, 0, 1.5);
  shadowCamera.rotation.x = Math.PI / 2;
  shadowGroup.add(shadowCamera);

  const depthMaterial = new MeshDepthMaterial();
  depthMaterial.userData.darkness = { value: 3 };
  depthMaterial.onBeforeCompile = shader => {
    shader.uniforms.darkness = depthMaterial.userData.darkness;
    shader.fragmentShader =
      'uniform float darkness;\n' +
      shader.fragmentShader.replace(
        'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
        'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );'
      );
  };
  depthMaterial.depthTest = false;
  depthMaterial.depthWrite = false;

  const hBlurMat = new ShaderMaterial(HorizontalBlurShader);
  hBlurMat.depthTest = false;
  const vBlurMat = new ShaderMaterial(VerticalBlurShader);
  vBlurMat.depthTest = false;

  const textures = canvases.map(canvas => {
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.generateMipmaps = false;
    return tex;
  });

  const deviceEntries = [];
  let loaded = false;
  let visible = false;
  let animatingIntro = false;
  let introStart = 0;
  let targetRotX = 0;
  let targetRotY = 0;
  let currentRotX = 0;
  let currentRotY = 0;
  let activeFocus = 0;
  let rafId = 0;

  function blurShadow(amount) {
    blurPlane.visible = true;
    blurPlane.material = hBlurMat;
    blurPlane.material.uniforms.tDiffuse.value = renderTarget.texture;
    hBlurMat.uniforms.h.value = amount / 256;
    renderer.setRenderTarget(renderTargetBlur);
    renderer.render(blurPlane, shadowCamera);

    blurPlane.material = vBlurMat;
    blurPlane.material.uniforms.tDiffuse.value = renderTargetBlur.texture;
    vBlurMat.uniforms.v.value = amount / 256;
    renderer.setRenderTarget(renderTarget);
    renderer.render(blurPlane, shadowCamera);
    blurPlane.visible = false;
  }

  function renderFrame() {
    if (!loaded) return;
    scene.overrideMaterial = depthMaterial;
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, shadowCamera);
    scene.overrideMaterial = null;

    blurShadow(5);
    blurShadow(2);

    renderer.setRenderTarget(null);
    modelGroup.rotation.x = currentRotX;
    modelGroup.rotation.y = currentRotY;
    renderer.render(scene, camera);
  }

  function tick(now) {
    rafId = 0;
    let needsMore = false;

    if (animatingIntro) {
      const elapsed = (now - introStart) / 1000;
      let doneAll = true;

      deviceEntries.forEach((entry, idx) => {
        const delay = idx * 0.16;
        const localT = Math.max(0, Math.min(1, (elapsed - delay) / 0.85));
        const ease = 1 - Math.pow(1 - localT, 3);

        if (entry.spec.animation === 'laptop-open' && entry.frameNode) {
          entry.frameNode.rotation.x = MathUtils.lerp(MathUtils.degToRad(90), 0, ease);
        } else if (entry.spec.animation === 'spring-up') {
          entry.root.position.y = MathUtils.lerp(entry.spec.position[1] - 1, entry.spec.position[1], ease);
        }
        if (localT < 1) doneAll = false;
      });

      if (doneAll) animatingIntro = false;
      else needsMore = true;
    }

    if (type === 'dual-phone' && deviceEntries.length === 2) {
      deviceEntries.forEach((entry, idx) => {
        const targetZ = entry.spec.position[2] + (idx === activeFocus ? 0.35 : -0.15);
        const dz = targetZ - entry.root.position.z;
        if (Math.abs(dz) > 0.002) {
          entry.root.position.z += dz * 0.12;
          needsMore = true;
        }
      });
    }

    const dx = targetRotX - currentRotX;
    const dy = targetRotY - currentRotY;
    if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
      currentRotX += dx * 0.08;
      currentRotY += dy * 0.08;
      needsMore = true;
    }

    renderFrame();
    if (visible && needsMore) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleTick() {
    if (!rafId && loaded && visible) {
      rafId = requestAnimationFrame(tick);
    }
  }

  const specs = MODELS[type];
  Promise.all(specs.map(spec => gltfLoader.loadAsync(spec.url)))
    .then(gltfs => {
      gltfs.forEach((gltf, idx) => {
        const spec = specs[idx];
        const root = gltf.scene;
        let frameNode = null;

        root.traverse(node => {
          if (node.material) {
            node.material = node.material.clone();
            node.material.color = new Color(0x1f2025);
          }
          if (node.name === 'Screen' && textures[idx]) {
            node.material.color = new Color(0xffffff);
            node.material.transparent = true;
            node.material.map = textures[idx];
            node.material.needsUpdate = true;
          }
          if (node.name === 'Frame') {
            frameNode = node;
          }
        });

        root.position.set(spec.position[0], spec.position[1], spec.position[2]);
        if (!motion.matches) {
          if (spec.animation === 'laptop-open' && frameNode) {
            frameNode.rotation.x = MathUtils.degToRad(90);
          } else if (spec.animation === 'spring-up') {
            root.position.y = spec.position[1] - 1;
          }
        }

        modelGroup.add(root);
        deviceEntries.push({ spec, root, frameNode });
      });

      loaded = true;
      host.classList.add('has-3d');
      resizeScene();
      if (visible && !motion.matches) {
        animatingIntro = true;
        introStart = performance.now();
        scheduleTick();
      } else {
        renderFrame();
      }
    })
    .catch(() => {
      // Keep the crisp 2D fallback canvas visible if model fails to load
      host.classList.remove('has-3d');
    });

  function resizeScene() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderFrame();
  }

  const ro = new ResizeObserver(resizeScene);
  ro.observe(host);

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && loaded) {
        if (!motion.matches && deviceEntries.length) {
          // Trigger intro once when first scrolled into view
          const first = deviceEntries[0];
          const needsIntro =
            (first.spec.animation === 'laptop-open' && first.frameNode?.rotation.x > 0.05) ||
            (first.spec.animation === 'spring-up' && first.root.position.y < first.spec.position[1] - 0.05);
          if (needsIntro && !animatingIntro) {
            animatingIntro = true;
            introStart = performance.now();
          }
        }
        scheduleTick();
      }
    },
    { threshold: 0.15 }
  );
  io.observe(host);

  window.addEventListener('mousemove', event => {
    if (!visible || motion.matches) return;
    targetRotY = ((event.clientX - window.innerWidth / 2) / window.innerWidth) * 0.48;
    targetRotX = ((event.clientY - window.innerHeight / 2) / window.innerHeight) * 0.38;
    scheduleTick();
  }, { passive: true });

  return {
    updateTexture(index = 0) {
      if (textures[index]) {
        textures[index].needsUpdate = true;
        renderFrame();
      }
    },
    focusPhone(view) {
      activeFocus = view === 'spectrum' ? 1 : 0;
      scheduleTick();
    },
  };
}
