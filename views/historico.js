const bancoDAO = require('../controle/bancoDAO');
const { esc, paraBR } = require('./helpers');
const { layout, brandBar } = require('./layout');

function celulaTexto(texto) {
  const t = esc(texto);
  return `
    <details class="cell expandable">
      <summary><span class="clamp">${t || '—'}</span></summary>
      <div class="full">${t || '—'}</div>
    </details>`;
}

function celulaImagens(imagens) {
  if (!imagens.length) {
    return '<div class="cell media"><span class="empty">—</span></div>';
  }
  const [primeira] = imagens;
  const extras = imagens.length - 1;
  return `
    <div class="cell media">
      <a class="thumb" href="/imagem?id=${primeira.id}" target="_blank"
         title="Abrir imagem: ${esc(primeira.nome)}">
        <img src="/imagem?id=${primeira.id}" alt="${esc(primeira.nome)}">
      </a>
      ${extras > 0 ? `<span class="badge">+${extras}</span>` : ''}
    </div>`;
}

async function renderHistorico(dispositivo, historico, mensagem = '', filtro = '') {
  const termo = String(filtro || '').trim();
  const imagens = await bancoDAO.listarImagensPorDispositivo(dispositivo.id);

  const porHistorico = new Map();
  for (const img of imagens) {
    if (!porHistorico.has(img.historico_id)) porHistorico.set(img.historico_id, []);
    porHistorico.get(img.historico_id).push(img);
  }

  const linhas = historico.length
    ? historico.map(h => `
      <div class="maint-row">
        <div class="cell id">${esc(h.id)}</div>
        ${celulaTexto(h.relato_usuario)}
        ${celulaTexto(h.manutencao)}
        <div class="cell neutral">${paraBR(h.data)}</div>
        <div class="cell neutral">${esc(h.tecnico) || '—'}</div>
        ${celulaImagens(porHistorico.get(h.id) || [])}
        <a class="cell action" href="/editar-historico?id=${encodeURIComponent(h.id)}">Editar</a>
        <a class="cell action danger"
           href="/excluir-historico?id=${encodeURIComponent(h.id)}&dispositivo_id=${dispositivo.id}"
           onclick="return confirm('Excluir este registro?')">Excluir</a>
      </div>`).join('')
    : `<div class="empty-state">${termo
        ? 'Nenhum registro encontrado para a busca.'
        : 'Nenhuma manutenção registrada ainda.'}</div>`;

  const body = `
  <div class="page">
    ${brandBar()}
    <header class="toolbar">
      <a class="btn btn--wide btn--primary" href="/nova-manutencao?dispositivo_id=${dispositivo.id}">Cadastrar Nova Manutenção</a>
      <form class="search" method="GET" action="/historico">
        <input type="hidden" name="dispositivo_id" value="${dispositivo.id}">
        <label for="busca">Buscar</label>
        <input id="busca" type="search" name="q" value="${esc(termo)}"
               placeholder="Relato, manutenção, técnico ou ID">
        ${termo ? `<a class="clear" href="/historico?dispositivo_id=${dispositivo.id}">Limpar</a>` : ''}
        <button class="btn btn-search" type="submit" aria-label="Buscar" title="Buscar">&#8594;</button>
      </form>
    </header>
    <main class="panel">
      ${mensagem ? `<p class="alert">${esc(mensagem)}</p>` : ''}
      <div class="panel-head">
        <p class="panel-context">Dispositivo <strong>#${dispositivo.id}</strong> — ${esc(dispositivo.descricao)}</p>
        <a class="panel-back" href="/">← Todos os dispositivos</a>
      </div>
      <div class="list">${linhas}</div>
    </main>
  </div>`;

  return layout('Histórico do Dispositivo', body);
}

module.exports = renderHistorico;
