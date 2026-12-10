import { mountFrameStudy, mountSignalStudy } from './studies.js';
import {
  initContactAndCopy,
  initNavigation,
  initRevealAndDecoder,
  initSkillQuery,
  initTheme,
} from './effects.js';

document.documentElement.classList.add('js');

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

initTheme();
initNavigation();
initRevealAndDecoder(motion);
initSkillQuery();
initContactAndCopy();

import('./space-core.js')
  .then(({ mountSpaceCore }) => {
    mountSpaceCore(document.querySelector('.space-stage'), document.querySelector('.motion-control'), motion);
  })
  .catch(() => {
    /* Static space orbital artwork remains visible without WebGL. */
  });

let laptopDevice = null;
const frameStudy = mountFrameStudy(() => {
  laptopDevice?.updateTexture(0);
});

let phoneDevice = null;
const signalStudy = mountSignalStudy(view => {
  phoneDevice?.focusPhone(view);
});

// The flat previews work immediately. Load the 3D renderer as each project approaches.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      import('./devices.js').then(({ mountDeviceScene }) => {
        const type = target.dataset.deviceHost;
        if (type === 'laptop' && frameStudy) {
          laptopDevice = mountDeviceScene(target, { type, canvases: [frameStudy.canvas], motion });
        } else if (signalStudy) {
          phoneDevice = mountDeviceScene(target, {
            type, canvases: [signalStudy.waveCanvas, signalStudy.specCanvas], motion,
          });
          phoneDevice?.focusPhone(signalStudy.getView());
        }
      }).catch(() => { /* Keep the interactive flat previews. */ });
    }
  }, { rootMargin: '280px' });
  document.querySelectorAll('[data-device-host]').forEach(host => observer.observe(host));
}
