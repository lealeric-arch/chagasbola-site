// Fala, Chagas! — site chagasbola.com.br: liga as telas ao servidor do gabinete (Google Apps Script).
(function () {
  const API = 'https://script.google.com/macros/s/AKfycbzRCewgxnj8nCQWzKJyuKfiFLtISK5BN_W6SGqjnEvEH3hrvnQVbx8XHoZpylPnqjJTxg/exec';
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, opt = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const path = url.startsWith(location.origin) ? url.slice(location.origin.length) : url;
    if (!path.startsWith('/api/')) return origFetch(input, opt);
    let body = null; try { body = opt.body ? JSON.parse(opt.body) : null; } catch (e) {}
    const token = sessionStorage.getItem('cb_token');
    let j;
    try {
      const r = await origFetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ path, method: (opt.method || 'GET').toUpperCase(), body, token }) });
      j = await r.json();
    } catch (e) { j = { status: 503, body: { erro: 'Sem conexão com o gabinete. Verifique a internet e tente de novo.' } }; }
    if (path === '/api/login' && j.status === 200 && j.body.token) sessionStorage.setItem('cb_token', j.body.token);
    if (path === '/api/logout' || j.status === 401) sessionStorage.removeItem('cb_token');
    return new Response(JSON.stringify(j.body), { status: j.status, headers: { 'Content-Type': 'application/json' } });
  };
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[href="/api/admin/export.csv"]').forEach(a => a.remove());
    new MutationObserver(() => document.querySelectorAll('a[href$="apoios.csv"]').forEach(a => a.remove())).observe(document.body, { childList: true, subtree: true });
  });
})();
