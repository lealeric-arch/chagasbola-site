// Formulários dos canais de participação (Fale com o Chagas, Sugira uma lei, Agende um encontro)
(function () {
  const $ = s => document.querySelector(s);
  const form = $('#form');
  const tipo = form.dataset.tipo;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  fetch('/api/config').then(r => r.json()).then(cfg => {
    const canal = cfg.canais[tipo];
    const box = $('#assuntos');
    if (box) box.innerHTML = canal.assuntos.map((a, i) =>
      `<label><input type="radio" name="assunto" value="${esc(a)}" id="assunto${i}"><span>${esc(a)}</span></label>`).join('');
    const b = $('#bairro');
    if (b) b.innerHTML += cfg.bairros.map(x => `<option>${esc(x)}</option>`).join('');
    const g = cfg.gabinete || {};
    const ct = $('#contato');
    if (ct) {
      const linhas = [];
      if (g.telefone) linhas.push(`<div><strong>Telefone:</strong> <span>${esc(g.telefone)}</span></div>`);
      if (cfg.whatsapp) linhas.push(`<div><strong>WhatsApp:</strong> <span>${esc(cfg.whatsapp)}</span></div>`);
      if (g.email) linhas.push(`<div><strong>E-mail:</strong> <span>${esc(g.email)}</span></div>`);
      if (g.endereco) linhas.push(`<div><strong>Endereço:</strong> <span>${esc(g.endereco)}</span></div>`);
      ct.innerHTML = linhas.join('');
      ct.closest('section').hidden = !linhas.length;
    }
  });

  const tel = $('#telefone');
  tel && tel.addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) v = `(${v.slice(0, 2)}) ${v.slice(2, v.length > 10 ? 7 : 6)}-${v.slice(v.length > 10 ? 7 : 6)}`;
    else if (v.length > 2) v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
    e.target.value = v;
  });
  const dp = $('#data_preferida');
  if (dp) { const d = new Date(Date.now() + 2 * 864e5); dp.min = d.toISOString().slice(0, 10); }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const erro = $('#erro'); erro.hidden = true;
    if (!$('#aceite').checked) { erro.textContent = 'Marque a autorização de uso dos dados para continuar.'; erro.hidden = false; return; }
    const dados = Object.fromEntries(new FormData(form).entries());
    dados.tipo = tipo;
    if (!dados.assunto) { erro.textContent = 'Escolha o assunto.'; erro.hidden = false; return; }
    const btn = form.querySelector('button[type=submit]'); const rot = btn.textContent;
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const r = await fetch('/api/manifestacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'Não foi possível enviar. Tente novamente.');
      $('#protocolo').textContent = j.protocolo;
      const link = $('#linkConsulta'); if (link) link.href = '/consulta?p=' + encodeURIComponent(j.protocolo);
      form.hidden = true; $('#ok').hidden = false; window.scrollTo({ top: 0 });
    } catch (err) { erro.textContent = err.message; erro.hidden = false; }
    finally { btn.disabled = false; btn.textContent = rot; }
  });

  const cp = $('#btnCopiar');
  cp && cp.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#protocolo').textContent); cp.textContent = 'Copiado!'; }
    catch { const r = document.createRange(); r.selectNodeContents($('#protocolo')); getSelection().removeAllRanges(); getSelection().addRange(r); }
  });
})();
