const catalogApi = location.origin === 'http://127.0.0.1:8472' ? 'http://127.0.0.1:8473' : 'https://xnori-catalog.pages.dev';
function projectCover(slug, cover) {
  if (slug === 'slimerush') return 'assets/cover-slimerush.png';
  if (['@neon','@grove'].includes(cover) && ['nexus','draevix','nebula'].includes(slug)) return `assets/cover-${slug}.png`;
  return cover;
}
async function catalogRequest(path, options = {}) {
  const response = await fetch(catalogApi + path, {signal:AbortSignal.timeout(12000), ...options});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Ошибка сервера'), {status:response.status});
  return result;
}
