(() => {
  const setting = document.querySelector('#effects-quality');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 740px)');
  const saved = cityData.read('effects-quality');
  setting.value = ['auto', 'low', 'high'].includes(saved) ? saved : 'auto';

  function lowQuality() {
    if (setting.value === 'low') return true;
    if (setting.value === 'high') return false;
    return reducedMotion.matches || compact.matches ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
      (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);
  }
  function apply() {
    const quality = lowQuality() ? 'low' : 'high';
    document.documentElement.dataset.effectsQuality = quality;
    window.dispatchEvent(new CustomEvent('effects-quality-change', { detail: quality }));
  }
  setting.addEventListener('change', () => {
    cityData.write('effects-quality', setting.value);
    apply();
  });
  compact.addEventListener('change', apply);
  reducedMotion.addEventListener('change', apply);
  apply();
  window.effectQuality = { isLow: lowQuality };
})();
