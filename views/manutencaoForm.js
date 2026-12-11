const { esc, paraISO, hojeISO } = require('./helpers');
const { layout, brandBar } = require('./layout');

// Formulário único para cadastrar e editar manutenções.
// item = null -> cadastro; item preenchido -> edição.
function renderManutencaoForm(dispositivo, item = null, imagens = [], mensagem = '') {
  const editando = !!item;
  const titulo = editando ? `Editar Manutenção ${esc(item.id)}` : 'Cadastro de Manutenção';

  const galeria = editando && imagens.length
    ? `
      <div class="field full">
        <span class="field-label">Imagens anexadas</span>
        <ul class="gallery">
          ${imagens.map(img => `
            <li>
              <a href="/imagem?id=${img.id}" target="_blank" title="Abrir imagem: ${esc(img.nome)}">
                <img src="/imagem?id=${img.id}" alt="${esc(img.nome)}">
              </a>
              <a class="remove"
                 href="/excluir-imagem?id=${img.id}"
                 onclick="return confirm('Excluir esta imagem?')">Excluir imagem</a>
            </li>`).join('')}
        </ul>
      </div>`
    : '';

  const body = `
  <div class="page">
    ${brandBar()}
    <form method="POST" action="${editando ? '/atualizar-historico' : '/salvar-historico'}"
          enctype="multipart/form-data">
      ${editando
        ? `<input type="hidden" name="id" value="${esc(item.id)}">`
        : `<input type="hidden" name="dispositivo_id" value="${dispositivo.id}">`}
      <header class="toolbar">
        <a class="btn" href="/historico?dispositivo_id=${dispositivo.id}">&#8592; Voltar</a>
        <div class="toolbar-title">${titulo}</div>
        <button class="btn btn--submit btn--primary" type="submit">${editando ? 'Salvar' : 'Registrar'}</button>
      </header>
      <main class="panel">
        ${mensagem ? `<p class="alert">${esc(mensagem)}</p>` : ''}
        <p class="panel-context">Dispositivo <strong>#${dispositivo.id}</strong> — ${esc(dispositivo.descricao)}</p>

        <div class="form-grid">
          <div class="field">
            <label for="relato_usuario">Relato do usuário</label>
            <textarea id="relato_usuario" name="relato_usuario" required
                      placeholder="Descreva o problema relatado...">${esc(item ? item.relato_usuario : '')}</textarea>
          </div>

          <div class="field">
            <label for="manutencao">Manutenção realizada</label>
            <textarea id="manutencao" name="manutencao" required
                      placeholder="Descreva o que foi feito...">${esc(item ? item.manutencao : '')}</textarea>
          </div>

          <div class="field">
            <label for="tecnico">Técnico</label>
            <input id="tecnico" type="text" name="tecnico" required
                   value="${esc(item ? item.tecnico : '')}" placeholder="Nome do técnico">
          </div>

          <div class="field">
            <label for="data">Data</label>
            <input id="data" type="date" name="data" required
                   value="${item ? paraISO(item.data) : hojeISO()}">
          </div>

          <div class="field full">
            <span class="field-label">Imagens</span>
            <label class="file-pick">
              <input class="file-input" type="file" name="imagens" accept="image/*" multiple>
              <span class="pick-label">Selecionar imagens (opcional)</span>
              <span class="pick-name" data-file-name>Nenhum arquivo selecionado</span>
            </label>
          </div>

          ${galeria}
        </div>
      </main>
    </form>
  </div>`;

  const script = `
    var input = document.querySelector('.file-input');
    var nome = document.querySelector('[data-file-name]');
    if (input && nome) {
      input.addEventListener('change', function () {
        nome.textContent = this.files && this.files.length
          ? Array.from(this.files).map(function (f) { return f.name; }).join(', ')
          : 'Nenhum arquivo selecionado';
      });
    }`;

  return layout(titulo, body, { script });
}

module.exports = renderManutencaoForm;
