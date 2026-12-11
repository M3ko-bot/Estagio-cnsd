const { URL } = require('url');
const fs   = require('fs');
const path = require('path');
const bancoDAO        = require('./controle/bancoDAO');
const { parseMultipart } = require('./controle/multipart');
const renderForm      = require('./views/formulario');
const renderHistorico = require('./views/historico');
const renderDispositivoForm = require('./views/dispositivoForm');
const renderManutencaoForm  = require('./views/manutencaoForm');

const MAX_UPLOAD = 15 * 1024 * 1024; // 15 MB por requisição (limite seguro do MySQL)
const TIPO_IMAGEM = /^image\//i;
const LOGO = fs.readFileSync(path.join(__dirname, 'assets', 'logo.png'));

function html(res, body, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

// POST/GET -> GET: evita que recarregar a página repita a ação (duplicando registros).
function redirect(res, location) {
  res.writeHead(303, { Location: location });
  res.end();
}

function urlComMsg(url, mensagem) {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}msg=${encodeURIComponent(mensagem)}`;
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let total = 0;
    let excedeu = false;

    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_UPLOAD) { excedeu = true; return; }
      partes.push(chunk);
    });
    req.on('end', () => {
      if (excedeu) return reject(new Error('Envio maior que 15 MB.'));
      resolve(Buffer.concat(partes));
    });
    req.on('error', reject);
  });
}

function extrairFormulario(req, buffer) {
  const contentType = req.headers['content-type'] || '';
  if (contentType.toLowerCase().startsWith('multipart/form-data')) {
    return parseMultipart(buffer, contentType);
  }
  const params = new URLSearchParams(buffer.toString('utf8'));
  const fields = {};
  for (const [chave, valor] of params) fields[chave] = valor;
  return { fields, files: [] };
}

async function salvarImagens(files, historico_id) {
  const imagens = files.filter(f => f.field === 'imagens' && TIPO_IMAGEM.test(f.mime || ''));
  for (const img of imagens) {
    await bancoDAO.adicionarImagem(historico_id, img.filename, img.mime, img.data);
  }
  return imagens.length;
}

module.exports = (req, res) => {
  const baseURL = `http://${req.headers.host}`;
  const parsedUrl = new URL(req.url, baseURL);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET') {
    (async () => {
      try {
        if (pathname === '/logo' || pathname === '/logo.png') {
          res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': LOGO.length,
            'Cache-Control': 'public, max-age=86400'
          });
          return res.end(LOGO);
        }

        if (pathname === '/') {
          const q   = (parsedUrl.searchParams.get('q') || '').trim();
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          return html(res, await renderForm(msg, q));
        }

        if (pathname === '/historico') {
          const q   = (parsedUrl.searchParams.get('q') || '').trim();
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          const id  = parseInt(parsedUrl.searchParams.get('dispositivo_id'), 10);
          const disp = await bancoDAO.buscarDispositivo(id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));
          const hist = await bancoDAO.listarHistorico(id, q);
          return html(res, await renderHistorico(disp, hist, msg, q));
        }

        if (pathname === '/novo-dispositivo') {
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          return html(res, renderDispositivoForm(null, msg));
        }

        if (pathname === '/editar-dispositivo') {
          const id  = parseInt(parsedUrl.searchParams.get('id'), 10);
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          const disp = await bancoDAO.buscarDispositivo(id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));
          return html(res, renderDispositivoForm(disp, msg));
        }

        if (pathname === '/excluir-dispositivo') {
          const id = parseInt(parsedUrl.searchParams.get('id'), 10);
          await bancoDAO.excluirDispositivo(id);
          return redirect(res, urlComMsg('/', 'Dispositivo e histórico excluídos.'));
        }

        if (pathname === '/nova-manutencao') {
          const id  = parseInt(parsedUrl.searchParams.get('dispositivo_id'), 10);
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          const disp = await bancoDAO.buscarDispositivo(id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));
          return html(res, renderManutencaoForm(disp, null, [], msg));
        }

        if (pathname === '/editar-historico') {
          const id  = parsedUrl.searchParams.get('id');
          const msg = (parsedUrl.searchParams.get('msg') || '').trim();
          const h = await bancoDAO.buscarHistorico(id);
          if (!h) return html(res, await renderForm('Registro não encontrado.'));
          const disp    = await bancoDAO.buscarDispositivo(h.dispositivo_id);
          const imagens = await bancoDAO.listarImagens(h.id);
          return html(res, renderManutencaoForm(disp, h, imagens, msg));
        }

        if (pathname === '/excluir-historico') {
          const id     = parsedUrl.searchParams.get('id');
          const dispId = parseInt(parsedUrl.searchParams.get('dispositivo_id'), 10);
          await bancoDAO.excluirHistorico(id);
          return redirect(res, urlComMsg(`/historico?dispositivo_id=${dispId}`, 'Registro excluído.'));
        }

        if (pathname === '/excluir-imagem') {
          const id = parseInt(parsedUrl.searchParams.get('id'), 10);
          const img = Number.isInteger(id) ? await bancoDAO.buscarImagem(id) : null;
          if (!img) return html(res, await renderForm('Imagem não encontrada.'));
          await bancoDAO.excluirImagem(id);
          return redirect(res, urlComMsg(
            `/editar-historico?id=${encodeURIComponent(img.historico_id)}`,
            'Imagem excluída.'
          ));
        }

        if (pathname === '/imagem') {
          const id = parseInt(parsedUrl.searchParams.get('id'), 10);
          const img = Number.isInteger(id) ? await bancoDAO.buscarImagem(id) : null;
          if (!img) return html(res, 'Imagem não encontrada.', 404);
          res.writeHead(200, {
            'Content-Type': img.mime || 'application/octet-stream',
            'Content-Length': img.dados.length,
            'Cache-Control': 'private, max-age=3600'
          });
          return res.end(img.dados);
        }

        res.writeHead(404);
        res.end('Caminho não encontrado');
      } catch (err) {
        res.writeHead(500);
        res.end('Erro: ' + err.message);
      }
    })();

  } else if (req.method === 'POST') {
    (async () => {
      try {
        const corpo = await lerCorpo(req);
        const { fields: form, files } = extrairFormulario(req, corpo);

        if (pathname === '/salvar-dispositivo') {
          const descricao = (form.descricao || '').trim();
          if (!descricao) return html(res, renderDispositivoForm(null, 'Descrição é obrigatória.'));
          await bancoDAO.adicionarDispositivo(descricao);
          return redirect(res, urlComMsg('/', 'Dispositivo cadastrado com sucesso.'));
        }

        if (pathname === '/atualizar-dispositivo') {
          const id = parseInt(form.id, 10);
          const descricao = (form.descricao || '').trim();
          if (!descricao) {
            return redirect(res, urlComMsg(`/editar-dispositivo?id=${id}`, 'Descrição é obrigatória.'));
          }
          const ok = await bancoDAO.atualizarDispositivo(id, descricao);
          if (!ok) return html(res, await renderForm('Dispositivo não encontrado.'));
          return redirect(res, urlComMsg('/', 'Dispositivo atualizado.'));
        }

        if (pathname === '/salvar-historico') {
          const dispositivo_id  = parseInt(form.dispositivo_id, 10);
          const data            = form.data;
          const relato_usuario  = (form.relato_usuario || '').trim();
          const manutencao      = (form.manutencao || '').trim();
          const tecnico         = (form.tecnico || '').trim();

          const disp = await bancoDAO.buscarDispositivo(dispositivo_id);
          if (!disp) return html(res, await renderForm('Dispositivo não encontrado.'));

          if (!data || !relato_usuario || !manutencao || !tecnico) {
            return redirect(res, urlComMsg(
              `/nova-manutencao?dispositivo_id=${dispositivo_id}`,
              'Preencha todos os campos.'
            ));
          }

          const novo = await bancoDAO.adicionarHistorico(dispositivo_id, data, relato_usuario, manutencao, tecnico);
          const qtdImagens = await salvarImagens(files, novo.id);
          const msg = qtdImagens
            ? `Manutenção registrada com ${qtdImagens} imagem(ns).`
            : 'Manutenção registrada.';
          return redirect(res, urlComMsg(`/historico?dispositivo_id=${dispositivo_id}`, msg));
        }

        if (pathname === '/atualizar-historico') {
          const id             = form.id;
          const data           = form.data;
          const relato_usuario = (form.relato_usuario || '').trim();
          const manutencao     = (form.manutencao || '').trim();
          const tecnico        = (form.tecnico || '').trim();

          const h = await bancoDAO.buscarHistorico(id);
          if (!h) return html(res, await renderForm('Registro não encontrado.'));
          if (!data || !relato_usuario || !manutencao || !tecnico) {
            return redirect(res, urlComMsg(
              `/editar-historico?id=${encodeURIComponent(id)}`,
              'Preencha todos os campos.'
            ));
          }
          await bancoDAO.atualizarHistorico(id, data, relato_usuario, manutencao, tecnico);
          const qtdImagens = await salvarImagens(files, h.id);
          let msg = 'Registro atualizado.';
          if (qtdImagens) msg += ` ${qtdImagens} imagem(ns) adicionada(s).`;
          return redirect(res, urlComMsg(`/historico?dispositivo_id=${h.dispositivo_id}`, msg));
        }

        res.writeHead(404);
        res.end('Caminho POST não encontrado');
      } catch (err) {
        res.writeHead(500);
        res.end('Erro: ' + err.message);
      }
    })();

  } else {
    res.writeHead(405);
    res.end('Método não suportado');
  }
};
