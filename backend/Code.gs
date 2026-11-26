// Fala, Chagas! — backend do site chagasbola.com.br (Google Apps Script)
var TOKEN = null;

  const SENHA = '__SENHA__';
  const BAIRROS = ['Taquara','Freguesia','Gardênia Azul','Pechincha','Anil','Curicica','Tanque','Praça Seca','Vila Valqueire','Cidade de Deus','Rio das Pedras','Itanhangá','Jacarepaguá (outros)','Barra da Tijuca','Recreio','Vargem Grande','Vargem Pequena','Camorim','Campo Grande','Bangu','Realengo','Outro bairro'];
  const CATEGORIAS = [
    { id: 'iluminacao', nome: 'Iluminação pública', orgao: 'Rioluz' },
    { id: 'asfalto', nome: 'Buraco / asfalto / calçada', orgao: 'Seconserva' },
    { id: 'seguranca', nome: 'Segurança pública', orgao: 'PMERJ / Segurança Presente' },
    { id: 'saude', nome: 'Saúde (posto, UPA, remédio)', orgao: 'SMS' },
    { id: 'lixo', nome: 'Lixo / limpeza urbana', orgao: 'Comlurb' },
    { id: 'agua', nome: 'Água / esgoto / alagamento', orgao: 'Águas do Rio / Rio-Águas' },
    { id: 'arvore', nome: 'Poda de árvore / praça', orgao: 'Fundação Parques e Jardins' },
    { id: 'transito', nome: 'Trânsito / sinalização / ônibus', orgao: 'CET-Rio / SMTR' },
    { id: 'educacao', nome: 'Educação (escola, creche)', orgao: 'SME' },
    { id: 'social', nome: 'Assistência social', orgao: 'SMAS' },
    { id: 'ordem', nome: 'Ordem pública / ambulantes / barulho', orgao: 'Seop / Guarda Municipal' },
    { id: 'animais', nome: 'Animais / zoonoses', orgao: 'SMPDA' },
    { id: 'outro', nome: 'Outro assunto', orgao: '' }
  ];
  const STATUS = ['Recebida','Em análise','Encaminhada','Em andamento','Resolvida','Arquivada'];
  const PRIORIDADES = ['Baixa','Normal','Alta','Urgente'];
  const K = 'falachagas_db_v1';
  const CANAIS = {
    mensagem: { nome: 'Fale com o Chagas', assuntos: ['Sugestão', 'Elogio', 'Crítica', 'Reclamação', 'Pedido de informação', 'Denúncia'], status: ['Recebida', 'Em análise', 'Respondida', 'Arquivada'], inicial: 'Recebida' },
    sugestao_lei: { nome: 'Sugestão de lei', assuntos: ['Segurança pública', 'Saúde', 'Educação', 'Transporte e mobilidade', 'Meio ambiente', 'Esporte e lazer', 'Cultura', 'Assistência social', 'Defesa do consumidor', 'Proteção animal', 'Urbanismo e obras', 'Outro tema'], status: ['Recebida', 'Em estudo', 'Virou projeto de lei', 'Não aproveitada'], inicial: 'Recebida' },
    agenda: { nome: 'Pedido de encontro', assuntos: ['Reunião no gabinete', 'Visita do vereador ao bairro', 'Convite para evento', 'Reunião com associação/entidade', 'Visita guiada à Câmara (grupo ou escola)'], status: ['Solicitada', 'Confirmada', 'Realizada', 'Não foi possível'], inicial: 'Solicitada' },
    consumidor: { nome: 'Reclamação de consumidor', assuntos: ['Energia elétrica', 'Água e esgoto', 'Gás', 'Telefone e internet', 'Banco ou cartão', 'Plano de saúde', 'Transporte público', 'Comércio e serviços', 'Outro'], status: ['Recebida', 'Em análise', 'Empresa notificada', 'Encaminhada à Comissão do Consumidor', 'Resolvida', 'Arquivada'], inicial: 'Recebida' },
    iniciativa: { nome: 'Proposta de lei popular', assuntos: ['Projeto de lei', 'Emenda à Lei Orgânica', 'Emenda a projeto em tramitação'], status: ['Recebida', 'Em estudo', 'Coleta de assinaturas', 'Protocolada na Câmara', 'Não aproveitada'], inicial: 'Recebida' }
  };
  const GABINETE = { telefone: '', email: '', endereco: 'Câmara Municipal do Rio de Janeiro — Palácio Pedro Ernesto, Praça Floriano, s/nº, Cinelândia' };

  const agora = () => new Date().toISOString();
  function load() {
    try { const d = JSON.parse(dbFile().getBlob().getDataAsString('UTF-8')); if (d && d.demandas) return d; } catch (e) {}
    return { seq: 0, proto: 0, demandas: [], manifestacoes: [], mseq: 0, campanhas: [], cseq: 0, v12: 1 };
  }
  function save(db) { dbFile().setContent(JSON.stringify(db)); }
  function seed() {
    const db = { seq: 0, proto: 0, demandas: [], manifestacoes: [], mseq: 0, campanhas: [], cseq: 0, v12: 1 };
    const ex = [
      ['Exemplo — Maria S.', '21998765432', 'Taquara', 'iluminacao', 'Rua Tirol, 500, em frente à padaria', 'Poste apagado há duas semanas, rua escura à noite.', 'Encaminhada', 'Alta', 'Rioluz', 6],
      ['Exemplo — João P.', '21987654321', 'Freguesia', 'asfalto', 'Estrada dos Três Rios, 1200', 'Buraco grande na pista, motos já caíram.', 'Recebida', 'Normal', '', 2],
      ['Exemplo — Ana L.', '21991234567', 'Gardênia Azul', 'seguranca', 'Ponto de ônibus da Av. Isabel Domingues', 'Assaltos frequentes à noite no ponto de ônibus.', 'Em andamento', 'Urgente', 'Segurança Presente', 4],
      ['Exemplo — Carlos R.', '21976543210', 'Pechincha', 'lixo', 'Rua Godofredo Viana, esquina com Mapendi', 'Lixo acumulado na calçada há 5 dias.', 'Resolvida', 'Normal', 'Comlurb', 12]
    ];
    ex.forEach(([nome, tel, bairro, cat, end, desc, st, pri, org, dias]) => {
      const ts = new Date(Date.now() - dias * 864e5).toISOString();
      const d = novo(db, { nome, telefone: tel, bairro, categoria: cat, endereco: end, descricao: desc }, ts);
      d.status = st; d.prioridade = pri; d.orgao_encaminhado = org || null;
      if (org) d.historico.push({ data: ts, autor: 'Gabinete', tipo: 'status', texto: `Demanda encaminhada para ${org}.`, publico: 1 });
    });
    seedParticipacao(db);
    save(db); return db;
  }
  function proximoProtocolo(db, ts) { db.proto = (db.proto || 0) + 1; return `CB-${new Date(ts).getFullYear()}-${String(db.proto).padStart(5, '0')}`; }
  function seedParticipacao(db) {
    const ts = new Date(Date.now() - 3 * 864e5).toISOString();
    db.campanhas.push({ id: ++db.cseq, titulo: 'Exemplo — Segurança Presente em toda Jacarepaguá', descricao: 'Pedimos ao Governo do Estado a ampliação da Operação Segurança Presente para todos os bairros de Jacarepaguá: Taquara, Freguesia, Pechincha, Anil, Curicica, Tanque, Praça Seca e Gardênia Azul.', meta: 5000, ativa: 1, criado_em: ts,
      apoios: [{ nome: 'Exemplo — Rita M.', telefone: '21990001111', bairro: 'Taquara', email: null, criado_em: ts }, { nome: 'Exemplo — Paulo S.', telefone: '21990002222', bairro: 'Anil', email: null, criado_em: ts }] });
    novaManif(db, { tipo: 'sugestao_lei', assunto: 'Esporte e lazer', nome: 'Exemplo — Lúcia F.', telefone: '21990003333', email: null, bairro: null,
      texto: 'Instalar academias da terceira idade em todas as praças de Jacarepaguá, com professor de educação física duas vezes por semana.',
      extras: { titulo: 'Academias ao ar livre nas praças', tipo_pessoa: 'Pessoa Física' } }, ts);
    const c1 = novaManif(db, { tipo: 'consumidor', assunto: 'Energia elétrica', nome: 'Exemplo — Sônia A.', telefone: '21990004444', email: null, bairro: 'Curicica',
      texto: 'Conta de luz veio três vezes maior que o normal e a rua ficou dois dias sem energia. Já reclamei e não resolveram.',
      extras: { empresa: 'Light', protocolo_empresa: '20261103552', titulo: 'Light', resposta_por: 'WhatsApp' } }, ts);
    c1.status = 'Empresa notificada'; c1.historico.push({ data: ts, autor: 'Gabinete', tipo: 'status', texto: 'Gabinete enviou ofício à Light pedindo revisão da conta.', publico: 1 });
    novaManif(db, { tipo: 'iniciativa', assunto: 'Projeto de lei', nome: 'Exemplo — Associação de Moradores da Taquara', telefone: '21990005555', email: null, bairro: 'Taquara',
      texto: 'Criar câmeras de monitoramento ligadas à Guarda Municipal na saída de todas as escolas municipais.',
      extras: { titulo: 'Escola Segura: câmeras na porta das escolas', entidade: 'Associação de Moradores da Taquara', apoiadores: 1200 } }, ts);
  }
  function novaManif(db, m, ts) {
    const c = CANAIS[m.tipo];
    const r = { id: ++db.mseq, protocolo: proximoProtocolo(db, ts), tipo: m.tipo, assunto: m.assunto, criado_em: ts, atualizado_em: ts, nome: m.nome, telefone: m.telefone,
      email: m.email, bairro: m.bairro, texto: m.texto, extras: m.extras || {}, status: c.inicial, responsavel: null,
      historico: [{ data: ts, autor: 'Sistema', tipo: 'status', texto: `${c.nome} recebida pelo gabinete.`, publico: 1 }] };
    db.manifestacoes.push(r); return r;
  }
  function novo(db, b, ts) {
    db.seq += 1;
    const d = { id: db.seq, protocolo: proximoProtocolo(db, ts), criado_em: ts, atualizado_em: ts,
      nome: b.nome, telefone: b.telefone, email: b.email || null, bairro: b.bairro, endereco: b.endereco, categoria: b.categoria,
      descricao: b.descricao, foto: b.foto || null, status: 'Recebida', prioridade: 'Normal', responsavel: null, orgao_encaminhado: null,
      lat: b.lat ?? null, lng: b.lng ?? null,
      historico: [{ data: ts, autor: 'Sistema', tipo: 'status', texto: 'Demanda recebida pelo gabinete.', publico: 1 }] };
    db.demandas.push(d); return d;
  }
  const authed = () => !!(TOKEN && CacheService.getScriptCache().get('s_' + TOKEN));
  const res = (status, body) => ({ status, body });
  const limpar = (s, m = 2000) => String(s ?? '').trim().slice(0, m);
  const dig = s => String(s ?? '').replace(/\D/g, '');

  function api(path, method, body) {
    const db = load();
    const u = parseUrl(path);
    const p = u.pathname;
    if (p === '/api/config') return res(200, { bairros: BAIRROS, categorias: CATEGORIAS, status: STATUS, prioridades: PRIORIDADES, whatsapp: '', gabinete: GABINETE, canais: CANAIS });
    if (p === '/api/demandas' && method === 'POST') {
      const b = body || {};
      const d0 = { nome: limpar(b.nome, 120), telefone: dig(b.telefone), email: limpar(b.email, 120), bairro: limpar(b.bairro), endereco: limpar(b.endereco, 300), categoria: limpar(b.categoria), descricao: limpar(b.descricao), lat: b.lat, lng: b.lng, foto: salvarFoto(b.foto) };
      if (d0.nome.length < 3) return res(400, { erro: 'Informe seu nome.' });
      if (d0.telefone.length < 10 || d0.telefone.length > 11) return res(400, { erro: 'Informe um telefone/WhatsApp válido com DDD.' });
      if (!BAIRROS.includes(d0.bairro)) return res(400, { erro: 'Selecione o bairro.' });
      if (d0.endereco.length < 5) return res(400, { erro: 'Informe o endereço ou ponto de referência.' });
      if (!CATEGORIAS.some(c => c.id === d0.categoria)) return res(400, { erro: 'Selecione o tipo de demanda.' });
      if (d0.descricao.length < 10) return res(400, { erro: 'Descreva a demanda com mais detalhes.' });
      const d = novo(db, d0, agora());
      save(db);
      return res(201, { protocolo: d.protocolo, criado_em: d.criado_em });
    }
    let m;
    if ((m = p.match(/^\/api\/protocolo\/(.+)$/))) {
      const pr = decodeURIComponent(m[1]).toUpperCase();
      const mf = db.manifestacoes.find(x => x.protocolo === pr);
      if (mf) return res(200, { demanda: { protocolo: mf.protocolo, criado_em: mf.criado_em, atualizado_em: mf.atualizado_em, bairro: mf.bairro || '—', status: mf.status, orgao_encaminhado: null, canal: mf.tipo,
        categoria_nome: `${CANAIS[mf.tipo].nome} · ${mf.assunto}${mf.extras.titulo ? ' — ' + mf.extras.titulo : ''}` },
        historico: mf.historico.filter(h => h.publico).sort((a, b) => a.data.localeCompare(b.data)).map(({ data, tipo, texto }) => ({ data, tipo, texto })) });
      const d = db.demandas.find(x => x.protocolo === pr);
      if (!d) return res(404, { erro: 'Protocolo não encontrado.' });
      return res(200, { demanda: { protocolo: d.protocolo, criado_em: d.criado_em, atualizado_em: d.atualizado_em, bairro: d.bairro, categoria: d.categoria, status: d.status, orgao_encaminhado: d.orgao_encaminhado, categoria_nome: CATEGORIAS.find(c => c.id === d.categoria)?.nome },
        historico: d.historico.filter(h => h.publico).sort((a, b) => a.data.localeCompare(b.data)).map(({ data, tipo, texto }) => ({ data, tipo, texto })) });
    }
    if (p === '/api/login') { const senha = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD') || SENHA; if (String(body?.senha) !== senha) { Utilities.sleep(800); return res(401, { erro: 'Senha incorreta.' }); } const t = Utilities.getUuid(); CacheService.getScriptCache().put('s_' + t, '1', 21600); return res(200, { ok: true, token: t }); }
    if (p === '/api/logout') { if (TOKEN) CacheService.getScriptCache().remove('s_' + TOKEN); return res(200, { ok: true }); }
    if (p === '/api/me') return res(200, { autenticado: authed() });
    if (p.startsWith('/api/admin')) {
      if (!authed()) return res(401, { erro: 'Não autenticado' });
      const q = Object.fromEntries(u.searchParams);
      if (p === '/api/admin/stats') {
        const cnt = (f) => { const o = {}; db.demandas.forEach(d => { o[d[f]] = (o[d[f]] || 0) + 1; }); return Object.entries(o).map(([k, n]) => ({ [f]: k, n })).sort((a, b) => b.n - a.n); };
        const lim = new Date(Date.now() - 30 * 864e5).toISOString();
        return res(200, { total: db.demandas.length, abertas: db.demandas.filter(d => !['Resolvida', 'Arquivada'].includes(d.status)).length,
          ultimos30: db.demandas.filter(d => d.criado_em >= lim).length, porStatus: cnt('status'), porBairro: cnt('bairro').slice(0, 12), porCategoria: cnt('categoria'), porDia: [] });
      }
      if (p === '/api/admin/demandas') {
        let l = db.demandas.slice();
        ['status', 'bairro', 'categoria', 'prioridade'].forEach(f => { if (q[f]) l = l.filter(d => d[f] === q[f]); });
        if (q.q) { const s = q.q.toLowerCase(); l = l.filter(d => [d.protocolo, d.nome, d.endereco, d.descricao, d.telefone].some(v => String(v || '').toLowerCase().includes(s))); }
        l.sort((a, b) => b.criado_em.localeCompare(a.criado_em));
        return res(200, l.map(d => ({ id: d.id, protocolo: d.protocolo, criado_em: d.criado_em, atualizado_em: d.atualizado_em, nome: d.nome, telefone: d.telefone, bairro: d.bairro, endereco: d.endereco, categoria: d.categoria, status: d.status, prioridade: d.prioridade, responsavel: d.responsavel, orgao_encaminhado: d.orgao_encaminhado, tem_foto: d.foto ? 1 : 0, resumo: d.descricao.slice(0, 140) })));
      }
      if ((m = p.match(/^\/api\/admin\/demandas\/(\d+)$/))) {
        const d = db.demandas.find(x => x.id === +m[1]);
        if (!d) return res(404, { erro: 'Não encontrada' });
        if (method === 'GET') return res(200, { ...d, foto: lerFoto(d.foto), historico: d.historico.slice().sort((a, b) => b.data.localeCompare(a.data)) });
        if (method === 'DELETE') { db.demandas = db.demandas.filter(x => x !== d); save(db); return res(200, { ok: true }); }
        if (method === 'PATCH') {
          const b = body || {}; const ts = agora(); const autor = limpar(b.autor, 60) || 'Gabinete';
          const log = (tipo, texto, pub) => d.historico.push({ data: ts, autor, tipo, texto, publico: pub ? 1 : 0 });
          let mud = false;
          if (b.status && STATUS.includes(b.status) && b.status !== d.status) { log('status', `Status alterado de "${d.status}" para "${b.status}".`, true); d.status = b.status; mud = true; }
          if (b.prioridade && PRIORIDADES.includes(b.prioridade) && b.prioridade !== d.prioridade) { log('interno', `Prioridade definida como ${b.prioridade}.`, false); d.prioridade = b.prioridade; mud = true; }
          if (b.responsavel !== undefined && limpar(b.responsavel, 80) !== (d.responsavel || '')) { d.responsavel = limpar(b.responsavel, 80) || null; log('interno', `Responsável: ${d.responsavel || '—'}.`, false); mud = true; }
          if (b.orgao_encaminhado !== undefined && limpar(b.orgao_encaminhado, 120) !== (d.orgao_encaminhado || '')) { d.orgao_encaminhado = limpar(b.orgao_encaminhado, 120) || null; if (d.orgao_encaminhado) log('status', `Demanda encaminhada para ${d.orgao_encaminhado}.`, true); mud = true; }
          if (b.nota) { log(b.nota_publica ? 'resposta' : 'interno', limpar(b.nota), !!b.nota_publica); mud = true; }
          if (mud) d.atualizado_em = ts;
          save(db); return res(200, { ok: true });
        }
      }
    }
    const part = participacao(db, u, p, method, body);
    if (part) return part;
    return res(404, { erro: 'Rota não encontrada' });
  }

  function pessoa(b, exigirBairro) {
    const nome = limpar(b.nome, 120), telefone = dig(b.telefone), email = limpar(b.email, 120), bairro = limpar(b.bairro, 60);
    if (nome.length < 3) return { erro: 'Informe seu nome.' };
    if (telefone.length < 10 || telefone.length > 11) return { erro: 'Informe um telefone/WhatsApp válido com DDD.' };
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erro: 'O e-mail informado não é válido.' };
    if (exigirBairro && !BAIRROS.includes(bairro)) return { erro: 'Selecione o bairro.' };
    return { nome, telefone, email: email || null, bairro: bairro || null };
  }
  function extrasDe(tipo, b) {
    if (tipo === 'sugestao_lei') return { titulo: limpar(b.titulo, 140), nascimento: limpar(b.nascimento, 10), cep: dig(b.cep).slice(0, 8), endereco: limpar(b.endereco, 200),
      tipo_pessoa: b.tipo_pessoa === 'Pessoa Jurídica' ? 'Pessoa Jurídica' : 'Pessoa Física', entidade: limpar(b.entidade, 140) };
    if (tipo === 'agenda') return { data_preferida: limpar(b.data_preferida, 10), periodo: ['Manhã', 'Tarde', 'Noite', 'Qualquer horário'].includes(b.periodo) ? b.periodo : 'Qualquer horário',
      participantes: Math.max(1, Math.min(5000, parseInt(b.participantes, 10) || 1)), local: limpar(b.local, 200), entidade: limpar(b.entidade, 140) };
    if (tipo === 'consumidor') { const empresa = limpar(b.empresa, 120); return { empresa, titulo: empresa, protocolo_empresa: limpar(b.protocolo_empresa, 60), data_ocorrido: limpar(b.data_ocorrido, 10),
      resposta_por: ['WhatsApp', 'Ligação', 'E-mail'].includes(b.resposta_por) ? b.resposta_por : 'WhatsApp' }; }
    if (tipo === 'iniciativa') return { titulo: limpar(b.titulo, 140), entidade: limpar(b.entidade, 140), apoiadores: Math.max(0, Math.min(10000000, parseInt(b.apoiadores, 10) || 0)) };
    return { resposta_por: ['WhatsApp', 'Ligação', 'E-mail'].includes(b.resposta_por) ? b.resposta_por : 'WhatsApp' };
  }
  function participacao(db, u, p, method, body) {
    let m; const b = body || {};
    if (p === '/api/manifestacoes' && method === 'POST') {
      const c = CANAIS[b.tipo]; if (!c) return res(400, { erro: 'Canal inválido.' });
      const pe = pessoa(b, !['sugestao_lei', 'iniciativa'].includes(b.tipo)); if (pe.erro) return res(400, pe);
      const assunto = limpar(b.assunto, 60); if (!c.assuntos.includes(assunto)) return res(400, { erro: 'Selecione o assunto.' });
      const texto = limpar(b.texto, 4000); if (texto.length < 10) return res(400, { erro: 'Escreva com um pouco mais de detalhe.' });
      const extras = extrasDe(b.tipo, b);
      if (b.tipo === 'sugestao_lei' && extras.titulo.length < 5) return res(400, { erro: 'Dê um título curto para a sua ideia de lei.' });
      if (b.tipo === 'iniciativa' && extras.titulo.length < 5) return res(400, { erro: 'Dê um nome curto para a sua causa.' });
      if (b.tipo === 'consumidor' && extras.empresa.length < 2) return res(400, { erro: 'Informe o nome da empresa.' });
      if (b.tipo === 'agenda' && !/^\d{4}-\d{2}-\d{2}$/.test(extras.data_preferida)) return res(400, { erro: 'Escolha uma data de preferência.' });
      const r = novaManif(db, { tipo: b.tipo, assunto, texto, extras, ...pe }, agora()); save(db);
      return res(201, { protocolo: r.protocolo, criado_em: r.criado_em });
    }
    if (p === '/api/campanhas' && method === 'GET')
      return res(200, db.campanhas.filter(c => c.ativa).sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map(({ apoios, ...c }) => ({ ...c, apoios: apoios.length })));
    if ((m = p.match(/^\/api\/campanhas\/(\d+)\/apoio$/)) && method === 'POST') {
      const c = db.campanhas.find(x => x.id === +m[1]); if (!c || !c.ativa) return res(404, { erro: 'Abaixo-assinado não encontrado ou encerrado.' });
      const pe = pessoa(b, true); if (pe.erro) return res(400, pe);
      if (c.apoios.some(a => a.telefone === pe.telefone)) return res(409, { erro: 'Este telefone já apoiou este abaixo-assinado. Obrigado!' });
      c.apoios.push({ ...pe, criado_em: agora() }); save(db); return res(201, { ok: true, apoios: c.apoios.length });
    }
    if (!p.startsWith('/api/admin/')) return null;
    if (!authed()) return res(401, { erro: 'Não autenticado' });
    const q = Object.fromEntries(u.searchParams);
    if (p === '/api/admin/participacao/stats') {
      const abertas = ['Recebida', 'Solicitada', 'Em análise', 'Em estudo', 'Empresa notificada'];
      const porTipo = Object.keys(CANAIS).map(t => ({ tipo: t, n: db.manifestacoes.filter(x => x.tipo === t).length, abertas: db.manifestacoes.filter(x => x.tipo === t && abertas.includes(x.status)).length }));
      return res(200, { porTipo, apoios: db.campanhas.reduce((s, c) => s + c.apoios.length, 0), campanhas: db.campanhas.filter(c => c.ativa).length });
    }
    if (p === '/api/admin/manifestacoes') {
      let l = db.manifestacoes.slice();
      if (q.tipo) l = l.filter(x => x.tipo === q.tipo);
      if (q.status) l = l.filter(x => x.status === q.status);
      if (q.q) { const s = q.q.toLowerCase(); l = l.filter(x => [x.protocolo, x.nome, x.texto, x.telefone, JSON.stringify(x.extras)].some(v => String(v || '').toLowerCase().includes(s))); }
      l.sort((a, b) => b.criado_em.localeCompare(a.criado_em));
      return res(200, l.map(({ historico, texto, ...x }) => ({ ...x, resumo: texto.slice(0, 160) })));
    }
    if ((m = p.match(/^\/api\/admin\/manifestacoes\/(\d+)$/))) {
      const x = db.manifestacoes.find(r => r.id === +m[1]); if (!x) return res(404, { erro: 'Não encontrada' });
      if (method === 'GET') return res(200, { ...x, historico: x.historico.slice().reverse() });
      if (method === 'DELETE') { db.manifestacoes = db.manifestacoes.filter(r => r !== x); save(db); return res(200, { ok: true }); }
      if (method === 'PATCH') {
        const ts = agora(), autor = limpar(b.autor, 60) || 'Gabinete'; let mud = false;
        const log = (tipo, texto, pub) => { x.historico.push({ data: ts, autor, tipo, texto, publico: pub ? 1 : 0 }); mud = true; };
        if (b.status && CANAIS[x.tipo].status.includes(b.status) && b.status !== x.status) { log('status', `Situação alterada de "${x.status}" para "${b.status}".`, true); x.status = b.status; }
        if (b.responsavel !== undefined && limpar(b.responsavel, 80) !== (x.responsavel || '')) { x.responsavel = limpar(b.responsavel, 80) || null; log('interno', `Responsável: ${x.responsavel || '—'}.`, false); }
        if (b.nota) log(b.nota_publica ? 'resposta' : 'interno', limpar(b.nota, 4000), !!b.nota_publica);
        if (mud) x.atualizado_em = ts; save(db); return res(200, { ok: true });
      }
    }
    if (p === '/api/admin/campanhas' && method === 'GET') return res(200, db.campanhas.slice().sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map(({ apoios, ...c }) => ({ ...c, apoios: apoios.length })));
    if (p === '/api/admin/campanhas' && method === 'POST') {
      const titulo = limpar(b.titulo, 140), descricao = limpar(b.descricao, 4000), meta = Math.max(1, parseInt(b.meta, 10) || 1000);
      if (titulo.length < 5 || descricao.length < 20) return res(400, { erro: 'Preencha título (5+ letras) e descrição (20+ letras).' });
      const c = { id: ++db.cseq, titulo, descricao, meta, ativa: 1, criado_em: agora(), apoios: [] }; db.campanhas.push(c); save(db); return res(201, { id: c.id });
    }
    if ((m = p.match(/^\/api\/admin\/campanhas\/(\d+)(\/apoios)?$/))) {
      const c = db.campanhas.find(x => x.id === +m[1]); if (!c) return res(404, { erro: 'Não encontrada' });
      if (m[2]) return res(200, c.apoios.slice().reverse());
      if (method === 'PATCH') { if (b.ativa !== undefined) c.ativa = b.ativa ? 1 : 0; if (b.meta !== undefined) c.meta = Math.max(1, parseInt(b.meta, 10) || c.meta); save(db); return res(200, { ok: true }); }
    }
    return null;
  }


// ---- infraestrutura do servidor ----
function pasta() {
  const pr = PropertiesService.getScriptProperties();
  let id = pr.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('Fala Chagas — dados do site (não apagar)');
  pr.setProperty('FOLDER_ID', f.getId()); return f;
}
function dbFile() {
  const pr = PropertiesService.getScriptProperties();
  let id = pr.getProperty('DB_FILE_ID');
  if (id) { try { return DriveApp.getFileById(id); } catch (e) {} }
  const vazio = { seq: 0, proto: 0, demandas: [], manifestacoes: [], mseq: 0, campanhas: [], cseq: 0, v12: 1 };
  const f = pasta().createFile('falachagas-db.json', JSON.stringify(vazio), 'application/json');
  pr.setProperty('DB_FILE_ID', f.getId()); return f;
}
function salvarFoto(foto) {
  if (typeof foto !== 'string' || !/^data:image\/(png|jpe?g|webp|gif);base64,/.test(foto) || foto.length > 8e6) return null;
  const [cab, b64] = foto.split(',');
  const mime = cab.slice(5, cab.indexOf(';'));
  const f = pasta().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, 'foto-' + Date.now() + '.' + mime.split('/')[1]));
  return 'drive:' + f.getId();
}
function lerFoto(ref) {
  if (!ref || !String(ref).startsWith('drive:')) return ref || null;
  try { const b = DriveApp.getFileById(ref.slice(6)).getBlob(); return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) { return null; }
}
function parseUrl(path) {
  const i = String(path).indexOf('?');
  const pathname = i < 0 ? path : path.slice(0, i);
  const qs = i < 0 ? '' : path.slice(i + 1);
  const searchParams = qs ? qs.split('&').filter(Boolean).map(kv => { const j = kv.indexOf('='); const k = j < 0 ? kv : kv.slice(0, j); const v = j < 0 ? '' : kv.slice(j + 1); return [decodeURIComponent(k.replace(/\+/g, ' ')), decodeURIComponent(v.replace(/\+/g, ' '))]; }) : [];
  return { pathname, searchParams };
}
function saida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return saida({ ok: true, servico: 'Fala, Chagas! API' }); }
function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents); } catch (err) { return saida({ status: 400, body: { erro: 'Requisição inválida.' } }); }
  const path = String(req.path || '');
  if (!path.startsWith('/api/')) return saida({ status: 404, body: { erro: 'Rota não encontrada' } });
  TOKEN = req.token ? String(req.token).slice(0, 64) : null;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return saida(api(path, String(req.method || 'GET').toUpperCase(), req.body || null));
  } catch (err) {
    return saida({ status: 500, body: { erro: 'Erro no servidor. Tente de novo em instantes.' } });
  } finally { try { lock.releaseLock(); } catch (e2) {} }
}
// Rode uma vez no editor para autorizar e criar a pasta/arquivo de dados.
function instalar() { dbFile(); Logger.log('Pasta: ' + pasta().getUrl()); }
