const { esc } = require('./helpers');
const { layout, brandBar } = require('./layout');

// Formulário único para cadastrar e editar dispositivos.
// item = null -> cadastro; item preenchido -> edição.
function renderDispositivoForm(item = null, mensagem = '') {
  const editando = !!item;
  const titulo = editando ? `Editar Dispositivo #${item.id}` : 'Cadastro de Dispositivo';

  const body = `
  <div class="page">
    ${brandBar()}
    <form method="POST" action="${editando ? '/atualizar-dispositivo' : '/salvar-dispositivo'}">
      ${editando ? `<input type="hidden" name="id" value="${item.id}">` : ''}
      <header class="toolbar">
        <a class="btn" href="/">&#8592; Voltar</a>
        <div class="toolbar-title">${titulo}</div>
        <button class="btn btn--submit btn--primary" type="submit">${editando ? 'Salvar' : 'Cadastrar'}</button>
      </header>
      <main class="panel">
        ${mensagem ? `<p class="alert">${esc(mensagem)}</p>` : ''}
        <div class="field">
          <label for="descricao">Nome do dispositivo</label>
          <input id="descricao" type="text" name="descricao" required autofocus
                 value="${esc(item ? item.descricao : '')}"
                 placeholder="Ex.: Notebook Dell Latitude 5420">
        </div>
      </main>
    </form>
  </div>`;

  return layout(titulo, body);
}

module.exports = renderDispositivoForm;
