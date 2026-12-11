const bancoDAO = require('../controle/bancoDAO');
const { esc } = require('./helpers');
const { layout, brandBar } = require('./layout');

async function renderForm(mensagem = '', filtro = '') {
  const termo = String(filtro || '').trim();
  const dispositivos = await bancoDAO.listarDispositivos(termo);

  const linhas = dispositivos.length
    ? dispositivos.map(d => `
      <div class="device-row">
        <div class="cell id">#${d.id}</div>
        <div class="cell name">
          <a href="/historico?dispositivo_id=${d.id}">${esc(d.descricao)}</a>
        </div>
        <a class="cell action" href="/historico?dispositivo_id=${d.id}">Histórico</a>
        <a class="cell action" href="/editar-dispositivo?id=${d.id}">Editar</a>
        <a class="cell action danger" href="/excluir-dispositivo?id=${d.id}"
           onclick="return confirm('Excluir o dispositivo e todo o histórico?')">Excluir</a>
      </div>`).join('')
    : `<div class="empty-state">${termo
        ? 'Nenhum dispositivo encontrado para a busca.'
        : 'Nenhum dispositivo cadastrado ainda.'}</div>`;

  const body = `
  <div class="page">
    ${brandBar()}
    <header class="toolbar">
      <a class="btn btn--wide btn--primary" href="/novo-dispositivo">Cadastrar Novo Dispositivo</a>
      <form class="search" method="GET" action="/">
        <label for="busca">Buscar</label>
        <input id="busca" type="search" name="q" value="${esc(termo)}"
               placeholder="Nome ou ID do dispositivo">
        ${termo ? '<a class="clear" href="/">Limpar</a>' : ''}
        <button class="btn btn-search" type="submit" aria-label="Buscar" title="Buscar">&#8594;</button>
      </form>
    </header>
    <main class="panel">
      ${mensagem ? `<p class="alert">${esc(mensagem)}</p>` : ''}
      <div class="list">${linhas}</div>
    </main>
  </div>`;

  return layout('Dispositivos', body);
}

module.exports = renderForm;
