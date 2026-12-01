const { esc } = require('./helpers');

function renderEditarDispositivo(item) {
  return `
  <html>
  <head><meta charset="UTF-8"><title>Editar Dispositivo</title></head>
  <body>
    <h1>Editar Dispositivo #${item.id}</h1>
    <form method="POST" action="/atualizar-dispositivo">
      <input type="hidden" name="id" value="${item.id}">
      <input type="text" name="descricao" value="${esc(item.descricao)}" required>
      <button type="submit">Atualizar</button>
    </form>
    <p><a href="/">Voltar</a></p>
  </body>
  </html>`;
}

module.exports = renderEditarDispositivo;