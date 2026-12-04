// Parser mínimo de multipart/form-data, sem dependências externas.
// Retorna { fields: { nome: valor }, files: [{ field, filename, mime, data }] }.
function parseMultipart(buffer, contentType = '') {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!match) throw new Error('Boundary do formulário não encontrado.');

  const boundary = `--${(match[1] || match[2]).trim()}`;
  // Latin-1 preserva byte a byte, então os offsets continuam válidos.
  const raw = buffer.toString('latin1');
  const parts = raw.split(boundary);

  const fields = {};
  const files = [];

  for (let i = 1; i < parts.length; i++) {
    let part = parts[i];
    if (part.startsWith('--')) break;          // delimitador final
    if (part.startsWith('\r\n')) part = part.slice(2);

    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;

    const headerText = part.slice(0, headerEnd);
    let content = part.slice(headerEnd + 4);
    if (content.endsWith('\r\n')) content = content.slice(0, -2);

    const headers = {};
    for (const line of headerText.split('\r\n')) {
      const idx = line.indexOf(':');
      if (idx !== -1) {
        headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
    }

    const disposition = headers['content-disposition'] || '';
    const nameMatch = /name="([^"]*)"/i.exec(disposition);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    const filenameMatch = /filename="([^"]*)"/i.exec(disposition);

    if (filenameMatch) {
      if (!filenameMatch[1]) continue;         // input de arquivo vazio
      files.push({
        field: name,
        filename: filenameMatch[1],
        mime: headers['content-type'] || 'application/octet-stream',
        data: Buffer.from(content, 'latin1')
      });
    } else {
      fields[name] = Buffer.from(content, 'latin1').toString('utf8');
    }
  }

  return { fields, files };
}

module.exports = { parseMultipart };
