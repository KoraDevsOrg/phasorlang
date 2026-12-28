'use strict';

// ============================================================================
// AI/OMNIA_SERVER.JS — Puente Local Opcional (localhost:8768) para Cámara y Mic
// Kora-Omnia funciona 100% directo en file:// (0 servidores). Este servidor
// mínimo solo sirve dist/kora_omnia_agent.html en http://localhost:8768 cuando
// deseas usar la cámara web o el micrófono en vivo (Chrome exige localhost/HTTPS).
// ============================================================================

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8768;
const htmlPath = path.resolve(__dirname, '..', 'dist', 'kora_omnia_agent.html');

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    if (!fs.existsSync(htmlPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Falta dist/kora_omnia_agent.html. Ejecuta: node tools/build_kora_omnia_app.js');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(htmlPath));
    return;
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🌌 Kora-Omnia (Modo Cámara + Micrófono) listo en: http://localhost:${PORT}`);
});
