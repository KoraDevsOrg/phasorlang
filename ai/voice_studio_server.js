'use strict';

/**
 * AI/VOICE_STUDIO_SERVER.JS — Micro-servidor Local Seguro para Micrófono (Chrome Secure Context)
 * Sirve dist/phasor_voice_trainer.html en http://localhost:8767 para habilitar getUserMedia().
 * El archivo .phv resultante corre después 100% offline en file:// sin servidor!
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.VOICE_PORT || 8767);
const HTML_PATH = path.resolve(__dirname, '../dist/phasor_voice_trainer.html');

const server = http.createServer((req, res) => {
  if (!fs.existsSync(HTML_PATH)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Compila primero: node tools/build_voice_trainer_app.js');
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(HTML_PATH).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('========================================================================');
  console.log(`  🎙️ KORA-VOZ · ESCUELA DE VOZ PHASOR (.PHV) ACTIVA`);
  console.log(`  Abre en Chrome: http://localhost:${PORT}`);
  console.log('========================================================================');
});
