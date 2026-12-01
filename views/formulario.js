const bancoDAO = require('../controle/bancoDAO');
const { esc } = require('./helpers');

async function renderForm(mensagem = '') {
  const dispositivos = await bancoDAO.listarDispositivos();

  const lista = dispositivos.length
    ? dispositivos.map(d => `
      <li>
        <strong>#${d.id}</strong> — ${esc(d.descricao)}
        <a href="/historico?dispositivo_id=${d.id}">[Histórico]</a>
        <a href="/editar-dispositivo?id=${d.id}">[Editar]</a>
        <a href="/excluir-dispositivo?id=${d.id}"
           onclick="return confirm('Excluir o dispositivo e todo o histórico?')">[Excluir]</a>
      </li>`).join('')
    : '<li><em>Nenhum dispositivo cadastrado.</em></li>';

  return `
  <html>
  <head><meta charset="UTF-8"><title>Dispositivos</title></head>
  <body>
    <h1>Dispositivos</h1>
    ${mensagem ? `<p><strong>${esc(mensagem)}</strong></p>` : ''}
    <form method="POST" action="/salvar-dispositivo">
      <input type="text" name="descricao" placeholder="Descrição" required>
      <button type="submit">Cadastrar</button>
    </form>
    <h2>Cadastrados</h2>
    <ul>${lista}</ul>
  </body>
  </html>`;
}

module.exports = renderForm;