const http = require('http');
const rotas = require('./rotas');

const server = http.createServer((req, res) => rotas(req, res));

server.listen(3000, () => {
  console.log('Servidor rodando em http://localhost:3000');
});