// Procedural interactive visualizations for RecurVid and Audio Deepfake Detection.
// Canvases serve both as live textures on the 3D device screens and as standalone fallbacks.

export function mountFrameStudy(onDraw) {
  const canvas = document.querySelector('#film');
  if (!canvas) return null;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const input = document.querySelector('#frame');
  const output = document.querySelector('#frame-readout');
  const { width, height } = canvas;

  function draw() {
    const frame = Number(input?.value || 1);
    const travel = (frame - 1) / 31;
    if (output) output.value = String(frame).padStart(2, '0') + ' / 32';
    input?.setAttribute('aria-valuetext', 'Frame ' + frame + ' of 32');

    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#10162b');
    sky.addColorStop(0.48, '#4e597c');
    sky.addColorStop(0.74, '#e6a49e');
    sky.addColorStop(1, '#14222d');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    for (let star = 0; star < 120; star++) {
      const x = (star * 421 + travel * 10) % width;
      const y = (star * star * 17 + 23) % (height * 0.45);
      context.fillStyle = 'rgba(229,246,255,' + (0.14 + (star % 5) / 12) + ')';
      context.fillRect(x, y, 2, 2);
    }

    const sunX = width * (0.68 - travel * 0.11);
    const sunY = height * (0.44 - 0.08 * travel);
    const halo = context.createRadialGradient(sunX, sunY, 20, sunX, sunY, 220);
    halo.addColorStop(0, 'rgba(255,212,180,.7)');
    halo.addColorStop(1, 'rgba(255,190,165,0)');
    context.fillStyle = halo;
    context.fillRect(sunX - 220, sunY - 220, 440, 440);

    context.fillStyle = '#ffe5cc';
    context.beginPath();
    context.arc(sunX, sunY, 50, 0, Math.PI * 2);
    context.fill();

    const layers = ['#85819a', '#706c86', '#575d78', '#414e66', '#2e4356', '#243845', '#182b38', '#11232e'];
    layers.forEach((color, layer) => {
      const ridge = x => {
        const t = x / width + travel * (0.028 + layer * 0.028) + layer * 1.73;
        return (
          height * (0.52 + layer * 0.054) -
          Math.abs(Math.sin(7.2 * t)) * (height * 0.11) -
          Math.sin(16.5 * t + layer) * (height * 0.033) -
          Math.sin(48 * t) * 8 -
          Math.cos(94 * t) * 3
        );
      };

      context.beginPath();
      context.moveTo(0, height);
      for (let x = 0; x <= width; x += 3) context.lineTo(x, ridge(x));
      context.lineTo(width, height);
      context.closePath();
      context.fillStyle = color;
      context.fill();

      context.beginPath();
      for (let x = 0; x <= width; x += 3) {
        const y = ridge(x);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = 'rgba(216,207,222,.22)';
      context.lineWidth = 1.5;
      context.stroke();
    });

    // Subtle HUD bar inside the MacBook screen
    context.fillStyle = 'rgba(13, 17, 22, 0.72)';
    context.fillRect(0, 0, width, 54);
    context.fillStyle = '#00e5ff';
    context.font = '600 18px ui-monospace, SFMono-Regular, Consolas, monospace';
    context.fillText('RECURVID // FRAMEPACK TEMPORAL CONTEXT', 32, 34);
    context.textAlign = 'right';
    context.fillStyle = '#e6eef2';
    context.fillText('FRAME ' + String(frame).padStart(2, '0') + ' / 32', width - 32, 34);
    context.textAlign = 'left';

    onDraw?.(canvas);
  }

  input?.addEventListener('input', draw);
  draw();
  return { canvas, draw };
}

export function mountSignalStudy(onViewChange) {
  const waveCanvas = document.querySelector('#signal-wave');
  const specCanvas = document.querySelector('#signal-spec');
  if (!waveCanvas || !specCanvas) return null;

  const waveCtx = waveCanvas.getContext('2d');
  const specCtx = specCanvas.getContext('2d');
  if (!waveCtx || !specCtx) return null;

  const buttons = document.querySelectorAll('[data-view]');
  const size = 768;
  const samples = Float32Array.from({ length: size }, (_, i) => {
    const t = i / size;
    const envelope = Math.sin(t * Math.PI) ** 1.4;
    return (
      envelope *
      (0.58 * Math.sin(69 * t + 5 * Math.sin(14 * t)) + 0.32 * Math.sin(210 * t) + 0.1 * Math.sin(381 * t))
    );
  });

  const bins = Array.from({ length: 64 }, (_, bin) => {
    let re = 0;
    let im = 0;
    samples.forEach((value, i) => {
      const phase = (2 * Math.PI * bin * i) / size;
      re += value * Math.cos(phase);
      im -= value * Math.sin(phase);
    });
    return Math.hypot(re, im) / size;
  });

  function drawBackdrop(ctx, width, height, title, badge) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#0f141d');
    gradient.addColorStop(0.6, '#1a182d');
    gradient.addColorStop(1, '#11131a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < width; x += 36) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += 36) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(17, 20, 28, 0.85)';
    ctx.fillRect(0, 0, width, 68);
    ctx.fillStyle = '#00e5ff';
    ctx.font = '600 16px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText(title, 24, 40);

    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.fillRect(24, height - 88, width - 48, 52);
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.strokeRect(24, height - 88, width - 48, 52);
    ctx.fillStyle = '#e8f6f9';
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText(badge, 40, height - 57);
  }

  function drawWave() {
    const { width, height } = waveCanvas;
    drawBackdrop(waveCtx, width, height, 'SIGNAL // TIME DOMAIN', 'ILLUSTRATED SIGNAL');

    for (let row = 0; row < 36; row++) {
      waveCtx.beginPath();
      samples.forEach((value, i) => {
        const x = 24 + (i / size) * (width - 48);
        const y = height * 0.25 + row * 9.5 - value * (115 - row * 1.4);
        if (i === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      });
      waveCtx.strokeStyle = 'hsl(' + (182 + row * 2.4) + ' 76% ' + (76 - row * 0.9) + '%)';
      waveCtx.lineWidth = 1.6;
      waveCtx.stroke();
    }
  }

  function drawSpectrum() {
    const { width, height } = specCanvas;
    drawBackdrop(specCtx, width, height, 'SIGNAL // FREQUENCY DOMAIN', 'AMPLITUDE BY FREQUENCY BIN');

    const chartLeft = 28;
    const chartWidth = width - 56;
    const baseline = height - 130;
    const step = chartWidth / bins.length;

    bins.forEach((amplitude, i) => {
      const db = 20 * Math.log10(Math.max(amplitude, 0.00001));
      const bar = Math.max(8, (db + 84) * 5.2);
      const x = chartLeft + i * step;
      specCtx.fillStyle = 'hsl(' + (180 + i * 1.4) + ' 78% 62%)';
      specCtx.fillRect(x, baseline - bar, Math.max(3, step * 0.65), bar);
    });
  }

  drawWave();
  drawSpectrum();

  let activeView = 'wave';
  function setView(view) {
    activeView = view;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    waveCanvas.hidden = view !== 'wave';
    specCanvas.hidden = view !== 'spectrum';
    onViewChange?.(view);
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });
  setView('wave');

  return { waveCanvas, specCanvas, setView, getView: () => activeView };
}
