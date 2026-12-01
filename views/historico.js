const { esc, paraISO, paraBR, hojeISO } = require('./helpers');

async function renderHistorico(dispositivo, historico, mensagem = '') {
  const linhas = historico.length
    ? historico.map(h => `
      <tr>
        <td>${esc(h.id)}</td>
        <td>${paraBR(h.data)}</td>
        <td>${esc(h.relato_usuario)}</td>
        <td>${esc(h.manutencao)}</td>
        <td>${esc(h.tecnico)}</td>
        <td>
          <a href="/editar-historico?id=${encodeURIComponent(h.id)}">[Editar]</a>
          <a href="/excluir-historico?id=${encodeURIComponent(h.id)}&dispositivo_id=${dispositivo.id}"
             onclick="return confirm('Excluir este registro?')">[Excluir]</a>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="6"><em>Sem registros.</em></td></tr>';

  return `
  <html>
  <head>
    <meta charset="UTF-8"><title>Histórico do Dispositivo</title>
    <style>table{border-collapse:collapse} td,th{border:1px solid #ccc;padding:6px}</style>
  </head>
  <body>
    <h1>Histórico — #${dispositivo.id} ${esc(dispositivo.descricao)}</h1>
    ${mensagem ? `<p><strong>${esc(mensagem)}</strong></p>` : ''}

    <h2>Nova manutenção</h2>
    <form method="POST" action="/salvar-historico">
      <input type="hidden" name="dispositivo_id" value="${dispositivo.id}">
      <p>Data: <input type="date" name="data" value="${hojeISO()}" required></p>
      <p>Relato do usuário:<br>
         <textarea name="relato_usuario" rows="3" cols="50" required></textarea></p>
      <p>Manutenção realizada:<br>
         <textarea name="manutencao" rows="3" cols="50" required></textarea></p>
      <p>Técnico: <input type="text" name="tecnico" required></p>
      <button type="submit">Registrar</button>
    </form>

    <h2>Registros</h2>
    <table>
      <thead>
        <tr>
          <th>ID</th><th>Data</th><th>Relato do usuário</th>
          <th>Manutenção</th><th>Técnico</th><th>Ações</th>
        </tr>
      </thead>
      <tbody>${linhas}</tbody>
    </table>

    <p><a href="/">← Voltar</a></p>
  </body>
  </html>`;
}

module.exports = renderHistorico;