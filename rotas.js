const { URL } = require('url');
const bancoDAO        = require('./controle/bancoDAO');
const renderForm      = require('./views/formulario');
const renderHistorico = require('./views/historico');
const renderEditarDispositivo = require('./views/editarDispositivos');
const renderEditarHistorico   = require('./views/editarHistorico');

function html(res, body, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

module.exports = (req, res) => {
  const baseURL = `http://${req.headers.host}`;
  const parsedUrl = new URL(req.url, baseURL);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET') {
    (async () => {
      try {
        if (pathname === '/') {
          return html(res, await renderForm());
        }

        if (pathname === '/historico') {
          const id = parseInt(parsedUrl.searchParams.get('dispositivo_id'), 10);
          const disp = await bancoDAO.buscarDispositivo(id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));
          const hist = await bancoDAO.listarHistorico(id);
          return html(res, await renderHistorico(disp, hist));
        }

        if (pathname === '/editar-dispositivo') {
          const id = parseInt(parsedUrl.searchParams.get('id'), 10);
          const disp = await bancoDAO.buscarDispositivo(id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));
          return html(res, renderEditarDispositivo(disp));
        }

        if (pathname === '/excluir-dispositivo') {
          const id = parseInt(parsedUrl.searchParams.get('id'), 10);
          await bancoDAO.excluirDispositivo(id);
          return html(res, await renderForm('Dispositivo e histórico excluídos.'));
        }

        if (pathname === '/editar-historico') {
          const id = parsedUrl.searchParams.get('id');
          const h = await bancoDAO.buscarHistorico(id);
          if (!h) return html(res, await renderForm('Registro não encontrado.'));
          const disp = await bancoDAO.buscarDispositivo(h.dispositivo_id);
          return html(res, renderEditarHistorico(h, disp));
        }

        if (pathname === '/excluir-historico') {
          const id = parsedUrl.searchParams.get('id');
          const dispId = parseInt(parsedUrl.searchParams.get('dispositivo_id'), 10);
          await bancoDAO.excluirHistorico(id);
          const disp = await bancoDAO.buscarDispositivo(dispId);
          const hist = await bancoDAO.listarHistorico(dispId);
          return html(res, await renderHistorico(disp, hist, 'Registro excluído.'));
        }

        res.writeHead(404);
        res.end('Caminho não encontrado');
      } catch (err) {
        res.writeHead(500);
        res.end('Erro: ' + err.message);
      }
    })();

  } else if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const form = new URLSearchParams(body);

        if (pathname === '/salvar-dispositivo') {
          const descricao = (form.get('descricao') || '').trim();
          if (!descricao) return html(res, await renderForm('Descrição é obrigatória.'));
          await bancoDAO.adicionarDispositivo(descricao);
          return html(res, await renderForm('Dispositivo cadastrado com sucesso.'));
        }

        if (pathname === '/atualizar-dispositivo') {
          const id = parseInt(form.get('id'), 10);
          const descricao = (form.get('descricao') || '').trim();
          const ok = await bancoDAO.atualizarDispositivo(id, descricao);
          return html(res, await renderForm(ok ? 'Dispositivo atualizado.' : 'Dispositivo não encontrado.'));
        }

        if (pathname === '/salvar-historico') {
          const dispositivo_id  = parseInt(form.get('dispositivo_id'), 10);
          const data            = form.get('data');
          const relato_usuario  = (form.get('relato_usuario') || '').trim();
          const manutencao      = (form.get('manutencao') || '').trim();
          const tecnico         = (form.get('tecnico') || '').trim();

          const disp = await bancoDAO.buscarDispositivo(dispositivo_id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));

          if (!data || !relato_usuario || !manutencao || !tecnico) {
            const hist = await bancoDAO.listarHistorico(dispositivo_id);
            return html(res, await renderHistorico(disp, hist, 'Preencha todos os campos.'));
          }

          await bancoDAO.adicionarHistorico(dispositivo_id, data, relato_usuario, manutencao, tecnico);
          const hist = await bancoDAO.listarHistorico(dispositivo_id);
          return html(res, await renderHistorico(disp, hist, 'Manutenção registrada.'));
        }

        if (pathname === '/atualizar-historico') {
          const id             = form.get('id');
          const data           = form.get('data');
          const relato_usuario = (form.get('relato_usuario') || '').trim();
          const manutencao     = (form.get('manutencao') || '').trim();
          const tecnico        = (form.get('tecnico') || '').trim();

          const ok = await bancoDAO.atualizarHistorico(id, data, relato_usuario, manutencao, tecnico);
          const h  = await bancoDAO.buscarHistorico(id);
          if (!h) return html(res, await renderForm('Registro não encontrado.'));
          const disp = await bancoDAO.buscarDispositivo(h.dispositivo_id);
          const hist = await bancoDAO.listarHistorico(h.dispositivo_id);
          return html(res, await renderHistorico(disp, hist, ok ? 'Registro atualizado.' : 'Falha ao atualizar.'));
        }

        res.writeHead(404);
        res.end('Caminho POST não encontrado');
      } catch (err) {
        res.writeHead(500);
        res.end('Erro: ' + err.message);
      }
    });

  } else {
    res.writeHead(405);
    res.end('Método não suportado');
  }
};