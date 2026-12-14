const catalogApi = location.origin === 'http://127.0.0.1:8472' ? 'http://127.0.0.1:8473' : 'https://xnori-catalog.pages.dev';
async function catalogRequest(path, options = {}) {
  const response = await fetch(catalogApi + path, {signal:AbortSignal.timeout(12000), ...options});
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Ошибка сервера'), {status:response.status});
  return result;
}
