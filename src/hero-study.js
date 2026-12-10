const studies = {
  latency: {
    title: 'Agent response time',
    description: 'Async execution and semantic caching cut latency from 850 ms to 320 ms at EY.',
  },
  retrieval: {
    title: 'How retrieval grounds an answer',
    description: 'A query selects relevant passages from a collection. Those passages supply the evidence for a grounded answer.',
  },
  audio: {
    title: 'Inside a speech signal',
    description: 'An illustrated sample of synthetic audio. Each ridge shows the same waveform from a different vertical offset.',
  },
};

function retrievalPlot() {
  const rows = [44, 73, 102, 131, 160, 189, 218];
  const connections = rows.map((y, index) => {
    const selected = [1, 3, 5].includes(index);
    return `<g class="${selected ? 'trace-selected' : 'trace-muted'}">
      <path class="trace-route" pathLength="1" d="M77 ${y} C130 ${y} 111 131 175 131"/>
      <circle cx="72" cy="${y}" r="4"/>
    </g>`;
  }).join('');
  return `<g fill="none" stroke-width="2">${connections}
    <path class="trace-selected trace-output" pathLength="1" d="M190 131h100"/>
    <path class="trace-selected" d="m183 114 17 17-17 17-17-17z"/>
    <rect class="trace-selected" x="290" y="105" width="46" height="53" rx="4"/>
    <path class="trace-selected" d="M300 120h26m-26 10h26m-26 10h18"/>
  </g>
  <g class="plot-label" text-anchor="middle">
    <text x="72" y="248">Passages</text><text x="183" y="248">Retrieve</text><text x="313" y="248">Answer</text>
  </g>`;
}

function audioPlot() {
  const ridges = Array.from({ length: 24 }, (_, row) => {
    const points = Array.from({ length: 153 }, (_, i) => {
      const t = i / 152;
      const envelope = Math.sin(t * Math.PI) ** 1.5;
      const sample = Math.sin(33 * t + 4 * Math.sin(11 * t)) + 0.35 * Math.sin(92 * t);
      const x = 31 + t * 326 + row * 0.65;
      const y = 80 + row * 4.3 - sample * envelope * 44;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `<polyline pathLength="1" points="${points.join(' ')}" opacity="${(0.32 + row * 0.026).toFixed(2)}"/>`;
  });
  return `<g class="wave-ridges" fill="none">${ridges.join('')}</g>
    <text class="plot-label" x="200" y="248" text-anchor="middle">Amplitude over time</text>`;
}

export function initHeroStudy() {
  const figure = document.querySelector('.hero-study');
  const plot = figure.querySelector('.study-plot');
  const latency = plot.firstElementChild;
  const selector = figure.querySelector('.study-selector');
  const caption = figure.querySelector('figcaption');
  const plots = { latency };
  selector.hidden = false;
  function show(key) {
    if (!plots[key]) {
      const svg = latency.cloneNode(false);
      svg.dataset.plot = key;
      svg.innerHTML = key === 'retrieval' ? retrievalPlot() : audioPlot();
      plots[key] = svg;
    }
    plot.replaceChildren(plots[key]);
    caption.querySelector('strong').textContent = studies[key].title;
    caption.querySelector('span').textContent = studies[key].description;
    for (const button of selector.children) {
      button.setAttribute('aria-pressed', String(button.dataset.study === key));
    }
  }
  const requested = new URLSearchParams(location.search).get('study') || figure.dataset.defaultStudy;
  if (Object.hasOwn(studies, requested) && requested !== 'latency') show(requested);
  for (const button of selector.children) {
    button.addEventListener('click', () => show(button.dataset.study));
  }
}
