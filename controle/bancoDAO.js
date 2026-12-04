const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'cnsd manutencoes'
});

/* ============ DISPOSITIVOS ============ */

async function listarDispositivos(filtro = '') {
  const termo = String(filtro || '').trim();
  if (termo) {
    const like = `%${termo}%`;
    const [rows] = await pool.execute(
      `SELECT * FROM dispositivos
        WHERE descricao LIKE ? OR id = ?
        ORDER BY id`,
      [like, /^\d+$/.test(termo) ? parseInt(termo, 10) : 0]
    );
    return rows;
  }
  const [rows] = await pool.query('SELECT * FROM dispositivos ORDER BY id');
  return rows;
}

async function buscarDispositivo(id) {
  const [rows] = await pool.execute(
    'SELECT * FROM dispositivos WHERE id=?', [id]
  );
  return rows[0] || null;
}

async function adicionarDispositivo(descricao) {
  const [result] = await pool.execute(
    'INSERT INTO dispositivos (descricao) VALUES (?)', [descricao]
  );
  return { id: result.insertId, descricao };
}

async function atualizarDispositivo(id, descricao) {
  const [result] = await pool.execute(
    'UPDATE dispositivos SET descricao=? WHERE id=?', [descricao, id]
  );
  return result.affectedRows > 0;
}

async function excluirDispositivo(id) {
  await pool.execute('DELETE FROM dispositivos WHERE id=?', [id]);
}

/* ============ HISTÓRICO ============ */

async function listarHistorico(dispositivo_id, filtro = '') {
  const termo = String(filtro || '').trim();
  if (termo) {
    const like = `%${termo}%`;
    const [rows] = await pool.execute(
      `SELECT * FROM historico
        WHERE dispositivo_id=?
          AND (id LIKE ? OR relato_usuario LIKE ? OR manutencao LIKE ? OR tecnico LIKE ?)
        ORDER BY data, id`,
      [dispositivo_id, like, like, like, like]
    );
    return rows;
  }
  const [rows] = await pool.execute(
    'SELECT * FROM historico WHERE dispositivo_id=? ORDER BY data, id',
    [dispositivo_id]
  );
  return rows;
}

async function buscarHistorico(id) {
  const [rows] = await pool.execute(
    'SELECT * FROM historico WHERE id=?', [id]
  );
  return rows[0] || null;
}

// Gera o próximo id no formato <dispositivo_id>0<numero>
async function proximoIdHistorico(dispositivo_id) {
  const [rows] = await pool.execute(
    'SELECT id FROM historico WHERE dispositivo_id=?', [dispositivo_id]
  );
  const prefixo = `${dispositivo_id}0`;
  let max = 0;
  for (const r of rows) {
    const s = String(r.id);
    if (s.startsWith(prefixo)) {
      const n = parseInt(s.slice(prefixo.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  }
  return `${prefixo}${max + 1}`;
}

async function adicionarHistorico(dispositivo_id, data, relato_usuario, manutencao, tecnico) {
  const id = await proximoIdHistorico(dispositivo_id);
  await pool.execute(
    `INSERT INTO historico
       (id, dispositivo_id, data, relato_usuario, manutencao, tecnico)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, dispositivo_id, data, relato_usuario, manutencao, tecnico]
  );
  return { id, dispositivo_id, data, relato_usuario, manutencao, tecnico };
}

async function atualizarHistorico(id, data, relato_usuario, manutencao, tecnico) {
  const [result] = await pool.execute(
    `UPDATE historico
        SET data=?, relato_usuario=?, manutencao=?, tecnico=?
      WHERE id=?`,
    [data, relato_usuario, manutencao, tecnico, id]
  );
  return result.affectedRows > 0;
}

async function excluirHistorico(id) {
  await pool.execute('DELETE FROM historico WHERE id=?', [id]);
}

/* ============ IMAGENS ============ */

async function adicionarImagem(historico_id, nome, mime, dados) {
  const [result] = await pool.execute(
    'INSERT INTO imagens (historico_id, nome, mime, dados) VALUES (?, ?, ?, ?)',
    [historico_id, nome, mime, dados]
  );
  return { id: result.insertId, historico_id, nome, mime };
}

async function listarImagens(historico_id) {
  const [rows] = await pool.execute(
    `SELECT id, historico_id, nome, mime, criado_em
       FROM imagens WHERE historico_id=? ORDER BY id`,
    [historico_id]
  );
  return rows;
}

async function listarImagensPorDispositivo(dispositivo_id) {
  const [rows] = await pool.execute(
    `SELECT i.id, i.historico_id, i.nome, i.mime, i.criado_em
       FROM imagens i
       JOIN historico h ON h.id = i.historico_id
      WHERE h.dispositivo_id=?
      ORDER BY i.id`,
    [dispositivo_id]
  );
  return rows;
}

async function buscarImagem(id) {
  const [rows] = await pool.execute(
    'SELECT * FROM imagens WHERE id=?', [id]
  );
  return rows[0] || null;
}

async function excluirImagem(id) {
  const [result] = await pool.execute(
    'DELETE FROM imagens WHERE id=?', [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listarDispositivos, buscarDispositivo, adicionarDispositivo,
  atualizarDispositivo, excluirDispositivo,
  listarHistorico, buscarHistorico, adicionarHistorico,
  atualizarHistorico, excluirHistorico, proximoIdHistorico,
  adicionarImagem, listarImagens, listarImagensPorDispositivo,
  buscarImagem, excluirImagem
};
