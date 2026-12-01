const { esc, paraISO } = require('./helpers');

function renderEditarHistorico(item, dispositivo) {
  return `
  <html>
  <head><meta charset="UTF-8"><title>Editar Manutenção</title></head>
  <body>
    <h1>Editar Manutenção ${esc(item.id)}</h1>
    <p>Dispositivo: #${dispositivo.id} — ${esc(dispositivo.descricao)}</p>
    <form method="POST" action="/atualizar-historico">
      <input type="hidden" name="id" value="${esc(item.id)}">
      <p>Data: <input type="date" name="data"
             value="${paraISO(item.data)}" required></p>
      <p>Relato do usuário:<br>
         <textarea name="relato_usuario" rows="3" cols="50" required>${esc(item.relato_usuario)}</textarea></p>
      <p>Manutenção realizada:<br>
         <textarea name="manutencao" rows="3" cols="50" required>${esc(item.manutencao)}</textarea></p>
      <p>Técnico: <input type="text" name="tecnico"
             value="${esc(item.tecnico)}" required></p>
      <button type="submit">Atualizar</button>
    </form>
    <p><a href="/historico?dispositivo_id=${dispositivo.id}">Voltar ao histórico</a></p>
  </body>
  </html>`;
}

module.exports = renderEditarHistorico;