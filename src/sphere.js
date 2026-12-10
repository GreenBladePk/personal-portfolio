import { Mesh, ShaderMaterial, PerspectiveCamera, Scene, SphereGeometry, WebGLRenderer } from 'three';
import vertexShader from '../app/routes/home/displacement-sphere-vertex.glsl?raw';
import fragmentShader from '../app/routes/home/displacement-sphere-fragment.glsl?raw';

export function mountSphere(host, control, motion) {
  if (!host) return;
  const canvas = host.querySelector('canvas');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const time = { value: 1.3 };
  const isLight = () => document.documentElement.dataset.theme === 'light';
  const lightTheme = { value: isLight() ? 1 : 0 };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { time, lightTheme },
  });

  const sphere = new Mesh(new SphereGeometry(31, 170, 140), material);
  const scene = new Scene();
  scene.add(sphere);
  const camera = new PerspectiveCamera(44, 1, 0.1, 250);
  sphere.rotation.set(0.32, -0.1, -0.35);

  let frame = 0;
  let previous = 0;
  let visible = false;
  let paused = motion.matches;
  let angle = -0.1;
  let aimX = 0;
  let aimY = 0;

  function render(now) {
    frame = 0;
    const delta = previous ? Math.min(now - previous, 64) : 0;
    previous = now;
    const targetLight = isLight() ? 1 : 0;
    lightTheme.value += (targetLight - lightTheme.value) * 0.12;

    if (!paused) {
      time.value += delta * 0.00012;
      angle += delta * 0.000065;
      sphere.rotation.x += (0.32 + aimY - sphere.rotation.x) * 0.06;
      sphere.rotation.y += (angle + aimX - sphere.rotation.y) * 0.06;
    }

    renderer.render(scene, camera);
    const settlingTheme = Math.abs(targetLight - lightTheme.value) > 0.005;
    if (visible && !document.hidden && (!paused || settlingTheme)) {
      frame = requestAnimationFrame(render);
    }
  }

  function update() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (visible && !document.hidden) render(performance.now());
    if (control) control.textContent = paused ? 'Play motion' : 'Pause motion';
  }

  host.parentElement?.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused) return;
    const bounds = host.parentElement.getBoundingClientRect();
    aimX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.65;
    aimY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.45;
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
    camera.position.z = 90 / Math.min(1, camera.aspect);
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
