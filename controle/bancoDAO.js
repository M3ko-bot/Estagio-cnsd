const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'tdsppi'
});

/* ============ DISPOSITIVOS ============ */

async function listarDispositivos() {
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

async function listarHistorico(dispositivo_id) {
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

module.exports = {
  listarDispositivos, buscarDispositivo, adicionarDispositivo,
  atualizarDispositivo, excluirDispositivo,
  listarHistorico, buscarHistorico, adicionarHistorico,
  atualizarHistorico, excluirHistorico, proximoIdHistorico
};